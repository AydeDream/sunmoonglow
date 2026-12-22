<script lang="ts">
  export let visible = false;
  export let progressText = "";
  export let progressPercent = 0;
  export let fontSize = 20;
  export let immersive = false;
  export let activeChapterIndex = 0;
  export let chapters: Array<{ index: number; title: string }> = [];
  export let onSelectChapter: (ci: number) => void = () => {};
  export let onChangeFontSize: (next: number) => void = () => {};
  export let onToggleImmersive: () => void = () => {};
  export let onOpenBookmarks: () => void = () => {};
  export let onOpenMarks: () => void = () => {};

  let tocOpen = false;

  $: if (!visible && tocOpen) {
    tocOpen = false;
  }

  function handlePickChapter(ci: number): void {
    tocOpen = false;
    onSelectChapter(ci);
  }
</script>

<div
  class="sb-mobile-read-hud"
  class:is-visible={visible}
  role="toolbar"
  tabindex="-1"
  aria-label="阅读快捷控制栏"
  on:click|stopPropagation
  on:keydown|stopPropagation
>
  <div class="sb-mobile-hud-toc" class:is-open={tocOpen}>
    {#each chapters as ch (ch.index)}
      <button
        type="button"
        class="sb-mobile-hud-toc-item"
        class:is-active={ch.index === activeChapterIndex}
        on:click|stopPropagation={() => handlePickChapter(ch.index)}
      >
        {String(ch.index + 1).padStart(2, "0")} · {ch.title}
      </button>
    {/each}
  </div>

  <div class="sb-mobile-hud-top">
    <div class="sb-mobile-hud-prog-info">
      <span class="sb-mobile-hud-prog-text">{progressText}</span>
      <div class="sb-mobile-hud-prog-track">
        <span class="sb-mobile-hud-prog-fill" style="width:{Math.max(0, Math.min(100, progressPercent))}%"></span>
      </div>
    </div>
    <button
      type="button"
      class="sb-mobile-hud-imm-btn"
      on:click|stopPropagation={onToggleImmersive}
    >
      {immersive ? "退出沉浸" : "沉浸阅读"}
    </button>
  </div>

  <div class="sb-mobile-hud-controls">
    <button
      type="button"
      class="sb-mobile-hud-btn"
      class:is-open={tocOpen}
      on:click|stopPropagation={() => (tocOpen = !tocOpen)}
    >
      ☰ 目录
    </button>

    <div class="sb-mobile-hud-fs">
      <button
        type="button"
        class="sb-mobile-hud-fs-btn"
        aria-label="缩小字号"
        on:click|stopPropagation={() => onChangeFontSize(fontSize - 1)}
      >
        A-
      </button>
      <button
        type="button"
        class="sb-mobile-hud-fs-val"
        title="点击恢复默认 20px"
        on:click|stopPropagation={() => onChangeFontSize(20)}
      >
        {fontSize}
      </button>
      <button
        type="button"
        class="sb-mobile-hud-fs-btn"
        aria-label="放大字号"
        on:click|stopPropagation={() => onChangeFontSize(fontSize + 1)}
      >
        A+
      </button>
    </div>

    <button
      type="button"
      class="sb-mobile-hud-btn"
      on:click|stopPropagation={onOpenBookmarks}
    >
      书签
    </button>

    <button
      type="button"
      class="sb-mobile-hud-btn"
      on:click|stopPropagation={onOpenMarks}
    >
      摘录
    </button>
  </div>
</div>
