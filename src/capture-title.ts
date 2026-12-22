/** 从随手记录的正文提取简短主题，保留用户手动填写的标题。 */
const DATE_ONLY = /^(?:(?:20\d{2})[年./-])?\s*\d{1,2}\s*(?:月|[./-])\s*\d{1,2}\s*(?:日|号)?$/;
const GENERIC_OPENING = /^(?:我(?:还)?有(?:一?个)?想法|我想到(?:了)?(?:一?个)?(?:想法|点子)|一个想法|有个想法|突然想到|我的灵感|灵感是|想法是|随手记(?:录)?|关于)(?:[\s，,：:。！!]*)(?:(?:是)?关于|就是|是)?[\s，,：:]*/;

/** 正文里允许存在行内 HTML（颜色/高亮/对齐），提取标题前必须先剥掉标签，否则标题会变成 <span style=…> */
const ENTITY_MAP: Record<string, string> = {
  '&nbsp;': ' ', '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'"
};

/**
 * 从 Word / WPS 复制的富文本里，剥离掉所有「非正文」配置块的纯文本提取。
 *
 * 覆盖的脏数据形态（否则会泄漏成乱码，如
 * `1111MicrosoftInternetExplorer402DocumentNotSpecified7.8 磅Normal0`）：
 *  - HTML 注释与 Word 条件注释 `<!--[if gte mso 9]>...<![endif]-->`（含跨行）
 *  - `<xml>…</xml>`、`<style>…</style>`、`<script>…</script>`、`<head>…</head>`、
 *    `<title>…</title>`、`<noscript>…</noscript>` 及内部全部内容
 *  - 带 Office 命名空间的标签（`w:*`、`o:*`、`m:*`、`v:*`，如 `<o:p>`、`<w:sectPr>`）
 *  - `<!--StartFragment-->` / `<!--EndFragment-->` 及 `<link>` / `<meta>`
 *
 * 按「先删块，再删单标签，最后解码实体并折叠空白」的固定顺序执行，
 * 保证已保存的旧手稿无需重新粘贴也能立刻恢复正常摘要。
 */
export function extractPlainText(html: string): string {
  let out = String(html || '');
  if (!out) return '';

  // 1. 块级整体删除：注释（含条件注释，兼容跨行）、xml/style/script/head/title/noscript
  out = out
    .replace(/<!--[\s\S]*?-->/g, '') // 覆盖普通注释、Start/EndFragment、[if gte mso 9] 条件注释
    .replace(/<xml[\s>][\s\S]*?<\/xml\s*>/gi, '')
    .replace(/<style\b[\s\S]*?<\/style\s*>/gi, '')
    .replace(/<script\b[\s\S]*?<\/script\s*>/gi, '')
    .replace(/<head\b[\s\S]*?<\/head\s*>/gi, '')
    .replace(/<title\b[\s\S]*?<\/title\s*>/gi, '')
    .replace(/<noscript\b[\s\S]*?<\/noscript\s*>/gi, '');

  // 2. 删除 Office 命名空间标签（成对标签，可能自闭合或跨多行）
  out = out.replace(/<\/?[a-z]+:[^>]*>/gi, '');

  // 3. 块级标签折换行，其余标签直接去掉
  out = out
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(?:p|div|li|h[1-6]|blockquote|tr)>/gi, '\n')
    .replace(/<[^>]*>/g, '');

  // 4. 解码常见 HTML 实体，折叠多余空白
  return out
    .replace(/&(nbsp|amp|lt|gt|quot|#39);/g, (m) => ENTITY_MAP[m] ?? m)
    .replace(/\u00a0/g, ' ')
    .replace(/\r/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/^\n+/, '')
    .trim();
}

export function stripRichMarkup(raw: string): string {
  return extractPlainText(raw).replace(/\*\*|~~|==|`/g, '');
}

/**
 * 把账目里存的富文本正文还原成「可编辑纯文本」，供编辑弹窗的 textarea 使用。
 * 只处理标签与换行，绝不改动 Markdown 记号（* - 1. # 等）和用户文字。
 * 编辑器回车产生的空块（<div><br></div> / <p><br></p>）统一折成一个换行，
 * 否则会出现大量空行，或被原样显示成代码。
 */
export function htmlToEditablePlainText(raw: string): string {
  let out = String(raw || '');
  if (!out) return '';
  // 空的块级占位（含只包一层 <br> 的）→ 单个换行
  out = out.replace(/<(div|p|li|h[1-6]|blockquote)[^>]*>(?:\s|<br\s*\/?>)*<\/\1>/gi, '\n');
  // 复用统一清洗：删除注释/条件注释/xml/style/script 等 Word 配置块与 Office 命名空间标签
  out = extractPlainText(out);
  return out.replace(/\s+$/, '');
}

export function inferCaptureTitle(body: string): string {  const lines = stripRichMarkup(body).replace(/\r/g, '').split(/\n+/);
  for (const rawLine of lines) {
    let line = rawLine.trim().replace(/^#{1,6}\s*/, '').replace(/^[\s•·*-]+/, '');
    if (!line || DATE_ONLY.test(line)) continue;
    line = line.replace(GENERIC_OPENING, '').replace(/^[\s，,：:。！!]+/, '').trim();
    if (!line) continue;
    const clause = line.split(/[。！？；;，,]/)[0].trim();
    const candidate = clause.length >= 4 ? clause : line;
    const short = Array.from(candidate).slice(0, 30).join('').replace(/的$/, '').trim();
    if (short) return short;
  }
  return '未命名记录';
}

export function captureDisplayTitle(note: { title?: string; body?: string; titleAuto?: boolean }): string {
  const title = stripRichMarkup(note?.title || '').replace(/\s+/g, ' ').trim();
  if (note?.titleAuto === false) return title || '未命名记录';
  const bareTitle = title.replace(/^(?:创作|灵感|工作)\s*·\s*/, '');
  const weakTitle = !title || DATE_ONLY.test(bareTitle) || /^(?:未命名(?:创作|灵感|记录)|我(?:还)?有(?:一?个)?想法|一个想法|有个想法|突然想到|我的灵感)/.test(bareTitle);
  return note?.titleAuto || weakTitle ? inferCaptureTitle(note?.body || title) : title;
}
