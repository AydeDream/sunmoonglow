<script lang="ts">
  import type { TaskPeriod } from "../utils/task-helpers";
  import PillFilterBar from "./PillFilterBar.svelte";

  export type FilterKey = "all" | TaskPeriod;

  export let activeFilter: FilterKey = "all";
  export let collapsed = false;
  export let onSelectFilter: (key: FilterKey) => void = () => {};
  export let onToggleCollapse: () => void = () => {};

  const FILTERS: Array<{ key: FilterKey; label: string; cls: string; tone: "all" | "coral" | "warm" | "gold" | "info"; dot: boolean }> = [
    { key: "all", label: "全部", cls: "is-all", tone: "all", dot: false },
    { key: "today", label: "今日", cls: "is-today", tone: "coral", dot: true },
    { key: "week", label: "本周", cls: "is-week", tone: "warm", dot: true },
    { key: "month", label: "本月", cls: "is-month", tone: "gold", dot: true },
    { key: "other", label: "其他", cls: "is-other", tone: "info", dot: true },
  ];

  function handleSelect(key: string): void {
    onSelectFilter(key as FilterKey);
  }
</script>

<PillFilterBar
  items={FILTERS}
  activeKey={activeFilter}
  barClass="home-task-period-filters"
  btnClass="period-filter-btn"
  activeClass="active"
  dataKey="home-task-period"
  onSelect={handleSelect}
>
  <button
    type="button"
    class="gradient-glow-btn home-task-list-toggle"
    data-variant="secondary"
    data-size="sm"
    data-particle="off"
    data-toggle-home-task-list
    aria-controls="home-workbench-task-list"
    aria-expanded={!collapsed}
    title={collapsed ? "展开待办列表" : "折叠待办列表"}
    aria-label={collapsed ? "展开待办列表" : "折叠待办列表"}
    on:click|stopPropagation={onToggleCollapse}
  >
    <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d={collapsed ? "m5 8 5 5 5-5" : "m5 12 5-5 5 5"} />
    </svg>
  </button>
</PillFilterBar>
