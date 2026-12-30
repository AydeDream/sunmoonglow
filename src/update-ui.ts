import { applyCssProps, setCssTextSafe, setSafeHtml } from "./utils/safe-dom";
import { Notice } from "obsidian";
import type IStarryPlugin from "./main";
import { sunMoonLogoSvg } from "./brand-logo";
import { compareSemver, performHotUpdate, type CheckUpdateResult } from "./updater";

const SKIPPED_VERSION_KEY = (id: string) => `riyue-update-skipped:${id}`;
const JUST_UPDATED_KEY = (id: string) => `riyue-just-updated:${id}`;
const FORCE_PROMPTED_KEY = (id: string) => `riyue-update-force-prompted:${id}`;
const UPDATE_PORTAL_ID = "riyue-update-portal";

function readStorage(key: string): string {
  try {
    return localStorage.getItem(key) || "";
  } catch {
    return "";
  }
}

function writeStorage(key: string, val: string): void {
  try {
    if (val) localStorage.setItem(key, val);
    else localStorage.removeItem(key);
  } catch {}
}

export function isUpdateSkipped(pluginId: string, latestVersion: string): boolean {
  const skipped = readStorage(SKIPPED_VERSION_KEY(pluginId));
  return Boolean(skipped && compareSemver(skipped, latestVersion) >= 0);
}

export function skipUpdateVersion(pluginId: string, latestVersion: string): void {
  writeStorage(SKIPPED_VERSION_KEY(pluginId), latestVersion);
}

export function wasForcePromptShown(pluginId: string, latestVersion: string): boolean {
  return readStorage(FORCE_PROMPTED_KEY(pluginId)) === latestVersion;
}

export function markForcePromptShown(pluginId: string, latestVersion: string): void {
  writeStorage(FORCE_PROMPTED_KEY(pluginId), latestVersion);
}

/**
 * 在热更新写盘后自动重载 Obsidian 窗口，让新版 manifest / main.js / styles.css 立即生效；
 * 全程无需用户按任何快捷键（兼容 Windows 与 macOS）。
 */
export async function reloadPluginAfterUpdate(plugin: IStarryPlugin): Promise<boolean> {
  try {
    await new Promise((resolve) => window.setTimeout(resolve, 450));
    const commands = (plugin.app as any)?.commands;
    if (commands && typeof commands.executeCommandById === "function") {
      const ok = commands.executeCommandById("app:reload");
      if (ok !== false) return true;
    }
    if (typeof window !== "undefined" && window.location && typeof window.location.reload === "function") {
      window.location.reload();
      return true;
    }
  } catch (err) {
    console.warn("[日月同辉] 自动重载应用失败:", err);
  }
  new Notice("✦ 更新已完成！请关闭并重新打开 Obsidian 即可使用最新版。", 8000);
  return false;
}

function escapeHtml(raw: string): string {
  return String(raw || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * 将服务端的多行 releaseNotes 格式化为清爽、有呼吸感的编辑风更新条目
 */
export function formatReleaseNotesHtml(notes: string): string {
  const lines = String(notes || "性能优化与功能更新")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const items: string[] = [];
  for (const line of lines) {
    if (/^【.*】$/.test(line)) continue;
    const stripped = line.replace(/^\d+[\.、．]\s*/, "").replace(/^[-•✦]\s*/, "");
    let badge = "";
    let badgeCls = "is-opt";
    let body = stripped;

    const m = /^(新增|新功能|优化|改进|修复|修补)[：:]\s*(.+)$/.exec(stripped);
    if (m) {
      badge = m[1];
      body = m[2];
      if (/^新/.test(badge)) badgeCls = "is-feat";
      else if (/^修/.test(badge)) badgeCls = "is-fix";
      else badgeCls = "is-opt";
    } else if (/修复|解决|避免|兜底/.test(stripped)) {
      badge = "修复";
      badgeCls = "is-fix";
    } else if (/新增|支持|推出|上线/.test(stripped)) {
      badge = "新增";
      badgeCls = "is-feat";
    } else {
      badge = "优化";
      badgeCls = "is-opt";
    }

    items.push(
      `<li class="riyue-update-note-item">` +
        `<span class="riyue-update-badge ${badgeCls}">${escapeHtml(badge)}</span>` +
        `<span class="riyue-update-note-text">${escapeHtml(body)}</span>` +
      `</li>`
    );
  }
  return items.length
    ? `<ul class="riyue-update-notes-list">${items.join("")}</ul>`
    : `<p class="riyue-update-notes-plain">${escapeHtml(notes)}</p>`;
}

export interface OpenUpdateModalOptions {
  isWhatsNew?: boolean;
  isPreview?: boolean;
  onUpdated?: () => void;
  onSkipped?: () => void;
}

/**
 * 居中可拖动纸白质感更新详情弹窗（遵循 DESIGN-CONTRACT.md M-01 ~ M-15：
 * 非 <dialog>、document.body div 门户、inset:0 + margin:auto 居中、无暗色遮罩、4px 拖动阈值 translate3d）
 */
let activeUpdateClosePortal: (() => void) | null = null;

/** 关闭当前已打开的更新弹窗并解绑全局监听（供重新打开或插件卸载调用） */
export function closeUpdateModal(): void {
  if (activeUpdateClosePortal) {
    const fn = activeUpdateClosePortal;
    activeUpdateClosePortal = null;
    fn();
  }
  const existing = document.getElementById(UPDATE_PORTAL_ID);
  if (existing) existing.remove();
}

export function openUpdateModal(
  plugin: IStarryPlugin,
  updateInfo: CheckUpdateResult,
  opts: OpenUpdateModalOptions = {}
): void {
  closeUpdateModal();

  const activeRoot = document.querySelector<HTMLElement>(".istarry-v5-root");
  const activeSkin = activeRoot?.dataset.skin || "pixel";
  const portal = document.createElement("div");
  portal.id = UPDATE_PORTAL_ID;
  portal.className = "glow-modal-backdrop riyue-update-portal istarry-v5-root";
  portal.dataset.skin = activeSkin;
  if (activeSkin === "lunar" || activeSkin === "vinyl") {
    portal.setAttribute("data-riyue-theme", activeSkin);
  }
  setCssTextSafe(portal, [
    "position:fixed",
    "inset:0",
    "z-index:10050",
    "background:transparent",
    "pointer-events:auto",
  ].join(";"));

  const panel = document.createElement("div");
  panel.className = "glow-modal riyue-update-modal";
  panel.setAttribute("data-size", "sm");
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-modal", "true");
  panel.setAttribute("aria-labelledby", "riyueUpdateModalTitle");
  setCssTextSafe(panel, [
    "position:fixed",
    "inset:0",
    "margin:auto",
    "width:min(460px, calc(100vw - 32px))",
    "height:fit-content",
    "max-height:min(560px, calc(100vh - 32px))",
    "display:flex",
    "flex-direction:column",
    "overflow:hidden",
    "box-sizing:border-box",
    "font-family:-apple-system,BlinkMacSystemFont,\"PingFang SC\",\"Noto Sans SC\",sans-serif",
  ].join(";"));

  const isWhatsNew = Boolean(opts.isWhatsNew);
  const isPreview = Boolean(opts.isPreview);
  const titleText = isWhatsNew
    ? `SunMoonGlow v${updateInfo.latestVersion} 已就绪`
    : `发现新版本 v${updateInfo.latestVersion}`;

  const subParts = isWhatsNew
    ? [`当前已更新至 v${updateInfo.currentVersion}`]
    : [`v${updateInfo.currentVersion} → v${updateInfo.latestVersion}`];
  if (updateInfo.releasedAt) subParts.push(`${updateInfo.releasedAt} 发布`);
  if (isPreview) subParts.push("样式预览");

  setSafeHtml(panel, `
    <div class="glow-modal-head riyue-update-head" style="padding:16px 20px 14px;">
      <div style="display:flex;align-items:center;gap:12px;min-width:0;">
        <div class="riyue-update-logo-box">
          ${sunMoonLogoSvg("modal-update", 24)}
        </div>
        <div style="min-width:0;">
          <div style="display:flex;align-items:center;gap:7px;">
            <strong id="riyueUpdateModalTitle" style="font-size:15.5px;font-weight:700;color:var(--glow-modal-ink);line-height:1.3;letter-spacing:-0.01em;">${escapeHtml(titleText)}</strong>
            ${updateInfo.forcePrompt ? `<span class="glow-tag" data-variant="danger" data-size="sm">重要升级</span>` : ""}
          </div>
          <div style="font-size:12px;color:var(--glow-modal-muted);margin-top:2px;line-height:1.35;">${escapeHtml(subParts.join(" · "))}</div>
        </div>
      </div>
      <button type="button" class="glow-modal-close riyue-update-close" aria-label="关闭弹窗" title="关闭">×</button>
    </div>
    <div class="glow-modal-body riyue-update-body" style="padding:16px 20px 18px;">
      <div style="font-size:11.5px;font-weight:600;color:var(--glow-modal-muted);margin-bottom:10px;letter-spacing:0.04em;">更新亮点</div>
      ${formatReleaseNotesHtml(updateInfo.releaseNotes)}
      <div class="riyue-update-error" style="display:none;margin-top:12px;padding:9px 12px;border-radius:8px;background:rgba(225,29,72,0.08);border:1px solid rgba(225,29,72,0.28);color:#d93848;font-size:12px;"></div>
    </div>
    <div class="glow-modal-foot riyue-update-foot" style="padding:13px 20px 15px;flex-wrap:wrap;">
      ${isWhatsNew ? `
        <span style="font-size:12px;color:var(--glow-modal-muted);">本地数据与阅读进度已完整保留</span>
        <button type="button" class="gradient-glow-btn riyue-update-confirm-only" data-variant="primary" data-size="sm" data-particle="off">我知道了</button>
      ` : `
        <div style="display:flex;align-items:center;gap:8px;margin-left:auto;">
          <button type="button" class="gradient-glow-btn riyue-update-later" data-variant="secondary" data-size="sm" data-particle="off">稍后再说</button>
          <button type="button" class="gradient-glow-btn riyue-update-now" data-variant="primary" data-size="sm" data-particle="off">立即更新</button>
        </div>
      `}
    </div>
  `);

  portal.appendChild(panel);
  document.body.appendChild(portal);

  let closed = false;
  let totalDx = 0;
  let totalDy = 0;
  let dragging = false;
  let moved = false;
  let startX = 0;
  let startY = 0;
  let startDx = 0;
  let startDy = 0;

  const head = panel.querySelector<HTMLElement>(".riyue-update-head")!;
  const isTouchNoDrag = document.body.classList.contains("sb-phone-mode") || document.body.classList.contains("sb-tablet-mode");
  if (isTouchNoDrag) {
    applyCssProps(head, { "cursor": "default" });
  }
  const onPointerDown = (ev: PointerEvent) => {
    if (document.body.classList.contains("sb-phone-mode") || document.body.classList.contains("sb-tablet-mode")) return;
    if ((ev.target as HTMLElement)?.closest("button")) return;
    dragging = true;
    moved = false;
    startX = ev.clientX;
    startY = ev.clientY;
    startDx = totalDx;
    startDy = totalDy;
    applyCssProps(head, { "cursor": "grabbing" });
    try { head.setPointerCapture(ev.pointerId); } catch {}
  };
  const onPointerMove = (ev: PointerEvent) => {
    if (!dragging) return;
    const dx = ev.clientX - startX;
    const dy = ev.clientY - startY;
    if (!moved && Math.hypot(dx, dy) < 4) return;
    moved = true;
    totalDx = startDx + dx;
    totalDy = startDy + dy;
    panel.style.transform = `translate3d(${totalDx}px, ${totalDy}px, 0)`;
  };
  const onPointerUp = (ev: PointerEvent) => {
    if (!dragging) return;
    dragging = false;
    applyCssProps(head, { "cursor": "grab" });
    try { head.releasePointerCapture(ev.pointerId); } catch {}
  };

  const closePortal = () => {
    if (closed) return;
    closed = true;
    if (activeUpdateClosePortal === closePortal) {
      activeUpdateClosePortal = null;
    }
    head.removeEventListener("pointerdown", onPointerDown);
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerup", onPointerUp);
    window.removeEventListener("keydown", onKeyDown);
    portal.remove();
  };
  activeUpdateClosePortal = closePortal;

  const onKeyDown = (ev: KeyboardEvent) => {
    if (ev.key === "Escape") closePortal();
  };

  head.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("keydown", onKeyDown);

  // 禁止点击弹窗外空白遮罩误关闭，需通过「稍后再说 / 立即更新 / 关闭按钮」明确操作
  panel.querySelector(".riyue-update-close")?.addEventListener("click", closePortal);
  panel.querySelector(".riyue-update-later")?.addEventListener("click", closePortal);
  panel.querySelector(".riyue-update-confirm-only")?.addEventListener("click", closePortal);

  panel.querySelector(".riyue-update-skip")?.addEventListener("click", () => {
    if (!isPreview) {
      skipUpdateVersion(plugin.manifest.id, updateInfo.latestVersion);
    }
    opts.onSkipped?.();
    closePortal();
  });

  const nowBtn = panel.querySelector<HTMLButtonElement>(".riyue-update-now");
  const errEl = panel.querySelector<HTMLElement>(".riyue-update-error");
  if (nowBtn) {
    nowBtn.addEventListener("click", async () => {
      if (isPreview) {
        nowBtn.disabled = true;
        nowBtn.textContent = "演示更新完成 ✓";
        setTimeout(() => {
          opts.onUpdated?.();
          closePortal();
        }, 650);
        return;
      }

      nowBtn.disabled = true;
      nowBtn.textContent = "正在更新…";
      if (errEl) applyCssProps(errEl, { "display": "none" });

      const ok = await performHotUpdate(plugin, updateInfo);
      if (ok) {
        opts.onUpdated?.();
        closePortal();
        await reloadPluginAfterUpdate(plugin);
      } else {
        nowBtn.disabled = false;
        nowBtn.textContent = "重试更新";
        if (errEl) {
          errEl.textContent = "更新未能完成，已自动回滚保留原版本。请检查网络后重试。";
          applyCssProps(errEl, { "display": "block" });
        }
      }
    });
  }
}

/**
 * 同步工作台顶栏的「新版本」提示胶囊状态
 */
export function syncTopbarUpdatePill(
  rootEl: HTMLElement,
  plugin: IStarryPlugin,
  updateInfo: CheckUpdateResult | null,
  isPreview = false
): void {
  const chip = rootEl.querySelector<HTMLButtonElement>("#topbarUpdateChip");
  if (!chip) return;

  // 只要存在新版本且用户尚未更新，右上角胶囊就持续保留显示
  const shouldShow = Boolean(updateInfo && updateInfo.hasUpdate);

  if (!shouldShow || !updateInfo) {
    chip.hidden = true;
    applyCssProps(chip, { "display": "none" });
    chip.onclick = null;
    return;
  }

  chip.hidden = false;
  applyCssProps(chip, { "display": "inline-flex" });
  const label = chip.querySelector<HTMLElement>(".topbar-update-label");
  if (label) label.textContent = `新版本 v${updateInfo.latestVersion}`;
  chip.title = `发现新版本 v${updateInfo.latestVersion}（当前 v${updateInfo.currentVersion}），点击查看更新内容`;
  chip.onclick = () => {
    openUpdateModal(plugin, updateInfo, {
      isPreview,
      onSkipped: () => syncTopbarUpdatePill(rootEl, plugin, null),
      onUpdated: () => syncTopbarUpdatePill(rootEl, plugin, null),
    });
  };
}

/**
 * 若插件刚自动热更重载完成，温和提示一次本次新版本说明（仅一次，不阻塞界面）
 */
export function consumeJustUpdatedWhatsNew(plugin: IStarryPlugin): { version: string; releaseNotes: string; releasedAt?: string } | null {
  const key = JUST_UPDATED_KEY(plugin.manifest.id);
  const raw = readStorage(key);
  if (!raw) return null;
  writeStorage(key, "");
  try {
    const parsed = JSON.parse(raw);
    if (parsed && parsed.version && compareSemver(parsed.version, plugin.manifest.version) >= 0) {
      return parsed;
    }
  } catch {}
  return null;
}
