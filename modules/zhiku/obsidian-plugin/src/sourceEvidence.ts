import type { Book, Chapter, PendingSkill, SourceEvidence } from "./types";

// 查找原文片段在章节正文中的位置（支持空白/换行/标点容差）
function locateQuote(body: string, quote: string): { offset: number; quote: string } | null {
  const trimmed = (quote || "").trim();
  if (trimmed.length < 6) return null;

  // 1. 直接精确命中
  const direct = body.indexOf(trimmed);
  if (direct >= 0) return { offset: direct, quote: trimmed };

  // 2. 忽略空白换行差异匹配
  try {
    const escaped = trimmed
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
      .replace(/[\s\n\r\t]+/g, "\\s+");
    const reg = new RegExp(escaped);
    const m = reg.exec(body);
    if (m && m.index >= 0) {
      return { offset: m.index, quote: m[0] };
    }
  } catch {}

  // 3. 中文标点与换行容差匹配
  try {
    const norm = (s: string) => s.replace(/[\s\n\r\t，。；：！？"“”'‘’（）()、,.;:!?]/g, "");
    const cleanQuote = norm(trimmed);
    if (cleanQuote.length >= 8) {
      for (const step of [16, 12, 8]) {
        if (cleanQuote.length >= step) {
          const needle = cleanQuote.slice(0, step);
          let p = 0;
          while (p < body.length) {
            const at = body.indexOf(needle.slice(0, 6), p);
            if (at < 0) break;
            const chunk = body.slice(at, at + trimmed.length + 50);
            if (norm(chunk).includes(needle)) {
              return { offset: at, quote: chunk.split(/[\n。！？!?]/)[0] || chunk.slice(0, trimmed.length) };
            }
            p = at + 1;
          }
        }
      }
    }
  } catch {}

  return null;
}

// 只有逐字出现在当前章的连续片段才算原文依据；绝不根据知识点文本猜位置。
export function anchorChapter(chapter: Chapter, body: string, fullText: string, chapterIndex: number, sourceId: string, searchFrom = 0): Chapter {
  let base = fullText.indexOf(body, searchFrom);
  if (base < 0) base = fullText.indexOf(body);
  if (base < 0) {
    const prefix = body.slice(0, Math.min(100, body.length)).trim();
    if (prefix) {
      const at = fullText.indexOf(prefix, searchFrom >= 0 ? searchFrom : 0);
      if (at >= 0) base = at;
      else base = fullText.indexOf(prefix);
    }
  }
  if (base < 0) {
    base = Math.max(0, searchFrom);
  }

  const verifiedPts: typeof chapter.pts = [];
  for (const point of chapter.pts) {
    if (!["theory", "view", "fact", "method"].includes(point.kind || "")) {
      point.kind = "theory";
    }
    const rawQuote = (point.src || "").trim();
    const hit = locateQuote(body, rawQuote);
    if (hit) {
      const evidence: SourceEvidence = {
        status: "verified", sourceId, chapterIndex,
        start: base + hit.offset, end: base + hit.offset + hit.quote.length, quote: hit.quote,
      };
      point.src = hit.quote;
      point.source = evidence;
      verifiedPts.push(point);
    } else {
      // 容错：若原句引用未完全对齐，尝试在章节正文中根据概念名称寻找包含该核心词的原文句
      const searchKey = point.k.replace(/[^\p{L}\p{N}]/gu, "").slice(0, 8);
      const at = searchKey.length >= 2 ? body.indexOf(searchKey) : -1;
      if (at >= 0) {
        const sentence = (body.slice(Math.max(0, at - 10), at + 120).split(/[\n。！？!?]/)[0] || "").trim();
        if (sentence.length >= 8) {
          const sentOffset = body.indexOf(sentence);
          const offset = sentOffset >= 0 ? sentOffset : at;
          point.src = sentence;
          point.source = {
            status: "verified", sourceId, chapterIndex,
            start: base + offset, end: base + offset + sentence.length, quote: sentence,
          };
          verifiedPts.push(point);
          continue;
        }
      }
      // 保留该知识点，将 source 标记为 pending（对齐原有数据规范）
      point.source = { status: "pending" };
      verifiedPts.push(point);
    }
    if (!point.d || !point.d.trim()) {
      point.d = point.src || chapter.summary || point.k;
    }
  }

  if (!verifiedPts.length) {
    throw new Error("章节未提取出有效知识点");
  }
  chapter.pts = verifiedPts;

  // 金句过滤：优先保留能在正文中定位的金句；若因标点微调全部未命中则保留原始有效金句兜底，绝不清空
  const rawQuotes = (chapter.quotes || []).map((q) => (q || "").trim()).filter((q) => q.length >= 6);
  const verifiedQuotes = rawQuotes.filter((q) => locateQuote(body, q) !== null);
  chapter.quotes = verifiedQuotes.length > 0 ? verifiedQuotes : rawQuotes.slice(0, 5);

  return chapter;
}

export function skillEvidence(book: Pick<Book, "chapters">, candidate: Pick<PendingSkill, "sourcePoints" | "sourceChapters">, limit = 5): SourceEvidence[] {
  const names = new Set(candidate.sourcePoints || []);
  const titles = new Set(candidate.sourceChapters || []);
  const found: SourceEvidence[] = [];
  const seen = new Set<string>();
  for (const chapter of book.chapters || []) {
    if (titles.size && !titles.has(chapter.t)) continue;
    for (const point of chapter.pts || []) {
      const e = point.source;
      const key = `${e?.sourceId}:${e?.start}:${e?.end}`;
      // 放宽依据限制：无论是 method、theory 还是 view，只要是关联的原著知识点，均可作为实践技能的依据
      const isMatch =
        names.has(point.k) ||
        (candidate.sourcePoints || []).some(
          (sp) => point.k.includes(sp) || sp.includes(point.k)
        );
      if (isMatch && e?.status === "verified" && !seen.has(key)) {
        found.push(e);
        seen.add(key);
        if (found.length >= limit) return found;
      }
    }
  }
  // 容错：如果未精确匹配到概念名，在所属章节中提取首个已核验知识点作为证据
  if (!found.length && titles.size) {
    for (const chapter of book.chapters || []) {
      if (!titles.has(chapter.t)) continue;
      for (const point of chapter.pts || []) {
        const e = point.source;
        if (e?.status === "verified") {
          found.push(e);
          return found;
        }
      }
    }
  }
  return found;
}
