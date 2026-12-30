import { applyCssProps, insertSafeHtml, setCssPropImportant, setCssTextSafe, setSafeHtml } from "./safe-dom";
import { bindUniversalDraggable } from '../draggable-modal';
import { day, addDays, getWeekStart } from './date-helpers';
import {
  DC_SPLIT_UNITS,
  dcMonthInfo,
  dcWeekSegments,
  dcWeekdaysDates,
  dcBiweeklyDatesByMonth,
  dcMonthDaysDates,
  dcNormDate,
  validateDecomposePayload,
  type DecomposePayload,
} from './decompose-helpers';
import { parseUnitAmount } from './plan-helpers';

export interface DecomposePortalContext {
  st: any;
  esc: (value: unknown) => string;
  uid: (prefix?: string) => string;
  save: () => void;
  drawKeep: () => void;
  toast: (message: string) => void;
}

const DC_CAL_ICON = `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.6" y="5.2" width="16.8" height="15.6" rx="3.4"/><path d="M8.2 3.2v3.6M15.8 3.2v3.6M3.6 10.2h16.8"/><circle cx="8.6" cy="14.4" r="1.05" fill="currentColor" stroke="none"/><circle cx="12" cy="14.4" r="1.05" fill="currentColor" stroke="none"/></svg>`;

/** 三段步骤（① 这个月 / ② 分几周 / ③ 固定动作）各自的折叠开关图标 */
const DC_STEP_TOGGLE = `<button type="button" class="dc-step-toggle" data-dc-step-toggle aria-expanded="true" aria-label="折叠这一段" title="折叠 / 展开这一段"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>`;

/** 周节点的输入提示：定量目标问“完成多少”，里程碑目标问“交出什么”（由 renderDecomposeModalView 设置） */
let DC_WEEK_PLACEHOLDER = '这一周（或这一天）要做到什么';

function dcWeekRowHtml(esc: (v: unknown) => string, due: string, title = ''): string {
  return `<div class="dc-week-row" data-dc-week>
      <span class="dc-date-field dc-date-field-sm">
        <input type="text" class="glow-input" data-size="sm" data-dc-week-date value="${esc(due)}" inputmode="numeric" autocomplete="off" placeholder="2026-11-02" aria-label="周节点日期">
        <button type="button" class="dc-cal-btn" data-dc-cal aria-label="打开日历">${DC_CAL_ICON}</button>
      </span>
      <input type="text" class="glow-input" data-size="sm" data-dc-week-title value="${esc(title)}" placeholder="${esc(DC_WEEK_PLACEHOLDER)}" aria-label="周节点内容">
      <button type="button" class="dc-week-del" data-dc-delweek aria-label="删除这条">×</button>
    </div>`;
}

function dcSelectHtml(
  esc: (v: unknown) => string,
  name: string,
  value: string,
  options: Array<{ value: string; label: string }>,
  extra = '',
): string {
  const active = options.find((o) => o.value === value) || options[0];
  return `<div class="dc-select ${extra}" data-dc-select>
      <button type="button" class="dc-select-btn" data-dc-select-btn aria-haspopup="listbox">
        <span data-dc-select-label>${esc(active ? active.label : '')}</span>
        <svg class="dc-select-caret" viewBox="0 0 12 12" width="11" height="11" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.6 4.6 6 8l3.4-3.4"/></svg>
      </button>
      <div class="dc-select-menu" data-dc-select-menu hidden role="listbox">
        ${options.map((o) => `<button type="button" class="dc-select-opt ${o.value === value ? 'is-active' : ''}" data-dc-select-value="${esc(o.value)}" role="option">${esc(o.label)}</button>`).join('')}
      </div>
      <input type="hidden" name="${name}" value="${esc(value)}">
    </div>`;
}

/** 拆解弹窗的 HTML。所有内容都在弹窗里可见可改，确认后才落库。 */
export function renderDecomposeModalView(st: any, esc: (v: unknown) => string): string {
  const d = st.decomposeDraft;
  if (!d) return '';
  // 只能拆到「这个年度目标所属的那一年」：2026 的目标不会出现 2027/2028 的月份
  const parentYear = (st.yearPlans || []).find((y: any) => String(y.id) === String(d.yearId));
  const goalYear = Number(parentYear?.year) || Number(String(d.month || '').slice(0, 4)) || new Date().getFullYear();
  const months = Array.from({ length: 12 }, (_, i) => {
    const mm = String(i + 1).padStart(2, '0');
    return { value: `${goalYear}-${mm}`, label: `${goalYear} 年 ${i + 1} 月` };
  });
  let month = String(d.month || st.selectedMonth || day(0).slice(0, 7));
  if (!month.startsWith(`${goalYear}-`)) month = `${goalYear}-${month.slice(5, 7)}`;
  const info = dcMonthInfo(month);
  const due = String(d.due || info.end);

  // 年度标准里如果有「1200 章」「60 张」这种累计量，替用户算出每月该做多少
  const yearUnit = parseUnitAmount(d.target || '');
  const splittable = !!(yearUnit && DC_SPLIT_UNITS.includes(yearUnit.unit) && yearUnit.amount >= 12);
  const monthlySuggest = splittable ? Math.max(1, Math.round((yearUnit!.amount / 12) * 10) / 10) : 0;
  const weeklySuggest = splittable ? Math.max(1, Math.round(monthlySuggest / 4)) : 0;
  DC_WEEK_PLACEHOLDER = splittable
    ? `这一周完成多少（例：${weeklySuggest} ${yearUnit!.unit}）`
    : '这一周交出什么（写结果）';

  // 目标类型标签：让用户一眼看出这套逻辑按哪种方式在算
  const typeLabel = splittable
    ? `定量型 · ${yearUnit!.amount} ${yearUnit!.unit}/年`
    : (yearUnit
        ? `里程碑型 · ${yearUnit!.amount} ${yearUnit!.unit}`
        : (String(d.target || '').trim() ? '里程碑型' : '未设数量'));

  const segs = dcWeekSegments(month);
  const segPreview = segs.slice(0, 3).map((sg) => {
    const a = Number(sg.start.slice(8, 10));
    const b = Number(sg.end.slice(8, 10));
    return a === b ? `${a} 日` : `${a}–${b} 日`;
  }).join('、');

  const isTouchNoDrag = typeof document !== 'undefined'
    && (document.body.classList.contains('sb-phone-mode') || document.body.classList.contains('sb-tablet-mode'));
  return `
        <div class="glow-modal decompose-modal" data-size="lg" role="dialog" aria-modal="true"${isTouchNoDrag ? '' : ' data-draggable-panel'}>
          <header class="glow-modal-head decompose-head"${isTouchNoDrag ? '' : ' data-drag-handle="true" title="按住这里可以拖动"'}>
            <div class="decompose-head-main">
              <span class="decompose-kicker">DECOMPOSE / 拆解前确认${isTouchNoDrag ? '' : ' · 可拖动'}<span class="dc-type-pill">${esc(typeLabel)}</span></span>
              <h3>拆解「${esc(d.yearTitle)}」：月 → 周 → 日</h3>
              <p>① 这个月做什么　② 分成几周　③ 每天/每周的固定动作。确认后才写入。</p>
            </div>
            <button type="button" class="glow-modal-close decompose-close" data-close-decompose aria-label="关闭">×</button>
          </header>
          <form data-form="decompose-year" class="decompose-form" novalidate>
            <div class="glow-modal-body decompose-body">
            <div class="decompose-source">
              <div><span>年度目标</span><b>${esc(d.yearTitle)}</b></div>
              <div><span>领域</span><b>${esc(d.category || '未归类')}</b></div>
              ${d.target ? `<div><span>年度标准</span><b>${esc(d.target)}</b></div>` : ''}
            </div>
            <div class="dc-grid">
            <div class="dc-col dc-col-left">

            <section class="dc-step">
              <h4 class="dc-step-title"><i>1</i>这个月要做到什么<span class="dc-step-tip">存进「月计划」</span>${DC_STEP_TOGGLE}</h4>
              <div class="dc-field">
                <span>拆到哪几个月（可多选：只做一个月就点它，计划下半年就点 7–12 月）</span>
                <div class="dc-month-chips" data-dc-months>
                  ${months.map((m) => `<button type="button" class="gradient-glow-btn dc-month-chip ${m.value === month ? 'is-on' : ''}" data-variant="filter" data-size="sm" data-particle="off" data-dc-month="${m.value}" role="checkbox" aria-checked="${m.value === month}">${Number(m.value.slice(5))}月</button>`).join('')}
                </div>
                <div class="dc-month-tools">
                  <button type="button" class="gradient-glow-btn dc-mini-btn" data-variant="filter" data-size="sm" data-particle="off" data-dc-month-preset="one">只这个月</button>
                  <button type="button" class="gradient-glow-btn dc-mini-btn" data-variant="filter" data-size="sm" data-particle="off" data-dc-month-preset="h2">7–12 月</button>
                  <button type="button" class="gradient-glow-btn dc-mini-btn" data-variant="filter" data-size="sm" data-particle="off" data-dc-month-preset="all">全年 12 个月</button>
                  <span class="dc-month-picked" data-dc-month-picked></span>
                </div>
                <input type="hidden" name="month" value="${month}">
                <em class="dc-hint dc-hint-row">只能拆到 ${goalYear} 年内；要跨年请先建下一年目标。</em>
              </div>
              <label class="decompose-full" data-dc-due-field>
                <span>这个月做到哪一天为止</span>
                <span class="dc-date-field">
                  <input name="due" class="glow-input" type="text" inputmode="numeric" autocomplete="off" value="${esc(due)}" placeholder="2026-11-30">
                  <button type="button" class="dc-cal-btn" data-dc-cal aria-label="打开日历">${DC_CAL_ICON}</button>
                </span>
              </label>
              <label class="decompose-full">
                <span>这个月要达成什么（一句话，会成为月目标标题）</span>
                <input name="title" class="glow-input" value="${esc(d.title)}" placeholder="例：把拍摄角搭起来">
              </label>
              <label class="decompose-full">
                <span>做到什么程度算完成（可空）</span>
                <input name="outcome" class="glow-input" placeholder="例：灯架装好、背景板上墙、能开拍">
              </label>
              <label class="decompose-full">
                <span>每个月要做多少（数量 + 单位；不量化就整个留空）</span>
                <span class="dc-amount-field">
                  <input name="amount" class="glow-input" type="number" min="0" step="1" placeholder="100" aria-label="数量">
                  <input name="unit" class="glow-input" placeholder="章 / 张 / 次" aria-label="单位">
                </span>
              </label>
              ${splittable
                ? `<em class="dc-hint dc-hint-row">年度 ${yearUnit!.amount} ${esc(yearUnit!.unit)} ÷ 12 个月 ≈ <b>${monthlySuggest} ${esc(yearUnit!.unit)}/月</b><button type="button" class="dc-hint-btn" data-dc-fill-amount="${monthlySuggest}" data-dc-fill-unit="${esc(yearUnit!.unit)}">填入这个数</button></em>`
                : (!String(d.target || '').trim() ? `<em class="dc-hint dc-hint-row">年度标准还没写数量。写上「1200 章」「60 张」这类，这里会自动算出每月该做多少</em>` : '')}
            </section>
            </div>

            <div class="dc-col dc-col-right">
            <div class="dc-multi-note" data-dc-multi-note hidden>多个月：月目标各一条，② 的每周内容按周复制到每个月，③ 也各月一条。</div>
            <section class="dc-step">
              <h4 class="dc-step-title"><i>2</i>把这个月分成几周来做<span class="dc-step-tip">存进「周计划」· 可留空</span>${DC_STEP_TOGGLE}</h4>
              <div data-dc-week-single>
                <div class="dc-weeks" data-dc-weeks data-empty-hint="点「按周铺满本月」，把 ${info.mon} 月按周到周日切成 ${segs.length} 段（${segPreview}…），每段填一句。"></div>
                <div class="dc-week-tools">
                  <button type="button" class="gradient-glow-btn dc-mini-btn" data-variant="secondary" data-size="sm" data-particle="off" data-dc-autoweek>按周铺满本月</button>
                  <button type="button" class="gradient-glow-btn dc-mini-btn" data-variant="secondary" data-size="sm" data-particle="off" data-dc-addweek>+ 加一条</button>
                  <span class="dc-week-hint">日期和内容都填了才会创建</span>
                </div>
              </div>
              <div data-dc-multi-week hidden>
                <label class="decompose-full">
                  <span>每个月的每一周要做什么（一句话，会按周复制到上面选中的每个月）</span>
                  <input class="glow-input" data-dc-week-template placeholder="例：读完 25 章">
                </label>
                <em class="dc-hint dc-hint-row">例：选 6 个月＝6 条月目标＋30 条周节点。不想建就留空。</em>
              </div>
            </section>

            <section class="dc-step">
              <h4 class="dc-step-title"><i>3</i>每天 / 每周固定做什么<span class="dc-step-tip">存进「日程」· 可留空</span>${DC_STEP_TOGGLE}</h4>
              <div class="dc-field">
                <span>多久做一次</span>
                ${dcSelectHtml(esc, 'cadence', 'none', [
                  { value: 'none', label: '不设置（以后自己在周计划/日程里加）' },
                  { value: 'daily', label: '每天一条（整月每天都有）' },
                  { value: 'weekly', label: '每周固定几天（可多选星期几）' },
                  { value: 'biweekly', label: '每双周固定（隔周一次，可多选星期几）' },
                  { value: 'monthly', label: '每月固定几天（1~31 号 / 月末任意选）' },
                ])}
              </div>
              <div class="dc-field" data-dc-weekday hidden>
                <span>定在星期几（可多选，所选月份里这些日子各建一条）</span>
                <div class="dc-weekday-chips" data-dc-weekdays>
                  ${[
                    { v: 1, l: '周一' }, { v: 2, l: '周二' }, { v: 3, l: '周三' },
                    { v: 4, l: '周四' }, { v: 5, l: '周五' }, { v: 6, l: '周六' }, { v: 7, l: '周日' },
                  ].map((w) => `<button type="button" class="dc-weekday-chip ${w.v === 1 ? 'is-on' : ''}" data-dc-weekday-chip="${w.v}" role="checkbox" aria-checked="${w.v === 1}">${w.l}</button>`).join('')}
                </div>
                <div class="dc-month-tools">
                  <button type="button" class="gradient-glow-btn dc-mini-btn" data-variant="filter" data-size="sm" data-particle="off" data-dc-weekday-preset="1,3,5">一三五</button>
                  <button type="button" class="gradient-glow-btn dc-mini-btn" data-variant="filter" data-size="sm" data-particle="off" data-dc-weekday-preset="2,4,6">二四六</button>
                  <button type="button" class="gradient-glow-btn dc-mini-btn" data-variant="filter" data-size="sm" data-particle="off" data-dc-weekday-preset="1,2,3,4,5">工作日</button>
                  <button type="button" class="gradient-glow-btn dc-mini-btn" data-variant="filter" data-size="sm" data-particle="off" data-dc-weekday-preset="6,7">周末</button>
                </div>
              </div>
              <div class="dc-field" data-dc-biweekly-phase hidden>
                <span>从哪一周开始隔周</span>
                <div class="dc-phase-chips">
                  <button type="button" class="dc-phase-chip is-on" data-dc-biweekly-offset="0">第 1、3 周起（本轮首周）</button>
                  <button type="button" class="dc-phase-chip" data-dc-biweekly-offset="1">第 2、4 周起（隔一周再开始）</button>
                </div>
                <input type="hidden" name="biweeklyOffset" value="0">
              </div>
              <div class="dc-field" data-dc-monthday hidden>
                <span>定在每月的哪几天（1~31 号 / 月末可任意多选）</span>
                <div class="dc-monthday-chips" data-dc-monthdays>
                  ${Array.from({ length: 31 }, (_, i) => i + 1).map((dNum) => `<button type="button" class="dc-monthday-chip ${dNum === 1 ? 'is-on' : ''}" data-dc-monthday-chip="${dNum}" role="checkbox" aria-checked="${dNum === 1}">${dNum}</button>`).join('')}
                  <button type="button" class="dc-monthday-chip dc-monthday-end" data-dc-monthday-chip="0" role="checkbox" aria-checked="false">月末</button>
                </div>
              </div>
              <label class="decompose-full" data-dc-cadence-title hidden>
                <span>每次具体做什么（写成一句能直接执行的话）</span>
                <input name="cadenceTitle" class="glow-input" placeholder="例：读 4 章 / 慢跑 30 分钟">
              </label>
              <em class="dc-hint dc-hint-row" data-dc-cadence-hint hidden></em>
            </section>
            </div>
            </div>
            </div>

            <div class="glow-modal-foot decompose-foot">
              <div class="dc-error" data-dc-error hidden></div>
              <div class="dc-summary" data-dc-summary></div>
              <div class="decompose-actions">
                <button type="button" class="gradient-glow-btn decompose-cancel" data-variant="secondary" data-size="sm" data-particle="off" data-close-decompose>再想想</button>
                <button type="submit" class="gradient-glow-btn decompose-confirm" data-variant="primary" data-size="sm" data-particle="auto">确认拆解</button>
              </div>
            </div>
          </form>
        </div>`;
}

export function readDecomposeForm(form: HTMLFormElement): DecomposePayload {
  const val = (name: string) => String((form.elements.namedItem(name) as HTMLInputElement)?.value || '').trim();
  const templateEl = form.querySelector('[data-dc-week-template]') as HTMLInputElement | null;
  const months = Array.from(form.querySelectorAll('[data-dc-month].is-on'))
    .map((el) => String(el.getAttribute('data-dc-month') || ''))
    .filter(Boolean)
    .sort();
  const weeks: Array<{ due: string; title: string }> = [];
  form.querySelectorAll('[data-dc-week]').forEach((row: any) => {
    const due = dcNormDate(row.querySelector('[data-dc-week-date]')?.value);
    const title = String(row.querySelector('[data-dc-week-title]')?.value || '').trim();
    if (!due || !title) return;
    weeks.push({ due, title });
  });
  const raw = val('cadence');
  const weekdays = Array.from(form.querySelectorAll('[data-dc-weekday-chip].is-on'))
    .map((el) => Number(el.getAttribute('data-dc-weekday-chip') || 0))
    .filter((n) => n >= 1 && n <= 7)
    .sort((a, b) => a - b);
  const monthDays = Array.from(form.querySelectorAll('[data-dc-monthday-chip].is-on'))
    .map((el) => Number(el.getAttribute('data-dc-monthday-chip') || 0))
    .filter((n) => n >= 0 && n <= 31)
    .sort((a, b) => (a === 0 ? 99 : a) - (b === 0 ? 99 : b));
  const biweeklyOffset: 0 | 1 = val('biweeklyOffset') === '1' ? 1 : 0;
  return {
    months,
    month: months[0] || val('month'),
    title: val('title'),
    due: dcNormDate(val('due')),
    outcome: val('outcome'),
    amount: val('amount'),
    unit: val('unit'),
    weeks,
    weekTemplate: templateEl ? String(templateEl.value || '').trim() : '',
    cadence: raw === 'daily' ? 'daily' : raw === 'weekly' ? 'weekly' : raw === 'biweekly' ? 'biweekly' : raw === 'monthly' ? 'monthly' : 'none',
    weekday: weekdays[0] || 0,
    weekdays,
    biweeklyOffset,
    monthDay: monthDays.length ? monthDays[0] : 1,
    monthDays,
    cadenceTitle: val('cadenceTitle'),
  };
}

/** 落库前先校验：把问题说清楚，不要用 alert，也不要静默丢掉用户填的东西 */
export function validateDecomposeForm(payload: DecomposePayload, monthPlans: any[], form?: HTMLFormElement): string[] {
  const rawWeekRows = form
    ? Array.from(form.querySelectorAll('[data-dc-week]')).map((row: any) => ({
        due: String(row.querySelector('[data-dc-week-date]')?.value || ''),
        title: String(row.querySelector('[data-dc-week-title]')?.value || ''),
      }))
    : undefined;
  return validateDecomposePayload(payload, monthPlans || [], rawWeekRows);
}

/** 确认拆解：月目标（可多个月）+ 周节点 + 重复日程，一次性写进去 */
export function applyDecomposePayload(ctx: DecomposePortalContext, payload: DecomposePayload): void {
  const { st, uid, save, drawKeep, toast } = ctx;
  const d = st.decomposeDraft;
  if (!d) return;
  const months = (payload.months && payload.months.length ? payload.months : [payload.month || d.month]).filter(Boolean);
  const multi = months.length > 1;
  const category = d.category || '核心事业';
  const targetText = [payload.outcome, payload.amount ? `${payload.amount}${payload.unit || ''}` : ''].filter(Boolean).join(' · ');

  st.monthPlans = st.monthPlans || [];
  st.weekPlans = st.weekPlans || [];

  let monthCount = 0;
  let weekCount = 0;
  let cadenceCount = 0;
  let firstId = '';
  const createdMonths: string[] = [];
  const biweeklyWds = payload.weekdays && payload.weekdays.length ? payload.weekdays : (payload.weekday ? [payload.weekday] : [1]);
  const biweeklyMap = payload.cadence === 'biweekly'
    ? dcBiweeklyDatesByMonth(months, biweeklyWds, payload.biweeklyOffset ?? 0)
    : {};

  for (const month of months) {
    const title = multi ? `${payload.title} · ${Number(month.slice(5))} 月` : payload.title;
    const due = multi ? dcMonthInfo(month).end : (payload.due || dcMonthInfo(month).end);
    const monthId = uid('mp');
    const plan: any = { id: monthId, month, title, category, status: '进行中', progress: 0, due, parentYearPlanId: d.yearId };
    if (targetText) plan.target = targetText;
    st.monthPlans.unshift(plan);
    monthCount++;
    createdMonths.push(month);
    if (!firstId) firstId = monthId;

    if (multi) {
      if (payload.weekTemplate) {
        for (const seg of dcWeekSegments(month)) {
          st.weekPlans.unshift({
            id: uid('wp'), title: payload.weekTemplate, due: seg.start, dueEnd: seg.end,
            weekStart: getWeekStart(seg.start), weekEnd: seg.end, month,
            parentMonthPlanId: monthId, parentYearPlanId: d.yearId || '',
            category: '月度拆解', status: '进行中', progress: 0, done: false, source: 'decompose',
          });
          weekCount++;
        }
      }
    } else {
      for (const w of payload.weeks) {
        const start = getWeekStart(w.due);
        st.weekPlans.unshift({
          id: uid('wp'), title: w.title, due: w.due,
          weekStart: start, weekEnd: addDays(start, 6), month: String(w.due).slice(0, 7),
          parentMonthPlanId: monthId, parentYearPlanId: d.yearId || '',
          category: '月度拆解', status: '进行中', progress: 0, done: false, source: 'decompose',
        });
        weekCount++;
      }
    }

    if (payload.cadence !== 'none' && payload.cadenceTitle) {
      const first = `${month}-01`;
      const monthEnd = dcMonthInfo(month).end;
      if (payload.cadence === 'daily') {
        st.weekPlans.unshift({
          id: uid('wp'), title: payload.cadenceTitle, due: first, dueEnd: monthEnd, repeat: 'daily',
          weekStart: getWeekStart(first), weekEnd: addDays(getWeekStart(first), 6), month,
          parentMonthPlanId: monthId, parentYearPlanId: d.yearId || '',
          category: '月度拆解', status: '进行中', progress: 0, done: false, source: 'decompose',
        });
        cadenceCount = 1;
      } else if (payload.cadence === 'weekly') {
        const wds = payload.weekdays && payload.weekdays.length ? payload.weekdays : (payload.weekday ? [payload.weekday] : [1]);
        for (const date of dcWeekdaysDates(month, wds)) {
          st.weekPlans.unshift({
            id: uid('wp'), title: payload.cadenceTitle, due: date,
            weekStart: getWeekStart(date), weekEnd: addDays(getWeekStart(date), 6), month,
            parentMonthPlanId: monthId, parentYearPlanId: d.yearId || '',
            category: '月度拆解', status: '进行中', progress: 0, done: false, source: 'decompose',
          });
          cadenceCount++;
        }
      } else if (payload.cadence === 'biweekly') {
        for (const date of (biweeklyMap[month] || [])) {
          st.weekPlans.unshift({
            id: uid('wp'), title: payload.cadenceTitle, due: date,
            weekStart: getWeekStart(date), weekEnd: addDays(getWeekStart(date), 6), month,
            parentMonthPlanId: monthId, parentYearPlanId: d.yearId || '',
            category: '月度拆解', status: '进行中', progress: 0, done: false, source: 'decompose',
          });
          cadenceCount++;
        }
      } else if (payload.cadence === 'monthly') {
        const mds = payload.monthDays && payload.monthDays.length ? payload.monthDays : [payload.monthDay ?? 1];
        for (const date of dcMonthDaysDates(month, mds)) {
          st.weekPlans.unshift({
            id: uid('wp'), title: payload.cadenceTitle, due: date,
            weekStart: getWeekStart(date), weekEnd: addDays(getWeekStart(date), 6), month,
            parentMonthPlanId: monthId, parentYearPlanId: d.yearId || '',
            category: '月度拆解', status: '进行中', progress: 0, done: false, source: 'decompose',
          });
          cadenceCount++;
        }
      }
    }
  }

  st.selectedMonth = months[0];
  st.plansTab = 'month';
  st.selectedMonthGoalId = firstId;
  st.decomposeDraft = null;
  save();
  drawKeep();

  if (multi) {
    const extra = [];
    if (weekCount) extra.push(`${weekCount} 条周节点`);
    if (cadenceCount) {
      extra.push(
        payload.cadence === 'daily'
          ? `${monthCount} 条每日日程`
          : payload.cadence === 'biweekly'
            ? `${cadenceCount} 条双周日程`
            : payload.cadence === 'monthly'
              ? `${cadenceCount} 条每月日程`
              : `${cadenceCount} 条每周日程`
      );
    }
    toast(`已批量拆到 ${createdMonths.map((m: string) => Number(m.slice(5))).join('、')} 月：${monthCount} 条月目标${extra.length ? ' + ' + extra.join(' + ') : ''} ✨`);
    return;
  }
  const parts = [`1 条月目标`];
  if (weekCount) parts.push(`${weekCount} 条周节点`);
  if (cadenceCount) parts.push(payload.cadence === 'daily' ? '1 条每日重复日程' : `${cadenceCount} 条每周日程`);
  toast(`已拆解到 ${Number(months[0].slice(5))} 月：「${payload.title}」· ${parts.join(' + ')} ✨`);
}

/** 把弹窗挂到 body 上：工作台根节点有 transform/overflow，fixed 会被裁掉 */
export function syncDecomposePortalView(ctx: DecomposePortalContext): void {
  const { st, esc, save, drawKeep, toast } = ctx;
  const existing = document.getElementById('riyue-decompose-portal');
  if (!st.decomposeDraft) {
    if (existing) {
      (existing as any)._cleanupEsc?.();
      (existing as any)._cleanupCenter?.();
      existing.remove();
    }
    return;
  }
  // 已经开着就不要重建：工作台可能随时重绘，重建会把用户正在输入的内容冲掉
  if (existing) return;

  let onEscHandler: ((e: KeyboardEvent) => void) | null = null;
  const cleanupEsc = () => {
    if (onEscHandler) {
      document.removeEventListener('keydown', onEscHandler, true);
      onEscHandler = null;
    }
  };

  const close = () => {
    cleanupEsc();
    try { (document.getElementById('riyue-decompose-portal') as any)?._cleanupCenter?.(); } catch (_) {}
    // 关闭时若焦点还在弹窗内，元素被移除不会触发 focusout，
    // 这里主动收掉键盘让位状态，避免整页留着「键盘还开着」的缩高和变量
    try {
      const h = document.getElementById('riyue-decompose-portal');
      if (h && document.activeElement && h.contains(document.activeElement)) {
        document.body.classList.remove('sb-kb-open');
        document.documentElement.style.removeProperty('--sb-kb-height');
      }
    } catch (_) {}
    st.decomposeDraft = null;
    save();
    drawKeep();
  };

  const isPhoneMode = document.body.classList.contains('sb-phone-mode');
  // 打开拆解弹窗瞬间不可能有弹窗内输入框已聚焦：先清掉可能残留的 sb-kb-open，
  // 彻底杜绝首次打开误套键盘缩高样式（表现为第一次矮/置顶、第二次才居中完整）
  document.body.classList.remove('sb-kb-open');
  document.documentElement.style.removeProperty('--sb-kb-height');
  const activeSkin = document.querySelector('.istarry-v5-root')?.getAttribute('data-skin') || 'pixel';
  const holder = document.createElement('div');
  holder.id = 'riyue-decompose-portal';
  holder.className = 'decompose-portal istarry-v5-root';
  holder.dataset.skin = activeSkin;
  holder.dataset.layout = 'pixel';
  setSafeHtml(holder, renderDecomposeModalView(st, esc));
  setCssTextSafe(holder, [
    'position:fixed', 'top:0', 'left:0', 'right:0', 'bottom:0',
    'z-index:2147483600', 'display:flex',
    // 关键：holder 带着 .istarry-v5-root，而那个类自身是 flex-direction:column。
    // 不写死 row，「justify-content:center」就变成纵向居中，横向只剩 align-items:flex-start
    // —— 弹窗永远贴在内容区最左边（之前用 translateX 硬挪，也盖不住这个）。
    'flex-direction:row', 'align-items:flex-start', 'justify-content:center',
    'box-sizing:border-box',
    isPhoneMode ? 'padding:calc(env(safe-area-inset-top, 0px) + 48px) 10px calc(env(safe-area-inset-bottom, 0px) + 72px)' : 'padding:clamp(56px,9vh,110px) 16px 16px',
    'background:transparent',
  ].join(';'));
  // .istarry-v5-root 自带 overflow-y:auto !important，inline 的 overflow:hidden 压不住它：
  // 内容超出时 holder 会长出 15px 竖向滚动条，弹窗就被这 15px 挤得偏左（一直差那 7~8px 的原因）。
  setCssPropImportant(holder, 'overflow', 'hidden', 'important');
  setCssPropImportant(holder, 'overflow-y', 'hidden', 'important');
  setCssPropImportant(holder, 'overflow-x', 'hidden', 'important');
  setCssPropImportant(holder, 'flex-direction', 'row', 'important');
  const panel = holder.querySelector('.decompose-modal') as HTMLElement | null;

  /* ---------------- 水平居中与首帧高度锁定 ----------------
     桌面端：按内容区实测值写左右内边距，避开左侧导航栏；
     手机/平板端：与编辑待办/年度目标等弹窗统一「全视口正居中」，不再偏向右侧。
     同时在触屏端直接写入明确像素高度，彻底杜绝 WKWebView 首次打开时 dvh/flex 高度塌陷（第二次才展开）的怪象。 */
  const isTabletMode = document.body.classList.contains('sb-tablet-mode');
  const isTouchMode = isPhoneMode || isTabletMode;
  const applyTouchModalHeight = () => {
    if (!panel || !isTouchMode) return;
    if (document.body.classList.contains('sb-kb-open')) return;
    const vh = window.innerHeight || document.documentElement.clientHeight || 800;
    const targetH = isPhoneMode
      ? Math.max(360, Math.min(Math.round(vh * 0.78), vh - 96))
      : Math.max(360, Math.min(Math.round(vh * 0.72), 580));
    panel.style.setProperty('height', `${targetH}px`, 'important');
    panel.style.setProperty('max-height', `${targetH}px`, 'important');
  };
  const centerInContentBox = () => {
    try {
      applyTouchModalHeight();
      if (isTouchMode) {
        const padX = isPhoneMode ? 12 : 16;
        holder.style.setProperty('padding-left', `${padX}px`, 'important');
        holder.style.setProperty('padding-right', `${padX}px`, 'important');
        return;
      }
      const content = document.querySelector<HTMLElement>('.istarry-v5-root .pixel-inner-container')
        || document.querySelector<HTMLElement>('.pixel-inner-container');
      const vw = document.documentElement.clientWidth || window.innerWidth;
      if (!content || !vw) return;
      const r = content.getBoundingClientRect();
      if (r.width < 160 || r.width > vw + 2) return;
      holder.style.setProperty('padding-left', `${Math.max(8, Math.round(r.left) + 14)}px`, 'important');
      holder.style.setProperty('padding-right', `${Math.max(8, Math.round(vw - r.right) + 14)}px`, 'important');
    } catch (_) {}
  };

  if (panel) {
    setCssTextSafe(panel, [
      'width:100%',
      isPhoneMode ? 'max-width:100%' : 'max-width:820px',
      isTouchMode ? '' : 'height:auto',
      isPhoneMode ? 'max-height:min(86dvh, 100%)' : 'max-height:min(85vh, 760px)',
      'min-height:0',
      'margin:0', 'display:flex', 'flex-direction:column',
      'overflow:hidden', 'box-sizing:border-box', 'flex:0 1 auto',
    ].filter(Boolean).join(';'));
    setCssPropImportant(panel, 'margin-left', 'auto', 'important');
    setCssPropImportant(panel, 'margin-right', 'auto', 'important');
    applyTouchModalHeight();
  }
  // 挂载前同步完成居中与高度计算，确保首帧绘制就在最终位置，杜绝挂载后再跳一下
  centerInContentBox();
  document.body.appendChild(holder);

  /* ---------------- 软键盘让位 ----------------
     这个弹窗是直接挂到 document.body 上的，不是工作台根容器的子节点，
     所以 root 上那套 focusin 键盘检测（body.sb-kb-open / --sb-kb-height）收不到它的焦点事件。
     结果就是：键盘弹起来时「弹窗给键盘让位」的 CSS 永远不生效，输入框被键盘挡住。
     这里自己挂一份检测：把键盘高度写进变量、给 body 加状态类，并把光标滚到可视区。 */
  const isFieldEl = (el: Element | null): boolean => {
    if (!el) return false;
    const n = el as HTMLElement;
    return n.tagName === 'TEXTAREA' || n.tagName === 'INPUT' || n.isContentEditable === true;
  };
  let activeFieldEl: HTMLElement | null = null;
  const measureKb = () => {
    try {
      const vv = window.visualViewport;
      const baseH = Math.max(window.innerHeight, document.documentElement.clientHeight || 0);
      let h = vv ? Math.max(0, window.innerHeight - vv.height - (vv.offsetTop || 0)) : 0;
      const isTablet = document.body.classList.contains('sb-tablet-mode');
      const isPhone = document.body.classList.contains('sb-phone-mode');
      // iOS / iPad WebView 上 visualViewport 有时不缩小，拿不到真实高度时按屏高比例兜底
      if (h < 20 && isTablet) {
        h = Math.min(Math.round(baseH * 0.5), 400);
      } else if (h < 20 && isPhone) {
        h = Math.min(Math.round(baseH * 0.45), 350);
      }
      if (h > 0) document.documentElement.style.setProperty('--sb-kb-height', `${Math.round(h)}px`);
      const visibleH = vv && vv.height > 0 && window.innerHeight - vv.height > 20
        ? Math.max(220, vv.height)
        : Math.max(220, baseH - h);
      holder.style.setProperty('--sb-decompose-visible-h', `${Math.round(visibleH)}px`);
      if (panel && isTouchMode && document.body.classList.contains('sb-kb-open')) {
        const kbPanelH = Math.max(220, Math.round(visibleH - (isPhoneMode ? 36 : 44)));
        panel.style.setProperty('height', `${kbPanelH}px`, 'important');
        panel.style.setProperty('max-height', `${kbPanelH}px`, 'important');
      }
    } catch (_) {}
  };
  const revealField = (el: HTMLElement) => {
    try {
      const bodyEl = holder.querySelector<HTMLElement>('.decompose-body');
      if (bodyEl && bodyEl.contains(el)) {
        const br = bodyEl.getBoundingClientRect();
        const er = el.getBoundingClientRect();
        // 把当前输入框滚到 .decompose-body 可视区中上部，避免贴底被键盘边缘或底栏遮住
        if (er.bottom > br.bottom - 18 || er.top < br.top + 12) {
          const targetTop = bodyEl.scrollTop + (er.top - br.top) - Math.max(24, (br.height - er.height) * 0.38);
          bodyEl.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
        }
        return;
      }
      const vv = window.visualViewport;
      const visibleBottom = vv ? vv.height : window.innerHeight;
      const r = el.getBoundingClientRect();
      if (r.bottom > visibleBottom - 16 || r.top < 8) {
        el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
    } catch (_) {}
  };
  const onVvResize = () => {
    if (!document.body.classList.contains('sb-kb-open')) return;
    measureKb();
    if (activeFieldEl && holder.contains(activeFieldEl)) {
      revealField(activeFieldEl);
    }
  };
  window.visualViewport?.addEventListener?.('resize', onVvResize);
  let kbTimers: number[] = [];
  holder.addEventListener('focusin', (ev: any) => {
    const el = ev.target as HTMLElement;
    if (!isFieldEl(el)) return;
    activeFieldEl = el;
    document.body.classList.add('sb-kb-open');
    measureKb();
    kbTimers.forEach((t) => window.clearTimeout(t));
    // 键盘是异步升起的，分几次量高度再纠正一次滚动位置
    kbTimers = [100, 280, 520].map((d) => window.setTimeout(() => {
      measureKb();
      revealField(el);
    }, d));
  });
  holder.addEventListener('focusout', () => {
    window.setTimeout(() => {
      // 焦点还在弹窗里（比如点下拉、点日历）就保留让位状态，避免高度来回抖
      if (holder.contains(document.activeElement)) return;
      activeFieldEl = null;
      document.body.classList.remove('sb-kb-open');
      document.documentElement.style.removeProperty('--sb-kb-height');
      holder.style.removeProperty('--sb-decompose-visible-h');
      applyTouchModalHeight();
    }, 140);
  });

  let centerRafId: number | null = null;
  const scheduleCenter = () => {
    if (centerRafId !== null) return;
    centerRafId = window.requestAnimationFrame(() => {
      centerRafId = null;
      centerInContentBox();
    });
  };
  window.addEventListener('resize', scheduleCenter);
  window.addEventListener('orientationchange', scheduleCenter);
  (holder as any)._cleanupCenter = () => {
    kbTimers.forEach((t) => window.clearTimeout(t));
    kbTimers = [];
    if (centerRafId !== null) {
      window.cancelAnimationFrame(centerRafId);
      centerRafId = null;
    }
    activeFieldEl = null;
    window.visualViewport?.removeEventListener?.('resize', onVvResize);
    window.removeEventListener('resize', scheduleCenter);
    window.removeEventListener('orientationchange', scheduleCenter);
    document.body.classList.remove('sb-kb-open');
    document.documentElement.style.removeProperty('--sb-kb-height');
    holder.style.removeProperty('--sb-decompose-visible-h');
  };
  if (!isPhoneMode) {
    bindUniversalDraggable(holder, {
      threshold: 4,
      boundsPadding: 12,
      handleSelector: '.decompose-head, [data-drag-handle]',
      onDragStart: () => { closeCal(); closeSel(); },
    });
  }

  const form = holder.querySelector('form') as HTMLFormElement | null;
  const weeksBox = holder.querySelector('[data-dc-weeks]') as HTMLElement | null;
  const summary = holder.querySelector('[data-dc-summary]') as HTMLElement | null;
  const errorBox = holder.querySelector('[data-dc-error]') as HTMLElement | null;

  /* ---------------- 自绘日历（不用系统原生日期弹窗） ---------------- */
  let calEl: HTMLElement | null = null;
  let calInput: HTMLInputElement | null = null;
  let calAnchor: HTMLElement | null = null;
  let calCursor = '';

  /* ---------------- 自绘下拉（替换原生 select） ---------------- */
  let selMenu: HTMLElement | null = null;
  let selWrap: HTMLElement | null = null;
  let selBtn: HTMLElement | null = null;

  const closeSel = () => {
    if (selMenu) {
      selMenu.hidden = true;
      // 还回原来的下拉容器，保持表单结构不变
      if (selWrap && selMenu.parentElement !== selWrap) selWrap.appendChild(selMenu);
    }
    selBtn?.classList.remove('is-open');
    selMenu = null;
    selWrap = null;
    selBtn = null;
  };

  const openSel = (btn: HTMLElement) => {
    closeCal();
    closeSel();
    const wrap = btn.closest('[data-dc-select]') as HTMLElement | null;
    const menu = wrap?.querySelector('[data-dc-select-menu]') as HTMLElement | null;
    if (!wrap || !menu) return;
    // 弹窗被拖动后会带 transform，fixed 子元素会以弹窗为定位基准并被 overflow 裁掉，
    // 导致下拉“点了没反应”。把菜单挂到无 transform 的 holder 上再按视口定位。
    holder.appendChild(menu);
    menu.hidden = false;
    applyCssProps(menu, { "position": 'fixed' });
    applyCssProps(menu, { "z-index": '2147483650' });
    const r = btn.getBoundingClientRect();
    const h = menu.offsetHeight || 240;
    const w = Math.max(r.width, menu.offsetWidth || 0);
    let top = r.bottom + 4;
    if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 4);
    let left = Math.min(r.left, window.innerWidth - w - 8);
    left = Math.max(8, left);
    menu.style.left = `${Math.round(left)}px`;
    menu.style.top = `${Math.round(top)}px`;
    menu.style.minWidth = `${Math.round(r.width)}px`;
    selMenu = menu;
    selWrap = wrap;
    selBtn = btn;
    btn.classList.add('is-open');
  };

  const commitSel = (opt: HTMLElement) => {
    const val = opt.getAttribute('data-dc-select-value') || '';
    const text = (opt.textContent || '').trim();
    if (selWrap) {
      const hidden = selWrap.querySelector('input[type="hidden"]') as HTMLInputElement | null;
      const labelEl = selWrap.querySelector('[data-dc-select-label]');
      if (hidden) hidden.value = val;
      if (labelEl) labelEl.textContent = text;
      selMenu?.querySelectorAll<HTMLElement>('[data-dc-select-value]').forEach((o) => {
        o.classList.toggle('is-active', o.getAttribute('data-dc-select-value') === val);
      });
      if (hidden) hidden.dispatchEvent(new Event('change', { bubbles: true }));
    }
    closeSel();
  };

  const closeCal = () => {
    calEl?.remove();
    calEl = null;
    calInput = null;
    calAnchor = null;
  };

  const placeCal = () => {
    if (!calEl || !calAnchor) return;
    const r = calAnchor.getBoundingClientRect();
    const w = calEl.offsetWidth || 248;
    const h = calEl.offsetHeight || 330;
    let left = r.right - w;
    left = Math.max(8, Math.min(left, window.innerWidth - w - 8));
    let top = r.bottom + 6;
    if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 6);
    calEl.style.left = `${Math.round(left)}px`;
    calEl.style.top = `${Math.round(top)}px`;
  };

  const paintCal = () => {
    if (!calEl) return;
    const [yy, mm] = calCursor.split('-').map(Number);
    const daysInMonth = new Date(yy, mm, 0).getDate();
    const lead = (new Date(yy, mm - 1, 1).getDay() + 6) % 7;
    const sel = calInput?.value || '';
    const today = day(0);
    let cells = '';
    for (let i = 0; i < lead; i++) cells += '<span class="dc-cal-blank"></span>';
    for (let d = 1; d <= daysInMonth; d++) {
      const val = `${calCursor}-${String(d).padStart(2, '0')}`;
      const cls = ['dc-cal-day'];
      if (val === sel) cls.push('is-selected');
      else if (val === today) cls.push('is-today');
      cells += `<button type="button" class="${cls.join(' ')}" data-dc-cal-day="${val}">${d}</button>`;
    }
    setSafeHtml(calEl, `<div class="dc-cal-head">
        <button type="button" class="gradient-glow-btn dc-cal-nav" data-variant="secondary" data-size="sm" data-particle="off" data-dc-cal-move="-1" aria-label="上个月">‹</button>
        <b>${yy} 年 ${mm} 月</b>
        <button type="button" class="gradient-glow-btn dc-cal-nav" data-variant="secondary" data-size="sm" data-particle="off" data-dc-cal-move="1" aria-label="下个月">›</button>
      </div>
      <div class="dc-cal-week">${['一', '二', '三', '四', '五', '六', '日'].map((w) => `<span>${w}</span>`).join('')}</div>
      <div class="dc-cal-grid">${cells}</div>
      <div class="dc-cal-foot">
        <button type="button" class="gradient-glow-btn dc-cal-quick" data-variant="secondary" data-size="sm" data-particle="off" data-dc-cal-today>今天</button>
        <button type="button" class="gradient-glow-btn dc-cal-quick" data-variant="ghost" data-size="sm" data-particle="off" data-dc-cal-clear>清空</button>
      </div>`);
    placeCal();
  };

  const openCal = (input: HTMLInputElement, btn: HTMLElement) => {
    closeCal();
    closeSel();
    calInput = input;
    calAnchor = btn;
    const raw = String(input.value || '').trim();
    const fromMonth = String((form?.elements.namedItem('month') as HTMLInputElement)?.value || st.selectedMonth || day(0).slice(0, 7));
    calCursor = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw.slice(0, 7) : fromMonth;
    const el = document.createElement('div');
    el.className = 'glow-card dc-calendar';
    el.setAttribute('data-variant', 'section');
    el.setAttribute('data-dc-calendar', '');
    setCssTextSafe(el, 'position:fixed;z-index:2147483650;left:0;top:0;');
    holder.appendChild(el);
    calEl = el;
    paintCal();
  };

  const commitCalDate = (val: string) => {
    const input = calInput;
    if (!input) return;
    input.value = val;
    closeCal();
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  };

  const clampDates = () => {
    const month = String((form?.elements.namedItem('month') as HTMLInputElement)?.value || st.selectedMonth || '');
    if (!/^\d{4}-\d{2}$/.test(month)) return;
    const info = dcMonthInfo(month);
    holder.querySelectorAll<HTMLInputElement>('[data-dc-week-date]').forEach((el) => {
      const dayNum = Math.min(info.last, Math.max(1, Number(String(el.value || '').slice(8, 10)) || 1));
      if (el.value && !/^\d{4}-\d{2}-\d{2}$/.test(el.value)) el.value = `${month}-${String(dayNum).padStart(2, '0')}`;
    });
  };

  const refreshSummary = () => {
    if (!form || !summary) return;
    const payload = readDecomposeForm(form);
    const chosen = payload.months && payload.months.length ? payload.months : [payload.month];
    const wds = payload.weekdays && payload.weekdays.length ? payload.weekdays : (payload.weekday ? [payload.weekday] : []);
    const mds = payload.monthDays || [];
    if (chosen.length > 1) {
      const bits = [`${chosen.length} 条月目标（${chosen.map((m: string) => Number(m.slice(5))).join('、')} 月）`];
      if (payload.weekTemplate) bits.push('每月每周 1 条周节点');
      if (payload.cadence === 'daily' && payload.cadenceTitle) bits.push('每月 1 条每日日程');
      if (payload.cadence === 'weekly' && payload.cadenceTitle && wds.length) {
        const totalWeekly = chosen.reduce((acc, m) => acc + dcWeekdaysDates(m, wds).length, 0);
        bits.push(`共 ${totalWeekly} 条每周日程`);
      }
      if (payload.cadence === 'biweekly' && payload.cadenceTitle && wds.length) {
        const map = dcBiweeklyDatesByMonth(chosen, wds, payload.biweeklyOffset ?? 0);
        const totalBi = chosen.reduce((acc, m) => acc + (map[m]?.length || 0), 0);
        bits.push(`共 ${totalBi} 条双周日程`);
      }
      if (payload.cadence === 'monthly' && payload.cadenceTitle && mds.length) {
        const totalMonthly = chosen.reduce((acc, m) => acc + dcMonthDaysDates(m, mds).length, 0);
        bits.push(`共 ${totalMonthly} 条每月日程`);
      }
      setSafeHtml(summary, `<span>将创建</span><b>${esc(bits.join(' ＋ '))}</b>`);
      if (errorBox) { errorBox.hidden = true; errorBox.replaceChildren(); }
      return;
    }
    const filledRows = Array.from(holder.querySelectorAll('[data-dc-week]')).filter((row: any) => {
      const due = dcNormDate(row.querySelector('[data-dc-week-date]')?.value);
      const title = String(row.querySelector('[data-dc-week-title]')?.value || '').trim();
      return due && title;
    }).length;
    const info = dcMonthInfo(payload.month || day(0).slice(0, 7));
    const bits = [`${info.year} 年 ${info.mon} 月 · 1 条月目标`];
    if (filledRows) bits.push(`${filledRows} 条周节点`);
    if (payload.cadence === 'daily' && payload.cadenceTitle) bits.push('1 条每日重复日程');
    if (payload.cadence === 'weekly' && payload.cadenceTitle && wds.length) {
      bits.push(`${dcWeekdaysDates(payload.month, wds).length} 条每周日程`);
    }
    if (payload.cadence === 'biweekly' && payload.cadenceTitle && wds.length) {
      const map = dcBiweeklyDatesByMonth([payload.month], wds, payload.biweeklyOffset ?? 0);
      bits.push(`${map[payload.month]?.length || 0} 条双周日程`);
    }
    if (payload.cadence === 'monthly' && payload.cadenceTitle && mds.length) {
      bits.push(`${dcMonthDaysDates(payload.month, mds).length} 条每月日程`);
    }
    const rowCount = holder.querySelectorAll('[data-dc-week]').length;
    const note = (!rowCount && payload.cadence === 'none')
      ? '<i class="dc-summary-note">②③ 留空也 OK，只建这 1 条月目标，之后随时能再补</i>'
      : '';
    setSafeHtml(summary, `<span>将创建</span><b>${esc(bits.join(' ＋ '))}</b>${note}`);
    if (errorBox) { errorBox.hidden = true; errorBox.replaceChildren(); }
  };

  const selectedMonths = () => Array.from(holder.querySelectorAll('[data-dc-month].is-on'))
    .map((el) => String(el.getAttribute('data-dc-month') || ''))
    .filter(Boolean)
    .sort();

  const syncMonthState = () => {
    const list = selectedMonths();
    const multi = list.length > 1;
    const hidden = form?.elements.namedItem('month') as HTMLInputElement | null;
    if (hidden && list[0] && hidden.value !== list[0]) {
      hidden.value = list[0];
      hidden.dispatchEvent(new Event('change', { bubbles: true }));
    }
    holder.querySelectorAll('[data-dc-month]').forEach((el: any) => {
      el.setAttribute('aria-checked', el.classList.contains('is-on') ? 'true' : 'false');
    });
    const pickedEl = holder.querySelector('[data-dc-month-picked]') as HTMLElement | null;
    if (pickedEl) {
      pickedEl.textContent = list.length
        ? `已选 ${list.length} 个月：${list.map((m: string) => Number(m.slice(5))).join('、')} 月`
        : '还没选月份';
    }
    const multiNote = holder.querySelector('[data-dc-multi-note]') as HTMLElement | null;
    if (multiNote) multiNote.hidden = !multi;
    const dueField = holder.querySelector('[data-dc-due-field]') as HTMLElement | null;
    if (dueField) dueField.hidden = multi;
    const singleBox = holder.querySelector('[data-dc-week-single]') as HTMLElement | null;
    const multiBox = holder.querySelector('[data-dc-multi-week]') as HTMLElement | null;
    if (singleBox) singleBox.hidden = multi;
    if (multiBox) multiBox.hidden = !multi;
    refreshSummary();
  };

  const syncCadenceFields = () => {
    const mode = String((form?.elements.namedItem('cadence') as HTMLInputElement)?.value || 'none');
    const weekdayLabel = holder.querySelector('[data-dc-weekday]') as HTMLElement | null;
    const phaseLabel = holder.querySelector('[data-dc-biweekly-phase]') as HTMLElement | null;
    const monthDayLabel = holder.querySelector('[data-dc-monthday]') as HTMLElement | null;
    const titleLabel = holder.querySelector('[data-dc-cadence-title]') as HTMLElement | null;
    const hintEl = holder.querySelector('[data-dc-cadence-hint]') as HTMLElement | null;
    const chosen = selectedMonths();
    const month = chosen[0] || String((form?.elements.namedItem('month') as HTMLInputElement)?.value || day(0).slice(0, 7));
    const info = dcMonthInfo(month);
    const wds = Array.from(holder.querySelectorAll('[data-dc-weekday-chip].is-on'))
      .map((el) => Number(el.getAttribute('data-dc-weekday-chip') || 0))
      .filter((n) => n >= 1 && n <= 7)
      .sort((a, b) => a - b);
    const wdNames = ['', '周一', '周二', '周三', '周四', '周五', '周六', '周日'];
    const mds = Array.from(holder.querySelectorAll('[data-dc-monthday-chip].is-on'))
      .map((el) => Number(el.getAttribute('data-dc-monthday-chip') || 0))
      .filter((n) => n >= 0 && n <= 31)
      .sort((a, b) => (a === 0 ? 99 : a) - (b === 0 ? 99 : b));
    const offset: 0 | 1 = String((form?.elements.namedItem('biweeklyOffset') as HTMLInputElement)?.value || '0') === '1' ? 1 : 0;

    if (weekdayLabel) weekdayLabel.hidden = mode !== 'weekly' && mode !== 'biweekly';
    if (phaseLabel) phaseLabel.hidden = mode !== 'biweekly';
    if (monthDayLabel) monthDayLabel.hidden = mode !== 'monthly';
    if (titleLabel) titleLabel.hidden = mode === 'none';
    if (hintEl) {
      if (mode === 'none') {
        hintEl.hidden = true;
        hintEl.textContent = '';
      } else if (mode === 'daily') {
        hintEl.hidden = false;
        hintEl.textContent = chosen.length > 1
          ? `会在所选 ${chosen.length} 个月各建 1 条「每天」的日程，每天一格，勾哪天算哪天。`
          : `会在 ${info.mon} 月建 1 条「每天」的日程：${info.mon} 月 ${info.last} 天每天一格，勾哪天算哪天。`;
      } else if (mode === 'weekly') {
        hintEl.hidden = false;
        if (!wds.length) {
          hintEl.textContent = '请至少点选一个星期几（可多选，比如「一三五」）。';
        } else {
          const labelList = wds.map((w) => wdNames[w]).join('、');
          const n = chosen.reduce((acc, m) => acc + dcWeekdaysDates(m, wds).length, 0);
          hintEl.textContent = chosen.length > 1
            ? `已选 ${chosen.length} 个月里的${labelList}，共会建 ${n} 条日程。`
            : `${info.mon} 月里有 ${n} 天是${labelList}，会建 ${n} 条日程。`;
        }
      } else if (mode === 'biweekly') {
        hintEl.hidden = false;
        if (!wds.length) {
          hintEl.textContent = '请至少点选一个星期几，会按隔周生成日程。';
        } else {
          const labelList = wds.map((w) => wdNames[w]).join('、');
          const map = dcBiweeklyDatesByMonth(chosen.length ? chosen : [month], wds, offset);
          const n = (chosen.length ? chosen : [month]).reduce((acc, m) => acc + (map[m]?.length || 0), 0);
          hintEl.textContent = `按隔周（每 14 天）的${labelList}生成，共会建 ${n} 条日程。`;
        }
      } else {
        hintEl.hidden = false;
        if (!mds.length) {
          hintEl.textContent = '请至少点选一个每月的日期（1~31 号或月末）。';
        } else {
          const dayLabels = mds.map((dNum) => (dNum === 0 ? '月末' : `${dNum}号`)).join('、');
          const n = (chosen.length ? chosen : [month]).reduce((acc, m) => acc + dcMonthDaysDates(m, mds).length, 0);
          hintEl.textContent = (chosen.length > 1)
            ? `将在所选 ${chosen.length} 个月的每月 ${dayLabels} 建日程，共 ${n} 条。`
            : `将在 ${info.mon} 月的 ${dayLabels} 建 ${n} 条日程。`;
        }
      }
    }
  };

  /* 记录「这次按下是不是落在弹窗里」。
     平板上的故障：点输入框 → 键盘升起 → 弹窗给键盘让位（高度骤减，底边向上跳了一屏的 1/3）
     → 手指抬起时那一点已经不在弹窗上，浏览器把这次点击派发给了遮罩 → 表现为「点输入框就关窗」。
     判据：按下时在弹窗里、抬起时在遮罩上、间隔极短 ⇒ 同一次点击，不算点空白。 */
  let pressedInsideAt = 0;
  holder.addEventListener('pointerdown', (ev: any) => {
    const t = ev.target as HTMLElement | null;
    const inside = !!t && typeof t.closest === 'function' && (
      !!t.closest('.decompose-modal') || !!t.closest('[data-dc-select-menu]') || !!t.closest('.dc-calendar')
    );
    pressedInsideAt = inside ? performance.now() : 0;
  }, true);
  holder.addEventListener('mousedown', () => { /* iOS 走 pointerdown，这里只是占位以防旧版 WebView 只发 mousedown */ }, true);

  holder.addEventListener('click', (e: any) => {
    const t = e.target as HTMLElement;
    // 单击空白处（遮罩层）关闭。
    // 注意：下拉菜单和日历浮层是 openSel/openCal 时被挪到 holder 上的（为了避开 transform 定位），
    // 它们在 DOM 上已经不在 .decompose-modal 里了 —— 早期这里只判断 .decompose-modal，
    // 于是点「每天 / 每周固定」这类下拉选项时会被当成点了空白，直接把弹窗关掉。
    const insideModal = !!t.closest('.decompose-modal')
      || !!t.closest('[data-dc-select-menu]')
      || !!t.closest('[data-dc-select]')
      || !!t.closest('.dc-calendar')
      || !!t.closest('[data-dc-calendar]');
    if (!insideModal) {
      // 键盘升起导致弹窗位移后的「幽灵点击」：按下在弹窗内、抬起落到遮罩上 —— 不关。
      // 程序派发的合成点击（isTrusted === false，来自 v5-app 的空白按下兜底）照常关闭。
      if (e.isTrusted && pressedInsideAt && performance.now() - pressedInsideAt < 1200) {
        pressedInsideAt = 0;
        return;
      }
      close();
      return;
    }
    pressedInsideAt = 0;
    // 三段步骤各自的折叠开关
    const stepToggle = t.closest('[data-dc-step-toggle]');
    if (stepToggle) {
      const step = stepToggle.closest('.dc-step');
      if (step) {
        const collapsed = step.classList.toggle('is-collapsed');
        stepToggle.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
        stepToggle.setAttribute('aria-label', collapsed ? '展开这一段' : '折叠这一段');
      }
      return;
    }
    if (t.closest('[data-dc-select-btn]')) {
      const btn = t.closest('[data-dc-select-btn]') as HTMLElement;
      if (selBtn === btn) closeSel(); else openSel(btn);
      return;
    }
    if (t.closest('[data-dc-select-value]')) {
      commitSel(t.closest('[data-dc-select-value]') as HTMLElement);
      return;
    }
    if (selMenu && !t.closest('[data-dc-select-menu]')) closeSel();

    if (t.closest('[data-dc-month]')) {
      const chip = t.closest('[data-dc-month]') as HTMLElement;
      const on = chip.classList.contains('is-on');
      if (on && selectedMonths().length <= 1) { toast('至少要留一个月'); return; }
      chip.classList.toggle('is-on', !on);
      syncMonthState();
      syncCadenceFields();
      return;
    }
    if (t.closest('[data-dc-month-preset]')) {
      const preset = t.closest('[data-dc-month-preset]')!.getAttribute('data-dc-month-preset');
      const all = Array.from(holder.querySelectorAll('[data-dc-month]')) as HTMLElement[];
      const allValues = all.map((el) => String(el.getAttribute('data-dc-month') || ''));
      let keep: string[] = [];
      if (preset === 'one') keep = [selectedMonths()[0] || allValues[0]].filter(Boolean);
      else if (preset === 'h2') keep = allValues.filter((m) => Number(m.slice(5)) >= 7);
      else keep = allValues;
      all.forEach((el) => el.classList.toggle('is-on', keep.includes(String(el.getAttribute('data-dc-month')))));
      syncMonthState();
      syncCadenceFields();
      return;
    }
    if (t.closest('[data-dc-weekday-chip]')) {
      const chip = t.closest('[data-dc-weekday-chip]') as HTMLElement;
      const on = !chip.classList.contains('is-on');
      chip.classList.toggle('is-on', on);
      chip.setAttribute('aria-checked', on ? 'true' : 'false');
      syncCadenceFields();
      refreshSummary();
      return;
    }
    if (t.closest('[data-dc-weekday-preset]')) {
      const raw = t.closest('[data-dc-weekday-preset]')!.getAttribute('data-dc-weekday-preset') || '';
      const target = new Set(raw.split(',').map((x) => Number(x)));
      holder.querySelectorAll('[data-dc-weekday-chip]').forEach((el: any) => {
        const v = Number(el.getAttribute('data-dc-weekday-chip') || 0);
        const on = target.has(v);
        el.classList.toggle('is-on', on);
        el.setAttribute('aria-checked', on ? 'true' : 'false');
      });
      syncCadenceFields();
      refreshSummary();
      return;
    }
    if (t.closest('[data-dc-biweekly-offset]')) {
      const btn = t.closest('[data-dc-biweekly-offset]') as HTMLElement;
      const valStr = btn.getAttribute('data-dc-biweekly-offset') || '0';
      const hidden = form?.elements.namedItem('biweeklyOffset') as HTMLInputElement | null;
      if (hidden) hidden.value = valStr;
      holder.querySelectorAll('[data-dc-biweekly-offset]').forEach((el: any) => {
        el.classList.toggle('is-on', el === btn);
      });
      syncCadenceFields();
      refreshSummary();
      return;
    }
    if (t.closest('[data-dc-monthday-chip]')) {
      const chip = t.closest('[data-dc-monthday-chip]') as HTMLElement;
      const on = !chip.classList.contains('is-on');
      chip.classList.toggle('is-on', on);
      chip.setAttribute('aria-checked', on ? 'true' : 'false');
      syncCadenceFields();
      refreshSummary();
      return;
    }
    if (t.closest('[data-dc-cal]')) {
      const btn = t.closest('[data-dc-cal]') as HTMLElement;
      const input = btn.closest('.dc-date-field')?.querySelector('input') as HTMLInputElement | null;
      if (input) openCal(input, btn);
      return;
    }
    if (t.closest('[data-dc-cal-move]')) {
      const step = Number(t.closest('[data-dc-cal-move]')!.getAttribute('data-dc-cal-move')) || 0;
      const [yy, mm] = calCursor.split('-').map(Number);
      const dt = new Date(yy, mm - 1 + step, 1);
      calCursor = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      paintCal();
      return;
    }
    if (t.closest('[data-dc-cal-day]')) { commitCalDate(t.closest('[data-dc-cal-day]')!.getAttribute('data-dc-cal-day') || ''); return; }
    if (t.closest('[data-dc-cal-today]')) { commitCalDate(day(0)); return; }
    if (t.closest('[data-dc-cal-clear]')) { commitCalDate(''); return; }
    if (calEl && !t.closest('[data-dc-calendar]')) closeCal();
    if (t.closest('[data-dc-fill-amount]')) {
      const btn = t.closest('[data-dc-fill-amount]') as HTMLElement;
      const amountEl = form?.elements.namedItem('amount') as HTMLInputElement | null;
      const unitEl = form?.elements.namedItem('unit') as HTMLInputElement | null;
      if (amountEl) amountEl.value = btn.getAttribute('data-dc-fill-amount') || '';
      if (unitEl) unitEl.value = btn.getAttribute('data-dc-fill-unit') || '';
      refreshSummary();
      return;
    }

    if (t.closest('[data-close-decompose]')) { close(); return; }
    if (t.closest('[data-dc-addweek]')) {
      const month = String((form?.elements.namedItem('month') as HTMLInputElement)?.value || '');
      const segs = dcWeekSegments(month);
      const used = holder.querySelectorAll('[data-dc-week]').length;
      const seg = segs[Math.min(used, segs.length - 1)] || { start: `${month}-01` };
      insertSafeHtml(weeksBox, 'beforeend', dcWeekRowHtml(esc, seg.start));
      refreshSummary();
      return;
    }
    if (t.closest('[data-dc-autoweek]')) {
      const month = String((form?.elements.namedItem('month') as HTMLInputElement)?.value || '');
      const segs = dcWeekSegments(month);
      const keep: string[] = [];
      holder.querySelectorAll('[data-dc-week]').forEach((row: any) => {
        const due = String(row.querySelector('[data-dc-week-date]')?.value || '');
        const title = String(row.querySelector('[data-dc-week-title]')?.value || '').trim();
        if (due && title) keep.push(dcWeekRowHtml(esc, due, title));
      });
      if (weeksBox) setSafeHtml(weeksBox, keep.join('') + segs.map((s) => dcWeekRowHtml(esc, s.start)).join(''));
      refreshSummary();
      return;
    }
    if (t.closest('[data-dc-delweek]')) {
      t.closest('[data-dc-week]')?.remove();
      refreshSummary();
    }
  });

  holder.addEventListener('change', (e: any) => {
    const t = e.target as HTMLElement;
    if (t.matches('[name="month"]')) {
      const month = String((t as HTMLInputElement).value || '');
      const info = dcMonthInfo(month);
      const dueEl = form?.elements.namedItem('due') as HTMLInputElement | null;
      if (dueEl) dueEl.value = info.end;
      holder.querySelectorAll('[data-dc-week]').forEach((row: any) => {
        const dateEl = row.querySelector('[data-dc-week-date]') as HTMLInputElement | null;
        if (!dateEl) return;
        const dayNum = Math.min(info.last, Math.max(1, Number(String(dateEl.value || '').slice(8, 10)) || 1));
        dateEl.value = `${month}-${String(dayNum).padStart(2, '0')}`;
      });
    }
    if (t.matches('[name="cadence"]') || t.matches('[name="monthDay"]')) syncCadenceFields();
    refreshSummary();
  });

  holder.addEventListener('input', (e: any) => {
    const t = e.target as HTMLElement;
    if (t.matches('[data-dc-week-date], input[name="due"]')) {
      const el = t as HTMLInputElement;
      const raws = el.value.replace(/[^\d]/g, '');
      if (!el.value.includes('-') && raws.length === 8) {
        el.value = `${raws.slice(0, 4)}-${raws.slice(4, 6)}-${raws.slice(6, 8)}`;
      }
    }
    refreshSummary();
  });

  onEscHandler = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    e.stopPropagation();
    if (calEl) { closeCal(); return; }
    if (selMenu) { closeSel(); return; }
    cleanupEsc();
    close();
  };
  document.addEventListener('keydown', onEscHandler, true);
  (holder as any)._cleanupEsc = cleanupEsc;

  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!form) return;
    const payload = readDecomposeForm(form);
    const errs = validateDecomposeForm(payload, st.monthPlans || [], form);
    if (errs.length) {
      if (errorBox) {
        errorBox.hidden = false;
        setSafeHtml(errorBox, errs.map((x) => `<div>· ${esc(x)}</div>`).join(''));
        errorBox.scrollIntoView({ block: 'nearest' });
      }
      return;
    }
    cleanupEsc();
    applyDecomposePayload(ctx, payload);
  });

  holder.addEventListener('keydown', (e: any) => {
    if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') {
      e.preventDefault();
      (form?.querySelector('.decompose-confirm') as HTMLElement)?.click();
    }
  });

  syncCadenceFields();
  syncMonthState();
  clampDates();
}
