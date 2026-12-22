export type MemoCategory = '创作' | '灵感';

/**
 * 列表标题用的轻量清洗：只剥离 Word / WPS 隐藏配置块
 * （HTML 注释/条件注释、<xml>/<style>/<script>/<head>/<title>/<noscript>、
 *  Office 命名空间标签、行内标签与 Markdown 记号），
 * 避免元数据乱码泄漏到随手记录列表标题。保持本文件自包含（无跨模块运行时依赖）。
 */
function cleanMemoText(raw: string): string {
  return String(raw || '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<xml[\s>][\s\S]*?<\/xml\s*>/gi, '')
    .replace(/<style\b[\s\S]*?<\/style\s*>/gi, '')
    .replace(/<script\b[\s\S]*?<\/script\s*>/gi, '')
    .replace(/<head\b[\s\S]*?<\/head\s*>/gi, '')
    .replace(/<title\b[\s\S]*?<\/title\s*>/gi, '')
    .replace(/<noscript\b[\s\S]*?<\/noscript\s*>/gi, '')
    .replace(/<\/?[a-z]+:[^>]*>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(?:p|div|li|h[1-6]|blockquote|tr)>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&(nbsp|amp|lt|gt|quot|#39);/g, (m) => {
      const map: Record<string, string> = { '&nbsp;': ' ', '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" };
      return map[m] ?? m;
    })
    .replace(/\u00a0/g, ' ')
    .replace(/\*\*|~~|==|`/g, '');
}

export interface MemoItemView {
  id: string;
  title: string;
  category: MemoCategory;
  isCreation: boolean;
  dateText: string;
  /** 该条是否被设为隐藏（隐藏时列表里只显示盾牌，不显示标题与正文） */
  hidden?: boolean;
}

export function filterHomeMemos<T extends { tag?: string; category?: string; hidden?: boolean }>(
  notes: T[],
  tagFilter: string,
  getCategory: (note: T) => MemoCategory
): T[] {
  const activeFilter = tagFilter || 'all';
  const matched = (notes || []).filter((note) => {
    if (activeFilter === 'all') return true;
    const category = getCategory(note);
    return category === activeFilter || note.tag === activeFilter;
  });
  // 可见记录在前，隐藏封缄卡沉底
  return [...matched.filter((n) => !n.hidden), ...matched.filter((n) => !!n.hidden)];
}

export function formatHomeMemoItem<
  T extends { id?: string; title?: string; body?: string; tag?: string; updated?: number; hidden?: boolean }
>(
  note: T,
  getCategory: (note: T) => MemoCategory,
  fmtDate: (ts: number) => string
): MemoItemView {
  const category = getCategory(note);
  const isCreation = category === '创作';
  // 先清洗 Word/WPS 的注释、<xml>/<style> 等隐藏配置块，避免元数据泄漏到列表标题
  const plainBody = cleanMemoText(String(note.body || ''));
  const plainTitle = cleanMemoText(String(note.title || ''));
  const bodyFirstLine = plainBody.split('\n')[0].trim().replace(/\s+/g, ' ');
  const rawNoteTitle = plainTitle.trim();
  const isDateOnlyTitle =
    !rawNoteTitle || /^(创作|灵感|工作)?\s*·?\s*\d{1,2}月\d{1,2}日$/.test(rawNoteTitle);
  const rawTitle = isDateOnlyTitle
    ? bodyFirstLine || rawNoteTitle || '未命名记录'
    : plainTitle || plainBody.split('\n')[0].trim().replace(/\s+/g, ' ') || '未命名记录';

  let title = rawTitle.startsWith(category + ' · ')
    ? rawTitle.replace(category + ' · ', '')
    : note.tag && rawTitle.startsWith(note.tag + ' · ')
      ? rawTitle.replace(note.tag + ' · ', '')
      : rawTitle;

  if (/^\d{1,2}月\d{1,2}日$/.test(title.trim()) && bodyFirstLine) {
    title = bodyFirstLine;
  }

  return {
    id: String(note.id || ''),
    title,
    category,
    isCreation,
    dateText: fmtDate(note.updated || Date.now()),
    ...(note.hidden ? { hidden: true } : {}),
  };
}
