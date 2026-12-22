// 拆书章节识别与正文排版重组
// 支持去除版权与排版杂质、多阶段章节定位、中文段落平滑重组。
import { stripRepeatedRunningHeaders } from "./sourceQuality";

/**
 * 清除正文最前端的封面、CIP、责任编辑、ISBN、定价、条形码等出版杂音
 */
export function cleanFrontMatter(raw: string): string {
  const lines = raw.split(/\r?\n/);
  const junkPatterns = [
    /^(?:责任|特约|策划|执行|责任印制|美术|装帧|封面)?编辑[：:]/,
    /^(?:封面设计|版式设计|插画|排版|产品经理|出版人)[：:]/,
    /^ISBN\s*[\d\-]+/i,
    /^\d{3}\s*\d{3,}\s*\d{3,}\s*>/,
    /^定价[：:]?\s*[\d\.]+元?/,
    /^(?:天津|北京|上海|广东|浙江|江苏|人民|商务|三联)?出版传媒集团/,
    /^[夭人贝\*A-Z&\s\(\)\.\'’\-\+]{2,30}$/, // OCR 条形码或英文字符噪点
    /^果麦文化出品$/,
    /^心理自助$/,
  ];

  const cleaned: string[] = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      cleaned.push("");
      continue;
    }
    if (junkPatterns.some((p) => p.test(trimmed))) continue;
    cleaned.push(line);
  }
  return cleaned.join("\n").replace(/\n{3,}/g, "\n\n");
}

/**
 * 中文段落流式解包（消除 PDF 页面物理印刷产生的半句硬断行）
 */
export function unwrapChineseParagraphs(raw: string): string {
  const cleanedRaw = stripRepeatedRunningHeaders(raw, 3);
  const lines = cleanedRaw.split(/\r?\n/).map((l) => l.trim());
  const sentenceEnds = /[。！？!?；;”’…」』\)\）]$/;
  const isListMarker = (s: string) => /^[A-Za-z0-9][\.\、\．]|^[·•\-\*]/.test(s);
  const isJunkLine = (s: string) => {
    if (/^\d{1,4}$/.test(s)) return true;
    if (/^(扫码|获取您的专属福利|看一看影响力武器|^\(\d{1,3}\)$|^Albert\s+Camus$|^Le\s+Mythe\s+de\s+Sisyphe$)/i.test(s)) return true;
    // 孤立单字噪点（如 OCR 边框切碎留下的「制」「麦」「叩」「果」「〔」「•」「A」「W」「*」等），排除汉字数字与序
    if (s.length === 1 && !/^[一二三四五六七八九十序]$/.test(s)) return true;
    // OCR 插图装饰框/条形码残余字符（如 lll+、)*.R、GUQ、夭W人、人贝）
    if (
      s.length <= 8 &&
      /^[a-zA-Z0-9\+\*\.\)\(\[\]〔〕•·\-_\/\\|]{1,8}$/.test(s) &&
      !/^(?:第[一二三四五六七八九十\d]+[章节]?|[IVXLCDMivxlcdm]+)$/.test(s)
    ) {
      return true;
    }
    return false;
  };
  const isFigMarker = (s: string) => /^\[\[FIG:[^\]]+\]\]$/.test(s);
  const isStandaloneShortLine = (s: string) =>
    /^第[一二三四五六七八九十百零\d]+[章节部篇卷讲回幕](?:\s|$)/.test(s) && s.length <= 36 ||
    (s.length >= 2 && s.length <= 20 && !/[，。！？、；,.!?;:—“”"（）()]/.test(s)) ||
    /^[\u4e00-\u9fff·•]{2,8}[：:][\u4e00-\u9fff《》0-9]{2,14}$/.test(s);

  const paragraphs: string[] = [];
  let current: string[] = [];
  const pendingFigs: string[] = [];

  const flushCurrent = () => {
    if (current.length) {
      paragraphs.push(current.join(""));
      current = [];
    }
    while (pendingFigs.length) {
      paragraphs.push(pendingFigs.shift()!);
    }
  };

  for (let line of lines) {
    if (!line) {
      if (
        current.length &&
        (sentenceEnds.test(current[current.length - 1]) || isStandaloneShortLine(current[current.length - 1]))
      ) {
        flushCurrent();
      }
      continue;
    }
    // 图片标记：若当前段落已结束或为空，直接独立成块；若当前句子尚未结束（被图片劈成两截），暂存图片，等句子合拢后再插在句号后
    if (isFigMarker(line)) {
      if (!current.length) {
        paragraphs.push(line);
      } else if (sentenceEnds.test(current[current.length - 1])) {
        flushCurrent();
        paragraphs.push(line);
      } else {
        pendingFigs.push(line);
      }
      continue;
    }
    // 忽略纯页码行与垃圾营销行、孤立英文页眉
    if (/^\d{1,4}$/.test(line) || isJunkLine(line)) continue;

    // 清洗段首文献标号如 (4)实验用到了... -> 实验用到了...
    line = line.replace(/^\(\d{1,3}\)\s*/, "");

    if (!current.length) {
      current.push(line);
    } else {
      const prev = current[current.length - 1];

      // 列表项、题目选项（A. B. C. D. 或 ·）或短小节标题/题词落款始终独立成段，绝不与上下行粘连
      if (isListMarker(line) || (current.length === 1 && isStandaloneShortLine(prev))) {
        flushCurrent();
        current = [line];
        continue;
      }

      // 若上一行以句末标点结束，且当前行是对话开头、章节标记或独立短标题，则开启新段
      if (
        sentenceEnds.test(prev) &&
        (line.startsWith("“") ||
          line.startsWith("‘") ||
          line.startsWith("第") ||
          line.startsWith("（") ||
          line.startsWith("【") ||
          isStandaloneShortLine(line) ||
          pendingFigs.length > 0)
      ) {
        flushCurrent();
        current = [line];
      } else {
        // 属于同一段落内的印刷换行：合并为连贯句子
        if (/[\u4e00-\u9fff\w，、：—]$/.test(prev) || !sentenceEnds.test(prev)) {
          current.push(line);
          if (pendingFigs.length > 0 && sentenceEnds.test(line)) {
            flushCurrent();
          }
        } else {
          flushCurrent();
          current = [line];
        }
      }
    }
  }
  flushCurrent();
  return paragraphs.join("\n\n");
}

function normalizeChapterNumerals(s: string): string {
  const cnDigits: Record<string, number> = {
    零: 0, 〇: 0, 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5,
    六: 6, 七: 7, 八: 8, 九: 9, 十: 10,
  };
  const cnToNum = (raw: string): string => {
    if (/^\d+$/.test(raw)) return String(Number(raw));
    if (raw === "十") return "10";
    if (raw.length === 2 && raw[0] === "十" && cnDigits[raw[1]] !== undefined) {
      return String(10 + cnDigits[raw[1]]);
    }
    if (raw.length === 2 && raw[1] === "十" && cnDigits[raw[0]] !== undefined) {
      return String(cnDigits[raw[0]] * 10);
    }
    if (raw.length === 3 && raw[1] === "十" && cnDigits[raw[0]] !== undefined && cnDigits[raw[2]] !== undefined) {
      return String(cnDigits[raw[0]] * 10 + cnDigits[raw[2]]);
    }
    if (raw.length === 1 && cnDigits[raw] !== undefined) return String(cnDigits[raw]);
    return raw;
  };
  return s
    .replace(/第([一二三四五六七八九十零〇两\d]+)([章节部篇卷讲回幕])/g, (_, n, u) => `第${cnToNum(n)}${u}`)
    .replace(/^([一二三四五六七八九十零〇两\d]+)[、.．]/, (_, n) => `${cnToNum(n)}.`);
}

/**
 * 清除章节正文开头的重复标题与章节序号（如 "第一章关于蚊子和大象 没有人会..." 或 "第6章 在生活中运用刻意练习原则2010年..."）
 * 避免阅读原著界面上方已有 <h3> 居中章节名，下方首段又重复该章节名。
 */
export function cleanLeadingChapterTitle(text: string, title?: string): string {
  if (!text) return "";
  let s = text.trim();
  if (!title) return s;

  const stripPunct = (str: string) =>
    normalizeChapterNumerals(str).replace(/[\s\-_—·：:()（）《》“”"'.．、]/g, "");

  const cleanTitle = stripPunct(title);
  if (!cleanTitle) return s;

  // 1. 检查首行（最多前 5 行）是否拼接后匹配章节名
  const lines = s.split(/\r?\n/);
  let combined = "";
  let linesToDrop = 0;
  for (let idx = 0; idx < Math.min(lines.length, 5); idx++) {
    const l = lines[idx].trim();
    if (!l) {
      linesToDrop = idx + 1;
      continue;
    }
    const cleanLine = stripPunct(l);
    if (!cleanLine) {
      linesToDrop = idx + 1;
      continue;
    }
    combined += cleanLine;
    if (cleanTitle.startsWith(combined) || combined === cleanTitle) {
      linesToDrop = idx + 1;
      if (combined.length >= cleanTitle.length) break;
    } else if (idx === 0 && cleanLine.startsWith(cleanTitle) && cleanLine.length > cleanTitle.length) {
      // 首行出现 "第6章 在生活中运用刻意练习原则2010年，..." 粘连情况：只剥离标题前缀，保留紧接的正文
      break;
    } else {
      break;
    }
  }
  if (linesToDrop > 0 && linesToDrop < lines.length) {
    s = lines.slice(linesToDrop).join("\n").trim();
  }

  // 2. 逐字符（支持中文数字↔阿拉伯数字归一化）剥离正文最前端粘连的标题前缀
  const normBody = normalizeChapterNumerals(s);
  let i = 0;
  let j = 0;
  while (i < normBody.length && j < cleanTitle.length) {
    const ch = normBody[i];
    if (/[\s\-_—·：:()（）《》“”"'.．、\n\r]/.test(ch)) {
      i++;
      continue;
    }
    if (ch === cleanTitle[j]) {
      i++;
      j++;
    } else {
      break;
    }
  }
  if (j === cleanTitle.length && i < normBody.length) {
    while (i < normBody.length && /[\s\-_—·：:()（）\n\r]/.test(normBody[i])) {
      i++;
    }
    s = normBody.slice(i).trim();
  }

  // 3. 通用正则兜底匹配完整标题（兼容数字格式差异）
  for (const variant of new Set([title.trim(), normalizeChapterNumerals(title.trim())])) {
    const esc = variant.split(/\s+/).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("\\s*");
    const reg = new RegExp(`^\\s*${esc}\\s*[:：—\\-\\s]*`, "i");
    s = s.replace(reg, "").trim();
  }

  return s;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * 依据目录切分章节（带单调性校验、二级小节穿透与密集目录剪枝）
 */
export function splitByToc(text: string, toc: string[]): Array<[string, string]> {
  if (!toc?.length) return [];
  const rawTitles = toc
    .map((t) => cleanChapterTitle(t.replace(/(?:[\s.…·—\-─_\/／]+\d+|\s+\d+)$/, "")))
    .filter(Boolean);
  const titles: string[] = [];
  for (const t of rawTitles) {
    if (!titles.length || headingKey(titles[titles.length - 1]) !== headingKey(t)) {
      titles.push(t);
    }
  }
  const byPosition = new Map<number, number>();

  // 1. 扫描目录区提取可能存在的二级小节标题，并计算目录区的明确边界 [tocStart, tocEnd]
  const tocStart = text.slice(0, 20000).search(/目\s*录|Table of Contents/i);
  let tocEnd = -1;
  const subheadings = new Map<number, string>();
  if (tocStart >= 0) {
    const tocScope = text.slice(tocStart, tocStart + 8000);
    for (let i = 0; i < titles.length; i++) {
      const t = titles[i];
      const bare = t.replace(/\s+/g, "");
      const patPrefix = bare.length <= 4
        ? bare.split("").map(escapeRegExp).join("[ \\t　]*")
        : escapeRegExp(t.slice(0, 4));
      const m = new RegExp(patPrefix).exec(tocScope);
      if (m) {
        const at = m.index;
        const lineEnd = tocScope.indexOf("\n", at);
        tocEnd = Math.max(tocEnd, tocStart + (lineEnd >= 0 ? lineEnd : at));
        const nextTitle = i + 1 < titles.length ? titles[i + 1] : "";
        const nextBare = nextTitle.replace(/\s+/g, "");
        const nextPrefix = nextBare
          ? nextBare.length <= 4
            ? nextBare.split("").map(escapeRegExp).join("[ \\t　]*")
            : escapeRegExp(nextTitle.slice(0, 4))
          : "";
        const nextMatch = nextPrefix ? new RegExp(nextPrefix).exec(tocScope.slice(at + m[0].length)) : null;
        const nextAt = nextMatch ? at + m[0].length + nextMatch.index : tocScope.length;
        const block = tocScope.slice(at + m[0].length, nextAt >= 0 ? nextAt : tocScope.length);
        const lines = block
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter((l) => l.length >= 2 && l.length <= 18 && !/^\d+$/.test(l));
        if (lines[0]) subheadings.set(i, lines[0]);
      }
    }
  }

  // 判定是否严格处于已识别的目录区范围内部
  const isInsideToc = (pos: number): boolean => {
    return tocStart >= 0 && tocEnd > tocStart && pos >= tocStart && pos <= tocEnd;
  };

  titles.forEach((cleanTitle, ti) => {
    // A) 短标题（<= 4个字，如 译序、序言、前言、导言、结语）：严格独立成行，允许字间空格（如“译 序”），杜绝在正常句子里误判
    const bareTitle = cleanTitle.replace(/\s+/g, "");
    if (bareTitle.length <= 4) {
      const spaced = bareTitle.split("").map(escapeRegExp).join("[ \\t　]*");
      const pat = new RegExp(`(?:^|[\\r\\n]+)[ \\t　]*(${spaced})[ \\t　]*(?=[\\r\\n]+)`, "g");
      let m: RegExpExecArray | null;
      while ((m = pat.exec(text)) !== null) {
        const at = m.index + m[0].indexOf(m[1]);
        if (!isInsideToc(at)) byPosition.set(at, ti);
      }
      return;
    }

    // B) 标题整串匹配（仅限独立短行或标题行，绝不在长句正中间误匹配）
    let from = 0;
    while (true) {
      const at = text.indexOf(cleanTitle, from);
      if (at < 0) break;
      const lineStart = text.lastIndexOf("\n", at - 1) + 1;
      const lineEndAt = text.indexOf("\n", at);
      const lineEnd = lineEndAt < 0 ? text.length : lineEndAt;
      const fullLine = text.slice(lineStart, lineEnd).trim();
      if (!isInsideToc(at) && fullLine.length <= cleanTitle.length + 16) {
        const prev = byPosition.get(at);
        if (prev === undefined || cleanTitle.length > titles[prev].length) byPosition.set(at, ti);
      }
      from = at + cleanTitle.length;
    }

    // C) "第X章" / "序章" 跨行或同行容错匹配（兼容 OCR 将“一”识别为“—”、副标题个别错字或标点差异）
    const mNum = /^(?:第([一二三四五六七八九十百\d]{1,3})([章篇部卷节讲回])|(序章))\s*(.*)$/.exec(cleanTitle);
    if (mNum) {
      if (mNum[3]) {
        const patPrologue = /(?:^|[\r\n]+)[ \t　]*(序[ \t　]*章)(?=[ \t　]*[\r\n]+|[ \t　]+[^\n\r。；]{1,30}(?:[\r\n]+|$))/g;
        let mp: RegExpExecArray | null;
        while ((mp = patPrologue.exec(text)) !== null) {
          const at = mp.index + mp[0].indexOf(mp[1]);
          if (!isInsideToc(at)) byPosition.set(at, ti);
        }
      } else {
        const numPart = mNum[1];
        const unitPart = mNum[2] || "章";
        const looseNum = numPart
          .split("")
          .map((c) => (c === "一" ? "[一—\\-–]" : escapeRegExp(c)))
          .join("[ \\t　—\\-–]*");
        const patChap = new RegExp(
          `(?:^|[\\r\\n]+)[ \\t　]*(第[ \\t　]*${looseNum}[ \\t　]*${escapeRegExp(unitPart)})(?=[ \\t　]*[\\r\\n]+|[ \\t　]+[^\\n\\r。；]{1,40}(?:[\\r\\n]+|$))`,
          "g"
        );
        let m: RegExpExecArray | null;
        while ((m = patChap.exec(text)) !== null) {
          const at = m.index + m[0].indexOf(m[1]);
          if (!isInsideToc(at)) byPosition.set(at, ti);
        }
      }
    }

    // D) 阿拉伯数字跨行 "01\n我要做"
    const mDigits = /^(?:(\d{1,2})[\.\s、]+)(.*)$/.exec(cleanTitle);
    if (mDigits) {
      const numPart = mDigits[1];
      const textPart = mDigits[2]?.trim() || "";
      const patDigit = new RegExp(`(?:^|[\\r\\n]+)\\s*0?${numPart}(?:\\s*[\\r\\n]+\\s*|[ \\t　]+)${escapeRegExp(textPart.slice(0, 4))}`, "g");
      let md: RegExpExecArray | null;
      while ((md = patDigit.exec(text)) !== null) {
        const at = md.index;
        if (!isInsideToc(at)) byPosition.set(at, ti);
      }
    }

    // E) 标点与空白归一化容差匹配（兼容全半角冒号/破折号/跨行副标题）
    const normCore = cleanTitle.replace(/[\s\r\n：:、，,——\-—·“”"''‘’（）()]/g, "");
    if (normCore.length >= 4) {
      const flexPat = normCore
        .slice(0, Math.min(12, normCore.length))
        .split("")
        .map(escapeRegExp)
        .join("[\\s\\r\\n：:、，,——\\-—·“”\"''‘’（）()]{0,4}");
      const patFlex = new RegExp(`(?:^|[\\r\\n]+)[ \\t　]*(${flexPat})`, "g");
      let mf: RegExpExecArray | null;
      while ((mf = patFlex.exec(text)) !== null) {
        const at = mf.index + mf[0].indexOf(mf[1]);
        if (!isInsideToc(at) && !byPosition.has(at)) byPosition.set(at, ti);
      }
    }

    // F) 二级标题辅助匹配（解决图片标题页无文本问题）
    const sub = subheadings.get(ti);
    if (sub && sub.length >= 3) {
      const patSub = new RegExp(`(?:^|[\\r\\n]+)\\s*(${escapeRegExp(sub)})\\s*(?=[\\r\\n]+)`, "g");
      let ms: RegExpExecArray | null;
      while ((ms = patSub.exec(text)) !== null) {
        const at = ms.index + ms[0].indexOf(sub);
        if (!isInsideToc(at) && !byPosition.has(at)) byPosition.set(at, ti);
      }
    }
  });

  const isTocFormattedLine = (line: string): boolean =>
    /^\s*.{2,50}?\s*(?:[\/／]|[…⋯.·─—\-_]{2,}|[ \t　]{2,})\s*[0-9oOgGIiLl]{1,4}\s*$/.test(line);

  // 密集目录区剔除
  const inTocRun = (pos: number, ti: number): boolean => {
    const start = text.lastIndexOf("\n", pos - 1) + 1;
    const endAt = text.indexOf("\n", pos);
    const end = endAt < 0 ? text.length : endAt;
    const currentLine = text.slice(start, end).trim();
    if (isTocFormattedLine(currentLine)) return true;
    if (currentLine.length > titles[ti].length + 30) return false;
    const previousEnd = Math.max(0, start - 1);
    const previousStart = text.lastIndexOf("\n", previousEnd - 1) + 1;
    const previous = text.slice(previousStart, previousEnd).trim();
    const nextStart = Math.min(text.length, end + 1);
    const nextEndAt = text.indexOf("\n", nextStart);
    const nextLine = text.slice(nextStart, nextEndAt < 0 ? text.length : nextEndAt).trim();
    if (isTocFormattedLine(previous) || isTocFormattedLine(nextLine)) return true;
    return [previous, nextLine].some((line) => {
      const k = headingKey(line);
      return k.length >= 2 && titles.some((title, j) => j !== ti && headingKey(title) === k);
    });
  };

  const occurrences = [...byPosition.entries()]
    .filter(([pos, ti]) => !inTocRun(pos, ti) && !isInsideToc(pos))
    .sort((a, b) => a[0] - b[0]);

  // 密集区剪枝：仅在未识别到显式目录边界（tocEnd < 0）且位于全书前部（pos < 25000）时，剔除 250 字内密集扎堆的目录行
  const nonDense: Array<[number, number]> = [];
  for (let i = 0; i < occurrences.length; i++) {
    const [pos, ti] = occurrences[i];
    if ((tocEnd > 0 && pos > tocEnd) || pos >= 25000) {
      nonDense.push([pos, ti]);
      continue;
    }
    const nearbyTitles = new Set<number>();
    for (let j = i - 1; j >= 0 && pos - occurrences[j][0] <= 250; j--) {
      if (occurrences[j][1] !== ti) nearbyTitles.add(occurrences[j][1]);
    }
    for (let j = i + 1; j < occurrences.length && occurrences[j][0] - pos <= 250; j++) {
      if (occurrences[j][1] !== ti) nearbyTitles.add(occurrences[j][1]);
    }
    if (nearbyTitles.size < 4) nonDense.push([pos, ti]);
  }

  // 必须严格单调递增：pos 递增的同时 ti 也必须严格递增！
  // 使用动态规划求最长严格递增子序列（LIS），防止个别靠后章节词在前言偶发出现就贪心吞掉中间所有章节
  const dp = new Array<number>(nonDense.length).fill(1);
  const parent = new Array<number>(nonDense.length).fill(-1);
  let bestIdx = 0;
  for (let i = 0; i < nonDense.length; i++) {
    for (let j = 0; j < i; j++) {
      if (nonDense[j][1] < nonDense[i][1] && nonDense[j][0] < nonDense[i][0] && dp[j] + 1 > dp[i]) {
        dp[i] = dp[j] + 1;
        parent[i] = j;
      }
    }
    if (dp[i] > (dp[bestIdx] ?? 0)) bestIdx = i;
  }
  const bestSeq: Array<[number, number]> = [];
  if (nonDense.length > 0) {
    let cur = bestIdx;
    while (cur >= 0) {
      bestSeq.push(nonDense[cur]);
      cur = parent[cur];
    }
    bestSeq.reverse();
  }

  // 若单调递增章节数不足目录总数的 60%，说明正文缺失标题或匹配不可靠，返回 [] 触发回退
  if (titles.length >= 4 && bestSeq.length < Math.max(3, Math.ceil(titles.length * 0.6))) {
    return [];
  }
  if (bestSeq.length < 2) return [];

  const first = new Map<number, number>();
  bestSeq.forEach(([pos, ti]) => first.set(ti, pos));

  // 目录页码锚点兜底：若某一章标题在正文中因装饰图/OCR 损坏而缺失（如《蛤蟆先生去看心理医生》第十三章），
  // 但上下相邻章均已定位，且目录区记载了该章页码 P，则在两章区间内按独立页码行 P 或 P-1 精准恢复起点
  if (tocStart >= 0) {
    const tocWindow = text.slice(tocStart, tocStart + 8000);
    for (let ti = 1; ti < titles.length - 1; ti++) {
      if (first.has(ti) || !first.has(ti - 1) || !first.has(ti + 1)) continue;
      const prevPos = first.get(ti - 1)!;
      const nextPos = first.get(ti + 1)!;
      if (nextPos - prevPos < 1500) continue;
      const prefix = escapeRegExp(titles[ti].slice(0, Math.min(5, titles[ti].length)));
      const pageMatch = new RegExp(`${prefix}[^\\n\\r]*?[ \\t…·/／]+(\\d{1,4})[ \\t]*(?:\\r?\\n|$)`).exec(tocWindow);
      if (pageMatch) {
        const pageNum = parseInt(pageMatch[1], 10);
        if (pageNum > 1) {
          const between = text.slice(prevPos, nextPos);
          const pageLineRe = new RegExp(`(?:^|\\n)[ \\t]*(?:${pageNum}|${pageNum - 1})[ \\t]*\\n+`, "g");
          const pm = pageLineRe.exec(between);
          if (pm) {
            first.set(ti, prevPos + pm.index + pm[0].length);
          }
        }
      }
    }
  }

  const positions = [...first.entries()]
    .map(([ti, pos]) => [pos, titles[ti]] as [number, string])
    .sort((a, b) => a[0] - b[0]);
  if (positions.length < 2) return [];

  // 原文阅读必须保留最后一章之后的文字；低中文占比/「注释」不能作为静默截断依据。
  const endLimit = text.length;
  return positions.map(([start, title], i) => {
    const rawSlice = text.slice(start, i + 1 < positions.length ? positions[i + 1][0] : endLimit);
    // 剔除挂在上一章末尾的“第一篇 xxx / 第二部分 xxx”分篇过渡标题行
    const cleanedSlice = rawSlice.replace(/\n+[ \t　]*第[一二三四五六七八九十百\d]+(?:篇|部|部分|卷)[ \t　]*[^\n\r。；]{0,30}\s*$/, "");
    return [title, cleanedSlice || rawSlice];
  });
}

/**
 * 从正文中自动扫描完整的章节目录标题序列（含译序/序言/前言/导言、带冒号/顿号副标题的完整章节名、附录）
 */
function cleanChapterTitle(raw: string): string {
  return raw
    .normalize("NFKC")
    .replace(/墻/g, "墙")
    .replace(/\s*[•·]\s*/g, "·")
    .replace(/['’”"']+$/g, "")
    .replace(/\s+\d+$/, "")
    .replace(/[\r\n]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function extractTocTitles(text: string): string[] {
  const titles: string[] = [];
  const seen = new Set<string>();
  const add = (t: string) => {
    const clean = cleanChapterTitle(t);
    const key = clean.replace(/\s+/g, "");
    if (clean && !seen.has(key)) {
      seen.add(key);
      titles.push(clean);
    }
  };

  // 1. 提取正文第一章之前的独立序言/导言章节（如 译序、序言、前言、导言、自序）
  const firstChapMatch = /(?:^|[\r\n]+)\s*第[一1][部卷章篇讲回]/.exec(text);
  const frontLimit = firstChapMatch ? Math.min(text.length, firstChapMatch.index + 20000) : Math.min(text.length, 25000);
  const frontScope = text.slice(0, frontLimit);
  const frontPat = /(?:^|[\r\n]+)[ \t　]*(总\s*序|译\s*序|译者序|序\s*言|前\s*言|导\s*言|自\s*序|引\s*言|序\s*章|序)(?=[ \t　]*[\r\n]+)/g;
  let fm: RegExpExecArray | null;
  while ((fm = frontPat.exec(frontScope)) !== null) {
    add(fm[1].replace(/\s+/g, ""));
  }

  // 2. 提取同行章节标题：行首 第X部/卷/章/篇/讲/回 + (可选空格+副标题)
  // 同时兼容因 PDF 提取遗失数字而留下的 "第章 有目的的练习" 类合法章节
  const sameLinePat = /(?:^|[\r\n]+)[ \t　]*(第[一二三四五六七八九十百\d]{0,3}[部卷章篇讲回幕](?:[ \t　]+[^\n\r。；]{1,45})?)(?=[ \t　]*[\r\n]+|$)/g;
  let m: RegExpExecArray | null;
  while ((m = sameLinePat.exec(text)) !== null) {
    const cand = m[1].trim();
    // 若缺少序号（如 "第章 标题"），要求必须带有子标题且不含句末/逗号，防止正文内偶发“第章……”被误当目录
    if (/^第[部卷章篇讲回幕]/.test(cand)) {
      if (!/^第[部卷章篇讲回幕]\s+[^\n\r。；，,]{2,32}$/.test(cand)) continue;
    }
    add(cand);
  }

  // 3. 若同行章节不足 3 章，尝试跨行章节标题（如 "第一章\n当你感觉自己离成功越来越远" 或 "序章\n火之缪斯"）
  if (titles.filter((t) => t.startsWith("第")).length < 3) {
    const crossLinePat = /(?:^|[\r\n]+)[ \t　]*(第[一二三四五六七八九十百\d]{1,3}[部卷章篇讲回幕]|序章)[ \t　]*(?:[\r\n]+[ \t　]*([^\n\r。；]{1,35}))?(?=[ \t　]*[\r\n]+|$)/g;
    let cm: RegExpExecArray | null;
    while ((cm = crossLinePat.exec(text)) !== null) {
      const prefix = cm[1].replace(/\s+/g, "");
      const idx = titles.findIndex((x) => x.replace(/\s+/g, "") === prefix);
      if (idx >= 0) {
        titles.splice(idx, 1);
      }
      add(cm[2]?.trim() ? `${cm[1]} ${cm[2].trim()}` : cm[1]);
    }
  }

  // 4. 若全书是不带“第X章”的短标题传记/随笔集（如《埃隆·马斯克传》），自动扫描全书独立短标题行
  if (titles.length < 4 && !extractPrintedToc(text)) {
    const lines = text.split(/\r?\n/);
    let offset = 0;
    let lastOffset = -1200;
    for (let i = 0; i < lines.length; i++) {
      const rawLine = lines[i];
      const s = rawLine.trim();
      const prev = i > 0 ? lines[i - 1].trim() : "";
      const nxt = i + 1 < lines.length ? lines[i + 1].trim() : "";
      if (
        offset - lastOffset >= 1200 &&
        (!prev || prev.startsWith("[[FIG:")) &&
        s.length >= 2 &&
        s.length <= 22 &&
        nxt.length > 0 &&
        !/^(?:\[\[FIG:|感谢|版权|书名|作者|译者|出版社|出版时间|ISBN|字数|定价|注释|图\s*\d|表\s*\d|\.\.\.|致谢|后记|附录)/.test(s) &&
        !/[。，！？；：、“”‘’（）()—….,!?;:\d]$/.test(s) &&
        !s.includes("译者注")
      ) {
        add(s);
        lastOffset = offset;
      }
      offset += rawLine.length + 1;
    }
  }

  // 5. 提取书末（后 30% 区间）的附录、后记、跋、致谢，始终排在目录末尾
  const tailStart = Math.floor(text.length * 0.7);
  const tailScope = text.slice(tailStart);
  const appendixPat = /(?:^|[\r\n]+)[ \t　]*(附录[一二三四五六七八九十\d：:]*[ \t　]*[^\n\r。；]{0,40}|后记|译后记|跋|致谢)(?=[ \t　]*[\r\n]+|$)/g;
  let am: RegExpExecArray | null;
  while ((am = appendixPat.exec(tailScope)) !== null) {
    const cleanApp = am[1].trim();
    if (cleanApp.length >= 2) add(cleanApp);
  }

  return titles;
}

/** 纸书目录常见的「标题 / 页码」或「标题 …… 页码」格式；比让模型猜目录可靠。 */
export function extractPrintedToc(text: string): { titles: string[]; start: number; end: number } | null {
  const head = text.slice(0, 45000);
  const marker = /(?:^|\n)[ \t　]*目[ \t　]*录[ \t　]*(?:\n|$)/.exec(head);
  if (!marker) return null;
  const start = marker.index + marker[0].length;
  const scope = text.slice(start, start + 8000);
  const titles: string[] = [];
  let end = start;
  let missed = 0;
  let offset = 0;
  for (const line of scope.split("\n")) {
    const match = /^\s*(.{2,50}?)\s*(?:[\/／]|[…⋯.·─—\-_]{2,}|[ \t　]{2,})\s*[0-9oOgGIiLl]{1,4}\s*$/.exec(line);
    if (match && !/^[\d\s]+$/.test(match[1])) {
      titles.push(cleanChapterTitle(match[1]));
      end = start + offset + line.length;
      missed = 0;
    } else if (titles.length && line.trim()) {
      if (++missed >= 4) break;
    }
    offset += line.length + 1;
  }
  return titles.length >= 4 ? { titles, start, end } : null;
}

function headingKey(value: string): string {
  return value.normalize("NFKC").replace(/墻/g, "墙").replace(/[^A-Za-z0-9\u4e00-\u9fff]/g, "").toLowerCase();
}

/** 只认正文中独立成行的标题，不能把目录行或正文里的提及当作章起点。 */
export function splitByPrintedToc(text: string): Array<[string, string]> {
  const printed = extractPrintedToc(text);
  if (!printed) return [];
  const lines = text.slice(printed.end).split("\n");
  const positions: Array<{ start: number; title: string }> = [];
  let offset = printed.end;
  let lineIndex = 0;
  for (const title of printed.titles) {
    const key = headingKey(title);
    let found = -1;
    for (let i = lineIndex; i < lines.length; i++) {
      const line = lines[i].trim();
      if (line.length > 65) continue;
      if (headingKey(line) === key) { found = i; break; }
    }
    if (found < 0) continue;
    for (; lineIndex < found; lineIndex++) offset += lines[lineIndex].length + 1;
    positions.push({ start: offset, title: cleanChapterTitle(title) });
    offset += lines[lineIndex].length + 1;
    lineIndex++;
  }
  if (positions.length < Math.max(3, Math.ceil(printed.titles.length * 0.6))) return [];
  const chapters: Array<[string, string]> = [];
  const front = /(?:^|\n)[ \t　]*(总序|译序|序言|前言|自序|引言|导言)[ \t　]*(?:\n|$)/g;
  let frontMatch: RegExpExecArray | null;
  let frontStart = -1;
  let frontTitle = "";
  while ((frontMatch = front.exec(text.slice(0, printed.start))) !== null) {
    if (frontStart < 0) { frontStart = frontMatch.index + frontMatch[0].indexOf(frontMatch[1]); frontTitle = frontMatch[1]; }
  }
  if (frontStart >= 0 && printed.start - frontStart >= 100) {
    chapters.push([frontTitle, text.slice(frontStart, printed.start)]);
  }
  for (let i = 0; i < positions.length; i++) {
    const start = positions[i].start;
    const end = i + 1 < positions.length ? positions[i + 1].start : text.length;
    chapters.push([positions[i].title, text.slice(start, end)]);
  }

  // 检查尾章是否因纸质目录翻页截断而吞并了同名主打章/附录（如《西西弗神话》末章「西西弗神话」）
  if (chapters.length >= 3) {
    const frontLines = text
      .slice(0, Math.min(2500, printed.start))
      .split(/\r?\n/)
      .map((l) => cleanChapterTitle(l))
      .filter((l) => l.length >= 2 && l.length <= 16 && /^[\u4e00-\u9fff]+$/.test(l));
    const [lastTitle, lastBody] = chapters[chapters.length - 1];
    const bodyLines = lastBody.split("\n");
    let bodyOff = 0;
    for (let i = 1; i < bodyLines.length - 1; i++) {
      bodyOff += bodyLines[i - 1].length + 1;
      if (bodyOff < 1500 || lastBody.length - bodyOff < 1200) continue;
      const cand = cleanChapterTitle(bodyLines[i]);
      const prevEmpty = !bodyLines[i - 1].trim();
      const nextLen = bodyLines[i + 1].trim().length;
      if (
        prevEmpty &&
        nextLen >= 12 &&
        cand &&
        headingKey(cand) !== headingKey(lastTitle) &&
        (frontLines.includes(cand) || /^(?:附录|后记|结语|跋)/.test(cand))
      ) {
        chapters[chapters.length - 1] = [lastTitle, lastBody.slice(0, bodyOff)];
        chapters.push([cand, lastBody.slice(bodyOff)]);
        break;
      }
    }
  }

  return mergeTinyChapters(chapters);
}

export function verifyAndRepairChapterCoverage(
  text: string,
  chapters: Array<[string, string]>
): Array<[string, string]> {
  if (!chapters.length) return chapters;

  const isTocLine = (line: string): boolean =>
    /^\s*.{2,50}?\s*(?:[\/／]|[…⋯.·─—\-_]{2,}|[ \t　]{2,})\s*[0-9oOgGIiLl]{1,4}\s*$/.test(line);

  let repaired = chapters.map(([rawTitle, rawBody]): [string, string] => {
    const title = cleanChapterTitle(rawTitle);
    let body = rawBody;

    // 1. 章首目录残余自检：若章首前 15 行内混入 >= 2 条带页码目录行（如「献给帕斯卡·皮亚 / 001」），自动重定位到目录之后的真实正文起点
    const headLines = body.split("\n", 20);
    const tocLineCount = headLines.slice(0, 15).filter((l) => isTocLine(l.trim())).length;
    if (tocLineCount >= 2) {
      const lines = body.split("\n");
      let lastTocLineIdx = -1;
      for (let i = 0; i < Math.min(lines.length, 40); i++) {
        if (isTocLine(lines[i].trim()) || /^目\s*录$/.test(lines[i].trim())) {
          lastTocLineIdx = i;
        }
      }
      if (lastTocLineIdx >= 0 && lastTocLineIdx + 1 < lines.length) {
        body = lines.slice(lastTocLineIdx + 1).join("\n").trimStart();
      }
    }
    return [title, body];
  });

  // 2. 开头漏章与前置正文自检：检查第一章起点之前是否漏掉了长篇译序/前言或大篇幅正文
  const firstBodySample = repaired[0][1].slice(0, 120).trim();
  const firstPos = firstBodySample ? text.indexOf(firstBodySample) : -1;
  if (firstPos >= 500) {
    const printed = extractPrintedToc(text);
    const beforeEnd = printed && printed.start < firstPos && printed.start > 100 ? printed.start : firstPos;
    const beforeText = text.slice(0, beforeEnd);
    const frontRegex = /(?:^|\n)[ \t　]*(总\s*序|译\s*序|译者序|序\s*言|前\s*言|导\s*言|自\s*序|引\s*言)[ \t　]*(?:\n|$)/g;
    let fm: RegExpExecArray | null;
    let fStart = -1;
    let fTitle = "";
    while ((fm = frontRegex.exec(beforeText)) !== null) {
      if (fStart < 0) {
        fStart = fm.index + fm[0].indexOf(fm[1]);
        fTitle = fm[1].replace(/\s+/g, "");
      }
    }
    if (fStart >= 0 && beforeEnd - fStart >= 400) {
      const alreadyHas = repaired.some(([t]) => headingKey(t) === headingKey(fTitle));
      if (!alreadyHas) {
        repaired = [[fTitle, beforeText.slice(fStart).trim()], ...repaired];
      }
    } else if (beforeText.trim().length >= 1200) {
      // 核心正文截断硬防护：若第一章起点之前存在超过 1200 字的大篇幅文字，绝不允许静默遗失
      const missedChapters = extractTocTitles(beforeText);
      if (missedChapters.length >= 1) {
        const splitMissed = splitByToc(beforeText, missedChapters);
        if (splitMissed.length > 0) {
          repaired = [...splitMissed, ...repaired];
        } else {
          repaired = [["第一部", beforeText.trim()], ...repaired];
        }
      } else {
        repaired = [["第一部", beforeText.trim()], ...repaired];
      }
    }
  }

  // 3. 结尾漏字与尾章吞并自检：确保最后一章延伸至全文末尾，并拆分被尾章吞并的独立同名终章/附录/后记
  const lastIdx = repaired.length - 1;
  const [lastTitle, lastBody] = repaired[lastIdx];
  const tailSample = lastBody.slice(-Math.min(120, lastBody.length)).trim();
  if (tailSample) {
    const tailPos = text.lastIndexOf(tailSample);
    if (tailPos >= 0) {
      const missingTail = text.slice(tailPos + tailSample.length);
      if (missingTail.trim().length > 50) {
        repaired[lastIdx] = [lastTitle, lastBody + missingTail];
      }
    }
  }

  if (repaired.length >= 3) {
    const frontLines = text
      .slice(0, Math.min(2500, Math.max(500, firstPos)))
      .split(/\r?\n/)
      .map((l) => cleanChapterTitle(l))
      .filter((l) => l.length >= 2 && l.length <= 16 && /^[\u4e00-\u9fff]+$/.test(l));
    const [curLastTitle, curLastBody] = repaired[repaired.length - 1];
    const bodyLines = curLastBody.split("\n");
    let bodyOff = 0;
    for (let i = 1; i < bodyLines.length - 1; i++) {
      bodyOff += bodyLines[i - 1].length + 1;
      if (bodyOff < 1500 || curLastBody.length - bodyOff < 1000) continue;
      const cand = cleanChapterTitle(bodyLines[i]);
      const prevEmpty = !bodyLines[i - 1].trim();
      const nextLen = bodyLines[i + 1].trim().length;
      if (
        prevEmpty &&
        nextLen >= 10 &&
        cand &&
        headingKey(cand) !== headingKey(curLastTitle) &&
        (frontLines.includes(cand) || /^(?:附录|后记|译后记|结语|跋)$/.test(cand))
      ) {
        repaired[repaired.length - 1] = [curLastTitle, curLastBody.slice(0, bodyOff)];
        repaired.push([cand, curLastBody.slice(bodyOff)]);
        break;
      }
    }
  }

  return mergeTinyChapters(repaired);
}

/**
 * 全局通用章节结构化净化规则：
 * 1. 自动剥离全书最前端无效的版权页/CIP/ISBN/译者封面/印刷信息废页；
 * 2. 自动切除最后一章末尾孤立无用的「参考文献和注释」「版权信息」「扫码/试读」「JSON元数据」尾巴；
 * 3. 若出现仅几个字的过渡分篇标题（如“第一部分 系统1，系统2”），将其并入紧随其后的正文第一章，避免出现空章。
 */
export function sanitizeBookChapters(chapters: Array<[string, string]>): Array<[string, string]> {
  if (!chapters.length) return chapters;
  let result = chapters.map(([t, b]): [string, string] => [t, b]);

  // 1. 剥离前置出版版权页（可连续剥离前 1~2 个废页，只要后面仍有真章节）
  const isCopyrightFrontMatter = (title: string, body: string): boolean => {
    if (body.length > 3500) return false;
    const sample = `${title}\n${body}`;
    const markers = [
      /ISBN\s*[\d\-]+/i,
      /图书在版编目|CIP\s*数据/,
      /责任编辑|装帧设计|封面设计|内文制作|责任印制|产品经理/,
      /开\s*本|印\s*张|版\s*次|印\s*次/,
      /定价[：:]\s*\d|版权所有|侵权必究/,
      /Verlag\s+|FAUST\s+DIE\s+TRAGODIE|Routledge|Taylor\s*&\s*Francis/i,
    ];
    let hitCount = 0;
    for (const pat of markers) {
      if (pat.test(sample)) hitCount++;
    }
    return hitCount >= 2;
  };
  while (result.length > 2 && isCopyrightFrontMatter(result[0][0], result[0][1])) {
    result.shift();
  }

  // 2. 清洗尾章残余的孤立尾巴（参考文献空标题、版权/定价/出品人、扫码/点击试读、AnnasArchive JSON）
  const lastIdx = result.length - 1;
  let [lt, lb] = result[lastIdx];
  lb = lb
    .replace(/\s*\{?\s*"total_pages"[\s\S]*$/m, "")
    .replace(/\s*[\d,]*\s*"total_pixels"[\s\S]*$/m, "")
    .replace(/\n+[ \t　]*(?:参考文献和注释|参考文献|注释|Table of Contents|版权信息|点击试读)\s*$/g, "")
    .replace(/\n+[ \t　]*(?:产品经理|监制|责任印制|出品人|扫码进入)[\s\S]{0,300}$/g, "")
    .replace(/\n+\s*（?全文完）?\s*\n+[\s\S]{0,200}(?:ISBN|定价[：:])[\s\S]{0,200}$/g, "\n\n（全文完）")
    .trimEnd();
  result[lastIdx] = [lt, lb];

  // 3. 合并过度短小的序言/分篇卡/插图过渡卡（剥离标题、插图占位与图注后不足 45 字的，并入相邻章节避免空页）
  const merged: Array<[string, string]> = [];
  for (let i = 0; i < result.length; i++) {
    const [t, b] = result[i];
    const stripped = cleanLeadingChapterTitle(b, t)
      .replace(/\[\[FIG:[^\]]+\]\]/g, "")
      .replace(/\s+/g, "");
    const isStubCard = stripped.length < 45 || (b.replace(/\[\[FIG:[^\]]+\]\]/g, "").replace(/\s+/g, "").length < 65 && stripped.length < 60);
    if (isStubCard && i + 1 < result.length) {
      const [nt, nb] = result[i + 1];
      const cleanDivider = cleanLeadingChapterTitle(b, t).trim();
      const prefix = cleanDivider ? `【${t}】\n\n${cleanDivider}\n\n` : `【${t}】\n\n`;
      const nextTitle = /^序[章言]?/.test(t) && !nt.includes(t) ? `${t} · ${nt}` : nt;
      result[i + 1] = [nextTitle, `${prefix}${nb}`];
      continue;
    }
    if (isStubCard && merged.length > 0) {
      const [pt, pb] = merged[merged.length - 1];
      const cleanDivider = cleanLeadingChapterTitle(b, t).trim();
      if (cleanDivider) merged[merged.length - 1] = [pt, `${pb}\n\n【${t}】\n\n${cleanDivider}`];
      continue;
    }
    merged.push([t, b]);
  }
  return merged;
}

export function mergeTinyChapters(chapters: Array<[string, string]>, minChars = 100): Array<[string, string]> {
  const merged: Array<[string, string]> = [];
  for (const [rawTitle, body] of chapters) {
    const title = cleanChapterTitle(rawTitle);
    if (merged.length && merged[merged.length - 1][1].trim().length < minChars) {
      const [prevTitle, prevBody] = merged.pop()!;
      merged.push([headingKey(prevTitle) === headingKey(title) ? title : `${prevTitle} · ${title}`, prevBody + body]);
    } else if (merged.length && headingKey(merged[merged.length - 1][0]) === headingKey(title) && merged[merged.length - 1][1].trim().length < 300) {
      const [, prevBody] = merged.pop()!;
      merged.push([title, prevBody + body]);
    } else {
      merged.push([title, body]);
    }
  }
  return sanitizeBookChapters(merged);
}

export function autoExtractChapters(text: string): Array<[string, string]> {
  const printed = splitByPrintedToc(text);
  if (printed.length >= 3) return sanitizeBookChapters(printed);
  const titles = extractTocTitles(text);
  if (titles.length >= 2) {
    return sanitizeBookChapters(splitByToc(text, titles));
  }
  return sanitizeBookChapters(splitUniform(text, 5));
}

/**
 * 安全边界吸附算法：在预期切分下标附近优先寻找自然段换行（\n\n）、单行换行（\n）或句末标点，
 * 绝不允许从汉字词语或完整句子正中间拦腰截断（如把“大脑”切开成“大”和“脑”）。
 */
function snapCutPoint(text: string, target: number, minIdx: number, maxIdx: number): number {
  const safeMin = Math.max(1, minIdx);
  const safeMax = Math.min(text.length - 1, maxIdx);
  if (safeMin >= safeMax) return Math.max(0, Math.min(text.length, target));

  const windowStart = Math.max(safeMin, target - 700);
  const windowEnd = Math.min(safeMax, target + 700);
  const slice = text.slice(windowStart, windowEnd);

  // 1. 寻找距离 target 最近的 \n\n（自然段结尾）
  let bestPos = -1;
  let bestDist = Infinity;
  let idx = slice.indexOf("\n\n");
  while (idx >= 0) {
    const absPos = windowStart + idx + 2;
    const dist = Math.abs(absPos - target);
    if (dist < bestDist) {
      bestDist = dist;
      bestPos = absPos;
    }
    idx = slice.indexOf("\n\n", idx + 2);
  }
  if (bestPos >= safeMin && bestPos <= safeMax) return bestPos;

  // 2. 寻找最近的句末标点 + 换行，或纯句末标点后 1 位
  for (const m of slice.matchAll(/[。！？!?…”」』\)]\s*/g)) {
    const absPos = windowStart + (m.index || 0) + m[0].length;
    const dist = Math.abs(absPos - target);
    if (absPos >= safeMin && absPos <= safeMax && dist < bestDist) {
      bestDist = dist;
      bestPos = absPos;
    }
  }
  if (bestPos >= safeMin && bestPos <= safeMax) return bestPos;

  // 3. 退而寻找任意换行符
  let nlIdx = slice.indexOf("\n");
  while (nlIdx >= 0) {
    const absPos = windowStart + nlIdx + 1;
    const dist = Math.abs(absPos - target);
    if (dist < bestDist) {
      bestDist = dist;
      bestPos = absPos;
    }
    nlIdx = slice.indexOf("\n", nlIdx + 1);
  }
  if (bestPos >= safeMin && bestPos <= safeMax) return bestPos;

  return Math.max(safeMin, Math.min(safeMax, target));
}

export function splitByTocCount(text: string, toc: string[]): Array<[string, string]> {
  const titles = toc.map((t) => t.replace(/\s+\d+$/, "").trim()).filter(Boolean);
  if (titles.length < 2) return [];
  const scope = text.slice(0, Math.max(5000, Math.floor(text.length * 0.08)));
  let start = 0;
  for (const title of titles) {
    const at = scope.lastIndexOf(title);
    if (at >= 0) start = Math.max(start, at + title.length);
  }
  const body = text.slice(start);
  if (body.length < titles.length * 1200) return [];
  const step = Math.max(1, Math.floor(body.length / titles.length));
  const cuts: number[] = [0];
  for (let i = 1; i < titles.length; i++) {
    const prev = cuts[cuts.length - 1];
    const target = i * step;
    cuts.push(snapCutPoint(body, target, prev + 200, body.length - (titles.length - i) * 200));
  }
  cuts.push(body.length);
  return titles.map((title, i) => [title, body.slice(cuts[i], cuts[i + 1]).trim()]);
}

export function splitUniform(text: string, n: number): Array<[string, string]> {
  if (n <= 1) return [["第1部分", text]];
  const step = Math.floor(text.length / n);
  const cuts: number[] = [0];
  for (let i = 1; i < n; i++) {
    const prev = cuts[cuts.length - 1];
    const target = i * step;
    cuts.push(snapCutPoint(text, target, prev + 200, text.length - (n - i) * 200));
  }
  cuts.push(text.length);
  return Array.from({ length: n }, (_, i) => [
    `第${i + 1}部分`,
    text.slice(cuts[i], cuts[i + 1]).trim(),
  ]);
}

/**
 * 将章节名拆分为「主标题」与「副标题/小标」
 * 例如："第二十章 阅读的第四个层次：主题阅读" -> { main: "第二十章 阅读的第四个层次", sub: "主题阅读" }
 * 例如："附录 · 局外人美国版自序" -> { main: "附录", sub: "局外人美国版自序" }
 * 例如："第一章 精神" -> { main: "第一章 精神", sub: null }
 */
export function parseChapterTitle(t: string): { main: string; sub: string | null } {
  if (!t) return { main: "", sub: null };
  const s = t.trim();
  const colonIdx = s.search(/[：:]/);
  if (colonIdx > 0 && colonIdx < s.length - 1) {
    return { main: s.slice(0, colonIdx).trim(), sub: s.slice(colonIdx + 1).trim() };
  }
  const dashMatch = s.match(/^(.+?)\s*[—–-]{2,}\s*(.+)$/);
  if (dashMatch) {
    return { main: dashMatch[1].trim(), sub: dashMatch[2].trim() };
  }
  const dotMatch = s.match(/^(.+?)\s+[·•]\s+(.+)$/);
  if (dotMatch) {
    return { main: dotMatch[1].trim(), sub: dotMatch[2].trim() };
  }
  return { main: s, sub: null };
}
