<script lang="ts">
  import type { MemoItemView } from '../utils/memo-helpers';
  import { envelopeCreaseSvg, waxSealSvg } from '../utils/hidden-envelope';

  export let items: MemoItemView[] = [];
  export let isDouble: boolean = false;
  export let editIconHtml: string = '';

  $: orderedItems = [
    ...items.filter((it) => !it.hidden),
    ...items.filter((it) => it.hidden),
  ];
</script>

<div id="home-workbench-memo-list" class="recent-memos-list" class:is-double={isDouble}>
  {#if orderedItems.length > 0}
    {#each orderedItems as item (item.id)}
      {#if item.hidden}
        <button
          type="button"
          class="glow-card recent-memo-item is-hidden-card is-envelope-seal-card"
          data-variant="item"
          data-hover="none"
          data-unhide-capture={item.id}
          title="点击取消隐藏"
          aria-label="点击取消隐藏"
        >
          {@html envelopeCreaseSvg(true, `mm-${item.id}`)}
          <span class="capture-wax-seal is-mini" aria-hidden="true">{@html waxSealSvg(28, `mm-${item.id}`)}</span>
          <span class="hidden-card-badge {item.isCreation ? 'is-creation' : 'is-inspiration'}" aria-hidden="true">{item.isCreation ? '创作' : '灵感'}</span>
        </button>
      {:else}
        <button
          type="button"
          class="glow-card recent-memo-item {item.isCreation ? 'is-creation' : 'is-inspiration'}"
          data-variant="item"
          data-open-capture-record={item.id}
          title={item.title}
        >
          <span class="memo-item-icon">
            {#if item.isCreation}
              {@html editIconHtml}
            {:else}
              ✧
            {/if}
          </span>
          <span class="memo-item-title">{#if /^(?:（演示）|\(演示\)|演示\s+)/.test(item.title)}<span class="demo-prefix-red">（演示）</span>{item.title.replace(/^(?:（演示）|\(演示\)|演示\s+)/, '')}{:else}{item.title}{/if}</span>
          <span class="glow-tag memo-item-category" data-variant={item.isCreation ? 'coral' : 'warm'} data-size="sm">{item.category}</span>
          <small class="memo-item-time">{item.dateText}</small>
          <span
            role="button"
            tabindex="0"
            class="memo-more-btn"
            data-memo-item-menu={item.id}
            title="更多操作（转为待办 / 复制 / 隐藏 / 删除）"
            aria-label="随手记录更多操作"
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
          </span>
        </button>
      {/if}
    {/each}
  {:else}
    <div class="recent-memo-empty workbench-task-empty">
      <span class="empty-sparkle">✦</span>
      <span>暂无该分类的随手记录</span>
    </div>
  {/if}
</div>
