/**
 * ============================================================================
 * 「有弹窗开着」的根节点状态标记与底层物理锁死
 * ============================================================================
 * 1. 弹窗打开时给根节点挂 `is-modal-open`：
 *    - 隐藏浮动专注球（龙珠）；
 *    - 底层页面根容器挂 `pointer-events: none !important; user-select: none;`
 *      从根源消灭底层元素的 :hover 与 cursor: pointer 手形光标。
 * 2. 弹窗从「打开 → 关闭」时：
 *    - 延迟 320ms 再解除底层容器的 `pointer-events: none`（通过 `is-modal-closing` 类）；
 *    - 同步触发 `armModalCloseClickSwallow(320)` 挂载 320ms 透明全屏拦截层，
 *      从物理上 100% 阻断关闭弹窗那一下穿透到底层按钮或输入框。
 * ============================================================================
 */

import {
  armModalCloseClickSwallow,
  disarmModalCloseClickSwallow,
  GHOST_CLICK_LOCK_MS,
} from '../modal-click-guard';

/** 所有会「盖住全屏」的弹窗遮罩层 / 门户 */
const MODAL_LAYER_SELECTOR = [
  '.capture-modal-backdrop',
  '.annual-editor-backdrop',
  '.month-goal-modal-overlay',
  '.trash-notice-modal-overlay',
  '.sb-mobile-edit-backdrop',
  '.decompose-portal',
  '.riyue-retro-confirm-overlay',
  '.week-overview-portal',
  '.flow-rule-portal',
  '.flow-reset-portal',
  '.glow-modal-backdrop',
  '.sky-station-backdrop',
  '.riyue-update-portal',
  '.studio-note-menu-portal',
  '.sb-modal-overlay',
].join(',');

export const MODAL_OPEN_CLASS = 'is-modal-open';
export const MODAL_CLOSING_CLASS = 'is-modal-closing';

export function hasOpenModalLayer(): boolean {
  if (typeof document === 'undefined') return false;
  return !!document.querySelector(MODAL_LAYER_SELECTOR);
}

export function syncModalOpenState(rootEl: HTMLElement | null | undefined): boolean {
  if (!rootEl) return false;
  const open = hasOpenModalLayer();
  if (rootEl.classList.contains(MODAL_OPEN_CLASS) !== open) {
    rootEl.classList.toggle(MODAL_OPEN_CLASS, open);
  }
  return open;
}

/** 安装监听（幂等调用安全），返回卸载函数 */
export function installModalOpenStateObserver(rootEl: HTMLElement | null | undefined): () => void {
  if (!rootEl || typeof document === 'undefined') return () => {};
  let wasOpen = hasOpenModalLayer();
  let closeUnlockTimer: number | null = null;

  const clearCloseLock = () => {
    if (closeUnlockTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(closeUnlockTimer);
      closeUnlockTimer = null;
    }
    rootEl.classList.remove(MODAL_CLOSING_CLASS);
  };

  const sync = () => {
    const open = syncModalOpenState(rootEl);
    if (open && !wasOpen) {
      // 有新弹窗打开：立即取消上一次关窗残留的 320ms 锁，确保新弹窗可立即交互
      clearCloseLock();
      disarmModalCloseClickSwallow();
    } else if (!open && wasOpen) {
      // 弹窗关闭：底层保持 pointer-events:none 延迟 320ms 再解除，并挂载 320ms 幽灵点击拦截层
      rootEl.classList.add(MODAL_CLOSING_CLASS);
      armModalCloseClickSwallow(GHOST_CLICK_LOCK_MS);
      if (closeUnlockTimer !== null && typeof window !== 'undefined') {
        window.clearTimeout(closeUnlockTimer);
      }
      if (typeof window !== 'undefined') {
        closeUnlockTimer = window.setTimeout(() => {
          closeUnlockTimer = null;
          rootEl.classList.remove(MODAL_CLOSING_CLASS);
        }, GHOST_CLICK_LOCK_MS);
      }
    }
    wasOpen = open;
  };

  // 性能优化：只在弹窗相关节点新增或移除时同步判定，跳过日常时钟跳动/待办渲染/打字等高频文本变动
  const mayAffectModal = (node: Node): boolean => {
    if (node.nodeType !== 1) return false;
    const el = node as Element;
    try {
      if (el.matches(MODAL_LAYER_SELECTOR)) return true;
      // 仅对可能包含弹窗层的容器节点（DIV / SECTION / DIALOG / ASIDE）做子树检查
      const tag = el.tagName;
      if ((tag === 'DIV' || tag === 'SECTION' || tag === 'DIALOG' || tag === 'ASIDE') && el.childElementCount > 0) {
        return !!el.querySelector(MODAL_LAYER_SELECTOR);
      }
    } catch (_) {}
    return false;
  };

  const observer = new MutationObserver((records) => {
    let relevant = false;
    for (let i = 0; i < records.length; i++) {
      const rec = records[i];
      if (!wasOpen) {
        for (let j = 0; j < rec.addedNodes.length; j++) {
          if (mayAffectModal(rec.addedNodes[j])) {
            relevant = true;
            break;
          }
        }
      } else {
        for (let j = 0; j < rec.removedNodes.length; j++) {
          if (mayAffectModal(rec.removedNodes[j])) {
            relevant = true;
            break;
          }
        }
        if (!relevant) {
          for (let j = 0; j < rec.addedNodes.length; j++) {
            if (mayAffectModal(rec.addedNodes[j])) {
              relevant = true;
              break;
            }
          }
        }
      }
      if (relevant) break;
    }
    if (relevant) sync();
  });
  observer.observe(document.body, { childList: true, subtree: true });
  sync();
  return () => {
    observer.disconnect();
    clearCloseLock();
  };
}
