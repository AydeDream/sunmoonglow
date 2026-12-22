// iStarry V5 Obsidian Plugin - Minimal Settings
// Data is stored in V5's own localStorage (istarry-nine-themes-v5)

export interface IStarrySettings {
	workbenchLocation: "main";
	openOnStartup: boolean;
	dailyNoteFolder: string;
	/** 核心业务数据在笔记库内的同步目录（相对路径，默认 SunMoonData） */
	dataFolder: string;
	/** 是否开启凭授权码一键云同步 */
	cloudSyncEnabled: boolean;
	/** 云同步是否包含智慧书房数据（书架/笔记/记忆/原文/封皮） */
	cloudSyncIncludeZhiku: boolean;
	/** 云同步是否包含 AI API Key（默认关闭，用户主动开启才同步） */
	cloudSyncIncludeApiKey: boolean;
	/** 当前设备已同步的云端版本号 */
	cloudSyncRev: number;
	/** 上次云同步成功时间戳（ms） */
	cloudSyncLastAt: number;
}

export const DEFAULT_SETTINGS: IStarrySettings = {
	workbenchLocation: "main",
	openOnStartup: true,
	dailyNoteFolder: "日记",
	dataFolder: "SunMoonData",
	cloudSyncEnabled: false,
	cloudSyncIncludeZhiku: true,
	cloudSyncIncludeApiKey: false,
	cloudSyncRev: 0,
	cloudSyncLastAt: 0,
};

export function migrateSettings(raw: any): IStarrySettings {
	const merged = { ...DEFAULT_SETTINGS, ...(raw || {}), workbenchLocation: "main" as const };
	if (!merged.dataFolder || !String(merged.dataFolder).trim()) {
		merged.dataFolder = DEFAULT_SETTINGS.dataFolder;
	}
	merged.cloudSyncEnabled = Boolean(merged.cloudSyncEnabled);
	merged.cloudSyncIncludeZhiku = merged.cloudSyncIncludeZhiku !== false;
	merged.cloudSyncIncludeApiKey = Boolean(merged.cloudSyncIncludeApiKey);
	merged.cloudSyncRev = Number.isFinite(Number(merged.cloudSyncRev)) ? Math.max(0, Number(merged.cloudSyncRev)) : 0;
	merged.cloudSyncLastAt = Number.isFinite(Number(merged.cloudSyncLastAt)) ? Math.max(0, Number(merged.cloudSyncLastAt)) : 0;
	return merged;
}
