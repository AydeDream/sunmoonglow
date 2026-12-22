import { Notice } from "obsidian";
import type { LicenseManager } from "./license-manager";
import { makeDraggable } from "./draggable-modal";
import { applyBackdropBlur, syncModalCenterOffset } from "./modal-shell";

/**
 * SunMoonGlow 社区版 Freemium（A + B 融合）统一配置中心
 * 以后调整免费书本上限、Pro 购买链接、加锁功能说明，均只需修改此处。
 */
export const FREE_BOOK_LIMIT = 2;
export const FREE_DISSECT_LIMIT = 2;
// 安全公开说明页（绝不指向授权管理后台；后续可替换为小红书店铺/爱发电等正式购买页）
export const PRO_PURCHASE_URL = "https://github.com/AydeDream/sunmoonglow#free-vs-pro";
const FREE_DISSECT_COUNT_KEY = "smg-community-free-dissect-count-v1";

export function getFreeDissectCount(): number {
  try {
    const raw = Number(localStorage.getItem(FREE_DISSECT_COUNT_KEY) || "0");
    return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 0;
  } catch (_) {
    return 0;
  }
}

export function recordFreeDissectUsage(): void {
  if (isProUnlocked()) return;
  try {
    localStorage.setItem(FREE_DISSECT_COUNT_KEY, String(getFreeDissectCount() + 1));
  } catch (_) {}
}

/** 校验当前是否还可免费导入/拆解书籍（书架数 < 2 且累计免费拆书次数 < 2，防删除后反复无限拆） */
export function canUseFreeBookOrDissect(currentBookCount: number): boolean {
  if (isProUnlocked()) return true;
  return currentBookCount < FREE_BOOK_LIMIT && getFreeDissectCount() < FREE_DISSECT_LIMIT;
}

let _lm: LicenseManager | null = null;
let _onUnlocked: (() => void) | null = null;

export function initProGate(lm: LicenseManager, onUnlocked?: () => void): void {
  _lm = lm;
  _onUnlocked = onUnlocked || null;
}

/** 同步检查当前是否已解锁 Pro 高级许可证 */
export function isProUnlocked(): boolean {
  if (!_lm) return false;
  try {
    return Boolean(_lm.checkValidity().isValid);
  } catch (_) {
    return false;
  }
}

/** 返回带锁或无锁的展示文案（未解锁显示 🔒，解锁后自动消失） */
export function proLabel(label: string): string {
  return isProUnlocked() ? label : `${label} 🔒`;
}

/** 弹出 SunMoonGlow Pro 解锁与激活弹窗（完全复用已封版 Glow Modal / Card / Input / Button 组件与拖拽居中规范） */
export function openProUpgradeModal(featureName?: string): void {
  if (isProUnlocked()) return;
  document.querySelectorAll(".smg-pro-upgrade-backdrop").forEach((el) => el.remove());

  const backdrop = document.createElement("div");
  backdrop.className = "glow-modal-backdrop smg-pro-upgrade-backdrop";
  backdrop.style.cssText =
    "position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;background:transparent;";
  applyBackdropBlur(backdrop);

  const modal = document.createElement("div");
  modal.className = "glow-modal smg-pro-upgrade-modal";
  modal.dataset.size = "sm";
  modal.dataset.draggablePanel = "";
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  modal.style.cssText = "width:min(468px,92vw);max-height:88vh;display:flex;flex-direction:column;";

  // 头部（复用 glow-modal-head + 按住可拖动胶囊 + glow-modal-close）
  const head = document.createElement("div");
  head.className = "glow-modal-head";
  head.dataset.dragHandle = "";
  head.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:10px;";

  const headLeft = document.createElement("div");
  headLeft.style.cssText = "display:flex;align-items:center;gap:8px;min-width:0;";

  const dot = document.createElement("span");
  dot.style.cssText =
    "width:9px;height:9px;border-radius:999px;background:linear-gradient(135deg,#f59e0b,#ea580c);box-shadow:0 0 0 3px rgba(245,158,11,0.18);flex:0 0 auto;";

  const titleEl = document.createElement("strong");
  titleEl.textContent = "解锁 SunMoonGlow Pro";
  titleEl.style.cssText = "font-size:15px;font-weight:700;color:#2a233c;letter-spacing:0.01em;";

  const dragHint = document.createElement("span");
  dragHint.className = "glow-tag";
  dragHint.dataset.variant = "neutral";
  dragHint.dataset.size = "sm";
  dragHint.textContent = "按住可拖动";
  dragHint.style.cssText = "font-size:11px;opacity:0.8;";

  headLeft.append(dot, titleEl, dragHint);

  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "glow-modal-close";
  closeBtn.dataset.noDrag = "";
  closeBtn.setAttribute("aria-label", "关闭");
  closeBtn.textContent = "×";
  head.append(headLeft, closeBtn);

  // 主体（复用 glow-modal-body + glow-card + glow-input + gradient-glow-btn）
  const body = document.createElement("div");
  body.className = "glow-modal-body";
  body.style.cssText = "display:flex;flex-direction:column;gap:12px;font-size:13px;line-height:1.6;";

  if (featureName) {
    const tipCard = document.createElement("div");
    tipCard.className = "glow-card";
    tipCard.dataset.variant = "item";
    tipCard.dataset.hover = "none";
    tipCard.style.cssText =
      "padding:10px 13px;display:flex;align-items:center;justify-content:space-between;gap:8px;background:rgba(254,243,199,0.55);border-color:rgba(217,119,6,0.35);";

    const tipText = document.createElement("span");
    tipText.style.cssText = "color:#9a4710;font-weight:600;font-size:13px;";
    tipText.textContent = `「${featureName}」属于 Pro 高级权益`;

    const badge = document.createElement("span");
    badge.className = "glow-tag";
    badge.dataset.variant = "warm";
    badge.dataset.size = "sm";
    badge.textContent = "PRO";

    tipCard.append(tipText, badge);
    body.appendChild(tipCard);
  }

  const perksCard = document.createElement("div");
  perksCard.className = "glow-card";
  perksCard.dataset.variant = "item";
  perksCard.dataset.hover = "none";
  perksCard.style.cssText = "padding:12px 14px;display:flex;flex-direction:column;gap:8px;";

  const desc = document.createElement("div");
  desc.style.cssText = "color:#524860;font-size:12.8px;";
  desc.textContent = "基础工作台与免费导入 / 完整拆解 2 本书永久免费。激活 Pro 许可证即可一次性解锁：";
  perksCard.appendChild(desc);

  const perks = document.createElement("ul");
  perks.style.cssText =
    "margin:0;padding-left:18px;display:flex;flex-direction:column;gap:4px;font-size:12.6px;color:#2a233c;";
  for (const text of [
    "无限导入电子书与 AI 全书拆解（重点知识 / 技能库）",
    "AI 知识库（多维表格 / 状态看板 / 联合藏书问答）",
    "8 位古今先哲智囊团圆桌研讨",
    "四象限法、出勤统计、财务管理等全套进阶工具",
  ]) {
    const li = document.createElement("li");
    li.textContent = text;
    perks.appendChild(li);
  }
  perksCard.appendChild(perks);
  body.appendChild(perksCard);

  const form = document.createElement("form");
  form.style.cssText = "display:flex;gap:8px;align-items:center;";
  const input = document.createElement("input");
  input.type = "text";
  input.className = "glow-input";
  input.dataset.size = "md";
  input.placeholder = "请输入 Pro 授权码（例如 RYTH-XXXX-XXXX）";
  input.style.cssText = "flex:1 1 auto;min-width:0;";

  const activateBtn = document.createElement("button");
  activateBtn.type = "submit";
  activateBtn.className = "gradient-glow-btn";
  activateBtn.dataset.variant = "primary";
  activateBtn.dataset.size = "sm";
  activateBtn.dataset.particle = "off";
  activateBtn.textContent = "立即激活";
  activateBtn.style.cssText = "flex:0 0 auto;";
  form.append(input, activateBtn);
  body.appendChild(form);

  const statusLine = document.createElement("div");
  statusLine.style.cssText = "font-size:12px;min-height:16px;color:#b9382c;";
  body.appendChild(statusLine);

  // 底部（复用 glow-modal-foot + gradient-glow-btn）
  const foot = document.createElement("div");
  foot.className = "glow-modal-foot";
  foot.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:10px;";

  const buyLink = document.createElement("a");
  buyLink.href = PRO_PURCHASE_URL;
  buyLink.target = "_blank";
  buyLink.rel = "noopener noreferrer";
  buyLink.className = "gradient-glow-btn";
  buyLink.dataset.variant = "ghost";
  buyLink.dataset.size = "sm";
  buyLink.dataset.particle = "off";
  buyLink.textContent = "了解 Pro 权益与获取方式 →";
  buyLink.style.cssText = "text-decoration:none;";

  const laterBtn = document.createElement("button");
  laterBtn.type = "button";
  laterBtn.className = "gradient-glow-btn";
  laterBtn.dataset.variant = "secondary";
  laterBtn.dataset.size = "sm";
  laterBtn.dataset.particle = "off";
  laterBtn.textContent = "先用免费版";

  foot.append(buyLink, laterBtn);
  modal.append(head, body, foot);
  backdrop.appendChild(modal);
  document.body.appendChild(backdrop);

  syncModalCenterOffset();
  makeDraggable(modal, head);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape") close();
  };
  const close = () => {
    window.removeEventListener("keydown", onKeyDown);
    backdrop.remove();
  };
  window.addEventListener("keydown", onKeyDown);
  closeBtn.onclick = close;
  laterBtn.onclick = close;
  backdrop.onclick = (e) => {
    if (e.target === backdrop) close();
  };

  form.onsubmit = async (e) => {
    e.preventDefault();
    const code = input.value.trim();
    if (!code) {
      statusLine.textContent = "请先输入授权码";
      return;
    }
    if (!_lm) {
      statusLine.textContent = "授权服务未就绪，请重启 Obsidian 后重试";
      return;
    }
    activateBtn.disabled = true;
    activateBtn.textContent = "验证中…";
    statusLine.textContent = "";
    try {
      const res = await _lm.activate(code);
      if (res.success) {
        new Notice("SunMoonGlow Pro 激活成功，全部高阶功能已解锁 ✨");
        close();
        _onUnlocked?.();
      } else {
        statusLine.textContent = res.message || "授权码无效或已被使用";
      }
    } catch (err: any) {
      statusLine.textContent = `激活失败：${err?.message || String(err)}`;
    } finally {
      activateBtn.disabled = false;
      activateBtn.textContent = "立即激活";
    }
  };
}
