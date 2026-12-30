import { setSafeHtml } from "../../../../src/utils/safe-dom";
import { Component, MarkdownRenderer, Notice } from "obsidian";
import type { App } from "obsidian";
import { chatCompletionStream, hasAIConfiguration, type AISettings } from "./ai";
import {
  buildVaultNotesIndex,
  clearIparaDemoNotes,
  createIparaDemoNotes,
  formatVaultNotesContext,
  hasIparaDemoNotes,
  NOTE_STATUS_OPTIONS,
  openVaultNoteInObsidian,
  readVaultNoteRaw,
  searchVaultNotesForQuestion,
  updateVaultNoteStatus,
  type VaultNoteHit,
  type VaultNoteItem,
  type VaultNotesIndex,
} from "./vaultNotes";

export interface NotesLibraryUIState {
  selectedTop: string; // "all" 或具体目录名
  selectedSub: string; // "all" 或具体子目录名
  selectedTag: string; // "" 或标签名
  selectedStatus: string; // "" 全部 | "__none__" 未设状态 | 具体状态
  query: string;
  sortBy: "mtime" | "links";
  layout: "grid" | "list" | "table" | "board";
  includeZhikuBooks: boolean;
  activeNotePath: string | null;
  pageSize: number;
  creatingOpen?: boolean;
  aiQuestion?: string;
  aiAnswer?: string;
  aiHits?: VaultNoteHit[];
  aiLoading?: boolean;
  aiError?: string;
  aiWithBooks?: boolean;
}

const DEFAULT_PAGE_SIZE = 36;
const DEFAULT_LINKS_LIMIT = 12;

export function createDefaultNotesLibraryState(): NotesLibraryUIState {
  return {
    selectedTop: "all",
    selectedSub: "all",
    selectedTag: "",
    selectedStatus: "",
    query: "",
    sortBy: "mtime",
    layout: "grid",
    includeZhikuBooks: false,
    activeNotePath: null,
    pageSize: DEFAULT_PAGE_SIZE,
    aiWithBooks: true,
  };
}

export interface RenderNotesLibraryOptions {
  app: App;
  settings?: AISettings | null;
  component: Component;
  container: HTMLElement;
  state: NotesLibraryUIState;
  cachedIndex?: VaultNotesIndex | null;
  onIndexLoaded?: (index: VaultNotesIndex) => void;
  onAskAi?: (note: VaultNoteItem) => void;
  onAskRoundtable?: (note: VaultNoteItem) => void;
  onSearchBooksContext?: (question: string) => { context: string; bookTitles: string[] };
  onRequestRerender: () => void;
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  cls?: string | null,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** 严格按 UI_COMPONENTS.md 生成已封版 glowButton（.gradient-glow-btn）DOM 节点 */
function makeGlowBtn(opts: {
  label?: string;
  html?: string;
  variant?: "primary" | "secondary" | "danger" | "filter" | "ghost";
  size?: "sm" | "md" | "lg" | "icon" | "icon-sm";
  active?: boolean;
  extraClass?: string;
  title?: string;
  ariaLabel?: string;
  type?: "button" | "submit";
}): HTMLButtonElement {
  const cls = ["gradient-glow-btn", opts.active ? "active is-active" : "", opts.extraClass || ""].filter(Boolean).join(" ");
  const btn = el("button", cls) as HTMLButtonElement;
  btn.type = opts.type || "button";
  btn.dataset.variant = opts.variant || "secondary";
  btn.dataset.size = opts.size || "sm";
  btn.dataset.particle = "off";
  if (opts.active) btn.setAttribute("aria-pressed", "true");
  if (opts.title) btn.title = opts.title;
  if (opts.ariaLabel) btn.setAttribute("aria-label", opts.ariaLabel);
  if (opts.html !== undefined) setSafeHtml(btn, opts.html);
  else if (opts.label !== undefined) btn.textContent = opts.label;
  return btn;
}

/** 严格按 UI_COMPONENTS.md 生成已封版 glowTag（.glow-tag）DOM 节点 */
function makeGlowTag(
  label: string,
  variant: "neutral" | "warm" | "gold" | "coral" | "success" | "danger" | "info" = "neutral",
  size: "sm" | "md" = "sm",
  extraClass = "",
): HTMLSpanElement {
  const sp = el("span", ["glow-tag", extraClass].filter(Boolean).join(" "), label);
  sp.dataset.variant = variant;
  sp.dataset.size = size;
  return sp;
}

function statusToGlowVariant(status: string): "neutral" | "warm" | "success" | "info" {
  if (status === "已完成" || status === "常青") return "success";
  if (status === "进行中") return "warm";
  if (status === "收集") return "info";
  return "neutral";
}

function setDemoHighlightTitle(node: HTMLElement, title: string): void {
  const raw = String(title || "");
  const m = raw.match(/^(?:（演示）|\(演示\)|演示\s+)(.*)$/);
  if (m) {
    node.appendChild(el("span", "sb-note-demo-red", "（演示）"));
    node.appendChild(document.createTextNode(m[1]));
  } else {
    node.textContent = raw;
  }
}

function formatRelativeDate(ts: number): string {
  if (!ts) return "";
  const d = new Date(ts);
  const now = new Date();
  const diffMs = now.getTime() - ts;
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "刚刚";
  if (diffMin < 60) return `${diffMin} 分钟前`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24 && d.getDate() === now.getDate()) return `今天 ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay === 1) return "昨天";
  if (diffDay < 7) return `${diffDay} 天前`;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return y === now.getFullYear() ? `${m}-${day}` : `${y}-${m}-${day}`;
}

function stripLeadingFrontmatter(md: string): string {
  return String(md || "").replace(/^---[\s\S]*?---\s*\n?/, "");
}

const EDIT_OUT_SVG = `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>`;
const LINK_SVG = `<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`;
const AI_SPARK_SVG = `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/></svg>`;
const USERS_SVG = `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="7" r="3"/><path d="M3 20c0-3 2.5-5 6-5s6 2 6 5"/><circle cx="17" cy="8" r="2.2"/><path d="M16 14.2c2.5.4 4.5 2 4.5 4.8"/></svg>`;
const GRID_SVG = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>`;
const LIST_SVG = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="4" cy="6" r="1" fill="currentColor"/><circle cx="4" cy="12" r="1" fill="currentColor"/><circle cx="4" cy="18" r="1" fill="currentColor"/></svg>`;
const TABLE_SVG = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="3" y1="10" x2="21" y2="10"/><line x1="9" y1="10" x2="9" y2="20"/><line x1="15" y1="10" x2="15" y2="20"/></svg>`;
const BOARD_SVG = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="5" height="15" rx="1.2"/><rect x="9.5" y="4" width="5" height="11" rx="1.2"/><rect x="16" y="4" width="5" height="16" rx="1.2"/></svg>`;
const REFRESH_SVG = `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>`;

/** 渲染「智慧书房 · 笔记库」完整独立软件视图（分页秒开 + 纸质阅读器） */
export async function renderNotesLibraryView(opts: RenderNotesLibraryOptions): Promise<void> {
  const { app, settings, component, container, state } = opts;
  const mount = el("div", "sb-notes-page");
  container.appendChild(mount);

  const reloadFreshIndex = async () => {
    const fresh = await buildVaultNotesIndex(app, settings, { includeZhikuBooks: state.includeZhikuBooks });
    opts.onIndexLoaded?.(fresh);
    opts.onRequestRerender();
  };

  let index = opts.cachedIndex || null;
  if (!index) {
    const loading = el("div", "sb-notes-loading", "正在整理当前仓库的笔记结构……");
    mount.appendChild(loading);
    index = await buildVaultNotesIndex(app, settings, { includeZhikuBooks: state.includeZhikuBooks });
    opts.onIndexLoaded?.(index);
    if (!mount.isConnected) return;
    mount.replaceChildren();
  }

  // 若正在阅读某篇笔记，直接渲染纸质阅读器视图
  if (state.activeNotePath) {
    const activeItem = index.items.find((it) => it.path === state.activeNotePath);
    if (activeItem) {
      await renderNoteReader(mount, activeItem, index, opts);
      return;
    }
    state.activeNotePath = null;
  }

  const demoExists = hasIparaDemoNotes(app);

  // ===== 1. 顶部软件级抬头（单行紧凑左右对齐） =====
  const header = el("header", "sb-notes-header");
  const titleCol = el("div", "sb-notes-title-col");
  const kickerRow = el("div", "sb-notes-kicker-row");
  kickerRow.appendChild(el("span", "sb-notes-kicker", "VAULT NOTES · 个人笔记库"));
  if (index.unwrappedRoot) {
    kickerRow.appendChild(el("span", "sb-notes-root-badge", index.unwrappedRoot));
  }
  titleCol.appendChild(kickerRow);
  titleCol.appendChild(el("h2", "sb-notes-heading", "我的笔记库"));

  const metaParts: string[] = [
    `${index.items.length} 篇笔记`,
    `${index.topGroups.length} 个分类`,
    `${index.totalLinks} 条双链关联`,
  ];
  titleCol.appendChild(el("p", "sb-notes-subtitle", metaParts.join(" · ")));
  header.appendChild(titleCol);

  // 计算当前上下文的新建笔记落盘目录（完全尊重用户真实目录结构）
  const resolveCreateTargetDir = (): string => {
    const parts: string[] = [];
    if (index!.unwrappedRoot) parts.push(index!.unwrappedRoot);
    if (state.selectedTop !== "all" && state.selectedTop !== "未分类") {
      parts.push(state.selectedTop);
      if (state.selectedSub !== "all") parts.push(state.selectedSub);
    } else if (index!.topGroups.length > 0) {
      const inbox = index!.topGroups.find((g) => /收集|inbox/i.test(g.name));
      if (inbox) parts.push(inbox.name);
    }
    return parts.join("/");
  };

  const createNewNoteInTargetDir = async (rawTitle: string) => {
    const cleanTitle = rawTitle.replace(/[\\/:*?"<>|#^\[\]]/g, " ").trim();
    if (!cleanTitle) {
      new Notice("请先输入笔记标题");
      return;
    }
    const dir = resolveCreateTargetDir();
    if (dir) {
      let acc = "";
      for (const seg of dir.split("/").filter(Boolean)) {
        acc = acc ? `${acc}/${seg}` : seg;
        if (!app.vault.getAbstractFileByPath(acc)) {
          try { await app.vault.createFolder(acc); } catch (_) {}
        }
      }
    }
    const basePath = dir ? `${dir}/${cleanTitle}` : cleanTitle;
    let filePath = `${basePath}.md`;
    let seq = 2;
    while (app.vault.getAbstractFileByPath(filePath)) {
      filePath = `${basePath} ${seq}.md`;
      seq++;
    }
    const today = new Date().toISOString().slice(0, 10);
    const tpl = `---\ncreated: ${today}\n---\n\n# ${cleanTitle}\n\n`;
    await app.vault.create(filePath, tpl);
    state.creatingOpen = false;
    new Notice(`已新建笔记：${filePath} ✨`);
    const fresh = await buildVaultNotesIndex(app, settings, { includeZhikuBooks: state.includeZhikuBooks });
    opts.onIndexLoaded?.(fresh);
    void openVaultNoteInObsidian(app, filePath);
    opts.onRequestRerender();
  };

  // 右侧操作组：全部接入已封版 Glow 组件（glowButton / glowInput / glowSegment）
  const tools = el("div", "sb-notes-tools");

  const newNoteBtn = makeGlowBtn({
    label: "＋ 新建笔记",
    variant: "primary",
    size: "sm",
    title: "在当前选中目录下直接新建标准 Markdown 笔记",
  });
  newNoteBtn.onclick = () => {
    state.creatingOpen = !state.creatingOpen;
    opts.onRequestRerender();
  };
  tools.appendChild(newNoteBtn);

  const searchWrap = el("div", "sb-notes-search-wrap");
  const searchInput = el("input", "glow-input sb-notes-search") as HTMLInputElement;
  searchInput.type = "search";
  searchInput.dataset.variant = "search";
  searchInput.dataset.size = "sm";
  searchInput.placeholder = "搜索标题、内容或标签…";
  searchInput.value = state.query;
  searchWrap.appendChild(searchInput);
  tools.appendChild(searchWrap);

  if (index.zhikuBookNotesCount > 0) {
    const bookToggle = makeGlowBtn({
      label: state.includeZhikuBooks ? "仅看个人笔记" : `含书房双链 (${index.zhikuBookNotesCount})`,
      variant: state.includeZhikuBooks ? "primary" : "secondary",
      size: "sm",
      active: state.includeZhikuBooks,
      title: "切换是否把「智库书籍」导出的双链卡片一并纳入视图",
    });
    bookToggle.onclick = () => {
      state.includeZhikuBooks = !state.includeZhikuBooks;
      state.selectedTop = "all";
      state.selectedSub = "all";
      state.selectedTag = "";
      state.pageSize = DEFAULT_PAGE_SIZE;
      void reloadFreshIndex();
    };
    tools.appendChild(bookToggle);
  }

  if (demoExists) {
    const clearDemoBtn = makeGlowBtn({
      label: "清理 I.P.A.R.A 演示",
      variant: "secondary",
      size: "sm",
      extraClass: "sb-notes-demo-clear-btn",
      title: "仅移入系统回收站本插件生成的 6 篇演示笔记，绝不触碰你自己的笔记",
    });
    clearDemoBtn.onclick = async () => {
      const removed = await clearIparaDemoNotes(app);
      new Notice(removed > 0 ? `已清理 ${removed} 篇 I.P.A.R.A 演示笔记` : "当前没有可清理的演示笔记");
      state.selectedTop = "all";
      state.selectedSub = "all";
      state.selectedTag = "";
      await reloadFreshIndex();
    };
    tools.appendChild(clearDemoBtn);
  }

  let renderFilteredList: () => void = () => {};

  const sortBtn = makeGlowBtn({
    label: state.sortBy === "mtime" ? "最近更新" : "双链最多",
    variant: "secondary",
    size: "sm",
    title: "切换排序方式",
  });
  sortBtn.onclick = () => {
    state.sortBy = state.sortBy === "mtime" ? "links" : "mtime";
    sortBtn.textContent = state.sortBy === "mtime" ? "最近更新" : "双链最多";
    renderFilteredList();
  };
  tools.appendChild(sortBtn);

  const viewSeg = el("div", "glow-segment sb-notes-view-seg");
  viewSeg.dataset.size = "sm";
  const viewDefs: Array<{ key: "grid" | "list" | "table" | "board"; svg: string; title: string }> = [
    { key: "grid", svg: GRID_SVG, title: "卡片网格视图" },
    { key: "list", svg: LIST_SVG, title: "清单列表视图" },
    { key: "table", svg: TABLE_SVG, title: "多维表格数据库视图" },
    { key: "board", svg: BOARD_SVG, title: "状态看板视图" },
  ];
  const viewBtns = new Map<string, HTMLButtonElement>();
  for (const vd of viewDefs) {
    const vb = el("button", `glow-segment-btn${state.layout === vd.key ? " is-active active" : ""}`) as HTMLButtonElement;
    vb.type = "button";
    setSafeHtml(vb, vd.svg);
    vb.title = vd.title;
    vb.setAttribute("aria-label", vd.title);
    vb.setAttribute("aria-pressed", String(state.layout === vd.key));
    vb.onclick = () => {
      if (state.layout === vd.key) return;
      state.layout = vd.key;
      viewBtns.forEach((b, k) => {
        const on = k === vd.key;
        b.classList.toggle("is-active", on);
        b.classList.toggle("active", on);
        b.setAttribute("aria-pressed", String(on));
      });
      renderFilteredList();
    };
    viewBtns.set(vd.key, vb);
    viewSeg.appendChild(vb);
  }
  tools.appendChild(viewSeg);

  const refreshBtn = makeGlowBtn({
    html: REFRESH_SVG,
    variant: "secondary",
    size: "icon",
    title: "重新扫描本地仓库笔记",
    ariaLabel: "重新扫描本地仓库笔记",
  });
  refreshBtn.onclick = () => { void reloadFreshIndex(); };
  tools.appendChild(refreshBtn);

  header.appendChild(tools);
  mount.appendChild(header);

  // ===== 1.2 内联新建笔记条（全面调用 glowCard + glowInput + glowButton） =====
  if (state.creatingOpen) {
    const targetDir = resolveCreateTargetDir();
    const createBar = el("form", "glow-card sb-notes-create-bar") as HTMLFormElement;
    createBar.dataset.variant = "section";
    createBar.appendChild(makeGlowTag(`新建到：${targetDir || "仓库根目录"}/`, "neutral", "md"));
    const titleInp = el("input", "glow-input sb-notes-create-input") as HTMLInputElement;
    titleInp.type = "text";
    titleInp.dataset.size = "sm";
    titleInp.placeholder = "输入笔记标题（例如：Q4 复盘、本周思考），回车即创建并打开…";
    titleInp.maxLength = 80;
    createBar.appendChild(titleInp);

    const okBtn = makeGlowBtn({ label: "创建并编辑", variant: "primary", size: "sm", type: "submit" });
    createBar.appendChild(okBtn);

    const cancelBtn = makeGlowBtn({ label: "取消", variant: "secondary", size: "sm" });
    cancelBtn.onclick = () => {
      state.creatingOpen = false;
      opts.onRequestRerender();
    };
    createBar.appendChild(cancelBtn);

    createBar.onsubmit = (e) => {
      e.preventDefault();
      void createNewNoteInTargetDir(titleInp.value);
    };
    mount.appendChild(createBar);
    requestAnimationFrame(() => titleInp.focus());
  }

  // ===== 1.5 当个人笔记为空且未切到书房双链时，展示软件级优雅引导空状态 =====
  if (index.items.length === 0) {
    const emptyBox = el("section", "sb-notes-empty-hero");
    emptyBox.appendChild(el("h3", null, "你的本地笔记库准备就绪"));
    emptyBox.appendChild(el("p", null, "在当前 Obsidian 仓库任意位置新建日记、工作日志或 I.P.A.R.A / P.A.R.A 文件夹，这里会自动把它们整理成温润的独立软件卡片，并支持双链阅读与 AI 联动。"));
    const btnRow = el("div", "sb-notes-empty-actions");

    const genBtn = makeGlowBtn({ label: "＋ 一键生成 I.P.A.R.A 演示笔记（8 篇·含完整状态）", variant: "primary", size: "sm" });
    genBtn.onclick = async () => {
      const n = await createIparaDemoNotes(app);
      new Notice(n > 0 ? `已生成 ${n} 篇 I.P.A.R.A 演示笔记（随时可一键清理）` : "演示笔记已存在");
      await reloadFreshIndex();
    };
    btnRow.appendChild(genBtn);

    if (index.zhikuBookNotesCount > 0) {
      const viewBooksBtn = makeGlowBtn({ label: `浏览书房双链笔记（${index.zhikuBookNotesCount} 篇）`, variant: "secondary", size: "sm" });
      viewBooksBtn.onclick = () => {
        state.includeZhikuBooks = true;
        state.pageSize = DEFAULT_PAGE_SIZE;
        void reloadFreshIndex();
      };
      btnRow.appendChild(viewBooksBtn);
    }

    emptyBox.appendChild(btnRow);
    mount.appendChild(emptyBox);
    return;
  }

  // ===== 1.8 内置「AI 知识库问答」面板（基于当前范围全库检索 + 流式回答 + 引用跳转 + 一键沉淀） =====
  const scopeItems = index.items.filter((it) => {
    if (state.selectedTop !== "all" && it.topGroup !== state.selectedTop) return false;
    if (state.selectedSub !== "all" && it.subGroup !== state.selectedSub) return false;
    if (state.selectedTag && !it.tags.includes(state.selectedTag)) return false;
    return true;
  });
  const scopeLabelParts: string[] = [];
  if (state.selectedTop !== "all") scopeLabelParts.push(state.selectedTop);
  if (state.selectedSub !== "all") scopeLabelParts.push(state.selectedSub);
  if (state.selectedTag) scopeLabelParts.push(`#${state.selectedTag}`);
  const scopeLabel = scopeLabelParts.length ? scopeLabelParts.join(" / ") : "全部笔记";

  const aiPanel = el("section", "glow-card sb-notes-ai-panel");
  aiPanel.dataset.variant = "section";
  const aiForm = el("form", "sb-notes-ai-form") as HTMLFormElement;
  const aiBadge = makeGlowTag(`范围：${scopeLabel} (${scopeItems.length})`, "warm", "md", "sb-notes-ai-scope-badge");
  const aiInputWrap = el("div", "glow-input-wrap sb-notes-ai-input-wrap");
  const aiInput = el("input", "glow-input sb-notes-ai-input") as HTMLInputElement;
  aiInput.type = "text";
  aiInput.dataset.variant = "ghost";
  aiInput.dataset.size = "sm";
  aiInput.placeholder = `向你的「${scopeLabel}」知识库提问（自动检索相关笔记并附带引用）…`;
  aiInput.value = state.aiQuestion || "";
  const aiSubmit = makeGlowBtn({
    html: `${AI_SPARK_SVG}<span>${state.aiLoading ? "思考中…" : "问知识库"}</span>`,
    variant: "primary",
    size: "sm",
    type: "submit",
    extraClass: "sb-notes-ai-submit",
  });
  aiSubmit.disabled = !!state.aiLoading;
  aiInputWrap.append(aiInput, aiSubmit);
  aiForm.append(aiBadge);
  if (opts.onSearchBooksContext) {
    const bookFusionBtn = makeGlowBtn({
      label: state.aiWithBooks !== false ? "📚 联合藏书：开" : "📚 联合藏书：关",
      variant: state.aiWithBooks !== false ? "filter" : "secondary",
      size: "sm",
      active: state.aiWithBooks !== false,
      title: "开启后，向知识库提问时会同时检索智慧书房藏书知识点与本地笔记融合回答",
    });
    bookFusionBtn.onclick = () => {
      const next = state.aiWithBooks === false;
      state.aiWithBooks = next;
      bookFusionBtn.textContent = next ? "📚 联合藏书：开" : "📚 联合藏书：关";
      bookFusionBtn.dataset.variant = next ? "filter" : "secondary";
      bookFusionBtn.classList.toggle("active", next);
      bookFusionBtn.classList.toggle("is-active", next);
      bookFusionBtn.setAttribute("aria-pressed", String(next));
    };
    aiForm.append(bookFusionBtn);
  }
  aiForm.append(aiInputWrap);
  aiPanel.appendChild(aiForm);

  // 未提问时展示 3 个可点击的「试试这样问」快捷示例（点击直接提问，零门槛上手）
  if (!state.aiAnswer && !state.aiLoading) {
    const sampleRow = el("div", "sb-notes-ai-samples");
    sampleRow.appendChild(el("span", "sb-notes-ai-sources-lbl", "试试这样问："));
    const samplePrompts = [
      "结合我的笔记，总结 Q4 知识库项目下一步该做什么？",
      "我笔记里提到的「课题分离」怎么用在工作沟通上？",
      "把我的最近复盘和灵感整理成一份本周行动清单",
    ];
    for (const sp of samplePrompts) {
      const spBtn = makeGlowBtn({
        label: sp,
        variant: "ghost",
        size: "sm",
        extraClass: "sb-notes-ai-sample-chip",
      });
      spBtn.onclick = () => {
        aiInput.value = sp;
        aiForm.requestSubmit();
      };
      sampleRow.appendChild(spBtn);
    }
    aiPanel.appendChild(sampleRow);
  }

  const aiResultBox = el("div", "sb-notes-ai-result");
  aiPanel.appendChild(aiResultBox);

  const renderAiResult = () => {
    aiResultBox.replaceChildren();
    if (state.aiError) {
      aiResultBox.appendChild(el("div", "sb-notes-ai-error", state.aiError));
      return;
    }
    if (!state.aiAnswer && !state.aiLoading) return;

    const answerCard = el("div", "glow-card sb-notes-ai-answer-card");
    answerCard.dataset.variant = "item";
    answerCard.dataset.hover = "none";
    const mdWrap = el("div", "sb-notes-ai-answer-md");
    if (state.aiAnswer) {
      void MarkdownRenderer.render(app, state.aiAnswer, mdWrap, "", component);
    } else {
      mdWrap.appendChild(el("p", "sb-notes-ai-thinking", "正在检索本地笔记并整理答案…"));
    }
    answerCard.appendChild(mdWrap);

    const hits = state.aiHits || [];
    if (hits.length > 0) {
      const srcRow = el("div", "sb-notes-ai-sources");
      srcRow.appendChild(el("span", "sb-notes-ai-sources-lbl", "引用笔记："));
      for (const hit of hits) {
        const chip = makeGlowBtn({
          label: `📄 ${hit.basename}`,
          variant: "ghost",
          size: "sm",
          extraClass: "sb-note-link-chip",
          title: hit.path,
        });
        chip.onclick = () => {
          state.activeNotePath = hit.path;
          opts.onRequestRerender();
        };
        srcRow.appendChild(chip);
      }
      answerCard.appendChild(srcRow);
    }

    if (!state.aiLoading && state.aiAnswer) {
      const footActions = el("div", "sb-notes-ai-foot-actions");
      const saveBtn = makeGlowBtn({ label: "＋ 沉淀为新笔记", variant: "primary", size: "sm" });
      saveBtn.onclick = async () => {
        const qText = (state.aiQuestion || "知识库问答").replace(/[\\/:*?"<>|#^\[\]]/g, " ").trim().slice(0, 36) || "知识库问答";
        const dir = resolveCreateTargetDir();
        if (dir) {
          let acc = "";
          for (const seg of dir.split("/").filter(Boolean)) {
            acc = acc ? `${acc}/${seg}` : seg;
            if (!app.vault.getAbstractFileByPath(acc)) {
              try { await app.vault.createFolder(acc); } catch (_) {}
            }
          }
        }
        const basePath = dir ? `${dir}/${qText}` : qText;
        let filePath = `${basePath}.md`;
        let seq = 2;
        while (app.vault.getAbstractFileByPath(filePath)) {
          filePath = `${basePath} ${seq}.md`;
          seq++;
        }
        const today = new Date().toISOString().slice(0, 10);
        const refs = hits.length ? `\n\n## 参考笔记\n${hits.map((h) => `- [[${h.basename}]]`).join("\n")}\n` : "";
        const md = `---\ncreated: ${today}\nstatus: 收集\ntags:\n  - AI沉淀\n---\n\n# ${state.aiQuestion || qText}\n\n${state.aiAnswer}${refs}`;
        await app.vault.create(filePath, md);
        new Notice(`已沉淀到知识库：${filePath} ✨`);
        await reloadFreshIndex();
      };
      const clearBtn = makeGlowBtn({ label: "收起", variant: "secondary", size: "sm" });
      clearBtn.onclick = () => {
        state.aiAnswer = "";
        state.aiHits = [];
        state.aiError = "";
        renderAiResult();
      };
      footActions.append(saveBtn, clearBtn);
      answerCard.appendChild(footActions);
    }
    aiResultBox.appendChild(answerCard);
  };

  aiForm.onsubmit = async (e) => {
    e.preventDefault();
    const q = aiInput.value.trim();
    if (!q || state.aiLoading) return;
    if (!settings || !hasAIConfiguration(settings)) {
      state.aiError = "请先在「设置 → 智慧书房 AI 配置」中配置可用的 API Key 或本地 Ollama 模型。";
      renderAiResult();
      return;
    }
    state.aiQuestion = q;
    state.aiLoading = true;
    state.aiError = "";
    state.aiAnswer = "";
    state.aiHits = [];
    aiSubmit.disabled = true;
    setSafeHtml(aiSubmit, `${AI_SPARK_SVG}<span>思考中…</span>`);
    renderAiResult();

    try {
      const allowedPaths = scopeLabelParts.length ? new Set(scopeItems.map((it) => it.path)) : undefined;
      const hits = await searchVaultNotesForQuestion(app, settings, q, 5, {
        allowedPaths,
        includeZhikuBooks: state.includeZhikuBooks,
      });
      state.aiHits = hits;
      const noteCtx = formatVaultNotesContext(hits);
      const bookRes = state.aiWithBooks !== false && opts.onSearchBooksContext
        ? opts.onSearchBooksContext(q)
        : { context: "", bookTitles: [] };
      const ctx = `${noteCtx}${bookRes.context || ""}`;
      const sysPrompt =
        "你是用户的个人 Obsidian AI 知识库助手。请优先基于下方检索到的用户真实笔记与智慧书房藏书知识进行归纳、关联与回答，自然引用《笔记标题》或《书名》；若资料中信息不足，请坦诚说明并补充清晰实用的建议。回答使用简洁清晰的中文 Markdown 结构。";
      const userPrompt = ctx
        ? `用户问题：${q}${ctx}`
        : `用户问题：${q}\n\n（当前知识库范围「${scopeLabel}」中暂未检索到直接匹配的笔记片段，请基于通用知识给出清晰实用的解答。）`;

      let rafPending = false;
      const finalAns = await chatCompletionStream(
        settings,
        [
          { role: "system", content: sysPrompt },
          { role: "user", content: userPrompt },
        ],
        (partial) => {
          state.aiAnswer = partial;
          if (!rafPending && mount.isConnected) {
            rafPending = true;
            requestAnimationFrame(() => {
              rafPending = false;
              renderAiResult();
            });
          }
        },
        { maxTokens: 1600 },
      );
      state.aiAnswer = finalAns || state.aiAnswer;
    } catch (err: any) {
      state.aiError = `AI 回答失败：${err?.message || String(err)}`;
    } finally {
      state.aiLoading = false;
      aiSubmit.disabled = false;
      setSafeHtml(aiSubmit, `${AI_SPARK_SVG}<span>问知识库</span>`);
      if (mount.isConnected) renderAiResult();
    }
  };

  renderAiResult();
  mount.appendChild(aiPanel);

  // ===== 2. 动态目录导航胶囊（通用自适应） =====
  const hasRealFolders = index.topGroups.length > 1 || (index.topGroups.length === 1 && index.topGroups[0].name !== "未分类");
  if (hasRealFolders) {
    const navBox = el("div", "sb-notes-nav-box");
    const topRow = el("div", "sb-notes-pill-row");

    const addTopPill = (name: string, label: string, count: number) => {
      const btn = el("button", `sb-notes-pill${state.selectedTop === name ? " is-active" : ""}`) as HTMLButtonElement;
      btn.type = "button";
      btn.appendChild(el("span", null, label));
      btn.appendChild(el("em", "sb-notes-pill-count", String(count)));
      btn.onclick = () => {
        state.selectedTop = name;
        state.selectedSub = "all";
        state.pageSize = DEFAULT_PAGE_SIZE;
        opts.onRequestRerender();
      };
      topRow.appendChild(btn);
    };

    addTopPill("all", "全部笔记", index.items.length);
    for (const g of index.topGroups) {
      addTopPill(g.name, g.name, g.count);
    }
    navBox.appendChild(topRow);

    const activeTopObj = state.selectedTop !== "all"
      ? index.topGroups.find((g) => g.name === state.selectedTop)
      : null;
    if (activeTopObj && activeTopObj.subGroups.length > 0) {
      const subRow = el("div", "sb-notes-sub-row");
      const addSubPill = (name: string, label: string, count: number) => {
        const btn = el("button", `sb-notes-sub-pill${state.selectedSub === name ? " is-active" : ""}`) as HTMLButtonElement;
        btn.type = "button";
        btn.appendChild(el("span", null, label));
        btn.appendChild(el("em", "sb-notes-pill-count", String(count)));
        btn.onclick = () => {
          state.selectedSub = name;
          state.pageSize = DEFAULT_PAGE_SIZE;
          opts.onRequestRerender();
        };
        subRow.appendChild(btn);
      };
      addSubPill("all", "全部子目录", activeTopObj.count);
      for (const sg of activeTopObj.subGroups) {
        addSubPill(sg.name, sg.name, sg.count);
      }
      navBox.appendChild(subRow);
    }
    mount.appendChild(navBox);
  }

  // ===== 3. 标签筛选条 =====
  if (index.allTags.length > 0) {
    const tagRow = el("div", "sb-notes-tag-row");
    tagRow.appendChild(el("span", "sb-notes-tag-label", "标签"));
    for (const { tag, count } of index.allTags.slice(0, 12)) {
      const tBtn = el("button", `sb-notes-tag-pill${state.selectedTag === tag ? " is-active" : ""}`) as HTMLButtonElement;
      tBtn.type = "button";
      tBtn.textContent = `#${tag} · ${count}`;
      tBtn.onclick = () => {
        state.selectedTag = state.selectedTag === tag ? "" : tag;
        state.pageSize = DEFAULT_PAGE_SIZE;
        opts.onRequestRerender();
      };
      tagRow.appendChild(tBtn);
    }
    mount.appendChild(tagRow);
  }

  // ===== 3.5 状态筛选条（原地无闪烁过滤，调用 glowButton filter 变体） =====
  const statusBar = el("div", "sb-notes-status-row");
  statusBar.appendChild(el("span", "sb-notes-tag-label", "状态"));
  const statusChoices: Array<{ key: string; label: string }> = [
    { key: "", label: "全部" },
    ...NOTE_STATUS_OPTIONS.map((s) => ({ key: s, label: s })),
    { key: "__none__", label: "未设状态" },
  ];
  const statusBtns = new Map<string, HTMLButtonElement>();
  for (const sc of statusChoices) {
    const sb = makeGlowBtn({
      label: sc.label,
      variant: "filter",
      size: "sm",
      active: (state.selectedStatus || "") === sc.key,
    });
    sb.onclick = () => {
      state.selectedStatus = sc.key;
      state.pageSize = DEFAULT_PAGE_SIZE;
      statusBtns.forEach((b, k) => {
        const on = k === sc.key;
        b.classList.toggle("active", on);
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-pressed", String(on));
      });
      renderFilteredList();
    };
    statusBtns.set(sc.key, sb);
    statusBar.appendChild(sb);
  }
  mount.appendChild(statusBar);

  // ===== 4. 分页过滤 & 渲染笔记卡片/列表/表格/看板（原地无闪烁切换） =====
  const listHost = el("div", "sb-notes-list-host");
  mount.appendChild(listHost);

  renderFilteredList = () => {
    listHost.replaceChildren();
    const q = state.query.trim().toLowerCase();
    const filtered = index!.items.filter((it) => {
      if (state.selectedTop !== "all" && it.topGroup !== state.selectedTop) return false;
      if (state.selectedSub !== "all" && it.subGroup !== state.selectedSub) return false;
      if (state.selectedTag && !it.tags.includes(state.selectedTag)) return false;
      if (state.selectedStatus === "__none__" && it.status) return false;
      if (state.selectedStatus && state.selectedStatus !== "__none__" && it.status !== state.selectedStatus) return false;
      if (q) {
        const hay = `${it.title} ${it.folderPath} ${it.excerpt} ${it.tags.join(" ")} ${it.status}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    filtered.sort((a, b) => {
      if (state.sortBy === "links") {
        const la = a.outlinks.length + a.backlinks.length;
        const lb = b.outlinks.length + b.backlinks.length;
        if (lb !== la) return lb - la;
      }
      return (b.mtime || 0) - (a.mtime || 0);
    });

    if (filtered.length === 0) {
      const empty = el("div", "sb-notes-empty");
      empty.appendChild(el("strong", null, "当前筛选条件下没有匹配的笔记"));
      empty.appendChild(el("p", null, "试试切换其他目录、状态，或清空搜索关键词。"));
      listHost.appendChild(empty);
      return;
    }

    const visibleItems = filtered.slice(0, state.pageSize);

    // ===== 类 Notion「状态看板视图（board）」（全面调用 glowCard + glowTag + glowButton） =====
    if (state.layout === "board") {
      const boardWrap = el("div", "sb-notes-board");
      const columns: Array<{ key: string; label: string; variant: "neutral" | "warm" | "success" | "info" }> = [
        { key: "", label: "待整理", variant: "neutral" },
        { key: "收集", label: "收集", variant: "info" },
        { key: "进行中", label: "进行中", variant: "warm" },
        { key: "已完成", label: "已完成", variant: "success" },
        { key: "常青", label: "常青", variant: "success" },
        { key: "归档", label: "归档", variant: "neutral" },
      ];
      for (const col of columns) {
        const colItems = filtered.filter((it) => (it.status || "") === col.key);
        const colEl = el("section", "glow-card sb-notes-board-col");
        colEl.dataset.variant = "section";

        const colHead = el("div", "sb-notes-board-head");
        colHead.appendChild(makeGlowTag(col.label, col.variant, "md"));
        colHead.appendChild(makeGlowTag(String(colItems.length), "neutral", "sm"));
        colEl.appendChild(colHead);

        const colBody = el("div", "sb-notes-board-list");
        if (colItems.length === 0) {
          colBody.appendChild(el("div", "sb-notes-board-empty", "暂无笔记"));
        } else {
          for (const item of colItems.slice(0, 40)) {
            const card = el("article", "glow-card sb-notes-board-card");
            card.dataset.variant = "item";
            card.dataset.hover = "lift";
            card.onclick = (e) => {
              if ((e.target as HTMLElement).closest("button")) return;
              state.activeNotePath = item.path;
              opts.onRequestRerender();
            };

            const titleEl = el("h4", "sb-notes-board-title");
            setDemoHighlightTitle(titleEl, item.title);
            card.appendChild(titleEl);

            const metaRow = el("div", "sb-notes-board-meta");
            metaRow.appendChild(makeGlowTag(item.topGroup, "warm", "sm"));
            if (item.tags.length > 0) {
              metaRow.appendChild(makeGlowTag(`#${item.tags[0]}`, "neutral", "sm"));
            }
            card.appendChild(metaRow);

            const actRow = el("div", "sb-notes-board-foot");
            actRow.appendChild(el("span", "sb-note-card-time", formatRelativeDate(item.mtime)));
            const nextIdx = NOTE_STATUS_OPTIONS.indexOf(item.status as any);
            const nextStatus = nextIdx === -1
              ? NOTE_STATUS_OPTIONS[0]
              : nextIdx + 1 < NOTE_STATUS_OPTIONS.length
                ? NOTE_STATUS_OPTIONS[nextIdx + 1]
                : "";
            const moveBtn = makeGlowBtn({
              label: nextStatus ? `→ ${nextStatus}` : "重置",
              variant: "ghost",
              size: "sm",
              extraClass: "sb-notes-board-move-btn",
              title: nextStatus ? `将状态推进到「${nextStatus}」` : "清除状态回到待整理",
            });
            moveBtn.onclick = async (e) => {
              e.stopPropagation();
              const ok = await updateVaultNoteStatus(app, item.path, nextStatus);
              if (ok) {
                item.status = nextStatus;
                renderFilteredList();
              }
            };
            actRow.appendChild(moveBtn);
            card.appendChild(actRow);
            colBody.appendChild(card);
          }
        }
        colEl.appendChild(colBody);
        boardWrap.appendChild(colEl);
      }
      listHost.appendChild(boardWrap);
      return;
    }

    // ===== 类 Notion「多维表格数据库视图」（调用 glowCard + glowTag + glowButton） =====
    if (state.layout === "table") {
      const tableWrap = el("div", "glow-card sb-notes-table-wrap");
      tableWrap.dataset.variant = "section";
      const table = el("table", "sb-notes-table");
      const thead = el("thead");
      const headRow = el("tr");
      for (const col of ["笔记标题", "分类目录", "状态（点击切换）", "标签", "双链", "最近更新", "操作"]) {
        headRow.appendChild(el("th", null, col));
      }
      thead.appendChild(headRow);
      table.appendChild(thead);

      const tbody = el("tbody");
      for (const item of visibleItems) {
        const tr = el("tr");

        const tdTitle = el("td", "sb-nt-col-title");
        const titleBtn = el("button", "sb-nt-title-btn") as HTMLButtonElement;
        titleBtn.type = "button";
        setDemoHighlightTitle(titleBtn, item.title);
        titleBtn.onclick = () => {
          state.activeNotePath = item.path;
          opts.onRequestRerender();
        };
        tdTitle.appendChild(titleBtn);
        tr.appendChild(tdTitle);

        const tdDir = el("td", "sb-nt-col-dir");
        tdDir.appendChild(makeGlowTag(item.topGroup, "warm", "sm"));
        if (item.subGroup) {
          tdDir.appendChild(makeGlowTag(item.subGroup, "neutral", "sm"));
        }
        tr.appendChild(tdDir);

        const tdStatus = el("td", "sb-nt-col-status");
        const statusBtn = el("button", `glow-tag sb-nt-status-pill${item.status ? " has-status" : ""}`, item.status || "＋ 设状态") as HTMLButtonElement;
        statusBtn.type = "button";
        statusBtn.dataset.size = "md";
        statusBtn.dataset.variant = statusToGlowVariant(item.status);
        statusBtn.dataset.status = item.status || "";
        statusBtn.title = "点击循环切换状态（自动同步写入笔记 Frontmatter）";
        statusBtn.onclick = async (e) => {
          e.stopPropagation();
          const curIdx = NOTE_STATUS_OPTIONS.indexOf(item.status as any);
          const next = curIdx === -1
            ? NOTE_STATUS_OPTIONS[0]
            : curIdx + 1 < NOTE_STATUS_OPTIONS.length
              ? NOTE_STATUS_OPTIONS[curIdx + 1]
              : "";
          const ok = await updateVaultNoteStatus(app, item.path, next);
          if (ok) {
            item.status = next;
            statusBtn.textContent = next || "＋ 设状态";
            statusBtn.dataset.status = next;
            statusBtn.dataset.variant = statusToGlowVariant(next);
            statusBtn.classList.toggle("has-status", !!next);
          } else {
            new Notice("更新状态失败，请重试");
          }
        };
        tdStatus.appendChild(statusBtn);
        tr.appendChild(tdStatus);

        const tdTags = el("td", "sb-nt-col-tags");
        if (item.tags.length > 0) {
          for (const tg of item.tags.slice(0, 3)) {
            tdTags.appendChild(makeGlowTag(`#${tg}`, "neutral", "sm"));
          }
        } else {
          tdTags.appendChild(el("span", "sb-nt-muted", "—"));
        }
        tr.appendChild(tdTags);

        const linkTotal = item.outlinks.length + item.backlinks.length;
        tr.appendChild(el("td", "sb-nt-col-links", linkTotal > 0 ? String(linkTotal) : "—"));
        tr.appendChild(el("td", "sb-nt-col-time", formatRelativeDate(item.mtime)));

        const tdAct = el("td", "sb-nt-col-act");
        const editBtn = makeGlowBtn({
          html: EDIT_OUT_SVG,
          variant: "ghost",
          size: "icon-sm",
          title: "在 Obsidian 原生编辑器中打开",
          ariaLabel: "在 Obsidian 原生编辑器中打开",
        });
        editBtn.onclick = (e) => {
          e.stopPropagation();
          void openVaultNoteInObsidian(app, item.path);
        };
        tdAct.appendChild(editBtn);
        tr.appendChild(tdAct);

        tbody.appendChild(tr);
      }
      table.appendChild(tbody);
      tableWrap.appendChild(table);
      listHost.appendChild(tableWrap);

      if (filtered.length > visibleItems.length) {
        const remain = filtered.length - visibleItems.length;
        const moreWrap = el("div", "sb-notes-load-more-wrap");
        const moreBtn = makeGlowBtn({ label: `加载更多（剩余 ${remain} 篇）`, variant: "secondary", size: "sm" });
        moreBtn.onclick = () => {
          state.pageSize += DEFAULT_PAGE_SIZE;
          renderFilteredList();
        };
        moreWrap.appendChild(moreBtn);
        listHost.appendChild(moreWrap);
      }
      return;
    }

    const grid = el("div", `sb-notes-grid${state.layout === "list" ? " is-list" : ""}`);
    const frag = document.createDocumentFragment();

    for (const item of visibleItems) {
      const card = el("article", "glow-card sb-note-card");
      card.dataset.variant = "item";
      card.dataset.hover = "lift";
      card.tabIndex = 0;
      card.setAttribute("role", "button");
      card.onclick = (e) => {
        if ((e.target as HTMLElement).closest(".sb-note-card-edit-btn")) return;
        state.activeNotePath = item.path;
        opts.onRequestRerender();
      };
      card.onkeydown = (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          state.activeNotePath = item.path;
          opts.onRequestRerender();
        }
      };

      const cardTop = el("div", "sb-note-card-top");
      const crumbs = el("div", "sb-note-card-crumbs");
      crumbs.appendChild(makeGlowTag(item.topGroup, "warm", "sm"));
      if (item.subGroup) {
        crumbs.appendChild(makeGlowTag(item.subGroup, "neutral", "sm"));
      }
      if (item.status) {
        crumbs.appendChild(makeGlowTag(item.status, statusToGlowVariant(item.status), "sm"));
      }
      cardTop.appendChild(crumbs);

      const editBtn = makeGlowBtn({
        html: EDIT_OUT_SVG,
        variant: "ghost",
        size: "icon-sm",
        extraClass: "sb-note-card-edit-btn",
        title: "在 Obsidian 原生编辑器中打开",
        ariaLabel: "在 Obsidian 原生编辑器中打开",
      });
      editBtn.onclick = (e) => {
        e.stopPropagation();
        void openVaultNoteInObsidian(app, item.path);
      };
      cardTop.appendChild(editBtn);
      card.appendChild(cardTop);

      const titleEl = el("h3", "sb-note-card-title");
      setDemoHighlightTitle(titleEl, item.title);
      card.appendChild(titleEl);

      if (item.excerpt) {
        card.appendChild(el("p", "sb-note-card-excerpt", item.excerpt));
      }

      const foot = el("div", "sb-note-card-foot");
      const footLeft = el("div", "sb-note-card-meta");
      const linkTotal = item.outlinks.length + item.backlinks.length;
      if (linkTotal > 0) {
        const lk = el("span", "sb-note-meta-item");
        setSafeHtml(lk, `${LINK_SVG}<span>${linkTotal} 关联</span>`);
        footLeft.appendChild(lk);
      }
      if (item.tags.length > 0) {
        for (const tg of item.tags.slice(0, 2)) {
          footLeft.appendChild(makeGlowTag(`#${tg}`, "neutral", "sm"));
        }
      }
      foot.appendChild(footLeft);
      foot.appendChild(el("span", "sb-note-card-time", formatRelativeDate(item.mtime)));
      card.appendChild(foot);

      frag.appendChild(card);
    }

    grid.appendChild(frag);
    listHost.appendChild(grid);

    if (filtered.length > visibleItems.length) {
      const remain = filtered.length - visibleItems.length;
      const moreWrap = el("div", "sb-notes-load-more-wrap");
      const moreBtn = makeGlowBtn({ label: `加载更多（剩余 ${remain} 篇）`, variant: "secondary", size: "sm" });
      moreBtn.onclick = () => {
        state.pageSize += DEFAULT_PAGE_SIZE;
        renderFilteredList();
      };
      moreWrap.appendChild(moreBtn);
      listHost.appendChild(moreWrap);
    }
  };

  searchInput.addEventListener("input", () => {
    state.query = searchInput.value;
    state.pageSize = DEFAULT_PAGE_SIZE;
    renderFilteredList();
  });

  renderFilteredList();
}

/** 渲染单篇本地笔记的温润纸质阅读器 + 双向链接联动 + AI/智囊团一键探讨 */
async function renderNoteReader(
  mount: HTMLElement,
  item: VaultNoteItem,
  index: VaultNotesIndex,
  opts: RenderNotesLibraryOptions,
): Promise<void> {
  const { app, component, state } = opts;
  const reader = el("div", "sb-note-reader");

  const bar = el("div", "sb-note-reader-bar");
  const backBtn = makeGlowBtn({ label: "← 返回笔记库", variant: "secondary", size: "sm", extraClass: "sb-note-back-btn" });
  backBtn.onclick = () => {
    state.activeNotePath = null;
    opts.onRequestRerender();
  };
  bar.appendChild(backBtn);

  bar.appendChild(el("span", "sb-note-reader-path", item.folderPath || "仓库根目录"));

  const actions = el("div", "sb-note-reader-actions");
  if (opts.onAskAi) {
    const aiBtn = makeGlowBtn({ html: `${AI_SPARK_SVG}<span>问 AI 聊聊这篇</span>`, variant: "primary", size: "sm" });
    aiBtn.onclick = () => opts.onAskAi?.(item);
    actions.appendChild(aiBtn);
  }
  if (opts.onAskRoundtable) {
    const rtBtn = makeGlowBtn({ html: `${USERS_SVG}<span>请智囊团点评</span>`, variant: "secondary", size: "sm" });
    rtBtn.onclick = () => opts.onAskRoundtable?.(item);
    actions.appendChild(rtBtn);
  }
  const openBtn = makeGlowBtn({ html: `${EDIT_OUT_SVG}<span>在 Obsidian 中编辑</span>`, variant: "secondary", size: "sm" });
  openBtn.onclick = () => { void openVaultNoteInObsidian(app, item.path); };
  actions.appendChild(openBtn);
  bar.appendChild(actions);
  reader.appendChild(bar);

  const sheet = el("article", "sb-note-reader-sheet");
  const head = el("div", "sb-note-reader-head");
  const chips = el("div", "sb-note-card-crumbs");
  chips.appendChild(makeGlowTag(item.topGroup, "warm", "sm"));
  if (item.subGroup) chips.appendChild(makeGlowTag(item.subGroup, "neutral", "sm"));
  if (item.status) chips.appendChild(makeGlowTag(item.status, statusToGlowVariant(item.status), "sm"));
  for (const tg of item.tags.slice(0, 5)) {
    chips.appendChild(makeGlowTag(`#${tg}`, "neutral", "sm"));
  }
  head.appendChild(chips);
  const readerTitle = el("h1", "sb-note-reader-title");
  setDemoHighlightTitle(readerTitle, item.title);
  head.appendChild(readerTitle);
  head.appendChild(el("div", "sb-note-reader-sub", `更新于 ${formatRelativeDate(item.mtime)} · 约 ${item.wordCount} 字`));
  sheet.appendChild(head);

  const prose = el("div", "sb-note-reader-prose markdown-rendered");
  sheet.appendChild(prose);

  const raw = await readVaultNoteRaw(app, item.path);
  if (!mount.isConnected) return;
  if (raw) {
    const cleanBody = stripLeadingFrontmatter(raw.content).trim();
    if (cleanBody) {
      try {
        await MarkdownRenderer.render(app, cleanBody, prose, raw.file.path, component);
      } catch (_) {
        prose.textContent = cleanBody;
      }
      prose.addEventListener("click", (e) => {
        const link = (e.target as HTMLElement).closest<HTMLElement>("a.internal-link");
        if (!link) return;
        e.preventDefault();
        const href = link.getAttribute("data-href") || link.getAttribute("href") || "";
        if (!href) return;
        const resolved = app.metadataCache.getFirstLinkpathDest(href, raw.file.path);
        if (resolved && index.items.some((x) => x.path === resolved.path)) {
          state.activeNotePath = resolved.path;
          opts.onRequestRerender();
        } else {
          void openVaultNoteInObsidian(app, href);
        }
      });
    } else {
      prose.appendChild(el("p", "sb-notes-empty-prose", "这篇笔记暂时还是空的，点击右上角「在 Obsidian 中编辑」开始写作吧。"));
    }
  }
  reader.appendChild(sheet);

  if (item.outlinks.length > 0 || item.backlinks.length > 0) {
    const linksSec = el("section", "sb-note-links-section");
    const renderGroup = (title: string, refs: typeof item.outlinks) => {
      if (!refs.length) return;
      const box = el("div", "sb-note-links-group");
      box.appendChild(el("h4", "sb-note-links-heading", `${title}（${refs.length}）`));
      const row = el("div", "sb-note-links-chips");
      let expanded = refs.length <= DEFAULT_LINKS_LIMIT;

      const renderChips = () => {
        row.replaceChildren();
        const slice = expanded ? refs : refs.slice(0, DEFAULT_LINKS_LIMIT);
        for (const ref of slice) {
          const chip = el("button", "sb-note-link-chip") as HTMLButtonElement;
          chip.type = "button";
          setSafeHtml(chip, `${LINK_SVG}<span>${ref.title}</span>`);
          chip.title = ref.path;
          chip.onclick = () => {
            if (index.items.some((x) => x.path === ref.path)) {
              state.activeNotePath = ref.path;
              opts.onRequestRerender();
            } else {
              void openVaultNoteInObsidian(app, ref.path);
            }
          };
          row.appendChild(chip);
        }
        if (refs.length > DEFAULT_LINKS_LIMIT) {
          const toggleBtn = el("button", "sb-note-link-toggle", expanded ? "收起" : `展开全部 (${refs.length})`) as HTMLButtonElement;
          toggleBtn.type = "button";
          toggleBtn.onclick = () => {
            expanded = !expanded;
            renderChips();
          };
          row.appendChild(toggleBtn);
        }
      };

      renderChips();
      box.appendChild(row);
      linksSec.appendChild(box);
    };
    renderGroup("文中引用的笔记", item.outlinks);
    renderGroup("关联到此篇的笔记（反向链接）", item.backlinks);
    reader.appendChild(linksSec);
  }

  mount.appendChild(reader);
}
