// 与网页端共用六套配色顺序；只更新颜色，保留输入、阅读位置与画布。
import { activeWallpaperKind, activeWallpaperPreview, selectQuickWallpaper, type Background } from "./appearance";
export type ThemeName = "paper" | "mint" | "onyx" | "sage" | "holographic" | "y2k";
const THEME_ORDER: ThemeName[] = ["paper", "mint", "onyx", "sage", "holographic", "y2k"];
const THEME_LABELS: Record<ThemeName, string> = {
  paper: "暖纸",
  mint: "薄荷白",
  onyx: "黑金",
  sage: "青禾",
  holographic: "全息彩虹",
  y2k: "千禧年"
};
const themeTimers = new WeakMap<HTMLElement, number>();

export function savedTheme(): ThemeName {
  const value = localStorage.getItem("sb-color-theme");
  return THEME_ORDER.includes(value as ThemeName) ? value as ThemeName : "paper";
}

export function applyTheme(root: HTMLElement, theme: ThemeName): void {
  const applyClasses = (el: HTMLElement | null) => {
    if (!el) return;
    el.classList.toggle("theme-mint", theme === "mint");
    el.classList.toggle("theme-onyx", theme === "onyx");
    el.classList.toggle("theme-sage", theme === "sage");
    el.classList.toggle("theme-holographic", theme === "holographic");
    el.classList.toggle("theme-y2k", theme === "y2k");
    el.setAttribute("data-sb-theme", theme);
  };
  applyClasses(root);
  if (typeof document !== "undefined" && document.body) {
    document.body.setAttribute("data-sb-theme", theme);
    document
      .querySelectorAll<HTMLElement>(
        ".sb-root, .sb-dissect-widget-root, .modal.sb-import-modal-dialog, .notice.sb-dissect-notice, .sb-modal-overlay, .sb-book-dialog-host"
      )
      .forEach((el) => applyClasses(el));
  }
}

export function bindThemeSwitch(root: HTMLElement, button: HTMLButtonElement, initial: ThemeName, changed: (theme: ThemeName) => void, openAppearance?: () => void, wallpaperName?: () => string): void {
  const choices: Array<[Background, string]> = [["none", "极简"], ["botanical", "蔓藤"], ["bamboo", "竹影"], ["watercolor", "水墨"], ["dawn", "晨影"], ["rain", "雨落"]];
  button.type = "button";
  button.innerHTML = '<span class="sb-theme-swatch" aria-hidden="true"></span><span class="sb-theme-name"><span class="sb-theme-label"></span></span><span class="sb-theme-switch-end" aria-label="快捷切换壁纸"></span>';
  const palette = button.querySelector<HTMLElement>(".sb-theme-switch-end")!;

  const updateLabel = function() {
    const selectedWallpaper = wallpaperName?.() || "";
    const kind = activeWallpaperKind(root);
    const short = choices.find(([value]) => value === kind)?.[1] || "本地";
    button.setAttribute("aria-label", `当前壁纸${selectedWallpaper}，打开外观工坊`);
    button.title = `当前壁纸：${selectedWallpaper} · 打开外观工坊`;
    button.querySelector(".sb-theme-label")!.textContent = short;
    button.style.setProperty("--sb-theme-preview", activeWallpaperPreview(root));
    palette.querySelectorAll<HTMLElement>(".sb-theme-dot").forEach(function(dot) {
      dot.classList.toggle("active", dot.dataset.wallpaper === kind);
    });
  };
  choices.forEach(function([kind, short]) {
    const dot = document.createElement("span");
    dot.className = `sb-theme-dot wallpaper-${kind}`;
    dot.dataset.wallpaper = kind;
    dot.title = `${short} · 快速应用到全部页面`;
    dot.onclick = function(e) {
      e.stopPropagation();
      selectQuickWallpaper(root, kind);
    };
    dot.tabIndex = 0;
    dot.setAttribute("role", "button");
    dot.setAttribute("aria-label", `切换壁纸：${short}`);
    dot.onkeydown = function(e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); selectQuickWallpaper(root, kind); }
    };
    palette.appendChild(dot);
  });

  updateLabel();

  root.addEventListener("sb-appearance-change", updateLabel);
  button.onclick = function() { openAppearance?.(); };
}
