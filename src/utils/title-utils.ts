/**
 * 日月同辉 (SunMoonGlow) - 标题副本命名工具
 *
 * 本模块只包含不读取模块级状态的纯函数，用于生成「副本 / 副本N」标题。
 */

/** 去掉标题开头或末尾已有的「(副本N)」标记，得到基础标题 */
export function copyBaseTitle(title: string): string {
  return String(title || '')
    .replace(/^(?:\s*[（(]副本\d*[)）]\s*)+/, '')
    .replace(/(?:\s*[（(]副本\d*[)）])+\s*$/, '')
    .trim();
}

/** 在给定标题集合中生成不重复的下一个副本标题（统一前置为「(副本) 原文案」） */
export function nextCopyTitle(title: string, titles: string[]): string {
  const base = copyBaseTitle(title);
  const copies = titles.map(value => String(value || '').trim()).filter(value => copyBaseTitle(value) === base);
  if (!copies.includes(`(副本) ${base}`)) return `(副本) ${base}`;
  let number = 1;
  while (copies.includes(`(副本${number}) ${base}`)) number++;
  return `(副本${number}) ${base}`;
}
