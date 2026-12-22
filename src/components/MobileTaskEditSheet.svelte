<script lang="ts">
  import { onMount } from "svelte";
  import { bindUniversalDraggable } from "../draggable-modal";
  import { armModalCloseClickSwallow } from "../modal-click-guard";

  const activeSkin = typeof document !== "undefined"
    ? (document.querySelector(".istarry-v5-root")?.getAttribute("data-skin") || "pixel")
    : "pixel";
  const isTouchNoDrag = typeof document !== "undefined"
    && (document.body.classList.contains("sb-phone-mode") || document.body.classList.contains("sb-tablet-mode"));

  function handleBackdropClose(): void {
    armModalCloseClickSwallow();
    onClose();
  }

  export let mode: "task" | "week-plan" | "month-plan" = "task";
  export let headerLabel = "";
  export let title = "";
  export let due = "";
  export let timeStart = "";
  export let parentMonthPlanId = "";
  export let monthGoals: Array<{ id: string; title: string }> = [];
  export let todayStr = "";
  export let tomorrowStr = "";
  export const weekEndStr = "";
  export let onSave: (nextTitle: string, nextDue: string) => void = () => {};
  export let onSaveWeekPlan: ((nextTitle: string, nextDue: string, nextTimeStart: string, nextParentMonthPlanId: string) => void) | null = null;
  export let onSaveMonthPlan: ((nextTitle: string, nextDue: string, nextParentYearPlanId: string) => void) | null = null;
  export let onDuplicate: ((nextTitle: string, nextDue: string) => void) | null = null;
  export let onClose: () => void = () => {};

  let draftTitle = title;
  let draftDue = due;
  let draftTimeStart = timeStart;
  let draftParentGoalId = parentMonthPlanId;
  let calendarOpen = false;
  let backdropEl: HTMLDivElement | null = null;
  let textareaEl: HTMLTextAreaElement | null = null;

  // 当前月历视图年月
  function parseYmd(str: string): { y: number; m: number; d: number } {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str || "");
    if (m) return { y: Number(m[1]), m: Number(m[2]) - 1, d: Number(m[3]) };
    const now = new Date();
    return { y: now.getFullYear(), m: now.getMonth(), d: now.getDate() };
  }
  const initDate = parseYmd(due || todayStr);
  let viewYear = initDate.y;
  let viewMonth = initDate.m;

  function fmtYmd(y: number, m: number, d: number): string {
    return `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  }

  function shiftViewMonth(delta: number): void {
    const dt = new Date(viewYear, viewMonth + delta, 1);
    viewYear = dt.getFullYear();
    viewMonth = dt.getMonth();
  }

  $: calendarCells = (() => {
    const firstDow = (new Date(viewYear, viewMonth, 1).getDay() + 6) % 7; // 周一=0 .. 周日=6
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();
    const cells: Array<{ ymd: string; day: number; inMonth: boolean }> = [];
    for (let i = firstDow - 1; i >= 0; i--) {
      const dt = new Date(viewYear, viewMonth - 1, prevMonthDays - i);
      cells.push({ ymd: fmtYmd(dt.getFullYear(), dt.getMonth(), dt.getDate()), day: dt.getDate(), inMonth: false });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ ymd: fmtYmd(viewYear, viewMonth, d), day: d, inMonth: true });
    }
    const remain = (7 - (cells.length % 7)) % 7;
    for (let d = 1; d <= remain; d++) {
      const dt = new Date(viewYear, viewMonth + 1, d);
      cells.push({ ymd: fmtYmd(dt.getFullYear(), dt.getMonth(), dt.getDate()), day: d, inMonth: false });
    }
    return cells;
  })();

  function autoResize(): void {
    if (!textareaEl) return;
    textareaEl.style.height = "auto";
    textareaEl.style.height = Math.min(144, Math.max(58, textareaEl.scrollHeight)) + "px";
  }

  onMount(() => {
    autoResize();
    // 统一弹窗组件规约（modal-shell ④）：平板 / 手机打开弹窗时不自动弹键盘，
    // 只有用户主动点输入框才弹。电脑端保持自动聚焦，方便直接输入。
    const touchLayout = document.body.classList.contains('sb-phone-mode')
      || document.body.classList.contains('sb-tablet-mode');
    if (textareaEl && !touchLayout) {
      setTimeout(() => {
        if (!textareaEl) return;
        textareaEl.focus();
        const len = textareaEl.value.length;
        try { textareaEl.setSelectionRange(len, len); } catch {}
      }, 30);
    }
    if (!backdropEl || isTouchNoDrag) return;
    const unbind = bindUniversalDraggable(backdropEl, { boundsPadding: 10 });
    return () => unbind();
  });

  $: isCustomDue = !!draftDue && draftDue !== todayStr && draftDue !== tomorrowStr;
  $: overdueDays = (() => {
    if (!draftDue || !todayStr || draftDue >= todayStr) return 0;
    const d1 = parseYmd(draftDue);
    const d2 = parseYmd(todayStr);
    const ms = Date.UTC(d2.y, d2.m, d2.d) - Date.UTC(d1.y, d1.m, d1.d);
    return Math.max(1, Math.round(ms / 86400000));
  })();
  $: isOverdue = overdueDays > 0;

  function pickDate(val: string, closeCal = false): void {
    draftDue = val;
    if (val) {
      const p = parseYmd(val);
      viewYear = p.y;
      viewMonth = p.m;
    }
    if (closeCal) calendarOpen = false;
  }

  function submit(): void {
    const clean = draftTitle.trim();
    if (!clean) {
      if (textareaEl) {
        textareaEl.focus();
      }
      try { (window as any).Notice?.("请先输入行动事项内容"); } catch {}
      return;
    }
    if (mode === "week-plan" && onSaveWeekPlan) {
      onSaveWeekPlan(clean, draftDue, draftTimeStart.trim(), draftParentGoalId);
    } else if (mode === "month-plan" && onSaveMonthPlan) {
      onSaveMonthPlan(clean, draftTimeStart.trim(), draftParentGoalId);
    } else {
      onSave(clean, draftDue);
    }
    onClose();
  }

  function handleKeydown(ev: KeyboardEvent): void {
    if (ev.key === "Escape") {
      ev.preventDefault();
      if (calendarOpen) calendarOpen = false;
      else onClose();
    } else if ((ev.metaKey || ev.ctrlKey) && ev.key === "Enter") {
      ev.preventDefault();
      submit();
    }
  }
</script>

<!-- svelte-ignore a11y-click-events-have-key-events a11y-no-static-element-interactions -->
<div class="glow-modal-backdrop sb-mobile-edit-backdrop istarry-v5-root" data-skin={activeSkin} bind:this={backdropEl} on:click={handleBackdropClose} on:keydown={handleKeydown}>
  <!-- svelte-ignore a11y-click-events-have-key-events a11y-no-noninteractive-element-interactions -->
  <div
    class="glow-modal sb-mobile-edit-sheet"
    data-size="sm"
    data-draggable-panel="true"
    role="dialog"
    aria-modal="true"
    aria-label="编辑待办"
    on:click|stopPropagation
  >
    <div class="glow-modal-head sb-mobile-edit-head" data-drag-handle={isTouchNoDrag ? undefined : "true"}>
      <div class="sb-mobile-edit-head-left">
        {#if !isTouchNoDrag}
          <span class="sb-mobile-edit-grip" aria-hidden="true">
            <svg viewBox="0 0 16 16" width="13" height="13" fill="currentColor">
              <circle cx="5.5" cy="4" r="1.15"/><circle cx="10.5" cy="4" r="1.15"/>
              <circle cx="5.5" cy="8" r="1.15"/><circle cx="10.5" cy="8" r="1.15"/>
              <circle cx="5.5" cy="12" r="1.15"/><circle cx="10.5" cy="12" r="1.15"/>
            </svg>
          </span>
        {/if}
        <span class="sb-mobile-edit-title">{headerLabel || (mode === "week-plan" ? "编辑周日程" : mode === "month-plan" ? "编辑本月计划" : "编辑待办")}</span>
        {#if mode === "task" && isOverdue}
          <span class="sb-mobile-overdue-badge">已逾期 {overdueDays} 天</span>
        {/if}
      </div>
      <button type="button" class="glow-modal-close sb-mobile-edit-x" aria-label="关闭" on:click={onClose}>
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M18 6 6 18M6 6l12 12"/>
        </svg>
      </button>
    </div>

    <textarea
      class="glow-input sb-mobile-edit-textarea"
      bind:this={textareaEl}
      rows="2"
      maxlength="180"
      placeholder={mode === "week-plan" ? "输入行动事项（如 早上八点钟去生鲜超市）…" : mode === "month-plan" ? "输入本月计划内容…" : "输入待办内容…"}
      bind:value={draftTitle}
      on:input={autoResize}
    ></textarea>

    {#if mode === "week-plan" || mode === "month-plan"}
      <div class="sb-tablet-plan-extra">
        <div class="sb-tablet-plan-time-row">
          <span class="sb-tablet-plan-label">{mode === "month-plan" ? "截止日期" : "时段"}</span>
          <input
            type="text"
            class="glow-input sb-tablet-plan-time-input"
            bind:value={draftTimeStart}
            placeholder={mode === "month-plan" ? "如 12月23日（不填默认暂无）" : "如 08:00（不填默认全天）"}
          />
        </div>
        {#if monthGoals.length > 0}
          <div class="sb-tablet-goal-row">
            <span class="sb-tablet-plan-label">{mode === "month-plan" ? "关联年目标" : "关联月目标"}</span>
            <div class="sb-tablet-goal-chips" role="listbox" aria-label={mode === "month-plan" ? "关联年目标" : "关联月目标"}>
              <button
                type="button"
                class="sb-tablet-goal-chip is-slash"
                class:is-active={!draftParentGoalId}
                on:click={() => (draftParentGoalId = "")}
              >/</button>
              {#each monthGoals as goal (goal.id)}
                <button
                  type="button"
                  class="sb-tablet-goal-chip"
                  class:is-active={draftParentGoalId === goal.id}
                  on:click={() => (draftParentGoalId = goal.id)}
                ><span class="sb-tablet-goal-chip-text">{goal.title}</span></button>
              {/each}
            </div>
          </div>
        {/if}
      </div>
    {/if}

    <div class="glow-modal-foot sb-mobile-edit-bar" class:is-week-plan={mode === "week-plan" || mode === "month-plan"}>
      {#if mode === "task"}
        <div class="sb-mobile-edit-dates" role="group" aria-label="截止日期">
          <button
            type="button"
            class="sb-mobile-date-chip is-today"
            class:is-active={draftDue === todayStr}
            on:click={() => pickDate(todayStr, true)}
          >
            今天
          </button>
          <button
            type="button"
            class="sb-mobile-date-chip is-tomorrow"
            class:is-active={draftDue === tomorrowStr}
            on:click={() => pickDate(tomorrowStr, true)}
          >
            明天
          </button>
          <button
            type="button"
            class="sb-mobile-date-chip is-pending"
            class:is-active={!draftDue}
            on:click={() => pickDate("", true)}
          >
            待定
          </button>
          <button
            type="button"
            class="sb-mobile-cal-icon-btn"
            class:is-open={calendarOpen}
            class:is-custom={isCustomDue}
            class:is-overdue={isOverdue}
            aria-label="打开日历选择日期"
            on:click={() => (calendarOpen = !calendarOpen)}
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <rect x="3" y="4.5" width="18" height="16.5" rx="3"/>
              <path d="M8 2.5v3.5M16 2.5v3.5M3 9.5h18"/>
              <circle cx="8" cy="13.5" r="1" fill="currentColor" stroke="none"/>
              <circle cx="12" cy="13.5" r="1" fill="currentColor" stroke="none"/>
              <circle cx="16" cy="13.5" r="1" fill="currentColor" stroke="none"/>
              <circle cx="8" cy="17.2" r="1" fill="currentColor" stroke="none"/>
              <circle cx="12" cy="17.2" r="1" fill="currentColor" stroke="none"/>
              <circle cx="16" cy="17.2" r="1" fill="currentColor" stroke="none"/>
            </svg>
            {#if isCustomDue}
              <span class="sb-mobile-cal-date-text">{draftDue.slice(5)}</span>
            {/if}
          </button>
        </div>
      {/if}

      <div class="sb-mobile-edit-right-acts">
        {#if onDuplicate}
          <button
            type="button"
            class="gradient-glow-btn sb-mobile-edit-copy-ico"
            data-variant="secondary"
            data-size="sm"
            data-particle="off"
            aria-label="复制待办"
            disabled={!draftTitle.trim()}
            on:click={() => {
              const clean = draftTitle.trim();
              if (!clean) return;
              onDuplicate?.(clean, draftDue);
              onClose();
            }}
          >
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <rect x="9" y="9" width="11" height="11" rx="2"/>
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
            </svg>
          </button>
        {/if}

        <button
          type="button"
          class="gradient-glow-btn sb-mobile-edit-save-ico"
          data-variant="primary"
          data-size="sm"
          data-particle="off"
          aria-label="保存"
          on:click={submit}
        >
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M20 6 9 17l-5-5"/>
          </svg>
        </button>
      </div>
    </div>

    {#if calendarOpen}
      <div class="sb-mobile-mini-cal" role="application" aria-label="选择截止日期">
        <div class="sb-mobile-cal-head">
          <button type="button" class="sb-mobile-cal-nav" aria-label="上个月" on:click={() => shiftViewMonth(-1)}>
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>
          </button>
          <span class="sb-mobile-cal-ym">{viewYear} 年 {viewMonth + 1} 月</span>
          <button type="button" class="sb-mobile-cal-nav" aria-label="下个月" on:click={() => shiftViewMonth(1)}>
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>
          </button>
        </div>

        <div class="sb-mobile-cal-weekdays">
          <span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span><span>日</span>
        </div>

        <div class="sb-mobile-cal-grid">
          {#each calendarCells as cell (cell.ymd)}
            <button
              type="button"
              class="sb-mobile-cal-day"
              class:is-muted={!cell.inMonth}
              class:is-today={cell.ymd === todayStr}
              class:is-selected={cell.ymd === draftDue}
              on:click={() => pickDate(cell.ymd, true)}
            >
              {cell.day}
            </button>
          {/each}
        </div>

        <div class="sb-mobile-cal-foot">
          <button type="button" class="sb-mobile-cal-link" on:click={() => pickDate("", true)}>清除日期</button>
          <button type="button" class="sb-mobile-cal-link is-today-btn" on:click={() => pickDate(todayStr, true)}>回到今天</button>
        </div>
      </div>
    {/if}
  </div>
</div>
