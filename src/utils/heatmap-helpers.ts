function formatDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export interface HeatmapNoteSummary {
  id: string;
  title: string;
  updated: number;
}

export interface HeatmapCell {
  date: string;
  count: number;
  focusCount: number;
  noteCount: number;
  notes: HeatmapNoteSummary[];
  lvl: number;
  isToday: boolean;
  isFuture: boolean;
  week: number;
  weekday: number;
  tip: string;
}

export interface HeatmapMonthLabel {
  week: number;
  label: string;
  span: number;
}

export interface FlowHeatmapModel {
  weeksCount: number;
  cells: HeatmapCell[];
  countByDate: Map<string, HeatmapCell>;
  activeDays: number;
  focusSum: number;
  notesSum: number;
  todayNotes: number;
  todayActive: boolean;
  weekDates: string[];
  weekActive: number;
  longest: number;
  streak: number;
  monthLabels: HeatmapMonthLabel[];
}

export function formatMonthDotDay(dateStr: string): string {
  return `${Number(dateStr.slice(5, 7))}.${Number(dateStr.slice(8, 10))}`;
}

export function buildFlowHeatmapModel(params: {
  now?: Date;
  todayStr: string;
  focusStats?: Record<string, number>;
  notes?: Array<{ id?: string; title?: string; updated?: number }>;
}): FlowHeatmapModel {
  const now = params.now ? new Date(params.now.getTime()) : new Date();
  now.setHours(0, 0, 0, 0);
  const todayStr = params.todayStr;
  const focusStats = params.focusStats || {};

  const curYear = now.getFullYear();
  const juneFirst = new Date(curYear, 5, 1, 12, 0, 0);
  const juneMonday = new Date(juneFirst);
  juneMonday.setDate(juneFirst.getDate() - ((juneFirst.getDay() + 6) % 7));

  const thisMonday = new Date(now);
  thisMonday.setDate(now.getDate() - ((now.getDay() + 6) % 7));

  const weeksFromJune = Math.max(
    20,
    Math.round((thisMonday.getTime() - juneMonday.getTime()) / (7 * 86400000)) + 1
  );
  const weeksCount = Math.min(26, weeksFromJune);

  const notesByDay = new Map<string, HeatmapNoteSummary[]>();
  for (const note of params.notes || []) {
    const timestamp = Number(note.updated);
    if (!Number.isFinite(timestamp)) continue;
    const date = new Date(timestamp);
    if (Number.isNaN(date.getTime())) continue;
    const key = formatDateKey(date);
    const list = notesByDay.get(key) || [];
    list.push({
      id: String(note.id || ''),
      title: String(note.title || '未命名手记'),
      updated: timestamp,
    });
    notesByDay.set(key, list);
  }
  notesByDay.forEach((list) => list.sort((a, b) => b.updated - a.updated));

  const startDay = new Date(now);
  startDay.setDate(startDay.getDate() - ((startDay.getDay() + 6) % 7) - (weeksCount - 1) * 7);

  const cells: HeatmapCell[] = [];
  for (let i = 0; i < weeksCount * 7; i++) {
    const d = new Date(startDay);
    d.setDate(d.getDate() + i);
    const ds = formatDateKey(d);
    const isFuture = d.getTime() > now.getTime();
    const isToday = ds === todayStr;
    const focusCount = isFuture ? 0 : Number(focusStats[ds] || 0);
    const dayNotes = isFuture ? [] : notesByDay.get(ds) || [];
    const noteCount = dayNotes.length;
    const count = focusCount;

    let lvl = 0;
    if (count >= 7) lvl = 4;
    else if (count >= 5) lvl = 3;
    else if (count >= 3) lvl = 2;
    else if (count >= 1) lvl = 1;

    const titleHint = dayNotes
      .slice(0, 2)
      .map((note) => `《${note.title}》`)
      .join(' ');
    const tip = isFuture
      ? `${formatMonthDotDay(ds)}：尚未到来`
      : `${formatMonthDotDay(ds)}${isToday ? '（今日）' : ''}：专注 ${focusCount} 次 · 记录 ${noteCount} 篇${titleHint ? `｜${titleHint}` : ''}`;

    cells.push({
      date: ds,
      count,
      focusCount,
      noteCount,
      notes: dayNotes,
      lvl,
      isToday,
      isFuture,
      week: Math.floor(i / 7),
      weekday: i % 7,
      tip,
    });
  }

  const countByDate = new Map(cells.map((cell) => [cell.date, cell]));
  const pastCells = cells.filter((cell) => !cell.isFuture);
  const activeDays = pastCells.filter((cell) => cell.count > 0).length;
  const focusSum = pastCells.reduce((sum, cell) => sum + cell.focusCount, 0);
  const notesSum = pastCells.reduce((sum, cell) => sum + cell.noteCount, 0);
  const todayCell = countByDate.get(todayStr);
  const todayNotes = todayCell?.noteCount || 0;
  const todayActive = (todayCell?.count || 0) > 0;

  const monday = new Date(now);
  monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  const weekDates: string[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(d.getDate() + i);
    weekDates.push(formatDateKey(d));
  }
  const weekActive = weekDates.filter((ds) => (countByDate.get(ds)?.count || 0) > 0).length;

  let longest = 0;
  let run = 0;
  for (const cell of cells) {
    if (cell.isFuture) {
      run = 0;
      continue;
    }
    if (cell.count > 0) {
      run++;
      longest = Math.max(longest, run);
    } else {
      run = 0;
    }
  }

  let streak = 0;
  const cursor = new Date(now);
  if (!todayActive) cursor.setDate(cursor.getDate() - 1);
  while (streak <= weeksCount * 7) {
    const cell = countByDate.get(formatDateKey(cursor));
    if (!cell || cell.count <= 0) break;
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }

  const monthLabels: HeatmapMonthLabel[] = [];
  let lastMonth = -1;
  for (let w = 0; w < weeksCount; w++) {
    const colDate = new Date(startDay);
    colDate.setDate(colDate.getDate() + w * 7);
    const month = colDate.getMonth() + 1;
    if (month !== lastMonth) {
      if (monthLabels.length) {
        monthLabels[monthLabels.length - 1].span = Math.max(
          1,
          w - monthLabels[monthLabels.length - 1].week
        );
      }
      monthLabels.push({ week: w, label: `${month}月`, span: 1 });
      lastMonth = month;
    }
  }
  if (monthLabels.length) {
    monthLabels[monthLabels.length - 1].span = Math.max(
      1,
      weeksCount - monthLabels[monthLabels.length - 1].week
    );
  }

  return {
    weeksCount,
    cells,
    countByDate,
    activeDays,
    focusSum,
    notesSum,
    todayNotes,
    todayActive,
    weekDates,
    weekActive,
    longest,
    streak,
    monthLabels,
  };
}
