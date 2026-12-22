/**
 * 原文比对工具：把「拆书案例 / 概念说明」和「原书正文段落」对上号。
 *
 * 网页端（index.html 里的 studyCaseText / studyCaseSource / studySourcePassage）
 * 用的是同一套算法，两端必须保持一致 —— 这里做成共享模块，改一处两端同时生效。
 */

export interface OriginalPassage {
  ci: number;
  title: string;
  text: string;
}

/** 只保留文字与数字，去掉标点空白，便于比对 */
export function studyCaseText(text: string): string {
  return String(text).replace(/[^\p{L}\p{N}]/gu, "");
}

/** 用 8 字滑窗命中率判断一段案例出自哪一章原文；命中不足则返回 null */
export function studyCaseSource(text: string, originals: OriginalPassage[]): OriginalPassage | null {
  const normalized = studyCaseText(text);
  if (normalized.length < 12) return null;
  const grams = new Set<string>();
  for (let i = 0; i <= normalized.length - 8; i += 2) grams.add(normalized.slice(i, i + 8));
  let best: OriginalPassage | null = null;
  let bestScore = 0;
  originals.forEach((source) => {
    const raw = studyCaseText(source.text);
    let hits = 0;
    grams.forEach((gram) => { if (raw.includes(gram)) hits++; });
    const score = hits / Math.max(1, grams.size);
    if (hits >= 3 && score >= 0.22 && score > bestScore) { best = source; bestScore = score; }
  });
  return best;
}

/** 从命中的原文段落里挑出与知识点最贴近的一两句话（4 字滑窗） */
export function studySourcePassage(point: { k?: string; d?: string }, source: { text: string }): string {
  const query = studyCaseText(String(point.k || "") + String(point.d || ""));
  const grams = new Set<string>();
  for (let i = 0; i + 4 <= query.length; i++) grams.add(query.slice(i, i + 4));
  const sentences = source.text.match(/[^。！？!?]+[。！？!?]+|[^。！？!?]+$/g) || [source.text];
  let best = 0;
  let score = 0;
  sentences.forEach((sentence, i) => {
    let hits = 0;
    const text = studyCaseText(sentence);
    grams.forEach((g) => { if (text.includes(g)) hits++; });
    if (hits > score) { score = hits; best = i; }
  });
  if (score < 2) return "";
  let text = sentences[best];
  if (best + 1 < sentences.length && text.length + sentences[best + 1].length <= 320) text += sentences[best + 1];
  if (text.length < 100 && best > 0 && sentences[best - 1].length + text.length <= 320) text = sentences[best - 1] + text;
  return text.length <= 420 ? text.trim() : "";
}
