import { scheduleDoneInRange, scheduleDoneOn } from './plan-helpers';
import { renderItemActionToolbar, renderParentGoalBadge, renderStatusBadge, renderCustomDropdown, renderGlowSegment } from '../ui-components';

export const WEEK_TABLE_COL_DEFS = {
  day:     { label: '星期 / 日期', default: 135, min: 110, max: 320 },
  time:    { label: '时段',        default: 85,  min: 70,  max: 180 },
  title:   { label: '具体行动事项', default: 360, min: 160, max: 950 },
  parent:  { label: '承接月度目标', default: 160, min: 110, max: 360 },
  status:  { label: '完成状态',    default: 95,  min: 85,  max: 180 },
  actions: { label: '操作',        default: 105, min: 95,  max: 220 },
} as const;

export type WeekTableColKey = keyof typeof WEEK_TABLE_COL_DEFS;
export const WEEK_TABLE_COLS: WeekTableColKey[] = ['day', 'time', 'title', 'parent', 'status', 'actions'];

export function isDayTableExpanded(st: any, dayDate: string): boolean {
  if (st.weekTableExpandedDays && typeof st.weekTableExpandedDays[dayDate] === 'boolean') {
    return st.weekTableExpandedDays[dayDate];
  }
  return !!st.weekTableAllExpanded;
}

export function getWeekTableColWidths(st: any): Record<WeekTableColKey, number> {
  const saved = st.weekTableColWidths || {};
  const res = {} as Record<WeekTableColKey, number>;
  for (const k of WEEK_TABLE_COLS) {
    const def = WEEK_TABLE_COL_DEFS[k];
    const val = typeof saved[k] === 'number' && !isNaN(saved[k]) ? saved[k] : def.default;
    res[k] = Math.max(def.min, Math.min(def.max, Math.round(val)));
  }
  return res;
}

export interface WeekViewsDeps {
  st: any;
  day: (offset?: number) => string;
  addDays: (date: string, amount: number) => string;
  getWeekStart: (date: string) => string;
  getWeekNumber: (dateStr: string) => number;
  esc: (val: any) => string;
  renderCopyTitle: (title: string) => string;
}

/** 统一标准化的周计划 / 单日聚焦内联编辑表单（全面调用 .glow-card / .glow-input / .glow-input-wrap / renderCustomDropdown / .gradient-glow-btn） */
function renderWeekInlineEditCard(
  esc: (v: any) => string,
  item: any,
  fallbackDate: string,
  monthGoals: any[]
): string {
  const curGoal = (monthGoals || []).find((goal: any) => goal.id === item.parentMonthPlanId);
  return `<article class="glow-card week-desk-v4-task is-editing wie-card" data-variant="section" data-hover="none"><form data-form="week-plan-edit" data-week-id="${esc(item.id)}" class="wie-form"><label class="wie-field wie-field-title"><span>日程内容</span><input name="title" class="glow-input" data-variant="default" data-size="sm" value="${esc(item.title || '')}" required placeholder="例如 10:00 讨论方案"></label><div class="wie-field wie-field-date"><span>日期</span><div class="glow-input-wrap retro-date-shell peb-date"><input type="text" name="due" id="wie-due-${esc(item.id)}" class="plan-date-input glow-input" data-variant="ghost" data-size="sm" value="${esc(item.due || fallbackDate)}" placeholder="YYYY-MM-DD" autocomplete="off" spellcheck="false" aria-label="日程日期，可直接输入或点日历选择"><button type="button" class="plan-date-trigger" data-open-plan-date-picker aria-label="打开日历选择日期" title="打开日历选择日期"><svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="4" width="15" height="13" rx="2.5" fill="none"/><path d="M6.5 2.5v3M13.5 2.5v3M2.5 8h15"/><circle cx="10" cy="12.5" r="1.3" fill="currentColor" stroke="none"/></svg></button></div></div><div class="wie-field"><span>关联月目标</span><input type="hidden" name="parentMonthPlanId" value="${esc(item.parentMonthPlanId || '')}">${renderCustomDropdown({ currentLabel: curGoal ? curGoal.title : '/', fieldName: 'parentMonthPlanId', options: [{ value: '', label: '/', active: !curGoal }, ...(monthGoals || []).map((goal: any) => ({ value: goal.id, label: goal.title, active: !!curGoal && goal.id === curGoal.id }))], toggleAttr: 'data-toggle-year-goal-dd', selectAttr: 'data-select-year-goal', wrapClass: 'wie-goal-dd', dropdownClass: 'wie-goal-dd-menu', title: '选择关联月目标（/ 表示独立安排）' })}</div><div class="wie-actions"><button type="button" class="gradient-glow-btn wie-cancel" data-variant="secondary" data-size="sm" data-particle="off" data-cancel-edit-week-plan>取消</button><button type="submit" class="gradient-glow-btn wie-save" data-variant="primary" data-size="sm" data-particle="auto">保存</button></div></form></article>`;
}

export function renderWeekTableModeView(
  deps: WeekViewsDeps,
  days: any[],
  plans: any[],
  monthPlans: any[],
  filter: string,
  weekNumber: number,
  today: string
): string {
  const { st, esc, renderCopyTitle } = deps;
  const rangeStart = days[0]?.date || '';
  const rangeEnd = days[days.length - 1]?.date || '';
  const doneCount = plans.filter((p: any) => scheduleDoneInRange(p, rangeStart, rangeEnd)).length;
  const activeCount = plans.length - doneCount;
  const displayDays = filter === 'all' ? days : days.filter((d: any) => d.items.length > 0);

  const isTabletMode = typeof document !== 'undefined' && document.body.classList.contains('sb-tablet-mode');
  const tableCols = Number(st.weekTableCols || 1) === 2 ? 2 : 1;
  const timeColWidth = 75;
  // 缩窄「操作」列宽（桌面 110→70，平板 76→64），省出的宽度平分给「具体行动事项」与「承接月度目标」
  const parentColWidth = isTabletMode ? 152 : 220;
  const statusColWidth = 85;
  const actionsColWidth = isTabletMode ? 76 : 110;
  const addPlanBtnLabel = isTabletMode ? '＋' : '＋ 安排';
  const monthGoalsForEdit = monthPlans || [];

  const colsToggleHtml = `
    <div class="week-desk-v4-cols-toggle" role="group" aria-label="周计划排版列数">
      <button type="button" data-set-week-table-cols="1" data-variant="filter" data-size="sm" data-particle="off" class="gradient-glow-btn ${tableCols === 1 ? 'is-active' : ''}" title="单栏表格视图" aria-pressed="${tableCols === 1}">
        <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="2.5" width="11" height="4.5" rx="1"/><rect x="2.5" y="9" width="11" height="4.5" rx="1"/></svg>
        <span>单栏</span>
      </button>
      <button type="button" data-set-week-table-cols="2" data-variant="filter" data-size="sm" data-particle="off" class="gradient-glow-btn ${tableCols === 2 ? 'is-active' : ''}" title="双栏紧凑网格视图" aria-pressed="${tableCols === 2}">
        <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.2" y="2.5" width="5" height="4.5" rx="1"/><rect x="8.8" y="2.5" width="5" height="4.5" rx="1"/><rect x="2.2" y="9" width="5" height="4.5" rx="1"/><rect x="8.8" y="9" width="5" height="4.5" rx="1"/></svg>
        <span>双栏</span>
      </button>
    </div>
  `;

  const renderDualModeBody = () => {
    if (displayDays.length === 0) {
      return `
        <div class="wt-dual-empty-filter">
          <strong>${filter === 'done' ? '本周暂无已完成的日程' : '本周暂无进行中的日程'}</strong>
          <p>${filter === 'done' ? '勾选行动事项完成即可在此查看归档复盘' : '可切换至「全部」模式查看或添加本周日程安排'}</p>
        </div>
      `;
    }
    return displayDays.map((entry: any) => {
      const dayItems = entry.items
        .filter((item: any) => String(item.title || '').trim().length > 0 || st.editingWeekPlanId === item.id)
        .sort((a: any, b: any) => {
          const da = scheduleDoneOn(a, entry.date);
          const db = scheduleDoneOn(b, entry.date);
          if (da !== db) return da ? 1 : -1;
          return String(a.timeStart || '99:99').localeCompare(String(b.timeStart || '99:99'));
        });
      const isToday = entry.date === today;
      const isExpanded = isDayTableExpanded(st, entry.date);
      const hasEditingInDay = dayItems.some((it: any) => st.editingWeekPlanId === it.id);
      const shouldFold = dayItems.length > 2;
      const maxInitial = 2;
      const visibleItems = shouldFold && !isExpanded && !hasEditingInDay ? dayItems.slice(0, maxInitial) : dayItems;
      const hiddenCount = dayItems.length - visibleItems.length;
      const showExpandBar = shouldFold && !isExpanded && !hasEditingInDay && hiddenCount > 0;
      const showCollapseBar = shouldFold && (isExpanded || hasEditingInDay);
      return `
        <section class="wt-dual-row ${isToday ? 'is-today' : ''} ${dayItems.length === 0 ? 'is-empty' : ''}">
          <div class="wt-dual-day-col">
            <div class="wt-day-cell">
              <div class="wt-day-head-row">
                <strong data-week-focus-day="${entry.date}" title="点击进入${entry.label}单日聚焦" style="cursor: pointer;">${entry.label}</strong>
                <span class="wt-day-date">${entry.cnDate}</span>
                ${isToday ? '<em class="wt-today-badge">今</em>' : ''}
              </div>
              <div class="wt-day-foot-row">
                <b class="wt-day-count ${dayItems.length === 0 ? 'is-empty' : ''}">${dayItems.length} 项</b>
                <button type="button" class="gradient-glow-btn wt-table-add-btn" data-variant="ghost" data-size="sm" data-particle="off" data-table-add-plan="${entry.date}" title="在${entry.label}原地新增日程">${addPlanBtnLabel}</button>
              </div>
            </div>
          </div>
          <div class="wt-dual-items-col">
            ${dayItems.length > 0 ? `
              <div class="wt-dual-items-grid">
                ${visibleItems.map((item: any) => {
                  if (st.editingWeekPlanId === item.id) {
                    return renderWeekInlineEditCard(esc, item, entry.date, monthGoalsForEdit);
                  }
                  const parent = monthPlans.find((g: any) => g.id === item.parentMonthPlanId);
                  const doneOnDay = scheduleDoneOn(item, entry.date);
                  const isOverdue = !doneOnDay && entry.date < today;
                  const fullTitle = String(item.title || '').trim();
                  return `
                    <article class="glow-card wt-dual-item ${doneOnDay ? 'is-done' : ''} ${isOverdue ? 'is-overdue' : ''}" data-variant="item" data-hover="none" data-week-plan-id="${esc(item.id)}" title="双击内容直接编辑">
                      <div class="wt-dual-item-main">
                        <input type="checkbox" class="glow-checkbox" data-size="sm" data-toggle-week-plan="${esc(item.id)}" data-week-plan-date="${entry.date}" ${doneOnDay ? 'checked' : ''} aria-label="完成${esc(fullTitle)}">
                        <div class="wt-dual-item-copy">
                          <strong class="wt-dual-item-title" title="${esc(fullTitle)}">${renderCopyTitle(fullTitle)}</strong>
                          ${(item.timeStart || parent || isOverdue) ? `<div class="wt-dual-item-meta">${isOverdue ? '<span class="glow-tag" data-variant="danger" data-size="sm">已逾期</span>' : ''}${item.timeStart ? `<span>${esc(item.timeStart)}</span>` : ''}${parent ? renderParentGoalBadge(parent.title, '', parent.id) : ''}</div>` : ''}
                        </div>
                      </div>
                      ${renderItemActionToolbar({
                        id: item.id,
                        copyAttr: 'data-copy-week-plan',
                        editAttr: '',
                        deleteAttr: 'data-delete-week-plan',
                        extraClass: 'wt-actions-group'
                      })}
                    </article>
                  `;
                }).join('')}
              </div>
              ${showExpandBar ? `<div class="wt-dual-fold-bar"><button type="button" class="wt-dual-fold-btn" data-toggle-expand-day="${entry.date}">▸ 展开${entry.label}其余 ${hiddenCount} 项日程（共 ${dayItems.length} 项）</button></div>` : showCollapseBar ? `<div class="wt-dual-fold-bar"><button type="button" class="wt-dual-fold-btn" data-toggle-expand-day="${entry.date}">▾ 收起${entry.label}日程</button></div>` : ''}
            ` : '<div class="wt-dual-day-empty">/</div>'}
          </div>
        </section>
      `;
    }).join('');
  };

  return `
    <div class="glow-card week-table-desk-wrap" data-variant="section">
      <div class="week-table-top-bar" style="padding: 14px 18px 12px 18px !important; border-bottom: 1px solid var(--mwk-divider) !important; margin: 0 !important;">
        <div class="week-table-meta">
          <span class="wt-meta-tag">WEEKLY SCHEDULE · 第 ${weekNumber} 周</span>
          <h3>本周日程总览</h3>
          <p>整周安排一览无余 · 共 ${plans.length} 项日程 · 已完成 ${doneCount} 项</p>
        </div>
        <div class="week-table-top-actions">
          ${colsToggleHtml}
          ${renderGlowSegment({
            activeId: filter,
            dataAttr: 'data-week-filter',
            size: 'sm',
            extraClass: 'week-desk-v4-filters',
            ariaLabel: '本周日程状态筛选',
            items: [
              { id: 'all', label: '全部', count: plans.length },
              { id: 'active', label: '进行中', count: activeCount },
              { id: 'done', label: '已完成', count: doneCount },
            ],
          })}
        </div>
      </div>

      ${tableCols === 2 ? `<div class="week-table-dual-wrap">${renderDualModeBody()}</div>` : `
      <div class="week-excel-sheet-table" style="padding: 0 !important; margin: 0 !important; width: 100% !important; max-width: 100% !important; overflow-x: auto !important; overflow-y: visible !important; border: none !important; border-radius: 0 !important;">
        <table class="week-excel-table" style="margin: 0 !important; padding: 0 !important; width: 100%; min-width: 100%; border-collapse: collapse !important; border-spacing: 0 !important; table-layout: fixed !important; --wt-row-height: ${st.weekTableRowHeight || 40}px;">
          <colgroup>
            <col data-col-name="day" style="width: 125px;">
            <col data-col-name="time" style="width: ${timeColWidth}px;">
            <col data-col-name="title">
            <col data-col-name="parent" style="width: ${parentColWidth}px;">
            <col data-col-name="status" style="width: ${statusColWidth}px;">
            <col data-col-name="actions" style="width: ${actionsColWidth}px;">
          </colgroup>
          <thead>
            <tr>
              <th class="wt-th wt-th-day" style="width: 125px; min-width: 125px; max-width: 125px;">
                <div class="wt-th-inner"><span class="wt-th-label">星期 / 日期</span></div>
              </th>
              <th class="wt-th wt-th-time" style="width: ${timeColWidth}px; min-width: ${timeColWidth}px; max-width: ${timeColWidth}px;">
                <div class="wt-th-inner"><span class="wt-th-label">时段</span></div>
              </th>
              <th class="wt-th wt-th-title" style="min-width: 120px;">
                <div class="wt-th-inner"><span class="wt-th-label">具体行动事项</span></div>
              </th>
              <th class="wt-th wt-th-parent" style="width: ${parentColWidth}px; min-width: ${parentColWidth}px; max-width: ${parentColWidth}px;">
                <div class="wt-th-inner"><span class="wt-th-label">承接月度目标</span></div>
              </th>
              <th class="wt-th wt-th-status" style="width: ${statusColWidth}px; min-width: ${statusColWidth}px; max-width: ${statusColWidth}px;">
                <div class="wt-th-inner"><span class="wt-th-label">完成状态</span></div>
              </th>
              <th class="wt-th wt-th-actions" style="width: ${actionsColWidth}px; min-width: ${actionsColWidth}px; max-width: ${actionsColWidth}px; text-align: center;">
                <div class="wt-th-inner" style="justify-content: center;"><span class="wt-th-label">操作</span></div>
              </th>
            </tr>
          </thead>
          <tbody>
            ${displayDays.length === 0 ? `
              <tr class="wt-row-empty-filter-state">
                <td colspan="6" style="padding: 48px 20px !important; text-align: center !important; background: #FAF6F0 !important; color: #7a6a56 !important;">
                  <div style="font-size: 26px; line-height: 1; margin-bottom: 8px;">${filter === 'done' ? '🌱' : '✨'}</div>
                  <div style="font-size: 13.5px; font-weight: 800; color: #2a233c; margin-bottom: 4px;">
                    ${filter === 'done' ? '本周暂无已完成的日程' : '本周暂无进行中的日程'}
                  </div>
                  <div style="font-size: 11.5px; color: #8a7c93;">
                    ${filter === 'done' ? '勾选行动事项完成即可在此查看归档复盘' : '可切换至「全部」模式查看或添加本周日程安排'}
                  </div>
                </td>
              </tr>
            ` : displayDays.map((entry: any) => {
              const slotSortKey = (t?: string) => {
                const s = String(t || '').trim();
                if (!s) return '99:99';
                if (/^\d{1,2}:\d{2}/.test(s)) return s.padStart(5, '0');
                const map: Record<string, string> = { '凌晨': '02:00', '清晨': '06:00', '早上': '07:30', '上午': '09:30', '中午': '12:00', '下午': '15:00', '傍晚': '17:30', '晚上': '19:30', '夜间': '22:00' };
                return map[s] || '98:00';
              };
              const dayItems = entry.items
                .filter((item: any) => String(item.title || '').trim().length > 0 || st.editingWeekPlanId === item.id)
                .sort((a: any, b: any) => {
                  const da = scheduleDoneOn(a, entry.date);
                  const db = scheduleDoneOn(b, entry.date);
                  if (da !== db) return da ? 1 : -1;
                  return slotSortKey(a.timeStart).localeCompare(slotSortKey(b.timeStart));
                });
              const isToday = entry.date === today;
              const isWeekend = entry.label === '周六' || entry.label === '周日';
              const dayTypeClass = isToday ? 'is-today' : (isWeekend ? 'is-weekend' : 'is-weekday');
              const rowStatusClass = isToday ? 'is-today' : (dayItems.length > 0 ? 'wt-row-has-items' : 'wt-row-empty');
              if (dayItems.length === 0) {
                const rowKey = entry.date;
                const rowHeight = (st.weekTableRowHeights && st.weekTableRowHeights[rowKey]) || 40;
                return `
                  <tr class="wt-row wt-row-empty ${isToday ? 'is-today' : ''} is-day-end" data-row-key="${rowKey}" data-row-date="${entry.date}" style="height: ${rowHeight}px;" title="双击可在此日新增日程">
                    <td class="wt-col-day ${dayTypeClass}">
                      <div class="wt-day-cell">
                        <div class="wt-day-head-row">
                          <strong data-week-focus-day="${entry.date}" title="点击进入${entry.label}单日聚焦" style="cursor: pointer;">${entry.label}</strong>
                          <span class="wt-day-date">${entry.cnDate}</span>
                          ${isToday ? '<em class="wt-today-badge">今</em>' : ''}
                        </div>
                        <div class="wt-day-foot-row">
                          <b class="wt-day-count is-empty">0 项</b>
                          <button type="button" class="gradient-glow-btn wt-table-add-btn" data-variant="ghost" data-size="sm" data-particle="off" data-table-add-plan="${entry.date}" title="在${entry.label}原地新增一项日程">${addPlanBtnLabel}</button>
                        </div>
                      </div>
                    </td>
                    <td class="wt-col-time" style="text-align: center;"><span class="wt-muted-dash">/</span></td>
                    <td class="wt-col-title" style="text-align: center;"><span class="wt-empty-text">/</span></td>
                    <td class="wt-col-parent" style="text-align: center;"><span class="wt-muted-dash">/</span></td>
                    <td class="wt-col-status" style="text-align: center;"><span class="wt-muted-dash">/</span></td>
                    <td class="wt-col-actions" style="text-align: center;"><span class="wt-muted-dash">/</span></td>
                  </tr>
                `;
              }
              const isExpanded = isDayTableExpanded(st, entry.date);
              const isTabletMode = typeof document !== 'undefined' && document.body.classList.contains('sb-tablet-mode');
              const shouldFold = isTabletMode ? dayItems.length > 2 : dayItems.length > 3;
              const maxInitial = 2;
              const visibleItems = shouldFold && !isExpanded ? dayItems.slice(0, maxInitial) : dayItems;
              const showExpandRow = shouldFold && !isExpanded;
              const showCollapseRow = shouldFold && isExpanded;
              const totalRows = visibleItems.length + (showExpandRow || showCollapseRow ? 1 : 0);

              const rowsHtml = visibleItems.map((item: any, itemIndex: number) => {
                const parent = monthPlans.find((g: any) => g.id === item.parentMonthPlanId);
                const isEditing = st.editingWeekPlanId === item.id;
                const isLastItem = itemIndex === visibleItems.length - 1 && !showExpandRow && !showCollapseRow;
                const rowKey = item.id;
                const rowHeight = (st.weekTableRowHeights && st.weekTableRowHeights[rowKey]) || 40;
                const fullItemTitle = String(item.title || '').trim();
                const dayTdHtml = itemIndex === 0 ? `
                        <td class="wt-col-day ${dayTypeClass}" rowspan="${totalRows}">
                          <div class="wt-day-cell">
                            <div class="wt-day-head-row">
                              <strong data-week-focus-day="${entry.date}" title="点击进入${entry.label}单日聚焦" style="cursor: pointer;">${entry.label}</strong>
                              <span class="wt-day-date">${entry.cnDate}</span>
                              ${isToday ? '<em class="wt-today-badge">今</em>' : ''}
                            </div>
                            <div class="wt-day-foot-row" style="display:flex;align-items:center;justify-content:space-between;margin-top:4px;">
                              <b class="wt-day-count">${dayItems.length} 项</b>
                              <button type="button" class="gradient-glow-btn wt-table-add-btn" data-variant="ghost" data-size="sm" data-particle="off" data-table-add-plan="${entry.date}" title="在${entry.label}原地新增一项日程">${addPlanBtnLabel}</button>
                            </div>
                          </div>
                        </td>
                      ` : '';

                if (isEditing) {
                  return `
                    <tr class="wt-row is-editing ${rowStatusClass} ${isLastItem ? 'is-day-end' : ''}" data-row-key="${rowKey}" data-editing-row="${esc(item.id)}" data-row-date="${entry.date}" data-week-plan-id="${esc(item.id)}" style="height: ${rowHeight}px;">
                      ${dayTdHtml}
                      <td class="wt-col-time" style="text-align: center;">
                        <input type="text" class="glow-input wt-inline-input wt-time-input" data-size="sm" data-edit-field="timeStart" value="${esc(item.timeStart || '')}" placeholder="如 09:00" style="text-align:center;">
                      </td>
                      <td class="wt-col-title">
                        <input type="text" class="glow-input wt-inline-input wt-title-input" data-size="sm" data-edit-field="title" value="${esc(item.title)}" placeholder="输入行动事项内容" required autofocus>
                      </td>
                      <td class="wt-col-parent" style="text-align: center;">
                        <input type="hidden" data-edit-field="parentMonthPlanId" value="${esc(item.parentMonthPlanId || '')}">
                        ${(() => {
                          const curGoal = (monthPlans || []).find((goal: any) => goal.id === item.parentMonthPlanId);
                          return renderCustomDropdown({
                            currentLabel: curGoal ? curGoal.title : '/',
                            fieldName: 'parentMonthPlanId',
                            options: [
                              { value: '', label: '/', active: !curGoal },
                              ...(monthPlans || []).map((goal: any) => ({ value: goal.id, label: goal.title, active: !!curGoal && goal.id === curGoal.id }))
                            ],
                            toggleAttr: 'data-toggle-year-goal-dd',
                            selectAttr: 'data-select-year-goal',
                            wrapClass: 'wie-goal-dd',
                            dropdownClass: 'wie-goal-dd-menu',
                            title: '选择关联月目标（/ 表示独立安排）'
                          });
                        })()}
                      </td>
                      <td class="wt-col-status" style="text-align: center;">
                        ${renderStatusBadge(item.done ? 'done' : 'active')}
                      </td>
                      <td class="wt-col-actions" style="text-align: center;">
                        <div class="wt-inline-edit-btns">
                          <button type="submit" class="gradient-glow-btn wt-btn-save" data-variant="primary" data-size="sm" data-particle="auto" data-save-week-plan="${esc(item.id)}" title="保存更改">保存</button>
                          <button type="button" class="gradient-glow-btn wt-btn-cancel" data-variant="secondary" data-size="sm" data-particle="off" data-cancel-edit-week-plan title="取消编辑">取消</button>
                        </div>
                      </td>
                    </tr>
                  `;
                }

                const doneOnDay = scheduleDoneOn(item, entry.date);
                const isOverdueRow = !doneOnDay && entry.date < today;
                return `
                  <tr class="wt-row ${doneOnDay ? 'is-done' : ''} ${isOverdueRow ? 'is-overdue' : ''} ${rowStatusClass} ${isLastItem ? 'is-day-end' : ''}" data-row-key="${rowKey}" data-row-date="${entry.date}" data-week-plan-id="${esc(item.id)}" style="height: ${rowHeight}px;" title="双击直接编辑此行日程">
                    ${dayTdHtml}
                    <td class="wt-col-time" style="text-align: center;">
                      <span class="wt-time-text">${item.timeStart ? `${esc(item.timeStart)}${item.timeEnd ? `-${esc(item.timeEnd)}` : ''}` : '全天'}</span>
                    </td>
                    <td class="wt-col-title">
                      <div class="wt-checkbox-label">
                        <input type="checkbox" class="glow-checkbox" data-size="sm" data-toggle-week-plan="${esc(item.id)}" data-week-plan-date="${entry.date}" ${scheduleDoneOn(item, entry.date) ? 'checked' : ''} aria-label="完成${esc(item.title)}">
                        <span class="wt-title-text" title="${esc(fullItemTitle)}">${renderCopyTitle(fullItemTitle)}</span>
                      </div>
                    </td>
                    <td class="wt-col-parent" style="text-align: center;">
                      ${renderParentGoalBadge(parent?.title, '/', parent?.id)}
                    </td>
                    <td class="wt-col-status" style="text-align: center;">
                      ${renderStatusBadge(scheduleDoneOn(item, entry.date) ? 'done' : 'active')}
                    </td>
                    <td class="wt-col-actions" style="text-align: center;">
                      ${renderItemActionToolbar({
                        id: item.id,
                        copyAttr: 'data-copy-week-plan',
                        editAttr: '',
                        deleteAttr: 'data-delete-week-plan',
                        extraClass: 'wt-actions-group'
                      })}
                    </td>
                  </tr>
                `;
              }).join('');

              const foldBarHtml = showExpandRow ? `
                <tr class="wt-row wt-row-expand-bar is-day-end ${rowStatusClass}">
                  <td colspan="5" class="wt-col-expand">
                    <button type="button" class="gradient-glow-btn wt-expand-day-btn" data-variant="secondary" data-size="sm" data-particle="off" data-toggle-expand-day="${entry.date}" title="展开${entry.label}全部 ${dayItems.length} 项日程">
                      <span>▾ 展开${entry.label}其余 <strong>${dayItems.length - maxInitial}</strong> 项日程（共 ${dayItems.length} 项）</span>
                    </button>
                  </td>
                </tr>
              ` : showCollapseRow ? `
                <tr class="wt-row wt-row-expand-bar is-expanded is-day-end ${rowStatusClass}">
                  <td colspan="5" class="wt-col-expand">
                    <button type="button" class="gradient-glow-btn wt-collapse-day-btn" data-variant="secondary" data-size="sm" data-particle="off" data-toggle-expand-day="${entry.date}" title="紧凑收起${entry.label}日程">
                      <span>▴ 收起${entry.label}日程（当前共 ${dayItems.length} 项）</span>
                    </button>
                  </td>
                </tr>
              ` : '';

              return `${rowsHtml}${foldBarHtml}`;

              return rowsHtml + foldBarHtml;
            }).join('')}
          </tbody>
        </table>
      </div>
      `}
    </div>
  `;
}

/** 手机端周计划日期折叠态（运行时记忆，不污染持久化数据） */
const mobileWeekCollapsedDays = new Set<string>();
export function toggleMobileWeekDayCollapsed(date: string): boolean {
  if (mobileWeekCollapsedDays.has(date)) {
    mobileWeekCollapsedDays.delete(date);
    return false;
  }
  mobileWeekCollapsedDays.add(date);
  return true;
}

/** 手机端专属：本周 7 天紧凑清单流视图（有安排展示任务可勾选，无安排折叠为极简单行） */
function renderMobileWeekStreamView(
  deps: WeekViewsDeps,
  days: any[],
  plans: any[],
  filter: string,
  today: string
): string {
  const { esc, renderCopyTitle } = deps;
  const rangeStart = days[0]?.date || '';
  const rangeEnd = days[days.length - 1]?.date || '';
  const doneCount = plans.filter((p: any) => scheduleDoneInRange(p, rangeStart, rangeEnd)).length;
  const activeCount = plans.length - doneCount;
  const displayDays = filter === 'all' ? days : days.filter((d: any) => d.items.length > 0);

  return `
    <div class="mwk-stream-wrap">
      <div class="mwk-stream-toolbar">
        ${renderGlowSegment({
          activeId: filter,
          dataAttr: 'data-week-filter',
          size: 'sm',
          extraClass: 'mwk-stream-filters',
          ariaLabel: '本周日程状态筛选',
          items: [
            { id: 'all', label: '全部', count: plans.length },
            { id: 'active', label: '进行中', count: activeCount },
            { id: 'done', label: '已完成', count: doneCount },
          ],
        })}
      </div>

      <div class="mwk-days-list">
        ${displayDays.length === 0 ? `
          <div class="mwk-empty-filter">
            <strong>${filter === 'done' ? '本周暂无已完成的日程' : '本周暂无进行中的日程'}</strong>
            <p>${filter === 'done' ? '勾选任意待办完成即可在此归档查看' : '可切换回「全部」查看或快速添加安排'}</p>
          </div>
        ` : displayDays.map((entry: any) => {
          const isToday = entry.date === today;
          const dayItems = [...entry.items]
            .filter((item: any) => String(item.title || '').trim().length > 0)
            .sort((a: any, b: any) => {
              const da = scheduleDoneOn(a, entry.date);
              const db = scheduleDoneOn(b, entry.date);
              if (da !== db) return da ? 1 : -1;
              return String(a.timeStart || '99:99').localeCompare(String(b.timeStart || '99:99'));
            });

          if (dayItems.length === 0) {
            return `
              <section class="mwk-day-card is-empty ${isToday ? 'is-today' : ''}">
                <div class="mwk-day-empty-row">
                  <div class="mwk-day-head-hit">
                    <strong class="mwk-day-label">${entry.label}</strong>
                    <span class="mwk-day-date">${entry.cnDate}</span>
                    ${isToday ? '<em class="mwk-today-badge">今</em>' : ''}
                    <span class="mwk-day-empty-meta">· 0项</span>
                  </div>
                  <button type="button" class="gradient-glow-btn mwk-quick-add-btn" data-variant="ghost" data-size="sm" data-particle="off" data-week-add-day="${entry.date}" aria-label="在${entry.label}添加安排" title="在${entry.label}快速添加">＋</button>
                </div>
              </section>
            `;
          }

          const doneDay = dayItems.filter((item: any) => scheduleDoneOn(item, entry.date)).length;
          const isCollapsed = mobileWeekCollapsedDays.has(entry.date);
          return `
            <section class="mwk-day-card has-items ${isToday ? 'is-today' : ''} ${isCollapsed ? 'is-collapsed' : ''}" data-mwk-day="${entry.date}">
              <header class="mwk-day-header" data-mwk-toggle-day="${entry.date}" role="button" aria-expanded="${!isCollapsed}">
                <div class="mwk-day-head-hit">
                  <span class="mwk-day-chevron" aria-hidden="true"></span>
                  <strong class="mwk-day-label">${entry.label}</strong>
                  <span class="mwk-day-date">${entry.cnDate}</span>
                  ${isToday ? '<em class="mwk-today-badge">今</em>' : ''}
                </div>
                <div class="mwk-day-head-right">
                  <span class="mwk-day-count">${doneDay}/${dayItems.length} 项</span>
                  <button type="button" class="gradient-glow-btn mwk-quick-add-btn" data-variant="ghost" data-size="sm" data-particle="off" data-week-add-day="${entry.date}" aria-label="在${entry.label}添加安排" title="在${entry.label}快速添加">＋</button>
                </div>
              </header>
              <div class="mwk-day-items">
                ${dayItems.map((item: any) => {
                  const doneOnDay = scheduleDoneOn(item, entry.date);
                  const isOverdue = !doneOnDay && entry.date < today;
                  const fullTitle = String(item.title || '').trim();
                  return `
                    <div class="mwk-item-row ${doneOnDay ? 'is-done' : ''} ${isOverdue ? 'is-overdue' : ''}" data-week-plan-id="${esc(item.id)}">
                      <input type="checkbox" class="glow-checkbox" data-size="sm" data-toggle-week-plan="${esc(item.id)}" data-week-plan-date="${entry.date}" ${doneOnDay ? 'checked' : ''} aria-label="完成${esc(fullTitle)}">
                      <span class="mwk-item-title" data-week-focus-day="${entry.date}">${renderCopyTitle(fullTitle)}</span>
                      ${item.timeStart ? `<span class="mwk-item-time">${esc(item.timeStart)}</span>` : ''}
                      <span class="mwk-item-status ${doneOnDay ? 'is-done' : isOverdue ? 'is-overdue' : 'is-active'}">${doneOnDay ? '已完成' : isOverdue ? '已逾期' : '进行中'}</span>
                    </div>
                  `;
                }).join('')}
              </div>
            </section>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

export function renderWeekPlansTabView(
  deps: WeekViewsDeps,
  weekPlans: any[],
  monthPlans: any[]
): string {
  const { st, day, addDays, getWeekStart, getWeekNumber, esc, renderCopyTitle } = deps;
  const today = day(0);
  const offset = Number(st.weekOffset || 0);
  const monday = addDays(getWeekStart(today), offset * 7);
  const sunday = addDays(monday, 6);
  const weekNumber = getWeekNumber(monday);
  const filter = st.weekPlanFilter || 'all';
  const isPhoneMode = typeof document !== 'undefined' && document.body.classList.contains('sb-phone-mode');
  const viewMode = st.weekViewMode === 'table' ? (isPhoneMode ? 'mobile-list' : 'table') : 'focus';
  const savedSideW = Number(st.weekSideWidth || 224);
  const sideWidth = Math.max(180, Math.min(360, Number.isFinite(savedSideW) ? Math.round(savedSideW) : 224));
  const plans = weekPlans.filter((item: any) => item.due && item.due <= sunday && (item.dueEnd || item.due) >= monday);
  const doneInWeek = (item: any) => scheduleDoneInRange(item, monday, sunday);
  const shown = plans.filter((item: any) => filter === 'done' ? doneInWeek(item) : filter === 'active' ? !doneInWeek(item) : true);
  const monthKeys = new Set([monday.slice(0, 7), sunday.slice(0, 7)]);
  const monthGoals = monthPlans.filter((item: any) => !item.month || monthKeys.has(item.month));
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = addDays(monday, index);
    const mNum = Number(date.slice(5, 7));
    const dNum = Number(date.slice(8, 10));
    return {
      date,
      label: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'][index],
      cnDate: `${mNum}月${dNum}日`,
      items: shown.filter((item: any) => item.due <= date && (item.dueEnd || item.due) >= date),
      all: plans.filter((item: any) => item.due <= date && (item.dueEnd || item.due) >= date)
    };
  });
  const focusDate = st.weekFocusDate && st.weekFocusDate >= monday && st.weekFocusDate <= sunday ? st.weekFocusDate : today >= monday && today <= sunday ? today : monday;
  const focus = days.find(entry => entry.date === focusDate) || days[0];
  const sortDayItems = (list: any[], dateStr: string) => [...list].sort((a: any, b: any) => {
    const da = scheduleDoneOn(a, dateStr);
    const db = scheduleDoneOn(b, dateStr);
    if (da !== db) return da ? 1 : -1;
    return (a.timeStart || '99:99').localeCompare(b.timeStart || '99:99');
  });
  const focusItems = sortDayItems(focus.items, focus.date);
  const remaining = plans.filter((item: any) => !doneInWeek(item)).length;
  const doneCount = focus.all.filter((item: any) => scheduleDoneOn(item, focus.date)).length;

  const renderTaskCard = (item: any, dateStr: string) => {
    const parent = monthPlans.find((goal: any) => goal.id === item.parentMonthPlanId);
    const doneToday = scheduleDoneOn(item, dateStr);
    if (st.editingWeekPlanId === item.id) {
      return renderWeekInlineEditCard(esc, item, dateStr, monthGoals);
    }
    const metaParts: string[] = [];
    if (item.timeStart) metaParts.push(`<span>${esc(item.timeStart)}</span>`);
    if (item.timeEnd) metaParts.push(`<span>至 ${esc(item.timeEnd)}</span>`);
    if (parent) metaParts.push(renderParentGoalBadge(parent.title, '', parent.id));
    if (item.repeat === 'daily') {
      metaParts.push('<span>每天</span>');
      metaParts.push(`<span>${doneToday ? '今日已完成' : '今日待完成'}</span>`);
    } else if (item.dueEnd && item.dueEnd !== item.due) {
      metaParts.push(`<span>跨天至 ${esc(item.dueEnd.slice(5))}</span>`);
    }
    const isOverdueFocus = !doneToday && dateStr < today;
    if (isOverdueFocus) metaParts.unshift('<span class="glow-tag" data-variant="danger" data-size="sm">已逾期</span>');
    const metaHtml = metaParts.length ? `<div class="task-meta">${metaParts.join('')}</div>` : '';
    return `<article class="glow-card week-desk-v4-task ${doneToday ? 'is-done' : ''} ${isOverdueFocus ? 'is-overdue' : ''}" data-variant="item" data-hover="none" data-week-plan-id="${esc(item.id)}" title="双击内容直接编辑"><div class="week-desk-v4-task-body"><div class="week-desk-v4-task-check"><input type="checkbox" class="glow-checkbox" data-size="md" data-toggle-week-plan="${esc(item.id)}" data-week-plan-date="${dateStr}" ${doneToday ? 'checked' : ''} aria-label="完成${esc(item.title)}"><strong>${renderCopyTitle(item.title)}</strong></div>${metaHtml}</div>${renderItemActionToolbar({
      id: item.id,
      copyAttr: 'data-copy-week-plan',
      editAttr: '',
      deleteAttr: 'data-delete-week-plan',
      extraClass: 'week-desk-v4-task-actions'
    })}</article>`;
  };

  const curYear = Number(monday.slice(0, 4));
  let janStart = getWeekStart(`${curYear}-01-01`);
  if (janStart < `${curYear}-01-01`) janStart = addDays(janStart, 7);
  const curWeekCnRange = `${Number(monday.slice(5, 7))}月${Number(monday.slice(8, 10))}日 — ${Number(sunday.slice(5, 7))}月${Number(sunday.slice(8, 10))}日`;

  const yearWeeks: { weekNum: number; monday: string; sunday: string; cnRange: string }[] = [];
  for (let i = 0; i < 53; i++) {
    const m = addDays(janStart, i * 7);
    if (m > `${curYear}-12-31`) break;
    const sun = addDays(m, 6);
    yearWeeks.push({
      weekNum: getWeekNumber(m),
      monday: m,
      sunday: sun,
      cnRange: `${Number(m.slice(5, 7))}月${Number(m.slice(8, 10))}日 — ${Number(sun.slice(5, 7))}月${Number(sun.slice(8, 10))}日`
    });
  }

  const weekCols = (st.weekFocusCols || 1) === 2 ? 2 : 1;
  const colsToggleHtml = `
    <div class="week-desk-v4-cols-toggle" role="group" aria-label="排版列数">
      <button type="button" data-set-week-focus-cols="1" data-variant="filter" data-size="sm" data-particle="off" class="gradient-glow-btn ${weekCols === 1 ? 'is-active' : ''}" title="单栏列表" aria-pressed="${weekCols === 1}">
        <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="2.5" width="11" height="4.5" rx="1"/><rect x="2.5" y="9" width="11" height="4.5" rx="1"/></svg>
        <span>单栏</span>
      </button>
      <button type="button" data-set-week-focus-cols="2" data-variant="filter" data-size="sm" data-particle="off" class="gradient-glow-btn ${weekCols === 2 ? 'is-active' : ''}" title="双栏平铺" aria-pressed="${weekCols === 2}">
        <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.2" y="2.5" width="5" height="4.5" rx="1"/><rect x="8.8" y="2.5" width="5" height="4.5" rx="1"/><rect x="2.2" y="9" width="5" height="4.5" rx="1"/><rect x="8.8" y="9" width="5" height="4.5" rx="1"/></svg>
        <span>双栏</span>
      </button>
    </div>
  `;

  const useUnifiedFrame = !isPhoneMode && viewMode === 'focus';
  return `
    <div class="${useUnifiedFrame ? 'glow-card week-desk-v4' : 'week-desk-v4 is-table-mode'}" ${useUnifiedFrame ? 'data-variant="section" data-hover="none"' : ''}>
      <header class="week-desk-v4-header">
        <div class="week-desk-v4-title-group"><h2>本周安排</h2></div>
        <div class="week-desk-v4-nav">
          <button type="button" class="gradient-glow-btn week-nav-arrow-btn" data-variant="ghost" data-size="sm" data-particle="off" data-nav-week="-1" aria-label="上一周" title="上一周">←</button>
          <div class="week-picker-cell" data-week-picker-wrap>
            <button type="button" class="week-picker-trigger" data-toggle-picker="week" aria-haspopup="listbox" aria-expanded="false" title="点击切换第几周">
              <span class="week-num-tag">第 ${weekNumber} 周</span>
              <span class="week-sep">·</span>
              <span class="week-range-tag">${curWeekCnRange}</span>
            </button>
            <div class="week-picker-dropdown is-hidden" data-picker-menu="week">
              <div class="week-picker-scroll">
                ${yearWeeks.map(w => {
                  const isSel = w.weekNum === weekNumber;
                  return `<button type="button" class="week-picker-item ${isSel ? 'is-selected' : ''}" data-select-week-monday="${w.monday}"><span class="wp-item-week">第 ${w.weekNum} 周</span><span class="wp-item-dates">${w.cnRange}</span>${isSel ? '<span class="wp-item-check">✓</span>' : ''}</button>`;
                }).join('')}
              </div>
            </div>
          </div>
          <button type="button" class="gradient-glow-btn week-nav-arrow-btn" data-variant="ghost" data-size="sm" data-particle="off" data-nav-week="1" aria-label="下一周" title="下一周">→</button>
          ${offset ? '<button type="button" class="week-nav-today-btn" data-nav-week="0">本周</button>' : ''}
          ${!isPhoneMode ? `<button type="button" class="gradient-glow-btn week-overview-trigger-btn" data-variant="primary" data-size="sm" data-particle="off" data-open-week-overview title="查看整周计划全览" aria-label="查看整周计划全览"><svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="2.5" width="12" height="11" rx="2"/><line x1="2" y1="6" x2="14" y2="6"/><line x1="6.2" y1="6" x2="6.2" y2="13.5"/></svg><span>全览</span></button>` : ''}
        </div>
      </header>

      ${viewMode === 'mobile-list'
        ? renderMobileWeekStreamView(deps, days, plans, filter, today)
        : viewMode === 'table'
          ? renderWeekTableModeView(deps, days, plans, monthPlans, filter, weekNumber, today)
          : `
        <div class="week-desk-v4-layout" style="--week-side-width:${sideWidth}px;">
          <aside class="week-desk-v4-side">
            <div class="week-desk-v4-side-label">WEEK OVERVIEW</div>
            <h3>本周概览</h3>
            <p>共 ${plans.length} 项 · 待完成 ${remaining} 项</p>
            <div class="week-desk-v4-other-days">
              ${days.map(entry => {
                const isCur = entry.date === focusDate;
                return `<button type="button" data-week-focus-day="${entry.date}" class="${isCur ? 'is-active' : ''} ${entry.date === today ? 'is-today' : ''}" aria-pressed="${isCur}"><span>${entry.label}<small>${entry.cnDate}</small>${entry.date === today ? '<em>今</em>' : ''}</span><strong>${entry.all.length ? `${entry.all.length} 项` : '/'}</strong></button>`;
              }).join('')}
            </div>
          </aside>
          ${!isPhoneMode ? `<div class="week-desk-v4-resizer" data-week-side-resizer role="separator" aria-orientation="vertical" aria-label="拖动调节左侧宽度" title="拖动调节左侧宽度"></div>` : ''}
          <main class="week-desk-v4-focus">
            <div class="week-desk-v4-focus-head">
              <div>
                <span>FOCUS DAY / ${focus.date}</span>
                <h3>${focus.label}<small class="week-focus-cn-date">${focus.cnDate}</small></h3>
                <p>${focus.all.length ? `${focus.all.length} 项安排 · 已完成 ${doneCount} 项` : '今天还没有安排，留一点空间给自己。'}</p>
              </div>
              <div class="week-desk-v4-head-actions">
                ${colsToggleHtml}
                ${renderGlowSegment({
                  activeId: filter,
                  dataAttr: 'data-week-filter',
                  size: 'sm',
                  extraClass: 'week-desk-v4-filters',
                  ariaLabel: '状态筛选',
                  items: [
                    { id: 'all', label: '全部' },
                    { id: 'active', label: '进行中' },
                    { id: 'done', label: '已完成' },
                  ],
                })}
              </div>
            </div>
            <div class="week-desk-v4-agenda ${weekCols === 2 ? 'is-double-column' : ''}">
              ${focusItems.map((item: any) => renderTaskCard(item, focus.date)).join('') || `<div class="week-desk-v4-empty"><span class="week-empty-asterisk" aria-hidden="true"><svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="12" y1="3" x2="12" y2="21"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="5.64" y1="5.64" x2="18.36" y2="18.36"/><line x1="18.36" y1="5.64" x2="5.64" y2="18.36"/></svg></span><strong>${filter === 'all' ? '这一天由你来定义' : '此筛选下没有安排'}</strong><p>${filter === 'all' ? '可以添加一项具体行动，也可以保持留白。' : '切换筛选查看其他安排。'}</p></div>`}
            </div>
            <form data-form="week-tab-quick" class="week-desk-v4-add">
              <input type="hidden" name="due" value="${focus.date}">
              <input name="title" required class="glow-input" placeholder="在${focus.label}安排具体行动，如 10:00 讨论方案">
              <input type="hidden" name="parentMonthPlanId" value="">
              ${(() => { const goalList = monthGoals.filter((goal: any) => !goal.month || goal.month === focus.date.slice(0, 7)); return renderCustomDropdown({ currentLabel: '/', fieldName: 'parentMonthPlanId', options: [{ value: '', label: '/', active: true }, ...goalList.map((goal: any) => ({ value: goal.id, label: goal.title, active: false }))], toggleAttr: 'data-toggle-year-goal-dd', selectAttr: 'data-select-year-goal', wrapClass: 'week-add-goal-dd', dropdownClass: 'week-add-goal-dd-menu', title: '选择关联月目标（/ 表示独立安排）' }); })()}
              <button type="submit" data-variant="primary" data-size="sm" data-particle="auto" class="gradient-glow-btn">加入</button>
            </form>
          </main>
        </div>
      `}
    </div>
  `;
}

export function renderWeekOverviewModalHtml(
  deps: WeekViewsDeps,
  weekPlans: any[],
  monthPlans: any[]
): string {
  const {
    st, esc, day, getWeekStart, addDays, getWeekNumber, renderCopyTitle,
  } = deps;
  const offset = st.weekOffset || 0;
  const today = day(0);
  const monday = addDays(getWeekStart(today), offset * 7);
  const sunday = addDays(monday, 6);
  const weekNumber = getWeekNumber(monday);
  const curWeekCnRange = `${Number(monday.slice(5, 7))}月${Number(monday.slice(8, 10))}日 — ${Number(sunday.slice(5, 7))}月${Number(sunday.slice(8, 10))}日`;
  const plans = weekPlans.filter((item: any) => item.due && item.due <= sunday && (item.dueEnd || item.due) >= monday);
  const totalCount = plans.length;
  const doneTotal = plans.filter((item: any) => scheduleDoneInRange(item, monday, sunday)).length;

  const days = Array.from({ length: 7 }, (_, index) => {
    const date = addDays(monday, index);
    const mNum = Number(date.slice(5, 7));
    const dNum = Number(date.slice(8, 10));
    const items = plans
      .filter((item: any) => item.due <= date && (item.dueEnd || item.due) >= date && String(item.title || '').trim().length > 0)
      .sort((a: any, b: any) => {
        const da = scheduleDoneOn(a, date);
        const db = scheduleDoneOn(b, date);
        if (da !== db) return da ? 1 : -1;
        return String(a.timeStart || '99:99').localeCompare(String(b.timeStart || '99:99'));
      });
    return {
      date,
      label: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'][index],
      cnDate: `${mNum}月${dNum}日`,
      isToday: date === today,
      items,
    };
  });

  const daysHtml = days.map((entry) => {
    const doneDay = entry.items.filter((item: any) => scheduleDoneOn(item, entry.date)).length;
    return `
      <section class="glow-card wov-day-col ${entry.items.length === 0 ? 'is-empty' : 'has-items'} ${entry.isToday ? 'is-today' : ''}" data-variant="section" data-hover="none">
        <header class="wov-day-head-line">
          <button type="button" class="wov-day-jump" data-wov-jump-day="${entry.date}" title="跳转到${entry.label}单日聚焦">
            <strong class="wov-day-label">${entry.label}</strong>
            <span class="wov-day-date">${entry.cnDate}</span>
            ${entry.isToday ? '<span class="glow-tag" data-variant="warm" data-size="sm">今</span>' : ''}
          </button>
          <span class="glow-tag" data-variant="neutral" data-size="sm">${entry.items.length ? `${doneDay}/${entry.items.length} 项` : '0 项'}</span>
        </header>
        ${entry.items.length === 0 ? `
          <div class="wov-day-empty-box">暂无安排</div>
        ` : `
          <div class="wov-items-list">
            ${entry.items.map((item: any) => {
              const doneOnDay = scheduleDoneOn(item, entry.date);
              const isOverdue = !doneOnDay && entry.date < today;
              const parent = monthPlans.find((g: any) => g.id === item.parentMonthPlanId);
              const fullTitle = String(item.title || '').trim();
              return `
                <div class="glow-card wov-item ${doneOnDay ? 'is-done' : ''} ${isOverdue ? 'is-overdue' : ''}" data-variant="item" data-hover="none">
                  <span class="wov-item-check ${doneOnDay ? 'is-checked' : ''}" aria-hidden="true">${doneOnDay ? '✓' : ''}</span>
                  <div class="wov-item-content">
                    <div class="wov-item-title-line">
                      ${item.timeStart ? `<span class="wov-item-time">${esc(item.timeStart)}</span>` : ''}
                      <span class="wov-item-title">${renderCopyTitle(fullTitle)}</span>
                      ${isOverdue ? '<span class="glow-tag" data-variant="danger" data-size="sm">已逾期</span>' : ''}
                    </div>
                    ${parent ? `<div class="wov-item-meta">${renderParentGoalBadge(parent.title, '', parent.id)}</div>` : ''}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `}
      </section>
    `;
  }).join('');

  return `
    <div class="glow-modal week-overview-modal ${totalCount === 0 ? 'is-compact' : ''}" role="dialog" aria-modal="true" aria-label="整周计划全览">
      <header class="glow-modal-head week-overview-head">
        <div class="week-overview-title-block">
          <div class="week-overview-title-row">
            <h3>整周计划全览</h3>
            <span class="glow-tag" data-variant="warm" data-size="sm">第 ${weekNumber} 周</span>
            <span class="week-overview-range">${curWeekCnRange}</span>
          </div>
          <p class="week-overview-summary">共 ${totalCount} 项安排 · 已完成 ${doneTotal} 项 · 点击任意日期可快速聚焦</p>
        </div>
        <button type="button" class="glow-modal-close" data-close-week-overview aria-label="关闭全览" title="关闭 (Esc)">×</button>
      </header>
      <div class="glow-modal-body week-overview-body">
        <div class="week-overview-grid">
          ${daysHtml}
        </div>
      </div>
    </div>
  `;
}
