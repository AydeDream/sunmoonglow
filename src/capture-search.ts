import { pinyin } from 'pinyin-pro';
import { extractPlainText } from './capture-title';

/** Match Chinese text, full pinyin, or pinyin initials without indexing user data elsewhere. */
export function matchesCaptureSearch(title: string, body: string, rawQuery: string): boolean {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return true;
  // 先清洗掉 Word/WPS 的注释、<xml>/<style> 等配置块，避免隐藏元数据干扰搜索匹配
  const text = `${extractPlainText(title || '')} ${extractPlainText(body || '')}`.toLowerCase();
  if (text.includes(query)) return true;
  const compactQuery = query.replace(/[^a-z0-9]/g, '');
  if (!compactQuery) return false;
  const syllables = pinyin(text, { toneType: 'none', type: 'array' });
  const full = syllables.join('').toLowerCase().replace(/[^a-z0-9]/g, '');
  const initials = syllables.map(syllable => syllable[0] || '').join('').toLowerCase().replace(/[^a-z0-9]/g, '');
  return full.includes(compactQuery) || initials.includes(compactQuery);
}
