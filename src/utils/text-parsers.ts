/**
 * 文本解析与分类的纯函数集合（从 v5-app.ts 外提，零模块状态依赖）。
 * 负责：创意笔记分类、自然语言里的日期提取。
 */

export function normalizeCreativeNote(note: any): void {
  if (!note) return;
  if (note.tag === '工作') note.tag = '灵感';
  if (note.category === '工作') note.category = '灵感';
}

export function detectCategoryFromText(text: string): '创作' | '灵感' {
  if (!text) return '灵感';
  const t = text.trim().toLowerCase();
  const creationRegex = /(写一?篇|写文章|创作|草稿|手稿|剧本|故事|小说|散文|大纲|章节|文案|书稿|长文|连载|诗歌|撰写|作词|笔录|稿子|排版|正文)/i;
  const inspirationRegex = /(我有一个想法|一个想法|想法|灵感|闪念|突然想到|启发|念头|脑洞|构想|创意|点子|火花|思考|顿悟|闪光|感悟|心得)/i;
  if (creationRegex.test(t)) return '创作';
  if (inspirationRegex.test(t)) return '灵感';
  return '灵感';
}

export function getNoteCategory(n: any): '创作' | '灵感' {
  if (!n) return '灵感';
  if (n.category === '工作' || n.tag === '工作') return '灵感';
  if (n.category === '创作' || n.tag === '创作' || n.tag === '手稿') return '创作';
  if (n.category === '灵感' || n.tag === '灵感') return '灵感';
  const combined = (String(n.title || '') + ' ' + String(n.body || '')).trim();
  return detectCategoryFromText(combined);
}

export function extractPlanDate(text:string):string|null{const match=text.match(/(?:(20\d{2})\s*年\s*)?(1[0-2]|0?[1-9])\s*月\s*(3[01]|[12]\d|0?[1-9])\s*(?:日|号)/);if(!match)return null;const year=Number(match[1]||new Date().getFullYear()),month=Number(match[2]),date=Number(match[3]);const parsed=new Date(year,month-1,date,12);if(parsed.getFullYear()!==year||parsed.getMonth()!==month-1||parsed.getDate()!==date)return null;return `${year}-${String(month).padStart(2,'0')}-${String(date).padStart(2,'0')}`}

