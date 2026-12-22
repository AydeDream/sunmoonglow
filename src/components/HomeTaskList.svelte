<script lang="ts">
  import type { HomeTaskItemView } from '../utils/task-helpers';
  import { envelopeCreaseSvg, waxSealSvg } from '../utils/hidden-envelope';

  export let items: HomeTaskItemView[] = [];
  export let isDoubleColumn: boolean = false;
  export let editingTaskId: string | null = null;
  export let homeTaskFilter: string = 'all';

  $: orderedItems = [
    ...items.filter((it) => !it.hidden),
    ...items.filter((it) => it.hidden),
  ];

  $: emptyMessage =
    homeTaskFilter === 'today'
      ? '今日暂无到期待办 ✨'
      : homeTaskFilter === 'week'
        ? '本周暂无待办事项'
        : '暂无符合筛选条件的待办事项';
</script>

<div id="home-workbench-task-list" class="workbench-task-list" class:is-double-column={isDoubleColumn}>
  {#if orderedItems.length > 0}
    {#each orderedItems as item (item.id)}
      {#if item.hidden}
        <div
          role="button"
          tabindex="0"
          class="glow-card workbench-task-item is-hidden-card is-envelope-seal-card"
          data-variant="item"
          data-hover="none"
          data-unhide-task={item.id}
          title="点击取消隐藏"
          aria-label="点击取消隐藏"
        >
          {@html envelopeCreaseSvg(true, `tk-${item.id}`)}
          <span class="capture-wax-seal is-mini" aria-hidden="true">{@html waxSealSvg(28, `tk-${item.id}`)}</span>
          <span class="hidden-card-badge is-period-{item.period}" aria-hidden="true">{item.periodFullText}</span>
        </div>
      {:else if editingTaskId === item.id}
        <div class="glow-card workbench-task-item {item.rowScopeClass} is-editing" data-variant="item" data-task-row={item.id}>
          <form class="task-inline-edit" data-form="task-edit" data-task-id={item.id}>
            <div class="task-edit-input-shell">
              <input
                name="title"
                aria-label="待办内容"
                maxlength="180"
                value={item.title}
                required
                placeholder="待办内容…"
                on:keydown={(e) => {
                  if (e.key === 'Escape') {
                    e.preventDefault();
                    e.stopPropagation();
                    e.currentTarget.closest('form')?.querySelector<HTMLButtonElement>('[data-cancel-task-edit]')?.click();
                  }
                }}
              />
              <button
                type="button"
                class="task-edit-date-btn"
                class:has-date={!!item.due}
                data-open-plan-date-picker
                aria-label="选择截止日期"
                title={item.due ? `截止日期：${item.dueDateValue}` : '选择截止日期'}
              >
                <svg
                  viewBox="0 0 20 20"
                  width="15"
                  height="15"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.6"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <rect x="2.5" y="4" width="15" height="13" rx="2.5" fill="#fffdf9" />
                  <path d="M6.5 2.5v3M13.5 2.5v3M2.5 8h15" />
                  <circle cx="10" cy="12.5" r="1.3" fill="currentColor" stroke="none" />
                </svg>
                {#if item.due}
                  <span class="task-edit-date-text">{item.editDueLabel}</span>
                {/if}
              </button>
              <input
                type="hidden"
                name="due"
                id="task-edit-due-{item.id}"
                class="plan-date-input"
                value={item.dueDateValue}
              />
            </div>
            <button type="submit" class="task-edit-save">保存</button>
            <button type="button" class="task-edit-cancel" data-cancel-task-edit>取消</button>
          </form>
        </div>
      {:else}
        <div
          class="glow-card workbench-task-item {item.rowScopeClass}"
          class:is-completed={item.done}
          class:is-overdue={item.overdue}
          data-variant="item"
          data-task-row={item.id}
          title="双击可编辑此待办"
        >
          <label class="workbench-task-chk-label">
            <input
              type="checkbox"
              id="chk_wb_{item.id}"
              data-task={item.id}
              checked={item.done}
              class="glow-checkbox workbench-checkbox"
              data-size="md"
            />
          </label>
          <span class="workbench-task-title" class:done={item.done}>
            {@html item.titleHtml}
          </span>
          <div class="workbench-task-meta">
            <div class="task-date-group home-task-date-group has-distance">
              {#if item.done}
                <span class="glow-tag task-done-tag" data-variant="success" data-size="sm">已办</span>
              {:else}
                <span class="glow-tag task-distance-tag {item.distClass}" data-variant={item.overdue || item.periodClass === 'is-today' ? 'danger' : (item.periodClass === 'is-week' ? 'warm' : (item.periodClass === 'is-month' ? 'gold' : 'info'))} data-size="sm">{item.distText}</span>
                {#if !item.overdue}
                  <span class="glow-tag task-period-tag {item.periodClass}" data-variant={item.periodClass === 'is-today' ? 'danger' : (item.periodClass === 'is-week' ? 'warm' : (item.periodClass === 'is-month' ? 'gold' : 'info'))} data-size="sm">{item.periodText}</span>
                {/if}
              {/if}
              <button type="button" class="date-tag-button" data-edit-task={item.id}>
                {item.dueLabel}
              </button>
            </div>
            <button
              type="button"
              class="gradient-glow-btn task-more-btn"
              data-variant="ghost"
              data-size="sm"
              data-particle="off"
              data-task-item-menu={item.id}
              title="更多操作（复制 / 隐藏 / 删除）"
              aria-label="待办更多操作"
            >
              <svg
                viewBox="0 0 24 24"
                width="15"
                height="15"
                fill="currentColor"
                aria-hidden="true"
              >
                <circle cx="5" cy="12" r="1.8" />
                <circle cx="12" cy="12" r="1.8" />
                <circle cx="19" cy="12" r="1.8" />
              </svg>
            </button>
          </div>
        </div>
      {/if}
    {/each}
  {:else}
    <div class="workbench-task-empty">
      <span class="empty-sparkle">✦</span>
      <span>{emptyMessage}</span>
    </div>
  {/if}
</div>
