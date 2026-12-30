// 智库 · Obsidian 插件入口
import { applyCssProps, setCssPropImportant, setSafeHtml } from "../../../../src/utils/safe-dom";
import { App, FileSystemAdapter, FuzzySuggestModal, Modal, Notice, Plugin, TFile } from "obsidian";
import { SecondBrainView, VIEW_TYPE_ZHIKU, BOOK_COVER_FILES } from "./view";
import { DEFAULT_HOW_TO_READ_COVER_DATA_URI } from "./default-book-cover";
import { applyTheme } from "./theme";
import { SecondBrainSettingTab } from "./settings";
import { AISettings, DEFAULT_SETTINGS, BACKEND_PRESETS, chatCompletion, hasAIConfiguration, isLocalAI } from "./ai";
import { dissectText, DissectCheckpoint, DissectStorage, sha256 } from "./dissect";
import { extractJson } from "./normalize";
import { DATA_DIR, loadBooks, loadSkills, saveBook, commitBookSkills } from "./store";
import { exportBookMarkdown, exportAllBooksMarkdown } from "./markdownExport";
import { getZhikuExportDir } from "./vaultNotes";
import { canUseFreeBookOrDissect, FREE_DISSECT_LIMIT, openProUpgradeModal, recordFreeDissectUsage } from "../../../../src/pro-gate";
import { IS_PERSONAL } from "../../../../src/edition";
import { runPostDissect } from "./post";
import { extractPdfText, extractPdfCover, getLastExtractedPdfFigures, createOcrController, OcrController } from "./pdftext";
import { extractEpubText, extractEpubCover, getLastExtractedEpubFigures, parseZip } from "./epubtext";
import { extractDocxText, extractHtmlText } from "./doctext";
import { bumpActivity } from "./activity";
import { autoExtractChapters } from "./structure";
import { sanitizeSourceText } from "./sourceQuality";

const TEXT_EXT = /\.(md|markdown|txt|pdf|epub|docx|html|htm)$/i;

interface PickedBookFile {
  name: string;
  path: string;
  buffer: ArrayBuffer;
}

/**
 * 弹出本地文件选择器（优先 Electron 原生对话框，降级为 HTML input[type=file]）
 * 支持选择电脑中任意位置的 PDF、EPUB、TXT、MD 电子书，无需提前放入 vault。
 */
async function pickLocalBookFile(): Promise<PickedBookFile | null> {
  // 1. 尝试 Electron 原生对话框（支持桌面端直接选择任意本地磁盘文件）
  try {
    const electron =
      (window as any).require?.("@electron/remote") ||
      (window as any).require?.("electron");
    const dialog = electron?.dialog || electron?.remote?.dialog;
    if (dialog && typeof dialog.showOpenDialog === "function") {
      const res = await dialog.showOpenDialog({
        title: "选择电子书与文档（PDF / EPUB / Word / TXT / MD / HTML）",
        buttonLabel: "选择文档",
        filters: [
          { name: "电子书与文档", extensions: ["pdf", "epub", "docx", "txt", "md", "markdown", "html", "htm"] },
          { name: "Word 文档 (*.docx)", extensions: ["docx"] },
          { name: "EPUB 电子书 (*.epub)", extensions: ["epub"] },
          { name: "PDF 文档 (*.pdf)", extensions: ["pdf"] },
          { name: "文本文档 (*.txt, *.md)", extensions: ["txt", "md", "markdown"] },
          { name: "网页文档 (*.html, *.htm)", extensions: ["html", "htm"] },
          { name: "所有文件 (*.*)", extensions: ["*"] },
        ],
        properties: ["openFile"],
      });
      if (!res.canceled && res.filePaths && res.filePaths.length > 0) {
        const filePath = res.filePaths[0];
        const fs = (window as any).require?.("fs");
        const pathMod = (window as any).require?.("path");
        if (fs && fs.readFileSync) {
          const nodeBuf = fs.readFileSync(filePath);
          const arrayBuf = nodeBuf.buffer.slice(
            nodeBuf.byteOffset,
            nodeBuf.byteOffset + nodeBuf.byteLength
          );
          const fileName = pathMod
            ? pathMod.basename(filePath)
            : filePath.split(/[/\\]/).pop() || "book";
          return { name: fileName, path: filePath, buffer: arrayBuf };
        }
      } else {
        return null;
      }
    }
  } catch (err) {
    console.warn("Electron dialog.showOpenDialog 不可用，回退至 input[type=file]", err);
  }

  // 2. DOM 原生 input[type=file] 回退
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".pdf,.epub,.docx,.txt,.md,.markdown,.html,.htm";
    applyCssProps(input, { "display": "none" });
    document.body.appendChild(input);

    let finished = false;
    const cleanup = () => {
      if (input.parentNode) input.parentNode.removeChild(input);
    };

    input.addEventListener("change", async () => {
      if (finished) return;
      finished = true;
      try {
        const file = input.files?.[0];
        if (!file) {
          resolve(null);
          return;
        }
        const buf = await file.arrayBuffer();
        const fullPath = (file as any).path || file.name;
        resolve({
          name: file.name,
          path: fullPath,
          buffer: buf,
        });
      } catch (err) {
        console.error("读取选择的文件失败", err);
        resolve(null);
      } finally {
        cleanup();
      }
    });

    input.addEventListener("cancel", () => {
      if (finished) return;
      finished = true;
      cleanup();
      resolve(null);
    });

    input.click();
  });
}

export type BookProgressCallback = (
  cur: number,
  total: number,
  message: string,
  stage?: "extract" | "ocr" | "epub" | "txt"
) => void;

/**
 * 统一提取文件文本，涵盖 PDF、EPUB、TXT、MD。
 * 针对不支持格式、加密、空文件、纯图片扫描版抛出友好且明确的中文错误。
 */
async function extractBookText(
  app: App,
  fileName: string,
  rawBytes: ArrayBuffer,
  onProgress: BookProgressCallback,
  ocrController?: OcrController
): Promise<string> {
  const ext = (fileName.split(".").pop() || "").toLowerCase();
  if (ext === "doc") {
    throw new Error("暂不支持旧版 .doc 二进制格式，请先用 Word 或 WPS 另存为 .docx 后再导入。");
  }
  if (!["pdf", "epub", "docx", "txt", "md", "markdown", "html", "htm"].includes(ext)) {
    throw new Error(`不支持该文件格式（.${ext}）。目前支持 PDF、EPUB、Word (.docx)、TXT、Markdown (.md) 与 HTML 网页格式。`);
  }
  if (rawBytes.byteLength === 0) {
    throw new Error("文件内容为空（0 字节），无法进行拆解。");
  }

  if (ext === "pdf") {
    onProgress(0, 0, "正在读取 PDF 文件结构…", "extract");
    try {
      const text = await extractPdfText(
        app,
        rawBytes,
        (cur, total, stage) => {
          if (stage === "ocr") {
            onProgress(cur, total, `正在 OCR 识别文字（第 ${cur}/${total} 页）…`, "ocr");
          } else {
            onProgress(cur, total, `正在提取页面文字与插图（第 ${cur}/${total} 页）…`, "extract");
          }
        },
        ocrController
      );
      return text;
    } catch (err: any) {
      const msg = err?.message || String(err);
      if (msg === "OCR_CANCELLED" || /已终止|已取消/i.test(msg)) {
        throw new Error("OCR_CANCELLED");
      }
      if (/password|encrypted/i.test(msg)) {
        throw new Error("该 PDF 文件受密码保护或已加密，请先去除密码后再导入拆解。");
      }
      if (/缺少可用文字层|没有提取到文字|扫描/i.test(msg)) {
        throw new Error("该 PDF 缺少可用文字层（可能是纯图片扫描版）。扫描版需要进行 OCR 文字识别，请先转为文字版 PDF 或 TXT 再拆解。");
      }
      throw new Error(`PDF 解析失败：${msg}`);
    }
  }

  if (ext === "epub") {
    onProgress(0, 1, "正在解析 EPUB 电子书结构与文字…", "epub");
    try {
      const content = await extractEpubText(rawBytes);
      onProgress(1, 1, "EPUB 解析完毕", "epub");
      return content;
    } catch (err: any) {
      throw new Error(`EPUB 解析失败：${err?.message || String(err)}`);
    }
  }

  if (ext === "docx") {
    onProgress(0, 1, "正在解析 Word (.docx) 文档结构与文字…", "txt");
    try {
      const content = extractDocxText(rawBytes, parseZip);
      onProgress(1, 1, "Word 文档解析完毕", "txt");
      return content;
    } catch (err: any) {
      throw new Error(`Word 解析失败：${err?.message || String(err)}`);
    }
  }

  // txt / md / markdown / html / htm
  onProgress(0, 1, ext === "html" || ext === "htm" ? "正在提取 HTML 网页正文…" : "正在读取文本内容…", "txt");
  let content = "";
  try {
    content = new TextDecoder("utf-8", { fatal: true }).decode(rawBytes);
  } catch {
    try {
      content = new TextDecoder("gb18030").decode(rawBytes);
    } catch (e: any) {
      throw new Error(`文本文件解码失败，无法识别编码（建议保存为 UTF-8 格式重试）：${e?.message || e}`);
    }
  }
  if (ext === "html" || ext === "htm") {
    content = extractHtmlText(content);
  }
  onProgress(1, 1, "文本读取完毕", "txt");
  return content;
}

class BookFileModal extends FuzzySuggestModal<TFile> {
  onChoose: (f: TFile) => void;
  constructor(app: App, onChoose: (f: TFile) => void) {
    super(app);
    this.onChoose = onChoose;
    this.setPlaceholder("输入名称或路径，选择要拆解的 PDF / EPUB / Word / TXT / MD / HTML 文件…");
  }
  getItems(): TFile[] {
    return this.app.vault.getFiles().filter((f) => TEXT_EXT.test(f.path));
  }
  getItemText(f: TFile): string {
    return f.path;
  }
  onChooseItem(f: TFile): void {
    this.onChoose(f);
  }
}

const DISSECT_ICONS = {
  brain: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a5 5 0 0 0-4.9 4A5 5 0 0 0 3 10a5 5 0 0 0 1.1 3.1A5 5 0 0 0 3 17a5 5 0 0 0 7 4.6V12h4v9.6a5 5 0 0 0 7-4.6 5 5 0 0 0-1.1-3.9A5 5 0 0 0 21 10a5 5 0 0 0-4.1-4A5 5 0 0 0 12 2Z"/></svg>`,
  spark: `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`,
  play: `<svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor"><polygon points="6 4 19 12 6 20 6 4"/></svg>`,
  pause: `<svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>`,
  refresh: `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.85.99 6.57 2.57L21 8"/><path d="M21 3v5h-5"/></svg>`,
  trash: `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18m-2 0v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6m3 0V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>`,
  check: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
  minimize: `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
  expand: ``,
  book: `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`,
  clock: `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
  logToggle: `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/></svg>`
};

class ImportChoiceModal extends Modal {
  title!: string;
  author!: string;
  introduction!: string;
  tocCount!: number;
  backendName: string;
  modelName: string;
  hasApiKey: boolean;
  coverSrc?: string | null;
  plugin: SecondBrainPlugin;
  onDissect: (chosenModel?: string) => void;

  constructor(
    app: App,
    plugin: SecondBrainPlugin,
    data: {
      title: string;
      author: string;
      introduction: string;
      tocCount: number;
      backendName: string;
      modelName: string;
      hasApiKey: boolean;
      coverSrc?: string | null;
    },
    onDissect: (chosenModel?: string) => void
  ) {
    super(app);
    this.plugin = plugin;
    Object.assign(this, data);
    this.backendName = data.backendName;
    this.modelName = data.modelName;
    this.hasApiKey = data.hasApiKey;
    this.coverSrc = data.coverSrc;
    this.onDissect = onDissect;
  }

  private initModalDraggable(handleEl: HTMLElement): void {
    let startX = 0;
    let startY = 0;
    let origLeft = 0;
    let origTop = 0;

    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (
        target.closest("button") ||
        target.closest("select") ||
        target.closest("input") ||
        target.closest(".modal-close-button") ||
        target.closest(".sb-intro-expand-btn")
      ) {
        return;
      }
      e.preventDefault();
      const modalEl = this.modalEl;
      if (!modalEl) return;

      const rect = modalEl.getBoundingClientRect();
      startX = e.clientX;
      startY = e.clientY;
      origLeft = rect.left;
      origTop = rect.top;

      applyCssProps(modalEl, { "position": "fixed" });
      applyCssProps(modalEl, { "margin": "0" });
      modalEl.style.left = `${origLeft}px`;
      modalEl.style.top = `${origTop}px`;
      applyCssProps(modalEl, { "transform": "none" });
      modalEl.addClass("is-dragging");

      const onMouseMove = (ev: MouseEvent) => {
        const dx = ev.clientX - startX;
        const dy = ev.clientY - startY;
        const pad = 16;
        const modalW = modalEl.offsetWidth || 560;
        const modalH = modalEl.offsetHeight || 500;
        const maxLeft = Math.max(pad, window.innerWidth - modalW - pad);
        const maxTop = Math.max(pad, window.innerHeight - modalH - pad);
        const newLeft = Math.max(pad, Math.min(maxLeft, origLeft + dx));
        const newTop = Math.max(pad, Math.min(maxTop, origTop + dy));
        modalEl.style.left = `${newLeft}px`;
        modalEl.style.top = `${newTop}px`;
      };

      const onMouseUp = () => {
        modalEl.removeClass("is-dragging");
        window.removeEventListener("mousemove", onMouseMove);
        window.removeEventListener("mouseup", onMouseUp);
      };

      window.addEventListener("mousemove", onMouseMove);
      window.addEventListener("mouseup", onMouseUp);
    };

    handleEl.addEventListener("mousedown", onMouseDown);
  }

  onOpen(): void {
    const { contentEl, modalEl } = this;
    modalEl.addClass("sb-import-modal-dialog");
    applyTheme(modalEl, "paper");
    contentEl.addClass("sb-import-modal-root");
    contentEl.empty();

    // 头部：高质感图标 + 徽章 + 标题 + 作者（支持拖动整个弹窗）
    const header = contentEl.createDiv({ cls: "sb-import-header" });
    this.initModalDraggable(header);

    const iconBox = header.createDiv({ cls: "sb-import-icon" });
    if (this.coverSrc) {
      iconBox.addClass("has-cover-image");
      const img = iconBox.createEl("img", { cls: "sb-import-cover-img" });
      img.src = this.coverSrc;
      img.alt = `《${this.title}》封面`;
    } else {
      setSafeHtml(iconBox, DISSECT_ICONS.book);
    }

    const titleBox = header.createDiv({ cls: "sb-import-titles" });
    titleBox.createEl("h3", { text: `《${this.title}》` });
    if (this.author && this.author !== "未知作者") {
      titleBox.createEl("p", { text: `作者：${this.author}`, cls: "sb-import-author" });
    }

    // 简介与目录概况
    const body = contentEl.createDiv({ cls: "sb-import-body" });
    const cleanIntro = (this.introduction || "").replace(/[\r\n]+/g, " ").trim();
    if (cleanIntro) {
      const quoteBox = body.createDiv({ cls: "sb-import-intro-box" });
      const introP = quoteBox.createEl("p", { text: cleanIntro, cls: "sb-import-intro-text" });
      if (cleanIntro.length > 70) {
        const expandBtn = quoteBox.createEl("button", {
          cls: "sb-intro-expand-btn",
          text: "展开完整介绍",
        });
        let expanded = false;
        expandBtn.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          expanded = !expanded;
          introP.toggleClass("is-expanded", expanded);
          expandBtn.textContent = expanded ? "收起介绍" : "展开完整介绍";
        };
      }
    }

    const metaRow = body.createDiv({ cls: "sb-import-meta-row" });
    const tagToc = metaRow.createSpan({ cls: "sb-import-tag sb-btn-with-icon" });
    setSafeHtml(tagToc, `${DISSECT_ICONS.book}<span>共 ${this.tocCount} 个目录章节</span>`);

    // 模型选择器：根据用户配置的后端提供下拉选择
    const tagModel = metaRow.createDiv({ cls: "sb-import-tag sb-import-model-selector" });
    const sparkIcon = tagModel.createSpan({ cls: "sb-btn-icon-svg" });
    setSafeHtml(sparkIcon, DISSECT_ICONS.spark);
    tagModel.createSpan({ cls: "sb-model-select-label", text: `模型:` });

    const selectEl = tagModel.createEl("select", { cls: "sb-import-model-dropdown" });
    const backend = this.plugin.settings.backend || "deepseek";
    const BACKEND_MODELS: Record<string, Array<{ id: string; name: string }>> = {
      deepseek: [
        { id: "deepseek-flash", name: "deepseek-flash (默认)" },
        { id: "deepseek-v4-pro", name: "deepseek-v4-pro" },
      ],
      kimi: [
        { id: "kimi-k2.5", name: "kimi-k2.5 (默认)" },
        { id: "kimi-k2-0905-preview", name: "kimi-k2-0905-preview" },
        { id: "moonshot-v1-auto", name: "moonshot-v1-auto (长文本)" },
      ],
      doubao: [
        { id: "doubao-seed-1-6-250615", name: "doubao-seed-1-6-250615 (默认)" },
        { id: "doubao-seed-1-6-flash-250615", name: "doubao-seed-1-6-flash-250615 (极速)" },
        { id: "doubao-1-5-pro-32k-250115", name: "doubao-1-5-pro-32k-250115" },
      ],
      glm: [
        { id: "glm-5.3", name: "glm-5.3 (智谱旗舰)" },
        { id: "glm-5.3-flash", name: "glm-5.3-flash (极速)" },
      ],
      hunyuan: [
        { id: "hy3", name: "hy3 (默认)" },
      ],
      openai: [],
      ollama: [
        { id: "llama3", name: "llama3 (本地)" },
        { id: "qwen2.5", name: "qwen2.5 (本地)" },
        { id: "mistral", name: "mistral" },
      ],
    };
    const modelList = backend === "openai" && isLocalAI(this.plugin.settings)
      ? [] : [...(BACKEND_MODELS[backend] || [])];
    if (!modelList.some((m) => m.id === this.modelName)) {
      modelList.unshift({ id: this.modelName, name: `${this.modelName} (当前配置)` });
    }
    modelList.forEach((m) => {
      const opt = selectEl.createEl("option", { value: m.id, text: m.name });
      if (m.id === this.modelName) opt.selected = true;
    });

    selectEl.onchange = () => {
      this.modelName = selectEl.value;
      this.plugin.settings.model = this.modelName;
      void this.plugin.saveSettings();
    };

    // 费用与数据传输提示
    const tip = contentEl.createDiv({ cls: "sb-import-notice-tip" });
    const tipSpark = tip.createSpan({ cls: "sb-status-spark" });
    setSafeHtml(tipSpark, DISSECT_ICONS.spark);
    tip.createSpan({
      cls: "sb-tip-text",
      text: `拆解提示：点击「开始智能拆解」将调用设置中配置的 AI 模型逐章提炼。书籍正文将分段发送至模型服务商，可能产生少量 API 费用。`,
    });

    // 文件与排版自检提示说明（告知用户 1% 特殊排版边界）
    const hintBox = contentEl.createDiv({ cls: "sb-import-notice-tip sb-import-scope-hint" });
    hintBox.createSpan({
      cls: "sb-tip-text",
      text: `💡 支持格式：EPUB / Word (.docx) / TXT / Markdown / HTML / 文字版 PDF。推荐使用 EPUB、Word 或带清晰文字层的标准 PDF；若为纯图片扫描版、双栏混排杂志或无目录纯文本，排版与章节切分可能偶有偏差。`,
    });

    // 底部操作区（左侧直达智库 AI 设置，右侧开始智能拆解）
    const row = contentEl.createDiv({ cls: "sb-modal-row sb-import-choice-footer" });

    const configBtn = row.createEl("button", {
      cls: `sb-btn-ghost sb-btn-with-icon sb-modal-config-ai-btn ${!this.hasApiKey ? "sb-btn-needs-config" : ""}`,
    });
    setSafeHtml(configBtn, `⚙️ <span>${!this.hasApiKey ? "去配置智库 AI (API Key)" : "智库 AI 配置"}</span>`);
    configBtn.title = "打开插件设置并直达「智库 AI」页面，配置或测试大模型 API 密钥";
    configBtn.onclick = () => {
      try { this.close(); } catch (_) {}
      (window as any).__riyueActiveSettingsTab = "ai";
      try {
        const setting = (this.app as any).setting;
        if (setting) {
          setting.open();
          setting.openTabById(this.plugin.manifest.id);
        }
      } catch (e) {
        console.error("打开智库 AI 设置失败", e);
      }
    };

    const dissect = row.createEl("button", {
      cls: "mod-cta sb-btn-with-icon",
    });
    setSafeHtml(dissect, `${DISSECT_ICONS.spark}<span>开始智能拆解</span>`);
    dissect.onclick = () => {
      const s = this.plugin.settings;
      const hasKey = hasAIConfiguration(s);
      if (!hasKey) {
        new Notice(
          "当前尚未配置智库 AI 密钥，已为您自动打开「设置 · 智库 AI」配置页面。",
          7000
        );
        try { this.close(); } catch (_) {}
        (window as any).__riyueActiveSettingsTab = "ai";
        try {
          const setting = (this.app as any).setting;
          if (setting) {
            setting.open();
            setting.openTabById(this.plugin.manifest.id);
          }
        } catch (_) {}
        return;
      }
      try {
        this.close();
      } catch (e) {
        console.warn("关闭导入弹窗异常", e);
      }
      try {
        this.onDissect(this.modelName);
      } catch (e: any) {
        new Notice(`启动拆解任务失败：${e?.message || e}`, 6000);
        console.error("启动拆解任务失败", e);
      }
    };
  }

  onClose(): void {
    this.contentEl.empty();
  }
}

interface LogItem {
  text: string;
  time: string;
  type: "info" | "success" | "warn" | "error";
}

export class DissectProgressWidget {
  app: App;
  bookTitle: string;
  sourceId?: string;
  totalChapters: number = 0;
  currentChapterIndex: number = 0;
  currentAction: string = "正在准备书籍正文与目录…";
  logs: LogItem[] = [];
  isFinished: boolean = false;
  private isClosed: boolean = false;
  isError: boolean = false;
  isPaused: boolean = false;
  errorMessage: string = "";
  isMinimized: boolean = false;
  isLogsExpanded: boolean = true;
  skippedChaptersCount: number = 0;
  stage: "scan" | "dissect" = "dissect";
  plugin?: SecondBrainPlugin;

  onCancel?: () => void;
  onRetry?: () => void;
  onSkipRejectedChapter?: () => void;
  onOpenBook?: () => void;
  onClose?: () => void;
  onDiscard?: () => Promise<void> | void;
  onPauseScan?: () => void;
  onResumeScan?: () => void;
  onDiscardScan?: () => Promise<void> | void;

  private rootEl: HTMLElement | null = null;
  private cardEl: HTMLElement | null = null;
  private pillEl: HTMLElement | null = null;
  private badgeEl: HTMLElement | null = null;
  private titleH4El: HTMLElement | null = null;
  private progressFillEl: HTMLElement | null = null;
  private progressPercentEl: HTMLElement | null = null;
  private chapterIndexEl: HTMLElement | null = null;
  private pillTextEl: HTMLElement | null = null;
  private statusTextEl: HTMLElement | null = null;
  private logBoxEl: HTMLElement | null = null;
  private logListEl: HTMLElement | null = null;
  private footerEl: HTMLElement | null = null;
  private logToggleBtn: HTMLElement | null = null;
  private wasJustDragged: boolean = false;
  private startTime: number = 0;
  private timerInterval: any = null;
  private timeRowEl: HTMLElement | null = null;
  private timeElapsedEl: HTMLElement | null = null;
  private timeRemainEl: HTMLElement | null = null;

  constructor(app: App, bookTitle: string) {
    this.app = app;
    this.bookTitle = bookTitle;
  }

  setStage(stage: "scan" | "dissect", bookTitle?: string): void {
    this.stage = stage;
    this.startTime = Date.now();
    this.startTicker();
    if (bookTitle) {
      this.bookTitle = bookTitle;
      if (this.titleH4El) this.titleH4El.textContent = `《${this.bookTitle}》`;
      this.updateCover();
    }
    if (this.badgeEl) {
      this.badgeEl.textContent = this.stage === "scan" ? "电子书扫描解析" : "智能拆书工作台";
    }
    if (this.stage === "scan") {
      if (this.logBoxEl) applyCssProps(this.logBoxEl, { "display": "none" });
      if (this.logToggleBtn) applyCssProps(this.logToggleBtn, { "display": "none" });
    } else {
      if (this.logToggleBtn) applyCssProps(this.logToggleBtn, { "display": "" });
      if (this.logBoxEl) applyCssProps(this.logBoxEl, { "display": this.isLogsExpanded ? "block" : "none" });
    }
    this.renderFooter();
  }

  updateCover(): void {
    if (!this.plugin) return;
    const title = this.bookTitle;
    this.plugin.resolveBookCoverUrl(title, this.sourceId).then((coverSrc) => {
      const brainIcon = this.cardEl?.querySelector(".sb-dissect-brain-icon");
      if (coverSrc && brainIcon && title === this.bookTitle) {
        const img = document.createElement("img");
        img.className = "sb-dissect-cover-thumb";
        img.alt = `《${title}》封面`;
        img.onload = () => {
          if (title !== this.bookTitle) return;
          brainIcon.empty();
          brainIcon.addClass("has-cover-thumb");
          brainIcon.appendChild(img);
        };
        img.src = coverSrc;
      }
    }).catch(() => {});
  }

  open(): void {
    if (this.rootEl) return;
    this.isClosed = false;
    this.startTime = Date.now();
    this.rootEl = document.body.createDiv({ cls: "sb-dissect-widget-root" });
    applyTheme(this.rootEl, "paper");
    this.render();
    this.startTicker();
    if (this.stage === "scan") {
      this.addLog(`开始读取并扫描电子书：《${this.bookTitle}》`, "info");
    } else {
      this.addLog(`开始拆解任务：《${this.bookTitle}》`, "info");
    }
  }

  getRootEl(): HTMLElement | null {
    return this.rootEl;
  }

  close(): void {
    this.stopTicker();
    this.isClosed = true;
    this.isFinished = true;
    if (this.rootEl) {
      this.rootEl.remove();
      this.rootEl = null;
    }
    this.onClose?.();
  }

  expand(): void {
    if (this.isClosed) return;
    if (!this.rootEl) this.open();
    const root = this.rootEl;
    if (!root) return;
    if (!root.isConnected) document.body.appendChild(root);
    this.isMinimized = false;
    root.removeClass("is-minimized");

    // Even when the minimized flag is stale, bring the full panel back on screen.
    const pad = document.body.classList.contains("sb-phone-mode") ? 10 : 16;
    const width = root.offsetWidth || (document.body.classList.contains("sb-phone-mode") ? window.innerWidth - 20 : 440);
    const height = root.offsetHeight || 380;
    const rect = root.getBoundingClientRect();
    const maxLeft = Math.max(pad, window.innerWidth - width - pad);
    const maxTop = Math.max(pad, window.innerHeight - height - pad);
    const left = rect.left < pad || rect.left >= window.innerWidth
      ? maxLeft : Math.max(pad, Math.min(maxLeft, rect.left));
    const top = rect.top < pad || rect.top >= window.innerHeight
      ? maxTop : Math.max(pad, Math.min(maxTop, rect.top));
    root.style.setProperty("left", `${left}px`, "important");
    root.style.setProperty("top", `${top}px`, "important");
    setCssPropImportant(root, "right", "auto", "important");
    setCssPropImportant(root, "bottom", "auto", "important");
    document.body.appendChild(root);
  }

  toggleMinimize(): void {
    if (this.isMinimized) {
      this.expand();
    } else if (this.rootEl) {
      const rect = this.rootEl.getBoundingClientRect();
      const pad = document.body.classList.contains("sb-phone-mode") ? 10 : 16;
      const top = rect.top;
      this.isMinimized = true;
      this.rootEl.addClass("is-minimized");
      const maxLeft = Math.max(pad, window.innerWidth - (this.rootEl.offsetWidth || 260) - pad);
      const maxTop = Math.max(pad, window.innerHeight - (this.rootEl.offsetHeight || 44) - pad);
      this.rootEl.style.setProperty("top", `${Math.max(pad, Math.min(maxTop, top))}px`, "important");
      setCssPropImportant(this.rootEl, "right", "auto", "important");
      this.rootEl.style.setProperty("left", `${Math.max(pad, Math.min(maxLeft, rect.left))}px`, "important");
      setCssPropImportant(this.rootEl, "bottom", "auto", "important");
    }
    void this.plugin?.view?.refresh();
  }

  toggleLogs(): void {
    this.isLogsExpanded = !this.isLogsExpanded;
    if (this.logBoxEl) {
      applyCssProps(this.logBoxEl, { "display": this.isLogsExpanded ? "block" : "none" });
    }
    if (this.logToggleBtn) {
      setSafeHtml(this.logToggleBtn, `${DISSECT_ICONS.logToggle}<span>${this.isLogsExpanded ? "收起日志" : "展开日志"}</span>`);
    }
  }

  private initDraggable(handleEl: HTMLElement, onTap?: () => void): void {
    let startX = 0;
    let startY = 0;
    let origLeft = 0;
    let origTop = 0;
    let hasDragged = false;
    let isDragging = false;

    const isInteractiveTarget = (target: EventTarget | null): boolean => {
      const el = target as HTMLElement | null;
      return Boolean(
        el?.closest("button") ||
        el?.closest("a") ||
        el?.closest("input") ||
        el?.closest("select") ||
        el?.closest("textarea") ||
        el?.closest(".sb-dissect-btn-icon") ||
        el?.closest(".sb-dissect-pill-expand") ||
        el?.closest(".sb-dissect-logs-box")
      );
    };

    const beginDrag = (clientX: number, clientY: number): boolean => {
      if (!this.rootEl) return false;
      isDragging = true;
      hasDragged = false;
      const rect = this.rootEl.getBoundingClientRect();
      startX = clientX;
      startY = clientY;
      origLeft = rect.left;
      origTop = rect.top;
      return true;
    };

    const moveDrag = (clientX: number, clientY: number): void => {
      if (!isDragging || !this.rootEl) return;
      const dx = clientX - startX;
      const dy = clientY - startY;
      if (!hasDragged && Math.hypot(dx, dy) <= 4) return;
      if (!hasDragged) {
        hasDragged = true;
        this.rootEl.addClass("is-dragging");
        this.rootEl.addClass("is-dragged");
      }

      const pad = document.body.classList.contains("sb-phone-mode") ? 10 : 16;
      const fallbackW = this.isMinimized ? 240 : (document.body.classList.contains("sb-phone-mode") ? window.innerWidth - 20 : 440);
      const fallbackH = this.isMinimized ? 44 : 380;
      const elW = this.rootEl.offsetWidth || fallbackW;
      const elH = this.rootEl.offsetHeight || fallbackH;
      const maxLeft = Math.max(pad, window.innerWidth - elW - pad);
      const maxTop = Math.max(pad, window.innerHeight - elH - pad);
      const newLeft = Math.max(pad, Math.min(maxLeft, origLeft + dx));
      const newTop = Math.max(pad, Math.min(maxTop, origTop + dy));
      this.rootEl.style.setProperty("left", `${newLeft}px`, "important");
      this.rootEl.style.setProperty("top", `${newTop}px`, "important");
      setCssPropImportant(this.rootEl, "right", "auto", "important");
      setCssPropImportant(this.rootEl, "bottom", "auto", "important");
    };

    const finishDrag = (triggerTapIfIdle: boolean): void => {
      if (!isDragging) return;
      isDragging = false;
      this.rootEl?.removeClass("is-dragging");
      if (hasDragged) {
        this.wasJustDragged = true;
        setTimeout(() => {
          this.wasJustDragged = false;
        }, 300);
      } else if (triggerTapIfIdle && onTap) {
        onTap();
      }
    };

    const onMouseDown = (e: MouseEvent) => {
      if (e.button !== 0 || isInteractiveTarget(e.target)) return;
      e.preventDefault();
      if (!beginDrag(e.clientX, e.clientY)) return;

      const onMouseMove = (ev: MouseEvent) => moveDrag(ev.clientX, ev.clientY);
      const onMouseUp = () => {
        finishDrag(false);
        window.removeEventListener("mousemove", onMouseMove);
        window.removeEventListener("mouseup", onMouseUp);
      };

      window.addEventListener("mousemove", onMouseMove);
      window.addEventListener("mouseup", onMouseUp);
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1 || isInteractiveTarget(e.target)) return;
      if (e.cancelable) e.preventDefault();
      const t = e.touches[0];
      if (!beginDrag(t.clientX, t.clientY)) return;

      const onTouchMove = (ev: TouchEvent) => {
        if (ev.touches.length !== 1) return;
        if (ev.cancelable) ev.preventDefault();
        moveDrag(ev.touches[0].clientX, ev.touches[0].clientY);
      };
      const onTouchEnd = () => {
        finishDrag(true);
        window.removeEventListener("touchmove", onTouchMove);
        window.removeEventListener("touchend", onTouchEnd);
        window.removeEventListener("touchcancel", onTouchEnd);
      };

      window.addEventListener("touchmove", onTouchMove, { passive: false });
      window.addEventListener("touchend", onTouchEnd);
      window.addEventListener("touchcancel", onTouchEnd);
    };

    handleEl.addEventListener("mousedown", onMouseDown);
    handleEl.addEventListener("touchstart", onTouchStart, { passive: false });
  }

  private render(): void {
    if (!this.rootEl) return;
    this.rootEl.empty();

    // 1. 最小化胶囊视图 (Pill Mode)
    this.pillEl = this.rootEl.createDiv({ cls: "sb-dissect-pill sb-drag-handle" });
    this.pillEl.onclick = () => {
      if (this.wasJustDragged) {
        this.wasJustDragged = false;
        return;
      }
      this.toggleMinimize();
    };
    this.initDraggable(this.pillEl, () => this.toggleMinimize());

    const pillIcon = this.pillEl.createSpan({ cls: "sb-dissect-pill-icon" });
    setSafeHtml(pillIcon, DISSECT_ICONS.brain);
    this.pillTextEl = this.pillEl.createSpan({
      cls: "sb-dissect-pill-text",
      text: `《${this.bookTitle}》 拆解中…`,
    });
    const pillExp = this.pillEl.createSpan({ cls: "sb-dissect-pill-expand" });
    pillExp.textContent = "展开";
    pillExp.onclick = (e) => {
      e.stopPropagation();
      if (this.wasJustDragged) {
        this.wasJustDragged = false;
        return;
      }
      this.expand();
    };

    // 2. 完整卡片视图 (Card Mode)
    this.cardEl = this.rootEl.createDiv({ cls: "sb-dissect-card" });
    this.initDraggable(this.cardEl);

    // Header (抓手视觉提示)
    const header = this.cardEl.createDiv({ cls: "sb-dissect-header sb-drag-handle" });

    const titleBox = header.createDiv({ cls: "sb-dissect-title-box" });
    const brainIcon = titleBox.createSpan({ cls: "sb-dissect-brain-icon" });
    setSafeHtml(brainIcon, DISSECT_ICONS.brain);
    const titles = titleBox.createDiv({ cls: "sb-dissect-title-text" });
    this.badgeEl = titles.createEl("span", {
      cls: "sb-dissect-badge",
      text: this.stage === "scan" ? "电子书扫描解析" : "智能拆书工作台",
    });
    this.titleH4El = titles.createEl("h4", { text: `《${this.bookTitle}》` });

    const headerActions = header.createDiv({ cls: "sb-dissect-header-actions" });
    this.logToggleBtn = headerActions.createEl("button", {
      cls: "sb-dissect-btn-icon sb-btn-with-icon",
    });
    setSafeHtml(this.logToggleBtn, `${DISSECT_ICONS.logToggle}<span>收起日志</span>`);
    this.logToggleBtn.onclick = () => this.toggleLogs();
    if (this.stage === "scan") applyCssProps(this.logToggleBtn, { "display": "none" });

    const minBtn = headerActions.createEl("button", {
      cls: "sb-dissect-btn-icon",
      title: "最小化到右下角胶囊",
    });
    setSafeHtml(minBtn, DISSECT_ICONS.minimize);
    minBtn.onclick = () => this.toggleMinimize();

    // Progress Section
    const progressSec = this.cardEl.createDiv({ cls: "sb-dissect-progress-sec" });
    const infoRow = progressSec.createDiv({ cls: "sb-dissect-info-row" });
    this.chapterIndexEl = infoRow.createSpan({
      cls: "sb-dissect-chapter-idx",
      text: "正在读取目录结构…",
    });
    this.progressPercentEl = infoRow.createSpan({
      cls: "sb-dissect-pct",
      text: "0%",
    });

    const track = progressSec.createDiv({ cls: "sb-dissect-track" });
    this.progressFillEl = track.createDiv({ cls: "sb-dissect-fill" });
    applyCssProps(this.progressFillEl, { "width": "0%" });

    // Time estimate row
    this.timeRowEl = progressSec.createDiv({ cls: "sb-dissect-time-row" });
    this.timeElapsedEl = this.timeRowEl.createSpan({ cls: "sb-dissect-time-elapsed", text: "⏱️ 已用时 00:00" });
    this.timeRemainEl = this.timeRowEl.createSpan({ cls: "sb-dissect-time-remain", text: "预估计算中…" });

    // Current Action
    this.statusTextEl = this.cardEl.createDiv({ cls: "sb-dissect-current-status" });
    const spark = this.statusTextEl.createSpan({ cls: "sb-status-spark" });
    setSafeHtml(spark, DISSECT_ICONS.spark);
    this.statusTextEl.createSpan({ cls: "sb-status-text", text: this.currentAction });

    // Log Stream
    this.logBoxEl = this.cardEl.createDiv({ cls: "sb-dissect-logs-box" });
    this.logListEl = this.logBoxEl.createDiv({ cls: "sb-dissect-log-list" });
    if (this.stage === "scan") applyCssProps(this.logBoxEl, { "display": "none" });

    // Footer
    this.footerEl = this.cardEl.createDiv({ cls: "sb-dissect-widget-footer" });
    this.renderFooter();
    this.updateCover();
  }

  private startTicker(): void {
    if (this.timerInterval) clearInterval(this.timerInterval);
    if (!this.startTime) this.startTime = Date.now();
    this.timerInterval = setInterval(() => {
      this.updateTimeDisplay();
    }, 1000);
    this.updateTimeDisplay();
  }

  private stopTicker(): void {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  private updateTimeDisplay(): void {
    if (!this.startTime) this.startTime = Date.now();
    const elapsedSec = Math.max(0, Math.floor((Date.now() - this.startTime) / 1000));
    const m = Math.floor(elapsedSec / 60);
    const s = elapsedSec % 60;
    const elapsedStr = `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;

    if (this.timeElapsedEl) {
      this.timeElapsedEl.textContent = `⏱️ 已用时 ${elapsedStr}`;
    }

    if (this.isFinished) {
      if (this.timeRemainEl) this.timeRemainEl.textContent = "已完成";
      return;
    }
    if (this.isPaused) {
      if (this.timeRemainEl) this.timeRemainEl.textContent = "已暂停";
      return;
    }
    if (this.isError) {
      if (this.timeRemainEl) this.timeRemainEl.textContent = "已中断";
      return;
    }

    let remainText = "预估计算中…";
    const cur = this.currentChapterIndex;
    const tot = this.totalChapters;
    if (tot > 0 && cur > 0) {
      if (cur >= tot) {
        remainText = "即将完成";
      } else {
        const avgSec = elapsedSec / cur;
        const remainSec = Math.max(1, Math.round(avgSec * (tot - cur)));
        if (remainSec < 60) {
          remainText = `预计还需 ~${remainSec}秒`;
        } else if (remainSec < 3600) {
          remainText = `预计还需 ~${Math.ceil(remainSec / 60)}分钟`;
        } else {
          remainText = `预计还需 ~${(remainSec / 3600).toFixed(1)}小时`;
        }
      }
    } else if (elapsedSec > 5) {
      remainText = "正在分析工作量…";
    }

    if (this.timeRemainEl) {
      this.timeRemainEl.textContent = remainText;
    }

    if (this.pillTextEl && this.isMinimized) {
      const pct = tot > 0 ? Math.min(100, Math.round((cur / tot) * 100)) : 0;
      const stageName = this.stage === "scan" ? "扫描" : "拆解";
      const timeNote = (remainText !== "预估计算中…" && remainText !== "正在分析工作量…") ? ` · ${remainText}` : ` · 用时 ${elapsedStr}`;
      this.pillTextEl.textContent = `《${this.bookTitle}》${stageName} ${pct}%${timeNote}`;
    }
  }

  updateProgress(current: number, total: number, actionText?: string, stageLabel?: string): void {
    this.currentChapterIndex = current;
    this.totalChapters = total;
    if (actionText) this.currentAction = actionText;

    const pct = total > 0 ? Math.min(100, Math.round((current / total) * 100)) : 0;
    if (this.progressPercentEl) this.progressPercentEl.textContent = `${pct}%`;
    if (this.progressFillEl) this.progressFillEl.style.width = `${pct}%`;
    if (this.chapterIndexEl) {
      if (this.stage === "scan") {
        if (current === 0 && total === 0) {
          this.chapterIndexEl.textContent = "正在读取文件…";
        } else if (stageLabel) {
          this.chapterIndexEl.textContent = stageLabel;
        } else {
          this.chapterIndexEl.textContent = `第 ${current} / ${total} 页`;
        }
      } else {
        if (current === 0 && total === 0) {
          this.chapterIndexEl.textContent = "正在读取目录结构…";
        } else if (current >= total && total > 0) {
          this.chapterIndexEl.textContent = `全书共 ${total} 章已处理完毕`;
        } else {
          this.chapterIndexEl.textContent = `第 ${current} / ${total} 章`;
        }
      }
    }
    if (this.statusTextEl) {
      this.statusTextEl.empty();
      const spark = this.statusTextEl.createSpan({ cls: "sb-status-spark" });
      setSafeHtml(spark, this.isPaused ? DISSECT_ICONS.pause : DISSECT_ICONS.spark);
      this.statusTextEl.createSpan({ cls: "sb-status-text", text: this.currentAction });
    }
    if (this.pillTextEl) {
      if (this.stage === "scan") {
        this.pillTextEl.textContent = `《${this.bookTitle}》 扫描中 ${pct}% (第 ${current}/${total || 1} 页)`;
      } else {
        this.pillTextEl.textContent = `《${this.bookTitle}》 ${pct}% (第 ${current}/${total || 1} 章)`;
      }
    }
    this.updateTimeDisplay();
    this.plugin?.view?.updateActiveTaskProgress();
  }

  addLog(text: string, type: "info" | "success" | "warn" | "error" = "info"): void {
    const now = new Date();
    const time = `${now.getHours().toString().padStart(2, "0")}:${now.getMinutes().toString().padStart(2, "0")}:${now.getSeconds().toString().padStart(2, "0")}`;
    this.logs.push({ text, time, type });

    if (this.logListEl) {
      const item = this.logListEl.createDiv({ cls: `sb-dissect-log-item sb-log-${type}` });
      item.createSpan({ cls: "sb-dissect-log-time", text: time });
      item.createSpan({ cls: "sb-dissect-log-msg", text });
      this.logBoxEl?.scrollTo({ top: this.logBoxEl.scrollHeight, behavior: "smooth" });
    }
  }

  showPaused(msg: string = "已暂停拆解", retryFn?: () => void): void {
    this.isPaused = true;
    this.isError = false;
    this.onRetry = retryFn;
    this.stopTicker();
    this.updateTimeDisplay();
    this.addLog(msg, "warn");

    if (this.isMinimized) {
      this.toggleMinimize();
    }

    if (this.statusTextEl) {
      this.statusTextEl.empty();
      const iconSpan = this.statusTextEl.createSpan({ cls: "sb-status-spark" });
      setSafeHtml(iconSpan, DISSECT_ICONS.pause);
      this.statusTextEl.createSpan({ text: msg });
      this.statusTextEl.removeClass("has-error");
      this.statusTextEl.addClass("is-paused");
    }
    this.renderFooter();
    void this.plugin?.view?.refresh();
  }

  showError(errorMsg: string, retryFn?: () => void): void {
    this.isError = true;
    this.isPaused = false;
    this.errorMessage = errorMsg;
    this.onRetry = retryFn;
    this.stopTicker();
    this.updateTimeDisplay();
    this.addLog(`拆解中断：${errorMsg}`, "error");

    if (this.isMinimized) {
      this.toggleMinimize();
    }

    if (this.statusTextEl) {
      this.statusTextEl.empty();
      this.statusTextEl.createSpan({ text: `⚠️ 拆解暂时中断：${errorMsg}` });
      this.statusTextEl.addClass("has-error");
    }
    this.renderFooter();
    void this.plugin?.view?.refresh();
  }

  showComplete(onOpenBook: () => void, skippedChapters = 0): void {
    this.isFinished = true;
    this.skippedChaptersCount = skippedChapters;
    this.isPaused = false;
    this.isError = false;
    this.onOpenBook = onOpenBook;
    this.stopTicker();
    const completionText = skippedChapters > 0
      ? `已加入书架；${skippedChapters} 章未完成 AI 拆解，原文已保留`
      : "全书拆解完成，已成功加入书架！";
    this.updateProgress(this.totalChapters || 1, this.totalChapters || 1, completionText);
    this.updateTimeDisplay();
    this.addLog(`《${this.bookTitle}》${completionText}`, skippedChapters > 0 ? "warn" : "success");

    if (this.isMinimized) {
      this.toggleMinimize();
    }

    if (this.statusTextEl) {
      this.statusTextEl.empty();
      const chk = this.statusTextEl.createSpan({ cls: "sb-status-spark" });
      setSafeHtml(chk, DISSECT_ICONS.check);
      this.statusTextEl.createSpan({ text: skippedChapters > 0 ? completionText : `《${this.bookTitle}》已完整拆解完毕！` });
      this.statusTextEl.addClass("is-done");
    }
    this.renderFooter();
    void this.plugin?.view?.refresh();
  }

  renderFooter(): void {
    if (!this.footerEl) return;
    this.footerEl.empty();

    if (this.stage === "scan") {
      const tipText = this.isPaused
        ? "扫描已暂停 · 点击继续扫描恢复"
        : "后台扫描中 · 随时可最小化";
      this.footerEl.createSpan({ cls: "sb-dissect-tip", text: tipText });
      const actions = this.footerEl.createDiv({ cls: "sb-dissect-actions" });

      // 1. 彻底删除
      const cancelBtn = actions.createEl("button", {
        cls: "sb-btn-ghost sb-btn-danger sb-btn-with-icon",
        title: "终止并取消本次扫描",
      });
      setSafeHtml(cancelBtn, `${DISSECT_ICONS.trash}<span>彻底删除</span>`);
      cancelBtn.onclick = async () => {
        const ok = (window as any).showRetroConfirm
          ? await (window as any).showRetroConfirm({
              title: "终止电子书解析",
              badge: "操作警告",
              items: [
                `正在解析书籍：《${this.bookTitle}》`,
                "取消后将丢弃当前扫描进度与提取文本",
                "如需稍后继续，可点击「后台运行」或「暂停扫描」"
              ],
              question: `确定要彻底取消并终止《${this.bookTitle}》的扫描解析吗？`,
              confirmText: "✦ 彻底删除并终止",
              cancelText: "继续扫描",
              danger: true
            })
          : confirm(`确定要彻底取消并终止《${this.bookTitle}》的扫描解析吗？`);

        if (ok) {
          cancelBtn.textContent = "正在删除…";
          (cancelBtn as HTMLButtonElement).disabled = true;
          await this.onDiscardScan?.();
          this.close();
        }
      };

      // 2. 暂停/继续
      const pauseBtn = actions.createEl("button", {
        cls: "sb-dissect-cancel-btn sb-btn-with-icon",
      });
      if (this.isPaused) {
        setSafeHtml(pauseBtn, `${DISSECT_ICONS.play}<span>继续扫描</span>`);
        pauseBtn.addClass("is-paused");
        pauseBtn.onclick = () => {
          this.isPaused = false;
          this.renderFooter();
          this.onResumeScan?.();
        };
      } else {
        setSafeHtml(pauseBtn, `${DISSECT_ICONS.pause}<span>暂停扫描</span>`);
        pauseBtn.removeClass("is-paused");
        pauseBtn.onclick = () => {
          this.isPaused = true;
          this.renderFooter();
          this.onPauseScan?.();
        };
      }

      // 3. 后台运行
      const bgBtn = actions.createEl("button", {
        cls: "sb-btn-ghost sb-btn-with-icon",
        title: "收起为右下角胶囊",
      });
      setSafeHtml(bgBtn, `${DISSECT_ICONS.minimize}<span>后台运行</span>`);
      bgBtn.onclick = () => this.toggleMinimize();

      return;
    }

    if (this.isFinished) {
      this.footerEl.createSpan({ cls: "sb-dissect-tip", text: this.skippedChaptersCount > 0
        ? `已入书架 · ${this.skippedChaptersCount} 章标记为未拆解，原文已保留`
        : "已生成原著、知识点、实践及知识图谱。" });
      const actions = this.footerEl.createDiv({ cls: "sb-dissect-actions" });
      const closeBtn = actions.createEl("button", { text: "完成关闭", cls: "sb-btn-ghost" });
      closeBtn.onclick = () => this.close();
      const openBtn = actions.createEl("button", { cls: "mod-cta sb-btn-with-icon" });
      setSafeHtml(openBtn, `${DISSECT_ICONS.book}<span>立即打开书籍</span>`);
      openBtn.onclick = () => {
        this.close();
        this.onOpenBook?.();
      };
      return;
    }

    if (this.isPaused || this.isError) {
      const contentRejected = this.isError && /Content Exists Risk|内容被服务商审核拒绝/i.test(this.errorMessage);
      const tipText = this.isPaused
        ? "拆解已暂停 · 断点已保留，可随时继续"
        : contentRejected
          ? "本段被服务商拒绝 · 请更换服务商后继续，断点已保留"
          : "拆解暂时中断 · 断点进度已保留";
      this.footerEl.createSpan({ cls: "sb-dissect-tip", text: tipText });
      const actions = this.footerEl.createDiv({ cls: "sb-dissect-actions" });

      // 1. 清空放弃 (sb-btn-danger)
      const discardBtn = actions.createEl("button", { cls: "sb-btn-ghost sb-btn-danger sb-btn-with-icon", title: "清除断点缓存并退出" });
      setSafeHtml(discardBtn, `${DISSECT_ICONS.trash}<span>清空放弃</span>`);
      discardBtn.onclick = async () => {
        const ok = (window as any).showRetroConfirm
          ? await (window as any).showRetroConfirm({
              title: "放弃拆解断点",
              badge: "清理缓存",
              message: `放弃拆解后将清除《${this.bookTitle}》已保存的拆解断点缓存。`,
              question: `确定放弃拆解《${this.bookTitle}》吗？`,
              confirmText: "清空放弃",
              cancelText: "保留断点",
              danger: true
            })
          : confirm(`确定放弃拆解《${this.bookTitle}》？这会清除已保存的拆解断点缓存。`);

        if (ok) {
          discardBtn.textContent = "正在清理…";
          (discardBtn as HTMLButtonElement).disabled = true;
          await this.onDiscard?.();
          this.close();
        }
      };

      // 2. 稍后继续
      const laterBtn = actions.createEl("button", { cls: "sb-btn-ghost sb-btn-with-icon", title: "保留断点并在稍后恢复" });
      setSafeHtml(laterBtn, `${DISSECT_ICONS.clock}<span>稍后继续</span>`);
      laterBtn.onclick = () => {
        new Notice(`已暂存《${this.bookTitle}》拆解断点。您可在「书架」顶部随时一键恢复拆解，无需重新选择文件。`, 5000);
        this.close();
      };

      // 3. 继续拆解
      if (this.onRetry && !contentRejected) {
        const resumeBtn = actions.createEl("button", { cls: "mod-cta sb-btn-with-icon" });
        setSafeHtml(resumeBtn, `${DISSECT_ICONS.play}<span>继续拆解</span>`);
        resumeBtn.onclick = () => {
          this.isError = false;
          this.isPaused = false;
          this.statusTextEl?.removeClass("has-error");
          this.statusTextEl?.removeClass("is-paused");
          this.renderFooter();
          this.onRetry?.();
        };
      }
      if (contentRejected && this.onSkipRejectedChapter) {
        const skipBtn = actions.createEl("button", { cls: "mod-cta sb-btn-with-icon" });
        skipBtn.createSpan({ text: "标记本章未拆解，继续后续章节" });
        skipBtn.onclick = () => {
          this.isError = false;
          this.statusTextEl?.removeClass("has-error");
          this.renderFooter();
          this.onSkipRejectedChapter?.();
        };
      }
      return;
    }

    // 运行中
    this.footerEl.createSpan({ cls: "sb-dissect-tip", text: "断点实时保存 · 随时可后台运行" });
    const actions = this.footerEl.createDiv({ cls: "sb-dissect-actions" });

    const bgBtn = actions.createEl("button", { cls: "sb-btn-ghost sb-btn-with-icon", title: "收起为右下角胶囊" });
    setSafeHtml(bgBtn, `${DISSECT_ICONS.minimize}<span>后台运行</span>`);
    bgBtn.onclick = () => this.toggleMinimize();

    const pauseBtn = actions.createEl("button", { cls: "sb-dissect-cancel-btn sb-btn-with-icon" });
    setSafeHtml(pauseBtn, `${DISSECT_ICONS.pause}<span>暂停拆解</span>`);
    pauseBtn.onclick = () => {
      pauseBtn.textContent = "正在暂停…";
      (pauseBtn as HTMLButtonElement).disabled = true;
      this.onCancel?.();
    };
  }
}

class InputModal extends Modal {
  resolve: (v: string | null) => void;
  ph: string;
  constructor(app: App, ph: string, resolve: (v: string | null) => void) {
    super(app);
    this.ph = ph;
    this.resolve = resolve;
  }
  onOpen(): void {
    const { contentEl } = this;
    contentEl.addClass("sb-input-modal");
    contentEl.createEl("h3", { text: "输入" });
    const input = contentEl.createEl("input", { type: "text" });
    input.placeholder = this.ph;
    applyCssProps(input, { "width": "100%" });
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.isComposing && e.keyCode !== 229) {
        e.preventDefault();
        this.resolve(input.value.trim() || null);
        this.close();
      }
    });
    input.focus();
    const row = contentEl.createDiv({ cls: "sb-modal-row" });
    const cancel = row.createEl("button", { text: "取消" });
    cancel.onclick = () => {
      this.resolve(null);
      this.close();
    };
    const ok = row.createEl("button", { text: "确定", cls: "mod-cta" });
    ok.onclick = () => {
      this.resolve(input.value.trim() || null);
      this.close();
    };
  }
  onClose(): void {
    this.contentEl.empty();
  }
}

export default class SecondBrainPlugin extends Plugin {
  settings: AISettings;
  private _embeddedView: SecondBrainView | null = null;
  get view(): SecondBrainView | null {
    if (this._embeddedView) return this._embeddedView;
    const leaf = this.app.workspace.getLeavesOfType(VIEW_TYPE_ZHIKU)[0];
    return leaf?.view instanceof SecondBrainView ? leaf.view : null;
  }
  set view(v: SecondBrainView | null) {
    this._embeddedView = v;
  }
  activeDissectWidget: DissectProgressWidget | null = null;

  async findBookCover(bookId: string): Promise<string | undefined> {
    for (const ext of ["jpg", "png", "webp"]) {
      const path = `${DATA_DIR}/covers/${bookId}.${ext}`;
      if (await this.app.vault.adapter.exists(path)) return path;
    }
    return undefined;
  }

  async resolveBookCoverUrl(titleOrId: string, sourceId?: string): Promise<string | null> {
    const adapter = this.app.vault.adapter;
    // 1. sourceId prefix (b{sourceId前16位})
    if (sourceId) {
      const prefix = `b${sourceId.slice(0, 16)}`;
      for (const ext of ["jpg", "png", "webp"]) {
        const path = `${DATA_DIR}/covers/${prefix}.${ext}`;
        if (await adapter.exists(path)) return adapter.getResourcePath(path);
      }
    }
    // 2. 预置素材库对应封面
    const cleanTitle = titleOrId.replace(/[\s，,：:·《》]/g, "");
    const preset = BOOK_COVER_FILES.find(([name]) => cleanTitle.startsWith(name))?.[1];
    if (preset === "how-to-read-a-book.jpg") {
      return DEFAULT_HOW_TO_READ_COVER_DATA_URI;
    }
    if (preset) {
      const path = `${this.app.vault.configDir}/plugins/${this.manifest.id}/assets/covers/${preset}`;
      return adapter.getResourcePath(path);
    }
    // 3. 检查 DATA_DIR/covers/
    for (const ext of ["jpg", "png", "webp"]) {
      const path = `${DATA_DIR}/covers/${titleOrId}.${ext}`;
      if (await adapter.exists(path)) return adapter.getResourcePath(path);
    }
    // 4. 匹配已有书架上的书籍
    if (this.view?.books) {
      const matched = this.view.books.find(
        (b) => b.id === titleOrId || b.title === titleOrId || b.title.replace(/[\s，,：:·《》]/g, "") === cleanTitle
      );
      if (matched) {
        if (matched.coverUrl) {
          if (matched.coverUrl.startsWith("http") || matched.coverUrl.startsWith("data:")) return matched.coverUrl;
          if (await adapter.exists(matched.coverUrl)) return adapter.getResourcePath(matched.coverUrl);
        }
        for (const ext of ["jpg", "png", "webp"]) {
          const path = `${DATA_DIR}/covers/${matched.id}.${ext}`;
          if (await adapter.exists(path)) return adapter.getResourcePath(path);
        }
      }
    }
    return null;
  }

  async onload(): Promise<void> {
    await this.loadSettings();
    this.applyLibraryDataFolderVisibility();
    this.addSettingTab(new SecondBrainSettingTab(this.app, this));

    try {
      const vr = (this.app as any).viewRegistry;
      if (vr?.viewByType?.[VIEW_TYPE_ZHIKU] && typeof vr.unregisterView === "function") {
        vr.unregisterView(VIEW_TYPE_ZHIKU);
      }
    } catch (_) {}
    this.registerView(VIEW_TYPE_ZHIKU, (leaf) => new SecondBrainView(leaf, this));

    this.app.workspace.onLayoutReady(async () => {
      const leaves = this.app.workspace.getLeavesOfType(VIEW_TYPE_ZHIKU);
      for (const leaf of leaves) {
        if (leaf.view instanceof SecondBrainView) {
          await leaf.view.refresh();
        }
      }
    });

    // 智库已完全整合至日月同辉主工作台，移除重复的侧边栏快捷图标，统一由日月同辉工作台图标入口唤起
    // this.addRibbonIcon("library", "打开智库", () => this.activateView());

    this.addCommand({
      id: "open-zhiku",
      name: "打开智库",
      callback: () => this.activateView(),
    });
    this.addCommand({
      id: "refresh-zhiku",
      name: "智库：刷新智库视图（重新载入最新数据与页面）",
      callback: async () => {
        const leaves = this.app.workspace.getLeavesOfType(VIEW_TYPE_ZHIKU);
        for (const leaf of leaves) {
          if (leaf.view instanceof SecondBrainView) {
            await leaf.view.refresh();
          }
        }
        new Notice("智库视图已刷新");
      },
    });
    this.addCommand({
      id: "dissect-file",
      name: "拆一本书（选择电脑中的电子书文件）",
      callback: () => this.pickFileToDissect(),
    });
    this.addCommand({
      id: "dissect-active-note",
      name: "拆解当前笔记",
      callback: () => this.dissectActiveNote(),
    });
    if (IS_PERSONAL) {
      this.addCommand({
        id: "zhiku-export-all-graph",
        name: "智库：全量生成/刷新关系图谱双链笔记（智库书籍）",
        callback: async () => {
          new Notice("正在全量生成关系图谱双链笔记…");
          try {
            const books = await loadBooks(this.app);
            const exportDir = getZhikuExportDir(this.settings);
            const res = await exportAllBooksMarkdown(this.app, books, exportDir);
            new Notice(`✅ 关系图谱已更新：共 ${res.booksCount} 本书、${res.chaptersCount} 章、${res.pointsCount} 个知识点双链！`);
          } catch (e: any) {
            new Notice(`生成失败: ${e?.message || String(e)}`);
          }
        },
      });
    }
    // 自动挂载笔记中「书影展示」真实封面图片
    this.registerMarkdownPostProcessor((element: HTMLElement) => {
      const coverEls = element.querySelectorAll<HTMLElement>(".book-3d-cover");
      if (!coverEls.length) return;

      coverEls.forEach(async (coverEl) => {
        let img = coverEl.querySelector<HTMLImageElement>("img.book-3d-cover-img");

        const bookId = coverEl.getAttribute("data-book-id");
        const coverAttr = coverEl.getAttribute("data-cover");
        const titleEl = coverEl.querySelector(".cover-title");
        const rawTitle = (titleEl?.textContent || "").replace(/[《》\s]/g, "");

        const books = await loadBooks(this.app);
        const book = books.find(b => {
          if (bookId && b.id === bookId) return true;
          const bt = b.title.replace(/[\s，,：:·《》]/g, "");
          return bt.includes(rawTitle) || rawTitle.includes(bt);
        });

        const adapter = this.app.vault.adapter;
        let resolvedPath = "";

        // 1. 优先使用本地智库 covers 目录中的封面
        if (book) {
          for (const ext of ["jpg", "png", "webp", "jpeg"]) {
            const p = `${DATA_DIR}/covers/${book.id}.${ext}`;
            if (await adapter.exists(p)) {
              resolvedPath = p;
              break;
            }
          }
        }

        // 2. data-cover 属性指定的文件
        if (!resolvedPath && coverAttr) {
          const p = `${DATA_DIR}/covers/${coverAttr}`;
          if (await adapter.exists(p)) {
            resolvedPath = p;
          }
        }

        // 3. 预置素材库对应封面
        if (!resolvedPath && (book || rawTitle)) {
          const t = (book?.title || rawTitle).replace(/[\s，,：:·《》]/g, "");
          const preset = BOOK_COVER_FILES.find(([name]) => t.startsWith(name))?.[1];
          if (preset) {
            const p = `${DATA_DIR}/covers/${preset}`;
            if (await adapter.exists(p)) {
              resolvedPath = p;
            } else {
              const pluginCover = `${this.app.vault.configDir}/plugins/${this.manifest.id}/assets/covers/${preset}`;
              if (await adapter.exists(pluginCover)) {
                resolvedPath = pluginCover;
              }
            }
          }
        }

        if (resolvedPath) {
          const src = adapter.getResourcePath(resolvedPath);
          if (!img) {
            img = document.createElement("img");
            img.className = "book-3d-cover-img";
            img.alt = `《${book?.title || rawTitle}》封面`;
            coverEl.prepend(img);
          }
          img.src = src;
          coverEl.classList.add("has-cover-image");
        }
      });
    });
  }

  onunload(): void {
    document.body.classList.remove("sunmoonglow-hide-library-data");
    if (this.activeDissectWidget) {
      this.activeDissectWidget.close();
      this.activeDissectWidget = null;
    }
  }

  async loadSettings(): Promise<void> {
    const pluginData = (await this.loadData()) || {};
    let stored = pluginData.zhikuSettings;
    let migrated = false;
    if (!stored) {
      // 一次性读取旧智库插件的设置。书籍数据仍保留在 vault 的「智库」目录。
      try {
        const oldPath = `${this.app.vault.configDir}/plugins/zhiku/data.json`;
        stored = JSON.parse(await this.app.vault.adapter.read(oldPath));
        migrated = true;
      } catch (_) {
        stored = {};
      }
    }
    this.settings = Object.assign({}, DEFAULT_SETTINGS, stored);
    if (migrated) await this.saveSettings();
    if (this.settings.backend === "ollama") {
      const base = (this.settings.baseUrl || "http://localhost:11434").replace(/\/+$/, "");
      this.settings.backend = "openai";
      this.settings.baseUrl = /\/v1$/i.test(base) ? base : `${base}/v1`;
      await this.saveSettings();
    }
    if (this.settings.backend === "hunyuan" && this.settings.baseUrl === "https://api.hunyuan.cloud.tencent.com/v1") {
      this.settings.baseUrl = BACKEND_PRESETS.hunyuan.baseUrl;
      if (["hunyuan-turbos-latest", "hunyuan-lite"].includes(this.settings.model)) {
        this.settings.model = BACKEND_PRESETS.hunyuan.model;
      }
      await this.saveSettings();
    }
  }
  async saveSettings(): Promise<void> {
    const pluginData = (await this.loadData()) || {};
    await this.saveData({ ...pluginData, zhikuSettings: this.settings });
  }

  applyLibraryDataFolderVisibility(): void {
    document.body.classList.toggle("sunmoonglow-hide-library-data", !this.settings.showLibraryDataFolder);
  }

  async activateView(): Promise<void> {
    const existing = this.app.workspace.getLeavesOfType(VIEW_TYPE_ZHIKU)[0];
    const root: unknown = existing?.getRoot();
    const inMain =
      root === (this.app.workspace as any).rootSplit || root === "root";
    if (existing && inMain) {
      this.app.workspace.revealLeaf(existing);
      return;
    }
    const leaf = this.app.workspace.getLeaf(true);
    await leaf.setViewState({ type: VIEW_TYPE_ZHIKU, active: true });
    this.app.workspace.revealLeaf(leaf);
  }

  /**
   * 点击「拆一本书」的主入口：打开电脑本地文件选择窗口
   */
  async pickFileToDissect(): Promise<void> {
    const existingBooks = await loadBooks(this.app);
    if (!canUseFreeBookOrDissect(existingBooks.length)) {
      openProUpgradeModal(`无限导入与 AI 拆书（免费版限免费拆解 ${FREE_DISSECT_LIMIT} 本书）`);
      return;
    }
    const file = await pickLocalBookFile();
    if (!file) return;
    recordFreeDissectUsage();
    await this.processBookFile(file.name, file.path, file.buffer);
  }

  /**
   * 拆解当前正在查看的笔记
   */
  async dissectActiveNote(): Promise<void> {
    const existingBooks = await loadBooks(this.app);
    if (!canUseFreeBookOrDissect(existingBooks.length)) {
      openProUpgradeModal(`无限导入与 AI 拆书（免费版限免费拆解 ${FREE_DISSECT_LIMIT} 本书）`);
      return;
    }
    const f = this.app.workspace.getActiveFile();
    if (!f) {
      new Notice("当前没有打开的笔记");
      return;
    }
    recordFreeDissectUsage();
    await this.dissectVaultFile(f);
  }

  /**
   * 兼容从 vault 内部文件导入
   */
  async dissectVaultFile(file: TFile, startImmediately = false): Promise<void> {
    const buf = await this.app.vault.readBinary(file);
    await this.processBookFile(file.name, file.path, buf, startImmediately);
  }

  /**
   * 保持向后兼容的方法名
   */
  async dissectFile(file: TFile, startImmediately = false): Promise<void> {
    return this.dissectVaultFile(file, startImmediately);
  }

  /**
   * 核心处理：解析电子书、保存原件与正文、准备导读与章节，弹出模式选择
   */
  async processBookFile(
    fileName: string,
    filePath: string,
    rawBytes: ArrayBuffer,
    startImmediately = false
  ): Promise<void> {
    const s = this.settings;

    if (this.activeDissectWidget && !this.activeDissectWidget.isFinished) {
      const root = this.activeDissectWidget.getRootEl();
      if (root && document.body.contains(root)) {
        this.activeDissectWidget.expand();
        new Notice(`已有任务《${this.activeDissectWidget.bookTitle}》正在运行中，已为您展开工作台面板。`, 4000);
        return;
      }
      try { this.activeDissectWidget.close(); } catch {}
      this.activeDissectWidget = null;
    }

    const baseName = fileName.replace(/\.[^.]+$/, "");
    const ocrCtrl = createOcrController();
    let isCancelledByUser = false;

    const widget = new DissectProgressWidget(this.app, baseName);
    widget.plugin = this;
    widget.stage = "scan";
    this.activeDissectWidget = widget;

    widget.onPauseScan = () => {
      ocrCtrl.pause();
      widget.isPaused = true;
      widget.addLog("已暂停扫描", "warn");
      widget.updateProgress(widget.currentChapterIndex, widget.totalChapters, "已暂停扫描 · 点击「继续扫描」恢复");
      void this.view?.refresh();
    };

    widget.onResumeScan = () => {
      ocrCtrl.resume();
      widget.isPaused = false;
      widget.addLog("已恢复扫描", "info");
      widget.updateProgress(widget.currentChapterIndex, widget.totalChapters, "正在恢复文件扫描…");
      void this.view?.refresh();
    };

    widget.onDiscardScan = () => {
      isCancelledByUser = true;
      ocrCtrl.cancel();
      new Notice(`已彻底取消并删除《${fileName}》的解析任务。`, 4000);
    };

    widget.onClose = () => {
      if (this.activeDissectWidget === widget) {
        this.activeDissectWidget = null;
      }
      void this.view?.refresh();
    };

    widget.open();
    widget.addLog(`开始读取并解析电子书：《${fileName}》`, "info");
    void this.view?.refresh();

    let lastLoggedMilestone = 0;
    const onProgress: BookProgressCallback = (cur, total, msg, stage) => {
      if (isCancelledByUser || ocrCtrl.isCancelled) return;
      widget.updateProgress(cur, total, msg);

      if (stage === "ocr" && lastLoggedMilestone === 0) {
        widget.addLog(`检测到扫描版页面，已启动本地原生 OCR 识别引擎（共 ${total} 页）`, "warn");
        lastLoggedMilestone = 1;
      }

      if (total > 0 && cur > 0) {
        const pct = Math.floor((cur / total) * 100);
        if (pct >= 25 && lastLoggedMilestone < 25) {
          widget.addLog(`扫描解析进度已达 25%（第 ${cur}/${total} 页）`, "info");
          lastLoggedMilestone = 25;
        } else if (pct >= 50 && lastLoggedMilestone < 50) {
          widget.addLog(`扫描解析进度已达 50%（第 ${cur}/${total} 页）`, "info");
          lastLoggedMilestone = 50;
        } else if (pct >= 75 && lastLoggedMilestone < 75) {
          widget.addLog(`扫描解析进度已达 75%（第 ${cur}/${total} 页）`, "info");
          lastLoggedMilestone = 75;
        }
      }
    };

    try {
      // 1. 先计算原文件的 SHA-256 哈希（在任何可能转移 ArrayBuffer 的操作之前）
      const originalId = await this.hashBytes(rawBytes);
      const adapter = this.app.vault.adapter;
      const ensure = async (path: string) => {
        if (!(await adapter.exists(DATA_DIR))) await adapter.mkdir(DATA_DIR);
        if (!(await adapter.exists(path))) await adapter.mkdir(path);
      };
      await ensure(`${DATA_DIR}/sources`);
      await ensure(`${DATA_DIR}/.dissect-cache`);
      await ensure(`${DATA_DIR}/.dissect-cache/by-original`);

      const ext = (fileName.split(".").pop() || "txt").toLowerCase();
      // 不再将原始 PDF/EPUB 二进制大文件永久写入库内 sources/original/（避免撑爆 iCloud / 手机存储空间）；
      // 去重与免重扫缓存统一由 .dissect-cache/by-original/<hash>.json + 提取后的纯文本 sources/<sourceId>.txt 承担。
      const originalPath = "";

      let normalized = "";
      const originalRefPath = `${DATA_DIR}/.dissect-cache/by-original/${originalId}.json`;
      if (await adapter.exists(originalRefPath)) {
        try {
          const refData = JSON.parse(await adapter.read(originalRefPath));
          if (refData?.sourceId) {
            const cachedSourcePath = `${DATA_DIR}/sources/${refData.sourceId}.txt`;
            if (await adapter.exists(cachedSourcePath)) {
              const cachedText = await adapter.read(cachedSourcePath);
              if (cachedText && cachedText.length >= 50) {
                normalized = cachedText;
                widget.updateProgress(100, 100, "检测到本地已存在扫描解析缓存，已直接载入…");
                widget.addLog(`⚡ 检测到《${fileName}》已有完整本地扫描解析缓存，已直接载入（免除重新扫描）！`, "success");
              }
            }
          }
        } catch (_) {}
      }

      if (!normalized) {
        // 2. 传入切片副本进行文本提取，确保底层原始 rawBytes 永远不会被 Web Worker 线程 detach
        const content = await extractBookText(
          this.app,
          fileName,
          rawBytes.slice(0),
          onProgress,
          ocrCtrl
        );
        normalized = sanitizeSourceText(content).replace(/\n{3,}/g, "\n\n").trim();
      }

      if (normalized.length < 50) {
        widget.showError("提取到的文字内容过少（少于 50 字符），无法建立有效的书籍结构。");
        return;
      }

      widget.updateProgress(100, 100, "正文与插图提取完成，正在分析目录与导读…");
      widget.addLog(`《${fileName}》内容提取完成，正在分析书籍结构…`, "success");

      const sourceId = await this.hashText(normalized);
      try {
        await adapter.write(originalRefPath, JSON.stringify({ originalId, sourceId, fileName, updatedAt: new Date().toISOString() }, null, 2));
      } catch (_) {}
      const sourcePath = `${DATA_DIR}/sources/${sourceId}.txt`;
      if (!(await adapter.exists(sourcePath))) {
        await adapter.write(sourcePath, normalized);
      }

      // PDF 使用首页，EPUB 优先使用包内声明的真正封面。
      if (ext === "pdf" || ext === "epub") {
        try {
          const cover = ext === "pdf"
            ? { bytes: await extractPdfCover(this.app, rawBytes), ext: "jpg" }
            : extractEpubCover(rawBytes);
          if (cover?.bytes) {
            await ensure(`${DATA_DIR}/covers`);
            const coverPath = `${DATA_DIR}/covers/b${sourceId.slice(0, 16)}.${cover.ext}`;
            await adapter.writeBinary(coverPath, cover.bytes);
          }
        } catch (e) {
          console.warn("自动提取并保存电子书封面失败", e);
        }
      }
      widget.sourceId = sourceId;
      widget.updateCover();

      if (startImmediately) {
        void this.startDissectionWorkflow(normalized, baseName, filePath, widget);
        return;
      }

      let title = baseName;
      let author = "未知作者";
      let introduction = "";
      const toc = autoExtractChapters(normalized);
      const hasKey = hasAIConfiguration(s);

      if (hasKey) {
        try {
          widget.updateProgress(100, 100, "正在智能生成导读与元数据…");
          const answer = await chatCompletion(
            s,
            [
              {
                role: "system",
                content:
                  "你是严谨的图书导读助手。只根据提供的已解析正文节选介绍书籍，不混入模型记忆；证据不足时明确说明。简体中文，简短自然。",
              },
              {
                role: "user",
                content: `请返回 JSON：{"title":"书名","author":"作者或未知作者","introduction":"80-140字介绍"}。仅使用以下实际解析到的信息，不得推测未提供的内容。目录候选：${toc.slice(0, 60).map((x) => x[0]).join("；")}\n正文节选：\n${normalized.slice(0, 18000)}`,
              },
            ],
            { json: true, maxTokens: 900 }
          );
          const parsed = extractJson(answer);
          title = String(parsed.title || title);
          author = String(parsed.author || author);
          introduction = String(parsed.introduction || "");
        } catch (e) {
          console.warn("书籍介绍生成失败", e);
        }
      }

      // 关键保障：一旦提取出文本与元数据，立即持久化初始化断点缓存并刷新书架！
      // 这样即使用户中途关闭 Obsidian 或软件崩溃，书架也能立即呈现该书的待拆解暂存卡片，绝不丢失！
      const cacheDir = `${DATA_DIR}/.dissect-cache`;
      await ensure(cacheDir);
      const initialCheckpointPath = `${cacheDir}/${sourceId}.json`;
      if (!(await adapter.exists(initialCheckpointPath))) {
        const initCheckpoint = {
          version: 2,
          sourceId,
          meta: {
            title,
            author,
            introduction,
            toc: toc.map((x) => x[0]),
          },
          stage: "scanned",
          chapters: {},
          total: toc.length,
          updatedAt: new Date().toISOString(),
        };
        await adapter.write(initialCheckpointPath, JSON.stringify(initCheckpoint, null, 2));
      }
      void this.view?.refresh();

      const preset = BACKEND_PRESETS[s.backend] || { label: s.backend };

      // 扫描解析与导读提取完毕，扫描阶段圆满结束：立即彻底关闭扫描浮层！
      widget.close();
      if (this.activeDissectWidget === widget) {
        this.activeDissectWidget = null;
      }

      const coverSrc = await this.resolveBookCoverUrl(title, sourceId);

      new ImportChoiceModal(
        this.app,
        this,
        {
          title,
          author,
          introduction,
          tocCount: toc.length,
          backendName: preset.label,
          modelName: s.model,
          hasApiKey: hasKey,
          coverSrc,
        },
        (chosenModel) => {
          if (chosenModel) s.model = chosenModel;
          void this.startDissectionWorkflow(normalized, title, filePath);
        }
      ).open();

      if (!hasKey) {
        new Notice("当前模型服务尚未配置完整。请先在「设置 · 智库」中完成配置。", 7000);
      }
    } catch (e: any) {
      if (isCancelledByUser || ocrCtrl.isCancelled || e?.message === "OCR_CANCELLED" || String(e?.message).includes("已彻底终止并取消")) {
        try { widget.close(); } catch {}
        return; // 用户主动取消，不再弹出任何二次错误提示
      }
      widget.showError(`提取失败：${e?.message || e}`);
      console.error("电子书解析失败：", e);
    }
  }

  private async hashText(value: string): Promise<string> {
    return this.hashBytes(new TextEncoder().encode(value).buffer);
  }

  private async hashBytes(value: ArrayBuffer): Promise<string> {
    const digest = await crypto.subtle.digest("SHA-256", value);
    return Array.from(new Uint8Array(digest))
      .map((n) => n.toString(16).padStart(2, "0"))
      .join("");
  }

  /**
   * 将电子书原文保存为独立阅读书籍（阅读原著模式）
   */
  private async openImportedReader(data: {
    id: string;
    title: string;
    author: string;
    introduction: string;
    sourceId: string;
    sourcePath: string;
    originalPath: string;
    filePath: string;
    chapters: Array<[string, string]>;
  }): Promise<void> {
    const adapter = this.app.vault.adapter;
    const dir = `${DATA_DIR}/read/${data.id}`;
    if (!(await adapter.exists(`${DATA_DIR}/read`))) await adapter.mkdir(`${DATA_DIR}/read`);
    if (!(await adapter.exists(dir))) await adapter.mkdir(dir);

    const chapters = data.chapters.filter((x) => String(x[1] || "").trim()).slice(0, 120);
    const chapterData = chapters.length
      ? chapters
      : [[data.title, "原文已保存，但暂未识别出章节边界。\n\n" + String(data.chapters.map((x) => x[1]).join("\n\n"))]];

    const book: any = {
      id: data.id,
      title: data.title,
      author: data.author,
      color: "linear-gradient(135deg,#c8b49c,#8e7158)",
      nodeColor: "#7f9468",
      persona: { emoji: "📚", voice: data.author, line: "" },
      chapters: chapterData.map((x) => ({ t: x[0], summary: "", pts: [], cases: [], quotes: [], actions: [] })),
      overview: { problem: data.introduction, insight: "", learn: "" },
      source: { id: data.sourceId, path: data.sourcePath },
      importState: {
        status: "ready",
        originalPath: data.originalPath,
        originalFilePath: data.filePath,
        introBasis: "根据已解析原文节选生成",
      },
    };

    const index: any = {
      bookId: data.id,
      title: data.title,
      author: data.author,
      source: "已解析原文",
      generated: new Date().toISOString(),
      structured: false,
      chapters: [],
    };

    for (let ci = 0; ci < chapterData.length; ci++) {
      const text = String(chapterData[ci][1] || "");
      index.chapters.push({ ci, t: chapterData[ci][0], chars: text.length, located: !!text });
      await adapter.write(`${dir}/${ci}.json`, JSON.stringify({ ci, t: chapterData[ci][0], text }));
    }
    await adapter.write(`${dir}/index.json`, JSON.stringify(index));

    // 保存从 PDF 或 EPUB 中提取的正文插图到 read/{id}/figs/
    const extractedFigs = new Map<string, ArrayBuffer>([
      ...getLastExtractedPdfFigures(),
      ...getLastExtractedEpubFigures(),
    ]);
    if (extractedFigs.size > 0) {
      const figsDir = `${dir}/figs`;
      if (!(await adapter.exists(figsDir))) await adapter.mkdir(figsDir);
      for (const [relPath, buf] of extractedFigs.entries()) {
        try {
          await adapter.writeBinary(`${dir}/${relPath}`, buf);
        } catch (e) {
          console.warn("保存 PDF 正文插图失败：", relPath, e);
        }
      }
    }

    const manifestPath = `${DATA_DIR}/read/manifest.json`;
    let manifest: any = { generated: null, books: {} };
    try {
      manifest = JSON.parse(await adapter.read(manifestPath));
    } catch {}
    manifest.books = manifest.books || {};
    manifest.books[data.id] = {
      title: data.title,
      chapters: chapterData.length,
      located: index.chapters.filter((x: any) => x.located).length,
      chars: index.chapters.reduce((n: number, x: any) => n + x.chars, 0),
      source: "已解析原文",
      skippedChapters: [],
    };
    manifest.generated = new Date().toISOString();
    await adapter.write(manifestPath, JSON.stringify(manifest, null, 1));

    book.coverUrl = await this.findBookCover(data.id);

    await saveBook(this.app, book);
    await this.activateView();
    await this.view?.refresh();
    if (this.view) {
      this.view.mode = "book";
      this.view.currentBookId = data.id;
      this.view.detailTab = "read";
      this.view.render();
    }
  }

  /**
   * 启动 AI 完整智能拆书流程
   */
  async startDissectionWorkflow(
    content: string,
    fallbackTitle: string,
    filePath?: string,
    existingWidget?: DissectProgressWidget,
    initialSkipRejectedChapterIndex = -1
  ): Promise<void> {
    const s = this.settings;
    if (!hasAIConfiguration(s)) {
      new Notice("请先在「设置 · 智库」中完成模型服务配置，再开始拆解。", 6000);
      return;
    }

    let widget: DissectProgressWidget;
    if (existingWidget && !existingWidget.isFinished) {
      widget = existingWidget;
      widget.setStage("dissect", fallbackTitle);
      widget.expand();
    } else {
      if (this.activeDissectWidget && !this.activeDissectWidget.isFinished) {
        const root = this.activeDissectWidget.getRootEl();
        if (root && document.body.contains(root)) {
          this.activeDissectWidget.expand();
          new Notice(`已有书籍《${this.activeDissectWidget.bookTitle}》正在拆解中，已为您展开进度面板。`, 4000);
          return;
        }
        try { this.activeDissectWidget.close(); } catch {}
        this.activeDissectWidget = null;
      }
      widget = new DissectProgressWidget(this.app, fallbackTitle);
      widget.open();
    }

    const sourceId = await sha256(sanitizeSourceText(content).replace(/\n{3,}/g, "\n\n").trim());
    let isCancelled = false;
    widget.plugin = this;
    widget.sourceId = sourceId;
    widget.updateCover();
    this.activeDissectWidget = widget;
    widget.onCancel = () => {
      isCancelled = true;
      widget.addLog("已请求暂停拆解，正在保存当前断点…", "warn");
      void this.view?.refresh();
    };
    widget.onClose = () => {
      if (this.activeDissectWidget === widget) {
        this.activeDissectWidget = null;
      }
      void this.view?.refresh();
    };
    widget.onDiscard = async () => {
      try {
        const adapter = this.app.vault.adapter;
        const cacheDir = `${DATA_DIR}/.dissect-cache`;
        const path = `${cacheDir}/${sourceId}.json`;
        const bak = `${cacheDir}/${sourceId}.json.bak`;
        if (await adapter.exists(path)) await adapter.remove(path);
        if (await adapter.exists(bak)) await adapter.remove(bak);
        new Notice(`已清空《${fallbackTitle}》的拆解断点缓存。`, 4000);
        void this.view?.refresh();
      } catch (e) {
        console.warn("清理断点缓存失败", e);
      }
    };

    const progress = (msg: string) => {
      const m = msg.match(/第\s*(\d+)\/(\d+)\s*章/);
      const mToc = msg.match(/共\s*(\d+)\s*章/);
      if (m) {
        const cur = parseInt(m[1], 10);
        const total = parseInt(m[2], 10);
        widget.updateProgress(cur, total, msg);
      } else if (mToc) {
        const total = parseInt(mToc[1], 10);
        widget.updateProgress(widget.currentChapterIndex, total, msg);
      } else if (msg.includes("全书各章拆解完毕") || msg.includes("三问总览")) {
        widget.updateProgress(widget.totalChapters || 1, widget.totalChapters || 1, msg);
      } else {
        widget.updateProgress(widget.currentChapterIndex, widget.totalChapters, msg);
      }
      widget.addLog(msg, msg.startsWith("✓") || msg.includes("完成") ? "success" : "info");
    };

    const run = async (skipRejectedChapterIndex = -1) => {
      try {
        const adapter = this.app.vault.adapter;
        const cacheDir = `${DATA_DIR}/.dissect-cache`;
        const sourceDir = `${DATA_DIR}/sources`;
        const ensure = async (path: string) => {
          if (!(await adapter.exists(DATA_DIR))) await adapter.mkdir(DATA_DIR);
          if (!(await adapter.exists(path))) await adapter.mkdir(path);
        };

        const storage: DissectStorage = {
          load: async (sourceId: string): Promise<DissectCheckpoint | null> => {
            const path = `${cacheDir}/${sourceId}.json`;
            for (const candidate of [path, path + ".bak"]) {
              if (!(await adapter.exists(candidate))) continue;
              try {
                return JSON.parse(await adapter.read(candidate)) as DissectCheckpoint;
              } catch {
                /* 读取备份 */
              }
            }
            return null;
          },
          save: async (sourceId: string, checkpoint: DissectCheckpoint) => {
            await ensure(cacheDir);
            const path = `${cacheDir}/${sourceId}.json`;
            if (await adapter.exists(path)) {
              const previous = await adapter.read(path);
              try {
                JSON.parse(previous);
                await adapter.write(path + ".bak", previous);
              } catch {
                /* 保留已有备份 */
              }
            }
            await adapter.write(path, JSON.stringify(checkpoint));
            if (checkpoint.stage === "init") {
              void this.view?.refresh();
            }
          },
          saveSource: async (sourceId: string, text: string) => {
            await ensure(sourceDir);
            const path = `${sourceDir}/${sourceId}.txt`;
            if (!(await adapter.exists(path)) || (await adapter.read(path)) !== text) {
              await adapter.write(path, text);
            }
          },
        };

        widget.addLog("开始连接 AI 服务商并分析章节结构…", "info");
        const book = await dissectText(
          content,
          fallbackTitle,
          s,
          progress,
          storage,
          () => isCancelled,
          skipRejectedChapterIndex
        );

        // 拆书会清理原文，清理后的哈希可能与导入时不同；保留已提取封面。
        const importedCover = await this.findBookCover(`b${sourceId.slice(0, 16)}`);
        if (importedCover && !(await this.findBookCover(book.id))) {
          const ext = importedCover.split(".").pop() || "jpg";
          const finalCover = `${DATA_DIR}/covers/${book.id}.${ext}`;
          await adapter.writeBinary(finalCover, await adapter.readBinary(importedCover));
        }

        // 保存原著章节正文到 read/{book.id}/ 目录，并更新 manifest.json
        const rawChapters: Array<[string, string]> = (book as any).rawChapters || [];
        if (rawChapters.length > 0) {
          widget.addLog(`正在落盘原书正文（共 ${rawChapters.length} 章）…`, "info");
          const readDir = `${DATA_DIR}/read/${book.id}`;
          await ensure(`${DATA_DIR}/read`);
          await ensure(readDir);

          const index = {
            bookId: book.id,
            title: book.title,
            author: book.author,
            source: "已解析原文",
            generated: new Date().toISOString(),
            structured: false,
            chapters: [] as any[],
          };

          for (let ci = 0; ci < rawChapters.length; ci++) {
            const [ct, chText] = rawChapters[ci];
            index.chapters.push({ ci, t: ct, chars: chText.length, located: !!chText });
            await adapter.write(
              `${readDir}/${ci}.json`,
              JSON.stringify({ ci, t: ct, text: chText })
            );
          }
          await adapter.write(`${readDir}/index.json`, JSON.stringify(index));

          // 保存从 PDF 或 EPUB 中提取的正文插图到 read/{book.id}/figs/
          const extractedFigs = new Map<string, ArrayBuffer>([
            ...getLastExtractedPdfFigures(),
            ...getLastExtractedEpubFigures(),
          ]);
          if (extractedFigs.size > 0) {
            const figsDir = `${readDir}/figs`;
            await ensure(figsDir);
            for (const [relPath, buf] of extractedFigs.entries()) {
              try {
                await adapter.writeBinary(`${readDir}/${relPath}`, buf);
              } catch (e) {
                console.warn("保存 PDF 正文插图失败：", relPath, e);
              }
            }
          }

          const manifestPath = `${DATA_DIR}/read/manifest.json`;
          let manifest: any = { generated: null, books: {} };
          try {
            manifest = JSON.parse(await adapter.read(manifestPath));
          } catch {}
          manifest.books = manifest.books || {};
          manifest.books[book.id] = {
            title: book.title,
            chapters: rawChapters.length,
            located: index.chapters.filter((x: any) => x.located).length,
            chars: index.chapters.reduce((n: number, x: any) => n + x.chars, 0),
            source: "已解析原文",
            skippedChapters: [],
          };
          manifest.generated = new Date().toISOString();
          await adapter.write(manifestPath, JSON.stringify(manifest, null, 1));
        }

        delete (book as any).rawChapters;

        // 后处理技能候选
        widget.addLog("正在提炼技能候选…", "info");
        let postError = "";
        try {
          const skills = await loadSkills(this.app);
          book.pending = await runPostDissect(
            book,
            skills.map((x) => x.name),
            async (system, user, maxTokens) => {
              const messages = [
                { role: "system" as const, content: system },
                { role: "user" as const, content: user },
              ];
              try {
                return await chatCompletion(s, messages, { json: true, maxTokens });
              } catch {
                return chatCompletion(s, messages, { maxTokens });
              }
            }
          );
        } catch (e: any) {
          postError = e?.message || String(e);
        }

        // 自动入库实践技能，保证新书具备实践应用
        try {
          const res = await commitBookSkills(this.app, book);
          if (res.addedSkills > 0) {
            widget.addLog(`✓ 成功生成并入库 ${res.addedSkills} 项实践技能`, "success");
          }
        } catch (e: any) {
          console.warn("技能自动入库警告", e);
        }

        book.coverUrl = await this.findBookCover(book.id);

        await saveBook(this.app, book);
        bumpActivity("books", 1);
        widget.addLog("✓ 拆书完成（如需导出为标准 Markdown 留存，可在书籍详情页一键导出精炼 .md）", "success");

        await this.activateView();
        await this.view?.refresh();

        widget.showComplete(() => {
          if (this.view) {
            this.view.mode = "book";
            this.view.currentBookId = book.id;
            this.view.detailTab = "overview";
            this.view.render();
          }
        }, book.chapters.filter((chapter) => !!chapter.skippedReason).length);
      } catch (e: any) {
        const msg = e?.message || String(e);
        widget.onSkipRejectedChapter = /Content Exists Risk|内容被服务商审核拒绝/i.test(msg)
          ? () => { isCancelled = false; void run(Math.max(0, widget.currentChapterIndex - 1)); }
          : undefined;
        if (isCancelled || msg.includes("取消") || msg.includes("暂停")) {
          widget.showPaused("拆解已暂停。断点进度已完整保存在本地，点击继续可继续拆解。", () => {
            isCancelled = false;
            void run();
          });
        } else {
          widget.showError(msg, () => {
            isCancelled = false;
            void run();
          });
        }
      }
    };

    void run(initialSkipRejectedChapterIndex);
  }

  // 供 view.ts 调用：弹一个输入框
  promptInput(ph: string): Promise<string | null> {
    return new Promise((resolve) => new InputModal(this.app, ph, resolve).open());
  }
}
