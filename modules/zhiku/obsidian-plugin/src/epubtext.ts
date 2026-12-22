// EPUB 文字层提取（纯内置实现，不依赖额外 npm 包）
// EPUB 本质是 ZIP 文件；使用 Node.js 内置 zlib 解压，DOMParser 解析 XML/XHTML 内容。
// 此文件只在 Obsidian Desktop（Electron 环境）中运行。

/* eslint-disable @typescript-eslint/no-explicit-any */

// ---------- 最小 ZIP 解析器 ----------
// 在 Obsidian Desktop 的 Electron 环境中，require('zlib') 始终可用。
declare const require: (id: string) => any;

let lastExtractedEpubFigures = new Map<string, ArrayBuffer>();

/** 获取最近一次 extractEpubText 提取出的正文插图（相对路径如 "figs/epub_1.jpg" -> 图片字节）。 */
export function getLastExtractedEpubFigures(): Map<string, ArrayBuffer> {
  return lastExtractedEpubFigures;
}

interface ZipEntry {
  compMethod: number;  // 0 = stored, 8 = deflate
  compSize: number;
  lfhOffset: number;
}

interface ZipArchive {
  files: Record<string, ZipEntry>;
  read: (entry: ZipEntry) => Buffer;
}

export function parseZip(buf: Buffer): ZipArchive {
  // 从末部找 End Of Central Directory (EOCD)
  let eocdOffset = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65558); i--) {
    if (buf[i] === 0x50 && buf[i + 1] === 0x4b && buf[i + 2] === 0x05 && buf[i + 3] === 0x06) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) throw new Error("无法识别为 ZIP/EPUB 文件（找不到 EOCD 签名）");

  const cdCount = buf.readUInt16LE(eocdOffset + 8);
  const cdOffset = buf.readUInt32LE(eocdOffset + 16);
  const files: Record<string, ZipEntry> = {};
  let off = cdOffset;

  for (let i = 0; i < cdCount; i++) {
    if (buf.readUInt32LE(off) !== 0x02014b50) break;
    const compMethod = buf.readUInt16LE(off + 10);
    const compSize = buf.readUInt32LE(off + 20);
    const fnLen = buf.readUInt16LE(off + 28);
    const extraLen = buf.readUInt16LE(off + 30);
    const commentLen = buf.readUInt16LE(off + 32);
    const lfhOffset = buf.readUInt32LE(off + 42);
    const name = buf.toString("utf8", off + 46, off + 46 + fnLen);
    files[name] = { compMethod, compSize, lfhOffset };
    off += 46 + fnLen + extraLen + commentLen;
  }

  const zlib = require("zlib");
  const read = (entry: ZipEntry): Buffer => {
    const h = entry.lfhOffset;
    const fnLen = buf.readUInt16LE(h + 26);
    const extraLen2 = buf.readUInt16LE(h + 28);
    const dataOff = h + 30 + fnLen + extraLen2;
    const data = buf.slice(dataOff, dataOff + entry.compSize);
    if (entry.compMethod === 0) return data;
    if (entry.compMethod === 8) return zlib.inflateRawSync(data);
    throw new Error(`不支持的压缩格式 method=${entry.compMethod}，请使用其他工具转换此 EPUB`);
  };

  return { files, read };
}

// ---------- XML/HTML 纯文本提取 ----------
function stripTags(xml: string): string {
  // 1. 移除 head、style、script、注释，避免把 <title> 重复插在每章开头
  return xml
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(?:head|style|script)\b[^>]*>[\s\S]*?<\/(?:head|style|script)>/gi, "")
    // 2. 块级标签转为换行，保留章节标题独立成行与自然段边界
    .replace(/<\/?(?:h[1-6]|p|div|br|li|ul|ol|blockquote|section|article|header|footer|tr|hr)\b[^>]*\/?>/gi, "\n")
    // 3. 其余行内标签直接剥离（不加多余空格，防止把中文词句劈散）
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;|&#160;|&#xa0;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&apos;|&#39;/gi, "'")
    .replace(/&ldquo;/gi, "“")
    .replace(/&rdquo;/gi, "”")
    .replace(/&lsquo;/gi, "‘")
    .replace(/&rsquo;/gi, "’")
    .replace(/&mdash;/gi, "——")
    .replace(/&ndash;/gi, "–")
    .replace(/&hellip;/gi, "……")
    .replace(/&middot;/gi, "·")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .replace(/&#(\d+);/g, (_, n) => {
      const code = Number(n);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .replace(/[ \t\f\v]+/g, " ")
    .replace(/\n[ \t]+/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// 从 OPF 中提取 spine 的 itemref 顺序和 manifest 的 item 路径
function parseOpf(opfXml: string, opfDir: string): string[] {
  // manifest: id → href
  const manifest: Record<string, string> = {};
  for (const m of opfXml.matchAll(/<item[^>]+id="([^"]+)"[^>]+href="([^"]+)"[^>]*\/?>|<item[^>]+href="([^"]+)"[^>]+id="([^"]+)"[^>]*\/?>/g)) {
    const id = m[1] || m[4];
    const href = m[2] || m[3];
    if (id && href) manifest[id] = href;
  }
  // spine: itemref idref 顺序
  const spineMatch = opfXml.match(/<spine[\s\S]*?>([\s\S]*?)<\/spine>/);
  const spineContent = spineMatch?.[1] ?? "";
  const paths: string[] = [];
  for (const ref of spineContent.matchAll(/idref="([^"]+)"/g)) {
    const href = manifest[ref[1]];
    if (href) {
      // href 相对于 OPF 文件所在目录
      const full = opfDir ? `${opfDir}/${href}` : href;
      // 规范化路径（去掉 ./，解析 ../）
      paths.push(normalizePath(full));
    }
  }
  return paths;
}

function normalizePath(p: string): string {
  const parts = p.split("/");
  const res: string[] = [];
  for (const part of parts) {
    if (part === "..") res.pop();
    else if (part !== ".") res.push(part);
  }
  return res.join("/");
}

/** 读取 EPUB 自带的封面；不把正文插图误当封面。 */
export function extractEpubCover(data: ArrayBuffer): { bytes: ArrayBuffer; ext: "jpg" | "png" | "webp" } | null {
  const archive = parseZip(Buffer.from(data));
  const container = archive.files["META-INF/container.xml"];
  if (!container) return null;
  const opfPath = archive.read(container).toString("utf8").match(/full-path="([^"]+)"/)?.[1];
  if (!opfPath || !archive.files[opfPath]) return null;
  const opf = archive.read(archive.files[opfPath]).toString("utf8");
  const opfDir = opfPath.includes("/") ? opfPath.slice(0, opfPath.lastIndexOf("/")) : "";
  const coverId = opf.match(/<meta\b[^>]*name=["']cover["'][^>]*content=["']([^"']+)["']/i)?.[1]
    || opf.match(/<meta\b[^>]*content=["']([^"']+)["'][^>]*name=["']cover["']/i)?.[1];
  const items = [...opf.matchAll(/<item\b[^>]*>/gi)].map(([tag]) => ({
    id: tag.match(/\bid=["']([^"']+)["']/i)?.[1] || "",
    href: tag.match(/\bhref=["']([^"']+)["']/i)?.[1] || "",
    type: tag.match(/\bmedia-type=["']([^"']+)["']/i)?.[1] || "",
    properties: tag.match(/\bproperties=["']([^"']+)["']/i)?.[1] || "",
  }));
  const item = items.find((x) => x.id === coverId && x.type.startsWith("image/"))
    || items.find((x) => x.properties.split(/\s+/).includes("cover-image") && x.type.startsWith("image/"))
    || items.find((x) => /cover/i.test(x.id + " " + x.href) && x.type.startsWith("image/"));
  if (!item) return null;
  const path = normalizePath(`${opfDir}/${decodeURIComponent(item.href.split("#")[0])}`);
  const entry = archive.files[path];
  if (!entry || entry.compSize > 15_000_000) return null;
  const ext = /png/i.test(item.type) ? "png" : /webp/i.test(item.type) ? "webp" : "jpg";
  const cover = archive.read(entry);
  if (!cover.length || cover.length > 15_000_000) return null;
  const bytes = new Uint8Array(cover.length);
  bytes.set(cover);
  return { bytes: bytes.buffer, ext };
}

// ---------- 主入口 ----------
/**
 * 从 EPUB ArrayBuffer 中提取纯文本。
 * 返回各章节拼接后的字符串，保留段落换行。
 */
export async function extractEpubText(data: ArrayBuffer): Promise<string> {
  const buf = Buffer.from(data);
  let archive: ZipArchive;
  try {
    archive = parseZip(buf);
  } catch (e) {
    throw new Error(`EPUB 格式错误：${(e as Error).message}`);
  }

  // 1. 找 META-INF/container.xml → OPF 路径
  const containerEntry = archive.files["META-INF/container.xml"];
  if (!containerEntry) throw new Error("不是有效的 EPUB 文件（缺少 META-INF/container.xml）");
  const containerXml = archive.read(containerEntry).toString("utf8");
  const opfMatch = containerXml.match(/full-path="([^"]+)"/);
  if (!opfMatch) throw new Error("无法从 container.xml 中读取 OPF 路径");
  const opfPath = opfMatch[1];
  const opfDir = opfPath.includes("/") ? opfPath.slice(0, opfPath.lastIndexOf("/")) : "";

  // 2. 读取 OPF 文件
  const opfEntry = archive.files[opfPath];
  if (!opfEntry) throw new Error(`找不到 OPF 文件：${opfPath}`);
  const opfXml = archive.read(opfEntry).toString("utf8");

  // 3. 解析 spine 顺序
  const spinePaths = parseOpf(opfXml, opfDir);
  if (spinePaths.length === 0) throw new Error("EPUB spine 为空，无法提取章节内容");

  // 4. 依次提取每个 spine 文件的文本与正文插图
  lastExtractedEpubFigures = new Map<string, ArrayBuffer>();
  const exportedByArchivePath = new Map<string, string>();
  let figCounter = 0;

  const injectEpubImages = (html: string, spinePath: string): string => {
    const spineDir = spinePath.includes("/") ? spinePath.slice(0, spinePath.lastIndexOf("/")) : "";
    const resolveHref = (rawHref: string): string => {
      const clean = decodeURIComponent(rawHref.split("#")[0].split("?")[0]).trim();
      if (!clean || /^https?:|^data:/i.test(clean)) return "";
      const full = clean.startsWith("/") ? clean.slice(1) : (spineDir ? `${spineDir}/${clean}` : clean);
      return normalizePath(full);
    };
    const replaceImg = (tag: string, src: string, alt: string): string => {
      const arcPath = resolveHref(src);
      if (!arcPath) return "";
      const fileName = arcPath.split("/").pop()?.toLowerCase() || "";
      if (/^(?:cover|logo|icon|badge|spacer|line|bullet)\b/i.test(fileName)) return "";
      const entry = archive.files[arcPath];
      if (!entry) return "";
      let relPath = exportedByArchivePath.get(arcPath);
      if (!relPath) {
        try {
          const imgBuf = archive.read(entry);
          // 跳过小装饰图标（< 4KB）或超大异常图（> 15MB）
          if (!imgBuf || imgBuf.length < 4096 || imgBuf.length > 15_000_000) return "";
          if (figCounter >= 120) return "";
          const extMatch = /\.([a-z0-9]+)$/i.exec(fileName);
          const ext = extMatch ? extMatch[1].toLowerCase().replace("jpeg", "jpg") : "jpg";
          if (!["jpg", "png", "webp", "gif", "svg"].includes(ext)) return "";
          figCounter++;
          relPath = `figs/epub_${figCounter}.${ext}`;
          const ab = new Uint8Array(imgBuf.length);
          ab.set(imgBuf);
          lastExtractedEpubFigures.set(relPath, ab.buffer);
          exportedByArchivePath.set(arcPath, relPath);
        } catch {
          return "";
        }
      }
      const cleanAlt = (alt || "").replace(/[\r\n|\[\]]+/g, " ").trim().slice(0, 80);
      return `\n\n[[FIG:${relPath}|${cleanAlt}]]\n\n`;
    };

    return html
      .replace(/<img\b([^>]*)>/gi, (m, attrs) => {
        const src = /\bsrc=["']([^"']+)["']/i.exec(attrs)?.[1] || "";
        const alt = /\balt=["']([^"']*)["']/i.exec(attrs)?.[1] || "";
        return replaceImg(m, src, alt) || m;
      })
      .replace(/<image\b([^>]*)>/gi, (m, attrs) => {
        const src = /\b(?:xlink:)?href=["']([^"']+)["']/i.exec(attrs)?.[1] || "";
        return replaceImg(m, src, "") || m;
      });
  };

  const parts: string[] = [];
  let foundAny = false;
  for (const path of spinePaths) {
    const entry = archive.files[path];
    if (!entry) continue;
    const xmlContent = injectEpubImages(archive.read(entry).toString("utf8"), path);
    const text = stripTags(xmlContent).trim();
    if (text.length > 20) {
      parts.push(text);
      foundAny = true;
    }
  }

  if (!foundAny) {
    throw new Error(
      "EPUB 内容为空或全部为图片页面（本工具只支持有文字层的 EPUB，图片版或漫画型 EPUB 无法直接拆解）"
    );
  }

  const result = parts.join("\n\n");
  if (result.trim().length < 200) {
    throw new Error("EPUB 提取到的文字内容不足 200 字符，可能是加密 EPUB 或纯图片 EPUB，请先检查文件是否可正常阅读");
  }
  return result;
}
