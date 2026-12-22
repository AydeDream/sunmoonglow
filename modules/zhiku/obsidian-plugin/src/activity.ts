// 成长日志：记录每天的学习行为，用于「连续天数 streak」和「成长周报」。
// 数据契约：localStorage["sb-activity-log"] = { "YYYY-MM-DD": DayLog }
export interface DayLog {
  reviewed: number; // 翻卡次数
  mastered: number; // 掌握的新概念数
  skill: number; // 召唤书灵/技能次数
  books: number; // 拆书数
}

const LOG_KEY = "sb-activity-log";

export function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function emptyDay(): DayLog {
  return { reviewed: 0, mastered: 0, skill: 0, books: 0 };
}

export function loadLog(): Record<string, DayLog> {
  try {
    return JSON.parse(localStorage.getItem(LOG_KEY) || "{}");
  } catch (e) {
    return {};
  }
}

function saveLog(log: Record<string, DayLog>): void {
  // 只保留最近 120 天，防止无限膨胀
  const keys = Object.keys(log).sort();
  while (keys.length > 120) {
    delete log[keys.shift() as string];
  }
  localStorage.setItem(LOG_KEY, JSON.stringify(log));
  try {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("riyue-zhiku-local-save", { detail: { kind: "activity-log" } }));
    }
  } catch (_) {}
}

export function bumpActivity(field: keyof DayLog, n = 1): void {
  const log = loadLog();
  const t = todayStr();
  if (!log[t]) log[t] = emptyDay();
  log[t][field] = (log[t][field] || 0) + n;
  saveLog(log);
}

function isActive(d: DayLog | undefined): boolean {
  return !!d && (d.reviewed > 0 || d.mastered > 0 || d.skill > 0 || d.books > 0);
}

// 连续天数：从今天（或昨天，若今天还没活动）往回数连续活跃的天数
export function computeStreak(): number {
  const log = loadLog();
  let streak = 0;
  const d = new Date();
  if (!isActive(log[todayStr()])) d.setDate(d.getDate() - 1);
  for (;;) {
    const s = d.toISOString().slice(0, 10);
    if (isActive(log[s])) {
      streak++;
      d.setDate(d.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

export interface WeekStats {
  reviewed: number;
  mastered: number;
  skill: number;
  books: number;
  activeDays: number;
}

// 本周（周一 0:00 起）聚合统计
export function weekStats(): WeekStats {
  const log = loadLog();
  const now = new Date();
  const offset = (now.getDay() + 6) % 7; // 周一为 0
  const mon = new Date(now);
  mon.setDate(now.getDate() - offset);
  const out: WeekStats = { reviewed: 0, mastered: 0, skill: 0, books: 0, activeDays: 0 };
  for (let i = 0; i < 7; i++) {
    const d = new Date(mon);
    d.setDate(mon.getDate() + i);
    const e = log[d.toISOString().slice(0, 10)];
    if (e) {
      out.reviewed += e.reviewed || 0;
      out.mastered += e.mastered || 0;
      out.skill += e.skill || 0;
      out.books += e.books || 0;
      if (isActive(e)) out.activeDays++;
    }
  }
  return out;
}

// 本周总结语（纯模板，不调 AI）
export function weekSummary(w: WeekStats): string {
  const parts: string[] = [];
  if (w.activeDays === 0) {
    return "这周还没开始。读一本书，或练习一次能力训练。";
  }
  parts.push(`本周你保持了 ${w.activeDays} 天学习节奏`);
  if (w.skill > 0) parts.push(`召唤了 ${w.skill} 次书灵`);
  if (w.books > 0) parts.push(`新拆了 ${w.books} 本书`);
  return parts.join("，") + "。这些都是你正在变强的证据。";
}
