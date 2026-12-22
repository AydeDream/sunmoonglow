// Word (.docx) 与 网页 (.html / .htm) 纯文本与标题层级提取（零额外依赖）

export interface DocxZipArchive {
  files: Record<string, any>;
  read: (entry: any) => Buffer;
}

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    });
}

function detectDocxHeadingLevel(pXml: string): number {
  const styleMatch = pXml.match(/<w:pStyle\b[^>]*w:val="([^"]+)"/i);
  if (styleMatch) {
    const val = styleMatch[1].trim();
    if (/^(Title|Heading1|Heading\s*1|标题\s*1|1)$/i.test(val)) return 1;
    if (/^(Subtitle|Heading2|Heading\s*2|标题\s*2|2)$/i.test(val)) return 2;
    if (/^(Heading3|Heading\s*3|标题\s*3|3)$/i.test(val)) return 3;
  }
  const outlineMatch = pXml.match(/<w:outlineLvl\b[^>]*w:val="(\d+)"/i);
  if (outlineMatch) {
    const lvl = Number(outlineMatch[1]);
    if (lvl >= 0 && lvl <= 2) return lvl + 1;
  }
  return 0;
}

/**
 * 从 Word (.docx) 的 word/document.xml 字符串中提取正文与标题层级（还原为 Markdown 标题格式）。
 */
export function extractDocxXmlText(xml: string): string {
  const paragraphs: string[] = [];

  // 逐段解析 <w:p>...</w:p>，保留标题层级与段内换行
  const pRegex = /<w:p\b[\s\S]*?<\/w:p>/g;
  let match: RegExpExecArray | null;
  while ((match = pRegex.exec(xml)) !== null) {
    const pXml = match[0];
    const level = detectDocxHeadingLevel(pXml);

    const withBreaks = pXml
      .replace(/<w:br\b[^>]*\/>/g, "\n")
      .replace(/<w:cr\b[^>]*\/>/g, "\n")
      .replace(/<w:tab\b[^>]*\/>/g, " ");

    const parts: string[] = [];
    const tRegex = /<w:t\b[^>]*>([\s\S]*?)<\/w:t>/g;
    let tm: RegExpExecArray | null;
    while ((tm = tRegex.exec(withBreaks)) !== null) {
      parts.push(decodeXmlEntities(tm[1]));
    }
    const text = parts.join("").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
    if (!text) continue;

    if (level === 1) paragraphs.push(`# ${text.replace(/\n+/g, " ")}`);
    else if (level === 2) paragraphs.push(`## ${text.replace(/\n+/g, " ")}`);
    else if (level === 3) paragraphs.push(`### ${text.replace(/\n+/g, " ")}`);
    else paragraphs.push(text);
  }

  const out = paragraphs.join("\n\n").trim();
  if (!out) {
    throw new Error("未能从该 Word 文档中提取到有效文字（可能是纯图片文档）。");
  }
  return out;
}

/**
 * 从 Word (.docx) 二进制数据中提取正文与标题层级。
 */
export function extractDocxText(buffer: ArrayBuffer, zipParser: (buf: Buffer) => DocxZipArchive): string {
  const zip = zipParser(Buffer.from(buffer));
  const docEntry = zip.files["word/document.xml"] || zip.files["word\\document.xml"];
  if (!docEntry) {
    throw new Error("未在 Word 文件中找到正文（word/document.xml），文件可能已损坏或受加密保护。");
  }
  const xml = zip.read(docEntry).toString("utf8");
  return extractDocxXmlText(xml);
}

/**
 * 从 HTML / HTM 网页源码中提取干净正文与标题层级（还原为 Markdown 标题格式）。
 */
export function extractHtmlText(rawHtml: string): string {
  let cleaned = String(rawHtml || "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(script|style|noscript|svg|iframe|template)\b[\s\S]*?<\/\1>/gi, "");

  // 优先取 <article> 或 <main> 或 <body> 内部内容
  const bodyMatch =
    cleaned.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i) ||
    cleaned.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i) ||
    cleaned.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i);
  if (bodyMatch) cleaned = bodyMatch[1];

  const text = cleaned
    .replace(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi, (_, inner) => `\n\n# ${inner.replace(/<[^>]+>/g, "").trim()}\n\n`)
    .replace(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gi, (_, inner) => `\n\n## ${inner.replace(/<[^>]+>/g, "").trim()}\n\n`)
    .replace(/<h3\b[^>]*>([\s\S]*?)<\/h3>/gi, (_, inner) => `\n\n### ${inner.replace(/<[^>]+>/g, "").trim()}\n\n`)
    .replace(/<li\b[^>]*>([\s\S]*?)<\/li>/gi, (_, inner) => `\n- ${inner.replace(/<[^>]+>/g, "").trim()}`)
    .replace(/<br\b[^>]*\/?>/gi, "\n")
    .replace(/<\/(p|div|section|blockquote|tr|h4|h5|h6|ul|ol)>/gi, "\n\n")
    .replace(/<[^>]+>/g, "");

  const decoded = decodeXmlEntities(text)
    .replace(/&nbsp;/gi, " ")
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (!decoded) {
    throw new Error("未能从该 HTML 网页中提取到有效正文。");
  }
  return decoded;
}
