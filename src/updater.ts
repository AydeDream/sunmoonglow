import { Notice, type Plugin } from "obsidian";
import { DEFAULT_SERVER_URL } from "./edition";

export interface VersionInfo {
  latestVersion: string;
  minAppVersion?: string;
  releaseNotes?: string;
  releasedAt?: string;
  mainJsUrl?: string;
  stylesCssUrl?: string;
  forcePrompt?: boolean;
  isDesktopOnly?: boolean;
}

export interface CheckUpdateResult {
  hasUpdate: boolean;
  currentVersion: string;
  latestVersion: string;
  releaseNotes: string;
  releasedAt?: string;
  mainJsUrl: string;
  stylesCssUrl: string;
  assetsBaseUrl?: string;
  forcePrompt?: boolean;
  isDesktopOnly?: boolean;
}

/**
 * 比较两个语义化版本号：vA > vB 返回 1，vA < vB 返回 -1，相等返回 0
 */
export function compareSemver(vA: string, vB: string): number {
  const cleanA = vA.replace(/^[^\d]*/, "").trim();
  const cleanB = vB.replace(/^[^\d]*/, "").trim();
  const partsA = cleanA.split(".").map(n => parseInt(n, 10) || 0);
  const partsB = cleanB.split(".").map(n => parseInt(n, 10) || 0);
  const len = Math.max(partsA.length, partsB.length);
  for (let i = 0; i < len; i++) {
    const a = partsA[i] || 0;
    const b = partsB[i] || 0;
    if (a > b) return 1;
    if (a < b) return -1;
  }
  return 0;
}

/**
 * Obsidian Community Store 合规版：
 * 禁用第三方自建热更新，所有更新均由 Obsidian 官方社区插件商店通过 GitHub Releases 托管分发。
 */
export async function checkForUpdate(
  _currentVersion: string,
  _serverUrl: string = DEFAULT_SERVER_URL
): Promise<CheckUpdateResult | null> {
  return null;
}

export async function performHotUpdate(
  _plugin: Plugin,
  _updateInfo: CheckUpdateResult,
  _onProgress?: (msg: string) => void
): Promise<boolean> {
  new Notice("请在 Obsidian「设置 → 第三方插件 → 检查更新」中获取最新版本。");
  return false;
}
