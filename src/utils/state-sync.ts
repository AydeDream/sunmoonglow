export const VAULT_WORKBENCH_SYNC_PATH = "智库/workbench-state.json";

const SYNC_COLLECTIONS = [
  "yearPlans",
  "monthPlans",
  "weekPlans",
  "quadrantItems",
  "financeRecords",
  "tasks",
  "notes",
  "compassGoals",
  "reviews",
  "projects",
] as const;

const TOMBSTONE_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const TOMBSTONE_MAX = 500;

export function getItemTimestamp(item: any, fallback = 0): number {
  if (!item || typeof item !== "object") return fallback;
  const ts = Number(item.updatedAt ?? item.updated ?? item.ts ?? item.deletedAt ?? item.createdAt ?? item.created ?? 0);
  return Number.isFinite(ts) && ts > 0 ? ts : fallback;
}

function stableItemSignature(item: any): string {
  if (!item || typeof item !== "object") return "";
  const copy: Record<string, any> = {};
  for (const k of Object.keys(item).sort()) {
    if (k === "updatedAt" || k === "updated") continue;
    copy[k] = item[k];
  }
  try {
    return JSON.stringify(copy);
  } catch (_) {
    return "";
  }
}

/**
 * 对比上次快照与当前状态：凡是新增或内容发生实质变更的集合条目，自动补齐 updatedAt 时间戳。
 * 未发生变更的历史条目保持原样，避免无意义触发分片重写。
 * 彻底根治「无时间戳的待办/计划在跨端合并时被另一端旧缓存的整包 savedAt 覆盖」问题。
 */
export function stampChangedItemsUpdatedAt(prevState: any, nextState: any, now = Date.now()): void {
  if (!nextState || typeof nextState !== "object") return;
  const hasPrev = !!(prevState && typeof prevState === "object");

  for (const col of SYNC_COLLECTIONS) {
    const nextArr = nextState[col];
    if (!Array.isArray(nextArr) || nextArr.length === 0) continue;

    const prevById = new Map<string, string>();
    if (hasPrev && Array.isArray(prevState[col])) {
      for (const prevItem of prevState[col]) {
        if (prevItem && typeof prevItem === "object" && prevItem.id != null) {
          prevById.set(String(prevItem.id), stableItemSignature(prevItem));
        }
      }
    }

    for (const item of nextArr) {
      if (!item || typeof item !== "object" || item.id == null) continue;
      if (!hasPrev) continue;
      const id = String(item.id);
      const prevSig = prevById.get(id);
      const nextSig = stableItemSignature(item);
      if (prevSig === undefined || prevSig !== nextSig) {
        item.updatedAt = now;
        if (col === "notes") {
          item.updated = now;
          if (item.createdAt == null) item.createdAt = now;
        }
      }
    }
  }

  // 同步检测出勤多工作表簿变更，自动打上 updatedAt 时间戳
  const attSig = (s: any): string => {
    if (!s || typeof s !== "object") return "";
    const book = s.attendanceBook;
    if (book && Array.isArray(book.sheets)) {
      try {
        const stripped = {
          sheets: book.sheets.map((sh: any) => {
            if (!sh || typeof sh !== "object") return sh;
            const { editingHeaderId: _a, editingCellKey: _b, editingTitle: _c, searchQuery: _d, ...rest } = sh;
            return rest;
          }),
        };
        return JSON.stringify(stripped);
      } catch {
        return "";
      }
    }
    return "";
  };
  if (nextState.attendanceBook && typeof nextState.attendanceBook === "object") {
    const prevAtt = hasPrev ? attSig(prevState) : "";
    const nextAtt = attSig(nextState);
    if (!nextState.attendanceBook.updatedAt || (prevAtt && nextAtt && prevAtt !== nextAtt)) {
      nextState.attendanceBook.updatedAt = now;
    }
  }
}

/** 对比旧状态与新状态，自动为被硬删除的条目生成墓碑时间戳（防止跨端同步复活） */
export function updateDeletedTombstones(prevState: any, nextState: any, now = Date.now()): Record<string, number> {
  const prevMap: Record<string, number> = {
    ...(prevState?.deletedIds && typeof prevState.deletedIds === "object" ? prevState.deletedIds : {}),
    ...(nextState?.deletedIds && typeof nextState.deletedIds === "object" ? nextState.deletedIds : {}),
  };

  // 【骤减保护】当前状态的核心条目远少于上一份快照、且回收站没有增加时，
  // 判定为加载/同步中间态（残缺缓存），绝不生成新墓碑。
  // 否则一次残缺加载就会把另外几十条全部标记为「已删除」，并同步到三端，造成不可逆丢失。
  const coreCols = ["tasks", "notes", "yearPlans", "monthPlans", "weekPlans", "quadrantItems", "financeRecords", "projects", "compassGoals"];
  const lenOf = (o: any, k: string): number => (Array.isArray(o?.[k]) ? o[k].length : 0);
  const coreOf = (o: any): number => coreCols.reduce((n, k) => n + lenOf(o, k), 0);
  const prevCore = coreOf(prevState);
  const nextCore = coreOf(nextState);
  const prevTrashArr: any[] = Array.isArray(prevState?.trash) ? prevState.trash : [];
  const nextTrashArr: any[] = Array.isArray(nextState?.trash) ? nextState.trash : [];
  const prevTrash = prevTrashArr.length;
  const nextTrash = nextTrashArr.length;
  if (prevCore >= 5 && nextCore < prevCore * 0.3 && nextTrash <= prevTrash) {
    console.warn(`[SunMoonGlow] 跳过墓碑生成：核心 ${prevCore} → ${nextCore} 且回收站未增加，判定为残缺状态`);
    return prevMap;
  }

  // 【单列骤减保护】整列被腰斩（原本 ≥4 条、这次只剩一半以下）、且消失的条目并没有进回收站，
  // 说明这一列本次是「没读到 iCloud 账本 / 残缺加载」，绝不是用户手动删的。
  // 若照样生成墓碑，这一整列（灵感/创作就是这样）会在三端被永久判死。→ 这一列本轮不生成墓碑。
  const wipedCols = new Set<string>();
  {
    const trashedNowIds = new Set<string>(nextTrashArr.map((t: any) => String(t?.itemId ?? "")));
    for (const col of coreCols) {
      const a = lenOf(prevState, col);
      const b = lenOf(nextState, col);
      if (a < 4 || b >= a * 0.5) continue;
      const nextIds = new Set<string>(
        (Array.isArray(nextState?.[col]) ? nextState[col] : []).map((x: any) => String(x?.id ?? ""))
      );
      const prevIds: string[] = (Array.isArray(prevState?.[col]) ? prevState[col] : []).map((x: any) => String(x?.id ?? ""));
      const movedToTrash = prevIds.filter((id) => !nextIds.has(id) && trashedNowIds.has(id)).length;
      if (movedToTrash >= Math.max(1, Math.floor((a - b) * 0.5))) continue;
      wipedCols.add(col);
      console.warn(`[SunMoonGlow] 跳过墓碑生成：${col} 由 ${a} → ${b} 且未进回收站，判定为残缺状态`);
    }
  }

  const nextActiveOrTrashIds = new Set<string>();
  for (const col of SYNC_COLLECTIONS) {
    if (Array.isArray(nextState?.[col])) {
      for (const item of nextState[col]) {
        if (item?.id != null) {
          const id = String(item.id);
          nextActiveOrTrashIds.add(id);
          // 若条目重新被创建/还原，清除对应墓碑。
          // 注意：只认条目自身携带的显式时间戳——很多条目没有 updatedAt，
          // 若用当前时间兜底，会让墓碑在每次保存时都被清掉，导致已删数据无限复活。
          if (prevMap[id]) {
            const explicitTs = getItemTimestamp(item, 0);
            if (explicitTs && explicitTs >= prevMap[id]) delete prevMap[id];
          }
        }
      }
    }
  }
  if (Array.isArray(nextState?.trash)) {
    for (const t of nextState.trash) {
      if (t?.id != null) nextActiveOrTrashIds.add(String(t.id));
      // 回收站记录自身的 id 是 tr_xxx，与源条目 id 不同；必须把 itemId 也算进来，
      // 否则「移入回收站」会被误判成「彻底删除」，产生「回收站里有、状态里已判死」的矛盾。
      if (t?.itemId != null) nextActiveOrTrashIds.add(String(t.itemId));
    }
  }

  if (prevState && typeof prevState === "object") {
    for (const col of SYNC_COLLECTIONS) {
      if (wipedCols.has(col)) continue;
      if (!Array.isArray(prevState[col])) continue;
      for (const item of prevState[col]) {
        if (item?.id == null) continue;
        const id = String(item.id);
        if (!nextActiveOrTrashIds.has(id)) {
          prevMap[id] = Math.max(prevMap[id] || 0, now);
        }
      }
    }
  }

  // 裁剪过期或超量墓碑
  const cutoff = now - TOMBSTONE_TTL_MS;
  const entries = Object.entries(prevMap)
    .filter(([, ts]) => typeof ts === "number" && ts >= cutoff)
    .sort((a, b) => b[1] - a[1])
    .slice(0, TOMBSTONE_MAX);
  return Object.fromEntries(entries);
}

function mergeArrayById(
  newerArr: any[],
  olderArr: any[],
  newerSavedAt: number,
  olderSavedAt: number,
  deletedIds: Record<string, number>,
  trashedIds: Map<string, number>
): any[] {
  const byId = new Map<string, { item: any; ts: number; fromNewer: boolean }>();
  const noIdItems: any[] = [];

  for (const item of newerArr) {
    if (!item || typeof item !== "object") continue;
    if (item.id == null) {
      noIdItems.push(item);
      continue;
    }
    const id = String(item.id);
    const ts = getItemTimestamp(item, newerSavedAt);
    byId.set(id, { item, ts, fromNewer: true });
  }

  for (const item of olderArr) {
    if (!item || typeof item !== "object") continue;
    if (item.id == null) continue;
    const id = String(item.id);
    const ts = getItemTimestamp(item, olderSavedAt);

    // 已被硬删除或已移入回收站且没有更晚的还原时间，不再从旧端复活
    const delTs = deletedIds[id] || 0;
    if (delTs > ts) continue;
    const trashTs = trashedIds.get(id) || 0;
    if (trashTs > ts) continue;

    const existing = byId.get(id);
    if (!existing) {
      // 如果旧端条目确实在 newer 上次同步之后才改过，或者双方都有独立新增，则保留；
      // 若 olderSavedAt <= newerSavedAt 且该条目时间戳明显早于 newerSavedAt 且未在 deletedIds，
      // 仍需保留（例如双端离线各自新增）——硬删除已由 deletedIds 拦截。
      byId.set(id, { item, ts, fromNewer: false });
    } else if (ts > existing.ts) {
      byId.set(id, { item, ts, fromNewer: false });
    }
  }

  return [...Array.from(byId.values()).map((v) => v.item), ...noIdItems];
}

function mergeTrash(newerTrash: any[], olderTrash: any[], deletedIds: Record<string, number>): any[] {
  // 同一源条目只保留最新一条：以前按回收站记录 id 去重，而每次移入回收站都会生成新的 tr_xxx，
  // 于是「删了又加、加了又删」会堆出成百上千条重复记录（403 条里只有 109 个不同条目）。
  const byKey = new Map<string, any>();
  for (const item of [...newerTrash, ...olderTrash]) {
    if (!item || typeof item !== "object") continue;
    const itemId = item.itemId != null ? String(item.itemId) : "";
    const itemTs = Number(item.deletedAt ?? item.ts ?? 0);
    // 已彻底删除（墓碑比回收站记录更晚）→ 任何一端都不再复活
    if (itemId && (deletedIds[itemId] || 0) > itemTs) continue;
    const key = `${item.collection || item.kind || ""}|${itemId || String(item.id ?? "")}`;
    const prev = byKey.get(key);
    if (!prev || itemTs > Number(prev.deletedAt ?? prev.ts ?? 0)) {
      byKey.set(key, item);
    }
  }
  return Array.from(byKey.values());
}

function mergeNumericRecord(a: any, b: any): Record<string, number> | undefined {
  if (!a && !b) return undefined;
  const out: Record<string, number> = {};
  for (const src of [a, b]) {
    if (!src || typeof src !== "object") continue;
    for (const [k, v] of Object.entries(src)) {
      const n = Number(v);
      if (Number.isFinite(n)) {
        out[k] = Math.max(out[k] ?? 0, n);
      }
    }
  }
  return out;
}

/** 心流足迹里需要跨端合并的计数器字段（不做合并就会被"最后保存的一端"整体覆盖） */
const FOCUS_COUNTER_KEYS = ["maxFlowDays", "maxFlowFocus", "maxFlowTier", "todayStars", "dragonDailyBalls"] as const;

/**
 * 允许跨端共享的字段白名单。
 * 不在此列的一律视为「本机偏好」——外观、专注皮肤、视觉伴侣开关、视图状态、筛选与选中项等，
 * 各端自行保留，避免电脑把平板的天幕横幅关掉、或平板把电脑的龙珠形态换成赛亚人。
 */
const SYNCED_KEYS = new Set<string>([
  ...SYNC_COLLECTIONS,
  "trash",
  "deletedIds",
  "savedAt",
  "schemaVersion",
  "preferenceDefaultsVersion",
  "focusStats",
  "focusModeStats",
  "focusSessions",
  "focusHistory",
  "maxFlowDays",
  "maxFlowFocus",
  "maxFlowTier",
  "todayStars",
  "dragonStars",
  "dragonDailyBalls",
  "flowResetAt",
  "focusGoal",
  "noteVisibility",
  "attendanceBook",
  "attendanceSheet",
  "financeMonthlyBudget",
  "financeAccountInit",
]);

/** 按形态（龙珠/赛亚人）分别合并每日专注轮次，同一天两端取较大值 */
function mergeModeStats(a: any, b: any): Record<string, Record<string, number>> {
  const out: Record<string, Record<string, number>> = {};
  const modes = new Set([...Object.keys(a || {}), ...Object.keys(b || {})]);
  for (const mode of modes) {
    const merged = mergeNumericRecord(a?.[mode], b?.[mode]);
    if (merged) out[mode] = merged;
  }
  return out;
}

/** 合并专注流水记录：优先按 id 去重，无 id 时按日期+起始时间+轮次去重 */
function mergeFocusSessions(a: any[], b: any[]): any[] {
  const seen = new Set<string>();
  const out: any[] = [];
  for (const item of [...a, ...b]) {
    if (!item || typeof item !== "object") continue;
    const key = item.id != null
      ? `id:${item.id}`
      : `k:${item.date ?? item.day ?? ""}|${item.startedAt ?? item.ts ?? item.at ?? ""}|${item.rounds ?? item.count ?? item.minutes ?? ""}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  const stamp = (s: any) => Number(s?.startedAt ?? s?.endedAt ?? s?.ts ?? s?.at ?? 0) || 0;
  return out.sort((x, y) => stamp(x) - stamp(y));
}

/**
 * 清理“待办镜像”的孤儿周计划。
 * 在「本周安排」里看到的待办行，其实是周计划里由待办镜像生成的一条记录（source=task + linkedTaskId）。
 * 待办被删除后，若另一端的旧记录在合并时把它带回来，就会出现“待办没了、日程还在”的残留。
 */
function dropOrphanTaskMirrors(state: any): void {
  if (!state || !Array.isArray(state.weekPlans)) return;
  const tasks = Array.isArray(state.tasks) ? state.tasks : [];
  const alive = new Set<string>(tasks.map((t: any) => String(t?.id ?? "")));
  state.weekPlans = state.weekPlans.filter((w: any) => {
    if (!w || typeof w !== "object") return false;
    const linked = w.linkedTaskId == null ? "" : String(w.linkedTaskId);
    if (!linked) return true;
    if (alive.has(linked)) return true;
    // 仅清理由待办镜像产生的行；用户手写的周计划即便带关联字段也保留
    return w.source !== "task";
  });
}

/**
 * 合并两份工作台状态（用于 iCloud / Obsidian Sync 跨端同步）：
 * - 以 savedAt 较新的一方作为 UI 配置与基础骨架；
 * - 集合条目按 id + updatedAt 合并，配合 deletedIds 墓碑与 trash 记录防止已删数据复活；
 * - 专注足迹与心流等级计数器逐项取最大值，避免被某一端的空数据清零。
 */
export function mergeWorkbenchStates(localState: any, remoteState: any): any {
  const validA = localState && typeof localState === "object" && (Array.isArray(localState.tasks) || Array.isArray(localState.notes));
  const validB = remoteState && typeof remoteState === "object" && (Array.isArray(remoteState.tasks) || Array.isArray(remoteState.notes));
  if (!validA && !validB) return null;
  if (!validA) return remoteState;
  if (!validB) return localState;

  const localSavedAt = Number(localState.savedAt) || 0;
  const remoteSavedAt = Number(remoteState.savedAt) || 0;
  const newer = remoteSavedAt > localSavedAt ? remoteState : localState;
  const older = remoteSavedAt > localSavedAt ? localState : remoteState;
  const newerSavedAt = Math.max(localSavedAt, remoteSavedAt);
  const olderSavedAt = Math.min(localSavedAt, remoteSavedAt);

  // 合并删除墓碑
  const now = Date.now();
  const cutoff = now - TOMBSTONE_TTL_MS;
  const mergedDeletedIds: Record<string, number> = {};
  for (const src of [older.deletedIds, newer.deletedIds]) {
    if (!src || typeof src !== "object") continue;
    for (const [id, ts] of Object.entries(src)) {
      const n = Number(ts);
      if (Number.isFinite(n) && n >= cutoff) {
        mergedDeletedIds[id] = Math.max(mergedDeletedIds[id] || 0, n);
      }
    }
  }

  // 【整列被吞保护】某一端的这一列整列为空、另一端还有 ≥3 条，且回收站没有增加
  // （真删除一定先进回收站，trash 会变多），判定为「残缺状态把整列判死」而不是用户真删：
  // 忽略这一列的墓碑，保留另一端的全部内容。灵感/创作曾因此在三端整列消失。
  {
    const newerTrashCount = Array.isArray(newer.trash) ? newer.trash.length : 0;
    const olderTrashCount = Array.isArray(older.trash) ? older.trash.length : 0;
    for (const col of SYNC_COLLECTIONS) {
      const nArr = Array.isArray(newer[col]) ? newer[col] : [];
      const oArr = Array.isArray(older[col]) ? older[col] : [];
      if (nArr.length !== 0 || oArr.length < 3) continue;
      if (newerTrashCount > olderTrashCount) continue;
      let cleared = 0;
      for (const item of oArr) {
        if (item?.id == null) continue;
        const id = String(item.id);
        if (mergedDeletedIds[id]) {
          delete mergedDeletedIds[id];
          cleared++;
        }
      }
      if (cleared > 0) {
        console.warn(`[SunMoonGlow] 整列被吞保护：${col} 一端清空、另一端仍有 ${oArr.length} 条且回收站未增加，已撤销 ${cleared} 条墓碑`);
      }
    }
  }

  const mergedTrash = mergeTrash(
    Array.isArray(newer.trash) ? newer.trash : [],
    Array.isArray(older.trash) ? older.trash : [],
    mergedDeletedIds
  );

  // 【正文/回收站矛盾自愈】
  // 某条目既在活跃集合里、其 updated 又晚于回收站记录的 deletedAt，说明它其实已被恢复
  // （从回收站还原，或旧端尚未同步到删除动作）。若仍按回收站把它过滤掉，就会出现
  // 「账本里明明有 6 篇笔记、界面却是空的」这种反复丢数据的现象。
  const liveUpdatedAt = new Map<string, number>();
  for (const col of SYNC_COLLECTIONS) {
    for (const arr of [newer[col], older[col]]) {
      if (!Array.isArray(arr)) continue;
      for (const item of arr) {
        if (item?.id == null) continue;
        const id = String(item.id);
        const ts = Number(item.updated ?? item.updatedAt ?? item.createdAt ?? 0) || 0;
        if (ts > (liveUpdatedAt.get(id) || 0)) liveUpdatedAt.set(id, ts);
      }
    }
  }

  const trashedIds = new Map<string, number>();
  const keptTrash: any[] = [];
  for (const t of mergedTrash) {
    // 必须按源条目 id（itemId）记账：trash 记录自身的 id 是 tr_xxx，
    // 用它比对集合条目 id 永远对不上，回收站里的内容会被旧端“复活”。
    const srcId = t?.itemId != null ? String(t.itemId) : t?.id != null ? String(t.id) : "";
    if (!srcId) {
      keptTrash.push(t);
      continue;
    }
    const delAt = Number(t.deletedAt ?? t.ts ?? 0) || 0;
    // 正文里还在、且比删除时间更新 → 视为已恢复，既不拦内容，也不留在回收站
    if ((liveUpdatedAt.get(srcId) || 0) > delAt) continue;
    trashedIds.set(srcId, delAt);
    keptTrash.push(t);
  }

  const merged: any = {
    ...newer,
    savedAt: newerSavedAt,
    deletedIds: mergedDeletedIds,
    trash: keptTrash,
  };

  for (const col of SYNC_COLLECTIONS) {
    const nArr = Array.isArray(newer[col]) ? newer[col] : [];
    const oArr = Array.isArray(older[col]) ? older[col] : [];
    merged[col] = mergeArrayById(nArr, oArr, newerSavedAt, olderSavedAt, mergedDeletedIds, trashedIds);
  }

  if (newer.focusHistory || older.focusHistory) {
    merged.focusHistory = mergeNumericRecord(older.focusHistory, newer.focusHistory);
  }
  if (typeof newer.dragonStars === "number" || typeof older.dragonStars === "number") {
    merged.dragonStars = Math.max(Number(newer.dragonStars) || 0, Number(older.dragonStars) || 0);
  }

  // 心流足迹（今日专注 / 连续打卡 / 累计专注 / 等级）：
  // 这些是计数器而不是集合，若只沿用 savedAt 较新的一方，另一端保存一次空状态就会把成绩清零。
  // 正常情况下逐项取最大值；但若两端 flowResetAt 不同，说明较晚的一端主动重置过，应以它为准。
  const newerResetAt = Number(newer.flowResetAt) || 0;
  const olderResetAt = Number(older.flowResetAt) || 0;
  const resetSide =
    newerResetAt !== olderResetAt && Math.max(newerResetAt, olderResetAt) > 0
      ? (newerResetAt > olderResetAt ? newer : older)
      : null;

  if (resetSide) {
    merged.focusStats = { ...(resetSide.focusStats || {}) };
    merged.focusModeStats = mergeModeStats(resetSide.focusModeStats, null);
    merged.focusSessions = [...(resetSide.focusSessions || [])];
    for (const key of FOCUS_COUNTER_KEYS) merged[key] = Number(resetSide[key]) || 0;
    merged.flowResetAt = resetSide.flowResetAt;
  } else {
    merged.focusStats = mergeNumericRecord(older.focusStats, newer.focusStats) || {};
    merged.focusModeStats = mergeModeStats(older.focusModeStats, newer.focusModeStats);
    merged.focusSessions = mergeFocusSessions(newer.focusSessions || [], older.focusSessions || []);
    for (const key of FOCUS_COUNTER_KEYS) {
      merged[key] = Math.max(Number(newer[key]) || 0, Number(older[key]) || 0);
    }
    merged.flowResetAt = Math.max(newerResetAt, olderResetAt);
  }

  // 灵感隐藏状态：任一端设为隐藏即同步为隐藏（取并集，隐私优先）
  if (newer.noteVisibility || older.noteVisibility) {
    merged.noteVisibility = { ...(older.noteVisibility || {}), ...(newer.noteVisibility || {}) };
  }

  // 出勤统计多工作表簿：避免另一端默认示例表覆盖真实数据，按真实数据优先 + attendanceBook.updatedAt 最新合并
  const isSampleSheet = (sh: any): boolean => {
    if (!sh || typeof sh !== "object") return true;
    if (String(sh.id || "") === "demo_att_sheet_sample") return true;
    const rows = Array.isArray(sh.rows) ? sh.rows : [];
    if (rows.length === 0) return true;
    return rows.length === 3 && rows.every((r: any) => String(r?.cells?.c_name || "").startsWith("示例成员"));
  };
  const isDefaultAttendanceSample = (s: any): boolean => {
    const book = s?.attendanceBook;
    const sheets = Array.isArray(book?.sheets) ? book.sheets : (s?.attendanceSheet ? [s.attendanceSheet] : []);
    if (sheets.length === 0) return true;
    return sheets.every(isSampleSheet);
  };
  const countAttendanceFilledCells = (s: any): number => {
    const book = s?.attendanceBook;
    const sheets = Array.isArray(book?.sheets) ? book.sheets : (s?.attendanceSheet ? [s.attendanceSheet] : []);
    let filled = 0;
    for (const sh of sheets) {
      if (!sh || isSampleSheet(sh)) continue;
      for (const r of Array.isArray(sh.rows) ? sh.rows : []) {
        if (!r?.cells || typeof r.cells !== "object") continue;
        for (const v of Object.values(r.cells)) {
          if (String(v ?? "").trim()) filled++;
        }
      }
    }
    return filled;
  };
  const newerAttOwnTs = Number(newer?.attendanceBook?.updatedAt || 0) || 0;
  const olderAttOwnTs = Number(older?.attendanceBook?.updatedAt || 0) || 0;
  // 只要任一端有独立的 attendanceBook.updatedAt，就严格按它比较，不退回整库 savedAt，
  // 防止另一端仅勾选待办/改笔记导致 savedAt 变新从而用旧出勤表覆盖新出勤表。
  const useOwnAttTs = newerAttOwnTs > 0 || olderAttOwnTs > 0;
  const attTsOf = (s: any, ownTs: number): number => (useOwnAttTs ? ownTs : Number(s?.savedAt ?? 0) || 0);
  const newerHasAtt = Boolean(newer.attendanceBook || newer.attendanceSheet);
  const olderHasAtt = Boolean(older.attendanceBook || older.attendanceSheet);
  if (newerHasAtt || olderHasAtt) {
    const newerSample = !newerHasAtt || isDefaultAttendanceSample(newer);
    const olderSample = !olderHasAtt || isDefaultAttendanceSample(older);
    let pick = newer;
    if (newerSample && !olderSample) {
      pick = older;
    } else if (!newerSample && olderSample) {
      pick = newer;
    } else {
      const nTs = attTsOf(newer, newerAttOwnTs);
      const oTs = attTsOf(older, olderAttOwnTs);
      if (oTs > nTs) {
        pick = older;
      } else if (oTs === nTs && countAttendanceFilledCells(older) > countAttendanceFilledCells(newer)) {
        pick = older;
      }
    }
    if (pick.attendanceBook) merged.attendanceBook = pick.attendanceBook;
    if (pick.attendanceSheet) merged.attendanceSheet = pick.attendanceSheet;
  }

  // 合并财务预算与账户期初余额（非零预算不轻易被另一端默认 0 覆盖，账户期初余额按 key 合并以 newer 为准）
  const newerBudget = Number(newer.financeMonthlyBudget);
  const olderBudget = Number(older.financeMonthlyBudget);
  if (Number.isFinite(newerBudget) && newerBudget > 0) {
    merged.financeMonthlyBudget = newerBudget;
  } else if (Number.isFinite(olderBudget) && olderBudget > 0) {
    merged.financeMonthlyBudget = olderBudget;
  }
  const olderAccInit = older.financeAccountInit && typeof older.financeAccountInit === "object" && !Array.isArray(older.financeAccountInit) ? older.financeAccountInit : null;
  const newerAccInit = newer.financeAccountInit && typeof newer.financeAccountInit === "object" && !Array.isArray(newer.financeAccountInit) ? newer.financeAccountInit : null;
  if (olderAccInit || newerAccInit) {
    merged.financeAccountInit = { ...(olderAccInit || {}), ...(newerAccInit || {}) };
  }

  // 本机偏好回填：外观、皮肤、视觉伴侣、视图状态等不参与跨端同步，一律以本机存档为准。
  // 第一个参数在所有调用处都是「本机」那一份（本地缓存 / 本机插件备份）。
  if (localState && typeof localState === "object") {
    for (const key of Object.keys(localState)) {
      if (SYNCED_KEYS.has(key)) continue;
      merged[key] = localState[key];
    }
  }

  // 最后清掉失去待办的镜像日程，避免"待办删了、本周安排还在"
  dropOrphanTaskMirrors(merged);

  return merged;
}

export const VAULT_WORKBENCH_SYNC_DIR = "智库";

/**
 * 判断是否为本插件的账本文件。
 * iCloud 在两台设备同时写入时会生成 “workbench-state 2.json”“workbench-state 3.json” 这类副本，
 * 只认固定文件名会把副本里的改动静默丢掉，所以这里把同前缀的 json 一律视为账本。
 */
export function isWorkbenchSyncFileName(path: string): boolean {
  const base = String(path || "").split("/").pop() || "";
  return /^workbench-state.*\.json$/i.test(base);
}

/**
 * 读取目录内全部账本文件（含撞车副本）并合并成一份。
 * 合并顺序按文件名排序，最终以 savedAt 较新的一方为骨架、条目按 id + 时间戳逐条合并，
 * 因此重复执行结果稳定，不会因为副本残留而反复复活已删除条目。
 */
export async function readAllVaultSyncStates(adapter: any, dir: string = VAULT_WORKBENCH_SYNC_DIR): Promise<any | null> {
  try {
    if (!adapter || typeof adapter.exists !== "function") return null;
    if (!(await adapter.exists(dir))) return null;
    const listing = await adapter.list(dir);
    const files: string[] = Array.isArray(listing?.files) ? listing.files : [];
    const candidates = files.filter((p) => isWorkbenchSyncFileName(p)).sort();
    if (candidates.length === 0) return null;

    let merged: any = null;
    for (const filePath of candidates) {
      try {
        const raw = await adapter.read(filePath);
        if (!raw || !raw.trim().startsWith("{")) continue;
        const parsed = JSON.parse(raw);
        merged = merged ? mergeWorkbenchStates(merged, parsed) : parsed;
      } catch (_) {}
    }
    return merged;
  } catch (_) {
    return null;
  }
}

/**
 * 清理 iCloud 撞车副本（workbench-state 2.json / workbench-state.json 2.json …）。
 * 这些副本已经被合并进主账本，留着只会让「已清空的回收站 / 已删除的条目」在下次合并时
 * 被旧账再次捞回来（现场一次攒到了 8 个副本、403 条回收站记录就是这么来的）。
 */
export async function pruneWorkbenchSyncCopies(
  adapter: any,
  dir: string = VAULT_WORKBENCH_SYNC_DIR
): Promise<number> {
  try {
    if (!adapter || typeof adapter.exists !== "function" || typeof adapter.list !== "function") return 0;
    if (!(await adapter.exists(dir))) return 0;
    const listing = await adapter.list(dir);
    const files: string[] = Array.isArray(listing?.files) ? listing.files : [];
    let removed = 0;
    for (const p of files) {
      if (!isWorkbenchSyncFileName(p)) continue;
      if (String(p).split("/").pop() === "workbench-state.json") continue;
      try {
        await adapter.remove(p);
        removed++;
      } catch (_) {}
    }
    if (removed > 0) console.log(`[SunMoonGlow] 已清理 ${removed} 个账本撞车副本`);
    return removed;
  } catch (_) {
    return 0;
  }
}
