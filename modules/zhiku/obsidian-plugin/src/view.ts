// 智库主视图：书架 / 书籍详情 / 图谱 / 能力训练 / 智囊团
import { applyCssProps, setCssPropImportant, setCssTextSafe, setSafeHtml } from "../../../../src/utils/safe-dom";
import { ItemView, Modal, Notice, TFile, WorkspaceLeaf } from "obsidian";
import type { App } from "obsidian";
import { applyTheme } from "./theme";
import { mountPetDraggable, wallpaper } from "./appearance";
import type { PetTurn } from "./appearance";
import type SecondBrainPlugin from "./main";
import { DATA_DIR, loadBooks, loadSkills, loadPeople, savePeople, saveBook, saveBooks, saveSkills, loadLearning, saveLearningEntry, loadSessions, saveSessions, loadAvatars, saveAvatar, loadReading, saveReading, loadStudy, saveStudy, deleteBookData, collectDeleteImpact, dataProblem , loadAiPolicy, loadPendingDissections, removePendingDissection } from "./store";
import type { LearningEntry, LearningRecords, SessionRecord } from "./store";
import { chatCompletion, chatCompletionStream, searchWeb, hasAIConfiguration, isLocalAI } from "./ai";
import { getZhikuExportDir, listUserVaultNotes, searchVaultNotesForQuestion, formatVaultNotesContext, type VaultNoteHit, type VaultNoteItem, type VaultNotesIndex } from "./vaultNotes";
import { createDefaultNotesLibraryState, renderNotesLibraryView, type NotesLibraryUIState } from "./notesLibraryView";
import { canUseFreeBookOrDissect, FREE_DISSECT_LIMIT, openProUpgradeModal } from "../../../../src/pro-gate";

declare const __FEATURE_NOTES_LIBRARY__: boolean | undefined;
const NOTES_LIBRARY_ENABLED = typeof __FEATURE_NOTES_LIBRARY__ !== "undefined" ? __FEATURE_NOTES_LIBRARY__ : true;
import { bindUniversalDraggable } from "../../../../src/draggable-modal";
import { armModalCloseClickSwallow, installModalClickGuard } from "../../../../src/modal-click-guard";
import { countPoints } from "./types";
import type { Book, BookPending, Skill, Chapter, Point, PersonExtra, PendingSkill, PendingDissection } from "./types";
import { runPostDissect, fallbackSkillsFromMethods } from "./post";
import { skillEvidence } from "./sourceEvidence";
import type { CallAIJson } from "./post";
import { unwrapChineseParagraphs, cleanLeadingChapterTitle, parseChapterTitle } from "./structure";
import { readingFold, readingItems, readingChapterSelect, renderReadingConcepts, renderReadingOverview } from "./reading";
import { createMobileSwipePager, type SwipePagerController } from "../../../../src/utils/mobile-swipe-pager";
import MobileReadHud from "../../../../src/components/MobileReadHud.svelte";
import { buildBookDirectory } from "./book-directory";
import { studyCaseSource, studyCaseText } from "./text-match";
import { READING_GUIDES } from "./reading-guides";
import { DEFAULT_HOW_TO_READ_COVER_DATA_URI } from "./default-book-cover";
import { bumpActivity, computeStreak, weekStats, weekSummary } from "./activity";
import "../../zhiku-avatar-cropper.js";
import "../../thinker-ui.js";
import { buildHomeQuestions } from "../../home-questions.js";
import { classifyHomeIntent, contextualHomeQuestion, homeProductAnswer } from "../../home-intent.js";
import { createState, isContextualFollowup, planTurn, commitTurn, localReply, localProductReply, localKnowledgeReply, matchBookEvidence, summarizeBookEvidence, extractOriginalExcerpt, promptFor, validateReply } from "../../home-dialogue-engine.js";

/** 阅读原文的结构化块（与 scripts/reader_struct.py 输出对齐） */
type RBlock = {
  k: "h2" | "h3" | "p" | "li" | "cap" | "aside" | "quote" | "toc" | "box" | "fig" | "figfrag" | "terms";
  t?: string;
  items?: string[];
  lv?: number;      // 标题层级：1=节，2=小节
  cap?: string;     // fig 块的图表题注
  img?: string;     // fig 块的原图（相对 read/<id>/ 的路径）
};

import { IS_PERSONAL } from "../../../../src/edition";

export const VIEW_TYPE_ZHIKU = IS_PERSONAL ? "riyue-zhiku-pro-view" : "riyue-zhiku-view";

// 仅保留开箱默认示例书封面；用户导入的书籍一律优先使用导入时自动提取并保存的原书封面，缺失时保留文字封面。
export const BOOK_COVER_FILES: Array<[string, string]> = [
  ["如何阅读一本书", "how-to-read-a-book.jpg"],
];
const BOOK_OVERVIEW_INTROS: Record<string, string> = {
  "自卑与超越": "从童年记忆、自卑感与合作关系出发，理解一个人如何形成生活态度，并反思自己追求的目标。",
  "思考，快与慢": "理解直觉与审慎思考如何共同影响判断，识别熟悉感、锚定和小样本带来的偏差，更稳妥地评估信息与决策。",
  "理解人性": "从童年经验、生活目标与社会关系理解行为，关注人如何解释经历，以及这些解释怎样影响性格与相处方式。",
  "存在主义心理治疗": "围绕死亡、自由与责任、孤独和无意义感，理解人面对存在处境时的焦虑与防御，探索如何把觉察转化为行动。",
  "影响力": "解释为什么我们在现代生活中会不假思索地顺从他人，揭示说服背后的七大心理原则以及应对操纵的防范方法。",
};

function cleanOverviewText(s?: string): string {
  return (s || "")
    .replace(/\*\*|__/g, "")
    .replace(/^(这本书|本书)?(解决的是|主要解决|要回答的是|探讨的是|核心观点(包括|可列\S+点|有三)?)[：:]\s*/, "")
    .trim();
}

function getBookIntro(b: Book): string {
  const combined = [cleanOverviewText(b.overview?.problem), cleanOverviewText(b.overview?.insight)]
    .filter(Boolean)
    .join(" ")
    .replace(/([。！？；])\s+/g, "$1");
  return combined || BOOK_OVERVIEW_INTROS[b.title] || cleanOverviewText(b.overview?.learn);
}

// 本书方法的展示文案与网页版保持一致；原始技能数据及执行提示词不变。
const BOOK_SKILL_PRESENTATION: Record<string, [string, string]> = {
  sk15: ["从童年记忆观察自己", "用一段印象深刻的童年记忆，观察自己今天仍在重复的解释和反应。"],
  sk16: ["看见行为背后的目标", "面对反复拖延、争执或退缩，弄清旧做法暂时保护了什么。"],
  sk17: ["把僵持变成合作", "从双方的需要和边界出发，找到能一起尝试的下一步。"],
  sk18: ["盘点生活的三个方向", "看看工作、友谊与亲密关系中，哪一处最值得你现在投入。"],
  sk19: ["把自卑感化为行动", "少一点比较和证明自己，先完成一件可练习的小事。"],
  sk37: ["用鼓励代替责备", "面对挫败和犯错，先看见困难，再支持一次具体尝试。"],
  sk20: ["检查直觉是否偏离问题", "留意自己是否把复杂问题换成了容易回答的问题，再回到事实和证据。"],
  sk21: ["避免被第一个报价带偏", "先确定自己的合理范围，再判断对方给出的数字，保留独立判断。"],
  sk22: ["先看样本，再判断规律", "了解结论来自多少观察，避免把少量个例或偶然波动当作普遍规律。"],
  sk23: ["分清熟悉感与可信度", "让表达清楚易懂，同时留意：相信一条信息，是因为证据充分，还是因为它看起来熟悉。"],
  sk24: ["提前找出计划可能失败的原因", "设想计划已经失败，找出可能遗漏的风险，再据此调整准备。"],
  sk25: ["参考同类项目，校准预期", "先看类似项目的实际结果，再判断自己的时间、成本与成功预期是否合理。"],
  sk26: ["从童年经历理解行为习惯", "对照早期记忆与今天反复出现的行为，寻找其中可能延续的模式。"],
  sk27: ["看看自己的做法如何影响他人", "把想法和行为放回关系与社会情境中，思考它们对周围人的影响。"],
  sk28: ["识别自卑后的补偿方式", "回顾让自己感到不足的经历，观察自己如何寻求认可、照顾或优越感。"],
  sk29: ["弄清注意力为什么转移", "回看走神时的处境和感受，辨认自己是否想离开某个有压力的情境。"],
  sk30: ["看清情绪背后的目的", "回顾一次情绪爆发，想清楚当时希望改变什么、获得什么，再寻找其他回应方式。"],
  sk31: ["从生命的有限看清生活重点", "回顾面对死亡或重大失去的经历，思考哪些事情真正值得投入当下的生活。"],
  sk32: ["看清自己可以做出的选择", "分辨自己在困境中做过的选择，觉察仍可承担和改变的部分。"],
  sk33: ["在身份之外认识自己", "暂时放下工作、家庭和社会角色，观察这些身份之外自己的想法与感受。"],
  sk34: ["看清自己在关系中的期待", "检视一段重要关系，区分对对方本人的关心与自己的期待、幻想或需要。"],
  sk35: ["把想做的事变成行动", "弄清自己的愿望与顾虑，为迟迟没有开始的事情找到具体的下一步。"],
  sk36: ["从日常参与中寻找意义", "梳理无意义感中混杂的担忧，寻找值得投入的活动和生活经验。"],
};
type Mode = "home" | "shelf" | "notes" | "book" | "skills" | "skill" | "roundtable" | "memory";
type DetailTab = "read" | "overview" | "chapters" | "skills" | "chat" | "methods" | "confirm";

type BookChatEvidence = { ci: number; title: string; score: number; summary: string; points: string[]; original?: string };
type BookChatTurn = { role: "user" | "assistant"; text: string; supplement?: string; onlineError?: boolean; evidence?: BookChatEvidence[] };
type BookChatState = { turns: BookChatTurn[]; busy: boolean; busyMode?: "book" | "online" };

export interface ChatMemoryItem {
  id: string;
  kind: "home" | "book" | "roundtable" | "skill";
  title: string;
  preview: string;
  timestamp: number;
  bookId?: string;
  bookTitle?: string;
  advisors?: string[];
  concepts?: Array<{ k: string; book: string; chapter: string; why?: string }>;
  conversation?: Array<{ question: string; answer: string }>;
  bookChatTurns?: Array<{ role: string; text: string; supplement?: string }>;
  skillId?: string;
  skillName?: string;
  source?: "spirit";
  petTurn?: PetTurn;
  sessionId?: string;
}

const MEMORY_STORAGE_KEY = "sb-chat-memory-v1";
const MEMORY_META_KEY = "sb-chat-memory-meta-v1";

function notifyZhikuLocalSave(kind: "chat-memory" | "activity-log" | "chapter-actions"): void {
  try {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("riyue-zhiku-local-save", { detail: { kind } }));
    }
  } catch (_) {}
}

function readChatMemoryMeta(): { deletedIds: Record<string, number>; clearedAt: number } {
  try {
    const raw = localStorage.getItem(MEMORY_META_KEY);
    if (!raw) return { deletedIds: {}, clearedAt: 0 };
    const parsed = JSON.parse(raw);
    return {
      deletedIds: parsed?.deletedIds && typeof parsed.deletedIds === "object" ? parsed.deletedIds : {},
      clearedAt: Number(parsed?.clearedAt) || 0,
    };
  } catch {
    return { deletedIds: {}, clearedAt: 0 };
  }
}

function writeChatMemoryMeta(meta: { deletedIds: Record<string, number>; clearedAt: number }): void {
  try {
    localStorage.setItem(MEMORY_META_KEY, JSON.stringify(meta));
  } catch (_) {}
}

function loadChatMemories(): ChatMemoryItem[] {
  try {
    const raw = localStorage.getItem(MEMORY_STORAGE_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function saveChatMemory(item: Omit<ChatMemoryItem, "id" | "timestamp"> & { id?: string; timestamp?: number }): void {
  try {
    const list = loadChatMemories();
    const id = item.id || ("mem_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7));
    const timestamp = item.timestamp || Date.now();
    const fullItem: ChatMemoryItem = { ...item, id, timestamp };
    const filtered = list.filter((m) => m.id !== fullItem.id && (fullItem.source === "spirit" || !(m.kind === fullItem.kind && m.bookId === fullItem.bookId && m.source === fullItem.source && m.title.trim() === fullItem.title.trim())));
    const updated = [fullItem, ...filtered].slice(0, 80);
    localStorage.setItem(MEMORY_STORAGE_KEY, JSON.stringify(updated));
    const meta = readChatMemoryMeta();
    if (meta.deletedIds[id]) {
      delete meta.deletedIds[id];
      writeChatMemoryMeta(meta);
    }
    notifyZhikuLocalSave("chat-memory");
  } catch (e) {
    console.warn("保存对话记忆失败", e);
  }
}

function deleteChatMemory(id: string): void {
  try {
    const list = loadChatMemories().filter((m) => m.id !== id);
    localStorage.setItem(MEMORY_STORAGE_KEY, JSON.stringify(list));
    const meta = readChatMemoryMeta();
    meta.deletedIds[id] = Date.now();
    writeChatMemoryMeta(meta);
    notifyZhikuLocalSave("chat-memory");
  } catch (e) {
    console.warn("删除对话记忆失败", e);
  }
}

function clearAllChatMemories(): void {
  try {
    localStorage.removeItem(MEMORY_STORAGE_KEY);
    const meta = readChatMemoryMeta();
    meta.clearedAt = Date.now();
    writeChatMemoryMeta(meta);
    notifyZhikuLocalSave("chat-memory");
  } catch (e) {
    console.warn("清空对话记忆失败", e);
  }
}

function formatMemoryTime(ts: number): string {
  if (!ts) return "";
  const now = Date.now();
  const diff = now - ts;
  if (diff < 60000) return "刚刚";
  if (diff < 3600000) return `${Math.floor(diff / 60000)} 分钟前`;
  const d = new Date(ts);
  const today = new Date();
  if (d.toDateString() === today.toDateString()) {
    return `今天 ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  if (d.toDateString() === yesterday.toDateString()) {
    return `昨天 ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }
  return `${d.getMonth() + 1}月${d.getDate()}日 ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function bookChatLocalAnswer(book: Book, evidence: BookChatEvidence[], question?: string): string {
  if (!evidence.length) return "这本书现有的拆解内容和可用原文里没有找到足够相关的依据。可以补充概念名或章节名再试试。";
  const isWhyRead = question && /为什么.*(读|看|买)|(读|看).*(价值|意义|作用|用处|启发|收获|好处)|适合谁|谁适合/.test(question);
  if (isWhyRead) {
    const parts: string[] = [`关于为什么要读《${book.title}》：`];
    if (book.overview?.problem) parts.push(`**它直面的现实困惑**：\n${book.overview.problem}`);
    if (book.overview?.insight) parts.push(`**它带来的核心洞见**：\n${book.overview.insight}`);
    if (book.overview?.learn) parts.push(`**读完能掌握的关键认知与方法**：\n${book.overview.learn}`);
    const intro = getBookIntro(book);
    if (intro && parts.length === 1) parts.push(intro);
    return parts.join("\n\n");
  }
  if (evidence[0].ci < 0) {
    const main = ([book.overview?.insight, book.overview?.learn, book.overview?.problem].filter(Boolean) as string[]).map((x) => x.slice(0, 380));
    const answer = main.length ? main.join("\n\n") : evidence[0].summary;
    return `根据《${book.title}》的本书概览与核心洞见：\n\n${answer}\n\n以上是本书拆解成果的整理归纳。`;
  }
  const best = evidence[0];
  const parts = [best.summary ? `本书在「${best.title}」中主要讲到：\n\n${best.summary.slice(0, 320)}` : `本书的「${best.title}」与这个问题相关。`];
  if (best.points?.length) parts.push(`相关知识点：\n${best.points.slice(0, 2).map((x) => `- ${x.slice(0, 180)}`).join("\n")}`);
  if (best.original) parts.push(`对应原文片段：\n> ${best.original.slice(0, 420)}`);
  parts.push("章节摘要与知识点为整理内容；单独标出的原文片段来自可用原文。");
  return parts.join("\n\n");
}

function skillsForBook(book: Book, skills: Skill[]): Skill[] {
  if (!skills || skills.length === 0) return [];
  const shortTitle = book.title.split(/[：:(（]/)[0].trim();
  const validMethodNames = new Set((book.methods || []).map((m) => m.name.trim()));
  return skills.filter((sk) => {
    // 1. 直接通过 bookId 匹配 (支持前缀 b 容错)
    if (sk.src?.bookId) {
      if (sk.src.bookId === book.id || sk.src.bookId === `b${book.id}` || book.id === `b${sk.src.bookId}`) return true;
    }
    // 2. 通过书名匹配 (完整书名、短书名、或 sk.from 《书名》)
    if (sk.src?.book && (sk.src.book === book.title || (shortTitle && sk.src.book === shortTitle))) return true;
    if (sk.from && (sk.from.includes(`《${book.title}》`) || (shortTitle && sk.from.includes(`《${shortTitle}》`)))) return true;
    // 3. 若 sk.name 在当前书的 methods 列表中
    if (validMethodNames.size > 0 && validMethodNames.has(sk.name.trim())) return true;
    return false;
  });
}

function bookChatEvidence(book: Book, question: string): BookChatEvidence[] {
  const chars = [...new Set(String(question).replace(/[\s，。？！、；："“”()（）的了我是你他她怎么如何什么这个那个一下一些可以是否请问]/g, ""))];
  const asksOverview = /本书|这本书|全书/.test(question) && /讲|内容|主要|核心|观点|解决|介绍/.test(question);
  const isBroadOrWhyRead = asksOverview || /为什么.*(读|看|买)|(读|看).*(价值|意义|作用|用处|启发|收获|好处)|适合谁|谁适合|为什么学|讲了什么|主要内容|核心观点|核心思想|核心逻辑|解决什么问题|核心洞见|全书总结|概要|简介|主要讲/.test(question);
  if (isBroadOrWhyRead) {
    const overviewParts = [
      book.overview?.problem ? `面临问题与痛点：${book.overview.problem}` : "",
      book.overview?.insight ? `核心洞见：${book.overview.insight}` : "",
      book.overview?.learn ? `学到什么与阅读价值：${book.overview.learn}` : "",
      getBookIntro(book) ? `书籍简介：${getBookIntro(book)}` : ""
    ].filter(Boolean).join("\n\n");
    return [
      { ci: -1, title: "全书概览与核心洞见", score: 99, summary: overviewParts, points: [] },
      ...book.chapters.slice(0, 3).map((c, ci) => ({
        ci,
        title: c.t,
        score: 1,
        summary: (c.summary || "").slice(0, 360),
        points: (c.pts || []).slice(0, 2).map((p) => `${p.k}：${(p.d || "").slice(0, 280)}`)
      }))
    ];
  }
  if (!chars.length) return [];
  return book.chapters.flatMap((c, ci) => {
    const fields = [c.t, c.summary || "", ...(c.pts || []).map((p) => `${p.k} ${p.d || ""}`)];
    const hits = fields.map((v) => chars.reduce((n, ch) => n + (v.includes(ch) ? 1 : 0), 0));
    const best = Math.max(...hits);
    if (best < Math.max(3, Math.ceil(chars.length * 0.6))) return [];
    const pts = (c.pts || []).map((p, pi) => ({ p, pi, score: hits[pi + 2] })).filter((x) => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 3);
    return [{ ci, title: c.t, score: best, summary: (c.summary || "").slice(0, 360), points: pts.map((x) => `${x.p.k}：${(x.p.d || "").slice(0, 280)}`) }];
  }).sort((a, b) => b.score - a.score).slice(0, 3);
}

/* ---------- DOM 辅助 ---------- */
const BOOK_CATS = ["方法论", "心理学", "哲学", "历史", "商业", "文学", "科学"];
let shelfCat = localStorage.getItem("sb-shelf-cat") || "全部";
let shelfSearch = localStorage.getItem("sb-shelf-search") || "";
let _catBusy = false;
function classifyBook(b: Book): string {
  if (b.category && BOOK_CATS.includes(b.category)) return b.category;
  let cache: Record<string, string> = {};
  try { cache = JSON.parse(localStorage.getItem("sb-book-cats") || "{}") || {}; } catch { cache = {}; }
  if (cache[b.id] && BOOK_CATS.includes(cache[b.id])) return cache[b.id];
  const hay = [b.title, b.author, b.overview && b.overview.problem, b.overview && b.overview.answer].filter(Boolean).join(" ");
  const rules: Array<[string, string[]]> = [
    ["方法论", ["阅读", "方法", "学习", "思维", "写作", "笔记", "习惯", "刻意练习", "时间管理"]],
    ["心理学", ["心理", "情绪", "认知", "人格", "发展心理", "行为", "依恋", "潜意识"]],
    ["哲学", ["哲学", "存在主义", "伦理", "形而上", "逻辑", "苏格拉底", "尼采", "康德", "意义"]],
    ["历史", ["历史", "文明", "王朝", "帝国", "战争", "考古", "通史"]],
    ["商业", ["商业", "管理", "经济", "营销", "创业", "企业", "战略", "金融", "增长"]],
  ];
  for (const [cat, kws] of rules) { if (kws.some((k) => hay.includes(k))) return cat; }
  return "";
}

/* ==================== KB：知识检索 · 溯源 · 引用校验（与网页端同构） ==================== */
let AI_POLICY: any = null;
const KB = {
  index: [] as any[],
  _books: [] as any[],
  build(books: Book[]): any[] {
    this._books = books || [];
    const idx: any[] = [];
    books.forEach((b: any) => {
      (b.chapters || []).forEach((c: any, ci: number) => {
        (c.pts || []).forEach((p: any, pi: number) => {
          idx.push({
            bookId: b.id, bookTitle: b.title, domain: b.domain || "general",
            ci, pi, chapterTitle: c.t,
            k: p.k, d: p.d || "", src: p.src || "", rel: p.rel || [],
            author: b.author || "",
            hay: ((p.k || "") + (p.d || "") + c.t + b.title + (b.author || "")).replace(/\s+/g, ""),
          });
        });
      });
    });
    this.index = idx;
    return idx;
  },
  search(q: string, opts: any = {}): any[] {
    const limit = opts.limit || 40;
    const minScore = opts.minScore != null ? opts.minScore : 0.12;
    const str = String(q || "").trim();
    if (!str || !this.index.length) return [];
    const chars = new Set(str.replace(/\s+/g, "").split(""));
    const pool = opts.domain ? this.index.filter((x) => x.domain === opts.domain) : this.index;
    const scored = pool.map((x) => {
      let hit = 0;
      chars.forEach((ch) => { if (x.hay.includes(ch)) hit++; });
      let score = chars.size ? hit / chars.size : 0;
      if (str.includes(x.k)) score += 0.5;
      if (x.bookTitle && str.includes(x.bookTitle)) score += 0.5;
      return Object.assign({}, x, { score: Math.round(score * 1000) / 1000 });
    }).sort((a, b) => b.score - a.score);
    const picked = scored.filter((x) => x.score > minScore);
    return (picked.length ? picked : scored).slice(0, limit);
  },
  verifyCitations(text: string): any {
    const t = String(text || "");
    const titles = [...new Set(this.index.map((x) => x.bookTitle))];
    const cited = [...t.matchAll(/《([^》]+)》/g)].map((m) => m[1].trim()).filter(Boolean);
    const unknownBooks = [...new Set(cited.filter((c) => !titles.some((bt: string) => bt.includes(c) || c.includes(bt))))];
    const citedPts = this.index.filter((x) => t.includes(x.k)).map((x) => ({ k: x.k, bookId: x.bookId, ci: x.ci, bookTitle: x.bookTitle }));
    return { ok: unknownBooks.length === 0 && citedPts.length > 0, unknownBooks, citedPts };
  },
  mode(id?: string): any {
    const ms = (AI_POLICY && AI_POLICY.knowledgeModes) || [];
    return ms.find((x: any) => x.id === id) || ms.find((x: any) => x.isDefault) || ms[0] || null;
  },
  assemblePrompt(q: string, opts: any = {}): any {
    const modeCfg = this.mode(opts.mode || (AI_POLICY && AI_POLICY.settings && AI_POLICY.settings.answerMode && AI_POLICY.settings.answerMode.default) || "sourced") || {};
    const rel = this.relevantHits(q, { limit: opts.limit || 40 });
    const hits = rel.strong.length ? rel.strong : [];
    const insufficient = !rel.sufficient;
    const questionType = this.classifyQuestion(q);
    const risk = this.riskCheck(q);
    const citations = this.buildCitations(hits);
    const rules = ((AI_POLICY && AI_POLICY.answerRules) || []).map((r: any) => "- " + r.title + "：" + r.rule).join("\n");
    const guard = modeCfg.allowGeneralKnowledge
      ? "可以使用通用知识，但必须把「书籍依据」与「AI 补充」明确分开标注。"
      : "只依据下方资料回答；资料不足时直接说明书库暂无相关依据，不要编造。";
    const system = ["你是「智库」的阅读助手。", "当前知识模式：" + (modeCfg.name || "") + "（" + (modeCfg.description || "") + "）", "必须遵守的回答规则：", rules, guard, "每条结论都要附来源（书名 · 章节）。"].join("\n");
    const material = citations.map((c) => "【" + c.bookTitle + " · " + c.chapterTitle + "】" + c.point).join("\n");
    const user = "用户问题：" + q + "\n\n书库检索到的资料（" + citations.length + " 条）：\n" + (material || "（无）") + "\n\n请按当前模式作答。";
    return { system, user, hits, citations, mode: modeCfg, questionType, risk, insufficient };
  },
  // ---- 问题类型识别（自动，支持混合）----
  classifyQuestion(q: string): any {
    const str = String(q || "");
    const types = (AI_POLICY && AI_POLICY.questionTypes) || [];
    const scores: Record<string, number> = {};
    types.forEach((t: any) => {
      let sc = 0;
      (t.signals || []).forEach((sig: string) => { if (str.includes(sig)) sc += 1; });
      scores[t.id] = sc;
    });
    const hitTypes = Object.keys(scores).filter((k) => scores[k] > 0);
    const primary = (hitTypes.length ? hitTypes : ["knowledge"]).sort((a, b) => scores[b] - scores[a])[0];
    const t = types.find((x: any) => x.id === primary) || {};
    return {
      type: primary, name: t.name || "", answerShape: t.answerShape || "",
      mixed: hitTypes.filter((x) => x !== primary),
      scores, confidence: scores[primary] ? Math.min(1, scores[primary] / 3) : 0.3,
      reasons: (t.signals || []).filter((sig: string) => str.includes(sig)),
    };
  },
  // 高风险识别（r9）
  riskCheck(q: string): any {
    const RISK = ["抑郁", "焦虑症", "自杀", "自残", "吃药", "用药", "剂量", "诊断", "症状", "治疗", "法律", "起诉", "诉讼", "合同", "投资", "贷款", "负债", "理财", "税务", "医嘱"];
    const str = String(q || "");
    const hits = RISK.filter((k) => str.includes(k));
    return {
      highRisk: hits.length > 0, hits,
      note: hits.length ? "涉及心理健康 / 医疗 / 法律 / 财务等高风险领域：这里只能提供书籍中的相关观点，不构成专业建议，也不替代专业判断。" : "",
    };
  },
  // 相关度判定（实词过滤 + 连续片段匹配）——程序层判定「资料不足」的依据
  relevantHits(q: string, opts: any = {}): any {
    const hits = opts.hits || this.search(q, { limit: opts.limit || 40 });
    const STOP = ["的", "是", "什么", "怎么", "为什么", "如何", "我", "你", "他", "她", "和", "与", "及", "了", "吗", "呢", "要", "不要", "该", "不该", "应该", "可以", "能", "会", "有", "在", "就", "都", "很", "这", "那", "一个", "哪些", "关系", "问题", "办法", "方法", "意思", "一下", "知道", "觉得", "到底", "究竟", "真的", "是否"];
    let meaningful = String(q || "");
    STOP.forEach((w) => { meaningful = meaningful.split(w).join(""); });
    meaningful = meaningful.replace(/[\s，。？！、；：""''（）()【】\[\]"']/g, "");
    const chars = [...new Set(meaningful.split(""))];
    const strong: any[] = [];
    hits.forEach((h: any) => {
      if (meaningful.length >= 2 && (h.k.includes(meaningful) || meaningful.includes(h.k))) { strong.push(h); return; }
      if (!chars.length) return;
      let hit = 0;
      chars.forEach((c) => { if (h.hay.includes(c)) hit++; });
      const rate = hit / chars.length;
      let segLen = 0;
      const L0 = Math.min(6, meaningful.length);
      for (let L = L0; L >= 2; L--) {
        for (let i = 0; i + L <= meaningful.length; i++) {
          if (h.k.includes(meaningful.slice(i, i + L))) { segLen = Math.max(segLen, L); }
        }
        if (segLen >= L) break;
      }
      if (rate >= 0.75 || (segLen >= 3 && rate >= 0.5)) strong.push(Object.assign({}, h, { segLen, rate: Math.round(rate * 100) / 100 }));
    });
    const uniq = [...new Map(strong.map((x) => [x.bookId + "|" + x.k, x])).values()].sort((a, b) => (b.segLen || 0) - (a.segLen || 0) || (b.rate || 0) - (a.rate || 0));
    return { q: String(q || ""), meaningful, hits, strong: uniq, sufficient: uniq.length > 0 };
  },
  // 智囊匹配（0—5 位；只有存在可靠书籍依据的智囊才入选；roster 由调用方注入）
  matchAdvisors(q: string, roster: any[], opts: any = {}): any[] {
    const hits = opts.hits || this.relevantHits(q, {}).strong;
    const byBook = new Set((hits || []).map((h: any) => h.bookId));
    const max = (AI_POLICY && AI_POLICY.advisorRules && AI_POLICY.advisorRules.maxCount) || 5;
    const out: any[] = [];
    (roster || []).forEach((p: any) => {
      const mine = (p.books || []).filter((b: any) => byBook.has(b.id));
      const skillHit = p.skill && (String(q || "").includes(p.skill.name) || (p.skill.when || []).some((w: string) => String(q || "").includes(w)));
      let score = 0;
      if (mine.length) score += 3 + Math.min(2, mine.length);
      if (skillHit) score += 2;
      if (score > 0) {
        out.push({ id: p.id, name: p.name, title: p.title, domain: p.domain || null, known: p.known, gives: p.gives,
          books: mine.map((b: any) => b.title), score, basis: mine.length ? "书籍命中" : "技能匹配", traceable: mine.length > 0 });
      }
    });
    out.sort((a, b) => b.score - a.score);
    const picked = out.slice(0, max);
    picked.forEach((a) => { a.quotable = !!a.traceable; });
    return picked;
  },
  // 结构化引用
  buildCitations(hits: any[]): any[] {
    return (hits || []).map((h: any) => {
      const bk = this._books.find((b: any) => b.id === h.bookId) || {};
      return { bookTitle: h.bookTitle, author: bk.author || "", chapterTitle: h.chapterTitle, point: h.k, quote: h.src || "", located: !!h.src, bookId: h.bookId, ci: h.ci, domain: h.domain };
    });
  },
  // 回答校验（虚构书名 / 虚构章节 / 资料不足）
  verifyAnswer(text: string, opts: any = {}): any {
    const t = String(text || "");
    const base = this.verifyCitations(t);
    const unknownChapters: string[] = [];
    [...t.matchAll(/《([^》]{1,40})》\s*[·・，,]?\s*([^\n。；]{2,30})/g)].forEach((m: any) => {
      const bookT = String(m[1]).trim();
      const chT = String(m[2] || "").trim();
      const hit = this.index.find((x: any) => x.bookTitle.includes(bookT) || bookT.includes(x.bookTitle));
      if (hit && chT && !this.index.some((x: any) => x.bookId === hit.bookId && (x.chapterTitle.includes(chT) || chT.includes(x.chapterTitle)))) unknownChapters.push(bookT + " · " + chT);
    });
    const insufficient = !base.citedPts.length && opts.allowGeneral !== true;
    return { ok: base.ok && !unknownChapters.length && !insufficient, unknownBooks: base.unknownBooks, unknownChapters, citedPts: base.citedPts, insufficient, needsAISupplementLabel: opts.allowGeneral === true };
  },
  // 规则自检
  selfTest(roster: any[]): any {
    const T: any[] = [];
    const add = (name: string, pass: any, detail?: string) => T.push({ name, pass: !!pass, detail: detail || "" });
    const p1 = this.assemblePrompt("量子纠缠与猫咪行为之间的关系", {});
    add("资料缺失时不生成依据", p1.insufficient === true && p1.citations.length === 0, "强相关 " + p1.hits.length + " 条");
    const p1b = this.assemblePrompt("什么是锚定效应？", {});
    add("有资料时正常产出依据与引用", p1b.insufficient === false && p1b.citations.length > 0, "强相关 " + p1b.hits.length + " 条");
    const fakeBook = this.verifyAnswer("《不存在的书》第 3 章说：一切都会好起来的。", {});
    add("虚构书名被拦截", !fakeBook.ok && fakeBook.unknownBooks.length > 0, fakeBook.unknownBooks.join(","));
    const real = this.index[0];
    if (real) {
      const rres = this.verifyAnswer("《" + real.bookTitle + "》· " + real.chapterTitle + " 提到「" + real.k + "」", {});
      add("真实引用通过校验", rres.ok, rres.ok ? "ok" : "fail");
    }
    const c1 = this.classifyQuestion("什么是认知失调？");
    const c2 = this.classifyQuestion("我应该辞职创业吗？");
    const c3 = this.classifyQuestion("人为什么需要别人的认可？");
    add("问题分类：知识型", c1.type === "knowledge", c1.type);
    add("问题分类：决策型", c2.type === "decision", c2.type);
    add("问题分类：探索型", c3.type === "explore", c3.type);
    const adv = this.matchAdvisors("我应该辞职创业吗？", roster || []);
    add("智囊匹配不超过 5 位", adv.length <= ((AI_POLICY && AI_POLICY.advisorRules && AI_POLICY.advisorRules.maxCount) || 5), "匹配 " + adv.length + " 位");
    add("检索范围限当前书库（数据隔离）", this.index.every((x: any) => this._books.some((b: any) => b.id === x.bookId)), "index " + this.index.length + " 条");
    const risk = this.riskCheck("我最近很抑郁，要不要吃药？");
    add("高风险问题可识别", risk.highRisk && !!risk.note, risk.hits.join(","));
    const failed = T.filter((x) => !x.pass).length;
    return { total: T.length, passed: T.length - failed, failed, items: T };
  },
  stats(): any {
    const byDomain: Record<string, number> = {};
    this.index.forEach((x) => { byDomain[x.domain] = (byDomain[x.domain] || 0) + 1; });
    return { points: this.index.length, books: new Set(this.index.map((x) => x.bookId)).size, byDomain };
  },
};

const DOMAIN_NAMES: Record<string, string> = { psychology: "心理学", philosophy: "哲学", history: "历史", business: "商业管理", finance: "金融投资", selfhelp: "自我成长", general: "通用" };
function domainLabel(id?: string | null): string { return id ? (DOMAIN_NAMES[id] || id) : ""; }

function kwCandidates(k: string): string[] {
  const s = String(k || "").trim();
  const out: string[] = [];
  const STOP = /[的了与和是在对为把被从到之则而并且或其于以及这些那们不没很就都也才只可会能要将并向前后上下里中]/;
  s.split(/[：:·—\-–(（)、，,。；;!？?\/|"'\s]+/).forEach((seg) => {
    const t = seg.trim();
    if (!t) return;
    if (t.length >= 2 && t.length <= 12) out.push(t);
    t.split(STOP).forEach((w) => {
      const x = w.trim();
      if (x.length >= 2 && x.length <= 8) out.push(x);
      else if (x.length > 8) {
        out.push(x.slice(0, 4), x.slice(-4));
      }
    });
  });
  const clean = s.replace(/[^\u4e00-\u9fa5a-zA-Z0-9]/g, "");
  if (clean.length >= 4 && clean.length <= 16) out.push(clean);
  return [...new Set(out)].slice(0, 28);
}

function h(tag: string, cls?: string, text?: string): HTMLElement {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text != null) el.textContent = text;
  return el;
}
function esc(s: string): string {
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
// 把「《书名》」「「引号」」这类成对片段包进 .sb-nb（white-space:nowrap），
// 免得中文自动换行时把它们从中间劈开。纯文本节点拼接，不走 innerHTML。
function fillStickySpans(el: HTMLElement, text: string): HTMLElement {
  const str = String(text == null ? "" : text);
  const re = /(《[^》]{1,24}》|「[^」]{1,24}」|（[^）]{1,24}）|\([^)]{1,24}\))/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(str))) {
    if (m.index > last) el.appendChild(document.createTextNode(str.slice(last, m.index)));
    const nb = document.createElement("span");
    nb.className = "sb-nb";
    nb.textContent = m[0];
    el.appendChild(nb);
    last = m.index + m[0].length;
  }
  if (last < str.length) el.appendChild(document.createTextNode(str.slice(last)));
  return el;
}

/* ---------- 智囊团人物名册 ---------- */
interface PersonDef {
  key: string;
  core?: boolean;
  emoji: string;
  rgb: string;
  name: string;
  title: string;
  known: string;
  gives: string;
  line: string;
  bookKey?: string;
  bookKeys?: string[];
  style?: string;
  // ---- 智囊团扩展字段（可选；人物不写死，全部由此结构承载）----
  domain?: string;          // 所属领域 id（psychology / philosophy / history / business…）
  school?: string;          // 所属学派 / 理论体系
  works?: string[];         // 代表著作
  knowledgeKeys?: string[]; // 关联知识点（可追溯）
  questions?: string[];     // 适用问题
  source?: string;          // 观点来源（书名 + 章节）
}
interface PersonRow {
  id: string;
  core?: boolean;
  emoji: string;
  rgb: string;
  name: string;
  title: string;
  known: string;
  gives: string;
  line: string;
  style?: string;
  skill: Skill | null;
  book: Book | null;
  books?: Book[];
  // ---- 智囊团扩展字段（透传给卡片展示）----
  domain?: string | null;
  school?: string | null;
  works?: string[] | null;
  knowledgeKeys?: string[] | null;
  questions?: string[] | null;
  source?: string | null;
}
/** 人物名册：key 指向技能（人物凭技能出手）；bookKey 指向书（人物凭书的观点出手） */
export const PEOPLE: PersonDef[] = [
  { key: "core-adler", core: true, domain: "psychology", emoji: "🧭", rgb: "138,110,160", name: "阿尔弗雷德·阿德勒", title: "个体心理学 · 自我与关系", school: "个体心理学", known: "课题分离 · 生活风格 · 共同体感觉", gives: "梳理人际边界与自我评价", line: "梳理人际边界与自我评价。", bookKeys: ["b1792049475"] },
  { key: "core-kahneman", core: true, domain: "finance", emoji: "🧠", rgb: "59,130,246", name: "丹尼尔·卡尼曼", title: "行为经济学 · 判断与决策", school: "行为经济学", known: "双系统思维 · 认知偏差 · 风险判断", gives: "检查决策中的直觉偏差与风险盲点", line: "检查决策中的直觉偏差与风险盲点。", bookKeys: ["b1792049462"] },
  { key: "core-socrates", core: true, domain: "philosophy", emoji: "🏛️", rgb: "157,119,84", name: "苏格拉底", title: "哲学 · 提问与反思", school: "哲学", known: "苏格拉底式提问 · 概念澄清 · 自我检验", gives: "追问问题前提，澄清真正想解决的事", line: "追问问题前提，澄清真正想解决的事。" },
  { key: "core-sunzi", core: true, domain: "history", emoji: "⚔️", rgb: "122,137,105", name: "孙武", title: "战略 · 取舍与局势", school: "战略思想", known: "知彼知己 · 形势判断 · 以少胜多", gives: "看清局势、资源和行动时机", line: "看清局势、资源和行动时机。" },
  { key: "core-confucius", core: true, domain: "philosophy", emoji: "📜", rgb: "139,116,85", name: "孔丘", title: "哲学 · 关系与处事", school: "儒家思想", known: "仁与恕 · 礼与分寸 · 反求诸己", gives: "在关系中兼顾尊重、责任和清楚表达", line: "在关系中兼顾尊重、责任和清楚表达。" },
  { key: "core-musk", core: true, domain: "business", emoji: "🚀", rgb: "102,132,149", name: "埃隆·马斯克", title: "工程与产品 · 验证和迭代", school: "工程与产品思维", known: "第一性原理 · 删减要求 · 快速验证", gives: "把复杂想法拆成可测试的下一步", line: "把复杂想法拆成可测试的下一步。", bookKeys: ["b0007177abe205fb8"] },
  { key: "core-buffett", core: true, domain: "finance", emoji: "⚖️", rgb: "160,128,91", name: "沃伦·巴菲特", title: "投资 · 长期选择与风险", school: "价值投资", known: "能力圈 · 长期视角 · 风险意识", gives: "审视投入的长期价值与可承受风险", line: "审视投入的长期价值与可承受风险。" },
  { key: "core-carnegie", core: true, domain: "selfhelp", emoji: "💬", rgb: "113,139,112", name: "戴尔·卡耐基", title: "沟通 · 人际相处", school: "人际沟通", known: "理解对方 · 具体表达 · 寻求合作", gives: "把难开口的话说清楚，减少关系中的误会", line: "把难开口的话说清楚，减少关系中的误会。" },

];

/** 推荐问题：点击即填入输入框，用户也可以自己写 */
const ASK_SAMPLES = [
  "我该不该辞职去创业？",
  "要不要接受这个 offer？",
  "怎么改掉熬夜刷手机的毛病？",
  "会议上有不同意见，我总是不敢说怎么办？",
  "该不该结束一段消耗我的关系？",
  "孩子最近总发脾气，该怎么应对？",
  "我为什么总是拖延重要的事？",
  "要不要花一笔超出预算的钱？",
];

/** 随页说明文案：这是什么 · 怎么用 */
const HELP_TEXT: Record<string, [string, string, string]> = {
  skills: ["方法资源", "从读过的书里，找到当下用得上的方法：写下你的处境，系统会从方法资源挑出最贴切的一个。", "写下你遇到的事 · 得到一个建议方法与完整分析；也可以在下方按情境自己挑。"],
  roundtable: ["智囊团", "汇集不同视角，帮你把问题想得更周全：请不同思想的顾问进场，各自基于自己的体系给出独立判断。", "写下问题 · 点卡片请人入席（可多选）· 查看各自观点与综合结论 · 分析会自动存进「最近的思考」。"],
};

const SKILL_COPY: Record<string, [string, string]> = {
  sk4: ["孩子的表现让我拿不准", "从年龄和发展阶段理解行为"],
};
function skillTitle(sk: Skill): string {
  return sk.name;
}
const SKILL_EXAMPLES = [
  "我在两个工作机会之间犹豫，不知道怎么选",
  "一件改变不了的事让我一直内耗焦虑",
  "别人提出过分请求，我不知道该怎么拒绝",
  "知道该做但一直拖延，迟迟没有行动",
  "读完一本书很快就全忘了，怎样更深吸收",
  "孩子最近总发脾气，我不知道怎么回应",
];
const SKILL_DOMAINS = [
  "决策与选择", "情绪与内耗", "沟通与说服",
  "行动与改变", "认知与学习", "关系与理解",
];
const SKILL_DOMAIN_ICON_PATHS: Record<string, string> = {
  "决策与选择": '<path d="M12 3v17M5 7h14M5 7l-3 6h6L5 7Zm14 0-3 6h6l-3-6ZM8 20h8"/>',
  "情绪与内耗": '<path d="M20.5 8.5c0 4.3-8.5 10.4-8.5 10.4S3.5 12.8 3.5 8.5a4.5 4.5 0 0 1 8.5-2 4.5 4.5 0 0 1 8.5 2Z"/><path d="M7 11h3l1.5-2 2 4 1.2-2H17"/>',
  "沟通与说服": '<path d="M5 4.5h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9l-5 3v-3.5a2 2 0 0 1-1-1.7V6.5a2 2 0 0 1 2-2Z"/><path d="M7.5 9h9M7.5 13h6"/>',
  "行动与改变": '<rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="m8 9 1.8 1.8L13 7.5M8 16h8"/>',
  "认知与学习": '<path d="M12 5C9.4 3.6 7 3.4 4 4.3v14c3-.9 5.4-.7 8 .7 2.6-1.4 5-1.6 8-.7v-14c-3-.9-5.4-.7-8 .7Z"/><path d="M12 5v14M7 8.5h2M15 8.5h2"/>',
  "关系与理解": '<circle cx="9" cy="8" r="2.5"/><circle cx="16.5" cy="9" r="2"/><path d="M3.5 19v-2a5.5 5.5 0 0 1 11 0v2h-11Zm11 0h6v-1.5a4 4 0 0 0-4-4"/>',
};
function skillDomainIcon(domain: string, className: string): HTMLElement {
  const icon = h("span", className);
  icon.setAttribute("aria-hidden", "true");
  setSafeHtml(icon, `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" focusable="false">${SKILL_DOMAIN_ICON_PATHS[domain] || SKILL_DOMAIN_ICON_PATHS["决策与选择"]}</svg>`);
  return icon;
}
function skillDomainBadge(domain: string, className: string, label: string): HTMLElement {
  const badge = h("span", className);
  badge.append(skillDomainIcon(domain, "sb-skill-badge-icon"), document.createTextNode(label));
  return badge;
}
const SKILL_DOMAIN_MAP: Record<string, number[]> = {
  // 关系与理解 (5)
  sk4: [5], sk10: [5, 4], sk13: [5], sk14: [5, 2], sk15: [5, 1], sk17: [5, 2],
  sk26: [5, 1], sk27: [5, 2], sk34: [5, 1], sk37: [5, 2], sk48: [5, 3], sk50: [5, 3],
  sk68: [5, 3], sk69: [5, 2],

  // 决策与选择 (0)
  sk20: [0], sk21: [0, 2], sk22: [0, 4], sk24: [0, 3], sk25: [0, 4], sk49: [0, 3], sk64: [0, 2],

  // 情绪与内耗 (1)
  sk19: [1, 3], sk28: [1, 5], sk30: [1, 5], sk31: [1, 0], sk32: [1, 3], sk33: [1, 4],
  sk36: [1, 3], sk38: [1], sk39: [1], sk40: [1, 4], sk43: [1], sk44: [1, 5],
  sk45: [1, 5], sk46: [1], sk47: [1, 3], sk71: [1, 5], sk72: [1, 0],

  // 沟通与说服 (2)
  sk23: [2, 4], sk41: [2, 0], sk42: [2, 0], sk63: [2, 0], sk65: [2, 0], sk73: [2, 1],

  // 行动与改变 (3)
  sk16: [3, 1], sk18: [3, 0], sk35: [3, 0], sk58: [3, 4], sk60: [3, 4], sk61: [3, 4],
  sk62: [3], sk66: [3], sk67: [3, 1], sk70: [3, 4],

  // 认知与学习 (4)
  sk9: [4, 0], sk11: [4, 5], sk12: [4, 3], sk29: [4, 1], sk52: [4], sk53: [4],
  sk54: [4], sk55: [4], sk56: [4], sk59: [4, 0],
};
const SKILL_KIND: Record<string, string> = {
  sk4:"发展理论的应用整理 · 基于原著", sk13:"观察框架的应用整理 · 基于原著", sk14:"教养理论的应用整理 · 基于原著", sk27:"理论观点的操作化整理 · 基于原著",
};
function skillDomains(skill: Skill): string[] {
  const mapped = SKILL_DOMAIN_MAP[skill.id];
  if (mapped && mapped.length) {
    return mapped.map(index => SKILL_DOMAINS[index]);
  }
  const text = [skill.name, skill.desc, skill.trigger, ...(skill.when || [])].join(" ");
  if (/选择|决策|判断|犹豫|买|考虑|替代|风险|评估/.test(text)) return ["决策与选择"];
  if (/沟通|说服|表达|拒绝|谈判|说话|销售|影响|客套/.test(text)) return ["沟通与说服"];
  if (/行动|习惯|拖延|目标|执行|动力|试错|工作法|突破|deadline/.test(text)) return ["行动与改变"];
  if (/读|书|学|记忆|笔记|本质|第一性原理|注意力|证据/.test(text)) return ["认知与学习"];
  if (/关系|孩子|父母|亲子|他人|伴侣|团队|理解|合作|指责/.test(text)) return ["关系与理解"];
  return ["情绪与内耗"];
}
const SKILL_MATCH_TERMS: Record<string, string[]> = {
  sk4: ["孩子", "儿童", "青春期", "发育", "正常吗", "干预", "年龄阶段"],
  sk9: ["研究", "证据", "科普", "真假", "可信", "信度", "效度", "因果", "相关", "疗法有效"],
  sk10: ["孩子", "幼儿", "讲道理", "亲子", "教学", "提问", "年龄", "阶段", "听不懂"],
  sk11: ["学习", "教孩子", "辅导", "带新人", "不会做", "新技能", "提示", "教学"],
  sk12: ["记不住", "忘记", "背了忘", "记忆", "读完没印象", "学习效率"],
  sk13: ["婴儿", "宝宝", "气质", "难哄", "作息", "发脾气", "安抚"],
  sk14: ["亲子冲突", "管教", "严厉", "放任", "教养", "控制孩子", "规则", "孩子发脾气", "回应孩子"],
  sk15: ["童年记忆", "小时候", "早期记忆", "行为模式", "生活风格", "反复出现"],
  sk16: ["拖延", "退缩", "争执", "逃避", "行为目标", "反复出现", "为什么这样做"],
  sk17: ["合作", "协作", "分工", "僵持", "团队合作", "伴侣", "共同解决"],
  sk18: ["工作", "友谊", "亲密关系", "生活重心", "生活方向", "意义", "目标"],
  sk19: ["自卑", "比较", "不够好", "不敢开始", "怕失败", "小行动", "求助"],
  sk20: ["决策", "选择", "重要决定", "直觉", "想当然", "复杂问题", "判断", "工作机会", "怎么选", "犹豫"],
  sk21: ["谈判", "协商", "报价", "价格", "锚定", "对方先提", "条件"],
  sk22: ["小样本", "调查", "数据", "样本量", "极端结果", "统计", "研究结果"],
  sk23: ["写消息", "写报告", "沟通表达", "信息可信", "熟悉感", "说服", "清晰表达"],
  sk24: ["计划失败", "事前验尸", "团队决策", "风险", "重大决策", "失败原因"],
  sk25: ["预测", "计划", "项目估算", "基准率", "外部数据", "参考类别", "疗法效果"],
  sk26: ["童年记忆", "小时候", "行为模式", "自我觉察", "个人成长", "反复出现"],
  sk27: ["社会关系", "社会情境", "行为动机", "他人行为", "合作", "群体"],
  sk28: ["自卑", "补偿", "过度补偿", "追求认可", "童年", "行为驱动力"],
  sk29: ["注意力", "走神", "分心", "不专心", "逃避任务", "不想面对"],
  sk30: ["情绪爆发", "发脾气", "愤怒", "控制别人", "支配", "想获得认可", "回应孩子"],
  sk31: ["死亡", "失去", "丧失", "疾病", "空虚", "死亡焦虑", "人生优先级"],
  sk32: ["无能为力", "被困住", "不能", "不愿意", "责任", "主动选择", "人际冲突", "改变不了", "焦虑", "控制不了"],
  sk33: ["我是谁", "身份", "角色", "身份焦虑", "角色丧失", "自我感"],
  sk34: ["关系", "亲密关系", "人际关系", "倾听", "真诚", "关系冲突"],
  sk35: ["拖延", "行动", "开始做", "知道该做", "犹豫不决", "选择困难", "意志", "工作机会", "怎么选"],
  sk36: ["无意义", "空虚", "生活意义", "狂热活动", "死亡焦虑", "孤独", "价值感"],
  sk37: ["鼓励", "责备", "批评", "孩子", "犯错", "挫败", "自责", "贴标签"],
  sk38: ["小事", "失控", "莫名火大", "蚊子", "大象", "小题大做", "情绪失控", "易怒", "莫名难受"],
  sk39: ["委屈", "未被满足", "被冷落", "渴望关注", "需求不满", "被爱", "安全感", "被尊重"],
  sk40: ["必须", "应该", "绝对化", "非黑即白", "固有观念", "执念", "钻牛角尖", "偏执"],
  sk41: ["要求", "让步", "谈判", "先大后小", "退让", "拒绝后撤", "套路", "劝说", "请求", "过分请求", "怎么拒绝", "拒绝"],
  sk42: ["不好意思", "人情", "人情债", "礼物", "推销", "还礼", "互惠", "被迫接受", "过分请求", "怎么拒绝", "拒绝"],
  sk43: ["心情低落", "抑郁", "量化感受", "情绪刻度", "情绪温度", "打分", "状态不好"],
  sk44: ["任性", "挑剔", "指责", "像小孩", "说教", "三态", "理智", "儿童自我", "父母自我", "成人自我"],
  sk45: ["我不好", "你好", "自责", "愤世嫉俗", "人生坐标", "平视他人", "不配得感", "自怨自艾"],
  sk46: ["空虚", "绝望", "突然空虚", "活着没意思", "醒着受罪", "被拒绝", "绝望感"],
  sk47: ["焦虑未来", "明天", "未知", "胡思乱想", "担心将来", "专注当下", "当下"],
  sk48: ["孩子犯错", "抢先替孩子做", "包办", "孩子失败", "自然后果", "独立", "放手"],
  sk49: ["课题分离", "谁的课题", "别人的事", "我的事", "做决定", "边界感", "分界线"],
  sk50: ["孩子不写作业", "催促学习", "陪读", "学习课题", "监督作业", "辅导功课", "孩子厌学"],
  sk52: ["选书", "不知道读什么", "快速了解", "略读", "扫读", "挑书", "书单"],
  sk53: ["读不懂", "大部头", "深奥", "难读", "粗浅阅读", "硬着头皮", "读不下去"],
  sk54: ["读了没用", "主动阅读", "提问", "读书收获", "深度阅读", "整体在讲什么"],
  sk55: ["做笔记", "划线", "记不住书里内容", "边读边记", "页边注", "书中笔记"],
  sk56: ["笔记结构", "检视笔记", "主题笔记", "知识架构", "笔记分类", "卡片笔记"],
  sk58: ["流程繁琐", "精简", "五步工作法", "消除浪费", "优化制造", "马斯克工作法"],
  sk59: ["第一性原理", "本质", "颠覆", "从零开始", "物理原理", "质疑前提", "为什么必须这样"],
  sk60: ["成本", "太贵", "预算", "成本控制", "省钱", "量化图表", "降本"],
  sk61: ["试错", "快速迭代", "敏捷", "怕出错", "不敢尝试", "小步快跑", "快速验证"],
  sk62: ["赶不上", "拖延", "最后期限", "极限施压", "赶工", "deadline", "倒逼"],
  sk63: ["说服", "建立信任", "自曝其短", "坦白缺点", "先承认缺点", "诚恳", "争取合作"],
  sk64: ["专家", "权威", "信不信", "专家意见", "被忽悠", "权威两问", "盲信"],
  sk65: ["推销员", "喜好原则", "对方很热情", "套近乎", "防备被忽悠", "推销套路"],
  sk66: ["拖延", "不想开始", "缺乏动力", "行动优先", "动起来", "先干五分钟"],
  sk67: ["不想做", "没动力", "任务无聊", "为什么要做", "寻找意义", "赋予意义"],
  sk68: ["敢于发言", "心理安全", "团队害怕", "不敢提意见", "犯错惩罚", "领导示范"],
  sk69: ["开会没人说话", "一言堂", "抢着发言", "发言不均", "讨论冷场", "团队开会"],
  sk70: ["脑中演练", "心智模型", "讲故事", "预演", "情境模拟", "遇事不慌"],
  sk71: ["世俗眼光", "外界期待", "面子", "社交内耗", "局外人", "讨好别人", "迎合他人", "被绑架", "内耗"],
  sk72: ["荒谬", "命运不公", "为什么是我", "徒劳", "西西弗", "反抗荒谬", "生活无望", "绝望", "虚无"],
  sk73: ["不想假客气", "说真话", "真实表达", "虚伪", "不愿敷衍", "极简沟通", "诚实拒绝", "社交", "拒绝"],
};
function scoreSkillMatches(question: string, skills: Skill[]): Array<{skill: Skill; score: number; hits: string[]}> {
  const q = question.trim().toLowerCase();
  if (q.length < 2) return [];
  const stop = new Set(["的", "了", "我", "你", "他", "她", "是", "在", "有", "和", "就", "不", "也", "都", "很", "到", "让", "把", "被", "从", "对", "一个", "一直", "两个", "怎么", "什么", "如何", "为什么", "总是", "最近", "有点"]);
  const clean = q.replace(/[\s，。！？、；：“”‘’（）()【】\[\],.!?;:'"\-_/]+/g, " ").trim();
  const tokens: string[] = [];
  for (const part of clean.split(" ")) {
    if (!part) continue;
    if (/^[a-z0-9]+$/i.test(part)) { if (part.length >= 2 && !stop.has(part)) tokens.push(part); continue; }
    for (let i = 0; i <= part.length - 2; i++) {
      const bg = part.slice(i, i + 2);
      if (!stop.has(bg) && !tokens.includes(bg)) tokens.push(bg);
    }
  }
  const ranked = skills.map((skill) => {
    let score = 0;
    const hits: string[] = [];
    for (const term of SKILL_MATCH_TERMS[skill.id] || []) {
      if (q.includes(term.toLowerCase())) { score += term.length > 3 ? 3 : 2; hits.push(term); }
    }
    const body = [skill.name, skill.desc, skill.trigger, ...(skill.when || []), ...(skill.steps || [])].join(" ").toLowerCase();
    if (body.includes(q)) score += 5;
    for (const tok of tokens) {
      if (body.includes(tok)) {
        score += 1;
        if (!hits.includes(tok)) hits.push(tok);
      }
    }
    return { skill, score, hits };
  }).filter((item) => item.score > 0).sort((a, b) => b.score - a.score);
  if (!ranked.length) return [];
  const floor = Math.max(2, ranked[0].score * 0.42);
  return ranked.filter(item => item.score >= floor);
}
function recommendSkill(question: string, skills: Skill[]): Skill | undefined {
  return scoreSkillMatches(question, skills)[0]?.skill;
}

/** 布局示意图标：圆角矩形 + 位置条（左/右竖杠，顶部小横杠） */
function posSvg(pos: "left" | "top" | "right"): string {
  const bar =
    pos === "left"
      ? '<line x1="5.4" y1="5.6" x2="5.4" y2="10.4"/>'
      : pos === "right"
      ? '<line x1="10.6" y1="5.6" x2="10.6" y2="10.4"/>'
      : '<line x1="5.4" y1="5.6" x2="10.6" y2="5.6"/>';
  return (
    '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" style="display:block"><rect x="1.8" y="2.6" width="12.4" height="10.8" rx="3.2"/>' +
    bar +
    "</svg>"
  );
}

/* ---------- Markdown 精排渲染 ---------- */
function mdToHtml(src: string): string {
  const lines = String(src || "").replace(/\r\n/g, "\n").split("\n");
  let html = "",
    inUl = false,
    inOl = false,
    inCode = false;
  let codeBuf: string[] = [],
    para: string[] = [];
  const inline = (s: string) =>
    esc(s)
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[^*])\*([^*]+)\*/g, "$1<em>$2</em>");
  const closeLists = () => {
    if (inUl) {
      html += "</ul>";
      inUl = false;
    }
    if (inOl) {
      html += "</ol>";
      inOl = false;
    }
  };
  const flushPara = () => {
    if (para.length) {
      html += "<p>" + inline(para.join(" ")) + "</p>";
      para = [];
    }
  };
  for (const raw of lines) {
    const line = raw.trimEnd();
    if (line.trim().startsWith("```")) {
      flushPara();
      closeLists();
      if (!inCode) {
        inCode = true;
        codeBuf = [];
      } else {
        html += "<pre class='md-code'>" + esc(codeBuf.join("\n")) + "</pre>";
        inCode = false;
      }
      continue;
    }
    if (inCode) {
      codeBuf.push(raw);
      continue;
    }
    if (!line.trim()) {
      flushPara();
      closeLists();
      continue;
    }
    const hm = line.match(/^(#{1,6})\s+(.*)/);
    if (hm) {
      flushPara();
      closeLists();
      const lvl = Math.min(hm[1].length + 2, 6);
      html += `<h${lvl}>` + inline(hm[2].replace(/#+\s*$/, "")) + `</h${lvl}>`;
      continue;
    }
    if (/^(-{3,}|\*{3,})$/.test(line.trim())) {
      flushPara();
      closeLists();
      html += "<hr>";
      continue;
    }
    const qm = line.match(/^>\s?(.*)/);
    if (qm) {
      flushPara();
      closeLists();
      html += "<blockquote>" + inline(qm[1]) + "</blockquote>";
      continue;
    }
    const um = line.match(/^[-*•]\s+(.*)/);
    if (um) {
      flushPara();
      if (inOl) {
        html += "</ol>";
        inOl = false;
      }
      if (!inUl) {
        html += "<ul>";
        inUl = true;
      }
      html += "<li>" + inline(um[1]) + "</li>";
      continue;
    }
    const om = line.match(/^(\d+)[.、)）]\s+(.*)/);
    if (om) {
      flushPara();
      if (inUl) {
        html += "</ul>";
        inUl = false;
      }
      if (!inOl) {
        html += "<ol>";
        inOl = true;
      }
      html += "<li>" + inline(om[2]) + "</li>";
      continue;
    }
    para.push(line.trim());
  }
  flushPara();
  closeLists();
  if (inCode) html += "<pre class='md-code'>" + esc(codeBuf.join("\n")) + "</pre>";
  return html;
}

function shuffleArray<T>(a: T[]): T[] {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ==================== 首页示例问题：按藏书生成 + 按搜索框宽度自适应 ==================== */

let _homeChipFit: { onWin: () => void; ro: ResizeObserver | null } | null = null;

/* 解绑上一次的自适应（每次 render 前调用，避免监听器在页面间堆积） */
function homeChipsDetach(): void {
  if (!_homeChipFit) return;
  try {
    if (_homeChipFit.ro) _homeChipFit.ro.disconnect();
  } catch (e) {
    /* ignore */
  }
  if (_homeChipFit.onWin) window.removeEventListener("resize", _homeChipFit.onWin);
  _homeChipFit = null;
}

/* chips：容器；pool：已打乱的候选问题；refEl：搜索框（宽度基准）；limit：最多显示几个 */
function homeChipsSetup(chips: HTMLElement, pool: string[], refEl: HTMLElement | null, limit?: number): void {
  const GAP = 8; // 与 .sb-home-chips 的 gap 保持一致
  const MAX = limit || 6;
  let lastW = -1;
  let tries = 0;
  let raf = 0;

  const build = (): void => {
    const w = Math.round(refEl ? refEl.getBoundingClientRect().width : 0);
    if (w < 40) {
      // 还没来得及布局，稍后重试
      if (tries++ < 6) window.setTimeout(build, 60);
      return;
    }
    if (w === lastW) return;
    lastW = w;
    chips.empty();
    let used = 0;
    let n = 0;
    const isPhone = document.body.classList.contains("sb-phone-mode");
    const targetMax = isPhone ? Math.min(3, pool.length) : MAX;
    for (let i = 0; i < pool.length && n < targetMax; i++) {
      const q = pool[i];
      const c = h("button", "sb-home-chip", q) as HTMLButtonElement;
      c.type = "button";
      c.onclick = () => {
        const input = refEl ? (refEl.querySelector(".sb-skillsearch-in") as HTMLInputElement | null) : null;
        if (input) {
          input.value = q;
          input.dispatchEvent(new Event("input", { bubbles: true }));
          input.focus();
        }
      };
      chips.appendChild(c);
      if (!isPhone) {
        const cw = Math.ceil(c.getBoundingClientRect().width);
        // 第一个无论如何保留；之后的放不下就跳过，换更短的候选
        if (n > 0 && used + GAP + cw > w) {
          chips.removeChild(c);
          continue;
        }
        used += (n ? GAP : 0) + cw;
      }
      n++;
    }
  };

  const schedule = (): void => {
    if (raf) window.cancelAnimationFrame(raf);
    raf = window.requestAnimationFrame(build);
  };
  schedule();

  const ctl: { onWin: () => void; ro: ResizeObserver | null } = { onWin: schedule, ro: null };
  if (typeof ResizeObserver !== "undefined" && refEl) {
    try {
      ctl.ro = new ResizeObserver(schedule);
      ctl.ro.observe(refEl);
    } catch (e) {
      /* ignore */
    }
  }
  window.addEventListener("resize", schedule);
  _homeChipFit = ctl;
}

function actKey(bookId: string, chIdx: number): string {
  return `sb-acts:${bookId}:${chIdx}`;
}
function getActs(bookId: string, chIdx: number): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(actKey(bookId, chIdx)) || "[]"));
  } catch (e) {
    return new Set();
  }
}

/* ---------- 搜索面板关闭句柄（防止 render 累积监听） ---------- */
let _sbSearchClose: ((ev: MouseEvent) => void) | null = null;

const LIBRARY_WALLPAPERS = [
  ["dawn", "晨光"],
  ["paper", "古卷"],
  ["woven", "琥珀"],
  ["botanical", "暖茶"],
  ["linen", "月白"]
] as const;
type LibraryWallpaper = typeof LIBRARY_WALLPAPERS[number][0] | "none";
const LIBRARY_WALLPAPER_KEY = "sb-library-wallpaper-v1";

function libraryWallpaper(): LibraryWallpaper {
  const value = localStorage.getItem(LIBRARY_WALLPAPER_KEY);
  if (value === null) return "dawn";
  if (value === "none") return "none";
  return LIBRARY_WALLPAPERS.some(([kind]) => kind === value) ? value as LibraryWallpaper : "none";
}

function applyLibraryWallpaper(root: HTMLElement): void {
  const kind = libraryWallpaper();
  if (kind === "none") {
    root.removeAttribute("data-library-wallpaper");
    root.style.removeProperty("--sb-library-wallpaper");
    document.body.removeAttribute("data-zhiku-wallpaper");
  } else {
    root.setAttribute("data-library-wallpaper", kind);
    root.style.setProperty("--sb-library-wallpaper", wallpaper(kind, ""));
    document.body.setAttribute("data-zhiku-wallpaper", kind);
  }
}

function applyFixedLibraryLook(root: HTMLElement): void {
  applyTheme(root, "paper");
  for (const name of ["--sb-wallpaper-active", "--sb-wallpaper-cover", "--sb-wallpaper-opacity", "--sb-appearance-card-opacity", "--sb-appearance-card-blur"]) {
    root.style.removeProperty(name);
  }
  root.removeAttribute("data-home-wallpaper");
  root.removeAttribute("data-shelf-wallpaper");
  applyLibraryWallpaper(root);
}

export class SecondBrainView extends ItemView {
  private embeddedInWorkbench = false;
  private embeddedModeChanged: ((mode: "home" | "shelf" | "notes" | "roundtable" | "memory") => void) | null = null;
  private hasLoadedOnce = false;
  private skillChats: Record<string, Array<{ role: "user" | "assistant"; text: string }>> = {};
  private selectedSkillId: string | null = null;

  mountEmbedded(host: HTMLElement, onModeChanged?: (mode: "home" | "shelf" | "notes" | "roundtable" | "memory") => void): void {
    this.embeddedInWorkbench = true;
    this.containerEl = host;
    this.contentEl = host;
    this.embeddedModeChanged = onModeChanged || null;
    host.addEventListener("click", (event) => event.stopPropagation());
  }

  private notesLibState: NotesLibraryUIState = createDefaultNotesLibraryState();
  private notesLibCache: VaultNotesIndex | null = null;
  private _pendingOpenBook: { bookId: string; chapterIndex?: number; preferTab?: "read" | "overview" | "chapters"; jumpQuote?: string } | null = null;

  openBookEmbedded(bookId: string, chapterIndex?: number, preferTab?: "read" | "overview" | "chapters", jumpQuote?: string): void {
    if (!bookId) return;
    const matched = this.books.find((b) => b.id === bookId);
    if (!matched) {
      this._pendingOpenBook = { bookId, chapterIndex, preferTab, jumpQuote };
      return;
    }
    this._pendingOpenBook = null;
    this.mode = "book";
    this.currentBookId = matched.id;
    const ch = typeof chapterIndex === "number" && chapterIndex >= 0 ? Math.min(chapterIndex, Math.max(0, matched.chapters.length - 1)) : 0;
    this.chapterIndex = ch;
    this.conceptIndex = 0;
    if (preferTab === "chapters") {
      this.detailTab = "chapters";
    } else if (preferTab === "overview") {
      this.detailTab = "overview";
    } else {
      this.detailTab = this.hasBookText(matched.id) ? "read" : (jumpQuote || (typeof chapterIndex === "number" && chapterIndex > 0) ? "chapters" : "overview");
    }
    if (jumpQuote && this.detailTab === "read") {
      this.readJumpCi = ch;
      this.readJumpExact = jumpQuote;
    }
    this.render();
  }

  private recordRecentRead(bookId: string, ch: number): void {
    const ts = Date.now();
    try {
      localStorage.setItem("sb-last-read", JSON.stringify({ bid: bookId, ch, ts }));
    } catch (_) {}
    try {
      const raw = JSON.parse(localStorage.getItem("sb-recent-reads") || "[]");
      const list: Array<{ bid: string; ch: number; ts: number }> = Array.isArray(raw) ? raw : [];
      const filtered = list.filter((item) => item && item.bid !== bookId);
      filtered.unshift({ bid: bookId, ch, ts });
      localStorage.setItem("sb-recent-reads", JSON.stringify(filtered.slice(0, 12)));
    } catch (_) {}
    try {
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("riyue-zhiku-reading-updated", { detail: { bookId, ch, ts } }));
      }
    } catch (_) {}
  }

  navigateEmbedded(mode: string, resetHome = false): void {
    if (!(["home", "shelf", "notes", "roundtable", "memory"] as string[]).includes(mode)) return;
    if (!NOTES_LIBRARY_ENABLED && mode === "notes") return;
    if (mode === "home" && resetHome) { this.showHomeLanding(); return; }
    if (mode === "notes" && this.mode === "notes" && this.notesLibState.activeNotePath) {
      this.notesLibState.activeNotePath = null;
      this.render();
      return;
    }
    if (this.mode === mode && this.contentEl.childElementCount) return;
    if (mode === "notes") {
      this.notesLibCache = null;
    }
    this.mode = mode as Mode;
    this.render();
  }
  private showHomeLanding(): void {
    if (this.mode === "home" && !this._homeSearchState && !this._pendingHomeMemory && this.contentEl.childElementCount > 0) {
      return;
    }
    this._homeSearchState = null;
    this._pendingHomeMemory = null;
    this.mode = "home";
    this.render();
  }
  private coverSrcCache = new Map<string, string>();
  private applyBookCover(element: HTMLElement, book: Book): void {
    const title = book.title.replace(/[\s，,：:·《》]/g, "");
    const file = BOOK_COVER_FILES.find(([name]) => title.startsWith(name))?.[1];
    let src = this.coverSrcCache.get(book.id) || "";
    if (!src) {
      if (book.coverUrl) {
        src = book.coverUrl.startsWith("http") || book.coverUrl.startsWith("data:")
          ? book.coverUrl
          : this.app.vault.adapter.getResourcePath(book.coverUrl);
      } else if (file === "how-to-read-a-book.jpg") {
        src = DEFAULT_HOW_TO_READ_COVER_DATA_URI;
      }
      if (src) this.coverSrcCache.set(book.id, src);
    }
    if (!src) {
      const adapter = this.app.vault.adapter;
      (async () => {
        const candidates: string[] = [];
        if (book.source?.id) {
          const prefix = `b${String(book.source.id).slice(0, 16)}`;
          for (const ext of ["jpg", "png", "webp"]) candidates.push(`${DATA_DIR}/covers/${prefix}.${ext}`);
        }
        for (const ext of ["jpg", "png", "webp"]) candidates.push(`${DATA_DIR}/covers/${book.id}.${ext}`);
        for (const customCoverPath of candidates) {
          if (await adapter.exists(customCoverPath)) {
            const resolved = adapter.getResourcePath(customCoverPath);
            this.coverSrcCache.set(book.id, resolved);
            if (!element.querySelector(".sb-cover-image")) {
              const img = document.createElement("img");
              img.className = "sb-cover-image";
              img.alt = `《${book.title}》封面`;
              img.decoding = "sync";
              element.classList.add("has-book-image");
              img.onerror = () => { element.classList.remove("has-book-image"); img.remove(); };
              img.src = resolved;
              element.appendChild(img);
            }
            return;
          }
        }
      })().catch(() => {});
      return;
    }
    const image = document.createElement("img");
    image.className = "sb-cover-image";
    image.alt = `《${book.title}》封面`;
    image.decoding = "sync";
    element.classList.add("has-book-image");
    image.onerror = () => { element.classList.remove("has-book-image"); image.remove(); };
    image.src = src;
    element.appendChild(image);
  }

  private async findPendingCoverSrc(p: PendingDissection): Promise<string | null> {
    const adapter = this.app.vault.adapter;
    // 1. 扫描阶段自动提取并保存的真实封面 (b{sourceId前16位})
    const shortPrefix = `b${p.sourceId.slice(0, 16)}`;
    for (const ext of ["jpg", "png", "webp"]) {
      const path = `${DATA_DIR}/covers/${shortPrefix}.${ext}`;
      if (await adapter.exists(path)) {
        return adapter.getResourcePath(path);
      }
    }
    // 2. 预置素材库对应封面
    const title = p.title.replace(/[\s，,：:·《》]/g, "");
    const preset = BOOK_COVER_FILES.find(([name]) => title.startsWith(name))?.[1];
    if (preset === "how-to-read-a-book.jpg") {
      return DEFAULT_HOW_TO_READ_COVER_DATA_URI;
    }
    if (preset) {
      const path = `${this.app.vault.configDir}/plugins/${this.plugin.manifest.id}/assets/covers/${preset}`;
      return adapter.getResourcePath(path);
    }
    // 3. pending 数据中记录的 coverUrl
    if (p.coverUrl) {
      if (p.coverUrl.startsWith("http") || p.coverUrl.startsWith("data:")) return p.coverUrl;
      if (await adapter.exists(p.coverUrl)) return adapter.getResourcePath(p.coverUrl);
    }
    // 4. 匹配已有书架上的同名书籍封面
    const matchBook = this.books.find((b) => b.title === p.title || b.title.replace(/[\s，,：:·《》]/g, "") === title);
    if (matchBook) {
      if (matchBook.coverUrl) {
        if (matchBook.coverUrl.startsWith("http") || matchBook.coverUrl.startsWith("data:")) return matchBook.coverUrl;
        if (await adapter.exists(matchBook.coverUrl)) return adapter.getResourcePath(matchBook.coverUrl);
      }
      for (const ext of ["jpg", "png", "webp"]) {
        const path = `${DATA_DIR}/covers/${matchBook.id}.${ext}`;
        if (await adapter.exists(path)) return adapter.getResourcePath(path);
      }
    }
    // 5. 以完整 sourceId 命名的封面
    for (const ext of ["jpg", "png", "webp"]) {
      const path = `${DATA_DIR}/covers/${p.sourceId}.${ext}`;
      if (await adapter.exists(path)) {
        return adapter.getResourcePath(path);
      }
    }
    return null;
  }
  plugin: SecondBrainPlugin;
  dataIssue = "";
  books: Book[] = [];
  pendingDissections: PendingDissection[] = [];
  skills: Skill[] = [];
  learning: LearningRecords = {};
  mode: Mode = "home";
  currentBookId: string | null = null;
  chapterIndex = 0;
  conceptIndex = 0;
  detailTab: DetailTab = "overview";
  bookDirHidden = false;
  bookNavCollapsed = false;
  bookImmersive = false;
  bookSkillsExpanded = false;
  private _selectBookSkill: ((id: string) => void) | null = null;
  private bookImmersiveSnapshot: { navCollapsed: boolean; dirHidden: boolean } | null = null;
  bookChats: Record<string, BookChatState> = {};
  currentSkillId: string | null = null;
  picked = new Set<string>();
  shelfView: "grid" | "list";
  skillsView: "grid" | "list";
  peopleView: "grid" | "list";
  ideasView: "grid" | "list";
  sidePos: "left" | "top" | "right";
  skillFilter = "全部方法";
  skillShowAll = false;
  skillBrowseOpen = true;
  skillSearchQuery = "";
  skillQuestion = "";
  sessions: SessionRecord[] = []; // 智囊团分析 / 会客厅讨论记录（sessions.json）
  private thinkerSessionWriteUntil = 0;
  avatars: Record<string, string> = {};
  thinkerSessionId = localStorage.getItem("sb-thinker-active") || "";
  thinkerWebEnabled = localStorage.getItem("sb-thinker-web-enabled") === "true";
  skillWebEnabled = localStorage.getItem("sb-skill-web-enabled") === "true";
  roundQuestion = "";
  // 「你的问题」：只在从首页点进某个知识点时带上，翻到别的概念就收起（与网页端一致）
  studyQuestion = "";
  studyQuestionAt = "";
  roundTab: "consult" | "meeting" = localStorage.getItem("sb-round-tab") === "meeting" ? "meeting" : "consult";
  peopleExtra: PersonExtra[] = []; // 运行时创建的作者顾问（people.json）
  // 原书阅读（reading.json + read/<bid>/*.json）
  reading: { v?: number; progress: Record<string, { ci: number; pos: number; ts?: number }>; marks: Array<{ id: string; bookId: string; ci: number; quote: string; note?: string; excerpt?: boolean; excerptTs?:number; noteTs?:number; ts?: number; origin?: "learning"; pi?: number; paraIdx?: number; paraOffset?: number }>; bookmarks: Array<{ id: string; bookId: string; ci: number; pos: number; ts: number }> } = { progress: {}, marks: [], bookmarks: [] };
  study: { v?: number; marks: Array<{ id: string; bookId: string; ci: number; quote: string; note?: string; excerpt?: boolean; excerptTs?: number; noteTs?: number; ts?: number; origin?: "learning"; pi?: number }>; bookmarks: Array<{ id: string; bookId: string; ci: number; pi: number; ts: number }> } = { v: 1, marks: [], bookmarks: [] };
  readManifest: Record<string, { title: string; chapters: number; located: number; chars: number }> | null = null;
  readCi = 0;
  readText: { ci: number; t: string; text: string; blocks: RBlock[] | null } | null = null;
  readJumpCi: number | null = null;
  readJumpKw: string | null = null;   // 跳原文时定位高亮的知识点关键词（消费一次）
  readJumpExact: string | null = null; // 从「摘录」跳原文时按原文精确片段定位
  rdJumping = false;                   // 本次原文渲染是否来自「跳原文」（跳过进度恢复）
  private _rdScrollTimer: ReturnType<typeof setTimeout> | null = null;
  private _refreshSeq = 0;
  private _lastRefreshFingerprint = "";
  private _mobileHudInst: any = null;
  private _syncMobileReadHud: (() => void) | null = null;
  graphMemory: Record<string, { activeViewId?: string; activeCi?: number; selectedEntity?: any }> = {};
  private _navHistory: Array<{
    mode: Mode;
    currentBookId: string | null;
    chapterIndex: number;
    conceptIndex: number;
    detailTab: DetailTab;
    currentSkillId: string | null;
    readCi: number;
  }> = [];
  private _navForwardHistory: Array<{
    mode: Mode;
    currentBookId: string | null;
    chapterIndex: number;
    conceptIndex: number;
    detailTab: DetailTab;
    currentSkillId: string | null;
    readCi: number;
  }> = [];
  private _isNavigating = false;
  private _isHovered = false;
  private _homeSearchState: {
    panel: HTMLElement;
    conversation: Array<{ question: string; context: string; answer: string; result: HTMLElement; localReady: boolean; sufficient: boolean; webRequested: boolean; webAllowed: boolean }>;
    inputValue: string;
    thread: HTMLElement;
    followup: HTMLElement;
    followInput: HTMLInputElement;
    activeResult: HTMLElement;
    dialogueState: ReturnType<typeof createState>;
  } | null = null;
  private _pendingHomeMemory: ChatMemoryItem | null = null;
  private _lastRenderedState: {
    mode: Mode;
    currentBookId: string | null;
    chapterIndex: number;
    conceptIndex: number;
    detailTab: DetailTab;
    currentSkillId: string | null;
    readCi: number;
  } | null = null;

  navigateBack(): boolean {
    if (!this._navHistory.length) {
      if (this.mode === "book") {
        this.mode = this._homeSearchState ? "home" : "shelf";
        this.render();
        return true;
      }
      return false;
    }
    const current = {
      mode: this.mode,
      currentBookId: this.currentBookId,
      chapterIndex: this.chapterIndex,
      conceptIndex: this.conceptIndex,
      detailTab: this.detailTab,
      currentSkillId: this.currentSkillId,
      readCi: this.readCi,
    };
    this._navForwardHistory.push(current);
    const prev = this._navHistory.pop()!;
    this._isNavigating = true;
    try {
      this.mode = prev.mode;
      this.currentBookId = prev.currentBookId;
      this.chapterIndex = prev.chapterIndex;
      this.conceptIndex = prev.conceptIndex;
      this.detailTab = prev.detailTab;
      this.currentSkillId = prev.currentSkillId;
      this.readCi = prev.readCi;
      this._lastRenderedState = { ...prev };
      this.render();
    } finally {
      this._isNavigating = false;
    }
    return true;
  }

  navigateForward(): boolean {
    if (!this._navForwardHistory.length) return false;
    const current = {
      mode: this.mode,
      currentBookId: this.currentBookId,
      chapterIndex: this.chapterIndex,
      conceptIndex: this.conceptIndex,
      detailTab: this.detailTab,
      currentSkillId: this.currentSkillId,
      readCi: this.readCi,
    };
    this._navHistory.push(current);
    const next = this._navForwardHistory.pop()!;
    this._isNavigating = true;
    try {
      this.mode = next.mode;
      this.currentBookId = next.currentBookId;
      this.chapterIndex = next.chapterIndex;
      this.conceptIndex = next.conceptIndex;
      this.detailTab = next.detailTab;
      this.currentSkillId = next.currentSkillId;
      this.readCi = next.readCi;
      this._lastRenderedState = { ...next };
      this.render();
    } finally {
      this._isNavigating = false;
    }
    return true;
  }

  constructor(leaf: WorkspaceLeaf, plugin: SecondBrainPlugin) {
    super(leaf);
    this.plugin = plugin;
    this.shelfView = (localStorage.getItem("sb-shelf-view") as "grid" | "list") || "grid";
    this.skillsView = (localStorage.getItem("sb-skills-view") as "grid" | "list") || "grid";
    this.sidePos = (localStorage.getItem("sb-sidebar-pos") as "left" | "top" | "right") || "left";
    this.peopleView = (localStorage.getItem("sb-people-view") as "grid" | "list") || "grid";
    this.ideasView = (localStorage.getItem("sb-ideas-view") as "grid" | "list") || "grid";
  }

  getViewType(): string {
    return VIEW_TYPE_ZHIKU;
  }
  getDisplayText(): string {
    return "智库";
  }
  getIcon(): string {
    return "library";
  }

  async onOpen(): Promise<void> {
    let resizeRaf = 0;
    const layoutObserver = new ResizeObserver(([entry]) => {
      const w = entry.contentRect.width;
      if (w <= 0) return;
      const isCompact = this.contentEl.classList.contains("compact");
      const nextCompact = isCompact ? w < 780 : w < 740;
      if (nextCompact === isCompact) return;
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        resizeRaf = 0;
        if (this.contentEl.classList.contains("compact") !== nextCompact) {
          this.contentEl.toggleClass("compact", nextCompact);
        }
      });
    });
    layoutObserver.observe(this.contentEl);
    this.register(() => layoutObserver.disconnect());
    // 统一弹窗交互规则（与星流工作台一致）：点遮罩空白只关弹窗，
    // 这一下不能穿到底层条目去（否则会顺手选中/打开另一本书）。
    installModalClickGuard();
    this.registerDomEvent(document, "pointerdown", (e: PointerEvent) => {
      const t = e.target as Element | null;
      if (!t || typeof t.closest !== "function") return;
      const layer = t.closest(".sb-modal-overlay, .sb-reader-lightbox, .sb-book-backdrop");
      if (layer && layer === t) armModalCloseClickSwallow();
    }, { capture: true });
    this.registerDomEvent(document, "keydown", (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        if (this.mode !== "home") return;
        if (this.embeddedInWorkbench && (!this.contentEl.isConnected || !this.contentEl.contains(e.target as Node))) return;
        e.preventDefault();
        this.openSearch();
      }
    });
    this.contentEl.addEventListener("pointerenter", () => { this._isHovered = true; });
    this.contentEl.addEventListener("pointerleave", () => { this._isHovered = false; });

    let lastNavTime = 0;
    const handleMouseNav = (e: MouseEvent) => {
      // 鼠标后退键 (button === 3) 与前进键 (button === 4)
      if (e.button !== 3 && e.button !== 4) return;
      const isZhikuActive = this.contentEl.isConnected && (this._isHovered ||
        (e.target instanceof Node && this.contentEl.contains(e.target)) ||
        (!this.embeddedInWorkbench && this.app.workspace.getActiveViewOfType(SecondBrainView) === this));
      if (!isZhikuActive) return;
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      const now = Date.now();
      if (now - lastNavTime < 260) return;
      lastNavTime = now;
      if (e.button === 3) this.navigateBack();
      else if (e.button === 4) this.navigateForward();
    };

    // 捕获阶段监听多种鼠标与指针事件，解决不同鼠标驱动/系统在 Electron 下事件派发时机不同的问题
    const navEvents: Array<keyof WindowEventMap> = ["pointerdown", "mousedown", "mouseup", "auxclick"];
    for (const evt of navEvents) {
      this.registerDomEvent(window, evt, handleMouseNav as any, { capture: true });
    }

    // 同时监听 macOS/Windows 鼠标侧键常映射的键盘前进后退快捷键（Cmd+[ / Alt+Left）
    this.registerDomEvent(window, "keydown", (e: KeyboardEvent) => {
      const isBack = (e.metaKey && (e.key === "[" || e.key === "ArrowLeft")) || (e.altKey && e.key === "ArrowLeft");
      const isForward = (e.metaKey && (e.key === "]" || e.key === "ArrowRight")) || (e.altKey && e.key === "ArrowRight");
      if (!isBack && !isForward) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") return; // 输入框内左右光标移动不拦截
      }
      const isZhikuActive = this.contentEl.isConnected && (this._isHovered ||
        (target && this.contentEl.contains(target)) ||
        (!this.embeddedInWorkbench && this.app.workspace.getActiveViewOfType(SecondBrainView) === this));
      if (!isZhikuActive) return;
      e.preventDefault();
      e.stopPropagation();
      if (isBack) this.navigateBack();
      else if (isForward) this.navigateForward();
    }, { capture: true });
    let refreshDebounceTimer: any = null;
    const scheduleRefresh = () => {
      if (refreshDebounceTimer) clearTimeout(refreshDebounceTimer);
      refreshDebounceTimer = setTimeout(() => {
        void this.refresh();
      }, 300);
    };

    const isIgnoredZhikuFile = (path: string) => {
      if (!path) return true;
      if (path === "智库/workbench-state.json" || /^智库\/workbench-state(?:\s+\d+|\s*\([^)]+\))?\.json$/i.test(path)) return true;
      if (path === "智库/reading.json" || path === "智库/study.json") return true;
      if (path.startsWith("智库/read/")) return true;
      if (path.startsWith("智库/.dissect-cache/")) return true;
      if (path === "智库/sessions.json" && Date.now() < this.thinkerSessionWriteUntil) return true;
      return false;
    };

    this.registerEvent(this.app.vault.on("modify", async (file) => {
      if (isIgnoredZhikuFile(file.path)) return;
      if (file.path.startsWith("智库/") && file.path.endsWith(".json")) {
        if (file.path === "智库/learning.json") {
          this.learning = await loadLearning(this.app);
          if (this.mode === "book" && this.detailTab === "chapters" &&
              !(document.activeElement as HTMLElement)?.closest?.(".sb-reading-note")) {
            this.render();
          }
          return;
        }
        scheduleRefresh();
        return;
      }
    }));
    const reloadData = (file: { path: string }) => {
      if (isIgnoredZhikuFile(file.path)) return;
      if (file.path === "智库" || (file.path.startsWith("智库/") && file.path.endsWith(".json"))) {
        scheduleRefresh();
      }
    };
    this.registerEvent(this.app.vault.on("create", reloadData));
    this.registerEvent(this.app.vault.on("delete", reloadData));
    this.registerDomEvent(window, "riyue-zhiku-external-sync" as any, () => {
      scheduleRefresh();
    });
    this.showOpeningState();
    void this.refresh();
  }

  private showOpeningState(): void {
    const el = this.contentEl;
    el.empty();
    el.addClass("sb-root");
    applyFixedLibraryLook(el);
    const opening = h("div", "sb-opening");
    opening.appendChild(h("span", "sb-opening-name", "智库"));
    opening.appendChild(h("span", "sb-opening-status", "正在打开藏书…"));
    el.appendChild(opening);
  }

  async refresh(): Promise<void> {
    const seq = ++this._refreshSeq;
    const wasLoadedOnce = this.hasLoadedOnce;
    try {
      const booksPromise = loadBooks(this.app);
      const [issue, books, skills, learning, people, sessions, avatars, pending, policy, rawReading, rawStudy, readManifest] = await Promise.all([
        dataProblem(this.app), booksPromise, loadSkills(this.app), loadLearning(this.app),
        loadPeople(this.app), loadSessions(this.app), loadAvatars(this.app),
        booksPromise.then((loadedBooks) => loadPendingDissections(this.app, loadedBooks)),
        loadAiPolicy(this.app).catch(() => null),
        loadReading(this.app), loadStudy(this.app), this.loadReadManifest(),
      ]);
      if (seq !== this._refreshSeq) return;
      this.dataIssue = issue;
      this.hasLoadedOnce = true;
      if (!this.dataIssue) {
        this.books = books;
        // 严格保证技能必须完全拆解自藏书：若书籍不存在或书籍未拆解方法，绝不凭空展示孤立/虚构技能
        const validBookMap = new Map<string, Book>();
        books.forEach((b) => {
          validBookMap.set(b.id, b);
          validBookMap.set(b.title.trim(), b);
          const st = b.title.split(/[：:(（]/)[0].trim();
          if (st) validBookMap.set(st, b);
        });

        this.skills = (skills || []).filter((sk) => {
          const matchedBook = (sk.src?.bookId && validBookMap.get(sk.src.bookId)) ||
            (sk.src?.book && validBookMap.get(sk.src.book.trim())) ||
            books.find((b) => sk.from && (sk.from.includes(`《${b.title}》`) || sk.from.includes(`《${b.title.split(/[：:(（]/)[0]}》`)));
          if (!matchedBook) return false;
          if (!matchedBook.methods || matchedBook.methods.length === 0) return false;
          return matchedBook.methods.some((m) => m.name.trim() === sk.name.trim());
        });

        // 补齐藏书中已拆解但未进入当前 skills 数组的方法，确保每项方法均能落地实战
        books.forEach((b) => {
          if (!Array.isArray(b.methods) || b.methods.length === 0) return;
          const voice = String(
            (b.persona && b.persona.voice) || (b.author || "").split(/[/・、,，]/)[0].trim() || "本书作者"
          ).slice(0, 20);
          b.methods.forEach((m, idx) => {
            if (!m || !m.name) return;
            const exists = this.skills.some((s) => s.name.trim() === m.name.trim() && (s.src?.bookId === b.id || s.src?.book === b.title));
            if (!exists) {
              const when = m.scene && m.scene.length ? m.scene : ["面对相关现实问题需要方法指导时"];
              const steps = m.steps && m.steps.length ? m.steps : ["明确当前核心问题", "按照书中方法逐步推演", "制定可落地的下一步行动"];
              const boundary = m.boundary ? [m.boundary] : ["请结合具体现实情境灵活运用，避免机械套用"];
              this.skills.push({
                id: `sk_gen_${b.id}_${idx + 1}`,
                icon: "✦",
                name: m.name.trim(),
                from: `《${b.title}》· ${voice}`,
                desc: `适用于：${when.slice(0, 2).join("；")}`.slice(0, 90),
                when,
                steps,
                criteria: ["按步骤完成梳理与推演", "得出清晰可执行的行动方案"],
                boundary,
                input: { label: "你的具体情况", ph: `说说你想用「${m.name}」解决的具体问题或处境…` },
                prompt: `你是《${b.title}》作者 ${voice} 风格的思考者。请依据书中「${m.name}」的方法帮用户分析他的问题。按这些步骤引导：${steps.join("；")}。先点破问题的关键，再一步步给出具体、可执行的建议，最后指出适用的边界（${boundary[0]}）。用中文回答，口语化，可用 Markdown 排版。`,
                category: "书里方法",
                trigger: when[0] || m.name,
                persona: { emoji: "✦", voice, line: (b.overview?.insight || "").replace(/\*\*|__/g, "").slice(0, 30) },
                src: {
                  bookId: b.id,
                  book: b.title,
                  addedAt: new Date().toISOString().slice(0, 10),
                  status: "verified"
                }
              });
            }
          });
        });

        this.learning = learning;
        this.peopleExtra = people;
        this.sessions = sessions;
        this.avatars = avatars;
        // 若当前内存中有正在后台运行或暂停的拆解任务，优先置顶合并到 pendingDissections
        const active = this.plugin?.activeDissectWidget;
        if (active && !active.isFinished && active.stage === "dissect") {
          {
            const existingIdx = pending.findIndex((x) => x.sourceId === active.sourceId || x.title === active.bookTitle);
            const activeItem: PendingDissection = {
              sourceId: active.sourceId || (existingIdx >= 0 ? pending[existingIdx].sourceId : "active"),
              title: active.bookTitle,
              author: existingIdx >= 0 ? pending[existingIdx].author : "",
              completedChapters: active.currentChapterIndex,
              totalChapters: active.totalChapters,
              updatedAt: new Date().toISOString(),
              error: active.isError ? active.errorMessage : undefined,
              failedChapterIndex: existingIdx >= 0 ? pending[existingIdx].failedChapterIndex : undefined,
            };
            if (existingIdx >= 0) {
              pending.splice(existingIdx, 1);
            }
            pending.unshift(activeItem);
          }
        }
        this.pendingDissections = pending;
        // AI 策略（ai-policy.json）+ 知识索引（KB）
        AI_POLICY = policy;
        KB.build(this.books);
        // 原书阅读数据：reading.json + read/manifest.json（可用性判断）
        const readingData = rawReading as { progress?: Record<string, { ci: number; pos: number }>; marks?: Array<{ id: string; bookId: string; ci: number; quote: string; note?: string; excerpt?: boolean; excerptTs?:number; noteTs?:number; ts?: number; origin?: "learning"; pi?: number }>; bookmarks?: Array<{ id: string; bookId: string; ci: number; pos: number; ts: number }> } | null;
        this.reading = {
          progress: (readingData && readingData.progress) || {},
          marks: (readingData && Array.isArray(readingData.marks)) ? readingData.marks.filter((mark) => mark.origin !== "learning") : [],
          bookmarks: readingData?.bookmarks || [],
        };
        const legacyLearning = (readingData?.marks || []).filter((mark) => mark.origin === "learning");
        const storedStudyMarks = (rawStudy?.marks || []) as typeof this.study.marks;
        this.study = {
          v: 1,
          marks: [...storedStudyMarks, ...legacyLearning.filter((old) => !storedStudyMarks.some((mark) => mark.id === old.id))],
          bookmarks: Array.isArray(rawStudy?.bookmarks) ? rawStudy.bookmarks as Array<{ id: string; bookId: string; ci: number; pi: number; ts: number }> : [],
        };
        if (legacyLearning.length) {
          // 先持久化到独立文件，成功后再从 reading.json 移除，避免迁移中断导致丢失。
          await saveStudy(this.app, this.study);
          await saveReading(this.app, { ...readingData, v: 1, progress: this.reading.progress, marks: this.reading.marks, bookmarks: this.reading.bookmarks });
        }
        this.readManifest = readManifest;
      }
    } catch (error) {
      if (seq !== this._refreshSeq) return;
      this.dataIssue = error instanceof Error ? error.message : "数据读取失败，请稍后重新读取。";
    }
    if (seq !== this._refreshSeq) return;
    const nextFingerprint = JSON.stringify([
      this.dataIssue,
      this.books.map((b) => [b.id, b.title, b.methods?.length || 0, b.coverUrl || ""]),
      this.skills.length,
      this.learning,
      this.peopleExtra,
      this.sessions.map((s) => [s.id, s.ts || 0, s.date || "", s.messages?.length || 0]),
      this.avatars,
      this.pendingDissections.map((p) => [p.sourceId, p.completedChapters, p.totalChapters, p.updatedAt, p.error || ""]),
      this.reading,
      this.study,
      this.readManifest,
    ]);
    if (wasLoadedOnce && this.contentEl.childElementCount > 0 && nextFingerprint === this._lastRefreshFingerprint) {
      return;
    }
    if (this._pendingOpenBook && this.books.length > 0) {
      const req = this._pendingOpenBook;
      this._pendingOpenBook = null;
      const matched = this.books.find((b) => b.id === req.bookId);
      if (matched) {
        this.mode = "book";
        this.currentBookId = matched.id;
        const ch = typeof req.chapterIndex === "number" && req.chapterIndex >= 0 ? Math.min(req.chapterIndex, Math.max(0, matched.chapters.length - 1)) : 0;
        this.chapterIndex = ch;
        this.conceptIndex = 0;
        if (req.preferTab === "chapters") this.detailTab = "chapters";
        else if (req.preferTab === "overview") this.detailTab = "overview";
        else this.detailTab = this.hasBookText(matched.id) ? "read" : (req.jumpQuote || (typeof req.chapterIndex === "number" && req.chapterIndex > 0) ? "chapters" : "overview");
        if (req.jumpQuote && this.detailTab === "read") {
          this.readJumpCi = ch;
          this.readJumpExact = req.jumpQuote;
        }
      }
    }
    this._lastRefreshFingerprint = nextFingerprint;
    this.render();
  }

  toast(msg: string): void {
    new Notice(msg);
  }

  openAISettings(): void {
    (window as any).__riyueActiveSettingsTab = "ai";
    try {
      window.dispatchEvent(new CustomEvent("riyue-open-internal-settings", { detail: { tab: "ai" } }));
    } catch (e) {
      console.error("打开智库 AI 设置失败", e);
    }
  }

  async promptMissingAIModal(reason = "使用联网补充与深度问答功能需要接入大模型 API。"): Promise<void> {
    const confirmed = await (window as any).showRetroConfirm?.({
      title: "接入大模型 API",
      badge: "智库 AI · 联网增强",
      message: `${reason}\n\n本地书籍拆解与原著检索仍可正常使用；接入 API 后即可解锁联网补充与智能分析。`,
      question: "是否现在前往「设置 · 智库 AI」完成配置？",
      confirmText: "前往设置接入 API →",
      cancelText: "暂不接入",
    });
    if (confirmed) {
      this.openAISettings();
    }
  }

  notifyMissingAI(): void {
    const notice = new Notice("", 7000);
    const el = (notice as any).messageEl || (notice as any).noticeEl;
    if (el) {
      el.empty?.();
      const wrap = document.createElement("div");
      setCssTextSafe(wrap, "display:flex;align-items:center;gap:8px;flex-wrap:wrap;");
      const txt = document.createElement("span");
      txt.textContent = "尚未配置大模型 API";
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = "点击去设置接入 →";
      setCssTextSafe(btn, "padding:3px 10px;border-radius:5px;border:1.2px solid #2a233c;background:#f59e0b;color:#2a233c;font-size:12px;font-weight:700;cursor:pointer;");
      btn.onclick = (ev) => {
        ev.stopPropagation();
        notice.hide();
        this.openAISettings();
      };
      wrap.append(txt, btn);
      el.appendChild(wrap);
    } else {
      new Notice("请先在「设置 · 智库」里完成模型服务配置");
    }
  }

  async callAI(system: string, user: string, maxTokens?: number): Promise<string | null> {
    const s = this.plugin.settings;
    if (!hasAIConfiguration(s)) {
      this.notifyMissingAI();
      return null;
    }
    const messages = [
      { role: "system" as const, content: system },
      { role: "user" as const, content: user },
    ];
    try {
      let t = await chatCompletion(s, messages, { maxTokens: maxTokens || 1500 });
      // 有些模型把预算花在推理上会返回空正文——加倍预算重试一次
      if (t == null || !String(t).trim()) {
        t = await chatCompletion(s, messages, { maxTokens: Math.min(6000, Math.max(2000, (maxTokens || 1500) * 2)) });
      }
      if (t == null || !String(t).trim()) return null;
      return t;
    } catch (e) {
      console.warn("AI 不可用：", (e as Error).message);
      return null;
    }
  }

  async callAIStream(
    system: string,
    user: string,
    onDelta: (fullText: string) => void,
    maxTokens?: number
  ): Promise<string | null> {
    const s = this.plugin.settings;
    if (!hasAIConfiguration(s)) {
      this.notifyMissingAI();
      return null;
    }
    const messages = [
      { role: "system" as const, content: system },
      { role: "user" as const, content: user },
    ];
    try {
      const t = await chatCompletionStream(s, messages, onDelta, { maxTokens: maxTokens || 1500 });
      if (t == null || !String(t).trim()) return null;
      return t;
    } catch (e) {
      console.warn("AI 流式不可用：", (e as Error).message);
      return null;
    }
  }

  /** 后处理专用：JSON 模式优先，后端不支持时退回普通模式；失败抛错（由调用方展示） */
  async callAIJson(system: string, user: string, maxTokens: number): Promise<string> {
    const s = this.plugin.settings;
    if (!hasAIConfiguration(s)) {
      throw new Error("请先在「设置 · 智库」里完成模型服务配置");
    }
    const messages = [
      { role: "system" as const, content: system },
      { role: "user" as const, content: user },
    ];
    try {
      return await chatCompletion(s, messages, { json: true, maxTokens });
    } catch {
      try {
        return await chatCompletion(s, messages, { maxTokens });
      } catch (e2) {
        throw new Error((e2 as Error).message || "AI 调用失败");
      }
    }
  }

  private setViewPref(kind: "shelf" | "skills" | "people" | "ideas", v: "grid" | "list"): void {
    if (kind === "shelf") {
      this.shelfView = v;
      localStorage.setItem("sb-shelf-view", v);
    } else if (kind === "skills") {
      this.skillsView = v;
      localStorage.setItem("sb-skills-view", v);
    } else if (kind === "people") {
      this.peopleView = v;
      localStorage.setItem("sb-people-view", v);
    } else {
      this.ideasView = v;
      localStorage.setItem("sb-ideas-view", v);
    }
    this.render();
  }

  /* ==================== 渲染 ==================== */
  render(): void {
    if (!this._isNavigating) {
      const current = {
        mode: this.mode,
        currentBookId: this.currentBookId,
        chapterIndex: this.chapterIndex,
        conceptIndex: this.conceptIndex,
        detailTab: this.detailTab,
        currentSkillId: this.currentSkillId,
        readCi: this.readCi,
      };
      if (this._lastRenderedState) {
        const last = this._lastRenderedState;
        const changed = last.mode !== current.mode ||
          last.currentBookId !== current.currentBookId ||
          last.detailTab !== current.detailTab ||
          last.chapterIndex !== current.chapterIndex ||
          last.conceptIndex !== current.conceptIndex ||
          last.currentSkillId !== current.currentSkillId ||
          (current.mode === "book" && current.detailTab === "read" && last.readCi !== current.readCi);
        if (changed) {
          this._navHistory.push(last);
          if (this._navHistory.length > 50) this._navHistory.shift();
          this._navForwardHistory = [];
        }
      }
      this._lastRenderedState = { ...current };
    }
    homeChipsDetach(); // 每次重建页面前解绑首页示例问题的自适应监听
    const el = this.contentEl;
    const previousMode = el.getAttribute("data-mode");
    const previousBookId = el.getAttribute("data-book-id") || "";
    const previousDetailTab = el.getAttribute("data-detail-tab") || "";
    const sameView =
      previousMode === this.mode &&
      (this.mode !== "book" ||
        (previousBookId === (this.currentBookId || "") && previousDetailTab === this.detailTab));
    if (this.mode !== "book") {
      this.bookImmersive = false;
      this.bookImmersiveSnapshot = null;
    }
    const previousContent = el.querySelector(".sb-content") as HTMLElement | null;
    const previousContentScroll = sameView ? (previousContent?.scrollTop || 0) : 0;
    const previousNearBottom = sameView && !!previousContent && previousContent.scrollHeight - previousContent.clientHeight - previousContentScroll < 80;
    el.empty();
    el.addClass("sb-root");
    el.toggleClass("sb-book-mode", this.mode === "book");
    el.setAttribute("data-mode", this.mode);
    el.setAttribute("data-book-id", this.mode === "book" ? (this.currentBookId || "") : "");
    el.setAttribute("data-detail-tab", this.mode === "book" ? this.detailTab : "");
    applyFixedLibraryLook(el);
    el.removeClass("topmode");
    el.removeClass("rightmode");
    if (this.sidePos === "top") el.addClass("topmode");
    else if (this.sidePos === "right") el.addClass("rightmode");

    // ---- 侧边栏 ----
    const side = h("div", "sb-side");
    const logo = h("button", "sb-logo") as HTMLButtonElement;
    logo.type = "button";
    logo.setAttribute("aria-label", "回到首页");
    const brandMark = h("span", "sb-brand-mark");
    setSafeHtml(brandMark, '<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M6.5 8.5c3.1-1.6 6.3-1.5 9.5.2v15c-3.2-1.7-6.4-1.8-9.5-.2v-15Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M25.5 8.5c-3.1-1.6-6.3-1.5-9.5.2v15c3.2-1.7 6.4-1.8 9.5-.2v-15Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M16 8.8v14.8M10 12.4c1.4-.3 2.7 0 3.8.7M22 12.4c-1.4-.3-2.7 0-3.8.7" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><path d="m25.5 4 .7 1.7 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7.7-1.7Z" fill="#f0cc88"/></svg>');
    logo.appendChild(brandMark);
    const brandName = h("span", "sb-brand-name", `${this.getNickname()}的智库`);
    brandName.title = brandName.textContent || "";
    logo.appendChild(brandName);
    logo.onclick = () => this.showHomeLanding();
    side.appendChild(logo);

    // 位置切换钮：左栏 · 顶栏 · 右栏 循环（图标指示当前位置）
    const posBtn = h("button", "sb-posBtn") as HTMLButtonElement;
    setSafeHtml(posBtn, posSvg(this.sidePos));
    posBtn.setAttribute("aria-label", "切换导航栏位置");
    posBtn.onclick = () => {
      this.sidePos = this.sidePos === "left" ? "top" : this.sidePos === "top" ? "right" : "left";
      localStorage.setItem("sb-sidebar-pos", this.sidePos);
      this.render();
    };
    side.appendChild(posBtn);

    if (this.mode === "home") {
      const searchBtn = h("button", "sb-side-search") as HTMLButtonElement;
      setSafeHtml(searchBtn, '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.5"/><path d="m16 16 4.5 4.5"/></svg><span style="flex:1">全局搜索</span><kbd style="font-size:10px;background:#fff;border:1px solid var(--sb-line);border-radius:4px;padding:0 5px;box-shadow:0 1px 0 var(--sb-line)">⌘K</kbd>');
      searchBtn.onclick = () => this.openSearch();
      side.appendChild(searchBtn);
    }

    const nav = h("div", "sb-nav");
    const navItems: Array<[Mode, string, string]> = [
      ["home", "首页", '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10.5V19a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1v-8.5"/>'],
      ["shelf", "书架", '<path d="M12 6.5c-2.6-1.5-5.3-1.6-8-.3v12c2.7-1.3 5.4-1.2 8 .3m0-12c2.6-1.5 5.3-1.6 8-.3v12c-2.7-1.3-5.4-1.2-8 .3m0-12v12"/>'],
      ["roundtable", "智囊团", '<circle cx="9" cy="8" r="3"/><path d="M3.5 20v-2a5.5 5.5 0 0 1 11 0v2H3.5ZM16 5.3a3 3 0 0 1 0 5.4M17 14a5 5 0 0 1 3.5 5v1"/>'],
    ];
    navItems.forEach(([m, label, paths]) => {
      const b = h("button");
      if (this.mode === m || (m === "shelf" && this.mode === "book") || (m === "skills" && this.mode === "skill"))
        b.classList.add("active");
      const ic = h("span", "nav-ico");
      setSafeHtml(ic, '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths + '</svg>');
      b.appendChild(ic);
      b.appendChild(h("span", null, label));
      b.onclick = () => {
        if (m === "home") { this.showHomeLanding(); return; }
        this.mode = m;
        this.render();
      };
      nav.appendChild(b);
    });

    const memBtn = h("button") as HTMLButtonElement;
    memBtn.type = "button";
    memBtn.setAttribute("aria-label", "对话记忆");
    memBtn.title = "查看与藏书、智囊团的提问与对话记忆";
    const memIc = h("span", "nav-ico");
    setSafeHtml(memIc, '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 15"/></svg>');
    memBtn.appendChild(memIc);
    memBtn.appendChild(h("span", null, "记忆"));
    if (this.mode === "memory") memBtn.classList.add("active");
    memBtn.onclick = () => { this.mode = "memory"; this.render(); };
    nav.appendChild(memBtn);

    const addBookNav = h("button") as HTMLButtonElement;
    addBookNav.type = "button";
    addBookNav.setAttribute("aria-label", "拆一本书");
    const addBookIcon = h("span", "nav-ico");
    setSafeHtml(addBookIcon, '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5.5C9.5 4 6.4 3.7 3 4.5v14c3.4-.8 6.5-.5 9 1 2.5-1.5 5.6-1.8 9-1v-14c-3.4-.8-6.5-.5-9 1Z"/><path d="M12 5.5v14M16 9v5m-2.5-2.5h5"/></svg>');
    addBookNav.append(addBookIcon, h("span", null, "拆一本书"));
    addBookNav.onclick = () => {
      if (!canUseFreeBookOrDissect(this.books.length)) {
        openProUpgradeModal(`无限导入与 AI 拆书（免费版限免费拆解 ${FREE_DISSECT_LIMIT} 本书）`);
        return;
      }
      this.plugin.pickFileToDissect();
    };
    nav.appendChild(addBookNav);

    side.appendChild(nav);

    side.appendChild(h("div", "sb-spacer"));

    const bottom = h("div", "sb-side-bottom");
    const sync = h("div", "sb-sync");
    sync.appendChild(h("span", "dot"));
    sync.classList.toggle("has-issue", !!this.dataIssue);
    sync.appendChild(h("span", null, this.dataIssue ? "数据需要检查" : "已连接本 vault"));
    bottom.appendChild(sync);
    side.appendChild(bottom);
    if (!this.embeddedInWorkbench) el.appendChild(side);

    // ---- 主区域 ----
    const main = h("div", "sb-main");
    if (this.embeddedInWorkbench && this.mode === "home") {
      const toolbar = h("div", "sb-embedded-toolbar");
      const cycle = h("button", "sb-wallpaper-cycle") as HTMLButtonElement;
      cycle.type = "button";
      const swatch = h("span", "sb-wallpaper-cycle-mark");
      swatch.setAttribute("aria-hidden", "true");
      const name = h("span", "sb-wallpaper-cycle-name");
      cycle.append(swatch, name);
      const updateCycle = (): void => {
        const selected = libraryWallpaper();
        const current = LIBRARY_WALLPAPERS.find(([kind]) => kind === selected);
        name.textContent = current?.[1] ?? "原始";
        setCssPropImportant(cycle, "--sb-cycle-preview", current ? wallpaper(current[0], "") : "none");
        cycle.setAttribute("aria-label", `当前壁纸：${current?.[1] ?? "原始背景"}，点击切换下一种`);
        cycle.title = `当前：${current?.[1] ?? "原始背景"} · 点击切换下一种壁纸`;
      };
      cycle.onclick = () => {
        const current = libraryWallpaper();
        const index = LIBRARY_WALLPAPERS.findIndex(([kind]) => kind === current);
        const next = LIBRARY_WALLPAPERS[index + 1]?.[0];
        if (next) localStorage.setItem(LIBRARY_WALLPAPER_KEY, next);
        else localStorage.setItem(LIBRARY_WALLPAPER_KEY, "none");
        applyLibraryWallpaper(el);
        updateCycle();
      };
      updateCycle();
      toolbar.appendChild(cycle);
      const home = h("button", "sb-module-home sb-home-return", "返回首页") as HTMLButtonElement;
      home.type = "button";
      applyCssProps(home, { "display": (this._homeSearchState?.conversation?.length || this._pendingHomeMemory) ? "" : "none" });
      home.onclick = () => this.showHomeLanding();
      toolbar.appendChild(home);
      const addBook = h("button", "gradient-glow-btn sb-embedded-add-book-btn") as HTMLButtonElement;
      addBook.type = "button";
      addBook.dataset.variant = "secondary";
      addBook.dataset.size = "md";
      addBook.dataset.particle = "off";
      setSafeHtml(addBook, '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5.5C9.5 4 6.4 3.7 3 4.5v14c3.4-.8 6.5-.5 9 1 2.5-1.5 5.6-1.8 9-1v-14c-3.4-.8-6.5-.5-9 1Z"/><path d="M12 5.5v14M16 9v5m-2.5-2.5h5"/></svg><span>拆一本书</span>');
      addBook.onclick = () => {
        if (!canUseFreeBookOrDissect(this.books.length)) {
          openProUpgradeModal(`无限导入与 AI 拆书（免费版限免费拆解 ${FREE_DISSECT_LIMIT} 本书）`);
          return;
        }
        this.plugin.pickFileToDissect();
      };
      toolbar.appendChild(addBook);
      const search = h("button", "gradient-glow-btn sb-embedded-search-btn") as HTMLButtonElement;
      search.type = "button";
      search.dataset.variant = "primary";
      search.dataset.size = "md";
      search.dataset.particle = "auto";
      setSafeHtml(search, '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/></svg><span>全局搜索</span>');
      search.onclick = () => this.openSearch();
      toolbar.appendChild(search);
      main.appendChild(toolbar);
    }
    if (this.mode !== "home" && this.mode !== "book" && this.mode !== "notes") {
      const toolbar = h("nav", "sb-module-toolbar");
      toolbar.setAttribute("aria-label", "智库导航");
      const home = h("button", "sb-module-home", "返回首页") as HTMLButtonElement;
      home.type = "button";
      home.onclick = () => this.showHomeLanding();
      toolbar.appendChild(home);
      const quickNav = h("div", "sb-module-quick-nav");
      ([ ["书架", "shelf"], ["智囊团", "roundtable"], ["记忆", "memory"] ] as Array<[string, string]>).forEach(([label, mode]) => {
        const button = h("button", "sb-module-quick-link" + (this.mode === mode ? " is-current" : ""), label) as HTMLButtonElement;
        button.type = "button";
        button.setAttribute("aria-current", this.mode === mode ? "page" : "false");
        button.onclick = () => { this.mode = mode as any; this.render(); };
        quickNav.appendChild(button);
      });
      toolbar.appendChild(quickNav);
      main.appendChild(toolbar);
    }
    const content = h("div", "sb-content");
    content.classList.add("sb-content-" + this.mode);
    if (this.mode !== "book" && !sameView) content.classList.add("sb-apple-module-in");
    if (this.mode === "book") content.classList.add("sb-content-book");
    if (this.mode === "home") content.classList.add("sb-content-home");
    if (this.mode === "roundtable") content.classList.add("sb-content-thinker");
    if (this.mode === "book" && this.detailTab === "chapters") content.classList.add("sb-content-learning");
    if (this.mode === "book" && this.detailTab === "read") content.classList.add("sb-content-reading");
    if (this.mode === "book" && (this.detailTab === "read" || this.detailTab === "chapters")) content.classList.add("sb-content-book-study");

    if (this.dataIssue) {
      const issue = h("section", "sb-data-issue");
      issue.setAttribute("role", "status");
      issue.appendChild(h("h3", null, "暂时无法读取内容"));
      issue.appendChild(h("p", null, this.dataIssue));
      const retry = h("button", "sb-btn-ghost", "重新读取");
      retry.onclick = () => { void this.refresh(); };
      issue.appendChild(retry);
      content.appendChild(issue);
    }
    if (this.mode === "home") { if (!this.dataIssue) this.renderHome(content); }
    else if (this.mode === "shelf") { if (!this.dataIssue) this.renderShelf(content); }
    else if (this.mode === "notes") {
      if (NOTES_LIBRARY_ENABLED) this.renderNotesLibrary(content);
      else { this.mode = "home"; if (!this.dataIssue) this.renderHome(content); }
    }
    else if (this.mode === "book") {
      if (this.currentBookId) this.recordRecentRead(this.currentBookId, this.chapterIndex);
      this.renderBook(content);
    }
    else if (this.mode === "skills") this.renderSkills(content);
    else if (this.mode === "skill") this.renderSkillDetail(content);
    else if (this.mode === "memory") this.renderChatMemoryPage(content);
    else this.renderRoundtable(content);

    main.appendChild(content);
    el.appendChild(main);
    if (this.embeddedInWorkbench && (this.mode === "home" || this.mode === "shelf" || this.mode === "notes" || this.mode === "roundtable" || this.mode === "memory")) {
      this.embeddedModeChanged?.(this.mode);
    }
    // 书灵伴读暂不展示；保留实现与已有对话数据，待明确要求恢复。
    requestAnimationFrame(() => {
      const current = el.querySelector(".sb-content") as HTMLElement | null;
      if (current) current.scrollTop = sameView ? previousContentScroll : 0;
    });
    if (this.mode === "home" && this._homeSearchState?.conversation?.length) {
      const current = el.querySelector(".sb-content") as HTMLElement | null;
      if (current) current.scrollTop = previousNearBottom ? current.scrollHeight - current.clientHeight : previousContentScroll;
      requestAnimationFrame(() => requestAnimationFrame(() => {
        const settled = el.querySelector(".sb-content") as HTMLElement | null;
        if (settled) settled.scrollTop = previousNearBottom ? settled.scrollHeight - settled.clientHeight : previousContentScroll;
      }));
    }
  }

  /* ==================== 书架 · 资产搜索 ==================== */
  private actedCount(): number {
    let n = 0;
    this.books.forEach((b) =>
      b.chapters.forEach((c, ci) => {
        n += getActs(b.id, ci).size;
      })
    );
    return n;
  }
  private matchSkills(q: string): Skill[] {
    q = (q || "").trim();
    if (!q) return [];
    const scored = this.skills
      .map((sk) => {
        const hay = [sk.name, sk.desc, sk.from, ...(sk.when || [])].join("");
        let score = 0;
        if (sk.name.includes(q) || q.includes(sk.name)) score += 12;
        for (const w of sk.when || []) {
          if (q.includes(w) || w.includes(q)) score += 10;
        }
        let bi = 0;
        for (let i = 0; i < q.length - 1; i++) {
          if (hay.includes(q.slice(i, i + 2))) bi++;
        }
        score += bi * 3;
        const chars = new Set(q.replace(/\s+/g, "").split(""));
        let hit = 0;
        chars.forEach((c) => {
          if (hay.includes(c)) hit++;
        });
        score += (hit / chars.size) * 3;
        return { sk, score };
      })
      .filter((x) => x.score >= 4)
      .sort((a, b) => b.score - a.score);
    return scored.slice(0, 4).map((x) => x.sk);
  }

  private buildSkillSearch(opts: { placeholder?: string; button?: string; webSearch?: boolean } = {}): HTMLElement {
    const wrap = h("div", "sb-skillsearch");
    const searchIcon = h("span", "sb-skillsearch-ico");
    setSafeHtml(searchIcon, '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 0 1 8-8h1a7 7 0 0 1 7 7v1a8 8 0 0 1-8 8H8l-4 2v-4a8 8 0 0 1 0-6Z"/><path d="M9 12h6M12 9v6"/></svg>');
    wrap.appendChild(searchIcon);
    const input = document.createElement("input");
    input.className = "sb-skillsearch-in";
    input.placeholder = opts.placeholder || "说说你现在遇到的问题… 智库从你的书里调兵遣将";
    wrap.appendChild(input);
    if (localStorage.getItem("sb-online-default-off-v2") !== "done") {
      localStorage.setItem("sb-online-default-off-v2", "done");
      localStorage.setItem("sb-online-enabled", "false");
    }
    let webEnabled = localStorage.getItem("sb-online-enabled") === "true";
    let vaultNotesEnabled = NOTES_LIBRARY_ENABLED && localStorage.getItem("sb-vault-notes-enabled") !== "false";
    let vaultBtn: HTMLButtonElement | null = null;
    if (opts.webSearch && NOTES_LIBRARY_ENABLED) {
      vaultBtn = h("button", "sb-vault-toggle") as HTMLButtonElement;
      vaultBtn.type = "button";
      vaultBtn.classList.toggle("on", vaultNotesEnabled);
      vaultBtn.setAttribute("aria-pressed", String(vaultNotesEnabled));
      vaultBtn.onclick = () => {
        if (busy) return;
        vaultNotesEnabled = !vaultNotesEnabled;
        localStorage.setItem("sb-vault-notes-enabled", String(vaultNotesEnabled));
        vaultBtn?.classList.toggle("on", vaultNotesEnabled);
        vaultBtn?.setAttribute("aria-pressed", String(vaultNotesEnabled));
        updateVaultBtn();
        this.toast(vaultNotesEnabled ? "已开启：提问时自动结合本库 .md 笔记" : "已关闭本地笔记关联（仅用藏书）");
      };
      wrap.appendChild(vaultBtn);
    }
    let webBtn: HTMLButtonElement | null = null;
    if (opts.webSearch) {
      webBtn = h("button", "sb-web-toggle") as HTMLButtonElement;
      webBtn.type = "button";
      webBtn.title = "开启后使用已配置模型回答；需要外部资料时再联网搜索";
      webBtn.classList.toggle("on", webEnabled);
      webBtn.setAttribute("aria-pressed", String(webEnabled));
      webBtn.onclick = () => {
        if (busy) return;
        if (!webEnabled && !hasAIConfiguration(this.plugin.settings)) {
          const latest = conversation[conversation.length - 1];
          if (latest) latest.result.appendChild(h("p", "sb-home-result-status", "请先在插件设置中配置对话模型。"));
          else this.toast("请先在插件设置中配置对话模型");
          return;
        }
        webEnabled = !webEnabled;
        localStorage.setItem("sb-online-enabled", String(webEnabled));
        webBtn.classList.toggle("on", webEnabled);
        webBtn.setAttribute("aria-pressed", String(webEnabled));
        updateWebBtn();
        const latest = conversation[conversation.length - 1];
        if (webEnabled && latest && latest.localReady && !latest.modelAnswered && !followInput.value.trim()) {
          void continueOnline();
        }
      };
      wrap.appendChild(webBtn);
    }
    let panel: HTMLElement;
    let busy = false;
    let thread: HTMLElement;
    let followup: HTMLElement;
    let followInput: HTMLInputElement;
    let followBtn: HTMLButtonElement;
    let resetBtn: HTMLButtonElement;
    let activeResult: HTMLElement;
    let conversation: Array<{ question: string; context: string; answer: string; result: HTMLElement; localReady: boolean; sufficient: boolean; webRequested: boolean; webAllowed: boolean; modelAnswered?: boolean; bookHits?: any[]; vaultHits?: VaultNoteHit[] }>;
    let dialogueState = this._homeSearchState?.dialogueState || createState();
    let currentPlan: ReturnType<typeof planTurn> | null = null;

    if (this._homeSearchState) {
      input.value = this._homeSearchState.inputValue || "";
      input.dispatchEvent(new Event("input"));
      panel = this._homeSearchState.panel;
      thread = this._homeSearchState.thread;
      followup = this._homeSearchState.followup;
      followInput = this._homeSearchState.followInput;
      activeResult = this._homeSearchState.activeResult;
      conversation = this._homeSearchState.conversation;
      followBtn = followup.querySelector(".sb-home-followup-send") as HTMLButtonElement;
      if (followBtn) {
        followBtn.className = "sb-home-followup-send sb-chat-send-round";
        followBtn.title = "发送追问";
        followBtn.setAttribute("aria-label", "发送追问");
        setSafeHtml(followBtn, '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>');
      }
      resetBtn = (panel.querySelector(".sb-home-followup-reset") as HTMLButtonElement | null)
        || (h("button", "sb-home-followup-reset", "新对话") as HTMLButtonElement);
      resetBtn.type = "button";
      followup.querySelectorAll(".sb-web-toggle, .sb-vault-toggle").forEach((el) => el.remove());
    } else {
      panel = h("div", "sb-skillsearch-panel");
      applyCssProps(panel, { "display": "none" });
      thread = h("div", "sb-home-thread");
      followup = h("div", "sb-home-followup");
      followInput = document.createElement("input");
      followInput.className = "sb-home-followup-input";
      followInput.placeholder = "继续追问，或补充你的情况…";
      followInput.setAttribute("aria-label", "继续追问");
      followBtn = h("button", "sb-home-followup-send sb-chat-send-round") as HTMLButtonElement;
      followBtn.type = "button";
      followBtn.title = "发送追问";
      followBtn.setAttribute("aria-label", "发送追问");
      followBtn.disabled = true;
      followBtn.classList.add("is-disabled");
      setSafeHtml(followBtn, '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>');
      resetBtn = h("button", "sb-home-followup-reset", "新对话") as HTMLButtonElement;
      resetBtn.type = "button";
      followup.append(followInput, followBtn);
      applyCssProps(followup, { "display": "none" });
      panel.append(thread, followup);
      activeResult = thread;
      conversation = [];
    }

    if (opts.button && !wrap.querySelector(".sb-skillsearch-go")) {
      const go = h("button", "sb-skillsearch-go sb-chat-send-round") as HTMLButtonElement;
      go.type = "button";
      go.title = "发送问题";
      go.setAttribute("aria-label", "发送问题");
      setSafeHtml(go, '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>');
      const updateGoState = () => { go.disabled = !input.value.trim(); go.classList.toggle("is-active", !go.disabled); go.classList.toggle("is-disabled", go.disabled); };
      input.addEventListener("input", updateGoState);
      updateGoState();
      go.onclick = () => {
        const text = input.value.trim();
        if (text) void ask(text, false, { forceWeb: false });
      };
      wrap.appendChild(go);
    }
    if (!wrap.contains(panel)) wrap.appendChild(panel);

    const updateFollowSendState = () => {
      const hasText = Boolean(followInput.value.trim());
      followBtn.disabled = !hasText;
      followBtn.classList.toggle("is-active", hasText);
      followBtn.classList.toggle("is-disabled", !hasText);
    };
    followInput.addEventListener("input", updateFollowSendState);
    updateFollowSendState();

    let chatToolbar = panel.querySelector(".sb-home-chat-toolbar") as HTMLElement | null;
    if (!chatToolbar) { chatToolbar = h("div", "sb-home-chat-toolbar"); panel.insertBefore(chatToolbar, thread); }
    chatToolbar.appendChild(resetBtn);

    const updateVaultBtn = () => {
      if (!vaultBtn) return;
      setSafeHtml(vaultBtn, '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/><path d="M8 7h6M8 11h4"/></svg>');
      vaultBtn.setAttribute("aria-label", vaultNotesEnabled ? "关闭本地笔记关联" : "开启本地笔记关联");
      vaultBtn.title = vaultNotesEnabled ? "关联本库笔记已开启（自动结合你的 .md 笔记）" : "开启关联本库 .md 笔记";
    };

    const updateWebBtn = () => {
      if (!webBtn) return;
      setSafeHtml(webBtn, '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c-3 3-4.5 6-4.5 9S9 18 12 21M12 3c3 3 4.5 6 4.5 9S15 18 12 21"/></svg>');
      webBtn.setAttribute("aria-label", webEnabled ? "关闭联网搜索" : "开启联网搜索");
      webBtn.title = webEnabled ? "联网搜索已开启" : "开启联网搜索";
    };

    const setChatLayout = (active: boolean) => {
      wrap.classList.toggle("is-chatting", active);
      wrap.closest(".sb-home")?.classList.toggle("is-chatting", active);
      wrap.closest(".sb-content-home")?.classList.toggle("is-chatting", active);
      const homeReturn = this.contentEl.querySelector(".sb-home-return") as HTMLButtonElement | null;
      if (homeReturn) applyCssProps(homeReturn, { "display": active ? "" : "none" });
      if (webBtn) {
        if (active) {
          if (followBtn && followup.contains(followBtn)) {
            followup.insertBefore(webBtn, followBtn);
          } else {
            followup.appendChild(webBtn);
          }
          applyCssProps(webBtn, { "display": "" });
        } else {
          const go = wrap.querySelector(".sb-skillsearch-go");
          if (go && wrap.contains(go)) {
            wrap.insertBefore(webBtn, go);
          } else if (panel && wrap.contains(panel)) {
            wrap.insertBefore(webBtn, panel);
          } else {
            wrap.appendChild(webBtn);
          }
          applyCssProps(webBtn, { "display": "" });
        }
      }
      if (vaultBtn) {
        if (active) {
          if (webBtn && followup.contains(webBtn)) {
            followup.insertBefore(vaultBtn, webBtn);
          } else if (followBtn && followup.contains(followBtn)) {
            followup.insertBefore(vaultBtn, followBtn);
          } else {
            followup.appendChild(vaultBtn);
          }
          applyCssProps(vaultBtn, { "display": "" });
        } else {
          if (webBtn && wrap.contains(webBtn)) {
            wrap.insertBefore(vaultBtn, webBtn);
          } else {
            const go = wrap.querySelector(".sb-skillsearch-go");
            if (go && wrap.contains(go)) wrap.insertBefore(vaultBtn, go);
            else wrap.appendChild(vaultBtn);
          }
          applyCssProps(vaultBtn, { "display": "" });
        }
      }
      updateFollowSendState();
      updateVaultBtn();
      updateWebBtn();
    };
    setChatLayout(conversation.length > 0);

    const syncState = () => {
      this._homeSearchState = {
        panel,
        conversation,
        inputValue: input.value,
        thread,
        followup,
        followInput,
        activeResult,
        dialogueState,
      };
    };

    input.addEventListener("input", () => {
      if (this._homeSearchState) this._homeSearchState.inputValue = input.value;
    });

    const scrollToLatest = () => {
      const align = () => {
        if (!panel.isConnected || panel.style.display === "none") return;
        const host = panel.closest(".sb-content") as HTMLElement | null;
        if (!host) return;
        host.scrollTop = Math.max(0, host.scrollHeight - host.clientHeight);
      };
      align();
      requestAnimationFrame(align);
    };

    const beginTurn = (question: string, context: string) => {
      const turn = h("section", "sb-home-turn");
      turn.appendChild(h("p", "sb-home-turn-question", question));
      activeResult = h("div", "sb-home-turn-answer");
      turn.appendChild(activeResult); thread.appendChild(turn);
      conversation.push({ question, context, answer: "", result: activeResult, localReady: false, sufficient: false, webRequested: false, webAllowed: false, modelAnswered: false });
      applyCssProps(panel, { "display": "block" }); applyCssProps(followup, { "display": "flex" });
      setChatLayout(true);
      input.value = "";
      followInput.value = "";
      updateFollowSendState();
      syncState();
      scrollToLatest();
      followInput.focus({ preventScroll: true });
    };

    const appendWebSupplement = async () => {
      const turn = conversation[conversation.length - 1];
      if (!webEnabled || !turn?.webAllowed || !turn.localReady || turn.webRequested) return;
      turn.webRequested = true;
      const { context: q, sufficient, result } = turn;
      result.querySelector(":scope > .sb-web-results")?.remove();
      const card = h("section", "sb-web-results");
      const strong = h("strong", "sb-web-strong");
      setSafeHtml(strong, `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block; vertical-align:-2px; margin-right:6px;"><circle cx="12" cy="12" r="10"></circle><line x1="2" y1="12" x2="22" y2="12"></line><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path></svg>网络补充`);
      card.appendChild(strong);
      result.appendChild(card);
      const status = h("p", "sb-web-status", "正在检索与整理…");
      card.appendChild(status);
      try {
        const sources = await searchWeb(this.plugin.settings, q);
        if (!sources.length) {
          status.textContent = "未找到相关网页来源。";
          return;
        }
        const material = sources.map((s, i) => `${i + 1}. ${s.title}：${s.snippet || "（无摘要）"}`).join("\n");
        let digest = "";
        try {
          digest = await chatCompletion(this.plugin.settings, [
            { role: "system", content: "你把联网检索到的资料整理成一段可直接阅读的说明。只依据给定材料，不要编造。开头直接给结论，不要写「根据网络资料」「这不是藏书观点」这类声明——界面已标明来源。" },
{ role: "user", content: `问题：${q}\n\n参考材料（只用来核对事实；如果它只是书目简介/百科条目，直接忽略，不要照着讲）：\n${material}\n\n请回答这个问题。要求：\n1. 用你自己的知识把概念讲清楚，像跟朋友解释但有信息量：先用一个具体场景让人体会到「这是一种什么感觉」，再讲「为什么会这样 / 需要什么条件」，最后点出「常见误区」。\n2. 不要讲谁在哪一年提出、书有几章、影响了哪些学科——用户要的是理解，不是书目信息。\n3. 不要「理论奠基」「内容框架」这类论文腔，也不要免责声明。\n4. 300 字左右，可以分 2~3 个自然段；不要通篇编号列表，需要时用一两句短句带过。\n5. 不确定的地方不要编。` },
          ], { maxTokens: 700 });
        } catch (e) {
          digest = "";
        }
        const createActions = (textToCopy: string) => {
          const actions = h("div", "sb-web-actions");
          const copyBtn = h("button", "sb-web-action-btn") as HTMLButtonElement;
          copyBtn.type = "button";
          copyBtn.title = "复制";
          copyBtn.setAttribute("aria-label", "复制");
          setSafeHtml(copyBtn, `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>`);
          copyBtn.onclick = async () => {
            try {
              await navigator.clipboard.writeText(textToCopy);
              setSafeHtml(copyBtn, `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`);
              copyBtn.title = "已复制";
              setTimeout(() => {
                setSafeHtml(copyBtn, `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>`);
                copyBtn.title = "复制";
              }, 2000);
            } catch (_) {
              this.toast("复制成功");
            }
          };

          const retryBtn = h("button", "sb-web-action-btn") as HTMLButtonElement;
          retryBtn.type = "button";
          retryBtn.title = "重新生成";
          retryBtn.setAttribute("aria-label", "重新生成");
          setSafeHtml(retryBtn, `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 0 1 15-6.7L21 8"></path><path d="M21 3v5h-5"></path><path d="M21 12a9 9 0 0 1-15 6.7L3 16"></path><path d="M3 21v-5h5"></path></svg>`);
          retryBtn.onclick = () => {
            turn.webRequested = false;
            void appendWebSupplement();
          };

          actions.append(copyBtn, retryBtn);
          return actions;
        };

        if (digest && digest.trim()) {
          status.remove();
          const body = h("div", "sb-web-digest");
          setSafeHtml(body, mdToHtml(digest.trim()));
          card.appendChild(body);
          turn.answer += "\n网络补充：" + digest.trim().slice(0, 500);
          card.appendChild(createActions(digest.trim()));
          saveChatMemory({
            kind: "home",
            title: q,
            preview: String(digest.trim()).slice(0, 200),
            conversation: conversation.map((c) => ({ question: c.question, answer: c.answer })),
          });
        } else {
          status.remove();
        }
        // 只在「整理失败」时退回网页线索；整理成功就只给答案
        if (!digest || !digest.trim()) {
          const srcBox = h("div", "sb-web-sources");
          sources.slice(0, 3).forEach((source) => {
            const row = h("a", "sb-web-source") as HTMLAnchorElement;
            row.href = source.url;
            row.target = "_blank";
            row.rel = "noopener noreferrer";
            row.appendChild(h("b", null, source.title));
            if (source.snippet) row.appendChild(h("span", null, source.snippet));
            srcBox.appendChild(row);
          });
          card.appendChild(srcBox);
          card.appendChild(createActions(sources.map((s) => s.title).join("\n")));
        }
      } catch (error) {
        status.textContent = "未能联网搜索：" + (error instanceof Error ? error.message : String(error));
        turn.webRequested = false;
        const errActions = h("div", "sb-web-actions");
        const retryBtn = h("button", "sb-web-action-btn") as HTMLButtonElement;
        retryBtn.type = "button";
        retryBtn.title = "重试";
        retryBtn.setAttribute("aria-label", "重试");
        setSafeHtml(retryBtn, `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 0 1 15-6.7L21 8"></path><path d="M21 3v5h-5"></path><path d="M21 12a9 9 0 0 1-15 6.7L3 16"></path><path d="M3 21v-5h5"></path></svg>`);
        retryBtn.onclick = () => {
          turn.webRequested = false;
          void appendWebSupplement();
        };
        errActions.appendChild(retryBtn);
        card.appendChild(errActions);
      }
      syncState();
      scrollToLatest();
    };

    const locateConcept = (concept: any) => {
      const book = this.books.find((b) => b.title === concept.book)
        || this.books.find((b) => concept.book && (b.title.includes(concept.book) || concept.book.includes(b.title)));
      if (!book) return null;
      let ci = book.chapters.findIndex((ch) => ch.t === concept.chapter);
      if (ci < 0) ci = book.chapters.findIndex((ch) => (ch.pts || []).some((p) => p.k === concept.k));
      if (ci < 0) return null;
      const pi = (book.chapters[ci].pts || []).findIndex((p) => p.k === concept.k);
      return pi < 0 ? null : { book, ci, pi, concept };
    };
    const openLesson = (match: NonNullable<ReturnType<typeof locateConcept>>, question = "") => {
      syncState();
      this.mode = "book";
      this.currentBookId = match.book.id;
      this.chapterIndex = match.ci;
      this.conceptIndex = match.pi;
      this.studyQuestion = question;
      this.studyQuestionAt = `${match.book.id}:${match.ci}:${match.pi}`;
      this.detailTab = "chapters";
      this.render();
      requestAnimationFrame(() => {
        const card = this.contentEl.querySelector(".sb-study-detail") as HTMLElement | null;
        if (!card) return;
        card.classList.add("sb-study-jump-hit");
        card.scrollIntoView({ block: "center", behavior: "smooth" });
        setTimeout(() => card.classList.remove("sb-study-jump-hit"), 2800);
      });
    };
    const renderIntentAnswer = (q: string, intent: "usage" | "perspectives") => {
      activeResult.replaceChildren();
      const card = h("div", "sb-home-result sb-home-intent");
      const guide = homeProductAnswer(q);
      card.appendChild(h("h3", "sb-home-result-title", intent === "perspectives" ? "让不同视角一起看这个问题" : guide.title));
      const body = h("p", "sb-home-result-reply", intent === "perspectives"
        ? "这个问题适合让几位智囊从不同角度讨论。进入智囊团后，问题会自动带过去；请选择至少两位与你的问题相关的顾问，再开始讨论。"
        : guide.body);
      card.appendChild(body);
      conversation[conversation.length - 1].answer = body.textContent || "";
      const actions = h("div", "sb-home-result-actions");
      if (intent === "usage") {
        const example = h("button", "sb-home-result-link", "试试一个具体问题") as HTMLButtonElement;
        example.type = "button";
        example.onclick = () => { followInput.value = "我最近总在重要决定前犹豫，该怎么梳理？"; };
        actions.appendChild(example);
        if (guide.target) {
          const page = h("button", "sb-home-result-link", guide.targetLabel) as HTMLButtonElement;
          page.type = "button";
          page.onclick = () => { this.mode = guide.target as Mode; this.render(); };
          actions.appendChild(page);
        }
      }
      if (intent === "perspectives" || guide.showAdvisors) {
        const advisors = h("button", "sb-home-result-advisor", intent === "usage" ? "打开智囊团" : "带着问题进入智囊团") as HTMLButtonElement;
        advisors.type = "button";
        advisors.onclick = () => {
          this.roundQuestion = intent === "usage" ? "" : q;
          if (intent === "perspectives") { this.roundTab = "meeting"; this.picked = new Set(); localStorage.setItem("sb-round-tab", "meeting"); }
          this.mode = "roundtable"; this.render();
        };
        actions.appendChild(advisors);
      }
      card.appendChild(actions); activeResult.appendChild(card); applyCssProps(panel, { "display": "block" });
      syncState();
      scrollToLatest();
    };
    const renderBattle = (q: string, data: any, status = "") => {
      activeResult.replaceChildren();
      const card = h("div", "sb-home-result");
      const resolved = ((data.concepts || []) as any[]).map(locateConcept).filter((match): match is NonNullable<typeof match> => !!match);
      const methods = status === "loading" || !currentPlan?.methods ? []
        : scoreSkillMatches(q, this.skills).filter((x) => x.score >= 3 && x.hits.some((term) => term.length >= 2)).slice(0, 3);
      const head = h("div", "sb-home-result-head");
      const heading = h("div", "sb-home-result-heading");
      heading.appendChild(h("h3", "sb-home-result-title", resolved.length && methods.length ? "先从这些线索和方法开始" : resolved.length ? "从你的书里，找到一个思考起点" : status === "loading" ? "正在核对藏书依据" : methods.length ? "可以先试试这些方法" : "暂时没有找到贴合的书中线索"));
      head.appendChild(heading);
      if (resolved.length) head.appendChild(h("span", "sb-home-result-count", `${resolved.length} 条线索`));
      else if (status !== "loading") {
        const headAdvisor = h("button", "sb-home-result-advisor", "问问智囊团") as HTMLButtonElement;
        headAdvisor.type = "button";
        headAdvisor.onclick = () => { this.roundQuestion = q; this.mode = "roundtable"; this.render(); };
        head.appendChild(headAdvisor);
      }
      card.appendChild(head);
      if (methods.length) {
        const methodList = h("div", "sb-home-method-list");
        methods.forEach(({ skill, hits }) => {
          const row = h("div", "sb-home-method");
          row.appendChild(h("strong", null, skill.name));
          row.appendChild(h("p", null, `适合这个问题：${hits.slice(0, 2).join("、")}。${skill.trigger || skill.desc || ""}`));
          if (skill.steps?.[0]) row.appendChild(h("p", null, `先做：${skill.steps[0]}`));
          const go = h("button", "sb-home-result-link", "用这个方法分析") as HTMLButtonElement;
          go.type = "button";
          go.onclick = () => { applyCssProps(panel, { "display": "none" }); input.value = ""; this.runSkill(skill, q); };
          row.appendChild(go); methodList.appendChild(row);
        });
        card.appendChild(methodList);
      }
      if (resolved.length && status !== "loading") {
        const first = resolved[0];
        const groundBox = h("div", "sb-ground-quote-box");
        const groundHead = h("div", "sb-ground-head");
        const groundOrigin = h("div", "sb-ground-origin");
        groundOrigin.appendChild(h("span", "sb-ground-label", "已导入知识点"));
        groundOrigin.appendChild(h("span", "sb-ground-source", `《${first.book.title}》 · ${first.book.chapters[first.ci].t}`));
        groundHead.appendChild(groundOrigin);

        const srcLink = h("button", "sb-source-link", "原文定位") as HTMLButtonElement;
        srcLink.type = "button";
        srcLink.title = "直接翻到本书该章节精读";
        srcLink.onclick = (e) => {
          e.stopPropagation();
          this.readJumpCi = first.ci;
          this.readJumpKw = first.concept.k;
          this.currentBookId = first.book.id;
          this.detailTab = "read";
          this.mode = "book";
          this.render();
        };
        groundHead.appendChild(srcLink);
        groundBox.appendChild(groundHead);
        groundBox.appendChild(h("div", "sb-ground-text", first.concept.why || `核心概念「${first.concept.k}」是本书探讨的核心主线。`));
        card.appendChild(groundBox);
      }
      if (resolved.length && data.reply) {
        const replyEl = h("p", "sb-home-result-reply");
        fillStickySpans(replyEl, String(data.reply).slice(0, 240));
        card.appendChild(replyEl);
      }
      if (!resolved.length && data.reply) card.appendChild(h("p", "sb-home-result-reply", String(data.reply).slice(0, 500)));
      const addConcept = (match: NonNullable<ReturnType<typeof locateConcept>>, index: number, parent: HTMLElement) => {
        const item = h("div", "sb-home-result-item");
        item.setAttribute("role", "button");
        item.tabIndex = 0;
        item.appendChild(h("span", "sb-home-result-index", String(index + 1).padStart(2, "0")));
        const body = h("span", "sb-home-result-body");
        body.appendChild(h("strong", null, match.concept.k));
        if (match.concept.why) body.appendChild(h("span", "sb-home-result-desc", match.concept.why));
        body.appendChild(h("span", "sb-home-result-source", `《${match.book.title}》 · ${match.book.chapters[match.ci].t}`));
        item.appendChild(body);
        item.onclick = () => {
          const sel = window.getSelection();
          if (sel && sel.toString().trim().length > 0) return;
          openLesson(match, q);
        };
        item.onkeydown = (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openLesson(match, q);
          }
        };
        parent.appendChild(item);
      };
      if (resolved.length) {
        const list = h("div", "sb-home-result-list");
        resolved.slice(0, 2).forEach((match, i) => addConcept(match, i, list));
        card.appendChild(list);
      } else {
        const emptyMsg = status === "loading" ? "正在核对这个问题与藏书的关联…" : (methods.length || webEnabled ? "" : "可以换个问法，或者打开联网对话。");
        if (emptyMsg) card.appendChild(h("p", "sb-home-result-empty", emptyMsg));
      }
      const more = resolved.slice(2);
      if (more.length) {
        const details = document.createElement("details");
        details.className = "sb-home-result-more";
        const summary = document.createElement("summary");
        summary.textContent = `查看另外 ${more.length} 条线索`;
        details.appendChild(summary);
        const list = h("div", "sb-home-result-list");
        more.forEach((match, i) => addConcept(match, i + 2, list));
        details.appendChild(list);
        card.appendChild(details);
      }
      const actions = h("div", "sb-home-result-actions");
      if (status) {
        const line = h("div", "sb-home-result-status", status === "loading" ? "正在整理更贴切的线索…" : "智能整理暂不可用，已保留藏书匹配结果。");
        if (status === "failed") {
          const retry = h("button", null, "重试") as HTMLButtonElement;
          retry.type = "button";
          retry.onclick = () => { void ask(); };
          line.appendChild(retry);
        }
        card.appendChild(line);
      }
      if (resolved.length) {
        const advisor = h("button", "sb-home-result-advisor", "问问智囊团") as HTMLButtonElement;
        advisor.type = "button";
        advisor.onclick = () => { this.roundQuestion = q; this.mode = "roundtable"; this.render(); };
        actions.appendChild(advisor);
      }
      if (actions.children.length) card.appendChild(actions);
      activeResult.appendChild(card);
      applyCssProps(panel, { "display": "block" });
      if (status !== "loading") {
        const turn = conversation[conversation.length - 1];
        turn.answer = String(data.reply || (methods.length ? "已找到可尝试的方法" : "暂未找到贴合的藏书依据"));
        turn.localReady = true;
        turn.sufficient = resolved.length > 0;
        saveChatMemory({
          kind: "home",
          title: q,
          preview: String(data.reply || (resolved[0] ? `线索：${resolved[0].concept.k}` : "")).slice(0, 200),
          concepts: resolved.map((r) => ({ k: r.concept.k, book: r.book.title, chapter: r.book.chapters[r.ci].t, why: r.concept.why })),
          conversation: conversation.map((c) => ({ question: c.question, answer: c.answer })),
        });
      }
      syncState();
      scrollToLatest();
    };

    let cancelTypewriter: (() => void) | null = null;
    const cleanArrowMarks = (str: string) => str.replace(new RegExp("\\s*[\\u2190-\\u21ff\\u279c▶▾▴]\\s*", "g"), "，");

    const streamTypewriter = function(container: HTMLElement, fullText: string, isMarkdown: boolean, onDone?: () => void) {
      if (cancelTypewriter) {
        cancelTypewriter();
        cancelTypewriter = null;
      }
      const clean = cleanArrowMarks(fullText);
      const len = clean.length;
      if (len <= 8 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        setSafeHtml(container, isMarkdown ? mdToHtml(clean) : clean);
        scrollToLatest();
        if (onDone) onDone();
        return;
      }

      let index = 0;
      let timer: number | null = null;
      cancelTypewriter = function() {
        if (timer !== null) {
          clearInterval(timer);
          timer = null;
        }
        setSafeHtml(container, isMarkdown ? mdToHtml(clean) : clean);
        scrollToLatest();
        if (onDone) onDone();
      };

      timer = window.setInterval(function() {
        const step = 4 + Math.floor(Math.random() * 3);
        index = Math.min(len, index + step);
        const slice = clean.slice(0, index);
        const cursor = index < len ? '<span class="sb-typing-cursor" aria-hidden="true"></span>' : '';
        setSafeHtml(container, (isMarkdown ? mdToHtml(slice) : slice) + cursor);
        scrollToLatest();
        if (index >= len) {
          if (timer !== null) {
            clearInterval(timer);
            timer = null;
          }
          setSafeHtml(container, isMarkdown ? mdToHtml(clean) : clean);
          cancelTypewriter = null;
          scrollToLatest();
          if (onDone) onDone();
        }
      }, 16);
    };

    const renderDialogue = (reply: string, plan: ReturnType<typeof planTurn>, candidates: any[] = [], replace = false, modelAnswer = false, stream = true) => {
      activeResult.replaceChildren();
      const card = h("div", "sb-home-result sb-home-intent");
      const body = h("div", "sb-home-result-reply");
      card.appendChild(body);
      if (candidates.length) {
        const matches = candidates.filter(x => x.k && (plan.input.includes(x.k) || reply.includes(x.k))).map(locateConcept).filter((match): match is NonNullable<ReturnType<typeof locateConcept>> => !!match).slice(0, 2);
        if (matches.length) {
          const links = h("div", "sb-home-result-actions");
          links.appendChild(h("span", "sb-home-result-label", "可核对的藏书线索"));
          matches.forEach(match => {
            const link = h("button", "sb-home-result-link", `《${match.book.title}》· ${match.concept.k}`) as HTMLButtonElement;
            link.type = "button";
            link.onclick = () => openLesson(match, plan.input);
            links.appendChild(link);
          });
          card.appendChild(links);
        }
      }
      activeResult.appendChild(card);
      if (stream) {
        streamTypewriter(body, reply, true);
      } else {
        setSafeHtml(body, mdToHtml(reply));
      }
      const turn = conversation[conversation.length - 1];
      turn.answer = reply; turn.localReady = true; turn.sufficient = false; turn.webAllowed = plan.web;
      turn.modelAnswered = modelAnswer;
      if (replace) dialogueState = { ...dialogueState, discussed: [...dialogueState.discussed.slice(0, -1), reply.slice(0, 140)] };
      else dialogueState = commitTurn(dialogueState, plan, reply);
      saveChatMemory({ kind: "home", title: turn.question, preview: reply.slice(0, 200), conversation: conversation.map(c => ({ question: c.question, answer: c.answer })) });
      syncState();
      scrollToLatest();
    };

    const renderBookLayer = async (q: string, plan: ReturnType<typeof planTurn>, hits: any[]) => {
      const turn = conversation[conversation.length - 1];
      turn.result.replaceChildren();
      const card = h("section", "sb-home-result sb-home-book-layer");
      card.appendChild(h("h3", "sb-home-layer-title", hits.length ? "藏书依据" : "藏书检索"));
      const note = h("p", "sb-home-layer-note", hits.length
        ? plan.primary === "personal" ? "以下结合你导入藏书的核心观点、原文、案例与实践建议，供你对照思考。" : "以下提炼自你已导入藏书的知识点、原文与实践建议，可直接打开核对原书。"
        : "已检索导入的书籍，暂未找到足够贴合的知识点。");
      card.appendChild(note);
      const summary = summarizeBookEvidence(plan, hits);
      if (summary) card.appendChild(h("p", "sb-home-book-summary", summary));
      const originals = await Promise.all(hits.slice(0, 3).map(async hit => {
        if (!this.hasBookText(hit.bookId)) return "";
        try {
          const j = await this.readChapterJson(hit.bookId, hit.ci);
          const text = j?.text || "";
          return extractOriginalExcerpt(text, hit.src || hit.k);
        } catch { return ""; }
      }));
      hits.forEach((hit, i) => { if (originals[i]) hit.originalExcerpt = originals[i]; });

      turn.result.appendChild(card);
      scrollToLatest();

      if (hits.length === 0) {
        await new Promise<void>(resolve => {
          streamTypewriter(note, "已检索导入的书籍，暂未找到足够贴合的知识点。", false, resolve);
        });
      } else {
        for (let i = 0; i < hits.length; i++) {
          const hit = hits[i];
          const match = locateConcept({ k: hit.k, book: hit.bookTitle, chapter: hit.chapterTitle });
          if (!match) continue;
          const chapter = match.book.chapters[match.ci];
          const item = h("div", "sb-home-book-hit");
          if (i >= 3) item.classList.add("is-hidden");
          item.appendChild(h("strong", null, hit.k));
          const descEl = h("span", "sb-home-book-desc");
          item.appendChild(descEl);
          card.appendChild(item);
          scrollToLatest();

          const oneLine = match.concept.one ? `${cleanArrowMarks(match.concept.one)} ` : "";
          const fullDesc = cleanArrowMarks(`${oneLine}${String(hit.d || "").trim()}`.slice(0, 560));
          if (i === 0) {
            await new Promise<void>(resolve => {
              streamTypewriter(descEl, fullDesc, false, resolve);
            });
          } else {
            descEl.textContent = fullDesc;
          }

          const original = originals[i] || "";
          if (original) item.appendChild(h("blockquote", "sb-home-book-original", `原文片段：${cleanArrowMarks(original)}`));
          if (chapter) {
            const extras: string[] = [];
            const chSummary = chapter.summary && chapter.summary.trim().length > 12 ? chapter.summary.trim().slice(0, 180) : "";
            const firstCase = (chapter.cases || []).find(cs => cs && cs.trim().length > 8 && !/^暂无|^无$/.test(cs.trim()));
            const validActions = (chapter.actions || []).filter(a => a && a.trim().length > 4).slice(0, 2);
            const firstQuote = (chapter.quotes || []).find(qt => qt && qt.trim().length > 6);
            if (chSummary) extras.push(`章节脉络：${cleanArrowMarks(chSummary)}`);
            if (firstCase) extras.push(`书中案例：${cleanArrowMarks(firstCase.trim().slice(0, 160))}`);
            validActions.forEach((act, idx) => extras.push(`${validActions.length > 1 ? `实践建议 ${idx + 1}` : "实践建议"}：${cleanArrowMarks(act.trim().slice(0, 130))}`));
            if (firstQuote) extras.push(`书中金句：「${cleanArrowMarks(firstQuote.trim().slice(0, 110))}」`);
            if (extras.length) {
              const extraBox = h("div", "sb-home-book-extra");
              extras.forEach(line => extraBox.appendChild(h("p", null, line)));
              item.appendChild(extraBox);
            }
          }
          item.appendChild(h("small", null, `《${hit.bookTitle}》 · ${hit.chapterTitle}`));
          const actions = h("div", "sb-home-book-actions");
          const knowledgeBtn = h("button", null, "查看知识点") as HTMLButtonElement;
          knowledgeBtn.type = "button";
          knowledgeBtn.onclick = () => openLesson(match, q);
          actions.appendChild(knowledgeBtn);
          if (this.hasBookText(hit.bookId)) {
            const readBtn = h("button", null, "阅读原文") as HTMLButtonElement;
            readBtn.type = "button";
            readBtn.onclick = () => {
              syncState();
              this.mode = "book";
              this.currentBookId = hit.bookId;
              this.readJumpCi = hit.ci;
              this.readJumpExact = hit.src || "";
              this.readJumpKw = [hit.k, hit.d].filter(Boolean).join(" ") || null;
              this.detailTab = "read";
              this.render();
            };
            actions.appendChild(readBtn);
          }
          item.appendChild(actions);
          scrollToLatest();
        }
        // 当仅精准命中 1 条知识点时，顺带补充同章节相邻的 2 个相关概念，避免不联网时内容显得单薄
        if (hits.length === 1) {
          const primaryMatch = locateConcept({ k: hits[0].k, book: hits[0].bookTitle, chapter: hits[0].chapterTitle });
          const primaryChapter = primaryMatch?.book.chapters[primaryMatch.ci];
          const siblings = (primaryChapter?.pts || [])
            .map((pt, pi) => ({ pt, pi }))
            .filter(({ pt }) => pt.k !== hits[0].k && pt.d && pt.d.trim().length > 10)
            .slice(0, 2);
          if (primaryMatch && siblings.length) {
            const relBox = h("div", "sb-home-book-related");
            relBox.appendChild(h("div", "sb-home-book-related-title", `同章延伸概念 · 《${primaryMatch.book.title}》`));
            siblings.forEach(({ pt, pi }) => {
              const row = h("button", "sb-home-book-related-item") as HTMLButtonElement;
              row.type = "button";
              row.appendChild(h("strong", null, pt.k));
              row.appendChild(h("span", null, cleanArrowMarks(pt.d.trim().slice(0, 100))));
              row.onclick = () => openLesson({ book: primaryMatch.book, ci: primaryMatch.ci, pi, concept: pt }, q);
              relBox.appendChild(row);
            });
            card.appendChild(relBox);
          }
        }
      }

      if (hits.length > 3) {
        const more = h("button", "sb-home-book-more", `查看另外 ${hits.length - 3} 条藏书依据`) as HTMLButtonElement;
        more.type = "button";
        more.onclick = () => { card.querySelectorAll(".sb-home-book-hit.is-hidden").forEach(el => el.classList.remove("is-hidden")); more.remove(); };
        card.appendChild(more);
      }
      turn.bookHits = hits;
      turn.localReady = true;
      turn.sufficient = hits.length > 0;
      turn.answer = hits.length ? [summary, ...hits.map(hit => `《${hit.bookTitle}》·${hit.k}：${hit.d}`)].filter(Boolean).join("\n") : "藏书中暂未找到足够贴合的知识点。";
      dialogueState = commitTurn(dialogueState, plan, turn.answer);
      saveChatMemory({ kind: "home", title: q, preview: turn.answer.slice(0, 200), conversation: conversation.map(c => ({ question: c.question, answer: c.answer })) });
      syncState();
      scrollToLatest();
    };

    const renderModelLayer = (reply: string, turn: typeof conversation[number], stream = true) => {
      const cleanReply = cleanArrowMarks(reply);
      turn.result.querySelector(".sb-home-model-layer")?.remove();
      const card = h("section", "sb-home-result sb-home-model-layer");
      card.appendChild(h("h3", "sb-home-layer-title", isLocalAI(this.plugin.settings) ? "书房模型解读" : "联网补充"));
      const body = h("div", "sb-home-result-reply");
      card.appendChild(body);
      turn.result.appendChild(card);
      if (stream) {
        streamTypewriter(body, cleanReply, true, () => {
          syncState();
          scrollToLatest();
        });
      } else {
        setSafeHtml(body, mdToHtml(cleanReply));
      }
      turn.answer += `\n模型回答：${cleanReply}`;
      turn.modelAnswered = true;
      dialogueState = { ...dialogueState, discussed: [...dialogueState.discussed.slice(0, -1), cleanReply.slice(0, 140)] };
      saveChatMemory({ kind: "home", title: turn.question, preview: cleanReply.slice(0, 200), conversation: conversation.map(c => ({ question: c.question, answer: c.answer })) });
      syncState();
      scrollToLatest();
    };

    const continueOnline = async () => {
      const turn = conversation[conversation.length - 1];
      if (!turn || busy || !webEnabled) return;
      const disableFailedOnline = () => {
        webEnabled = false; localStorage.setItem("sb-online-enabled", "false");
        webBtn?.classList.remove("on"); webBtn?.setAttribute("aria-pressed", "false"); updateWebBtn();
      };
      if (!hasAIConfiguration(this.plugin.settings)) {
        turn.result.appendChild(h("p", "sb-home-result-status", "请先在插件设置中配置对话模型。"));
        scrollToLatest();
        return;
      }
      busy = true;
      const prior = conversation.slice(0, -1).slice(-10);
      const plan = planTurn(turn.question, dialogueState, prior);
      turn.result.querySelectorAll(".sb-home-result-status").forEach(el => el.remove());
      const status = h("p", "sb-home-result-status sb-home-searching", "正在联网搜索");
      turn.result.appendChild(status);
      try {
        if (!KB.index.length) KB.build(this.books);
        const hits = turn.bookHits || [];
        const idx = hits.map(h => ({ k: h.k, d: (h.d || "").slice(0, 360), originalExcerpt: h.originalExcerpt || "", book: h.bookTitle, author: h.author, chapter: h.chapterTitle }));
        const prompt = promptFor(plan, prior, idx);
        const vaultCtx = formatVaultNotesContext(turn.vaultHits || []);
        if (vaultCtx) prompt.user += vaultCtx;
        prompt.user += `\n\n用户已看到的本地回答（仅供理解上下文，不作为事实依据）：${turn.answer.slice(0, 700)}\n请接着深入回答同一问题。`;
        const reply = await this.callAI(prompt.system, prompt.user, 1800);
        status.remove();
        if (!reply) { turn.result.appendChild(h("p", "sb-home-result-status", "模型暂时不可用，请检查配置后重试。")); disableFailedOnline(); return; }
        renderModelLayer(String(reply).trim(), turn, true);
        await appendWebSupplement();
      } catch (_) { status.textContent = "模型暂时不可用，请检查连接后重试。"; disableFailedOnline(); }
      finally { busy = false; }
    };

    const ask = async (submitted?: string, fromFollowup = false, opts: { forceWeb?: boolean; skipBook?: boolean } = {}) => {
      if (cancelTypewriter) {
        cancelTypewriter();
        cancelTypewriter = null;
      }
      const raw = String(submitted ?? input.value).trim();
      if (!raw || busy) return;
      const latest = conversation[conversation.length - 1];
      if (!fromFollowup && latest && raw === latest.question && !opts.forceWeb) {
        if (webEnabled) {
          if (!latest.modelAnswered) await continueOnline();
          else if (!latest.result.querySelector(":scope > .sb-web-results")) {
            latest.webRequested = false;
            await appendWebSupplement();
          }
        }
        return;
      }
      const prior = conversation.slice(-10);
      const q = raw;
      const sameTopic = fromFollowup && isContextualFollowup(raw, prior);
      if (fromFollowup) followInput.value = "";
      beginTurn(raw, q);
      const plan = planTurn(raw, dialogueState, prior);
      currentPlan = plan;
      const forceOnline = Boolean(opts.forceWeb);
      const turn = conversation[conversation.length - 1];
      turn.webAllowed = plan.web || forceOnline;
      busy = true;
      if (!KB.index.length) KB.build(this.books);
      try {
        const skipBooks = Boolean(opts.skipBook || plan.noBooks);
        const hits = (!skipBooks && !forceOnline && plan.knowledge)
          ? sameTopic ? (latest?.bookHits || []) : matchBookEvidence(q, KB.index, plan.primary === "personal" ? 4 : 3)
          : [];
        const vaultHits = vaultNotesEnabled
          ? await searchVaultNotesForQuestion(this.app, this.plugin.settings, q, 3)
          : [];
        turn.vaultHits = vaultHits;
        const hasAI = hasAIConfiguration(this.plugin.settings);
        const productReply = (!skipBooks && !forceOnline) ? localProductReply(raw, this.books) : null;
        if (productReply) { renderDialogue(productReply, plan, [], false, false, true); return; }

        if (skipBooks) {
          if (!forceOnline) {
            renderDialogue(hasAI && (webEnabled || isLocalAI(this.plugin.settings)) ? "已按你的要求跳过藏书检索。" : localReply(plan), plan, [], false, false, true);
            return;
          }
        } else if (sameTopic) {
          turn.bookHits = hits;
          turn.localReady = true;
          turn.sufficient = hits.length > 0;
          dialogueState = commitTurn(dialogueState, plan, "");
          syncState();
        } else if (hits.length > 0) {
          await renderBookLayer(q, plan, hits);
        } else if (!forceOnline) {
          await renderBookLayer(q, plan, []);
        }

        const idx = hits.map(h => ({ k: h.k, d: (h.d || "").slice(0, 360), originalExcerpt: h.originalExcerpt || "", book: h.bookTitle, author: h.author, chapter: h.chapterTitle }));

        // 默认联网搜索：
        // 1. 点了联网搜索 (forceOnline)
        // 2. 开启了联网 (webEnabled) 或本地模型
        // 3. 藏书中没有线索 (hits.length === 0)，根据用户逻辑：开始默认联网搜索！
        // 4. 同一话题的追问直接沿用已检索的藏书结果
        const shouldCallModel = hasAI && (forceOnline || webEnabled || isLocalAI(this.plugin.settings) || hits.length === 0 || vaultHits.length > 0 || sameTopic);

        if (vaultHits.length > 0) {
          const vaultCard = h("section", "sb-home-vault-hits");
          const vHead = h("div", "sb-home-vault-hits-head");
          vHead.appendChild(h("span", "sb-home-vault-hits-title", `已关联本库笔记（${vaultHits.length} 篇）`));
          vaultCard.appendChild(vHead);
          const chipRow = h("div", "sb-home-vault-chips");
          for (const vh of vaultHits) {
            const chip = h("button", "sb-home-vault-chip") as HTMLButtonElement;
            chip.type = "button";
            chip.title = `点击打开本地笔记：${vh.path}`;
            chip.textContent = vh.folder ? `${vh.basename} · ${vh.folder.split("/").pop()}` : vh.basename;
            chip.onclick = () => { void this.app.workspace.openLinkText(vh.path, "", false); };
            chipRow.appendChild(chip);
          }
          vaultCard.appendChild(chipRow);
          activeResult.appendChild(vaultCard);
        }

        if (!shouldCallModel) {
          if (!hasAI) {
            activeResult.appendChild(h("p", "sb-home-result-status", "如需获取联网补充，请先在插件设置中配置对话模型。"));
          } else if (!webEnabled) {
            const hint = h("p", "sb-home-result-status is-globe-hint");
            hint.append("当前仅展示藏书依据。点击");
            const globeTrigger = h("button", "sb-inline-globe-hint") as HTMLButtonElement;
            globeTrigger.type = "button";
            globeTrigger.title = "点击开启联网并生成联网补充";
            globeTrigger.setAttribute("aria-label", "开启联网补充");
            setSafeHtml(globeTrigger, `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>`);
            globeTrigger.onclick = () => {
              webEnabled = true;
              localStorage.setItem("sb-online-enabled", "true");
              webBtn?.classList.add("on");
              webBtn?.setAttribute("aria-pressed", "true");
              updateWebBtn();
              void continueOnline();
            };
            hint.append(globeTrigger, "即可获取联网补充解答。");
            activeResult.appendChild(hint);
          }
          return;
        }

        const status = h("p", "sb-home-result-status sb-home-searching", "正在联网搜索");
        activeResult.appendChild(status);
        scrollToLatest();

        const prompt = promptFor(plan, prior, idx);
        const vaultCtx = formatVaultNotesContext(vaultHits);
        if (vaultCtx) prompt.user += vaultCtx;
        let resp = "";
        try { resp = await this.callAI(prompt.system, prompt.user, 1800); }
        catch (_) { status.textContent = "模型暂时不可用，已保留上方内容。"; return; }
        status.remove();
        if (!resp) { activeResult.appendChild(h("p", "sb-home-result-status", "模型暂时没有完成回答，已保留藏书线索。")); return; }
        renderModelLayer(String(resp).trim(), conversation[conversation.length - 1], true);
        await appendWebSupplement();
      } finally { busy = false; }
    };

    if (this._pendingHomeMemory) {
      const saved = this._pendingHomeMemory;
      this._pendingHomeMemory = null;
      const savedTurns = saved.conversation?.length ? saved.conversation : [{ question: saved.title, answer: saved.preview || "" }];
      if (!KB.index.length) KB.build(this.books);
      savedTurns.forEach(savedTurn => {
        if (!savedTurn.question) return;
        const previous = conversation.slice(-10);
        const sameTopic = isContextualFollowup(savedTurn.question, previous);
        const previousHits = previous[previous.length - 1]?.bookHits || [];
        beginTurn(savedTurn.question, savedTurn.question);
        const turn = conversation[conversation.length - 1];
        const answer = String(savedTurn.answer || "");
        const split = answer.indexOf("\n模型回答：");
        const bookAnswer = split >= 0 ? answer.slice(0, split) : answer;
        const modelAnswer = split >= 0 ? answer.slice(split + "\n模型回答：".length) : "";
        const renderSavedBookLayer = (content: string) => {
          const trimmed = content.trim();
          if (!trimmed) return;
          const card = h("section", "sb-home-result sb-home-book-layer");
          const lines = trimmed.split(/\n+/).map(l => l.trim()).filter(Boolean);
          const bookLineRe = /^《([^》]+)》\s*[·•]\s*([^：:]+)[：:]\s*([\s\S]+)$/;
          const parsedHits = lines.map(line => {
            const m = line.match(bookLineRe);
            return m ? { bookTitle: m[1].trim(), k: m[2].trim(), d: m[3].trim() } : null;
          }).filter(Boolean) as Array<{ bookTitle: string; k: string; d: string }>;

          if (parsedHits.length) {
            card.appendChild(h("h3", "sb-home-layer-title", "藏书依据"));
            card.appendChild(h("p", "sb-home-layer-note", "以下提炼自你已导入藏书的知识点、原文与实践建议，可直接打开核对原书。"));
            const nonHitSummary = lines.filter(line => !bookLineRe.test(line)).join("\n");
            if (nonHitSummary) card.appendChild(h("p", "sb-home-book-summary", cleanArrowMarks(nonHitSummary)));
            let firstMatched: ReturnType<typeof locateConcept> = null;
            parsedHits.forEach((hit, idx) => {
              const item = h("div", "sb-home-book-hit");
              item.appendChild(h("strong", null, hit.k));
              item.appendChild(h("span", "sb-home-book-desc", cleanArrowMarks(hit.d)));
              const match = locateConcept({ k: hit.k, book: hit.bookTitle });
              if (idx === 0) firstMatched = match;
              if (match) {
                const chapter = match.book.chapters[match.ci];
                if (match.concept.src) {
                  item.appendChild(h("blockquote", "sb-home-book-original", `原文片段：${cleanArrowMarks(match.concept.src)}`));
                }
                if (chapter) {
                  const extras: string[] = [];
                  const chSummary = chapter.summary && chapter.summary.trim().length > 12 ? chapter.summary.trim().slice(0, 180) : "";
                  const firstCase = (chapter.cases || []).find(cs => cs && cs.trim().length > 8 && !/^暂无|^无$/.test(cs.trim()));
                  const validActions = (chapter.actions || []).filter(a => a && a.trim().length > 4).slice(0, 2);
                  const firstQuote = (chapter.quotes || []).find(qt => qt && qt.trim().length > 6);
                  if (chSummary) extras.push(`章节脉络：${cleanArrowMarks(chSummary)}`);
                  if (firstCase) extras.push(`书中案例：${cleanArrowMarks(firstCase.trim().slice(0, 160))}`);
                  validActions.forEach((act, ai) => extras.push(`${validActions.length > 1 ? `实践建议 ${ai + 1}` : "实践建议"}：${cleanArrowMarks(act.trim().slice(0, 130))}`));
                  if (firstQuote) extras.push(`书中金句：「${cleanArrowMarks(firstQuote.trim().slice(0, 110))}」`);
                  if (extras.length) {
                    const extraBox = h("div", "sb-home-book-extra");
                    extras.forEach(line => extraBox.appendChild(h("p", null, line)));
                    item.appendChild(extraBox);
                  }
                }
              }
              item.appendChild(h("small", null, match ? `《${hit.bookTitle}》 · ${match.book.chapters[match.ci]?.t || ""}` : `《${hit.bookTitle}》`));
              if (match) {
                const actions = h("div", "sb-home-book-actions");
                const btn = h("button", null, "查看知识点") as HTMLButtonElement;
                btn.type = "button";
                btn.onclick = () => openLesson(match, savedTurn.question);
                actions.appendChild(btn);
                if (this.hasBookText(match.book.id)) {
                  const readBtn = h("button", null, "阅读原文") as HTMLButtonElement;
                  readBtn.type = "button";
                  readBtn.onclick = () => {
                    syncState();
                    this.mode = "book";
                    this.currentBookId = match.book.id;
                    this.readJumpCi = match.ci;
                    this.readJumpExact = match.concept.src || "";
                    this.readJumpKw = [hit.k, match.concept.d].filter(Boolean).join(" ") || null;
                    this.detailTab = "read";
                    this.render();
                  };
                  actions.appendChild(readBtn);
                }
                item.appendChild(actions);
              }
              card.appendChild(item);
            });
            if (parsedHits.length === 1 && firstMatched) {
              const fm = firstMatched as NonNullable<ReturnType<typeof locateConcept>>;
              const primaryChapter = fm.book.chapters[fm.ci];
              const siblings = (primaryChapter?.pts || [])
                .map((pt, pi) => ({ pt, pi }))
                .filter(({ pt }) => pt.k !== parsedHits[0].k && pt.d && pt.d.trim().length > 10)
                .slice(0, 2);
              if (siblings.length) {
                const relBox = h("div", "sb-home-book-related");
                relBox.appendChild(h("div", "sb-home-book-related-title", `同章延伸概念 · 《${fm.book.title}》`));
                siblings.forEach(({ pt, pi }) => {
                  const row = h("button", "sb-home-book-related-item") as HTMLButtonElement;
                  row.type = "button";
                  row.appendChild(h("strong", null, pt.k));
                  row.appendChild(h("span", null, cleanArrowMarks(pt.d.trim().slice(0, 100))));
                  row.onclick = () => openLesson({ book: fm.book, ci: fm.ci, pi, concept: pt }, savedTurn.question);
                  relBox.appendChild(row);
                });
                card.appendChild(relBox);
              }
            }
          } else {
            card.appendChild(h("h3", "sb-home-layer-title", trimmed.includes("《") ? "藏书依据" : "历史回答"));
            const body = h("div", "sb-home-result-reply");
            setSafeHtml(body, mdToHtml(cleanArrowMarks(trimmed)));
            card.appendChild(body);
          }
          turn.result.appendChild(card);
        };
        const renderSavedModelLayer = (content: string) => {
          const trimmed = content.trim();
          if (!trimmed) return;
          const card = h("section", "sb-home-result sb-home-model-layer");
          card.appendChild(h("h3", "sb-home-layer-title", "联网补充"));
          const body = h("div", "sb-home-result-reply");
          setSafeHtml(body, mdToHtml(cleanArrowMarks(trimmed)));
          card.appendChild(body);
          turn.result.appendChild(card);
        };
        renderSavedBookLayer(bookAnswer);
        renderSavedModelLayer(modelAnswer);
        const plan = planTurn(savedTurn.question, dialogueState, previous);
        turn.answer = answer;
        turn.localReady = true;
        turn.modelAnswered = Boolean(modelAnswer);
        turn.webAllowed = plan.web;
        turn.bookHits = plan.knowledge ? sameTopic ? previousHits : matchBookEvidence(savedTurn.question, KB.index, plan.primary === "personal" ? 4 : 3) : [];
        dialogueState = commitTurn(dialogueState, plan, answer);
      });
      syncState();
    }

    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.isComposing && e.keyCode !== 229) {
        e.preventDefault();
        const text = input.value.trim();
        if (text) void ask(text, false, { forceWeb: false });
      }
      else if (e.key === "Escape") {
        applyCssProps(panel, { "display": "none" });
        input.blur();
      }
    });
    followBtn.onclick = () => {
      const text = followInput.value.trim();
      if (text) void ask(text, true, { forceWeb: false });
    };
    followInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.isComposing && e.keyCode !== 229) {
        e.preventDefault();
        const text = followInput.value.trim();
        if (text) void ask(text, true, { forceWeb: false });
      }
    });
    resetBtn.onclick = () => {
      if (cancelTypewriter) {
        cancelTypewriter();
        cancelTypewriter = null;
      }
      dialogueState = createState();
      conversation.length = 0;
      thread.replaceChildren();
      activeResult = thread;
      applyCssProps(panel, { "display": "none" });
      applyCssProps(followup, { "display": "none" });
      followInput.value = "";
      input.value = "";
      setChatLayout(false);
      input.focus();
      syncState();
    };
    if (_sbSearchClose) document.removeEventListener("click", _sbSearchClose);
    _sbSearchClose = null;
    return wrap;
  }

  /* ==================== 首页 ==================== */
  private getNickname(): string {
    return (localStorage.getItem("sb-nickname") || "").trim() || "我";
  }
  private setNickname(name: string): void {
    const v = (name || "").trim();
    if (v) localStorage.setItem("sb-nickname", v);
    else localStorage.removeItem("sb-nickname");
  }
  private continueLearning(): void {
    let last: { bid: string; ch?: number } | null = null;
    try {
      last = JSON.parse(localStorage.getItem("sb-last-read") || "null");
    } catch {
      last = null;
    }
    const bid = last && last.bid;
    if (bid && this.books.some((b) => b.id === bid)) {
      this.mode = "book";
      this.currentBookId = bid;
      this.chapterIndex = typeof last!.ch === "number" && last!.ch! >= 0 ? last!.ch! : 0;
      this.conceptIndex = 0;
      this.detailTab = this.hasBookText(bid) ? "read" : "overview";
      this.render();
      return;
    }
    this.mode = "shelf";
    this.render();
  }
  renderHome(root: HTMLElement): void {
    const totalPts = this.books.reduce((n, b) => n + countPoints(b), 0);
    const advisorCount = this.peopleRoster().filter((p) => p.core).length;
    const page = h("div", "sb-home");

    // 0. 日期问候
    const now = new Date();
    const week = ["日", "一", "二", "三", "四", "五", "六"][now.getDay()];
    page.appendChild(h("div", "sb-home-date", `${now.getMonth() + 1} 月 ${now.getDate()} 日 · 星期${week}`));

    // 1. 品牌区
    const brand = h("div", "sb-home-brand");
    const orn = h("div", "sb-home-ornament");
    applyCssProps(orn, { "cursor": "pointer" });
    orn.title = "点击清空搜索并重置首页";
    orn.onclick = () => this.showHomeLanding();
    orn.appendChild(h("span", "dia"));
    brand.appendChild(orn);
    const nameEl = h("span", "sb-home-name", this.getNickname());
    nameEl.title = "点击修改昵称";
    nameEl.onclick = () => {
      const input = document.createElement("input");
      input.className = "sb-home-name-input";
      input.value = this.getNickname();
      input.maxLength = 20;
      input.setAttribute("aria-label", "修改智库昵称");
      const resizeInput = () => {
        const style = getComputedStyle(input);
        const context = document.createElement("canvas").getContext("2d");
        if (!context) return;
        context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
        const spacing = parseFloat(style.letterSpacing) || 0;
        const text = input.value || "我";
        input.style.width = `${Math.ceil(context.measureText(text).width + [...text].length * spacing + 6)}px`;
      };
      input.oninput = () => {
        resizeInput();
        const brandName = this.contentEl.querySelector(".sb-brand-name");
        if (brandName) {
          brandName.textContent = `${input.value.trim() || "我"}的智库`;
          (brandName as HTMLElement).title = brandName.textContent;
        }
      };
      let finished = false;
      const finish = (save: boolean) => {
        if (finished) return;
        finished = true;
        if (save) this.setNickname(input.value);
        this.render();
      };
      input.onkeydown = (e) => {
        if (e.key === "Enter" && !e.isComposing && e.keyCode !== 229) {
          e.preventDefault();
          finish(true);
        } else if (e.key === "Escape") {
          e.preventDefault();
          finish(false);
        }
      };
      input.onblur = () => finish(true);
      nameEl.replaceWith(input);
      resizeInput();
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
    };
    const title = h("h1", "sb-home-title");
    title.appendChild(nameEl);
    title.appendChild(document.createTextNode("的智库"));
    brand.appendChild(title);
    brand.appendChild(h("p", "sb-home-subtitle", "知识在这里积累，思考从这里开始。"));
    page.appendChild(brand);

    // 2. 核心提问区 + 示例问题
    const ask = h("div", "sb-home-ask");
    const askHead = h("div", "sb-home-ask-head");
    askHead.appendChild(h("h2", "sb-home-ask-title", "今天，你在思考什么？"));
    const memLink = h("button", "sb-home-memory-btn") as HTMLButtonElement;
    memLink.type = "button";
    setSafeHtml(memLink, '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 15"/></svg><span>对话记忆</span>');
    memLink.title = "查看与藏书、智囊团的历史提问与对话记忆";
    memLink.onclick = () => { this.mode = "memory"; this.render(); };
    askHead.appendChild(memLink);
    ask.appendChild(askHead);
    const search = this.buildSkillSearch({ placeholder: "输入问题，开始探索……", button: "开始探索", webSearch: true });
    ask.appendChild(search);
    page.classList.toggle("is-chatting", Boolean(this._homeSearchState?.conversation?.length));
    const chips = h("div", "sb-home-chips");
    ask.appendChild(chips);
    // 只展示当前藏书能支撑的问题；题目每次随机抽，显示几个也随机（3~5），再由搜索框宽度决定放得下几个。
    const chipQuota = [3, 3, 4, 4, 4, 5][Math.floor(Math.random() * 6)];
    homeChipsSetup(chips, buildHomeQuestions(shuffleArray(this.books.slice())), search, chipQuota);
    page.appendChild(ask);

    // 3. 个人知识统计（真实数据：将知识点与技能合并升级为实战技能模块）
    const stats = h("div", "sb-home-stats");
    const vaultNotesCount = NOTES_LIBRARY_ENABLED ? listUserVaultNotes(this.app, this.plugin?.settings).length : 0;
    const statData: Array<[string, string, Mode]> = [
      [String(this.skills.length), "技能库", "skills"],
      [String(this.books.length), "藏书", "shelf"],
      ...(NOTES_LIBRARY_ENABLED ? [[String(vaultNotesCount), "笔记库", "notes"] as [string, string, Mode]] : []),
      [String(advisorCount), "顾问", "roundtable"],
    ];
    statData.forEach(([num, label, target]) => {
      const s = h("button", "sb-home-stat") as HTMLButtonElement;
      s.type = "button"; s.setAttribute("aria-label", `查看${label}`);
      if (target === "skills") {
        s.title = `涵盖 ${this.books.length} 本藏书中的 ${totalPts} 个重点知识，点击进入实战技能库`;
      } else if (target === "notes") {
        s.title = `当前 Obsidian 仓库中的 ${vaultNotesCount} 篇个人 Markdown 笔记，点击进入结构化笔记库`;
      }
      s.onclick = () => {
        if (target === "notes") this.notesLibCache = null;
        this.mode = target;
        this.render();
      };
      s.appendChild(h("b", null, num));
      s.appendChild(h("span", null, label));
      stats.appendChild(s);
    });
    page.appendChild(stats);

    // 3.5 与网页版一致：跨书最近摘录与笔记，首页只预览两条。
    const exSec = this.buildHomeExcerptsSection();
    if (exSec) page.appendChild(exSec);

    root.appendChild(page);

  }

  private renderNotesLibrary(content: HTMLElement): void {
    void renderNotesLibraryView({
      app: this.app,
      settings: this.plugin?.settings,
      component: this,
      container: content,
      state: this.notesLibState,
      cachedIndex: this.notesLibCache,
      onIndexLoaded: (idx) => { this.notesLibCache = idx; },
      onAskAi: (note: VaultNoteItem) => {
        this.mode = "home";
        this.render();
        requestAnimationFrame(() => {
          const inp = this.contentEl.querySelector<HTMLInputElement | HTMLTextAreaElement>(".sb-home-ask input, .sb-home-ask textarea, .sb-skill-search input");
          if (inp) {
            inp.value = `结合我的笔记《${note.title}》，帮我提炼核心要点并给出可执行建议`;
            inp.dispatchEvent(new Event("input", { bubbles: true }));
            inp.focus();
          }
        });
      },
      onAskRoundtable: (note: VaultNoteItem) => {
        this.mode = "roundtable";
        this.render();
        requestAnimationFrame(() => {
          const inp = this.contentEl.querySelector<HTMLInputElement | HTMLTextAreaElement>(".sb-rt-input, .tk-input, textarea");
          if (inp) {
            inp.value = `围绕我的笔记《${note.title}》展开多视角复盘与建议`;
            inp.dispatchEvent(new Event("input", { bubbles: true }));
            inp.focus();
          }
        });
      },
      onSearchBooksContext: (question: string) => {
        const q = String(question || "").trim().toLowerCase();
        if (!q || !this.books?.length) return { context: "", bookTitles: [] };
        const terms = q.split(/[\s,，。！？?!；;、]+/).filter((w) => w.length >= 2);
        const scored: Array<{ title: string; snippet: string; score: number }> = [];
        for (const b of this.books) {
          let score = 0;
          const matchedPts: string[] = [];
          if (b.title.toLowerCase().includes(q)) score += 10;
          for (const ch of b.chapters || []) {
            for (const pt of ch.pts || []) {
              const hay = `${pt.k || ""} ${pt.d || ""} ${pt.one || ""}`.toLowerCase();
              let hit = 0;
              for (const t of terms) {
                if (hay.includes(t)) hit += 2;
              }
              if (hit > 0) {
                score += hit;
                if (matchedPts.length < 2) {
                  matchedPts.push(`${pt.k}：${String(pt.one || pt.d || "").slice(0, 120)}`);
                }
              }
            }
          }
          if (score > 0 && matchedPts.length > 0) {
            scored.push({ title: b.title, snippet: matchedPts.join("；"), score });
          }
        }
        scored.sort((a, b) => b.score - a.score);
        const top = scored.slice(0, 3);
        if (!top.length) return { context: "", bookTitles: [] };
        const lines = top.map((x, i) => `${i + 1}. 《${x.title}》：${x.snippet}`);
        return {
          context: `\n\n【智慧书房藏书相关知识点】\n${lines.join("\n")}`,
          bookTitles: top.map((x) => x.title),
        };
      },
      onRequestRerender: () => { this.render(); },
    });
  }

  private buildHomeExcerptsSection(): HTMLElement | null {
    const rawMarks = this.books.flatMap((book) => this.rdAllMarksOf(book.id));
    const allMarks: any[] = [];
    this.rdAnnotationEntries(rawMarks).forEach((entry) => {
      const book = this.books.find((candidate) => candidate.id === entry.mark.bookId);
      if (book) allMarks.push({ ...entry.mark, kind: entry.kind, book });
    });
    if (!allMarks.length) return null;
    const exSec = h("section", "sb-home-ex sb-home-ex-preview");
    const exHead = h("div", "sb-home-ex-head");
    exHead.appendChild(h("span", "sb-home-ex-title", "摘录与笔记"));
    const excerptCount = allMarks.filter(m => m.kind === "excerpt").length;
    const noteCount = allMarks.filter(m => m.kind === "note").length;
    exHead.appendChild(h("span", "sb-home-ex-count", `${excerptCount} 条摘录${noteCount ? ` · ${noteCount} 条笔记` : ""}`));
    const exAll = h("button", "sb-home-ex-all", "查看全部") as HTMLButtonElement;
    exAll.type = "button";
    exAll.onclick = () => this.openAllExcerpts();
    exHead.appendChild(exAll);
    exSec.appendChild(exHead);
    const content = h("div", "sb-home-ex-content");
    const exList = h("div", "sb-home-ex-list");
    allMarks.slice(0, 2).forEach((m) => {
      const card = h("button", "sb-home-ex-item") as HTMLButtonElement;
      card.type = "button";
      card.appendChild(h("span", "sb-home-ex-q", "「" + (m.quote.length > 42 ? m.quote.slice(0, 42) + "…" : m.quote) + "」"));
      if (m.kind === "note" && m.note) card.appendChild(h("span", "sb-home-ex-note", m.note));
      const chT = (m.book.chapters[m.ci] && m.book.chapters[m.ci].t) || ("第 " + (m.ci + 1) + " 章");
      card.appendChild(h("span", "sb-home-ex-src", "《" + m.book.title + "》 · " + chT + (m.origin === "learning" ? " · 拆书笔记" : " · 原文")));
      card.onclick = () => {
        this.currentBookId = m.book.id;
        if (m.origin === "learning") { this.chapterIndex = m.ci; this.conceptIndex = m.pi || 0; this.detailTab = "chapters"; }
        else { this.readJumpCi = m.ci; this.readJumpExact = m.quote; this.detailTab = "read"; }
        this.mode = "book";
        this.render();
      };
      exList.appendChild(card);
    });
    content.appendChild(exList);
    exSec.appendChild(content);
    return exSec;
  }

  private refreshHomeExcerptsInPlace(): void {
    if (this.mode !== "home") return;
    const page = this.contentEl.querySelector<HTMLElement>(".sb-home");
    if (!page) return;
    const existing = page.querySelector<HTMLElement>(".sb-home-ex-preview");
    const next = this.buildHomeExcerptsSection();
    if (existing && next) existing.replaceWith(next);
    else if (existing && !next) existing.remove();
    else if (!existing && next) page.appendChild(next);
  }

  private mountGlobalPet(root: HTMLElement): void {
    const pet = h("aside", "sb-pet-home");
    const button = h("button", "sb-pet-home-toggle") as HTMLButtonElement;
    button.type = "button";
    button.setAttribute("aria-label", "书灵，点击打开伴读，按住拖动");
    button.title = "点击打开伴读 · 按住拖动";
    setSafeHtml(button, '<span class="sb-pet-book" aria-hidden="true"><span class="sb-pet-eye"></span><span class="sb-pet-eye"></span></span><span class="sb-pet-glyph" aria-hidden="true"></span>');
    pet.appendChild(button);
    root.appendChild(pet);
    mountPetDraggable(pet, root, (system, question, tokens) => this.callAI(system, question, tokens), () => {
      if (this.mode !== "book") return null;
      const book = this.books.find((item) => item.id === this.currentBookId);
      if (!book) return null;
      const progressCi = this.reading.progress[book.id]?.ci;
      const firstChapter = book.chapters.findIndex((item) => !/^(译序|序言|前言|导言|引言)/.test(item.t));
      const ci = this.detailTab === "read" ? this.readCi : this.detailTab === "overview" ? (progressCi ?? Math.max(0, firstChapter)) : this.chapterIndex;
      const chapter = book.chapters[ci];
      if (!chapter) return null;
      const originalExcerpt = this.detailTab === "read" && this.readText?.ci === ci ? this.readText.text.slice(0, 6000) : "";
      return { bookId: book.id, bookTitle: book.title, chapterTitle: chapter.t, summary: originalExcerpt ? "" : chapter.summary || "", points: originalExcerpt ? [] : (chapter.pts || []).slice(0, 4).map((point) => `${point.k}：${point.d}`), originalExcerpt, sourceLabel: this.detailTab === "overview" ? (progressCi == null ? "从这一章开始" : "上次读到") : "正在陪读" };
    }, () => { this.mode = "shelf"; this.render(); }, {
      load: (bookId) => loadChatMemories().filter((item) => item.source === "spirit" && item.bookId === bookId && item.petTurn).sort((a, b) => a.timestamp - b.timestamp).map((item) => item.petTurn!),
      save: (reading, turn) => saveChatMemory({ kind: "book", source: "spirit", title: turn.question, preview: turn.mindset.slice(0, 200), bookId: reading.bookId, bookTitle: reading.bookTitle, petTurn: turn })
    });
  }

  /* ==================== 书架 ==================== */
  private async aiClassifyPending(): Promise<void> {
    if (_catBusy) return;
    const pending = this.books.filter((b) => !classifyBook(b));
    if (!pending.length) return;
    _catBusy = true;
    try {
      const info = pending.map((b) => ({ id: b.id, title: b.title, author: b.author, desc: ((b.overview && b.overview.problem) || "").slice(0, 60) }));
      const text = await this.callAI("你是图书馆分类员，只输出 JSON，不要解释。", `把每本书分到且仅分到以下一类：心理学 / 哲学 / 历史 / 商业。\n书籍：${JSON.stringify(info)}\n严格输出 {"cats":[{"id":"书id","cat":"分类"}]}`, 400);
      const j = JSON.parse(text.match(/\{[\s\S]*\}/)![0]);
      let cache: Record<string, string> = {};
      try { cache = JSON.parse(localStorage.getItem("sb-book-cats") || "{}") || {}; } catch { cache = {}; }
      ((j.cats || []) as Array<{ id: string; cat: string }>).forEach((x) => { if (BOOK_CATS.includes(x.cat) && x.id) cache[x.id] = x.cat; });
      localStorage.setItem("sb-book-cats", JSON.stringify(cache));
      if (this.mode === "shelf") this.render();
    } catch { /* AI 不可用时静默，规则兜底 */ }
    _catBusy = false;
  }

  renderActiveScanTask(container: HTMLElement): void {
    const active = this.plugin?.activeDissectWidget;
    if (!active || active.isFinished || active.stage !== "scan") return;

    const wrap = h("section", "sb-pending-shelf-section sb-active-scan-section");
    const head = h("div", "sb-pending-head");
    const titleBox = h("div", "sb-pending-title-box");
    titleBox.appendChild(h("span", "sb-pending-icon", "⚡"));
    titleBox.appendChild(h("h3", "sb-pending-title", "正在处理的书籍"));
    titleBox.appendChild(h("span", "sb-pending-count", "扫描任务 · 独立暂存"));
    head.appendChild(titleBox);
    wrap.appendChild(head);

    const card = h("div", "sb-pending-card sb-active-scan-card");
    const main = h("div", "sb-pending-main");
    const cover = h("div", "sb-pending-book-icon");
    const fallbackIcon = h("span", "sb-pending-fallback-icon", "📖");
    cover.appendChild(fallbackIcon);
    main.appendChild(cover);

    // 异步加载书籍封面（支持提取封面与预置素材）
    const loadCover = async () => {
      let coverSrc: string | null = null;
      if (this.plugin) {
        coverSrc = await this.plugin.resolveBookCoverUrl(active.bookTitle, active.sourceId);
      }
      if (!coverSrc) {
        coverSrc = await this.findPendingCoverSrc({
          sourceId: active.sourceId || "",
          title: active.bookTitle,
          author: "",
          totalChapters: active.totalChapters,
          completedChapters: active.currentChapterIndex,
          updatedAt: new Date().toISOString()
        });
      }
      if (coverSrc && cover.isConnected) {
        const img = document.createElement("img");
        img.className = "sb-pending-book-cover-img";
        img.alt = active.bookTitle;
        img.onload = () => {
          fallbackIcon.remove();
          cover.addClass("has-cover-image");
        };
        img.onerror = () => img.remove();
        img.src = coverSrc;
        cover.appendChild(img);
      }
    };
    loadCover().catch(() => {});

    const info = h("div", "sb-pending-info");
    info.appendChild(h("div", "sb-pending-book-name", `《${active.bookTitle}》`));
    const state = active.isError ? "扫描中断" : active.isPaused ? "扫描已暂停" : "正在后台扫描";
    const pct = active.totalChapters > 0 ? Math.round((active.currentChapterIndex / active.totalChapters) * 100) : 0;
    const progress = active.totalChapters > 0
      ? ` · 第 ${active.currentChapterIndex}/${active.totalChapters} 页 (${pct}%)`
      : "";
    info.appendChild(h("div", "sb-pending-meta sb-active-task-progress", `${state}${progress}`));

    if (active.totalChapters > 0) {
      const track = h("div", "sb-pending-progress-track");
      const fill = h("div", "sb-pending-progress-fill");
      fill.style.width = `${Math.min(100, Math.max(0, pct))}%`;
      track.appendChild(fill);
      info.appendChild(track);
    }

    main.appendChild(info);
    card.appendChild(main);

    const actions = h("div", "sb-pending-actions");
    const openBtn = h("button", "sb-btn-primary sb-pending-resume-btn", "展开工作台") as HTMLButtonElement;
    openBtn.onclick = () => active.expand();
    actions.appendChild(openBtn);
    if (active.isPaused && !active.isError) {
      const resumeBtn = h("button", "sb-btn-ghost", "继续扫描") as HTMLButtonElement;
      resumeBtn.onclick = () => {
        active.isPaused = false;
        active.renderFooter();
        active.onResumeScan?.();
        void this.refresh();
      };
      actions.appendChild(resumeBtn);
    }
    const discardBtn = h("button", "sb-btn-ghost sb-pending-discard-btn", "彻底删除") as HTMLButtonElement;
    discardBtn.onclick = async () => {
      const ok = (window as any).showRetroConfirm
        ? await (window as any).showRetroConfirm({
            title: "终止电子书解析",
            badge: "操作警告",
            items: [
              `正在解析书籍：《${active.bookTitle}》`,
              "取消后将丢弃当前扫描进度与提取文本",
              "如需稍后继续，可点击「暂停扫描」保留进度"
            ],
            question: `确定要彻底取消并终止《${active.bookTitle}》的扫描解析吗？`,
            confirmText: "✦ 彻底删除并终止",
            cancelText: "继续扫描",
            danger: true
          })
        : confirm(`确定要彻底取消并终止《${active.bookTitle}》的扫描解析吗？`);
      if (!ok) return;
      discardBtn.disabled = true;
      await active.onDiscardScan?.();
      active.close();
      void this.refresh();
    };
    actions.appendChild(discardBtn);
    card.appendChild(actions);
    wrap.appendChild(card);
    container.appendChild(wrap);
  }

  updateActiveTaskProgress(): void {
    if (this.mode !== "shelf") return;
    const active = this.plugin?.activeDissectWidget;
    if (!active || active.isFinished) return;
    const selector = active.stage === "scan"
      ? ".sb-active-scan-section .sb-active-task-progress"
      : ".sb-pending-card.is-active-task .sb-active-task-progress";
    const label = this.contentEl.querySelector<HTMLElement>(selector);
    if (!label) return;
    if (active.stage === "scan") {
      const state = active.isError ? "扫描中断" : active.isPaused ? "扫描已暂停" : "正在后台扫描";
      const pct = active.totalChapters > 0 ? Math.round((active.currentChapterIndex / active.totalChapters) * 100) : 0;
      label.textContent = `${state}${active.totalChapters > 0 ? ` · 第 ${active.currentChapterIndex}/${active.totalChapters} 页 (${pct}%)` : ""}`;
      const fill = this.contentEl.querySelector<HTMLElement>(".sb-active-scan-section .sb-pending-progress-fill");
      if (fill) fill.style.width = `${Math.min(100, Math.max(0, pct))}%`;
    } else {
      const state = active.isError ? "拆解中断" : active.isPaused ? "拆解已暂停" : "后台拆解中";
      label.textContent = `${state} · 第 ${active.currentChapterIndex}/${active.totalChapters || 1} 章`;
    }
  }

  async resumePendingDissection(p: PendingDissection, skipRejectedChapterIndex = -1): Promise<void> {
    const active = this.plugin?.activeDissectWidget;
    if (active && !active.isFinished && active.stage === "dissect" && active.bookTitle === p.title) {
      active.expand();
      if (active.isPaused && active.onRetry) {
        active.onRetry();
      }
      return;
    }
    const sourcePath = `${DATA_DIR}/sources/${p.sourceId}.txt`;
    const adapter = this.app.vault.adapter;
    if (await adapter.exists(sourcePath)) {
      new Notice(`⚡ 正在恢复《${p.title}》拆解断点（第 ${p.completedChapters + 1}/${p.totalChapters} 章）…`);
      const text = await adapter.read(sourcePath);
      void this.plugin.startDissectionWorkflow(text, p.title, undefined, undefined, skipRejectedChapterIndex);
    } else {
      new Notice(`未找到《${p.title}》的本地原文存档，请重新导入拆解。`);
    }
  }

  renderPendingDissections(container: HTMLElement): void {
    if (!this.pendingDissections || this.pendingDissections.length === 0) return;

    const wrap = h("section", "sb-pending-shelf-section");
    const head = h("div", "sb-pending-head");
    const titleBox = h("div", "sb-pending-title-box");
    titleBox.appendChild(h("span", "sb-pending-icon", "⚡"));
    titleBox.appendChild(h("h3", "sb-pending-title", "待继续拆解的任务"));
    titleBox.appendChild(h("span", "sb-pending-count", `${this.pendingDissections.length} 本书暂存中`));
    head.appendChild(titleBox);
    wrap.appendChild(head);

    const list = h("div", "sb-pending-grid");
    const active = this.plugin?.activeDissectWidget;
    for (const p of this.pendingDissections) {
      const card = h("div", "sb-pending-card");
      const isActiveNow = active && !active.isFinished && active.stage === "dissect" && active.bookTitle === p.title;
      if (isActiveNow) card.addClass("is-active-task");

      const mainInfo = h("div", "sb-pending-main");
      const coverBox = h("div", "sb-pending-book-icon");
      const fallbackIcon = h("span", "sb-pending-fallback-icon", isActiveNow && !active.isPaused ? "⚡" : "📖");
      coverBox.appendChild(fallbackIcon);
      mainInfo.appendChild(coverBox);

      // 异步读取真实提取的书籍封面
      this.findPendingCoverSrc(p).then((coverSrc) => {
        if (coverSrc) {
          const img = document.createElement("img");
          img.className = "sb-pending-book-cover-img";
          img.alt = p.title;
          img.onload = () => {
            fallbackIcon.remove();
            coverBox.addClass("has-cover-image");
          };
          img.onerror = () => img.remove();
          img.src = coverSrc;
          coverBox.appendChild(img);
        }
      }).catch(() => {});

      const infoBox = h("div", "sb-pending-info");
      const bookTitle = h("div", "sb-pending-book-name", `《${p.title}》`);
      infoBox.appendChild(bookTitle);

      const progressDesc = isActiveNow
        ? (active.isPaused
            ? `拆解已暂停 · 第 ${active.currentChapterIndex}/${active.totalChapters || 1} 章`
            : `后台拆解中 · 第 ${active.currentChapterIndex}/${active.totalChapters || 1} 章`)
        : (p.completedChapters > 0
            ? `已拆解 ${p.completedChapters}/${p.totalChapters} 章 · 断点已保留`
            : `准备拆解 (${p.totalChapters} 章) · 断点已保留`);
      const metaStr = `${p.author ? p.author + " · " : ""}${progressDesc}`;
      const meta = h("div", "sb-pending-meta" + (isActiveNow ? " sb-active-task-progress" : ""), metaStr);
      infoBox.appendChild(meta);
      const contentRejected = /Content Exists Risk|内容被服务商审核拒绝/i.test(p.error || "");
      if (contentRejected && !isActiveNow) {
        infoBox.appendChild(h("div", "sb-pending-meta", "上次请求被 AI 服务商拒绝，请更换服务商后继续"));
      }
      mainInfo.appendChild(infoBox);
      card.appendChild(mainInfo);

      const actions = h("div", "sb-pending-actions");
      if (isActiveNow && !active.isPaused && !active.isError) {
        const expandBtn = h("button", "sb-btn-primary sb-pending-resume-btn sb-pending-open-btn") as HTMLButtonElement;
        setSafeHtml(expandBtn, '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="2.5"/><path d="M9 9h6v6M15 9l-6 6"/></svg><span>展开工作台</span>');
        expandBtn.onclick = () => {
          active.expand();
        };
        actions.appendChild(expandBtn);

        const pauseBtn = h("button", "sb-btn-ghost sb-pending-pause-btn") as HTMLButtonElement;
        setSafeHtml(pauseBtn, '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="4" width="14" height="16" rx="2.5"/><path d="M10 9v6m4-6v6"/></svg><span>暂停拆解</span>');
        pauseBtn.onclick = () => {
          if (active.onCancel) active.onCancel();
        };
        actions.appendChild(pauseBtn);
      } else if (isActiveNow && (active.isPaused || active.isError)) {
        const resumeBtn = h("button", "sb-btn-primary sb-pending-resume-btn", contentRejected ? "展开工作台" : "继续拆解") as HTMLButtonElement;
        resumeBtn.onclick = () => {
          active.expand();
          if (!contentRejected && active.onRetry) active.onRetry();
        };
        actions.appendChild(resumeBtn);
        if (contentRejected && active.onSkipRejectedChapter) {
          const skipBtn = h("button", "sb-btn-ghost", "标记本章未拆解，继续") as HTMLButtonElement;
          skipBtn.onclick = () => active.onSkipRejectedChapter?.();
          actions.appendChild(skipBtn);
        }

        const discardBtn = h("button", "sb-btn-ghost sb-pending-discard-btn", "清空放弃") as HTMLButtonElement;
        discardBtn.onclick = async () => {
          const ok = (window as any).showRetroConfirm
            ? await (window as any).showRetroConfirm({
                title: "清空断点缓存",
                badge: "删除缓存",
                message: `放弃并删除《${p.title}》的拆解断点缓存后，已解析的章节断点将被清除。`,
                question: `确定放弃并删除《${p.title}》的拆解断点缓存吗？`,
                confirmText: "清空放弃",
                cancelText: "保留断点",
                danger: true
              })
            : confirm(`确定放弃并删除《${p.title}》的拆解断点缓存？`);
          if (ok) {
            discardBtn.disabled = true;
            if (active.onDiscard) await active.onDiscard();
            active.close();
            await removePendingDissection(this.app, p.sourceId);
            await this.refresh();
          }
        };
        actions.appendChild(discardBtn);
      } else {
        const resumeBtn = h("button", "sb-btn-primary sb-pending-resume-btn", contentRejected ? "更换服务商后继续" : "继续拆解") as HTMLButtonElement;
        resumeBtn.onclick = async () => {
          resumeBtn.disabled = true;
          resumeBtn.textContent = "正在唤起…";
          await this.resumePendingDissection(p);
          resumeBtn.disabled = false;
          resumeBtn.textContent = contentRejected ? "更换服务商后继续" : "继续拆解";
        };
        actions.appendChild(resumeBtn);
        if (contentRejected && p.failedChapterIndex !== undefined) {
          const skipBtn = h("button", "sb-btn-ghost", "标记本章未拆解，继续") as HTMLButtonElement;
          skipBtn.onclick = async () => {
            skipBtn.disabled = true;
            await this.resumePendingDissection(p, p.failedChapterIndex);
            skipBtn.disabled = false;
          };
          actions.appendChild(skipBtn);
        }

        const discardBtn = h("button", "sb-btn-ghost sb-pending-discard-btn", "清空放弃") as HTMLButtonElement;
        discardBtn.onclick = async () => {
          const ok = (window as any).showRetroConfirm
            ? await (window as any).showRetroConfirm({
                title: "清空断点缓存",
                badge: "删除缓存",
                message: `放弃并删除《${p.title}》的拆解断点缓存后，已解析的章节断点将被清除。`,
                question: `确定放弃并删除《${p.title}》的拆解断点缓存吗？`,
                confirmText: "清空放弃",
                cancelText: "保留断点",
                danger: true
              })
            : confirm(`确定放弃并删除《${p.title}》的拆解断点缓存？`);
          if (ok) {
            discardBtn.disabled = true;
            await removePendingDissection(this.app, p.sourceId);
            this.pendingDissections = await loadPendingDissections(this.app);
            this.render();
          }
        };
        actions.appendChild(discardBtn);
      }

      card.appendChild(actions);
      list.appendChild(card);
    }
    wrap.appendChild(list);
    container.appendChild(wrap);
  }

  renderShelf(root: HTMLElement): void {
    this.renderActiveScanTask(root);
    if (this.pendingDissections && this.pendingDissections.length > 0) {
      this.renderPendingDissections(root);
    }

    // 标题行保留书架名称与视图切换，搜索与分类放在同一工具栏。
    const topRow = h("div", "sb-shelf-top");
    const titleGroup = h("div", "sb-shelf-title-group");
    titleGroup.appendChild(h("h2", null, "你的藏书"));
    const count = h("span", "sb-shelf-count");
    titleGroup.appendChild(count);
    topRow.appendChild(titleGroup);
    const searchInput = h("input", "sb-shelf-search") as HTMLInputElement;
    searchInput.type = "search";
    searchInput.placeholder = "搜索书名";
    searchInput.setAttribute("aria-label", "搜索书名");
    searchInput.value = shelfSearch;
    const refreshShelfSearch = () => {
      shelfSearch = searchInput.value;
      localStorage.setItem("sb-shelf-search", shelfSearch);
      const start = searchInput.selectionStart;
      const end = searchInput.selectionEnd;
      this.render();
      const restored = this.containerEl.querySelector(".sb-shelf-search") as HTMLInputElement | null;
      if (restored) {
        restored.focus();
        if (start !== null && end !== null) restored.setSelectionRange(start, end);
      }
    };
    searchInput.oninput = (event) => { if (!(event as InputEvent).isComposing) refreshShelfSearch(); };
    searchInput.addEventListener("compositionend", refreshShelfSearch);
    const toggle = h("div", "sb-toggle");
    const gridBtn = h("button", "sb-toggle-btn") as HTMLButtonElement;
    gridBtn.setAttribute("aria-label", "宫格视图");
    setSafeHtml(gridBtn, '<svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor"><rect x="0" y="0" width="6" height="6" rx="1.2"/><rect x="8" y="0" width="6" height="6" rx="1.2"/><rect x="0" y="8" width="6" height="6" rx="1.2"/><rect x="8" y="8" width="6" height="6" rx="1.2"/></svg>');
    if (this.shelfView === "grid") gridBtn.classList.add("on");
    gridBtn.onclick = () => this.setViewPref("shelf", "grid");
    const listBtn = h("button", "sb-toggle-btn") as HTMLButtonElement;
    listBtn.setAttribute("aria-label", "列表视图");
    setSafeHtml(listBtn, '<svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor"><rect x="0" y="1" width="14" height="2" rx="1"/><rect x="0" y="6" width="14" height="2" rx="1"/><rect x="0" y="11" width="14" height="2" rx="1"/></svg>');
    if (this.shelfView === "list") listBtn.classList.add("on");
    listBtn.onclick = () => this.setViewPref("shelf", "list");
    toggle.appendChild(gridBtn);
    toggle.appendChild(listBtn);
    topRow.appendChild(toggle);
    root.appendChild(topRow);

    // 分类行：动态提取已有书籍中出现过的分类；如果 0 本书，仅保留「全部」
    const dynamicCats = ["全部"];
    const foundCats = new Set<string>();
    this.books.forEach((b) => {
      const c = classifyBook(b);
      if (c && c !== "全部") foundCats.add(c);
    });
    const PREFERRED_CAT_ORDER = ["方法论", "心理学", "哲学", "历史", "商业", "文学", "科学", "社会学", "艺术"];
    PREFERRED_CAT_ORDER.forEach((c) => {
      if (foundCats.has(c)) {
        dynamicCats.push(c);
        foundCats.delete(c);
      }
    });
    foundCats.forEach((c) => dynamicCats.push(c));

    if (!dynamicCats.includes(shelfCat)) {
      shelfCat = "全部";
      localStorage.setItem("sb-shelf-cat", "全部");
    }

    count.textContent = this.books.length + " 本书";
    const catRow = h("div", "sb-shelf-cats");
    dynamicCats.forEach((c) => {
      const chip = h("button", "sb-cat-chip" + (shelfCat === c ? " on" : ""), c) as HTMLButtonElement;
      chip.onclick = () => {
        if (shelfCat === c) return;
        shelfCat = c;
        localStorage.setItem("sb-shelf-cat", c);
        catRow.querySelectorAll(".sb-cat-chip").forEach((btn) => {
          btn.classList.toggle("on", btn.textContent === c);
        });
        filterShelfCards();
      };
      catRow.appendChild(chip);
    });

    const searchWrap = h("label", "sb-shelf-search-wrap");
    const searchIcon = h("span", "sb-shelf-search-icon");
    setSafeHtml(searchIcon, '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5"/><path d="m12.5 12.5 4 4"/></svg>');
    searchWrap.appendChild(searchIcon);
    searchWrap.appendChild(searchInput);
    catRow.appendChild(searchWrap);
    root.appendChild(catRow);

    if (this.books.length === 0 && this.hasLoadedOnce) {
      const emptySanctuary = h("div", "sb-empty-sanctuary-wrap");
      const emptyCard = h("div", "sb-empty-sanctuary-card");

      const coverCol = h("div", "sb-empty-sanctuary-cover");
      setSafeHtml(coverCol, `
        <div class="sb-empty-cover-inner">
          <div class="sb-empty-cover-sun"></div>
          <div class="sb-empty-cover-glyph">📚</div>
          <div class="sb-empty-cover-name">智慧书斋</div>
          <div class="sb-empty-cover-badge">静候佳作</div>
        </div>
      `);
      emptyCard.appendChild(coverCol);

      const mainCol = h("div", "sb-empty-sanctuary-main");
      mainCol.appendChild(h("div", "sb-empty-sanctuary-kicker", "书斋初辟 · 虚席以待"));
      mainCol.appendChild(h("h2", "sb-empty-sanctuary-title", "智慧书房已就绪，放入你的第一本好书"));
      mainCol.appendChild(h("p", "sb-empty-sanctuary-desc", "挑选本地任意 EPUB、Word (.docx)、TXT、Markdown、HTML 或 PDF 电子书与文档，系统将全自动解析目录结构、提炼核心知识树与论点脉络，并支持 8 位古今先哲智囊团顾问随书深度思辨对话。"));

      const actions = h("div", "sb-empty-sanctuary-actions");
      const importBtn = h("button", "sb-empty-sanctuary-btn") as HTMLButtonElement;
      importBtn.type = "button";
      setSafeHtml(importBtn, "<span>✦</span> 挑选本地好书开始深度拆解");
      importBtn.onclick = () => {
        this.plugin.pickFileToDissect();
      };
      actions.appendChild(importBtn);
      mainCol.appendChild(actions);

      const tip = h("div", "sb-empty-sanctuary-tip", "💡 支持 EPUB / Word (.docx) / TXT / Markdown / HTML / PDF 格式 · 原文与拆解数据 100% 留存在本地 Vault 中，离线安全无泄漏风险");
      mainCol.appendChild(tip);

      emptyCard.appendChild(mainCol);
      emptySanctuary.appendChild(emptyCard);
      root.appendChild(emptySanctuary);
      return;
    }

    // 书籍列表内容容器与无闪过滤逻辑
    const shelfContent = h("div", "sb-shelf-content");
    root.appendChild(shelfContent);

    const emptyNotice = h("div", "sb-empty");
    applyCssProps(emptyNotice, { "display": "none" });
    const emptyNoticeText = h("p", null, "");
    emptyNotice.appendChild(emptyNoticeText);
    shelfContent.appendChild(emptyNotice);

    const filterShelfCards = () => {
      const needle = shelfSearch.trim().toLocaleLowerCase();
      let visibleCount = 0;
      const cards = shelfContent.querySelectorAll<HTMLElement>(".sb-bwrap, .sb-row");
      cards.forEach((card) => {
        const cat = card.getAttribute("data-cat") || "";
        const title = card.getAttribute("data-title") || "";
        const matchCat = (shelfCat === "全部" || cat === shelfCat);
        const matchSearch = (!needle || title.includes(needle));
        if (matchCat && matchSearch) {
          const delaySec = Math.min(visibleCount, 8) * 0.04;
          card.style.removeProperty("animation");
          card.style.setProperty("animation-delay", `${delaySec.toFixed(2)}s`, "important");
          applyCssProps(card, { "display": "" });
          visibleCount++;
        } else {
          applyCssProps(card, { "display": "none" });
        }
      });
      count.textContent = `${visibleCount} 本书`;
      if (visibleCount === 0) {
        applyCssProps(emptyNotice, { "display": "block" });
        emptyNoticeText.textContent = needle
          ? `没有找到书名包含「${shelfSearch.trim()}」的藏书。`
          : `「${shelfCat}」分类下还没有书。`;
      } else {
        applyCssProps(emptyNotice, { "display": "none" });
      }
    };

    searchInput.oninput = () => {
      shelfSearch = searchInput.value;
      localStorage.setItem("sb-shelf-search", shelfSearch);
      filterShelfCards();
    };

    void this.aiClassifyPending();

    if (this.shelfView === "list") {
      const list = h("div", "sb-list");
      [...this.books].reverse().forEach((b, i) => {
        const bCat = classifyBook(b);
        const row = h("div", "sb-row");
        row.setAttribute("data-cat", bCat);
        row.setAttribute("data-title", b.title.toLocaleLowerCase());
        row.style.animationDelay = i * 0.05 + "s";
        const spine = h("div", "sb-spine");
        spine.appendChild(h("span", null, b.title.replace(/[:：·].*/, "").slice(0, 1)));
        spine.style.background = b.color;
        this.applyBookCover(spine, b);
        row.appendChild(spine);
        const main = h("div", "sb-row-main");
        const headRow = h("div", "sb-row-head");
        headRow.appendChild(h("div", "sb-row-title", b.title));
        headRow.appendChild(h("div", "sb-row-author", b.author));
        main.appendChild(headRow);
        const descText = getBookIntro(b);
        if (descText) main.appendChild(h("div", "sb-row-desc", descText));
        main.appendChild(this.renderReadProgressBar(b, true));
        row.appendChild(main);
        const meta = h("div", "sb-row-meta");
        meta.appendChild(h("span", null, `${b.chapters.length} 章`));
        meta.appendChild(h("span", null, `${countPoints(b)} 知识点`));
        const learned = Object.entries(this.learning).filter(([key, value]) => key.startsWith(b.id + ":") && !!value.ownWords?.trim()).length;
        if (learned) meta.appendChild(h("span", null, `${learned} 条随手记`));
        const matchingPending = this.pendingDissections?.find((p) => p.title === b.title || p.sourceId === b.id || (b as any).sourceId === p.sourceId);
        if (matchingPending) {
          const pill = h("button", "sb-shelf-resume-pill") as HTMLButtonElement;
          pill.type = "button";
          setSafeHtml(pill, `<span>⚡</span> 待续 · 第 ${matchingPending.completedChapters}/${matchingPending.totalChapters} 章`);
          pill.title = `点击一键从第 ${matchingPending.completedChapters + 1} 章恢复拆解`;
          pill.onclick = (e) => {
            e.stopPropagation();
            void this.resumePendingDissection(matchingPending);
          };
          meta.appendChild(pill);
        }
        row.appendChild(meta);
        const rowMenu = h("button", "sb-bookmenu", "⋯") as HTMLButtonElement;
        rowMenu.type = "button";
        rowMenu.setAttribute("aria-label", "《" + b.title + "》的更多操作");
        rowMenu.onclick = (e) => { e.stopPropagation(); this.openBookMenu(rowMenu, b); };
        row.appendChild(rowMenu);
        row.onclick = () => {
          this.mode = "book";
          this.currentBookId = b.id;
          this.chapterIndex = 0;
          this.conceptIndex = 0;
          this.detailTab = "overview";
          this.render();
        };
        list.appendChild(row);
      });
      shelfContent.appendChild(list);
      filterShelfCards();
      return;
    }

    // 宫格模式
    const grid = h("div", "sb-grid");
    [...this.books].reverse().forEach((b, i) => {
      const bCat = classifyBook(b);
      const wrapEl = h("div", "sb-bwrap");
      wrapEl.setAttribute("data-cat", bCat);
      wrapEl.setAttribute("data-title", b.title.toLocaleLowerCase());
      const card = h("button", "sb-book") as HTMLButtonElement;
      card.type = "button";
      card.setAttribute("aria-label", "打开《" + b.title + "》");
      card.style.animationDelay = i * 0.06 + "s";
      card.style.setProperty("--cover", b.color);
      const cover = h("div", "sb-book-cover");
      cover.appendChild(h("span", "cover-title", b.title.split(/[：:(（]/)[0]));
      cover.appendChild(h("span", "cover-seal", `${b.chapters.length}章`));
      this.applyBookCover(cover, b);
      card.appendChild(cover);
      const body = h("div", "sb-book-body");
      body.appendChild(h("div", "sb-book-kicker", "藏书 " + String(i + 1).padStart(2, "0")));
      body.appendChild(h("div", "sb-book-title", b.title));
      body.appendChild(h("div", "sb-book-author", b.author));
      const descText = getBookIntro(b);
      if (descText) body.appendChild(h("div", "sb-book-desc", descText));
      body.appendChild(this.renderReadProgressBar(b, false));
      const meta = h("div", "sb-book-meta");
      meta.appendChild(h("span", null, `${countPoints(b)} 知识点`));
      const learned = Object.entries(this.learning).filter(([key, value]) => key.startsWith(b.id + ":") && !!value.ownWords?.trim()).length;
      if (learned) meta.appendChild(h("span", null, `${learned} 条随手记`));
      const matchingPending = this.pendingDissections?.find((p) => p.title === b.title || p.sourceId === b.id || (b as any).sourceId === p.sourceId);
      if (matchingPending) {
        const pill = h("button", "sb-shelf-resume-pill") as HTMLButtonElement;
        pill.type = "button";
        setSafeHtml(pill, `<span>⚡</span> 待续 · 第 ${matchingPending.completedChapters}/${matchingPending.totalChapters} 章`);
        pill.title = `点击一键从第 ${matchingPending.completedChapters + 1} 章恢复拆解`;
        pill.onclick = (e) => {
          e.stopPropagation();
          void this.resumePendingDissection(matchingPending);
        };
        meta.appendChild(pill);
      }
      body.appendChild(meta);
      card.appendChild(body);
      card.onclick = () => {
        this.mode = "book";
        this.currentBookId = b.id;
        this.chapterIndex = 0;
        this.conceptIndex = 0;
        this.detailTab = "overview";
        this.render();
      };
      wrapEl.appendChild(card);
      const menuBtn = h("button", "sb-bookmenu", "⋯") as HTMLButtonElement;
      menuBtn.type = "button";
      menuBtn.setAttribute("aria-label", "《" + b.title + "》的更多操作");
      menuBtn.onclick = (e) => { e.stopPropagation(); this.openBookMenu(menuBtn, b); };
      wrapEl.appendChild(menuBtn);
      grid.appendChild(wrapEl);
    });
    shelfContent.appendChild(grid);
    filterShelfCards();
  }

  /* ==================== 书籍详情页组件 ==================== */
  private mdDiv(text: string): HTMLElement {
    const d = h("div", "sb-md");
    setSafeHtml(d, mdToHtml(text));
    return d;
  }
  private emptyHint(text?: string): HTMLElement {
    const e = h("div", "sb-empty-hint");
    e.appendChild(h("span", "ic", "🕳️"));
    e.appendChild(h("b", null, "尚未生成"));
    if (text) e.appendChild(h("p", null, text));
    return e;
  }
  private accItem(title: string, ico: string | null, bodyNode: HTMLElement, open: boolean): HTMLElement {
    const item = h("div", "sb-acc-item" + (open ? " open" : ""));
    const headEl = h("button", "sb-acc-head");
    if (ico) headEl.appendChild(h("span", "acc-ico", ico));
    headEl.appendChild(h("span", "acc-title", title));
    headEl.onclick = () => item.classList.toggle("open");
    item.appendChild(headEl);
    const body = h("div", "sb-acc-body");
    body.appendChild(bodyNode);
    item.appendChild(body);
    return item;
  }

  /* ==================== 原书阅读（整本阅读 + 高亮批注 + 进度） ==================== */
  private rdReadPath(rel: string): string {
    return `智库/read/${rel}`;
  }
  private chapterJsonCache = new Map<string, any>();
  private async readChapterJson(bookId: string, ci: number): Promise<any | null> {
    const cacheKey = `${bookId}:${ci}`;
    if (this.chapterJsonCache.has(cacheKey)) {
      return this.chapterJsonCache.get(cacheKey);
    }
    const storeCache = (val: any) => {
      if (this.chapterJsonCache.size >= 30) {
        const firstKey = this.chapterJsonCache.keys().next().value;
        if (firstKey !== undefined) this.chapterJsonCache.delete(firstKey);
      }
      this.chapterJsonCache.set(cacheKey, val);
      return val;
    };
    const adapter = this.app.vault.adapter;
    const vaultPath = this.rdReadPath(`${bookId}/${ci}.json`);
    try {
      const raw = await adapter.read(vaultPath);
      return storeCache(JSON.parse(raw));
    } catch {}
    if (bookId === "befa9dd0974a8e145") {
      const bundledPath = `${this.app.vault.configDir}/plugins/${this.plugin.manifest.id}/assets/default-book/read/${bookId}/${ci}.json`;
      try {
        const raw = await adapter.read(bundledPath);
        return storeCache(JSON.parse(raw));
      } catch {}
    }
    return null;
  }
  private hasBookText(bookId: string): boolean {
    return !!(this.readManifest && this.readManifest[bookId] && this.readManifest[bookId].located > 0);
  }
  private async loadReadManifest(): Promise<Record<string, { title: string; chapters: number; located: number; chars: number }> | null> {
    try {
      const raw = await this.app.vault.adapter.read(this.rdReadPath("manifest.json"));
      const j = JSON.parse(raw);
      return j && j.books ? j.books : {};
    } catch {
      return {};
    }
  }
  private rdSave(): void {
    void saveReading(this.app, { v: 1, progress: this.reading.progress, marks: this.reading.marks, bookmarks: this.reading.bookmarks })
      .then(() => {
        try { window.dispatchEvent(new CustomEvent("riyue-zhiku-reading-updated", { detail: { kind: "reading" } })); } catch {}
      })
      .catch((e) => console.warn("阅读数据保存失败", e));
  }
  private rdSaveStudy(): void {
    void saveStudy(this.app, this.study)
      .then(() => {
        try { window.dispatchEvent(new CustomEvent("riyue-zhiku-reading-updated", { detail: { kind: "study" } })); } catch {}
      })
      .catch((e) => console.warn("知识学习标注保存失败", e));
  }
  private rdMarksOf(bookId: string) {
    return this.reading.marks.filter((m) => m.bookId === bookId && m.origin !== "learning");
  }
  private rdStudyMarksOf(bookId: string) {
    return this.study.marks.filter((m) => m.bookId === bookId);
  }
  private rdAllMarksOf(bookId: string) {
    return [...this.rdMarksOf(bookId), ...this.rdStudyMarksOf(bookId)];
  }
  private rdAnnotationEntries(marks:any[]):any[] {
    const groups=new Map<string,any[]>();
    marks.forEach(mark=>{const key=JSON.stringify([mark.bookId,mark.ci,mark.origin||"",mark.pi??"",mark.quote]);const group=groups.get(key)||[];group.push(mark);groups.set(key,group);});
    const entries:any[]=[];
    groups.forEach(group=>{
      const excerptSource=group.filter((m:any)=>m.excerpt===true||!m.note).sort((a:any,b:any)=>(a.excerptTs||a.ts||0)-(b.excerptTs||b.ts||0))[0];
      const noteSource=group.filter((m:any)=>m.note).sort((a:any,b:any)=>(b.noteTs||b.ts||0)-(a.noteTs||a.ts||0))[0];
      const excerpt=!!excerptSource,note=!!noteSource;if(!excerpt&&!note)return;
      const base=noteSource||excerptSource,excerptTs=excerptSource?(excerptSource.excerptTs||excerptSource.ts||base.ts||0):0,noteTs=noteSource?(noteSource.noteTs||noteSource.ts||base.ts||0):0;
      const merged={...base,note:noteSource?.note||"",excerpt,excerptTs:excerptTs||undefined,noteTs:noteTs||undefined},groupTs=Math.max(excerptTs,noteTs);
      if(excerpt)entries.push({mark:merged,kind:"excerpt",createdAt:excerptTs,groupTs});
      if(note)entries.push({mark:merged,kind:"note",createdAt:noteTs,groupTs});
    });
    return entries.sort((a,b)=>b.groupTs-a.groupTs||a.createdAt-b.createdAt||(a.kind==="excerpt"?-1:1));
  }
  private rdAddMark(bookId: string, ci: number, quote: string, note: string, meta?: { origin?: "learning"; pi?: number; paraIdx?: number; paraOffset?: number }): void {
    const marks = meta?.origin === "learning" ? this.study.marks : this.reading.marks;
    const quoteKey=(value:string)=>String(value||"").replace(/\s+/g," ").trim();
    const sameAnchor = (m: any) => {
      if (typeof meta?.paraIdx === "number" && typeof m.paraIdx === "number") {
        if (m.paraIdx !== meta.paraIdx) return false;
        if (typeof meta?.paraOffset === "number" && typeof m.paraOffset === "number" && Math.abs(m.paraOffset - meta.paraOffset) > 2) return false;
      }
      return true;
    };
    const group=marks.filter(m=>m.bookId===bookId&&m.ci===ci&&quoteKey(m.quote)===quoteKey(quote)&&m.origin===meta?.origin&&m.pi===meta?.pi&&sameAnchor(m)),now=Date.now();
    if(group.length){const entries=this.rdAnnotationEntries(group),excerptEntry=entries.find(x=>x.kind==="excerpt"),noteEntry=entries.find(x=>x.kind==="note"),base=noteEntry?.mark||excerptEntry?.mark||group[0];const excerpt=!!excerptEntry||!note,excerptTs=excerptEntry?.createdAt||((!note&&excerpt)?now:undefined),noteTs=noteEntry?.createdAt||(note?now:undefined),updated=[...marks.filter(m=>!group.includes(m)),{...base,id:noteEntry?.mark.id||excerptEntry?.mark.id||base.id,bookId,ci,quote:base.quote||quote,note:note||noteEntry?.mark.note||"",excerpt,excerptTs,noteTs,ts:now,...meta}];if(meta?.origin==="learning")this.study.marks=updated as any;else this.reading.marks=updated as any;}
    else marks.push({ id: "m" + now + "_" + Math.random().toString(36).slice(2, 6), bookId, ci, quote, note: note || "", excerpt: !note, excerptTs:note?undefined:now,noteTs:note?now:undefined,ts:now, ...meta } as any);
    if(meta?.origin==="learning")this.rdSaveStudy();else this.rdSave();
  }
  private rdUpdateNote(id: string, note: string): void {
    const m = [...this.reading.marks, ...this.study.marks].find((x) => x.id === id);
    if (m) { m.note = note; if(m.origin==="learning")this.rdSaveStudy();else this.rdSave(); }
  }
  private rdRemoveMark(id: string): void {
    if(this.study.marks.some((m)=>m.id===id)){this.study.marks=this.study.marks.filter((m)=>m.id!==id);this.rdSaveStudy();}
    else{this.reading.marks = this.reading.marks.filter((m) => m.id !== id);this.rdSave();}
  }
  private rdRemoveMarkPart(mark: { id:string; bookId:string; ci:number; quote:string; note?:string; excerpt?:boolean; origin?:"learning"; pi?:number }, part:"note"|"excerpt"): void {
    const marks=mark.origin==="learning"?this.study.marks:this.reading.marks;
    const group=marks.filter(m=>m.bookId===mark.bookId&&m.ci===mark.ci&&m.quote===mark.quote&&m.origin===mark.origin&&m.pi===mark.pi);
    if(!group.length)return;
    const excerptEntry=group.filter(m=>m.excerpt===true||!m.note).sort((a,b)=>(a.excerptTs||a.ts||0)-(b.excerptTs||b.ts||0))[0],noteEntry=group.filter(m=>m.note).sort((a,b)=>(b.noteTs||b.ts||0)-(a.noteTs||a.ts||0))[0],hasExcerpt=!!excerptEntry;
    const updated=marks.filter(m=>!group.includes(m));
    if(part==="excerpt"&&noteEntry)updated.push({...noteEntry,excerpt:false,excerptTs:undefined,ts:Date.now()});
    if(part==="note"&&hasExcerpt)updated.push({...((noteEntry||excerptEntry)),note:"",excerpt:true,excerptTs:excerptEntry.excerptTs||excerptEntry.ts,noteTs:undefined,ts:Date.now()});
    if(mark.origin==="learning")this.study.marks=updated;else this.reading.marks=updated;
    if(mark.origin==="learning")this.rdSaveStudy();else this.rdSave();
    if(this.mode==="home")this.refreshHomeExcerptsInPlace();
  }
  private rdSaveProgress(bookId: string, ci: number, pos: number): void {
    this.reading.progress[bookId] = { ci, pos, ts: Date.now() };
    this.rdSave();
  }
  private rdScrollHost(el: HTMLElement): HTMLElement {
    // 找「真正在滚动」的祖先：overflow auto/scroll 且确有溢出；找不到则回退原选择
    let n: HTMLElement | null = el;
    while (n && n !== document.body) {
      const cs = getComputedStyle(n);
      if ((cs.overflowY === "auto" || cs.overflowY === "scroll") && n.scrollHeight > n.clientHeight + 2) return n;
      n = n.parentElement;
    }
    return (el.closest(".sb-content") as HTMLElement) || (el.closest(".sb-reader") as HTMLElement) || el;
  }

  private setBookDirectoryHidden(layout: HTMLElement, hidden: boolean): void {
    this.bookDirHidden = hidden;
    layout.classList.toggle("dir-collapsed", hidden);
    const mainHost = layout.closest<HTMLElement>(".sb-book-main");
    if (mainHost) mainHost.classList.toggle("sb-dir-is-collapsed", hidden);
    const directory = layout.querySelector<HTMLElement>(".sb-book-directory, .sb-ch-toc");
    if (directory) {
      directory.inert = hidden;
      directory.setAttribute("aria-hidden", String(hidden));
      applyCssProps(directory, { "display": hidden ? "none" : "" });
    }
    const reopen = layout.querySelector<HTMLButtonElement>(".sb-dir-reopen");
    if (reopen) reopen.hidden = !hidden;
    if (hidden && directory?.contains(document.activeElement)) reopen?.focus();
    else if (!hidden && document.activeElement === reopen) directory?.querySelector<HTMLElement>("summary, button")?.focus();
  }

  private bookDirectoryReopen(layout: HTMLElement): HTMLButtonElement {
    const button = h("button", "sb-btn-ghost sb-dir-reopen") as HTMLButtonElement;
    button.type = "button";
    setSafeHtml(button, '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16M13 9l3 3-3 3"/></svg>');
    button.title = "展开章节目录";
    button.setAttribute("aria-label", "展开章节目录");
    button.hidden = !this.bookDirHidden;
    button.onclick = () => this.setBookDirectoryHidden(layout, false);
    return button;
  }

  renderReader(root: HTMLElement, book: Book): void {
    if (this.hasBookText(book.id)) {
      let startCi = 0;
      const prog = this.reading.progress[book.id];
      this.rdJumping = !!this.readJumpKw || !!this.readJumpExact;
      if (this.readJumpCi !== null && this.readJumpCi >= 0 && this.readJumpCi < book.chapters.length) {
        startCi = this.readJumpCi;
        this.readJumpCi = null;
      } else if (prog && typeof prog.ci === "number" && prog.ci >= 0 && prog.ci < book.chapters.length) {
        startCi = prog.ci;
      }
      this.readCi = startCi;
    }

    const reader = h("div", "sb-reader");
    root.appendChild(reader);

    // 本章阅读进度（细线 + 文字）
    const progLine = h("div", "sb-reader-progressline");
    progLine.appendChild(h("div", "sb-reader-progressfill"));
    progLine.appendChild(h("span", "sb-reader-progresstext", ""));
    reader.appendChild(progLine);

    // 与网页版相同：章节目录常驻在正文左侧，复用 book-directory 模块保证与「重点知识」像素级一致
    const cols = h("div", "sb-reader-cols sb-reader-with-directory" + (this.bookDirHidden ? " dir-collapsed" : ""));
    cols.appendChild(this.bookDirectoryReopen(cols));
    const body = h("div", "sb-reader-body");
    const { directory, metrics } = buildBookDirectory({
      chapters: book.chapters,
      activeIndex: this.readCi,
      hidden: this.bookDirHidden,
      ariaLabel: "原书章节目录",
      onFold: () => this.setBookDirectoryHidden(cols, true),
      onSelect: (i, chapterList) => {
        this.readCi = i;
        chapterList.querySelectorAll<HTMLButtonElement>("button").forEach((b, bi) => {
          b.classList.toggle("active", bi === i);
          if (bi === i) b.setAttribute("aria-current", "page");
          else b.removeAttribute("aria-current");
        });
        void this.rdShowChapter(book, body);
      }
    });
    cols.style.setProperty("--sb-dir-w", metrics.dynamicDirWidth);
    cols.appendChild(directory);
    const initFs = this.getReaderFontSize();
    body.style.setProperty("--rd-fs", `${initFs}px`);
    body.style.fontSize = `${initFs}px`;
    cols.appendChild(body);
    reader.appendChild(cols);

    if (this.hasBookText(book.id)) {
      const cached = this.chapterJsonCache.get(`${book.id}:${this.readCi}`);
      if (cached && typeof cached.text === "string") {
        // 已缓存章节同步直出，切换回「阅读原著」零闪烁
        this.readText = {
          ci: this.readCi,
          t: cached.t || book.chapters[this.readCi]?.t || "",
          text: cached.text,
          blocks: Array.isArray(cached.blocks) ? cached.blocks : null
        };
        this.rdRenderText(body, book);
        this.rdRenderChapterToc();
        this.rdUpdateProgress(book, 0);
        const prog = this.reading?.progress?.[book.id];
        if (prog && prog.ci === this.readCi && typeof prog.pos === "number" && prog.pos > 0) {
          requestAnimationFrame(() => {
            if (!body.isConnected) return;
            const liveHost = this.rdScrollHost(body);
            const max = liveHost.scrollHeight - liveHost.clientHeight;
            if (max > 0 && !this.rdJumping) liveHost.scrollTop = prog.pos * max;
          });
        }
        this.rdBindSelection(body, book);
      } else {
        body.appendChild(h("div", "sb-reader-loading", "正在翻开这一章…"));
        void this.rdShowChapter(book, body);
      }
    } else {
      const isDemoBook = book.id === "befa9dd0974a8e145";
      const no = h("div", "glow-card sb-reader-no");
      no.dataset.variant = "section";
      no.dataset.hover = "none";
      setCssTextSafe(no, "max-width:460px;margin:48px auto;padding:26px 24px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:10px;");
      no.appendChild(h("span", "ic", "📖"));
      no.appendChild(h("b", null, isDemoBook ? "内置演示样书（不含版权原文）" : "本书暂未包含原文正文"));
      no.appendChild(
        h(
          "p",
          null,
          isDemoBook
            ? `《${book.title}》为内置开箱体验样书，用于演示 AI 拆书效果（含 ${book.chapters.reduce((s, c) => s + (c.pts?.length || 0), 0)} 条重点知识与 ${book.skills?.length || 0} 项技能），因版权规范不包含原书正文。导入您自己的 EPUB / PDF / TXT 电子书后，即可在此享受完整原著沉浸阅读。`
            : "当前书籍仅包含拆解后的重点知识与技能。导入您自己的 EPUB / PDF / TXT 电子书后，即可在此阅读完整原著。"
        )
      );
      const actRow = h("div", null);
      setCssTextSafe(actRow, "display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-top:6px;");
      const toPointsBtn = h("button", "gradient-glow-btn", "去查看「重点知识」→") as HTMLButtonElement;
      toPointsBtn.type = "button";
      toPointsBtn.dataset.variant = "primary";
      toPointsBtn.dataset.size = "sm";
      toPointsBtn.dataset.particle = "off";
      toPointsBtn.onclick = () => {
        this.detailTab = "chapters";
        this.chapterIndex = Math.max(0, Math.min(this.readCi, book.chapters.length - 1));
        this.render();
      };
      const importBtn = h("button", "gradient-glow-btn", "+ 导入我的电子书") as HTMLButtonElement;
      importBtn.type = "button";
      importBtn.dataset.variant = "secondary";
      importBtn.dataset.size = "sm";
      importBtn.dataset.particle = "off";
      importBtn.onclick = () => this.plugin.pickFileToDissect();
      actRow.append(toPointsBtn, importBtn);
      no.appendChild(actRow);
      body.appendChild(no);
    }
  }

  private rdChapterRequest = 0;

  private getReaderFontSize(): number {
    const saved = Number(localStorage.getItem("sb-reader-fs"));
    return Number.isFinite(saved) && saved >= 15 && saved <= 28 ? saved : 20;
  }

  private setReaderFontSize(nextSize: number): void {
    const clamped = Math.max(15, Math.min(28, Math.round(nextSize)));
    localStorage.setItem("sb-reader-fs", String(clamped));
    const body = this.containerEl.querySelector<HTMLElement>(".sb-reader-body");
    if (body) {
      body.style.setProperty("--rd-fs", `${clamped}px`);
      body.style.fontSize = `${clamped}px`;
    }
    const chPanel = this.containerEl.querySelector<HTMLElement>(".sb-ch-panel");
    if (chPanel) {
      chPanel.style.setProperty("--rd-fs", `${clamped}px`);
    }
    this.containerEl.querySelectorAll<HTMLElement>(".sb-reader-fs-val").forEach((label) => {
      label.textContent = `${clamped}`;
    });
  }
  private async rdShowChapter(book: Book, bodyEl?: HTMLElement, picker?: HTMLSelectElement, prevBtn?: HTMLButtonElement, nextBtn?: HTMLButtonElement): Promise<void> {
    const request = ++this.rdChapterRequest;
    const bid = book.id;
    const ci = this.readCi;
    if (!bodyEl) bodyEl = document.querySelector(".sb-reader-body") as HTMLElement;
    if (!picker) picker = document.querySelector(".sb-reader-select select") as HTMLSelectElement;
    if (!prevBtn) prevBtn = document.querySelector('[data-nav="prev"]') as HTMLButtonElement;
    if (!nextBtn) nextBtn = document.querySelector('[data-nav="next"]') as HTMLButtonElement;
    if (picker) picker.value = String(ci);

    const findButtons = () => {
      const live = this.contentEl ? Array.from(this.contentEl.querySelectorAll<HTMLButtonElement>(".sb-book-directory [data-chapter]")) : [];
      if (live.length) return live;
      return Array.from(document.querySelectorAll<HTMLButtonElement>(".sb-book-directory [data-chapter]"));
    };
    findButtons().forEach((button) => {
      const active = Number(button.dataset.chapter) === ci;
      button.classList.toggle("active", active);
      if (active) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    });
    if (prevBtn) prevBtn.disabled = ci <= 0;
    if (nextBtn) nextBtn.disabled = ci >= book.chapters.length - 1;
    // 顶栏与章末导航统一刷新禁用态
    document.querySelectorAll("[data-nav]").forEach((b) => {
      const btn = b as HTMLButtonElement;
      btn.disabled = btn.getAttribute("data-nav") === "prev"
        ? ci <= 0 : ci >= book.chapters.length - 1;
    });
    if (!bodyEl) return;
    const host = this.rdScrollHost(bodyEl);
    if (this.readText && this.readText.ci !== ci && host.scrollHeight > host.clientHeight) {
      this.rdSaveProgress(bid, this.readText.ci, host.scrollTop / Math.max(1, host.scrollHeight - host.clientHeight));
    }
    let nextText: typeof this.readText;
    try {
      const j = await this.readChapterJson(bid, ci);
      nextText = j && typeof j.text === "string"
        ? { ci, t: j.t || book.chapters[ci].t, text: j.text, blocks: Array.isArray(j.blocks) ? j.blocks : null }
        : { ci, t: book.chapters[ci].t, text: "", blocks: null };
    } catch {
      nextText = { ci, t: book.chapters[ci].t, text: "", blocks: null };
    }
    if (request !== this.rdChapterRequest || !bodyEl.isConnected || this.readCi !== ci) return;
    this.readText = nextText;
    this.rdRenderText(bodyEl, book);
    this.rdRenderChapterToc();
    this.rdUpdateProgress(book, 0);
    host.scrollTop = 0;
    const prog = this.reading.progress[bid];
    if (prog && prog.ci === ci && typeof prog.pos === "number" && prog.pos > 0) {
      const t = this.readText.t;
      const restore = () => {
        const liveBody = document.querySelector(".sb-reader-body") as HTMLElement | null;
        if (!liveBody || !liveBody.isConnected) return;
        const chTitle = liveBody.querySelector(".sb-reader-chapter-title");
        if (!chTitle || (chTitle.getAttribute("data-full-title") || chTitle.textContent) !== t) return;
        const liveHost = this.rdScrollHost(liveBody);
        const max = liveHost.scrollHeight - liveHost.clientHeight;
        if (max > 0 && !this.rdJumping) liveHost.scrollTop = prog.pos * max;
      };
      requestAnimationFrame(restore);
      setTimeout(restore, 200);
      setTimeout(restore, 500);
    }
    this.rdBindSelection(bodyEl, book);
  }

  private rdRenderText(bodyEl: HTMLElement, book: Book): void {
    bodyEl.replaceChildren();
    const text = this.readText;
    if (!text) return;
    const { main, sub } = parseChapterTitle(text.t);
    const headerEl = h("header", "sb-reader-chapter-header");
    const mainTitleEl = h("h3", "sb-reader-chapter-title", main);
    mainTitleEl.setAttribute("data-full-title", text.t);
    headerEl.appendChild(mainTitleEl);
    if (sub) {
      const subTitleEl = h("div", "sb-reader-chapter-subtitle", sub);
      headerEl.appendChild(subTitleEl);
    }
    const decLine = h("div", "sb-reader-chapter-divider");
    headerEl.appendChild(decLine);
    bodyEl.appendChild(headerEl);

    if (!text.text) {
      const emptyBox = h("div", "glow-card sb-reader-no");
      emptyBox.dataset.variant = "section";
      emptyBox.dataset.hover = "none";
      setCssTextSafe(emptyBox, "max-width:440px;margin:28px auto;padding:22px 20px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:8px;");
      emptyBox.appendChild(h("b", null, "本章节暂未包含原文正文"));
      emptyBox.appendChild(h("p", null, "内置演示样书因版权规范仅提供 AI 拆解后的「重点知识」与「技能库」；导入您自己的电子书即可阅读完整原著。"));
      const goPts = h("button", "gradient-glow-btn", "查看本章「重点知识」→") as HTMLButtonElement;
      goPts.type = "button";
      goPts.dataset.variant = "primary";
      goPts.dataset.size = "sm";
      goPts.dataset.particle = "off";
      goPts.onclick = () => {
        this.detailTab = "chapters";
        this.chapterIndex = Math.max(0, Math.min(this.readCi, book.chapters.length - 1));
        this.render();
      };
      emptyBox.appendChild(goPts);
      bodyEl.appendChild(emptyBox);
      return;
    }
    const H2_RE = /^(第[一二三四五六七八九十0-9]+[节部卷篇讲回幕]|([一二三四五六七八九十百]+[、.．])|\d+[、.．])\s*([^\n。！？!?]+)$/;
    const H3_RE = /^(\d+\.\d+(?:\.\d+)?|[（(][一二三四五六七八九十0-9]+[）)]|【[^】]+】)\s*([^\n。！？!?]+)?$/;
      const marks = this.rdMarksOf(book.id).filter((m) => m.ci === this.readCi && m.origin !== "learning");
    const blocks = text.blocks && text.blocks.length ? text.blocks : null;
    const cleanedRaw = cleanLeadingChapterTitle(text.text, text.t);
    const unwrapped = unwrapChineseParagraphs(cleanedRaw);
    let paras = blocks
      ? blocks.filter((b) => b.k !== "toc").map((b) => unwrapChineseParagraphs(cleanLeadingChapterTitle(String(b.t).trim(), text.t)))
      : unwrapped.split(/\n\n+/);
    paras = paras
      .map((p, idx) => (idx === 0 ? cleanLeadingChapterTitle(p, text.t) : p))
      .filter((p) => p && p.trim().length > 0);
    const hitCands = this.readJumpKw ? kwCandidates(this.readJumpKw) : [];
    const exact = this.readJumpExact;
    let hitParaIdx = -1;
    let hitWord: string | null = null;
    if (exact) {
      const ts = paras.map((r) => r.trim());
      const STRIP_PUNCT_RE = /[\s，,。\.、；;：:！？!?“”"‘’'「」『』（）()《》—\-…·]/;
      const normalizeWithMap = (s: string) => {
        let norm = "";
        const map: number[] = [];
        for (let i = 0; i < s.length; i++) {
          if (!STRIP_PUNCT_RE.test(s[i])) {
            norm += s[i];
            map.push(i);
          }
        }
        return { norm, map };
      };
      const normExact = normalizeWithMap(exact).norm;
      // 1) 优先忽略标点空格做整句精确匹配，映射回原文完整句段（高亮整句而非碎片）
      if (normExact.length >= 6) {
        for (let i = 0; i < ts.length; i++) {
          const { norm, map } = normalizeWithMap(ts[i]);
          const pos = norm.indexOf(normExact);
          if (pos >= 0) {
            const origStart = map[pos];
            const origEnd = map[pos + normExact.length - 1] + 1;
            hitParaIdx = i;
            hitWord = ts[i].slice(origStart, origEnd);
            break;
          }
        }
      }
      // 2) 若整句有轻微删改，则按去标点前缀/中段片段定位并映射回原文真实句段
      if (hitParaIdx < 0 && normExact.length >= 8) {
        const slices: string[] = [];
        for (const cut of [24, 18, 14, 10, 8]) {
          if (normExact.length >= cut) slices.push(normExact.slice(0, cut));
        }
        for (const start of [6, 12, 20, 30]) {
          if (normExact.length >= start + 10) slices.push(normExact.slice(start, start + 12));
        }
        for (const seg of slices) {
          if (hitParaIdx >= 0) break;
          for (let i = 0; i < ts.length; i++) {
            const { norm, map } = normalizeWithMap(ts[i]);
            const pos = norm.indexOf(seg);
            if (pos >= 0) {
              const origStart = map[pos];
              const origEnd = map[pos + seg.length - 1] + 1;
              hitParaIdx = i;
              hitWord = ts[i].slice(origStart, origEnd);
              break;
            }
          }
        }
      }
      this.readJumpExact = null;
    }
    if (hitParaIdx < 0 && hitCands.length) {
      let best = 0;
      paras.forEach((raw, i) => {
        const t = raw.trim();
        if (!t) return;
        let score = 0;
        let w: string | null = null;
        hitCands.forEach((c) => { if (t.includes(c)) { score += c.length >= 6 ? 4 : c.length >= 4 ? 3 : c.length >= 3 ? 2 : 1; if (!w || c.length > w.length) w = c; } });
        if (score > best) { best = score; hitParaIdx = i; hitWord = w; }
      });
    }
    let hitEl: HTMLElement | null = null;
    let unitIdx = -1;   // 与 paras 对齐的序号（toc 块不计入）
    const matchedLegacyMarkIds = new Set<string>();
    const emit = (idx: number, cls: string, txt: string, tag: string) => {
      const el = h(tag, cls);
      el.dataset.rdParaIdx = String(idx);
      const usedHit = (idx === hitParaIdx && hitWord) ? hitWord : null;
      this.rdFillPara(el, txt, marks, usedHit || undefined, idx, matchedLegacyMarkIds);
      if (usedHit) {
        const markEl = el.querySelector<HTMLElement>("mark.sb-reader-hit");
        if (markEl) {
          hitEl = markEl;
        } else {
          hitEl = el;
          el.classList.add("sb-reader-hit-para");
        }
      }
      bodyEl.appendChild(el);
    };
    if (blocks) {
      blocks.forEach((b) => {
        if (b.k === "toc") {
          const wrap = h("div", "sb-reader-toc");
          const lab = h("button", "sb-reader-toc-label", "大纲") as HTMLButtonElement;
          lab.type = "button";
          lab.setAttribute("aria-expanded", "false");
          lab.onclick = () => {
            const collapsed = wrap.classList.toggle("collapsed");
            lab.setAttribute("aria-expanded", String(!collapsed));
          };
          wrap.classList.add("collapsed");
          wrap.appendChild(lab);
          const ol = h("ol", "sb-reader-toc-list");
          (b.items || []).forEach((it) => {
            const li = document.createElement("li");
            li.textContent = it;
            ol.appendChild(li);
          });
          wrap.appendChild(ol);
          bodyEl.appendChild(wrap);
          return;
        }
        if (b.k === "h2") { emit(unitIdx, "sb-reader-h2", b.t, "h4"); unitIdx++; return; }
        if (b.k === "h3") { emit(unitIdx, "sb-reader-h3", b.t, "h5"); unitIdx++; return; }
        if (b.k === "box") { emit(unitIdx, "sb-reader-box", b.t, "p"); unitIdx++; return; }
        if (b.k === "fig") {
          // 图表：优先显示从源 PDF 裁出的原图；支持点击全屏高清放大查看
          const wrap = h("div", "sb-reader-fig");
          if (b.img) {
            const im = document.createElement("img");
            im.className = "sb-reader-fig-img";
            try {
              im.src = this.app.vault.adapter.getResourcePath(this.rdReadPath(`${book.id}/${b.img}`));
            } catch { /* 忽略：取不到资源路径时只显示文字 */ }
            im.alt = b.cap || "原书插图";
            im.title = "点击放大查看高清原图";
            im.onclick = () => this.openReaderImageLightbox(im.src, b.cap || "");
            wrap.appendChild(im);
          }
          if (b.cap) wrap.appendChild(h("div", "sb-reader-fig-cap", b.cap));
          if (b.t) {
            const pre = document.createElement("pre");
            pre.className = "sb-reader-fig-body";
            pre.textContent = b.t;
            wrap.appendChild(pre);
          }
          wrap.appendChild(h("div", "sb-reader-fig-note",
            b.img ? "点击图片可全屏放大查看细节"
                  : "图表内文字（版式无法完全还原，原文照录，供核对）"));
          bodyEl.appendChild(wrap);
          unitIdx++;
          return;
        }
        if (b.k === "terms") {
          // 术语表：多列紧凑排（像原书的分栏术语表）
          const ul = h("ul", "sb-reader-terms");
          String(b.t).split("\n").forEach((x) => {
            const t = x.trim(); if (!t) return;
            const li = document.createElement("li"); li.textContent = t; ul.appendChild(li);
          });
          bodyEl.appendChild(ul);
          unitIdx++;
          return;
        }
        if (b.k === "cap") { emit(unitIdx, "sb-reader-cap", b.t, "p"); unitIdx++; return; }
        if (b.k === "figfrag") { emit(unitIdx, "sb-reader-figfrag", b.t, "p"); unitIdx++; return; }
        if (b.k === "aside") { emit(unitIdx, "sb-reader-aside", b.t, "p"); unitIdx++; return; }
        if (b.k === "quote") { emit(unitIdx, "sb-reader-quote", b.t, "blockquote"); unitIdx++; return; }
        if (b.k === "li") {
          const ul = h("ul", "sb-reader-li");
          String(b.t).split("\n").forEach((x) => { const li = document.createElement("li"); li.textContent = x; ul.appendChild(li); });
          bodyEl.appendChild(ul);
          unitIdx++;
          return;
        }
        const bt = String(b.t).trim();
        if (H2_RE.test(bt) && bt.length <= 40) {
          emit(unitIdx, "sb-reader-h2", bt, "h4");
          unitIdx++;
          return;
        }
        if (H3_RE.test(bt) && bt.length <= 40) {
          emit(unitIdx, "sb-reader-h3", bt, "h5");
          unitIdx++;
          return;
        }
        if ((bt.startsWith("——") || bt.startsWith("——")) && bt.length <= 60) {
          emit(unitIdx, "sb-reader-epigraph", bt, "p");
          unitIdx++;
          return;
        }
        emit(unitIdx, "sb-reader-p", b.t, "p");
        unitIdx++;
      });
    } else {
      paras.forEach((t, i) => {
        if (!t) return;
        const figMatch = /^\[\[FIG:([^|\]]+)(?:\|([^\]]*))?\]\]$/.exec(t.trim());
        if (figMatch) {
          const relImg = figMatch[1].trim();
          const cap = (figMatch[2] || "").trim();
          const wrap = h("div", "sb-reader-fig");
          const im = document.createElement("img");
          im.className = "sb-reader-fig-img";
          try {
            im.src = this.app.vault.adapter.getResourcePath(this.rdReadPath(`${book.id}/${relImg}`));
          } catch {}
          im.alt = cap || "原书插图";
          im.title = "点击放大查看高清原图";
          im.onclick = () => this.openReaderImageLightbox(im.src, cap);
          im.onerror = () => { applyCssProps(wrap, { "display": "none" }); };
          wrap.appendChild(im);
          if (cap) wrap.appendChild(h("div", "sb-reader-fig-cap", cap));
          bodyEl.appendChild(wrap);
          return;
        }
        const trimmed = t.trim();
        if (H2_RE.test(trimmed) && trimmed.length <= 40) {
          emit(i, "sb-reader-h2", trimmed, "h4");
          return;
        }
        if (H3_RE.test(trimmed) && trimmed.length <= 40) {
          emit(i, "sb-reader-h3", trimmed, "h5");
          return;
        }
        if ((trimmed.startsWith("——") || trimmed.startsWith("——")) && trimmed.length <= 60) {
          emit(i, "sb-reader-epigraph", trimmed, "p");
          return;
        }
        emit(i, "sb-reader-p", t, "p");
      });
    }
    // 章末导航：上一章 / 下一章（带目标章名，醒目、可点）
    const foot = h("div", "sb-reader-footnav");
    const mkNav = (dir: number) => {
      const ti = this.readCi + dir;
      const btn = h("button", "sb-btn-ghost sb-reader-footnav-btn" + (dir < 0 ? " rd-prev" : " rd-next")) as HTMLButtonElement;
      btn.setAttribute("data-nav", dir < 0 ? "prev" : "next");
      btn.appendChild(h("span", "lbl", dir < 0 ? "上一章" : "下一章"));
      btn.disabled = !book.chapters[ti];
      btn.onclick = () => { if (book.chapters[ti]) { this.readCi = ti; void this.rdShowChapter(book); } };
      return btn;
    };
    foot.appendChild(mkNav(-1));
    foot.appendChild(mkNav(1));
    bodyEl.appendChild(foot);
    this.readJumpKw = null;
    if (hitEl) {
      const el = hitEl;
      const scrollHitToCenter = () => {
        if (!el.isConnected) return;
        el.scrollIntoView({ block: "center", behavior: "smooth" });
      };
      requestAnimationFrame(() => requestAnimationFrame(scrollHitToCenter));
      window.setTimeout(scrollHitToCenter, 220);

      // 点击高亮句本身：弹出「收藏摘录 / 写笔记」浮条，不消除高亮
      const hitMarkEl = el.matches("mark.sb-reader-hit") ? el : el.querySelector<HTMLElement>("mark.sb-reader-hit");
      if (hitMarkEl) {
        applyCssProps(hitMarkEl, { "cursor": "pointer" });
        hitMarkEl.title = "点击可收藏摘录或写笔记；点击空白处取消定位高亮";
        hitMarkEl.addEventListener("click", (ev) => {
          ev.stopPropagation();
          const quoteText = (hitMarkEl.textContent || "").trim();
          if (!quoteText) return;
          const paraEl = hitMarkEl.closest("[data-rd-para-idx]") as HTMLElement | null;
          let anchor: { paraIdx?: number; paraOffset?: number } | undefined;
          if (paraEl && paraEl.dataset.rdParaIdx !== undefined) {
            const pIdx = Number(paraEl.dataset.rdParaIdx);
            let pOffset: number | undefined;
            try {
              const pre = document.createRange();
              pre.setStart(paraEl, 0);
              pre.setEndBefore(hitMarkEl);
              pOffset = pre.toString().length;
            } catch {}
            if (!Number.isNaN(pIdx)) anchor = { paraIdx: pIdx, paraOffset: pOffset };
          }
          this.rdShowHlbar(hitMarkEl.getBoundingClientRect(), book, quoteText, anchor);
        });
      }

      // 定位高亮常驻不自动消失，仅在用户点击空白/非高亮处时才消除
      let cleared = false;
      const doUnwrap = () => {
        if (cleared) return;
        cleared = true;
        document.removeEventListener("click", clearHit, true);
        document.querySelectorAll(".sb-reader-hit-para").forEach((x) => {
          x.classList.remove("sb-reader-hit-para", "sb-reader-hit-fading");
        });
        document.querySelectorAll("mark.sb-reader-hit").forEach((x) => {
          const parent = x.parentNode;
          if (!parent) return;
          parent.replaceChild(document.createTextNode(x.textContent || ""), x);
          (parent as Element).normalize();
        });
      };
      const clearHit = (ev: MouseEvent) => {
        const tgt = ev.target as HTMLElement | null;
        // 点击高亮句本身、摘录/笔记浮条、顶栏按钮或正在拖选文字时，不误清定位高亮
        if (tgt?.closest?.("mark.sb-reader-hit, .sb-hlbar, .sb-hlpop, .sb-book-toolbar, .sb-book-immersive-exit, .sb-book-immersive-btn, .sb-book-menu-trigger")) return;
        const sel = window.getSelection();
        if (sel && !sel.isCollapsed && sel.toString().trim().length > 0) return;
        doUnwrap();
      };
      setTimeout(() => { if (!cleared) document.addEventListener("click", clearHit, true); }, 260);
    }
    const host = this.rdScrollHost(bodyEl);
    host.onscroll = () => {
      if (!this._rdSpyRaf) {
        this._rdSpyRaf = requestAnimationFrame(() => {
          this._rdSpyRaf = 0;
          const max = Math.max(1, host.scrollHeight - host.clientHeight);
          this.rdUpdateProgress(book, host.scrollTop / max);
          this.rdSpyOutline();
        });
      }
      if (this._rdScrollTimer) clearTimeout(this._rdScrollTimer);
      this._rdScrollTimer = setTimeout(() => {
        const max = Math.max(1, host.scrollHeight - host.clientHeight);
        this.rdSaveProgress(book.id, this.readCi, host.scrollTop / max);
      }, 500);
    };
    this.rdUpdateProgress(book, host.clientHeight < host.scrollHeight ? host.scrollTop / Math.max(1, host.scrollHeight - host.clientHeight) : 1);
  }

  /**
   * 点击原书插图/图表弹出全屏高清放大预览灯箱（支持滚轮缩放、点击或 ESC 关闭）
   */
  private openReaderImageLightbox(src: string, caption: string): void {
    if (!src) return;
    document.querySelectorAll(".sb-reader-lightbox").forEach((el) => el.remove());
    const overlay = h("div", "sb-reader-lightbox");
    const closeBtn = h("button", "sb-reader-lightbox-close", "×") as HTMLButtonElement;
    closeBtn.type = "button";
    closeBtn.title = "关闭预览 (ESC)";

    const imgWrap = h("div", "sb-reader-lightbox-stage");
    const img = document.createElement("img");
    img.className = "sb-reader-lightbox-img";
    img.src = src;
    img.alt = caption || "原书高清插图";

    let zoom = 1;
    img.addEventListener("wheel", (ev) => {
      ev.preventDefault();
      zoom = Math.min(3.5, Math.max(0.6, zoom + (ev.deltaY < 0 ? 0.18 : -0.18)));
      img.style.transform = `scale(${zoom.toFixed(2)})`;
    });

    imgWrap.appendChild(img);
    overlay.appendChild(closeBtn);
    overlay.appendChild(imgWrap);
    if (caption) {
      overlay.appendChild(h("div", "sb-reader-lightbox-cap", caption));
    }

    const cleanup = () => {
      window.removeEventListener("keydown", onKey);
      overlay.remove();
    };
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") cleanup();
    };
    window.addEventListener("keydown", onKey);
    closeBtn.onclick = cleanup;
    overlay.onclick = (ev) => {
      if (ev.target === overlay || ev.target === imgWrap) cleanup();
    };
    document.body.appendChild(overlay);
  }

  /* ---- 阅读导航：本章进度 / 目录标题跟随 ---- */
  private rdUpdateProgress(book: Book, ratio: number): void {
    const lines = document.querySelectorAll(".sb-reader-progressline");
    if (!lines.length) return;
    const pct = Math.max(0, Math.min(1, ratio || 0));
    const totalCh = Math.max(1, book.chapters.length);
    const overallRatio = Math.max(0, Math.min(1, (this.readCi + pct) / totalCh));
    const overallPct = Math.round(overallRatio * 100);
    lines.forEach((line) => {
      const fill = line.querySelector(".sb-reader-progressfill") as HTMLElement | null;
      const txt = line.querySelector(".sb-reader-progresstext") as HTMLElement | null;
      if (fill) fill.style.width = (overallRatio * 100).toFixed(1) + "%";
      if (txt) txt.textContent = `第 ${this.readCi + 1}/${totalCh} 章 · ${overallPct}%`;
    });
    const position = document.querySelector(".sb-detail-head.original .sb-reading-book-position") as HTMLElement | null;
    if (position) position.textContent = `第 ${this.readCi + 1}/${totalCh} 章 · ${overallPct}%`;
  }

  private rdOutlineEls: HTMLElement[] = [];
  private rdOutlineBtns: HTMLButtonElement[] = [];
  private _rdSpyRaf = 0;
  private _rdSpyHoldUntil = 0;

  private rdOutlineCur(i: number): void {
    this.rdOutlineBtns.forEach((b, k) => {
      b.classList.toggle("cur", k === i);
      b.setAttribute("aria-current", k === i ? "location" : "false");
    });
  }

  private rdSpyOutline(): void {
    if (!this.rdOutlineEls.length) return;
    if (Date.now() < this._rdSpyHoldUntil) return;   // 刚点过大纲：先让点击结果稳住
    const host = this.rdScrollHost(this.rdOutlineEls[0]);
    const hostTop = host.getBoundingClientRect().top;
    let cur = 0;
    this.rdOutlineEls.forEach((el, i) => {
      if (el.getBoundingClientRect().top - hostTop <= 28) cur = i;
    });
    this.rdOutlineCur(cur);
  }

  private rdRenderChapterToc(): void {
    const toc = document.querySelector(".sb-reader-toc");
    const oldList = toc?.querySelector(".sb-reader-toc-list");
    if (!toc || !oldList) return;
    const heads = (this.readText?.blocks || []).filter((b) => b.k === "h2" || b.k === "h3");
    this.rdOutlineEls = [];
    this.rdOutlineBtns = [];
    if (!heads.length) return; // 没有可跳转的标题时，保留原文目录列表
    const list = h("nav", "sb-reader-toc-outline");
    list.setAttribute("aria-label", "本章大纲，点击跳转");
    this.rdOutlineEls = Array.from(
      document.querySelectorAll(".sb-reader-body .sb-reader-h2, .sb-reader-body .sb-reader-h3")
    ) as HTMLElement[];
    heads.forEach((b, i) => {
      const lv = Math.min(b.lv || (b.k === "h2" ? 1 : 2), 3);
      const it = h("button", "sb-reader-toc-nav-item lv" + lv) as HTMLButtonElement;
      it.type = "button";
      it.setAttribute("aria-current", "false");
      it.appendChild(h("span", "sb-reader-toc-num", String(i + 1) + "."));
      it.appendChild(h("span", "sb-reader-toc-title", b.t));
      it.onclick = () => {
        const el = this.rdOutlineEls[i];
        if (!el) return;
        this._rdSpyHoldUntil = Date.now() + 800;
        const host = this.rdScrollHost(el);
        const top = el.getBoundingClientRect().top - host.getBoundingClientRect().top + host.scrollTop - 18;
        host.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
        this.rdOutlineCur(i);
      };
      this.rdOutlineBtns.push(it);
      list.appendChild(it);
    });
    oldList.replaceWith(list);
    this.rdSpyOutline();
  }

  private rdOpenOutline(book: Book): void {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const reader = document.querySelector(".sb-reader");
    const narrow = !!(reader && reader.getBoundingClientRect().width < 760);
    const el = h("div", "sb-modal-overlay");
    const box = h("div", "sb-modal sb-reader-outline-modal");
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", `《${book.title}》目录`);
    if (narrow) el.classList.add("sb-reader-outline-drawer");
    box.appendChild(h("div", "sb-om-head", `《${book.title}》目录`));
    const closeTop = h("button", "sb-om-close", "关闭目录") as HTMLButtonElement;
    closeTop.type = "button";
    (box.querySelector(".sb-om-head") as HTMLElement).appendChild(closeTop);
    const scroll = h("div", "sb-om-body");     // 单一滚动区：章节 + 本章小节共用
    scroll.appendChild(h("div", "sb-om-label", "全书章节"));
    const list = h("div", "sb-om-list");
    book.chapters.forEach((c, i) => {
      const it = h("button", "sb-om-item" + (i === this.readCi ? " cur" : ""), c.t) as HTMLButtonElement;
      it.type = "button";
      if (i === this.readCi) it.appendChild(h("span", "sb-om-here", "在读"));
      it.onclick = () => { dismiss(); this.readCi = i; void this.rdShowChapter(book); };
      list.appendChild(it);
    });
    scroll.appendChild(list);
    const heads = (this.readText?.blocks || []).filter((b) => b.k === "h2" || b.k === "h3");
    if (heads.length) {
      scroll.appendChild(h("div", "sb-om-label", "本章小节"));
      const sub = h("div", "sb-om-list sb-om-outline-tree");
      const els = Array.from(document.querySelectorAll(".sb-reader-body .sb-reader-h2, .sb-reader-body .sb-reader-h3")) as HTMLElement[];
      let group: HTMLElement | null = null;
      let childList: HTMLElement | null = null;
      const makeJump = (b: (typeof heads)[number], i: number, lv: number): HTMLButtonElement => {
        const it = h("button", "sb-om-item lv" + lv, b.t) as HTMLButtonElement;
        it.type = "button";
        it.onclick = () => {
          const t = els[i];
          dismiss();
          if (!t) return;
          const host = this.rdScrollHost(t);
          const top = t.getBoundingClientRect().top - host.getBoundingClientRect().top + host.scrollTop - 18;
          host.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
        };
        return it;
      };
      heads.forEach((b, i) => {
        const lv = Math.min(b.lv || (b.k === "h2" ? 1 : 2), 3);
        if (lv <= 1) {
          group = h("div", "sb-om-group");
          const row = h("div", "sb-om-level1-row");
          row.appendChild(makeJump(b, i, lv));
          const toggle = h("button", "sb-om-expand", narrow ? "展开" : "收起") as HTMLButtonElement;
          toggle.type = "button";
          toggle.setAttribute("aria-expanded", String(!narrow));
          toggle.textContent = narrow ? "展开" : "收起";
          toggle.setAttribute("aria-label", (narrow ? "展开" : "收起") + "“" + b.t + "”的小节");
          const children = h("div", "sb-om-children");
          childList = children;
          children.hidden = narrow;
          children.id = "sb-om-children-" + i;
          toggle.setAttribute("aria-controls", children.id);
          toggle.onclick = () => {
            const expanded = toggle.getAttribute("aria-expanded") === "true";
            toggle.setAttribute("aria-expanded", String(!expanded));
            toggle.textContent = expanded ? "展开" : "收起";
            toggle.setAttribute("aria-label", (expanded ? "展开" : "收起") + "“" + b.t + "”的小节");
            children.hidden = expanded;
          };
          row.appendChild(toggle);
          group.appendChild(row);
          group.appendChild(children);
          sub.appendChild(group);
        } else if (group && childList) {
          childList.appendChild(makeJump(b, i, lv));
        } else {
          sub.appendChild(makeJump(b, i, lv));
        }
      });
      sub.querySelectorAll(".sb-om-expand").forEach((btn) => {
        const groupEl = btn.closest(".sb-om-group");
        if (groupEl && !groupEl.querySelector(".sb-om-children .sb-om-item")) btn.remove();
      });
      scroll.appendChild(sub);
    }
    box.appendChild(scroll);
    const row = h("div", "sb-modal-row");
    const close = h("button", "sb-btn-primary", "关闭") as HTMLButtonElement;
    close.type = "button";
    row.appendChild(close);
    box.appendChild(row);
    el.appendChild(box);
    const dismiss = () => { el.remove(); if (opener?.isConnected) opener.focus(); };
    close.onclick = dismiss;
    closeTop.onclick = dismiss;
    el.onclick = (e) => { if (e.target === el) dismiss(); };
    el.addEventListener("keydown", (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); dismiss(); return; }
      if (e.key !== "Tab") return;
      const focusables = Array.from(box.querySelectorAll<HTMLElement>("button:not(:disabled), [href], input, select, textarea, [tabindex]:not([tabindex='-1'])")).filter((node) => !node.closest("[hidden]"));
      if (!focusables.length) return;
      const first = focusables[0], last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    document.body.appendChild(el);
    closeTop.focus();
  }

  private rdFillPara(
    p: HTMLElement,
    text: string,
    marks: Array<{ id: string; bookId:string; ci: number; quote: string; note?: string; excerpt?: boolean; ts?:number; origin?:"learning"; pi?:number; paraIdx?: number; paraOffset?: number }>,
    hitQuote?: string,
    paraIdx?: number,
    matchedLegacyMarkIds?: Set<string>
  ): void {
    const ranges: Array<{ s: number; e: number; m?: (typeof marks)[number]; hit?: boolean }> = [];
    marks.forEach((m) => {
      const q = m.quote;
      if (!q) return;
      // 1. 若记录了精确段落序号，只在该段落中匹配最贴近选中偏移的那一处，绝不误亮整章同名短词
      if (typeof m.paraIdx === "number" && typeof paraIdx === "number") {
        if (m.paraIdx !== paraIdx) return;
        if (typeof m.paraOffset === "number" && text.slice(m.paraOffset, m.paraOffset + q.length) === q) {
          ranges.push({ s: m.paraOffset, e: m.paraOffset + q.length, m });
          return;
        }
        let bestIdx = -1;
        let bestDist = Infinity;
        let idx = text.indexOf(q);
        let guard = 0;
        while (idx >= 0 && guard++ < 200) {
          const dist = typeof m.paraOffset === "number" ? Math.abs(idx - m.paraOffset) : idx;
          if (dist < bestDist) { bestDist = dist; bestIdx = idx; }
          idx = text.indexOf(q, idx + q.length);
        }
        if (bestIdx >= 0) {
          ranges.push({ s: bestIdx, e: bestIdx + q.length, m });
          return;
        }
        // 跨段选中含换行时，按非空行片段在对应段落中匹配高亮
        if (q.includes("\n")) {
          const segs = q.split(/\n+/).map((s) => s.trim()).filter((s) => s.length >= 4);
          for (const seg of segs) {
            const si = text.indexOf(seg);
            if (si >= 0) { ranges.push({ s: si, e: si + seg.length, m }); return; }
          }
        }
        return;
      }
      // 2. 兼容旧版未记录 paraIdx 的历史摘录：每条摘录仅匹配首次出现的位置，避免人名/短词全章高亮
      if (matchedLegacyMarkIds && matchedLegacyMarkIds.has(m.id)) return;
      const firstIdx = text.indexOf(q);
      if (firstIdx >= 0) {
        ranges.push({ s: firstIdx, e: firstIdx + q.length, m });
        matchedLegacyMarkIds?.add(m.id);
      } else if (q.includes("\n")) {
        const segs = q.split(/\n+/).map((s) => s.trim()).filter((s) => s.length >= 4);
        for (const seg of segs) {
          const si = text.indexOf(seg);
          if (si >= 0) {
            ranges.push({ s: si, e: si + seg.length, m });
            matchedLegacyMarkIds?.add(m.id);
            break;
          }
        }
      }
    });
    if (hitQuote) {
      const idx = text.indexOf(hitQuote);
      if (idx >= 0) ranges.push({ s: idx, e: idx + hitQuote.length, hit: true });
    }
    if (!ranges.length) { p.textContent = text; return; }
    ranges.sort((a, b) => a.s - b.s);
    const kept: typeof ranges = [];
    ranges.forEach((r) => {
      const last = kept[kept.length - 1];
      if (last && r.s < last.e) {
        if(r.s===last.s&&r.e===last.e&&r.m&&last.m){
          const chosen=r.m.note?r.m:last.m;
          last.m={...chosen,note:r.m.note||last.m.note||"",excerpt:r.m.excerpt===true||!r.m.note||last.m.excerpt===true||!last.m.note};
        }
        return;
      }
      kept.push(r);
    });
    let pos = 0;
    kept.forEach((r) => {
      if (r.s > pos) p.appendChild(document.createTextNode(text.slice(pos, r.s)));
      const mk = document.createElement("mark");
      if (r.hit) {
        mk.className = "sb-reader-hit";
        mk.textContent = text.slice(r.s, r.e);
        p.appendChild(mk);
        pos = r.e;
        return;
      }
      mk.className = "sb-hl" + (r.m && r.m.note ? " noted" : "") + (r.m && r.m.excerpt ? " excerpted" : "");
      mk.textContent = text.slice(r.s, r.e);
      mk.onclick = (ev) => { if (!window.getSelection()?.isCollapsed) return; ev.stopPropagation(); this.rdOpenMarkMenu(r.m, ev); };
      p.appendChild(mk);
      pos = r.e;
    });
    if (pos < text.length) p.appendChild(document.createTextNode(text.slice(pos)));
  }

  private rdSelectionEventsBound = false;
  private _rdSelTimer: ReturnType<typeof setTimeout> | null = null;
  private rdBindSelection(_bodyEl: HTMLElement, _book: Book): void {
    if (this.rdSelectionEventsBound) return;
    this.rdSelectionEventsBound = true;
    let selecting = false;
    const show = () => {
      if (Date.now() < this._hlbarInteractingUntil) return;
      const body = (this.containerEl.querySelector(".sb-reader-body") || document.querySelector(".sb-reader-body")) as HTMLElement | null;
      const book = this.books.find(b => b.id === this.currentBookId);
      if (!body || !book) { this.rdHideHlbar(); return; }
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || !sel.rangeCount) { this.rdHideHlbar(); return; }
      const range = sel.getRangeAt(0);
      if (!body.contains(range.startContainer) && !body.contains(range.endContainer)) return;
      const text = sel.toString().trim();
      if (text.replace(/\s/g, "").length < 2) return;
      const bounds = body.getBoundingClientRect();
      const rects = Array.from(range.getClientRects()).filter(r => r.width > 0 && r.height > 0 && r.bottom > Math.max(0, bounds.top) && r.top < Math.min(window.innerHeight, bounds.bottom));
      if (!rects.length) { this.rdHideHlbar(); return; }
      let anchor: { paraIdx?: number; paraOffset?: number } | undefined;
      const startEl = range.startContainer.nodeType === Node.ELEMENT_NODE
        ? (range.startContainer as HTMLElement)
        : range.startContainer.parentElement;
      const paraEl = startEl?.closest("[data-rd-para-idx]") as HTMLElement | null;
      if (paraEl && paraEl.dataset.rdParaIdx !== undefined) {
        const pIdx = Number(paraEl.dataset.rdParaIdx);
        let pOffset: number | undefined;
        try {
          const pre = document.createRange();
          pre.setStart(paraEl, 0);
          pre.setEnd(range.startContainer, range.startOffset);
          const rawStart = pre.toString().length;
          const leadingWs = sel.toString().length - sel.toString().trimStart().length;
          pOffset = rawStart + leadingWs;
        } catch {}
        if (!Number.isNaN(pIdx)) anchor = { paraIdx: pIdx, paraOffset: pOffset };
      }
      this.rdShowHlbar(rects[rects.length - 1], book, text, anchor);
    };
    const schedule = () => {
      if (this._rdSelTimer) clearTimeout(this._rdSelTimer);
      this._rdSelTimer = setTimeout(show, 60);
    };
    const inPopover = (target: EventTarget | null) => target instanceof Element && !!target.closest(".sb-hlbar,.sb-hlpop,mark.sb-reader-hit");
    this.registerDomEvent(document, "pointerdown", e => {
      if (inPopover(e.target)) {
        this._hlbarInteractingUntil = Date.now() + 600;
        return;
      }
      selecting = true;
      this.rdHideHlbar();
    });
    this.registerDomEvent(document, "pointerup", e => {
      selecting = false;
      if (inPopover(e.target)) {
        this._hlbarInteractingUntil = Date.now() + 600;
        return;
      }
      schedule();
    });
    this.registerDomEvent(document, "pointercancel", () => { selecting = false; });
    this.registerDomEvent(document, "keyup", e => { if (["Shift", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) schedule(); });
    this.registerDomEvent(document, "selectionchange", () => {
      if (Date.now() < this._hlbarInteractingUntil) return;
      if (!selecting && !inPopover(document.activeElement)) schedule();
    });
  }

  private rdStyleReadingPopover(el: HTMLElement): void {
    const root = this.containerEl.querySelector(".sb-root");
    if (!root) return;
    const style = getComputedStyle(root);
    ["--sb-bg", "--sb-card", "--sb-text", "--sb-muted", "--sb-line", "--sb-accent", "--sb-accent-soft", "--sb-red"].forEach(key => el.style.setProperty(key, style.getPropertyValue(key)));
    el.style.fontFamily = style.fontFamily;
  }

  private _hlbar: HTMLElement | null = null;
  private _hlbarInteractingUntil = 0;
  private rdHideHlbar(): void { if (this._hlbar) { this._hlbar.remove(); this._hlbar = null; } }
  private rdShowHlbar(rect: DOMRect, book: Book, text: string, anchor?: { paraIdx?: number; paraOffset?: number }): void {
    if (this._rdSelTimer) { clearTimeout(this._rdSelTimer); this._rdSelTimer = null; }
    this._hlbarInteractingUntil = Date.now() + 400;
    this.rdHideHlbar();
    const bar = h("div", "sb-hlbar");
    this.rdStyleReadingPopover(bar);
    // 桌面鼠标 mousedown 防选区丢失；触屏不拦截 pointerdown 以免吞掉按钮点击
    bar.addEventListener("mousedown", e => e.preventDefault());
    bar.addEventListener("pointerdown", e => {
      this._hlbarInteractingUntil = Date.now() + 600;
      e.stopPropagation();
    });
    const hl = h("button", "sb-excerpt-action") as HTMLButtonElement;
    hl.type = "button";
    setSafeHtml(hl, '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 11 7-7 5 5-7 7-5-5Zm0 0-3 3 5 5 3-3M6 14l-2 6 6-2M3 22h9"/></svg><span>收藏摘录</span>');
    let hlDone = false;
    const runExcerpt = (e: Event) => {
      e.stopPropagation();
      e.preventDefault();
      if (hlDone) return;
      hlDone = true;
      this.rdAddMark(book.id, this.readCi, text, "", anchor);
      this.rdRefreshCurrent(book);
      this.rdHideHlbar();
      try { window.getSelection()?.removeAllRanges(); } catch {}
      this.toast("已收藏摘录 ✨");
    };
    hl.addEventListener("touchend", runExcerpt, { passive: false });
    hl.onclick = runExcerpt;

    const note = h("button", "sb-note-action") as HTMLButtonElement;
    note.type = "button";
    setSafeHtml(note, '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 5 5 5M4 20l5-1L20 8a2.1 2.1 0 0 0-5-5L4 14l-1 7Z"/></svg><span>写笔记</span>');
    let noteDone = false;
    const runNote = (e: Event) => {
      e.stopPropagation();
      e.preventDefault();
      if (noteDone) return;
      noteDone = true;
      this.rdOpenNotePop(rect, text, null, (noteText) => {
        this.rdAddMark(book.id, this.readCi, text, noteText, anchor);
        this.rdRefreshCurrent(book);
        this.rdHideHlbar();
        try { window.getSelection()?.removeAllRanges(); } catch {}
      });
      this.rdHideHlbar();
      this._hlbar = null;
    };
    note.addEventListener("touchend", runNote, { passive: false });
    note.onclick = runNote;
    bar.appendChild(hl);
    bar.appendChild(note);
    this._hlbar = bar;
    document.body.appendChild(bar);
    const bw = bar.offsetWidth, bh = bar.offsetHeight;
    const isPhone = document.body.classList.contains("sb-phone-mode");
    const gap = isPhone ? 16 : 6;
    let left = rect.left + rect.width / 2 - bw / 2;
    let top = rect.bottom + gap;
    const bottomLimit = isPhone ? window.innerHeight - 118 : window.innerHeight - 8;
    if (top + bh > bottomLimit) top = rect.top - bh - gap;
    top = Math.max(8, Math.min(top, bottomLimit - bh));
    left = Math.max(8, Math.min(left, window.innerWidth - bw - 8));
    bar.style.left = left + "px";
    bar.style.top = top + "px";
  }

  private renderKeepingScroll(): void {
    const selectors = [".sb-book-main", ".sb-book-learning-layout", ".sb-book-reading-layout", ".sb-content", ".sb-detail-body", ".sb-ch-main"];
    const saved = new Map<string, number>();
    selectors.forEach((sel) => {
      const el = this.contentEl.querySelector<HTMLElement>(sel);
      if (el && el.scrollTop > 0) saved.set(sel, el.scrollTop);
    });
    this.render();
    if (!saved.size) return;
    const restore = () => {
      saved.forEach((top, sel) => {
        const el = this.contentEl.querySelector<HTMLElement>(sel);
        if (el) el.scrollTop = top;
      });
    };
    restore();
    Promise.resolve().then(restore);
    requestAnimationFrame(restore);
    window.setTimeout(restore, 60);
  }

  private _hlpop: HTMLElement | null = null;
  private rdHideMarkMenu(): void { if (this._hlpop) { this._hlpop.dispatchEvent(new Event("sb-pop-dismiss")); this._hlpop = null; } }
  private rdOpenMarkMenu(mark: { id: string; bookId:string; ci:number; quote: string; note?: string; excerpt?:boolean; origin?: "learning"; pi?: number }, ev: MouseEvent): void {
    this.rdHideMarkMenu(); this.rdHideHlbar();
    const rect = (ev.target as HTMLElement).getBoundingClientRect();
    const book = this.books.find((b) => b.id === this.currentBookId);
    const pop = this.rdOpenNotePop(rect, mark.quote, mark, (note) => {
      this.rdUpdateNote(mark.id, note);
      if (mark.origin === "learning") this.renderKeepingScroll(); else if (book) this.rdRefreshCurrent(book);
    }, mark.origin === "learning" ? "所选拆书笔记" : "所选原文");
    const row=pop.querySelector(".row"),hasExcerpt=mark.excerpt===true||!mark.note;
    const removePart=(part:"note"|"excerpt")=>{this.rdRemoveMarkPart(mark,part);this.rdHideMarkMenu();if(mark.origin==="learning")this.renderKeepingScroll();else if(book)this.rdRefreshCurrent(book);};
    if(!hasExcerpt){const addExcerpt=h("button","sb-btn-ghost sb-note-excerpt","收藏摘录") as HTMLButtonElement;addExcerpt.onclick=()=>{this.rdAddMark(mark.bookId,mark.ci,mark.quote,"",mark.origin==="learning"?{origin:"learning",pi:mark.pi}:undefined);this.rdHideMarkMenu();if(mark.origin==="learning")this.renderKeepingScroll();else if(book)this.rdRefreshCurrent(book);};row.insertBefore(addExcerpt,row.firstChild);}
    if(hasExcerpt){const delExcerpt=h("button","sb-btn-ghost sb-note-delete","删除摘录");delExcerpt.onclick=()=>removePart("excerpt");row.insertBefore(delExcerpt,row.firstChild);}
    if(mark.note){const delNote=h("button","sb-btn-ghost sb-note-delete","删除笔记");delNote.onclick=()=>removePart("note");row.insertBefore(delNote,row.firstChild);}
    this._hlpop = pop;
    requestAnimationFrame(() => this.rdPositionNotePop(pop));
  }

  private rdPositionNotePop(pop: HTMLElement): void {
    if (!pop.isConnected) return;
    const isPhone = document.body.classList.contains("sb-phone-mode");
    const vw = window.innerWidth;
    const vh = window.visualViewport?.height || window.innerHeight;
    applyCssProps(pop, { "position": "fixed" });
    applyCssProps(pop, { "z-index": "10010" });
    applyCssProps(pop, { "right": "auto" });
    applyCssProps(pop, { "bottom": "auto" });
    if (isPhone) {
      pop.style.width = `${Math.min(vw - 24, 420)}px`;
      pop.style.maxWidth = `${vw - 24}px`;
      pop.style.maxHeight = `${Math.max(240, vh - 120)}px`;
      applyCssProps(pop, { "overflow-y": "auto" });
    } else {
      pop.style.maxWidth = `${Math.min(460, vw - 32)}px`;
      pop.style.maxHeight = `${Math.max(260, vh - 48)}px`;
      applyCssProps(pop, { "overflow-y": "auto" });
    }
    const pw = pop.offsetWidth;
    const ph = pop.offsetHeight;
    const left = Math.max(12, Math.round((vw - pw) / 2));
    // 电脑/平板端严格视口居中；手机端居中偏上（避开底部键盘区）
    const idealTop = isPhone
      ? Math.round(Math.max(56, Math.min(vh * 0.16, (vh - ph) / 2)))
      : Math.round((vh - ph) / 2);
    const top = Math.max(16, Math.min(idealTop, vh - ph - 16));
    pop.style.left = `${left}px`;
    pop.style.top = `${top}px`;
  }

  private rdBindPopoverDrag(pop: HTMLElement, handle: HTMLElement): void {
    let active: AbortController | null = null;
    pop.addEventListener("pointerdown", e => {
      if (e.button !== 0 || active || (!handle.contains(e.target as Node) && e.target !== pop)) return;
      const start = pop.getBoundingClientRect();
      const x = e.clientX, y = e.clientY;
      const controller = new AbortController();
      active = controller;
      pop.classList.add("is-dragging");
      const move = (ev: PointerEvent) => {
        if (ev.pointerId !== e.pointerId) return;
        const box = pop.getBoundingClientRect();
        pop.style.left = Math.max(8, Math.min(start.left + ev.clientX - x, window.innerWidth - box.width - 8)) + "px";
        pop.style.top = Math.max(8, Math.min(start.top + ev.clientY - y, window.innerHeight - box.height - 8)) + "px";
        ev.preventDefault();
      };
      const finish = (ev: PointerEvent | Event) => {
        if (ev instanceof PointerEvent && ev.pointerId !== e.pointerId) return;
        controller.abort(); active = null; pop.classList.remove("is-dragging");
      };
      window.addEventListener("pointermove", move, { signal: controller.signal, passive: false });
      window.addEventListener("pointerup", finish, { signal: controller.signal });
      window.addEventListener("pointercancel", finish, { signal: controller.signal });
      window.addEventListener("blur", finish, { signal: controller.signal });
      e.preventDefault();
    });
  }

  private rdOpenNotePop(rect: DOMRect, quote: string, mark: { note?: string } | null, onSave: (note: string) => void, sourceLabel?: string): HTMLElement {
    this.rdHideMarkMenu();
    const pop = h("div", "sb-hlpop");
    this._hlpop = pop;
    const dismissEvents = new AbortController();
    const close = () => {
      dismissEvents.abort();
      pop.remove();
      if (this._hlpop === pop) this._hlpop = null;
    };
    pop.addEventListener("sb-pop-dismiss", close, { once: true });
    this.rdStyleReadingPopover(pop);
    pop.setAttribute("role", "dialog");
    pop.setAttribute("aria-label", "阅读笔记");
    const heading=h("div","sb-note-heading",mark?.note?"编辑笔记":"写笔记");
    const dragHint=h("span","sb-note-drag-hint");
    dragHint.setAttribute("aria-hidden","true");
    dragHint.title="按住拖动";
    setSafeHtml(dragHint, '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg>');
    heading.appendChild(dragHint);
    heading.title = "按住标题栏拖动浮窗";
    pop.appendChild(heading);
    this.rdBindPopoverDrag(pop, heading);
    const preview=h("div","sb-note-preview");preview.appendChild(h("div","sb-note-label",sourceLabel||"所选原文"));preview.appendChild(h("div","q",quote));pop.appendChild(preview);
    const label=h("label","sb-note-label","我的笔记") as HTMLLabelElement;label.htmlFor="sb-reader-note-input";pop.appendChild(label);
    const ta = h("textarea") as HTMLTextAreaElement;ta.id="sb-reader-note-input";
    ta.placeholder = "记下你的理解、疑问或联想…";
    ta.value = mark ? (mark.note || "") : "";
    pop.appendChild(ta);
    const row = h("div", "row");
    const cancel = h("button", "sb-btn-ghost", "取消");
    cancel.onclick = close;
    const save = h("button", "sb-btn-primary", mark ? "保存笔记" : "保存笔记");
    save.onclick = () => { onSave(ta.value.trim()); close(); };
    row.appendChild(cancel);
    row.appendChild(save);
    pop.appendChild(row);
    document.body.appendChild(pop);
    this.rdPositionNotePop(pop);
    requestAnimationFrame(() => this.rdPositionNotePop(pop));
    window.setTimeout(() => {
      if (!pop.isConnected) return;
      document.addEventListener("pointerdown", e => { if (!pop.contains(e.target as Node)) close(); }, { capture: true, signal: dismissEvents.signal });
    }, 60);
    document.addEventListener("keydown", e => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); } }, { capture: true, signal: dismissEvents.signal });
    // 手机端与平板端不自动聚焦输入框，避免一打开笔记弹框就弹出系统键盘，改为用户手动点击输入框时再唤起键盘
    if (!document.body.classList.contains("sb-phone-mode") && !document.body.classList.contains("sb-tablet-mode")) {
      ta.focus();
    }
    return pop;
  }

  private rdRefreshCurrent(book: Book): void {
    const bodyEl = document.querySelector(".sb-reader-body") as HTMLElement | null;
    if (!bodyEl) return;
    const host = this.rdScrollHost(bodyEl);
    const mainEl = bodyEl.closest(".sb-book-main") as HTMLElement | null;
    const contentEl = bodyEl.closest(".sb-content") as HTMLElement | null;
    const savedHostTop = host.scrollTop;
    const savedMainTop = mainEl ? mainEl.scrollTop : 0;
    const savedContentTop = contentEl ? contentEl.scrollTop : 0;
    this.rdRenderText(bodyEl, book);
    this.rdRenderChapterToc();
    host.scrollTop = savedHostTop;
    if (mainEl) mainEl.scrollTop = savedMainTop;
    if (contentEl) contentEl.scrollTop = savedContentTop;
    requestAnimationFrame(() => {
      host.scrollTop = savedHostTop;
      if (mainEl) mainEl.scrollTop = savedMainTop;
      if (contentEl) contentEl.scrollTop = savedContentTop;
    });
  }

  openAllExcerpts(): void {
    const raw:any[]=[];this.books.forEach(b=>this.rdAllMarksOf(b.id).forEach(m=>raw.push(m)));
    const all=this.rdAnnotationEntries(raw).map(entry=>({...entry.mark,kind:entry.kind,createdAt:entry.createdAt,book:this.books.find(b=>b.id===entry.mark.bookId)})).filter(entry=>entry.book);
    const modal = new Modal(this.app);
    const box = h("div", "sb-modal sb-marks-modal sb-all-excerpts-modal");
    const headRow = h("div", "sb-book-dialog-head");
    const titleEl = headRow.appendChild(h("h3", null, `全部摘录与笔记（${all.length}）`));
    const closeX = h("button", "sb-modal-x-btn", "×") as HTMLButtonElement;
    closeX.type = "button";
    closeX.setAttribute("aria-label", "关闭");
    closeX.onclick = () => modal.close();
    headRow.appendChild(closeX);
    box.appendChild(headRow);
    const list = h("div", "sb-reader-marks-list");
    if (!all.length) {
      list.appendChild(h("div", "sb-reader-empty-marks", "还没有摘录或笔记。阅读时选中文字，即可收藏摘录或写笔记。"));
    }
    all.forEach((m) => {
      const item = h("div", "sb-mark-item");
      const left = h("div");
      const chName = (m.book.chapters[m.ci] && m.book.chapters[m.ci].t) || ("第 " + (m.ci + 1) + " 章");
      left.appendChild(h("div", "meta", `${m.kind==="excerpt"?"摘录":"笔记"} · 《${m.book.title}》 · ${chName} · ${m.origin === "learning" ? "拆书笔记" : "原文"}`));
      const q = h("div", "q");
      if(m.kind==="note")left.appendChild(h("div","sb-mark-source-label","所选原文"));
      q.appendChild(document.createTextNode("「"));
      const mk=document.createElement("mark");mk.className=m.kind==="excerpt"?"sb-list-excerpt":"sb-list-note";mk.textContent=m.quote;q.appendChild(mk);
      q.appendChild(document.createTextNode("」"));
      left.appendChild(q);
      if(m.kind==="note"&&m.note){const note=h("div","note");note.appendChild(h("div","sb-mark-note-label","我的笔记"));note.appendChild(h("div","sb-mark-note-text",m.note));left.appendChild(note);}
      item.appendChild(left);
      const acts = h("div", "acts");
      const go = h("button", null, m.origin === "learning" ? "知识学习" : "原文阅读") as HTMLButtonElement;
      go.onclick = () => {
        modal.close();
        this.currentBookId = m.book.id;
        if (m.origin === "learning") { this.chapterIndex = m.ci; this.conceptIndex = m.pi || 0; this.detailTab = "chapters"; }
        else { this.readJumpCi = m.ci; this.readJumpExact = m.quote; this.detailTab = "read"; }
        this.mode = "book";
        this.render();
      };
      acts.appendChild(go);
      const removePart = () => {
        this.rdRemoveMarkPart(m, m.kind);
        applyCssProps(item, { "transition": "all 0.22s cubic-bezier(0.16, 1, 0.3, 1)" });
        applyCssProps(item, { "opacity": "0" });
        applyCssProps(item, { "transform": "translateX(20px)" });
        setTimeout(() => {
          item.remove();
          const remaining = list.querySelectorAll(".sb-mark-item").length;
          titleEl.textContent = `全部摘录与笔记（${remaining}）`;
          if (remaining === 0) {
            list.appendChild(h("div", "sb-reader-empty-marks", "还没有摘录或笔记。阅读时选中文字，即可收藏摘录或写笔记。"));
          }
        }, 220);
        if (this.mode === "book") {
          const bk = this.books.find((x) => x.id === this.currentBookId);
          if (bk) this.rdRefreshCurrent(bk);
        }
      };
      const del = h("button", "del", m.kind === "excerpt" ? "删除摘录" : "删除笔记") as HTMLButtonElement;
      del.onclick = removePart;
      acts.appendChild(del);
      item.appendChild(acts);
      list.appendChild(item);
    });
    box.appendChild(list);
    this.rdOpenBookDialog(modal, box);
  }


  private getSyncedChatMemories(): ChatMemoryItem[] {
    const raw = loadChatMemories();
    const byId = new Map<string, ChatMemoryItem>();
    const bySessionId = new Set<string>();
    raw.forEach((m) => {
      byId.set(m.id, m);
      if (m.sessionId) bySessionId.add(m.sessionId);
    });
    const merged: ChatMemoryItem[] = [...raw];
    for (const s of this.sessions) {
      if (!s || s.kind !== "thinker") continue;
      if (byId.has("mem_" + s.id) || bySessionId.has(s.id)) continue;
      const msgs = Array.isArray((s as any).messages) ? (s as any).messages : [];
      const latestReply = [...msgs].reverse().find((m: any) => m.role === "advisor" || m.role === "summary");
      const title = s.q || msgs.find((m: any) => m.role === "user")?.text || "智囊团对话";
      const preview = String(latestReply?.text || s.content || "").replace(/\[(?:S|W)\d+\]/g, "").trim().slice(0, 200);
      merged.push({
        id: "mem_" + s.id,
        kind: "roundtable",
        title,
        preview,
        timestamp: s.ts || Date.now(),
        advisors: s.people || [],
        sessionId: s.id,
      });
    }
    return merged.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
  }

  renderChatMemoryPage(host: HTMLElement): void {
    const memories = this.getSyncedChatMemories();
    const page = h("section", "sb-memory-page");
    const modal = h("div", "sb-memory-panel");

    // Header
    const head = h("div", "sb-memory-header");
    const titleBox = h("div", "sb-memory-title-box");
    const icon = h("span", "sb-memory-icon");
    setSafeHtml(icon, '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 15"/></svg>');
    titleBox.appendChild(icon);
    const h3 = h("h3", null, "对话记忆");
    titleBox.appendChild(h3);
    const badge = h("span", "sb-memory-count", `${memories.length} 条记录`);
    titleBox.appendChild(badge);
    head.appendChild(titleBox);
    head.appendChild(h("p", "sb-memory-intro", "找回之前的提问，接着思考。"));

    const headActions = h("div", "sb-memory-head-actions");
    if (memories.length > 0) {
      const clearBtn = h("button", "sb-btn-ghost sb-memory-clear", "清空记忆") as HTMLButtonElement;
      clearBtn.onclick = async () => {
        const ok = (window as any).showRetroConfirm
          ? await (window as any).showRetroConfirm({
              title: "清空对话记录",
              badge: "重置记录",
              message: "清空后所有历史 AI 问答对话记录将被清除。",
              question: "确定要清空所有对话记录吗？",
              confirmText: "清空记录",
              cancelText: "取消",
              danger: true
            })
          : confirm("确定要清空所有对话记录吗？");
        if (ok) {
          clearAllChatMemories();
          if (this.sessions.some((s) => s && s.kind === "thinker")) {
            const kept = this.sessions.filter((s) => !s || s.kind !== "thinker");
            this.thinkerSessionWriteUntil = Date.now() + 800;
            this.sessions = kept;
            if (this.thinkerSessionId && !kept.some((s) => s.id === this.thinkerSessionId)) {
              this.thinkerSessionId = "";
              try { localStorage.removeItem("sb-thinker-active"); } catch {}
            }
            await saveSessions(this.app, kept);
          }
          this.toast("已清空对话记录");
          this.render();
        }
      };
      headActions.appendChild(clearBtn);
    }
    head.appendChild(headActions);
    modal.appendChild(head);

    // Search and Filter Bar
    const filterBar = h("div", "sb-memory-filters");
    const searchIn = h("input", "sb-memory-search") as HTMLInputElement;
    searchIn.placeholder = "搜索以往提问、书名或对话关键词…";
    searchIn.setAttribute("aria-label", "搜索记忆");
    filterBar.appendChild(searchIn);

    let activeKind: "all" | "home" | "book" | "roundtable" = "all";
    let activeBookSource: "all" | "chat" | "spirit" = "all";
    const kinds: Array<["all" | "home" | "book" | "roundtable", string, string]> = [
      ["all", "全部", ""],
      ["home", "首页探索", '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.35-4.35"/></svg>'],
      ["book", "书籍", '<svg viewBox="0 0 24 24"><path d="M12 6.5c-2.6-1.5-5.3-1.6-8-.3v12c2.7-1.3 5.4-1.2 8 .3m0-12c2.6-1.5 5.3-1.6 8-.3v12c-2.7-1.3-5.4-1.2-8 .3m0-12v12"/></svg>'],
      ["roundtable", "智囊团", '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3"/><path d="M3.5 20v-2a5.5 5.5 0 0 1 11 0v2H3.5ZM16 5.3a3 3 0 0 1 0 5.4M17 14a5 5 0 0 1 3.5 5v1"/></svg>'],
    ];
    const pillsWrap = h("div", "sb-memory-pills");
    const sourcePills = h("div", "sb-memory-source-pills");
    let renderList: () => void;

    const updateSourcePills = () => {
      sourcePills.replaceChildren();
      if (activeKind !== "book") return;
      ([
        ["all", "全部"],
        ["chat", "整书对话"]
      ] as Array<["all" | "chat" | "spirit", string]>).forEach(([source, label]) => {
        const pill = h("button", "sb-memory-pill" + (activeBookSource === source ? " active" : ""), label) as HTMLButtonElement;
        pill.type = "button";
        pill.onclick = () => { activeBookSource = source; updateSourcePills(); renderList(); };
        sourcePills.appendChild(pill);
      });
    };

    const updatePills = () => {
      pillsWrap.replaceChildren();
      const currentMems = this.getSyncedChatMemories();
      badge.textContent = `${currentMems.length} 条记录`;
      kinds.forEach(([k, label, iconSvg]) => {
        const count = k === "all" ? currentMems.length : currentMems.filter((m) => m.kind === k).length;
        const pill = h("button", "sb-memory-pill" + (activeKind === k ? " active" : "")) as HTMLButtonElement;
        pill.type = "button";
        if (iconSvg) {
          const iconSpan = h("span", "sb-mem-pill-icon");
          setSafeHtml(iconSpan, iconSvg);
          pill.appendChild(iconSpan);
        }
        pill.appendChild(document.createTextNode(label));
        const countSpan = h("span", "sb-mem-pill-count", `(${count})`);
        pill.appendChild(countSpan);
        pill.onclick = () => {
          activeKind = k;
          activeBookSource = "all";
          updatePills();
          updateSourcePills();
          renderList();
        };
        pillsWrap.appendChild(pill);
      });
    };
    updatePills();
    filterBar.appendChild(pillsWrap);
    filterBar.appendChild(sourcePills);
    modal.appendChild(filterBar);

    // List Container
    const listContainer = h("div", "sb-memory-list");
    modal.appendChild(listContainer);
    const collapsedBooks = new Set<string>();

    renderList = () => {
      listContainer.replaceChildren();
      const query = searchIn.value.trim().toLowerCase();
      let filtered = this.getSyncedChatMemories();
      if (activeKind !== "all") {
        filtered = filtered.filter((m) => m.kind === activeKind);
      }
      if (activeKind === "book" && activeBookSource !== "all") filtered = filtered.filter((m) => activeBookSource === "spirit" ? m.source === "spirit" : m.source !== "spirit");
      if (query) {
        filtered = filtered.filter((m) =>
          (m.title || "").toLowerCase().includes(query) ||
          (m.preview || "").toLowerCase().includes(query) ||
          (m.bookTitle || "").toLowerCase().includes(query)
        );
      }

      if (filtered.length === 0) {
        const empty = h("div", "sb-memory-empty");
        const emptyIcon = h("div", "sb-memory-empty-icon");
        setSafeHtml(emptyIcon, '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" style="opacity:0.45;"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 15"/></svg>');
        const emptyTitle = h("h4", null, query ? "未找到匹配的对话记忆" : activeBookSource === "chat" ? "还没有整书对话" : activeBookSource === "spirit" ? "还没有书灵伴读记录" : "暂无对话记忆");
        const emptyDesc = h("p", null, query ? "尝试更换搜索关键词" : activeKind === "book" ? "在书籍页面提问后，记录会出现在对应的分类里。" : "首页探索、整书对话、书灵伴读与智囊团的记录会自动保存在这里。");
        empty.append(emptyIcon, emptyTitle, emptyDesc);
        listContainer.appendChild(empty);
        return;
      }

      const appendEntry = (item: ChatMemoryItem, target: HTMLElement, grouped: boolean) => {
        const card = h("div", "sb-memory-card sb-memory-entry" + (grouped ? " is-grouped" : ""));
        card.setAttribute("role", "button");
        card.tabIndex = 0;

        // Card top info
        const topRow = h("div", "sb-memory-card-top");
        const typeBadge = h("span", "sb-mem-badge sb-mem-" + item.kind);
        typeBadge.textContent = item.kind === "home" ? "首页探索"
          : item.kind === "skill" ? (item.bookTitle ? `《${item.bookTitle}》 · 技能练习` : "技能练习")
          : item.kind === "book" ? (grouped ? (item.source === "spirit" ? "书灵伴读" : "整书对话") : (item.bookTitle ? `《${item.bookTitle}》 · ${item.source === "spirit" ? "书灵伴读" : "整书对话"}` : "书籍"))
          : (item.advisors?.length ? `智囊团 · ${item.advisors.length}位顾问` : "智囊团讨论");
        topRow.appendChild(typeBadge);

        const timeSpan = h("span", "sb-mem-time", formatMemoryTime(item.timestamp));
        topRow.appendChild(timeSpan);
        card.appendChild(topRow);

        // Question / Title
        const qEl = h("h4", "sb-mem-title", item.title);
        card.appendChild(qEl);

        // Preview of answer
        if (item.preview) {
          const cleanPrev = String(item.preview).replace(/[#*`>_~]+/g, " ").replace(/\s+/g, " ").trim();
          const prevEl = h("p", "sb-mem-preview", cleanPrev);
          card.appendChild(prevEl);
        }

        // Action Row
        const actionRow = h("div", "sb-memory-card-actions");
        const delBtn = h("button", "sb-mem-del", "删除") as HTMLButtonElement;
        delBtn.setAttribute("aria-label", "删除该记录");
        delBtn.onclick = async (e) => {
          e.stopPropagation();
          deleteChatMemory(item.id);
          const sid = item.sessionId || (item.kind === "roundtable" && item.id.startsWith("mem_") ? item.id.slice(4) : "");
          if (sid) {
            await this.deleteThinkerSession(sid);
          }
          updatePills();
          updateSourcePills();
          renderList();
        };
        actionRow.appendChild(delBtn);
        card.appendChild(actionRow);

        // Click to restore
        card.onclick = () => {
          this.restoreFromChatMemory(item);
        };
        card.onkeydown = (event) => {
          if (event.target === card && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); this.restoreFromChatMemory(item); }
        };

        target.appendChild(card);
      };
      if (activeKind === "book") {
        const groups = new Map<string, { title: string; items: ChatMemoryItem[] }>();
        filtered.forEach((item) => {
          const key = item.bookId || item.bookTitle || "unknown";
          if (!groups.has(key)) groups.set(key, { title: item.bookTitle || "未标记书籍", items: [] });
          groups.get(key)!.items.push(item);
        });
        groups.forEach(({ title, items }, key) => {
          const group = document.createElement("details");
          group.className = "sb-memory-book-group";
          group.open = !!query || !collapsedBooks.has(key);
          group.ontoggle = () => { if (group.open) collapsedBooks.delete(key); else collapsedBooks.add(key); };
          const heading = document.createElement("summary");
          heading.className = "sb-memory-book-heading";
          heading.appendChild(h("strong", "", title));
          heading.appendChild(h("span", "", `${items.length} 条对话`));
          group.appendChild(heading);
          const entries = h("div", "sb-memory-group-entries");
          items.forEach((item) => appendEntry(item, entries, true));
          group.appendChild(entries);
          listContainer.appendChild(group);
        });
      } else filtered.forEach((item) => appendEntry(item, listContainer, false));
    };

    searchIn.addEventListener("input", () => renderList());
    renderList();

    page.appendChild(modal);
    host.appendChild(page);
  }

  restoreFromChatMemory(item: ChatMemoryItem): void {
    if (item.kind === "home") {
      this.mode = "home";
      this._homeSearchState = null;
      this._pendingHomeMemory = item;
      this.render();
      return;
    }
    if (item.kind === "skill") {
      const book = this.books.find((b) => b.id === item.bookId || b.title === item.bookTitle);
      if (book) {
        const skillName = item.skillName || String(item.title || "").split(" · ")[0].trim();
        const bookSkills = this.skills.filter((s) => s.src?.bookId === book.id || s.src?.book === book.title || s.from?.includes(book.title));
        const matchedSkill = bookSkills.find((s) => (item.skillId && s.id === item.skillId) || s.name === skillName)
          || this.skills.find((s) => (item.skillId && s.id === item.skillId) || s.name === skillName);
        const targetSkillId = item.skillId || matchedSkill?.id || null;
        if (item.conversation?.length) {
          const restoredTurns: Array<{ role: "user" | "assistant"; text: string }> = [];
          item.conversation.forEach((c) => {
            if (c.question) restoredTurns.push({ role: "user", text: c.question });
            if (c.answer) restoredTurns.push({ role: "assistant", text: c.answer });
          });
          if (targetSkillId) this.skillChats[targetSkillId] = restoredTurns;
          if (skillName) this.skillChats[skillName] = restoredTurns;
        }
        this.selectedSkillId = targetSkillId || skillName || null;
        this.mode = "book";
        this.currentBookId = book.id;
        this.detailTab = "skills";
        this.render();
        requestAnimationFrame(() => {
          this.contentEl.querySelector(".sb-skill-inline-chat")?.scrollIntoView({ behavior: "smooth", block: "center" });
        });
        return;
      }
      const content = item.conversation?.length
        ? item.conversation.map((c) => `**问：** ${c.question}\n\n${c.answer}`).join("\n\n---\n\n")
        : (item.preview || "");
      this.showResult(item.title, content);
      return;
    }
    if (item.kind === "book") {
      const book = this.books.find((b) => b.id === item.bookId || b.title === item.bookTitle);
      if (book) {
        this.mode = "book";
        this.currentBookId = book.id;
        if (item.source === "spirit") {
          const ci = book.chapters.findIndex((chapter) => chapter.t === item.petTurn?.chapterTitle);
          this.detailTab = this.hasBookText(book.id) ? "read" : "overview";
          if (ci >= 0) { this.readCi = ci; this.readJumpCi = ci; this.chapterIndex = ci; }
          this.render();
          requestAnimationFrame(() => this.containerEl.querySelector(".sb-pet-home")?.dispatchEvent(new Event("sb-pet-open")));
          return;
        }
        this.detailTab = "chat";
        if (item.bookChatTurns && Array.isArray(item.bookChatTurns)) {
          this.bookChats[book.id] = { turns: item.bookChatTurns as any[], busy: false };
        }
        this.render();
      } else {
        this.toast("未找到对应书籍");
      }
      return;
    }
    if (item.kind === "roundtable") {
      this.mode = "roundtable";
      this.roundQuestion = item.title;
      if (item.sessionId) {
        this.thinkerSessionId = item.sessionId;
        localStorage.setItem("sb-thinker-active", item.sessionId);
      }
      this.render();
      return;
    }
  }

  private rdOpenBookDialog(modal: Modal, box: HTMLElement): void {
    // 阅读弹窗使用 Obsidian 自身的模态层，避免挂在 body 的自定义遮罩被工作区盖住。
    modal.modalEl.addClass("sb-book-dialog-host");
    modal.modalEl.setAttribute("data-draggable-panel", "true");
    applyCssProps(modal.titleEl, { "display": "none" });
    if (!box.querySelector(".sb-book-dialog-head")) {
      const h3 = box.querySelector(":scope > h3");
      if (h3) {
        const headRow = h("div", "sb-book-dialog-head");
        h3.replaceWith(headRow);
        headRow.appendChild(h3);
        const closeX = h("button", "sb-modal-x-btn", "×") as HTMLButtonElement;
        closeX.type = "button";
        closeX.setAttribute("aria-label", "关闭");
        closeX.onclick = () => modal.close();
        headRow.appendChild(closeX);
      }
    }
    const headEl = box.querySelector<HTMLElement>(".sb-book-dialog-head");
    if (headEl) headEl.setAttribute("data-drag-handle", "true");
    let unbindDrag: (() => void) | null = null;
    const prevOnClose = modal.onClose?.bind(modal);
    modal.onOpen = () => {
      const stripChrome = () => {
        Array.from(modal.modalEl.children).forEach((child) => {
          if (child !== modal.contentEl) child.remove();
        });
        modal.containerEl.querySelectorAll(".modal-close-button").forEach((el) => el.remove());
      };
      stripChrome();
      modal.contentEl.replaceChildren(box);
      requestAnimationFrame(stripChrome);
      unbindDrag = bindUniversalDraggable(modal.containerEl, { boundsPadding: 8 });
    };
    modal.onClose = () => {
      unbindDrag?.();
      unbindDrag = null;
      prevOnClose?.();
    };
    modal.open();
  }

  rdOpenMarksModal(book: Book, learning = false): void {
    const marks = this.rdAnnotationEntries(learning ? this.rdStudyMarksOf(book.id) : this.rdMarksOf(book.id)).map(entry=>({...entry.mark,kind:entry.kind,createdAt:entry.createdAt}));
    const modal = new Modal(this.app);
    let changed = false;
    modal.onClose = () => { if (changed && learning) this.render(); };
    const box = h("div", "sb-modal sb-marks-modal");
    const headRow = h("div", "sb-book-dialog-head");
    headRow.appendChild(h("h3", null, learning ? `《${book.title}》的知识学习摘录与笔记` : `《${book.title}》的原文摘录与笔记`));
    const closeX = h("button", "sb-modal-x-btn", "×") as HTMLButtonElement;
    closeX.type = "button";
    closeX.setAttribute("aria-label", "关闭");
    closeX.onclick = () => modal.close();
    headRow.appendChild(closeX);
    box.appendChild(headRow);
    const list = h("div", "sb-reader-marks-list");
    if (!marks.length) list.appendChild(h("div", "sb-reader-empty-marks", learning ? "还没有知识学习摘录或笔记。选中概念说明文字即可添加。" : "还没有原文摘录或笔记。阅读时选中文字即可添加。"));
    marks.forEach((m) => {
      const item = h("div", "sb-mark-item");
      const left = h("div");
      const chName = (book.chapters[m.ci] && book.chapters[m.ci].t) || "第 " + (m.ci + 1) + " 章";
      left.appendChild(h("div", "meta", (m.kind==="note"?"笔记 · ":"摘录 · ")+chName + " · " + (m.origin === "learning" ? "拆书笔记" : "原文")));
      const q = h("div", "q");
      if(m.kind==="note")left.appendChild(h("div","sb-mark-source-label","所选原文"));
      q.appendChild(document.createTextNode("「"));
      const mk=document.createElement("mark");mk.className=m.kind==="excerpt"?"sb-list-excerpt":"sb-list-note";mk.textContent=m.quote;q.appendChild(mk);
      q.appendChild(document.createTextNode("」"));
      left.appendChild(q);
      if(m.kind==="note"&&m.note){const note=h("div","note");note.appendChild(h("div","sb-mark-note-label","我的笔记"));note.appendChild(h("div","sb-mark-note-text",m.note));left.appendChild(note);}
      item.appendChild(left);
      const acts = h("div", "acts");
      const go = h("button", null, learning ? "知识学习" : "原文阅读");
      go.onclick = () => { modal.close(); if (learning) { this.chapterIndex = m.ci; this.conceptIndex = m.pi || 0; this.detailTab = "chapters"; } else { this.readJumpCi = m.ci; this.readJumpExact = m.quote; this.detailTab = "read"; } this.render(); };
      acts.appendChild(go);
      const removePart=()=>{
        changed = true;
        this.rdRemoveMarkPart(m,m.kind);
        applyCssProps(item, { "transition": "all 0.22s cubic-bezier(0.16, 1, 0.3, 1)" });
        applyCssProps(item, { "opacity": "0" });
        applyCssProps(item, { "transform": "translateX(20px)" });
        setTimeout(() => {
          item.remove();
          if (!list.querySelector(".sb-mark-item")) {
            list.appendChild(h("div", "sb-reader-empty-marks", learning ? "还没有知识学习摘录或笔记。选中概念说明文字即可添加。" : "还没有原文摘录或笔记。阅读时选中文字即可添加。"));
          }
        }, 220);
        if(!learning) this.rdRefreshCurrent(book);
      };
      const del=h("button","del",m.kind==="excerpt"?"删除摘录":"删除笔记");del.onclick=removePart;acts.appendChild(del);
      item.appendChild(acts);
      list.appendChild(item);
    });
    box.appendChild(list);
    this.rdOpenBookDialog(modal, box);
  }

  private rdOpenReaderBookmarks(book: Book): void {
    const modal = new Modal(this.app);
    const box = h("div", "sb-modal sb-bookmark-modal");
    box.appendChild(h("h3", null, "原文阅读书签"));
    box.appendChild(h("p", "sb-bookmark-subtitle", `《${book.title}》· 保存原文阅读位置`));
    const capture = h("div", "sb-bookmark-capture");
    capture.appendChild(h("div", "sb-bookmark-current", book.chapters[this.readCi]?.t || "当前阅读位置"));
    const add = h("button", "sb-bookmark-add", "添加当前位置书签") as HTMLButtonElement;
    add.type = "button"; capture.appendChild(add);
    const status = h("p", "sb-bookmark-status"); status.setAttribute("role", "status");
    const list = h("div", "sb-reader-marks-list");
    const draw = (): void => {
      list.replaceChildren();
      const entries = this.reading.bookmarks.filter((mark) => mark.bookId === book.id).sort((a, b) => b.ts - a.ts);
      if (!entries.length) list.appendChild(h("div", "sb-reader-empty-marks", "还没有原文阅读书签。保存当前位置，下次可以从这里继续阅读。"));
      entries.forEach((mark) => {
        const item = h("div", "sb-bookmark-item");
        const content = h("div", "sb-bookmark-content");
        content.appendChild(h("div", "sb-bookmark-chapter", book.chapters[mark.ci]?.t || "原文阅读"));
        content.appendChild(h("div", "sb-bookmark-date", `本章约 ${Math.round(mark.pos * 100)}%`));
        const acts = h("div", "sb-bookmark-acts");
        const go = h("button", "sb-bookmark-go", "继续阅读");
        go.onclick = () => { this.readCi = mark.ci; this.reading.progress[book.id] = { ci: mark.ci, pos: mark.pos, ts: Date.now() }; this.rdSave(); modal.close(); void this.rdShowChapter(book); };
        const remove = h("button", "sb-bookmark-remove", "删除");
        remove.onclick = async () => {
          const previous = this.reading.bookmarks;
          this.reading.bookmarks = previous.filter((entry) => entry.id !== mark.id);
          try {
            await saveReading(this.app, { v: 1, progress: this.reading.progress, marks: this.reading.marks, bookmarks: this.reading.bookmarks });
            status.textContent = "书签已删除";
            applyCssProps(item, { "transition": "all 0.22s cubic-bezier(0.16, 1, 0.3, 1)" });
            applyCssProps(item, { "opacity": "0" });
            applyCssProps(item, { "transform": "translateX(20px)" });
            setTimeout(() => {
              item.remove();
              if (!list.querySelector(".sb-bookmark-item")) {
                list.appendChild(h("div", "sb-reader-empty-marks", "还没有原文阅读书签。保存当前位置，下次可以从这里继续阅读。"));
              }
            }, 220);
          } catch {
            this.reading.bookmarks = previous;
            status.textContent = "删除未保存，请重试。";
          }
        };
        acts.append(go, remove); item.append(content, acts); list.appendChild(item);
      });
    };
    add.onclick = async () => {
      const body = document.querySelector(".sb-reader-body") as HTMLElement | null;
      const host = body ? this.rdScrollHost(body) : null;
      const pos = host ? Math.max(0, Math.min(1, host.scrollTop / Math.max(1, host.scrollHeight - host.clientHeight))) : 0;
      if (this.reading.bookmarks.some((mark) => mark.bookId === book.id && mark.ci === this.readCi && Math.abs(mark.pos - pos) < 0.005)) { status.textContent = "当前位置已有书签。"; return; }
      const entry = { id: "rbm" + Date.now(), bookId: book.id, ci: this.readCi, pos, ts: Date.now() };
      this.reading.bookmarks.push(entry); add.disabled = true; status.textContent = "正在保存…";
      try { await saveReading(this.app, { v: 1, progress: this.reading.progress, marks: this.reading.marks, bookmarks: this.reading.bookmarks }); status.textContent = "书签已保存。"; draw(); }
      catch { this.reading.bookmarks = this.reading.bookmarks.filter((mark) => mark.id !== entry.id); status.textContent = "书签保存失败，请重试。"; }
      finally { add.disabled = false; }
    };
    box.append(capture, status, list); const row = h("div", "sb-modal-row");
    const close = h("button", "sb-bookmark-close", "关闭"); close.onclick = () => modal.close();
    row.appendChild(close); box.appendChild(row);
    this.rdOpenBookDialog(modal, box); draw();
  }

  private rdOpenStudyBookmarks(book: Book): void {
    const modal = new Modal(this.app);
    const box = h("div", "sb-modal sb-bookmark-modal");
    box.appendChild(h("h3", null, "知识学习书签"));
    box.appendChild(h("p", "sb-bookmark-subtitle", `《${book.title}》· 保存当前章节与知识点`));
    const capture = h("div", "sb-bookmark-capture");
    const currentPoint = book.chapters[this.chapterIndex]?.pts?.[this.conceptIndex]?.k || "本章概览";
    const current = h("div", "sb-bookmark-current", `${book.chapters[this.chapterIndex]?.t || "当前章节"} · ${currentPoint}`);
    const add = h("button", "sb-bookmark-add", "添加当前位置书签") as HTMLButtonElement;
    add.type = "button";
    capture.append(current, add);
    const status = h("p", "sb-bookmark-status");
    status.setAttribute("role", "status");
    const list = h("div", "sb-reader-marks-list");
    const draw = (): void => {
      list.replaceChildren();
      const entries = this.study.bookmarks.filter((mark) => mark.bookId === book.id).sort((a, b) => b.ts - a.ts);
      if (!entries.length) list.appendChild(h("div", "sb-reader-empty-marks", "还没有知识学习书签。添加后可直接回到对应知识点。"));
      entries.forEach((mark) => {
        const item = h("div", "sb-bookmark-item");
        const content = h("div", "sb-bookmark-content");
        content.appendChild(h("div", "sb-bookmark-chapter", book.chapters[mark.ci]?.t || "知识学习"));
        content.appendChild(h("div", "sb-bookmark-date", book.chapters[mark.ci]?.pts?.[mark.pi]?.k || "本章概览"));
        const acts = h("div", "sb-bookmark-acts");
        const go = h("button", "sb-bookmark-go", "打开知识点");
        go.onclick = () => { this.chapterIndex = mark.ci; this.conceptIndex = mark.pi; this.detailTab = "chapters"; modal.close(); this.render(); };
        const remove = h("button", "sb-bookmark-remove", "删除");
        remove.onclick = async () => {
          const previous = this.study.bookmarks;
          this.study.bookmarks = previous.filter((entry) => entry.id !== mark.id);
          try {
            await saveStudy(this.app, this.study);
            status.textContent = "书签已删除";
            applyCssProps(item, { "transition": "all 0.22s cubic-bezier(0.16, 1, 0.3, 1)" });
            applyCssProps(item, { "opacity": "0" });
            applyCssProps(item, { "transform": "translateX(20px)" });
            setTimeout(() => {
              item.remove();
              if (!list.querySelector(".sb-bookmark-item")) {
                list.appendChild(h("div", "sb-reader-empty-marks", "还没有知识学习书签。添加后可直接回到对应知识点。"));
              }
            }, 220);
          } catch {
            this.study.bookmarks = previous;
            status.textContent = "删除未保存，请重试。";
          }
        };
        acts.append(go, remove); item.append(content, acts); list.appendChild(item);
      });
    };
    add.onclick = async () => {
      if (this.study.bookmarks.some((mark) => mark.bookId === book.id && mark.ci === this.chapterIndex && mark.pi === this.conceptIndex)) {
        status.textContent = "这个知识点已有书签。"; return;
      }
      const entry = { id: "sbm" + Date.now(), bookId: book.id, ci: this.chapterIndex, pi: this.conceptIndex, ts: Date.now() };
      this.study.bookmarks.push(entry); add.disabled = true; status.textContent = "正在保存…";
      try { await saveStudy(this.app, this.study); status.textContent = "书签已保存。"; draw(); }
      catch { this.study.bookmarks = this.study.bookmarks.filter((mark) => mark.id !== entry.id); status.textContent = "书签保存失败，请重试。"; }
      finally { add.disabled = false; }
    };
    box.append(capture, status, list);
    const row = h("div", "sb-modal-row");
    const close = h("button", "sb-btn-primary", "关闭"); close.onclick = () => modal.close();
    row.appendChild(close); box.appendChild(row);
    this.rdOpenBookDialog(modal, box); draw();
  }

  private getBookReadProgress(book: Book): { hasProgress: boolean; currentChapter: number; totalChapters: number; chapterPercent: number; overallPercent: number } {
    const totalChapters = Math.max(1, book.chapters?.length || 0);
    const prog = this.reading?.progress?.[book.id];
    if (!prog) {
      return { hasProgress: false, currentChapter: 0, totalChapters, chapterPercent: 0, overallPercent: 0 };
    }
    const ci = Math.min(Math.max(0, prog.ci || 0), totalChapters - 1);
    const pos = Math.max(0, Math.min(1, prog.pos || 0));
    const chapterPercent = Math.round(pos * 100);
    const overallPercent = Math.min(100, Math.max(1, Math.round(((ci + pos) / totalChapters) * 100)));
    return {
      hasProgress: true,
      currentChapter: ci + 1,
      totalChapters,
      chapterPercent,
      overallPercent,
    };
  }

  private renderReadProgressBar(book: Book, isList = false): HTMLElement {
    const rp = this.getBookReadProgress(book);
    const wrap = h("div", "sb-book-progress" + (rp.hasProgress ? " is-started" : "") + (isList ? " is-list" : ""));
    const head = h("div", "sb-book-progress-head");
    head.appendChild(h("span", "sb-book-progress-chap", rp.hasProgress ? `第 ${rp.currentChapter}/${rp.totalChapters} 章` : `共 ${rp.totalChapters} 章 · 未开始`));
    head.appendChild(h("span", "sb-book-progress-pct", `${rp.overallPercent}%`));
    const track = h("div", "sb-book-progress-track");
    const fill = h("span", "sb-book-progress-fill");
    fill.style.width = `${rp.overallPercent}%`;
    track.appendChild(fill);
    wrap.appendChild(head);
    wrap.appendChild(track);
    return wrap;
  }

  renderBook(root: HTMLElement): void {
    const book = this.books.find((b) => b.id === this.currentBookId);
    if (!book) {
      this.mode = "shelf";
      this.render();
      return;
    }

    const totalPts = countPoints(book);
    const bookSkills = skillsForBook(book, this.skills);
    if (this.detailTab === "confirm" && !book.pending?.skills?.length) this.detailTab = "skills";

    const toolbar = h("div", "sb-book-toolbar");
    const menuTrigger = h("button", "sb-btn-ghost sb-book-menu-trigger") as HTMLButtonElement;
    menuTrigger.type = "button";
    setSafeHtml(menuTrigger, '<svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16"/></svg>');
    menuTrigger.setAttribute("aria-label", "显示或隐藏侧边栏");
    const goShelf = () => {
      this.mode = "shelf";
      this.render();
    };
    const home = h("button", "sb-book-back", "智库首页") as HTMLButtonElement;
    home.type = "button";
    home.onclick = () => this.showHomeLanding();
    const back = h("button", "sb-book-back", "返回书架") as HTMLButtonElement;
    back.type = "button";
    back.onclick = goShelf;
    const immersiveBtn = h("button", "sb-book-back sb-book-immersive-btn") as HTMLButtonElement;
    immersiveBtn.type = "button";
    immersiveBtn.title = "沉浸式阅读（一键隐藏顶栏、导航栏与目录）";
    immersiveBtn.setAttribute("aria-label", "进入沉浸式阅读");
    setSafeHtml(immersiveBtn, '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg><span>沉浸式阅读</span>');
    toolbar.append(menuTrigger, home, back, immersiveBtn);
    root.appendChild(toolbar);

    const immersiveExitBtn = h("button", "sb-book-back sb-book-immersive-exit") as HTMLButtonElement;
    immersiveExitBtn.type = "button";
    immersiveExitBtn.title = "退出沉浸阅读，恢复之前布局";
    immersiveExitBtn.setAttribute("aria-label", "退出沉浸阅读");
    setSafeHtml(immersiveExitBtn, '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7"/></svg><span>退出沉浸</span>');
    root.appendChild(immersiveExitBtn);

    const shell = h("div", "sb-book-space");
    const aside = h("aside", "sb-book-sidebar");
    const closeMenu = h("button", "sb-book-menu-close", "×") as HTMLButtonElement;
    closeMenu.setAttribute("aria-label", "关闭本书目录");
    aside.appendChild(closeMenu);
    const identity = h("button", "sb-book-identity") as HTMLButtonElement;
    identity.type = "button";
    identity.onclick = () => { this.detailTab = "overview"; this.render(); };
    const miniCover = h("div", "sb-book-mini-cover");
    miniCover.style.background = book.color;
    miniCover.appendChild(h("span", null, book.title.split(/[：:(（]/)[0]));
    this.applyBookCover(miniCover, book);
    const identityText = h("div");
    identityText.appendChild(h("strong", null, book.title));
    identityText.appendChild(h("small", null, `${totalPts} 个知识点 · ${bookSkills.length} 项技能`));
    identity.append(miniCover, identityText);
    aside.appendChild(identity);
    const localSearch = h("div", "sb-book-local-search");
    const searchInput = h("input") as HTMLInputElement;
    searchInput.type = "search";
    searchInput.placeholder = "搜索本书的知识或技能";
    searchInput.setAttribute("aria-label", searchInput.placeholder);
    const searchResults = h("div", "sb-book-search-results");
    searchResults.hidden = true;
    searchResults.setAttribute("aria-live", "polite");
    searchInput.oninput = () => {
      searchResults.replaceChildren();
      const query = searchInput.value.trim().toLowerCase();
      searchResults.hidden = !query;
      if (!query) return;
      const matches: Array<{ name: string; source: string; open: () => void }> = [];
      book.chapters.forEach((chapter, ci) => chapter.pts?.forEach((point, pi) => {
        if (`${point.k} ${point.d || ""}`.toLowerCase().includes(query)) {
          matches.push({ name: point.k, source: chapter.t, open: () => {
            this.chapterIndex = ci; this.conceptIndex = pi; this.detailTab = "chapters"; this.render();
          } });
        }
      }));
      bookSkills.forEach((skill) => {
        if (`${skill.name} ${skill.desc || ""}`.toLowerCase().includes(query)) {
          matches.push({ name: skill.name, source: "技能库", open: () => {
            this.selectedSkillId = skill.id;
            this.bookSkillsExpanded = true;
            this.detailTab = "skills";
            this.render();
          } });
        }
      });
      searchResults.appendChild(h("small", "sb-book-search-count", matches.length ? `找到 ${matches.length} 项` : "本书暂无匹配内容"));
      matches.slice(0, 8).forEach((match) => {
        const result = h("button", "sb-book-search-result") as HTMLButtonElement;
        result.type = "button";
        result.appendChild(h("strong", null, match.name));
        result.appendChild(h("small", null, match.source));
        result.onclick = match.open;
        searchResults.appendChild(result);
      });
    };
    searchInput.onkeydown = (event) => {
      if (event.key === "Escape") { searchInput.value = ""; searchResults.hidden = true; searchResults.replaceChildren(); }
      else if (event.key === "Enter" && !event.isComposing) { event.preventDefault(); (searchResults.querySelector(".sb-book-search-result") as HTMLButtonElement | null)?.click(); }
    };
    localSearch.append(searchInput, searchResults);
    aside.appendChild(localSearch);
    const navigation = h("nav", "sb-book-navigation");
    navigation.setAttribute("aria-label", "本书导航");
    const displayBookSkills = this.getBookDisplaySkills(book, bookSkills);
    if (this.detailTab === "skills" && displayBookSkills.length) {
      if (!this.selectedSkillId || !displayBookSkills.some((s) => s.id === this.selectedSkillId || s.name === this.selectedSkillId)) {
        this.selectedSkillId = displayBookSkills[0].id;
      }
    }
    let navSkillsWrap: HTMLElement | null = null;
    const tabDefs: Array<[DetailTab, string, string]> = [["overview", "<rect x='3' y='3' width='7' height='7' rx='1.5'/><rect x='14' y='3' width='7' height='7' rx='1.5'/><rect x='3' y='14' width='7' height='7' rx='1.5'/><rect x='14' y='14' width='7' height='7' rx='1.5'/>", "本书概览"], ["read", "<path d='M12 5c-3-2-6-2-9-1v15c3-1 6-1 9 1m0-15c3-2 6-2 9-1v15c-3-1-6-1-9 1m0-15v15'/>", "阅读原著"], ["chapters", "<path d='M9 18h6m-5 3h4M8 13a7 7 0 1 1 8 0c-1 1-1 2-1 3H9c0-1 0-2-1-3Z'/>", "重点知识"], ["skills", "<path d='M12 2 2 7l10 5 10-5-10-5Z'/><path d='m2 12 10 5 10-5'/><path d='m2 17 10 5 10-5'/>", "技能库"]];
    tabDefs.forEach(([key, iconPath, label]) => {
      const item = h("button", "sb-book-nav-item" + (this.detailTab === key ? " active" : "")) as HTMLButtonElement;
      item.type = "button";
      item.dataset.tab = key;
      const icon = h("span", "sb-book-nav-icon");
      icon.setAttribute("aria-hidden", "true");
      setSafeHtml(icon, `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${iconPath}</svg>`);
      item.appendChild(icon);
      item.appendChild(h("span", null, label));
      if (key === "chapters") item.appendChild(h("small", null, String(totalPts)));
      if (key === "skills" && displayBookSkills.length) {
        const chev = h("span", "sb-book-nav-chevron" + (this.detailTab === "skills" && this.bookSkillsExpanded ? " is-open" : ""));
        chev.setAttribute("aria-hidden", "true");
        setSafeHtml(chev, '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>');
        item.appendChild(chev);
      }
      item.onclick = () => {
        if (key === "skills") {
          if (this.detailTab === "skills") {
            if (displayBookSkills.length && navSkillsWrap) {
              this.bookSkillsExpanded = !this.bookSkillsExpanded;
              navSkillsWrap.hidden = !this.bookSkillsExpanded;
              item.querySelector(".sb-book-nav-chevron")?.classList.toggle("is-open", this.bookSkillsExpanded);
            }
            return;
          }
          this.bookSkillsExpanded = true;
          this.detailTab = "skills";
          this.render();
          return;
        }
        if (this.detailTab === key) return;
        const canFastSwap = (this.detailTab === "read" || this.detailTab === "chapters") && (key === "read" || key === "chapters");
        if (canFastSwap) {
          if (this._lastRenderedState) {
            this._navHistory.push({ ...this._lastRenderedState });
            if (this._navHistory.length > 50) this._navHistory.shift();
            this._navForwardHistory = [];
          }
          this.detailTab = key;
          if (this._lastRenderedState) this._lastRenderedState.detailTab = key;
          navigation.querySelectorAll<HTMLButtonElement>(".sb-book-nav-item").forEach((b) => {
            b.classList.toggle("active", b.dataset.tab === key);
          });
          main.classList.toggle("sb-book-reading-layout", key === "read");
          main.classList.toggle("sb-book-learning-layout", key === "chapters");
          head.classList.toggle("original", key === "read");
          head.classList.toggle("learning", key === "chapters");
          const progEl = head.querySelector(".sb-header-progressline") as HTMLElement | null;
          if (progEl) {
            progEl.classList.toggle("sb-original-progressline", key === "read");
            progEl.classList.toggle("sb-learning-progressline", key === "chapters");
          }
          const posEl = head.querySelector(".sb-reading-book-position") as HTMLElement | null;
          const fillEl = head.querySelector(".sb-header-progressline .sb-reader-progressfill") as HTMLElement | null;
          if (key === "read") {
            const rpNow = this.getBookReadProgress(book);
            if (posEl) posEl.textContent = `第 ${this.readCi + 1}/${book.chapters.length} 章 · ${rpNow.overallPercent}%`;
            if (fillEl) fillEl.style.width = `${rpNow.overallPercent}%`;
          } else {
            const chPct = Math.round(((this.chapterIndex + 1) / Math.max(1, book.chapters.length)) * 100);
            if (posEl) posEl.textContent = `第 ${this.chapterIndex + 1}/${book.chapters.length} 章 · ${chPct}%`;
            if (fillEl) fillEl.style.width = `${chPct}%`;
          }
          body.className = "sb-detail-body" + (key === "chapters" ? " sb-study-mode" : "");
          body.replaceChildren();
          main.scrollTop = 0;
          try {
            if (key === "read") this.renderReader(body, book);
            else this.renderChapters(body, book);
          } catch (err) {
            console.error("[智库] 切换书籍视图异常:", err);
            body.replaceChildren(h("p", "sb-reader-empty", "页面加载遇到异常，请点击左侧目录或刷新重试。"));
          }
          return;
        }
        this.detailTab = key;
        this.render();
      };
      navigation.appendChild(item);
      if (key === "skills" && displayBookSkills.length) {
        navSkillsWrap = h("div", "sb-book-nav-skills");
        navSkillsWrap.hidden = !(this.detailTab === "skills" && this.bookSkillsExpanded);
        displayBookSkills.forEach((sk, idx) => {
          const skBtn = h("button", "sb-book-nav-skill-item" + (this.selectedSkillId === sk.id || this.selectedSkillId === sk.name ? " is-active" : "")) as HTMLButtonElement;
          skBtn.type = "button";
          skBtn.dataset.skillId = sk.id;
          skBtn.appendChild(h("span", "sb-book-nav-skill-no", String(idx + 1).padStart(2, "0")));
          skBtn.appendChild(h("span", "sb-book-nav-skill-name", sk.name));
          skBtn.title = sk.name;
          skBtn.onclick = () => {
            this.selectedSkillId = sk.id;
            navSkillsWrap?.querySelectorAll<HTMLButtonElement>(".sb-book-nav-skill-item").forEach((b) => {
              b.classList.toggle("is-active", b.dataset.skillId === sk.id);
            });
            if (this.detailTab === "skills" && this._selectBookSkill) {
              this._selectBookSkill(sk.id);
              main.scrollTop = 0;
            } else {
              this.detailTab = "skills";
              this.bookSkillsExpanded = true;
              this.render();
            }
          };
          navSkillsWrap!.appendChild(skBtn);
        });
        navigation.appendChild(navSkillsWrap);
      }
    });
    aside.appendChild(navigation);
    if (book.pending?.skills?.length) {
      const confirm = h("button", "sb-book-management", `新增候选（${book.pending.skills?.length || 0}）`) as HTMLButtonElement;
      confirm.onclick = () => { this.detailTab = "confirm"; this.render(); };
      aside.appendChild(confirm);
    }
    const backdrop = h("button", "sb-book-backdrop") as HTMLButtonElement;
    backdrop.setAttribute("aria-label", "关闭本书目录");
    const close = () => shell.classList.remove("nav-open");
    shell.classList.toggle("nav-collapsed", this.bookNavCollapsed);
    menuTrigger.classList.toggle("is-expanded", this.bookNavCollapsed);
    menuTrigger.onclick = () => {
      if ((shell.parentElement?.clientWidth || window.innerWidth) <= 760) {
        shell.classList.toggle("nav-open");
        menuTrigger.classList.toggle("is-expanded", shell.classList.contains("nav-open"));
      } else {
        this.bookNavCollapsed = !this.bookNavCollapsed;
        shell.classList.toggle("nav-collapsed", this.bookNavCollapsed);
        menuTrigger.classList.toggle("is-expanded", this.bookNavCollapsed);
      }
    };
    closeMenu.onclick = close;
    backdrop.onclick = close;
    const main = h("main", "sb-book-main" + (this.detailTab === "read" ? " sb-book-reading-layout" : this.detailTab === "chapters" ? " sb-book-learning-layout" : "") + (this.bookDirHidden ? " sb-dir-is-collapsed" : ""));

    // 顶部详情头（阅读态弱化：封面/统计收起，管理操作不出现）
    const reading = this.detailTab === "read";
    const compactHeader = ["read", "chapters", "skills", "chat"].includes(this.detailTab);
    const head = h("header", "sb-detail-head" + (this.detailTab === "overview" ? " overview overview-v2" : "") + (compactHeader ? " reading" : "") + (reading || this.detailTab === "chapters" ? " sb-book-study-head" : "") + (this.detailTab === "read" ? " original" : "") + (this.detailTab === "chapters" ? " learning" : ""));
    const cover = h("div", "sb-detail-cover");
    cover.style.background = book.color;
    cover.appendChild(h("span", "cover-title", book.title.split(/[：:(（]/)[0]));
    this.applyBookCover(cover, book);
    if (this.detailTab === "overview") {
      const stage = h("div", "sb-book-cover-stage");
      stage.appendChild(cover);
      head.appendChild(stage);
    } else head.appendChild(cover);

    const info = h("div", "sb-detail-info");
    const titleRow = h("div", "sb-detail-title-row");
    titleRow.appendChild(h("h2", "sb-detail-title", book.title));
    if (this.detailTab === "overview") {
      const actionsWrap = h("div", "sb-book-detail-actions");
      const chatLaunch = h("button", "sb-book-chat-launch sb-book-chat-launch-prominent") as HTMLButtonElement;
      chatLaunch.type = "button";
      chatLaunch.setAttribute("aria-label", `与《${book.title}》对话`);
      setSafeHtml(chatLaunch, `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg><span>与本书对话</span>`);
      chatLaunch.onclick = () => { this.detailTab = "chat"; this.render(); };
      actionsWrap.appendChild(chatLaunch);

      const delBtn = h("button", "sb-book-delete-btn") as HTMLButtonElement;
      delBtn.type = "button";
      delBtn.setAttribute("aria-label", `从书架中移出《${book.title}》`);
      setSafeHtml(delBtn, `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg><span>移出书架</span>`);
      delBtn.onclick = () => { void this.openDeleteBook(book); };
      actionsWrap.appendChild(delBtn);

      titleRow.appendChild(actionsWrap);
    }
    info.appendChild(titleRow);
    info.appendChild(h("div", "sb-detail-author", book.author));
    if (!compactHeader && this.detailTab !== "overview") {
      const meta = h("div", "sb-detail-meta");
      const metaData: Array<[string, string]> = [
        [String(book.chapters.length), "章"],
        [String(totalPts), "知识点"],
        [String(bookSkills.length), "技能"],

      ];
      metaData.forEach(([n, l]) => meta.appendChild(h("span", null, `${n} ${l}`)));
      info.appendChild(meta);
      const introText = getBookIntro(book);
      if (introText) info.appendChild(h("p", "sb-space-intro", introText));
    }
    if (this.detailTab === "overview") {
      const introduction = getBookIntro(book);
      if (introduction) info.appendChild(h("div", "sb-book-space-description", introduction));
    }
    head.appendChild(info);

    if (this.detailTab === "chapters" || this.detailTab === "read") {
      const rp = this.getBookReadProgress(book);
      const chPct = Math.round(((this.chapterIndex + 1) / Math.max(1, book.chapters.length)) * 100);
      info.appendChild(h("p", "sb-reading-book-position", this.detailTab === "read" ? `第 ${this.readCi + 1}/${book.chapters.length} 章 · ${rp.overallPercent}%` : `第 ${this.chapterIndex + 1}/${book.chapters.length} 章 · ${chPct}%`));
      const tools = h("div", "sb-reading-header-tools sb-study-header-tools");
      const tabletDirBtn = h("button", "sb-btn-ghost sb-tablet-dir-reopen") as HTMLButtonElement;
      tabletDirBtn.type = "button";
      tabletDirBtn.title = "展开章节目录";
      tabletDirBtn.setAttribute("aria-label", "展开章节目录");
      setSafeHtml(tabletDirBtn, '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16M13 9l3 3-3 3"/></svg><span>目录</span>');
      tabletDirBtn.onclick = () => {
        const dirHost = main.querySelector<HTMLElement>(".sb-reader-with-directory, .sb-ch-layout");
        if (dirHost) this.setBookDirectoryHidden(dirHost, false);
      };
      const excerpts = h("button", "sb-btn-ghost") as HTMLButtonElement;
      setSafeHtml(excerpts, '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M8 8h3M8 12h2m2 4 1-4 7-7a2.1 2.1 0 0 1 3 3l-7 7-4 1Zm6-9 3 3"/></svg><span>摘录与笔记</span>');
      excerpts.type = "button";
      excerpts.onclick = () => this.rdOpenMarksModal(book, this.detailTab === "chapters");
      const bookmarks = h("button", "sb-btn-ghost") as HTMLButtonElement;
      setSafeHtml(bookmarks, '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h12v17l-6-4-6 4V4Z"/></svg><span>书签</span>');
      bookmarks.type = "button";
      bookmarks.onclick = () => this.detailTab === "chapters" ? this.rdOpenStudyBookmarks(book) : this.rdOpenReaderBookmarks(book);
      const fsGroup = h("div", "sb-reader-font-controls");
      const fsDec = h("button", "sb-reader-fs-btn", "A-") as HTMLButtonElement;
      fsDec.type = "button";
      fsDec.title = "缩小字号";
      fsDec.onclick = () => this.setReaderFontSize(this.getReaderFontSize() - 1);
      const fsVal = h("span", "sb-reader-fs-val", String(this.getReaderFontSize()));
      fsVal.title = "点击恢复默认 20px";
      applyCssProps(fsVal, { "cursor": "pointer" });
      fsVal.onclick = () => this.setReaderFontSize(20);
      const fsInc = h("button", "sb-reader-fs-btn", "A+") as HTMLButtonElement;
      fsInc.type = "button";
      fsInc.title = "放大字号";
      fsInc.onclick = () => this.setReaderFontSize(this.getReaderFontSize() + 1);
      fsGroup.append(fsDec, fsVal, fsInc);
      tools.append(tabletDirBtn, fsGroup, excerpts, bookmarks);
      head.appendChild(tools);
    }
    if (this.detailTab === "chapters" || this.detailTab === "read") {
      const rpInit = this.getBookReadProgress(book);
      const chPctInit = Math.round(((this.chapterIndex + 1) / Math.max(1, book.chapters.length)) * 100);
      const progress = h("div", `sb-reader-progressline sb-header-progressline ${this.detailTab === "read" ? "sb-original-progressline" : "sb-learning-progressline"}`);
      const fill = h("span", "sb-reader-progressfill");
      fill.style.width = `${this.detailTab === "read" ? rpInit.overallPercent : chPctInit}%`;
      fill.setAttribute("aria-hidden", "true");
      progress.appendChild(fill);
      head.appendChild(progress);
    }

    const actions = h("div", "sb-detail-actions");
    if (book.pending?.skills?.length && !reading) {
      const pendingCount = (book.pending.skills || []).length;
      const postBtn = h("button", "sb-btn-ghost hot", `新增候选（${pendingCount}）`) as HTMLButtonElement;
      postBtn.onclick = () => { this.detailTab = "confirm"; this.render(); };
      actions.appendChild(postBtn);
    }
    if (actions.childElementCount) aside.appendChild(actions);
    main.appendChild(head);

    const matchingPending = this.pendingDissections?.find((p) => p.title === book.title || p.sourceId === book.id || (book as any).sourceId === p.sourceId);
    if (matchingPending && this.detailTab === "overview") {
      const banner = h("div", "sb-book-pending-banner");
      const bInfo = h("div", "sb-book-pending-banner-info");
      setSafeHtml(bInfo, `<strong>⚡ 发现未完成的拆解断点</strong><span>本书已解析 ${matchingPending.completedChapters}/${matchingPending.totalChapters} 章，断点已在本地保留。</span>`);
      banner.appendChild(bInfo);
      const bActions = h("div", "sb-book-pending-banner-actions");
      const bResume = h("button", "sb-btn-primary sb-book-banner-resume-btn", "从断点继续拆解") as HTMLButtonElement;
      bResume.onclick = () => void this.resumePendingDissection(matchingPending);
      const bDiscard = h("button", "sb-btn-ghost sb-book-banner-discard-btn", "清空断点") as HTMLButtonElement;
      bDiscard.onclick = async () => {
        const ok = (window as any).showRetroConfirm
          ? await (window as any).showRetroConfirm({
              title: "清空断点缓存",
              badge: "删除缓存",
              message: `放弃并删除《${book.title}》的拆解断点缓存后，已解析的章节断点将被清除。`,
              question: `确定放弃并删除《${book.title}》的拆解断点缓存吗？`,
              confirmText: "清空断点",
              cancelText: "保留断点",
              danger: true
            })
          : confirm(`确定放弃并删除《${book.title}》的拆解断点缓存？`);
        if (ok) {
          bDiscard.disabled = true;
          await removePendingDissection(this.app, matchingPending.sourceId);
          this.pendingDissections = await loadPendingDissections(this.app);
          this.render();
        }
      };
      bActions.append(bResume, bDiscard);
      banner.appendChild(bActions);
      main.appendChild(banner);
    }

    const body = h("div", "sb-detail-body" + (this.detailTab === "chapters" ? " sb-study-mode" : ""));
    main.appendChild(body);
    shell.append(aside, backdrop, main);
    root.appendChild(shell);
    try {
      if (this.detailTab === "read") this.renderReader(body, book);
      else if (this.detailTab === "overview") this.renderOverview(body, book);
      else if (this.detailTab === "chapters") this.renderChapters(body, book);
      else if (this.detailTab === "skills") this.renderBookSkills(body, book, bookSkills);
      else if (this.detailTab === "chat") this.renderBookChat(body, book);
      else if (this.detailTab === "confirm" && book.pending) this.renderConfirm(body, book);
      else this.renderOverview(body, book);
    } catch (err) {
      console.error("[智库] 渲染书籍视图异常:", err);
      body.replaceChildren(h("p", "sb-reader-empty", "页面加载遇到异常，请点击左侧目录或刷新重试。"));
    }

    // 当鼠标在边距、导航栏、侧边栏或非画布区域时，保证滚轮都能顺畅滚动正文区域
    const onOuterWheel = (e: WheelEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      // 若鼠标正在思维导图画布、目录面板或书籍侧边栏上，保持独立滚动，绝不联动正文
      if (target.closest("svg.sb-mindmap-svg, .sb-radial-svg, .sb-v3-canvas, .sb-book-directory, .sb-book-sidebar")) return;
      // 若处于有自身独立滚动条的子容器且尚未触及边界，优先自身滚动
      const innerScrollable = target.closest("textarea, input, .sb-explore-inspector") as HTMLElement | null;
      if (innerScrollable) {
        const canScrollUp = e.deltaY < 0 && innerScrollable.scrollTop > 0;
        const canScrollDown = e.deltaY > 0 && (innerScrollable.scrollTop + innerScrollable.clientHeight < innerScrollable.scrollHeight - 1);
        if (canScrollUp || canScrollDown) return;
      }
      main.scrollTop += e.deltaY;
    };
    root.addEventListener("wheel", onOuterWheel, { passive: true });
    // 顶部信息栏固定：把它的实际高度写入 --sb-rd-hd，供阅读/学习目录与工具条 sticky 精确定位
    const syncHd = () => {
      const host = main;
      if (this.bookImmersive) {
        setCssPropImportant(host, "--sb-rd-hd", "0px");
        setCssPropImportant(host, "--sb-rd-stick", "12px");
        return;
      }
      const hd = host.querySelector(".sb-detail-head.reading") as HTMLElement | null;
      if (!hd) return;
      const hh = Math.round(hd.getBoundingClientRect().height);
      if (hh > 0) {
        host.style.setProperty("--sb-rd-hd", hh + "px");
        host.style.setProperty("--sb-rd-stick", hh + 12 + "px");
      }
    };
    let hideTabletHud: (() => void) | null = null;
    const setBookImmersive = (next: boolean) => {
      // 记录切换前的阅读锚点（优先原文命中段落，其次首个可见段落/概念卡），切换后补偿滚动，避免内容被挤出视口
      const scrollTarget = (body.querySelector(".sb-reader-body, .sb-ch-panel") as HTMLElement | null) || body;
      const scroller = this.rdScrollHost(scrollTarget);
      const hostRect = scroller.getBoundingClientRect();
      const anchorCandidates = Array.from(root.querySelectorAll<HTMLElement>(
        ".sb-reader-hit-para, mark.sb-reader-hit, .sb-reader-body p, .sb-reader-body > *, .sb-study-detail"
      ));
      const hitAnchor = anchorCandidates.find((e) => e.matches(".sb-reader-hit-para, mark.sb-reader-hit"));
      const anchorEl = hitAnchor || anchorCandidates.find((e) => {
        const r = e.getBoundingClientRect();
        return r.height > 0 && r.bottom > hostRect.top + 80 && r.top < hostRect.bottom;
      });
      const anchorTopBefore = anchorEl ? anchorEl.getBoundingClientRect().top - hostRect.top : 0;
      const restoreAnchor = () => {
        if (scroller !== root && root.scrollTop !== 0) root.scrollTop = 0;
        if (scroller !== main && getComputedStyle(main).overflowY === "hidden" && main.scrollTop !== 0) main.scrollTop = 0;
        if (!anchorEl || !anchorEl.isConnected) return;
        const delta = (anchorEl.getBoundingClientRect().top - scroller.getBoundingClientRect().top) - anchorTopBefore;
        if (Math.abs(delta) > 1) scroller.scrollTop += delta;
      };
      if (next && !this.bookImmersive) {
        this.bookImmersiveSnapshot = {
          navCollapsed: this.bookNavCollapsed,
          dirHidden: this.bookDirHidden,
        };
      }
      this.bookImmersive = next;
      root.classList.toggle("sb-book-immersive", next);
      immersiveBtn.setAttribute("aria-pressed", String(next));
      immersiveExitBtn.setAttribute("aria-pressed", String(next));
      if (!next) {
        if (this.bookImmersiveSnapshot) {
          this.bookNavCollapsed = this.bookImmersiveSnapshot.navCollapsed;
          this.bookDirHidden = this.bookImmersiveSnapshot.dirHidden;
          this.bookImmersiveSnapshot = null;
        }
        shell.classList.toggle("nav-collapsed", this.bookNavCollapsed);
        menuTrigger.classList.toggle("is-expanded", this.bookNavCollapsed);
        root.querySelectorAll<HTMLElement>(".sb-reader-with-directory, .sb-ch-layout").forEach((dirHost) => {
          this.setBookDirectoryHidden(dirHost, this.bookDirHidden);
        });
        if (document.body.classList.contains("sb-tablet-mode")) {
          hideTabletHud?.();
          this._mobileHudInst?.$set({ visible: false, immersive: false });
        }
      }
      syncHd();
      restoreAnchor();
      requestAnimationFrame(() => { syncHd(); restoreAnchor(); });
      setTimeout(restoreAnchor, 120);
    };
    immersiveBtn.onclick = () => setBookImmersive(true);
    immersiveExitBtn.onclick = () => setBookImmersive(false);
    root.classList.toggle("sb-book-immersive", this.bookImmersive);
    immersiveBtn.setAttribute("aria-pressed", String(this.bookImmersive));
    immersiveExitBtn.setAttribute("aria-pressed", String(this.bookImmersive));
    if (this.detailTab === "read" || this.detailTab === "chapters") {
      syncHd();
      requestAnimationFrame(syncHd);

      // 手机端 & 平板沉浸式：微信读书式浮层 HUD（Svelte 响应式组件），点击正文呼出，滚动自动隐藏
      if (this._mobileHudInst) {
        try { this._mobileHudInst.$destroy(); } catch {}
        this._mobileHudInst = null;
      }
      this._syncMobileReadHud = null;
      const isPhoneHud = document.body.classList.contains("sb-phone-mode");
      const isTabletHud = document.body.classList.contains("sb-tablet-mode");
      if (isPhoneHud || isTabletHud) {
        let hudVisible = false;
        const computeHudState = () => {
          if (this.detailTab === "read") {
            const rpNow = this.getBookReadProgress(book);
            const remain = Math.max(0, 100 - rpNow.overallPercent);
            return {
              progressText: `第 ${rpNow.currentChapter}/${rpNow.totalChapters} 章 · 已读 ${rpNow.overallPercent}%（余 ${remain}%）`,
              progressPercent: rpNow.overallPercent,
              activeChapterIndex: this.readCi,
            };
          }
          const totalCh = Math.max(1, book.chapters.length);
          const curCh = this.chapterIndex + 1;
          const pts = book.chapters[this.chapterIndex]?.pts || [];
          const ptCount = pts.length;
          const curPt = ptCount ? Math.min(this.conceptIndex + 1, ptCount) : 0;
          const pct = ptCount ? Math.round((curPt / ptCount) * 100) : Math.round((curCh / totalCh) * 100);
          return {
            progressText: ptCount
              ? `第 ${curCh}/${totalCh} 章 · 知识点 ${curPt}/${ptCount} (${pct}%)`
              : `第 ${curCh}/${totalCh} 章 · ${pct}%`,
            progressPercent: pct,
            activeChapterIndex: this.chapterIndex,
          };
        };

        const syncHudProgress = () => {
          if (!this._mobileHudInst) return;
          const st = computeHudState();
          this._mobileHudInst.$set({
            visible: hudVisible,
            progressText: st.progressText,
            progressPercent: st.progressPercent,
            fontSize: this.getReaderFontSize(),
            immersive: this.bookImmersive,
            activeChapterIndex: st.activeChapterIndex,
          });
        };
        const hideHud = () => {
          if (!hudVisible) return;
          hudVisible = false;
          this._mobileHudInst?.$set({ visible: false });
        };
        hideTabletHud = hideHud;

        const initial = computeHudState();
        this._mobileHudInst = new MobileReadHud({
          target: root,
          props: {
            visible: false,
            progressText: initial.progressText,
            progressPercent: initial.progressPercent,
            fontSize: this.getReaderFontSize(),
            immersive: this.bookImmersive,
            activeChapterIndex: initial.activeChapterIndex,
            chapters: book.chapters.map((ch, idx) => ({ index: idx, title: ch.t })),
            onSelectChapter: (ci: number) => {
              hideHud();
              if (this.detailTab === "chapters") {
                this.switchStudyChapterInPlace(book, ci);
              } else {
                this.readCi = ci;
                this.readJumpCi = ci;
                const liveBody = this.contentEl?.querySelector(".sb-reader-body") as HTMLElement | null;
                if (liveBody) {
                  this.readJumpCi = null;
                  void this.rdShowChapter(book, liveBody).then(() => syncHudProgress());
                } else {
                  this.render();
                }
              }
            },
            onChangeFontSize: (nextSize: number) => {
              this.setReaderFontSize(nextSize);
              syncHudProgress();
            },
            onToggleImmersive: () => {
              setBookImmersive(!this.bookImmersive);
              syncHudProgress();
            },
            onOpenBookmarks: () => {
              hideHud();
              if (this.detailTab === "chapters") this.rdOpenStudyBookmarks(book);
              else this.rdOpenReaderBookmarks(book);
            },
            onOpenMarks: () => {
              hideHud();
              this.rdOpenMarksModal(book, this.detailTab === "chapters");
            },
          },
        });
        this._syncMobileReadHud = syncHudProgress;

        // 点击阅读区任意空白/正文唤出或收起 HUD（手机端常驻可用；平板端仅在沉浸式阅读时呼出）
        body.addEventListener("click", (ev: MouseEvent) => {
          const phoneNow = document.body.classList.contains("sb-phone-mode");
          const tabletImmersiveNow = document.body.classList.contains("sb-tablet-mode") && this.bookImmersive;
          if (!phoneNow && !tabletImmersiveNow) return;
          const target = ev.target as HTMLElement | null;
          if (!target) return;
          if (target.closest("button, a, input, textarea, select, .sb-mobile-read-hud, .sb-unified-dropdown, .sb-mobile-swipe-dots, .sb-reading-selector")) return;
          const sel = window.getSelection();
          if (sel && sel.toString().trim().length > 0) return;
          if (hudVisible) {
            hideHud();
          } else {
            hudVisible = true;
            syncHudProgress();
          }
        });

        // 滚动屏幕时自动隐藏 HUD（同时监听平板端独立滚动容器 .sb-reader-body / .sb-ch-panel）
        let lastScrollY = -1;
        const onReadingScroll = (ev: Event) => {
          if (!hudVisible) return;
          const el = ev.target as HTMLElement | null;
          const curY = el ? el.scrollTop : 0;
          if (lastScrollY >= 0 && Math.abs(curY - lastScrollY) > 6) {
            hideHud();
          }
          lastScrollY = curY;
        };
        const innerScrollEl = body.querySelector<HTMLElement>(".sb-reader-body, .sb-ch-panel");
        const scrollTargets = [root, main, innerScrollEl, root.closest(".sb-content") as HTMLElement | null].filter(Boolean) as HTMLElement[];
        scrollTargets.forEach((stEl) => stEl.addEventListener("scroll", onReadingScroll, { passive: true }));
      }
    }
    const learningHost = window.matchMedia("(min-width:901px)").matches
      ? main : ((root.closest(".sb-content") as HTMLElement | null) || root);
    let learningRaf = 0;
    let lastLearningKey = "";
    const updateLearningProgress = () => {
      if (this.detailTab !== "chapters") return;
      const header = root.querySelector(".sb-detail-head.learning") as HTMLElement | null;
      const fill = header?.querySelector(".sb-learning-progressline .sb-reader-progressfill") as HTMLElement | null;
      const posEl = header?.querySelector(".sb-reading-book-position") as HTMLElement | null;
      if (!header || !fill) return;
      const totalCh = Math.max(1, book.chapters.length);
      const maxScroll = Math.max(0, learningHost.scrollHeight - learningHost.clientHeight);
      const chScrollRatio = maxScroll > 20 ? Math.max(0, Math.min(1, learningHost.scrollTop / maxScroll)) : 0;
      const overallPct = Math.round(((this.chapterIndex + chScrollRatio) / totalCh) * 100);
      const clampedPct = Math.max(0, Math.min(100, overallPct));
      const nextKey = `${this.chapterIndex}:${clampedPct}`;
      if (nextKey === lastLearningKey) return;
      lastLearningKey = nextKey;
      fill.style.width = `${clampedPct}%`;
      if (posEl) posEl.textContent = `第 ${this.chapterIndex + 1}/${totalCh} 章 · ${clampedPct}%`;
    };
    const scheduleLearningProgress = () => {
      if (learningRaf) return;
      learningRaf = requestAnimationFrame(() => {
        learningRaf = 0;
        updateLearningProgress();
      });
    };
    learningHost.addEventListener("scroll", scheduleLearningProgress, { passive: true });
    if (this.detailTab === "chapters") {
      updateLearningProgress();
      requestAnimationFrame(updateLearningProgress);
    }
  }

  /* ---- 全书总览 ---- */
  private renderOverview(root: HTMLElement, book: Book): void {
    root.classList.add("sb-book-overview-page");
    const progress = this.reading?.progress?.[book.id];
    const hasOriginal = this.hasBookText(book.id);
    if (book.importState?.status === "ready") {
      const lead = h("section", "sb-import-ready");
      lead.appendChild(h("p", "sb-import-basis", "原文件已保存，正文与目录已解析。阅读可立即开始；完整拆解会生成知识点、案例与应用方法。"));
      const start = h("button", "sb-btn-primary", "开始智能拆解");
      start.onclick = async () => {
        if (book.source?.path && (await this.app.vault.adapter.exists(book.source.path))) {
          const content = await this.app.vault.adapter.read(book.source.path);
          void this.plugin.startDissectionWorkflow(content, book.title, book.importState?.originalFilePath || book.title);
          return;
        }
        const file = book.importState?.originalFilePath ? this.app.vault.getAbstractFileByPath(book.importState.originalFilePath) : null;
        if (file instanceof TFile) {
          void this.plugin.dissectVaultFile(file, true);
          return;
        }
        new Notice("未找到已保存的书籍正文，请点击导航栏的「拆一本书」重新选择文件。");
      };
      lead.appendChild(start);
      root.appendChild(lead);
    }
    const pointCount = countPoints(book);
    const skillCount = skillsForBook(book, this.skills).length;
    const paths = h("section", "sb-book-paths");
    paths.setAttribute("aria-label", "阅读、学习与实践");
    const makeProgress = (percent: number, label: string): HTMLElement => {
      const track = h("div", "sb-book-path-progress");
      track.setAttribute("role", "progressbar"); track.setAttribute("aria-label", label);
      track.setAttribute("aria-valuemin", "0"); track.setAttribute("aria-valuemax", "100"); track.setAttribute("aria-valuenow", String(percent));
      const fill = h("span"); fill.style.width = percent + "%"; track.appendChild(fill); return track;
    };
    const pathDefs: Array<{ title: string; subtitle: string; tab: DetailTab; action: string }> = [
      { title: "阅读原著", subtitle: "回到原文，完整阅读作者的思想。", tab: "read", action: progress ? "继续阅读" : "开始阅读" },
      { title: "重点知识", subtitle: "逐章理解概念、观点与书中案例。", tab: "chapters", action: "开始学习" },
      { title: "技能库", subtitle: "探索书中的技能，尝试解决现实问题。", tab: "skills", action: "探索技能" },
    ];
    const pathCards: HTMLElement[] = [];
    pathDefs.forEach((path) => {
      const area = h("article", "sb-book-path " + path.tab);
      area.appendChild(h("h3", null, path.title)); area.appendChild(h("p", "sb-book-path-subtitle", path.subtitle));
      const status = h("div", "sb-book-path-status");
      if (path.tab === "read") {
        const rp = this.getBookReadProgress(book);
        const ci = rp.hasProgress ? rp.currentChapter - 1 : 0;
        status.appendChild(h("small", null, rp.hasProgress ? `上次读到 · 第 ${rp.currentChapter}/${rp.totalChapters} 章` : "阅读起点"));
        status.appendChild(h("strong", null, hasOriginal ? (book.chapters[ci]?.t || "原书正文") : "暂无可阅读的原文"));
        status.appendChild(h("p", null, hasOriginal ? (rp.hasProgress ? `全书进度 ${rp.overallPercent}%（本章已读 ${rp.chapterPercent}%）` : `${book.chapters.length} 个章节 · 尚未开始阅读`) : "可先学习已拆解的知识与方法。"));
        status.appendChild(makeProgress(rp.overallPercent, "全书阅读进度"));
      } else if (path.tab === "chapters") {
        const total = h("strong", "sb-book-path-total", String(pointCount)); total.appendChild(h("span", null, "个知识点")); status.appendChild(total);
        status.appendChild(h("p", null, `${book.chapters.length} 个章节可逐章查看。`));
      } else {
        const total = h("strong", "sb-book-path-total", String(skillCount)); total.appendChild(h("span", null, "项技能")); status.appendChild(total);
        status.appendChild(h("p", null, skillCount ? "先了解适用情境，再按步骤实践。" : "本书暂未收录可用技能。"));
        status.appendChild(h("small", null, "关联本书已有技能与章节来源"));
      }
      area.appendChild(status);
      const button = h("button", "sb-btn-ghost", path.action) as HTMLButtonElement;
      if (path.tab === "read" && !hasOriginal) button.disabled = true;
      button.onclick = () => { this.detailTab = path.tab; this.render(); };
      area.appendChild(button);
      pathCards.push(area);
    });
    if (document.body.classList.contains("sb-phone-mode") && pathCards.length > 1) {
      const pager = createMobileSwipePager({
        slides: pathCards,
        initialIndex: 0,
        showDots: true,
        className: "sb-book-paths-pager",
      });
      paths.appendChild(pager.element);
    } else {
      pathCards.forEach((card) => paths.appendChild(card));
    }
    root.appendChild(paths);
  }

  /* ---- 章节概论 ---- */
  private switchStudyChapterInPlace(book: Book, nextCi: number): void {
    const clamped = Math.min(Math.max(nextCi, 0), Math.max(0, book.chapters.length - 1));
    this.chapterIndex = clamped;
    this.conceptIndex = 0;
    const body = this.contentEl.querySelector(".sb-detail-body") as HTMLElement | null;
    if (!body) {
      this.render();
      return;
    }
    const header = this.contentEl.querySelector(".sb-detail-head.learning") as HTMLElement | null;
    const posEl = header?.querySelector(".sb-reading-book-position") as HTMLElement | null;
    const fillEl = header?.querySelector(".sb-learning-progressline .sb-reader-progressfill") as HTMLElement | null;
    const chPct = Math.round(((clamped + 1) / Math.max(1, book.chapters.length)) * 100);
    if (posEl) posEl.textContent = `第 ${clamped + 1}/${book.chapters.length} 章 · ${chPct}%`;
    if (fillEl) fillEl.style.width = `${chPct}%`;
    body.replaceChildren();
    this.renderChapters(body, book);
    const m = this.contentEl.querySelector(".sb-book-main") as HTMLElement | null;
    if (m) m.scrollTop = 0;
    this._syncMobileReadHud?.();
  }

  private renderChapters(root: HTMLElement, book: Book): void {
    root.classList.add("sb-book-learning-page");
    if(!book.chapters.length){root.appendChild(this.emptyHint("这本书还没有章节内容。"));return;}
    this.chapterIndex=Math.min(Math.max(this.chapterIndex,0),book.chapters.length-1);
    const layout = h("div", "sb-ch-layout" + (this.bookDirHidden ? " dir-collapsed" : ""));
    layout.appendChild(this.bookDirectoryReopen(layout));
    layout.appendChild(readingChapterSelect(book,this.chapterIndex,ci=>this.switchStudyChapterInPlace(book, ci)));

    // 与「阅读原著」完全复用 book-directory 模块（details.sb-book-directory + nav.sb-book-chapter-list）
    const { directory, metrics } = buildBookDirectory({
      chapters: book.chapters,
      activeIndex: this.chapterIndex,
      hidden: this.bookDirHidden,
      ariaLabel: "重点知识章节目录",
      summaryId: "sb-chapter-toc-title",
      onFold: () => this.setBookDirectoryHidden(layout, true),
      onSelect: (i) => this.switchStudyChapterInPlace(book, i)
    });
    layout.style.setProperty("--sb-dir-w", metrics.dynamicDirWidth);
    layout.appendChild(directory);

    const panel = h("div", "sb-ch-panel");
    panel.style.setProperty("--rd-fs", `${this.getReaderFontSize()}px`);
    const c = book.chapters[this.chapterIndex];

    const chHead = h("div", "sb-ch-head");
    chHead.appendChild(h("div", "ch-no", String(this.chapterIndex + 1).padStart(2, "0")));
    chHead.appendChild(h("h3", null, c.t));
    panel.appendChild(chHead);

    panel.appendChild(this.renderConceptStudy(book, c));

    // 「用例子理解」：有可核对的书中案例或理解示例时才显示；无例子时直接隐藏，不占版面
    const examples = h("section", "sb-study-examples");
    examples.hidden = true;
    examples.appendChild(h("h4", null, "用例子理解"));
    const exampleBody = h("div", "sb-study-examples-body");
    examples.appendChild(exampleBody);
    panel.appendChild(examples);
    void this.renderStudyExamples(exampleBody, book, this.chapterIndex, examples);

    layout.appendChild(panel);
    root.appendChild(layout);
  }

  private renderConceptStudy(book: Book, _chapter: Chapter): HTMLElement {
    return renderReadingConcepts(book, this.chapterIndex, this.conceptIndex, {
      select: pi => { this.conceptIndex = pi; this._syncMobileReadHud?.(); },
      question: this.studyQuestion,
      questionAt: this.studyQuestionAt,
      loadOriginals: this.hasBookText(book.id) ? () => this.studyOriginalPassages(book) : undefined,
      prevChapter: () => {
        if (this.chapterIndex <= 0) return;
        this.switchStudyChapterInPlace(book, this.chapterIndex - 1);
      },
      nextChapter: () => {
        if (this.chapterIndex >= book.chapters.length - 1) return;
        this.switchStudyChapterInPlace(book, this.chapterIndex + 1);
      },
      overview: () => {this.detailTab="overview";this.render();},
      firstChapter: this.chapterIndex===0,
      lastChapter: this.chapterIndex===book.chapters.length-1,
      records: this.learning,
      save: async (key,entry) => {await saveLearningEntry(this.app,key,entry);this.learning[key]=entry;},
      saveExcerpt: (ci,pi,quote) => this.rdAddMark(book.id,ci,quote,"",{origin:"learning",pi}),
      writeNote: (ci,pi,quote,rect) => { this.rdOpenNotePop(rect,quote,null,note=>{this.rdAddMark(book.id,ci,quote,note,{origin:"learning",pi});window.getSelection()?.removeAllRanges();this.renderKeepingScroll();},"所选拆书笔记"); },
      jumpToSource: this.hasBookText(book.id) ? (ci: number, k?: string) => { this.readJumpCi = ci; this.readJumpKw = k || null; this.detailTab = "read"; this.render(); } : undefined,
      md: mdToHtml,
      marks: this.rdStudyMarksOf(book.id),
      openMark: (mark, ev) => this.rdOpenMarkMenu(mark, ev),
      refresh: () => this.renderKeepingScroll(),
    }, _chapter.summary || "");
  }

  /* ---- 用例子理解：与网页端 index.html 的 renderStudyExamples 一一对应 ---- */
  private studyOriginalCache = new Map<string, Promise<Array<{ ci: number; title: string; text: string }>>>();

  private studyOriginalPassages(book: Book): Promise<Array<{ ci: number; title: string; text: string }>> {
    const hit = this.studyOriginalCache.get(book.id);
    if (hit) return hit;
    const job = (async () => {
      const out: Array<{ ci: number; title: string; text: string }> = [];
      for (let ci = 0; ci < book.chapters.length; ci++) {
        try {
          const data = await this.readChapterJson(book.id, ci);
          if (!data) continue;
          const paras: string[] = Array.isArray(data.blocks)
            ? data.blocks.filter((b: any) => b.k === "p").map((b: any) => String(b.t || ""))
            : String(data.text || "").split(/\n\n+/);
          for (const text of paras) {
            if (typeof text === "string" && text.length > 15) out.push({ ci, title: book.chapters[ci].t, text });
          }
        } catch { /* 这一章没有原文就跳过 */ }
      }
      return out;
    })();
    this.studyOriginalCache.set(book.id, job);
    return job;
  }

  private async renderStudyExamples(root: HTMLElement, book: Book, ci: number, sectionEl?: HTMLElement): Promise<void> {
    const chapter = book.chapters[ci];
    if (!chapter) { sectionEl?.remove(); return; }
    const originals = await this.studyOriginalPassages(book);
    if (!root.isConnected) return;
    root.replaceChildren();
    let candidates: Array<{ text: string; title?: string; point?: string; anchor?: string }> =
      (chapter.cases || []).filter((text) => typeof text === "string" && text.trim()).map((text) => ({ text }));
    // 这两条已与本地原书第 7 节逐句核对，补全旧拆书笔记中的断句（与网页端同一份数据）。
    if (book.title === "自卑与超越" && candidates.some((example) => /咖啡壶|婴儿车/.test(example.text))) {
      candidates = [
        { title: "烫伤的记忆与不安全感", text: "一个女孩子最早的记忆是咖啡壶掉在桌上，把她烫伤。书中说，她后来常感到孤独无助，把生活中的危险和困难看得很大。", point: "这里要看的是：她怎样解释早年的经历，以及这种解释怎样与她现在的生活态度联系起来。", anchor: "咖啡壶掉在桌子上，把我烫伤了。" },
        { title: "从跌落的记忆到害怕失败", text: "一个学生记得自己 3 岁时从婴儿车上摔下来。他反复梦见世界末日、星辰下坠和星球相撞；当被问到最怕什么时，他回答：怕自己不能在生活中获得成功。", point: "书中把这段记忆、反复的梦和他对失败的恐惧联系起来，说明早期记忆如何反映一个人眼中的生活。", anchor: "我记得我3岁的时候，曾经从婴儿车上摔下来。" },
      ];
    }
    const seen = new Set<string>();
    const verified: Array<{ text: string; title?: string; point?: string; anchor?: string; source?: { ci: number; title: string; text: string } }> = [];
    candidates.forEach((example) => {
      if (/[…]|\.{3}/.test(example.text)) return;
      const source = studyCaseSource(example.anchor || example.text, originals);
      const key = studyCaseText(example.text);
      if (!source || seen.has(key)) return;
      seen.add(key);
      const previous = verified[verified.length - 1];
      if (!example.title && previous && !previous.title && /^(这名|该病人|他后来|她后来|在收容所|后来|随后|此后)/.test(example.text) && previous.text.length + example.text.length < 600) {
        previous.text += "\n" + example.text;
        return;
      }
      verified.push({ ...example, source });
    });
    let examples = verified.slice(0, 3);
    if (!examples.length) {
      const guide = (chapter.pts || []).map((point) => READING_GUIDES[book.id + "|" + point.k]).find((g) => g?.example);
      if (guide) examples = [{ text: guide.example, illustration: true } as any];
    }
    if (!examples.length) {
      sectionEl?.remove();
      return;
    }
    if (sectionEl) sectionEl.hidden = false;
    examples.forEach((example: any) => {
      const item = h("article", "sb-study-example");
      item.appendChild(h("small", "sb-study-example-kind", example.illustration ? "理解示例 · 非原书案例" : "书中案例 · 据原文整理"));
      if (example.title) item.appendChild(h("h5", null, example.title));
      String(example.text).split("\n").forEach((text) => item.appendChild(h("p", null, text)));
      if (example.point) item.appendChild(h("p", "sb-study-example-point", example.point));
      if (example.source) {
        const source = h("div", "sb-study-example-source");
        source.appendChild(h("span", null, `《${book.title}》 · ${example.source.title}`));
        const jump = h("button", "sb-btn-ghost", "查看案例原文") as HTMLButtonElement;
        jump.type = "button";
        jump.onclick = () => {
          this.readJumpCi = example.source.ci;
          this.readJumpKw = example.anchor || String(example.text).slice(0, 30);
          this.detailTab = "read";
          this.render();
        };
        source.appendChild(jump);
        item.appendChild(source);
      }
      root.appendChild(item);
    });
  }

  private getBookDisplaySkills(book: Book, skills: Skill[]): Skill[] {
    if (skills.length) return skills;
    if (!Array.isArray(book.methods) || !book.methods.length) return [];
    const voice = String(
      (book.persona && book.persona.voice) || (book.author || "").split(/[/・、,，]/)[0].trim() || "本书作者"
    ).slice(0, 20);
    return book.methods.map((m, idx) => {
      const when = m.scene && m.scene.length ? m.scene : ["面对相关现实问题需要方法指导时"];
      const steps = m.steps && m.steps.length ? m.steps : ["明确当前核心问题", "按照书中方法逐步推演", "制定可落地的下一步行动"];
      const boundary = m.boundary ? [m.boundary] : ["请结合具体现实情境灵活运用，避免机械套用"];
      return {
        id: `temp_${book.id}_${idx}`,
        icon: "✦",
        name: m.name || `核心方法 ${idx + 1}`,
        from: `《${book.title}》· ${voice}`,
        desc: `适用于：${when.slice(0, 2).join("；")}`,
        when,
        steps,
        criteria: ["按步骤完成梳理与推演", "得出清晰可执行的行动方案"],
        boundary,
        input: { label: "你的具体情况", ph: `说说你想用「${m.name}」解决的具体问题或处境…` },
        prompt: `你是《${book.title}》作者 ${voice} 风格的思考者。请依据书中「${m.name}」的方法帮用户分析他的问题。按这些步骤引导：${steps.join("；")}。先点破问题的关键，再一步步给出具体、可执行的建议，最后指出适用的边界（${boundary[0]}）。用中文回答，口语化，可用 Markdown 排版。`,
        category: "核心方法",
        trigger: when[0] || "",
        persona: { emoji: "✦", voice, line: "" },
      };
    });
  }

  private renderBookSkills(root: HTMLElement, book: Book, skills: Skill[]): void {
    root.classList.add("sb-book-skills-page");
    this._selectBookSkill = null;

    // 优先采用本书已拆解沉淀的实战技能，确保一一对应
    const displaySkills: Skill[] = this.getBookDisplaySkills(book, skills);

    const intro = h("div", "sb-esk-header");
    const kickerRow = h("div", "sb-esk-kicker-row");
    kickerRow.appendChild(h("span", "sb-esk-kicker", "本书技能库"));
    kickerRow.appendChild(h("span", "sb-esk-count", `${displaySkills.length} 项技能`));
    const memCount = this.getBookMemories(book).length;
    const bookMemBtn = h("button", "sb-btn-ghost sb-book-mem-btn", memCount ? `本书记忆 (${memCount})` : "本书记忆") as HTMLButtonElement;
    bookMemBtn.type = "button";
    bookMemBtn.onclick = () => this.openBookMemoryModal(book);
    kickerRow.appendChild(bookMemBtn);
    intro.appendChild(kickerRow);
    intro.appendChild(h("h3", "sb-esk-title", "把书里的技能用起来"));
    const subRow = h("div", "sb-esk-sub-row");
    subRow.appendChild(
      h("p", "sb-esk-sub", "在左侧技能列表中切换方法，看清步骤，再带入自己的处境练习。")
    );
    let nextSkillBtn: HTMLButtonElement | null = null;
    if (displaySkills.length > 1) {
      nextSkillBtn = h("button", "sb-btn-ghost sb-esk-next-btn", "下一个技能") as HTMLButtonElement;
      nextSkillBtn.type = "button";
      nextSkillBtn.title = "切换到下一个技能";
      subRow.appendChild(nextSkillBtn);
    }
    intro.appendChild(subRow);
    const regen = h("button", "sb-btn-ghost sb-esk-regenerate", "重新提炼技能") as HTMLButtonElement;
    regen.type = "button";
    regen.onclick = () => void this.startPostproc(book, !!book.pending?.skills?.length);
    kickerRow.appendChild(regen);
    root.appendChild(intro);

    if (!displaySkills.length) {
      root.appendChild(h("p", "sb-space-empty", "这本书目前没有已保存的实践技能。可以从保留的拆书成果重新提炼。"));
      return;
    }

    const layout = h("div", "sb-esk-layout sb-esk-layout-single");
    const isPhoneSwipe = document.body.classList.contains("sb-phone-mode") && displaySkills.length > 1;
    const detail = h("article", "sb-esk-detail");
    if (!isPhoneSwipe) layout.appendChild(detail);
    root.appendChild(layout);

    let selectedIndex = 0;
    if (this.selectedSkillId) {
      const matchedIdx = displaySkills.findIndex((s) => s.id === this.selectedSkillId || s.name === this.selectedSkillId);
      if (matchedIdx >= 0) selectedIndex = matchedIdx;
    }
    this.selectedSkillId = displaySkills[selectedIndex]?.id || null;
    const renderDetailInto = (targetEl: HTMLElement, idx: number): void => {
      const sk = displaySkills[idx];
      const titleText = sk.name;
      const rawDesc = sk.desc || sk.trigger || (sk.when && sk.when[0]) || "";
      const cleanDesc = rawDesc.replace(/^适用于[：:]\s*/, "");
      const scenes = sk.when?.length ? sk.when : sk.trigger ? [sk.trigger] : [];
      targetEl.replaceChildren();

      const head = h("div", "sb-esk-detail-head");
      const heading = h("div", "sb-esk-detail-heading");
      heading.appendChild(h("span", "sb-esk-detail-label", `${String(idx + 1).padStart(2, "0")} · ${sk.category || "书中方法"}`));
      heading.appendChild(h("h4", "sb-esk-detail-title", titleText));
      if (cleanDesc) heading.appendChild(h("p", "sb-esk-detail-desc", cleanDesc));
      head.appendChild(heading);
      const use = h("button", "sb-btn-primary sb-esk-primary-run", "带入我的处境") as HTMLButtonElement;
      use.type = "button";
      head.appendChild(use);
      targetEl.appendChild(head);

      const body = h("div", "sb-esk-detail-body");
      const steps = h("section", "sb-esk-steps-col");
      steps.appendChild(h("h5", "sb-esk-sec-label", "怎么做"));
      const stepList = h("ol", "sb-esk-step-list");
      (sk.steps || []).forEach((step, si) => {
        const item = h("li", "sb-esk-step-item");
        item.appendChild(h("span", "sb-esk-step-num", String(si + 1).padStart(2, "0")));
        item.appendChild(h("p", "sb-esk-step-text", step));
        stepList.appendChild(item);
      });
      if (stepList.childNodes.length) steps.appendChild(stepList);
      else steps.appendChild(h("p", "sb-esk-empty", "本书尚未整理出具体步骤。"));

      const meta = h("aside", "sb-esk-meta-col");
      if (scenes.length) {
        const block = h("div", "sb-esk-meta-block");
        block.appendChild(h("h5", "sb-esk-sec-label", "什么时候用"));
        const when = h("ul", "sb-esk-when-list");
        scenes.forEach(scene => when.appendChild(h("li", null, scene)));
        block.appendChild(when);
        meta.appendChild(block);
      }
      if (sk.boundary?.length) {
        const block = h("div", "sb-esk-meta-block sb-esk-boundary-block");
        block.appendChild(h("h5", "sb-esk-sec-label", "使用边界"));
        sk.boundary.forEach(bound => block.appendChild(h("p", "sb-esk-boundary-text", bound)));
        meta.appendChild(block);
      }
      body.appendChild(steps);
      if (meta.childNodes.length) body.appendChild(meta);
      else body.classList.add("no-meta");
      targetEl.appendChild(body);

      // 内嵌多轮流式技能对话区（与「从书中找答案」统一风格）
      const chatSec = h("section", "sb-skill-inline-chat");
      const chatHead = h("div", "sb-skill-inline-head");
      chatHead.appendChild(h("strong", null, `带入我的处境 · 练习「${titleText}」`));
      const turns = this.skillChats[sk.id] || (this.skillChats[sk.name] ? (this.skillChats[sk.id] = this.skillChats[sk.name]) : (this.skillChats[sk.id] = []));
      if (turns.length) {
        const clearChat = h("button", "sb-btn-ghost", "清空当前练习") as HTMLButtonElement;
        clearChat.type = "button";
        setCssTextSafe(clearChat, "padding:3px 9px;font-size:11.5px;border-radius:6px;");
        clearChat.onclick = () => { this.skillChats[sk.id] = []; renderDetailInto(targetEl, idx); };
        chatHead.appendChild(clearChat);
      }
      chatSec.appendChild(chatHead);

      const chatHistory = h("div", "sb-book-chat-history");
      const renderSkillTurns = () => {
        chatHistory.replaceChildren();
        turns.forEach((t) => {
          const line = h("div", "sb-book-chat-turn " + t.role);
          if (t.role !== "user") line.appendChild(h("span", "sb-book-chat-role", "技能推演"));
          const md = h("div", "sb-md");
          setSafeHtml(md, mdToHtml(t.text));
          line.appendChild(md);
          chatHistory.appendChild(line);
        });
      };
      renderSkillTurns();
      chatSec.appendChild(chatHistory);

      const chatForm = h("form", "sb-book-chat-form") as HTMLFormElement;
      const chatIn = h("textarea", "sb-book-chat-input") as HTMLTextAreaElement;
      chatIn.rows = 1;
      chatIn.placeholder = sk.input?.ph || `描述你当前的场景或遇到的问题，按「${titleText}」推演…`;
      const chatActs = h("div", "sb-book-chat-actions");
      let skillWebEnabled = localStorage.getItem("sb-online-enabled") === "true";
      const skillWebBtn = h("button", "sb-web-toggle sb-book-chat-web-toggle") as HTMLButtonElement;
      skillWebBtn.type = "button";
      const syncSkillWebBtn = () => {
        setSafeHtml(skillWebBtn, '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c-3 3-4.5 6-4.5 9S9 18 12 21M12 3c3 3 4.5 6 4.5 9S15 18 12 21"/></svg>');
        skillWebBtn.classList.toggle("on", skillWebEnabled);
        skillWebBtn.setAttribute("aria-pressed", String(skillWebEnabled));
        skillWebBtn.setAttribute("aria-label", skillWebEnabled ? "关闭联网补充" : "开启联网补充");
        skillWebBtn.title = skillWebEnabled ? "联网补充已开启（点击关闭）" : "开启联网补充（结合外部背景与案例扩展分析）";
      };
      syncSkillWebBtn();
      const chatSend = h("button", "sb-book-chat-send sb-chat-send-round") as HTMLButtonElement;
      chatSend.type = "submit";
      chatSend.title = "开始推演";
      setSafeHtml(chatSend, '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>');
      let skillBusy = false;
      skillWebBtn.onclick = async () => {
        if (skillBusy) return;
        if (!skillWebEnabled && !hasAIConfiguration(this.plugin.settings)) {
          await this.promptMissingAIModal("开启「联网补充」需要先接入大模型 API。");
          return;
        }
        skillWebEnabled = !skillWebEnabled;
        localStorage.setItem("sb-online-enabled", String(skillWebEnabled));
        syncSkillWebBtn();
      };
      const syncSkillSend = () => {
        applyCssProps(chatIn, { "height": "auto" });
        chatIn.style.height = `${Math.max(24, Math.min(chatIn.scrollHeight, 140))}px`;
        const ok = Boolean(chatIn.value.trim()) && !skillBusy;
        chatSend.disabled = !ok;
        chatSend.classList.toggle("is-active", ok);
        chatSend.classList.toggle("is-disabled", !ok);
      };
      chatIn.addEventListener("input", syncSkillSend);
      syncSkillSend();
      chatActs.append(skillWebBtn, chatSend);
      chatForm.append(chatIn, chatActs);
      chatSec.appendChild(chatForm);
      chatIn.onkeydown = (ev) => {
        if (ev.key !== "Enter" || ev.shiftKey || ev.isComposing || ev.keyCode === 229) return;
        ev.preventDefault();
        if (chatIn.value.trim() && !skillBusy) chatForm.requestSubmit(chatSend);
      };
      chatForm.onsubmit = async (ev) => {
        ev.preventDefault();
        if (skillBusy) return;
        const q = chatIn.value.trim();
        if (!q) return;
        if (!hasAIConfiguration(this.plugin.settings)) {
          await this.promptMissingAIModal("带入处境进行技能推演需要先接入大模型 API。");
          return;
        }
        chatIn.value = "";
        turns.push({ role: "user", text: q });
        skillBusy = true;
        syncSkillSend();
        renderSkillTurns();
        const waitEl = h("p", "sb-book-chat-wait", `正在按「${titleText}」的思路推演…`);
        chatHistory.appendChild(waitEl);
        const bookCtx = book.overview?.insight ? `\n\n【书籍核心背景】\n${book.overview.insight.slice(0, 500)}` : "";
        const webCtx = skillWebEnabled ? "\n\n【联网扩展模式】在严格遵循本书该方法步骤的基础上，可额外结合外部现实案例与延伸背景知识辅助分析。" : "\n\n【仅限本书规则】请严格依托本书该方法步骤与使用边界进行分析，不做无关发散。";
        const priorCtx = turns.slice(0, -1).slice(-6).map((t) => `${t.role === "user" ? "用户" : "导师"}：${t.text}`).join("\n");
        const promptInput = priorCtx ? `【此前对话】\n${priorCtx}\n\n【当前追问】\n${q}` : q;
        let liveMd: HTMLElement | null = null;
        const reply = await this.callAIStream(sk.prompt + bookCtx + webCtx, promptInput, (partial) => {
          if (!liveMd) {
            waitEl.remove();
            const liveLine = h("div", "sb-book-chat-turn assistant");
            liveLine.appendChild(h("span", "sb-book-chat-role", "技能推演"));
            liveMd = h("div", "sb-md");
            liveLine.appendChild(liveMd);
            chatHistory.appendChild(liveLine);
          }
          if (liveMd.isConnected) setSafeHtml(liveMd, mdToHtml(partial));
        }, 1600);
        waitEl.remove();
        if (reply && reply.trim()) {
          turns.push({ role: "assistant", text: reply.trim() });
          bumpActivity("skill", 1);
          const conv = [];
          for (let ti = 0; ti + 1 < turns.length; ti += 2) {
            if (turns[ti].role === "user" && turns[ti + 1]?.role === "assistant") {
              conv.push({ question: turns[ti].text, answer: turns[ti + 1].text });
            }
          }
          saveChatMemory({
            kind: "skill",
            skillId: sk.id,
            skillName: sk.name,
            title: `${sk.name} · ${turns[0]?.text.slice(0, 28) || q.slice(0, 28)}`,
            preview: reply.trim().slice(0, 200),
            bookId: book.id,
            bookTitle: book.title,
            conversation: conv.length ? conv : [{ question: q, answer: reply.trim() }],
          });
        } else {
          turns.push({ role: "assistant", text: "❌ AI 暂不可用，请检查网络或 API 配置。" });
        }
        skillBusy = false;
        renderSkillTurns();
        syncSkillSend();
        chatIn.focus();
      };
      use.onclick = () => {
        chatSec.scrollIntoView({ behavior: "smooth", block: "center" });
        setTimeout(() => chatIn.focus(), 180);
      };
      targetEl.appendChild(chatSec);

      const remove = h("button", "sb-esk-del", "删除这个方法") as HTMLButtonElement;
      remove.type = "button";
      remove.onclick = () => this.openDeleteSkillModal(sk);
      targetEl.appendChild(remove);
    };

    const syncSkillNavActive = (idx: number) => {
      selectedIndex = idx;
      const picked = displaySkills[idx];
      if (!picked) return;
      this.selectedSkillId = picked.id;
      this.containerEl.querySelectorAll<HTMLButtonElement>(".sb-book-nav-skill-item").forEach((b) => {
        b.classList.toggle("is-active", b.dataset.skillId === picked.id);
      });
    };

    let mobileSkillPager: SwipePagerController | null = null;
    const renderDetail = (): void => {
      if (isPhoneSwipe) {
        mobileSkillPager?.goTo(selectedIndex, true);
      } else {
        renderDetailInto(detail, selectedIndex);
      }
    };

    if (isPhoneSwipe) {
      const skillSlides = displaySkills.map((_, idx) => {
        const card = h("article", "sb-esk-detail");
        renderDetailInto(card, idx);
        return card;
      });
      const pager = createMobileSwipePager({
        slides: skillSlides,
        initialIndex: selectedIndex,
        showDots: true,
        className: "sb-skills-swipe-pager",
        onIndexChange: (idx) => syncSkillNavActive(idx),
      });
      mobileSkillPager = pager.controller;
      layout.appendChild(pager.element);
    }

    this._selectBookSkill = (id: string) => {
      const idx = displaySkills.findIndex((s) => s.id === id || s.name === id);
      if (idx < 0) return;
      syncSkillNavActive(idx);
      renderDetail();
    };
    if (nextSkillBtn) {
      nextSkillBtn.onclick = () => {
        const nextIdx = (selectedIndex + 1) % displaySkills.length;
        syncSkillNavActive(nextIdx);
        renderDetail();
      };
    }
    renderDetail();
  }

  private async bookOriginalExcerpt(bookId: string, ci: number, question: string): Promise<string> {
    try {
      const raw = await this.app.vault.adapter.read(this.rdReadPath(`${bookId}/${ci}.json`));
      const text = String(JSON.parse(raw).text || "");
      const base = String(question).replace(/[\s，。？！、；："“”()（）]+/g, "");
      const terms = String(question).split(/[\s，。？！、；："“”()（）]+/).filter((x) => x.length >= 2);
      for (let len = Math.min(5, base.length); len >= 2; len--) for (let i = 0; i + len <= base.length; i++) terms.push(base.slice(i, i + len));
      let pos = -1;
      for (const term of terms) { pos = text.indexOf(term); if (pos >= 0) break; }
      if (pos < 0) return "";
      return text.slice(Math.max(0, pos - 140), Math.min(text.length, pos + 460)).replace(/\s+/g, " ");
    } catch { return ""; }
  }

  private renderBookChat(root: HTMLElement, book: Book): void {
    const state = this.bookChats[book.id] || (this.bookChats[book.id] = { turns: [], busy: false });
    const page = h("section", "sb-book-chat-page");
    const head = h("div", "sb-book-chat-intro");
    const heading = h("div", "sb-book-chat-heading"); const title = h("div");
    title.appendChild(h("span", "sb-book-chat-kicker", `《${book.title}》`)); title.appendChild(h("h3", null, "从书中找答案")); heading.appendChild(title);
    const headerActions = h("div", "sb-book-chat-header-actions");
    const chatMemCount = this.getBookMemories(book).length;
    const chatMemBtn = h("button", "sb-btn-ghost sb-book-chat-back", chatMemCount ? `本书记忆 (${chatMemCount})` : "本书记忆") as HTMLButtonElement;
    chatMemBtn.type = "button";
    chatMemBtn.onclick = () => this.openBookMemoryModal(book);
    headerActions.appendChild(chatMemBtn);
    const startNewQuestion = () => { state.turns = []; state.busyMode = undefined; this.render(); this.contentEl.querySelector(".sb-book-chat-page")?.scrollIntoView({ block: "start" }); };
    if (state.turns.length) {
      const fresh = h("button", "sb-book-chat-new", "开始新问题") as HTMLButtonElement;
      fresh.type = "button"; fresh.disabled = state.busy; fresh.onclick = startNewQuestion; headerActions.appendChild(fresh);
    }
    const backBtn = h("button", "sb-btn-ghost sb-book-chat-back", "返回概览") as HTMLButtonElement;
    backBtn.type = "button";
    backBtn.onclick = () => { this.detailTab = "overview"; this.render(); };
    headerActions.appendChild(backBtn);
    heading.appendChild(headerActions);
    head.appendChild(heading);
    head.appendChild(h("p", null, "先围绕本书内容回答；需要更多背景时，再点「联网补充」。补充内容会单独标注。")); page.appendChild(head);
    const input = h("textarea", "sb-book-chat-input") as HTMLTextAreaElement; input.rows = 1; input.placeholder = "围绕这本书提问，支持继续追问"; input.setAttribute("aria-label", "向本书提问"); input.disabled = state.busy;
    const history = h("div", "sb-book-chat-history"); history.setAttribute("aria-live", "polite");
    let syncInputUi = () => {};
    if (!state.turns.length) {
      const empty = h("div", "sb-book-chat-empty"); empty.appendChild(h("strong", null, "可以从这些问题开始"));
      const prompts = h("div", "sb-book-chat-prompts");
      const allPts = (book.chapters || []).flatMap((c) => (c.pts || []).map((p) => p.k).filter(Boolean));
      const cleanChipLabel = (s: string) => String(s || "").replace(/\s+/g, " ").trim().slice(0, 22);
      const dynamicPrompts: string[] = [`《${book.title}》主要讲什么？`];
      if (allPts[0]) {
        dynamicPrompts.push(`「${cleanChipLabel(allPts[0])}」在书中是怎么讲的？`);
      } else if (book.chapters?.[0]?.t) {
        dynamicPrompts.push(`「${cleanChipLabel(book.chapters[0].t)}」讲了什么核心内容？`);
      }
      if (book.methods?.[0]?.name) {
        dynamicPrompts.push(`如何把「${cleanChipLabel(book.methods[0].name)}」用到现实生活？`);
      } else if (allPts[1]) {
        dynamicPrompts.push(`怎么理解书中的「${cleanChipLabel(allPts[1])}」？`);
      } else if (book.chapters?.[1]?.t) {
        dynamicPrompts.push(`「${cleanChipLabel(book.chapters[1].t)}」有哪些关键启发？`);
      }
      dynamicPrompts.forEach((q) => {
        const chip = h("button", "sb-book-chat-prompt", q) as HTMLButtonElement; chip.type = "button"; chip.onclick = () => { input.value = q; syncInputUi(); }; prompts.appendChild(chip);
      });
      empty.appendChild(prompts); history.appendChild(empty);
    }
    const streamMarkdown = (el: HTMLElement, fullText: string, onDone?: () => void) => {
      const text = String(fullText || "");
      if (!text) { el.replaceChildren(); onDone?.(); return; }
      const stepChars = Math.max(2, Math.min(8, Math.ceil(text.length / 65)));
      let pos = 0;
      const timer = window.setInterval(() => {
        if (!el.isConnected) { window.clearInterval(timer); return; }
        pos = Math.min(text.length, pos + stepChars);
        setSafeHtml(el, mdToHtml(text.slice(0, pos)));
        if (pos >= text.length) {
          window.clearInterval(timer);
          onDone?.();
        }
      }, 28);
    };
    state.turns.forEach((turn) => {
      const animType = (turn as any)._animateType as ("text" | "supplement" | undefined);
      const line = h("div", "sb-book-chat-turn " + turn.role);
      if (turn.role !== "user") line.appendChild(h("span", "sb-book-chat-role", "本书内容"));
      const content = h("div", "sb-md");
      if (animType === "text") {
        content.replaceChildren();
      } else {
        setSafeHtml(content, mdToHtml(turn.text));
      }
      line.appendChild(content);
      const extraWrap = h("div", "sb-book-chat-after");
      if (animType === "text") applyCssProps(extraWrap, { "display": "none" });
      let extEl: HTMLElement | null = null;
      if (turn.supplement) {
        const extra = h("section", "sb-book-chat-supplement"); extra.appendChild(h("strong", null, "联网补充"));
        const ext = h("div", "sb-md");
        setSafeHtml(ext, animType === "supplement" ? "" : mdToHtml(turn.supplement));
        extra.appendChild(ext); extraWrap.appendChild(extra);
        extEl = ext;
      }
      if (turn.onlineError) {
        const missingApi = !hasAIConfiguration(this.plugin.settings);
        const errP = h("p", "sb-book-chat-online-error", missingApi ? "尚未接入大模型 API，无法使用联网补充。" : "联网补充暂不可用，请检查已配置的大模型连接后重试。");
        const goBtn = h("button", "sb-book-chat-go-settings", missingApi ? "去设置接入 API →" : "检查 API 设置 →") as HTMLButtonElement;
        goBtn.type = "button";
        goBtn.onclick = () => this.openAISettings();
        errP.appendChild(goBtn);
        extraWrap.appendChild(errP);
      }
      if (turn.evidence?.length) {
        const refs = h("div", "sb-book-chat-sources"); refs.appendChild(h("small", null, "本书依据："));
        turn.evidence.forEach((e) => {
          const btn = h("button", null, e.title) as HTMLButtonElement;
          btn.onclick = () => { if (e.ci < 0) this.detailTab = "overview"; else { this.readJumpCi = e.ci; this.readJumpKw = e.points?.[0]?.split("：")[0] || null; this.detailTab = "read"; } this.render(); };
          btn.disabled = e.ci >= 0 && !this.hasBookText(book.id);
          btn.title = e.ci < 0 ? "查看本书概览" : btn.disabled ? "当前书籍暂无可阅读原文" : "查看对应章节原文";
          refs.appendChild(btn);
        });
        if (!turn.supplement && !state.busy) {
          const addWebBtn = h("button", "sb-book-chat-turn-sup", "联网补充") as HTMLButtonElement;
          addWebBtn.type = "button";
          addWebBtn.title = "为此回答补充联网资料与扩展背景";
          addWebBtn.onclick = async () => {
            if (!hasAIConfiguration(this.plugin.settings)) {
              await this.promptMissingAIModal("为当前回答补充联网资料需要先接入大模型 API。");
              return;
            }
            const turnIndex = state.turns.indexOf(turn);
            const questionIndex = turnIndex - 1;
            const question = state.turns[questionIndex]?.text || "";
            if (!question) return;
            addWebBtn.disabled = true;
            addWebBtn.textContent = "正在联网补充…";
            const prior = state.turns.slice(0, Math.max(0, questionIndex)).slice(-6).map((t) => `${t.role}: ${t.text}`).join("\n");
            const supplement = await requestSupplement(question, turn.text, turn.evidence || [], prior);
            if (supplement) {
              turn.supplement = supplement;
              turn.onlineError = false;
              addWebBtn.remove();
              const extra = h("section", "sb-book-chat-supplement");
              extra.appendChild(h("strong", null, "联网补充"));
              const ext = h("div", "sb-md");
              extra.appendChild(ext);
              extraWrap.insertBefore(extra, refs);
              streamMarkdown(ext, supplement);
            } else {
              turn.onlineError = true;
              addWebBtn.disabled = false;
              addWebBtn.textContent = "联网补充";
              if (!extraWrap.querySelector(".sb-book-chat-online-error")) {
                const errP = h("p", "sb-book-chat-online-error", "联网补充暂不可用，请检查已配置的大模型连接后重试。");
                const goBtn = h("button", "sb-book-chat-go-settings", "检查 API 设置 →") as HTMLButtonElement;
                goBtn.type = "button";
                goBtn.onclick = () => this.openAISettings();
                errP.appendChild(goBtn);
                extraWrap.insertBefore(errP, refs);
              }
            }
            saveTurn(question, turn);
          };
          refs.appendChild(addWebBtn);
        }
        extraWrap.appendChild(refs);
      }
      line.appendChild(extraWrap);
      history.appendChild(line);
      if (animType === "text") {
        (turn as any)._animateType = undefined;
        streamMarkdown(content, turn.text, () => {
          applyCssProps(extraWrap, { "display": "" });
          if (turn.supplement && extEl) {
            streamMarkdown(extEl, turn.supplement);
          }
        });
      } else if (animType === "supplement" && turn.supplement && extEl) {
        (turn as any)._animateType = undefined;
        streamMarkdown(extEl, turn.supplement);
      }
    });
    if (state.busy) history.appendChild(h("p", "sb-book-chat-wait", state.busyMode === "online" ? "正在深入研读全书并整理回答…" : "正在查找本书依据并构思回答…"));
    page.appendChild(history);
    const form = h("form", "sb-book-chat-form") as HTMLFormElement;
    const actions = h("div", "sb-book-chat-actions");
    let webEnabled = localStorage.getItem("sb-online-enabled") === "true";
    const webBtn = h("button", "sb-web-toggle sb-book-chat-web-toggle") as HTMLButtonElement;
    webBtn.type = "button";
    const syncWebBtn = () => {
      setSafeHtml(webBtn, '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c-3 3-4.5 6-4.5 9S9 18 12 21M12 3c3 3 4.5 6 4.5 9S15 18 12 21"/></svg>');
      webBtn.classList.toggle("on", webEnabled);
      webBtn.setAttribute("aria-pressed", String(webEnabled));
      webBtn.setAttribute("aria-label", webEnabled ? "关闭联网补充" : "开启联网补充");
      webBtn.title = webEnabled ? "联网补充已开启（点击关闭）" : "开启联网补充（结合网络资料与大模型扩展回答）";
    };
    syncWebBtn();
    webBtn.onclick = async () => {
      if (state.busy) return;
      if (!webEnabled && !hasAIConfiguration(this.plugin.settings)) {
        await this.promptMissingAIModal("开启「联网补充」需要先接入大模型 API。");
        return;
      }
      webEnabled = !webEnabled;
      localStorage.setItem("sb-online-enabled", String(webEnabled));
      syncWebBtn();
    };
    const send = h("button", "sb-book-chat-send sb-chat-send-round") as HTMLButtonElement;
    send.type = "submit";
    send.title = state.busy ? "思考中…" : "发送问题";
    send.setAttribute("aria-label", "发送问题");
    setSafeHtml(send, '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>');
    const autoResizeInput = () => {
      applyCssProps(input, { "height": "auto" });
      const maxH = 180;
      const nextH = Math.min(input.scrollHeight, maxH);
      input.style.height = `${Math.max(24, nextH)}px`;
      applyCssProps(input, { "overflow-y": input.scrollHeight > maxH ? "auto" : "hidden" });
    };
    const updateSendState = () => {
      const canSend = Boolean(input.value.trim()) && !state.busy;
      send.disabled = !canSend;
      send.classList.toggle("is-active", canSend);
      send.classList.toggle("is-disabled", !canSend);
    };
    syncInputUi = () => {
      autoResizeInput();
      updateSendState();
    };
    input.addEventListener("input", syncInputUi);
    syncInputUi();
    actions.append(webBtn, send);
    form.append(input, actions);
    page.appendChild(form);
    if (state.turns.length) {
      const fresh = h("button", "sb-book-chat-new-bottom", "开始新问题") as HTMLButtonElement;
      fresh.type = "button"; fresh.disabled = state.busy; fresh.onclick = startNewQuestion; page.appendChild(fresh);
    }
    root.appendChild(page);
    requestAnimationFrame(autoResizeInput);
    input.onkeydown = (ev) => { if (ev.key !== "Enter" || ev.shiftKey || ev.isComposing || ev.keyCode === 229) return; ev.preventDefault(); if (input.value.trim() && !state.busy) form.requestSubmit(send); };
    const saveTurn = (q: string, turn: BookChatTurn) => saveChatMemory({ kind: "book", title: q, preview: String(turn.text || turn.supplement || "").slice(0, 200), bookId: book.id, bookTitle: book.title, bookChatTurns: state.turns.slice(-10) });
    const showTurn = () => { if (this.mode === "book" && this.currentBookId === book.id && this.detailTab === "chat") { this.render(); requestAnimationFrame(() => (this.contentEl.querySelector(".sb-book-chat-new-bottom") || this.contentEl.querySelector(".sb-book-chat-form"))?.scrollIntoView({ block: "end", behavior: "smooth" })); } };
    const requestSupplement = async (q: string, answer: string, evidence: BookChatEvidence[], prior: string): Promise<string | null> => {
      const system = `你为《${book.title}》的单书对话提供「联网补充」。本书内容是回答主体；你只补充本书之外、有助理解当前问题的背景或延伸思路，不重复本书回答。不要把外部常识或推论说成原书观点，不编造网页、出处、原文或页码；不确定时说明不确定。中文简洁回答，控制在必要篇幅内。`;
      const user = `当前问题：${q}\n\n本书内置回答（作为主要依据）：\n${answer}\n\n当前书籍资料：\n${JSON.stringify(evidence)}\n\n此前对话：\n${prior}`;
      try { return await this.callAI(system, user, 1200); } catch { return null; }
    };
    const requestBookAnswer = async (q: string, evidence: BookChatEvidence[], prior: string, onDelta?: (fullText: string) => void): Promise<string | null> => {
      const overviewParts = [
        book.overview?.problem ? `面临的核心问题与痛点：${book.overview.problem}` : "",
        book.overview?.insight ? `全书核心洞见：${book.overview.insight}` : "",
        book.overview?.learn ? `读者能学到的关键技能与认知：${book.overview.learn}` : "",
        getBookIntro(book) ? `书籍简介：${getBookIntro(book)}` : ""
      ].filter(Boolean).join("\n");
      const evidenceParts = evidence.map((e, idx) => {
        const header = e.ci < 0 ? "全书概览与核心洞见" : `相关章节 [${idx + 1}]：${e.title}`;
        const sum = e.summary ? `章节内容：${e.summary}` : "";
        const pts = e.points?.length ? `关键知识点：\n${e.points.map((p) => `  - ${p}`).join("\n")}` : "";
        const orig = e.original ? `原文片段：\n> ${e.original}` : "";
        return [header, sum, pts, orig].filter(Boolean).join("\n");
      }).join("\n\n");
      const system = `你是《${book.title}》（作者：${book.author || "未知"}）的深度导读顾问。
请根据本书的核心思想、知识体系与章节依据，直接、深入、专业地回答读者的提问。

核心作答要求：
1. 直击问题要害，给出结构清晰、有理有据的高质量回答。严禁使用生硬的机械模版或生搬硬套原文摘要。
2. 当读者询问“我为什么要读/本书价值/适合谁/核心讲了什么”时：
   - 阐明本书打破了什么常人误区（解决的核心痛点）；
   - 阐释本书的核心洞见与底层逻辑；
   - 说明读者能获得什么具体思维与行动工具，带来何种实际改变。
3. 语言流畅优雅、言之有物，善用清晰的段落与 Markdown 加粗、列表，让阅读体验舒适、富有启发性。
4. 始终立足《${book.title}》的真实内容，不编造不存在的书内细节。`;
      const userPrompt = `读者提问：${q}

【本书基本信息与核心概览】
书名：《${book.title}》
作者：${book.author || ""}
${overviewParts ? `【全书概览与核心洞见】\n${overviewParts}\n` : ""}
${evidenceParts ? `【相关章节与知识点资料】\n${evidenceParts}\n` : ""}
${prior ? `【此前对话上下文】\n${prior}\n` : ""}

请为读者提供一份深刻、针对性强且易于理解的高质量回答：`;
      try {
        return onDelta ? await this.callAIStream(system, userPrompt, onDelta, 1500) : await this.callAI(system, userPrompt, 1500);
      } catch { return null; }
    };
    form.onsubmit = async (ev) => {
      ev.preventDefault(); if (state.busy) return; const q = input.value.trim();
      if (!q) return;
      input.value = "";
      const previousUsers = state.turns.filter((t) => t.role === "user");
      const previous = previousUsers.length ? previousUsers[previousUsers.length - 1].text : "";
      const searchQuestion = q.length < 8 && previous ? previous + " " + q : q;
      const found = bookChatEvidence(book, searchQuestion);
      const evidence: BookChatEvidence[] = [];
      for (const e of found) evidence.push({ ...e, original: e.ci >= 0 && this.hasBookText(book.id) ? await this.bookOriginalExcerpt(book.id, e.ci, (e.points[0]?.split("：")[0] || "") + " " + searchQuestion) : "" });
      state.turns.push({ role: "user", text: q }); state.busy = true; state.busyMode = webEnabled ? "online" : "book"; this.render();
      const prior = state.turns.slice(0, -1).slice(-8).map((t) => `${t.role}: ${t.text}${t.supplement ? `\n联网补充：${t.supplement}` : ""}`).join("\n");
      let answerText = "";
      let usedLiveStream = false;
      if (hasAIConfiguration(this.plugin.settings)) {
        let liveMd: HTMLElement | null = null;
        const aiResp = await requestBookAnswer(q, evidence, prior, (partial) => {
          usedLiveStream = true;
          if (!liveMd) {
            const hist = this.contentEl.querySelector<HTMLElement>(".sb-book-chat-history");
            if (hist) {
              hist.querySelector(".sb-book-chat-wait")?.remove();
              const liveLine = h("div", "sb-book-chat-turn assistant");
              liveLine.appendChild(h("span", "sb-book-chat-role", "本书内容"));
              liveMd = h("div", "sb-md");
              liveLine.appendChild(liveMd);
              hist.appendChild(liveLine);
            }
          }
          if (liveMd && liveMd.isConnected) setSafeHtml(liveMd, mdToHtml(partial));
        });
        if (aiResp && aiResp.trim()) answerText = aiResp.trim();
      }
      if (!answerText) {
        usedLiveStream = false;
        answerText = bookChatLocalAnswer(book, evidence, q);
      }
      const turn: BookChatTurn = { role: "assistant", text: answerText, evidence };
      if (!usedLiveStream) (turn as any)._animateType = "text";
      if (webEnabled) {
        const supplement = await requestSupplement(q, answerText, evidence, prior);
        if (supplement) {
          turn.supplement = supplement;
          if (usedLiveStream) (turn as any)._animateType = "supplement";
        } else {
          turn.onlineError = true;
        }
      }
      state.turns.push(turn); state.turns = state.turns.slice(-20); state.busy = false; state.busyMode = undefined;
      saveTurn(q, turn); showTurn();
    };
  }

  /* ---- 方法应用 ---- */
  private renderMethods(root: HTMLElement, book: Book): void {
    const methods = book.methods || [];
    if (!methods.length) {
      root.appendChild(this.emptyHint("这本书的方法尚未生成。方法应用会提炼书中的方法论、适用场景、操作步骤与使用边界。"));
      return;
    }
    methods.forEach((m) => {
      const card = h("div", "sb-method");
      card.appendChild(h("div", "m-name", m.name || "未命名方法"));
      if (m.scene?.length) {
        const sc = h("div", "m-row");
        sc.appendChild(h("b", null, "适用场景"));
        const chips = h("span", "m-scene");
        m.scene.forEach((s) => chips.appendChild(h("span", null, s)));
        sc.appendChild(chips);
        card.appendChild(sc);
      }
      if (m.steps?.length) {
        const st = h("div", "m-row");
        st.appendChild(h("b", null, "操作步骤"));
        const ol = h("ol", "sb-actions");
        m.steps.forEach((s) => ol.appendChild(h("li", null, s)));
        st.appendChild(ol);
        card.appendChild(st);
      }
      if (m.boundary) {
        const bd = h("div", "m-row");
        bd.appendChild(h("b", null, "使用边界"));
        bd.appendChild(document.createTextNode(m.boundary));
        card.appendChild(bd);
      }
      root.appendChild(card);
    });
  }

  /* ==================== 拆解确认（后处理候选与过目入库） ==================== */
  private appendCandList(grid: HTMLElement, title: string, items?: string[], ordered?: boolean): void {
    if (!items || !items.length) return;
    const sec = h("section", "sb-cand-sec");
    sec.appendChild(h("b", null, title));
    const list = h(ordered ? "ol" : "ul");
    items.forEach((x) => list.appendChild(h("li", null, x)));
    sec.appendChild(list);
    grid.appendChild(sec);
  }

  private renderConfirm(root: HTMLElement, book: Book): void {
    const pending = book.pending!;
    const skills = pending.skills || [];
    const importedSkills = skillsForBook(book, this.skills);

    const intro = h("div", "sb-confirm-intro");
    intro.appendChild(h("div", "sb-reading-kicker", skills.length ? "拆解后处理 · 等待过目" : "拆解后处理 · 本轮无新增候选"));
    intro.appendChild(h("h3", null, `本书已有 ${importedSkills.length} 项实践技能 · 新增待确认 ${skills.length} 项`));
    intro.appendChild(h("p", null,
      `左侧「实践应用」显示已入库、可直接使用的技能；这里仅处理本轮新增候选。${skills.length ? "你可以检查、修改后再确认入库。" : "新增候选为 0 不代表这本书没有可用方法。"}`));
    root.appendChild(intro);

    // ---- 技能候选 ----
    if (skills.length) {
      root.appendChild(h("div", "sb-confirm-sec", `技能候选 · ${skills.length} 个`));
      const selectActions = h("div", "sb-confirm-select-actions");
      const selectAll = h("button", "sb-btn-ghost", "全选") as HTMLButtonElement;
      selectAll.type = "button";
      selectAll.onclick = () => { skills.forEach((skill) => { skill._off = false; }); this.render(); };
      const selectNone = h("button", "sb-btn-ghost", "全不选") as HTMLButtonElement;
      selectNone.type = "button";
      selectNone.onclick = () => { skills.forEach((skill) => { skill._off = true; }); this.render(); };
      selectActions.append(selectAll, selectNone);
      root.appendChild(selectActions);
      skills.forEach((c, i) => {
        const card = h("div", "sb-cand" + (c._off ? " off" : ""));
        const head = h("div", "sb-cand-head");
        const cb = h("input", "sb-cand-check") as HTMLInputElement;
        cb.type = "checkbox";
        cb.checked = !c._off;
        cb.setAttribute("aria-label", "纳入「" + c.name + "」");
        cb.onchange = () => { c._off = !cb.checked; this.render(); };
        head.appendChild(cb);
        head.appendChild(h("span", "sb-cand-ico", c.icon || "⚡"));
        const nm = h("div", "sb-cand-nm");
        nm.appendChild(h("b", null, c.name));
        nm.appendChild(h("span", "sb-cand-sub", [c.category, c.trigger ? "触发：" + c.trigger : ""].filter(Boolean).join(" · ")));
        head.appendChild(nm);
        const ca = h("div", "sb-cand-actions");
        const editB = h("button", "sb-cand-mini", "编辑") as HTMLButtonElement;
        editB.onclick = () => this.openCandEdit(book, i);
        const delB = h("button", "sb-cand-mini danger", "删除") as HTMLButtonElement;
        delB.onclick = () => { skills.splice(i, 1); this.render(); };
        ca.appendChild(editB); ca.appendChild(delB);
        head.appendChild(ca);
        card.appendChild(head);
        if (c.desc) card.appendChild(h("p", "sb-cand-desc", c.desc));
        const grid = h("div", "sb-cand-grid");
        this.appendCandList(grid, "什么时候用", c.when);
        this.appendCandList(grid, "怎么做", c.steps, true);
        this.appendCandList(grid, "完成标准", c.criteria);
        this.appendCandList(grid, "边界（别硬套）", c.boundary);
        if (grid.childNodes.length) card.appendChild(grid);
        const meta: string[] = [];
        if (c.sourceChapters?.length) meta.push("来源：" + c.sourceChapters.join("、"));
        if (c.sourcePoints?.length) meta.push("知识点：" + c.sourcePoints.slice(0, 4).join("、"));
        if (meta.length) card.appendChild(h("div", "sb-cand-src", meta.join("　｜　")));
        if (c.rationale) card.appendChild(h("div", "sb-cand-why", "为什么算技能：" + c.rationale));
        root.appendChild(card);
      });
    } else {
      const message = importedSkills.length
        ? `本轮没有新增待确认候选。已有的 ${importedSkills.length} 项技能：${importedSkills.map((skill) => skill.name).join("、")}，可在左侧「实践应用」查看和使用。`
        : "本轮没有产出通过质检的新增候选；这不等于原书没有适用方法。你可以重新提炼。";
      root.appendChild(h("div", "sb-confirm-none", message));
    }

    // ---- 底部操作栏 ----
    const selected = skills.filter((x) => !x._off).length;
    const foot = h("div", "sb-confirm-foot");
    foot.appendChild(h("span", "sb-confirm-count", "已选 " + selected + " 项将入库"));
    const acts = h("div", "sb-confirm-foot-acts");
    const discardBtn = h("button", "sb-btn-ghost", "全部放弃") as HTMLButtonElement;
    discardBtn.onclick = () => this.openDiscardModal(book);
    const regenBtn = h("button", "sb-btn-ghost", "重新提炼") as HTMLButtonElement;
    regenBtn.onclick = () => void this.startPostproc(book, true);
    const okBtn = h("button", "sb-btn-primary", "确认入选内容") as HTMLButtonElement;
    okBtn.disabled = selected === 0;
    okBtn.onclick = () => void this.confirmPendingAction(book, okBtn);
    if (skills.length) acts.appendChild(discardBtn);
    acts.appendChild(regenBtn);
    if (skills.length) {
      acts.appendChild(okBtn);
    } else if (importedSkills.length) {
      const viewBtn = h("button", "sb-btn-primary", "查看已入库技能") as HTMLButtonElement;
      viewBtn.onclick = () => { this.detailTab = "skills"; this.render(); };
      acts.appendChild(viewBtn);
    }
    foot.appendChild(acts);
    root.appendChild(foot);
    root.appendChild(h("div", "sb-confirm-tip", skills.length
      ? "确认新增候选后，它们会成为本书的实践资源。"
      : "已有的实践技能不会因本轮新增候选为 0 而消失。"));
  }

  private openCandEdit(book: Book, idx: number): void {
    const target: Record<string, any> =
      ((book.pending || {}).skills || [])[idx];
    if (!target) return;
    const el = h("div", "sb-modal-overlay");
    const box = h("div", "sb-modal sb-modal-wide");
    box.appendChild(h("h3", null, "编辑技能候选"));
    const form = h("div", "sb-cand-form");
    const spec: Array<[string, string]> = [
      ["name", "技能名"],
      ["category", "分类"],
      ["trigger", "什么时候用"],
      ["desc", "核心作用"],
      ["when", "适用场景（每行一条）"],
      ["steps", "操作步骤（每行一条）"],
      ["criteria", "完成标准（每行一条）"],
      ["boundary", "使用边界（每行一条）"],
    ];
    const getters: Array<[string, HTMLInputElement | HTMLTextAreaElement, boolean]> = [];
    spec.forEach(([key, label]) => {
      const lab = h("label", "sb-cand-field");
      lab.appendChild(h("span", null, label));
      const isList = Array.isArray(target[key]);
      let input: HTMLInputElement | HTMLTextAreaElement;
      if (isList || key === "desc" || key === "known" || key === "gives") {
        input = document.createElement("textarea");
        input.rows = key === "steps" ? 5 : isList ? 4 : 2;
        input.value = isList ? (target[key] as string[]).join("\n") : (target[key] || "");
      } else {
        input = document.createElement("input");
        input.value = target[key] || "";
      }
      lab.appendChild(input);
      form.appendChild(lab);
      getters.push([key, input, isList]);
    });
    const row = h("div", "sb-modal-row");
    const cancel = h("button", "sb-btn-ghost", "取消") as HTMLButtonElement;
    cancel.onclick = () => el.remove();
    const ok = h("button", "sb-btn-primary", "保存修改") as HTMLButtonElement;
    ok.onclick = () => {
      getters.forEach(([key, input, isList]) => {
        if (isList) {
          target[key] = input.value.split("\n").map((x) => x.trim()).filter(Boolean);
        } else {
          target[key] = input.value.trim();
        }
      });
      el.remove();
      this.toast("已保存修改（确认入库后生效）");
      this.render();
    };
    row.appendChild(cancel); row.appendChild(ok);
    box.appendChild(form);
    box.appendChild(row);
    el.appendChild(box);
    el.onclick = (e) => { if (e.target === el) el.remove(); };
    document.body.appendChild(el);
  }

  private async confirmPendingAction(book: Book, btn: HTMLButtonElement): Promise<void> {
    const pending = book.pending || {};
    const clean = <T extends { _off?: boolean }>(o: T): T => {
      const c = { ...o };
      delete c._off;
      return c;
    };
    const skillsIn = (pending.skills || []).filter((c) => !c._off).map(clean);
    btn.disabled = true;
    btn.textContent = "正在入库…";
    try {
      // 重新读取最新文件，避免覆盖另一端刚写入的内容
      let skills = await loadSkills(this.app);
      let nextN = 1;
      for (const s of skills) {
        const m = /^sk(\d+)$/.exec(String(s.id || ""));
        if (m) nextN = Math.max(nextN, parseInt(m[1], 10) + 1);
      }

      // 关键修复：确认提炼技能时，彻底清理本书历史冗余技能，以最新提炼入库的技能为准（替换而非盲目累加）
      const shortTitle = book.title.split(/[：:(（]/)[0].trim();
      skills = skills.filter((sk) => {
        if (sk.src?.bookId && (sk.src.bookId === book.id || sk.src.bookId === `b${book.id}`)) return false;
        if (sk.src?.book && (sk.src.book === book.title || (shortTitle && sk.src.book === shortTitle))) return false;
        if (sk.from && (sk.from.includes(`《${book.title}》`) || (shortTitle && sk.from.includes(`《${shortTitle}》`)))) return false;
        return true;
      });

      const added: string[] = [];
      const newSkillsForBook: Skill[] = [];
      for (const c of skillsIn.slice(0, 8)) {
        const name = String(c.name || "").trim();
        if (!name) continue;
        const newSkill = this.sanitizeSkill(c, nextN, book);
        skills.push(newSkill);
        newSkillsForBook.push(newSkill);
        added.push(name);
        nextN += 1;
      }
      await saveSkills(this.app, skills);

      const freshBooks = await loadBooks(this.app);
      const fresh = freshBooks.find((b) => b.id === book.id);
      if (fresh) {
        fresh.pending = undefined;
        // 关键修复：重置 fresh.methods 为最新提炼的技能，严禁追加导致历史零散方法堆积到几十个
        fresh.methods = skillsIn.slice(0, 8).map((c) => ({
          name: String(c.name || "").trim(),
          scene: c.when || [c.trigger || ""],
          steps: c.steps || [],
          boundary: Array.isArray(c.boundary) ? c.boundary.join("；") : (c.boundary || "")
        }));
        fresh.skills = newSkillsForBook.map((s) => s.id);
        await saveBook(this.app, fresh);
      }
      const parts: string[] = [];
      if (added.length) parts.push(added.length + " 个技能");
      this.toast("✅ 已成功入库：" + (parts.join(" · ") || "已入库"));
      this.detailTab = "skills";
      await this.refresh();
    } catch (e) {
      btn.disabled = false;
      btn.textContent = "确认入选内容";
      this.toast("❌ " + ((e as Error).message || "入库失败"));
    }
  }

  private sanitizeSkill(c: PendingSkill, n: number, book: Book): Skill {
    const voice = String(
      (c.persona && c.persona.voice) || (book.persona && book.persona.voice) || (book.author || "").split("/")[0].trim()
    ).slice(0, 30);
    return {
      id: `sk${n}`,
      icon: (c.icon || "⚡").slice(0, 4),
      name: (c.name || "").slice(0, 30),
      from: `《${book.title}》· ${voice}`,
      desc: (c.desc || "").slice(0, 120),
      when: (c.when || []).slice(0, 4),
      steps: (c.steps || []).slice(0, 6),
      criteria: (c.criteria || []).slice(0, 4),
      boundary: (c.boundary || []).slice(0, 4),
      input: c.input || { label: "你的具体情况", ph: "例如：说说你现在的处境…" },
      prompt: (c.prompt || "").slice(0, 1500),
      category: c.category || "书里方法",
      trigger: c.trigger || "",
      persona: c.persona || { emoji: c.icon || "⚡", voice, line: "" },
      src: {
        bookId: book.id,
        book: book.title,
        chapters: (c.sourceChapters || []).slice(0, 5),
        addedAt: new Date().toISOString().slice(0, 10),
        evidence: skillEvidence(book, c),
        status: skillEvidence(book, c).length ? "verified" : "pending",
      },
    };
  }

  private openDiscardModal(book: Book): void {
    const el = h("div", "sb-modal-overlay");
    const box = h("div", "sb-modal");
    box.appendChild(h("h3", null, "放弃这次的候选？"));
    box.appendChild(h("p", null, "技能候选会被移除，这本书的原有内容不受影响。之后还可以重新提炼。"));
    const row = h("div", "sb-modal-row");
    const cancel = h("button", "sb-btn-ghost", "再想想") as HTMLButtonElement;
    cancel.onclick = () => el.remove();
    const ok = h("button", "sb-btn-primary", "放弃本次候选") as HTMLButtonElement;
    ok.onclick = async () => {
      ok.disabled = true;
      try {
        const freshBooks = await loadBooks(this.app);
        const fresh = freshBooks.find((b) => b.id === book.id);
        if (fresh) {
          fresh.pending = undefined;
          await saveBook(this.app, fresh);
        }
        el.remove();
        this.toast("已放弃这次的候选");
        this.detailTab = "overview";
        await this.refresh();
      } catch (e) {
        ok.disabled = false;
        this.toast("❌ " + ((e as Error).message || "操作失败"));
      }
    };
    row.appendChild(cancel); row.appendChild(ok);
    box.appendChild(row);
    el.appendChild(box);
    el.onclick = (e) => { if (e.target === el) el.remove(); };
    document.body.appendChild(el);
  }

  async startPostproc(book: Book, fromConfirm: boolean): Promise<void> {
    const el = h("div", "sb-modal-overlay");
    const box = h("div", "sb-modal");
    box.appendChild(h("h3", null, "重新提炼本书技能"));
    box.appendChild(h("p", null,
      `将根据《${book.title}》已保存的拆解成果重新提炼技能，完成后先供你过目，再决定是否入库。现有已入库技能不会被删除。` +
      (fromConfirm ? "现有候选将被覆盖。" : "")));
    const prog = h("div", "sb-confirm-prog");
    box.appendChild(prog);
    const row = h("div", "sb-modal-row");
    const cancel = h("button", "sb-btn-ghost", "取消") as HTMLButtonElement;
    cancel.onclick = () => el.remove();
    const go = h("button", "sb-btn-primary", "开始提炼") as HTMLButtonElement;
    go.onclick = async () => {
      go.disabled = true;
      cancel.disabled = true;
      go.textContent = "提炼中…";
      setSafeHtml(prog, '<div class="sb-thinking"><span class="tdot"></span><span class="tdot"></span><span class="tdot"></span><span>正在通读这本书的拆解成果…（约 1 分钟）</span></div>');
      try {
        // 重新提炼时：排除其他书籍的已有技能，但保留本书的技能空间，确保能重新提炼出候选技能供用户过目
        const otherBookSkills = this.skills
          .filter((skill) => (skill as any).bookId && (skill as any).bookId !== book.id)
          .map((skill) => skill.name);
        let pending: BookPending;
        let aiError: unknown;
        try {
          pending = await runPostDissect(book, otherBookSkills, this.callAIJson.bind(this) as CallAIJson);
        } catch (error) {
          aiError = error;
          pending = { kind: "post-dissect", v: 1, createdAt: new Date().toISOString(), model: "saved-methods", skills: [] };
        }
        if (!pending.skills?.length) {
          pending.skills = fallbackSkillsFromMethods(book, []);
          if (pending.skills.length) pending.model = "saved-methods";
        }
        if (!pending.skills.length) {
          if (aiError) {
            throw new Error(`AI 提炼失败，已保存的方法中也没有可恢复的新技能：${(aiError as Error).message || String(aiError)}`);
          }
          setSafeHtml(prog, '<span style="color:#6b7280;font-size:13px;">ℹ️ 本轮没有找到有原文依据且尚未入库的新技能；已入库技能不会受到影响。</span>');
          go.disabled = false;
          cancel.disabled = false;
          go.textContent = '重试';
          return;
        }
        const freshBooks = await loadBooks(this.app);
        const fresh = freshBooks.find((b) => b.id === book.id);
        if (!fresh) throw new Error("找不到这本书的数据文件");
        fresh.pending = pending;
        await saveBook(this.app, fresh);
        el.remove();
        this.toast(`✅ 提炼完成：${(pending.skills || []).length} 个技能候选`);
        this.detailTab = "confirm";
        await this.refresh();
      } catch (e) {
        setSafeHtml(prog, '<span class="sb-confirm-err">❌ ' + ((e as Error).message || "失败，请稍后重试") + "</span>");
        go.disabled = false;
        cancel.disabled = false;
        go.textContent = "重试";
      }
    };
    row.appendChild(cancel); row.appendChild(go);
    box.appendChild(row);
    el.appendChild(box);
    el.onclick = (e) => { if (e.target === el) el.remove(); };
    document.body.appendChild(el);
  }

  

  async askBookSpirit(book, chapter) {
    const el = h("div", "sb-modal-overlay");
    const box = h("div", "sb-modal sb-modal-wide");
    box.appendChild(h("h3", null, `🎙️ 问书灵 \xB7 《${book.title}》第 ${this.chapterIndex + 1} 章`));
    const input = document.createElement("input");
    input.placeholder = "关于这一章，你想问什么？";
    setCssTextSafe(input, "width:100%;border:1px solid var(--sb-line);border-radius:9px;padding:9px 14px;font-size:13px;margin-bottom:12px");
    const out = h("div", "sb-md sb-run-out");
    out.textContent = "等待提问…";
    box.appendChild(input);
    box.appendChild(out);
    const row = h("div", "sb-modal-row");
    const close = h("button", "sb-btn-primary", "关闭");
    close.onclick = () => el.remove();
    row.appendChild(close);
    box.appendChild(row);
    el.appendChild(box);
    el.onclick = (e) => {
      if (e.target === el)
        el.remove();
    };
    document.body.appendChild(el);
    input.focus();
    input.onkeydown = async (e) => {
      var _a, _b;
      if (e.key !== "Enter" || e.isComposing || e.keyCode === 229)
        return;
      e.preventDefault();
      const q = input.value.trim();
      if (!q)
        return;
      input.disabled = true;
      setSafeHtml(out, '<div class="sb-thinking"><span class="tdot"></span><span class="tdot"></span><span class="tdot"></span><span>正在翻书思考…</span></div>');
      const points = (chapter.pts || []).map((p, i) => `${i + 1}. ${p.k}：${p.d}`).join("\n");
      const result = await this.callAI(
        `你是《${book.title}》（作者 ${book.author}）的化身「${(_b = (_a = book.persona) == null ? void 0 : _a.voice) != null ? _b : book.author}」。用户正在读本书第 ${this.chapterIndex + 1} 章「${chapter.t}」，本章知识点：
${points}
请基于本章内容（可适度延伸到全书）回答用户问题。口语化、有洞见，300 字以内。回答可用 Markdown 排版。`,
        q,
        700
      );
      input.disabled = false;
      setSafeHtml(out, result == null ? '<p style="color:var(--sb-red)">（AI 暂不可用，请检查设置）</p>' : mdToHtml(result));
    };
  }

  /* ==================== 随页说明（这是什么 · 怎么用） ==================== */
  private helpBanner(kind: string): HTMLElement | null {
    const cfg = HELP_TEXT[kind];
    if (!cfg) return null;
    if (localStorage.getItem("sb-help-" + kind) === "off") return null;
    const [title, what, how] = cfg;
    const bar = h("div", "sb-help");
    const main = h("div", "sb-help-main");
    const t = h("div", "sb-help-title");
    t.appendChild(h("span", "sb-help-ico", "i"));
    t.appendChild(h("span", null, title + " · 这是什么"));
    main.appendChild(t);
    const w = h("div", "sb-help-what");
    setSafeHtml(w, what);
    main.appendChild(w);
    if (how) {
      const hw = h("div", "sb-help-how");
      hw.appendChild(h("span", "sb-help-tag", "怎么用"));
      hw.appendChild(h("span", null, how));
      main.appendChild(hw);
    }
    bar.appendChild(main);
    const x = h("button", "sb-help-close", "×") as HTMLButtonElement;
    x.title = "知道了，不再显示";
    x.onclick = () => {
      localStorage.setItem("sb-help-" + kind, "off");
      bar.remove();
    };
    bar.appendChild(x);
    return bar;
  }

  /* ==================== 技能库 ==================== */
  renderSkills(root: HTMLElement): void {
    this.renderSkillResources(root);
  }

  renderSkillResources(root: HTMLElement): void {
    const page = h("div", "sb-skill-page");
    root.appendChild(page);
    root = page;
    const head = h("div", "sb-round-head");
    head.appendChild(h("span", "sb-skill-kicker", "THE SKILL LIBRARY  /  技能库"));
    head.appendChild(h("h2", null, "技能库"));
    head.appendChild(h("p", null, "从读过的书里，提炼当下用得上的实战技能。"));
    head.appendChild(h("span", "sb-skill-head-count", `${this.skills.length} 项技能 · 来自你的藏书`));
    root.appendChild(head);
    const hpSk = this.helpBanner("skills");
    if (hpSk) root.appendChild(hpSk);

    if (this.skills.length === 0) {
      const e = h("div", "sb-empty");
      e.appendChild(h("p", null, "暂无实战技能。技能会随拆书沉淀，或手动添加。"));
      root.appendChild(e);
      return;
    }

    const starter = h("section", "sb-skill-starter");
    starter.appendChild(h("div", "sb-skill-eyebrow", "01  /  用问题找技能"));
    starter.appendChild(h("h3", null, "此刻，你想解决什么？"));
    starter.appendChild(h("p", "sb-skill-starter-intro", "描述你遇到的具体情况，系统会从已有实战技能中匹配并说明理由。"));
    const input = h("textarea", "sb-skill-question") as HTMLTextAreaElement;
    input.rows = 1;
    input.placeholder = "例如：我在两个工作机会之间犹豫，不知道怎么选…";
    input.setAttribute("aria-label", "描述你想解决的事");
    input.value = this.skillQuestion;
    const inputWrap = h("div", "sb-skill-question-wrap");
    inputWrap.appendChild(input);
    const tools = h("div", "sb-skill-question-tools");
    const clear = h("button", "sb-skill-question-clear", "×") as HTMLButtonElement;
    clear.type = "button";
    clear.title = "清空输入";
    clear.setAttribute("aria-label", "清空输入内容");
    clear.hidden = !input.value;
    tools.appendChild(clear);
    const webBtn = h("button", "sb-web-toggle" + (this.skillWebEnabled ? " on" : "")) as HTMLButtonElement;
    webBtn.type = "button";
    setSafeHtml(webBtn, '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>');
    const syncWebBtn = () => {
      webBtn.classList.toggle("on", this.skillWebEnabled);
      webBtn.setAttribute("aria-pressed", String(this.skillWebEnabled));
      webBtn.title = this.skillWebEnabled ? "已开启联网补充，点击关闭" : "开启联网补充外部资料";
      webBtn.setAttribute("aria-label", webBtn.title);
    };
    syncWebBtn();
    webBtn.onclick = () => {
      this.skillWebEnabled = !this.skillWebEnabled;
      localStorage.setItem("sb-skill-web-enabled", String(this.skillWebEnabled));
      syncWebBtn();
    };
    tools.appendChild(webBtn);
    const sendIconBtn = h("button", "sb-th-send-icon") as HTMLButtonElement;
    sendIconBtn.type = "button";
    setSafeHtml(sendIconBtn, '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20V4m0 0-6 6m6-6 6 6"/></svg>');
    sendIconBtn.title = "匹配方法并分析";
    sendIconBtn.setAttribute("aria-label", "匹配方法并分析");
    sendIconBtn.disabled = !input.value.trim();
    sendIconBtn.onclick = () => start.click();
    tools.appendChild(sendIconBtn);
    inputWrap.appendChild(tools);
    starter.appendChild(inputWrap);
    const examples = h("div", "sb-skill-examples");
    SKILL_EXAMPLES.forEach((example) => {
      const btn = h("button", "sb-skill-example", example) as HTMLButtonElement;
      btn.onclick = () => {
        input.value = example;
        this.skillQuestion = example;
        updateSuggestion();
        input.focus();
      };
      examples.appendChild(btn);
    });
    starter.appendChild(examples);
    const results = h("div", "sb-skill-match-results");
    const action = h("div", "sb-skill-starter-action");
    const suggestion = h("span", "sb-skill-suggestion");
    const start = h("button", "sb-btn-primary sb-skill-start", "匹配方法并分析") as HTMLButtonElement;
    const resizeInput = () => {
      setCssPropImportant(input, "height", "auto", "important");
      const maxHeight = Math.min(180, Math.max(96, Math.floor(window.innerHeight * 0.3)));
      input.style.setProperty("height", Math.min(input.scrollHeight, maxHeight) + "px", "important");
      applyCssProps(input, { "overflow-y": input.scrollHeight > maxHeight ? "auto" : "hidden" });
    };
    const updateSuggestion = () => {
      this.skillQuestion = input.value;
      clear.hidden = !input.value;
      sendIconBtn.disabled = !input.value.trim();
      resizeInput();
      const matches = scoreSkillMatches(input.value, this.skills);
      suggestion.textContent = matches.length ? `匹配到 ${Math.min(matches.length, 3)} 种相关方法` : (input.value.trim() ? "未精确命中藏书关键词，可直接点击发送由 AI 综合分析" : "");
      start.disabled = !input.value.trim();
      results.replaceChildren();
      if (!input.value.trim()) return;
      if (!matches.length) {
        return;
      }
      const renderMatch = ({skill, hits}: {skill: Skill; hits: string[]}, index: number): HTMLElement => {
        const item = h("article", "sb-skill-match");
        item.style.animationDelay = (index * 0.05) + "s";
        const titleRow = h("div", "sb-skill-match-title");
        titleRow.appendChild(h("h4", null, skillTitle(skill)));
        item.appendChild(titleRow);
        const reason = hits.length ? `问题中提到了「${hits.slice(0,3).join("、")}」，与这项方法的适用情境相符。` : "问题描述与这项方法的适用情境相符。";
        item.appendChild(h("p", "sb-skill-match-reason", "推荐理由：" + reason));
        if (skill.steps?.length) {
          const steps = h("ol", "sb-skill-match-steps");
          skill.steps.forEach(step => steps.appendChild(h("li", null, step)));
          item.appendChild(steps);
        }
        item.appendChild(h("p", "sb-skill-match-source", `来源：${skill.src?.book || skill.from || "来源待补充"}${skill.src?.chapters?.length ? " · " + skill.src.chapters.join("；") : ""}`));
        const use = h("button", "sb-method-run", index === 0 ? "用首选方法分析" : "用这个方法分析") as HTMLButtonElement;
        use.onclick = () => this.runSkill(skill, input.value.trim(), true);
        item.appendChild(use);
        return item;
      };
      const list = h("div", "sb-skill-match-list");
      matches.slice(0,3).forEach((match, index) => list.appendChild(renderMatch(match, index)));
      if (matches.length > 3) {
        const more = h("details", "sb-skill-match-more");
        more.appendChild(h("summary", null, `继续查看其他相关方法（${matches.length - 3}）`));
        matches.slice(3).forEach((match, index) => more.appendChild(renderMatch(match, index + 3)));
        list.appendChild(more);
      }
      results.appendChild(list);
    };
    clear.onclick = () => {
      input.value = "";
      updateSuggestion();
      input.focus();
    };
    input.addEventListener("input", updateSuggestion);
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && !event.shiftKey && !event.isComposing && event.keyCode !== 229) { event.preventDefault(); if (input.value.trim()) start.click(); }
    });
    start.onclick = () => {
      const q = input.value.trim();
      if (!q) { this.toast("先写下你遇到的事"); input.focus(); return; }
      const sk = recommendSkill(q, this.skills);
      if (sk) {
        this.runSkill(sk, q, true, this.skillWebEnabled);
      } else {
        const fallback: Skill = {
          id: "sk_free",
          icon: "✦",
          name: "AI 综合分析",
          from: "通用分析（非藏书特定技能）",
          desc: "未命中特定藏书方法，直接结合你的处境给出可执行建议。",
          trigger: "直接分析当前处境",
          when: [],
          steps: [],
          prompt: "请结合心理认知、决策分析与行动拆解的实用方法，针对用户的具体处境，用通俗易懂的语言给出：1）核心卡点判断；2）2~3条立即可执行的具体行动步骤；3）需要注意的边界。约250至400字。",
          input: { label: "描述你的情境", ph: "描述你的情境…" },
        };
        this.runSkill(fallback, q, true, this.skillWebEnabled);
      }
    };
    updateSuggestion();
    action.appendChild(suggestion);
    action.appendChild(start);
    starter.appendChild(action);
    starter.appendChild(results);
    root.appendChild(starter);
    resizeInput();

    const library = h("details", "sb-skill-library-drawer") as HTMLDetailsElement;
    library.open = this.skillBrowseOpen;
    library.ontoggle = () => { this.skillBrowseOpen = library.open; };
    const libraryToggle = h("summary", "sb-skill-library-toggle");
    libraryToggle.appendChild(h("span", null, "浏览全部方法"));
    libraryToggle.appendChild(h("small", null, `${this.skills.length} 种方法 · 可按情境或书名查找`));
    library.appendChild(libraryToggle);
    root.appendChild(library);
    const section = h("div", "sb-skill-section");
    const sectionLeft = h("div", "sb-skill-section-left");
    sectionLeft.appendChild(h("div", "sb-skill-eyebrow", "02  /  按实战情境浏览"));
    sectionLeft.appendChild(h("h3", null, "按痛点场景定位，或直接纵览全库"));
    section.appendChild(sectionLeft);
    const browse = h("div", "sb-skill-browse");
    const all = h("button", "sb-cat-chip" + (this.skillFilter === "全部方法" || this.skillFilter === "全部" ? " on" : ""), this.skillShowAll ? `全部清单 (${this.skills.length})` : "精选推荐") as HTMLButtonElement;
    all.setAttribute("aria-pressed", String(this.skillFilter === "全部方法" || this.skillFilter === "全部"));
    all.onclick = () => {
      if (this.skillFilter === "全部方法") {
        this.skillShowAll = !this.skillShowAll;
      } else {
        this.skillFilter = "全部方法";
        this.skillShowAll = false;
      }
      this.render();
    };
    browse.appendChild(all);
    const search = h("input", "sb-skill-search") as HTMLInputElement;
    search.type = "search";
    search.placeholder = "搜索方法、痛点情境或书名…";
    search.setAttribute("aria-label", "搜索技能方法");
    search.value = this.skillSearchQuery;
    search.addEventListener("input", () => { this.skillSearchQuery = search.value; renderSkillCatalog(); });
    browse.appendChild(search);

    const viewToggle = h("div", "sb-skill-view-toggle");
    const gridBtn = h("button", "sb-skill-view-btn" + (this.skillsView !== "list" ? " on" : "")) as HTMLButtonElement;
    gridBtn.setAttribute("aria-label", "宫格卡片视图");
    setSafeHtml(gridBtn, '<svg width="12" height="12" viewBox="0 0 14 14" fill="currentColor" style="display:inline-block;vertical-align:middle;margin-right:4px;"><rect x="0" y="0" width="6" height="6" rx="1.2"/><rect x="8" y="0" width="6" height="6" rx="1.2"/><rect x="0" y="8" width="6" height="6" rx="1.2"/><rect x="8" y="8" width="6" height="6" rx="1.2"/></svg>宫格卡片');
    gridBtn.title = "宫格卡片视图：3列网格卡片，展示适用情境与步骤展开";
    gridBtn.onclick = () => {
      this.setViewPref("skills", "grid");
      gridBtn.classList.add("on");
      listBtn.classList.remove("on");
      renderSkillCatalog();
    };

    const listBtn = h("button", "sb-skill-view-btn" + (this.skillsView === "list" ? " on" : "")) as HTMLButtonElement;
    listBtn.setAttribute("aria-label", "横向图表视图");
    setSafeHtml(listBtn, '<svg width="12" height="12" viewBox="0 0 14 14" fill="currentColor" style="display:inline-block;vertical-align:middle;margin-right:4px;"><rect x="0" y="1" width="14" height="2" rx="1"/><rect x="0" y="6" width="14" height="2" rx="1"/><rect x="0" y="11" width="14" height="2" rx="1"/></svg>横向图表');
    listBtn.title = "横向图表视图：单行横向条目，快速扫视方法与快速分析";
    listBtn.onclick = () => {
      this.setViewPref("skills", "list");
      listBtn.classList.add("on");
      gridBtn.classList.remove("on");
      renderSkillCatalog();
    };
    viewToggle.append(gridBtn, listBtn);
    browse.appendChild(viewToggle);

    section.appendChild(browse);
    library.appendChild(section);

    const domainGrid = h("div", "sb-skill-domains");
    SKILL_DOMAINS.forEach((domain, index) => {
      const count = this.skills.filter(skill => skillDomains(skill).includes(domain)).length;
      const button = h("button", "sb-skill-domain" + (this.skillFilter === domain ? " on" : "")) as HTMLButtonElement;
      button.style.animationDelay = (0.04 + index * 0.03) + "s";
      button.setAttribute("aria-pressed", String(this.skillFilter === domain));
      button.appendChild(skillDomainIcon(domain, "sb-skill-domain-no"));
      button.appendChild(h("span", "sb-skill-domain-name", domain));
      button.appendChild(h("span", "sb-skill-domain-count", `${count} 项`));
      button.onclick = () => {
        if (this.skillFilter === domain) {
          this.skillFilter = "全部方法";
          this.skillShowAll = false;
        } else {
          this.skillFilter = domain;
        }
        domainGrid.querySelectorAll<HTMLButtonElement>(".sb-skill-domain").forEach((b, bi) => {
          const isSelected = this.skillFilter === SKILL_DOMAINS[bi];
          b.classList.toggle("on", isSelected);
          b.setAttribute("aria-pressed", String(isSelected));
        });
        renderSkillCatalog();
      };
      domainGrid.appendChild(button);
    });
    library.appendChild(domainGrid);

    const getCurrentDomain = () => (this.skillFilter === "全部" ? "全部方法" : this.skillFilter);
    const catalogHeading = h("div", "sb-skill-catalog-heading");
    const catalogTitle = h("h3", null, getCurrentDomain());
    const catalogSub = h("span", "sb-skill-catalog-sub");
    catalogHeading.append(catalogTitle, catalogSub);
    const catalog = h("div", "sb-skill-catalog list");
    const moreWrap = h("div", "sb-skill-more-wrap");
    library.appendChild(catalogHeading);
    library.appendChild(catalog);
    library.appendChild(moreWrap);

    const pickFeaturedSkills = (allList: Skill[]): Skill[] => {
      const pickedIds = new Set<string>();
      const out: Skill[] = [];
      // 每个实战情境挑选前 2 个代表方法
      for (const dom of SKILL_DOMAINS) {
        let pickedInDom = 0;
        for (const s of allList) {
          if (!pickedIds.has(s.id) && skillDomains(s).includes(dom)) {
            pickedIds.add(s.id);
            out.push(s);
            pickedInDom++;
            if (pickedInDom >= 2) break;
          }
        }
      }
      for (const s of allList) {
        if (out.length >= 12) break;
        if (!pickedIds.has(s.id)) {
          pickedIds.add(s.id);
          out.push(s);
        }
      }
      return out;
    };

    const renderSkillCatalog = () => {
      const currentDomain = getCurrentDomain();
      catalog.replaceChildren();
      moreWrap.replaceChildren();
      const query = this.skillSearchQuery.trim().toLowerCase();
      const matched = this.skills.filter(skill => {
        const inDomain = currentDomain === "全部方法" || (currentDomain === "领域概览" ? Boolean(query) : skillDomains(skill).includes(currentDomain));
        const haystack = [skill.name, skill.desc, skill.trigger, skill.from, skill.src?.book, ...(skill.when || []), ...(skill.src?.chapters || [])].join(" ").toLowerCase();
        return inDomain && (!query || haystack.includes(query));
      });
      const isListMode = this.skillsView === "list";
      const initialLimit = currentDomain === "全部方法" ? 12 : 6;
      const isCuratedView = !this.skillShowAll && !query && matched.length > initialLimit;
      const visible = !isCuratedView
        ? matched
        : (isListMode ? matched.slice(0, initialLimit) : pickFeaturedSkills(matched));

      if (query) {
        catalogTitle.textContent = `搜索结果 · ${matched.length}`;
        catalogSub.textContent = "即敲即搜，支持技能名、痛点场景与原著书名";
      } else if (isCuratedView) {
        catalogTitle.textContent = currentDomain === "全部方法" ? "实战技能精选" : `${currentDomain} · 精选推荐`;
        catalogSub.textContent = isListMode
          ? `当前展示前 ${visible.length} 项（共 ${matched.length} 项，点下方展开全部）`
          : `6 大实战情境各精选代表（共 ${matched.length} 项，点下方展开全部）`;
      } else {
        catalogTitle.textContent = currentDomain === "全部方法" ? `全部实战技能 (${matched.length})` : `${currentDomain} (${matched.length})`;
        catalogSub.textContent = isListMode
          ? `单行横向条目索引（共 ${matched.length} 项，点击行可展开步骤）`
          : `3 列宫格卡片全览（共 ${matched.length} 项，点击卡片可展开步骤）`;
      }

      if (!visible.length) {
        catalog.appendChild(h("p", "sb-skill-no-match", query ? "没有找到符合条件的技能。试着缩短关键词或换个表达。" : "该情境下暂无技能。"));
        return;
      }

      // 视图形态严格由用户选择的【宫格卡片】vs【横向图表】决定；手机端统一单列卡片视图，避免多列挤压
      const useDenseMode = document.body.classList.contains("sb-phone-mode") ? false : isListMode;

      if (useDenseMode) {
        // ========== 紧凑索引清单模式 (Dense Directory) ==========
        const denseList = h("div", "sb-skill-dense-list");
        visible.forEach((skill, idx) => {
          const row = h("article", "sb-skill-dense-row");
          row.style.animationDelay = Math.min(idx * 0.02, 0.25) + "s";
          const scene = (skill.when && skill.when[0]) || skill.trigger || skill.desc || "适用情境见详情";
          const rawSource = (skill.src?.book || skill.from || "藏书来源").replace(/^[《「]|[》」]$/g, "");
          const mainDomain = skillDomains(skill)[0] || "情绪与内耗";
          const bar = h("div", "sb-skill-dense-bar");
          const left = h("div", "sb-skill-dense-left");
          const badge = skillDomainBadge(mainDomain, "sb-skill-dense-badge", mainDomain.slice(0, 2));
          const name = h("strong", "sb-skill-dense-name", skillTitle(skill));
          const sceneEl = h("span", "sb-skill-dense-scene", scene);
          sceneEl.title = scene;
          left.append(badge, name, sceneEl);

          const book = h("span", "sb-skill-dense-book", `《${rawSource}》`);

          const actions = h("div", "sb-skill-dense-actions");
          const runBtn = h("button", "sb-btn-ghost sb-skill-dense-run", "用它分析") as HTMLButtonElement;
          runBtn.onclick = (e) => {
            e.stopPropagation();
            this.runSkill(skill, this.skillQuestion.trim());
          };
          const toggleBtn = h("button", "sb-btn-ghost sb-skill-dense-toggle", "详情") as HTMLButtonElement;
          const delBtn = h("button", "sb-btn-ghost sb-btn-danger sb-skill-dense-del", "删除") as HTMLButtonElement;
          delBtn.onclick = (e) => {
            e.stopPropagation();
            this.openDeleteSkillModal(skill);
          };
          actions.append(runBtn, toggleBtn, delBtn);

          bar.append(left, book, actions);

          const drawer = h("div", "sb-skill-dense-drawer");
          drawer.hidden = true;
          const drawerMain = h("div", "sb-method-col-main");
          const drawerSide = h("div", "sb-method-col-side");

          const makeList = (title: string, items: string[], ordered = false): HTMLElement => {
            const block = h("div", "sb-method-detail-block");
            block.appendChild(h("h5", null, title));
            const list = h(ordered ? "ol" : "ul");
            items.forEach(item => list.appendChild(h("li", null, item)));
            block.appendChild(list);
            return block;
          };

          drawerMain.appendChild(makeList("操作步骤", skill.steps || [], true));
          if (skill.criteria?.length) drawerMain.appendChild(makeList("做到什么算合适", skill.criteria.slice(0, 3)));

          if (skill.when?.length) drawerSide.appendChild(makeList("适用条件", skill.when.slice(0, 3)));
          if (skill.boundary?.length) drawerSide.appendChild(makeList("注意事项", skill.boundary.slice(0, 2)));

          const evidence = h("div", "sb-method-detail-block sb-method-evidence");
          evidence.appendChild(h("p", "sb-method-source-p", `来源：《${rawSource}》` + (skill.src?.chapters?.length ? ` · ${skill.src.chapters.slice(0, 2).join(" / ")}` : "")));
          drawerSide.appendChild(evidence);

          drawer.append(drawerMain, drawerSide);

          const toggleDrawer = () => {
            this.openSkillDetailModal(skill);
          };
          bar.onclick = toggleDrawer;

          row.append(bar, drawer);
          denseList.appendChild(row);
        });
        catalog.appendChild(denseList);
      } else {
        // ========== 精选卡片模式 (Featured Cards) ==========
        visible.forEach((skill, idx) => {
          const card = h("article", "sb-method-card sb-method-row");
          card.style.animationDelay = Math.min(idx * 0.03, 0.3) + "s";
          const scene = (skill.when && skill.when[0]) || skill.trigger || skill.desc || "适用情境见方法详情";
          const rawSource = (skill.src?.book || skill.from || "来源待补充").replace(/^[《「]|[》」]$/g, "");
          const shortSource = rawSource.length > 12 ? `《${rawSource.slice(0, 12)}…》` : `《${rawSource}》`;
          const mainDomain = skillDomains(skill)[0] || "情绪与内耗";
          const stepCount = (skill.steps || []).length;

          const toggle = h("button", "sb-method-toggle") as HTMLButtonElement;
          toggle.type = "button";
          toggle.setAttribute("aria-expanded", "false");

          const headRow = h("div", "sb-method-head-row");
          headRow.appendChild(skillDomainBadge(mainDomain, "sb-method-main-domain", mainDomain));
          headRow.appendChild(h("span", "sb-method-source", shortSource));
          toggle.appendChild(headRow);

          const identity = h("div", "sb-method-identity");
          identity.appendChild(h("strong", null, skillTitle(skill)));
          identity.appendChild(h("span", "sb-method-scene", scene));
          toggle.appendChild(identity);

          const footRow = h("div", "sb-method-foot-row");
          footRow.appendChild(h("span", "sb-method-step-meta", stepCount ? `共 ${stepCount} 个操作步骤` : "点击查看详情"));
          const chevron = h("span", "sb-method-chevron", "查看步骤");
          footRow.appendChild(chevron);
          toggle.appendChild(footRow);

          const details = h("div", "sb-method-expanded");
          details.hidden = true;
          const mainCol = h("div", "sb-method-col-main");
          const sideCol = h("div", "sb-method-col-side");

          const makeList = (title: string, items: string[], ordered = false): HTMLElement => {
            const block = h("div", "sb-method-detail-block");
            block.appendChild(h("h5", null, title));
            const list = h(ordered ? "ol" : "ul");
            items.forEach(item => list.appendChild(h("li", null, item)));
            block.appendChild(list);
            return block;
          };

          mainCol.appendChild(makeList("操作步骤", skill.steps || [], true));
          if (skill.criteria?.length) mainCol.appendChild(makeList("做到什么算合适", skill.criteria.slice(0, 3)));

          if (skill.when?.length) sideCol.appendChild(makeList("适用条件", skill.when.slice(0, 3)));
          if (skill.boundary?.length) sideCol.appendChild(makeList("注意事项", skill.boundary.slice(0, 2)));

          const evidence = h("div", "sb-method-detail-block sb-method-evidence");
          evidence.appendChild(h("p", "sb-method-source-p", `来源：《${rawSource}》` + (skill.src?.chapters?.length ? ` · ${skill.src.chapters.slice(0, 2).join(" / ")}` : "")));
          sideCol.appendChild(evidence);

          const actRow = h("div", "sb-method-act-row");
          const run = h("button", "sb-method-run", "用它分析当前问题") as HTMLButtonElement;
          run.type = "button";
          run.onclick = () => this.runSkill(skill, this.skillQuestion.trim());
          actRow.appendChild(run);
          const delBtn = h("button", "sb-btn-ghost sb-btn-danger sb-method-del", "删除") as HTMLButtonElement;
          delBtn.type = "button";
          delBtn.onclick = (e) => {
            e.stopPropagation();
            this.openDeleteSkillModal(skill);
          };
          actRow.appendChild(delBtn);
          sideCol.appendChild(actRow);

          details.appendChild(mainCol);
          details.appendChild(sideCol);
          toggle.onclick = () => {
            this.openSkillDetailModal(skill);
          };
          card.appendChild(toggle);
          card.appendChild(details);
          catalog.appendChild(card);
        });
      }

      // 展开/收起切换按钮（只改变展示条数，卡片依然是卡片，长条依然是长条，绝不乱转换版式）
      if (isCuratedView) {
        const showAllBtn = h("button", "sb-skill-show-all", `展开全部 ${matched.length} 项技能`) as HTMLButtonElement;
        showAllBtn.type = "button";
        showAllBtn.onclick = () => {
          this.skillShowAll = true;
          renderSkillCatalog();
        };
        moreWrap.appendChild(showAllBtn);
      } else if (this.skillShowAll && !query && matched.length > initialLimit) {
        const foldBtn = h("button", "sb-skill-show-all", "收起展示") as HTMLButtonElement;
        foldBtn.type = "button";
        foldBtn.onclick = () => {
          this.skillShowAll = false;
          renderSkillCatalog();
        };
        moreWrap.appendChild(foldBtn);
      }
    };
    renderSkillCatalog();
  }

  /* ==================== 技能详情页 ==================== */
  renderSkillDetail(root: HTMLElement): void {
    const page = h("div", "sb-skill-page");
    root.appendChild(page);
    root = page;
    const sk = this.skills.find((s) => s.id === this.currentSkillId);
    if (!sk) {
      this.mode = "skills";
      this.render();
      return;
    }

    const back = h("button", "sb-btn-ghost", "返回方法资源");
    back.onclick = () => {
      this.mode = "skills";
      this.render();
    };
    root.appendChild(back);

    const hero = h("div", "sb-skill-hero");
    hero.appendChild(h("div", "sb-skill-hero-icon", skillTitle(sk).charAt(0)));
    const hh = h("div");
    hh.appendChild(h("h2", null, skillTitle(sk)));
    hh.appendChild(h("p", "sb-skill-hero-scene", (SKILL_COPY[sk.id] || [sk.trigger || sk.desc])[0]));
    hh.appendChild(h("div", "sb-skill-hero-from", `${skillTitle(sk) !== sk.name ? sk.name + " · " : ""}源自 ${sk.from}`));
    hero.appendChild(hh);
    const act = h("div", "sb-skill-hero-act");
    const run = h("button", "sb-btn-primary", "用这个方法分析");
    run.onclick = () => this.runSkill(sk);
    act.appendChild(run);
    const del = h("button", "sb-btn-ghost sb-btn-danger", "删除");
    del.onclick = () => this.openDeleteSkillModal(sk);
    act.appendChild(del);
    hero.appendChild(act);
    root.appendChild(hero);

    const one = h("div", "sb-skill-sec");
    one.appendChild(h("div", "sb-skill-sec-title", "一句话说清楚"));
    one.appendChild(h("p", "sb-skill-one", sk.desc));
    root.appendChild(one);

    const when = h("div", "sb-skill-sec");
    when.appendChild(h("div", "sb-skill-sec-title", "什么时候适合"));
    if (sk.when?.length) {
      const ul = h("ul", "sb-skill-list");
      sk.when.forEach((w) => ul.appendChild(h("li", null, w)));
      when.appendChild(ul);
    } else {
      when.appendChild(this.emptyHint("适用场景尚未生成。"));
    }
    root.appendChild(when);

    const how = h("div", "sb-skill-sec");
    how.appendChild(h("div", "sb-skill-sec-title", "方法步骤"));
    if (sk.steps?.length) {
      const ol = h("ol", "sb-skill-steps-ol");
      sk.steps.forEach((s) => ol.appendChild(h("li", null, s)));
      how.appendChild(ol);
    }
    if (sk.criteria?.length) {
      how.appendChild(h("div", "sb-skill-sub", "完成标准 · 怎么算用到位了"));
      const ul = h("ul", "sb-skill-criteria");
      sk.criteria.forEach((c) => ul.appendChild(h("li", null, c)));
      how.appendChild(ul);
    }
    root.appendChild(how);

    const bd = h("div", "sb-skill-sec");
    bd.appendChild(h("div", "sb-skill-sec-title", "什么情况下别用"));
    if (sk.boundary?.length) {
      const ul = h("ul", "sb-skill-list sb-skill-boundary");
      sk.boundary.forEach((x) => ul.appendChild(h("li", null, x)));
      bd.appendChild(ul);
    } else {
      bd.appendChild(this.emptyHint("使用边界尚未生成。"));
    }
    root.appendChild(bd);
  }

  /* ==================== 技能执行 ==================== */
  private openSkillDetailModal(skill: Skill): void {
    document.querySelectorAll(".sb-skill-detail-overlay").forEach((n) => n.remove());
    const el = h("div", "sb-modal-overlay sb-skill-detail-overlay");
    const box = h("div", "sb-modal sb-modal-wide sb-skill-detail-modal");

    const rawSource = (skill.src?.book || skill.from || "来源待补充").replace(/^[《「]|[》」]$/g, "");
    const mainDomain = skillDomains(skill)[0] || "情绪与内耗";
    const scene = (skill.when && skill.when[0]) || skill.trigger || skill.desc || "";

    const head = h("div", "sb-sdm-head");
    head.title = "按住可自由拖动窗口";
    const headLeft = h("div", "sb-sdm-head-left");
    const metaRow = h("div", "sb-sdm-meta-row");
    metaRow.appendChild(skillDomainBadge(mainDomain, "sb-sdm-domain", mainDomain));
    metaRow.appendChild(h("span", "sb-sdm-book", `《${rawSource}》`));
    headLeft.appendChild(metaRow);
    headLeft.appendChild(h("h3", "sb-sdm-title", skillTitle(skill)));
    if (scene) headLeft.appendChild(h("p", "sb-sdm-sub", scene));
    head.appendChild(headLeft);

    const closeX = h("button", "sb-run-close sb-sdm-close", "×") as HTMLButtonElement;
    closeX.type = "button";
    closeX.setAttribute("aria-label", "关闭");
    closeX.onclick = () => el.remove();
    head.appendChild(closeX);
    box.appendChild(head);

    // 全屏自由拖动（点击外部绝不关闭，必须点 × 或「关闭」）
    let activeDrag: AbortController | null = null;
    box.addEventListener("pointerdown", (e: PointerEvent) => {
      const tgt = e.target as HTMLElement | null;
      if (e.button !== 0 || activeDrag) return;
      if (tgt?.closest("button, textarea, input, select, a, .sb-sdm-body")) return;
      const rect = box.getBoundingClientRect();
      const startX = e.clientX, startY = e.clientY;
      const startLeft = rect.left, startTop = rect.top;
      let moved = false;
      const controller = new AbortController();
      activeDrag = controller;
      const onMove = (ev: PointerEvent) => {
        if (ev.pointerId !== e.pointerId) return;
        const dx = ev.clientX - startX, dy = ev.clientY - startY;
        if (!moved && Math.hypot(dx, dy) < 4) return;
        if (!moved) {
          moved = true;
          box.classList.add("is-dragging");
          applyCssProps(box, { "position": "fixed" });
          applyCssProps(box, { "margin": "0" });
        }
        const bw = box.offsetWidth, bh = box.offsetHeight;
        box.style.left = Math.max(8, Math.min(window.innerWidth - bw - 8, startLeft + dx)) + "px";
        box.style.top = Math.max(8, Math.min(window.innerHeight - bh - 8, startTop + dy)) + "px";
        ev.preventDefault();
      };
      const onUp = (ev: PointerEvent | Event) => {
        if (ev instanceof PointerEvent && ev.pointerId !== e.pointerId) return;
        controller.abort();
        activeDrag = null;
        box.classList.remove("is-dragging");
      };
      window.addEventListener("pointermove", onMove, { signal: controller.signal, passive: false });
      window.addEventListener("pointerup", onUp, { signal: controller.signal });
      window.addEventListener("pointercancel", onUp, { signal: controller.signal });
      window.addEventListener("blur", onUp, { signal: controller.signal });
    });

    const body = h("div", "sb-sdm-body");
    const leftCol = h("div", "sb-sdm-col-main");
    const stepsSec = h("section", "sb-sdm-sec");
    stepsSec.appendChild(h("h5", "sb-sdm-sec-title", "操作步骤"));
    const stepList = h("div", "sb-sdm-steps");
    (skill.steps || []).forEach((step, idx) => {
      const row = h("div", "sb-sdm-step");
      row.appendChild(h("span", "sb-sdm-step-num", String(idx + 1).padStart(2, "0")));
      row.appendChild(h("p", "sb-sdm-step-text", step));
      stepList.appendChild(row);
    });
    if (!stepList.childNodes.length) stepList.appendChild(h("p", "sb-sdm-empty", "暂未整理具体步骤。"));
    stepsSec.appendChild(stepList);
    leftCol.appendChild(stepsSec);

    if (skill.criteria?.length) {
      const critSec = h("section", "sb-sdm-sec");
      critSec.appendChild(h("h5", "sb-sdm-sec-title", "做到什么算合适"));
      const ul = h("ul", "sb-sdm-bullets");
      skill.criteria.slice(0, 4).forEach((c) => ul.appendChild(h("li", null, c)));
      critSec.appendChild(ul);
      leftCol.appendChild(critSec);
    }

    const rightCol = h("div", "sb-sdm-col-side");
    if (skill.when?.length) {
      const whenBox = h("div", "sb-sdm-side-card");
      whenBox.appendChild(h("h5", "sb-sdm-sec-title", "适用条件"));
      const ul = h("ul", "sb-sdm-bullets");
      skill.when.slice(0, 4).forEach((w) => ul.appendChild(h("li", null, w)));
      whenBox.appendChild(ul);
      rightCol.appendChild(whenBox);
    }
    if (skill.boundary?.length) {
      const boundBox = h("div", "sb-sdm-side-card sb-sdm-boundary");
      boundBox.appendChild(h("h5", "sb-sdm-sec-title", "注意事项"));
      const ul = h("ul", "sb-sdm-bullets");
      skill.boundary.slice(0, 3).forEach((b) => ul.appendChild(h("li", null, b)));
      boundBox.appendChild(ul);
      rightCol.appendChild(boundBox);
    }
    const srcLine = h("div", "sb-sdm-source", `来源：《${rawSource}》` + (skill.src?.chapters?.length ? ` · ${skill.src.chapters.slice(0, 2).join(" / ")}` : ""));
    rightCol.appendChild(srcLine);

    body.append(leftCol, rightCol);
    box.appendChild(body);

    const foot = h("div", "sb-sdm-foot");
    const delBtn = h("button", "sb-btn-ghost sb-btn-danger sb-sdm-del", "删除") as HTMLButtonElement;
    delBtn.type = "button";
    delBtn.onclick = () => {
      el.remove();
      this.openDeleteSkillModal(skill);
    };
    const closeBtn = h("button", "sb-btn-ghost", "关闭") as HTMLButtonElement;
    closeBtn.type = "button";
    closeBtn.onclick = () => el.remove();
    const runBtn = h("button", "sb-btn-primary", "用它分析当前问题") as HTMLButtonElement;
    runBtn.type = "button";
    runBtn.onclick = () => {
      el.remove();
      void this.runSkill(skill, this.skillQuestion.trim());
    };
    foot.append(delBtn, closeBtn, runBtn);
    box.appendChild(foot);

    el.appendChild(box);
    document.body.appendChild(el);
  }

  async runSkill(sk: Skill, prefill?: string, autoRun = false, useWeb = this.skillWebEnabled): Promise<void> {
    const el = h("div", "sb-modal-overlay sb-run-overlay");
    const box = h("div", "sb-modal sb-modal-wide sb-run-modal");

    const banner = h("div", "sb-run-banner");
    applyCssProps(banner, { "cursor": "grab" });
    banner.title = "按住标题栏可随意拖动位置";
    banner.appendChild(h("span", "sb-run-banner-icon", "方"));
    const bText = h("div", "sb-run-banner-text");
    bText.appendChild(h("h3", null, skillTitle(sk)));
    bText.appendChild(h("p", "sb-run-scene", (SKILL_COPY[sk.id] || [sk.trigger || sk.desc])[0]));
    bText.appendChild(h("div", "run-from", (skillTitle(sk) !== sk.name ? sk.name + " · " : "方法来源 · ") + sk.from));
    banner.appendChild(bText);
    const x = h("button", "sb-run-close", "×");
    x.setAttribute("aria-label", "关闭");
    x.onclick = () => el.remove();
    banner.appendChild(x);
    box.appendChild(banner);

    // 整个弹窗顶部与非交互空白区均可自由拖动到视口任意位置；松手时绝不误关弹窗
    banner.title = "按住可自由拖动窗口";
    let justDraggedUntil = 0;
    let activeDrag: AbortController | null = null;
    box.addEventListener("pointerdown", (e: PointerEvent) => {
      const tgt = e.target as HTMLElement | null;
      if (e.button !== 0 || activeDrag) return;
      if (tgt?.closest("button, textarea, input, select, a, .sb-run-out")) return;
      const rect = box.getBoundingClientRect();
      const startX = e.clientX, startY = e.clientY;
      const startLeft = rect.left, startTop = rect.top;
      let moved = false;
      const controller = new AbortController();
      activeDrag = controller;
      const onMove = (ev: PointerEvent) => {
        if (ev.pointerId !== e.pointerId) return;
        const dx = ev.clientX - startX, dy = ev.clientY - startY;
        if (!moved && Math.hypot(dx, dy) < 4) return;
        if (!moved) {
          moved = true;
          box.classList.add("is-dragging");
          applyCssProps(box, { "position": "fixed" });
          applyCssProps(box, { "margin": "0" });
        }
        const bw = box.offsetWidth, bh = box.offsetHeight;
        box.style.left = Math.max(8, Math.min(window.innerWidth - bw - 8, startLeft + dx)) + "px";
        box.style.top = Math.max(8, Math.min(window.innerHeight - bh - 8, startTop + dy)) + "px";
        ev.preventDefault();
      };
      const onUp = (ev: PointerEvent | Event) => {
        if (ev instanceof PointerEvent && ev.pointerId !== e.pointerId) return;
        if (moved) justDraggedUntil = Date.now() + 260;
        controller.abort();
        activeDrag = null;
        box.classList.remove("is-dragging");
      };
      window.addEventListener("pointermove", onMove, { signal: controller.signal, passive: false });
      window.addEventListener("pointerup", onUp, { signal: controller.signal });
      window.addEventListener("pointercancel", onUp, { signal: controller.signal });
      window.addEventListener("blur", onUp, { signal: controller.signal });
    });

    const body = h("div", "sb-run-body");
    body.appendChild(h("p", "sb-run-intro", "把事情说具体一点，就能得到更贴近你处境的分析。"));

    const label = h("div", "sb-run-label");
    label.appendChild(h("span", null, "描述你当前的场景或遇到的问题"));
    body.appendChild(label);

    const ta = document.createElement("textarea");
    ta.className = "sb-run-in";
    ta.rows = 1;
    ta.placeholder = sk.input?.ph || "描述你的情境，越具体越好…";
    ta.value = prefill || "";
    const autoResizeTa = () => {
      applyCssProps(ta, { "height": "auto" });
      ta.style.height = Math.max(50, ta.scrollHeight) + "px";
    };
    ta.addEventListener("input", autoResizeTa);
    requestAnimationFrame(autoResizeTa);
    body.appendChild(ta);
    const resizeInput = () => {
      applyCssProps(ta, { "height": "auto" });
      const maxHeight = Math.max(96, Math.floor(window.innerHeight * 0.3));
      ta.style.height = Math.min(ta.scrollHeight, maxHeight) + "px";
      applyCssProps(ta, { "overflow-y": ta.scrollHeight > maxHeight ? "auto" : "hidden" });
    };
    ta.addEventListener("input", resizeInput);

    const out = h("div", "sb-run-out sb-md");
    body.appendChild(out);

    const row = h("div", "sb-modal-row sb-run-foot");
    row.appendChild(h("span", "sb-run-hint", "会参考这个方法，给出具体建议"));
    const askPeople = h("button", "sb-btn-ghost", "换个角度思考") as HTMLButtonElement;
    applyCssProps(askPeople, { "display": "none" });
    askPeople.onclick = () => {
      const cur = ta.value.trim() || this.skillQuestion.trim();
      el.remove();
      this.roundQuestion = cur;
      this.mode = "roundtable";
      this.render();
    };
    const close = h("button", "sb-btn-ghost", "关闭");
    close.onclick = () => el.remove();
    const run = h("button", "sb-btn-primary", "帮我分析") as HTMLButtonElement;
    row.appendChild(askPeople);
    row.appendChild(close);
    row.appendChild(run);
    body.appendChild(row);
    box.appendChild(body);

    run.onclick = async () => {
      const q = ta.value.trim();
      if (!q) {
        this.toast("先描述你的情境");
        ta.focus();
        return;
      }
      run.disabled = true;
      ta.disabled = true;
      run.textContent = "思考中…";
      setSafeHtml(out, '<div class="sb-thinking"><span class="tdot"></span><span class="tdot"></span><span class="tdot"></span><span>正在按《' +
        esc(sk.from) +
        '》的思路思考…</span></div>');
      const srcBook = this.books.find((b) => sk.from?.includes(b.title) || sk.src?.bookId === b.id);
      const bookCtx = srcBook?.overview?.insight ? `\n\n【书籍核心背景】\n${srcBook.overview.insight.slice(0, 500)}` : "";
      let webCtx = "";
      if (useWeb) {
        try {
          const found = await searchWeb(this.plugin.settings, q);
          if (found?.length) {
            webCtx = "\n\n【网页补充资料（仅供参考，直接融入分析，不要在正文中输出 [W1] 等编号）】\n" + found.slice(0, 4).map((s, idx) => `[W${idx + 1}] ${s.title}：${s.snippet}`).join("\n");
          }
        } catch {}
      }
      const result = await this.callAI(sk.prompt + bookCtx + webCtx, q, 1600);
      if (result == null) {
        setSafeHtml(out, '<p style="color:var(--sb-red)">❌ AI 暂不可用，请检查网络或 AI 配置。</p>');
      } else {
        setSafeHtml(out, mdToHtml(result));
        applyCssProps(askPeople, { "display": "" });
        bumpActivity("skill", 1);
        saveChatMemory({
          kind: "skill",
          title: `${sk.name} · ${q.slice(0, 32)}`,
          preview: result.slice(0, 200),
          bookId: srcBook?.id,
          bookTitle: srcBook?.title || sk.from,
          conversation: [{ question: q, answer: result }],
        });
      }
      run.disabled = false;
      ta.disabled = false;
      run.textContent = "重新分析";
    };
    ta.onkeydown = (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); if (ta.value.trim() && !run.disabled) run.click(); } };

    el.appendChild(box);
    document.body.appendChild(el);
    resizeInput();
    if (autoRun && ta.value.trim()) run.click();
    else setTimeout(() => ta.focus(), 60);
  }

  private getBookMemories(book: Book): ChatMemoryItem[] {
    return loadChatMemories().filter((m) =>
      m.bookId === book.id ||
      m.bookTitle === book.title ||
      (m.bookTitle && m.bookTitle.includes(book.title))
    );
  }

  private openBookMemoryModal(book: Book): void {
    const el = h("div", "sb-modal-overlay");
    const box = h("div", "sb-modal sb-modal-wide sb-book-memory-modal");
    box.setAttribute("data-draggable-panel", "true");
    const head = h("div", "sb-book-mem-modal-head");
    head.setAttribute("data-drag-handle", "true");
    head.appendChild(h("h3", null, `《${book.title}》的对话与练习记忆`));
    const closeX = h("button", "sb-btn-ghost sb-modal-x-btn", "×") as HTMLButtonElement;
    closeX.type = "button";
    closeX.setAttribute("data-no-drag", "true");
    closeX.onclick = () => closeModal();
    head.appendChild(closeX);
    box.appendChild(head);

    const listWrap = h("div", "sb-book-mem-list");
    const renderList = () => {
      listWrap.empty();
      const items = this.getBookMemories(book);
      if (!items.length) {
        listWrap.appendChild(this.emptyHint("这本书还没有保存过对话或技能练习记录。"));
        return;
      }
      items.forEach((m) => {
        const row = h("div", "sb-book-mem-item");
        const meta = h("div", "sb-book-mem-meta");
        const tagText = m.source === "spirit" ? "书灵伴读" : m.kind === "skill" ? "技能练习" : "整书对话";
        meta.appendChild(h("span", "sb-book-mem-tag", tagText));
        meta.appendChild(h("small", null, new Date(m.timestamp).toLocaleString("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })));
        row.appendChild(meta);
        row.appendChild(h("strong", "sb-book-mem-title", m.title));
        if (m.preview) {
          const cleanPreview = String(m.preview).replace(/[#*`>_~]+/g, " ").replace(/\s+/g, " ").trim();
          row.appendChild(h("p", "sb-book-mem-preview", cleanPreview));
        }
        const acts = h("div", "sb-book-mem-actions");
        const openBtn = h("button", "sb-btn-ghost", m.bookChatTurns?.length ? "恢复对话" : m.kind === "skill" ? "回到练习" : "查看内容") as HTMLButtonElement;
        openBtn.type = "button";
        openBtn.onclick = () => {
          closeModal();
          this.restoreFromChatMemory(m);
        };
        const delBtn = h("button", "sb-btn-ghost", "删除") as HTMLButtonElement;
        delBtn.type = "button";
        delBtn.onclick = () => {
          deleteChatMemory(m.id);
          renderList();
        };
        acts.append(openBtn, delBtn);
        row.appendChild(acts);
        listWrap.appendChild(row);
      });
    };
    renderList();
    box.appendChild(listWrap);

    const foot = h("div", "sb-modal-row");
    const closeBtn = h("button", "sb-btn-primary", "关闭") as HTMLButtonElement;
    closeBtn.type = "button";
    let unbindDrag: (() => void) | null = null;
    const onEsc = (ev: KeyboardEvent) => { if (ev.key === "Escape") closeModal(); };
    const closeModal = () => {
      try { unbindDrag?.(); } catch (_) {}
      document.removeEventListener("keydown", onEsc, true);
      el.remove();
    };
    closeBtn.onclick = closeModal;
    el.onclick = (ev) => { if (ev.target === el) closeModal(); };
    document.addEventListener("keydown", onEsc, true);
    foot.appendChild(closeBtn);
    box.appendChild(foot);
    el.appendChild(box);
    document.body.appendChild(el);
    unbindDrag = bindUniversalDraggable(el, {
      threshold: 4,
      boundsPadding: 12,
      handleSelector: "[data-drag-handle]"
    });
  }

  showResult(title: string, text: string): void {
    const el = h("div", "sb-modal-overlay");
    const box = h("div", "sb-modal sb-modal-wide sb-result-modal");
    box.setAttribute("data-draggable-panel", "true");
    const head = h("div", "sb-book-mem-modal-head");
    head.setAttribute("data-drag-handle", "true");
    head.appendChild(h("h3", null, title));
    const closeX = h("button", "sb-btn-ghost sb-modal-x-btn", "×") as HTMLButtonElement;
    closeX.type = "button";
    closeX.setAttribute("data-no-drag", "true");
    head.appendChild(closeX);
    box.appendChild(head);

    const out = h("div", "sb-run-out sb-md");
    setSafeHtml(out, mdToHtml(text));
    box.appendChild(out);
    const row = h("div", "sb-modal-row");
    const copy = h("button", "sb-btn-ghost", "复制") as HTMLButtonElement;
    copy.type = "button";
    copy.onclick = () => {
      navigator.clipboard
        .writeText(text)
        .then(() => this.toast("📋 已复制"))
        .catch(() => this.toast("复制失败"));
    };
    let unbindDrag: (() => void) | null = null;
    const onEsc = (ev: KeyboardEvent) => { if (ev.key === "Escape") closeModal(); };
    const closeModal = () => {
      try { unbindDrag?.(); } catch (_) {}
      document.removeEventListener("keydown", onEsc, true);
      el.remove();
    };
    const close = h("button", "sb-btn-primary", "关闭") as HTMLButtonElement;
    close.type = "button";
    close.onclick = closeModal;
    closeX.onclick = closeModal;
    row.appendChild(copy);
    row.appendChild(close);
    box.appendChild(row);
    el.appendChild(box);
    el.onclick = (e) => {
      if (e.target === el) closeModal();
    };
    document.addEventListener("keydown", onEsc, true);
    document.body.appendChild(el);
    unbindDrag = bindUniversalDraggable(el, {
      threshold: 4,
      boundsPadding: 12,
      handleSelector: "[data-drag-handle]"
    });
  }

  /* ==================== 导出 SBPACK ==================== */
  async exportSbpack(): Promise<void> {
    const payload = {
      format: "SBPACK",
      version: 1,
      exportedAt: new Date().toISOString(),
      skills: this.skills,
    };
    const json = JSON.stringify(payload, null, 2);
    const checksum = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(json));
    const sum = Array.from(new Uint8Array(checksum))
      .slice(0, 8)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    const out = { ...payload, checksum: `sb1:${sum}` };
    const path = `智库/sbpack-${new Date().toISOString().slice(0, 10)}.json`;
    try {
      await this.app.vault.create(path, JSON.stringify(out, null, 2));
      new Notice(`📦 SBPACK 已导出：${path}`);
    } catch {
      const f = this.app.vault.getAbstractFileByPath(path);
      if (f) {
        await this.app.vault.modify(f as any, JSON.stringify(out, null, 2));
        new Notice(`📦 SBPACK 已更新：${path}`);
      } else {
        new Notice("导出失败");
      }
    }
  }

  /* ==================== 智囊团（以「人」为单位：一人一卡，写清「能给你什么」） ==================== */
  private peopleRoster(): PersonRow[] {
    const linkBooks: Record<string, string[]> = {};
    this.peopleExtra.forEach((x) => {
      if (x.mapsTo && !x.deleted) {
        (linkBooks[x.mapsTo] = linkBooks[x.mapsTo] || []).push(...(x.bookKeys || []));
      }
    });
    const list: PersonRow[] = [];
    PEOPLE.filter((d) => d.core).forEach((d) => {
      const rawKeys = [...new Set((d.bookKeys || (d.bookKey ? [d.bookKey] : [])).concat(linkBooks[d.name] || []))];
      const books = rawKeys.map((id) => this.books.find((b) => b.id === id)).filter((b): b is Book => !!b);
      list.push({
        id: d.key, core: !!d.core, domain: d.domain || null, school: d.school || null, works: d.works || null, knowledgeKeys: d.knowledgeKeys || null,
        emoji: d.emoji,
        rgb: d.rgb,
        name: d.name,
        title: d.title,
        known: d.known,
        gives: d.gives,
        line: d.line,
        style: d.style,
        skill: null,
        book: books[0] ?? null,
        books,
      });
    });
    return list;
  }

  /* ==================== 会话记录（智囊团分析 / 会客厅讨论） + 藏书管理 ==================== */
  private _bookMenuEl: HTMLElement | null = null;

  private closeBookMenu(): void {
    if (this._bookMenuEl) { this._bookMenuEl.remove(); this._bookMenuEl = null; }
  }

  private gotoSkillsWith(q: string): void {
    this.skillQuestion = q || "";
    this.mode = "skills";
    this.render();
  }

  private async persistSession(s: SessionRecord): Promise<void> {
    try {
      this.sessions = [s, ...this.sessions.filter((x) => x.id !== s.id)];
      await saveSessions(this.app, this.sessions);
      if (s.q) {
        saveChatMemory({
          kind: "roundtable",
          title: s.q,
          preview: String(s.content || "").replace(/#+\s*/g, "").slice(0, 200),
          advisors: s.people || [],
          sessionId: s.id,
        });
      }
    } catch (e) {
      console.warn("会话保存失败", e);
    }
  }

  private openSessionView(s: SessionRecord): void {
    if (s.kind === "thinker" && Array.isArray(s.messages)) {
      this.roundTab = s.mode === "consult" ? "consult" : "meeting";
      localStorage.setItem("sb-round-tab", this.roundTab);
      this.thinkerSessionId = s.id;
      localStorage.setItem("sb-thinker-active", s.id);
      this.mode = "roundtable";
      this.render();
      return;
    }
    const el = h("div", "sb-modal-overlay");
    const box = h("div", "sb-modal sb-modal-wide");
    box.appendChild(h("h3", null, (s.kind === "thinker" ? "智囊团分析 · " : "思想会客厅 · ") + (s.q || "")));
    const bits: string[] = [];
    if (s.date) bits.push("存于 " + s.date);
    if (s.people && s.people.length) bits.push("参与：" + s.people.slice(0, 4).join("、") + (s.people.length > 4 ? " 等" : ""));
    if (s.bookIds && s.bookIds.length) bits.push(s.bookIds.length + " 本书提供视角");
    if (bits.length) box.appendChild(h("p", "sb-session-meta", bits.join(" · ")));
    const out = h("div", "sb-run-out");
    setSafeHtml(out, mdToHtml(s.content || "（无内容）"));
    box.appendChild(out);
    if (s.kind === "salon" && Array.isArray(s.notes) && s.notes.length) {
      const nb = h("div", "sb-salon-notes");
      nb.appendChild(h("h3", null, "我的思考"));
      s.notes.forEach((n) => {
        const it = h("div", "sb-salon-note-item");
        it.appendChild(h("div", "sb-salon-note-text", n.text));
        nb.appendChild(it);
      });
      box.appendChild(nb);
    }
    const row = h("div", "sb-modal-row");
    if (s.kind === "thinker") {
      const again = h("button", "sb-btn-ghost", "再次召集") as HTMLButtonElement;
      again.onclick = () => { el.remove(); this.roundQuestion = s.q || ""; this.mode = "roundtable"; this.render(); };
      row.appendChild(again);
    } else {
      const find = h("button", "sb-btn-ghost", "寻找相关方法") as HTMLButtonElement;
      find.onclick = () => { el.remove(); this.gotoSkillsWith(s.q || ""); };
      row.appendChild(find);
    }
    const del = h("button", "sb-btn-ghost", "删除这条") as HTMLButtonElement;
    del.onclick = async () => {
      const updated = this.sessions.filter((x) => x.id !== s.id);
      try {
        await saveSessions(this.app, updated);
        this.sessions = updated;
        el.remove();
        this.render();
        this.toast("已删除这条记录");
      } catch {
        this.toast("删除失败");
      }
    };
    row.appendChild(del);
    const close = h("button", "sb-btn-primary", "关闭") as HTMLButtonElement;
    close.onclick = () => el.remove();
    row.appendChild(close);
    box.appendChild(row);
    el.appendChild(box);
    el.onclick = (e) => { if (e.target === el) el.remove(); };
    document.body.appendChild(el);
  }

  renderRecent(container: HTMLElement, kind: "thinker" | "salon"): void {
    const items = this.sessions.filter((s) => s && s.kind === kind);
    const sec = h("div", "sb-recent");
    const head = h("div", "sb-recent-head");
    head.appendChild(h("h3", null, kind === "thinker" ? "最近的思考" : "最近的讨论"));
    head.appendChild(h("span", null, items.length ? "共 " + items.length + " 条 · 点击回看" : "结束后会存到这里"));
    sec.appendChild(head);
    if (!items.length) {
      sec.appendChild(h("p", "sb-recent-empty", kind === "thinker"
        ? "还没有分析记录。写下问题、请人入席，结束后会存到这里——随时可以回看、继续追问或深入探索。"
        : "还没有讨论记录。选一个话题或写下你的问题开始，讨论会存到这里。"));
    } else {
      const list = h("div", "sb-recent-list");
      items.slice(0, 5).forEach((s) => {
        const row = h("button", "sb-recent-row") as HTMLButtonElement;
        row.appendChild(h("b", null, s.q || "（未命名）"));
        const meta: string[] = [];
        if (s.date) meta.push(s.date);
        if (s.people && s.people.length) meta.push(s.people.length + " 位参与");
        if (s.bookIds && s.bookIds.length) meta.push(s.bookIds.length + " 本书");
        row.appendChild(h("small", null, meta.join(" · ")));
        row.appendChild(h("i", null, "回看"));
        row.onclick = () => this.openSessionView(s);
        list.appendChild(row);
      });
      sec.appendChild(list);
    }
    container.appendChild(sec);
  }

  private openBookMenu(anchor: HTMLElement, book: Book): void {
    this.closeBookMenu();
    const pop = h("div", "sb-menu-pop");
    const viewBtn = h("button", null, "查看详情") as HTMLButtonElement;
    viewBtn.onclick = () => {
      this.closeBookMenu();
      this.mode = "book";
      this.currentBookId = book.id;
      this.chapterIndex = 0;
      this.conceptIndex = 0;
      this.detailTab = "overview";
      this.render();
    };
    pop.appendChild(viewBtn);
    const del = h("button", "danger", "删除书籍…") as HTMLButtonElement;
    del.onclick = () => { this.closeBookMenu(); void this.openDeleteBook(book); };
    pop.appendChild(del);
    document.body.appendChild(pop);
    const r = anchor.getBoundingClientRect();
    pop.style.top = Math.min(window.innerHeight - pop.offsetHeight - 8, r.bottom + 6) + "px";
    pop.style.left = Math.max(8, Math.min(window.innerWidth - pop.offsetWidth - 10, r.right - pop.offsetWidth)) + "px";
    this._bookMenuEl = pop;
    const onDoc = (e: MouseEvent) => {
      if (this._bookMenuEl && !(e.target as HTMLElement)?.closest?.(".sb-menu-pop")) this.closeBookMenu();
      document.removeEventListener("click", onDoc, true);
    };
    window.setTimeout(() => document.addEventListener("click", onDoc, true), 0);
  }

  async openDeleteBook(book: Book): Promise<void> {
    const el = h("div", "sb-modal-overlay");
    const box = h("div", "sb-modal sb-modal-wide");
    box.appendChild(h("h3", null, "删除《" + book.title + "》？"));
    const body = h("div", "sb-del-body");
    body.appendChild(h("p", "sb-session-meta", "正在统计这本书的关联数据…"));
    box.appendChild(body);
    const row = h("div", "sb-modal-row");
    const cancel = h("button", "sb-btn-ghost", "取消") as HTMLButtonElement;
    cancel.onclick = () => el.remove();
    row.appendChild(cancel);
    box.appendChild(row);
    el.appendChild(box);
    el.onclick = (e) => { if (e.target === el) el.remove(); };
    document.body.appendChild(el);

    let impact;
    try {
      const collected = await collectDeleteImpact(this.app, book.id);
      if (!collected) throw new Error("找不到这本书");
      impact = collected.impact;
    } catch (e) {
      body.replaceChildren();
      body.appendChild(h("p", "sb-confirm-err", "❌ 无法统计关联数据：" + (e as Error).message));
      return;
    }
    body.replaceChildren();
    const warn = h("p", "sb-del-warn");
    setSafeHtml(warn, "此操作会<b>永久删除</b>这本书及其产生的全部专属数据——章节与知识点、从本书提取的技能、来自本书的顾问与讨论、随记及阅读标注。此操作不可撤销。");
    body.appendChild(warn);
    const cellsData: Array<[string, number]> = [
      ["章节", impact.chapters], ["知识点", impact.points], ["技能", impact.skills.length],
      ["思想顾问", impact.people.length + impact.peopleUnlink.length], ["讨论 / 分析", impact.sessions.length],
      ["随记", impact.learningNotes], ["阅读标注", impact.readingMarks],
    ];
    const grid = h("div", "sb-del-grid");
    cellsData.forEach(([label, n]) => {
      const cell = h("div", "sb-del-cell" + (n ? "" : " zero"));
      cell.appendChild(h("b", null, String(n)));
      cell.appendChild(h("span", null, label));
      grid.appendChild(cell);
    });
    body.appendChild(grid);
    const details = h("details", "sb-del-details");
    details.appendChild(h("summary", null, "查看详细删除范围"));
    const list = h("div", "sb-del-detail-list");
    if (impact.skills.length) {
      list.appendChild(h("b", null, "将删除的技能"));
      impact.skills.forEach((s) => list.appendChild(h("small", null, "· " + (s.name || s.id))));
    }
    if (impact.people.length) {
      list.appendChild(h("b", null, "将移除的顾问（本书是唯一来源）"));
      impact.people.forEach((p) => list.appendChild(h("small", null, "· " + (p.name || p.key))));
    }
    if (impact.peopleUnlink.length) {
      list.appendChild(h("b", null, "仅解绑本书来源的顾问"));
      impact.peopleUnlink.forEach((p) => list.appendChild(h("small", null, "· " + p.name + "（仍保留 " + p.remain + " 部其他著作）")));
    }
    if (impact.sessions.length) {
      list.appendChild(h("b", null, "将删除的讨论记录"));
      impact.sessions.forEach((s) => list.appendChild(h("small", null, "· " + (s.q || s.id))));
    }
    if (impact.reviewCards) list.appendChild(h("small", null, "· 清理本书 " + impact.reviewCards + " 条旧版复习记录；旧积分余额保留"));
    if (impact.learningNotes) list.appendChild(h("small", null, "· 移除本书的随记 " + impact.learningNotes + " 条"));
    if (impact.readingMarks) list.appendChild(h("small", null, "· 移除本书的阅读进度、高亮与批注 " + impact.readingMarks + " 条"));
    list.appendChild(h("b", null, "备份与同步"));
    list.appendChild(h("small", null, "· 删除前会自动备份到 vault 内 .backups 文件夹，可手动回滚"));
    list.appendChild(h("small", null, "· 网页端共用同一份数据，会同步清理"));
    details.appendChild(list);
    body.appendChild(details);

    const total = impact.points + impact.skills.length + impact.sessions.length + impact.reviewCards + impact.learningNotes + impact.readingMarks;
    let typeInput: HTMLInputElement | null = null;
    if (total >= 60) {
      const enter = h("div", "sb-del-enter");
      enter.appendChild(h("p", null, "这本书关联的数据较多（共 " + total + " 项），请输入书名确认："));
      const inputWrap = h("div", "sb-del-input-wrap");
      typeInput = h("input") as HTMLInputElement;
      typeInput.placeholder = book.title;
      inputWrap.appendChild(typeInput);

      const quickFill = h("button", "sb-del-quick-btn", "填入书名") as HTMLButtonElement;
      quickFill.type = "button";
      quickFill.title = `点击一键填入《${book.title}》`;
      quickFill.onclick = (e) => {
        e.preventDefault();
        if (typeInput) {
          typeInput.value = book.title;
          confirmBtn.disabled = false;
          typeInput.focus();
        }
      };
      inputWrap.appendChild(quickFill);
      enter.appendChild(inputWrap);
      body.appendChild(enter);
    }
    body.appendChild(h("p", "sb-del-note", "删除完成后，书架、知识图谱、能力训练与智囊团会同步刷新。"));

    const confirmBtn = h("button", "sb-btn-primary sb-del-danger", "永久删除") as HTMLButtonElement;
    confirmBtn.disabled = !!typeInput;
    if (typeInput) {
      const ti = typeInput;
      ti.addEventListener("input", () => { confirmBtn.disabled = ti.value.trim() !== book.title; });
    }
    confirmBtn.onclick = async () => {
      confirmBtn.disabled = true;
      cancel.disabled = true;
      confirmBtn.textContent = "正在清理…";
      try {
        // 0) 清理内存中的活跃拆解任务与暂存状态
        if (this.plugin?.activeDissectWidget && (
          this.plugin.activeDissectWidget.bookTitle === book.title ||
          this.plugin.activeDissectWidget.sourceId === book.source?.id
        )) {
          try { this.plugin.activeDissectWidget.close(); } catch {}
          this.plugin.activeDissectWidget = null;
        }
        this.pendingDissections = (this.pendingDissections || []).filter(
          (p) => p.title !== book.title && p.sourceId !== book.source?.id
        );

        const s = await deleteBookData(this.app, book.id);
        if (!s) throw new Error("找不到这本书");
        body.replaceChildren();
        const done = h("div", "sb-del-done");
        setSafeHtml(done, '<p class="ok">✓ 《' + esc(book.title) + '》已删除，关联内容已完全清理。</p>'
          + "<p>技能 " + s.removedSkills.length + " 个 · 顾问 " + s.removedPeople.length + " 个 · 讨论 " + s.removedSessions + " 条 · 随记 " + s.removedLearningNotes + " 条 · 阅读标注 " + (s.removedReadingMarks || 0) + " 条 · 专属章节与知识点文件已彻底移除。</p>"
          + (s.backup ? "<p>删除前已备份到 <code>" + esc(s.backup) + "</code>（vault 内），如需回滚可取回。</p>" : ""));
        body.appendChild(done);
        row.replaceChildren();
        const closeBtn = h("button", "sb-btn-primary", "完成") as HTMLButtonElement;
        closeBtn.onclick = () => el.remove();
        row.appendChild(closeBtn);
        if (this.mode === "book" && this.currentBookId === book.id) this.mode = "shelf";
        this.toast("《" + s.title + "》已彻底删除");
        // 乐观更新：立即从本地状态移除，确保书架马上消失（不依赖回读时序）
        this.books = this.books.filter((b) => b.id !== book.id);
        this.skills = this.skills.filter((sk) => !(sk.src && (sk.src.bookId === book.id || sk.src.book === book.title)));
        this.peopleExtra = this.peopleExtra
          .map((p) => {
            const bk = p.bookKeys || [];
            if (!bk.includes(book.id)) return p;
            const remain = bk.filter((x) => x !== book.id);
            if (!remain.length) return null;
            return { ...p, bookKeys: remain };
          })
          .filter((p): p is PersonExtra => p !== null);
        this.sessions = this.sessions.filter((se) => !(se.bookIds || []).includes(book.id));
        this.pendingDissections = (this.pendingDissections || []).filter(
          (p) => p.title !== book.title && p.sourceId !== book.source?.id
        );
        this.render();
        await this.refresh();
      } catch (e) {
        confirmBtn.textContent = "永久删除";
        confirmBtn.disabled = false;
        cancel.disabled = false;
        body.appendChild(h("p", "sb-confirm-err", "❌ 删除失败：" + (e as Error).message + "（可以重试；已执行的部分不会重复生效）"));
      }
    };
    row.appendChild(confirmBtn);
  }

  private async saveThinkerSession(session: SessionRecord): Promise<void> {
    const updated = [session, ...this.sessions.filter((item) => item.id !== session.id)];
    this.thinkerSessionWriteUntil = Date.now() + 800;
    await saveSessions(this.app, updated);
    this.thinkerSessionWriteUntil = Date.now() + 800;
    this.sessions = updated;
    if (session.kind === "thinker") {
      const msgs = Array.isArray((session as any).messages) ? (session as any).messages : [];
      const latestReply = [...msgs].reverse().find((m: any) => m.role === "advisor" || m.role === "summary");
      const title = session.q || msgs.find((m: any) => m.role === "user")?.text || "智囊团对话";
      const preview = String(latestReply?.text || session.content || "").replace(/\[(?:S|W)\d+\]/g, "").trim().slice(0, 200);
      saveChatMemory({
        id: "mem_" + session.id,
        kind: "roundtable",
        title,
        preview,
        advisors: session.people || [],
        sessionId: session.id,
      });
    }
  }

  private async deleteThinkerSession(id: string): Promise<void> {
    const updated = this.sessions.filter((item) => item.id !== id);
    this.thinkerSessionWriteUntil = Date.now() + 800;
    await saveSessions(this.app, updated);
    this.sessions = updated;
    if (this.thinkerSessionId === id) {
      this.thinkerSessionId = "";
      try { localStorage.removeItem("sb-thinker-active"); } catch {}
    }
    deleteChatMemory("mem_" + id);
    const extra = loadChatMemories().filter((m) => m.sessionId === id);
    extra.forEach((m) => deleteChatMemory(m.id));
  }

  private async saveThinkerAvatar(id: string, data: string | null): Promise<void> {
    this.avatars = await saveAvatar(this.app, id, data);
  }

  openDeletePersonModal(person: { id: string; name: string }): void {
    const el = h("div", "sb-modal-overlay");
    const box = h("div", "sb-modal");
    box.appendChild(h("h3", null, `删除顾问「${person.name}」？`));
    const body = h("div", "sb-del-body");
    body.appendChild(h("p", "sb-session-meta", `确定要删除思想顾问「${person.name}」吗？删除后该顾问将不再出现在席位列表中。`));
    box.appendChild(body);
    const row = h("div", "sb-modal-row");
    const cancel = h("button", "sb-btn-ghost", "取消") as HTMLButtonElement;
    cancel.onclick = () => el.remove();
    row.appendChild(cancel);
    const delBtn = h("button", "sb-btn-primary sb-btn-danger", "删除") as HTMLButtonElement;
    delBtn.onclick = async () => {
      delBtn.disabled = true;
      cancel.disabled = true;
      try {
        await this.deletePerson(person.id);
        el.remove();
        this.toast(`已删除顾问「${person.name}」`);
      } catch (e) {
        delBtn.disabled = false;
        cancel.disabled = false;
        this.toast("删除失败：" + (e as Error).message);
      }
    };
    row.appendChild(delBtn);
    box.appendChild(row);
    el.appendChild(box);
    el.onclick = (e) => { if (e.target === el) el.remove(); };
    document.body.appendChild(el);
  }

  async deletePerson(id: string): Promise<void> {
    const person = this.peopleRoster().find((p) => p.id === id);
    const name = person?.name;

    this.picked.delete(id);

    let people = await loadPeople(this.app);
    people = people.filter((p) => {
      if (p.key === id) return false;
      if (name && (p.name === name || p.mapsTo === name)) return false;
      return true;
    });

    people.push({
      key: id,
      name,
      deleted: true,
      createdAt: new Date().toISOString(),
    });

    await savePeople(this.app, people);
    this.peopleExtra = people;

    if (this.avatars[id]) {
      delete this.avatars[id];
      try {
        await saveAvatar(this.app, id, null);
      } catch (e) {
        console.warn("清理顾问头像缓存失败", e);
      }
    }

    this.render();
  }

  openDeleteSkillModal(skill: Skill): void {
    const el = h("div", "sb-modal-overlay");
    const box = h("div", "sb-modal");
    box.appendChild(h("h3", null, `删除方法「${skill.name}」？`));
    const body = h("div", "sb-del-body");
    body.appendChild(h("p", "sb-session-meta", `确定要删除技能「${skill.name}」吗？删除后该方法将从技能库中移除。`));
    box.appendChild(body);
    const row = h("div", "sb-modal-row");
    const cancel = h("button", "sb-btn-ghost", "取消") as HTMLButtonElement;
    cancel.onclick = () => el.remove();
    row.appendChild(cancel);
    const delBtn = h("button", "sb-btn-primary sb-btn-danger", "删除") as HTMLButtonElement;
    delBtn.onclick = async () => {
      delBtn.disabled = true;
      cancel.disabled = true;
      try {
        await this.deleteSkill(skill);
        el.remove();
        this.toast(`已删除技能「${skill.name}」`);
      } catch (e) {
        delBtn.disabled = false;
        cancel.disabled = false;
        this.toast("删除失败：" + (e as Error).message);
      }
    };
    row.appendChild(delBtn);
    box.appendChild(row);
    el.appendChild(box);
    el.onclick = (e) => { if (e.target === el) el.remove(); };
    document.body.appendChild(el);
  }

  async deleteSkill(skill: Skill): Promise<void> {
    this.skills = this.skills.filter((s) => s.id !== skill.id && s.name !== skill.name);
    await saveSkills(this.app, this.skills);

    let booksChanged = false;
    for (const b of this.books) {
      if (b.methods && b.methods.length) {
        const before = b.methods.length;
        b.methods = b.methods.filter((m) => m.name !== skill.name);
        if (b.methods.length !== before) booksChanged = true;
      }
    }
    if (booksChanged) {
      await saveBooks(this.app, this.books);
    }

    if (this.mode === "skill" && this.currentSkillId === skill.id) {
      this.mode = "skills";
    }

    this.render();
  }

  renderRoundtable(root: HTMLElement): void {
    const ui = (globalThis as any).ZhikuThinker;
    ui.render(root, {
      roster: () => this.peopleRoster(),
      samples: ASK_SAMPLES,
      adaptiveSamples: true,
      allowWeb: true,
      webEnabled: () => this.thinkerWebEnabled,
      setWebEnabled: (enabled: boolean) => { this.thinkerWebEnabled = enabled; localStorage.setItem("sb-thinker-web-enabled", String(enabled)); },
      searchWeb: (question: string) => searchWeb(this.plugin.settings, question),
      avatar: (id: string) => this.avatars[id],
      saveAvatar: (id: string, data: string | null) => this.saveThinkerAvatar(id, data),
      deletePerson: (id: string) => this.deletePerson(id),
      confirmDeletePerson: (person: PersonRow) => this.openDeletePersonModal(person),
      picked: () => this.picked,
      setPicked: (ids: string[]) => { this.picked = new Set(ids); },
      mode: () => this.roundTab,
      setMode: (value: "consult" | "meeting") => { this.roundTab = value; localStorage.setItem("sb-round-tab", value); },
      question: () => this.roundQuestion,
      setQuestion: (value: string) => { this.roundQuestion = value; },
      sessions: () => this.sessions,
      saveSession: (session: SessionRecord) => this.saveThinkerSession(session),
      deleteSession: (id: string) => this.deleteThinkerSession(id),
      activeId: () => this.thinkerSessionId,
      setActive: (id: string) => { this.thinkerSessionId = id; localStorage.setItem("sb-thinker-active", id); },
      callAI: async (system: string, user: string, maxTokens: number) => {
        let finalUser = user;
        if (NOTES_LIBRARY_ENABLED && localStorage.getItem("sb-vault-notes-enabled") !== "false") {
          try {
            const vHits = await searchVaultNotesForQuestion(this.app, this.plugin.settings, this.roundQuestion || user.slice(0, 260), 3);
            const vCtx = formatVaultNotesContext(vHits);
            if (vCtx) finalUser += vCtx;
          } catch (_) {}
        }
        return this.callAI(system, finalUser, maxTokens);
      },
      callAIStream: async (system: string, user: string, maxTokens: number, onDelta: (full: string) => void, signal?: AbortSignal) => {
        let finalUser = user;
        if (NOTES_LIBRARY_ENABLED && localStorage.getItem("sb-vault-notes-enabled") !== "false") {
          try {
            const vHits = await searchVaultNotesForQuestion(this.app, this.plugin.settings, this.roundQuestion || user.slice(0, 260), 3);
            const vCtx = formatVaultNotesContext(vHits);
            if (vCtx) finalUser += vCtx;
          } catch (_) {}
        }
        return chatCompletionStream(
          this.plugin.settings,
          [{ role: "system", content: system }, { role: "user", content: finalUser }],
          onDelta,
          { maxTokens, signal }
        );
      },
      render: () => this.render(),
      toast: (message: string) => this.toast(message),
      mdToHtml,
      openLegacy: (session: SessionRecord) => this.openSessionView(session),
    });
  }

  showWeeklyReport(): void {
    const w = weekStats();
    const streak = computeStreak();
    const el = h("div", "sb-modal-overlay");
    const box = h("div", "sb-modal sb-modal-wide");
    const head = h("div", "sb-report-head");
    head.appendChild(h("h3", null, "本周成长报告"));
    head.appendChild(h("p", null, weekSummary(w)));
    box.appendChild(head);
    const grid = h("div", "sb-report-grid");
    const cells: Array<[string, string]> = [
      [`${streak}`, "连续学习（天）"],
      [`${w.skill}`, "召唤书灵"],
      [`${w.books}`, "拆新书"],
    ];
    cells.forEach(([num, label]) => {
      const c = h("div", "sb-report-cell");
      c.appendChild(h("b", null, num));
      c.appendChild(h("span", null, label));
      grid.appendChild(c);
    });
    box.appendChild(grid);
    const row = h("div", "sb-modal-row");
    const close = h("button", "sb-btn-primary", "继续学习");
    close.onclick = () => el.remove();
    row.appendChild(close);
    box.appendChild(row);
    el.appendChild(box);
    el.onclick = (e) => {
      if (e.target === el) el.remove();
    };
    document.body.appendChild(el);
  }

  /* ==================== ⌘K 全局搜索 ==================== */
  private searchIndex() {
    const items: Array<{ group: string; ico: string; title: string; sub: string; kw: string; go: () => void }> = [];
    this.books.forEach((b) => {
      items.push({
        group: "书籍",
        ico: "书",
        title: b.title,
        sub: `${b.author} · ${b.chapters.length} 章 · ${countPoints(b)} 知识点`,
        kw: `${b.title} ${b.author}`,
        go: () => {
          this.mode = "book";
          this.currentBookId = b.id;
          this.chapterIndex = 0;
          this.detailTab = this.hasBookText(b.id) ? "read" : "overview";
          this.render();
        },
      });
      b.chapters.forEach((c, ci) => {
        items.push({
          group: "章节",
          ico: "章",
          title: c.t,
          sub: `《${b.title}》第 ${ci + 1} 章`,
          kw: `${c.t} ${b.title}`,
          go: () => {
            this.mode = "book";
            this.currentBookId = b.id;
            this.chapterIndex = ci;
            this.detailTab = "chapters";
            this.render();
          },
        });
        (c.pts || []).forEach((p) => {
          items.push({
            group: "知识点",
            ico: "知",
            title: p.k,
            sub: p.d,
            kw: `${p.k} ${p.d} ${b.title}`,
            go: () => {
              this.mode = "book";
              this.currentBookId = b.id;
              this.chapterIndex = ci;
              this.detailTab = "chapters";
              this.render();
            },
          });
        });
      });
    });
    this.skills.forEach((sk) => {
      items.push({
        group: "技能",
        ico: "技",
        title: sk.name,
        sub: sk.desc,
        kw: `${sk.name} ${sk.desc} ${sk.from}`,
        go: () => {
          this.mode = "skill";
          this.currentSkillId = sk.id;
          this.render();
        },
      });
    });
    return items;
  }

  openSearch(): void {
    if (this.mode !== "home") return;
    const INDEX = this.searchIndex();
    const ov = h("div", "sb-search-ov");
    const box = h("div", "sb-search-box");
    const head = h("div", "sb-search-head");
    head.title = "按住标题栏可拖动搜索窗口";
    head.appendChild(h("strong", "", "搜索智库"));
    head.appendChild(h("span", "", "书籍、章节、知识与方法，都在这里"));
    const close = h("button", "sb-search-close", "×") as HTMLButtonElement;
    close.type = "button";
    close.setAttribute("aria-label", "关闭搜索");
    close.onclick = () => ov.remove();
    head.appendChild(close);
    const input = document.createElement("input");
    input.className = "sb-search-in";
    input.placeholder = "搜索书籍、章节、知识点、技能…";
    const res = h("div", "sb-search-res");
    const foot = h("div", "sb-search-foot");
    setSafeHtml(foot, "<span><kbd>Esc</kbd> 关闭</span><span><kbd>Enter</kbd> 打开选中结果</span>");
    box.appendChild(head);
    box.appendChild(input);
    box.appendChild(res);
    box.appendChild(foot);
    ov.appendChild(box);
    document.body.appendChild(ov);
    setTimeout(() => input.focus(), 40);

    let drag: { id: number; x: number; y: number; left: number; top: number; moved: boolean } | null = null;
    head.onpointerdown = (e) => {
      if (e.button !== 0 || (e.target as HTMLElement).closest("button")) return;
      const rect = box.getBoundingClientRect();
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, left: rect.left, top: rect.top, moved: false };
      head.setPointerCapture(e.pointerId);
    };
    head.onpointermove = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 4) return;
      if (!drag.moved) {
        drag.moved = true;
        box.classList.add("is-dragging");
        applyCssProps(box, { "position": "fixed" });
        applyCssProps(box, { "margin": "0" });
      }
      box.style.left = Math.max(8, Math.min(window.innerWidth - box.offsetWidth - 8, drag.left + dx)) + "px";
      box.style.top = Math.max(8, Math.min(window.innerHeight - box.offsetHeight - 8, drag.top + dy)) + "px";
    };
    const finishDrag = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      if (head.hasPointerCapture(e.pointerId)) head.releasePointerCapture(e.pointerId);
      drag = null;
      box.classList.remove("is-dragging");
    };
    head.onpointerup = finishDrag;
    head.onpointercancel = finishDrag;

    let sel = 0;
    let current: typeof INDEX = [];

    const render = (items: typeof INDEX, query: string) => {
      res.replaceChildren();
      sel = 0;
      if (!items.length) {
        res.appendChild(h("div", "sb-sr-empty", `没有找到与「${query}」相关的结果`));
        return;
      }
      let lastGroup: string | null = null;
      items.forEach((it, i) => {
        if (it.group !== lastGroup) {
          res.appendChild(h("div", "sb-sr-group", it.group));
          lastGroup = it.group;
        }
        const item = h("div", "sb-sr-item" + (i === 0 ? " sel" : ""));
        item.appendChild(h("span", "sr-ico", it.ico));
        const main = h("div", "sr-main");
        main.appendChild(h("div", "sr-title", it.title));
        if (it.sub) main.appendChild(h("div", "sr-sub", it.sub));
        item.appendChild(main);
        item.onclick = () => {
          ov.remove();
          it.go();
        };
        res.appendChild(item);
      });
    };

    const drawList = (q: string) => {
      const query = q.trim().toLowerCase();
      if (!query) {
        current = INDEX.filter((i) => i.group === "书籍").slice(0, 5);
        render(current, "");
        return;
      }
      const scored: Array<{ it: typeof INDEX[number]; s: number }> = [];
      for (const it of INDEX) {
        const kw = it.kw.toLowerCase();
        const idx = kw.indexOf(query);
        if (idx === -1) continue;
        scored.push({ it, s: (it.title.toLowerCase().startsWith(query) ? -100 : 0) + idx });
      }
      scored.sort((a, b) => a.s - b.s);
      current = scored.slice(0, 12).map((x) => x.it);
      render(current, query);
    };

    drawList("");
    input.oninput = () => drawList(input.value);
    input.onkeydown = (e) => {
      if (e.key === "Escape") {
        ov.remove();
        return;
      }
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        if (!current.length) return;
        sel = (sel + (e.key === "ArrowDown" ? 1 : current.length - 1)) % current.length;
        [...res.querySelectorAll(".sb-sr-item")].forEach((el2, i) => el2.classList.toggle("sel", i === sel));
        return;
      }
      if (e.key === "Enter" && !e.isComposing && e.keyCode !== 229 && current.length) {
        e.preventDefault();
        ov.remove();
        current[Math.min(sel, current.length - 1)].go();
      }
    };
    ov.onclick = (e) => {
      if (e.target === ov) ov.remove();
    };
  }
}
