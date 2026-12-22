<script lang="ts">
  import type { GlowFilterTone } from "../ui-components";

  export interface PillFilterItem {
    key: string;
    label: string;
    cls?: string;
    tone?: GlowFilterTone;
    dot?: boolean;
    icon?: string;
    count?: number | string | null;
  }

  export let items: PillFilterItem[] = [];
  export let activeKey: string = "";
  export let barClass: string = "";
  export let btnClass: string = "";
  export let activeClass: string = "active";
  export let size: "sm" | "md" = "sm";
  export let dataKey: "home-task-period" | "capture-tag-filter" = "home-task-period";
  export let onSelect: (key: string) => void = () => {};

  function resolveTone(item: PillFilterItem): GlowFilterTone {
    if (item.tone) return item.tone;
    if (item.key === "all") return "all";
    if (item.key === "today" || item.key === "创作" || item.key === "creation") return "coral";
    if (item.key === "week" || item.key === "灵感" || item.key === "inspiration") return "warm";
    if (item.key === "month") return "gold";
    if (item.key === "other") return "info";
    return "neutral";
  }
</script>

<div class="glow-filter-bar {barClass}" data-size={size} role="group">
  {#each items as item (item.key)}
    {@const isActive = activeKey === item.key}
    {@const tone = resolveTone(item)}
    {#if dataKey === "capture-tag-filter"}
      <button
        type="button"
        class="gradient-glow-btn glow-filter-pill {btnClass} {item.cls || ''} {isActive ? `${activeClass} is-active` : ''}"
        data-variant="filter"
        data-size={size}
        data-particle="off"
        data-tone={tone}
        data-capture-tag-filter={item.key}
        aria-pressed={isActive}
        on:click|stopPropagation={() => onSelect(item.key)}
      >
        {#if item.dot}<span class="glow-filter-dot period-dot" aria-hidden="true"></span>{/if}
        {#if item.icon}<span class="glow-filter-icon" aria-hidden="true">{@html item.icon}</span>{/if}
        <span class="glow-btn-label">{item.label}</span>
        {#if item.count !== undefined && item.count !== null && item.count !== ""}
          <span class="glow-filter-count capsule-count">{item.count}</span>
        {/if}
      </button>
    {:else}
      <button
        type="button"
        class="gradient-glow-btn glow-filter-pill {btnClass || 'period-filter-btn'} {isActive ? `${activeClass} is-active` : ''}"
        data-variant="filter"
        data-size={size}
        data-particle="off"
        data-tone={tone}
        data-home-task-period={item.key}
        aria-pressed={isActive}
        on:click|stopPropagation={() => onSelect(item.key)}
      >
        {#if item.dot ?? (item.key !== "all")}<span class="glow-filter-dot period-dot" aria-hidden="true"></span>{/if}
        {#if item.icon}<span class="glow-filter-icon" aria-hidden="true">{@html item.icon}</span>{/if}
        <span class="glow-btn-label">{item.label}</span>
        {#if item.count !== undefined && item.count !== null && item.count !== ""}
          <span class="glow-filter-count capsule-count">{item.count}</span>
        {/if}
      </button>
    {/if}
  {/each}
  <slot />
</div>
