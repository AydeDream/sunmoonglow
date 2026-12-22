export interface ScheduleItemLike {
  due?: string;
  dueEnd?: string;
  repeat?: string;
  done?: boolean;
  doneDays?: Record<string, boolean>;
  timeStart?: string;
  timeEnd?: string;
}

/** 某一天是否算完成：每日重复的日程按天记账，其余按整条记 */
export function scheduleDoneOn(item: ScheduleItemLike | null | undefined, date: string): boolean {
  if (!item) return false;
  if (item.repeat === 'daily') return !!(item.doneDays && item.doneDays[date]);
  return !!item.done;
}

/** 每日重复日程覆盖的总天数（due ~ dueEnd） */
export function dailyRepeatDays(item: ScheduleItemLike | null | undefined): number {
  if (!item?.due) return 0;
  const start = new Date(`${item.due}T12:00:00`);
  const end = new Date(`${item.dueEnd || item.due}T12:00:00`);
  const n = Math.round((end.getTime() - start.getTime()) / 86400000) + 1;
  return n > 0 ? n : 0;
}

/** 「某段时间内有没有做过」：每日重复看区间内勾了哪天，普通日程看 done。 */
export function scheduleDoneInRange(
  item: ScheduleItemLike | null | undefined,
  start: string,
  end: string
): boolean {
  if (!item) return false;
  if (item.repeat === 'daily') {
    const days = item.doneDays || {};
    return Object.keys(days).some((k) => days[k] && k >= start && k <= end);
  }
  return !!item.done;
}

/** 单条日程完成度 0~1：每日重复按「已完成天数 / 总天数」，点一天不会变 100% */
export function scheduleCompletion(item: ScheduleItemLike | null | undefined): number {
  if (!item) return 0;
  if (item.repeat === 'daily') {
    const total = dailyRepeatDays(item);
    const days = item.doneDays || {};
    const doneN = Object.keys(days).filter((k) => days[k]).length;
    if (!total) return item.done ? 1 : 0;
    return Math.min(1, doneN / total);
  }
  return item.done ? 1 : 0;
}

/** 从「1200 章」「读4章」里抽出数量与单位 */
export function parseUnitAmount(text: unknown): { amount: number; unit: string } | null {
  const m = String(text || '').match(
    /(\d+(?:\.\d+)?)\s*(章|页|字|篇|公里|km|个|次|小时|分钟|天|节|课|首|幅|张|条|遍|本|组|步)/
  );
  if (!m) return null;
  const amount = Number(m[1]);
  if (!isFinite(amount) || amount <= 0) return null;
  return { amount, unit: m[2] };
}

export function formatScheduleDuration(item: ScheduleItemLike | null | undefined): string | null {
  if (item?.repeat === 'daily') return '每天';
  if (item?.due && item.dueEnd && item.due !== item.dueEnd) {
    const d1 = new Date(`${item.due}T12:00:00`);
    const d2 = new Date(`${item.dueEnd}T12:00:00`);
    const diff = Math.round((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    if (diff > 1) return `持续 ${diff}天`;
  }
  return null;
}

export function formatScheduleDateTimeBadge(item: ScheduleItemLike | null | undefined): string {
  if (!item?.due) return '';
  if (item.repeat === 'daily') {
    return item.timeStart ? `每天 ${item.timeStart}${item.timeEnd ? '–' + item.timeEnd : ''}` : '每天';
  }
  const d = new Date(`${item.due}T12:00:00`);
  const m = d.getMonth() + 1;
  const dayNum = d.getDate();
  const pad = (n: number) => (n < 10 ? '0' + n : String(n));
  let dateStr = `${pad(m)}/${pad(dayNum)}`;
  if (item.dueEnd && item.dueEnd !== item.due) {
    const dEnd = new Date(`${item.dueEnd}T12:00:00`);
    const mEnd = dEnd.getMonth() + 1;
    const dayEnd = dEnd.getDate();
    dateStr = `${dateStr}–${pad(mEnd)}/${pad(dayEnd)}`;
  }
  if (item.timeStart) {
    const timeStr = item.timeEnd ? `${item.timeStart}–${item.timeEnd}` : item.timeStart;
    return `${dateStr} ${timeStr}`;
  }
  return dateStr;
}

export function computeMonthGoalProgress(
  monthPlan: { id?: string; manualDone?: boolean },
  weekPlans: Array<ScheduleItemLike & { parentMonthPlanId?: string }>
): number {
  const kids = (weekPlans || []).filter((w) => String(w.parentMonthPlanId) === String(monthPlan.id));
  if (!kids.length) return monthPlan.manualDone ? 100 : 0;
  const sum = kids.reduce((acc, k) => acc + scheduleCompletion(k), 0);
  return Math.round((sum / kids.length) * 100);
}

export function computeYearGoalProgress(
  yearPlan: { id?: string; manualDone?: boolean },
  monthPlans: Array<{ id?: string; parentYearPlanId?: string; manualDone?: boolean }>,
  weekPlans: Array<ScheduleItemLike & { parentMonthPlanId?: string }>
): number {
  const ms = (monthPlans || []).filter((m) => String(m.parentYearPlanId) === String(yearPlan.id));
  if (!ms.length) return yearPlan.manualDone ? 100 : 0;
  return Math.round(
    ms.reduce((acc, m) => acc + computeMonthGoalProgress(m, weekPlans), 0) / ms.length
  );
}

export function computeMonthDensityEntries(
  year: number,
  monthPlans: Array<{ month?: string; progress?: number }>
) {
  const list = Array.from({ length: 12 }, (_, i) => ({
    index: i + 1,
    key: `${year}-${String(i + 1).padStart(2, '0')}`,
    total: 0,
    done: 0,
    rate: 0,
  }));
  (monthPlans || []).forEach((p) => {
    const hit = list.find((x) => x.key === String(p.month || ''));
    if (!hit) return;
    hit.total++;
    if ((Number(p.progress) || 0) >= 100) hit.done++;
  });
  list.forEach((x) => {
    x.rate = x.total ? Math.round((x.done / x.total) * 100) : 0;
  });
  return list;
}

/** 月目标进度（绑定 weekPlans 的业务语义名） */
export function planMonthProgress(m: any, weekPlans: any[]): number {
  return computeMonthGoalProgress(m, weekPlans || []);
}

/** 年目标进度（绑定 monthPlans + weekPlans 的业务语义名） */
export function planYearProgress(y: any, monthPlans: any[], weekPlans: any[]): number {
  return computeYearGoalProgress(y, monthPlans || [], weekPlans || []);
}
