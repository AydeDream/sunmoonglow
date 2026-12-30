import { setCssTextSafe, setSafeHtml } from "./utils/safe-dom";
import { sunMoonLogoSvg } from "./brand-logo";
import { bindUniversalDraggable } from "./draggable-modal";

export interface RetroConfirmOptions {
  title: string;
  badge?: string;
  message?: string;
  items?: string[];
  question?: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
  parentEl?: HTMLElement;
}

/**
 * 日月同辉专属复古像素实体微质感确认弹窗
 * 全面替代浏览器原生 window.confirm 与 Obsidian 默认紫色弹窗
 * 严格遵循 DESIGN-CONTRACT.md 弹窗规约（无暗色遮罩、居中、可拖动、4px阈值防抖）
 */
export function showRetroConfirm(options: RetroConfirmOptions): Promise<boolean> {
  return new Promise<boolean>((resolve) => {
    // 智能定位宿主窗口：优先挂载到调用元素所在的窗口/文档（杜绝弹在背景主窗口而被设置模态窗遮挡）
    const targetDoc = options.parentEl?.ownerDocument || (typeof activeDocument !== "undefined" ? activeDocument : document);
    const activeRoot = targetDoc.querySelector<HTMLElement>(".istarry-v5-root");
    const activeSkin = activeRoot?.dataset.skin || "pixel";
    const overlay = targetDoc.createElement("div");
    overlay.className = "glow-modal-backdrop riyue-retro-confirm-overlay istarry-v5-root";
    overlay.dataset.skin = activeSkin;
    if (activeSkin === "lunar" || activeSkin === "vinyl") {
      overlay.setAttribute("data-riyue-theme", activeSkin);
    }
    setCssTextSafe(overlay, `
      position: fixed;
      inset: 0;
      z-index: 2147483647;
      background: transparent;
      -webkit-backdrop-filter: blur(6px);
      backdrop-filter: blur(6px);
      display: flex;
      align-items: flex-start;
      justify-content: center;
      padding: clamp(56px, 9vh, 110px) 20px 20px;
      box-sizing: border-box;
      pointer-events: auto;
    `);

    const card = targetDoc.createElement("div");
    card.className = "glow-modal riyue-retro-confirm-card is-draggable-panel";
    card.setAttribute("data-size", "sm");
    card.setAttribute("role", "dialog");
    card.setAttribute("aria-modal", "true");
    card.setAttribute("data-draggable-panel", "true");
    setCssTextSafe(card, `
      width: 100%;
      max-width: 440px;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      box-sizing: border-box;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "PingFang SC", sans-serif;
      margin: auto;
    `);

    // 头部（天体 Logo + 标题，支持拖动）
    const header = targetDoc.createElement("div");
    header.className = "glow-modal-head";
    header.setAttribute("data-drag-handle", "true");
    setCssTextSafe(header, `padding: 14px 18px;`);

    const leftGroup = targetDoc.createElement("div");
    setCssTextSafe(leftGroup, `display: flex; align-items: center; gap: 10px; flex: 1; min-width: 0;`);

    const logoWrap = targetDoc.createElement("div");
    setCssTextSafe(logoWrap, `display: inline-flex; flex-shrink: 0;`);
    setSafeHtml(logoWrap, sunMoonLogoSvg("confirm-modal-logo", 26));

    const titleBox = targetDoc.createElement("div");
    setCssTextSafe(titleBox, `display: flex; align-items: center; gap: 8px; flex: 1; min-width: 0;`);

    const titleEl = targetDoc.createElement("span");
    setCssTextSafe(titleEl, `font-size: 15px; font-weight: 800; color: var(--glow-modal-ink, #2a233c);`);
    titleEl.textContent = options.title;
    titleBox.appendChild(titleEl);

    if (options.badge) {
      const badgeEl = targetDoc.createElement("span");
      badgeEl.className = "glow-tag";
      badgeEl.setAttribute("data-variant", "warm");
      badgeEl.setAttribute("data-size", "sm");
      badgeEl.textContent = options.badge;
      titleBox.appendChild(badgeEl);
    }

    leftGroup.appendChild(logoWrap);
    leftGroup.appendChild(titleBox);

    const closeXBtn = targetDoc.createElement("button");
    closeXBtn.type = "button";
    closeXBtn.className = "glow-modal-close";
    closeXBtn.setAttribute("data-no-drag", "true");
    closeXBtn.setAttribute("aria-label", "关闭");
    closeXBtn.textContent = "×";

    header.appendChild(leftGroup);
    header.appendChild(closeXBtn);
    card.appendChild(header);

    // 内容主体
    const body = targetDoc.createElement("div");
    body.className = "glow-modal-body";
    setCssTextSafe(body, `padding: 16px 20px; display: flex; flex-direction: column; gap: 12px;`);

    const hasItems = Array.isArray(options.items) && options.items.length > 0;
    const hasMessage = !!options.message;

    if (hasItems || hasMessage) {
      const noteBox = targetDoc.createElement("div");
      noteBox.className = "glow-card";
      noteBox.setAttribute("data-variant", "section");
      setCssTextSafe(noteBox, `
        padding: 12px 14px;
        font-size: 12.5px;
        line-height: 1.6;
        color: var(--glow-modal-ink, #2a233c);
      `);

      if (hasItems) {
        for (const it of options.items!) {
          const row = targetDoc.createElement("div");
          setCssTextSafe(row, "display: flex; gap: 6px; margin-bottom: 5px;");
          const bullet = targetDoc.createElement("span");
          setCssTextSafe(bullet, "color: #e87622; flex-shrink: 0;");
          bullet.textContent = "✦";
          const txt = targetDoc.createElement("span");
          txt.textContent = String(it ?? "");
          row.appendChild(bullet);
          row.appendChild(txt);
          noteBox.appendChild(row);
        }
      } else if (hasMessage) {
        noteBox.textContent = options.message!;
      }
      body.appendChild(noteBox);
    }

    // 提问文案
    if (options.question) {
      const qEl = targetDoc.createElement("div");
      setCssTextSafe(qEl, `
        font-size: 13px;
        font-weight: 800;
        color: ${options.danger !== false ? "#e87622" : "var(--glow-modal-ink, #2a233c)"};
        text-align: center;
        line-height: 1.5;
      `);
      qEl.textContent = options.question;
      body.appendChild(qEl);
    }

    card.appendChild(body);

    // 底部操作按钮
    const btnRow = targetDoc.createElement("div");
    btnRow.className = "glow-modal-foot";
    setCssTextSafe(btnRow, `padding: 12px 20px; justify-content: flex-end; gap: 10px;`);

    const cancelBtn = targetDoc.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "gradient-glow-btn";
    cancelBtn.setAttribute("data-variant", "secondary");
    cancelBtn.setAttribute("data-size", "sm");
    cancelBtn.setAttribute("data-particle", "off");
    cancelBtn.textContent = options.cancelText || "取消";

    const isDanger = options.danger !== false;
    const confirmBtn = targetDoc.createElement("button");
    confirmBtn.type = "button";
    confirmBtn.className = "gradient-glow-btn";
    confirmBtn.setAttribute("data-variant", isDanger ? "danger" : "primary");
    confirmBtn.setAttribute("data-size", "sm");
    confirmBtn.setAttribute("data-particle", "off");
    confirmBtn.textContent = options.confirmText || (isDanger ? "确认终止" : "确定");

    let unbindDrag: (() => void) | null = null;
    const cleanup = (confirmed: boolean) => {
      try { unbindDrag?.(); } catch (_) {}
      document.removeEventListener("keydown", keyHandler);
      overlay.remove();
      resolve(confirmed);
    };

    const keyHandler = (e: KeyboardEvent) => {
      if (e.key === "Escape") cleanup(false);
      if (e.key === "Enter") cleanup(true);
    };

    cancelBtn.onclick = () => cleanup(false);
    closeXBtn.onclick = () => cleanup(false);
    confirmBtn.onclick = () => cleanup(true);
    overlay.onclick = (e) => {
      if (e.target === overlay) cleanup(false);
    };

    btnRow.appendChild(cancelBtn);
    btnRow.appendChild(confirmBtn);
    card.appendChild(btnRow);
    overlay.appendChild(card);
    targetDoc.body.appendChild(overlay);

    // 绑定通用实体拖动逻辑（严格按照 DESIGN-CONTRACT M-03~M-05，4px 阈值防位移）
    unbindDrag = bindUniversalDraggable(overlay, {
      threshold: 4,
      boundsPadding: 12,
      handleSelector: '[data-drag-handle]'
    });

    document.addEventListener("keydown", keyHandler);
    confirmBtn.focus({ preventScroll: true });
  });
}

// 挂载到 window，方便任意模块全局直接调用
if (typeof window !== "undefined") {
  (window as any).showRetroConfirm = showRetroConfirm;
}
