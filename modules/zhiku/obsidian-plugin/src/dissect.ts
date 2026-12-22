// 与 scripts/dissect.py 共用 prompts/dissect.md 和 dissect-domains.json 的拆书流程。
import { chatCompletion, AIRequestError, AISettings } from "./ai";
import { DISSECT_SYSTEM, DISSECT_META, DISSECT_OVERVIEW, DISSECT_METHODS, matchDomain, matchChapterDomains, chapterPromptFor } from "./prompts";
import { extractJson, normalizeChapter, normalizeOverview, normalizeMethods } from "./normalize";
import type { Book, BookOverview, Chapter, Method } from "./types";
import { assertReadable, sanitizeSourceText } from "./sourceQuality";
import { anchorChapter, skillEvidence } from "./sourceEvidence";
import { splitByToc, splitByTocCount, splitUniform, autoExtractChapters, extractTocTitles, extractPrintedToc, splitByPrintedToc, mergeTinyChapters, verifyAndRepairChapterCoverage } from "./structure";

const MAX_CHARS_PER_CHAPTER = 14000;
const TOC_SCAN_CHARS = 40000;
export type ProgressFn = (msg: string) => void;

/**
 * 按自然段或句末标点切分超长章节，绝不从句子正中间硬劈
 */
function splitChapterIntoParts(fullBody: string, maxChars = MAX_CHARS_PER_CHAPTER): Array<{ text: string; offset: number }> {
  if (!fullBody) return [];
  if (fullBody.length <= maxChars) return [{ text: fullBody, offset: 0 }];
  const parts: Array<{ text: string; offset: number }> = [];
  let cursor = 0;
  while (cursor < fullBody.length) {
    if (fullBody.length - cursor <= maxChars) {
      parts.push({ text: fullBody.slice(cursor), offset: cursor });
      break;
    }
    const windowEnd = cursor + maxChars;
    const minCut = cursor + Math.floor(maxChars * 0.65);
    let cut = fullBody.lastIndexOf("\n\n", windowEnd);
    if (cut < minCut) cut = fullBody.lastIndexOf("\n", windowEnd);
    if (cut < minCut) {
      for (const punc of ["。", "！", "？", "；", ".", "!", "?"]) {
        const at = fullBody.lastIndexOf(punc, windowEnd);
        if (at >= minCut) {
          cut = at + 1;
          break;
        }
      }
    }
    if (cut <= cursor) cut = windowEnd;
    parts.push({ text: fullBody.slice(cursor, cut), offset: cursor });
    cursor = cut;
  }
  return parts;
}

export interface DissectCheckpoint {
  version: 2;
  sourceId: string;
  stage?: string;
  updatedAt?: string;
  total?: number;
  error?: string;
  meta?: any;
  chapters: Record<string, { title: string; bodyHash: string; chapter: Chapter }>;
  overview?: BookOverview;
  methods?: Method[];
}

export interface DissectStorage {
  load: (sourceId: string) => Promise<DissectCheckpoint | null>;
  save: (sourceId: string, checkpoint: DissectCheckpoint) => Promise<void>;
  saveSource: (sourceId: string, text: string) => Promise<void>;
}

export async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest)).map(n => n.toString(16).padStart(2, "0")).join("");
}

async function withRetry<T>(fn: () => Promise<T>, retries = 2, label = ""): Promise<T> {
  let lastErr: unknown;
  for (let i = 0; i <= retries; i++) {
    try { return await fn(); }
    catch (e) {
      lastErr = e;
      // Invalid or rejected content will not succeed by resending the same request.
      if (e instanceof AIRequestError && e.status >= 400 && e.status < 500 && e.status !== 429) break;
      if (i < retries) await new Promise(r => setTimeout(r, 800 * (i + 1)));
    }
  }
  throw new Error(`${label}${lastErr instanceof Error ? lastErr.message : String(lastErr)}`);
}

function buildBookDigest(title: string, author: string, domainName: string, chapters: Chapter[]): string {
  const lines: string[] = [];
  const perChapter = Math.max(100, Math.floor(14000 / Math.max(1, chapters.length)));
  for (const c of chapters) {
    lines.push(`## ${c.t}`);
    const points = c.pts || [];
    const selected = [...points.filter(p => p.kind === "method").slice(0, 5), ...points.filter(p => p.kind !== "method").slice(0, 3)];
    const pts = selected.map(p => `${p.k}：${p.d}`).join("；");
    const summary = [pts, (c.summary || "").slice(0, Math.max(50, Math.floor(perChapter / 2))), (c.actions || [])[0] || ""].filter(Boolean).join("；");
    if (summary) lines.push(summary.slice(0, perChapter));
  }
  return `书名：《${title}》\n作者：${author}\n领域：${domainName}\n\n===== 全书章节摘要 =====\n${lines.join("\n")}`;
}

export async function dissectText(
  fullText: string, fallbackTitle: string, s: AISettings, progress?: ProgressFn, storage?: DissectStorage, shouldCancel?: () => boolean,
  skipRejectedChapterIndex = -1
): Promise<Book> {
  const cleanedFull = sanitizeSourceText(fullText);
  assertReadable(cleanedFull);
  const text = cleanedFull.replace(/\n{3,}/g, "\n\n").trim();
  const sourceId = await sha256(text);
  await storage?.saveSource(sourceId, text);
  const loaded = await storage?.load(sourceId);
  const cache: DissectCheckpoint = loaded?.version === 2 && loaded.sourceId === sourceId
    ? loaded : { version: 2, sourceId, chapters: {} };
  const checkpoint = async (stage: string, error?: unknown): Promise<void> => {
    cache.stage = stage;
    cache.updatedAt = new Date().toISOString();
    if (error) cache.error = error instanceof Error ? error.message : String(error);
    else delete cache.error;
    await storage?.save(sourceId, cache);
  };
  await checkpoint("init");
  progress?.(`全文 ${text.length} 字符，正在读取目录…`);

  const head = text.slice(0, TOC_SCAN_CHARS);
  const scannedToc = extractTocTitles(text);
  const printedToc = extractPrintedToc(text);
  let parsed = cache.meta;
  if (!parsed) {
    try {
      const tocHint = (printedToc?.titles || scannedToc).slice(0, 120).join(" / ");
      parsed = await withRetry(async () => {
        const resp = await chatCompletion(s, [
          { role: "system", content: DISSECT_SYSTEM },
          { role: "user", content: `下面是这本书的开头部分（可能含目录页）以及全书扫描到的章节标题候选。\n${DISSECT_META}\n\n另外，请结合可见目录与全书章节候选提取出完整的【章节标题列表】，按顺序返回。\n请严格按如下 JSON 输出：\n{"meta":{"title":"书名","author":"作者"},"toc":["章标题1"]}\n\n===== 全书章节标题候选 =====\n${tocHint || "（无）"}\n\n===== 正文开头 =====\n${head}` },
        ], { json: true, maxTokens: 3000 });
        const obj = extractJson(resp);
        if (!obj || typeof obj !== "object" || Array.isArray(obj)) throw new Error("元数据不是 JSON 对象");
        return obj;
      }, 2, "读取目录失败：");
      cache.meta = parsed;
      await checkpoint("structure");
    } catch (e) { await checkpoint("structure", e); throw e; }
  }
  const meta = parsed.meta ?? parsed;
  const rawToc: string[] = Array.isArray(parsed.toc) ? parsed.toc : [];

  // 合并与补全目录：若全书扫描到的章节显著多于开头截取的 rawToc（如无目录页的长篇传记），且不破坏核心章节结构时，优先采用全书完整章节序列
  const rawHasCoreChapters = rawToc.some((t) => /第[一二三四五六七八九十百\d]{1,3}[部卷章篇]/.test(t));
  const scannedHasCoreChapters = scannedToc.some((t) => /第[一二三四五六七八九十百\d]{1,3}[部卷章篇]/.test(t));

  let toc: string[] = printedToc?.titles.length
    ? printedToc.titles
    : (scannedToc.length > rawToc.length * 1.25 && scannedToc.length >= 6 && (!rawHasCoreChapters || scannedHasCoreChapters))
    ? scannedToc
    : rawToc.length >= 2
    ? rawToc.map((t) => {
        const clean = t.trim();
        const fullMatch = scannedToc.find((st) => st.length > clean.length && st.startsWith(clean));
        return fullMatch || clean;
      })
    : scannedToc;

  if (rawToc.length >= 2 && scannedToc.length > 0) {
    const frontItems = scannedToc.filter((st) => /^(译序|序言|前言|导言|自序|引言|序)$/.test(st.replace(/\s+/g, "")));
    const missingFront = frontItems.filter(
      (fi) => !toc.some((existing) => existing.replace(/\s+/g, "") === fi.replace(/\s+/g, ""))
    );
    if (missingFront.length > 0) {
      toc = [...missingFront, ...toc];
    }
  }

  const title: string = meta.title || fallbackTitle;
  const author: string = meta.author || "未知作者";
  const domain = matchDomain(title + " " + author, head.slice(0, 4000));
  progress?.(`《${title}》 · ${author} · 共 ${toc.length} 章 · 领域识别：${domain.name}`);

  let chaptersText = printedToc ? splitByPrintedToc(text) : [];
  if (chaptersText.length >= 3) progress?.(`已按原书纸面目录定位 ${chaptersText.length} 个阅读章节`);
  if (chaptersText.length < 3) chaptersText = splitByToc(text, toc);
  if (chaptersText.length < 2 || (toc.length >= 4 && chaptersText.length < Math.ceil(toc.length * 0.6))) {
    const automatic = autoExtractChapters(text);
    if (automatic.length > chaptersText.length) chaptersText = automatic;
  }
  if (toc.length >= 5 && chaptersText.length < Math.max(3, toc.length * 0.5)) {
    const uniform = splitByTocCount(text, toc);
    if (uniform.length > chaptersText.length) chaptersText = uniform;
  }
  // 短篇题页与其后的正文合并，并执行首尾漏章、目录残余与尾章吞并的完整性自检修复
  chaptersText = verifyAndRepairChapterCoverage(text, mergeTinyChapters(chaptersText));
  if (chaptersText.length === 0) {
    chaptersText = splitUniform(text, 5);
    progress?.("未匹配到目录，按均匀分块处理");
  }
  cache.total = chaptersText.length;
  await checkpoint("chapters");

  const chapters: Chapter[] = [];
  let searchFrom = 0;
  for (let i = 0; i < chaptersText.length; i++) {
    if (shouldCancel?.()) {
      throw new Error("拆解已取消。已完成的章节进度已自动保存，重新拆解时将从断点处继续。");
    }
    const [ct, fullBody] = chaptersText[i];
    let base = text.indexOf(fullBody, searchFrom);
    if (base < 0) base = text.indexOf(fullBody);
    if (base < 0) {
      const prefix = fullBody.slice(0, Math.min(100, fullBody.length)).trim();
      if (prefix) {
        const at = text.indexOf(prefix, searchFrom >= 0 ? searchFrom : 0);
        if (at >= 0) base = at;
        else base = text.indexOf(prefix);
      }
    }
    if (base < 0) {
      base = Math.max(0, searchFrom);
    }
    searchFrom = base + fullBody.length;
    const bodyHash = await sha256(fullBody);
    const cached = cache.chapters[String(i)];
    if (cached?.title === ct && cached.bodyHash === bodyHash && cached.chapter?.t) {
      chapters.push(cached.chapter);
      progress?.(`已恢复第 ${i + 1}/${chaptersText.length} 章「${ct}」`);
      continue;
    }
    const parts = splitChapterIntoParts(fullBody, MAX_CHARS_PER_CHAPTER);
    if (!parts.length) throw new Error(`第 ${i + 1} 章正文为空，未保存拆解结果`);
    progress?.(`正在拆第 ${i + 1}/${chaptersText.length} 章「${ct}」…`);
    try {
      const ch: Chapter = { t: ct, domains: [], summary: "", pts: [], cases: [], quotes: [], actions: [] };
      for (let partIndex = 0; partIndex < parts.length; partIndex++) {
        const { text: body, offset: partOffset } = parts[partIndex];
        const promptBody = body.replace(/\[\[FIG:[^\]]+\]\]/g, "").trim() || body;
        const partDomains = matchChapterDomains(ct, promptBody, domain);
        for (const d of partDomains) if (!ch.domains!.includes(d.id)) ch.domains!.push(d.id);
        const part = await withRetry(async () => {
          const resp = await chatCompletion(s, [
            { role: "system", content: DISSECT_SYSTEM },
            { role: "user", content: `${chapterPromptFor(partDomains)}\n\n===== 章标题 =====\n${ct}（正文第 ${partIndex + 1}/${parts.length} 段）\n===== 章节正文 =====\n${promptBody}` },
          ], { json: true, maxTokens: 8000 });
          const result = normalizeChapter(extractJson(resp));
          // 短序言/短章节兜底：若 AI 只生成了摘要而未列出 pts，自动将摘要转化为核心要义卡片，避免整本书拆解中断
          if (!result.pts.length && result.summary) {
            const firstSentence = (promptBody.split(/[。！？!?\n]/).find((s) => s.trim().length >= 8) || promptBody.slice(0, 60)).trim();
            result.pts.push({
              k: ct.replace(/^第[一二三四五六七八九十百\d]+[章节篇部]\s*/, "").slice(0, 14) || "本章核心要义",
              d: result.summary,
              kind: "view",
              src: firstSentence,
            });
          }
          if (!result.pts.length) throw new Error("章节未提取知识点，不能保存为空章");
          if (!result.t) result.t = ct;
          return anchorChapter(result, body, text, i, sourceId, base + partOffset);
        }, 3, `第 ${i + 1} 章第 ${partIndex + 1} 段拆解失败：`);
        ch.summary = [ch.summary, part.summary].filter(Boolean).join(" ");
        ch.pts.push(...part.pts);
        ch.cases!.push(...(part.cases || []));
        ch.quotes!.push(...(part.quotes || []));
        ch.actions!.push(...(part.actions || []));
      }
      ch.pts = ch.pts.filter((p, n, all) => all.findIndex(x => x.k === p.k && x.src === p.src) === n);
      chapters.push(ch);
      cache.chapters[String(i)] = { title: ct, bodyHash, chapter: ch };
      await checkpoint(`chapter:${i + 1}`);
      progress?.(`第 ${i + 1}/${chaptersText.length} 章「${ct}」完成：${ch.pts.length} 个核心知识点 / ${(ch.quotes || []).length} 条金句`);
    } catch (e) {
      if (i === skipRejectedChapterIndex && /Content Exists Risk|内容被服务商审核拒绝/i.test(String((e as Error).message || e))) {
        const skipped: Chapter = {
          t: ct, pts: [], cases: [], quotes: [], actions: [],
          summary: "本章因 AI 服务商拒绝处理而未完成拆解；原文仍可在阅读页查看。",
          skippedReason: "AI 服务商拒绝处理本章",
        };
        chapters.push(skipped);
        cache.chapters[String(i)] = { title: ct, bodyHash, chapter: skipped };
        await checkpoint(`chapter:${i + 1}`);
        progress?.(`第 ${i + 1}/${chaptersText.length} 章「${ct}」已标记为未拆解，继续处理后续章节`);
        continue;
      }
      await checkpoint(`chapter:${i + 1}`, e);
      throw new Error(`第 ${i + 1} 章「${ct}」拆解失败；进度已保存，重试会从本章继续。${(e as Error).message}`);
    }
  }

  const digest = buildBookDigest(title, author, domain.name, chapters);
  let overview = cache.overview;
  if (!overview) {
    progress?.(`全书各章拆解完毕，正在提炼「三问总览」…`);
    try {
      overview = await withRetry(async () => {
        const resp = await chatCompletion(s, [
          { role: "system", content: DISSECT_SYSTEM },
          { role: "user", content: `${DISSECT_OVERVIEW}\n\n${digest}` },
        ], { json: true, maxTokens: 3000 });
        const parsedOverview = extractJson(resp);
        const result = normalizeOverview(parsedOverview?.overview ?? parsedOverview);
        if (!result.insight) throw new Error("总览缺少核心观点");
        return result;
      }, 2, "总览生成失败：");
      cache.overview = overview;
      await checkpoint("overview");
    } catch (e) { await checkpoint("overview", e); throw e; }
  }
  let methods = cache.methods;
  if (!methods) {
    progress?.(`正在提炼全书可落地「实践方法论」…`);
    try {
      methods = await withRetry(async () => {
        const resp = await chatCompletion(s, [
          { role: "system", content: DISSECT_SYSTEM },
          { role: "user", content: `${DISSECT_METHODS}\n\n${digest}` },
        ], { json: true, maxTokens: 4000 });
        const parsedMethods = extractJson(resp);
        if (!parsedMethods || !Array.isArray(parsedMethods.methods)) throw new Error("方法输出缺少 methods 数组");
        const rawMethods = normalizeMethods(parsedMethods.methods)
          .slice(0, 8)
          .map(method => ({ ...method, sourceEvidence: skillEvidence({ chapters }, method) }));
        const verifiedMethods = rawMethods.filter(method => method.sourceEvidence.length > 0);
        if (verifiedMethods.length > 0 || rawMethods.length === 0) return verifiedMethods;
        // 兜底：若 AI 填写的来源概念名与章节概念名存在细微出入，自动绑定全书首个已核验依据，绝不把整本书的方法论删空
        const fallbackEv = chapters.flatMap(c => c.pts || []).map(p => p.source).find(e => e?.status === "verified");
        return fallbackEv ? rawMethods.map(m => ({ ...m, sourceEvidence: [fallbackEv] })) : rawMethods;
      }, 2, "方法生成失败：");
      cache.methods = methods;
      await checkpoint("methods");
    } catch (e) { await checkpoint("methods", e); throw e; }
  }
  await checkpoint("complete");
  return {
    id: "b" + sourceId.slice(0, 16), title, author, domain: domain.id,
    source: { id: sourceId, path: `sources/${sourceId}.txt` },
    color: meta.color || "linear-gradient(135deg,#c47a5a,#b03a2e)",
    nodeColor: meta.nodeColor || "#c47a5a",
    persona: meta.persona || { emoji: "📘", voice: author },
    chapters, overview, methods,
    rawChapters: chaptersText,
  };
}
