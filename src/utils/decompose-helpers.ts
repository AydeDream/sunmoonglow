export interface DecomposePayload {
  month: string;
  months: string[];
  title: string;
  due: string;
  outcome: string;
  amount: string;
  unit: string;
  weeks: Array<{ due: string; title: string }>;
  weekTemplate: string;
  cadence: 'none' | 'daily' | 'weekly' | 'biweekly' | 'monthly';
  weekday: number;
  weekdays?: number[];
  biweeklyOffset?: 0 | 1;
  monthDay?: number;
  monthDays?: number[];
  cadenceTitle: string;
}

/** 只有「累计型单位」才适合按 12 个月均摊；公里 / 期 / 次这种常常是一次性事件，不摊 */
export const DC_SPLIT_UNITS = [
  '章',
  '页',
  '字',
  '篇',
  '张',
  '条',
  '个',
  '幅',
  '首',
  '本',
  '组',
  '节',
  '课',
  '遍',
  '步',
];

function formatKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function addDaysLocal(date: string, amount: number): string {
  const d = new Date(`${date}T12:00:00`);
  d.setDate(d.getDate() + amount);
  return formatKey(d);
}

function getWeekStartLocal(date: string): string {
  const d = new Date(`${date}T12:00:00`);
  const mondayOffset = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - mondayOffset);
  return formatKey(d);
}

export function dcMonthInfo(month: string): { year: number; mon: number; last: number; end: string } {
  const year = Number(String(month).slice(0, 4)) || new Date().getFullYear();
  const mon = Number(String(month).slice(5, 7)) || 1;
  const last = new Date(year, mon, 0).getDate();
  return { year, mon, last, end: `${month}-${String(last).padStart(2, '0')}` };
}

/** 把一个自然月按「周一→周日」切成周段，首尾都裁到本月内 */
export function dcWeekSegments(month: string): Array<{ start: string; end: string }> {
  const { last } = dcMonthInfo(month);
  const out: Array<{ start: string; end: string }> = [];
  let cursor = 1;
  while (cursor <= last && out.length < 6) {
    const start = `${month}-${String(cursor).padStart(2, '0')}`;
    const sunday = addDaysLocal(getWeekStartLocal(start), 6);
    const endDay = sunday.slice(0, 7) === month ? Math.min(last, Number(sunday.slice(8, 10))) : last;
    const end = `${month}-${String(endDay).padStart(2, '0')}`;
    out.push({ start, end });
    cursor = endDay + 1;
  }
  // 月初如果只剩 1~2 天（属于上一个自然周），不单列一行，否则会出现「11-01」这种一天的空壳周
  if (out.length > 1 && Number(out[0].end.slice(8, 10)) - Number(out[0].start.slice(8, 10)) < 2) {
    out.shift();
  }
  return out;
}

/** 本月所有落在 weekday（1=周一 … 7=周日）的日期 */
export function dcWeekdayDates(month: string, weekday: number): string[] {
  return dcWeekdaysDates(month, [weekday]);
}

/** 本月所有落在 weekdays（1=周一 … 7=周日，可多选）的日期，按日期升序 */
export function dcWeekdaysDates(month: string, weekdays: number[]): string[] {
  const { year, mon, last } = dcMonthInfo(month);
  const targets = new Set(
    (weekdays || [])
      .map((w) => Number(w))
      .filter((w) => w >= 1 && w <= 7)
      .map((w) => (w >= 7 ? 0 : w))
  );
  if (!targets.size) return [];
  const out: string[] = [];
  for (let i = 1; i <= last; i++) {
    if (targets.has(new Date(year, mon - 1, i).getDay())) {
      out.push(`${month}-${String(i).padStart(2, '0')}`);
    }
  }
  return out;
}

/** 本月固定几号的日期（monthDay 为 0 或超过月末天数时，取月末最后一天） */
export function dcMonthDayDate(month: string, monthDay: number): string {
  const { last, end } = dcMonthInfo(month);
  const d = Number(monthDay);
  if (!d || d <= 0 || d >= last) return end;
  return `${month}-${String(d).padStart(2, '0')}`;
}

/** 本月固定多天（支持 1~31 号及 0=月末最后一天），自动按日期升序并去重 */
export function dcMonthDaysDates(month: string, monthDays: number[]): string[] {
  const set = new Set<string>();
  for (const d of monthDays || []) {
    set.add(dcMonthDayDate(month, d));
  }
  return Array.from(set).sort();
}

/** 跨所选月份的隔周（每双周）日期，按月份分组返回。offset=0 从第 1 个匹配日起，offset=1 从第 2 个起 */
export function dcBiweeklyDatesByMonth(
  months: string[],
  weekdays: number[],
  offset: 0 | 1 = 0
): Record<string, string[]> {
  const sortedMonths = Array.from(new Set((months || []).filter((m) => /^\d{4}-\d{2}$/.test(m)))).sort();
  const res: Record<string, string[]> = {};
  sortedMonths.forEach((m) => { res[m] = []; });
  if (!sortedMonths.length) return res;

  const monthSet = new Set(sortedMonths);
  const startDate = `${sortedMonths[0]}-01`;
  const endDate = dcMonthInfo(sortedMonths[sortedMonths.length - 1]).end;
  const targets = Array.from(
    new Set(
      (weekdays || [])
        .map((w) => Number(w))
        .filter((w) => w >= 1 && w <= 7)
        .map((w) => (w >= 7 ? 0 : w))
    )
  );
  if (!targets.length) return res;

  const picked = new Set<string>();
  for (const targetDay of targets) {
    const cur = new Date(`${startDate}T12:00:00`);
    const end = new Date(`${endDate}T12:00:00`);
    while (cur.getDay() !== targetDay && cur <= end) {
      cur.setDate(cur.getDate() + 1);
    }
    if (offset === 1) cur.setDate(cur.getDate() + 7);
    while (cur <= end) {
      const key = formatKey(cur);
      if (monthSet.has(key.slice(0, 7))) picked.add(key);
      cur.setDate(cur.getDate() + 14);
    }
  }

  Array.from(picked).sort().forEach((date) => {
    const mm = date.slice(0, 7);
    if (res[mm]) res[mm].push(date);
  });
  return res;
}

/** 把用户手敲的日期统一成 YYYY-MM-DD，认 2026/11/30、2026.11.30、2026年11月30日 */
export function dcNormDate(value: unknown): string {
  const raw = String(value == null ? '' : value).trim();
  if (!raw) return '';
  const s = raw.replace(/[年/.月]/g, '-').replace(/日/g, '').replace(/-+$/g, '');
  const m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!m) return s;
  return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
}

export function validateDecomposePayload(
  payload: DecomposePayload,
  existingMonthPlans: Array<{ month?: string; title?: string }>,
  rawWeekRows?: Array<{ due: string; title: string }>
): string[] {
  const errs: string[] = [];
  const months = payload.months && payload.months.length ? payload.months : [payload.month];
  const multi = months.length > 1;
  if (!months.length || !months[0]) errs.push('先选至少一个月');
  if (!payload.title) errs.push('月目标标题不能为空');
  if (!multi) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(payload.due)) errs.push('截止日期要填成 2026-11-30 这种格式');
    else if (payload.due.slice(0, 7) !== payload.month) errs.push(`截止日期不在 ${payload.month} 这个月里`);
  }
  if (payload.cadence !== 'none' && !payload.cadenceTitle) errs.push('选了频率，就要写清楚每次做什么');
  if (payload.cadence === 'weekly' || payload.cadence === 'biweekly') {
    const wds = payload.weekdays && payload.weekdays.length ? payload.weekdays : (payload.weekday > 0 ? [payload.weekday] : []);
    if (!wds.length) errs.push('请至少选一个星期几');
  }
  if (payload.cadence === 'monthly') {
    const mds = payload.monthDays && payload.monthDays.length
      ? payload.monthDays
      : (payload.monthDay !== undefined ? [payload.monthDay] : []);
    if (!mds.length) errs.push('请至少选一个每月的日期');
  }
  if (payload.amount && !(Number(payload.amount) > 0)) errs.push('本月量化目标要大于 0');

  if (!multi && rawWeekRows) {
    const monthEnd = dcMonthInfo(payload.month).end;
    for (const row of rawWeekRows) {
      const due = dcNormDate(row.due);
      const title = String(row.title || '').trim();
      if (!title) continue;
      if (!due) errs.push(`周节点「${title}」还没选日期`);
      else if (due < `${payload.month}-01` || due > monthEnd) {
        errs.push(`周节点「${title}」不在 ${payload.month} 这个月里`);
      }
    }
  }

  months.forEach((m: string) => {
    const titleFor = multi ? `${payload.title} · ${Number(String(m).slice(5))} 月` : payload.title;
    const dup = (existingMonthPlans || []).some(
      (p) => String(p.month) === m && String(p.title || '').trim() === titleFor
    );
    if (dup) errs.push(`${Number(String(m).slice(5))} 月已经有一条同名目标「${titleFor}」了`);
  });
  return errs;
}
