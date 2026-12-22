// 归一化：把 AI 可能用错的各种字段名，归一化到标准结构，并统一净化残留 Markdown 符号与套话前缀。
// 不依赖具体字段名，按「内容形态」识别（移植自 scripts/dissect.py normalize_chapter）。
import type { BookOverview, Chapter, Method, Point } from "./types";
import { sanitizeSourceText } from "./sourceQuality";

export function cleanAiText(raw: string): string {
  if (!raw) return "";
  return sanitizeSourceText(raw)
    // 移除 AI 习惯性包裹的 Markdown 加粗、下划线、行内反引号、行首 # 标题号
    .replace(/\*\*|__/g, "")
    .replace(/`([^`\n]+)`/g, "$1")
    .replace(/^\s*#{1,6}\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanStepText(raw: string): string {
  return cleanAiText(raw)
    .replace(/^(?:第[一二三四五六七八九十\d]+[步条项][：:、.\s]*|\d+[\.、)\）]\s*|[•·\-]\s*)/, "")
    .trim();
}

function cleanOverviewField(raw: string): string {
  return cleanAiText(raw)
    .replace(/^(?:这本书|本书)?(?:解决的是|主要解决|要回答的是|探讨的是|核心观点(?:包括|可列\S+点|有三)?|你能带走的是|读者可以学到)[：:]\s*/, "")
    .trim();
}

function firstStr(d: Record<string, unknown>, ...keys: string[]): string {
  for (const k of keys) {
    const v = d[k];
    if (typeof v === "string" && v.trim()) return cleanAiText(v);
  }
  return "";
}

function toStrings(d: Record<string, unknown>, ...keys: string[]): string[] | undefined {
  for (const k of keys) {
    const v = d[k];
    if (typeof v === "string" && v.trim()) return [cleanAiText(v)];
    if (Array.isArray(v)) {
      const ss = v
        .filter((x): x is string => typeof x === "string" && !!x.trim())
        .map((x) => cleanAiText(x))
        .filter(Boolean);
      if (ss.length) return ss;
    }
  }
  return undefined;
}

export function normalizeChapter(obj: unknown): Chapter {
  const o = (obj && typeof obj === "object" ? obj : {}) as Record<string, unknown>;
  const t = firstStr(o, "t", "title", "chapter", "chapter_title", "heading", "name");
  const summary = firstStr(o, "summary", "摘要", "brief", "chapter_summary");

  const pts: Point[] = [];
  let quotes: string[] = [];
  let actions: string[] = [];
  let cases: string[] = [];

  for (const [k, v] of Object.entries(o)) {
    if (!Array.isArray(v) || v.length === 0) continue;
    const kl = k.toLowerCase();

    if (v.every((x) => x && typeof x === "object")) {
      for (const item of v) {
        const it = item as Record<string, unknown>;
        let kk = firstStr(it, "k", "concept", "name", "title", "term", "point", "key", "概念", "名称", "知识点", "核心概念");
        let dd = firstStr(it, "d", "explanation", "desc", "description", "detail", "meaning", "content", "def", "definition", "analysis", "summary", "value", "说明", "解释", "定义", "内容", "解析");
        if (kk) {
          const rawKind = firstStr(it, "kind", "type", "类别", "类型");
          const src = firstStr(it, "src", "source", "evidence", "quote", "原文", "出处", "原句");
          // 兜底 1：若 AI 把「概念名：概念解释」塞进了同一个字段 k 中且 d 为空，自动拆分
          if (!dd) {
            const colonMatch = /^([^：:]{2,18})[：:]\s*(.{6,})$/s.exec(kk);
            if (colonMatch) {
              kk = colonMatch[1].trim();
              dd = colonMatch[2].trim();
            }
          }
          // 兜底 2：若 d 仍为空，回退采用原文依据 src 或全章摘要，确保概念说明绝不空白
          if (!dd && src) {
            dd = src;
          }
          let kind: Point["kind"] = "theory";
          const kl = (rawKind || "").toLowerCase().trim();
          if (kl === "method" || kl === "方法" || kl === "action" || kl === "行动") kind = "method";
          else if (kl === "view" || kl === "观点" || kl === "主张") kind = "view";
          else if (kl === "fact" || kl === "事实" || kl === "案例") kind = "fact";
          else kind = "theory";
          pts.push({ k: kk, d: dd, kind, src });
        }
      }
    } else if (v.every((x) => typeof x === "string")) {
      const strings = (v as string[]).map((s) => cleanAiText(s)).filter(Boolean);
      if (/(action|todo|step|practice|行动|清单)/.test(kl)) {
        actions = strings.map(cleanStepText).filter(Boolean);
      } else if (/(case|例|案例|example|故事)/.test(kl)) {
        cases = strings;
      } else if (/(quote|jin|摘|金句|原句|saying)/.test(kl)) {
        quotes = strings.map((s) => s.replace(/^[“"「『]+|[”"」』]+$/g, "").trim()).filter(Boolean);
      } else if (quotes.length === 0) {
        quotes = strings;
      }
    }
  }

  return { t, summary, pts, quotes, actions, cases };
}

export function normalizeOverview(obj: unknown): BookOverview {
  const o = (obj && typeof obj === "object" ? obj : {}) as Record<string, unknown>;
  const problem = cleanOverviewField(firstStr(o, "problem", "问题", "solve", "解决", "issue"));
  const insight = cleanOverviewField(firstStr(o, "insight", "观点", "核心", "idea", "key", "主张"));
  const learn = cleanOverviewField(firstStr(o, "learn", "学到", "收获", "gain", "takeaway", "收益"));
  return { problem, insight, learn };
}

export function normalizeMethods(obj: unknown): Method[] {
  const arr = Array.isArray(obj) ? obj : obj && typeof obj === "object" ? [obj] : [];
  const out: Method[] = [];
  for (const item of arr) {
    const it = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
    const name = firstStr(it, "name", "方法", "title", "method");
    if (!name) continue;
    const scene = toStrings(it, "scene", "场景", "适用", "when");
    const steps = toStrings(it, "steps", "步骤", "操作", "how", "流程")?.map(cleanStepText).filter(Boolean);
    const boundary = firstStr(it, "boundary", "边界", "局限", "不适用", "limit");
    const sourcePoints = toStrings(it, "sourcePoints", "来源知识点");
    out.push({ name, scene, steps, boundary, sourcePoints });
  }
  return out;
}

// 从 AI 返回内容里稳健地抽出 JSON 对象/数组。
export function extractJson(s: string): any {
  let x = s.trim();
  x = x.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  const start = x.indexOf("{") === -1 ? x.indexOf("[") : x.indexOf("{");
  const end = Math.max(x.lastIndexOf("}"), x.lastIndexOf("]"));
  if (start !== -1 && end !== -1 && end > start) x = x.slice(start, end + 1);
  return JSON.parse(x);
}
