import { Platform } from "obsidian";

export interface OcrController {
  isPaused: boolean;
  isCancelled: boolean;
  activeProcess?: any;
  pause: () => void;
  resume: () => void;
  cancel: () => void;
  waitIfPaused: () => Promise<void>;
}

export function createOcrController(): OcrController {
  let resolvePause: (() => void) | null = null;
  const ctrl: OcrController = {
    isPaused: false,
    isCancelled: false,
    pause() {
      ctrl.isPaused = true;
    },
    resume() {
      ctrl.isPaused = false;
      if (resolvePause) {
        resolvePause();
        resolvePause = null;
      }
    },
    cancel() {
      ctrl.isCancelled = true;
      ctrl.isPaused = false;
      if (resolvePause) {
        resolvePause();
        resolvePause = null;
      }
      try {
        ctrl.activeProcess?.kill?.("SIGKILL");
      } catch {}
    },
    async waitIfPaused() {
      if (ctrl.isCancelled) {
        throw new Error("OCR_CANCELLED");
      }
      if (!ctrl.isPaused) return;
      await new Promise<void>((resolve) => {
        resolvePause = resolve;
      });
      if (ctrl.isCancelled) {
        throw new Error("OCR_CANCELLED");
      }
    },
  };
  return ctrl;
}
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.js";
import type { FileSystemAdapter } from "obsidian";
import { assertReadable, cleanPartPage, sanitizeSourceText } from "./sourceQuality";

declare const require: (id: string) => any;

let workerReady = false;

// 最近一次提取的 PDF 插图缓存（相对路径 如 "figs/p12_1.jpg" -> JPEG ArrayBuffer）
let lastExtractedFigures = new Map<string, ArrayBuffer>();

export function getLastExtractedPdfFigures(): Map<string, ArrayBuffer> {
  return lastExtractedFigures;
}

// worker 文件随插件分发（构建后复制到插件目录）
function ensureWorker(app: unknown): void {
  if (workerReady) return;
  try {
    const anyApp = app as { vault: { adapter: unknown; configDir?: string } };
    const adapter = anyApp?.vault?.adapter as FileSystemAdapter | undefined;
    const configDir = anyApp?.vault?.configDir || ".obsidian";
    if (adapter && typeof adapter.getResourcePath === "function") {
      const candidates = [
        `${configDir}/plugins/riyue-tonghui-pro/pdf.worker.min.js`,
        `${configDir}/plugins/riyue-tonghui/pdf.worker.min.js`,
        `${configDir}/plugins/riyue-zhiku/pdf.worker.min.js`
      ];

      let target = candidates[0];
      for (const cand of candidates) {
        try {
          const fs = (adapter as any).fs;
          const full = (adapter as any).getFullPath?.(cand) || cand;
          if (fs && typeof fs.existsSync === "function" && fs.existsSync(full)) {
            target = cand;
            break;
          }
        } catch (_) {}
      }

      pdfjsLib.GlobalWorkerOptions.workerSrc = adapter.getResourcePath(target);
      workerReady = true;
    }
  } catch {
    // 忽略：让 pdfjs 尝试默认路径
  }
}

interface FigBox {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

function multiplyMatrix(m1: number[], m2: number[]): number[] {
  return [
    m1[0] * m2[0] + m1[2] * m2[1],
    m1[1] * m2[0] + m1[3] * m2[1],
    m1[0] * m2[2] + m1[2] * m2[3],
    m1[1] * m2[2] + m1[3] * m2[3],
    m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
    m1[1] * m2[4] + m1[3] * m2[5] + m1[5],
  ];
}

/**
 * 扫描页面绘制指令，检测正文中的插图/图表矩形区域（PDF 坐标系：左下角为原点）
 * 自动过滤：过小图标/Logo、页眉页脚装饰条、整页扫描底图
 */
async function detectPageFigureBoxes(page: any, pageWidth: number, pageHeight: number): Promise<FigBox[]> {
  try {
    const opList = await page.getOperatorList();
    const fnArray: number[] = opList?.fnArray || [];
    const argsArray: any[] = opList?.argsArray || [];
    const OPS = (pdfjsLib as any).OPS || {
      save: 10,
      restore: 11,
      transform: 12,
      paintImageXObject: 85,
      paintInlineImageXObject: 86,
      paintImageXObjectRepeat: 88,
    };

    const stack: number[][] = [];
    let ctm = [1, 0, 0, 1, 0, 0];
    const rawBoxes: FigBox[] = [];

    for (let i = 0; i < fnArray.length; i++) {
      const fn = fnArray[i];
      const args = argsArray[i];
      if (fn === OPS.save) {
        stack.push([...ctm]);
      } else if (fn === OPS.restore) {
        if (stack.length > 0) ctm = stack.pop()!;
      } else if (fn === OPS.transform && Array.isArray(args) && args.length >= 6) {
        ctm = multiplyMatrix(ctm, args);
      } else if (
        fn === OPS.paintImageXObject ||
        fn === OPS.paintInlineImageXObject ||
        fn === OPS.paintImageXObjectRepeat
      ) {
        const corners = [
          [ctm[4], ctm[5]],
          [ctm[0] + ctm[4], ctm[1] + ctm[5]],
          [ctm[2] + ctm[4], ctm[3] + ctm[5]],
          [ctm[0] + ctm[2] + ctm[4], ctm[1] + ctm[3] + ctm[5]],
        ];
        const xs = corners.map((c) => c[0]);
        const ys = corners.map((c) => c[1]);
        const x0 = Math.max(0, Math.min(...xs));
        const y0 = Math.max(0, Math.min(...ys));
        const x1 = Math.min(pageWidth, Math.max(...xs));
        const y1 = Math.min(pageHeight, Math.max(...ys));
        const w = x1 - x0;
        const h = y1 - y0;

        // 1. 过滤装饰小图标、二维码、细分割线（适度放宽门槛以精准抓取头像、心理实验示例图等插图）
        if (w < Math.max(55, pageWidth * 0.14) || h < Math.max(45, pageHeight * 0.06)) continue;
        const ratio = w / Math.max(1, h);
        if (ratio > 6.0 || ratio < 0.16) continue;

        // 2. 过滤页眉页脚窄条水印
        if ((y0 > pageHeight * 0.88 || y1 < pageHeight * 0.12) && h < pageHeight * 0.18) continue;

        // 3. 过滤整页背景或整页扫描图（整页扫描走 OCR，不当作正文插图裁剪）
        if (w > pageWidth * 0.85 && h > pageHeight * 0.78) continue;

        rawBoxes.push({ x0, y0, x1, y1 });
      }
    }

    if (!rawBoxes.length) return [];

    // 合并同一页中紧邻或重叠的分片图块（许多 PDF 会把一张插图切成几条横幅拼接）
    rawBoxes.sort((a, b) => b.y1 - a.y1);
    const merged: FigBox[] = [];
    for (const box of rawBoxes) {
      let combined = false;
      for (const m of merged) {
        const vertOverlap = Math.min(m.y1, box.y1) - Math.max(m.y0, box.y0);
        const horizOverlap = Math.min(m.x1, box.x1) - Math.max(m.x0, box.x0);
        if (vertOverlap >= -24 && horizOverlap >= -24) {
          m.x0 = Math.min(m.x0, box.x0);
          m.y0 = Math.min(m.y0, box.y0);
          m.x1 = Math.max(m.x1, box.x1);
          m.y1 = Math.max(m.y1, box.y1);
          combined = true;
          break;
        }
      }
      if (!combined) merged.push({ ...box });
    }

    // 再次过滤合并后变成整页背景的图块，每页最多保留 2 张核心插图
    return merged
      .filter((b) => !(b.x1 - b.x0 > pageWidth * 0.86 && b.y1 - b.y0 > pageHeight * 0.8))
      .slice(0, 2);
  } catch {
    return [];
  }
}

/**
 * 将页面指定区域裁剪渲染为高清自适应 JPEG ArrayBuffer
 */
async function cropPageFigureToJpeg(
  page: any,
  box: FigBox,
  pageHeight: number
): Promise<ArrayBuffer | null> {
  if (typeof document === "undefined") return null;
  let fullCanvas: HTMLCanvasElement | null = null;
  let cropCanvas: HTMLCanvasElement | null = null;
  try {
    const isTouchMobile = typeof document !== "undefined"
      && (document.body.classList.contains("sb-phone-mode") || document.body.classList.contains("sb-tablet-mode"));
    const scale = isTouchMobile ? 1.25 : 1.8;
    const viewport = page.getViewport({ scale });
    fullCanvas = document.createElement("canvas");
    fullCanvas.width = Math.floor(viewport.width);
    fullCanvas.height = Math.floor(viewport.height);
    const fullCtx = fullCanvas.getContext("2d");
    if (!fullCtx) return null;

    fullCtx.fillStyle = "#ffffff";
    fullCtx.fillRect(0, 0, fullCanvas.width, fullCanvas.height);
    await page.render({ canvasContext: fullCtx, viewport }).promise;

    const pad = 8;
    const sx = Math.max(0, Math.floor(box.x0 * scale) - pad);
    const sy = Math.max(0, Math.floor((pageHeight - box.y1) * scale) - pad);
    const sw = Math.min(fullCanvas.width - sx, Math.ceil((box.x1 - box.x0) * scale) + pad * 2);
    const sh = Math.min(fullCanvas.height - sy, Math.ceil((box.y1 - box.y0) * scale) + pad * 2);
    if (sw < 60 || sh < 50) return null;

    cropCanvas = document.createElement("canvas");
    cropCanvas.width = sw;
    cropCanvas.height = sh;
    const cropCtx = cropCanvas.getContext("2d");
    if (!cropCtx) return null;

    cropCtx.fillStyle = "#ffffff";
    cropCtx.fillRect(0, 0, sw, sh);
    cropCtx.drawImage(fullCanvas, sx, sy, sw, sh, 0, 0, sw, sh);

    return await new Promise<ArrayBuffer | null>((resolve) => {
      cropCanvas!.toBlob(
        async (blob) => {
          if (!blob) return resolve(null);
          try {
            resolve(await blob.arrayBuffer());
          } catch {
            resolve(null);
          }
        },
        "image/jpeg",
        0.86
      );
    });
  } catch {
    return null;
  } finally {
    if (fullCanvas) { fullCanvas.width = 0; fullCanvas.height = 0; }
    if (cropCanvas) { cropCanvas.width = 0; cropCanvas.height = 0; }
  }
}

/**
 * 清理每页首尾的页眉页脚与孤立页码（如 "•VI•说谎心理学"、"125"），防止跨页断句被页眉打断
 */
function cleanPageRunningHeaderFooter(pageText: string): string {
  const lines = pageText.split(/\r?\n/);
  if (lines.length <= 2) return pageText;
  const isHeaderFooter = (s: string): boolean => {
    const t = s.trim();
    if (!t) return false;
    if (/^\d{1,4}$/.test(t) || /^[IVXLCDM]{1,6}$/i.test(t)) return true;
    if (/^[•·\-—\s]*[IVXLCDM\d]{1,5}[•·\-—\s]+.{2,24}$/i.test(t) && !/^第[一二三四五六七八九十百\d]+[章节篇部]/.test(t)) {
      return true;
    }
    if (/^.{2,24}[•·\-—\s]+[IVXLCDM\d]{1,5}[•·\-—\s]*$/i.test(t) && !/^第[一二三四五六七八九十百\d]+[章节篇部]/.test(t)) {
      return true;
    }
    return false;
  };
  while (lines.length > 1 && !lines[0].trim()) lines.shift();
  if (lines.length > 1 && isHeaderFooter(lines[0])) lines.shift();
  while (lines.length > 1 && !lines[lines.length - 1].trim()) lines.pop();
  if (lines.length > 1 && isHeaderFooter(lines[lines.length - 1])) lines.pop();
  return lines.join("\n");
}

/**
 * macOS 原生 Vision OCR（PDFKit + VNRecognizeTextRequest，Apple 神经网络引擎加速）
 */
async function runMacNativeOcr(
  app: unknown,
  pdfData: ArrayBuffer,
  targetPages: number[],
  onPage?: (cur: number, total: number) => void,
  controller?: OcrController
): Promise<Map<number, string>> {
  const nodeReq = typeof window !== "undefined" ? (window as any).require : null;
  if (!Platform.isDesktopApp || typeof nodeReq !== "function") return new Map();
  const fs = nodeReq("fs");
  const path = nodeReq("path");
  const os = nodeReq("os");
  const childProcess = nodeReq("child_process");

  const tmpDir = os.tmpdir();
  const tmpPdf = path.join(tmpDir, `zhiku-ocr-${Date.now()}.pdf`);
  fs.writeFileSync(tmpPdf, Buffer.from(pdfData));

  // 查找插件目录下的预编译 zhiku-ocr-mac 二进制文件
  let binPath = "";
  try {
    const adapter = (app as any)?.vault?.adapter;
    const basePath = adapter?.getBasePath?.() || (typeof process !== "undefined" ? process.cwd() : "");
    const configDir = (app as any)?.vault?.configDir || ".obsidian";
    const candidates = [
      path.join(basePath, configDir, "plugins", "riyue-tonghui-pro", "zhiku-ocr-mac"),
      path.join(basePath, configDir, "plugins", "riyue-tonghui", "zhiku-ocr-mac"),
      path.join(basePath, configDir, "plugins", "zhiku", "zhiku-ocr-mac"),
      path.join(basePath, configDir, "plugins", "riyue-zhiku", "zhiku-ocr-mac"),
      path.join(tmpDir, "zhiku-ocr-mac")
    ];
    for (const cand of candidates) {
      if (fs.existsSync(cand)) {
        binPath = cand;
        break;
      }
    }
  } catch {}

  const pageMap = new Map<number, string>();
  if (!binPath) {
    try { fs.unlinkSync(tmpPdf); } catch {}
    return pageMap;
  }

  try {
    try { fs.chmodSync(binPath, 0o755); } catch {}
    const pagesArg = targetPages.join(",");
    await new Promise<void>((resolve, reject) => {
      const proc = childProcess.spawn(binPath, [tmpPdf, pagesArg], {
        stdio: ["ignore", "pipe", "pipe"],
      });
      if (controller) {
        controller.activeProcess = proc;
      }
      let buffer = "";
      proc.stdout.on("data", async (chunk: Buffer) => {
        buffer += chunk.toString("utf8");
        while (true) {
          const startMatch = /<<<PAGE:(\d+)\/(\d+):(\d+)>>>\r?\n/.exec(buffer);
          if (!startMatch) break;
          const endIdx = buffer.indexOf("<<<END_PAGE>>>", startMatch.index);
          if (endIdx < 0) break;
          const cur = parseInt(startMatch[1], 10);
          const total = parseInt(startMatch[2], 10);
          const pno = parseInt(startMatch[3], 10);
          const bodyStart = startMatch.index + startMatch[0].length;
          const pageText = buffer.slice(bodyStart, endIdx).trim();
          pageMap.set(pno, cleanPageRunningHeaderFooter(sanitizeSourceText(pageText)));
          onPage?.(cur, total);
          buffer = buffer.slice(endIdx + "<<<END_PAGE>>>".length);

          if (controller) {
            try {
              if (controller.isPaused) {
                try { proc.kill("SIGSTOP"); } catch {}
                await controller.waitIfPaused();
                try { proc.kill("SIGCONT"); } catch {}
              }
              if (controller.isCancelled) {
                try { proc.kill("SIGKILL"); } catch {}
                reject(new Error("OCR_CANCELLED"));
                return;
              }
            } catch (e) {
              try { proc.kill("SIGKILL"); } catch {}
              reject(e);
              return;
            }
          }
        }
      });
      proc.on("error", (err: Error) => reject(err));
      proc.on("close", (code: number) => {
        if (controller?.isCancelled) {
          reject(new Error("OCR_CANCELLED"));
        } else {
          resolve();
        }
      });
    });
  } finally {
    try { fs.unlinkSync(tmpPdf); } catch {}
  }
  return pageMap;
}

/**
 * Windows 10/11 原生 Windows.Media.Ocr.OcrEngine 识别（免安装第三方软件，离线本地运行）
 */
async function runWindowsNativeOcr(
  doc: any,
  targetPages: number[],
  onPage?: (cur: number, total: number) => void,
  controller?: OcrController
): Promise<Map<number, string>> {
  const nodeReq = typeof window !== "undefined" ? (window as any).require : null;
  if (!Platform.isDesktopApp || typeof nodeReq !== "function") return new Map();
  const fs = nodeReq("fs");
  const path = nodeReq("path");
  const os = nodeReq("os");
  const childProcess = nodeReq("child_process");

  const pageMap = new Map<number, string>();
  if (typeof document === "undefined" || !targetPages.length) return pageMap;

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "zhiku-win-ocr-"));
  const psScriptPath = path.join(tmpDir, "ocr.ps1");

  const psScript = `
param([string]$ImageDir)
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Media.Ocr.OcrEngine, Windows.Foundation, ContentType = WindowsRuntime]
$null = [Windows.Graphics.Imaging.BitmapDecoder, Windows.Foundation, ContentType = WindowsRuntime]
$null = [Windows.Storage.StorageFile, Windows.Storage, ContentType = WindowsRuntime]

function Await($WinRtTask, $ResultType) {
  $asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation\`1' })[0]
  $asTask = $asTaskGeneric.MakeGenericMethod($ResultType)
  $netTask = $asTask.Invoke($null, @($WinRtTask))
  $netTask.Wait(-1) | Out-Null
  return $netTask.Result
}

$engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
if ($null -eq $engine) {
  $lang = New-Object Windows.Globalization.Language("zh-Hans-CN")
  $engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage($lang)
}

Get-ChildItem -Path $ImageDir -Filter "page_*.png" | Sort-Object Name | ForEach-Object {
  $pno = ($_.BaseName -replace "page_0*", "")
  $file = Await ([Windows.Storage.StorageFile]::GetFileFromPathAsync($_.FullName)) ([Windows.Storage.StorageFile])
  $stream = Await ($file.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
  $decoder = Await ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
  $bitmap = Await ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
  $result = Await ($engine.RecognizeAsync($bitmap)) ([Windows.Media.Ocr.OcrResult])
  Write-Output "<<<PAGE:$pno>>>"
  foreach ($line in $result.Lines) {
    Write-Output ($line.Text -replace "\\s+", "")
  }
  Write-Output "<<<END_PAGE>>>"
  $stream.Dispose()
}
`;
  fs.writeFileSync(psScriptPath, psScript, "utf8");

  try {
    // 分批渲染页面为 PNG 并调用 Windows.Media.Ocr
    const batchSize = 8;
    for (let offset = 0; offset < targetPages.length; offset += batchSize) {
      if (controller) {
        if (controller.isCancelled) throw new Error("OCR_CANCELLED");
        if (controller.isPaused) await controller.waitIfPaused();
      }
      const slice = targetPages.slice(offset, offset + batchSize);
      for (let i = 0; i < slice.length; i++) {
        const pno = slice[i];
        onPage?.(offset + i + 1, targetPages.length);
        const page = await doc.getPage(pno);
        const vp = page.getViewport({ scale: 1.75 });
        const canvas = document.createElement("canvas");
        canvas.width = Math.floor(vp.width);
        canvas.height = Math.floor(vp.height);
        const ctx = canvas.getContext("2d");
        if (!ctx) continue;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport: vp }).promise;
        const blob: Blob | null = await new Promise((r) => canvas.toBlob(r, "image/png"));
        if (blob) {
          const buf = Buffer.from(await blob.arrayBuffer());
          const imgPath = path.join(tmpDir, `page_${String(pno).padStart(5, "0")}.png`);
          fs.writeFileSync(imgPath, buf);
        }
      }
      const out = childProcess.execFileSync(
        "powershell.exe",
        ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", psScriptPath, "-ImageDir", tmpDir],
        { encoding: "utf8", maxBuffer: 32 * 1024 * 1024 }
      );
      const reg = /<<<PAGE:(\d+)>>>\r?\n([\s\S]*?)<<<END_PAGE>>>/g;
      let m: RegExpExecArray | null;
      while ((m = reg.exec(out)) !== null) {
        const pno = parseInt(m[1], 10);
        pageMap.set(pno, cleanPageRunningHeaderFooter(sanitizeSourceText(m[2].trim())));
      }
      // 清理本批次图片
      for (const f of fs.readdirSync(tmpDir)) {
        if (f.startsWith("page_")) {
          try { fs.unlinkSync(path.join(tmpDir, f)); } catch {}
        }
      }
    }
  } catch (e) {
    console.warn("Windows 原生 OCR 调用异常：", e);
  } finally {
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch {}
  }
  return pageMap;
}

/**
 * 检测双层 PDF 是否自带低质量旧版 OCR 隐藏文本层（如 ABBYY 错认“靈鼠/獐/獲/I”等）
 */
function hasCorruptedOcrTextLayer(parts: string[], creatorProducer: string): boolean {
  const isKnownOcrTool = /ABBYY|FineReader|ClearScan|Acrobat Capture|OmniPage|ScanTailor|PaperScan|CAJViewer|Readiris/i.test(
    creatorProducer
  );
  const sample = parts.join("\n").slice(0, 50000);
  const replacementGlitches = (sample.match(/\ufffd/g) || []).length;
  const barGlitches = (sample.match(/[\u4e00-\u9fff][I|][\u4e00-\u9fff]/g) || []).length;
  const classicMistakes = (
    sample.match(/(?:靈鼠|贓鼠|巖鼠|靂鼠|鰻鼠|哪啡|去版社|方肠社|西格紫德|作者介幻)/g) || []
  ).length;
  if (replacementGlitches >= 3) return true;
  if (isKnownOcrTool && (barGlitches >= 2 || classicMistakes >= 1)) return true;
  if (barGlitches >= 4 || classicMistakes >= 2) return true;
  return false;
}

export async function extractPdfText(
  app: unknown,
  data: ArrayBuffer,
  onPage?: (cur: number, total: number, stage?: "text" | "ocr") => void,
  controller?: OcrController
): Promise<string> {
  ensureWorker(app);
  lastExtractedFigures = new Map<string, ArrayBuffer>();

  const bufferCopy = data.slice(0);
  const doc = await pdfjsLib.getDocument({ data: bufferCopy }).promise;
  let pdfCreatorProducer = "";
  try {
    const meta = await (doc as any).getMetadata?.();
    const info = (meta?.info || {}) as Record<string, unknown>;
    pdfCreatorProducer = `${String(info.Creator || "")} ${String(info.Producer || "")}`.trim();
  } catch {}
  const parts: string[] = new Array(doc.numPages).fill("");
  const emptyPageNumbers: number[] = [];
  let totalFiguresSaved = 0;

  for (let i = 1; i <= doc.numPages; i++) {
    if (controller) {
      if (controller.isCancelled) throw new Error("OCR_CANCELLED");
      if (controller.isPaused) await controller.waitIfPaused();
    }
    onPage?.(i, doc.numPages, "text");
    const page = await doc.getPage(i);
    const view: number[] = page.view || [0, 0, 595, 842];
    const pageWidth = Math.max(1, (view[2] || 595) - (view[0] || 0));
    const pageHeight = Math.max(1, (view[3] || 842) - (view[1] || 0));

    // 1. 检测该页中的正文插图/图表包围盒（最多保留全书 80 张核心插图）
    const figBoxes =
      totalFiguresSaved < 80 ? await detectPageFigureBoxes(page, pageWidth, pageHeight) : [];

    // 2. 提取文字并执行「图文空间隔离」：凡落在插图框内部的零散文字绝不混入正文流
    const tc = await page.getTextContent();
    interface TextLineItem {
      y: number;
      text: string;
    }
    const linesByY: TextLineItem[] = [];
    let currentLine = "";
    let currentY = pageHeight;
    let previous: { y: number; end: number } | null = null;

    for (const item of tc.items) {
      const it = item as { str?: string; transform?: number[]; width?: number; hasEOL?: boolean };
      if (typeof it.str !== "string") continue;
      const cleanedStr = sanitizeSourceText(it.str);
      if (!cleanedStr) continue;

      const y = it.transform?.[5];
      const x = it.transform?.[4];

      // 空间包围盒隔离：检查该文字坐标是否落入插图内部区域
      if (x !== undefined && y !== undefined && figBoxes.length > 0) {
        const insideFig = figBoxes.some(
          (b) => x >= b.x0 + 4 && x <= b.x1 - 4 && y >= b.y0 + 4 && y <= b.y1 - 4
        );
        if (insideFig) continue;
      }

      if (
        previous &&
        y !== undefined &&
        Math.abs(y - previous.y) > Math.max(2, Math.abs(it.transform?.[3] || 0) * 0.5)
      ) {
        if (currentLine.trim()) {
          linesByY.push({ y: currentY, text: currentLine.trim() });
        }
        currentLine = "";
        currentY = y;
      } else if (
        previous &&
        x !== undefined &&
        x - previous.end > 1 &&
        /[a-zA-Z0-9]$/.test(currentLine) &&
        /^[a-zA-Z0-9]/.test(cleanedStr)
      ) {
        currentLine += " ";
      }
      if (!currentLine && y !== undefined) currentY = y;
      currentLine += cleanedStr;
      if (it.hasEOL && currentLine.trim()) {
        linesByY.push({ y: currentY, text: currentLine.trim() });
        currentLine = "";
      }
      previous = y !== undefined && x !== undefined ? { y, end: x + (it.width || 0) } : null;
    }
    if (currentLine.trim()) {
      linesByY.push({ y: currentY, text: currentLine.trim() });
    }

    // 3. 若当前页有正文文字且检测到有效插图，裁剪插图并按 Y 坐标插入占位标记
    if (linesByY.length > 0 && figBoxes.length > 0) {
      const usedCaptionIndices = new Set<number>();
      for (let fIdx = 0; fIdx < figBoxes.length; fIdx++) {
        const box = figBoxes[fIdx];
        // 寻找紧邻插图下方或上方的图注行（如 "图 1-1 xxx" / "表 2-1 xxx"）
        let cap = "";
        for (let li = 0; li < linesByY.length; li++) {
          if (usedCaptionIndices.has(li)) continue;
          const lt = linesByY[li].text;
          const ly = linesByY[li].y;
          if (
            Math.abs(ly - box.y0) < 48 ||
            Math.abs(ly - box.y1) < 48
          ) {
            if (/^(?:图|表|Fig\.?|Figure)\s*[\d一二三四五六七八九十]+(?:[-.．—]\d+)?/i.test(lt) && lt.length <= 45) {
              cap = lt.replace(/[|\[\]]/g, " ").trim();
              usedCaptionIndices.add(li);
              break;
            }
          }
        }

        const jpegBuf = await cropPageFigureToJpeg(page, box, pageHeight);
        if (jpegBuf && jpegBuf.byteLength > 1500) {
          const relPath = `figs/p${i}_${fIdx + 1}.jpg`;
          lastExtractedFigures.set(relPath, jpegBuf);
          totalFiguresSaved++;
          linesByY.push({
            y: box.y0,
            text: `[[FIG:${relPath}|${cap}]]`,
          });
        }
      }
      const filteredLines = linesByY
        .filter((_, idx) => !usedCaptionIndices.has(idx))
        .sort((a, b) => b.y - a.y)
        .map((x) => x.text);
      const pageStr = cleanPageRunningHeaderFooter(filteredLines.join("\n"));
      assertReadable(pageStr, `PDF 第 ${i} 页`);
      if (!pageStr.replace(/\[\[FIG:[^\]]+\]\]/g, "").trim()) emptyPageNumbers.push(i);
      parts[i - 1] = cleanPartPage(pageStr.trim());
    } else {
      const rawLine = linesByY.map((x) => x.text).join("\n");
      const pageStr = cleanPageRunningHeaderFooter(rawLine);
      assertReadable(pageStr, `PDF 第 ${i} 页`);
      if (pageStr.trim().length < 10) emptyPageNumbers.push(i);
      parts[i - 1] = cleanPartPage(pageStr.trim());
    }
  }

  const totalExtractedChars = parts.join("").replace(/\[\[FIG:[^\]]+\]\]/g, "").trim().length;
  const emptyRatio = doc.numPages > 0 ? emptyPageNumbers.length / doc.numPages : 0;
  const corruptedLayer = totalExtractedChars >= 600 && hasCorruptedOcrTextLayer(parts, pdfCreatorProducer);

  // 4. 判断是否为扫描版 PDF（缺失文字层，或自带低质量旧版 OCR 文本层的双层 PDF）：自动启动本机高精 OCR 重识
  const needsEmptyOcr =
    totalExtractedChars < 600 ||
    (doc.numPages >= 4 && emptyRatio > 0.6 && totalExtractedChars < doc.numPages * 120);

  if ((needsEmptyOcr && emptyPageNumbers.length > 0) || corruptedLayer) {
    const targetPages = corruptedLayer
      ? Array.from({ length: doc.numPages }, (_, idx) => idx + 1)
      : emptyPageNumbers;
    const platform = typeof process !== "undefined" ? process.platform : "";
    let ocrMap = new Map<number, string>();
    if (platform === "darwin") {
      ocrMap = await runMacNativeOcr(app, data, targetPages, (c, t) => onPage?.(c, t, "ocr"), controller);
    } else if (platform === "win32") {
      ocrMap = await runWindowsNativeOcr(doc, targetPages, (c, t) => onPage?.(c, t, "ocr"), controller);
    }
    for (const [pno, ocrText] of ocrMap.entries()) {
      if (ocrText && pno >= 1 && pno <= doc.numPages) {
        parts[pno - 1] = cleanPartPage(ocrText);
      }
    }
  }

  const finalJoined = parts.filter(Boolean).join("\n\n");
  if (finalJoined.replace(/\[\[FIG:[^\]]+\]\]/g, "").trim().length < 200) {
    const platform = typeof process !== "undefined" ? process.platform : "";
    if (platform !== "darwin" && platform !== "win32") {
      throw new Error("当前移动设备暂不支持离线 OCR 识别纯图片扫描版 PDF，请先在电脑端拆解后同步阅读，或导入带有可选文字层的 PDF / EPUB。");
    }
    throw new Error("PDF 缺少可用文字层，且未能识别出有效文本。");
  }
  return finalJoined;
}

/**
 * 自动提取 PDF 第 1 页作为图书高清封面（JPEG 格式）
 */
export async function extractPdfCover(
  app: unknown,
  data: ArrayBuffer,
  maxWidth = 600
): Promise<ArrayBuffer | null> {
  ensureWorker(app);
  try {
    const bufferCopy = data.slice(0);
    const doc = await pdfjsLib.getDocument({ data: bufferCopy }).promise;
    if (doc.numPages < 1) return null;
    const page = await doc.getPage(1);
    const unscaledViewport = page.getViewport({ scale: 1.0 });
    const scale = Math.min(2.5, Math.max(0.8, maxWidth / unscaledViewport.width));
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement("canvas");
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({
      canvasContext: ctx,
      viewport: viewport,
    }).promise;

    return await new Promise<ArrayBuffer | null>((resolve) => {
      canvas.toBlob(
        async (blob) => {
          if (!blob) {
            resolve(null);
            return;
          }
          try {
            const buf = await blob.arrayBuffer();
            resolve(buf);
          } catch {
            resolve(null);
          }
        },
        "image/jpeg",
        0.88
      );
    });
  } catch (e) {
    console.warn("自动提取 PDF 封面失败：", e);
    return null;
  }
}
