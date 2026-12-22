export function renderPlanChartsTabView(params: {
  st: any;
  today: string;
  monday: string;
  sunday: string;
  addDays: (date: string, amount: number) => string;
  planYearProgress: (y: any) => number;
  esc: (val: any) => string;
}): string {
  const { st, today, monday, sunday, addDays, planYearProgress, esc } = params;
  const year = Number(st.chartYear || today.slice(0, 4));
  const month =
    st.chartMonth && st.chartMonth.startsWith(`${year}-`)
      ? st.chartMonth
      : `${year}-${today.slice(5, 7)}`;
  const annual = (st.yearPlans || []).filter(
    (item: any) => !item.year || Number(item.year) === year
  );
  const allMonthly = (st.monthPlans || []).filter((item: any) =>
    item.month?.startsWith(`${year}-`)
  );
  const selectedMonthly = allMonthly.filter((item: any) => item.month === month);
  const weekly = (st.weekPlans || []).filter(
    (item: any) => item.due && item.due <= sunday && (item.dueEnd || item.due) >= monday
  );
  const isDone = (item: any) => !!item.done || Number(item.progress || 0) >= 100;
  const countDone = (items: any[]) => items.filter(isDone).length;
  const rate = (items: any[]) => (items.length ? Math.round((countDone(items) / items.length) * 100) : 0);
  const yearAverage = annual.length
    ? Math.round(
        annual.reduce(
          (sum: number, item: any) => sum + Math.max(0, Math.min(100, planYearProgress(item))),
          0
        ) / annual.length
      )
    : 0;
  const months = Array.from({ length: 12 }, (_, index) => {
    const key = `${year}-${String(index + 1).padStart(2, '0')}`;
    const items = allMonthly.filter((item: any) => item.month === key);
    return { key, index: index + 1, total: items.length, done: countDone(items), rate: rate(items) };
  });
  const weekDays = Array.from({ length: 7 }, (_, index) => {
    const date = addDays(monday, index);
    const items = weekly.filter(
      (item: any) => item.due <= date && (item.dueEnd || item.due) >= date
    );
    return {
      date,
      label: ['一', '二', '三', '四', '五', '六', '日'][index],
      total: items.length,
      done: countDone(items),
      first: items.length ? String(items[0].title || '') : '',
      more: items.length > 1 ? items.length - 1 : 0,
    };
  });
  const maxMonthly = Math.max(1, ...months.map((entry: any) => entry.total));
  const offset = Math.round(251 * (1 - yearAverage / 100));

  return `
    <div class="plan-orbit-v4">
      <header class="orbit-v4-intro"><div><span>计划</span><h2>年度总览</h2><p>这一年推进到哪了，一眼看完。</p></div><div class="orbit-v4-nav"><button type="button" class="gradient-glow-btn orbit-nav-arrow" data-variant="ghost" data-size="sm" data-particle="off" data-chart-year-step="-1" aria-label="上一年">‹</button><strong class="orbit-nav-year">${year}</strong><button type="button" class="gradient-glow-btn orbit-nav-arrow" data-variant="ghost" data-size="sm" data-particle="off" data-chart-year-step="1" aria-label="下一年">›</button><button type="button" class="gradient-glow-btn orbit-nav-today" data-variant="primary" data-size="sm" data-particle="auto" data-chart-reset>今年</button></div></header>
      <section class="glow-card orbit-v4-hero" data-variant="section"><div class="orbit-v4-gauge"><svg viewBox="0 0 120 120" role="img" aria-label="年度平均进度 ${yearAverage}%"><circle cx="60" cy="60" r="40" class="orbit-v4-ring-base"/><circle cx="60" cy="60" r="40" class="orbit-v4-ring-value" style="stroke-dashoffset:${offset}"/><circle cx="60" cy="60" r="52" class="orbit-v4-ring-outer"/></svg><div><strong>${yearAverage}<small>%</small></strong><span>年度平均推进</span></div></div><div class="orbit-v4-hero-copy"><span>${year} 年度</span><h3>${annual.length ? `${annual.length} 个目标 · 已达成 ${annual.filter((y: any) => planYearProgress(y) >= 100).length} 个 · 推进中 ${annual.filter((y: any) => planYearProgress(y) < 100).length} 个` : '还没有年度目标'}</h3>
          ${annual.length ? `<div class="orbit-v4-hero-goals">${annual.slice(0, 4).map((y: any) => {
            const pct = Math.max(0, Math.min(100, planYearProgress(y)));
            return `<div title="${esc(y.title)} · ${pct}%"><span>${esc(y.title)}</span><i><b style="width:${pct}%"></b></i><em>${pct}%</em></div>`;
          }).join('')}</div>` : ''}<div class="orbit-v4-hero-links"><button type="button" class="gradient-glow-btn plan-jump-btn" data-variant="primary" data-size="sm" data-particle="auto" data-plan-tab="year">进入年度目标</button></div></div><div class="orbit-v4-stars" aria-hidden="true">✦<span>✧</span><i>✦</i></div></section>
      <section class="glow-card orbit-v4-calendar" data-variant="section"><div class="orbit-v4-section-title"><div><span>01 · 全年</span><h3>每月安排</h3></div><button type="button" class="gradient-glow-btn plan-jump-btn" data-variant="primary" data-size="sm" data-particle="auto" data-plan-tab="month">进入月计划</button></div>${allMonthly.length ? `<div class="orbit-v4-bars">${months.map((entry) => `<button type="button" data-chart-month="${entry.key}" class="${entry.key === month ? 'is-active' : ''}" aria-label="${entry.index}月，共${entry.total}项，已完成${entry.done}项，点击查看当月明细"><span class="orbit-v4-bar-track"><i style="height:${entry.total ? Math.max(10, Math.round((entry.total / maxMonthly) * 100)) : 4}%"><b style="height:${entry.rate}%"></b></i></span><strong>${String(entry.index).padStart(2, '0')}</strong><em class="${entry.total ? 'has-data' : 'is-empty'}">${entry.total ? `${entry.done}/${entry.total}` : '—'}</em></button>`).join('')}</div>` : ``}<div class="orbit-v4-month-focus"><div class="orbit-v4-month-number">${month.slice(5)}</div><div class="orbit-v4-month-copy"><span>选中的月份</span><h4>${Number(month.slice(5))} 月的里程碑</h4><p>${selectedMonthly.length ? `${countDone(selectedMonthly)} / ${selectedMonthly.length} 项已达成` : '这个月还没有目标。'}</p></div><div class="orbit-v4-month-items">${selectedMonthly.map((item: any) => { const p = Math.max(0, Math.min(100, Number(item.progress) || 0)); return `<div class="${p >= 100 ? 'is-done' : ''}"><span>${esc(item.title)}</span><b>${p >= 100 ? '已达成' : p + '%'}</b></div>`; }).join('') || '<span class="orbit-v4-blank">这个月还没有月计划。点上方其他月份查看，或去「月计划」新建一个。</span>'}</div></div></section>
      <section class="orbit-v4-bottom"><div class="glow-card orbit-v4-week" data-variant="section"><div class="orbit-v4-section-title"><div><span>02 · 本周</span><h3>本周安排</h3></div><button type="button" class="gradient-glow-btn plan-jump-btn" data-variant="primary" data-size="sm" data-particle="auto" data-plan-tab="week">进入周计划</button></div><p class="orbit-v4-week-hint">每个格子里，上排是星期，下面是「已完成 / 当天共安排」；米色条表示完成比例。</p><div class="orbit-v4-week-days">${weekDays.map((entry) => `<div class="${entry.date === today ? 'is-today' : ''} ${entry.total && entry.done >= entry.total ? 'is-all-done' : ''} ${entry.total ? '' : 'is-empty'}" title="${entry.date} · ${entry.total} 项安排，已完成 ${entry.done} 项"><span>周${entry.label}</span><strong>${entry.total ? entry.done + '/' + entry.total : '—'}</strong><em class="orbit-v4-week-preview">${entry.total ? `<b class="orbit-v4-week-first">${esc(entry.first)}</b>${entry.more ? `<small class="orbit-v4-week-more">+${entry.more}</small>` : ''}` : '<b class="orbit-v4-week-first">空</b>'}</em><i style="--fill:${entry.total ? Math.round((entry.done / entry.total) * 100) : 0}%"></i></div>`).join('')}</div></div></section>
    </div>
  `;
}

export function renderMonthDatePopoverView(month: string, selected: string, today: string): string {
  const [year, monthNumber] = month.split('-').map(Number);
  const firstDay = new Date(year, monthNumber - 1, 1).getDay();
  const totalDays = new Date(year, monthNumber, 0).getDate();
  const cells = Array.from({ length: firstDay }, () => '<span class="month-date-empty"></span>');
  for (let date = 1; date <= totalDays; date++) {
    const value = `${year}-${String(monthNumber).padStart(2, '0')}-${String(date).padStart(2, '0')}`;
    cells.push(
      `<button type="button" class="month-date-day ${value === selected ? 'is-selected' : ''} ${value === today ? 'is-today' : ''}" data-month-date-choice="${value}" aria-label="${year}年${monthNumber}月${date}日">${date}</button>`
    );
  }
  const years = Array.from({ length: 21 }, (_, index) => year - 10 + index);
  return (
    `<div class="glow-card month-date-popover istarry-v5-root" data-variant="section" role="dialog" aria-label="选择日期" data-calendar-month="${month}">` +
    `<div class="month-date-head">` +
    `<button type="button" class="gradient-glow-btn month-date-nav-btn" data-variant="secondary" data-size="sm" data-particle="off" data-month-date-nav="-1" aria-label="上个月" title="上个月">‹</button>` +
    `<select class="glow-input month-date-select" data-size="sm" data-month-date-year aria-label="选择年份">${years.map((value) => `<option value="${value}" ${value === year ? 'selected' : ''}>${value}年</option>`).join('')}</select>` +
    `<select class="glow-input month-date-select" data-size="sm" data-month-date-month aria-label="选择月份">${Array.from({ length: 12 }, (_, index) => index + 1).map((value) => `<option value="${value}" ${value === monthNumber ? 'selected' : ''}>${value}月</option>`).join('')}</select>` +
    `<button type="button" class="gradient-glow-btn month-date-nav-btn" data-variant="secondary" data-size="sm" data-particle="off" data-month-date-nav="1" aria-label="下个月" title="下个月">›</button>` +
    `</div>` +
    `<div class="month-date-grid">${['日', '一', '二', '三', '四', '五', '六'].map((label) => `<span class="month-date-weekday">${label}</span>`).join('')}${cells.join('')}</div>` +
    `<div class="month-date-foot">` +
    `<button type="button" class="gradient-glow-btn month-date-today" data-variant="secondary" data-size="sm" data-particle="off" data-month-date-choice="${today}">今天</button>` +
    `<button type="button" class="gradient-glow-btn month-date-clear" data-variant="ghost" data-size="sm" data-particle="off" data-month-date-clear>清除日期</button>` +
    `</div>` +
    `</div>`
  );
}
