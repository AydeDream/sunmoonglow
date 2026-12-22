// 拆书后处理：把一本书的拆解成果蒸馏成「技能候选」。
// 移植自 scripts/post_dissect.py，两端逻辑保持一致；产出写入 book.pending，等待用户确认。
import type { Book, BookPending, PendingSkill, SkillPersona } from "./types";
import { extractJson } from "./normalize";
import { skillEvidence } from "./sourceEvidence";

/** 调用 AI 并返回原始文本；失败时抛错（由本模块负责重试与精简降级） */
export type CallAIJson = (system: string, user: string, maxTokens: number) => Promise<string>;

import postPrompts from "../../prompts/post_dissect.json";
const SKILL_SYSTEM = postPrompts.skillSystem;
const SKILL_SCHEMA = postPrompts.skillSchema;

/* ---------- 小工具（对齐 post_dissect.py 的 _s / _l / pick） ---------- */
function s(v: unknown, max = 200): string {
  return String(v ?? "").trim().slice(0, max);
}
function list(v: unknown, maxn = 6, each = 120): string[] {
  let arr: unknown[] = [];
  if (typeof v === "string") arr = v.split(/[\n；;]+/);
  else if (Array.isArray(v)) arr = v;
  const out: string[] = [];
  for (const x of arr) {
    const t = s(x, each);
    if (t && !out.includes(t)) out.push(t);
  }
  return out.slice(0, maxn);
}
function pick(d: unknown, ...keys: string[]): unknown {
  if (!d || typeof d !== "object") return undefined;
  const o = d as Record<string, unknown>;
  for (const k of keys) {
    const v = o[k];
    if (v !== undefined && v !== null && v !== "" && !(Array.isArray(v) && v.length === 0)) return v;
  }
  return undefined;
}

/* ---------- 内容摘要 ---------- */
export function bookDigest(book: Book): string {
  const ov = book.overview || {};
  const lines: string[] = [`【书名】${book.title || ""}`, `【作者】${book.author || ""}`];
  if (ov.problem) lines.push(`【这本书解决什么问题】${ov.problem}`);
  if (ov.insight) lines.push(`【核心观点】${ov.insight}`);
  if (ov.learn) lines.push(`【能学到什么】${ov.learn}`);

  const methods = book.methods || [];
  if (methods.length) {
    lines.push("", "【拆书阶段提取的「方法应用」】");
    methods.forEach((m, i) => {
      lines.push(`${i + 1}. ${m.name || ""}`);
      if (m.scene?.length) lines.push(`   场景：${list(m.scene, 4, 80).join("；")}`);
      if (m.steps?.length) lines.push(`   步骤：${list(m.steps, 8, 100).join("；")}`);
      if (m.boundary) lines.push(`   边界：${s(m.boundary, 200)}`);
    });
  }

  lines.push("", "【各章核心知识点】");
  (book.chapters || []).forEach((ch, ci) => {
    lines.push(`第${ci + 1}章 ${ch.t || ""}`);
    for (const p of ch.pts || []) {
      let seg = `- ${s(p.k, 40)}（类别：${p.kind || "待核验"}）：${s(p.d, 130)}`;
      if (p.one) seg += `（人话版：${s(p.one, 60)}）`;
      if (p.source?.status === "verified") seg += `（原文依据：${s(p.source.quote, 90)}）`;
      lines.push(seg);
    }
    for (const a of list(ch.actions, 4, 90)) lines.push(`  行动：${a}`);
  });
  return lines.join("\n").slice(0, 14000);
}

/* ---------- 归一化（应对弱模型的字段漂移） ---------- */
function normalizeSkill(raw: unknown, authorShort: string, bookTitle: string): PendingSkill | null {
  if (!raw || typeof raw !== "object") return null;
  const name = s(pick(raw, "name", "标题", "技能名", "技能名称"), 24);
  const steps = list(pick(raw, "steps", "步骤", "操作步骤"), 6, 130);
  const when = list(pick(raw, "when", "场景", "适用场景", "scenes"), 4, 80);
  const criteria = list(pick(raw, "criteria", "完成标准", "标准"), 4, 90);
  const boundary = list(pick(raw, "boundary", "边界", "限制", "使用限制", "使用边界"), 4, 110);
  if (!name || !steps.length || !when.length || !criteria.length || !boundary.length) return null;

  const pRaw = (pick(raw, "persona") as Record<string, unknown>) || {};
  const persona: SkillPersona = {
    emoji: s(pick(pRaw, "emoji") || pick(raw, "icon", "图标"), 4) || "🧭",
    voice: authorShort || s(pick(pRaw, "voice", "称呼"), 20),
    line: s(pick(pRaw, "line", "口头禅", "主张"), 30),
  };
  const icon = s(pick(raw, "icon", "图标"), 4) || persona.emoji || "🧭";

  const inputRaw = pick(raw, "input", "输入");
  const inputObj = (inputRaw && typeof inputRaw === "object" ? inputRaw : {}) as Record<string, unknown>;

  let prompt = s(pick(raw, "prompt", "提示词", "指令"), 900);
  if (prompt.length < 40) {
    prompt =
      `你是《${bookTitle}》作者 ${authorShort} 风格的思考者。请依据「${name}」的方法帮用户分析他的问题。` +
      `按这些步骤引导：${steps.join("；")}。先点破问题的关键，再一步步给出具体、可执行的建议，最后指出适用的边界。用中文回答，口语化，可用 Markdown 排版。`;
  }

  return {
    name,
    icon: icon.length > 4 ? "🧭" : icon,
    category: s(pick(raw, "category", "分类", "场景分组"), 12) || "书里方法",
    trigger: s(pick(raw, "trigger", "触发语", "触发"), 26),
    desc: s(pick(raw, "desc", "description", "作用", "核心作用", "说明"), 90),
    when,
    steps,
    criteria,
    boundary,
    input: {
      label: s(pick(inputObj, "label", "名称", "标题"), 12) || "你的具体情况",
      ph: s(pick(inputObj, "ph", "placeholder", "示例", "提示"), 60) || "例如：说说你现在的处境…",
    },
    prompt,
    persona,
    sourceChapters: list(pick(raw, "sourceChapters", "来源章节", "来源"), 5, 50),
    sourcePoints: list(pick(raw, "sourcePoints", "来源知识点"), 8, 40),
    rationale: s(pick(raw, "rationale", "理由", "为什么"), 110),
  };
}

/** AI 调用的解析容错：失败后追加「更精简」指示重试一次 */
async function callAIParsed(system: string, user: string, maxTokens: number, callAI: CallAIJson): Promise<any> {
  const attempts = [
    user,
    user + "\n\n（请压缩每项文字，聚焦输出最核心的 3~6 个实战技能候选，确保 JSON 可解析；严格控制质量与数量，严禁琐碎罗列。）",
  ];
  let lastErr: unknown = null;
  for (const attempt of attempts) {
    try {
      const raw = await callAI(system, attempt, maxTokens);
      return extractJson(raw);
    } catch (e) {
      lastErr = e;
    }
  }
  throw new Error("AI 输出无法解析：" + ((lastErr as Error)?.message || String(lastErr)));
}

export function isPureChapterTitle(title: string): boolean {
  const s = String(title || "").trim();
  if (!s) return true;
  if (/^第[一二三四五六七八九十百0-9]+[章节部分卷篇]?$/i.test(s)) return true;
  if (/^(Chapter|Part|Section|Volume)\s*\d+$/i.test(s)) return true;
  return false;
}

/** 对一本书运行后处理，返回 pending 候选（不写文件，由调用方落盘） */
export async function runPostDissect(
  book: Book,
  existingSkillNames: string[],
  callAI: CallAIJson
): Promise<BookPending> {
  const authorRaw = book.author || "";
  const authorFirst = authorRaw.split(/[/・、,，]/)[0]?.trim() || "";
  const authorShort = (book.persona?.voice || "").trim() || authorFirst;
  const digest = bookDigest(book);

  // 1. 技能候选
  const skillUser =
    `已有技能清单（不要重复）：${existingSkillNames.join("、") || "（暂无）"}\n\n` +
    `===== 以下是《${book.title}》的拆解成果 =====\n${digest}\n\n${SKILL_SCHEMA}`;
  const parsedSkills = await callAIParsed(SKILL_SYSTEM, skillUser, 8000, callAI);
  const skillsList: unknown[] = Array.isArray(parsedSkills?.skills) ? parsedSkills.skills : [];
  const cands: PendingSkill[] = [];
  const seen = new Set<string>();
  const MAX_SKILL_CANDIDATES = 6;
  for (const raw of skillsList) {
    if (cands.length >= MAX_SKILL_CANDIDATES) break;
    const c = normalizeSkill(raw, authorShort, book.title);
    if (c && !seen.has(c.name)) {
      if (isPureChapterTitle(c.name)) continue;
      c.sourceEvidence = skillEvidence(book, c);
      seen.add(c.name);
      cands.push(c);
    }
  }

  return {
    kind: "post-dissect",
    v: 1,
    createdAt: new Date().toISOString(),
    model: "plugin-ai",
    skills: cands,
  };
}

/** AI 未产出新候选时，从本书已保存的拆书方法、核心洞见或核心知识点中恢复高质量的实战候选技能。 */
export function fallbackSkillsFromMethods(book: Book, existingSkillNames: string[] = []): PendingSkill[] {
  const existing = new Set(existingSkillNames.map((name) => name.trim()));
  const fallbackIcons = ["🧭", "⚡", "🎯", "🔍", "🛠", "📐"];
  const voice = (book.persona?.voice || book.author || "本书作者").split(/[/・、,，]/)[0].trim();
  const candidates: PendingSkill[] = [];
  const methods = book.methods || [];

  // 1. 优先使用已提取的方法（若名称不是纯章节序号，最多 6 项）
  if (methods.length) {
    for (let idx = 0; idx < methods.length; idx++) {
      if (candidates.length >= 6) break;
      const method = methods[idx];
      const name = String(method.name || "").trim();
      if (!name || existing.has(name) || isPureChapterTitle(name)) continue;
      const evidence = (method.sourceEvidence || []).filter((item) => item.status === "verified" || item.quote);
      const effectiveEvidence = evidence.length ? evidence : (method.sourceEvidence || []);
      const steps = method.steps && method.steps.length ? method.steps.slice(0, 6) : ["明确当前核心问题", "按照书中方法逐步推演", "制定可落地的下一步行动"];
      const when = method.scene && method.scene.length ? method.scene.slice(0, 4) : ["遇到适合使用本方法的实际问题时"];
      const boundary = method.boundary ? [method.boundary] : ["结合实际情境使用，不要机械套用"];
      const icon = fallbackIcons[idx % fallbackIcons.length];
      candidates.push({
        name,
        icon,
        category: "书里方法",
        trigger: when[0],
        desc: `适用于：${when.slice(0, 2).join("；")}`.slice(0, 90),
        when,
        steps,
        criteria: ["按步骤完成操作，并形成可执行的下一步"],
        boundary,
        input: { label: "你的具体情况", ph: `说说你想用「${name}」解决的问题…` },
        prompt: `请依据《${book.title}》中「${name}」的方法，结合用户的情况逐步分析。步骤：${steps.join("；")}。说明适用边界：${boundary[0]}。`,
        persona: { emoji: icon, voice, line: (book.overview?.insight || "").replace(/\*\*|__/g, "").slice(0, 30) },
        sourcePoints: method.sourcePoints || [],
        sourceEvidence: effectiveEvidence.slice(0, 5),
        rationale: "根据本书已保存的拆书方法提炼",
      });
      existing.add(name);
    }
  }

  // 严格遵循“宁缺毋滥、最多 8 项”原则：如果本书（如纯文学小说、散文、纯理论）确实无明确可落地的实操方法论，绝不强行凑数。
  return candidates.slice(0, 8);
}
