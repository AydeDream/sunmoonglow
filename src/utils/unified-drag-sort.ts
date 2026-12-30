import { applyCssProps } from "./safe-dom";
/**
 * ============================================================================
 * 三端统一卡片拖拽排序引擎（电脑端 / 平板端 / 手机端共用一套底层逻辑）
 * ============================================================================
 * 彻底替代原生 HTML5 DnD 与割裂的触摸拖拽代码：
 *   - 鼠标端（电脑）：按下移动超过 5px 阈值进入拖拽态，不干扰单击/双击/内部按钮；
 *   - 触控端（平板 & 手机）：长按 250ms（期间移动 ≤ 8px）激活拖拽态，激活后通过
 *     { passive: false } 的 touchmove 阻断原生滚动，松手立即恢复；
 *   - 动态坐标命中：每帧实时读取 getBoundingClientRect() 中线，绝不缓存静态坐标；
 *   - 边缘自动滚动：进入可滚动容器上下 56px 热区启动 rAF 变速滚动，每帧同步重算落点；
 *   - 支持跨区投递（如月日程拖至左侧月目标自动关联）；
 *   - 退出/失焦/卸载 100% 销毁浮层、停止 rAF、解绑监听，松手吞掉残余 click。
 * ============================================================================
 */

export interface SortableListConfig {
  /** 列表名称（用于调试与标识） */
  name: string;
  /** 列表容器选择器 */
  listSelector: string;
  /** 可拖拽条目选择器 */
  itemSelector: string;
  /** 读取条目唯一 ID */
  getItemId: (itemEl: HTMLElement) => string;
  /** 拖拽排序落位回调（orderedIds 为当前可视列表中按 DOM 顺序排列的完整 ID 列表） */
  onReorder: (draggedId: string, orderedIds: string[], listEl: HTMLElement) => void;
  /** 可选：跨容器投递目标选择器（如把月日程拖到月目标卡片上） */
  crossTargetSelector?: string;
  /** 可选：读取跨容器投递目标 ID */
  getCrossTargetId?: (targetEl: HTMLElement) => string;
  /** 可选：跨容器投递回调 */
  onCrossDrop?: (draggedId: string, targetId: string) => void;
  /** 可选：过滤不可拖拽的条目（如正在内联编辑态的卡片） */
  canDragItem?: (itemEl: HTMLElement) => boolean;
  /** 可选：跨列表连带拖拽区域选择器（如四象限的每个象限容器），允许拖入任意同类列表并精准落位 */
  connectedZoneSelector?: string;
  /** 可选：从命中的区域容器解析出实际列表元素（默认取匹配的 listSelector） */
  getListFromZone?: (zoneEl: HTMLElement) => HTMLElement | null;
}

export interface UnifiedDragSortController {
  cancel: () => void;
  isDragging: () => boolean;
  isClickSuppressed: () => boolean;
  destroy: () => void;
}

const MOUSE_DRAG_THRESHOLD = 5;
const TOUCH_LONG_PRESS_MS = 250;
const TOUCH_MOVE_TOLERANCE = 8;
const AUTO_SCROLL_EDGE = 56;
const CLICK_SUPPRESS_MS = 320;
const IGNORE_TARGET_SELECTOR = 'button, a, input, textarea, select, [contenteditable="true"], [data-no-drag]';

/**
 * 纯函数：基于唯一 ID 将可视列表的新顺序精确写回原完整数组（兼容筛选视图，绝不按 DOM 下标错位 splice）
 */
export function reorderItemsByOrderedIds<T extends { id?: any }>(
  fullList: T[],
  orderedVisibleIds: string[],
): boolean {
  if (!Array.isArray(fullList) || !orderedVisibleIds.length) return false;
  const visibleSet = new Set(orderedVisibleIds);
  const slots: number[] = [];
  fullList.forEach((item, idx) => {
    if (visibleSet.has(String(item?.id ?? ''))) {
      slots.push(idx);
    }
  });
  const byId = new Map<string, T>(fullList.map((item) => [String(item?.id ?? ''), item]));
  const reordered = orderedVisibleIds.map((id) => byId.get(id)).filter((x): x is T => Boolean(x));
  if (reordered.length !== slots.length) return false;
  const changed = slots.some((slot, i) => String(fullList[slot]?.id ?? '') !== String(reordered[i]?.id ?? ''));
  if (!changed) return false;
  slots.forEach((slot, i) => {
    fullList[slot] = reordered[i];
  });
  return true;
}

/**
 * 向上遍历找到真正负责纵向滚动的容器（桌面端可能是列表本身，手机/平板端可能是 .view-content 或 scrollingElement）
 */
function findScrollableContainer(listEl: HTMLElement, rootEl: HTMLElement): HTMLElement {
  let cur: HTMLElement | null = listEl;
  while (cur && cur !== document.body && cur !== document.documentElement) {
    try {
      const style = window.getComputedStyle(cur);
      const oy = style.overflowY;
      if ((oy === 'auto' || oy === 'scroll' || oy === 'overlay') && cur.scrollHeight > cur.clientHeight + 2) {
        return cur;
      }
    } catch (_) {}
    cur = cur.parentElement;
  }
  const viewContent = rootEl.closest<HTMLElement>('.view-content');
  if (viewContent && viewContent.scrollHeight > viewContent.clientHeight + 2) {
    return viewContent;
  }
  return (document.scrollingElement as HTMLElement) || listEl;
}

function getScrollTop(sc: HTMLElement): number {
  if (sc === document.scrollingElement || sc === document.documentElement || sc === document.body) {
    return window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0;
  }
  return sc.scrollTop;
}

function scrollByDelta(sc: HTMLElement, dy: number): boolean {
  const before = getScrollTop(sc);
  if (sc === document.scrollingElement || sc === document.documentElement || sc === document.body) {
    window.scrollBy(0, dy);
  } else {
    sc.scrollTop += dy;
  }
  return getScrollTop(sc) !== before;
}

export function installUnifiedDragSort(
  rootEl: HTMLElement,
  configs: SortableListConfig[],
  getActiveSkin: () => string,
): UnifiedDragSortController {
  interface DragSession {
    cfg: SortableListConfig;
    card: HTMLElement;
    listEl: HTMLElement;
    scrollEl: HTMLElement;
    itemId: string;
    pointerId: number;
    isTouch: boolean;
    startX: number;
    startY: number;
    offsetX: number;
    offsetY: number;
    lastClientX: number;
    lastClientY: number;
    active: boolean;
    timer: number | null;
    placeholder: HTMLElement | null;
    ghost: HTMLElement | null;
    rafId: number | null;
    hoveredCrossEl: HTMLElement | null;
    hoveredZoneEl: HTMLElement | null;
    activeListEl: HTMLElement;
  }

  let session: DragSession | null = null;
  let suppressClickUntil = 0;

  const clearCrossHighlight = (s: DragSession | null) => {
    if (s?.hoveredCrossEl) {
      s.hoveredCrossEl.classList.remove('is-schedule-drop-target');
      s.hoveredCrossEl = null;
    }
    if (s?.hoveredZoneEl) {
      s.hoveredZoneEl.classList.remove('is-connected-drop-target');
      s.hoveredZoneEl = null;
    }
    rootEl.querySelectorAll('.is-schedule-drop-target').forEach((el) => el.classList.remove('is-schedule-drop-target'));
    rootEl.querySelectorAll('.is-connected-drop-target').forEach((el) => el.classList.remove('is-connected-drop-target'));
  };

  const findConnectedZoneAt = (cfg: SortableListConfig, clientX: number, clientY: number): HTMLElement | null => {
    if (!cfg.connectedZoneSelector) return null;
    const candidates = Array.from(rootEl.querySelectorAll<HTMLElement>(cfg.connectedZoneSelector));
    for (const el of candidates) {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom) {
        return el;
      }
    }
    return null;
  };

  const findCrossTargetAt = (cfg: SortableListConfig, clientX: number, clientY: number): HTMLElement | null => {
    if (!cfg.crossTargetSelector) return null;
    const candidates = Array.from(rootEl.querySelectorAll<HTMLElement>(cfg.crossTargetSelector));
    for (const el of candidates) {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom) {
        return el;
      }
    }
    return null;
  };

  const updateDropPosition = (clientX: number, clientY: number) => {
    const s = session;
    if (!s || !s.active || !s.placeholder) return;

    // 1. 若支持跨容器投递（例如把月日程拖到月目标卡片上），优先判定是否悬停在跨容器目标上
    const crossEl = findCrossTargetAt(s.cfg, clientX, clientY);
    if (crossEl) {
      if (s.hoveredCrossEl !== crossEl) {
        clearCrossHighlight(s);
        s.hoveredCrossEl = crossEl;
        crossEl.classList.add('is-schedule-drop-target');
      }
      // 保持原列表占位高度不变（仅弱化透明度），避免跨目标移动时原列表上下跳动闪烁
      applyCssProps(s.placeholder, { "opacity": '0.22' });
      return;
    }
    if (s.hoveredCrossEl) {
      clearCrossHighlight(s);
    }

    // 若配置了跨容器投递且指针已明显离开原列表水平范围（如向左拖向月度目标列、经过卡片缝隙），
    // 冻结原列表占位位置，不再来回重排原列表，彻底杜绝闪烁
    if (s.cfg.crossTargetSelector && !s.cfg.connectedZoneSelector) {
      const listRect = s.listEl.getBoundingClientRect();
      if (clientX < listRect.left - 12 || clientX > listRect.right + 12) {
        applyCssProps(s.placeholder, { "opacity": '0.22' });
        return;
      }
    }
    applyCssProps(s.placeholder, { "opacity": '' });

    // 2. 若配置了跨列表连带拖拽区域（如四象限），实时切换目标列表并高亮当前象限
    let targetList = s.activeListEl || s.listEl;
    if (s.cfg.connectedZoneSelector) {
      const zoneEl = findConnectedZoneAt(s.cfg, clientX, clientY);
      if (zoneEl) {
        const resolvedList = s.cfg.getListFromZone
          ? s.cfg.getListFromZone(zoneEl)
          : (zoneEl.matches(s.cfg.listSelector) ? zoneEl : zoneEl.querySelector<HTMLElement>(s.cfg.listSelector));
        if (resolvedList) {
          targetList = resolvedList;
          s.activeListEl = resolvedList;
        }
        if (s.hoveredZoneEl !== zoneEl) {
          if (s.hoveredZoneEl) s.hoveredZoneEl.classList.remove('is-connected-drop-target');
          s.hoveredZoneEl = zoneEl;
          zoneEl.classList.add('is-connected-drop-target');
        }
      }
    }

    // 3. 实时读取当前目标列表可视条目 getBoundingClientRect() 中线，绝不缓存静态坐标
    const siblings = Array.from(targetList.children).filter(
      (el): el is HTMLElement =>
        el instanceof HTMLElement
        && el !== s.card
        && el !== s.placeholder
        && el.matches(s.cfg.itemSelector),
    );
    let insertBeforeEl: HTMLElement | null = null;
    for (const el of siblings) {
      const r = el.getBoundingClientRect();
      if (r.height <= 0) continue;
      if (clientY < r.top + r.height / 2) {
        insertBeforeEl = el;
        break;
      }
    }
    if (insertBeforeEl) {
      if (s.placeholder.parentElement !== targetList || s.placeholder.nextElementSibling !== insertBeforeEl) {
        targetList.insertBefore(s.placeholder, insertBeforeEl);
      }
    } else if (s.placeholder.parentElement !== targetList || targetList.lastElementChild !== s.placeholder) {
      targetList.appendChild(s.placeholder);
    }
  };

  const tickAutoScroll = () => {
    const s = session;
    if (!s || !s.active) return;

    // 每帧动态重查可滚容器（防止视口变化后容器切换）
    const sc = s.scrollEl;
    const isDoc = sc === document.scrollingElement || sc === document.documentElement || sc === document.body;
    const scRect = isDoc
      ? { top: 0, bottom: window.innerHeight }
      : sc.getBoundingClientRect();
    const visibleTop = Math.max(0, scRect.top);
    const visibleBottom = Math.min(window.innerHeight, scRect.bottom);

    let dy = 0;
    if (s.lastClientY < visibleTop + AUTO_SCROLL_EDGE) {
      const ratio = Math.min(1, Math.max(0, (visibleTop + AUTO_SCROLL_EDGE - s.lastClientY) / AUTO_SCROLL_EDGE));
      dy = -Math.max(4, Math.round(ratio * 16));
    } else if (s.lastClientY > visibleBottom - AUTO_SCROLL_EDGE) {
      const ratio = Math.min(1, Math.max(0, (s.lastClientY - (visibleBottom - AUTO_SCROLL_EDGE)) / AUTO_SCROLL_EDGE));
      dy = Math.max(4, Math.round(ratio * 16));
    }

    if (dy !== 0) {
      const scrolled = scrollByDelta(sc, dy);
      if (scrolled) {
        updateDropPosition(s.lastClientX, s.lastClientY);
      }
    }

    s.rafId = window.requestAnimationFrame(tickAutoScroll);
  };

  const finishDrag = (commit: boolean) => {
    const s = session;
    if (!s) return;
    session = null;

    if (s.timer !== null) {
      window.clearTimeout(s.timer);
      s.timer = null;
    }
    if (s.rafId !== null) {
      window.cancelAnimationFrame(s.rafId);
      s.rafId = null;
    }
    try { s.card.releasePointerCapture(s.pointerId); } catch (_) {}

    window.removeEventListener('pointermove', onPointerMove, true);
    window.removeEventListener('pointerup', onPointerUp, true);
    window.removeEventListener('pointercancel', onPointerCancel, true);
    window.removeEventListener('touchend', onTouchEnd, true);
    window.removeEventListener('touchcancel', onTouchCancel, true);
    window.removeEventListener('keydown', onKeyDown, true);
    window.removeEventListener('blur', onWindowBlur);

    const crossTargetEl = s.hoveredCrossEl;
    clearCrossHighlight(s);

    if (!s.active) return;

    let handledCross = false;
    if (commit && crossTargetEl && s.cfg.onCrossDrop && s.cfg.getCrossTargetId) {
      const targetId = s.cfg.getCrossTargetId(crossTargetEl);
      if (targetId) {
        handledCross = true;
        s.placeholder?.remove();
        s.ghost?.remove();
        s.card.classList.remove('is-drag-source-hidden');
        s.listEl.classList.remove('is-studio-reordering', 'is-unified-reordering');
        document.body.classList.remove('is-unified-card-dragging');
        suppressClickUntil = Date.now() + CLICK_SUPPRESS_MS;
        s.cfg.onCrossDrop(s.itemId, targetId);
        return;
      }
    }

    let orderedIds: string[] | null = null;
    const dropListEl = (s.placeholder && s.placeholder.parentElement instanceof HTMLElement)
      ? s.placeholder.parentElement
      : s.listEl;
    if (commit && !handledCross && s.placeholder && (dropListEl === s.listEl || !!s.cfg.connectedZoneSelector)) {
      const ids: string[] = [];
      Array.from(dropListEl.children).forEach((child) => {
        if (child === s.placeholder) {
          ids.push(s.itemId);
        } else if (child instanceof HTMLElement && child !== s.card && child.matches(s.cfg.itemSelector)) {
          const id = s.cfg.getItemId(child);
          if (id) ids.push(id);
        }
      });
      orderedIds = ids;
    }

    s.placeholder?.remove();
    s.ghost?.remove();
    s.card.classList.remove('is-drag-source-hidden');
    s.listEl.classList.remove('is-studio-reordering', 'is-unified-reordering');
    document.body.classList.remove('is-unified-card-dragging');
    suppressClickUntil = Date.now() + CLICK_SUPPRESS_MS;

    if (orderedIds && orderedIds.length > 0) {
      s.cfg.onReorder(s.itemId, orderedIds, dropListEl);
    }
  };

  const activateDrag = () => {
    const s = session;
    if (!s || s.active) return;
    s.active = true;
    if (s.timer !== null) {
      window.clearTimeout(s.timer);
      s.timer = null;
    }
    if (s.isTouch) {
      try { (navigator as any).vibrate?.(12); } catch (_) {}
    }

    const rect = s.card.getBoundingClientRect();
    const activeSkin = getActiveSkin();

    const placeholder = document.createElement('div');
    placeholder.className = 'studio-drag-placeholder unified-drag-placeholder';
    placeholder.style.height = `${Math.max(44, Math.round(rect.height))}px`;
    s.card.parentElement?.insertBefore(placeholder, s.card);

    const ghost = s.card.cloneNode(true) as HTMLElement;
    ghost.classList.remove('is-drag-source-hidden', 'is-dragging', 'is-goal-dragging');
    ghost.classList.add('studio-drag-ghost', 'unified-drag-ghost');
    ghost.dataset.skin = activeSkin;
    if (activeSkin === 'lunar' || activeSkin === 'vinyl') {
      ghost.setAttribute('data-riyue-theme', activeSkin);
    }
    ghost.style.width = `${Math.round(rect.width)}px`;
    ghost.style.height = `${Math.round(rect.height)}px`;
    ghost.style.left = `${Math.round(rect.left)}px`;
    ghost.style.top = `${Math.round(rect.top)}px`;
    document.body.appendChild(ghost);

    s.card.classList.add('is-drag-source-hidden');
    s.listEl.classList.add('is-studio-reordering', 'is-unified-reordering');
    document.body.classList.add('is-unified-card-dragging');
    s.placeholder = placeholder;
    s.ghost = ghost;

    if (!s.isTouch) {
      try { s.card.setPointerCapture(s.pointerId); } catch (_) {}
    }
    s.rafId = window.requestAnimationFrame(tickAutoScroll);
  };

  const matchConfig = (target: HTMLElement | null): { cfg: SortableListConfig; card: HTMLElement; listEl: HTMLElement; itemId: string } | null => {
    if (!target || target.closest(IGNORE_TARGET_SELECTOR)) return null;
    for (const cfg of configs) {
      const card = target.closest<HTMLElement>(cfg.itemSelector);
      if (!card) continue;
      if (cfg.canDragItem && !cfg.canDragItem(card)) continue;
      const listEl = card.closest<HTMLElement>(cfg.listSelector);
      if (!listEl) continue;
      const itemId = cfg.getItemId(card);
      if (!itemId) continue;
      return { cfg, card, listEl, itemId };
    }
    return null;
  };

  const onTouchMove = (e: TouchEvent) => {
    const s = session;
    if (!s || !s.isTouch) return;
    const touch = Array.from(e.touches).find((t) => t.identifier === s.pointerId) || e.touches[0];
    if (!touch) return;
    s.lastClientX = touch.clientX;
    s.lastClientY = touch.clientY;

    if (!s.active) {
      if (Math.hypot(touch.clientX - s.startX, touch.clientY - s.startY) > TOUCH_MOVE_TOLERANCE) {
        finishDrag(false);
      }
      return;
    }

    if (e.cancelable) e.preventDefault();
    if (s.ghost) {
      s.ghost.style.left = `${Math.round(touch.clientX - s.offsetX)}px`;
      s.ghost.style.top = `${Math.round(touch.clientY - s.offsetY)}px`;
    }
    updateDropPosition(touch.clientX, touch.clientY);
  };

  const onTouchEnd = () => {
    if (!session || !session.isTouch) return;
    finishDrag(session.active);
  };

  const onTouchCancel = () => {
    if (!session || !session.isTouch) return;
    finishDrag(false);
  };

  const onPointerMove = (e: PointerEvent) => {
    const s = session;
    if (!s || s.isTouch || e.pointerId !== s.pointerId) return;
    s.lastClientX = e.clientX;
    s.lastClientY = e.clientY;
    const dx = e.clientX - s.startX;
    const dy = e.clientY - s.startY;
    if (!s.active) {
      if (Math.hypot(dx, dy) >= MOUSE_DRAG_THRESHOLD) {
        activateDrag();
      } else {
        return;
      }
    }
    if (e.cancelable) e.preventDefault();
    if (s.ghost) {
      s.ghost.style.left = `${Math.round(e.clientX - s.offsetX)}px`;
      s.ghost.style.top = `${Math.round(e.clientY - s.offsetY)}px`;
    }
    updateDropPosition(e.clientX, e.clientY);
  };

  const onPointerUp = (e: PointerEvent) => {
    if (!session || session.isTouch || e.pointerId !== session.pointerId) return;
    finishDrag(session.active);
  };

  const onPointerCancel = (e: PointerEvent) => {
    if (!session || session.isTouch || e.pointerId !== session.pointerId) return;
    finishDrag(false);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') finishDrag(false);
  };

  const onWindowBlur = () => {
    finishDrag(false);
  };

  // 鼠标端：按下移动超过 5px 即启动拖拽
  const onRootPointerDown = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    const matched = matchConfig(e.target as HTMLElement | null);
    if (!matched) return;
    finishDrag(false);

    const rect = matched.card.getBoundingClientRect();
    session = {
      cfg: matched.cfg,
      card: matched.card,
      listEl: matched.listEl,
      scrollEl: findScrollableContainer(matched.listEl, rootEl),
      itemId: matched.itemId,
      pointerId: e.pointerId,
      isTouch: false,
      startX: e.clientX,
      startY: e.clientY,
      offsetX: e.clientX - rect.left,
      offsetY: e.clientY - rect.top,
      lastClientX: e.clientX,
      lastClientY: e.clientY,
      active: false,
      timer: null,
      placeholder: null,
      ghost: null,
      rafId: null,
      hoveredCrossEl: null,
      hoveredZoneEl: null,
      activeListEl: matched.listEl,
    };
    window.addEventListener('pointermove', onPointerMove, { capture: true, passive: false });
    window.addEventListener('pointerup', onPointerUp, true);
    window.addEventListener('pointercancel', onPointerCancel, true);
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('blur', onWindowBlur);
  };

  // 触控端（平板 & 手机）：长按 250ms（移动 ≤ 8px）激活拖拽
  const onRootTouchStart = (e: TouchEvent) => {
    if (e.touches.length !== 1) return;
    const matched = matchConfig(e.target as HTMLElement | null);
    if (!matched) return;
    finishDrag(false);

    const touch = e.touches[0];
    const rect = matched.card.getBoundingClientRect();
    session = {
      cfg: matched.cfg,
      card: matched.card,
      listEl: matched.listEl,
      scrollEl: findScrollableContainer(matched.listEl, rootEl),
      itemId: matched.itemId,
      pointerId: touch.identifier,
      isTouch: true,
      startX: touch.clientX,
      startY: touch.clientY,
      offsetX: touch.clientX - rect.left,
      offsetY: touch.clientY - rect.top,
      lastClientX: touch.clientX,
      lastClientY: touch.clientY,
      active: false,
      timer: window.setTimeout(() => activateDrag(), TOUCH_LONG_PRESS_MS),
      placeholder: null,
      ghost: null,
      rafId: null,
      hoveredCrossEl: null,
      hoveredZoneEl: null,
      activeListEl: matched.listEl,
    };
    window.addEventListener('touchend', onTouchEnd, true);
    window.addEventListener('touchcancel', onTouchCancel, true);
    window.addEventListener('blur', onWindowBlur);
  };

  // 松手后 320ms 内捕获吞掉残余 click，防止误打开卡片或误点内部按钮
  const onSuppressClickCapture = (e: MouseEvent) => {
    if (!suppressClickUntil) return;
    if (Date.now() > suppressClickUntil) {
      suppressClickUntil = 0;
      return;
    }
    suppressClickUntil = 0;
    if (e.cancelable) e.preventDefault();
    e.stopPropagation();
    try { (e as any).stopImmediatePropagation?.(); } catch (_) {}
  };

  rootEl.addEventListener('pointerdown', onRootPointerDown);
  rootEl.addEventListener('touchstart', onRootTouchStart, { passive: true });
  rootEl.addEventListener('touchmove', onTouchMove, { capture: true, passive: false });
  rootEl.addEventListener('click', onSuppressClickCapture, true);

  return {
    cancel: () => finishDrag(false),
    isDragging: () => !!session?.active,
    isClickSuppressed: () => Date.now() < suppressClickUntil,
    destroy: () => {
      finishDrag(false);
      suppressClickUntil = 0;
      rootEl.removeEventListener('pointerdown', onRootPointerDown);
      rootEl.removeEventListener('touchstart', onRootTouchStart);
      rootEl.removeEventListener('touchmove', onTouchMove, true);
      rootEl.removeEventListener('click', onSuppressClickCapture, true);
    },
  };
}
