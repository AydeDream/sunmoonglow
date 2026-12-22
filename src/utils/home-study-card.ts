/**
 * 日月同辉 (SunMoonGlow) - 工作台首页「智慧书房 · 掌上书架」卡片模块
 *
 * 位于首页右侧栏「专注神龛」下方，与左侧「心流足迹」热点图视觉呼应。
 * 严格遵循 UI_COMPONENTS.md 与 DESIGN-CONTRACT.md：
 *   - .glow-card (data-variant="page" data-hover="none")
 *   - glowTag / .glow-tag
 *   - glowButton / .gradient-glow-btn
 *   - 全部底色走三皮肤 CSS 变量，严禁硬编码浅色底
 */

import type { App } from 'obsidian';
import type { Book } from '../../modules/zhiku/obsidian-plugin/src/types';
import { DATA_DIR, loadBooks, loadPeople, loadReading, loadSkills, loadStudy } from '../../modules/zhiku/obsidian-plugin/src/store';
import { listUserVaultNotes } from '../../modules/zhiku/obsidian-plugin/src/vaultNotes';
import { computeStreak, weekStats } from '../../modules/zhiku/obsidian-plugin/src/activity';
import { DEFAULT_HOW_TO_READ_COVER_DATA_URI } from '../../modules/zhiku/obsidian-plugin/src/default-book-cover';
import { NOTES_LIBRARY_ENABLED } from '../edition';
import { esc, glowButton, renderGlowFilterBar } from '../ui-components';

export type HomeStudyTab = 'shelf' | 'recent' | 'notes';

const RECENT_READS_KEY = 'sb-recent-reads';
const LAST_READ_KEY = 'sb-last-read';

const PRESET_COVER_FILES: Array<[string, string]> = [
  ['如何阅读一本书', 'how-to-read-a-book.jpg'],
];

export interface RecentReadRecord {
  bid: string;
  ch: number;
  ts: number;
}

export interface HomeStudyBookItem {
  id: string;
  title: string;
  author: string;
  category: string;
  color: string;
  coverSrc: string;
  totalChapters: number;
  pointCount: number;
  currentChapterIndex: number; // -1 表示尚未翻阅
  currentChapterTitle: string;
  currentChapterSnippet: string;
  progressPct: number;
  lastReadTs: number;
  markCount: number;
}

export interface HomeStudyExcerptItem {
  id: string;
  bookId: string;
  bookTitle: string;
  chapterIndex: number;
  chapterTitle: string;
  quote: string;
  note: string;
  origin: 'read' | 'learning';
  ts: number;
}

export interface StudyQuoteCandidate {
  text: string;
  bookId: string;
  bookTitle: string;
  chapterIndex: number;
}

export interface HomeStudySnapshot {
  loaded: boolean;
  totalBooks: number;
  readBooksCount: number;
  totalPoints: number;
  advisorCount: number;
  vaultNotesCount: number;
  skillsCount: number;
  totalMarks: number;
  weekActiveDays: number;
  streakDays: number;
  featuredBook: HomeStudyBookItem | null;
  featuredIsRecent: boolean;
  recentBooks: HomeStudyBookItem[];
  shelfBooks: HomeStudyBookItem[];
  recentExcerpts: HomeStudyExcerptItem[];
  bookQuotes: StudyQuoteCandidate[];
  excerptQuotes: StudyQuoteCandidate[];
}

export function createEmptyStudySnapshot(): HomeStudySnapshot {
  return {
    loaded: false,
    totalBooks: 0,
    readBooksCount: 0,
    totalPoints: 0,
    advisorCount: 8,
    vaultNotesCount: 0,
    skillsCount: 0,
    totalMarks: 0,
    weekActiveDays: 0,
    streakDays: 0,
    featuredBook: null,
    featuredIsRecent: false,
    recentBooks: [],
    shelfBooks: [],
    recentExcerpts: [],
    bookQuotes: [],
    excerptQuotes: [],
  };
}

function safeReadRecentRecords(): RecentReadRecord[] {
  const out: RecentReadRecord[] = [];
  try {
    const rawList = JSON.parse(localStorage.getItem(RECENT_READS_KEY) || '[]');
    if (Array.isArray(rawList)) {
      for (const item of rawList) {
        if (item && typeof item.bid === 'string' && item.bid) {
          out.push({
            bid: item.bid,
            ch: typeof item.ch === 'number' && item.ch >= 0 ? item.ch : 0,
            ts: typeof item.ts === 'number' && item.ts > 0 ? item.ts : 0,
          });
        }
      }
    }
  } catch (_) {}
  try {
    const last = JSON.parse(localStorage.getItem(LAST_READ_KEY) || 'null');
    if (last && typeof last.bid === 'string' && last.bid) {
      const existing = out.find((r) => r.bid === last.bid);
      const ch = typeof last.ch === 'number' && last.ch >= 0 ? last.ch : 0;
      const ts = typeof last.ts === 'number' && last.ts > 0 ? last.ts : Date.now();
      if (!existing) {
        out.unshift({ bid: last.bid, ch, ts });
      } else if (ts >= existing.ts) {
        existing.ch = ch;
        existing.ts = ts;
      }
    }
  } catch (_) {}
  return out;
}

async function resolveBookCoverSrc(app: App | undefined, pluginId: string, book: Book): Promise<string> {
  // 1. 优先读取导入/自定义保存的原书封面
  if (book.coverUrl) {
    if (book.coverUrl.startsWith('http') || book.coverUrl.startsWith('data:')) {
      return book.coverUrl;
    }
    if (app?.vault?.adapter) {
      try {
        if (await app.vault.adapter.exists(book.coverUrl)) {
          return app.vault.adapter.getResourcePath(book.coverUrl);
        }
      } catch (_) {}
    }
  }
  if (app?.vault?.adapter) {
    const candidates: string[] = [];
    if (book.source?.id) {
      const prefix = `b${String(book.source.id).slice(0, 16)}`;
      for (const ext of ['jpg', 'png', 'webp']) candidates.push(`${DATA_DIR}/covers/${prefix}.${ext}`);
    }
    for (const ext of ['jpg', 'png', 'webp']) candidates.push(`${DATA_DIR}/covers/${book.id}.${ext}`);
    for (const customPath of candidates) {
      try {
        if (await app.vault.adapter.exists(customPath)) {
          return app.vault.adapter.getResourcePath(customPath);
        }
      } catch (_) {}
    }
  }
  // 2. 仅开箱默认示例书兜底使用内置封面
  const cleanTitle = (book.title || '').replace(/[\s，,：:·《》]/g, '');
  const preset = PRESET_COVER_FILES.find(([name]) => cleanTitle.startsWith(name))?.[1];
  if (preset === 'how-to-read-a-book.jpg') {
    return DEFAULT_HOW_TO_READ_COVER_DATA_URI;
  }
  if (preset && app?.vault?.adapter && pluginId) {
    const path = `${app.vault.configDir}/plugins/${pluginId}/assets/covers/${preset}`;
    try {
      if (await app.vault.adapter.exists(path)) {
        return app.vault.adapter.getResourcePath(path);
      }
    } catch (_) {}
  }
  return '';
}

function formatRelativeReadTime(ts: number): string {
  if (!ts || ts <= 0) return '';
  const diff = Date.now() - ts;
  if (diff < 60_000) return '刚刚';
  const mins = Math.floor(diff / 60_000);
  if (mins < 60) return `${mins} 分钟前`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} 小时前`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return '昨天';
  if (days < 7) return `${days} 天前`;
  const dt = new Date(ts);
  return `${dt.getMonth() + 1}/${dt.getDate()}`;
}

export async function loadHomeStudySnapshot(app?: App, pluginId = '', zhikuSettings?: any): Promise<HomeStudySnapshot> {
  if (!app) {
    return { ...createEmptyStudySnapshot(), loaded: true };
  }

  let books: Book[] = [];
  let rawReading: any = null;
  let rawStudy: any = null;
  let extraPeople: any[] = [];
  let skillsCount = 0;
  try {
    const [b, r, s, p, sk] = await Promise.all([
      loadBooks(app).catch(() => [] as Book[]),
      loadReading(app).catch(() => null),
      loadStudy(app).catch(() => null),
      loadPeople(app).catch(() => [] as any[]),
      NOTES_LIBRARY_ENABLED ? Promise.resolve([]) : loadSkills(app).catch(() => [] as any[]),
    ]);
    books = Array.isArray(b) ? b : [];
    rawReading = r;
    rawStudy = s;
    extraPeople = Array.isArray(p) ? p : [];
    skillsCount = Array.isArray(sk) ? sk.length : 0;
  } catch (_) {
    books = [];
  }
  const advisorCount = 8 + extraPeople.filter((p) => p && !p.deleted && !p.mapsTo && p.name).length;
  let vaultNotesCount = 0;
  if (NOTES_LIBRARY_ENABLED) {
    try {
      vaultNotesCount = listUserVaultNotes(app, zhikuSettings).length;
    } catch (_) {
      vaultNotesCount = 0;
    }
  }

  const progressMap: Record<string, { ci?: number; pos?: number; ts?: number }> =
    rawReading && typeof rawReading === 'object' && rawReading.progress && typeof rawReading.progress === 'object'
      ? rawReading.progress
      : {};
  const readingMarks: any[] = Array.isArray(rawReading?.marks) ? rawReading.marks : [];
  const studyMarks: any[] = Array.isArray(rawStudy?.marks) ? rawStudy.marks : [];
  const allMarksRaw = [
    ...readingMarks.map((m) => ({ ...m, _origin: m?.origin === 'learning' ? 'learning' : 'read' })),
    ...studyMarks.map((m) => ({ ...m, _origin: 'learning' })),
  ];

  // 去重（按 id）
  const markById = new Map<string, any>();
  for (const m of allMarksRaw) {
    if (!m || !m.bookId) continue;
    const key = String(m.id || `${m.bookId}_${m.ci}_${m.quote || ''}`);
    if (!markById.has(key)) markById.set(key, m);
  }
  const uniqueMarks = Array.from(markById.values());

  const markCountByBook = new Map<string, number>();
  const latestMarkTsByBook = new Map<string, number>();
  for (const m of uniqueMarks) {
    const bid = String(m.bookId);
    markCountByBook.set(bid, (markCountByBook.get(bid) || 0) + 1);
    const ts = Number(m.ts || m.noteTs || m.excerptTs || 0);
    if (ts > (latestMarkTsByBook.get(bid) || 0)) {
      latestMarkTsByBook.set(bid, ts);
    }
  }

  const recentRecords = safeReadRecentRecords();
  const recentByBid = new Map<string, RecentReadRecord>();
  for (const rec of recentRecords) {
    const prev = recentByBid.get(rec.bid);
    if (!prev || rec.ts > prev.ts) recentByBid.set(rec.bid, rec);
  }

  const coverUrls = await Promise.all(books.map((b) => resolveBookCoverSrc(app, pluginId, b)));

  let totalPoints = 0;
  const items: HomeStudyBookItem[] = books.map((b, idx) => {
    const chapters = Array.isArray(b.chapters) ? b.chapters : [];
    const totalChapters = chapters.length;
    const pointCount = chapters.reduce((acc, ch) => acc + (Array.isArray(ch?.pts) ? ch.pts.length : 0), 0);
    totalPoints += pointCount;

    const rec = recentByBid.get(b.id);
    const prog = progressMap[b.id];
    const markTs = latestMarkTsByBook.get(b.id) || 0;

    let currentChapterIndex = -1;
    let lastReadTs = 0;
    if (rec) {
      currentChapterIndex = rec.ch;
      lastReadTs = Math.max(lastReadTs, rec.ts);
    }
    if (prog && typeof prog.ci === 'number' && prog.ci >= 0) {
      const progTs = Number(prog.ts || 0);
      if (currentChapterIndex < 0 || progTs > lastReadTs) {
        currentChapterIndex = prog.ci;
      }
      lastReadTs = Math.max(lastReadTs, progTs);
    }
    if (markTs > lastReadTs) {
      lastReadTs = markTs;
    }

    if (totalChapters > 0 && currentChapterIndex >= totalChapters) {
      currentChapterIndex = totalChapters - 1;
    }

    const curChapter = currentChapterIndex >= 0 ? chapters[currentChapterIndex] : undefined;
    const rawChapterTitle =
      currentChapterIndex >= 0 && Array.isArray(b.rawChapters) && b.rawChapters[currentChapterIndex]
        ? String(b.rawChapters[currentChapterIndex][0] || '').trim()
        : '';
    const parsedChapterTitle = curChapter ? String(curChapter.t || '').trim() : '';
    const strippedParsed = parsedChapterTitle.replace(/[…\.]+$/, '').trim();
    const currentChapterTitle =
      currentChapterIndex >= 0 && curChapter
        ? (
            rawChapterTitle &&
            parsedChapterTitle &&
            /[…\.]$/.test(parsedChapterTitle) &&
            rawChapterTitle.length > strippedParsed.length &&
            rawChapterTitle.startsWith(strippedParsed)
              ? rawChapterTitle
              : (parsedChapterTitle || rawChapterTitle || `第 ${currentChapterIndex + 1} 章`)
          )
        : '';

    const rawSnippetSource = curChapter
      ? String(
          curChapter.summary ||
          curChapter.pts?.[0]?.one ||
          curChapter.pts?.[0]?.k ||
          curChapter.quotes?.[0] ||
          ''
        )
          .replace(/\s+/g, ' ')
          .trim()
      : '';
    const firstSentence = rawSnippetSource.split(/[。！？!?；;]/)[0]?.trim() || '';
    const currentChapterSnippet =
      firstSentence && firstSentence !== currentChapterTitle && !currentChapterTitle.includes(firstSentence)
        ? (firstSentence.length > 24 ? `${firstSentence.slice(0, 24)}…` : firstSentence)
        : '';

    const progressPct =
      currentChapterIndex >= 0 && totalChapters > 0
        ? Math.min(100, Math.max(5, Math.round(((currentChapterIndex + 1) / totalChapters) * 100)))
        : 0;

    return {
      id: b.id,
      title: b.title || '未命名藏书',
      author: b.author || '佚名',
      category: b.category || b.domain || '',
      color: b.color || 'linear-gradient(135deg, #c98a4b 0%, #7d4e24 100%)',
      coverSrc: coverUrls[idx] || '',
      totalChapters,
      pointCount,
      currentChapterIndex,
      currentChapterTitle,
      currentChapterSnippet,
      progressPct,
      lastReadTs,
      markCount: markCountByBook.get(b.id) || 0,
    };
  });

  const recentBooks = items
    .filter((item) => item.currentChapterIndex >= 0 || item.lastReadTs > 0)
    .sort((a, b) => (b.lastReadTs || 0) - (a.lastReadTs || 0));

  // 书架陈列：最近读过的优先靠前，其余保持原书架顺序
  const recentIdSet = new Set(recentBooks.map((b) => b.id));
  const shelfBooks = [
    ...recentBooks,
    ...items.filter((b) => !recentIdSet.has(b.id)),
  ];

  const bookMap = new Map(books.map((b) => [b.id, b]));
  const recentExcerpts: HomeStudyExcerptItem[] = uniqueMarks
    .filter((m) => bookMap.has(m.bookId) && (m.quote || m.note))
    .map((m) => {
      const book = bookMap.get(m.bookId)!;
      const ci = typeof m.ci === 'number' && m.ci >= 0 ? m.ci : 0;
      const chTitle = (book.chapters?.[ci]?.t) || `第 ${ci + 1} 章`;
      return {
        id: String(m.id || `${m.bookId}_${ci}`),
        bookId: book.id,
        bookTitle: book.title || '未命名藏书',
        chapterIndex: ci,
        chapterTitle: chTitle,
        quote: String(m.quote || '').trim(),
        note: String(m.note || '').trim(),
        origin: (m._origin === 'learning' ? 'learning' : 'read') as 'read' | 'learning',
        ts: Number(m.ts || m.noteTs || m.excerptTs || 0),
      };
    })
    .sort((a, b) => b.ts - a.ts)
    .slice(0, 6);

  let weekActiveDays = 0;
  let streakDays = 0;
  try {
    weekActiveDays = weekStats().activeDays;
    streakDays = computeStreak();
  } catch (_) {}

  const featuredBook = recentBooks[0] || items[0] || null;
  const featuredIsRecent = recentBooks.length > 0;

  // 提取书房藏书章节金句（chapters[].quotes）与适合展示的精选摘录（12~85字单段）
  const cleanQuoteText = (raw: string): string =>
    String(raw || '')
      .replace(/\*\*|__/g, '')
      .replace(/^[「“"『]+|[」”"』]+$/g, '')
      .replace(/\s+/g, ' ')
      .trim();

  const SKIP_CHAPTER_RE = /(附录|书单|参考文献|索引|目录|致谢|版权|译者序|出版说明|作者简介)/;
  const SKIP_QUOTE_RE = /(下面所列举|如下表|如下图所示|如图所示|本章将|详见第|参见第|本书附录|推荐书单|见下表|见下图|请参考第)/;

  const hashStr = (s: string): number => {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  };
  const todaySeed = new Date().toISOString().slice(0, 10);

  const seenBookQuote = new Set<string>();
  const bookQuoteBuckets = new Map<string, StudyQuoteCandidate[]>();
  for (const b of books) {
    const bTitle = String(b.title || '').trim();
    if (!bTitle || !Array.isArray(b.chapters)) continue;
    const bucket: StudyQuoteCandidate[] = [];
    b.chapters.forEach((ch, ci) => {
      const chTitle = String(ch?.t || '').trim();
      if (SKIP_CHAPTER_RE.test(chTitle)) return;
      if (!Array.isArray(ch?.quotes)) return;
      for (const q of ch.quotes) {
        const text = cleanQuoteText(q);
        if (text.length < 10 || text.length > 42) continue;
        if (SKIP_QUOTE_RE.test(text)) continue;
        if (seenBookQuote.has(text)) continue;
        seenBookQuote.add(text);
        bucket.push({ text, bookId: b.id, bookTitle: bTitle, chapterIndex: ci });
      }
    });
    if (bucket.length > 0) {
      bookQuoteBuckets.set(b.id, bucket);
    }
  }

  // 确定性跨书交错排布（按当日日期哈希排序，保证同日多次刷新顺序 100% 稳定，绝不因跳书回跳而自动换句）
  const interleaveBuckets = (buckets: StudyQuoteCandidate[][]): StudyQuoteCandidate[] => {
    const queues = buckets
      .map((arr) =>
        arr.slice().sort((a, b) => hashStr(`${todaySeed}|${a.bookId}|${a.text}`) - hashStr(`${todaySeed}|${b.bookId}|${b.text}`))
      )
      .sort((a, b) => hashStr(`${todaySeed}|book|${a[0]?.bookId || ''}`) - hashStr(`${todaySeed}|book|${b[0]?.bookId || ''}`));
    const result: StudyQuoteCandidate[] = [];
    let active = true;
    while (active) {
      active = false;
      for (const q of queues) {
        if (q.length > 0) {
          result.push(q.shift()!);
          active = true;
        }
      }
    }
    return result;
  };

  const bookQuotes: StudyQuoteCandidate[] = interleaveBuckets(Array.from(bookQuoteBuckets.values()));

  const seenExcerptQuote = new Set<string>();
  const excerptBuckets = new Map<string, StudyQuoteCandidate[]>();
  for (const m of uniqueMarks) {
    const book = bookMap.get(m.bookId);
    if (!book || !m.quote) continue;
    const rawQ = String(m.quote).trim();
    if (rawQ.includes('\n') || rawQ.includes('|') || rawQ.includes('```')) continue;
    const text = cleanQuoteText(rawQ);
    if (text.length < 10 || text.length > 42) continue;
    if (seenExcerptQuote.has(text)) continue;
    seenExcerptQuote.add(text);
    const ci = typeof m.ci === 'number' && m.ci >= 0 ? m.ci : 0;
    const list = excerptBuckets.get(book.id) || [];
    list.push({ text, bookId: book.id, bookTitle: book.title || '未命名藏书', chapterIndex: ci });
    excerptBuckets.set(book.id, list);
  }
  const excerptQuotes: StudyQuoteCandidate[] = interleaveBuckets(Array.from(excerptBuckets.values()));

  return {
    loaded: true,
    totalBooks: items.length,
    readBooksCount: recentBooks.length,
    totalPoints,
    advisorCount,
    vaultNotesCount,
    skillsCount,
    totalMarks: uniqueMarks.length,
    weekActiveDays,
    streakDays,
    featuredBook,
    featuredIsRecent,
    recentBooks,
    shelfBooks,
    recentExcerpts,
    bookQuotes,
    excerptQuotes,
  };
}

const BOOK_ICON_SVG = `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 3.2A1.7 1.7 0 0 1 4.2 1.5h3.3v12H4.2a1.7 1.7 0 0 0-1.7 1.2V3.2Z"/><path d="M13.5 3.2a1.7 1.7 0 0 0-1.7-1.7H8.5v12h3.3a1.7 1.7 0 0 1 1.7 1.2V3.2Z"/></svg>`;
const PLUS_ICON_SVG = `<svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M8 3.2v9.6M3.2 8h9.6"/></svg>`;
const ARROW_ICON_SVG = `<svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5"/></svg>`;

function renderMiniCover(book: HomeStudyBookItem, size: 'hero' | 'grid'): string {
  const cls = size === 'hero' ? 'home-study-cover is-hero' : 'home-study-cover is-grid';
  const shortTitle = book.title.length > 8 ? `${book.title.slice(0, 8)}…` : book.title;
  if (book.coverSrc) {
    return `
      <div class="${cls} has-img" style="background:${esc(book.color)};">
        <img src="${esc(book.coverSrc)}" alt="${esc(book.title)}" loading="lazy" onerror="this.parentElement?.classList.remove('has-img');this.remove();" />
        <span class="home-study-cover-fallback">${esc(shortTitle)}</span>
      </div>
    `;
  }
  return `
    <div class="${cls}" style="background:${esc(book.color)};">
      <span class="home-study-cover-spine" aria-hidden="true"></span>
      <span class="home-study-cover-fallback">${esc(shortTitle)}</span>
    </div>
  `;
}

export interface RenderHomeStudyParams {
  snapshot: HomeStudySnapshot;
  activeTab: HomeStudyTab;
  glowTag: (o: {
    label: string;
    variant?: 'neutral' | 'warm' | 'gold' | 'coral' | 'success' | 'danger' | 'info';
    size?: 'sm' | 'md';
    extraClass?: string;
  }) => string;
}

export function renderHomeStudyTabBody(snapshot: HomeStudySnapshot, activeTab: HomeStudyTab): string {
  if (activeTab === 'shelf') {
    const gridBooks = snapshot.shelfBooks.slice(0, 8);
    return `
      <div class="home-study-book-grid">
        ${gridBooks.map((book) => {
          const isReading = book.currentChapterIndex >= 0;
          const chBadge = isReading
            ? `第 ${book.currentChapterIndex + 1}/${Math.max(1, book.totalChapters)} 章`
            : `${book.totalChapters} 章`;
          const openCh = book.currentChapterIndex >= 0 ? book.currentChapterIndex : 0;
          return `
            <button type="button" class="glow-card home-study-book-item ${isReading ? 'is-reading' : ''}" data-variant="item" data-hover="none" data-study-open-book="${esc(book.id)}" data-study-chapter="${openCh}" title="打开《${esc(book.title)}》">
              ${renderMiniCover(book, 'grid')}
              <div class="home-study-book-info">
                <div class="home-study-book-top">
                  <div class="home-study-book-name">${esc(book.title)}</div>
                  <span class="home-study-book-ch-badge">${esc(chBadge)}</span>
                </div>
                <div class="home-study-book-author">${esc(book.author)}</div>
                <div class="home-study-book-progress-row">
                  <span class="home-study-progress-track"><span class="home-study-progress-fill" style="width:${book.progressPct}%"></span></span>
                  <span class="home-study-progress-num">${book.progressPct}%</span>
                </div>
              </div>
            </button>
          `;
        }).join('')}
      </div>
    `;
  }
  if (activeTab === 'recent') {
    if (snapshot.recentBooks.length === 0) {
      return `
        <div class="home-study-tab-empty">
          <span>还没有最近阅读记录，点击上方封面或书架即可开始第一本阅读。</span>
        </div>
      `;
    }
    return `
      <div class="home-study-recent-list">
        ${snapshot.recentBooks.slice(0, 6).map((book, idx) => {
          const rel = formatRelativeReadTime(book.lastReadTs);
          const openCh = book.currentChapterIndex >= 0 ? book.currentChapterIndex : 0;
          const chLabel = book.currentChapterTitle || `第 ${openCh + 1} 章`;
          return `
            <button type="button" class="glow-card home-study-recent-row" data-variant="item" data-hover="none" data-study-open-book="${esc(book.id)}" data-study-chapter="${openCh}" title="继续阅读《${esc(book.title)}》">
              <span class="home-study-recent-rank" aria-hidden="true">${String(idx + 1).padStart(2, '0')}</span>
              ${renderMiniCover(book, 'grid')}
              <div class="home-study-recent-main">
                <div class="home-study-recent-top">
                  <div class="home-study-recent-heading">
                    <span class="home-study-recent-title">${esc(book.title)}</span>
                    <span class="home-study-recent-ch-inline">${esc(chLabel)}</span>
                  </div>
                  ${rel ? `<span class="home-study-recent-time">${esc(rel)}</span>` : ''}
                </div>
                <div class="home-study-recent-bar-row">
                  <span class="home-study-progress-track"><span class="home-study-progress-fill" style="width:${book.progressPct}%"></span></span>
                  <span class="home-study-progress-num">${book.progressPct}%</span>
                </div>
              </div>
            </button>
          `;
        }).join('')}
      </div>
    `;
  }
  if (snapshot.recentExcerpts.length === 0) {
    return `
      <div class="home-study-tab-empty">
        <span>还没有摘录或读书笔记。在智慧书房阅读原文时选中文字，即可一键摘录。</span>
      </div>
    `;
  }
  return `
    <div class="home-study-notes-list">
      ${snapshot.recentExcerpts.slice(0, 6).map((ex) => {
        const snippet = ex.quote || ex.note || '';
        const noteBadge = ex.quote && ex.note ? ex.note : '';
        return `
          <button type="button" class="glow-card home-study-note-item" data-variant="item" data-hover="none" data-study-open-book="${esc(ex.bookId)}" data-study-chapter="${ex.chapterIndex}" data-study-tab-target="${ex.origin === 'learning' ? 'chapters' : 'read'}" data-study-quote="${esc(ex.quote)}" title="跳转到《${esc(ex.bookTitle)}》对应章节">
            ${snippet ? `<div class="home-study-note-quote">「${esc(snippet)}」</div>` : ''}
            <div class="home-study-note-foot">
              <span class="home-study-note-src">《${esc(ex.bookTitle)}》 · ${esc(ex.chapterTitle)}</span>
              ${noteBadge ? `<span class="home-study-note-comment">✎ ${esc(noteBadge)}</span>` : ''}
            </div>
          </button>
        `;
      }).join('')}
    </div>
  `;
}

export function renderHomeStudyCard(params: RenderHomeStudyParams): string {
  const { snapshot, activeTab, glowTag } = params;

  const headerBadge = snapshot.loaded
    ? `${snapshot.totalBooks} 本藏书`
    : '书房同步中…';

  // 未加载完时的轻骨架占位
  if (!snapshot.loaded) {
    return `
      <section class="glow-card home-study-card" data-variant="page" data-hover="none">
        <header class="home-study-head">
          <div class="home-study-title-group">
            <span class="home-study-icon">${BOOK_ICON_SVG}</span>
            <h3 class="home-study-title">智慧书房</h3>
            ${glowTag({ variant: 'warm', size: 'sm', label: headerBadge })}
          </div>
          <div class="home-study-actions">
            ${glowButton({ variant: 'secondary', size: 'sm', particle: 'off', extraClass: 'home-study-shelf-btn', label: '进入书架', dataAttrs: { 'zhiku-mode': 'shelf' } })}
          </div>
        </header>
        <div class="home-study-loading">正在翻开书架目录…</div>
      </section>
    `;
  }

  // 空书架状态
  if (snapshot.totalBooks === 0) {
    return `
      <section class="glow-card home-study-card" data-variant="page" data-hover="none">
        <header class="home-study-head">
          <div class="home-study-title-group">
            <span class="home-study-icon">${BOOK_ICON_SVG}</span>
            <h3 class="home-study-title">智慧书房</h3>
            ${glowTag({ variant: 'neutral', size: 'sm', label: '0 本藏书' })}
          </div>
          <div class="home-study-actions">
            ${glowButton({ variant: 'secondary', size: 'sm', particle: 'off', extraClass: 'home-study-shelf-btn', label: '进入书房', dataAttrs: { 'zhiku-mode': 'home' } })}
          </div>
        </header>
        <div class="home-study-empty">
          <p class="home-study-empty-title">书架还是空的，放进第一本想读的书吧</p>
          <p class="home-study-empty-sub">导入电子书或文档即可原著阅读、摘录笔记与 AI 拆书。</p>
          ${glowButton({ variant: 'primary', size: 'sm', particle: 'off', icon: PLUS_ICON_SVG, label: '导入新书', dataAttrs: { 'study-dissect': '1' } })}
        </div>
      </section>
    `;
  }

  const hero = snapshot.featuredBook;
  const heroTime = hero && hero.lastReadTs > 0 ? formatRelativeReadTime(hero.lastReadTs) : '';
  const heroChapterLabel = hero
    ? (hero.currentChapterTitle
      ? (() => {
          const cleanTitle = hero.currentChapterTitle.replace(/\s+/g, ' ').trim();
          const titleDisplay = cleanTitle.length > 28 ? `${cleanTitle.slice(0, 28)}…` : cleanTitle;
          if (titleDisplay.length < 20 && hero.currentChapterSnippet) {
            const room = Math.max(8, 32 - titleDisplay.length);
            const snippet = hero.currentChapterSnippet.length > room
              ? `${hero.currentChapterSnippet.slice(0, room).replace(/[…\.]+$/, '')}…`
              : hero.currentChapterSnippet;
            return `读至：${titleDisplay} · ${snippet}`;
          }
          return `读至：${titleDisplay}`;
        })()
      : (hero.totalChapters > 0 ? `共 ${hero.totalChapters} 章 · ${hero.pointCount} 知识点` : '点击翻开这本书'))
    : '';
  const heroProgressText = hero && hero.progressPct > 0
    ? `${hero.progressPct}%`
    : (hero && hero.totalChapters > 0 ? `0/${hero.totalChapters} 章` : '待开读');

  const tabBodyHtml = renderHomeStudyTabBody(snapshot, activeTab);

  return `
    <section class="glow-card home-study-card" data-variant="page" data-hover="none">
      <header class="home-study-head">
        <div class="home-study-title-group">
          <button type="button" class="home-study-title-btn" data-zhiku-mode="home" title="进入智慧书房首页">
            <span class="home-study-icon">${BOOK_ICON_SVG}</span>
            <h3 class="home-study-title">智慧书房</h3>
          </button>
          ${glowTag({ variant: 'warm', size: 'sm', label: headerBadge })}
        </div>
        <div class="home-study-actions">
          ${glowButton({
            variant: 'ghost',
            size: 'sm',
            particle: 'off',
            extraClass: 'home-study-dissect-btn',
            icon: PLUS_ICON_SVG,
            label: '导入',
            title: '导入或拆解新书',
            dataAttrs: { 'study-dissect': '1' },
          })}
          ${glowButton({
            variant: 'secondary',
            size: 'sm',
            particle: 'off',
            extraClass: 'home-study-shelf-btn',
            label: '全部书架',
            title: '前往智慧书房完整书架',
            dataAttrs: { 'zhiku-mode': 'shelf' },
          })}
        </div>
      </header>

      ${hero ? `
        <button type="button" class="glow-card home-study-hero" data-variant="section" data-hover="none" data-study-open-book="${esc(hero.id)}" data-study-chapter="${hero.currentChapterIndex >= 0 ? hero.currentChapterIndex : 0}" title="直接翻开《${esc(hero.title)}》">
          ${renderMiniCover(hero, 'hero')}
          <div class="home-study-hero-body">
            <div class="home-study-hero-top">
              ${glowTag({ variant: snapshot.featuredIsRecent ? 'warm' : 'gold', size: 'sm', label: snapshot.featuredIsRecent ? '最近阅读' : '推荐开读' })}
              ${heroTime ? `<span class="home-study-hero-time">${esc(heroTime)}</span>` : ''}
            </div>
            <div class="home-study-hero-title-row">
              <span class="home-study-hero-title">${esc(hero.title)}</span>
              <span class="home-study-hero-author">${esc(hero.author)}</span>
            </div>
            <div class="home-study-hero-chapter">${esc(heroChapterLabel)}</div>
            <div class="home-study-hero-foot">
              <span class="home-study-progress-track">
                <span class="home-study-progress-fill" style="width:${hero.progressPct}%"></span>
              </span>
              <span class="home-study-progress-num">${esc(heroProgressText)}</span>
              <span class="home-study-hero-cta">${snapshot.featuredIsRecent ? '继续阅读' : '开始阅读'}${ARROW_ICON_SVG}</span>
            </div>
          </div>
        </button>
      ` : ''}

      ${renderGlowFilterBar({
        items: [
          { id: 'shelf', label: '书架陈列', tone: 'warm', count: snapshot.totalBooks },
          { id: 'recent', label: '最近阅读', tone: 'gold', count: snapshot.recentBooks.length },
          { id: 'notes', label: '摘录笔记', tone: 'info', count: snapshot.totalMarks },
        ],
        activeId: activeTab,
        dataAttr: 'data-study-tab',
        size: 'sm',
        extraClass: 'home-study-tabs-bar',
        ariaLabel: '书房视图切换',
      })}

      <div class="home-study-body">
        ${tabBodyHtml}
      </div>
    </section>
  `;
}
