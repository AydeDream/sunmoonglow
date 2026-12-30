import { setCssPropImportant, setCssTextSafe, setSafeHtml } from "./utils/safe-dom";
import { Notice, ItemView, WorkspaceLeaf, normalizePath } from "obsidian";
import type IStarryPlugin from "./main";
import { mountIStarryV5, reloadWorkbenchState, getWorkbenchStateSnapshot } from "./v5-app";
import { sunMoonLogoSvg } from "./brand-logo";
import { IS_PERSONAL, LICENSE_GATE_ENABLED, getWorkbenchStateKey, getDragonPosKey, getDragonStarsKey } from "./edition";
import { countCoreBusinessItems, isUnexpectedDataShrink } from "./utils/vault-store";
import { readZhikuLocalBundle, applyZhikuBundleToLocalStorage } from "./utils/zhiku-sync-bridge";

/**
 * 用户显式清理（设置页「清空待办 / 清空笔记 / 清空计划 / 恢复出厂」）会先打一个时间戳，
 * 让各项骤减保护在短时间内放行，避免「点了清空又自动加回来」。
 */
function isIntentionalBulkChange(): boolean {
	try {
		const t = Number((window as any).__riyueIntentionalChangeAt) || 0;
		return t > 0 && Date.now() - t < 15_000;
	} catch (_) {
		return false;
	}
}

import { SecondBrainView } from "../modules/zhiku/obsidian-plugin/src/view";
import { renderActivationCard } from "./activation-view";
import type { CheckUpdateResult } from "./updater";
import {
	consumeJustUpdatedWhatsNew,
	openUpdateModal,
	syncTopbarUpdatePill,
} from "./update-ui";

export const VIEW_TYPE_ISTARRY_WORKBENCH = IS_PERSONAL ? "riyue-workbench-pro-view" : "riyue-workbench-view";

const V5_HTML = `<div id="app">
<header class="topbar"><div class="brand"><button type="button" class="sun-moon-fusion-logo" data-brand-home="1" aria-label="返回工作台首页（左侧导航）" title="返回工作台首页（左侧导航）">${sunMoonLogoSvg('topbar',34)}</button><div class="brand-text-col" data-brand-home="1" style="cursor:pointer;" title="返回工作台首页（左侧导航）"><b class="brand-title"><span class="brand-en">SunMoonGlow</span><span class="brand-dot">·</span><span class="brand-cn">日月同辉</span></b><small class="brand-subtitle">ONE WORKSPACE · SUN & MOON IN HARMONY</small></div></div><span class="top-divider"></span><div class="nav-control-group" aria-label="导航栏位置与折叠"><div class="nav-pos-segmented"><button class="nav-seg-btn active" data-set-nav="left" title="侧栏停靠在左侧" aria-label="左侧停靠"><svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor"><rect x="1.5" y="2" width="13" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.3"/><rect x="2" y="2.5" width="4" height="11" rx="1.2" fill="currentColor"/></svg></button><button class="nav-seg-btn" data-set-nav="top" title="导航栏置于顶部" aria-label="顶部导航"><svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor"><rect x="1.5" y="2" width="13" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.3"/><rect x="2" y="2.5" width="12" height="4" rx="1.2" fill="currentColor"/></svg></button><button class="nav-seg-btn" data-set-nav="right" title="侧栏停靠在右侧" aria-label="右侧停靠"><svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor"><rect x="1.5" y="2" width="13" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.3"/><rect x="10" y="2.5" width="4" height="11" rx="1.2" fill="currentColor"/></svg></button></div><button class="nav-collapse-btn" data-toggle-nav-collapse title="折叠导航栏" aria-label="折叠导航栏"><svg class="icon-nav-collapse" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="2.5" x2="3" y2="13.5"/><polyline points="12,4.5 8,8 12,11.5"/></svg></button></div><div class="top-spacer"></div><button type="button" class="telemetry-chip sky-sun-chip topbar-weather-chip" data-toggle-sky-station aria-label="打开时空气象台与时空罗盘" title="点击开启时空气象台与时空罗盘">天气更新中…</button><button type="button" class="topbar-update-chip" id="topbarUpdateChip" hidden aria-label="发现新版本，点击查看更新详情" title="发现新版本，点击查看更新详情"><svg class="topbar-update-ico" viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="6"/><path d="M8 10.6V5.4M5.6 7.6 8 5.2l2.4 2.4"/></svg><span class="topbar-update-label">新版本</span></button><button class="gradient-glow-btn soft-btn settings-launch-btn" data-variant="secondary" data-size="sm" data-particle="off" data-panel="settings" aria-label="系统设置与数据备份" title="系统设置与数据备份"><span class="settings-btn-icon"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg></span><span>设置</span></button></header>
<main class="mainview" id="main"></main>
<div class="toast" id="toast" role="status" aria-live="polite"></div>`;

export class WorkbenchView extends ItemView {
	plugin: IStarryPlugin;
	private cleanupFn: (() => void) | null = null;
	private updateCleanupFn: (() => void) | null = null;
	private viewportCleanupFn: (() => void) | null = null;
	private syncWatcherCleanupFn: (() => void) | null = null;
	private embeddedZhiku: SecondBrainView | null = null;
	private pendingZhikuBookOpen: { bookId: string; chapterIndex?: number; preferTab?: "read" | "overview" | "chapters"; jumpQuote?: string } | null = null;
	private backupTimer: any = null;
	/** 数据守护定时器：定期检查同步文件是否被写小，发现后自动从完整备份恢复 */
	private guardTimer: any = null;
	private pendingBackup: string | null = null;
	private backupWriteChain: Promise<void> = Promise.resolve();
	private externalSyncTimer: any = null;
	private externalSyncFollowupTimer: any = null;
	private externalSyncChecking = false;
	/** 恢复只做一次，避免每次重绘都读文件 */
	private restoreDone = false;
	private lastRestored: any = null;
	private rendering = false;

	constructor(leaf: WorkspaceLeaf, plugin: IStarryPlugin) {
		super(leaf);
		this.plugin = plugin;
	}

	getViewType(): string {
		return VIEW_TYPE_ISTARRY_WORKBENCH;
	}

	getDisplayText(): string {
		return IS_PERSONAL ? "SunMoonGlow Pro" : "SunMoonGlow";
	}

	getIcon(): string {
		return "riyue-tonghui-logo";
	}

	async onOpen(): Promise<void> {
		// render() 内部会先恢复状态再挂载，顺序不再依赖调用方
		this.render();
		// 不再启动「定时自动恢复」：那会把用户删掉的内容又加回来。
		// 防覆盖改由写盘处的「数据骤减则拒绝写入」承担。
	}

	/**
	 * 读出工作台最可信的状态（优先从分片同步目录 <dataFolder>/ 读取；首次升级自动无损迁移旧数据）。
	 */
	private async restoreBackupIfEmpty(): Promise<any | null> {
		// 等待插件 onload 预热完成，避免冷启动时与 warmUpWorkbenchState 并发重复迁移/读写
		if (this.plugin.warmUpPromise) {
			try {
				await this.plugin.warmUpPromise;
			} catch (_) {}
		}

		const stateKey = getWorkbenchStateKey(this.plugin.app);
		const dragonPosKey = getDragonPosKey(this.plugin.app);
		const dragonStarsKey = getDragonStarsKey(this.plugin.app);

		let local: any = null;
		try {
			local = JSON.parse(localStorage.getItem(stateKey) || "null");
		} catch (_) {
			local = null;
		}

		const backupPath = normalizePath(`${this.plugin.app.vault.configDir}/plugins/${this.plugin.manifest.id}/workbench-backup.json`);
		const prevPath = normalizePath(`${this.plugin.app.vault.configDir}/plugins/${this.plugin.manifest.id}/workbench-backup.prev.json`);

		const { state: best, migrated, source } = await this.plugin.vaultStore.loadOrMigrate({
			localState: local,
			legacyBackupPath: backupPath,
			legacyPrevBackupPath: prevPath,
		});

		if (!best) {
			console.log("[SunMoonGlow] 没有可恢复的状态，使用初始状态");
			return null;
		}

		console.log(`[SunMoonGlow] 采用并合并状态（主源: ${source}${migrated ? "，已自动迁移至分片目录" : ""}）`);
		const bestJson = JSON.stringify(best);
		try {
			localStorage.setItem(stateKey, bestJson);
		} catch (_) {
			console.warn("[SunMoonGlow] 本地缓存写入失败，本轮以内存状态为准");
		}
		try {
			if (best?.dragonPos) localStorage.setItem(dragonPosKey, JSON.stringify(best.dragonPos));
			if (best?.dragonStars) localStorage.setItem(dragonStarsKey, String(best.dragonStars));
		} catch (_) {}

		if (migrated) {
			new Notice(`✅ 已将工作台数据自动无损迁移至 ${this.plugin.vaultStore.getDataFolder()}/`, 5000);
		}

		this.lastRestored = best;
		return best;
	}

	async onClose(): Promise<void> {
		this.cleanup();
		try {
			await this.backupWriteChain;
		} catch (_) {}
		if (this.plugin.view === this.embeddedZhiku) this.plugin.view = null;
		this.embeddedZhiku?.unload();
		this.embeddedZhiku = null;
	}

	showZhiku(): void {
		this.containerEl.querySelector<HTMLElement>(".istarry-v5-root")?.dispatchEvent(new Event("open-zhiku"));
	}

	private cleanup(): void {
		if (this.externalSyncTimer) {
			clearTimeout(this.externalSyncTimer);
			this.externalSyncTimer = null;
		}
		if (this.externalSyncFollowupTimer) {
			clearTimeout(this.externalSyncFollowupTimer);
			this.externalSyncFollowupTimer = null;
		}
		if (this.syncWatcherCleanupFn) {
			try {
				this.syncWatcherCleanupFn();
			} catch (_) {}
			this.syncWatcherCleanupFn = null;
		}
		if (this.guardTimer) {
			clearInterval(this.guardTimer);
			this.guardTimer = null;
		}
		if (this.viewportCleanupFn) {
			try {
				this.viewportCleanupFn();
			} catch (_) {}
			this.viewportCleanupFn = null;
		}
		if (this.updateCleanupFn) {
			try {
				this.updateCleanupFn();
			} catch (_) {}
			this.updateCleanupFn = null;
		}
		// 先执行挂载清理（其中 pauseTimerOnExit / navSaveTimer 可能会触发最后一次 save()），
		// 再清掉防抖定时器并统一落盘，确保退出时的最后一次改动不留野定时器也不丢失。
		if (this.cleanupFn) {
			try {
				this.cleanupFn();
			} catch (e) {
				console.error("[iStarry V5] Error in cleanup:", e);
			}
			this.cleanupFn = null;
		}
		if (this.backupTimer) {
			clearTimeout(this.backupTimer);
			this.backupTimer = null;
		}
		this.flushBackup();
	}

	private flushBackup(): Promise<void> {
		if (!this.pendingBackup) return this.backupWriteChain;

		const adapter = this.plugin.app.vault.adapter;
		const backupPath = normalizePath(`${this.plugin.app.vault.configDir}/plugins/${this.plugin.manifest.id}/workbench-backup.json`);
		const prevPath = normalizePath(`${this.plugin.app.vault.configDir}/plugins/${this.plugin.manifest.id}/workbench-backup.prev.json`);

		// 串行写盘队列：多次高频触发自动合并为最新一份 payload，杜绝旧写盘覆盖新状态
		const run = this.backupWriteChain.then(async () => {
			while (this.pendingBackup) {
				const payload = this.pendingBackup;
				this.pendingBackup = null;
				try {
					const parsed = JSON.parse(payload);
					if (!parsed || typeof parsed !== "object") continue;
					if (!Array.isArray(parsed.tasks) && !Array.isArray(parsed.notes)) {
						console.warn("[SunMoonGlow] 检测到非法损坏状态，已阻止覆盖备份");
						continue;
					}

					const allowShrink = isIntentionalBulkChange();
					// 1. 写入 Vault 分片同步目录（纯 UI 变更会直接 skipped=true，零磁盘 I/O）
					const saveRes = await this.plugin.vaultStore.saveState(parsed, { allowShrink });
					if (saveRes.skipped) continue;

					// 2. 仅当业务数据确实写入了分片时，同步刷新本机灾备快照（.obsidian/plugins/.../workbench-backup.json）
					const incoming = countCoreBusinessItems(parsed);
					let existingRaw = "";
					let existingParsed: any = null;
					let existing = 0;
					if (await adapter.exists(backupPath)) {
						existingRaw = await adapter.read(backupPath);
						try {
							existingParsed = JSON.parse(existingRaw);
							existing = countCoreBusinessItems(existingParsed);
						} catch (_) {}
					}
					const massShrink = isUnexpectedDataShrink(existingParsed, parsed);
					if (existing > 0 && massShrink && !allowShrink) {
						console.warn(`[SunMoonGlow] 检测到本地备份骤减（${existing} → ${incoming} 条），已跳过覆盖本地灾备`);
						continue;
					}
					if (existing !== incoming && existingRaw) {
						await adapter.write(prevPath, existingRaw);
					}
					await adapter.write(backupPath, payload);
					this.plugin.cloudSync?.notifyLocalChange();
				} catch (err) {
					console.warn("[SunMoonGlow] Backup write error:", err);
				}
			}
		});
		this.backupWriteChain = run.catch(() => {});
		return this.backupWriteChain;
	}

	private scheduleExternalSyncCheck(delayMs = 450): void {
		if (this.externalSyncTimer) clearTimeout(this.externalSyncTimer);
		this.externalSyncTimer = setTimeout(() => {
			this.externalSyncTimer = null;
			void this.checkExternalSync(false);
		}, delayMs);
	}

	private async checkExternalSync(forceFullScan = false): Promise<{ changed: boolean; applied: boolean }> {
		if (this.externalSyncChecking) return { changed: false, applied: false };
		// 本地尚有未落盘的防抖写入，或用户正在创作编辑器里打字时，非手动刷新则顺延检查，避免打断输入法
		const activeEl = document.activeElement as HTMLElement | null;
		if (!forceFullScan && (this.pendingBackup || activeEl?.closest?.(".studio-live-editor, [data-editor-title]"))) {
			this.scheduleExternalSyncCheck(1200);
			return { changed: false, applied: false };
		}
		if (forceFullScan && this.pendingBackup) {
			clearTimeout(this.backupTimer);
			await this.flushBackup();
		}
		this.externalSyncChecking = true;
		try {
			const stateKey = getWorkbenchStateKey(this.plugin.app);
			let current = getWorkbenchStateSnapshot();
			if (!current) {
				try {
					current = JSON.parse(localStorage.getItem(stateKey) || "null");
				} catch (_) {
					current = null;
				}
			}

			const { changed, mergedState } = await this.plugin.vaultStore.syncFromExternal(current, forceFullScan);
			let appliedAny = false;
			if (changed && mergedState) {
				const mergedJson = JSON.stringify(mergedState);
				try {
					localStorage.setItem(stateKey, mergedJson);
				} catch (_) {}
				this.lastRestored = mergedState;
				reloadWorkbenchState(mergedState);
				window.dispatchEvent(new CustomEvent("riyue-external-state-sync", { detail: mergedState }));
				appliedAny = true;
			}

			// 同步检查智慧书房 3 类分片（对话记忆 / 学习日志 / 章节行动项）
			const zhikuSync = await this.plugin.vaultStore.syncZhikuFromExternal(readZhikuLocalBundle(), forceFullScan);
			if (zhikuSync.changed) {
				applyZhikuBundleToLocalStorage(zhikuSync.merged);
				window.dispatchEvent(new CustomEvent("riyue-zhiku-external-sync"));
				appliedAny = true;
			}

			return { changed: appliedAny, applied: appliedAny };
		} catch (e) {
			console.warn("[SunMoonGlow] 外部同步检查失败:", e);
			return { changed: false, applied: false };
		} finally {
			this.externalSyncChecking = false;
		}
	}

	/** 手动刷新/同步重载入口（供顶栏按钮调用，作为移动端后台同步未触发文件事件时的兜底） */
	async manualSyncFromVault(btnEl?: HTMLElement | null): Promise<void> {
		if (btnEl) btnEl.classList.add("is-syncing");
		try {
			const res = await this.checkExternalSync(true);
			if (res.applied) {
				new Notice(`✅ 已从 ${this.plugin.vaultStore.getDataFolder()}/ 同步并刷新最新数据`, 3200);
			} else {
				new Notice(`✓ 数据已是最新（${this.plugin.vaultStore.getDataFolder()}/）`, 2400);
			}
		} catch (e: any) {
			new Notice(`⚠️ 同步重载失败：${e?.message || e}`, 4000);
		} finally {
			if (btnEl) {
				setTimeout(() => btnEl.classList.remove("is-syncing"), 320);
			}
		}
	}

	/** 渲染入口：先确保状态已从备份恢复，再挂载。任何调用方都不会画出白纸。 */
	render(): void {
		if (this.rendering) return;
		this.rendering = true;
		void (async () => {
			try {
				if (!this.restoreDone) {
					const restored = await this.restoreBackupIfEmpty();
					reloadWorkbenchState(restored || undefined);
					this.restoreDone = true;
				} else {
					// 重绘时优先把「当前已挂载的状态」带过去，但合并最新的模块显隐配置（确保设置面板开关即时生效）
					const snapshot = getWorkbenchStateSnapshot();
					let localHM: any = null;
					let localHSM: any = null;
					try {
						const raw = localStorage.getItem(getWorkbenchStateKey(this.plugin.app));
						if (raw) {
							const parsedLocal = JSON.parse(raw);
							localHM = parsedLocal?.hiddenModules;
							localHSM = parsedLocal?.hiddenSubModules;
						}
					} catch (_) {}
					const combined = snapshot ? { ...snapshot, hiddenModules: localHM || snapshot.hiddenModules, hiddenSubModules: localHSM || snapshot.hiddenSubModules } : snapshot;
					reloadWorkbenchState(combined || this.lastRestored || undefined);
				}
			} catch (e) {
				console.warn("[SunMoonGlow] 恢复状态失败，按当前存储渲染:", e);
			}
			this.rendering = false;
			this.renderNow();
		})();
	}

	private renderNow(): void {
		this.cleanup();
		if (this.plugin.view === this.embeddedZhiku) this.plugin.view = null;
		this.embeddedZhiku?.unload();
		this.embeddedZhiku = null;

		const container = this.containerEl;
		container.empty();
		container.classList.add("riyue-workbench-scroll-host");

		// === 商业授权门禁（售卖上线前再打开 LICENSE_GATE_ENABLED）===
		if (LICENSE_GATE_ENABLED) {
			const validity = this.plugin.licenseManager?.checkValidity() || { isValid: false, reason: "NOT_ACTIVATED" as const };
			if (!validity.isValid) {
				renderActivationCard(container, this.plugin.licenseManager, validity, () => {
					this.render();
				});
				return;
			}

			// 异步与授权服务器实时核验（若后台已被冻结或解绑，立即拦截重绘）
			void this.plugin.licenseManager?.syncWithServer().then((res) => {
				if (res && !res.isValid) {
					this.render();
				}
			});
		}

		const root = container.createDiv({ cls: "istarry-v5-root" });
		root.dataset.layout = "pixel";
		root.dataset.skin = "pixel";
		setSafeHtml(root, V5_HTML);
		// Obsidian 的 .workspace-leaf 带 contain:strict + overflow:hidden，它既是「包含块」又会裁剪，
		// 于是本视图里所有 position:fixed 的遮罩只能铺到 leaf 的盒子里 —— 平板/手机上 leaf 比视口矮
		// 约 20px（底部安全区），遮罩下面就露出一条没被压暗/模糊的亮带；键盘一弹 leaf 还会跟着缩，
		// 遮罩跟着缩、弹窗跟着跑。给承载本视图的那个 leaf 摘掉 contain，fixed 才真正挂到视口上。
		root.closest<HTMLElement>(".workspace-leaf")?.classList.add("riyue-fixed-host");

		// 手机端：1) 拦截滑屏手势避免误触 OB 命令面板与左右抽屉（仅保留极左边缘 18px 呼出侧栏）；2) 聚焦任意输入框时自动隐藏底部导航栏避免被软键盘顶起
		if (document.body.classList.contains("is-mobile") || document.body.classList.contains("is-phone")) {
			let touchStartX = 0;
			let touchStartY = 0;
			let startedInSwipeTrack = false;
			root.addEventListener("touchstart", (ev: TouchEvent) => {
				const t = ev.touches[0];
				if (!t) return;
				touchStartX = t.clientX;
				touchStartY = t.clientY;
				const target = ev.target as HTMLElement | null;
				startedInSwipeTrack = !!target?.closest("[data-mobile-swipe-track], .mobile-home-swipe-track, .sb-mobile-swipe-track, .sb-reading-concept-list, .sb-mobile-hud-toc");
				// 非极左边缘起手，直接阻断 touchstart 冒泡，防止 Obsidian 手机端手势识别器接管
				if (touchStartX > 18 || startedInSwipeTrack) {
					ev.stopPropagation();
				}
			}, { passive: true });
			root.addEventListener("touchmove", (ev: TouchEvent) => {
				const t = ev.touches[0];
				if (!t) return;
				const dx = t.clientX - touchStartX;
				const dy = t.clientY - touchStartY;
				const isExtremeLeftEdgeDrawer = !startedInSwipeTrack && touchStartX <= 18 && dx > 12 && Math.abs(dx) > Math.abs(dy);
				if (!isExtremeLeftEdgeDrawer) {
					ev.stopPropagation();
				}
			}, { passive: true });

			const isTextField = (el: EventTarget | null): boolean => {
				if (!(el instanceof HTMLElement)) return false;
				if (el.tagName === "TEXTAREA") return true;
				if (el.tagName === "INPUT") {
					const type = (el as HTMLInputElement).type.toLowerCase();
					return !["checkbox", "radio", "button", "submit", "reset", "range", "color", "file"].includes(type);
				}
				return el.isContentEditable;
			};

			// 平板：键盘弹出前记下各处滚动位置，收起后原样还回去。
			// 之前只加底部留白、不在收起时还原，页面会被永久停在「往上顶」的位置（底部露出一条空白）。
			let tabletScrollSnapshot: Array<[HTMLElement, number]> | null = null;
			const tabletScrollTargets = () => {
				const list: (HTMLElement | null)[] = [
					root,
					root.closest<HTMLElement>(".view-content"),
					root.querySelector<HTMLElement>("#main"),
					root.querySelector<HTMLElement>(".pixel-inner-container"),
					root.querySelector<HTMLElement>("#pixelBodySlot"),
				];
				return list.filter((el): el is HTMLElement => !!el && el.scrollHeight > el.clientHeight + 2);
			};
			const captureTabletScroll = () => {
				if (!document.body.classList.contains("sb-tablet-mode")) return;
				tabletScrollSnapshot = tabletScrollTargets().map((el) => [el, el.scrollTop]);
			};
			const restoreTabletScroll = () => {
				const snap = tabletScrollSnapshot;
				tabletScrollSnapshot = null;
				if (!snap || !snap.length) return;
				const apply = () => {
					snap.forEach(([el, top]) => {
						if (!el.isConnected) return;
						if (Math.abs(el.scrollTop - top) > 1) el.scrollTop = top;
					});
				};
				apply();
				requestAnimationFrame(apply);
				setTimeout(apply, 180);
				setTimeout(apply, 420);
			};

			const keepInputAboveKeyboard = (el: HTMLElement) => {
				if (!el.isConnected) return;
				const isTablet = document.body.classList.contains("sb-tablet-mode");
				const vv = window.visualViewport;
				const vvHeight = vv ? vv.height : (isTablet ? window.innerHeight : Math.round(window.innerHeight * 0.56));
				const kbHeight = Math.max(0, window.innerHeight - vvHeight);
				// 平板不再给页面加「键盘高度」的底部留白：那会把整页撑高，系统顺势把页面滚上去，
				// 键盘收起后滚动位置又回不来 —— 就是「最底部整块被顶上去」。这里只留 24px 呼吸位。
				const padPx = isTablet ? 24 : (kbHeight > 80 ? Math.round(kbHeight + 28) : 320);
				document.documentElement.style.setProperty("--sb-kb-pad", `${padPx}px`);

				if (isTablet) {
					const vc = root.closest<HTMLElement>(".view-content");
					if (vc && vc.scrollTop > 0) vc.scrollTop = 0;
					if (window.scrollY > 0) {
						try { window.scrollTo(0, 0); } catch {}
					}
				}

				const rect = el.getBoundingClientRect();
				const anchor = el.closest<HTMLElement>(".wie-card, tr.is-editing, .workbench-task-item.is-editing") || el;
				const anchorRect = anchor === el ? rect : anchor.getBoundingClientRect();
				const targetBottom = anchor !== el ? Math.min(anchorRect.bottom, rect.bottom + 110) : rect.bottom;
				const safeTop = isTablet ? 76 : 84;
				const safeBottom = Math.max(safeTop + 60, vvHeight - 24);
				let delta = 0;
				if (targetBottom > safeBottom) {
					// 把被键盘遮挡的输入框/编辑卡滚到键盘上方留出呼吸区，但不允许把顶部顶出顶栏上方
					delta = Math.max(0, Math.min(targetBottom - safeBottom + 18, anchorRect.top - safeTop - 12));
				} else if (rect.top < safeTop) {
					delta = rect.top - safeTop - 12;
				}
				if (Math.abs(delta) < 4) return;

				let remaining = delta;
				let scroller: HTMLElement | null = el.parentElement;
				while (scroller && scroller !== document.body && Math.abs(remaining) >= 4) {
					if (isTablet && (scroller.classList.contains("view-content") || scroller.classList.contains("workspace-leaf-content"))) {
						break;
					}
					const cs = getComputedStyle(scroller);
					const canScrollY = (cs.overflowY === "auto" || cs.overflowY === "scroll" || scroller.classList.contains("mainview") || scroller.classList.contains("riyue-workbench-scroll-host"))
						&& scroller.scrollHeight > scroller.clientHeight + 4;
					if (canScrollY) {
						const maxScroll = scroller.scrollHeight - scroller.clientHeight;
						const nextTop = Math.max(0, Math.min(maxScroll, scroller.scrollTop + remaining));
						const applied = nextTop - scroller.scrollTop;
						if (Math.abs(applied) >= 2) {
							scroller.scrollTo({ top: nextTop, behavior: "smooth" });
							remaining -= applied;
						}
					}
					scroller = scroller.parentElement;
				}
				if (!isTablet && Math.abs(remaining) >= 8) {
					el.scrollIntoView({ block: "center", behavior: "smooth" });
				}
			};

			let activeField: HTMLElement | null = null;
			const clearKeyboardState = () => {
				const wasOpen = document.body.classList.contains("sb-kb-open");
				activeField = null;
				document.body.classList.remove("sb-kb-open");
				document.documentElement.style.removeProperty("--sb-kb-pad");
				document.documentElement.style.removeProperty("--sb-kb-height");
				if (wasOpen && document.body.classList.contains("sb-tablet-mode")) {
					restoreTabletScroll();
				}
			};
			const reconcileKeyboardState = () => {
				const ae = document.activeElement as HTMLElement | null;
				const hasLiveField = Boolean(ae && ae.isConnected && isTextField(ae));
				if (!hasLiveField) {
					clearKeyboardState();
				}
			};
			const measureKeyboard = () => {
				// 把软键盘实际高度写进 CSS 变量，供弹窗/面板收缩高度，避免键盘盖住输入区
				try {
					const vvk = window.visualViewport;
					let kbH = vvk ? Math.max(0, window.innerHeight - vvk.height - (vvk.offsetTop || 0)) : 0;
					// 键盘已收起且当前无存活输入框聚焦时，立即清理残留 sb-kb-open（防止底部导航栏永久消失）
					if (vvk && kbH < 60 && document.body.classList.contains("sb-kb-open")) {
						const ae = document.activeElement as HTMLElement | null;
						if (!ae || !ae.isConnected || !isTextField(ae)) {
							clearKeyboardState();
							return;
						}
					}
					// iPad 上 visualViewport 经常不更新（height 不变），拿不到真实值时用屏幕高度约一半兜底
					if (kbH < 20 && document.body.classList.contains("sb-tablet-mode")) {
						kbH = Math.min(Math.round(window.innerHeight * 0.5), 400);
					}
					if (kbH > 0) {
						document.documentElement.style.setProperty("--sb-kb-height", `${Math.round(kbH)}px`);
					}
				} catch {}
				if (activeField && activeField.isConnected && document.body.classList.contains("sb-kb-open")) {
					keepInputAboveKeyboard(activeField);
				} else if (document.body.classList.contains("sb-kb-open")) {
					reconcileKeyboardState();
				}
			};
			const onViewportResize = () => measureKeyboard();
			const onDocClickReconcile = () => {
				if (!document.body.classList.contains("sb-kb-open")) return;
				setTimeout(reconcileKeyboardState, 120);
			};
			window.visualViewport?.addEventListener("resize", onViewportResize);
			window.addEventListener("resize", onViewportResize);
			window.addEventListener("orientationchange", onViewportResize);
			document.addEventListener("click", onDocClickReconcile, true);
			this.viewportCleanupFn = () => {
				window.visualViewport?.removeEventListener("resize", onViewportResize);
				window.removeEventListener("resize", onViewportResize);
				window.removeEventListener("orientationchange", onViewportResize);
				document.removeEventListener("click", onDocClickReconcile, true);
				document.body.classList.remove("sb-kb-open");
				document.documentElement.style.removeProperty("--sb-kb-pad");
				document.documentElement.style.removeProperty("--sb-kb-height");
			};

			root.addEventListener("focusin", (ev: FocusEvent) => {
				if (isTextField(ev.target)) {
					activeField = ev.target as HTMLElement;
					if (!document.body.classList.contains("sb-kb-open")) captureTabletScroll();
					document.body.classList.add("sb-kb-open");
					setCssPropImportant(document.documentElement, "--sb-kb-pad", document.body.classList.contains("sb-tablet-mode") ? "24px" : "320px");
					measureKeyboard();
					setTimeout(measureKeyboard, 120);
					setTimeout(measureKeyboard, 340);
					setTimeout(measureKeyboard, 600);
				}
			});
			root.addEventListener("focusout", () => {
				setTimeout(reconcileKeyboardState, 100);
			});
		}

		root.addEventListener("riyue-state-save", (e: any) => {
			this.pendingBackup = e.detail;
			clearTimeout(this.backupTimer);
			this.backupTimer = setTimeout(() => {
				this.flushBackup();
			}, 400);
		});

		const onVaultSyncFile = (file: any, oldPath?: string) => {
			const path = file?.path;
			const isTracked = (p?: string) =>
				!!p && (this.plugin.vaultStore.isTrackedFile(p) || this.plugin.vaultStore.isTrackedZhikuFile(p));
			if (!isTracked(path) && !isTracked(oldPath)) return;
			void (async () => {
				if (path && (await this.plugin.vaultStore.isSelfWriteEcho(path))) return;
				this.scheduleExternalSyncCheck(400);
			})();
		};
		const refModify = this.plugin.app.vault.on("modify", onVaultSyncFile);
		const refCreate = this.plugin.app.vault.on("create", onVaultSyncFile);
		const refDelete = this.plugin.app.vault.on("delete", onVaultSyncFile);
		const refRename = this.plugin.app.vault.on("rename", onVaultSyncFile);
		const onSyncFocus = () => this.scheduleExternalSyncCheck(300);
		const onSyncVisibility = () => {
			if (document.hidden) {
				// 手机/平板切到后台或锁屏前，先把待写的账本落地：
				// iOS 只有在 App 前台时才积极把同步文件上传，晚写就等于晚同步。
				clearTimeout(this.backupTimer);
				this.flushBackup();
				void this.plugin.flushZhikuSyncShards();
				return;
			}
			// 切回前台做两段式无感复检（350ms + 2.5s），兜底 iOS/iPadOS iCloud 延迟下发且不触发 modify 的场景
			this.scheduleExternalSyncCheck(350);
			if (this.externalSyncFollowupTimer) clearTimeout(this.externalSyncFollowupTimer);
			this.externalSyncFollowupTimer = setTimeout(() => {
				this.externalSyncFollowupTimer = null;
				if (!document.hidden) void this.checkExternalSync(false);
			}, 2500);
		};
		const onPageHide = () => {
			clearTimeout(this.backupTimer);
			this.flushBackup();
			void this.plugin.flushZhikuSyncShards();
		};
		window.addEventListener("pagehide", onPageHide);
		window.addEventListener("focus", onSyncFocus);
		document.addEventListener("visibilitychange", onSyncVisibility);
		this.syncWatcherCleanupFn = () => {
			this.plugin.app.vault.offref(refModify);
			this.plugin.app.vault.offref(refCreate);
			this.plugin.app.vault.offref(refDelete);
			this.plugin.app.vault.offref(refRename);
			window.removeEventListener("focus", onSyncFocus);
			window.removeEventListener("pagehide", onPageHide);
			document.removeEventListener("visibilitychange", onSyncVisibility);
		};

		try {
			this.cleanupFn = mountIStarryV5(root, (host, mode) => {
				let justCreated = false;
				if (!this.embeddedZhiku) {
					justCreated = true;
					// ItemView creates its own header/content inside leaf.containerEl.
					// Keep that scaffold detached so the embedded view cannot add a
					// second, empty pane underneath the workbench.
					const embeddedLeaf = Object.create(this.leaf) as WorkspaceLeaf;
					Object.defineProperty(embeddedLeaf, "containerEl", {
						value: document.createElement("div"),
						configurable: true,
					});
					this.embeddedZhiku = new SecondBrainView(embeddedLeaf, this.plugin);
					this.plugin.view = this.embeddedZhiku;
					this.embeddedZhiku.mountEmbedded(host, (activeMode) => {
						root.dispatchEvent(new CustomEvent("zhiku-mode-changed", { detail: activeMode }));
						const onZhikuPage = root.dataset.page === "zhiku";
						root.querySelectorAll<HTMLElement>("[data-zhiku-mode]").forEach((button) => {
							const matched = onZhikuPage && button.dataset.zhikuMode === activeMode;
							button.classList.toggle("active", matched);
							button.classList.toggle("is-active", matched);
						});
					});
					if (mode === "home" || mode === "shelf" || mode === "notes" || mode === "roundtable" || mode === "memory") {
						(this.embeddedZhiku as any).mode = mode;
					}
					this.embeddedZhiku.load();
					if (this.pendingZhikuBookOpen) {
						const req = this.pendingZhikuBookOpen;
						this.pendingZhikuBookOpen = null;
						this.embeddedZhiku.openBookEmbedded(req.bookId, req.chapterIndex, req.preferTab, req.jumpQuote);
					}
					void this.embeddedZhiku.onOpen();
				}
				if (!justCreated) {
					if (this.pendingZhikuBookOpen) {
						const req = this.pendingZhikuBookOpen;
						this.pendingZhikuBookOpen = null;
						this.embeddedZhiku.openBookEmbedded(req.bookId, req.chapterIndex, req.preferTab, req.jumpQuote);
					} else {
						this.embeddedZhiku.navigateEmbedded(mode);
					}
				}
			}, (mode, resetHome) => this.embeddedZhiku?.navigateEmbedded(mode, resetHome), () => this.plugin.pickFileToDissect(), this.plugin.app, this.plugin, (bookId, chapterIndex, preferTab, jumpQuote) => {
				if (this.embeddedZhiku) {
					this.embeddedZhiku.openBookEmbedded(bookId, chapterIndex, preferTab, jumpQuote);
				} else {
					this.pendingZhikuBookOpen = { bookId, chapterIndex, preferTab, jumpQuote };
				}
			});
		} catch (e: any) {
			console.error("[iStarry V5] Mount error:", e);
			const main = root.querySelector("#main");
			if (main) {
				main.empty();
				const errEl = main.createDiv({ text: `Mount Error: ${e?.message || String(e)}` });
				setCssTextSafe(errEl, "padding: 20px; color: red;");
			}
		}

		// 挂载顶栏「新版本」常驻提醒胶囊：
		// - 使用期间检测到新版：仅在右上角持续显示「新版本」胶囊（只要未更新就一直保留），不打断弹窗
		// - 关闭软件重新打开（启动检测）时：弹窗提示一次，用户可选择立即更新或稍后再说
		const applyUpdateState = (info: CheckUpdateResult | null, isPreview = false) => {
			syncTopbarUpdatePill(root, this.plugin, info, isPreview);
			if (
				!isPreview &&
				info &&
				info.hasUpdate &&
				this.plugin.pendingBootUpdatePrompt &&
				!this.plugin.bootUpdatePrompted
			) {
				this.plugin.pendingBootUpdatePrompt = false;
				this.plugin.bootUpdatePrompted = true;
				openUpdateModal(this.plugin, info, {
					onUpdated: () => syncTopbarUpdatePill(root, this.plugin, null),
				});
			}
		};

		const onUpdateChecked = (ev: Event) => {
			const info = (ev as CustomEvent<CheckUpdateResult | null>).detail || null;
			applyUpdateState(info, false);
		};
		const onUpdatePreview = (ev: Event) => {
			const detail = (ev as CustomEvent<CheckUpdateResult | null>).detail;
			const cur = this.plugin.manifest.version;
			const demoVersion = cur === "1.0.0" ? "1.0.1" : `${cur}.1`;
			const previewInfo: CheckUpdateResult = detail || {
				hasUpdate: true,
				currentVersion: cur,
				latestVersion: demoVersion,
				releasedAt: new Date().toISOString().slice(0, 10),
				releaseNotes: [
					"新增：工作台顶栏新增非打扰式「新版本」提醒胶囊，支持查看结构化更新说明与跳过版本",
					"新增：阅读原著顶部新增字号调节条（A- / A+）与 EPUB 书籍正文插图提取",
					"优化：单书问答输入框自动增高，并与智库首页图标风格完全对齐",
					"修复：全库乱码缺字修复与长标题章节合并，避免空章节与排版错位",
				].join("\n"),
				mainJsUrl: "",
				stylesCssUrl: "",
			};
			applyUpdateState(previewInfo, true);
			openUpdateModal(this.plugin, previewInfo, {
				isPreview: true,
				onSkipped: () => applyUpdateState(this.plugin.availableUpdate, false),
				onUpdated: () => applyUpdateState(this.plugin.availableUpdate, false),
			});
		};
		const onManualCheck = () => {
			void this.plugin.checkUpdateInBackground(true).then((res) => {
				if (res && res.hasUpdate) {
					applyUpdateState(res, false);
					openUpdateModal(this.plugin, res, {
						onSkipped: () => applyUpdateState(null, false),
						onUpdated: () => applyUpdateState(null, false),
					});
				} else {
					new Notice(`当前已是最新版本 v${this.plugin.manifest.version}`, 3500);
				}
			});
		};
		window.addEventListener("riyue-update-checked", onUpdateChecked);
		window.addEventListener("riyue-update-preview", onUpdatePreview);
		window.addEventListener("riyue-update-manual-check", onManualCheck);
		this.updateCleanupFn = () => {
			window.removeEventListener("riyue-update-checked", onUpdateChecked);
			window.removeEventListener("riyue-update-preview", onUpdatePreview);
			window.removeEventListener("riyue-update-manual-check", onManualCheck);
		};

		applyUpdateState(this.plugin.availableUpdate, false);

		const justUpdated = consumeJustUpdatedWhatsNew(this.plugin);
		if (justUpdated) {
			openUpdateModal(
				this.plugin,
				{
					hasUpdate: false,
					currentVersion: this.plugin.manifest.version,
					latestVersion: justUpdated.version,
					releaseNotes: justUpdated.releaseNotes,
					releasedAt: justUpdated.releasedAt,
					mainJsUrl: "",
					stylesCssUrl: "",
				},
				{ isWhatsNew: true }
			);
		}
	}

	async openOrCreateDailyNote(): Promise<void> {
		const { vault, workspace } = this.plugin.app;
		const folder = normalizePath(this.plugin.workbenchSettings.dailyNoteFolder || "日记");
		const now = new Date();
		const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
		const path = normalizePath(`${folder}/${dateStr}.md`);
		const existing = vault.getAbstractFileByPath(path);
		if (!existing) {
			try {
				await vault.createFolder(folder).catch(() => {});
				await vault.create(path, `# ${dateStr}\n\n`);
			} catch (e) {
				console.error("[iStarry] Daily note create failed:", e);
				return;
			}
		}
		const file = vault.getAbstractFileByPath(path);
		if (file) {
			const leaf = workspace.getLeaf("tab");
			// @ts-ignore
			await leaf.openFile(file);
		}
	}
}
