import { applyCssProps, setCssTextSafe, setSafeHtml } from "./utils/safe-dom";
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

/** 计算右侧主内容区（排除左侧导航栏）中心点，使弹窗严格居中于主工作区 */
function computeMainAreaCenterOffset(): { dx: number; dy: number } {
  try {
    const mainEl =
      document.querySelector<HTMLElement>(".istarry-v5-root .pixel-flow-main") ||
      document.querySelector<HTMLElement>(".istarry-v5-root #main") ||
      document.querySelector<HTMLElement>(".istarry-v5-root .workspace-main-col");
    if (mainEl) {
      const r = mainEl.getBoundingClientRect();
      if (r.width > 360 && r.height > 260) {
        const dx = Math.round(r.left + r.width / 2 - window.innerWidth / 2);
        const dy = Math.round(r.top + r.height / 2 - window.innerHeight / 2);
        return { dx, dy };
      }
    }
  } catch (_) {}
  return { dx: 0, dy: 0 };
}

/** 弹出 SunMoonGlow Pro 解锁与激活弹窗（居中于右侧主工作区 · 东方手账温润美学升级版） */
export function openProUpgradeModal(featureName?: string): void {
  if (isProUnlocked()) return;
  document.querySelectorAll(".smg-pro-upgrade-backdrop").forEach((el) => el.remove());

  syncModalCenterOffset();
  const { dx, dy } = computeMainAreaCenterOffset();

  const backdrop = document.createElement("div");
  backdrop.className = "glow-modal-backdrop smg-pro-upgrade-backdrop";
  setCssTextSafe(backdrop, "position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:20px;box-sizing:border-box;background:rgba(250,246,240,0.42);");
  applyBackdropBlur(backdrop);

  const modal = document.createElement("div");
  modal.className = "glow-modal smg-pro-upgrade-modal";
  modal.dataset.draggablePanel = "";
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  // 使用 margin 偏移让初始视觉中心精准落于右侧主工作区正中央，同时不与 makeDraggable 的 transform 冲突
  const shiftLeft = dx > 0 ? `margin-left:${Math.min(dx * 2, 260)}px;` : "";
  const shiftTop = dy > 0 ? `margin-top:${Math.min(dy * 2, 72)}px;` : "";
  setCssTextSafe(modal, `position:relative;width:min(492px,90vw);max-height:88vh;overflow-y:auto;background:#fffdf9;border:1px solid #e4d7c5;border-radius:20px;box-shadow:0 22px 60px rgba(42,35,60,0.16),0 2px 10px rgba(42,35,60,0.05);box-sizing:border-box;color:#2a233c;display:flex;flex-direction:column;overflow:hidden;${shiftLeft}${shiftTop}`);

  // 顶部柔光暖金头部区（可拖拽）
  const headerBand = document.createElement("div");
  headerBand.dataset.dragHandle = "";
  setCssTextSafe(headerBand, "position:relative;padding:22px 26px 16px;background:radial-gradient(ellipse at 50% -20%, rgba(251,191,36,0.22) 0%, rgba(255,253,249,0) 72%), #fffbf3;border-bottom:1px solid #f0e6d8;display:flex;flex-direction:column;align-items:center;text-align:center;gap:6px;cursor:grab;user-select:none;");

  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.dataset.noDrag = "";
  closeBtn.setAttribute("aria-label", "关闭");
  closeBtn.textContent = "×";
  setCssTextSafe(closeBtn, "position:absolute;top:14px;right:14px;width:28px;height:28px;padding:0;margin:0;border-radius:999px;border:1px solid #e7dccb;background:#fffdf9;color:#7a6a58;font-size:17px;line-height:1;cursor:pointer;display:flex;align-items:center;justify-content:center;");

  const logoWrap = document.createElement("div");
  setCssTextSafe(logoWrap, "display:flex;align-items:center;justify-content:center;");
  setSafeHtml(logoWrap, sunMoonLogoSvg("smg-pro-modal-orb", 46));

  const titleEl = document.createElement("h3");
  titleEl.textContent = "升级 SunMoonGlow Pro";
  setCssTextSafe(titleEl, "margin:2px 0 0;font-size:19px;font-weight:800;color:#2a233c;letter-spacing:0.015em;line-height:1.25;");

  const subRow = document.createElement("div");
  setCssTextSafe(subRow, "display:flex;align-items:center;justify-content:center;gap:6px;flex-wrap:wrap;font-size:12.5px;color:#7a6a58;");
  if (featureName) {
    const tag = document.createElement("span");
    tag.textContent = `「${featureName}」为 Pro 专属`;
    setCssTextSafe(tag, "display:inline-flex;align-items:center;padding:2px 9px;border-radius:999px;background:#fef3c7;border:1px solid #f5d285;color:#9a4710;font-size:11.5px;font-weight:700;");
    subRow.appendChild(tag);
  }
  const subText = document.createElement("span");
  subText.textContent = "一码通用 5 台设备 · 全端同步可用";
  subRow.appendChild(subText);

  headerBand.append(closeBtn, logoWrap, titleEl, subRow);
  modal.appendChild(headerBand);

  // 主体内容区
  const body = document.createElement("div");
  setCssTextSafe(body, "padding:18px 24px 20px;display:flex;flex-direction:column;gap:14px;");

  // 2×2 精致 Pro 权益网格卡片
  const grid = document.createElement("div");
  setCssTextSafe(grid, "display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;");
  const features = [
    {
      title: "无限藏书与 AI 拆解",
      desc: "突破 2 本上限，无限提炼重点知识与技能库",
      accent: "#b45309",
      bg: "#fef8ec",
      svg: `<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>`,
    },
    {
      title: "AI 知识库与看板",
      desc: "多维表格 / 状态看板 / 联合藏书智能问答",
      accent: "#047857",
      bg: "#f0fdf7",
      svg: `<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>`,
    },
    {
      title: "8 位先哲智囊团",
      desc: "苏格拉底 / 芒格等古今大师圆桌深度研讨",
      accent: "#6d28d9",
      bg: "#f7f5ff",
      svg: `<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>`,
    },
    {
      title: "四象限 · 出勤 · 财务",
      desc: "优先级矩阵、考勤统计与轻量化财务收支",
      accent: "#c2410c",
      bg: "#fff6f0",
      svg: `<path d="M12 3v18M3 12h18"/><circle cx="17" cy="7" r="2"/><circle cx="7" cy="17" r="1.5"/>`,
    },
  ];
  for (const f of features) {
    const card = document.createElement("div");
    setCssTextSafe(card, "padding:10px 11px;border-radius:12px;background:#faf6ef;border:1px solid #ebe1d2;display:flex;align-items:flex-start;gap:9px;");
    const ico = document.createElement("span");
    setCssTextSafe(ico, `width:26px;height:26px;border-radius:8px;background:${f.bg};color:${f.accent};display:inline-flex;align-items:center;justify-content:center;flex:0 0 auto;border:1px solid rgba(42,35,60,0.06);`);
    setSafeHtml(ico, `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${f.svg}</svg>`);
    const txt = document.createElement("div");
    setCssTextSafe(txt, "min-width:0;display:flex;flex-direction:column;gap:2px;");
    const t = document.createElement("div");
    t.textContent = f.title;
    setCssTextSafe(t, "font-size:12.5px;font-weight:700;color:#2a233c;line-height:1.3;");
    const d = document.createElement("div");
    d.textContent = f.desc;
    setCssTextSafe(d, "font-size:11.2px;color:#7a6a58;line-height:1.4;");
    txt.append(t, d);
    card.append(ico, txt);
    grid.appendChild(card);
  }
  body.appendChild(grid);

  // 免费权益说明小字
  const freeHint = document.createElement("div");
  freeHint.textContent = "基础工作台（首页 / 计划 / 灵感）与免费导入并完整拆解 2 本书永久免费使用。";
  setCssTextSafe(freeHint, "font-size:11.8px;color:#8c7b6b;text-align:center;line-height:1.4;");
  body.appendChild(freeHint);

  // 授权码输入表单 + 全宽日落橙金渐变按钮
  const form = document.createElement("form");
  setCssTextSafe(form, "display:flex;flex-direction:column;gap:9px;");

  const input = document.createElement("input");
  input.type = "text";
  input.placeholder = "请输入 16 位 Pro 授权码（XXXX-XXXX-XXXX-XXXX）";
  input.autocomplete = "off";
  input.spellcheck = false;
  setCssTextSafe(input, "width:100%;height:42px;padding:0 14px;border-radius:11px;border:1px solid #dfd3c3;background:#fbf8f2;color:#2a233c;font-size:13.5px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:0.05em;box-sizing:border-box;outline:none;transition:border-color .15s,box-shadow .15s;");
  input.onfocus = () => {
    applyCssProps(input, { "border-color": "#f59e0b" });
    applyCssProps(input, { "box-shadow": "0 0 0 3px rgba(245,158,11,0.16)" });
  };
  input.onblur = () => {
    applyCssProps(input, { "border-color": "#dfd3c3" });
    applyCssProps(input, { "box-shadow": "none" });
  };

  const statusLine = document.createElement("div");
  setCssTextSafe(statusLine, "font-size:12px;color:#b9382c;line-height:1.4;display:none;");

  const activateBtn = document.createElement("button");
  activateBtn.type = "submit";
  setSafeHtml(activateBtn, `<span style="margin-right:6px;">✦</span><span>立即激活 Pro 许可证</span>`);
  setCssTextSafe(activateBtn, "width:100%;height:44px;padding:0;border:0;border-radius:11px;background:linear-gradient(90deg,#f59e0b 0%,#ea580c 100%);color:#fff;font-size:14.5px;font-weight:700;letter-spacing:0.02em;cursor:pointer;display:flex;align-items:center;justify-content:center;box-shadow:0 6px 18px rgba(234,88,12,0.24);");

  form.append(input, statusLine, activateBtn);
  body.appendChild(form);

  // 底部操作行
  const actionRow = document.createElement("div");
  setCssTextSafe(actionRow, "display:flex;align-items:center;justify-content:space-between;gap:10px;");

  const buyLink = document.createElement("a");
  buyLink.href = PRO_PURCHASE_URL;
  buyLink.target = "_blank";
  buyLink.rel = "noopener noreferrer";
  buyLink.textContent = "了解 Pro 权益与获取方式 →";
  setCssTextSafe(buyLink, "font-size:12.5px;font-weight:600;color:#c2410c;text-decoration:none;");

  const laterBtn = document.createElement("button");
  laterBtn.type = "button";
  laterBtn.textContent = "先用免费版";
  setCssTextSafe(laterBtn, "height:30px;padding:0 12px;border-radius:8px;border:1px solid #e2d6c5;background:#faf6ef;color:#6b5e4c;font-size:12px;font-weight:600;cursor:pointer;");

  actionRow.append(buyLink, laterBtn);
  body.appendChild(actionRow);

  // 底部本地优先保障
  const privacyLine = document.createElement("div");
  setCssTextSafe(privacyLine, "padding-top:10px;border-top:1px dashed #ebe2d4;font-size:11.2px;color:#9b8c7c;text-align:center;");
  privacyLine.textContent = "纯本地优先保障：所有日记、待办与笔记数据 100% 留存在本地 Vault 中，绝不上云。";
  body.appendChild(privacyLine);

  modal.appendChild(body);
  backdrop.appendChild(modal);
  document.body.appendChild(backdrop);

  makeDraggable(modal, headerBand);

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
      applyCssProps(statusLine, { "display": "block" });
      statusLine.textContent = "请先输入授权码";
      return;
    }
    if (!_lm) {
      applyCssProps(statusLine, { "display": "block" });
      statusLine.textContent = "授权服务未就绪，请重启 Obsidian 后重试";
      return;
    }
    activateBtn.disabled = true;
    applyCssProps(activateBtn, { "opacity": "0.75" });
    activateBtn.textContent = "正在验证授权码…";
    applyCssProps(statusLine, { "display": "none" });
    statusLine.textContent = "";
    try {
      const res = await _lm.activate(code);
      if (res.success) {
        new Notice("SunMoonGlow Pro 激活成功，全部高阶功能已解锁 ✨");
        close();
        _onUnlocked?.();
      } else {
        applyCssProps(statusLine, { "display": "block" });
        statusLine.textContent = res.message || "授权码无效或已被使用";
      }
    } catch (err: any) {
      applyCssProps(statusLine, { "display": "block" });
      statusLine.textContent = `激活失败：${err?.message || String(err)}`;
    } finally {
      activateBtn.disabled = false;
      applyCssProps(activateBtn, { "opacity": "1" });
      setSafeHtml(activateBtn, `<span style="margin-right:6px;">✦</span><span>立即激活 Pro 许可证</span>`);
    }
  };
}
