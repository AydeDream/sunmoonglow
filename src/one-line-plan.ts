export interface OneLineSchedule {
  title: string;
  due: string;
  dueEnd?: string;
  goalIndex: number;
}

export interface OneLinePlan {
  goals: string[];
  schedules: OneLineSchedule[];
  errors: string[];
}

export interface MonthGoalScheduleItem {
  title: string;
  due: string;
  dueEnd?: string;
  timeStart?: string;
  timeEnd?: string;
}

export interface MonthGoalEntryItem {
  title: string;
  due?: string;
  hasExplicitDate: boolean;
  schedules: MonthGoalScheduleItem[];
  /** 「每天读4章」这类：整月每天重复的一件事，渲染时只显示一条 */
  repeatDaily?: string;
  /** 该目标是否要在全年每个月都铺一份（如「每月读100章」） */
  repeatMonthly?: boolean;
}

export interface ParsedMonthGoalEntryResult {
  goals: MonthGoalEntryItem[];
  errors: string[];
}

function cleanGoalOrScheduleTitle(str: string): string {
  let s = str.trim();
  for (let i = 0; i < 3; i++) {
    s = s
      .replace(/^(?:我在|我|在|于)\s*/, '')
      .replace(/^(?:分别|各自|依次|依次在|分别在|分别于|分别是|分别为|安排在|定在|时间在|时间定在|时间为)\s*/, '')
      .replace(/^(?:本周|这周|下下个月|下个月|下月|本月|这个月)(?:要|想|计划|完成|安排|重点)?/i, '')
      .replace(/^(?:要去|准备去|打算去|计划去|要|想|准备|计划|进行|安排)\s*/i, '')
      .replace(/^(?:都|均|各)?(?:有|安排|进行|去做|做)\s*/i, '')
      .replace(/^(?:在|于|预计|安排|计划|截止|开始)\s*/i, '')
      .replace(/^(?:至|到|~|－|-|—|–)\s*/, '')
      .replace(/^\d{1,2}\s*[.、)）]\s*/, '')
      .replace(/[至到~－\-—–]+$/, '')
      .replace(/[。，、；;\s]+(?:截止|前|底|末)?\s*$/, '')
      .replace(/[:：]/g, ' ')
      .replace(/^[。，、；;\s]+/, '')
      .replace(/[。，、；;\s]+$/, '')
      .trim();
  }
  return s;
}

export function copyDuplicateIcon(): string {
  return `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="copy-duplicate-icon" aria-hidden="true"><rect x="8" y="8" width="13" height="13" rx="2" ry="2"></rect><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"></path></svg>`;
}

export function editPencilIcon(): string {
  return `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" class="edit-pencil-icon" aria-hidden="true"><path d="M19.5 4.5a2.12 2.12 0 0 0-3 0L4 17l-1 4 4-1L19.5 7.5a2.12 2.12 0 0 0 0-3z"></path><path d="m14.5 6.5 3 3"></path></svg>`;
}

export function deleteCloseIcon(): string {
  return `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" class="delete-close-icon" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>`;
}

export function parseNaturalDateAndTitle(
  text: string,
  baseDateStr?: string
): { title: string; due: string; hasExplicitDate: boolean } {
  const defaultDate = baseDateStr || new Date().toISOString().slice(0, 10);
  const parts = defaultDate.split('-').map(Number);
  const curYear = parts[0] || new Date().getFullYear();
  const curMonth = parts[1] || (new Date().getMonth() + 1);
  const curDay = parts[2] || new Date().getDate();

  const baseDt = new Date(curYear, curMonth - 1, curDay, 12);
  const pad2 = (n: number) => String(n).padStart(2, '0');
  const fmtDate = (d: Date) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

  const cleanText = (text || '').trim();
  if (!cleanText) return { title: '', due: defaultDate, hasExplicitDate: false };

  let due: string | null = null;
  let matchedToken = '';

  // 1. 相对天数
  const relDays: [string, number][] = [
    ['大后天', 3], ['后天', 2], ['明天', 1], ['明日', 1], ['次日', 1],
    ['今天', 0], ['今日', 0], ['当天', 0], ['当日', 0],
    ['大前天', -3], ['前天', -2], ['昨天', -1], ['昨日', -1]
  ];
  for (const [k, v] of relDays) {
    if (cleanText.includes(k)) {
      const target = new Date(baseDt.getTime() + v * 86400000);
      due = fmtDate(target);
      matchedToken = k;
      break;
    }
  }

  // 2. X天后 / X天前
  if (!due) {
    const mAfter = cleanText.match(/(\d+|两)\s*天后/);
    if (mAfter) {
      const num = mAfter[1] === '两' ? 2 : Number(mAfter[1]);
      const target = new Date(baseDt.getTime() + num * 86400000);
      due = fmtDate(target);
      matchedToken = mAfter[0];
    } else {
      const mBefore = cleanText.match(/(\d+|两)\s*天前/);
      if (mBefore) {
        const num = mBefore[1] === '两' ? 2 : Number(mBefore[1]);
        const target = new Date(baseDt.getTime() - num * 86400000);
        due = fmtDate(target);
        matchedToken = mBefore[0];
      }
    }
  }

  // 3. 相对月
  if (!due) {
    if (cleanText.includes('下月底') || cleanText.includes('下月末')) {
      const token = cleanText.includes('下月底') ? '下月底' : '下月末';
      const nmYear = curMonth < 12 ? curYear : curYear + 1;
      const nmMonth = curMonth < 12 ? curMonth + 1 : 1;
      const lastDay = new Date(nmYear, nmMonth, 0).getDate();
      due = `${nmYear}-${pad2(nmMonth)}-${pad2(lastDay)}`;
      matchedToken = token;
    } else if (cleanText.includes('本月底') || cleanText.includes('本月末') || cleanText.includes('月底')) {
      const token = cleanText.includes('本月底') ? '本月底' : cleanText.includes('本月末') ? '本月末' : '月底';
      const lastDay = new Date(curYear, curMonth, 0).getDate();
      due = `${curYear}-${pad2(curMonth)}-${pad2(lastDay)}`;
      matchedToken = token;
    } else if (/下下个月|下下月|下个月|下月/.test(cleanText)) {
      const token = cleanText.includes('下下个月') ? '下下个月'
        : cleanText.includes('下下月') ? '下下月'
        : cleanText.includes('下个月') ? '下个月' : '下月';
      const shift = token.startsWith('下下') ? 2 : 1;
      let nmMonth = curMonth + shift;
      let nmYear = curYear;
      while (nmMonth > 12) { nmMonth -= 12; nmYear += 1; }
      // 把「15-18号」这类区间整段吃掉，标题才不会剩下「-18号」
      const mSub = cleanText.match(new RegExp(token + '\\s*(\\d{1,2})\\s*(?:[日号])?(?:\\s*(?:至|到|~|－|-|—|–)\\s*\\d{1,2}\\s*[日号]?)?'));
      if (mSub && mSub[1]) {
        const d = Number(mSub[1]);
        const maxDay = new Date(nmYear, nmMonth, 0).getDate();
        if (d >= 1 && d <= maxDay) {
          due = `${nmYear}-${pad2(nmMonth)}-${pad2(d)}`;
          matchedToken = mSub[0];
        }
      }
      if (!due) {
        due = `${nmYear}-${pad2(nmMonth)}-01`;
        matchedToken = token;
      }
    } else if (cleanText.includes('这个月') || cleanText.includes('本月')) {
      const token = cleanText.includes('这个月') ? '这个月' : '本月';
      const mSub = cleanText.match(new RegExp(token + '\\s*(\\d{1,2})\\s*[日号]?'));
      if (mSub && mSub[1]) {
        const d = Number(mSub[1]);
        due = `${curYear}-${pad2(curMonth)}-${pad2(d)}`;
        matchedToken = mSub[0];
      }
    }
  }

  // 4. 具体日期（优先于「周末」等相对周词，避免「预约周末… 12.5日」被误吃掉「周末」）
  if (!due) {
    const mAbs = cleanText.match(/(?:(20\d{2})\s*[年./\-]\s*)?(1[0-2]|0?[1-9])\s*[月./\-]\s*(\d{1,2})\s*[日号]?/);
    // "3-5 条文案" / "2.5 小时" 这类区间、小数、版本号不是日期：
    // 写清「月」、末尾带「日/号」、带上年份、整串就是一个日期、用 / 分隔、或日 > 12 时才当日期处理
    const absToken = mAbs ? mAbs[0] : '';
    const absIsDate = !!mAbs && (
      /月/.test(absToken)
      || /[日号]$/.test(absToken)
      || !!mAbs[1]
      || /^\d{1,2}\s*\/\s*\d{1,2}\s*[日号]?$/.test(absToken)
      || cleanText.replace(/[，,。；;、\s]/g, '') === absToken.replace(/[，,。；;、\s]/g, '')
      // 后半段超过 12 一定不是"3-5 条""1-2 人"这种区间，可以放心当日期
      || Number(mAbs[3]) > 12
    );
    if (mAbs && absIsDate) {
      const y = Number(mAbs[1] || curYear);
      const m = Number(mAbs[2]);
      const d = Number(mAbs[3]);
      const maxDay = new Date(y, m, 0).getDate();
      if (d >= 1 && d <= maxDay) {
        due = `${y}-${pad2(m)}-${pad2(d)}`;
        matchedToken = mAbs[0];
      }
    } else {
      // 「第15号文件」是序号不是日期：前面紧跟"第"或数字的一律跳过
      const mDay = cleanText.match(/(?:^|[^\d第.])(\d{1,2})\s*[日号]/);
      if (mDay) {
        const d = Number(mDay[1]);
        const maxDay = new Date(curYear, curMonth, 0).getDate();
        if (d >= 1 && d <= maxDay) {
          due = `${curYear}-${pad2(curMonth)}-${pad2(d)}`;
          matchedToken = mDay[0].replace(/^[^\d]+/, '');
        }
      }
      // 单独的数字是待办内容；只有写明「号 / 日」或月日时才推断日期。
    }
  }

  // 5. 相对周
  if (!due) {
    const dayMap: Record<string, number> = {
      '一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '日': 0, '天': 0,
      '1': 1, '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 0
    };
    if (cleanText.includes('下周末')) {
      const curW = baseDt.getDay() || 7;
      const daysToNextSat = (7 - curW) + 6;
      due = fmtDate(new Date(baseDt.getTime() + daysToNextSat * 86400000));
      matchedToken = '下周末';
    } else if (cleanText.includes('本周末') || cleanText.includes('周末')) {
      const token = cleanText.includes('本周末') ? '本周末' : '周末';
      const curW = baseDt.getDay() || 7;
      const daysToSat = 6 - curW >= 0 ? 6 - curW : 0;
      due = fmtDate(new Date(baseDt.getTime() + daysToSat * 86400000));
      matchedToken = token;
    } else {
      const mNextWeek = cleanText.match(/(?:下周|下星期|下礼拜)\s*([一二三四五六日天1-7])?/);
      if (mNextWeek) {
        const curW = baseDt.getDay() || 7;
        const daysToNextMon = (7 - curW) + 1;
        const nextMon = new Date(baseDt.getTime() + daysToNextMon * 86400000);
        if (mNextWeek[1]) {
          const targetW = dayMap[mNextWeek[1]];
          const offset = targetW === 0 ? 6 : targetW - 1;
          due = fmtDate(new Date(nextMon.getTime() + offset * 86400000));
        } else {
          due = fmtDate(nextMon);
        }
        matchedToken = mNextWeek[0];
      } else {
        const mThisWeek = cleanText.match(/(?:本周|这周|周|星期|礼拜)\s*([一二三四五六日天1-7])/);
        if (mThisWeek) {
          const targetW = dayMap[mThisWeek[1]];
          const curW = baseDt.getDay();
          let diffW = targetW - curW;
          if (!mThisWeek[0].includes('本') && !mThisWeek[0].includes('这') && diffW <= 0) {
            diffW += 7;
          }
          due = fmtDate(new Date(baseDt.getTime() + diffW * 86400000));
          matchedToken = mThisWeek[0];
        }
      }
    }
  }

  let title = cleanText;
  const hasExplicitDate = !!due;
  // 方案 A：仅剥离句首/句尾独立出现的纯数字命令式日期（如 "12/20 交报告"、"2026-12-20 交报告"），
  // 自然中文语句（如 "周六去上海"、"明天下午开会"、"下周三交方案"）既精准识别日期，又完整保留原句文字
  if (matchedToken && !/^\d{1,2}$/.test(cleanText)) {
    const isPureNumericDateToken = /^(?:20\d{2}\s*[-/.]\s*)?\d{1,2}\s*[-/.]\s*\d{1,2}$/.test(matchedToken.trim());
    if (isPureNumericDateToken) {
      const escapedTok = matchedToken.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const strippedLead = cleanText.replace(new RegExp(`^${escapedTok}(?:[，,。；;、:\\s\\-—–~～]+|$)`), '').trim();
      const strippedTail = cleanText.replace(new RegExp(`(?:^|[，,。；;、:\\s\\-—–~～]+)${escapedTok}$`), '').trim();
      if (strippedLead !== cleanText && strippedLead) {
        title = strippedLead;
      } else if (strippedTail !== cleanText && strippedTail) {
        title = strippedTail;
      }
    }
  }

  return {
    title: title || cleanText,
    due: due || defaultDate,
    hasExplicitDate
  };
}

function parseChineseHourNum(token: string): number | null {
  const s = (token || '').trim();
  if (/^\d{1,2}$/.test(s)) return Number(s);
  const map: Record<string, number> = {
    '零': 0, '〇': 0, '一': 1, '二': 2, '两': 2, '三': 3, '四': 4,
    '五': 5, '六': 6, '七': 7, '八': 8, '九': 9, '十': 10,
    '十一': 11, '十二': 12
  };
  if (s in map) return map[s];
  if (s.startsWith('十') && s.length === 2 && s[1] in map) return 10 + map[s[1]];
  if (s.startsWith('二十') && s.length === 3 && s[2] in map) return 20 + map[s[2]];
  return null;
}

function normalizeHourByPeriod(hour: number, period?: string): number {
  if (!period) return hour;
  if (/下午|傍晚|晚上|今晚|明晚|夜间|晚间|晚/.test(period)) {
    if (hour >= 1 && hour <= 11) return hour + 12;
  } else if (/中午/.test(period)) {
    if (hour >= 1 && hour <= 5) return hour + 12;
  } else if (/凌晨|清晨|早上|上午|早/.test(period)) {
    if (hour === 12) return 0;
  }
  return hour;
}

function formatHm(h: number, m: number): string {
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * 从自然语言计划文本中提取具体时间 / 时间段，并保留干净可读的剩余文本
 * 支持：09:00-11:00、18:30、晚上6点、晚上8点半、下午2点到4点半、上午9点15分、上午/下午/晚上 等
 */
export function extractScheduleTimeRange(raw: string): { timeStart?: string; timeEnd?: string; text: string } {
  const pad2 = (n: number) => String(n).padStart(2, '0');
  let text = (raw || '').trim();
  if (!text) return { text };

  // 1. 冒号时间段 / 时间点：09:00-11:00 或 晚上8:30
  const colonRe = /(?:(凌晨|清晨|早上|上午|中午|下午|傍晚|晚上|今晚|明早|明晚|夜间|晚间)\s*)?(\d{1,2})[:：](\d{2})(?:\s*[-~—至到]\s*(?:(凌晨|清晨|早上|上午|中午|下午|傍晚|晚上|今晚|明早|明晚|夜间|晚间)\s*)?(\d{1,2})[:：](\d{2}))?/;
  const cm = text.match(colonRe);
  if (cm) {
    let h1 = Number(cm[2]);
    const m1 = Number(cm[3]);
    const p1 = cm[1] || '';
    const looksLikeMonthDay = !p1 && !cm[4] && !cm[5] && h1 >= 1 && h1 <= 12 && m1 >= 1 && m1 <= 31 && !/(?:点|分|时)/.test(raw) && !/(?:月|日|号)/.test(raw);
    if (!looksLikeMonthDay && h1 >= 0 && h1 <= 23 && m1 >= 0 && m1 <= 59) {
      h1 = normalizeHourByPeriod(h1, p1);
      const timeStart = formatHm(h1, m1);
      let timeEnd: string | undefined;
      if (cm[5] !== undefined && cm[6] !== undefined) {
        let h2 = normalizeHourByPeriod(Number(cm[5]), cm[4] || p1);
        const m2 = Number(cm[6]);
        if (h2 >= 0 && h2 <= 23 && m2 >= 0 && m2 <= 59) timeEnd = formatHm(h2, m2);
      }
      text = text
        .replace(cm[0], ' ')
        .replace(/[，,、；;：:\s]+$/g, '')
        .replace(/^[，,、；;：:\s]+/g, '')
        .replace(/\s{2,}/g, ' ')
        .trim();
      return { timeStart, timeEnd, text };
    }
  }

  // 2. 中文时间段 / 时间点：晚上6点、晚上8点半、早上八点钟、下午2点到4点半、18点30分
  const cnTimePart = '(?:(凌晨|清晨|早上|上午|中午|下午|傍晚|晚上|今晚|明早|明晚|夜间|晚间)\\s*)?(\\d{1,2}|[零〇一二两三四五六七八九十]{1,3})\\s*[点时]钟?(?:\\s*(半|(\\d{1,2})\\s*分?))?';
  const cnRe = new RegExp(`${cnTimePart}(?:\\s*[-~—至到]\\s*${cnTimePart})?`);
  const nm = text.match(cnRe);
  if (nm) {
    const p1 = nm[1] || '';
    const rawH1 = parseChineseHourNum(nm[2]);
    const m1 = nm[3] === '半' ? 30 : (nm[4] ? Number(nm[4]) : 0);
    if (rawH1 !== null && rawH1 >= 0 && rawH1 <= 23 && m1 >= 0 && m1 <= 59) {
      const h1 = normalizeHourByPeriod(rawH1, p1);
      const timeStart = `${pad2(h1)}:${pad2(m1)}`;
      let timeEnd: string | undefined;
      if (nm[6]) {
        const p2 = nm[5] || p1;
        const rawH2 = parseChineseHourNum(nm[6]);
        const m2 = nm[7] === '半' ? 30 : (nm[8] ? Number(nm[8]) : 0);
        if (rawH2 !== null && rawH2 >= 0 && rawH2 <= 23 && m2 >= 0 && m2 <= 59) {
          let h2 = normalizeHourByPeriod(rawH2, p2);
          if (!nm[5] && h2 < h1 && h2 + 12 <= 23) h2 += 12;
          timeEnd = `${pad2(h2)}:${pad2(m2)}`;
        }
      }
      text = text
        .replace(nm[0], ' ')
        .replace(/[，,、；;：:\s]+$/g, '')
        .replace(/^[，,、；;：:\s]+/g, '')
        .replace(/\s{2,}/g, ' ')
        .trim();
      return { timeStart, timeEnd, text };
    }
  }

  // 3. 纯时段词（如：上午开会、下午健身、每周四晚上、12号晚上）
  const periodOnly = text.match(/(?:^|[\s的日号一二三四五六天）)】\]、，,])(凌晨|清晨|早上|上午|中午|下午|傍晚|晚上|夜间)(?=\s*[\u4e00-\u9fa5A-Za-z0-9]|$)/)
    || text.match(/(凌晨|清晨|早上|上午|中午|下午|傍晚|晚上|夜间)\s*$/);
  if (periodOnly) {
    const slot = periodOnly[1];
    const stripped = text
      .replace(slot, ' ')
      .replace(/[，,、；;：:\s]+$/g, '')
      .replace(/^[，,、；;：:\s]+/g, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
    if (stripped.length >= 2) {
      return { timeStart: slot, text: stripped };
    }
  }

  return { text };
}

export function parseBatchScheduleFromText(
  raw: string,
  currentMonth: string,
  defaultGoalId: string = '',
  defaultDate?: string
): MonthGoalScheduleItem[] {
  const defaultMonth = new Date().toISOString().slice(0, 7);
  const [curY0, curM0] = (currentMonth || defaultMonth).split('-').map(Number);
  const pad2 = (n: number) => String(n).padStart(2, '0');
  const schedules: MonthGoalScheduleItem[] = [];

  let text = raw.trim();

  // 「下个月 / 下下个月」前缀：把整行的目标月份往后推，后面的日期都落在那个月
  let monthShift = 0;
  const monthPrefix = text.match(/^(?:下下个月|下下月|下个月|下月)\s*/);
  if (monthPrefix) {
    monthShift = /下下/.test(monthPrefix[0]) ? 2 : 1;
    text = text.slice(monthPrefix[0].length).trim();
  }
  const totalMonth = curM0 + monthShift;
  const curY = curY0 + Math.floor((totalMonth - 1) / 12);
  const curM = ((totalMonth - 1) % 12) + 1;
  const lastDay = new Date(curY, curM, 0).getDate();
  const extractedTime = extractScheduleTimeRange(text);
  const timeStart = extractedTime.timeStart;
  const timeEnd = extractedTime.timeEnd;
  text = extractedTime.text;

  // 1. 每周X / 每周X、Y / 每个周X (如: 每周二打羽毛球, 每周二、四、六慢跑)
  const weekdayPattern = /(?:每|每个)\s*(?:周|星期|礼拜)\s*([一二三四五六日天1-7](?:\s*[、,，和与]\s*[一二三四五六日天1-7])*)/;
  const wm = text.match(weekdayPattern);
  if (wm) {
    const dayMap: Record<string, number> = {
      '一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '日': 0, '天': 0,
      '1': 1, '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 0
    };
    const targetDays = new Set(
      wm[1].split(/[、,，和与\s]+/).map(ch => dayMap[ch]).filter(n => n !== undefined)
    );
    const title = cleanGoalOrScheduleTitle(text.replace(wm[0], ' ')) || '常规安排';
    if (targetDays.size > 0) {
      for (let d = 1; d <= lastDay; d++) {
        const dt = new Date(curY, curM - 1, d, 12);
        if (targetDays.has(dt.getDay())) {
          schedules.push({
            title,
            due: `${curY}-${pad2(curM)}-${pad2(d)}`,
            timeStart,
            timeEnd
          });
        }
      }
    }
    if (schedules.length > 0) return schedules;
  }

  // 2. 多个具体几号 (如: 1号、8号、15号、22号、29号聚会 或 1、5、15、22、29号都安排有聚会)
  const multiDayPattern = /(?:(\d{1,2})\s*[日号]?\s*[、,，\s和与]+\s*)+(\d{1,2})\s*[日号]/;
  const multiMatch = text.match(multiDayPattern);
  if (multiMatch) {
    const segment = multiMatch[0];
    const dayNumbers = segment.match(/\d{1,2}/g)?.map(Number).filter(d => d >= 1 && d <= lastDay) || [];
    if (dayNumbers.length > 1) {
      const title = cleanGoalOrScheduleTitle(text.replace(segment, ' ')) || '日程安排';
      for (const d of dayNumbers) {
        schedules.push({
          title,
          due: `${curY}-${pad2(curM)}-${pad2(d)}`,
          timeStart,
          timeEnd
        });
      }
      return schedules;
    }
  }

  // 3. 日期范围: 12号到15号, 11/12-11/15, 12-15号
  const rangeRegex = /(?:(20\d{2})\s*[年./·点\-]\s*)?(?:(1[0-2]|0?[1-9])\s*[月./·:：点\-]\s*)?(\d{1,2})\s*[日号]?\s*(?:至|到|~|－|-|—|–)\s*(?:(20\d{2})\s*[年./·点\-]\s*)?(?:(1[0-2]|0?[1-9])\s*[月./·:：点\-]\s*)?(\d{1,2})\s*[日号]?/;
  const rangeMatch = text.match(rangeRegex);
  if (rangeMatch) {
    const y1 = Number(rangeMatch[1] || curY);
    const m1 = Number(rangeMatch[2] || curM);
    const d1 = Number(rangeMatch[3]);
    const y2 = Number(rangeMatch[4] || y1);
    const m2 = Number(rangeMatch[5] || m1);
    const d2 = Number(rangeMatch[6]);
    const maxDay1 = new Date(y1, m1, 0).getDate();
    const maxDay2 = new Date(y2, m2, 0).getDate();
    if (d1 >= 1 && d1 <= maxDay1 && d2 >= 1 && d2 <= maxDay2) {
      const due = `${y1}-${pad2(m1)}-${pad2(d1)}`;
      const dueEnd = `${y2}-${pad2(m2)}-${pad2(d2)}`;
      const title = cleanGoalOrScheduleTitle(text.replace(rangeMatch[0], ' ')) || '阶段安排';
      schedules.push({
        title,
        due,
        dueEnd: dueEnd !== due ? dueEnd : undefined,
        timeStart,
        timeEnd
      });
      return schedules;
    }
  }

  // 4. 自然语言与单日解析
  const fallbackDate = (defaultDate && /^\d{4}-\d{2}-\d{2}$/.test(defaultDate))
    ? defaultDate
    : (currentMonth === defaultMonth ? `${curY}-${pad2(curM)}-${pad2(new Date().getDate())}` : `${curY}-${pad2(curM)}-01`);
  const natural = parseNaturalDateAndTitle(text, fallbackDate);
  if (natural.hasExplicitDate) {
    const title = cleanGoalOrScheduleTitle(natural.title) || '日程安排';
    schedules.push({
      title,
      due: natural.due,
      timeStart,
      timeEnd
    });
    return schedules;
  }

  // 默认单项（若未说明日期，优先使用传入的 defaultDate 焦点日期）
  const fallbackTitle = cleanGoalOrScheduleTitle(text) || '未命名安排';
  schedules.push({
    title: fallbackTitle,
    due: fallbackDate,
    timeStart,
    timeEnd
  });
  return schedules;
}

function parseSingleGoalSentence(
  raw: string,
  curYear: number,
  curMonthNum: number,
  lastDay: number
): {
  title: string;
  due?: string;
  dueEnd?: string;
  timeStart?: string;
  timeEnd?: string;
  hasExplicitDate: boolean;
} {
  const pad2 = (n: number) => String(n).padStart(2, '0');
  const extractedTime = extractScheduleTimeRange(raw);
  let timeStart = extractedTime.timeStart;
  const timeEnd = extractedTime.timeEnd;
  let text = extractedTime.text;

  // 0. 今天 / 今晚 / 明天 / 后天 等相对日期：以「真实今天」为基准（而不是当月 1 号）
  const relWordMatch = raw.match(/大后天|后天|明天|明晚|明早|今天|今晚|今早/);
  if (relWordMatch) {
    const word = relWordMatch[0];
    const offsetMap: Record<string, number> = { 今天: 0, 今晚: 0, 今早: 0, 明天: 1, 明晚: 1, 明早: 1, 后天: 2, 大后天: 3 };
    const base = new Date();
    const target = new Date(base.getFullYear(), base.getMonth(), base.getDate() + offsetMap[word]);
    const due = `${target.getFullYear()}-${pad2(target.getMonth() + 1)}-${pad2(target.getDate())}`;
    if (!timeStart) {
      if (word === '今晚' || word === '明晚') timeStart = '晚上';
      else if (word === '今早' || word === '明早') timeStart = '早上';
    }
    const cleaned = cleanGoalOrScheduleTitle(text.replace(word, ' '));
    return {
      title: cleaned || '月度重点',
      due,
      timeStart,
      timeEnd,
      hasExplicitDate: true
    };
  }

  // 1. 日期范围: 12号到15号, 11/12-11/15, 11月12日至15日, 12-15号, 12点14到20
  const rangeRegex = /(?:(20\d{2})\s*[年./·点\-]\s*)?(?:(1[0-2]|0?[1-9])\s*[月./·:：点\-]\s*)?(\d{1,2})\s*[日号]?\s*(?:至|到|~|－|-|—|–)\s*(?:(20\d{2})\s*[年./·点\-]\s*)?(?:(1[0-2]|0?[1-9])\s*[月./·:：点\-]\s*)?(\d{1,2})\s*[日号]?/;
  const rangeMatch = text.match(rangeRegex);
  if (rangeMatch) {
    const y1 = Number(rangeMatch[1] || curYear);
    const m1 = Number(rangeMatch[2] || curMonthNum);
    const d1 = Number(rangeMatch[3]);
    const y2 = Number(rangeMatch[4] || y1);
    const m2 = Number(rangeMatch[5] || m1);
    const d2 = Number(rangeMatch[6]);
    const maxDay1 = new Date(y1, m1, 0).getDate();
    const maxDay2 = new Date(y2, m2, 0).getDate();
    if (d1 >= 1 && d1 <= maxDay1 && d2 >= 1 && d2 <= maxDay2) {
      const due = `${y1}-${pad2(m1)}-${pad2(d1)}`;
      const dueEnd = `${y2}-${pad2(m2)}-${pad2(d2)}`;
      const title = cleanGoalOrScheduleTitle(text.replace(rangeMatch[0], ' '));
      return {
        title: title || '月度重点',
        due,
        dueEnd: dueEnd !== due ? dueEnd : undefined,
        timeStart,
        timeEnd,
        hasExplicitDate: true
      };
    }
  }

  // 2. 单月单日: 如 11/20, 11月20日, 2026/11/20, 12:23, 2026.11.14, 12点14, 12.3, 12月3日, 截止 12 月 3 日
  const singleDateRegex = /(?:(20\d{2})\s*[年./·点\-]\s*)?(1[0-2]|0?[1-9])\s*[月./·:：点\-]\s*(\d{1,2})\s*[日号]?/;
  const singleMatch = text.match(singleDateRegex);
  if (singleMatch) {
    const y = Number(singleMatch[1] || curYear);
    const m = Number(singleMatch[2]);
    const d = Number(singleMatch[3]);
    const maxDay = new Date(y, m, 0).getDate();
    if (d >= 1 && d <= maxDay) {
      const due = `${y}-${pad2(m)}-${pad2(d)}`;
      const title = cleanGoalOrScheduleTitle(text.replace(singleMatch[0], ' '));
      return {
        title: title || '月度重点',
        due,
        timeStart,
        timeEnd,
        hasExplicitDate: true
      };
    }
  }

  // 2.5 相对月 + 日: 下个月3号 / 下下个月15号，必须优先于「仅几号」，否则会落到本月
  if (/下下个月|下下月|下个月|下月/.test(text)) {
    const relMonth = parseNaturalDateAndTitle(text, `${curYear}-${pad2(curMonthNum)}-01`);
    if (relMonth.hasExplicitDate) {
      const title = cleanGoalOrScheduleTitle(relMonth.title) || '月度重点';
      return {
        title,
        due: relMonth.due,
        timeStart,
        timeEnd,
        hasExplicitDate: true
      };
    }
  }

  // 3. 仅几号/几日: 如 15号, 20日, 截止10日, 截止 10 日
  const dayOnlyRegex = /(?:截止|在|于)?\s*(3[01]|[12]\d|0?[1-9])\s*[日号]/;
  const dayMatch = text.match(dayOnlyRegex);
  if (dayMatch) {
    const d = Number(dayMatch[1]);
    if (d >= 1 && d <= lastDay) {
      const due = `${curYear}-${pad2(curMonthNum)}-${pad2(d)}`;
      const title = cleanGoalOrScheduleTitle(text.replace(dayMatch[0], ' '));
      return {
        title: title || '月度重点',
        due,
        timeStart,
        timeEnd,
        hasExplicitDate: true
      };
    }
  }

  // 4. 自然语言日期解析 (如: 下周, 下月底, 2天后等)：当前月份用真实今天作基准，其它月份用当月 1 号
  const nowForNatural = new Date();
  const naturalBase = (nowForNatural.getFullYear() === curYear && nowForNatural.getMonth() + 1 === curMonthNum)
    ? `${curYear}-${pad2(curMonthNum)}-${pad2(nowForNatural.getDate())}`
    : `${curYear}-${pad2(curMonthNum)}-01`;
  const natural = parseNaturalDateAndTitle(text, naturalBase);
  if (natural.hasExplicitDate) {
    const title = cleanGoalOrScheduleTitle(natural.title) || '月度重点';
    return {
      title,
      due: natural.due,
      timeStart,
      timeEnd,
      hasExplicitDate: true
    };
  }

  return {
    title: cleanGoalOrScheduleTitle(raw),
    timeStart,
    timeEnd,
    hasExplicitDate: false
  };
}

function parseMultiOrRangeDates(
  rawText: string,
  curYear: number,
  curMonthNum: number
): { title: string; due: string; schedules: MonthGoalScheduleItem[]; hasExplicitDate: boolean } | null {
  const pad2 = (n: number) => String(n).padStart(2, '0');
  let cleanInput = rawText.trim()
    .replace(/^(?:我在|我|在|于|本月|这个月)\s*/, '')
    .replace(/^(?:我)?\s*(?:本月|这个月)\s*/, '')
    .replace(/^(?:分别|将|会|要|打算|计划)\s*/, '')
    .replace(/^(?:在|于)\s*/, '');

  // 「下个月 / 下下个月」前缀：整体把目标月份往后推，后面的日期区间也落在那个月
  let monthOffset = 0;
  const monthPrefix = cleanInput.match(/^(下下个月|下个月|下月)\s*/);
  if (monthPrefix) {
    monthOffset = /下下/.test(monthPrefix[1]) ? 2 : 1;
    cleanInput = cleanInput.slice(monthPrefix[0].length);
  }
  const monthTotal = curMonthNum + monthOffset;
  const y0 = curYear + Math.floor((monthTotal - 1) / 12);
  const m0 = ((monthTotal - 1) % 12) + 1;

  // 0. 冒号多日期: 11:15:18:20 去无锡（月:日:日:日），冒号在中文输入里太常见，优先识别
  const colonSeqMatch = cleanInput.match(/^(\d{1,2})\s*[:：]\s*(\d{1,2}(?:\s*[:：]\s*\d{1,2})+)\s*(.*)$/);
  if (colonSeqMatch) {
    const m = Number(colonSeqMatch[1]);
    const rawDays = colonSeqMatch[2].split(/[:：]/).map(v => Number(v.trim()));
    // 只要有一个数字不是合法"日"，就说明这是时间（9:30:45）而不是日期序列
    if (m >= 1 && m <= 12 && rawDays.length >= 2 && rawDays.every(d => d >= 1 && d <= 31)) {
      const title = cleanGoalOrScheduleTitle(colonSeqMatch[3]) || '月度重点';
      const schedules: MonthGoalScheduleItem[] = rawDays.map(d => ({
        title,
        due: `${y0}-${pad2(m)}-${pad2(d)}`
      }));
      const lastD = Math.max(...rawDays);
      const due = (m !== curMonthNum || y0 !== curYear) ? `${m}月${lastD}日` : `${lastD}日`;
      return { title, due, schedules, hasExplicitDate: true };
    }
  }

  // 1. 点分多日期: 类似 11.15.18.20 去上海旅游 或 15.18.20 去上海旅游
  const dotSeqMatch = cleanInput.match(/^(?:(20\d{2})[年./·-])?(?:(1[0-2]|0?[1-9])[月./·-])?(\d{1,2}(?:\.\d{1,2})+)(?:[日号]?)\s*(.*)$/);
  if (dotSeqMatch) {
    const y = Number(dotSeqMatch[1] || y0);
    let m = dotSeqMatch[2] ? Number(dotSeqMatch[2]) : m0;
    const parts = dotSeqMatch[3].split('.').map(Number);
    let rawDays: number[] = [];
    if (!dotSeqMatch[2] && parts[0] >= 1 && parts[0] <= 12 && parts.length >= 3 && parts.slice(1).every(d => d >= 1 && d <= 31)) {
      m = parts[0];
      rawDays = parts.slice(1);
    } else {
      rawDays = parts.filter(d => d >= 1 && d <= 31);
    }

    const title = cleanGoalOrScheduleTitle(dotSeqMatch[4]) || '月度重点';
    if (rawDays.length >= 2) {
      const lastD = Math.max(...rawDays);
      const due = m !== curMonthNum ? `${m}月${lastD}日` : `${lastD}日`;
      const schedules: MonthGoalScheduleItem[] = rawDays.map(d => ({
        title,
        due: `${y}-${pad2(m)}-${pad2(d)}`
      }));
      return { title, due, schedules, hasExplicitDate: true };
    }
  }

  // 2. 中文顿号/逗号/和/与多日期: 类似 11月15日、18日、20日 去上海旅游 或 3和24号去上海旅游
  const cnSeqMatch = cleanInput.match(/^(?:(20\d{2})[年./·-])?(?:(1[0-2]|0?[1-9])[月./·-])?((?:\d{1,2}[日号]?[、，,\s和与及]+)+\d{1,2}[日号]?)\s*(.*)$/);
  if (cnSeqMatch) {
    const y = Number(cnSeqMatch[1] || y0);
    const m = cnSeqMatch[2] ? Number(cnSeqMatch[2]) : m0;
    const rawDays = cnSeqMatch[3].split(/[^\d]+/).map(Number).filter(d => d >= 1 && d <= 31);
    const title = cleanGoalOrScheduleTitle(cnSeqMatch[4]) || '月度重点';
    if (rawDays.length >= 2) {
      const lastD = Math.max(...rawDays);
      const due = m !== curMonthNum ? `${m}月${lastD}日` : `${lastD}日`;
      const schedules: MonthGoalScheduleItem[] = rawDays.map(d => ({
        title,
        due: `${y}-${pad2(m)}-${pad2(d)}`
      }));
      return { title, due, schedules, hasExplicitDate: true };
    }
  }

  // 3. 日期区间连续天数: 类似 20到25号要去上海出差, 20-25号去上海出差, 11月20日至25日 去上海出差
  const rangeMatch = cleanInput.match(/^(?:(20\d{2})[年./·-])?(?:(1[0-2]|0?[1-9])[月./·-])?(\d{1,2})\s*[日号]?\s*(?:至|到|~|－|-|—|–)\s*(?:(20\d{2})[年./·-])?(?:(1[0-2]|0?[1-9])[月./·-])?(\d{1,2})\s*[日号]?\s*(.*)$/);
  if (rangeMatch) {
    const y1 = Number(rangeMatch[1] || y0);
    const m1 = Number(rangeMatch[2] || m0);
    const d1 = Number(rangeMatch[3]);
    const y2 = Number(rangeMatch[4] || y1);
    const m2 = Number(rangeMatch[5] || m1);
    const d2 = Number(rangeMatch[6]);
    const title = cleanGoalOrScheduleTitle(rangeMatch[7]) || '月度重点';

    const maxDay1 = new Date(y1, m1, 0).getDate();
    const maxDay2 = new Date(y2, m2, 0).getDate();
    const schedules: MonthGoalScheduleItem[] = [];
    if (d1 >= 1 && d1 <= maxDay1 && d2 >= 1 && d2 <= maxDay2 && d1 <= d2) {
      for (let day = d1; day <= d2; day++) {
        schedules.push({
          title,
          due: `${y1}-${pad2(m1)}-${pad2(day)}`
        });
      }
    }
    if (schedules.length) {
      // 截止日期按「跨月就带上月份」显示，避免 11 月里看到“18日”误以为是本月
      const due = (m2 !== curMonthNum || y2 !== curYear) ? `${m2}月${d2}日` : `${d2}日`;
      return { title, due, schedules, hasExplicitDate: true };
    }
  }

  return null;
}

export function parseMonthGoalEntry(
  input: string,
  month: string,
  manualDate?: { dueText?: string; due?: string; dueEnd?: string; timeStart?: string; timeEnd?: string }
): ParsedMonthGoalEntryResult {
  const result: ParsedMonthGoalEntryResult = { goals: [], errors: [] };
  const [curYear, curMonthNum] = (month || '').split('-').map(Number);
  if (!curYear || !curMonthNum || curMonthNum < 1 || curMonthNum > 12) {
    result.errors.push('请选择有效的计划月份');
    return result;
  }
  const lastDay = new Date(curYear, curMonthNum, 0).getDate();
  const pad2 = (n: number) => String(n).padStart(2, '0');
  const trimmed = (input || '').trim();
  if (!trimmed) {
    result.errors.push('请输入月目标内容');
    return result;
  }

  const formatGoalDeadline = (targetDue: string) => {
    if (!targetDue || targetDue === '暂无截止日期' || targetDue === '本月末') return '暂无截止日期';
    const parts = targetDue.split('-');
    if (parts.length === 3) {
      const m = Number(parts[1]);
      const d = Number(parts[2]);
      return m !== curMonthNum ? `${m}月${d}日` : `${d}日`;
    }
    return targetDue.replace(/^截止\s*/, '');
  };

  // 0. 先用逗号/分号判断是不是多分句：多分句要各成一个目标，
  //    不能拿整串去做区间匹配（否则「15到18号去无锡，22号去上海」会被并成一条）
  const clauseCount = trimmed
    .replace(/[。；;\n]+/g, '，')
    .split(/[，,]/)
    .map(p => p.trim())
    .filter(Boolean).length;
  const isMultiClause = clauseCount > 1;

  // 「一个目标 + 几条执行说明」不要拆成多个目标：
  // 例「冲刺：读完一本书，每月读100章，每天读4章」——后面两句没写日期，属于同一目标的细则。
  // 反过来「15到18号去无锡，22号去上海」两段都带日期，才是两个独立目标。
  if (isMultiClause) {
    const clauses = trimmed
      .replace(/[。；;\n]+/g, '，')
      .split(/[，,]/)
      .map(p => p.trim())
      .filter(Boolean);
    const dateLike = (t: string) => /(?:\d{1,2}\s*[日号]|\d{1,2}\s*月|[一二三四五六七八九十]+\s*[日号]|下个?月|本月|下周|本周|明天|后天|今天|月底|年末|周[一二三四五六日天])/.test(t);
    const hasLooseClause = clauses.some(c => !dateLike(c) && !/^截止/.test(c));
    if (hasLooseClause) {
      const headRaw = clauses[0]
        .replace(/^(?:我)?\s*(?:本月|这个月)\s*/, '')
        .replace(/^(?:我)?\s*(?:要|想|计划|打算)\s*/, '')
        .trim() || clauses[0];
      // 「冲刺：读一本书」→「读一本书」：这类前缀是模板带出来的，去掉
      const head = headRaw.replace(/^(?:冲刺|重点|核心|月度重点|目标)[：:]\s*/, '').trim() || headRaw;
      const one = parseSingleGoalSentence(head, curYear, curMonthNum, lastDay);
      if (!one.hasExplicitDate) {
        const rest = clauses.slice(1);
        // 每天读4章 → 整月每天重复的一条日程
        const dailyClause = rest.find(c => /每天|每日|天天/.test(c));
        // 每月读100章 → 该目标要铺满全年 12 个月
        const monthlyClause = rest.find(c => /每月|每个月/.test(c));
        // 若后续分句包含具体日期/多日/周期（如「偃师DVD，分别在3和24号」「打球，每周三晚上7点」），一并解析为该目标的日程
        const genericTitles = new Set([
          '', '日程安排', '阶段安排', '常规安排', '月度重点', '月度目标',
          '凌晨', '清晨', '早上', '上午', '中午', '下午', '傍晚', '晚上', '夜间'
        ]);
        const restSchedules: MonthGoalScheduleItem[] = [];
        for (const rc of rest) {
          if (rc === dailyClause || rc === monthlyClause) continue;
          if (!dateLike(rc) && !/^截止/.test(rc)) continue;
          const batch = parseBatchScheduleFromText(rc, month);
          if (batch.length > 0) {
            for (const s of batch) {
              const t = cleanGoalOrScheduleTitle(s.title || '');
              restSchedules.push({
                ...s,
                title: genericTitles.has(t) ? head : t
              });
            }
          } else {
            const mr = parseMultiOrRangeDates(rc, curYear, curMonthNum);
            if (mr && mr.schedules.length > 0) {
              for (const s of mr.schedules) {
                const t = cleanGoalOrScheduleTitle(s.title || '');
                restSchedules.push({
                  ...s,
                  title: genericTitles.has(t) ? head : t
                });
              }
            }
          }
        }
        const sortedDues = restSchedules
          .map(s => s.dueEnd || s.due)
          .filter(Boolean)
          .sort();
        const latestDue = sortedDues.length ? sortedDues[sortedDues.length - 1] : '';
        result.goals.push({
          title: head,
          due: latestDue ? formatGoalDeadline(latestDue) : '暂无截止日期',
          hasExplicitDate: restSchedules.length > 0,
          schedules: restSchedules,
          repeatDaily: dailyClause
            ? dailyClause.replace(/^(?:每天|每日|天天)\s*/, '').trim() || dailyClause
            : undefined,
          repeatMonthly: !!monthlyClause
        });
        return result;
      }
    }
  }

  const multiOrRange = isMultiClause ? null : parseMultiOrRangeDates(trimmed, curYear, curMonthNum);
  if (multiOrRange) {
    result.goals.push({
      title: multiOrRange.title,
      due: multiOrRange.due,
      hasExplicitDate: multiOrRange.hasExplicitDate,
      schedules: multiOrRange.schedules
    });
    return result;
  }

  // 每周X / 每周X、Y / 每个周X（如「每周二晚上6点去打羽毛球」）→ 月目标 + 当月对应每周日期的全部日程
  if (!isMultiClause) {
    const weeklyRe = /(?:每|每个)\s*(?:周|星期|礼拜)\s*([一二三四五六日天1-7](?:\s*[、,，和与]\s*[一二三四五六日天1-7])*)/;
    if (weeklyRe.test(trimmed)) {
      const scheds = parseBatchScheduleFromText(trimmed, month);
      if (scheds.length > 0) {
        const lastDue = scheds[scheds.length - 1].due;
        const cleanGoalTitle = cleanGoalOrScheduleTitle(trimmed) || scheds[0].title;
        result.goals.push({
          title: cleanGoalTitle,
          due: formatGoalDeadline(lastDue),
          hasExplicitDate: true,
          schedules: scheds
        });
        return result;
      }
    }
  }

  // 若右侧通过选择器或输入框显式选定了日期/时间
  if (!isMultiClause && manualDate && (manualDate.due || manualDate.dueText)) {
    const title = cleanGoalOrScheduleTitle(trimmed) || '月度目标';
    let due = manualDate.due;
    let dueDeadline = '';
    const rawText = (manualDate.dueText || '').trim();
    if (rawText && rawText !== '本月末') {
      const parsed = parseSingleGoalSentence(rawText, curYear, curMonthNum, lastDay);
      if (parsed.hasExplicitDate && parsed.due) {
        due = due || parsed.due;
        dueDeadline = formatGoalDeadline(parsed.due);
      } else {
        dueDeadline = rawText.replace(/^截止\s*/, '').trim();
      }
    }
    due = due || `${month}-01`;
    const dueEnd = manualDate.dueEnd || undefined;
    const timeStart = manualDate.timeStart || undefined;
    const timeEnd = manualDate.timeEnd || undefined;
    const targetDue = dueEnd || due;
    result.goals.push({
      title,
      due: dueDeadline || formatGoalDeadline(targetDue),
      hasExplicitDate: true,
      schedules: [
        {
          title,
          due,
          dueEnd,
          timeStart,
          timeEnd
        }
      ]
    });
    return result;
  }

  // 优先尝试将整行作为单一目标解析（支持“12月赞美之夜。截止12.23”、“12月赞美之夜 截止12月3日”等单目标附带截止语句）
  const singleParsed = parseSingleGoalSentence(trimmed, curYear, curMonthNum, lastDay);
  if (!isMultiClause && singleParsed.hasExplicitDate && singleParsed.due && singleParsed.title && singleParsed.title !== '月度重点') {
    const targetDue = singleParsed.dueEnd || singleParsed.due;
    result.goals.push({
      title: singleParsed.title,
      due: formatGoalDeadline(targetDue),
      hasExplicitDate: true,
      schedules: [
        {
          title: singleParsed.title,
          due: singleParsed.due,
          dueEnd: singleParsed.dueEnd,
          timeStart: singleParsed.timeStart,
          timeEnd: singleParsed.timeEnd
        }
      ]
    });
    return result;
  }

  const parts = trimmed
    .replace(/[。；;\n]+/g, '，')
    .split(/[，,]/)
    .map(p => p.trim())
    .filter(Boolean);

  if (parts.length <= 1) {
    const parsed = parseSingleGoalSentence(trimmed, curYear, curMonthNum, lastDay);
    if (parsed.hasExplicitDate && parsed.due) {
      const targetDue = parsed.dueEnd || parsed.due;
      result.goals.push({
        title: parsed.title,
        due: formatGoalDeadline(targetDue),
        hasExplicitDate: true,
        schedules: [
          {
            title: parsed.title,
            due: parsed.due,
            dueEnd: parsed.dueEnd,
            timeStart: parsed.timeStart,
            timeEnd: parsed.timeEnd
          }
        ]
      });
    } else {
      // 用户一开始没有确定具体天数，右侧先不放日程
      result.goals.push({
        title: parsed.title || trimmed,
        due: '暂无截止日期',
        hasExplicitDate: false,
        schedules: []
      });
    }
    return result;
  }

  // 多个分句：判断第一句是否为全局主目标
  const firstParsed = parseSingleGoalSentence(parts[0], curYear, curMonthNum, lastDay);
  if (!firstParsed.hasExplicitDate && /^(?:我)?(?:本周|这周|本月|这个月)/.test(parts[0])) {
    const subSchedules: MonthGoalScheduleItem[] = [];
    let latestDue = '';
    for (let i = 1; i < parts.length; i++) {
      const sub = parseSingleGoalSentence(parts[i], curYear, curMonthNum, lastDay);
      if (sub.hasExplicitDate && sub.due) {
        subSchedules.push({
          title: sub.title || firstParsed.title,
          due: sub.due,
          dueEnd: sub.dueEnd,
          timeStart: sub.timeStart,
          timeEnd: sub.timeEnd
        });
        const currentEnd = sub.dueEnd || sub.due;
        if (!latestDue || currentEnd > latestDue) latestDue = currentEnd;
      }
    }
    result.goals.push({
      title: firstParsed.title || '月度目标',
      due: latestDue ? formatGoalDeadline(latestDue) : '本月末',
      hasExplicitDate: subSchedules.length > 0,
      schedules: subSchedules
    });
    return result;
  }

  // 否则，逐句解析并独立建目标与日程
  for (const part of parts) {
    const parsed = parseSingleGoalSentence(part, curYear, curMonthNum, lastDay);
    // 若当前分句为纯日期/截止从句（如“截止12.23”），且前一项已有目标，则将其作为前一项目标的截止日期，而非新建假目标
    if (parsed.hasExplicitDate && parsed.due && (!parsed.title || parsed.title === '月度重点') && result.goals.length > 0) {
      const prevGoal = result.goals[result.goals.length - 1];
      const targetDue = parsed.dueEnd || parsed.due;
      prevGoal.due = formatGoalDeadline(targetDue);
      prevGoal.hasExplicitDate = true;
      if (prevGoal.schedules.length > 0) {
        prevGoal.schedules[0].due = parsed.due;
        prevGoal.schedules[0].dueEnd = parsed.dueEnd;
      } else {
        prevGoal.schedules.push({
          title: prevGoal.title,
          due: parsed.due,
          dueEnd: parsed.dueEnd,
          timeStart: parsed.timeStart,
          timeEnd: parsed.timeEnd
        });
      }
      continue;
    }

    if (parsed.hasExplicitDate && parsed.due) {
      const targetDue = parsed.dueEnd || parsed.due;
      const scheds: MonthGoalScheduleItem[] = [];
      if (parsed.dueEnd) {
        // 区间要落成「每天一条」，不能只留开始那天
        const cur = new Date(`${parsed.due}T12:00:00`);
        const endDt = new Date(`${parsed.dueEnd}T12:00:00`);
        let guard = 0;
        while (cur <= endDt && guard < 90) {
          scheds.push({
            title: parsed.title,
            due: `${cur.getFullYear()}-${pad2(cur.getMonth() + 1)}-${pad2(cur.getDate())}`,
            timeStart: parsed.timeStart,
            timeEnd: parsed.timeEnd
          });
          cur.setDate(cur.getDate() + 1);
          guard++;
        }
      } else {
        scheds.push({
          title: parsed.title,
          due: parsed.due,
          timeStart: parsed.timeStart,
          timeEnd: parsed.timeEnd
        });
      }
      result.goals.push({
        title: parsed.title,
        due: formatGoalDeadline(targetDue),
        hasExplicitDate: true,
        schedules: scheds
      });
    } else {
      result.goals.push({
        title: parsed.title || part,
        due: '暂无截止日期',
        hasExplicitDate: false,
        schedules: []
      });
    }
  }

  return result;
}

// 所选月份是日期上下文；没有总目标时，每个不同事项成为独立月目标。
export function parseOneLinePlan(input: string, month: string): OneLinePlan {
  const result: OneLinePlan = { goals: [], schedules: [], errors: [] };
  const [year, monthNumber] = month.split('-').map(Number);
  if (!year || !monthNumber || monthNumber < 1 || monthNumber > 12) {
    result.errors.push('请选择有效的计划月份');
    return result;
  }
  const lastDay = new Date(year, monthNumber, 0).getDate();
  const parts = input.replace(/[。；;\n]+/g, '，').split(/[，,]/).map(part => part.trim()).filter(Boolean);
  const datePattern = /^(?:(?:而?我)?(?:在|于))?\s*(?:(本月|这个月|下月|下个月|(\d{1,2})[月点.．/:：·])\s*(?:的)?)?(\d{1,2})(?:日|号)?\s*(?:(?:到|至|~|－|-|—|–)\s*(?:(\d{1,2})[月点.．/:：·])?\s*(\d{1,2})(?:日|号)?)?\s*(.*)$/;
  let broadGoalIndex = -1;
  const goalIndexFor = (title: string) => {
    const existing = result.goals.indexOf(title);
    if (existing >= 0) return existing;
    result.goals.push(title);
    return result.goals.length - 1;
  };
  for (const [partIndex, original] of parts.entries()) {
    const part = original.replace(/^(?:而|然后|接着|另外|并且)\s*/, '').trim();
    const match = part.match(datePattern);
    const dateText = match ? part.slice(0, match[0].length - match[6].length) : '';
    if (!match || !/(?:日|号|月|点|[.．/:：·]|到|至|~|－|-|—|–)/.test(dateText)) {
      const title = part.replace(/^(?:我)?(?:本周|这周|本月|这个月)(?:要|想|计划)?/, '').trim() || part;
      if (!title) continue;
      const index = goalIndexFor(title);
      if (partIndex === 0 && /^(?:我)?(?:本周|这周|本月|这个月)/.test(part)) broadGoalIndex = index;
      continue;
    }
    const specifiedMonth = match[2] ? Number(match[2]) : match[1]?.startsWith('下') ? monthNumber + 1 : monthNumber;
    const endMonth = match[4] ? Number(match[4]) : specifiedMonth;
    const startDay = Number(match[3]);
    const endDay = match[5] ? Number(match[5]) : startDay;
    const title = match[6].replace(/^(?:要|计划|开始)\s*/, '').trim();
    if (specifiedMonth !== monthNumber || endMonth !== monthNumber || startDay < 1 || endDay > lastDay || endDay < startDay || !title) {
      result.errors.push(`请核对所选月份、日期和事项：${original}`);
      continue;
    }
    const goalIndex = broadGoalIndex >= 0 ? broadGoalIndex : goalIndexFor(title);
    for (let date = startDay; date <= endDay; date++) {
      const due = `${month}-${String(date).padStart(2, '0')}`;
      if (!result.schedules.some(item => item.goalIndex === goalIndex && item.title === title && item.due === due)) {
        result.schedules.push({ title, due, goalIndex });
      }
    }
  }
  if (!result.goals.length && !result.schedules.length && !result.errors.length) result.errors.push('请输入月目标或带日期的日程');
  return result;
}
