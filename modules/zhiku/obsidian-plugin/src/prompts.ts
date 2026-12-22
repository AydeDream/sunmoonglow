// 插件构建时将网页端使用的同一份提示词和领域规则打包进 main.js。
import rawPrompts from "../../prompts/dissect.md";
import domainData from "../../dissect-domains.json";

function section(start: string, end: string): string {
  const at = rawPrompts.indexOf(start);
  if (at < 0) throw new Error(`拆书模板缺少 ${start}`);
  const from = at + start.length;
  const until = end ? rawPrompts.indexOf(end, from) : -1;
  return rawPrompts.slice(from, until < 0 ? undefined : until).trim();
}

export const DISSECT_SYSTEM = section("## 一、系统角色", "## 二、");
export const DISSECT_META = section("## 二、全书元数据模板", "## 三、");
export const DISSECT_CHAPTER = section("## 三、分章拆解模板", "## 四、");
export const DISSECT_OVERVIEW = section("## 四、全书总览模板", "## 五、");
export const DISSECT_METHODS = section("## 五、方法应用模板", "");

export interface Domain {
  id: string;
  name: string;
  emoji: string;
  keywords: string[];
  dimension: string;
}

export const DOMAINS: Domain[] = domainData.domains;

function scoreDomains(text: string): Array<{ domain: Domain; score: number }> {
  return DOMAINS.filter(d => d.id !== "general")
    .map(domain => ({ domain, score: domain.keywords.reduce((n, kw) => n + (kw && text.includes(kw) ? (kw.length >= 4 ? 2 : 1) : 0), 0) }))
    .filter(x => x.score > 0)
    .sort((a, b) => b.score - a.score);
}

export function matchDomain(title: string, sample: string): Domain {
  return scoreDomains(`${title} ${sample}`)[0]?.domain || DOMAINS.find(d => d.id === "general")!;
}

// 按每章实际内容选维度；分数接近时允许两个学科同时指导拆解。
export function matchChapterDomains(title: string, sample: string, fallback: Domain): Domain[] {
  const ranked = scoreDomains(`${title} ${sample.slice(0, 4000)}`);
  if (!ranked.length) return [fallback];
  const top = ranked[0].score;
  const selected = ranked.filter(x => x.score >= 2 && x.score >= Math.max(2, top * 0.6)).slice(0, 2).map(x => x.domain);
  return selected.length ? selected : [ranked[0].domain];
}

export function chapterPromptFor(domains: Domain | Domain[]): string {
  const list = Array.isArray(domains) ? domains : [domains];
  const dimensions = list.map(d => d.dimension).filter(Boolean).join("\n");
  return dimensions ? `${dimensions}\n\n${DISSECT_CHAPTER}` : DISSECT_CHAPTER;
}
