/**
 * 日月同辉 (SunMoonGlow) - 专注视图零依赖工具函数
 *
 * 本模块只包含不读取任何模块级状态（st / DOM / 全局视图）的纯函数，
 * 可安全独立复用，不参与跨端同步或视图状态管理。
 */

/** 本地日期字符串 YYYY-MM-DD */
export function getTodayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** 赛亚人形态雪碧图背景定位（stage 1-8，每 4 个一行） */
export function saiyanSpritePosition(stage: number): string {
  const index = Math.max(1, stage) - 1;
  return `${(index % 4) * 100 / 3}% ${index >= 4 ? 100 : 0}%`;
}

/** 解析专注背景图资源路径：data:/blob:/http(s):/app: 直通，其余走 vault 资源解析 */
export function resolveFocusImageSrc(rawPath: string): string {
  if (!rawPath || typeof rawPath !== 'string') return '';
  const trimmed = rawPath.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('data:image/') || trimmed.startsWith('blob:') || trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('app://')) {
    return trimmed;
  }
  try {
    const app = (window as any).app;
    if (app && app.vault && app.vault.adapter) {
      const clean = trimmed.replace(/^\[\[/, '').replace(/\]\]$/, '').split('|')[0].trim();
      let tFile = app.metadataCache?.getFirstLinkpathDest?.(clean, '');
      if (!tFile && app.vault.getAbstractFileByPath) {
        tFile = app.vault.getAbstractFileByPath(clean);
      }
      if (tFile && tFile.path) {
        return app.vault.adapter.getResourcePath(tFile.path);
      }
      return app.vault.adapter.getResourcePath(clean);
    }
  } catch (err) {
    console.warn('[Focus] Failed to resolve vault resource path:', err);
  }
  return trimmed;
}

/** 赛亚人形态累计专注轮次（从 focusModeStats.saiyan 各日计数求和） */
export function getSaiyanFocusTotal(modeStats: any): number {
  const counts = Object.values(modeStats?.saiyan || {}) as number[];
  return counts.reduce((sum: number, count: number) => sum + Math.max(0, Number(count) || 0), 0);
}

/** 赛亚人已解锁形态档位（1-8，按累计轮次封顶） */
export function getSaiyanUnlockedStage(modeStats: any): number {
  return Math.min(8, getSaiyanFocusTotal(modeStats));
}

/** 当前选中的赛亚人形态档位（未选或越界时回落到已解锁档位） */
export function getSelectedSaiyanStage(modeStats: any, selectedSaiyanForm: any): number {
  const unlocked = getSaiyanUnlockedStage(modeStats);
  const selected = Number(selectedSaiyanForm);
  return selected >= 1 && selected <= unlocked ? selected : unlocked;
}

/** 今日某形态（龙珠/赛亚人）的专注轮次 */
export function getTodayFocusModeCount(modeStats: any, theme: 'dragonball' | 'saiyan'): number {
  return Math.max(0, Number(modeStats?.[theme]?.[getTodayStr()] || 0));
}

/** 今日已集齐的龙珠颗数（0-7） */
export function getTodayDragonBalls(modeStats: any): number {
  return Math.min(7, getTodayFocusModeCount(modeStats, 'dragonball'));
}

/** 赛亚人专注徽章文案 */
export function getSaiyanBadge(modeStats: any): string {
  const unlocked = getSaiyanUnlockedStage(modeStats);
  return unlocked >= 8 ? '⚡ 全形態解放' : '⚡ 覚醒修行中';
}

/** 龙珠专注徽章文案（集齐 7 颗且处于神龙视图时显示降临文案） */
export function getDragonBadge(modeStats: any, activeDragonView: any): string {
  const balls = getTodayDragonBalls(modeStats);
  if (balls >= 7 && activeDragonView === 'shenron') return '🐉 神龍降臨';
  return '龙珠 · ドラゴンボール';
}

/** 今日专注总轮次（跨形态） */
export function getTodayFocusCount(focusStats: any): number {
  const ds = getTodayStr();
  return (focusStats || {})[ds] || 0;
}

/** 当前专注主题 key（赛亚人 → saiyan，其余一律 dragonball） */
export function getFocusThemeKey(focusTheme: any): string {
  return focusTheme === 'saiyan' ? 'saiyan' : 'dragonball';
}

/** 各专注主题的展示与文案配置 */
export const FOCUS_THEME_CONFIGS: Record<string, {
  name: string;
  tag: string;
  emoji: string;
  defaultGoal: number;
  celebrationText: string;
  igniteText: (mins: number) => string;
  toastText: (c: number, goal: number) => string;
}> = {
  dragonball: {
    name: '✦ ドラゴンボール · 集中の間',
    tag: '七つのドラゴンボール',
    emoji: '✦',
    defaultGoal: 7,
    celebrationText: '🐉 神龙已降临',
    igniteText: (mins) => `开启 ${mins} 分钟聚气心流`,
    toastText: (c, goal) => c <= 7 ? `✦ 已手动完成专注！获得 ${c} 星龙珠` : `✦ 已手动完成专注！今日专注达到 ${c} 次`
  },
  saiyan: {
    name: '✦ サイヤ人 · 集中修行',
    tag: '⚡ 覚醒修行中',
    emoji: '⚡',
    defaultGoal: 8,
    celebrationText: '⚡ 全形態解放',
    igniteText: (mins) => `开启 ${mins} 分钟专注修行`,
    toastText: (c) => `⚡ 已完成第 ${c} 轮专注修行`
  }
};

/** 当前专注主题的配置对象 */
export function getFocusThemeConfig(focusTheme: any) {
  return FOCUS_THEME_CONFIGS[getFocusThemeKey(focusTheme)];
}

/** 当前专注主题的默认目标轮次 */
export function getFocusGoal(focusTheme: any): number {
  return getFocusThemeConfig(focusTheme).defaultGoal;
}
