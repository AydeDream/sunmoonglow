/**
 * ============================================================================
 * 弹窗「点空白/关闭」防点击穿透 + 移动端/平板端「收起软键盘」防穿透拦截
 * ============================================================================
 * 1. 弹窗关闭幽灵点击（Ghost Click）物理拦截：
 *    - 弹窗关闭后延迟 320ms 解除拦截，并挂载 320ms 透明全屏拦截层 + 文档捕获锁，
 *      拦截 pointerdown / pointerup / mousedown / mouseup / touchstart / touchend / click，
 *      从物理上 100% 阻断点击穿透与底层误触。
 * 2. 移动端 / 平板端收起软键盘防穿透：
 *    - 当焦点在 input / textarea / [contenteditable="true"] 时，点击外部非输入区
 *      （且非配套格式工具栏）仅收起键盘（blur），并加 320ms 捕获拦截锁吞掉后续 click。
 * ============================================================================
 */

/** 弹窗关闭 & 键盘收起后的幽灵点击拦截窗口（ms） */
export const GHOST_CLICK_LOCK_MS = 320;

const GHOST_SHIELD_ID = 'riyue-modal-ghost-shield';

let armedUntil = 0;
let shieldTimer: number | null = null;
let kbDismissLockUntil = 0;

/** 弹窗本体 / 遮罩 / 浮层内部：这些位置的点击照常放行（不写祖先限定，编辑待办卡是挂在 body 上的） */
const MODAL_SCOPE = [
  // 工作台
  '.capture-modal',
  '.capture-modal-backdrop',
  '.decompose-modal',
  '.decompose-portal',
  '.annual-map-v4-editor',
  '.annual-editor-backdrop',
  '.month-goal-modal',
  '.month-goal-modal-overlay',
  '.sb-mobile-edit-sheet',
  '.sb-mobile-edit-backdrop',
  '.riyue-retro-confirm-card',
  '.riyue-retro-confirm-overlay',
  '.trash-notice-modal',
  '.trash-notice-modal-overlay',
  '.week-overview-modal',
  '.week-overview-portal',
  '.flow-rule-modal',
  '.flow-rule-portal',
  '.flow-reset-modal',
  '.flow-reset-portal',
  '.glow-modal',
  '.glow-modal-backdrop',
  '.sky-station-popover',
  '.sky-station-backdrop',
  '.riyue-update-portal',
  '.studio-note-menu-portal',
  // 智慧书房
  '.sb-modal-overlay',
  '.sb-modal',
  '.sb-reader-lightbox',
  '.sb-memory-panel',
  '.sb-hl-menu',
  // Obsidian 原生弹窗（书房书本对话框等）
  '.modal-container',
  '.modal-bg',
].join(',');

/** 合法的编辑区配套格式工具栏与颜色浮层（点击这些按钮时不能收起键盘或拦截） */
const EDITOR_TOOLBAR_EXEMPT_SELECTOR = [
  '.studio-markdown-toolbar',
  '.studio-color-palette',
  '.studio-color-popover',
  '.studio-palette-popover',
  '[data-studio-format]',
  '[data-studio-font]',
  '[data-studio-color]',
  '[data-studio-color-menu]',
  '[data-studio-painter]',
  '[data-studio-hide-keyboard]',
].join(',');

const NON_TEXT_INPUT_TYPES = new Set([
  'button',
  'submit',
  'reset',
  'checkbox',
  'radio',
  'range',
  'color',
  'file',
  'hidden',
  'image',
]);

function swallowEvent(ev: Event): void {
  if (ev.cancelable) ev.preventDefault();
  ev.stopPropagation();
  try { (ev as any).stopImmediatePropagation?.(); } catch (_) { /* 老内核无此方法 */ }
}

function removeGhostShield(): void {
  if (shieldTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(shieldTimer);
    shieldTimer = null;
  }
  if (typeof document === 'undefined') return;
  document.getElementById(GHOST_SHIELD_ID)?.remove();
}

function mountGhostShield(durationMs: number): void {
  if (typeof document === 'undefined' || typeof window === 'undefined' || !document.body) return;
  let shield = document.getElementById(GHOST_SHIELD_ID);
  if (!shield) {
    shield = document.createElement('div');
    shield.id = GHOST_SHIELD_ID;
    shield.setAttribute('aria-hidden', 'true');
    shield.style.cssText = [
      'position:fixed',
      'inset:0',
      'z-index:2147483640',
      'background:transparent',
      'cursor:default',
      'pointer-events:auto',
      'touch-action:none',
      'user-select:none',
      '-webkit-user-select:none',
    ].join(';');
    for (const evt of SWALLOW_EVENTS) {
      shield.addEventListener(evt, swallowEvent, { passive: false });
    }
    document.body.appendChild(shield);
  }
  if (shieldTimer !== null) {
    window.clearTimeout(shieldTimer);
  }
  shieldTimer = window.setTimeout(() => {
    shieldTimer = null;
    document.getElementById(GHOST_SHIELD_ID)?.remove();
  }, durationMs);
}

/** 弹窗关闭时上膛 320ms 幽灵点击拦截 + 透明全屏物理拦截层 */
export function armModalCloseClickSwallow(durationMs: number = GHOST_CLICK_LOCK_MS): void {
  const ms = Math.max(GHOST_CLICK_LOCK_MS, durationMs);
  armedUntil = Math.max(armedUntil, Date.now() + ms);
  mountGhostShield(ms);
}

/** 主动解除（例如新弹窗立刻打开或关窗动作被取消时） */
export function disarmModalCloseClickSwallow(): void {
  armedUntil = 0;
  removeGhostShield();
}

const onSwallowCapture = (ev: Event): void => {
  if (!armedUntil) return;
  if (Date.now() > armedUntil) {
    armedUntil = 0;
    return;
  }
  // 合成事件（例如程序主动派发给遮罩执行关闭的 MouseEvent）放行
  if (!ev.isTrusted) return;

  const target = ev.target as Element | null;
  if (target && target.id !== GHOST_SHIELD_ID && typeof target.closest === 'function' && target.closest(MODAL_SCOPE)) {
    // 点在尚存的弹窗本体 / 遮罩上，交回原逻辑处理
    return;
  }
  swallowEvent(ev);
};

function isTouchDeviceLayout(): boolean {
  if (typeof document === 'undefined' || !document.body) return false;
  const cl = document.body.classList;
  return cl.contains('sb-phone-mode') || cl.contains('sb-tablet-mode');
}

function isFocusedTextEditable(el: Element | null): el is HTMLElement {
  if (!el || !(el instanceof HTMLElement)) return false;
  if (!el.closest('.istarry-v5-root, ' + MODAL_SCOPE)) return false;
  if (el.tagName === 'TEXTAREA') return true;
  if (el.tagName === 'INPUT') {
    const type = ((el as HTMLInputElement).type || 'text').toLowerCase();
    return !NON_TEXT_INPUT_TYPES.has(type);
  }
  return el.isContentEditable || el.getAttribute('contenteditable') === 'true';
}

function isEditableTarget(target: Element | null): boolean {
  if (!target || typeof target.closest !== 'function') return false;
  const editable = target.closest('input, textarea, [contenteditable="true"]');
  if (editable) {
    if (editable.tagName === 'INPUT') {
      const type = ((editable as HTMLInputElement).type || 'text').toLowerCase();
      return !NON_TEXT_INPUT_TYPES.has(type);
    }
    return true;
  }
  // 点在包裹文本输入框的 <label> 上时，同样视为切换输入目标
  const label = target.closest('label');
  if (label) {
    const inner = label.querySelector('input, textarea, [contenteditable="true"]');
    if (inner) {
      if (inner.tagName === 'INPUT') {
        const type = ((inner as HTMLInputElement).type || 'text').toLowerCase();
        return !NON_TEXT_INPUT_TYPES.has(type);
      }
      return true;
    }
  }
  return false;
}

const KB_TAP_MOVE_THRESHOLD = 8;
let pendingKbDismiss: {
  activeEl: HTMLElement;
  startX: number;
  startY: number;
  moved: boolean;
} | null = null;

function readEventPoint(ev: Event): { x: number; y: number } | null {
  if ('touches' in ev && (ev as TouchEvent).touches.length > 0) {
    const t = (ev as TouchEvent).touches[0];
    return { x: t.clientX, y: t.clientY };
  }
  if ('changedTouches' in ev && (ev as TouchEvent).changedTouches.length > 0) {
    const t = (ev as TouchEvent).changedTouches[0];
    return { x: t.clientX, y: t.clientY };
  }
  if ('clientX' in ev && typeof (ev as PointerEvent).clientX === 'number') {
    return { x: (ev as PointerEvent).clientX, y: (ev as PointerEvent).clientY };
  }
  return null;
}

// 1) 按下阶段（touchstart / pointerdown）：绝不 preventDefault 阻断原生滚动！
//    仅登记潜在的「点击收起键盘」候选；若目标是另一个输入框或配套格式栏，直接放行切换焦点。
const onKeyboardDismissDown = (ev: Event): void => {
  if (!ev.isTrusted || !isTouchDeviceLayout()) return;

  if (kbDismissLockUntil && Date.now() <= kbDismissLockUntil) {
    swallowEvent(ev);
    return;
  }

  const active = document.activeElement;
  if (!isFocusedTextEditable(active)) {
    pendingKbDismiss = null;
    return;
  }

  const target = ev.target as Element | null;
  if (!target || typeof target.closest !== 'function') {
    pendingKbDismiss = null;
    return;
  }

  // 点在当前聚焦的输入框内部 → 正常移动光标/选字
  if (active === target || active.contains(target)) {
    pendingKbDismiss = null;
    return;
  }

  // 点在另一个文本输入框（如从 A 输入框切换到 B 输入框）→ 直接放行，不收起键盘
  if (isEditableTarget(target)) {
    pendingKbDismiss = null;
    return;
  }

  // 点在编辑区配套的格式工具栏 / 调色浮层 → 正常触发格式操作
  if (target.closest(EDITOR_TOOLBAR_EXEMPT_SELECTOR)) {
    pendingKbDismiss = null;
    return;
  }

  const pt = readEventPoint(ev);
  if (!pt) {
    pendingKbDismiss = null;
    return;
  }

  pendingKbDismiss = {
    activeEl: active,
    startX: pt.x,
    startY: pt.y,
    moved: false,
  };
};

// 2) 移动阶段（touchmove / pointermove）：位移超过 8px 即判定为滚动手势，立即取消收起键盘判定，放行原生滚动
const onKeyboardDismissMove = (ev: Event): void => {
  if (!pendingKbDismiss || pendingKbDismiss.moved) return;
  const pt = readEventPoint(ev);
  if (!pt) return;
  if (Math.hypot(pt.x - pendingKbDismiss.startX, pt.y - pendingKbDismiss.startY) > KB_TAP_MOVE_THRESHOLD) {
    pendingKbDismiss.moved = true;
    pendingKbDismiss = null;
  }
};

// 3) 抬起阶段（touchend / pointerup）：仅当是原地轻点（非滚动）时，才收起键盘并加 320ms 捕获锁吞掉紧随其后的 click
const onKeyboardDismissUp = (ev: Event): void => {
  if (!ev.isTrusted || !isTouchDeviceLayout()) return;

  if (kbDismissLockUntil && Date.now() <= kbDismissLockUntil) {
    swallowEvent(ev);
    return;
  }

  const pending = pendingKbDismiss;
  pendingKbDismiss = null;
  if (!pending || pending.moved) return;

  const pt = readEventPoint(ev);
  if (pt && Math.hypot(pt.x - pending.startX, pt.y - pending.startY) > KB_TAP_MOVE_THRESHOLD) {
    return;
  }

  // 确认当前仍是聚焦编辑态（且没有因为外部动作已经失焦）
  const active = document.activeElement;
  if (!isFocusedTextEditable(active)) return;

  swallowEvent(ev);
  kbDismissLockUntil = Date.now() + GHOST_CLICK_LOCK_MS;
  try { active.blur(); } catch (_) {}
};

const onKeyboardDismissFollowup = (ev: Event): void => {
  if (!kbDismissLockUntil) return;
  if (Date.now() > kbDismissLockUntil) {
    kbDismissLockUntil = 0;
    return;
  }
  if (!ev.isTrusted) return;
  swallowEvent(ev);
};

let installed = false;
const SWALLOW_EVENTS = ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'click'] as const;
const KB_DOWN_EVENTS = ['pointerdown', 'touchstart'] as const;
const KB_MOVE_EVENTS = ['pointermove', 'touchmove'] as const;
const KB_UP_EVENTS = ['pointerup', 'touchend'] as const;
const KB_FOLLOWUP_EVENTS = ['mousedown', 'mouseup', 'click'] as const;

/** 安装拦截器（幂等，工作台与书房都调用一次） */
export function installModalClickGuard(): void {
  if (installed || typeof document === 'undefined') return;
  installed = true;
  // 1. 弹窗关闭幽灵点击拦截
  for (const evt of SWALLOW_EVENTS) {
    document.addEventListener(evt, onSwallowCapture, { capture: true, passive: false });
  }
  // 2. 移动端 / 平板端收起软键盘防穿透拦截（区分轻点与滚动，放行输入框之间切换）
  for (const evt of KB_DOWN_EVENTS) {
    document.addEventListener(evt, onKeyboardDismissDown, { capture: true, passive: false });
  }
  for (const evt of KB_MOVE_EVENTS) {
    document.addEventListener(evt, onKeyboardDismissMove, { capture: true, passive: true });
  }
  for (const evt of KB_UP_EVENTS) {
    document.addEventListener(evt, onKeyboardDismissUp, { capture: true, passive: false });
  }
  for (const evt of KB_FOLLOWUP_EVENTS) {
    document.addEventListener(evt, onKeyboardDismissFollowup, { capture: true, passive: false });
  }
}

/** 卸载拦截器（插件 onunload 时调用，避免热重载残留监听） */
export function uninstallModalClickGuard(): void {
  if (!installed || typeof document === 'undefined') return;
  installed = false;
  armedUntil = 0;
  kbDismissLockUntil = 0;
  pendingKbDismiss = null;
  removeGhostShield();
  for (const evt of SWALLOW_EVENTS) {
    document.removeEventListener(evt, onSwallowCapture, true);
  }
  for (const evt of KB_DOWN_EVENTS) {
    document.removeEventListener(evt, onKeyboardDismissDown, true);
  }
  for (const evt of KB_MOVE_EVENTS) {
    document.removeEventListener(evt, onKeyboardDismissMove, true);
  }
  for (const evt of KB_UP_EVENTS) {
    document.removeEventListener(evt, onKeyboardDismissUp, true);
  }
  for (const evt of KB_FOLLOWUP_EVENTS) {
    document.removeEventListener(evt, onKeyboardDismissFollowup, true);
  }
}
