import { Setting, Notice, normalizePath } from "obsidian";
import { LICENSE_GATE_ENABLED, EDITION, IS_PERSONAL, DEFAULT_SERVER_URL, getWorkbenchStateKey, getDragonPosKey, getDragonStarsKey } from "./edition";
import { sunMoonLogoSvg } from "./brand-logo";
import { checkForUpdate, performHotUpdate } from "./updater";
import { formatReleaseNotesHtml, reloadPluginAfterUpdate } from "./update-ui";
import { getPlanDisplayName } from "./license-manager";
import { showRetroConfirm } from "./retro-confirm";
import type IStarryPlugin from "./main";
import { VIEW_TYPE_ISTARRY_WORKBENCH, WorkbenchView } from "./workbench-view";
import { DEFAULT_DATA_FOLDER, normalizeDataFolder } from "./utils/vault-store";

export function getActiveSettingsTabId(): string {
	return (window as any).__riyueActiveSettingsTab || "all";
}

export function setActiveSettingsTabId(tabId: string): void {
	(window as any).__riyueActiveSettingsTab = tabId;
}

export function renderWorkbenchSettings(containerEl: HTMLElement, plugin: IStarryPlugin): void {
	// =========================================================================
	// 组件化手账微质感样式（对齐 UI_COMPONENTS.md：1px 暖细边、无黑色硬阴影、暗色兼容）
	// =========================================================================
	let styleEl = document.getElementById("riyue-settings-enhanced-style") as HTMLStyleElement | null;
	if (!styleEl) {
		styleEl = document.createElement("style");
		styleEl.id = "riyue-settings-enhanced-style";
		document.head.appendChild(styleEl);
	}
	styleEl.textContent = `
			/* 顶部品牌名片（基于 .glow-card 组件化，取消黑色硬阴影） */
			.riyue-brand-card.glow-card {
				display: flex;
				align-items: center;
				gap: 16px;
				padding: 16px 20px;
				background: var(--glow-surface, #fffdf9);
				border: 1px solid var(--glow-border, #d8cdb8);
				border-radius: 14px;
				box-shadow: 0 2px 10px rgba(42, 35, 60, 0.04);
				margin-bottom: 16px;
				transition: border-color 0.2s ease, box-shadow 0.2s ease;
			}
			.theme-dark .riyue-brand-card.glow-card {
				background: var(--background-secondary, #1e1e24);
				border-color: rgba(255, 255, 255, 0.14);
				box-shadow: none;
			}
			.riyue-brand-logo-disc {
				width: 54px;
				height: 54px;
				display: flex;
				align-items: center;
				justify-content: center;
				flex-shrink: 0;
			}
			.riyue-brand-title-line {
				display: flex;
				align-items: center;
				gap: 10px;
				flex-wrap: wrap;
				margin-bottom: 4px;
			}
			.riyue-brand-name-zh {
				font-size: 1.32rem !important;
				font-weight: 800 !important;
				color: var(--text-normal, #2a233c) !important;
				letter-spacing: 0.4px;
			}
			.riyue-brand-name-en {
				font-size: 1.08rem !important;
				font-weight: 700 !important;
				color: #ea580c !important;
				font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
			}
			/* 设置弹窗位于 .istarry-v5-root 之外，补齐标准 .glow-tag 暖橙静态浅底胶囊令牌 */
			.riyue-brand-card .glow-tag {
				display: inline-flex;
				align-items: center;
				justify-content: center;
				height: 24px;
				padding: 0 10px;
				border-radius: 999px;
				font-size: 11.5px;
				font-weight: 600;
				line-height: 1;
				letter-spacing: 0.3px;
				background: rgba(232, 118, 34, 0.12);
				color: #c25914;
				border: 1px solid rgba(232, 118, 34, 0.28);
			}
			.theme-dark .riyue-brand-card .glow-tag {
				background: rgba(245, 158, 11, 0.16);
				color: #fbbf24;
				border-color: rgba(245, 158, 11, 0.32);
			}
			.riyue-brand-tagline {
				font-size: 0.84rem;
				color: var(--text-muted, #6b7280);
				line-height: 1.45;
			}

			/* 核心分区卡片框（基于 .glow-card 组件化，取消黑色硬阴影与粗黑框） */
			.riyue-settings-box.glow-card {
				background: var(--glow-surface, #fffdf9);
				border: 1px solid var(--glow-border, #d8cdb8);
				border-radius: 14px;
				box-shadow: 0 2px 10px rgba(42, 35, 60, 0.04);
				padding: 20px 22px;
				margin-bottom: 18px;
				overflow: visible;
				transition: border-color 0.2s ease, box-shadow 0.2s ease;
			}
			.theme-dark .riyue-settings-box.glow-card {
				background: var(--background-secondary, #1e1e24);
				border-color: rgba(255, 255, 255, 0.14);
				box-shadow: none;
			}
			.riyue-settings-box .riyue-box-header {
				margin-bottom: 10px;
				padding-bottom: 12px;
				border-bottom: 1px dashed var(--glow-border, #d8cdb8);
			}
			.theme-dark .riyue-settings-box .riyue-box-header {
				border-bottom-color: rgba(255, 255, 255, 0.12);
			}
			.riyue-settings-box .riyue-box-title {
				margin: 0 0 6px 0 !important;
				font-size: 1.12rem !important;
				font-weight: 700 !important;
				color: var(--text-normal, #2a233c) !important;
				display: flex;
				align-items: center;
				gap: 8px;
			}
			.riyue-settings-box .riyue-box-desc {
				margin: 0 !important;
				font-size: 0.87rem !important;
				color: var(--text-muted, #6b7280) !important;
				line-height: 1.55;
			}

			/* 内部设置条目：紧贴标题区后的第一项不画顶虚线（彻底避免双虚线） */
			.riyue-settings-box .setting-item {
				background: transparent !important;
				border: none !important;
				border-top: 1px dashed var(--glow-border-subtle, #e7ddcb) !important;
				padding: 15px 0 !important;
				margin: 0 !important;
				border-radius: 0 !important;
			}
			.theme-dark .riyue-settings-box .setting-item {
				border-top-color: rgba(255, 255, 255, 0.1) !important;
			}
			.riyue-settings-box .riyue-box-header + .setting-item,
			.riyue-settings-box .setting-item:first-child {
				border-top: none !important;
				padding-top: 6px !important;
			}
			.riyue-settings-box .setting-item:last-of-type {
				padding-bottom: 4px !important;
			}
			.riyue-settings-box .setting-item-name {
				font-size: 0.94rem !important;
				font-weight: 600 !important;
				color: var(--text-normal, #2a233c) !important;
				margin-bottom: 4px !important;
			}
			.riyue-settings-box .setting-item-description {
				font-size: 0.84rem !important;
				color: var(--text-muted, #6b7280) !important;
				line-height: 1.55 !important;
			}
			.riyue-settings-box .setting-item-control {
				gap: 10px !important;
				flex-wrap: wrap;
				justify-content: flex-end;
			}

			/* 组件化输入与按钮：取消黑阴影，统一暖细边微质感 */
			.riyue-settings-box input.glow-input {
				background: var(--glow-input-bg, #fdf9f1) !important;
				border: 1px solid var(--glow-input-border, #d8cdb8) !important;
				border-radius: 8px !important;
				color: var(--glow-input-ink, #3a3226) !important;
				box-shadow: none !important;
				height: 32px !important;
				padding: 0 10px !important;
				font-size: 0.85rem !important;
				transition: border-color 0.16s ease, box-shadow 0.16s ease !important;
			}
			.theme-dark .riyue-settings-box input.glow-input {
				background: var(--background-primary, #17181d) !important;
				border-color: rgba(255, 255, 255, 0.16) !important;
				color: var(--text-normal, #e5e7eb) !important;
			}
			.riyue-settings-box input.glow-input:focus {
				border-color: var(--glow-input-focus, #f59e0b) !important;
				box-shadow: 0 0 0 3px var(--glow-input-focus-ring, rgba(245, 158, 11, 0.14)) !important;
			}
			.riyue-settings-box button.gradient-glow-btn {
				border-radius: 8px !important;
				padding: 0 14px !important;
				height: 32px !important;
				font-size: 0.84rem !important;
				font-weight: 600 !important;
				box-shadow: none !important;
				transform: none !important;
				cursor: pointer !important;
				transition: background-color 0.16s ease, border-color 0.16s ease !important;
			}
			.riyue-settings-box button.gradient-glow-btn:hover {
				transform: none !important;
				box-shadow: none !important;
			}
			.riyue-settings-box button.gradient-glow-btn[data-variant="secondary"] {
				background: var(--glow-surface, #fffdf9) !important;
				border: 1px solid var(--glow-border, #d8cdb8) !important;
				color: var(--text-normal, #3a3226) !important;
			}
			.riyue-settings-box button.gradient-glow-btn[data-variant="secondary"]:hover {
				border-color: #d97706 !important;
				background: #fdf6ea !important;
			}
			.riyue-settings-box button.gradient-glow-btn[data-variant="primary"] {
				background: linear-gradient(135deg, #f59e0b 0%, #ea580c 100%) !important;
				border: 1px solid transparent !important;
				color: #ffffff !important;
				font-weight: 700 !important;
			}
			.riyue-settings-box button.gradient-glow-btn[data-variant="primary"]:hover {
				filter: brightness(1.04);
			}
			.riyue-settings-box button.gradient-glow-btn[data-variant="danger"] {
				background: #fff5f2 !important;
				border: 1px solid #f5b5a4 !important;
				color: #c2410c !important;
			}
			.riyue-settings-box button.gradient-glow-btn[data-variant="danger"]:hover {
				background: #ffe8e0 !important;
				border-color: #ea580c !important;
			}
			.riyue-settings-box button.gradient-glow-btn:active {
				transform: none !important;
				box-shadow: none !important;
			}
			.theme-dark .riyue-settings-box button.gradient-glow-btn[data-variant="secondary"] {
				background: rgba(255, 255, 255, 0.06) !important;
				border-color: rgba(255, 255, 255, 0.16) !important;
				color: var(--text-normal, #e5e7eb) !important;
			}
			.theme-dark .riyue-settings-box button.gradient-glow-btn[data-variant="danger"] {
				background: rgba(234, 88, 12, 0.14) !important;
				border-color: rgba(234, 88, 12, 0.35) !important;
				color: #fdba74 !important;
			}

			/* 小白 3 步可视化极速换机卡片 */
			.riyue-step-guide-card {
				background: var(--glow-surface-subtle, #faf6f0);
				border: 1px solid var(--glow-border, #d8cdb8);
				border-radius: 10px;
				padding: 14px 16px;
				margin: 12px 0 16px;
			}
			.theme-dark .riyue-step-guide-card {
				background: rgba(255, 255, 255, 0.03);
				border-color: rgba(255, 255, 255, 0.14);
			}
			.riyue-step-guide-title {
				font-size: 0.88rem;
				font-weight: 700;
				color: var(--text-normal, #2a233c);
				margin-bottom: 10px;
			}
			.riyue-step-guide-grid {
				display: grid;
				grid-template-columns: repeat(3, 1fr);
				gap: 12px;
			}
			@media (max-width: 600px) {
				.riyue-step-guide-grid {
					grid-template-columns: 1fr;
				}
			}
			.riyue-step-item {
				background: var(--glow-surface, #fffdf9);
				border: 1px solid var(--glow-border-subtle, #e7ddcb);
				border-radius: 8px;
				padding: 10px 12px;
				display: flex;
				gap: 8px;
				align-items: flex-start;
			}
			.theme-dark .riyue-step-item {
				background: var(--background-secondary, #25252c);
				border-color: rgba(255, 255, 255, 0.1);
			}
			.riyue-step-num {
				display: inline-flex;
				align-items: center;
				justify-content: center;
				width: 22px;
				height: 22px;
				border-radius: 50%;
				background: #F59E0B;
				color: #ffffff;
				font-size: 0.75rem;
				font-weight: 700;
				flex-shrink: 0;
			}
			.riyue-step-text {
				font-size: 0.82rem;
				line-height: 1.45;
				color: var(--text-normal, #2a233c);
			}
			.riyue-step-text b {
				display: block;
				margin-bottom: 2px;
				color: #F59E0B;
			}

			/* 拖拽还原 Dropzone 区域 */
			.riyue-dropzone {
				border: 1px dashed var(--glow-border, #d8cdb8);
				border-radius: 10px;
				padding: 14px 18px;
				margin-top: 14px;
				display: flex;
				align-items: center;
				justify-content: center;
				gap: 12px;
				background: rgba(245, 158, 11, 0.05);
				cursor: pointer;
				transition: all 0.2s ease;
			}
			.theme-dark .riyue-dropzone {
				border-color: rgba(255, 255, 255, 0.2);
				background: rgba(255, 255, 255, 0.02);
			}
			.riyue-dropzone:hover, .riyue-dropzone.is-dragover {
				background: rgba(245, 158, 11, 0.12);
				border-color: #F59E0B;
			}
			.riyue-dropzone-icon {
				font-size: 1.4rem;
			}
			.riyue-dropzone-title {
				font-size: 0.88rem;
				font-weight: 700;
				color: var(--text-normal, #2a233c);
			}
			.riyue-dropzone-hint {
				font-size: 0.8rem;
				color: var(--text-muted, #6b7280);
			}

			/* 手机端设置页防溢出紧凑适配 */
			@media (max-width: 600px) {
				.riyue-brand-card.glow-card {
					padding: 14px;
					gap: 12px;
				}
				.riyue-settings-box.glow-card {
					padding: 16px 14px;
				}
				.riyue-settings-box .setting-item {
					flex-direction: column !important;
					align-items: stretch !important;
					gap: 10px !important;
				}
				.riyue-settings-box .setting-item-control {
					justify-content: flex-start !important;
					width: 100%;
				}
				.riyue-settings-box input.glow-input {
					flex: 1 1 auto !important;
					width: 100% !important;
					min-width: 0 !important;
				}
			}
		`;

	// =========================================================================
	// 顶部中英品牌名片栏（组件化：.glow-card + .glow-tag）
	// =========================================================================
	const applyGlowBtn = (
		btnEl: HTMLButtonElement,
		variant: "primary" | "secondary" | "danger" = "secondary"
	) => {
		btnEl.classList.add("gradient-glow-btn");
		btnEl.dataset.variant = variant;
		btnEl.dataset.size = "sm";
		btnEl.dataset.particle = "off";
	};

	const createSettingsCard = (moduleBox?: string): HTMLDivElement => {
		const card = containerEl.createDiv({ cls: "riyue-settings-box glow-card" });
		card.dataset.variant = "section";
		card.dataset.hover = "none";
		if (moduleBox) card.dataset.moduleBox = moduleBox;
		return card;
	};

	const brandCard = containerEl.createDiv({ cls: "riyue-brand-card glow-card" });
	brandCard.dataset.variant = "section";
	brandCard.dataset.hover = "none";
	const brandLeft = brandCard.createDiv({ cls: "riyue-brand-left" });
	const logoDisc = brandLeft.createDiv({ cls: "riyue-brand-logo-disc" });
	logoDisc.innerHTML = sunMoonLogoSvg("settings-header-hero", 54);

	const brandRight = brandCard.createDiv({ cls: "riyue-brand-right" });
	const titleLine = brandRight.createDiv({ cls: "riyue-brand-title-line" });
	titleLine.createSpan({ cls: "riyue-brand-name-zh", text: "日月同辉" });
	titleLine.createSpan({ cls: "riyue-brand-name-en", text: IS_PERSONAL ? "SunMoonGlow Pro" : "SunMoonGlow" });
	const isProActive = plugin.licenseManager.checkValidity().isValid;
	const versionTag = titleLine.createSpan({
		cls: "glow-tag",
		text: `${isProActive ? "Pro 已激活" : "社区免费版"} v${plugin.manifest.version || "1.0.0"}`,
	});
	versionTag.dataset.variant = "warm";
	versionTag.dataset.size = "md";
	brandRight.createDiv({
		cls: "riyue-brand-tagline",
		text: "Local-First 本地优先 · 温润手账微质感 · 专注心流工作台与智慧书房协同系统",
	});

	const isLicenseLocked = LICENSE_GATE_ENABLED && !plugin.licenseManager.checkValidity().isValid;
	containerEl.dataset.riyueLicenseLocked = isLicenseLocked ? "1" : "0";

	// =========================================================================
	// 模块分类筛选胶囊槽（未激活/已解绑状态下隐藏，仅保留授权管理卡片）
	// =========================================================================
	const capsuleTrack = isLicenseLocked ? null : containerEl.createDiv({ cls: "riyue-nav-capsule-track" });
	const tabs = [
		{
			id: "all",
			label: "全部",
			svg: `<svg viewBox="0 0 16 16" width="13" height="13" fill="currentColor"><rect x="1.5" y="1.5" width="5.5" height="5.5" rx="1.5"/><rect x="9" y="1.5" width="5.5" height="5.5" rx="1.5"/><rect x="1.5" y="9" width="5.5" height="5.5" rx="1.5"/><rect x="9" y="9" width="5.5" height="5.5" rx="1.5"/></svg>`
		},
		...(LICENSE_GATE_ENABLED ? [{
			id: "license",
			label: "商业授权",
			svg: `<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="3.5"/><path d="M8.5 8.5L14 14M11.5 11.5L13.5 9.5M10 13L12 11"/></svg>`
		}] : []),
		{
			id: "updater",
			label: "在线更新",
			svg: `<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M1 4v4h4M15 12v-4h-4"/><path d="M13.5 6A6 6 0 0 0 3.5 4.5L1 8m14 0l-2.5 3.5A6 6 0 0 1 2.5 10"/></svg>`
		},
		{
			id: "backup",
			label: "备份与换机",
			svg: `<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 2h8l3 3v8a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z"/><path d="M5 2v3h6V2"/><rect x="4.5" y="9" width="7" height="4" rx="0.5"/></svg>`
		},
		{
			id: "modules",
			label: "模块显隐",
			svg: `<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M1 8s2.5-5 7-5 7 5 7 5 7 5-2.5 5-7 5-7-5-7-5z"/><circle cx="8" cy="8" r="2.5"/></svg>`
		},
		{
			id: "ai",
			label: "智库 AI",
			svg: `<svg viewBox="0 0 16 16" width="13" height="13" fill="currentColor"><path d="M8 1l1.5 4.5L14 7l-4.5 1.5L8 13l-1.5-4.5L2 7l4.5-1.5L8 1zM13 11l.75 2.25L16 14l-2.25.75L13 17l-.75-2.25L10 14l2.25-.75L13 11z"/></svg>`
		}
	];

	const currentActiveTab = getActiveSettingsTabId();

	// 顶部导航胶囊已随偏好设置统一收口到插件内部，这里不再渲染重复分页栏
	if (capsuleTrack) capsuleTrack.remove();

	const mkBadgeSvg = (paths: string, color = "#b45309") =>
		`<span style="display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:7px;background:#fef3c7;border:1.2px solid rgba(180,83,9,0.28);color:${color};flex:0 0 auto;margin-right:8px;"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${paths}</svg></span>`;
	const mkInlineSvg = (paths: string, size = 14, color = "currentColor") =>
		`<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex:0 0 auto;vertical-align:-2px;">${paths}</svg>`;

	const setHeadingIcon = (el: HTMLElement, paths: string, title: string, color = "#b45309") => {
		el.style.display = "flex";
		el.style.alignItems = "center";
		el.innerHTML = `${mkBadgeSvg(paths, color)}<span>${title}</span>`;
	};

	const setBtnIconText = (btnEl: HTMLButtonElement, paths: string, label: string) => {
		btnEl.style.display = "inline-flex";
		btnEl.style.alignItems = "center";
		btnEl.style.justifyContent = "center";
		btnEl.style.gap = "6px";
		btnEl.innerHTML = `${mkInlineSvg(paths, 13)}<span>${label}</span>`;
	};

	const SVG_KEY = `<circle cx="7.5" cy="15.5" r="4.5"/><path d="M10.8 12.2L20 3"/><path d="M17 6l3 3"/><path d="M14.5 8.5l2.5 2.5"/>`;
	const SVG_REFRESH = `<path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/>`;
	const SVG_SAVE = `<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/>`;
	const SVG_SLIDERS = `<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>`;
	const SVG_BULB = `<path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/>`;
	const SVG_BOX = `<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>`;
	const SVG_FOLDER = `<path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z"/>`;
	const SVG_EXPORT = `<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>`;
	const SVG_IMPORT = `<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>`;
	const SVG_UNLINK = `<path d="M18.84 12.25l1.72-1.71a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M5.17 11.75l-1.71 1.71a5 5 0 0 0 7.07 7.07l1.71-1.71"/><line x1="8" y1="2" x2="8" y2="5"/><line x1="2" y1="8" x2="5" y2="8"/><line x1="16" y1="19" x2="16" y2="22"/><line x1="19" y1="16" x2="22" y2="16"/>`;
	const SVG_ALERT = `<circle cx="12" cy="12" r="9.5"/><line x1="12" y1="8" x2="12" y2="12.5"/><line x1="12" y1="16" x2="12.01" y2="16" stroke-width="2.5"/>`;
	const SVG_LOCK = `<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>`;

	// =========================================================================
	// 模块一：SunMoonGlow Pro 许可证管理（免费版永久可用，输入授权码解锁全部高阶模块）
	// =========================================================================
	{
		const licBox = createSettingsCard("license");

		const licHeader = licBox.createDiv({ cls: "riyue-box-header" });
		const licTitleEl = licHeader.createEl("h2", { cls: "riyue-box-title" });
		setHeadingIcon(licTitleEl, SVG_KEY, "SunMoonGlow Pro 许可证");
		licHeader.createEl("p", {
			text: "基础工作台与免费导入 / 完整拆解 2 本书永久免费使用；激活 Pro 许可证即可一次性解锁无限电子书拆解、AI 知识库、智囊团、四象限法、出勤统计与财务管理。",
			cls: "riyue-box-desc",
		});

		const licData = plugin.licenseManager.getLicenseData();
		const validity = plugin.licenseManager.checkValidity();

		const renderActiveStatusHtml = (lic: any, val: any) => {
			const maskedKey = lic.licenseCode 
				? lic.licenseCode.slice(0, 9) + "****" + lic.licenseCode.slice(13)
				: "未知";
			const planInfo = getPlanDisplayName(lic);
			const maxDevices = typeof lic.maxDevices === "number" && lic.maxDevices > 0 ? lic.maxDevices : 5;
			const boundCount = typeof lic.boundDeviceCount === "number" && lic.boundDeviceCount > 0 ? lic.boundDeviceCount : 1;
			return `<div>🟢 已激活 · <b>${planInfo.name}</b> | 授权码: ${maskedKey}</div><div style="margin-top: 5px; color: var(--text-muted, #6b7280); line-height: 1.45;">有效期至: ${lic.expiresAt || "365天后"} (剩余 ${val.remainingDays ?? 365} 天) | 已绑定 ${boundCount}/${maxDevices} 台设备（电脑 / 平板 / 手机全端通用，同设备多库共享不重复占名额）</div>`;
		};

		const settingItem = new Setting(licBox)
			.setName("授权状态");

		if (validity.isValid) {
			settingItem.descEl.innerHTML = renderActiveStatusHtml(licData, validity);
		} else if (validity.reason === "DISABLED") {
			settingItem.descEl.innerHTML = `<span style="display:inline-flex;align-items:center;gap:6px;color:#9f1239;">${mkInlineSvg(SVG_ALERT, 14, "#e11d48")}<span>授权已被冻结（${licData.freezeReason || "已被作者在后台停用"}）</span></span>`;
		} else if (validity.reason === "UNBOUND") {
			settingItem.descEl.innerHTML = `<span style="display:inline-flex;align-items:center;gap:6px;color:#92400e;">${mkInlineSvg(SVG_UNLINK, 14, "#d97706")}<span>设备已解绑，请重新输入授权码激活</span></span>`;
		} else if (validity.reason === "EXPIRED") {
			settingItem.descEl.innerHTML = `<span style="display:inline-flex;align-items:center;gap:6px;color:#9f1239;">${mkInlineSvg(SVG_ALERT, 14, "#e11d48")}<span>${getPlanDisplayName(licData).name}已到期（到期日: ${validity.expiresAt}），请输入新授权码续费</span></span>`;
		} else if (validity.reason === "DEVICE_MISMATCH") {
			settingItem.descEl.innerHTML = `<span style="display:inline-flex;align-items:center;gap:6px;color:#9f1239;">${mkInlineSvg(SVG_ALERT, 14, "#e11d48")}<span>该授权码已绑定其他设备，请先在原设备解绑</span></span>`;
		} else {
			settingItem.descEl.innerHTML = `<span style="display:inline-flex;align-items:center;gap:6px;">${mkInlineSvg(SVG_LOCK, 13, "#6b7280")}<span>当前为社区免费版（如需解锁 Pro 高级模块，可在下方输入授权码激活）</span></span>`;
		}

		if (validity.isValid) {
			const refreshAtNextDay = () => {
				if (!settingItem.settingEl.isConnected) return;
				const latest = plugin.licenseManager.checkValidity();
				if (latest.isValid) {
					settingItem.descEl.innerHTML = renderActiveStatusHtml(licData, latest);
				} else if (latest.reason === "EXPIRED") {
					settingItem.setDesc(`⚠️ ${getPlanDisplayName(licData).name}已到期（到期日: ${latest.expiresAt}），请续费或输入新授权码`);
					return;
				}
				const now = new Date();
				const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
				window.setTimeout(refreshAtNextDay, midnight.getTime() - Date.now() + 1000);
			};
			const now = new Date();
			const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
			window.setTimeout(refreshAtNextDay, midnight.getTime() - Date.now() + 1000);
		}

		if (validity.isValid) {
			settingItem.addButton(btn => {
				applyGlowBtn(btn.buttonEl, "danger");
				btn.setButtonText("解绑此设备")
					.onClick(async () => {
						const confirmed = await showRetroConfirm({
							title: "换机解绑提示",
							badge: "换机须知",
							parentEl: containerEl,
							items: [
								"同一授权码最多同时支持 5 台设备（如电脑 + 平板 + 手机）在线使用。",
								"本次解绑仅注销当前设备，不会影响同一授权码已绑定的其他设备。",
								"解绑后本机授权将立即失效，释放 1 个设备席位，您可在新设备上输码激活。",
								"若仅在当前设备日常使用、更新或重启插件，无需解绑。"
							],
							question: "确定要注销并解绑当前设备吗？",
							confirmText: "✦ 确认解绑当前设备",
							cancelText: "取消"
						});
						if (!confirmed) return;

						btn.setDisabled(true);
						btn.setButtonText("正在申请解绑…");
						const res = await plugin.licenseManager.unbind();
						if (res.success) {
							refreshWorkbenchLeaves(plugin);
							const rerender = (containerEl as any)._riyueRerenderSettings;
							if (typeof rerender === "function") {
								rerender();
							} else {
								containerEl.empty();
								renderWorkbenchSettings(containerEl, plugin);
							}
						} else {
							btn.setDisabled(false);
							btn.setButtonText("解绑此设备");
						}
					});
			});
		} else {
			settingItem.addButton(btn => {
				applyGlowBtn(btn.buttonEl, "primary");
				btn.setButtonText("前往工作台激活")
					.onClick(async () => {
						await plugin.activateWorkbenchView();
					});
			});
		}

		// 更换或续费授权码
		let newCodeInput: any = null;
		new Setting(licBox)
			.setName("更换或续费授权码")
			.setDesc("购买了新授权（3天体验卡、月度订阅或年度VIP）？在此直接输入新授权码即可自主兑换激活与顺延追加。")
			.addText(text => {
				text.setPlaceholder("粘贴新授权码 XXXX-XXXX...");
				text.inputEl.classList.add("glow-input");
				text.inputEl.dataset.size = "sm";
				text.inputEl.style.width = "220px";
				text.inputEl.style.fontFamily = "monospace";
				newCodeInput = text;
			})
			.addButton(btn => {
				applyGlowBtn(btn.buttonEl, "primary");
				btn.setButtonText("✦ 立即兑换 / 升级")
					.onClick(async () => {
						const val = newCodeInput?.getValue()?.trim();
						if (!val) {
							new Notice("请输入新的授权码");
							return;
						}
						btn.setDisabled(true);
						btn.setButtonText("正在核验…");
						const res = await plugin.licenseManager.activate(val);
						if (res.success) {
							new Notice(`🎉 恭喜！${res.message}`);
							refreshWorkbenchLeaves(plugin);
							const rerender = (containerEl as any)._riyueRerenderSettings;
							if (typeof rerender === "function") {
								rerender();
							} else {
								containerEl.empty();
								renderWorkbenchSettings(containerEl, plugin);
							}
						} else {
							btn.setDisabled(false);
							btn.setButtonText("✦ 立即兑换 / 升级");
							new Notice(`❌ 兑换失败: ${res.message}`, 6000);
						}
					});
			});

		new Setting(licBox)
			.setName("本机安装标识")
			.setDesc("首次运行时生成，用于授权绑定及售后核对；并非硬件序列号")
			.addText(text => {
				text.setValue(plugin.licenseManager.getDeviceId());
				text.inputEl.classList.add("glow-input");
				text.inputEl.dataset.size = "sm";
				text.inputEl.readOnly = true;
				text.inputEl.style.fontFamily = "monospace";
				text.inputEl.style.fontWeight = "700";
				text.inputEl.style.opacity = "1";
			})
			.addButton(btn => {
				applyGlowBtn(btn.buttonEl, "secondary");
				btn.setButtonText("复制")
					.onClick(() => {
						navigator.clipboard?.writeText(plugin.licenseManager.getDeviceId());
						new Notice("已复制本机设备码: " + plugin.licenseManager.getDeviceId());
					});
			});

		if (isLicenseLocked) {
			const lockNote = containerEl.createDiv({ cls: "glow-card" });
			lockNote.dataset.variant = "item";
			lockNote.dataset.hover = "none";
			lockNote.style.cssText = `
				margin-top: 12px;
				padding: 12px 16px;
				border-style: dashed;
				font-size: 12.5px;
				line-height: 1.55;
				text-align: center;
				color: var(--text-muted, #6b5e4c);
			`;
			lockNote.innerHTML = `<span style="display:inline-flex;align-items:center;gap:6px;">${mkInlineSvg(SVG_LOCK, 13, "#8a6d4b")}<span>完成正版授权激活后，即可在工作台内部「偏好设置」中使用全部设置项。</span></span>`;
			return;
		}
	}

	// 所有日常配置（模块显隐 / 智库 AI 与仓库融合 / 备份与换机 / 在线更新）均已统一收口至插件内部「偏好设置」
	containerEl.dataset.riyueSettingsConsolidated = "1";
	const centerBox = createSettingsCard();
	const centerHeader = centerBox.createDiv({ cls: "riyue-box-header" });
	const centerTitleEl = centerHeader.createEl("h2", { cls: "riyue-box-title" });
	setHeadingIcon(centerTitleEl, SVG_SLIDERS, "设置中心已统一收口至插件内部");
	centerHeader.createEl("p", {
		text: "「核心模块显隐」「智库 AI 与本地仓库融合」「视觉伴侣」「龙珠专注」「数据备份与换机」均已整合至 SunMoonGlow 顶部右上角「⚙ 设置」中，所见即所得、即时生效。",
		cls: "riyue-box-desc",
	});
	new Setting(centerBox)
		.setName("打开 SunMoonGlow 偏好设置")
		.setDesc("一键关闭当前弹窗并直达工作台内部设置中心")
		.addButton((btn) => {
			applyGlowBtn(btn.buttonEl, "primary");
			btn
				.setButtonText("打开内部设置中心 →")
				.onClick(async () => {
					try { (plugin.app as any)?.setting?.close?.(); } catch (_) {}
					try { await (plugin as any).activateWorkbench?.(); } catch (_) {}
					setTimeout(() => {
						window.dispatchEvent(new CustomEvent("riyue-open-internal-settings"));
					}, 60);
				});
		});
	return;

	// =========================================================================
	// 模块：在线更新与版本管理 (One-Click In-App Hot Updater)
	// =========================================================================
	const updateBox = containerEl.createDiv({ cls: "riyue-settings-box" });
	updateBox.dataset.moduleBox = "updater";

	const updateHeader = updateBox.createDiv({ cls: "riyue-box-header" });
	const updateTitleEl = updateHeader.createEl("h2", { cls: "riyue-box-title" });
	setHeadingIcon(updateTitleEl, SVG_REFRESH, "软件版本与一键热更新");
	updateHeader.createEl("p", {
		text: "支持在 Obsidian 内原地静默热更新。当发布新版本时，点击下方按钮即可一键下载并自动替换最新核心代码，无需重新下载安装包，您的所有笔记与计划数据 100% 完好保留。",
		cls: "riyue-box-desc",
	});

	const versionSetting = new Setting(updateBox)
		.setName("当前安装版本")
		.setDesc(`v${plugin.manifest.version || "1.0.0"}（SunMoonGlow Pro 正式版）`);

	const statusEl = updateBox.createDiv({ cls: "riyue-update-status-container" });
	statusEl.style.cssText = "margin-top: 10px; display: none;";

	versionSetting.addButton((btn) => {
		btn.setButtonText("✦ 检查最新版本")
			.setCta()
			.onClick(async () => {
				btn.setDisabled(true);
				btn.setButtonText("正在连接服务器…");
				const serverUrl = plugin.licenseManager?.getServerUrl() || DEFAULT_SERVER_URL;
				const serverHost = serverUrl.replace(/^https?:\/\//i, "").replace(/\/.*$/, "");
				statusEl.style.display = "block";
				statusEl.innerHTML = `<div style="padding: 10px 14px; background: #fbf7ef; border: 1.5px solid #2a233c; border-radius: 8px; font-size: 13px; color: #2a233c;">正在连接正版更新服务器 (${serverHost}) 获取最新版本清单…</div>`;

				try {
					const res = await checkForUpdate(plugin.manifest.version, serverUrl);

					btn.setDisabled(false);
					btn.setButtonText("✦ 检查最新版本");

					if (!res) {
						statusEl.innerHTML = `<div style="padding: 10px 14px; background: #fff1f2; border: 1.5px solid #fda4af; border-radius: 8px; font-size: 13px; color: #9f1239;">⚠️ 暂未能连接到更新服务器，请检查网络连接稍后重试。</div>`;
						return;
					}

					if (!res.hasUpdate) {
						statusEl.innerHTML = `<div style="padding: 10px 14px; background: #f0fdf4; border: 1.5px solid #86efac; border-radius: 8px; font-size: 13px; color: #166534;">🟢 当前已是最新版本 (v${res.currentVersion})，无需更新。</div>`;
						return;
					}

					// 发现新版本！展示升级卡片
					plugin.availableUpdate = res;
					window.dispatchEvent(new CustomEvent("riyue-update-checked", { detail: res }));
					statusEl.innerHTML = `
						<div style="padding: 16px; background: #fffbeb; border: 2px solid #2a233c; box-shadow: 2px 2px 0 #2a233c; border-radius: 12px; font-size: 13px; color: #2a233c;">
							<div style="font-weight: 800; font-size: 14px; color: #b45309; margin-bottom: 8px;">🎉 发现新版本 v${res.latestVersion}（当前版本: v${res.currentVersion}）</div>
							<div style="margin-bottom: 12px;">${formatReleaseNotesHtml(res.releaseNotes)}</div>
							<button class="mod-cta riyue-do-update-btn" style="background:#ea580c;color:#ffffff;border:1.5px solid #2a233c;box-shadow:2px 2px 0 #2a233c;padding:6px 16px;border-radius:6px;font-weight:750;cursor:pointer;">🚀 立即一键热更新至 v${res.latestVersion}</button>
						</div>
					`;

					const updateBtn = statusEl.querySelector<HTMLButtonElement>(".riyue-do-update-btn");
					if (updateBtn) {
						updateBtn.onclick = async () => {
							updateBtn.disabled = true;
							updateBtn.innerText = "正在下载与替换文件…";
							const ok = await performHotUpdate(plugin, res);
							if (ok) {
								updateBtn.innerText = "✅ 更新完成！正在重载…";
								statusEl.innerHTML = `<div style="padding: 12px 16px; background: #f0fdf4; border: 2px solid #2a233c; box-shadow: 2px 2px 0 #2a233c; border-radius: 12px; font-size: 13px; color: #166534; font-weight: 750;">✦ 已成功更新至 v${res.latestVersion}！</div>`;
								await reloadPluginAfterUpdate(plugin);
							} else {
								updateBtn.disabled = false;
								updateBtn.innerText = "重试更新";
							}
						};
					}
				} catch (err: any) {
					btn.setDisabled(false);
					btn.setButtonText("✦ 检查最新版本");
					statusEl.innerHTML = `<div style="padding: 10px 14px; background: #fff1f2; border: 1.5px solid #fda4af; border-radius: 8px; font-size: 13px; color: #9f1239;">更新检测异常: ${err?.message || "未知错误"}</div>`;
				}
			});
	});

	// =========================================================================
	// 模块二：数据备份与换机迁移
	// =========================================================================
	const backupBox = containerEl.createDiv({ cls: "riyue-settings-box" });
	backupBox.dataset.moduleBox = "backup";

	const backupHeader = backupBox.createDiv({ cls: "riyue-box-header" });
	const backupTitleEl = backupHeader.createEl("h2", { cls: "riyue-box-title" });
	setHeadingIcon(backupTitleEl, SVG_SAVE, "数据备份与换机迁移");
	backupHeader.createEl("p", {
		text: "日月同辉践行 Local-First 本地优先设计，所有日记、计划与阅读数据 100% 存放在您的电脑本地。换机或重装系统时，可通过以下两种方式无痛迁移：",
		cls: "riyue-box-desc",
	});

	// 小白 3 步可视化极速指引卡片
	const guideCard = backupBox.createDiv({ cls: "riyue-step-guide-card" });
	const guideTitle = guideCard.createDiv({ cls: "riyue-step-guide-title" });
	guideTitle.style.display = "flex";
	guideTitle.style.alignItems = "center";
	guideTitle.style.gap = "6px";
	guideTitle.innerHTML = `${mkInlineSvg(SVG_BULB, 14, "#b45309")}<span>小白 3 步无痛换机 / 迁移指引（无需任何代码知识）：</span>`;
	const grid = guideCard.createDiv({ cls: "riyue-step-guide-grid" });
	
	const step1 = grid.createDiv({ cls: "riyue-step-item" });
	step1.createSpan({ cls: "riyue-step-num", text: "1" });
	step1.createDiv({ cls: "riyue-step-text" }).innerHTML = "<b>旧电脑点「导出备份」</b>浏览器将自动保存一份 .json 备份文件到您的下载文件夹";

	const step2 = grid.createDiv({ cls: "riyue-step-item" });
	step2.createSpan({ cls: "riyue-step-num", text: "2" });
	step2.createDiv({ cls: "riyue-step-text" }).innerHTML = "<b>发送到新电脑</b>通过微信文件助手、网盘或 U 盘将该备份文件发送到新电脑";

	const step3 = grid.createDiv({ cls: "riyue-step-item" });
	step3.createSpan({ cls: "riyue-step-num", text: "3" });
	step3.createDiv({ cls: "riyue-step-text" }).innerHTML = "<b>新电脑拖入或点「导入」</b>直接把备份拖入下方虚线框，1 秒无缝恢复全部数据！";

	// === 方案零：凭授权码一键云同步（全平台推荐 · 无需第三方同步软件） ===
	const cloudSyncCard = backupBox.createDiv({ cls: "riyue-cloud-sync-card" });
	cloudSyncCard.style.padding = "12px 14px";
	cloudSyncCard.style.marginBottom = "14px";
	cloudSyncCard.style.border = "1.5px solid #2a233c";
	cloudSyncCard.style.borderRadius = "10px";
	cloudSyncCard.style.background = "#FFFDF9";
	cloudSyncCard.style.boxShadow = "2px 2px 0 #2a233c";

	const formatSyncTime = (ts: number): string => {
		if (!ts) return "尚未同步";
		try {
			const d = new Date(ts);
			const pad = (n: number) => String(n).padStart(2, "0");
			return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
		} catch (_) {
			return "未知";
		}
	};

	const cloudToggleSetting = new Setting(cloudSyncCard)
		.setName("☁️ 凭授权码一键云同步（Mac / Win / 手机 / 平板）")
		.setDesc("只需输入同一个授权码，就能在电脑、手机和平板之间自动加密同步工作台与书房数据，不用再额外付费买官方同步，也不用折腾第三方同步工具。如果您已经在使用 Obsidian 官方同步或 iCloud 同步整个笔记库，保持关闭即可，两边互不影响。")
		.addToggle((toggle) => {
			toggle
				.setValue(Boolean(plugin.workbenchSettings.cloudSyncEnabled))
				.onChange(async (val) => {
					if (val) {
						const lic = plugin.licenseManager?.getLicenseData();
						if (!lic?.licenseCode) {
							toggle.setValue(false);
							new Notice("⚠️ 请先在上方输入授权码激活后，再开启云同步", 4500);
							return;
						}
					}
					plugin.workbenchSettings.cloudSyncEnabled = val;
					await plugin.saveWorkbenchSettings();
					plugin.cloudSync?.restartPollTimer();
					if (val) {
						void plugin.cloudSync?.syncNow({ silent: false });
					} else {
						new Notice("已关闭云同步（本地数据不受影响）", 3000);
					}
				});
		});
	cloudToggleSetting.settingEl.style.borderTop = "none";
	cloudToggleSetting.settingEl.style.paddingTop = "2px";

	const cloudWarnEl = cloudSyncCard.createDiv({ cls: "riyue-cloud-sync-warn" });
	cloudWarnEl.style.margin = "8px 0";
	cloudWarnEl.style.padding = "9px 12px";
	cloudWarnEl.style.borderRadius = "8px";
	cloudWarnEl.style.background = "#FFF7ED";
	cloudWarnEl.style.border = "1.5px solid #EA580C";
	cloudWarnEl.style.color = "#9A3412";
	cloudWarnEl.style.fontSize = "12px";
	cloudWarnEl.style.lineHeight = "1.55";
	cloudWarnEl.setText("⚠️ 安全提醒：同一授权码会自动同步您的工作台与智慧书房数据；若开启下方「同步 AI API Key」，您的 AI 密钥也会一并同步（直接关联个人账户余额与费用）。切记请勿将授权码交给不熟悉的人、外借或与他人拼单共享，以免隐私泄露或造成财产损失；在公共电脑使用后，请及时关闭云同步并解绑设备。");

	new Setting(cloudSyncCard)
		.setName("同时同步 AI API Key（默认关闭）")
		.setDesc("开启后手机/平板免重填 API Key；涉及个人 AI 账户余额，请仅在本人私人设备开启。")
		.addToggle((toggle) => {
			toggle
				.setValue(Boolean(plugin.workbenchSettings.cloudSyncIncludeApiKey))
				.onChange(async (val) => {
					plugin.workbenchSettings.cloudSyncIncludeApiKey = val;
					await plugin.saveWorkbenchSettings();
					if (val && plugin.workbenchSettings.cloudSyncEnabled) {
						void plugin.cloudSync?.syncNow({ silent: false, pushLocal: true });
					}
				});
		});

	const cloudStatusLine = cloudSyncCard.createDiv({ cls: "riyue-cloud-sync-status" });
	cloudStatusLine.style.fontSize = "12px";
	cloudStatusLine.style.color = "#6b7280";
	cloudStatusLine.style.margin = "4px 0 8px";

	const renderCloudStatus = () => {
		const st = plugin.cloudSync?.getStatus();
		if (!st) {
			cloudStatusLine.setText("状态：未初始化");
			return;
		}
		const timeText = formatSyncTime(st.lastSyncAt || plugin.workbenchSettings.cloudSyncLastAt);
		const extra = st.assetSummary ? ` · ${st.assetSummary}` : "";
		cloudStatusLine.setText(`当前状态：${st.message} ｜ 上次同步：${timeText}${extra}`);
	};
	renderCloudStatus();

	if (plugin.cloudSync) {
		const unsub = plugin.cloudSync.onStatusChange(() => {
			if (!cloudStatusLine.isConnected) {
				unsub();
				return;
			}
			renderCloudStatus();
		});
	}

	new Setting(cloudSyncCard)
		.setName("手动触发同步")
		.setDesc("联网状态下会自动静默同步（本地改动约 2 秒自动上传，其他设备每 10 秒及切回前台自动拉取），也可随时手动点一次立即同步。")
		.addButton((btn) => {
			btn
				.setButtonText("立即同步")
				.setCta()
				.onClick(async () => {
					if (!plugin.workbenchSettings.cloudSyncEnabled) {
						new Notice("请先打开上方的「凭授权码一键云同步」开关", 3500);
						return;
					}
					await plugin.cloudSync?.syncNow({ silent: false, pushLocal: true, syncAssets: true });
					refreshWorkbenchLeaves(plugin);
				});
		});

	// 同步目录配置：核心业务数据分片存储在笔记库可见文件夹中，兼容 Remotely Save / iCloud / Obsidian Sync
	let pendingDataFolder = plugin.workbenchSettings.dataFolder || DEFAULT_DATA_FOLDER;
	const dataFolderSetting = new Setting(backupBox)
		.setDesc("核心业务数据（待办、计划、日程、灵感、手稿、回收站、专注统计）将按模块/时间拆分存放在此笔记库可见文件夹中，便于 Remotely Save / iCloud / Obsidian Sync 跨平台无冲突同步。");
	dataFolderSetting.nameEl.style.display = "flex";
	dataFolderSetting.nameEl.style.alignItems = "center";
	dataFolderSetting.nameEl.style.gap = "6px";
	dataFolderSetting.nameEl.innerHTML = `${mkInlineSvg(SVG_FOLDER, 15, "#b45309")}<span>跨平台同步数据目录</span>`;

	dataFolderSetting
		.addText((text) => {
			text
				.setPlaceholder(DEFAULT_DATA_FOLDER)
				.setValue(pendingDataFolder)
				.onChange((value) => {
					pendingDataFolder = value;
				});
		})
		.addButton((btn) => {
			btn
				.setButtonText("应用并迁移")
				.setCta()
				.onClick(async () => {
					const target = normalizeDataFolder(pendingDataFolder, normalizePath);
					const current = plugin.workbenchSettings.dataFolder || DEFAULT_DATA_FOLDER;
					if (target === current) {
						new Notice(`当前已使用同步目录：${current}/`, 2500);
						return;
					}
					try {
						const finalDir = await plugin.updateDataFolder(target, true);
						pendingDataFolder = finalDir;
						new Notice(`✅ 同步目录已更新为 ${finalDir}/，现有业务数据已同步写入新目录！`, 4500);
					} catch (e: any) {
						new Notice(`❌ 更新同步目录失败：${e?.message || e}`, 5000);
					}
				});
		});

	// 方案一：整库无缝迁移（换机强烈推荐 · 10秒还原）
	const plan1Setting = new Setting(backupBox)
		.setDesc("换新电脑或重装系统时最省心的方法：直接将当前整个 Obsidian 笔记库文件夹复制到新电脑，在新电脑打开该文件夹即可 100% 完整还原所有日记、书架、龙珠、进度与工作台设置，无需任何繁琐配置。");
	plan1Setting.nameEl.style.display = "flex";
	plan1Setting.nameEl.style.alignItems = "center";
	plan1Setting.nameEl.style.gap = "6px";
	plan1Setting.nameEl.innerHTML = `${mkInlineSvg(SVG_BOX, 15, "#b45309")}<span>方案一：整库无缝迁移（换机强烈推荐 · 10秒还原）</span>`;

	plan1Setting.addButton((btn) => {
		setBtnIconText(btn.buttonEl, SVG_FOLDER, "定位当前笔记库文件夹");
		btn
			.setTooltip("在系统访达/资源管理器中查看并高亮选中当前笔记库文件夹")
			.onClick(() => {
				try {
					const adapter = plugin.app.vault.adapter as any;
					const basePath = adapter.getBasePath ? adapter.getBasePath() : adapter.basePath;
					const electron = (window as any).require ? (window as any).require("electron") : null;
					if (electron?.shell && basePath) {
						if (typeof electron.shell.showItemInFolder === "function") {
							electron.shell.showItemInFolder(basePath);
							new Notice("已在系统访达中定位并高亮当前笔记库文件夹 📂");
						} else if (typeof electron.shell.openPath === "function") {
							electron.shell.openPath(basePath);
							new Notice("已在系统文件管理器中打开当前笔记库文件夹 📂");
						}
					} else if (basePath) {
						navigator.clipboard?.writeText(basePath);
						new Notice("已复制笔记库本地路径: " + basePath);
					} else {
						new Notice("当前笔记库名称: " + plugin.app.vault.getName());
					}
				} catch (e) {
					new Notice("请在系统文件管理器中查找笔记库文件夹: " + plugin.app.vault.getName());
				}
			});
	});

	// 处理导入备份核心逻辑（支持按钮选文件及直接拖拽）
	const handleImportBackup = (file: File) => {
		if (file.size > 10 * 1024 * 1024) {
			new Notice("⚠️ 备份文件过大（超过 10MB），请检查文件有效性");
			return;
		}

		const reader = new FileReader();
		reader.onload = async () => {
			try {
				const content = String(reader.result || "");
				const parsed = JSON.parse(content);
				if (!parsed || typeof parsed !== "object") {
					throw new Error("文件格式错误，非有效 JSON 备份");
				}

				// 商业安全过滤：绝不允许从导入的备份中覆盖授权凭据
				delete parsed.riyueLicense;
				delete parsed.token;
				delete parsed.licenseCode;
				delete parsed.deviceId;
				delete parsed.serverUrl;
				delete parsed.hardwareAnchor;

				const yearCount = Array.isArray(parsed.yearPlans) ? parsed.yearPlans.length : 0;
				const monthCount = Array.isArray(parsed.monthPlans) ? parsed.monthPlans.length : 0;
				const taskCount = Array.isArray(parsed.tasks) ? parsed.tasks.length : 0;
				const noteCount = Array.isArray(parsed.notes) ? parsed.notes.length : 0;
				const totalCount = ["yearPlans", "monthPlans", "weekPlans", "tasks", "notes", "trash"]
					.reduce((n, k) => n + (Array.isArray(parsed[k]) ? parsed[k].length : 0), 0);

				if (totalCount === 0 && !Array.isArray(parsed.tasks) && !Array.isArray(parsed.notes)) {
					throw new Error("该 JSON 文件不包含有效的工作台数据记录");
				}

				const ok = await showRetroConfirm({
					title: "确认还原工作台备份数据",
					badge: "覆盖提醒",
					items: [
						`备份导出时间：${parsed.exportedAt || "未知"}`,
						`年度与月度目标：${yearCount + monthCount} 条`,
						`行动待办任务：${taskCount} 条`,
						`灵感便签记录：${noteCount} 条`
					],
					question: "导入后将覆盖当前工作台本地数据，是否确认恢复？",
					confirmText: "✦ 立即还原数据",
					cancelText: "取消"
				});
				if (!ok) return;

				const stateKey = getWorkbenchStateKey(plugin.app);
				const strPayload = JSON.stringify(parsed);
				(window as any).__riyueIntentionalChangeAt = Date.now();
				localStorage.setItem(stateKey, strPayload);

				if (parsed.dragonPos) {
					try { localStorage.setItem(getDragonPosKey(plugin.app), JSON.stringify(parsed.dragonPos)); } catch (_) {}
				}
				if (parsed.dragonStars !== undefined) {
					try { localStorage.setItem(getDragonStarsKey(plugin.app), String(parsed.dragonStars)); } catch (_) {}
				}

				// 同步落盘到分片同步目录（SunMoonData/）以及本机灾备文件
				await plugin.vaultStore.saveState(parsed, { force: true, allowShrink: true, writeMeta: true });
				const backupPath = normalizePath(`${plugin.app.vault.configDir}/plugins/${plugin.manifest.id}/workbench-backup.json`);
				await plugin.app.vault.adapter.write(backupPath, strPayload);

				window.dispatchEvent(new CustomEvent("riyue-sync-settings", { detail: { fullState: parsed } }));
				window.dispatchEvent(new CustomEvent("riyue-external-state-sync", { detail: parsed }));
				refreshWorkbenchLeaves(plugin);
				new Notice(`🎉 恢复成功！已还原 ${totalCount} 条记录并同步至 ${plugin.vaultStore.getDataFolder()}/！`, 7000);
			} catch (e: any) {
				new Notice("❌ 导入失败: " + (e?.message || e));
			}
		};
		reader.readAsText(file);
	};

	// 方案二：工作台数据备份与导入（跨库/防丢兜底）
	const plan2Setting = new Setting(backupBox)
		.setDesc("适用于将心流工作台的全部年度/月度计划、任务、灵感、复盘等数据打包导出为本地 JSON 备份文件，或在全新笔记库中一键恢复。");
	plan2Setting.nameEl.style.display = "flex";
	plan2Setting.nameEl.style.alignItems = "center";
	plan2Setting.nameEl.style.gap = "6px";
	plan2Setting.nameEl.innerHTML = `${mkInlineSvg(SVG_SAVE, 15, "#b45309")}<span>方案二：工作台数据备份与导入（跨库/防丢兜底）</span>`;

	plan2Setting.addButton((btn) => {
		setBtnIconText(btn.buttonEl, SVG_EXPORT, "导出备份 (.json)");
		btn
			.setTooltip("将当前工作台数据打包导出为本地 JSON 文件")
			.onClick(async () => {
				try {
					const stateKey = getWorkbenchStateKey(plugin.app);
					let raw = localStorage.getItem(stateKey);
					if (!raw) {
						const sharded = await plugin.vaultStore.readAllShards();
						if (sharded.state) raw = JSON.stringify(sharded.state);
					}
					const backupPath = normalizePath(`${plugin.app.vault.configDir}/plugins/${plugin.manifest.id}/workbench-backup.json`);
					if (!raw && (await plugin.app.vault.adapter.exists(backupPath))) {
						raw = await plugin.app.vault.adapter.read(backupPath);
					}
					if (!raw || !raw.trim().startsWith("{")) {
						new Notice("⚠️ 未检测到有效的工作台数据可供导出");
						return;
					}
					let data: any = {};
					try {
						data = JSON.parse(raw);
					} catch (_) {
						new Notice("⚠️ 工作台数据解析异常，导出失败");
						return;
					}

					// 商业安全防御：绝对剔除任何授权凭据，防止通过备份文件泄露或白嫖授权
					delete data.riyueLicense;
					delete data.token;
					delete data.licenseCode;
					delete data.deviceId;
					delete data.serverUrl;
					delete data.hardwareAnchor;

					const dragonPos = localStorage.getItem(getDragonPosKey(plugin.app));
					const dragonStars = localStorage.getItem(getDragonStarsKey(plugin.app));
					if (dragonPos) try { data.dragonPos = JSON.parse(dragonPos); } catch (_) {}
					if (dragonStars) data.dragonStars = Number(dragonStars);
					data.exportedAt = new Date().toISOString();
					data.exportVersion = 2;

					const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json;charset=utf-8" });
					const url = URL.createObjectURL(blob);
					const a = document.createElement("a");
					const dateStr = new Date().toISOString().slice(0, 10);
					a.href = url;
					a.download = `日月同辉_工作台备份_${dateStr}.json`;
					document.body.appendChild(a);
					a.click();
					a.remove();
					setTimeout(() => URL.revokeObjectURL(url), 2500);
					new Notice("✨ 工作台备份文件已导出成功！已保存到您的下载目录。");
				} catch (err: any) {
					new Notice("导出失败: " + (err?.message || err));
				}
			});
	});

	plan2Setting.addButton((btn) => {
		setBtnIconText(btn.buttonEl, SVG_IMPORT, "导入备份 (.json)");
		btn
			.setTooltip("从本地 JSON 备份文件中还原工作台数据")
			.onClick(() => {
				const fileInput = document.createElement("input");
				fileInput.type = "file";
				fileInput.accept = ".json,application/json";
				fileInput.style.display = "none";
				fileInput.onchange = () => {
					const file = fileInput.files?.[0];
					if (file) handleImportBackup(file);
				};
				document.body.appendChild(fileInput);
				fileInput.click();
				fileInput.remove();
			});
	});

	// 小白拖拽投递区域
	const dropzone = backupBox.createDiv({ cls: "riyue-dropzone" });
	const dropIcon = dropzone.createDiv({ cls: "riyue-dropzone-icon" });
	dropIcon.style.cssText = "display:inline-flex;align-items:center;justify-content:center;width:38px;height:38px;border-radius:10px;background:#fef3c7;border:1.5px solid rgba(180,83,9,0.28);color:#b45309;flex:0 0 auto;";
	dropIcon.innerHTML = mkInlineSvg(SVG_IMPORT, 20, "#b45309");
	const dropInfo = dropzone.createDiv({ cls: "riyue-dropzone-info" });
	dropInfo.createDiv({ cls: "riyue-dropzone-title", text: "拖拽备份文件到这里，或点击选择文件" });
	dropInfo.createDiv({ cls: "riyue-dropzone-hint", text: "无需到处找文件夹，直接将电脑上的 .json 备份拖入松手，1 秒自动识别还原" });

	dropzone.onclick = () => {
		const fileInput = document.createElement("input");
		fileInput.type = "file";
		fileInput.accept = ".json,application/json";
		fileInput.style.display = "none";
		fileInput.onchange = () => {
			const file = fileInput.files?.[0];
			if (file) handleImportBackup(file);
		};
		document.body.appendChild(fileInput);
		fileInput.click();
		fileInput.remove();
	};

	dropzone.ondragover = (e) => {
		e.preventDefault();
		dropzone.addClass("is-dragover");
	};
	dropzone.ondragleave = () => {
		dropzone.removeClass("is-dragover");
	};
	dropzone.ondrop = (e) => {
		e.preventDefault();
		dropzone.removeClass("is-dragover");
		const file = e.dataTransfer?.files?.[0];
		if (file) handleImportBackup(file);
	};

	// =========================================================================
	// 模块三：两大核心模块显隐管理（彻底隐藏，非仅仅折叠）
	// =========================================================================
	const modulesBox = containerEl.createDiv({ cls: "riyue-settings-box" });
	modulesBox.dataset.moduleBox = "modules";

	const modHeader = modulesBox.createDiv({ cls: "riyue-box-header" });
	const modTitleEl = modHeader.createEl("h2", { cls: "riyue-box-title" });
	setHeadingIcon(modTitleEl, SVG_SLIDERS, "核心大模块显隐管理");
	modHeader.createEl("p", {
		text: "可在此彻底开启或隐藏两大核心模块（隐藏后侧边栏导航将不再显示对应分组）。若您暂时只专注于日记写作或只专注于阅读，可随心切换：",
		cls: "riyue-box-desc",
	});

	// 读取当前工作台状态中的 hiddenModules 配置
	const stateKey = getWorkbenchStateKey(plugin.app);
	let currentSt: any = {};
	try {
		currentSt = JSON.parse(localStorage.getItem(stateKey) || "{}");
	} catch (_) {}
	currentSt.hiddenModules = currentSt.hiddenModules || { workbench: false, library: false };

	new Setting(modulesBox)
		.setName("心流工作台 (Flow Workbench)")
		.setDesc("包含工作台首页、年度/月度/周度目标规划、灵感创作便签、回收站等核心规划系统")
		.addToggle((toggle) => {
			toggle.setValue(!currentSt.hiddenModules?.workbench)
				.onChange(async (val) => {
					if (!val && currentSt.hiddenModules?.library) {
						toggle.setValue(true);
						return;
					}
					currentSt.hiddenModules = currentSt.hiddenModules || {};
					currentSt.hiddenModules.workbench = !val;
					const payload = JSON.stringify(currentSt);
					localStorage.setItem(stateKey, payload);
					const backupPath = normalizePath(`${plugin.app.vault.configDir}/plugins/${plugin.manifest.id}/workbench-backup.json`);
					await plugin.app.vault.adapter.write(backupPath, payload);
					
					// 派发同步事件让正在运行的工作台即时生效隐藏/显示
					window.dispatchEvent(new CustomEvent("riyue-sync-settings", { detail: { hiddenModules: currentSt.hiddenModules } }));
					window.dispatchEvent(new CustomEvent("riyue-state-save", { detail: currentSt }));
					refreshWorkbenchLeaves(plugin);
				});
		});

	new Setting(modulesBox)
		.setName("智慧书房 (Smart Library / 智库)")
		.setDesc("包含电子藏书馆、AI 智能深度拆书、智囊团多角色对话、知识记忆库等阅读系统")
		.addToggle((toggle) => {
			toggle.setValue(!currentSt.hiddenModules?.library)
				.onChange(async (val) => {
					if (!val && currentSt.hiddenModules?.workbench) {
						toggle.setValue(true);
						return;
					}
					currentSt.hiddenModules = currentSt.hiddenModules || {};
					currentSt.hiddenModules.library = !val;
					const payload = JSON.stringify(currentSt);
					localStorage.setItem(stateKey, payload);
					const backupPath = normalizePath(`${plugin.app.vault.configDir}/plugins/${plugin.manifest.id}/workbench-backup.json`);
					await plugin.app.vault.adapter.write(backupPath, payload);
					
					// 派发同步事件让正在运行的工作台即时生效隐藏/显示
					window.dispatchEvent(new CustomEvent("riyue-sync-settings", { detail: { hiddenModules: currentSt.hiddenModules } }));
					window.dispatchEvent(new CustomEvent("riyue-state-save", { detail: currentSt }));
					refreshWorkbenchLeaves(plugin);
				});
		});
}

function refreshWorkbenchLeaves(plugin: IStarryPlugin): void {
	try {
		const leaves = plugin.app.workspace.getLeavesOfType(VIEW_TYPE_ISTARRY_WORKBENCH);
		for (const leaf of leaves) {
			if (leaf.view instanceof WorkbenchView) {
				leaf.view.render();
			}
		}
	} catch (e) {
		console.error("[日月同辉] 刷新工作台异常:", e);
	}
}
