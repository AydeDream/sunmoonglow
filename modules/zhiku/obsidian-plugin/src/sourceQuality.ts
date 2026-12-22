// 原文质量关卡：自动还原 PDF 康熙部首/兼容部首、清理字体私有区图标/控制字符噪点与错位书名号。

const CJK_RADICAL_MAP: Record<string, string> = {
  "\u2e81": "厂", "\u2e84": "乙", "\u2e88": "刀", "\u2e8b": "卩", "\u2e8e": "兀",
  "\u2e97": "心", "\u2e9b": "无", "\u2ea0": "民", "\u2ea4": "爪", "\u2eaa": "疋",
  "\u2eae": "竹", "\u2eb9": "老", "\u2ec1": "虎", "\u2ec3": "西", "\u2ec4": "西",
  "\u2ec5": "见", "\u2ec6": "角", "\u2ec7": "角", "\u2ec9": "贝", "\u2ecb": "车",
  "\u2ed3": "长", "\u2ed4": "门", "\u2ed7": "雨", "\u2ed8": "青", "\u2ed9": "韦",
  "\u2eda": "页", "\u2edb": "风", "\u2edc": "飞", "\u2edd": "食", "\u2ee2": "马",
  "\u2ee3": "骨", "\u2ee4": "鬼", "\u2ee5": "鱼", "\u2ee6": "鸟", "\u2ee7": "卤",
  "\u2ee8": "麦", "\u2ee9": "黄", "\u2eec": "齐", "\u2eee": "齿", "\u2ef0": "龙",
  "\u2ef2": "龟", "\u2ef3": "龟",
};

const CJK_RADICAL_RE = new RegExp(`[${Object.keys(CJK_RADICAL_MAP).join("")}]`, "g");

export function normalizeCjkRadicals(text: string): string {
  if (!text) return "";
  return text
    // 仅对康熙部首、兼容表意字、全角字母数字执行 NFKC，保留中文全角标点（，。！？：；（））
    .replace(/[\u2e80-\u2fdf\uf900-\ufaff\uff10-\uff19\uff21-\uff3a\uff41-\uff5a]+/g, (seg) => seg.normalize("NFKC"))
    .replace(CJK_RADICAL_RE, (ch) => CJK_RADICAL_MAP[ch] || ch);
}

export function stripRepeatedRunningHeaders(text: string, minCount = 5): string {
  if (!text || text.length < 1200) return text;
  const lines = text.split(/\r?\n/);
  const stats = new Map<string, { count: number; lastIdx: number }>();

  for (let i = 0; i < lines.length; i++) {
    const s = lines[i].trim();
    if (!s || s.length < 2 || s.length > 32) continue;
    // 排除正常句子（句末带句号/问号/感叹号/引号）、图片标记、纯数字页码、标准章节号
    if (/[。！？!?；;”’」』]$/.test(s)) continue;
    if (/^\[\[FIG:/.test(s) || /^\d{1,4}$/.test(s)) continue;
    if (/^第[一二三四五六七八九十百\d]+[章节篇部卷讲回]/.test(s)) continue;

    const prev = stats.get(s);
    if (!prev) {
      stats.set(s, { count: 1, lastIdx: i });
    } else if (i - prev.lastIdx >= 8) {
      // 至少间隔 8 行以上再次独立出现，才计入跨页页眉频次
      prev.count += 1;
      prev.lastIdx = i;
    }
  }

  const runningHeaders = new Set<string>();
  for (const [line, info] of stats.entries()) {
    if (info.count >= minCount) {
      runningHeaders.add(line);
    }
  }
  if (!runningHeaders.size) return text;

  return lines
    .filter((raw) => !runningHeaders.has(raw.trim()))
    .join("\n");
}

export function sanitizeSourceText(text: string): string {
  if (!text) return "";
  const cleaned = normalizeCjkRadicals(text)
    .replace(/\(cid:\d+\)/g, "")
    .replace(/[\ue000-\uf8ff\x00-\x08\x0b\x0c\x0e-\x1f\u00ad\u200b-\u200f\ufeff\ufffe\uffff]/g, "")
    // 修复 OCR 常见错配书名号：如《威廉·迈斯特〉、《白鲸）
    .replace(/《([^《》\n\r]{1,40})[〉）\)]/g, "《$1》")
    .replace(/[〈（\(]([^《》\n\r]{1,40})》/g, "《$1》")
    // 修复 OCR 常见连续点号与破折号
    .replace(/[•·]{2,}[⋯…]+|[⋯…]+[•·]+/g, "……")
    // 剔除常见电子书引流水印行与 OCR 孤立装饰残符
    .replace(/^[ \t]*(?:感谢\s*Telegram\s*频道[^\n]*|扫码关注[^\n]*|更多电子书[^\n]*)\n?/gim, "")
    .replace(/^(?:[a-zA-Z0-9\+\*\.\)\(\[\]〔〕•·\-_\/\\|]{1,6}|[^\u4e00-\u9fffa-zA-Z0-9\s]|[夭人贝\*A-Z&\s\(\)\.\'’\-\+]{2,8})\s*$/gm, "");
  return stripRepeatedRunningHeaders(cleaned);
}

export function assertReadable(text: string, source = "输入文本"): void {
  if (!text || !text.trim()) return;
  const badMatches = text.match(/\ufffd/g);
  const badCount = badMatches ? badMatches.length : 0;
  // 仅当乱码占位符数量过多且占比超标时才拦截，绝不因个别特殊符号崩溃
  if (badCount > 20 && badCount / Math.max(1, text.length) > 0.08) {
    throw new Error(`${source}存在大量乱码字符。请检查文件编码后重试。`);
  }
}

export function cleanPartPage(text: string): string {
  const lines = text.split(/\r?\n/);
  const visible = lines.map((t, i) => ({ t: t.trim(), i })).filter(x => x.t && !/^\d+$/.test(x.t));
  if (visible.length < 2 || visible.length > 5 || !/^第[一二三四五六七八九十百\d]+(?:部分|篇|部)$/.test(visible[0].t)) return text;
  const tail = visible.slice(1).map(x => x.t).join("").replace(/\s/g, "");
  if (tail.length > 150 || /[。！？!?；;]/.test(tail)) return text;
  for (let n = 2; n <= tail.length / 3; n++) {
    if (tail.length % n === 0 && tail.slice(0, n).repeat(tail.length / n) === tail) {
      lines[visible[1].i] = tail.slice(0, n);
      visible.slice(2).forEach(x => { lines[x.i] = ""; });
      return lines.join("\n");
    }
  }
  return text;
}
