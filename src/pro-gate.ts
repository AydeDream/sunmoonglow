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

/** 弹出 SunMoonGlow Pro 解锁与激活弹窗（与「日月同辉 · 正版授权激活」卡片视觉一脉相承） */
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
    "position:relative;width:min(468px,92vw);max-height:90vh;overflow-y:auto;background:#fffdf9;border:1px solid #e5d9c8;border-radius:20px;box-shadow:0 20px 56px rgba(42,35,60,0.14),0 2px 10px rgba(42,35,60,0.05);padding:26px 28px 20px;box-sizing:border-box;color:#2a233c;display:flex;flex-direction:column;gap:14px;";

  // 顶部拖拽区 + 右上角精致关闭按钮
  const dragBar = document.createElement("div");
  dragBar.dataset.dragHandle = "";
  dragBar.style.cssText =
    "position:relative;display:flex;flex-direction:column;align-items:center;text-align:center;gap:6px;cursor:grab;user-select:none;";

  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.dataset.noDrag = "";
  closeBtn.setAttribute("aria-label", "关闭");
  closeBtn.textContent = "×";
  closeBtn.style.cssText =
    "position:absolute;top:-8px;right:-8px;width:28px;height:28px;border-radius:999px;border:1px solid #e7dccb;background:#faf5ec;color:#7a6a58;font-size:17px;line-height:1;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:background .15s,color .15s;";
  closeBtn.onmouseenter = () => {
    closeBtn.style.background = "#f3e8d8";
    closeBtn.style.color = "#2a233c";
  };
  closeBtn.onmouseleave = () => {
    closeBtn.style.background = "#faf5ec";
    closeBtn.style.color = "#7a6a58";
  };

  const logoWrap = document.createElement("div");
  logoWrap.style.cssText = "display:flex;align-items:center;justify-content:center;margin-bottom:2px;";
  logoWrap.innerHTML = sunMoonLogoSvg("smg-pro-modal-orb", 50);

  const titleEl = document.createElement("h3");
  titleEl.textContent = "日月同辉 · 解锁 Pro 许可证";
  titleEl.style.cssText = "margin:0;font-size:20px;font-weight:800;color:#2a233c;letter-spacing:0.02em;line-height:1.3;";

  const subtitleEl = document.createElement("p");
  subtitleEl.textContent = "沉浸式东方美学手账工作台 · 专注计划与知识沉淀";
  subtitleEl.style.cssText = "margin:0;font-size:12.5px;color:#8c7b6b;line-height:1.4;";

  dragBar.append(closeBtn, logoWrap, titleEl, subtitleEl);
  modal.appendChild(dragBar);

  // 三枚彩色圆角胶囊标签（与激活页完全一致）
  const pillsRow = document.createElement("div");
  pillsRow.style.cssText = "display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px;";
  const pillSpecs = [
    {
      text: "无限藏书与AI拆解",
      bg: "#fef7e6",
      border: "#f4d89a",
      color: "#b45309",
      svg: `<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>`,
    },
    {
      text: "AI 知识库与智囊团",
      bg: "#ecfdf5",
      border: "#a7f3d0",
      color: "#047857",
      svg: `<path d="M12 2l2.2 6.2L20 10l-5.8 2.2L12 18l-2.2-5.8L4 10l5.8-1.8L12 2z"/>`,
    },
    {
      text: "一码支持 5 台设备",
      bg: "#f5f3ff",
      border: "#ddd6fe",
      color: "#6d28d9",
      svg: `<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>`,
    },
  ];
  for (const p of pillSpecs) {
    const pill = document.createElement("span");
    pill.style.cssText = `display:inline-flex;align-items:center;gap:5px;padding:4px 10px;border-radius:999px;font-size:11.5px;font-weight:600;background:${p.bg};border:1px solid ${p.border};color:${p.color};`;
    pill.innerHTML = `<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex:0 0 auto;">${p.svg}</svg><span>${p.text}</span>`;
    pillsRow.appendChild(pill);
  }
  modal.appendChild(pillsRow);

  // 柔和暖黄权益提示条（与原激活页状态条视觉一致）
  const noticeBar = document.createElement("div");
  noticeBar.style.cssText =
    "display:flex;align-items:center;gap:8px;padding:10px 13px;border-radius:11px;background:#fffbeb;border:1px solid #f3d082;color:#92400e;font-size:12.5px;line-height:1.5;";
  const noticeMsg = featureName
    ? `「${featureName}」属于 Pro 高级权益；基础工作台与导入/拆解 2 本书永久免费。`
    : "基础工作台与导入/拆解 2 本书永久免费；激活 Pro 即可解锁全部高阶模块。";
  noticeBar.innerHTML = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#d97706" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex:0 0 auto;"><rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/></svg><span>${noticeMsg}</span>`;
  modal.appendChild(noticeBar);

  // 本机标识条（带一键复制按钮，对齐原激活页）
  const deviceId = _lm?.getDeviceId?.() || "LOCAL";
  const deviceBar = document.createElement("div");
  deviceBar.style.cssText =
    "display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 12px;border-radius:11px;background:#f9f5ee;border:1px solid #e8dfd2;font-size:12.5px;color:#4a3f35;";
  const deviceLeft = document.createElement("div");
  deviceLeft.style.cssText = "display:flex;align-items:center;gap:7px;min-width:0;";
  deviceLeft.innerHTML = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#6b5e4c" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex:0 0 auto;"><rect x="2" y="4" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="18" x2="12" y2="21"/></svg><span>本机标识: <strong style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;color:#2a233c;">${deviceId}</strong></span>`;
  const copyBtn = document.createElement("button");
  copyBtn.type = "button";
  copyBtn.title = "复制本机标识";
  copyBtn.style.cssText =
    "width:28px;height:28px;border-radius:8px;border:1px solid #e0d5c5;background:#fffdf9;color:#6b5e4c;cursor:pointer;display:flex;align-items:center;justify-content:center;flex:0 0 auto;";
  copyBtn.innerHTML = `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;
  copyBtn.onclick = () => {
    try {
      navigator.clipboard?.writeText(deviceId);
      new Notice(`已复制本机标识：${deviceId}`);
    } catch (_) {}
  };
  deviceBar.append(deviceLeft, copyBtn);
  modal.appendChild(deviceBar);

  // 授权码输入表单 + 全宽日落橙金渐变按钮
  const form = document.createElement("form");
  form.style.cssText = "display:flex;flex-direction:column;gap:10px;";

  const inputLabel = document.createElement("label");
  inputLabel.textContent = "请输入您的 16 位专属授权码";
  inputLabel.style.cssText = "font-size:13px;font-weight:700;color:#2a233c;";

  const input = document.createElement("input");
  input.type = "text";
  input.placeholder = "XXXX-XXXX-XXXX-XXXX";
  input.autocomplete = "off";
  input.spellcheck = false;
  input.style.cssText =
    "width:100%;height:44px;padding:0 14px;border-radius:11px;border:1px solid #dfd3c3;background:#fbf8f2;color:#2a233c;font-size:14px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:0.06em;box-sizing:border-box;outline:none;transition:border-color .15s,box-shadow .15s;";
  input.onfocus = () => {
    input.style.borderColor = "#f59e0b";
    input.style.boxShadow = "0 0 0 3px rgba(245,158,11,0.16)";
  };
  input.onblur = () => {
    input.style.borderColor = "#dfd3c3";
    input.style.boxShadow = "none";
  };

  const statusLine = document.createElement("div");
  statusLine.style.cssText = "font-size:12px;min-height:0;color:#b9382c;line-height:1.4;";

  const activateBtn = document.createElement("button");
  activateBtn.type = "submit";
  activateBtn.innerHTML = `<span style="margin-right:6px;">✦</span><span>立即激活 Pro 许可证</span>`;
  activateBtn.style.cssText =
    "width:100%;height:46px;border:0;border-radius:11px;background:linear-gradient(90deg,#f59e0b 0%,#ea580c 100%);color:#fff;font-size:15px;font-weight:700;letter-spacing:0.02em;cursor:pointer;display:flex;align-items:center;justify-content:center;box-shadow:0 6px 18px rgba(234,88,12,0.24);transition:transform .12s,box-shadow .15s,opacity .15s;";
  activateBtn.onmouseenter = () => {
    activateBtn.style.transform = "translateY(-1px)";
    activateBtn.style.boxShadow = "0 8px 22px rgba(234,88,12,0.3)";
  };
  activateBtn.onmouseleave = () => {
    activateBtn.style.transform = "none";
    activateBtn.style.boxShadow = "0 6px 18px rgba(234,88,12,0.24)";
  };

  form.append(inputLabel, input, statusLine, activateBtn);
  modal.appendChild(form);

  // 底部温和操作行
  const actionRow = document.createElement("div");
  actionRow.style.cssText =
    "display:flex;align-items:center;justify-content:space-between;gap:10px;padding-top:2px;";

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

  // 底部本地优先隐私承诺（与原激活页一脉相承）
  const privacyLine = document.createElement("div");
  privacyLine.style.cssText =
    "display:flex;align-items:center;justify-content:center;gap:5px;padding-top:10px;border-top:1px dashed #ebe2d4;font-size:11.5px;color:#9b8c7c;text-align:center;";
  privacyLine.innerHTML = `<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex:0 0 auto;"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg><span>纯本地优先保障：所有日记、待办与笔记数据 100% 留存在本地 Vault 中，绝不上云。</span>`;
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
      statusLine.textContent = "请先输入授权码";
      return;
    }
    if (!_lm) {
      statusLine.textContent = "授权服务未就绪，请重启 Obsidian 后重试";
      return;
    }
    activateBtn.disabled = true;
    activateBtn.style.opacity = "0.75";
    activateBtn.textContent = "正在验证授权码…";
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
      activateBtn.style.opacity = "1";
      activateBtn.innerHTML = `<span style="margin-right:6px;">✦</span><span>立即激活 Pro 许可证</span>`;
    }
  };
}
