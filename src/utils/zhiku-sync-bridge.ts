import type {
  ZhikuActivityDay,
  ZhikuChapterActionEntry,
  ZhikuChatMemoryPayload,
  ZhikuLocalBundle,
} from "./vault-store";

export const ZHIKU_MEMORY_KEY = "sb-chat-memory-v1";
export const ZHIKU_MEMORY_META_KEY = "sb-chat-memory-meta-v1";
export const ZHIKU_ACTIVITY_KEY = "sb-activity-log";
export const ZHIKU_ACTS_PREFIX = "sb-acts:";
export const ZHIKU_ACTS_META_KEY = "sb-acts-meta-v1";

/** 从当前设备的 localStorage 收集智慧书房 3 类业务数据 */
export function readZhikuLocalBundle(): ZhikuLocalBundle {
  let items: any[] = [];
  let deletedIds: Record<string, number> = {};
  let clearedAt = 0;

  try {
    const raw = localStorage.getItem(ZHIKU_MEMORY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) items = parsed;
    }
  } catch (_) {}

  try {
    const metaRaw = localStorage.getItem(ZHIKU_MEMORY_META_KEY);
    if (metaRaw) {
      const meta = JSON.parse(metaRaw);
      if (meta && typeof meta === "object") {
        if (meta.deletedIds && typeof meta.deletedIds === "object") deletedIds = meta.deletedIds;
        if (typeof meta.clearedAt === "number") clearedAt = meta.clearedAt;
      }
    }
  } catch (_) {}

  let activityLog: Record<string, ZhikuActivityDay> = {};
  try {
    const raw = localStorage.getItem(ZHIKU_ACTIVITY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        activityLog = parsed;
      }
    }
  } catch (_) {}

  let actsMeta: Record<string, number> = {};
  try {
    const raw = localStorage.getItem(ZHIKU_ACTS_META_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") actsMeta = parsed;
    }
  } catch (_) {}

  const chapterActions: Record<string, ZhikuChapterActionEntry> = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith(ZHIKU_ACTS_PREFIX)) continue;
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          chapterActions[key] = {
            items: parsed.map(String),
            updatedAt: Number(actsMeta[key]) || 0,
          };
        }
      } catch (_) {}
    }
  } catch (_) {}

  const chatMemory: ZhikuChatMemoryPayload = { items, deletedIds, clearedAt };
  return { chatMemory, activityLog, chapterActions };
}

/** 将合并后的书房 3 类数据静默回填到 localStorage（不触发保存事件，防死循环） */
export function applyZhikuBundleToLocalStorage(bundle: ZhikuLocalBundle): void {
  try {
    localStorage.setItem(ZHIKU_MEMORY_KEY, JSON.stringify(bundle.chatMemory.items || []));
    localStorage.setItem(
      ZHIKU_MEMORY_META_KEY,
      JSON.stringify({
        deletedIds: bundle.chatMemory.deletedIds || {},
        clearedAt: Number(bundle.chatMemory.clearedAt) || 0,
      })
    );
  } catch (_) {}

  try {
    localStorage.setItem(ZHIKU_ACTIVITY_KEY, JSON.stringify(bundle.activityLog || {}));
  } catch (_) {}

  try {
    const nextMeta: Record<string, number> = {};
    for (const [key, entry] of Object.entries(bundle.chapterActions || {})) {
      if (!key.startsWith(ZHIKU_ACTS_PREFIX)) continue;
      const items = Array.isArray(entry?.items) ? entry.items : [];
      localStorage.setItem(key, JSON.stringify(items));
      if (entry?.updatedAt) nextMeta[key] = entry.updatedAt;
    }
    localStorage.setItem(ZHIKU_ACTS_META_KEY, JSON.stringify(nextMeta));
  } catch (_) {}
}
