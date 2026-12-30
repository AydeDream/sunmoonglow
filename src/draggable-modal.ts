import { applyCssProps, setCssPropImportant } from "./utils/safe-dom";
/**
 * 所有可拖动弹窗的统一规则：在原有定位/transform 基础上叠加指针位移。
 * 拖动过程只用 transform（GPU 合成、不触发重排，丝滑跟手），不改 left/top，也不改 position，
 * 因此不受父级滚动容器、软键盘、居中 transform 的干扰。按下不位移；结束后释放指针。
 */
export interface DraggableOptions {
  threshold?: number;
  boundsPadding?: number;
  handleSelector?: string;
  onDragStart?: (panel: HTMLElement) => void;
  onDragEnd?: (panel: HTMLElement) => void;
}

export function bindUniversalDraggable(root: HTMLElement, options: DraggableOptions = {}): () => void {
  // 默认阈值 4px，严格遵循 DESIGN-CONTRACT M-04 规约（按下不位移，禁止 0 阈值）
  const threshold = options.threshold ?? 4;
  const padding = options.boundsPadding ?? 16;
  // 顶部安全线兜底 96px（Obsidian 顶栏），实际以内容区/topbar 实测值为准
  const topPadding = Math.max(padding, 96);
  const handleSelector = options.handleSelector ?? '[data-capture-modal-drag-handle], [data-drag-handle], [data-annual-drag-handle], [data-plan-drawer-drag], [data-one-line-plan-drag], [data-universal-drag], .plan-drawer-header';
  const panelSelector = '[data-draggable-panel], .capture-modal, .annual-map-v4-editor[data-modal-editor="1"], .month-plan-drawer-panel, .plan-drawer-panel, .one-line-plan-dialog, .is-draggable-panel';
  let cleanupActive: (() => void) | null = null;

  const isTouchNoDrag = (): boolean =>
    typeof document !== 'undefined'
    && (document.body.classList.contains('sb-phone-mode') || document.body.classList.contains('sb-tablet-mode'));

  const onDown = (event: PointerEvent) => {
    if (isTouchNoDrag()) return;
    if (event.button !== 0) return;
    const target = event.target as HTMLElement;
    if (!target || target.closest('button, input, select, textarea, a, [data-no-drag]')) return;
    const handle = target.closest<HTMLElement>(handleSelector);
    const panel = handle?.closest<HTMLElement>(panelSelector);
    if (!handle || !panel) return;
    cleanupActive?.();

    const pointerId = event.pointerId;
    const startX = event.clientX;
    const startY = event.clientY;
    const rect = panel.getBoundingClientRect();
    const panelW = rect.width;
    const panelH = rect.height;
    // 计算「可活动区域」：优先用插件内容区（位于左侧导航栏右侧），四边都贴着内容区边界。
    let areaLeft = padding;
    let areaRight = window.innerWidth - padding;
    let areaTop = 0;
    let areaBottom = window.innerHeight - padding;
    try {
      const host = panel.closest<HTMLElement>('.pixel-inner-container')
        || document.querySelector<HTMLElement>('.istarry-v5-root .pixel-inner-container')
        || panel.closest<HTMLElement>('.view-content, .workspace-leaf-content, .workspace-leaf');
      if (host) {
        const hr = host.getBoundingClientRect();
        if (hr.width > 120 && hr.height > 120) {
          areaLeft = Math.max(hr.left, 0) + padding;
          areaRight = Math.min(hr.right, window.innerWidth) - padding;
          areaTop = Math.max(hr.top, 0);
          areaBottom = Math.min(hr.bottom, window.innerHeight) - padding;
        }
      }
    } catch (_) {}
    // 顶部安全线：抬到插件 topbar 下沿那条分界线之下（内容区顶边与 topbar 下沿取更靠下者）
    let panelTopLimit = Math.max(areaTop, topPadding);
    try {
      const topbar = document.querySelector<HTMLElement>('.istarry-v5-root .topbar, .topbar');
      if (topbar) {
        const bottom = topbar.getBoundingClientRect().bottom;
        if (bottom > 0) panelTopLimit = Math.max(panelTopLimit, bottom + 8);
      }
    } catch (_) {}

    // 位移用「累加变量」维护，不写 left/top：
    // 弹窗可能是 fixed + transform 居中，也可能是 relative/flex 居中；
    // 对 relative 元素写 left/top 会以自身原位置为基准偏移（位置翻倍），
    // 所以统一只用 transform 叠加 —— 两种定位都安全，且 GPU 合成不重排，拖动丝滑。
    const storedBase = panel.dataset.shellDragBase;
    const rawBase = storedBase !== undefined ? storedBase : getComputedStyle(panel).transform;
    const baseTransform = rawBase === 'none' ? '' : rawBase;
    panel.dataset.shellDragBase = baseTransform;
    const accX = Number(panel.dataset.shellDragX) || 0;
    const accY = Number(panel.dataset.shellDragY) || 0;
    // 基准位置 = 当前视觉位置 − 已累计位移，用于边界计算
    const baseLeft = rect.left - accX;
    const baseTop = rect.top - accY;
    const priorTransition = panel.style.getPropertyValue('transition');
    const priorPriority = panel.style.getPropertyPriority('transition');
    const priorAnimation = panel.style.getPropertyValue('animation');
    const priorAnimationPriority = panel.style.getPropertyPriority('animation');
    let moved = false;
    let lastCdx = 0;
    let lastCdy = 0;
    let dragRafId: number | null = null;

    const flushDragTransform = () => {
      dragRafId = null;
      panel.style.setProperty(
        'transform',
        `${baseTransform} translate3d(${Math.round(accX + lastCdx)}px, ${Math.round(accY + lastCdy)}px, 0)`.trim(),
        'important',
      );
    };

    const onMove = (move: PointerEvent) => {
      if (move.pointerId !== pointerId) return;
      const dx = move.clientX - startX;
      const dy = move.clientY - startY;
      if (!moved) {
        if (Math.hypot(dx, dy) < threshold) return;
        moved = true;
        panel.classList.add('is-dragging-modal');
        // 拖动期间关掉背景模糊并启用 GPU 合成层：杜绝高刷屏（120Hz iPad/Mac）掉帧
        document.body.classList.add('is-dragging-any-modal');
        applyCssProps(document.body, { "cursor": 'grabbing' });
        applyCssProps(handle, { "cursor": 'grabbing' });
        applyCssProps(panel, { "will-change": 'transform' });
        setCssPropImportant(panel, 'transition', 'none', 'important');
        setCssPropImportant(panel, 'animation', 'none', 'important');
        options.onDragStart?.(panel);
      }
      // 四边统一约束：左不出内容区、右不出内容区、上不越过分界线、下不出内容区
      const curLeft = baseLeft + accX;
      const curTop = baseTop + accY;
      lastCdx = Math.max(areaLeft - curLeft, Math.min(areaRight - (curLeft + panelW), dx));
      lastCdy = Math.max(panelTopLimit - curTop, Math.min(areaBottom - (curTop + panelH), dy));
      // 按显示器刷新率 rAF 合帧写入 transform，避免单帧多次冗余样式重算
      if (dragRafId === null) {
        dragRafId = window.requestAnimationFrame(flushDragTransform);
      }
      move.preventDefault();
    };

    const stop = (up?: PointerEvent) => {
      if (up && up.pointerId !== pointerId) return;
      if (dragRafId !== null) {
        window.cancelAnimationFrame(dragRafId);
        dragRafId = null;
        if (moved) flushDragTransform();
      }
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
      try { handle.releasePointerCapture(pointerId); } catch (_) {}
      panel.classList.remove('is-dragging-modal');
      applyCssProps(panel, { "will-change": '' });
      document.body.classList.remove('is-dragging-any-modal');
      applyCssProps(document.body, { "cursor": '' });
      applyCssProps(handle, { "cursor": '' });
      if (priorTransition) panel.style.setProperty('transition', priorTransition, priorPriority);
      else panel.style.removeProperty('transition');
      if (priorAnimation) panel.style.setProperty('animation', priorAnimation, priorAnimationPriority);
      else panel.style.removeProperty('animation');
      if (moved) {
        // 累计位移记在 dataset 上：下一次拖动从「CSS 基准 + 累计值」继续，不会层层叠加漂移；
        // 不写 left/top，因此兼容 fixed 居中与 relative/flex 居中两种弹窗。
        panel.dataset.shellDragX = String(Math.round(accX + lastCdx));
        panel.dataset.shellDragY = String(Math.round(accY + lastCdy));
        // 抬手产生的那次 click 是拖动尾巴：拖到边界被夹住时手指可能已在弹窗外，
        // 不打戳的话弹窗会被当成「点了空白」直接关掉。
        document.documentElement.dataset.modalDragAt = String(Date.now());
        options.onDragEnd?.(panel);
      }
      if (cleanupActive === stop) cleanupActive = null;
    };
    cleanupActive = stop;
    try { handle.setPointerCapture(pointerId); } catch (_) {}
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
    event.preventDefault();
  };
  root.addEventListener('pointerdown', onDown);
  return () => { cleanupActive?.(); root.removeEventListener('pointerdown', onDown); };
}

export function makeDraggable(panel: HTMLElement, handle?: HTMLElement): void {
  if (
    typeof document !== 'undefined'
    && (document.body.classList.contains('sb-phone-mode') || document.body.classList.contains('sb-tablet-mode'))
  ) return;
  const dragHandle = handle || panel.querySelector<HTMLElement>('header') || panel;
  dragHandle.setAttribute('data-drag-handle', 'true');
  panel.setAttribute('data-draggable-panel', 'true');
}
