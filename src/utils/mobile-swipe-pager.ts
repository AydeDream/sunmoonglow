import { applyCssProps, setCssPropImportant, setSafeHtml } from "./safe-dom";
/**
 * 手机端统一丝滑左右滑动分页组件（原生 scroll-snap 60fps 跟手 + 桌面 DevTools 拖拽兼容 + 动态高度同步 + 小圆点指示器）
 * 全站所有左右滑动卡片（首页待办/随手记录、书房重点知识、书房技能库）均复用此单一组件。
 */

export interface AttachSwipeTrackOptions {
  track: HTMLElement;
  slides: HTMLElement[];
  initialIndex?: number;
  dotsHost?: HTMLElement | null;
  onIndexChange?: (index: number) => void;
}

export interface SwipePagerController {
  getIndex: () => number;
  goTo: (index: number, smooth?: boolean) => void;
  syncHeight: () => void;
  destroy: () => void;
}

function renderDotsInto(host: HTMLElement, total: number, activeIndex: number, onPick: (idx: number) => void): void {
  host.replaceChildren();
  if (total <= 1) return;
  const maxVisible = 7;
  let start = 0;
  let end = total;
  if (total > maxVisible) {
    start = Math.max(0, Math.min(activeIndex - 3, total - maxVisible));
    end = start + maxVisible;
  }
  for (let i = start; i < end; i++) {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = "sb-mobile-swipe-dot" + (i === activeIndex ? " is-active" : "");
    dot.setAttribute("aria-label", `第 ${i + 1} 项`);
    dot.setAttribute("aria-selected", String(i === activeIndex));
    dot.onclick = () => onPick(i);
    host.appendChild(dot);
  }
}

export function attachMobileSwipeTrack(options: AttachSwipeTrackOptions): SwipePagerController {
  const { track, slides, dotsHost, onIndexChange } = options;
  const total = slides.length;
  let currentIndex = Math.max(0, Math.min(options.initialIndex ?? 0, Math.max(0, total - 1)));
  let scrollTimer: number | null = null;
  let initSyncTimer: number | null = null;
  let programmaticTarget: number | null = null;
  let programmaticUntil = 0;
  let programmaticClearTimer: number | null = null;
  let ro: ResizeObserver | null = null;

  const clearProgrammaticLock = () => {
    programmaticTarget = null;
    programmaticUntil = 0;
    if (programmaticClearTimer !== null) {
      window.clearTimeout(programmaticClearTimer);
      programmaticClearTimer = null;
    }
  };

  const syncHeight = () => {
    const activeSlide = slides[currentIndex];
    if (!activeSlide || !activeSlide.isConnected) return;
    const h = Math.ceil(Math.max(activeSlide.offsetHeight || 0, activeSlide.getBoundingClientRect().height || 0));
    if (h > 40) track.style.height = `${h + 2}px`;
  };

  const syncDots = () => {
    if (!dotsHost) return;
    renderDotsInto(dotsHost, total, currentIndex, (idx) => goTo(idx, true));
  };

  const setActiveIndex = (idx: number, notify = true) => {
    const clamped = Math.max(0, Math.min(idx, Math.max(0, total - 1)));
    const changed = clamped !== currentIndex;
    currentIndex = clamped;
    syncDots();
    requestAnimationFrame(syncHeight);
    if (notify && changed) onIndexChange?.(currentIndex);
  };

  const getSlideLeft = (idx: number): number => {
    const slide = slides[idx];
    if (slide && slide.isConnected) {
      if (slide.offsetParent === track) return slide.offsetLeft;
      const tr = track.getBoundingClientRect();
      const sr = slide.getBoundingClientRect();
      return Math.max(0, Math.round(sr.left - tr.left + track.scrollLeft));
    }
    return idx * (track.clientWidth || 1);
  };

  const goTo = (idx: number, smooth = true) => {
    const clamped = Math.max(0, Math.min(idx, Math.max(0, total - 1)));
    if (scrollTimer !== null) {
      window.clearTimeout(scrollTimer);
      scrollTimer = null;
    }
    clearProgrammaticLock();
    setActiveIndex(clamped, true);

    const targetLeft = getSlideLeft(clamped);
    // iOS WKWebView 在 scroll-snap-type: x mandatory !important 下会吞掉或弹回程序化滚动，
    // 必须先用 !important 临时关闭 scroll-snap，精准落位后再恢复，确保点击顶部页签 100% 同步不串页
    programmaticTarget = clamped;
    programmaticUntil = Date.now() + 260;
    setCssPropImportant(track, "scroll-snap-type", "none", "important");
    track.scrollLeft = targetLeft;
    // 下一帧二次校验位置并恢复原生手势 scroll-snap（兼顾外层 is-finance-exclusive 切换引起的布局回流）
    requestAnimationFrame(() => {
      const verifiedLeft = getSlideLeft(clamped);
      if (Math.abs(track.scrollLeft - verifiedLeft) > 1) {
        track.scrollLeft = verifiedLeft;
      }
      syncHeight();
      requestAnimationFrame(() => {
        track.style.removeProperty("scroll-snap-type");
      });
    });
    programmaticClearTimer = window.setTimeout(() => {
      track.style.removeProperty("scroll-snap-type");
      clearProgrammaticLock();
      syncHeight();
    }, 280);
  };

  const onScroll = () => {
    if (programmaticTarget !== null) {
      const targetLeft = getSlideLeft(programmaticTarget);
      if (Math.abs(track.scrollLeft - targetLeft) <= 3) {
        clearProgrammaticLock();
        syncHeight();
        return;
      }
      if (Date.now() < programmaticUntil) {
        return;
      }
      clearProgrammaticLock();
    }
    if (scrollTimer !== null) window.clearTimeout(scrollTimer);
    scrollTimer = window.setTimeout(() => {
      scrollTimer = null;
      if (programmaticTarget !== null && Date.now() < programmaticUntil) return;
      const sl = track.scrollLeft;
      let nearest = 0;
      let bestDist = Infinity;
      for (let i = 0; i < total; i++) {
        const d = Math.abs(sl - getSlideLeft(i));
        if (d < bestDist) {
          bestDist = d;
          nearest = i;
        }
      }
      setActiveIndex(nearest, true);
    }, 110);
  };
  track.addEventListener("scroll", onScroll, { passive: true });
  const onTouchStartUnlock = () => {
    if (programmaticTarget !== null) clearProgrammaticLock();
  };
  track.addEventListener("touchstart", onTouchStartUnlock, { passive: true });

  // 桌面鼠标 / DevTools Responsive 拖拽兼容（真实触摸走浏览器原生 60fps scroll-snap）
  let dragActive = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragStartScroll = 0;
  let dragAxis: "x" | "y" | null = null;

  const onPointerDown = (ev: PointerEvent) => {
    if (ev.pointerType === "touch" || ev.button !== 0) return;
    const el = ev.target as HTMLElement | null;
    if (el && el.closest("input, textarea, select, a")) return;
    dragActive = true;
    dragAxis = null;
    dragStartX = ev.clientX;
    dragStartY = ev.clientY;
    dragStartScroll = track.scrollLeft;
  };
  const onPointerMove = (ev: PointerEvent) => {
    if (!dragActive || ev.pointerType === "touch") return;
    const dx = ev.clientX - dragStartX;
    const dy = ev.clientY - dragStartY;
    if (!dragAxis) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      dragAxis = Math.abs(dx) >= Math.abs(dy) ? "x" : "y";
    }
    if (dragAxis === "x") {
      applyCssProps(track, { "scroll-snap-type": "none" });
      track.scrollLeft = dragStartScroll - dx;
    }
  };
  const onPointerUp = (ev: PointerEvent) => {
    if (!dragActive || ev.pointerType === "touch") return;
    const dx = ev.clientX - dragStartX;
    const wasX = dragAxis === "x";
    dragActive = false;
    dragAxis = null;
    applyCssProps(track, { "scroll-snap-type": "" });
    if (!wasX) return;
    const w = track.clientWidth || 1;
    const threshold = Math.min(48, w * 0.14);
    let target = currentIndex;
    if (dx < -threshold && currentIndex < total - 1) target = currentIndex + 1;
    else if (dx > threshold && currentIndex > 0) target = currentIndex - 1;
    goTo(target, true);
  };

  track.addEventListener("pointerdown", onPointerDown);
  track.addEventListener("pointermove", onPointerMove);
  track.addEventListener("pointerup", onPointerUp);
  track.addEventListener("pointercancel", onPointerUp);

  if (typeof ResizeObserver !== "undefined") {
    ro = new ResizeObserver(() => syncHeight());
    slides.forEach((s) => ro?.observe(s));
  }

  syncDots();
  requestAnimationFrame(() => {
    if (currentIndex > 0 && track.clientWidth > 0) {
      track.scrollLeft = getSlideLeft(currentIndex);
    }
    syncHeight();
  });
  initSyncTimer = window.setTimeout(() => {
    initSyncTimer = null;
    syncHeight();
  }, 80);

  return {
    getIndex: () => currentIndex,
    goTo,
    syncHeight,
    destroy: () => {
      if (scrollTimer !== null) window.clearTimeout(scrollTimer);
      if (initSyncTimer !== null) window.clearTimeout(initSyncTimer);
      clearProgrammaticLock();
      ro?.disconnect();
      track.removeEventListener("scroll", onScroll);
      track.removeEventListener("touchstart", onTouchStartUnlock);
      track.removeEventListener("pointerdown", onPointerDown);
      track.removeEventListener("pointermove", onPointerMove);
      track.removeEventListener("pointerup", onPointerUp);
      track.removeEventListener("pointercancel", onPointerUp);
    },
  };
}

export interface MobileSwipePagerBuildOptions {
  slides: HTMLElement[];
  initialIndex?: number;
  showDots?: boolean;
  className?: string;
  onIndexChange?: (index: number) => void;
}

export function createMobileSwipePager(options: MobileSwipePagerBuildOptions): {
  element: HTMLElement;
  controller: SwipePagerController;
} {
  const wrap = document.createElement("div");
  wrap.className = "sb-mobile-swipe-pager" + (options.className ? ` ${options.className}` : "");

  const track = document.createElement("div");
  track.className = "sb-mobile-swipe-pager-track";
  options.slides.forEach((slide) => {
    slide.classList.add("sb-mobile-swipe-slide");
    track.appendChild(slide);
  });
  wrap.appendChild(track);

  let dotsHost: HTMLElement | null = null;
  if (options.showDots !== false && options.slides.length > 1) {
    dotsHost = document.createElement("div");
    dotsHost.className = "sb-mobile-swipe-dots";
    dotsHost.setAttribute("role", "tablist");
    dotsHost.setAttribute("aria-label", "左右滑动切换指示器");
    wrap.appendChild(dotsHost);
  }

  const controller = attachMobileSwipeTrack({
    track,
    slides: options.slides,
    initialIndex: options.initialIndex,
    dotsHost,
    onIndexChange: options.onIndexChange,
  });

  return { element: wrap, controller };
}

export interface CustomDropdownOption {
  value: string;
  label: string;
}

/**
 * 统一手账风格下拉选择组件（替代原生 select：无橙色焦点框、自带下拉箭头、优雅纸感浮层菜单）
 */
export function createUnifiedDropdown(options: {
  label?: string;
  items: CustomDropdownOption[];
  selectedValue: string;
  className?: string;
  onSelect: (value: string) => void;
}): HTMLElement {
  const wrap = document.createElement("div");
  wrap.className = "sb-unified-dropdown" + (options.className ? ` ${options.className}` : "");

  if (options.label) {
    const lbl = document.createElement("span");
    lbl.className = "sb-unified-dropdown-label";
    lbl.textContent = options.label;
    wrap.appendChild(lbl);
  }

  const field = document.createElement("div");
  field.className = "sb-unified-dropdown-field";

  const currentItem = options.items.find((it) => it.value === options.selectedValue) || options.items[0];
  const trigger = document.createElement("button");
  trigger.type = "button";
  trigger.className = "sb-unified-dropdown-trigger";
  trigger.setAttribute("aria-haspopup", "listbox");
  trigger.setAttribute("aria-expanded", "false");

  const textSpan = document.createElement("span");
  textSpan.className = "sb-unified-dropdown-value";
  textSpan.textContent = currentItem?.label || "";

  const chevron = document.createElement("span");
  chevron.className = "sb-unified-dropdown-chevron";
  chevron.setAttribute("aria-hidden", "true");
  setSafeHtml(chevron, '<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 8 4 4 4-4"/></svg>');

  trigger.append(textSpan, chevron);
  field.appendChild(trigger);

  const menu = document.createElement("div");
  menu.className = "sb-unified-dropdown-menu";
  menu.setAttribute("role", "listbox");

  const closeMenu = () => {
    wrap.classList.remove("is-open");
    trigger.setAttribute("aria-expanded", "false");
    document.removeEventListener("click", onOutsideClick, true);
  };
  const onOutsideClick = (ev: MouseEvent) => {
    if (!wrap.contains(ev.target as Node)) closeMenu();
  };

  options.items.forEach((item) => {
    const opt = document.createElement("button");
    opt.type = "button";
    opt.className = "sb-unified-dropdown-item" + (item.value === options.selectedValue ? " is-selected" : "");
    opt.setAttribute("role", "option");
    opt.setAttribute("aria-selected", String(item.value === options.selectedValue));
    const optLabel = document.createElement("span");
    optLabel.textContent = item.label;
    opt.appendChild(optLabel);
    if (item.value === options.selectedValue) {
      const check = document.createElement("span");
      check.className = "sb-unified-dropdown-check";
      check.textContent = "✓";
      opt.appendChild(check);
    }
    opt.onclick = (ev) => {
      ev.stopPropagation();
      closeMenu();
      if (item.value !== options.selectedValue) {
        options.onSelect(item.value);
      }
    };
    menu.appendChild(opt);
  });

  trigger.onclick = (ev) => {
    ev.stopPropagation();
    const opening = !wrap.classList.contains("is-open");
    if (opening) {
      wrap.classList.add("is-open");
      trigger.setAttribute("aria-expanded", "true");
      document.addEventListener("click", onOutsideClick, true);
    } else {
      closeMenu();
    }
  };

  field.appendChild(menu);
  wrap.appendChild(field);
  return wrap;
}
