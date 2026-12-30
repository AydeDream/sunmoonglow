import { applyCssProps, setSafeHtml } from "../../../../src/utils/safe-dom";
import type { Chapter } from "./types";

export interface BookDirectoryMetrics {
  maxTitleLen: number;
  hasOnlyChapterNumbers: boolean;
  dynamicDirWidth: string;
  allShortTitles: boolean;
}

const CHAPTER_NUMBER_RE = /^(第[0-9一二三四五六七八九十百]+[章回节卷部]?|Chapter\s*\d+|\d+)$/i;

/**
 * 统一计算整本书目录的自适应列宽与整本居中对齐策略：
 * - 整本均为短标题（≤7字或纯章节号）时整本居中；
 * - 只要存在长标题，整本统一靠左，杜绝混排。
 */
export function computeBookDirectoryMetrics(chapters: Array<Pick<Chapter, "t">>): BookDirectoryMetrics {
  const titles = chapters.map((c) => (c.t || "").trim());
  const maxTitleLen = Math.max(0, ...titles.map((t) => t.length));
  const hasOnlyChapterNumbers = titles.length > 0 && titles.every((t) => CHAPTER_NUMBER_RE.test(t));
  const dynamicDirWidth = hasOnlyChapterNumbers || maxTitleLen <= 5 ? "152px" : (maxTitleLen <= 9 ? "185px" : "238px");
  const allShortTitles = hasOnlyChapterNumbers || (maxTitleLen > 0 && maxTitleLen <= 7);
  return { maxTitleLen, hasOnlyChapterNumbers, dynamicDirWidth, allShortTitles };
}

export interface BuildBookDirectoryOptions {
  chapters: Chapter[];
  activeIndex: number;
  hidden: boolean;
  ariaLabel: string;
  summaryId?: string;
  onFold: () => void;
  onSelect: (index: number, listEl: HTMLElement) => void;
}

/**
 * 构造「阅读原著」与「重点知识」完全共用的书籍章节目录 DOM，保证像素级一致。
 */
export function buildBookDirectory(opts: BuildBookDirectoryOptions): {
  directory: HTMLDetailsElement;
  chapterList: HTMLElement;
  metrics: BookDirectoryMetrics;
} {
  const metrics = computeBookDirectoryMetrics(opts.chapters);
  const directory = document.createElement("details");
  directory.className = "sb-book-directory";
  if (opts.hidden) applyCssProps(directory, { "display": "none" });
  directory.open = true;

  const summary = document.createElement("summary");
  if (opts.summaryId) summary.id = opts.summaryId;
  const titleSpan = document.createElement("span");
  titleSpan.className = "sb-dir-title-text";
  titleSpan.textContent = "目录";
  summary.appendChild(titleSpan);

  const foldIcon = document.createElement("span");
  foldIcon.className = "sb-dir-fold";
  setSafeHtml(foldIcon, '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16M16 9l-3 3 3 3"/></svg>');
  summary.appendChild(foldIcon);
  summary.setAttribute("aria-label", "收起目录");
  summary.title = "点击收起目录";
  summary.onclick = (event) => {
    event.preventDefault();
    opts.onFold();
  };
  directory.appendChild(summary);

  const chapterList = document.createElement("nav");
  chapterList.className = "sb-book-chapter-list" + (metrics.hasOnlyChapterNumbers ? " is-numbered-only" : "");
  chapterList.setAttribute("aria-label", opts.ariaLabel);

  opts.chapters.forEach((chapter, i) => {
    const item = document.createElement("button");
    item.type = "button";
    item.className = (i === opts.activeIndex ? "active" : "") + (metrics.allShortTitles ? " is-short-title" : "");
    item.textContent = chapter.t;
    item.dataset.chapter = String(i);
    if (i === opts.activeIndex) item.setAttribute("aria-current", "page");
    item.onclick = () => opts.onSelect(i, chapterList);
    chapterList.appendChild(item);
  });

  directory.appendChild(chapterList);
  if (opts.hidden) {
    directory.inert = true;
    directory.setAttribute("aria-hidden", "true");
  }
  return { directory, chapterList, metrics };
}
