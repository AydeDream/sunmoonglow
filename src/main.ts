import { Notice, Platform, WorkspaceLeaf, addIcon, normalizePath } from "obsidian";
import SecondBrainPlugin from "../modules/zhiku/obsidian-plugin/src/main";
import { WorkbenchView, VIEW_TYPE_ISTARRY_WORKBENCH } from "./workbench-view";
import { sunMoonLogoSvg } from "./brand-logo";
import { IStarrySettings, DEFAULT_SETTINGS, migrateSettings } from "./types";
import { renderWorkbenchSettings } from "./settings-tab";
import { LicenseManager } from "./license-manager";
import { initProGate } from "./pro-gate";
import { IS_PERSONAL, LICENSE_GATE_ENABLED, DEFAULT_SERVER_URL, MOBILE_ENABLED, getWorkbenchStateKey } from "./edition";
import { VaultDataStore, normalizeDataFolder } from "./utils/vault-store";
import { mergeWorkbenchStates, readAllVaultSyncStates } from "./utils/state-sync";
import { readZhikuLocalBundle, applyZhikuBundleToLocalStorage } from "./utils/zhiku-sync-bridge";
import { setupPluginPinner } from "./plugin-pinner";
import { checkForUpdate, compareSemver, type CheckUpdateResult } from "./updater";
import { CloudSyncManager } from "./cloud-sync";
import { uninstallModalClickGuard } from "./modal-click-guard";
import { closeUpdateModal } from "./update-ui";

export default class IStarryPlugin extends SecondBrainPlugin {
	workbenchSettings: IStarrySettings;
	licenseManager: LicenseManager;
	vaultStore: VaultDataStore;
	cloudSync: CloudSyncManager;
	warmUpPromise: Promise<void> | null = null;
	availableUpdate: CheckUpdateResult | null = null;
	bootUpdatePrompted = false;
	pendingBootUpdatePrompt = false;
	private cleanupPinner: (() => void) | null = null;
	private cleanupDeviceSync: (() => void) | null = null;
	private updateBootTimer: number | null = null;
	private zhikuSaveTimer: number | null = null;
	private pendingZhikuKinds = new Set<"chat-memory" | "activity-log" | "chapter-actions">();

	async onload(): Promise<void> {
		try {
			await this.onloadInner();
		} catch (e: any) {
			const msg = e?.message || String(e);
			console.error("[日月同辉] onload failed:", e);
			new Notice(`SunMoonGlow 加载报错: ${msg}`, 15000);
			throw e;
		}
	}

	private async onloadInner(): Promise<void> {
		if (!MOBILE_ENABLED && (Platform.isMobile || Platform.isMobileApp || Platform.isPhone || Platform.isTablet)) {
			new Notice("日月同辉 Pro 当前版本仅支持电脑端 Obsidian（macOS / Windows），暂不支持手机和平板端。", 6000);
			return;
		}
		console.log("[日月同辉] Loading...");
		this.syncDeviceModeClasses();
		const onResize = () => this.syncDeviceModeClasses();
		window.addEventListener("resize", onResize);
		this.cleanupDeviceSync = () => {
			window.removeEventListener("resize", onResize);
			document.body.classList.remove("sb-phone-mode", "sb-tablet-mode");
		};
		await super.onload();

		// 初始化第三方插件列表与设置页导航首位常驻置顶
		try {
			this.cleanupPinner = setupPluginPinner(this);
		} catch (e) {
			console.warn("[日月同辉] Failed to setup plugin pinner:", e);
		}

		// 初始化商业授权门禁管理器
		this.licenseManager = new LicenseManager(this);
		await this.licenseManager.init();
		initProGate(this.licenseManager, () => {
			this.app.workspace.getLeavesOfType(VIEW_TYPE_ISTARRY_WORKBENCH).forEach((leaf) => {
				const v = leaf.view as any;
				if (typeof v?.render === "function") v.render();
			});
		});

		try {
			await this.loadWorkbenchSettings();
		} catch (e) {
			console.error("[日月同辉] Failed to load workbench settings:", e);
			this.workbenchSettings = Object.assign({}, DEFAULT_SETTINGS);
		}

		// 初始化分片同步存储引擎（统一使用 Obsidian normalizePath）
		this.vaultStore = new VaultDataStore(
			this.app.vault.adapter,
			this.workbenchSettings.dataFolder || DEFAULT_SETTINGS.dataFolder,
			normalizePath,
			{
				mergeStates: mergeWorkbenchStates,
				readLegacyVaultSync: readAllVaultSyncStates,
			}
		);

		// 插件加载时先把 vault 分片目录 / 旧备份里的状态与 localStorage 合并预热：
		// 这样任何视图打开时读到的都是有数据的一份，而不是空白。
		this.warmUpPromise = this.warmUpWorkbenchState();

		// 初始化凭授权码一键云同步管理器（默认关闭，开启后在后台静默同步）
		this.cloudSync = new CloudSyncManager(this);
		this.cloudSync.start();

		// 监听智慧书房 3 类本地数据变更（对话记忆 / 学习日志 / 章节行动项），防抖增量落盘至 SunMoonData/zhiku/
		this.registerDomEvent(window, "riyue-zhiku-local-save" as any, (ev: Event) => {
			const kind = (ev as CustomEvent)?.detail?.kind as "chat-memory" | "activity-log" | "chapter-actions" | undefined;
			if (kind === "chat-memory" || kind === "activity-log" || kind === "chapter-actions") {
				this.pendingZhikuKinds.add(kind);
			} else {
				this.pendingZhikuKinds.add("chat-memory");
				this.pendingZhikuKinds.add("activity-log");
				this.pendingZhikuKinds.add("chapter-actions");
			}
			if (this.zhikuSaveTimer !== null) window.clearTimeout(this.zhikuSaveTimer);
			this.zhikuSaveTimer = window.setTimeout(() => {
				this.zhikuSaveTimer = null;
				void this.flushZhikuSyncShards();
			}, 300);
		});

		// Register the workbench view (defend against stale Hot Reload view registration)
		try {
			const vr = (this.app as any).viewRegistry;
			if (vr?.viewByType?.[VIEW_TYPE_ISTARRY_WORKBENCH] && typeof vr.unregisterView === "function") {
				vr.unregisterView(VIEW_TYPE_ISTARRY_WORKBENCH);
			}
		} catch (_) {}
		this.registerView(
			VIEW_TYPE_ISTARRY_WORKBENCH,
			(leaf) => new WorkbenchView(leaf, this)
		);

		// Register custom Sun-Moon fusion icon
		addIcon("riyue-tonghui-logo", sunMoonLogoSvg("ribbon",100));

		// Ribbon icon (日月同辉专属定制图标)
		const ribbonEl = this.addRibbonIcon(
			"riyue-tonghui-logo",
			IS_PERSONAL ? "SunMoonGlow Pro 工作台" : "日月同辉工作台",
			async () => {
				await this.activateWorkbenchView();
			}
		);
		if (ribbonEl && ribbonEl.addClass) {
			ribbonEl.addClass(IS_PERSONAL ? "riyue-tonghui-pro-ribbon-btn" : "riyue-tonghui-ribbon-btn");
		}

		// Commands
		this.addCommand({
			id: IS_PERSONAL ? "open-pro-workbench" : "open-istarry-workbench",
			name: IS_PERSONAL ? "打开 SunMoonGlow Pro 工作台" : "打开日月同辉工作台",
			callback: async () => { await this.activateWorkbenchView(); },
		});

		this.addCommand({
			id: IS_PERSONAL ? "open-pro-workbench-main" : "open-istarry-workbench-main",
			name: IS_PERSONAL ? "在左侧主视图打开 SunMoonGlow Pro 工作台" : "在左侧主视图打开工作台",
			callback: async () => { await this.activateWorkbenchView(); },
		});

		this.addCommand({
			id: IS_PERSONAL ? "open-pro-daily-note" : "open-daily-note",
			name: IS_PERSONAL ? "打开/创建今日日记 (SunMoonGlow Pro)" : "打开/创建今日日记",
			callback: async () => {
				const leaves = this.app.workspace.getLeavesOfType(VIEW_TYPE_ISTARRY_WORKBENCH);
				if (leaves.length > 0 && leaves[0].view instanceof WorkbenchView) {
					await leaves[0].view.openOrCreateDailyNote();
				}
			},
		});

		// Live Sync / Hot Reload: immediately re-render active workbench leaves
		const reRenderActiveLeaves = () => {
			try {
				const leaves = this.app.workspace.getLeavesOfType(VIEW_TYPE_ISTARRY_WORKBENCH);
				for (const leaf of leaves) {
					if (leaf.view instanceof WorkbenchView) {
						leaf.view.render();
					}
				}
			} catch (e) {
				console.error("[iStarry V5] Re-render error:", e);
			}
		};

		// Run immediately for Hot Reload
		reRenderActiveLeaves();

		// 授权门禁关闭时，不做任何后台核验（不请求授权服务器）
		if (LICENSE_GATE_ENABLED) {
			// 监听授权状态改变，自动刷新所有打开的工作台视图
			this.licenseManager.onStatusChanged = () => {
				reRenderActiveLeaves();
			};

			// 监听窗口聚焦事件：从后台管理页面切回 Obsidian 时同步服务端状态
			this.registerDomEvent(window, "focus", () => {
				void this.licenseManager.syncWithServer();
			});

			// 定时心跳核验：每 2 分钟静默核验是否冻结或解绑
			this.registerInterval(
				window.setInterval(() => {
					void this.licenseManager.syncWithServer();
				}, 2 * 60 * 1000)
			);
		}

		// Also schedule on initial startup
		this.app.workspace.onLayoutReady(() => {
			window.setTimeout(() => {
				reRenderActiveLeaves();
				if (this.workbenchSettings.openOnStartup) {
					void this.activateWorkbenchView();
				}
			}, 100);
		});

		// 启动后 2.5 秒联网检测版本更新（仅在启动/重开软件时标记允许弹一次升级提示窗，并亮起右上角胶囊）
		this.updateBootTimer = window.setTimeout(() => {
			void this.checkUpdateInBackground(true, true);
		}, 2500);
		// 使用期间每 30 分钟后台检测一次：只点亮右上角「新版本」胶囊，不打断弹窗
		this.registerInterval(
			window.setInterval(() => {
				void this.checkUpdateInBackground(true, false);
			}, 30 * 60 * 1000)
		);
		// 切回窗口且距上次检查超过 15 分钟时顺手复检：只点亮右上角胶囊，不弹窗
		this.registerDomEvent(document, "visibilitychange", () => {
			if (document.visibilityState === "visible") {
				void this.checkUpdateInBackground(false, false);
			}
		});
	}

	private syncDeviceModeClasses(): void {
		if (!MOBILE_ENABLED) {
			document.body.classList.remove("sb-phone-mode", "sb-tablet-mode");
			return;
		}
		const w = window.innerWidth;
		const isCoarsePointer = typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)")?.matches;
		const isPhone = Platform.isPhone || w <= 540;
		const isTablet = !isPhone && (Platform.isTablet || (Platform.isMobile && w <= 1024) || (isCoarsePointer && w <= 1366));
		document.body.classList.toggle("sb-phone-mode", isPhone);
		document.body.classList.toggle("sb-tablet-mode", isTablet);
	}

	async onunload(): Promise<void> {
		if (this.updateBootTimer !== null) {
			window.clearTimeout(this.updateBootTimer);
			this.updateBootTimer = null;
		}
		if (this.zhikuSaveTimer !== null) {
			window.clearTimeout(this.zhikuSaveTimer);
			this.zhikuSaveTimer = null;
			void this.flushZhikuSyncShards();
		}
		try {
			this.cloudSync?.destroy();
		} catch (_) {}
		try {
			this.cleanupDeviceSync?.();
			this.cleanupDeviceSync = null;
			this.cleanupPinner?.();
			this.cleanupPinner = null;
			closeUpdateModal();
			uninstallModalClickGuard();
			const leaves = this.app.workspace.getLeavesOfType(VIEW_TYPE_ISTARRY_WORKBENCH);
			for (const leaf of leaves) {
				if (leaf.view instanceof WorkbenchView) {
					(leaf.view as any).cleanup?.();
				}
			}
		} catch (e) {
			console.error("[日月同辉] Error during view cleanup on unload:", e);
		}
		super.onunload();
		console.log("[日月同辉] Unloading...");
	}

	/**
	 * 把 vault 分片同步目录 / 旧版备份里的状态与 localStorage 合并预热。
	 * 插件加载时执行一次，早于任何工作台视图打开——避免"打开时先读到空、再被空状态覆盖"。
	 */
	private async warmUpWorkbenchState(): Promise<void> {
		try {
			const stateKey = getWorkbenchStateKey(this.app);
			const backupPath = normalizePath(`${this.app.vault.configDir}/plugins/${this.manifest.id}/workbench-backup.json`);
			const prevPath = normalizePath(`${this.app.vault.configDir}/plugins/${this.manifest.id}/workbench-backup.prev.json`);

			let local: any = null;
			try {
				local = JSON.parse(localStorage.getItem(stateKey) || "null");
			} catch (_) {
				local = null;
			}

			const { state: merged } = await this.vaultStore.loadOrMigrate({
				localState: local,
				legacyBackupPath: backupPath,
				legacyPrevBackupPath: prevPath,
			});
			if (merged) {
				localStorage.setItem(stateKey, JSON.stringify(merged));
			}

			// 同步预热并无损迁移智慧书房 3 类 localStorage 数据至 <dataFolder>/zhiku/
			const zhikuLocal = readZhikuLocalBundle();
			const zhikuRes = await this.vaultStore.loadOrMigrateZhiku(zhikuLocal);
			if (zhikuRes.changedLocal) {
				applyZhikuBundleToLocalStorage(zhikuRes.merged);
			}
		} catch (e) {
			console.warn("[SunMoonGlow] 预热备份状态失败:", e);
		}
	}

	async flushZhikuSyncShards(): Promise<void> {
		if (!this.vaultStore || this.pendingZhikuKinds.size === 0) return;
		const kinds = Array.from(this.pendingZhikuKinds);
		this.pendingZhikuKinds.clear();
		try {
			const bundle = readZhikuLocalBundle();
			for (const kind of kinds) {
				if (kind === "chat-memory") {
					await this.vaultStore.saveZhikuShard("chat-memory", bundle.chatMemory);
				} else if (kind === "activity-log") {
					await this.vaultStore.saveZhikuShard("activity-log", bundle.activityLog);
				} else if (kind === "chapter-actions") {
					await this.vaultStore.saveZhikuShard("chapter-actions", bundle.chapterActions);
				}
			}
			this.cloudSync?.notifyLocalChange();
		} catch (e) {
			console.warn("[SunMoonGlow] 写入智慧书房分片失败:", e);
		}
	}

	async updateDataFolder(nextFolder: string, migrateExisting = true): Promise<string> {
		const normalized = normalizeDataFolder(nextFolder, normalizePath);
		const prev = this.workbenchSettings.dataFolder || DEFAULT_SETTINGS.dataFolder;
		if (normalized === prev) return normalized;

		const stateKey = getWorkbenchStateKey(this.app);
		let currentLocal: any = null;
		try {
			currentLocal = JSON.parse(localStorage.getItem(stateKey) || "null");
		} catch (_) {}

		if (migrateExisting) {
			await this.vaultStore.migrateToNewFolder(normalized, currentLocal);
		} else {
			this.vaultStore.setDataFolder(normalized);
		}
		this.workbenchSettings.dataFolder = normalized;
		await this.saveWorkbenchSettings();
		return normalized;
	}

	async loadWorkbenchSettings(): Promise<void> {
		const raw = (await this.loadData()) || {};
		let stored = raw.workbenchSettings;
		let migrated = false;
		if (!stored) {
			try {
				const oldPath = normalizePath(`${this.app.vault.configDir}/plugins/istarry/data.json`);
				stored = JSON.parse(await this.app.vault.adapter.read(oldPath));
				migrated = true;
			} catch (_) {
				stored = raw;
			}
		}
		this.workbenchSettings = migrateSettings(stored);
		if (migrated) await this.saveWorkbenchSettings();
	}

	async saveWorkbenchSettings(): Promise<void> {
		const raw = (await this.loadData()) || {};
		await this.saveData({ ...raw, workbenchSettings: this.workbenchSettings });
	}

	async saveSettings(): Promise<void> {
		await super.saveSettings();
		this.cloudSync?.notifyLocalChange();
	}

	renderWorkbenchSettings(containerEl: HTMLElement): void {
		renderWorkbenchSettings(containerEl, this);
	}

	async activateView(): Promise<void> {
		await this.activateWorkbenchView();
		const leaf = this.app.workspace.getLeavesOfType(VIEW_TYPE_ISTARRY_WORKBENCH)[0];
		if (leaf?.view instanceof WorkbenchView) leaf.view.showZhiku();
	}

	async activateWorkbenchView(): Promise<void> {
		try {
			const { workspace } = this.app;
			if (!workspace) return;

			const visibleRootLeaves: WorkspaceLeaf[] = [];
			workspace.iterateRootLeaves((leaf) => {
				const rect = leaf.view.containerEl.getBoundingClientRect();
				if (rect.width > 0) visibleRootLeaves.push(leaf);
			});
			visibleRootLeaves.sort((a, b) =>
				a.view.containerEl.getBoundingClientRect().left - b.view.containerEl.getBoundingClientRect().left
			);
			const leftmostLeaf = visibleRootLeaves[0];
			const existingLeaves = workspace.getLeavesOfType(VIEW_TYPE_ISTARRY_WORKBENCH);
			const existingOnLeft = existingLeaves.find((leaf) =>
				leaf === leftmostLeaf || (leftmostLeaf && leaf.parent === leftmostLeaf.parent)
			);
			if (existingOnLeft) {
				await workspace.revealLeaf(existingOnLeft);
				return;
			}

			// 在主工作区最左侧的标签组新建标签，不占用左侧窄边栏，也不替换用户笔记。
			if (leftmostLeaf) workspace.setActiveLeaf(leftmostLeaf, { focus: false });
			const targetLeaf = workspace.getLeaf("tab");

			if (targetLeaf) {
				await targetLeaf.setViewState({
					type: VIEW_TYPE_ISTARRY_WORKBENCH,
					active: true,
				});
				await workspace.revealLeaf(targetLeaf);
				// 旧布局中若曾把工作台放在右侧，迁移后只关闭旧的工作台视图。
				for (const oldLeaf of existingLeaves) oldLeaf.detach();
			}
		} catch (e) {
			console.error("[iStarry V5] Error activating workbench:", e);
		}
	}

	refreshWorkbenchView(): void {
		try {
			const leaves = this.app.workspace.getLeavesOfType(VIEW_TYPE_ISTARRY_WORKBENCH);
			for (const leaf of leaves) {
				if (leaf.view instanceof WorkbenchView) {
					leaf.view.render();
				}
			}
		} catch (e) {
			console.error("[iStarry V5] Error refreshing view:", e);
		}
	}

	/**
	 * 检查是否有新版本（force=true 时强制联网实时拉取；isBoot=true 表示本次为软件启动检查，可触发一次启动弹窗）
	 */
	async checkUpdateInBackground(force = false, isBoot = false): Promise<CheckUpdateResult | null> {
		const checkTsKey = `riyue-last-update-check:${this.manifest.id}`;
		const cacheKey = `riyue-cached-update:${this.manifest.id}`;
		const now = Date.now();

		if (!force) {
			try {
				const lastTs = Number(localStorage.getItem(checkTsKey) || "0");
				const rawCache = localStorage.getItem(cacheKey);
				if (lastTs && now - lastTs < 15 * 60 * 1000 && rawCache) {
					const cached = JSON.parse(rawCache) as CheckUpdateResult;
					if (cached && compareSemver(cached.latestVersion, this.manifest.version) > 0) {
						cached.currentVersion = this.manifest.version;
						cached.hasUpdate = true;
						this.availableUpdate = cached;
						if (isBoot && !this.bootUpdatePrompted) this.pendingBootUpdatePrompt = true;
						window.dispatchEvent(new CustomEvent("riyue-update-checked", { detail: cached }));
						return cached;
					}
					this.availableUpdate = null;
					return null;
				}
			} catch {}
		}

		const serverUrl = this.licenseManager?.getServerUrl() || DEFAULT_SERVER_URL;
		const res = await checkForUpdate(this.manifest.version, serverUrl);
		try {
			localStorage.setItem(checkTsKey, String(now));
			if (res) localStorage.setItem(cacheKey, JSON.stringify(res));
		} catch {}

		this.availableUpdate = res && res.hasUpdate ? res : null;
		if (isBoot && this.availableUpdate && !this.bootUpdatePrompted) {
			this.pendingBootUpdatePrompt = true;
		}
		window.dispatchEvent(new CustomEvent("riyue-update-checked", { detail: this.availableUpdate }));
		return this.availableUpdate;
	}
}
