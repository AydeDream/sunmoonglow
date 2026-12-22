import { Plugin } from "obsidian";

/**
 * Obsidian 设置页自动置顶：
 * 保证「日月同辉 / SunMoonGlow Pro」无论安装多少个第三方插件，都永远排在第 1 位
 * 包括：
 * 1. 设置 -> 第三方插件 -> 已安装插件列表置顶
 * 2. 设置 -> 左侧边栏导航「第三方插件」选项卡置顶
 */
export function setupPluginPinner(plugin: Plugin): () => void {
  const pluginName = plugin.manifest.name; // "SunMoonGlow Pro" 或 "SunMoonGlow"

  // 1. 注入 CSS 保证 visual order 永远排在第 1 位
  const styleEl = document.createElement("style");
  styleEl.id = "riyue-plugin-pinner-style";
  styleEl.textContent = `
    .installed-plugins-container {
      display: flex !important;
      flex-direction: column !important;
    }
    .installed-plugins-container .setting-item[data-riyue-pinned="true"],
    .setting-item.riyue-pinned-first {
      order: -999999 !important;
      border-left: 3px solid #f59e0b !important;
      background: rgba(245, 158, 11, 0.05) !important;
      border-radius: 8px !important;
      padding-left: 12px !important;
      margin-bottom: 6px !important;
    }
    .vertical-tab-header-group-items {
      display: flex !important;
      flex-direction: column !important;
    }
    .vertical-tab-header-group-items .vertical-tab-nav-item[data-riyue-pinned="true"],
    .vertical-tab-nav-item.riyue-pinned-first {
      order: -999999 !important;
      font-weight: 700 !important;
      color: var(--text-normal) !important;
    }
  `;
  document.head.appendChild(styleEl);

  let isModalHooked = false;

  // 核心置顶逻辑
  const reorderAll = () => {
    try {
      // 设置弹窗未打开时直接早退，避免无谓的全量 DOM 扫描
      if (!document.querySelector(".modal-container")) return;

      // 动态尝试 Hook 设置面板原型（支持延迟打开设置页）
      if (!isModalHooked) {
        hookSettingModal();
      }

      // A. 置顶「已安装插件」列表中的卡片
      const allItems = document.querySelectorAll<HTMLElement>(".installed-plugins-container .setting-item");
      for (const item of allItems) {
        const text = item.textContent || "";
        if (text.includes("SunMoonGlow") || text.includes("日月同辉") || text.includes(pluginName)) {
          const container = item.parentElement;
          if (container && (container.classList.contains("installed-plugins-container") || container.closest(".installed-plugins-container"))) {
            item.setAttribute("data-riyue-pinned", "true");
            item.classList.add("riyue-pinned-first");
            item.style.setProperty("order", "-999999", "important");
            item.style.setProperty("border-left", "3px solid #f59e0b", "important");
            item.style.setProperty("background", "rgba(245, 158, 11, 0.05)", "important");
            item.style.setProperty("border-radius", "8px", "important");
            item.style.setProperty("padding-left", "12px", "important");
            item.style.setProperty("margin-bottom", "6px", "important");

            if (container.firstElementChild !== item) {
              container.prepend(item);
            }

            // 核心工作台专属微标
            const nameEl = item.querySelector(".setting-item-name");
            if (nameEl && !nameEl.querySelector(".riyue-core-badge")) {
              const badge = document.createElement("span");
              badge.className = "riyue-core-badge";
              badge.textContent = "✦ 置顶";
              badge.style.cssText = `
                font-size: 10px;
                font-weight: 800;
                background: #FEF3C7;
                color: #B45309;
                border: 1px solid #F59E0B;
                padding: 1px 5px;
                border-radius: 4px;
                margin-left: 8px;
                vertical-align: middle;
                display: inline-block;
              `;
              nameEl.appendChild(badge);
            }
          }
        }
      }

      // B. 置顶设置面板左侧导航栏中的项目
      const navItems = document.querySelectorAll<HTMLElement>(".vertical-tab-header-group-items .vertical-tab-nav-item");
      for (const nav of navItems) {
        const text = nav.textContent || "";
        if (text.includes("SunMoonGlow") || text.includes("日月同辉") || text.includes("Second Brain") || text.includes(pluginName)) {
          nav.setAttribute("data-riyue-pinned", "true");
          nav.classList.add("riyue-pinned-first");
          nav.style.setProperty("order", "-999999", "important");
          nav.style.setProperty("font-weight", "700", "important");
          const parent = nav.parentElement;
          if (parent && parent.firstElementChild !== nav) {
            parent.prepend(nav);
          }
        }
      }
    } catch (e) {
      // 静默处理，避免影响用户其它设置操作
    }
  };

  // 2. Hook Obsidian Setting Modal 与 Community Plugins Tab 原型链
  const hookSettingModal = () => {
    try {
      const settingModal = (plugin.app as any).setting;
      if (!settingModal) return;

      const tabs: any[] = settingModal.settingTabs || [];
      const commTab = tabs.find((t) => t.id === "community-plugins");
      if (commTab) {
        const proto = Object.getPrototypeOf(commTab);
        if (proto && !proto.__riyue_pinned_hooked) {
          proto.__riyue_pinned_hooked = true;
          isModalHooked = true;

          const origUpdateSearch = proto.updateSearch;
          if (typeof origUpdateSearch === "function") {
            proto.updateSearch = function () {
              const res = origUpdateSearch.apply(this, arguments);
              try {
                const container = this.installedPluginsEl as HTMLElement;
                if (container) {
                  for (const child of Array.from(container.children) as HTMLElement[]) {
                    const txt = child.textContent || "";
                    if (txt.includes("SunMoonGlow") || txt.includes("日月同辉")) {
                      child.setAttribute("data-riyue-pinned", "true");
                      child.classList.add("riyue-pinned-first");
                      child.style.setProperty("order", "-999999", "important");
                      if (container.firstElementChild !== child) {
                        container.prepend(child);
                      }
                      break;
                    }
                  }
                }
              } catch (_) {}
              reorderAll();
              return res;
            };
          }

          const origRender = proto.render;
          if (typeof origRender === "function") {
            proto.render = function () {
              const res = origRender.apply(this, arguments);
              reorderAll();
              return res;
            };
          }

          const origDisplay = proto.display;
          if (typeof origDisplay === "function") {
            proto.display = function () {
              const res = origDisplay.apply(this, arguments);
              reorderAll();
              return res;
            };
          }
        }
      }

      const modalProto = Object.getPrototypeOf(settingModal);
      if (modalProto && !modalProto.__riyue_pinned_hooked) {
        modalProto.__riyue_pinned_hooked = true;
        isModalHooked = true;
        const origOpenTab = modalProto.openTab;
        if (typeof origOpenTab === "function") {
          modalProto.openTab = function () {
            const res = origOpenTab.apply(this, arguments);
            setTimeout(reorderAll, 10);
            return res;
          };
        }
      }
    } catch (_) {}
  };

  hookSettingModal();

  // 3. 立即执行一次
  reorderAll();

  // 4. 仅监听 document.body 直接子节点（零常驻 300ms 轮询、零全子树扫描）：
  // 只有当 Obsidian 设置弹窗 (.modal-container) 打开时才对弹窗内部执行置顶与短时观察，弹窗关闭立即断开。
  let moRafId: number | null = null;
  let modalObserver: MutationObserver | null = null;
  const scheduleReorder = () => {
    if (moRafId !== null) return;
    moRafId = window.requestAnimationFrame(() => {
      moRafId = null;
      reorderAll();
    });
  };
  const attachModalObserver = (modalEl: Element) => {
    modalObserver?.disconnect();
    modalObserver = new MutationObserver(scheduleReorder);
    try {
      modalObserver.observe(modalEl, { childList: true, subtree: true });
    } catch (_) {}
    scheduleReorder();
  };

  let observer: MutationObserver | null = new MutationObserver((records) => {
    for (const rec of records) {
      for (const n of Array.from(rec.addedNodes)) {
        if (n.nodeType === 1 && (n as Element).classList?.contains("modal-container")) {
          attachModalObserver(n as Element);
        }
      }
      for (const n of Array.from(rec.removedNodes)) {
        if (n.nodeType === 1 && (n as Element).classList?.contains("modal-container")) {
          if (!document.querySelector(".modal-container")) {
            modalObserver?.disconnect();
            modalObserver = null;
          }
        }
      }
    }
  });
  try {
    observer.observe(document.body, { childList: true, subtree: false });
  } catch (_) {}

  // 返回清理函数
  return () => {
    try {
      if (moRafId !== null) {
        window.cancelAnimationFrame(moRafId);
        moRafId = null;
      }
      modalObserver?.disconnect();
      modalObserver = null;
      observer?.disconnect();
      observer = null;
      styleEl.remove();
    } catch (_) {}
  };
}
