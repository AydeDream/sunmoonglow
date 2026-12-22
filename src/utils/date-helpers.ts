export function formatDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function day(offset = 0): string {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + offset);
  return formatDateKey(d);
}

export function addDays(date: string, amount: number): string {
  const d = new Date(`${date}T12:00:00`);
  d.setDate(d.getDate() + amount);
  return formatDateKey(d);
}

export function getWeekStart(date: string): string {
  const d = new Date(`${date}T12:00:00`);
  const mondayOffset = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - mondayOffset);
  return formatDateKey(d);
}

export function getWeekNumber(dateStr: string): number {
  const d = new Date(`${dateStr}T12:00:00`);
  const startOfYear = new Date(d.getFullYear(), 0, 1);
  const diffDays = Math.floor((d.getTime() - startOfYear.getTime()) / (24 * 60 * 60 * 1000));
  return Math.ceil((diffDays + 1) / 7);
}

export function shiftMonth(monthStr: string, delta: number): string {
  const parts = (monthStr || day(0).slice(0, 7)).split('-').map(Number);
  const curY = parts[0] || new Date().getFullYear();
  const curM = parts[1] || new Date().getMonth() + 1;
  const d = new Date(curY, curM - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}
