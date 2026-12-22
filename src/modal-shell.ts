/**
 * ============================================================================
 * 统一弹窗组件（Modal Shell）
 * ============================================================================
 * 所有弹窗共享四个行为。每个行为 = 一个开关 + 一个独立函数，彼此不依赖：
 *
 *   ① BLUR              背景统一模糊          applyBackdropBlur()
 *   ② CENTER            统一居中（内容区）     syncModalCenterOffset()
 *   ③ DRAG              可拖拽                draggable-modal.ts（已存在，本文件只做标记）
 *   ④ NO_AUTO_KEYBOARD  打开时不弹键盘        suppressAutoKeyboard()
 *
 * 【怎么删功能】
 *   - 停用：把下面 MODAL_SHELL 里对应开关改成 false → 该函数第一行就 return，零副作用。
 *   - 彻底删除：
 *       ① 背景模糊   删开关 BLUR + 删 applyBackdropBlur() + 删 CSS 里 .is-modal-blurred 那段
 *       ② 居中       删开关 CENTER + 删 syncModalCenterOffset() + 删 CSS 里「统一居中」那段
 *       ③ 拖拽       删开关 DRAG + 删 CSS 里 .is-dragging-modal 那条 cursor 规则
 *       ④ 不弹键盘   删开关 NO_AUTO_KEYBOARD + 删 suppressAutoKeyboard() 及其调用
 *
 * ============================================================================
 */

export const MODAL_SHELL = {
  /** ① 所有弹窗打开时，背景统一模糊 */
  BLUR: true,
  /** ② 所有弹窗统一居中于「右侧内容区」（左侧有导航栏，视口居中会偏左） */
  CENTER: true,
  /** ③ 所有弹窗可拖拽（拖拽实现仍在 draggable-modal.ts） */
  DRAG: true,
  /** ④ 平板 / 手机：弹窗打开时不自动弹键盘，只有点输入框才弹 */
  NO_AUTO_KEYBOARD: true,
};

/** 参与统一管理的弹窗容器 */
const PANEL_SELECTOR = [
  ".glow-modal",
  ".capture-modal",
  ".decompose-modal",
  "[data-modal-editor='1'].annual-map-v4-editor",
  ".riyue-retro-confirm-card",
  ".flow-rule-modal",
].join(",");

/** 弹窗遮罩层（模糊加在这里，弹窗本体不动） */
const BACKDROP_SELECTOR = [
  ".glow-modal-backdrop",
  ".capture-modal-backdrop",
  ".decompose-portal",
  ".riyue-retro-confirm-overlay",
  ".annual-editor-backdrop",
].join(",");

/** 触屏端（平板 / 手机）：这两端才有软键盘 */
function isTouchLayout(): boolean {
  if (typeof document === "undefined") return false;
  const b = document.body.classList;
  return b.contains("sb-phone-mode") || b.contains("sb-tablet-mode");
}

/** 当前是否是会弹出软键盘的输入元素 */
function isTextField(el: Element | null): el is HTMLElement {
  if (!el) return false;
  return /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName);
}

/**
 * ① 背景统一模糊
 * 给遮罩层加一个 class，实际模糊规则在 CSS 的 .is-modal-blurred。
 */
export function applyBackdropBlur(backdrop: Element | null | undefined): void {
  if (!MODAL_SHELL.BLUR || !backdrop) return;
  backdrop.classList.add("is-modal-blurred");
}

/**
 * ② 统一居中
 * 视口中心相对内容区是偏左的（左侧有导航栏），所以算出内容区中心与视口中心的差值，
 * 写进 --modal-center-dx，所有弹窗的 CSS 都用 left: calc(50% + var(--modal-center-dx)) 居中。
 * 这样导航栏宽度、窗口宽度怎么变都自动跟着。
 */
let _lastModalCenterDx: number | null = null;

function applyModalCenterDx(dx: number): void {
  if (_lastModalCenterDx === dx) return;
  _lastModalCenterDx = dx;
  document.documentElement.style.setProperty("--modal-center-dx", `${dx}px`);
  // 兼容历史变量名（新建灵感 / 年度目标曾各自用过）
  document.documentElement.style.setProperty("--capture-modal-dx", `${dx}px`);
}

export function syncModalCenterOffset(): void {
  if (!MODAL_SHELL.CENTER) return;
  try {
    const root = document.querySelector<HTMLElement>(".istarry-v5-root");
    const content = root?.querySelector<HTMLElement>(".pixel-inner-container")
      || root?.querySelector<HTMLElement>(".wp-capture-wrap")
      || document.querySelector<HTMLElement>(".pixel-inner-container");
    const vw = window.innerWidth || document.documentElement.clientWidth || 0;
    if (!content || vw <= 0) {
      applyModalCenterDx(0);
      return;
    }
    const r = content.getBoundingClientRect();
    // 内容区异常（未布局 / 比视口还宽）时退回 0，避免把弹窗推到屏幕外
    if (r.width < 160 || r.width > vw + 2) {
      applyModalCenterDx(0);
      return;
    }
    const dx = Math.round(r.left + r.width / 2 - vw / 2);
    applyModalCenterDx(dx);
  } catch (_) { /* 布局未就绪时忽略 */ }
}

/**
 * ④ 打开弹窗不自动弹键盘
 * 平板 / 手机上有两种来源会导致「弹窗一出现键盘就冒出来」：
 *   1) 渲染后代码主动 focus() 输入框
 *   2) 浏览器/iOS 对 autofocus 的延迟聚焦
 * 这里在弹窗出现后连续几个时间点把焦点收回，覆盖 iOS 的延迟聚焦；
 * 之后用户主动点输入框，键盘照常弹出（不在事件里拦截任何点击）。
 */
export function suppressAutoKeyboard(panel: Element | null): void {
  if (!MODAL_SHELL.NO_AUTO_KEYBOARD) return;
  if (!isTouchLayout()) return;

  const kill = () => {
    const ae = document.activeElement;
    if (!isTextField(ae)) return;
    if (panel && !panel.contains(ae)) return;
    try { ae.blur(); } catch (_) {}
  };

  kill();
  if (typeof requestAnimationFrame === "function") requestAnimationFrame(kill);
  window.setTimeout(kill, 60);
  // iOS 的自动聚焦有时晚到 200ms 之后
  window.setTimeout(kill, 260);
}

/** 对新出现的弹窗应用统一行为 */
function initPanel(panel: Element, seen: WeakSet<Element>): void {
  if (seen.has(panel)) return;
  seen.add(panel);
  const backdrop = panel.closest(BACKDROP_SELECTOR) || panel.parentElement;
  applyBackdropBlur(backdrop);
  suppressAutoKeyboard(panel);
}

/**
 * 挂载统一弹窗组件。
 * 用 MutationObserver 覆盖所有弹窗（包括 portal 到 body 的拆解窗、确认窗），
 * 不需要在每个弹窗的创建处逐个调用。
 * 返回卸载函数。
 */
export function setupModalShell(): () => void {
  const seen = new WeakSet<Element>();

  // 性能优化：绝不可能是弹窗容器的叶子/行内标签直接跳过，避免日常打字/列表渲染触发全子树 querySelectorAll
  const SKIP_TAGS = new Set([
    "SPAN", "B", "I", "STRONG", "EM", "SMALL", "MARK", "CODE", "PRE", "BR", "HR",
    "IMG", "SVG", "PATH", "CIRCLE", "RECT", "LINE", "POLYLINE", "POLYGON", "G",
    "P", "A", "BUTTON", "INPUT", "TEXTAREA", "LABEL", "OPTION", "LI", "TR", "TD", "TH",
  ]);

  const scan = (node: ParentNode) => {
    try {
      if (node instanceof Element) {
        if (SKIP_TAGS.has(node.tagName) && node.childElementCount === 0) return;
        if (node.matches(PANEL_SELECTOR)) initPanel(node, seen);
        if (node.childElementCount === 0) return;
      }
      node.querySelectorAll?.(PANEL_SELECTOR).forEach((el) => initPanel(el, seen));
    } catch (_) {}
  };

  syncModalCenterOffset();
  scan(document);

  const pendingScan = new Set<Element>();
  let scanRaf: number | null = null;
  const flushScan = () => {
    scanRaf = null;
    if (pendingScan.size === 0) return;
    const batch = Array.from(pendingScan);
    pendingScan.clear();
    for (const el of batch) {
      if (el.isConnected) scan(el);
    }
  };
  const mo = new MutationObserver((records) => {
    for (const rec of records) {
      if (rec.type === "attributes") {
        const el = rec.target as Element;
        // <details> 每次重新展开都要重新压制一次键盘
        if (el.matches(PANEL_SELECTOR) && (el as HTMLDetailsElement).open) {
          seen.delete(el);
          initPanel(el, seen);
        }
        continue;
      }
      rec.addedNodes.forEach((n) => {
        if (n.nodeType === 1) pendingScan.add(n as Element);
      });
    }
    if (pendingScan.size > 0 && scanRaf === null) {
      scanRaf = window.requestAnimationFrame(flushScan);
    }
  });
  mo.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["open", "data-modal-editor"],
  });

  let relayoutRaf: number | null = null;
  const relayout = () => {
    if (relayoutRaf !== null) return;
    relayoutRaf = window.requestAnimationFrame(() => {
      relayoutRaf = null;
      syncModalCenterOffset();
    });
  };
  window.addEventListener("resize", relayout);
  window.addEventListener("orientationchange", relayout);

  return () => {
    if (relayoutRaf !== null) {
      window.cancelAnimationFrame(relayoutRaf);
      relayoutRaf = null;
    }
    if (scanRaf !== null) {
      window.cancelAnimationFrame(scanRaf);
      scanRaf = null;
    }
    pendingScan.clear();
    mo.disconnect();
    window.removeEventListener("resize", relayout);
    window.removeEventListener("orientationchange", relayout);
  };
}
