import { Notice } from "obsidian";
import type { LicenseManager } from "./license-manager";

/**
 * SunMoonGlow 社区版 Freemium（A + B 融合）统一配置中心
 * 以后调整免费书本上限、Pro 购买链接、加锁功能说明，均只需修改此处。
 */
export const FREE_BOOK_LIMIT = 2;
export const FREE_DISSECT_LIMIT = 2;
export const PRO_PURCHASE_URL = "https://psytt.cn";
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

/** 弹出优雅的 SunMoonGlow Pro 解锁与激活弹窗（复用 .glow-modal 规范，支持输入授权码立即解锁） */
export function openProUpgradeModal(featureName?: string): void {
  if (isProUnlocked()) return;
  document.querySelectorAll(".smg-pro-upgrade-backdrop").forEach((el) => el.remove());

  const backdrop = document.createElement("div");
  backdrop.className = "glow-modal-backdrop smg-pro-upgrade-backdrop";
  backdrop.style.cssText =
    "position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(28,24,36,0.28);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);box-sizing:border-box;";

  const modal = document.createElement("div");
  modal.className = "glow-modal smg-pro-upgrade-modal";
  modal.dataset.size = "sm";
  modal.style.cssText =
    "width:min(440px,92vw);border-radius:14px;background:#fffdf9;border:1px solid #d8c8b6;box-shadow:0 16px 42px rgba(42,35,60,0.18);color:#2a233c;overflow:hidden;display:flex;flex-direction:column;";

  const head = document.createElement("div");
  head.className = "glow-modal-head";
  head.style.cssText =
    "display:flex;align-items:center;justify-content:space-between;padding:14px 18px;background:#f6f0e6;border-bottom:1px solid #e6dacb;";
  const titleEl = document.createElement("strong");
  titleEl.textContent = "解锁 SunMoonGlow Pro 高级许可证";
  titleEl.style.cssText = "font-size:15px;font-weight:700;color:#2a233c;";
  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.textContent = "×";
  closeBtn.setAttribute("aria-label", "关闭");
  closeBtn.style.cssText =
    "border:0;background:transparent;font-size:20px;line-height:1;color:#6b7280;cursor:pointer;padding:2px 6px;";
  head.append(titleEl, closeBtn);

  const body = document.createElement("div");
  body.className = "glow-modal-body";
  body.style.cssText = "padding:16px 18px;display:flex;flex-direction:column;gap:12px;font-size:13.5px;line-height:1.6;";

  if (featureName) {
    const tip = document.createElement("div");
    tip.style.cssText =
      "padding:9px 12px;border-radius:9px;background:rgba(245,158,11,0.12);border:1px solid rgba(245,158,11,0.32);color:#9a4710;font-weight:600;font-size:13px;";
    tip.textContent = `「${featureName}」属于 Pro 高级权益`;
    body.appendChild(tip);
  }

  const desc = document.createElement("div");
  desc.style.cssText = "color:#4b4358;font-size:13px;";
  desc.textContent = "基础工作台与免费导入/完整拆解 2 本书永久免费使用。激活 Pro 许可证即可一次性解锁全部高阶能力：";
  body.appendChild(desc);

  const perks = document.createElement("ul");
  perks.style.cssText = "margin:0;padding-left:18px;display:flex;flex-direction:column;gap:5px;font-size:12.8px;color:#3a3248;";
  for (const text of [
    "无限导入电子书与 AI 全书拆解（重点知识 / 技能库）",
    "8 位古今先哲智囊团圆桌研讨",
    "AI 知识库（多维表格 / 状态看板 / 联合藏书问答）",
    "四象限法优先级矩阵与全套高级视觉体验",
  ]) {
    const li = document.createElement("li");
    li.textContent = text;
    perks.appendChild(li);
  }
  body.appendChild(perks);

  const form = document.createElement("form");
  form.style.cssText = "display:flex;gap:8px;align-items:center;margin-top:4px;";
  const input = document.createElement("input");
  input.type = "text";
  input.className = "glow-input";
  input.placeholder = "请输入 Pro 授权码（例如 RYTH-XXXX-XXXX）";
  input.style.cssText =
    "flex:1 1 auto;min-width:0;height:36px;padding:0 11px;border-radius:8px;border:1px solid #d8cdb8;background:#fdf9f1;color:#2a233c;font-size:13px;";
  const activateBtn = document.createElement("button");
  activateBtn.type = "submit";
  activateBtn.className = "gradient-glow-btn";
  activateBtn.dataset.variant = "primary";
  activateBtn.dataset.size = "sm";
  activateBtn.textContent = "立即激活";
  activateBtn.style.cssText =
    "flex:0 0 auto;height:36px;padding:0 14px;border-radius:8px;border:0;background:#e87622;color:#fff;font-weight:700;font-size:13px;cursor:pointer;";
  form.append(input, activateBtn);
  body.appendChild(form);

  const statusLine = document.createElement("div");
  statusLine.style.cssText = "font-size:12px;min-height:18px;color:#b9382c;";
  body.appendChild(statusLine);

  const foot = document.createElement("div");
  foot.className = "glow-modal-foot";
  foot.style.cssText =
    "display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 18px;background:#faf6ef;border-top:1px solid #e6dacb;";

  const buyLink = document.createElement("a");
  buyLink.href = PRO_PURCHASE_URL;
  buyLink.target = "_blank";
  buyLink.rel = "noopener noreferrer";
  buyLink.textContent = "获取 Pro 许可证 →";
  buyLink.style.cssText = "font-size:13px;font-weight:700;color:#c2410c;text-decoration:none;";

  const laterBtn = document.createElement("button");
  laterBtn.type = "button";
  laterBtn.textContent = "先用免费版";
  laterBtn.style.cssText =
    "height:32px;padding:0 12px;border-radius:8px;border:1px solid #d8cdb8;background:#fffdf9;color:#4b4358;font-size:12.5px;cursor:pointer;";

  foot.append(buyLink, laterBtn);
  modal.append(head, body, foot);
  backdrop.appendChild(modal);
  document.body.appendChild(backdrop);

  const close = () => backdrop.remove();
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

  requestAnimationFrame(() => input.focus());
}
