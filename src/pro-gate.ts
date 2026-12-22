import { Notice } from "obsidian";
import type { LicenseManager } from "./license-manager";
import { makeDraggable } from "./draggable-modal";
import { applyBackdropBlur, syncModalCenterOffset } from "./modal-shell";
import { sunMoonLogoSvg } from "./brand-logo";

/**
 * SunMoonGlow 社区版 Freemium（A + B 融合）统一配置中心
 * 以后调整免费书本上限、Pro 购买链接、加锁功能说明，均只需修改此处。
 */
export const FREE_BOOK_LIMIT = 2;
export const FREE_DISSECT_LIMIT = 2;
// 安全公开说明页（绝不指向授权管理后台；后续可替换为小红书店铺/爱发电等正式购买页）
export const PRO_PURCHASE_URL = "https://github.com/AydeDream/sunmoonglow#free-vs-pro";
const FREE_DISSECT_COUNT_KEY = "smg-community-free-dissect-count-v1";

/** 精致线性小锁 SVG（与侧边栏玄墨线性图标视觉统一，替代系统 emoji 🔒） */
export const PRO_LOCK_SVG = `<svg class="smg-pro-lock-icon" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block;vertical-align:-1.5px;margin-left:5px;color:#b45309;opacity:0.78;flex:0 0 auto;"><rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/></svg>`;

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

/** 返回带精致线性小锁或无锁的展示 HTML（未解锁显示暖金线性小锁，解锁后自动消失） */
export function proLabel(label: string): string {
  return isProUnlocked() ? label : `${label}${PRO_LOCK_SVG}`;
}

/** 弹出 SunMoonGlow Pro 解锁与激活弹窗（简洁温润卡片 + 清晰权益清单 + 日落橙金渐变按钮） */
export function openProUpgradeModal(featureName?: string): void {
  if (isProUnlocked()) return;
  document.querySelectorAll(".smg-pro-upgrade-backdrop").forEach((el) => el.remove());

  const backdrop = document.createElement("div");
  backdrop.className = "glow-modal-backdrop smg-pro-upgrade-backdrop";
  backdrop.style.cssText =
    "position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:18px;box-sizing:border-box;background:rgba(250,246,240,0.45);";
  applyBackdropBlur(backdrop);

  const modal = document.createElement("div");
  modal.className = "glow-modal smg-pro-upgrade-modal";
  modal.dataset.draggablePanel = "";
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  modal.style.cssText =
    "position:relative;width:min(440px,92vw);max-height:90vh;overflow-y:auto;background:#fffdf9;border:1px solid #e5d9c8;border-radius:18px;box-shadow:0 18px 48px rgba(42,35,60,0.14);padding:24px 26px 20px;box-sizing:border-box;color:#2a233c;display:flex;flex-direction:column;gap:14px;";

  // 顶部拖拽区 + 居中 Logo 与标题 + 右上角关闭按钮
  const dragBar = document.createElement("div");
  dragBar.dataset.dragHandle = "";
  dragBar.style.cssText =
    "position:relative;display:flex;flex-direction:column;align-items:center;text-align:center;gap:5px;cursor:grab;user-select:none;";

  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.dataset.noDrag = "";
  closeBtn.setAttribute("aria-label", "关闭");
  closeBtn.textContent = "×";
  closeBtn.style.cssText =
    "position:absolute;top:-6px;right:-6px;width:28px;height:28px;padding:0;margin:0;border-radius:999px;border:1px solid #e7dccb;background:#faf5ec;color:#7a6a58;font-size:17px;line-height:1;cursor:pointer;display:flex;align-items:center;justify-content:center;";

  const logoWrap = document.createElement("div");
  logoWrap.style.cssText = "display:flex;align-items:center;justify-content:center;";
  logoWrap.innerHTML = sunMoonLogoSvg("smg-pro-modal-orb", 44);

  const titleEl = document.createElement("h3");
  titleEl.textContent = "解锁 SunMoonGlow Pro";
  titleEl.style.cssText = "margin:0;font-size:18px;font-weight:800;color:#2a233c;line-height:1.3;";

  const subtitleEl = document.createElement("p");
  subtitleEl.textContent = featureName
    ? `「${featureName}」属于 Pro 高级权益 · 一码支持 5 台设备`
    : "基础工作台与导入 / 拆解 2 本书永久免费 · 一码支持 5 台设备";
  subtitleEl.style.cssText = "margin:0;font-size:12.5px;color:#8c7b6b;line-height:1.45;";

  dragBar.append(closeBtn, logoWrap, titleEl, subtitleEl);
  modal.appendChild(dragBar);

  // 精简清晰的 Pro 权益清单卡片（保留完整说明，视觉更清爽）
  const perksBox = document.createElement("div");
  perksBox.style.cssText =
    "padding:12px 15px;border-radius:12px;background:#faf6ef;border:1px solid #ece3d5;display:flex;flex-direction:column;gap:6px;";
  const perksHead = document.createElement("div");
  perksHead.textContent = "基础工作台与免费导入 / 完整拆解 2 本书永久免费，激活 Pro 即可解锁：";
  perksHead.style.cssText = "font-size:12.2px;color:#6b5e4c;line-height:1.5;";
  perksBox.appendChild(perksHead);

  const perksList = document.createElement("ul");
  perksList.style.cssText =
    "margin:0;padding-left:18px;display:flex;flex-direction:column;gap:4px;font-size:12.8px;color:#2a233c;line-height:1.55;";
  for (const text of [
    "无限导入电子书与 AI 全书拆解（重点知识 / 技能库）",
    "AI 知识库（多维表格 / 状态看板 / 联合藏书问答）",
    "8 位古今先哲智囊团圆桌研讨",
    "四象限法、出勤统计、财务管理全套高阶效率工具",
  ]) {
    const li = document.createElement("li");
    li.textContent = text;
    perksList.appendChild(li);
  }
  perksBox.appendChild(perksList);
  modal.appendChild(perksBox);

  // 授权码输入表单 + 全宽日落橙金渐变按钮
  const form = document.createElement("form");
  form.style.cssText = "display:flex;flex-direction:column;gap:10px;";

  const input = document.createElement("input");
  input.type = "text";
  input.placeholder = "请输入 16 位 Pro 授权码（XXXX-XXXX-XXXX-XXXX）";
  input.autocomplete = "off";
  input.spellcheck = false;
  input.style.cssText =
    "width:100%;height:42px;padding:0 13px;border-radius:10px;border:1px solid #dfd3c3;background:#fbf8f2;color:#2a233c;font-size:13.5px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:0.05em;box-sizing:border-box;outline:none;";
  input.onfocus = () => {
    input.style.borderColor = "#f59e0b";
    input.style.boxShadow = "0 0 0 3px rgba(245,158,11,0.16)";
  };
  input.onblur = () => {
    input.style.borderColor = "#dfd3c3";
    input.style.boxShadow = "none";
  };

  const statusLine = document.createElement("div");
  statusLine.style.cssText = "font-size:12px;color:#b9382c;line-height:1.4;display:none;";

  const activateBtn = document.createElement("button");
  activateBtn.type = "submit";
  activateBtn.innerHTML = `<span style="margin-right:6px;">✦</span><span>立即激活 Pro 许可证</span>`;
  activateBtn.style.cssText =
    "width:100%;height:44px;padding:0;border:0;border-radius:10px;background:linear-gradient(90deg,#f59e0b 0%,#ea580c 100%);color:#fff;font-size:14.5px;font-weight:700;letter-spacing:0.02em;cursor:pointer;display:flex;align-items:center;justify-content:center;box-shadow:0 6px 16px rgba(234,88,12,0.22);";

  form.append(input, statusLine, activateBtn);
  modal.appendChild(form);

  // 底部简洁操作行（左：了解与获取，右：先用免费版）
  const actionRow = document.createElement("div");
  actionRow.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:10px;";

  const buyLink = document.createElement("a");
  buyLink.href = PRO_PURCHASE_URL;
  buyLink.target = "_blank";
  buyLink.rel = "noopener noreferrer";
  buyLink.textContent = "了解 Pro 权益与获取方式 →";
  buyLink.style.cssText = "font-size:12.5px;font-weight:600;color:#c2410c;text-decoration:none;";

  const laterBtn = document.createElement("button");
  laterBtn.type = "button";
  laterBtn.textContent = "先用免费版";
  laterBtn.style.cssText =
    "height:30px;padding:0 12px;border-radius:8px;border:1px solid #e2d6c5;background:#faf6ef;color:#6b5e4c;font-size:12px;font-weight:600;cursor:pointer;";

  actionRow.append(buyLink, laterBtn);
  modal.appendChild(actionRow);

  // 底部极简本地优先声明
  const privacyLine = document.createElement("div");
  privacyLine.style.cssText =
    "padding-top:10px;border-top:1px dashed #ebe2d4;font-size:11.5px;color:#9b8c7c;text-align:center;";
  privacyLine.textContent = "纯本地优先保障：所有日记、待办与笔记数据 100% 留存在本地 Vault 中。";
  modal.appendChild(privacyLine);

  backdrop.appendChild(modal);
  document.body.appendChild(backdrop);

  syncModalCenterOffset();
  makeDraggable(modal, dragBar);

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
      statusLine.style.display = "block";
      statusLine.textContent = "请先输入授权码";
      return;
    }
    if (!_lm) {
      statusLine.style.display = "block";
      statusLine.textContent = "授权服务未就绪，请重启 Obsidian 后重试";
      return;
    }
    activateBtn.disabled = true;
    activateBtn.style.opacity = "0.75";
    activateBtn.textContent = "正在验证授权码…";
    statusLine.style.display = "none";
    statusLine.textContent = "";
    try {
      const res = await _lm.activate(code);
      if (res.success) {
        new Notice("SunMoonGlow Pro 激活成功，全部高阶功能已解锁 ✨");
        close();
        _onUnlocked?.();
      } else {
        statusLine.style.display = "block";
        statusLine.textContent = res.message || "授权码无效或已被使用";
      }
    } catch (err: any) {
      statusLine.style.display = "block";
      statusLine.textContent = `激活失败：${err?.message || String(err)}`;
    } finally {
      activateBtn.disabled = false;
      activateBtn.style.opacity = "1";
      activateBtn.innerHTML = `<span style="margin-right:6px;">✦</span><span>立即激活 Pro 许可证</span>`;
    }
  };
}
