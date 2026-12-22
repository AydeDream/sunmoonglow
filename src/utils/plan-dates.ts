/**
 * 日月同辉 (SunMoonGlow) - 计划日期显示格式化
 *
 * 本模块只包含不读取模块级状态的纯函数，把内部日期串转成界面展示文案。
 */

/** 把目标截止日期转成「截止 X月X日」的展示文案（无截止时返回 /） */
export function formatGoalDeadlineDisplay(due?: string): string {
  if (!due || due === '本月末' || due === '暂无截止日期' || due === '暂无' || due === '/') return '/';
  const clean = due.replace(/^截止\s*/, '').trim();
  const isoMatch = clean.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (isoMatch) {
    return `截止 ${Number(isoMatch[2])}月${Number(isoMatch[3])}日`;
  }
  const mdMatch = clean.match(/^(\d{1,2})[.\-\/月](\d{1,2})日?$/);
  if (mdMatch) {
    return `截止 ${Number(mdMatch[1])}月${Number(mdMatch[2])}日`;
  }
  const dMatch = clean.match(/^(\d{1,2})日?$/);
  if (dMatch) {
    return `截止 ${Number(dMatch[1])}日`;
  }
  return `截止 ${clean}`;
}

/** 把 YYYY-MM-DD 转成「X月X日 周X」的展示文案 */
export function formatWeekPlanDateLabel(ymd: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(ymd || '').slice(0, 10));
  if (!m) return String(ymd || '');
  const dt = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const wds = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  return `${Number(m[2])}月${Number(m[3])}日 ${wds[dt.getDay()] || ''}`;
}
