/**
 * 日月同辉 (SunMoonGlow) - 计划模块 SVG 图标
 *
 * 本模块只包含不读取模块级状态的纯函数，返回计划页面各处的细线风格图标。
 * 统一细线风格是为了替代 🗓️ / 🎯 / 📅 / 📇 / ☷ 等在不同系统上字形差异很大的字符。
 */

/** 计划管理切换图标 */
export function weekViewIcon(name: 'chart' | 'year' | 'month' | 'plan' | 'focus' | 'table' | 'quadrant'): string {
  const body: Record<string, string> = {
    // 计划图表：三柱统计趋势图
    chart: '<path d="M4 19.5h16"/><rect x="5.5" y="12.5" width="3" height="7" rx="0.8"/><rect x="10.5" y="8.5" width="3" height="11" rx="0.8"/><rect x="15.5" y="4.5" width="3" height="15" rx="0.8"/>',
    // 年计划：年度北极星靶心
    year: '<circle cx="12" cy="12" r="8.4"/><circle cx="12" cy="12" r="4.6"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/><path d="M12 2.2v1.6M12 20.2v1.6M2.2 12h1.6M20.2 12h1.6"/>',
    // 月计划：月历九宫格
    month: '<rect x="3" y="4.8" width="18" height="15.4" rx="2.6"/><path d="M8 3v3.4M16 3v3.4M3 9.4h18"/><circle cx="8" cy="13.2" r="1" fill="currentColor" stroke="none"/><circle cx="12" cy="13.2" r="1" fill="currentColor" stroke="none"/><circle cx="16" cy="13.2" r="1" fill="currentColor" stroke="none"/><circle cx="8" cy="16.8" r="1" fill="currentColor" stroke="none"/><circle cx="12" cy="16.8" r="1" fill="currentColor" stroke="none"/>',
    // 周计划：日历 + 两行日程条
    plan: '<rect x="3" y="4.8" width="18" height="15.4" rx="2.6"/><path d="M8 3v3.4M16 3v3.4M3 9.4h18"/><path d="M7 13h3.4M7 16.4h6.4"/>',
    // 单日聚焦：单张日程卡 + 聚焦靶心
    focus: '<rect x="4" y="3.6" width="16" height="17" rx="2.6"/><path d="M8 2.4v2.8M16 2.4v2.8"/><circle cx="12" cy="12.4" r="3"/><circle cx="12" cy="12.4" r="1.05" fill="currentColor" stroke="none"/>',
    // 全周一览：四宫格看板
    table: '<rect x="3.2" y="4" width="7.1" height="6.6" rx="1.5"/><rect x="13.7" y="4" width="7.1" height="6.6" rx="1.5"/><rect x="3.2" y="13.4" width="7.1" height="6.6" rx="1.5"/><rect x="13.7" y="13.4" width="7.1" height="6.6" rx="1.5"/>',
    // 四象限：田字四象限矩阵
    quadrant: '<rect x="3.2" y="3.2" width="17.6" height="17.6" rx="3"/><path d="M12 3.2v17.6M3.2 12h17.6"/>',
  };
  return `<svg class="plans-tab-svg" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body[name] || ''}</svg>`;
}

/** 日程日期按钮用的日历图标（中间一颗"今天"的点） */
export function planCalendarIcon(): string {
  return `<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.7" y="4.4" width="14.6" height="12.9" rx="2.6"/><path d="M6.7 2.8v3.1M13.3 2.8v3.1M2.7 8.5h14.6"/><circle cx="10" cy="12.7" r="1.15" fill="currentColor" stroke="none"/></svg>`;
}

/** 月目标标题图标（同心圆靶心） */
export function monthGoalIcon(): string {
  return `<svg class="month-heading-icon" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/></svg>`;
}

/** 月日程标题图标（日历） */
export function monthScheduleIcon(): string {
  return `<svg class="month-heading-icon" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18M8 14h3M8 17h7"/></svg>`;
}
