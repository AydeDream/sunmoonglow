/**
 * 日月同辉 Pro (SunMoonGlow Pro)
 * 唯一官方版本：心流工作台 + 智慧书房
 * 插件 ID: riyue-tonghui-pro
 */
export const IS_PERSONAL = false;
export const EDITION = 'community';

declare const __FEATURE_MOBILE__: boolean | undefined;
export const MOBILE_ENABLED = typeof __FEATURE_MOBILE__ !== 'undefined' ? __FEATURE_MOBILE__ : true;

declare const __FEATURE_ATTENDANCE__: boolean | undefined;
export const ATTENDANCE_ENABLED = typeof __FEATURE_ATTENDANCE__ !== 'undefined' ? __FEATURE_ATTENDANCE__ : false;

declare const __FEATURE_NOTES_LIBRARY__: boolean | undefined;
export const NOTES_LIBRARY_ENABLED = typeof __FEATURE_NOTES_LIBRARY__ !== 'undefined' ? __FEATURE_NOTES_LIBRARY__ : true;

export const FEATURES = {
  planChart: true,
  sky: true,
  compass: true,
  capture: true,
  zhiku: true,
  timer: true,
} as const;

/**
 * 社区版默认关闭硬授权门禁，确保用户在 Obsidian 社区商店安装后即可直接使用。
 */
export const LICENSE_GATE_ENABLED = false;

/**
 * 官方授权与热更新服务器主地址（全项目唯一配置入口，更换域名只需改这里）
 */
export const DEFAULT_SERVER_URL = 'https://psytt.cn';

/**
 * 备用服务器地址列表（主域名不可达或域名迁移过渡期自动依次回退）
 * 例如更换新域名时，可将新域名设为 DEFAULT_SERVER_URL，旧域名放入此处兜底。
 */
export const FALLBACK_SERVER_URLS: readonly string[] = [];

/**
 * 构造去重后的有序候选服务器列表：当前配置 -> 默认主地址 -> 备用地址列表
 */
export function getCandidateServerUrls(preferred?: string): string[] {
  const candidates = [preferred, DEFAULT_SERVER_URL, ...FALLBACK_SERVER_URLS];
  const seen = new Set<string>();
  const list: string[] = [];
  for (const item of candidates) {
    const clean = String(item || '').trim().replace(/\/+$/, '');
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      list.push(clean);
    }
  }
  return list;
}

/**
 * 返回当前 Obsidian 库专属的存储键后缀（基于 app.appId 或库名），
 * 防止同一台电脑上新建测试库 / 多库使用时通过共享 localStorage 串数据或互相覆盖。
 */
export function getVaultStorageScope(app?: any): string {
  const raw = String((app as any)?.appId || app?.vault?.getName?.() || '').trim();
  return raw ? raw.replace(/[^a-zA-Z0-9_-]/g, '_') : 'default';
}

export function getWorkbenchStateKey(app?: any): string {
  return `riyue-workbench-v1:${EDITION}:${getVaultStorageScope(app)}`;
}

export function getDragonPosKey(app?: any): string {
  return `riyue-dragon-position-v1:${EDITION}:${getVaultStorageScope(app)}`;
}

export function getDragonStarsKey(app?: any): string {
  return `riyue-dragon-stars-v1:${EDITION}:${getVaultStorageScope(app)}`;
}

export function getTrashNoticeDateKey(app?: any): string {
  return `riyue-trash-notice-date:${EDITION}:${getVaultStorageScope(app)}`;
}
