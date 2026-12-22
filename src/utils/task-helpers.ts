export type TaskPeriod = "today" | "week" | "month" | "other";

export interface WorkbenchTaskLike {
  id?: string;
  title?: string;
  due?: string;
  done?: boolean;
  hidden?: boolean;
}

const PERIOD_ORDER: Record<TaskPeriod, number> = {
  today: 0,
  week: 1,
  month: 2,
  other: 3,
};

export function getTaskPeriod(
  due: string | undefined,
  todayStr: string,
  weekEnd: string,
  calcDiffDaysFn: (dueStr: string, baseStr: string) => number,
  monthEnd?: string
): TaskPeriod {
  if (!due) return "other";
  const diff = calcDiffDaysFn(due, todayStr);
  if (diff <= 0) return "today";
  if (due.slice(0, 10) <= weekEnd) return "week";
  if (monthEnd ? due.slice(0, 10) <= monthEnd : due.slice(0, 7) === todayStr.slice(0, 7)) return "month";
  return "other";
}

export function sortHomeTasks<T extends WorkbenchTaskLike>(
  tasks: T[],
  todayStr: string,
  weekEnd: string,
  calcDiffDaysFn: (dueStr: string, baseStr: string) => number,
  monthEnd?: string
): T[] {
  const bucketOf = (t: T): number => {
    if (t.hidden) return 3; // 已隐藏沉到最底部显示为火漆信封卡
    if (t.done) return 1; // 已完成排在未完成之后
    const isOverdue = !!t.due && calcDiffDaysFn(t.due, todayStr) < 0;
    if (isOverdue) return 2; // 已逾期未完成沉到底部
    return 0; // 未完成且未逾期（今日置顶 → 未来由近到远）
  };
  return tasks.slice().sort((a, b) => {
    const ba = bucketOf(a);
    const bb = bucketOf(b);
    if (ba !== bb) return ba - bb;
    if (ba === 0 || ba === 3) {
      const pa = PERIOD_ORDER[getTaskPeriod(a.due, todayStr, weekEnd, calcDiffDaysFn, monthEnd)] ?? 3;
      const pb = PERIOD_ORDER[getTaskPeriod(b.due, todayStr, weekEnd, calcDiffDaysFn, monthEnd)] ?? 3;
      if (pa !== pb) return pa - pb;
    }
    const da = String(a.due || "");
    const db = String(b.due || "");
    if (da && db && da !== db) return da.localeCompare(db);
    if (da !== db) return da ? -1 : 1;
    return 0;
  });
}

export function formatTaskDistance(
  due: string | undefined,
  diffDays: number,
  period: TaskPeriod
): { distText: string; distClass: string } {
  if (!due) return { distText: "未安排", distClass: "is-other" };
  if (diffDays < 0) return { distText: `逾${Math.abs(diffDays)}天`, distClass: "is-today" };
  if (diffDays === 0) return { distText: "剩余0天", distClass: "is-today" };
  return { distText: `剩余${diffDays}天`, distClass: `is-${period}` };
}

export interface HomeTaskItemView {
  id: string;
  title: string;
  titleHtml: string;
  due: string;
  dueDateValue: string;
  dueLabel: string;
  editDueLabel: string;
  done: boolean;
  hidden: boolean;
  overdue: boolean;
  period: TaskPeriod;
  periodText: string;
  periodFullText: string;
  periodClass: string;
  rowScopeClass: string;
  distText: string;
  distClass: string;
}

const PERIOD_META: Record<
  TaskPeriod,
  { periodText: string; periodFullText: string; periodClass: string; rowScopeClass: string }
> = {
  today: { periodText: "今天", periodFullText: "今日", periodClass: "is-today", rowScopeClass: "is-due-today" },
  week: { periodText: "本周", periodFullText: "本周", periodClass: "is-week", rowScopeClass: "is-due-week" },
  month: { periodText: "本月", periodFullText: "本月", periodClass: "is-month", rowScopeClass: "is-due-month" },
  other: { periodText: "其他", periodFullText: "其他", periodClass: "is-other", rowScopeClass: "is-due-other" },
};

export function buildHomeTaskItems<T extends WorkbenchTaskLike>(
  tasks: T[],
  filter: string,
  todayStr: string,
  weekEnd: string,
  calcDiffDaysFn: (dueStr: string, baseStr: string) => number,
  fmtDate: (dateStr: string) => string,
  renderTitleHtml: (title: string) => string,
  monthEnd?: string
): HomeTaskItemView[] {
  const activeFilter = filter || "all";
  const filtered = (tasks || []).filter((t) => {
    if (activeFilter === "all") return true;
    return getTaskPeriod(t.due, todayStr, weekEnd, calcDiffDaysFn, monthEnd) === activeFilter;
  });
  const sorted = sortHomeTasks(filtered, todayStr, weekEnd, calcDiffDaysFn, monthEnd);

  return sorted.map((t) => {
    const period = getTaskPeriod(t.due, todayStr, weekEnd, calcDiffDaysFn, monthEnd);
    const dueStr = t.due || todayStr;
    const diff = calcDiffDaysFn(dueStr, todayStr);
    const { distText, distClass } = formatTaskDistance(t.due, diff, period);
    const meta = PERIOD_META[period];
    const dueDateValue = String(t.due || "").slice(0, 10);
    const title = String(t.title || "");

    return {
      id: String(t.id || ""),
      title,
      titleHtml: renderTitleHtml(title),
      due: String(t.due || ""),
      dueDateValue,
      dueLabel: t.due ? fmtDate(dueStr) : "待定",
      editDueLabel: t.due ? fmtDate(dueDateValue) : "",
      done: !!t.done,
      hidden: !!t.hidden,
      overdue: !t.done && !!t.due && diff < 0,
      period,
      ...meta,
      distText,
      distClass,
    };
  });
}
