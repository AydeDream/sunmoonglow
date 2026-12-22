/**
 * 日月同辉 (SunMoonGlow) - 工作台首页「每日一句」书签模块
 *
 * 位于左侧栏「心流足迹」上方，随上方待办高度自然联动升降。
 * 严格调用已封版 UI 组件（UI_COMPONENTS.md）：
 *   - .glow-card (data-variant="page" data-hover="none")
 *   - glowTag / .glow-tag
 *   - glowButton / .gradient-glow-btn
 */

import { esc, glowButton } from '../ui-components';
import type { StudyQuoteCandidate } from './home-study-card';

export type DailyQuoteSource = 'all' | 'book' | 'excerpt' | 'classic';

export interface DailyQuoteEntry {
  text: string;
  author: string;
  tag: string;
  tone: 'warm' | 'gold' | 'coral' | 'info' | 'success';
  bookId?: string;
  bookTitle?: string;
  chapterIndex?: number;
  actualSource?: DailyQuoteSource;
}

export const DAILY_QUOTES: DailyQuoteEntry[] = [
  { text: '一定要爱着点什么，恰似草木对光阴的钟情。', author: '汪曾祺', tag: '心境', tone: 'warm' },
  { text: '且将新火试新茶，诗酒趁年华。', author: '苏轼', tag: '当下', tone: 'gold' },
  { text: '慢一点，灵魂才跟得上脚步。', author: '木心', tag: '节奏', tone: 'info' },
  { text: '太阳每天都是新的，重要的是你今天有没有认真看它。', author: '丰子恺', tag: '日常', tone: 'warm' },
  { text: '生命不是要超越别人，而是要超越自己。', author: '史铁生', tag: '成长', tone: 'coral' },
  { text: '以清净心看世界，以欢喜心过生活，以平常心生情味。', author: '林清玄', tag: '从容', tone: 'success' },
  { text: '我行过许多地方的桥，看过许多次数的云，却只爱过一个正当最好年龄的人。', author: '沈从文', tag: '诗意', tone: 'coral' },
  { text: '我们曾如此渴望命运的波澜，到最后才发现，人生最曼妙的风景，竟是内心的淡定与从容。', author: '杨绛', tag: '从容', tone: 'info' },
  { text: '生活是种律动，须有光有影，有左有右，有晴有雨，滋味就含在这变而不猛的曲折里。', author: '老舍', tag: '日常', tone: 'gold' },
  { text: '世间所有相遇，都是久别重逢；所有专注，都是与自己握手言和。', author: '周国平', tag: '专注', tone: 'warm' },
  { text: '今天不想跑，所以才去跑，这才是长距离跑者的思维方式。', author: '村上春树', tag: '行动', tone: 'coral' },
  { text: '满地都是六便士，他却抬头看见了月亮。', author: '毛姆', tag: '理想', tone: 'gold' },
  { text: '真正的财富，是把当下的每一刻都过得清醒而笃定。', author: '蒙田', tag: '当下', tone: 'info' },
  { text: '不是事情太难让我们不敢开始，而是我们不敢开始，事情才变得困难。', author: '塞涅卡', tag: '行动', tone: 'warm' },
  { text: '我们走得太远，以至于忘了为什么而出发。', author: '纪伯伦', tag: '初心', tone: 'info' },
  { text: '世界以痛吻我，要我报之以歌。', author: '泰戈尔', tag: '勇气', tone: 'coral' },
  { text: '日出未必意味着光明，太阳也无非是一颗晨星而已；只有在我们醒着时，才是真正的破晓。', author: '梭罗', tag: '清醒', tone: 'gold' },
  { text: '世界上只有一种真正的英雄主义，那就是认清生活的真相后依然热爱它。', author: '罗曼·罗兰', tag: '勇气', tone: 'coral' },
  { text: '风可以吹起一大张白纸，却无法吹走一只蝴蝶，因为生命的力量在于不顺从。', author: '冯骥才', tag: '力量', tone: 'warm' },
  { text: '人生如逆旅，我亦是行人。', author: '苏轼', tag: '行路', tone: 'info' },
  { text: '种一棵树最好的时间是十年前，其次是现在。', author: '民谚', tag: '行动', tone: 'success' },
  { text: '知足且上进，温柔而坚定。', author: '晨光札记', tag: '成长', tone: 'warm' },
  { text: '凡是过往，皆为序章。', author: '莎士比亚', tag: '出发', tone: 'gold' },
  { text: '静水流深，沧笙踏歌；把眼前这一小步走稳，远方自会来赴约。', author: '日月手记', tag: '专注', tone: 'success' },
];

const WEEKDAY_CN = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

function dateSeedIndex(todayStr: string, mod: number): number {
  if (mod <= 0) return 0;
  const s = String(todayStr || '');
  let hash = 0;
  for (let i = 0; i < s.length; i++) {
    hash = (hash * 31 + s.charCodeAt(i)) >>> 0;
  }
  return hash % mod;
}

export interface DailyQuotePoolOptions {
  source?: DailyQuoteSource;
  bookQuotes?: StudyQuoteCandidate[];
  excerptQuotes?: StudyQuoteCandidate[];
}

function shortBookTitle(rawTitle: string): string {
  const s = String(rawTitle || '').replace(/^[《「“]+|[》」”]+$/g, '').trim();
  const cut = s.split(/[：:（(]|——|--/)[0].trim();
  return cut.length >= 2 ? cut : s;
}

export function buildDailyQuotePool(poolOptions?: DailyQuotePoolOptions): DailyQuoteEntry[] {
  const source: DailyQuoteSource = poolOptions?.source || 'all';
  const bookQuotes = poolOptions?.bookQuotes || [];
  const excerptQuotes = poolOptions?.excerptQuotes || [];

  const toBookEntries = (
    list: StudyQuoteCandidate[],
    tag: string,
    tone: DailyQuoteEntry['tone'],
    actualSource: 'book' | 'excerpt'
  ): DailyQuoteEntry[] =>
    list.map((item) => {
      const displayTitle = shortBookTitle(item.bookTitle);
      return {
        text: item.text,
        author: `《${displayTitle}》`,
        tag,
        tone,
        bookId: item.bookId,
        bookTitle: displayTitle,
        chapterIndex: item.chapterIndex,
        actualSource,
      };
    });

  const classicEntries: DailyQuoteEntry[] = DAILY_QUOTES.map((q) => ({
    ...q,
    actualSource: 'classic' as const,
  }));

  if (source === 'book' && bookQuotes.length > 0) {
    return toBookEntries(bookQuotes, '书房金句', 'warm', 'book');
  }
  if (source === 'excerpt' && excerptQuotes.length > 0) {
    return toBookEntries(excerptQuotes, '我的摘录', 'gold', 'excerpt');
  }
  if (source === 'classic') {
    return classicEntries;
  }

  // 'all' 混合随机池：将书房金句、我的摘录、经典名言按比例交错混合
  const queues: DailyQuoteEntry[][] = [];
  if (bookQuotes.length > 0) queues.push(toBookEntries(bookQuotes, '书房金句', 'warm', 'book'));
  if (excerptQuotes.length > 0) queues.push(toBookEntries(excerptQuotes, '我的摘录', 'gold', 'excerpt'));
  queues.push(classicEntries);

  const mixed: DailyQuoteEntry[] = [];
  let idx = 0;
  let active = true;
  while (active) {
    active = false;
    for (const q of queues) {
      if (idx < q.length) {
        mixed.push(q[idx]);
        active = true;
      }
    }
    idx += 1;
  }
  return mixed.length > 0 ? mixed : classicEntries;
}

export function getDailyQuote(
  todayStr: string,
  offset = 0,
  poolOptions?: DailyQuotePoolOptions
): DailyQuoteEntry {
  const pool = buildDailyQuotePool(poolOptions);
  const len = pool.length;
  const base = dateSeedIndex(todayStr, len);
  const idx = ((base + (Number(offset) || 0)) % len + len) % len;
  return pool[idx];
}

export interface DailyQuoteCardParams {
  todayStr: string;
  offset: number;
  source?: DailyQuoteSource;
  bookQuotes?: StudyQuoteCandidate[];
  excerptQuotes?: StudyQuoteCandidate[];
  glowTag: (o: {
    label: string;
    variant?: 'neutral' | 'warm' | 'gold' | 'coral' | 'success' | 'danger' | 'info';
    size?: 'sm' | 'md';
    extraClass?: string;
  }) => string;
}

const COPY_SVG = `<svg viewBox="0 0 16 16" width="13.5" height="13.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5.2" y="5.2" width="8.3" height="8.3" rx="1.5"/><path d="M10.8 5.2V3.7a1.5 1.5 0 0 0-1.5-1.5H3.7a1.5 1.5 0 0 0-1.5 1.5v5.6a1.5 1.5 0 0 0 1.5 1.5h1.5"/></svg>`;
const REFRESH_SVG = `<svg viewBox="0 0 16 16" width="13.5" height="13.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13.5 8a5.5 5.5 0 1 1-1.4-3.7"/><path d="M13.5 2.8v2.7h-2.7"/></svg>`;
const BOOKMARK_SVG = `<svg viewBox="0 0 16 16" width="13.5" height="13.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 2.5h8a1 1 0 0 1 1 1v10l-5-2.8-5 2.8v-10a1 1 0 0 1 1-1Z"/></svg>`;

export function renderHomeDailyQuoteCard(params: DailyQuoteCardParams): string {
  const { todayStr, offset, source = 'all', bookQuotes = [], excerptQuotes = [], glowTag } = params;
  const quote = getDailyQuote(todayStr, offset, { source, bookQuotes, excerptQuotes });
  let dateDisplay = '今日';
  if (todayStr && todayStr.length >= 10) {
    const dt = new Date(`${todayStr.slice(0, 10)}T12:00:00`);
    const wk = Number.isNaN(dt.getTime()) ? '' : ` · ${WEEKDAY_CN[dt.getDay()]}`;
    dateDisplay = `${Number(todayStr.slice(5, 7))}月${Number(todayStr.slice(8, 10))}日${wk}`;
  }

  const hasMultiSources = bookQuotes.length > 0 || excerptQuotes.length > 0;
  const sourcePillLabel =
    quote.actualSource === 'book'
      ? '书房金句'
      : quote.actualSource === 'excerpt'
        ? '我的摘录'
        : (hasMultiSources ? '经典名言' : quote.tag);
  const sourceBtnTitle = source === 'all'
    ? '当前：三源混合随机（点击可切换为仅看书房金句 / 我的摘录 / 经典名言）'
    : '点击切换来源（混合随机 / 书房金句 / 我的摘录 / 经典名言）';

  const quoteBodyHtml = quote.bookId && quote.bookTitle
    ? `<button type="button" class="daily-quote-text is-jumpable" data-study-open-book="${esc(quote.bookId)}" data-study-chapter="${quote.chapterIndex ?? 0}" data-study-quote="${esc(quote.text)}" title="点击跳转到《${esc(quote.bookTitle)}》原文对应位置&#10;${esc(quote.text)}"><span class="daily-quote-clamp">${esc(quote.text)}<span class="daily-quote-mark-end" aria-hidden="true">”</span></span></button>`
    : `<p class="daily-quote-text" title="${esc(quote.text)}"><span class="daily-quote-clamp">${esc(quote.text)}<span class="daily-quote-mark-end" aria-hidden="true">”</span></span></p>`;

  const authorHtml = `<cite class="daily-quote-author">—— ${esc(quote.author)}</cite>`;

  return `
    <section class="glow-card home-daily-quote-card" data-variant="page" data-hover="none" data-tone="${quote.tone}">
      <header class="daily-quote-head">
        <div class="daily-quote-title-group">
          <span class="daily-quote-date-pill">${esc(dateDisplay)}</span>
          ${hasMultiSources
            ? `<button type="button" class="daily-quote-source-btn" data-daily-quote-source-cycle="1" title="${esc(sourceBtnTitle)}">${glowTag({ variant: quote.tone, size: 'sm', extraClass: 'daily-quote-tag', label: sourcePillLabel })}</button>`
            : glowTag({ variant: quote.tone, size: 'sm', extraClass: 'daily-quote-tag', label: sourcePillLabel })}
        </div>
        <div class="daily-quote-actions">
          ${glowButton({
            variant: 'ghost',
            size: 'icon-sm',
            particle: 'off',
            extraClass: 'daily-quote-action-btn',
            icon: COPY_SVG,
            label: '',
            ariaLabel: '复制金句与出处',
            title: '复制金句与出处',
            dataAttrs: { 'daily-quote-copy': '' },
          })}
          ${glowButton({
            variant: 'ghost',
            size: 'icon-sm',
            particle: 'off',
            extraClass: 'daily-quote-action-btn',
            icon: BOOKMARK_SVG,
            label: '',
            ariaLabel: '存为灵感',
            title: '存为灵感',
            dataAttrs: { 'daily-quote-save': '' },
          })}
          ${glowButton({
            variant: 'ghost',
            size: 'icon-sm',
            particle: 'off',
            extraClass: 'daily-quote-action-btn',
            icon: REFRESH_SVG,
            label: '',
            ariaLabel: '换一句',
            title: '换一句',
            dataAttrs: { 'daily-quote-next': '' },
          })}
        </div>
      </header>
      <blockquote class="daily-quote-stage">
        <span class="daily-quote-mark" aria-hidden="true">“</span>
        ${quoteBodyHtml}
        ${authorHtml}
      </blockquote>
    </section>
  `;
}
