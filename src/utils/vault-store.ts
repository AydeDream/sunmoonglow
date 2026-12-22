export const DEFAULT_DATA_FOLDER = "SunMoonData";
export const VAULT_STORE_SCHEMA_VERSION = 1;
export const LEGACY_VAULT_SYNC_DIR = "智库";

export type NormalizePathFn = (path: string) => string;

export interface VaultStoreDeps {
  mergeStates: (localState: any, remoteState: any) => any;
  readLegacyVaultSync?: (adapter: any, dir?: string) => Promise<any | null>;
}

export interface VaultAdapterLike {
  exists(path: string): Promise<boolean>;
  read(path: string): Promise<string>;
  write(path: string, data: string): Promise<void>;
  mkdir(path: string): Promise<void>;
  list(path: string): Promise<{ files: string[]; folders: string[] }>;
  remove(path: string): Promise<void>;
  stat?(path: string): Promise<{ mtime?: number; size?: number } | null>;
}

/** 纯 JS 路径规范化兜底（与 Obsidian normalizePath 行为对齐，便于 Node 单测运行） */
export function fallbackNormalizePath(rawPath: string): string {
  const cleaned = String(rawPath || "")
    .replace(/\\/g, "/")
    .replace(/\/+/g, "/")
    .replace(/^\/+/, "")
    .replace(/\/+$/, "");
  return cleaned;
}

export function normalizeVaultPath(rawPath: string, normalizeFn?: NormalizePathFn): string {
  const input = String(rawPath || "").replace(/\\/g, "/");
  if (typeof normalizeFn === "function") {
    const out = normalizeFn(input);
    return out === "/" ? "" : out.replace(/^\/+/, "").replace(/\/+$/, "");
  }
  return fallbackNormalizePath(input);
}

/** 规范化用户配置的同步根目录，防止空路径或 .. 越界 */
export function normalizeDataFolder(folder?: string, normalizeFn?: NormalizePathFn): string {
  const raw = String(folder || "").trim().replace(/\\/g, "/");
  const safeSegments = raw
    .split("/")
    .map((s) => s.trim())
    .filter((s) => s && s !== "." && s !== "..");
  if (safeSegments.length === 0) return DEFAULT_DATA_FOLDER;
  return normalizeVaultPath(safeSegments.join("/"), normalizeFn) || DEFAULT_DATA_FOLDER;
}

export function joinVaultPath(normalizeFn: NormalizePathFn | undefined, ...parts: string[]): string {
  const joined = parts
    .map((p) => String(p || "").trim())
    .filter(Boolean)
    .join("/");
  return normalizeVaultPath(joined, normalizeFn);
}

/** 快速确定性内容指纹（FNV-1a 32-bit + 长度），用于脏检测与防自写回环 */
export function hashContent(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return `${(h >>> 0).toString(36)}:${text.length}`;
}

/** 将任意 noteId 映射为跨平台安全文件名段（仅限 [a-zA-Z0-9_-]） */
export function sanitizeFileId(id: string): string {
  const raw = String(id || "").trim();
  if (!raw) return "item_unknown";
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 80);
  if (cleaned === raw && cleaned.length > 0) return cleaned;
  const suffix = hashContent(raw).split(":")[0];
  return `${cleaned || "item"}_${suffix}`;
}

/** 逐级创建目录，兼容 iOS / Android 上 adapter.mkdir 不支持递归建多级目录的情况 */
export async function ensureVaultFolder(
  adapter: VaultAdapterLike,
  dirPath: string,
  normalizeFn?: NormalizePathFn
): Promise<void> {
  const norm = normalizeVaultPath(dirPath, normalizeFn);
  if (!norm) return;
  const segments = norm.split("/").filter(Boolean);
  let cur = "";
  for (const seg of segments) {
    cur = cur ? `${cur}/${seg}` : seg;
    const p = normalizeVaultPath(cur, normalizeFn);
    if (!(await adapter.exists(p))) {
      try {
        await adapter.mkdir(p);
      } catch (e) {
        // 并发创建时若已存在则忽略
        if (!(await adapter.exists(p))) throw e;
      }
    }
  }
}

function parseYearFromDateLike(val: any): string | null {
  if (typeof val === "number" && Number.isFinite(val) && val > 100000000000) {
    const d = new Date(val);
    if (!Number.isNaN(d.getTime())) return String(d.getFullYear());
  }
  const s = String(val || "").trim();
  const m = s.match(/^(\d{4})/);
  if (m) {
    const y = Number(m[1]);
    if (y >= 1970 && y <= 2100) return m[1];
  }
  return null;
}

function parseMonthFromDateLike(val: any): string | null {
  if (typeof val === "number" && Number.isFinite(val) && val > 100000000000) {
    const d = new Date(val);
    if (!Number.isNaN(d.getTime())) {
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    }
  }
  const s = String(val || "").trim();
  const m = s.match(/^(\d{4})[-/](\d{1,2})/);
  if (m) {
    const y = Number(m[1]);
    const mo = Number(m[2]);
    if (y >= 1970 && y <= 2100 && mo >= 1 && mo <= 12) {
      return `${m[1]}-${String(mo).padStart(2, "0")}`;
    }
  }
  return null;
}

export function isManuscriptNote(note: any): boolean {
  if (!note || typeof note !== "object") return false;
  return note.category === "创作" || note.tag === "创作";
}

/**
 * 为灵感/随手记确定不可变的归属月份分片键（严格按 createdAt，避免改日期/编辑时跨文件漂移）。
 * 若历史旧数据缺少 createdAt，则一次性以 created / updated 兜底并回填 createdAt。
 */
export function getNoteMonthShardKey(note: any): string {
  if (!note || typeof note !== "object") return "legacy";
  const createdTs = Number(note.createdAt ?? note.created ?? 0);
  if (Number.isFinite(createdTs) && createdTs > 0) {
    return parseMonthFromDateLike(createdTs) || "legacy";
  }
  const fallbackTs = Number(note.updated ?? note.updatedAt ?? 0);
  if (Number.isFinite(fallbackTs) && fallbackTs > 0) {
    return parseMonthFromDateLike(fallbackTs) || "legacy";
  }
  return "legacy";
}

/** 确保每条 note 都有不可变的 createdAt（仅在缺失时补齐，不改已有值） */
export function ensureImmutableNoteCreatedAt(notes: any[]): void {
  if (!Array.isArray(notes)) return;
  for (const n of notes) {
    if (!n || typeof n !== "object") continue;
    const existing = Number(n.createdAt ?? n.created ?? 0);
    if (Number.isFinite(existing) && existing > 0) {
      if (n.createdAt == null) n.createdAt = existing;
      continue;
    }
    const fallback = Number(n.updated ?? n.updatedAt ?? Date.now());
    n.createdAt = Number.isFinite(fallback) && fallback > 0 ? fallback : Date.now();
  }
}

function getMonthPlanYearKey(plan: any): string {
  return (
    parseYearFromDateLike(plan?.month) ||
    parseYearFromDateLike(plan?.due) ||
    parseYearFromDateLike(plan?.createdAt) ||
    parseYearFromDateLike(plan?.updatedAt) ||
    "legacy"
  );
}

/** weekPlans 统一按年分片（如 plans/weeks-2026.json），避免过细拆分与跨月漂移 */
function getWeekPlanYearKey(plan: any): string {
  return (
    parseYearFromDateLike(plan?.weekStart) ||
    parseYearFromDateLike(plan?.due) ||
    parseYearFromDateLike(plan?.month) ||
    parseYearFromDateLike(plan?.createdAt) ||
    parseYearFromDateLike(plan?.updatedAt) ||
    "legacy"
  );
}

function getReviewYearKey(review: any): string {
  return (
    parseYearFromDateLike(review?.date) ||
    parseYearFromDateLike(review?.period) ||
    parseYearFromDateLike(review?.createdAt) ||
    parseYearFromDateLike(review?.updatedAt) ||
    "legacy"
  );
}

function getFocusSessionMonthKey(session: any): string {
  return (
    parseMonthFromDateLike(session?.date) ||
    parseMonthFromDateLike(session?.day) ||
    parseMonthFromDateLike(session?.startedAt) ||
    parseMonthFromDateLike(session?.ts) ||
    parseMonthFromDateLike(session?.at) ||
    "legacy"
  );
}

function sortRecordKeys<T>(obj: Record<string, T> | undefined | null): Record<string, T> {
  if (!obj || typeof obj !== "object") return {};
  const out: Record<string, T> = {};
  for (const k of Object.keys(obj).sort()) {
    out[k] = obj[k];
  }
  return out;
}

export interface ShardSplitResult {
  /** 规范化文件路径 -> JSON 字符串 */
  shards: Map<string, string>;
  /** 本次应存在的手稿文件路径集合 */
  manuscriptPaths: Set<string>;
}

/**
 * 将工作台状态拆分为按模块/年份/月份/单篇手稿组织的纯业务分片（不包含任何本机 UI 偏好）。
 * 注意：各业务分片内不写入全局 savedAt，确保修改某模块时其它未变更分片字节级完全一致，零冗余写盘。
 */
export function splitStateToShards(
  state: any,
  dataFolder: string,
  normalizeFn?: NormalizePathFn
): ShardSplitResult {
  const root = normalizeDataFolder(dataFolder, normalizeFn);
  const p = (...parts: string[]) => joinVaultPath(normalizeFn, root, ...parts);
  const shards = new Map<string, string>();
  const manuscriptPaths = new Set<string>();

  const st = state && typeof state === "object" ? state : {};
  const tasks = Array.isArray(st.tasks) ? st.tasks : [];
  const projects = Array.isArray(st.projects) ? st.projects : [];
  const yearPlans = Array.isArray(st.yearPlans) ? st.yearPlans : [];
  const compassGoals = Array.isArray(st.compassGoals) ? st.compassGoals : [];
  const monthPlans = Array.isArray(st.monthPlans) ? st.monthPlans : [];
  const weekPlans = Array.isArray(st.weekPlans) ? st.weekPlans : [];
  const reviews = Array.isArray(st.reviews) ? st.reviews : [];
  const notes = Array.isArray(st.notes) ? st.notes : [];
  const quadrantItems = Array.isArray(st.quadrantItems) ? st.quadrantItems : [];
  const financeRecords = Array.isArray(st.financeRecords) ? st.financeRecords : [];
  const financeMonthlyBudget = Number.isFinite(Number(st.financeMonthlyBudget)) ? Math.max(0, Number(st.financeMonthlyBudget)) : 0;
  const financeAccountInit = sortRecordKeys<number>(st.financeAccountInit);
  const trash = Array.isArray(st.trash) ? st.trash : [];
  const deletedIds = sortRecordKeys<number>(st.deletedIds);

  ensureImmutableNoteCreatedAt(notes);

  // 1. 待办与项目
  shards.set(p("tasks.json"), JSON.stringify({ version: VAULT_STORE_SCHEMA_VERSION, items: tasks }, null, 2));
  shards.set(p("projects.json"), JSON.stringify({ version: VAULT_STORE_SCHEMA_VERSION, items: projects }, null, 2));

  // 2. 计划体系：年计划+罗盘目标、按年分片的月计划、按年分片的周日程、按年分片的复盘
  shards.set(
    p("plans", "years.json"),
    JSON.stringify({ version: VAULT_STORE_SCHEMA_VERSION, yearPlans, compassGoals }, null, 2)
  );

  const monthsByYear = new Map<string, any[]>();
  for (const item of monthPlans) {
    const yk = getMonthPlanYearKey(item);
    const arr = monthsByYear.get(yk) || [];
    arr.push(item);
    monthsByYear.set(yk, arr);
  }
  for (const [yk, items] of monthsByYear.entries()) {
    shards.set(
      p("plans", `months-${yk}.json`),
      JSON.stringify({ version: VAULT_STORE_SCHEMA_VERSION, year: yk, items }, null, 2)
    );
  }

  const weeksByYear = new Map<string, any[]>();
  for (const item of weekPlans) {
    const yk = getWeekPlanYearKey(item);
    const arr = weeksByYear.get(yk) || [];
    arr.push(item);
    weeksByYear.set(yk, arr);
  }
  for (const [yk, items] of weeksByYear.entries()) {
    shards.set(
      p("plans", `weeks-${yk}.json`),
      JSON.stringify({ version: VAULT_STORE_SCHEMA_VERSION, year: yk, items }, null, 2)
    );
  }

  const reviewsByYear = new Map<string, any[]>();
  for (const item of reviews) {
    const yk = getReviewYearKey(item);
    const arr = reviewsByYear.get(yk) || [];
    arr.push(item);
    reviewsByYear.set(yk, arr);
  }
  for (const [yk, items] of reviewsByYear.entries()) {
    shards.set(
      p("plans", `reviews-${yk}.json`),
      JSON.stringify({ version: VAULT_STORE_SCHEMA_VERSION, year: yk, items }, null, 2)
    );
  }

  // 3. 灵感/随手记（按不可变 createdAt 分月）与创作手稿（单篇独立 .json）
  const notesByMonth = new Map<string, any[]>();
  for (const note of notes) {
    if (!note || typeof note !== "object") continue;
    if (isManuscriptNote(note) && note.id != null) {
      const mPath = p("notes", "manuscripts", `${sanitizeFileId(String(note.id))}.json`);
      manuscriptPaths.add(mPath);
      shards.set(mPath, JSON.stringify({ version: VAULT_STORE_SCHEMA_VERSION, note }, null, 2));
    } else {
      const mk = getNoteMonthShardKey(note);
      const arr = notesByMonth.get(mk) || [];
      arr.push(note);
      notesByMonth.set(mk, arr);
    }
  }
  for (const [mk, items] of notesByMonth.entries()) {
    shards.set(
      p("notes", `${mk}.json`),
      JSON.stringify({ version: VAULT_STORE_SCHEMA_VERSION, month: mk, items }, null, 2)
    );
  }

  // 4. 专注与心流统计（汇总计数器 + 按月流水/日统计）
  const focusSummary = {
    version: VAULT_STORE_SCHEMA_VERSION,
    maxFlowDays: Number(st.maxFlowDays) || 0,
    maxFlowFocus: Number(st.maxFlowFocus) || 0,
    maxFlowTier: Number(st.maxFlowTier) || 0,
    todayStars: Number(st.todayStars) || 0,
    dragonStars: st.dragonStars ?? 4,
    dragonDailyBalls: Number(st.dragonDailyBalls) || 0,
    flowResetAt: Number(st.flowResetAt) || 0,
    focusGoal: st.focusGoal ?? undefined,
    focusHistory: sortRecordKeys<number>(st.focusHistory),
  };
  shards.set(p("focus", "summary.json"), JSON.stringify(focusSummary, null, 2));

  const focusMonths = new Map<
    string,
    { focusSessions: any[]; focusStats: Record<string, number>; dragonball: Record<string, number>; saiyan: Record<string, number> }
  >();
  const ensureFocusMonth = (mk: string) => {
    let bucket = focusMonths.get(mk);
    if (!bucket) {
      bucket = { focusSessions: [], focusStats: {}, dragonball: {}, saiyan: {} };
      focusMonths.set(mk, bucket);
    }
    return bucket;
  };
  if (Array.isArray(st.focusSessions)) {
    for (const s of st.focusSessions) {
      const mk = getFocusSessionMonthKey(s);
      ensureFocusMonth(mk).focusSessions.push(s);
    }
  }
  if (st.focusStats && typeof st.focusStats === "object") {
    for (const [dayKey, val] of Object.entries(st.focusStats)) {
      const n = Number(val);
      if (!Number.isFinite(n)) continue;
      const mk = parseMonthFromDateLike(dayKey) || "legacy";
      ensureFocusMonth(mk).focusStats[dayKey] = n;
    }
  }
  for (const mode of ["dragonball", "saiyan"] as const) {
    const modeMap = st.focusModeStats?.[mode];
    if (modeMap && typeof modeMap === "object") {
      for (const [dayKey, val] of Object.entries(modeMap)) {
        const n = Number(val);
        if (!Number.isFinite(n)) continue;
        const mk = parseMonthFromDateLike(dayKey) || "legacy";
        ensureFocusMonth(mk)[mode][dayKey] = n;
      }
    }
  }
  for (const [mk, bucket] of focusMonths.entries()) {
    shards.set(
      p("focus", `${mk}.json`),
      JSON.stringify(
        {
          version: VAULT_STORE_SCHEMA_VERSION,
          month: mk,
          focusSessions: bucket.focusSessions,
          focusStats: sortRecordKeys(bucket.focusStats),
          focusModeStats: {
            dragonball: sortRecordKeys(bucket.dragonball),
            saiyan: sortRecordKeys(bucket.saiyan),
          },
        },
        null,
        2
      )
    );
  }

  // 5. 回收站与删除墓碑
  shards.set(
    p("trash.json"),
    JSON.stringify({ version: VAULT_STORE_SCHEMA_VERSION, trash, deletedIds }, null, 2)
  );

  // 6. 人员出勤多工作表簿（剥离临时 UI 焦点态，避免纯 UI 操作触发分片落盘）
  const cleanSheet = (s: any) => {
    if (!s || typeof s !== "object") return null;
    const {
      editingHeaderId: _eh,
      editingCellKey: _ec,
      editingTitle: _et,
      searchQuery: _sq,
      ...rest
    } = s;
    return rest;
  };
  if (st.attendanceBook && Array.isArray(st.attendanceBook.sheets) && st.attendanceBook.sheets.length > 0) {
    const {
      creatingOpen: _co,
      creatingCategory: _cc,
      creatingTitle: _ct,
      creatingReuseRoster: _cr,
      headerCollapsed: _hc,
      ...bookRest
    } = st.attendanceBook;
    const cleanBook = {
      ...bookRest,
      sheets: st.attendanceBook.sheets.map(cleanSheet).filter(Boolean),
    };
    shards.set(
      p("attendance.json"),
      JSON.stringify({ version: VAULT_STORE_SCHEMA_VERSION, updatedAt: Number(cleanBook.updatedAt) || Number(st.savedAt) || 0, attendanceBook: cleanBook }, null, 2)
    );
  } else if (st.attendanceSheet && Array.isArray(st.attendanceSheet.columns)) {
    const cs = cleanSheet(st.attendanceSheet);
    if (cs) {
      shards.set(
        p("attendance.json"),
        JSON.stringify({ version: VAULT_STORE_SCHEMA_VERSION, updatedAt: Number(st.savedAt) || 0, attendanceSheet: cs }, null, 2)
      );
    }
  }

  // 7. 财务管理（收支记录 + 月度预算 + 账户期初余额）
  shards.set(
    p("finance.json"),
    JSON.stringify(
      {
        version: VAULT_STORE_SCHEMA_VERSION,
        items: financeRecords,
        monthlyBudget: financeMonthlyBudget,
        accountInit: financeAccountInit,
      },
      null,
      2
    )
  );

  // 8. 四象限法条目
  shards.set(
    p("quadrant.json"),
    JSON.stringify({ version: VAULT_STORE_SCHEMA_VERSION, items: quadrantItems }, null, 2)
  );

  return { shards, manuscriptPaths };
}

/** 计算业务状态的总指纹（用于快速判定是否发生实质业务变更，纯 UI 操作返回相同指纹） */
export function computeBusinessStateHash(state: any): string {
  const { shards } = splitStateToShards(state, DEFAULT_DATA_FOLDER);
  const parts: string[] = [];
  for (const key of Array.from(shards.keys()).sort()) {
    parts.push(`${key}=${hashContent(shards.get(key) || "")}`);
  }
  return hashContent(parts.join("|"));
}

/** 核心业务条目数（用于骤减保护） */
export function countCoreBusinessItems(state: any): number {
  if (!state || typeof state !== "object") return 0;
  const cols = ["tasks", "notes", "yearPlans", "monthPlans", "weekPlans", "quadrantItems", "financeRecords", "projects", "compassGoals"];
  let n = 0;
  for (const col of cols) {
    if (Array.isArray(state[col])) n += state[col].length;
  }
  return n;
}

/** 收集当前状态中已通过墓碑或回收站明确记录的删除 ID（合法删除不应触发骤减拦截） */
function collectAccountedDeletedIds(cur: any): Set<string> {
  const out = new Set<string>();
  if (!cur || typeof cur !== "object") return out;
  if (cur.deletedIds && typeof cur.deletedIds === "object") {
    for (const [id, ts] of Object.entries(cur.deletedIds)) {
      if (Number(ts) > 0) out.add(String(id));
    }
  }
  if (Array.isArray(cur.trash)) {
    for (const t of cur.trash) {
      if (!t || typeof t !== "object") continue;
      const srcId = t.itemId ?? t.id;
      if (srcId != null && String(srcId)) out.add(String(srcId));
    }
  }
  return out;
}

/** 计算 base 中排除 cur 已明确删除（deletedIds / trash）后仍应存活的核心条目数 */
export function countEffectiveBaseBusinessItems(base: any, cur: any): number {
  if (!base || typeof base !== "object") return 0;
  const accounted = collectAccountedDeletedIds(cur);
  const cols = ["tasks", "notes", "yearPlans", "monthPlans", "weekPlans", "quadrantItems", "financeRecords", "projects", "compassGoals"];
  let n = 0;
  for (const col of cols) {
    const arr = Array.isArray(base[col]) ? base[col] : [];
    for (const item of arr) {
      if (item?.id != null && accounted.has(String(item.id))) continue;
      n++;
    }
  }
  return n;
}

/** 骤减集合数（用于骤减保护；已记录在 deletedIds / trash 中的合法删除不计入异常骤减） */
export function countShrunkCollections(base: any, cur: any): number {
  const cols = ["tasks", "notes", "yearPlans", "monthPlans", "weekPlans", "quadrantItems", "financeRecords", "projects", "compassGoals"];
  const accounted = collectAccountedDeletedIds(cur);
  let n = 0;
  for (const col of cols) {
    const baseArr = Array.isArray(base?.[col]) ? base[col] : [];
    let a = 0;
    for (const item of baseArr) {
      if (item?.id != null && accounted.has(String(item.id))) continue;
      a++;
    }
    const b = Array.isArray(cur?.[col]) ? cur[col].length : 0;
    if (b >= a) continue;
    if (a >= 3 && (a - b >= 5 || b <= a * 0.4)) n++;
  }
  return n;
}

/** 判断从 base 到 cur 是否发生无墓碑依据的异常数据骤减 */
export function isUnexpectedDataShrink(base: any, cur: any): boolean {
  if (!base || typeof base !== "object") return false;
  const effectiveBase = countEffectiveBaseBusinessItems(base, cur);
  if (effectiveBase <= 0) return false;
  const incoming = countCoreBusinessItems(cur);
  const shrunkCols = countShrunkCollections(base, cur);
  return shrunkCols >= 1 || incoming < effectiveBase * 0.6;
}

function mergeItemsByIdLatest(a: any[], b: any[]): any[] {
  const byId = new Map<string, any>();
  const noId: any[] = [];
  const stamp = (x: any) =>
    Number(x?.updatedAt ?? x?.updated ?? x?.ts ?? x?.deletedAt ?? x?.createdAt ?? x?.created ?? 0) || 0;
  for (const item of [...a, ...b]) {
    if (!item || typeof item !== "object") continue;
    if (item.id == null) {
      noId.push(item);
      continue;
    }
    const id = String(item.id);
    const prev = byId.get(id);
    if (!prev || stamp(item) >= stamp(prev)) {
      byId.set(id, item);
    }
  }
  return [...Array.from(byId.values()), ...noId];
}

function isConflictCopyName(fileName: string): boolean {
  // 匹配 iCloud / Remotely Save 常见冲突副本命名，如 "tasks 2.json"、"tasks (1).json"、"tasks.sync-conflict-xxx.json"
  return /(\s+\d+|\s*\(\d+\)|\.sync-conflict-[^.]+)\.json$/i.test(fileName);
}

export interface SaveShardsResult {
  writtenFiles: string[];
  removedFiles: string[];
  skipped: boolean;
  reason?: string;
}

export interface ExternalSyncResult {
  changed: boolean;
  mergedState: any | null;
  wroteBack: boolean;
}

export interface ZhikuChatMemoryPayload {
  items: any[];
  deletedIds: Record<string, number>;
  clearedAt: number;
}

export interface ZhikuActivityDay {
  reviewed: number;
  mastered: number;
  skill: number;
  books: number;
}

export interface ZhikuChapterActionEntry {
  items: string[];
  updatedAt: number;
}

export interface ZhikuLocalBundle {
  chatMemory: ZhikuChatMemoryPayload;
  activityLog: Record<string, ZhikuActivityDay>;
  chapterActions: Record<string, ZhikuChapterActionEntry>;
}

const ZHIKU_MEMORY_MAX = 80;
const ZHIKU_TOMBSTONE_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const ZHIKU_ACTIVITY_MAX_DAYS = 120;

/** 增量合并智囊团/阅读对话记忆（按 id + timestamp 合并，配合 deletedIds 墓碑与 clearedAt 防止已删记忆复活） */
export function mergeZhikuChatMemories(
  local?: Partial<ZhikuChatMemoryPayload> | null,
  remote?: Partial<ZhikuChatMemoryPayload> | null,
  now = Date.now()
): ZhikuChatMemoryPayload {
  const cutoff = now - ZHIKU_TOMBSTONE_TTL_MS;
  const clearedAt = Math.max(Number(local?.clearedAt) || 0, Number(remote?.clearedAt) || 0);
  const deletedIds: Record<string, number> = {};
  for (const src of [local?.deletedIds, remote?.deletedIds]) {
    if (!src || typeof src !== "object") continue;
    for (const [id, ts] of Object.entries(src)) {
      const n = Number(ts);
      if (Number.isFinite(n) && n >= cutoff) {
        deletedIds[id] = Math.max(deletedIds[id] || 0, n);
      }
    }
  }

  const byId = new Map<string, any>();
  for (const arr of [local?.items, remote?.items]) {
    if (!Array.isArray(arr)) continue;
    for (const item of arr) {
      if (!item || typeof item !== "object" || !item.id) continue;
      const id = String(item.id);
      const ts = Number(item.timestamp) || 0;
      const blockedBefore = Math.max(deletedIds[id] || 0, clearedAt);
      if (blockedBefore > 0 && ts <= blockedBefore) continue;
      const prev = byId.get(id);
      if (!prev || ts >= (Number(prev.timestamp) || 0)) {
        byId.set(id, item);
      }
    }
  }

  const items = Array.from(byId.values())
    .sort((a, b) => (Number(b.timestamp) || 0) - (Number(a.timestamp) || 0))
    .slice(0, ZHIKU_MEMORY_MAX);

  return {
    items,
    deletedIds: sortRecordKeys(deletedIds),
    clearedAt,
  };
}

/** 增量合并智慧书房学习日志（同一天各指标取较大值，最多保留最近 120 天） */
export function mergeZhikuActivityLogs(
  local?: Record<string, Partial<ZhikuActivityDay>> | null,
  remote?: Record<string, Partial<ZhikuActivityDay>> | null
): Record<string, ZhikuActivityDay> {
  const merged: Record<string, ZhikuActivityDay> = {};
  for (const src of [local, remote]) {
    if (!src || typeof src !== "object") continue;
    for (const [dateKey, day] of Object.entries(src)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey) || !day || typeof day !== "object") continue;
      const prev = merged[dateKey] || { reviewed: 0, mastered: 0, skill: 0, books: 0 };
      merged[dateKey] = {
        reviewed: Math.max(prev.reviewed, Number(day.reviewed) || 0),
        mastered: Math.max(prev.mastered, Number(day.mastered) || 0),
        skill: Math.max(prev.skill, Number(day.skill) || 0),
        books: Math.max(prev.books, Number(day.books) || 0),
      };
    }
  }
  const keys = Object.keys(merged).sort();
  const keptKeys = keys.slice(-ZHIKU_ACTIVITY_MAX_DAYS);
  const out: Record<string, ZhikuActivityDay> = {};
  for (const k of keptKeys) out[k] = merged[k];
  return out;
}

/** 增量合并书籍章节行动项勾选状态（较新 updatedAt 优先；同时间戳或历史无时间戳取并集） */
export function mergeZhikuChapterActions(
  local?: Record<string, ZhikuChapterActionEntry> | null,
  remote?: Record<string, ZhikuChapterActionEntry> | null
): Record<string, ZhikuChapterActionEntry> {
  const allKeys = new Set<string>([
    ...Object.keys(local || {}),
    ...Object.keys(remote || {}),
  ]);
  const out: Record<string, ZhikuChapterActionEntry> = {};
  for (const k of Array.from(allKeys).sort()) {
    const a = local?.[k];
    const b = remote?.[k];
    const aItems = Array.isArray(a?.items) ? a.items.map(String) : [];
    const bItems = Array.isArray(b?.items) ? b.items.map(String) : [];
    const aTs = Number(a?.updatedAt) || 0;
    const bTs = Number(b?.updatedAt) || 0;

    let items: string[];
    let updatedAt: number;
    if (aTs > bTs && a) {
      items = Array.from(new Set(aItems)).sort();
      updatedAt = aTs;
    } else if (bTs > aTs && b) {
      items = Array.from(new Set(bItems)).sort();
      updatedAt = bTs;
    } else {
      items = Array.from(new Set([...aItems, ...bItems])).sort();
      updatedAt = Math.max(aTs, bTs);
    }
    if (items.length > 0 || updatedAt > 0) {
      out[k] = { items, updatedAt };
    }
  }
  return out;
}

export class VaultDataStore {
  private adapter: VaultAdapterLike;
  private dataFolder: string;
  private normalizeFn?: NormalizePathFn;
  private deps: VaultStoreDeps;

  /** 按规范化路径记录本机最近一次写入或读取的内容指纹（防自写死循环核心） */
  private lastKnownHash = new Map<string, string>();
  /** 正在执行写入/删除的路径锁（按文件粒度隔离，不阻塞其他分片外部同步） */
  private inFlightWrites = new Set<string>();
  /** 已知存在于磁盘的动态分片（用于清理已删除手稿或清空变空的动态分片） */
  private knownManuscriptPaths = new Set<string>();
  private knownDynamicShardPaths = new Set<string>();
  /** 最近一次已知的完整业务状态（用于骤减保护） */
  private lastDiskState: any = null;
  /** 串行写盘队列 */
  private writeChain: Promise<void> = Promise.resolve();

  constructor(
    adapter: VaultAdapterLike,
    dataFolder: string,
    normalizeFn?: NormalizePathFn,
    deps?: VaultStoreDeps
  ) {
    this.adapter = adapter;
    this.normalizeFn = normalizeFn;
    this.dataFolder = normalizeDataFolder(dataFolder, normalizeFn);
    this.deps = deps || {
      mergeStates: (a: any, b: any) => ({ ...(a || {}), ...(b || {}) }),
    };
  }

  getDataFolder(): string {
    return this.dataFolder;
  }

  setDataFolder(nextFolder: string): void {
    const normalized = normalizeDataFolder(nextFolder, this.normalizeFn);
    if (normalized === this.dataFolder) return;
    this.dataFolder = normalized;
    this.lastKnownHash.clear();
    this.knownManuscriptPaths.clear();
    this.knownDynamicShardPaths.clear();
    this.lastDiskState = null;
  }

  getMetaPath(): string {
    return joinVaultPath(this.normalizeFn, this.dataFolder, "meta.json");
  }

  /** 判断某 Vault 路径是否属于当前数据同步目录内的 JSON 文件（心流工作台分片） */
  isTrackedFile(rawPath: string): boolean {
    const norm = normalizeVaultPath(rawPath, this.normalizeFn);
    if (!norm) return false;
    const prefix = `${this.dataFolder}/`;
    const zhikuPrefix = `${this.dataFolder}/zhiku/`;
    return norm.startsWith(prefix) && !norm.startsWith(zhikuPrefix) && norm.toLowerCase().endsWith(".json");
  }

  /** 判断某 Vault 路径是否属于智慧书房同步分片（<dataFolder>/zhiku/*.json） */
  isTrackedZhikuFile(rawPath: string): boolean {
    const norm = normalizeVaultPath(rawPath, this.normalizeFn);
    if (!norm) return false;
    const zhikuPrefix = `${this.dataFolder}/zhiku/`;
    return norm.startsWith(zhikuPrefix) && norm.toLowerCase().endsWith(".json");
  }

  getZhikuShardPaths(): { chatMemory: string; activityLog: string; chapterActions: string } {
    return {
      chatMemory: joinVaultPath(this.normalizeFn, this.dataFolder, "zhiku", "chat-memory.json"),
      activityLog: joinVaultPath(this.normalizeFn, this.dataFolder, "zhiku", "activity-log.json"),
      chapterActions: joinVaultPath(this.normalizeFn, this.dataFolder, "zhiku", "chapter-actions.json"),
    };
  }

  /** 检查外部文件事件是否属于本机自写回声（写入锁 + 内容指纹双重校验） */
  async isSelfWriteEcho(rawPath: string): Promise<boolean> {
    const norm = normalizeVaultPath(rawPath, this.normalizeFn);
    if (!norm) return true;
    if (this.inFlightWrites.has(norm)) return true;
    try {
      if (!(await this.adapter.exists(norm))) {
        // 文件被删除：如果它原本不在 lastKnownHash，说明是我们刚删的
        return !this.lastKnownHash.has(norm);
      }
      const raw = await this.adapter.read(norm);
      const curHash = hashContent(raw);
      return this.lastKnownHash.get(norm) === curHash;
    } catch (_) {
      return false;
    }
  }

  private async listJsonFilesRecursive(dir: string): Promise<string[]> {
    const normDir = normalizeVaultPath(dir, this.normalizeFn);
    if (!(await this.adapter.exists(normDir))) return [];
    const out: string[] = [];
    const walk = async (current: string) => {
      try {
        const listing = await this.adapter.list(current);
        const files = Array.isArray(listing?.files) ? listing.files : [];
        const folders = Array.isArray(listing?.folders) ? listing.folders : [];
        for (const f of files) {
          const nf = normalizeVaultPath(f, this.normalizeFn);
          if (nf.toLowerCase().endsWith(".json")) out.push(nf);
        }
        for (const sub of folders) {
          await walk(normalizeVaultPath(sub, this.normalizeFn));
        }
      } catch (_) {}
    };
    await walk(normDir);
    return out.sort();
  }

  private async safeWriteFile(rawPath: string, content: string): Promise<void> {
    const norm = normalizeVaultPath(rawPath, this.normalizeFn);
    const parentIdx = norm.lastIndexOf("/");
    if (parentIdx > 0) {
      await ensureVaultFolder(this.adapter, norm.slice(0, parentIdx), this.normalizeFn);
    }
    const h = hashContent(content);
    this.inFlightWrites.add(norm);
    this.lastKnownHash.set(norm, h);
    try {
      await this.adapter.write(norm, content);
    } finally {
      this.inFlightWrites.delete(norm);
    }
  }

  private async safeRemoveFile(rawPath: string): Promise<void> {
    const norm = normalizeVaultPath(rawPath, this.normalizeFn);
    this.inFlightWrites.add(norm);
    this.lastKnownHash.delete(norm);
    try {
      if (await this.adapter.exists(norm)) {
        await this.adapter.remove(norm);
      }
    } finally {
      this.inFlightWrites.delete(norm);
    }
  }

  /** 读取 <dataFolder> 内全部分片并拼装为统一工作台业务状态 */
  async readAllShards(): Promise<{
    state: any | null;
    hasDataDir: boolean;
    meta: any | null;
    conflictCopies: string[];
    fileHashes: Map<string, string>;
  }> {
    const fileHashes = new Map<string, string>();
    const conflictCopies: string[] = [];
    const files = await this.listJsonFilesRecursive(this.dataFolder);
    if (files.length === 0) {
      return { state: null, hasDataDir: false, meta: null, conflictCopies, fileHashes };
    }

    const prefix = `${this.dataFolder}/`;
    let meta: any = null;
    let maxSavedAt = 0;
    let tasks: any[] = [];
    let projects: any[] = [];
    let yearPlans: any[] = [];
    let compassGoals: any[] = [];
    let monthPlans: any[] = [];
    let weekPlans: any[] = [];
    let reviews: any[] = [];
    let notes: any[] = [];
    let quadrantItems: any[] = [];
    let financeRecords: any[] = [];
    let financeMonthlyBudget: number | undefined = undefined;
    let financeAccountInit: Record<string, number> | undefined = undefined;
    let financeConfigTs = -1;
    let trash: any[] = [];
    const deletedIds: Record<string, number> = {};
    const focusStats: Record<string, number> = {};
    const focusModeStats: { dragonball: Record<string, number>; saiyan: Record<string, number> } = {
      dragonball: {},
      saiyan: {},
    };
    let focusSessions: any[] = [];
    const focusHistory: Record<string, number> = {};
    let maxFlowDays = 0;
    let maxFlowFocus = 0;
    let maxFlowTier = 0;
    let todayStars = 0;
    let dragonStars: number | "shenron" | undefined = undefined;
    let dragonDailyBalls = 0;
    let flowResetAt = 0;
    let focusGoal: any = undefined;
    let attendanceBook: any = undefined;
    let attendanceSheet: any = undefined;
    let attendanceUpdatedAt = -1;
    let parsedAnyShard = false;

    const manuscriptSet = new Set<string>();
    const dynamicSet = new Set<string>();

    for (const filePath of files) {
      let raw = "";
      try {
        raw = await this.adapter.read(filePath);
      } catch (_) {
        continue;
      }
      if (!raw || !raw.trim().startsWith("{")) continue;
      fileHashes.set(filePath, hashContent(raw));

      let parsed: any;
      try {
        parsed = JSON.parse(raw);
      } catch (_) {
        continue;
      }
      if (!parsed || typeof parsed !== "object") continue;

      const rel = filePath.slice(prefix.length);
      if (rel.startsWith("zhiku/")) continue;
      const baseName = rel.split("/").pop() || "";
      if (isConflictCopyName(baseName)) {
        conflictCopies.push(filePath);
      }

      if (typeof parsed.savedAt === "number" && parsed.savedAt > maxSavedAt) {
        maxSavedAt = parsed.savedAt;
      }
      if (typeof parsed.updatedAt === "number" && parsed.updatedAt > maxSavedAt) {
        maxSavedAt = parsed.updatedAt;
      }
      try {
        const st = await this.adapter.stat?.(filePath);
        if (st && typeof st.mtime === "number" && st.mtime > maxSavedAt) {
          maxSavedAt = st.mtime;
        }
      } catch (_) {}

      if (rel === "meta.json" || /^meta(\s+\d+|\s*\(\d+\)|\.sync-conflict-[^.]+)\.json$/i.test(rel)) {
        if (!meta || (Number(parsed.savedAt) || 0) >= (Number(meta.savedAt) || 0)) {
          meta = parsed;
        }
        continue;
      }

      parsedAnyShard = true;

      if (/^tasks.*\.json$/i.test(rel)) {
        if (Array.isArray(parsed.items)) tasks = mergeItemsByIdLatest(tasks, parsed.items);
      } else if (/^projects.*\.json$/i.test(rel)) {
        if (Array.isArray(parsed.items)) projects = mergeItemsByIdLatest(projects, parsed.items);
      } else if (/^trash.*\.json$/i.test(rel)) {
        if (Array.isArray(parsed.trash)) {
          trash = [...trash, ...parsed.trash];
        }
        if (parsed.deletedIds && typeof parsed.deletedIds === "object") {
          for (const [id, ts] of Object.entries(parsed.deletedIds)) {
            const n = Number(ts);
            if (Number.isFinite(n) && n > (deletedIds[id] || 0)) deletedIds[id] = n;
          }
        }
      } else if (/^plans\/years.*\.json$/i.test(rel)) {
        if (Array.isArray(parsed.yearPlans)) yearPlans = mergeItemsByIdLatest(yearPlans, parsed.yearPlans);
        if (Array.isArray(parsed.compassGoals)) compassGoals = mergeItemsByIdLatest(compassGoals, parsed.compassGoals);
      } else if (/^plans\/months-.*\.json$/i.test(rel)) {
        if (!isConflictCopyName(baseName)) dynamicSet.add(filePath);
        if (Array.isArray(parsed.items)) monthPlans = mergeItemsByIdLatest(monthPlans, parsed.items);
      } else if (/^plans\/weeks-.*\.json$/i.test(rel)) {
        if (!isConflictCopyName(baseName)) dynamicSet.add(filePath);
        if (Array.isArray(parsed.items)) weekPlans = mergeItemsByIdLatest(weekPlans, parsed.items);
      } else if (/^plans\/reviews-.*\.json$/i.test(rel)) {
        if (!isConflictCopyName(baseName)) dynamicSet.add(filePath);
        if (Array.isArray(parsed.items)) reviews = mergeItemsByIdLatest(reviews, parsed.items);
      } else if (rel.startsWith("notes/manuscripts/")) {
        if (!isConflictCopyName(baseName)) manuscriptSet.add(filePath);
        if (parsed.note && typeof parsed.note === "object") {
          notes = mergeItemsByIdLatest(notes, [parsed.note]);
        }
      } else if (rel.startsWith("notes/")) {
        if (!isConflictCopyName(baseName)) dynamicSet.add(filePath);
        if (Array.isArray(parsed.items)) notes = mergeItemsByIdLatest(notes, parsed.items);
      } else if (/^quadrant.*\.json$/i.test(rel)) {
        if (Array.isArray(parsed.items)) quadrantItems = mergeItemsByIdLatest(quadrantItems, parsed.items);
        else if (Array.isArray(parsed.quadrantItems)) quadrantItems = mergeItemsByIdLatest(quadrantItems, parsed.quadrantItems);
      } else if (/^finance.*\.json$/i.test(rel)) {
        if (Array.isArray(parsed.items)) financeRecords = mergeItemsByIdLatest(financeRecords, parsed.items);
        else if (Array.isArray(parsed.financeRecords)) financeRecords = mergeItemsByIdLatest(financeRecords, parsed.financeRecords);
        let fileTs = Number(parsed.updatedAt ?? 0) || 0;
        if (!fileTs) {
          try {
            const fst = await this.adapter.stat?.(filePath);
            if (fst && typeof fst.mtime === "number") fileTs = fst.mtime;
          } catch (_) {}
        }
        if (fileTs >= financeConfigTs) {
          financeConfigTs = fileTs;
          if (parsed.monthlyBudget !== undefined && Number.isFinite(Number(parsed.monthlyBudget))) {
            financeMonthlyBudget = Math.max(0, Number(parsed.monthlyBudget));
          }
          if (parsed.accountInit && typeof parsed.accountInit === "object" && !Array.isArray(parsed.accountInit)) {
            financeAccountInit = { ...(financeAccountInit || {}), ...parsed.accountInit };
          }
        }
      } else if (/^attendance.*\.json$/i.test(rel)) {
        const ts = Number(parsed.updatedAt ?? parsed.attendanceBook?.updatedAt ?? 0) || 0;
        if (ts >= attendanceUpdatedAt) {
          attendanceUpdatedAt = ts;
          if (parsed.attendanceBook && Array.isArray(parsed.attendanceBook.sheets)) {
            attendanceBook = parsed.attendanceBook;
            const active = attendanceBook.sheets.find((s: any) => s?.id === attendanceBook.activeSheetId) || attendanceBook.sheets[0];
            if (active) attendanceSheet = active;
          } else if (parsed.attendanceSheet) {
            attendanceSheet = parsed.attendanceSheet;
          }
        }
      } else if (/^focus\/summary.*\.json$/i.test(rel)) {
        maxFlowDays = Math.max(maxFlowDays, Number(parsed.maxFlowDays) || 0);
        maxFlowFocus = Math.max(maxFlowFocus, Number(parsed.maxFlowFocus) || 0);
        maxFlowTier = Math.max(maxFlowTier, Number(parsed.maxFlowTier) || 0);
        todayStars = Math.max(todayStars, Number(parsed.todayStars) || 0);
        dragonDailyBalls = Math.max(dragonDailyBalls, Number(parsed.dragonDailyBalls) || 0);
        flowResetAt = Math.max(flowResetAt, Number(parsed.flowResetAt) || 0);
        if (parsed.focusGoal !== undefined) focusGoal = parsed.focusGoal;
        if (parsed.dragonStars !== undefined) {
          if (parsed.dragonStars === "shenron") dragonStars = "shenron";
          else if (dragonStars !== "shenron") {
            dragonStars = Math.max(Number(dragonStars) || 0, Number(parsed.dragonStars) || 0);
          }
        }
        if (parsed.focusHistory && typeof parsed.focusHistory === "object") {
          for (const [k, v] of Object.entries(parsed.focusHistory)) {
            const n = Number(v);
            if (Number.isFinite(n)) focusHistory[k] = Math.max(focusHistory[k] || 0, n);
          }
        }
      } else if (rel.startsWith("focus/")) {
        if (!isConflictCopyName(baseName)) dynamicSet.add(filePath);
        if (Array.isArray(parsed.focusSessions)) {
          focusSessions = [...focusSessions, ...parsed.focusSessions];
        }
        if (parsed.focusStats && typeof parsed.focusStats === "object") {
          for (const [k, v] of Object.entries(parsed.focusStats)) {
            const n = Number(v);
            if (Number.isFinite(n)) focusStats[k] = Math.max(focusStats[k] || 0, n);
          }
        }
        for (const mode of ["dragonball", "saiyan"] as const) {
          const m = parsed.focusModeStats?.[mode];
          if (m && typeof m === "object") {
            for (const [k, v] of Object.entries(m)) {
              const n = Number(v);
              if (Number.isFinite(n)) focusModeStats[mode][k] = Math.max(focusModeStats[mode][k] || 0, n);
            }
          }
        }
      }
    }

    if (!parsedAnyShard) {
      return { state: null, hasDataDir: false, meta, conflictCopies, fileHashes };
    }

    // 去重 focusSessions
    const seenSession = new Set<string>();
    const dedupSessions: any[] = [];
    for (const s of focusSessions) {
      if (!s || typeof s !== "object") continue;
      const key =
        s.id != null
          ? `id:${s.id}`
          : `k:${s.date ?? s.day ?? ""}|${s.startedAt ?? s.ts ?? s.at ?? ""}|${s.rounds ?? s.count ?? s.minutes ?? ""}`;
      if (seenSession.has(key)) continue;
      seenSession.add(key);
      dedupSessions.push(s);
    }

    // 去重 trash（按 collection + itemId 留最新）
    const trashByKey = new Map<string, any>();
    for (const t of trash) {
      if (!t || typeof t !== "object") continue;
      const itemId = t.itemId != null ? String(t.itemId) : "";
      const ts = Number(t.deletedAt ?? t.ts ?? 0);
      if (itemId && (deletedIds[itemId] || 0) > ts) continue;
      const key = `${t.collection || t.kind || ""}|${itemId || String(t.id ?? "")}`;
      const prev = trashByKey.get(key);
      if (!prev || ts >= Number(prev.deletedAt ?? prev.ts ?? 0)) {
        trashByKey.set(key, t);
      }
    }

    const assembled: any = {
      schemaVersion: 2,
      savedAt: maxSavedAt || Date.now(),
      tasks,
      projects,
      yearPlans,
      compassGoals,
      monthPlans,
      weekPlans,
      reviews,
      notes,
      quadrantItems,
      financeRecords,
      trash: Array.from(trashByKey.values()),
      deletedIds,
      focusStats,
      focusModeStats,
      focusSessions: dedupSessions,
      focusHistory,
      maxFlowDays,
      maxFlowFocus,
      maxFlowTier,
      todayStars,
      dragonDailyBalls,
      flowResetAt,
    };
    if (dragonStars !== undefined) assembled.dragonStars = dragonStars;
    if (focusGoal !== undefined) assembled.focusGoal = focusGoal;
    if (attendanceBook !== undefined) assembled.attendanceBook = attendanceBook;
    if (attendanceSheet !== undefined) assembled.attendanceSheet = attendanceSheet;
    if (financeMonthlyBudget !== undefined) assembled.financeMonthlyBudget = financeMonthlyBudget;
    if (financeAccountInit !== undefined) assembled.financeAccountInit = financeAccountInit;

    // 同步内部已知基线
    for (const [fp, h] of fileHashes.entries()) {
      this.lastKnownHash.set(fp, h);
    }
    this.knownManuscriptPaths = manuscriptSet;
    this.knownDynamicShardPaths = dynamicSet;
    this.lastDiskState = assembled;

    return {
      state: assembled,
      hasDataDir: true,
      meta,
      conflictCopies,
      fileHashes,
    };
  }

  /**
   * 仅把发生实质变更的业务分片写入 <dataFolder>/。
   * 纯 UI 操作不会改变任何分片指纹，直接零写盘返回。
   */
  async saveState(
    state: any,
    options?: { force?: boolean; allowShrink?: boolean; writeMeta?: boolean }
  ): Promise<SaveShardsResult> {
    if (!state || typeof state !== "object") {
      return { writtenFiles: [], removedFiles: [], skipped: true, reason: "invalid_state" };
    }
    if (!Array.isArray(state.tasks) && !Array.isArray(state.notes)) {
      return { writtenFiles: [], removedFiles: [], skipped: true, reason: "missing_collections" };
    }

    let result: SaveShardsResult = { writtenFiles: [], removedFiles: [], skipped: true };

    const task = this.writeChain.then(async () => {
      // 骤减保护（非用户显式清空/导入时，防止残缺状态覆盖完整数据；已记录在 deletedIds/trash 的合法删除放行）
      if (!options?.allowShrink && this.lastDiskState && isUnexpectedDataShrink(this.lastDiskState, state)) {
        const existingCount = countEffectiveBaseBusinessItems(this.lastDiskState, state);
        const incomingCount = countCoreBusinessItems(state);
        console.warn(
          `[SunMoonGlow] 检测到分片写入数据骤减（${existingCount} → ${incomingCount} 条），已拦截写入保护现有数据`
        );
        result = { writtenFiles: [], removedFiles: [], skipped: true, reason: "shrink_blocked" };
        return;
      }

      const { shards, manuscriptPaths } = splitStateToShards(state, this.dataFolder, this.normalizeFn);
      const writtenFiles: string[] = [];
      const removedFiles: string[] = [];

      // 1. 仅写入指纹发生变化的分片
      for (const [filePath, content] of shards.entries()) {
        const h = hashContent(content);
        if (!options?.force && this.lastKnownHash.get(filePath) === h) {
          continue;
        }
        await this.safeWriteFile(filePath, content);
        writtenFiles.push(filePath);
      }

      // 2. 清理已删除或改分类的手稿单文件
      for (const oldPath of Array.from(this.knownManuscriptPaths)) {
        if (!manuscriptPaths.has(oldPath)) {
          await this.safeRemoveFile(oldPath);
          this.knownManuscriptPaths.delete(oldPath);
          removedFiles.push(oldPath);
        }
      }
      for (const mp of manuscriptPaths) {
        this.knownManuscriptPaths.add(mp);
      }

      // 3. 原本存在但本次已清空的动态月/年分片：写入空集合，确保删除/清空同步到其他端
      for (const oldDyn of Array.from(this.knownDynamicShardPaths)) {
        if (shards.has(oldDyn)) continue;
        const emptyPayload = oldDyn.includes("/focus/")
          ? JSON.stringify(
              {
                version: VAULT_STORE_SCHEMA_VERSION,
                focusSessions: [],
                focusStats: {},
                focusModeStats: { dragonball: {}, saiyan: {} },
              },
              null,
              2
            )
          : JSON.stringify({ version: VAULT_STORE_SCHEMA_VERSION, items: [] }, null, 2);
        const eh = hashContent(emptyPayload);
        if (this.lastKnownHash.get(oldDyn) !== eh) {
          await this.safeWriteFile(oldDyn, emptyPayload);
          writtenFiles.push(oldDyn);
        }
      }
      for (const fp of shards.keys()) {
        const rel = fp.slice(`${this.dataFolder}/`.length);
        if (
          /^plans\/(months|weeks|reviews)-.*\.json$/i.test(rel) ||
          (/^notes\/.*\.json$/i.test(rel) && !rel.startsWith("notes/manuscripts/")) ||
          (/^focus\/.*\.json$/i.test(rel) && rel !== "focus/summary.json")
        ) {
          this.knownDynamicShardPaths.add(fp);
        }
      }

      // 4. 仅在初始化/强制写入/目录清单变化时写入 meta.json，避免每次编辑都多写一个文件
      const metaPath = this.getMetaPath();
      const metaExists = this.lastKnownHash.has(metaPath) || (await this.adapter.exists(metaPath));
      if (options?.writeMeta || !metaExists || removedFiles.length > 0) {
        const metaPayload = JSON.stringify(
          {
            version: VAULT_STORE_SCHEMA_VERSION,
            schemaVersion: 2,
            migratedFromLegacy: true,
            updatedAt: Date.now(),
            dataFolder: this.dataFolder,
          },
          null,
          2
        );
        await this.safeWriteFile(metaPath, metaPayload);
        writtenFiles.push(metaPath);
      }

      if (writtenFiles.length > 0 || removedFiles.length > 0) {
        this.lastDiskState = state;
      }

      result = {
        writtenFiles,
        removedFiles,
        skipped: writtenFiles.length === 0 && removedFiles.length === 0,
      };
    });

    this.writeChain = task.catch(() => {});
    await task;
    return result;
  }

  /**
   * 启动加载与老用户自动无损迁移：
   * - 若 <dataFolder> 已有分片，直接读取并与 localState 合并（若有新变更才增量回写）；
   * - 若 <dataFolder> 尚无数据，自动聚合旧版（智库/workbench-state.json + 插件目录备份 + localStorage），
   *   分片写入 <dataFolder> 并写入 meta.json；旧文件只读保留，绝不删除。
   */
  async loadOrMigrate(params: {
    localState?: any;
    legacyBackupPath?: string;
    legacyPrevBackupPath?: string;
  }): Promise<{ state: any | null; migrated: boolean; source: "sharded" | "migrated" | "local" | "none" }> {
    const readJsonSafe = async (p?: string): Promise<any> => {
      if (!p) return null;
      const norm = normalizeVaultPath(p, this.normalizeFn);
      try {
        if (!(await this.adapter.exists(norm))) return null;
        const raw = await this.adapter.read(norm);
        if (!raw || !raw.trim().startsWith("{")) return null;
        return JSON.parse(raw);
      } catch (_) {
        return null;
      }
    };

    const sharded = await this.readAllShards();
    const localState = params.localState || null;

    if (sharded.hasDataDir && sharded.state) {
      const merged = localState ? this.deps.mergeStates(localState, sharded.state) : sharded.state;
      // 清理已合并的冲突副本
      if (sharded.conflictCopies.length > 0) {
        for (const cp of sharded.conflictCopies) {
          await this.safeRemoveFile(cp).catch(() => {});
        }
      }
      // 仅当合并结果相对磁盘有实质变化时才写回差异分片（纯拉取零回写）
      if (merged) {
        await this.saveState(merged, { allowShrink: false });
      }
      return { state: merged, migrated: false, source: "sharded" };
    }

    // 首次升级迁移：从旧版多源聚合（旧文件只读，不删除）
    const [legacyVaultSync, legacyBackup, legacyPrev] = await Promise.all([
      this.deps.readLegacyVaultSync
        ? this.deps.readLegacyVaultSync(this.adapter, LEGACY_VAULT_SYNC_DIR)
        : readJsonSafe(`${LEGACY_VAULT_SYNC_DIR}/workbench-state.json`),
      readJsonSafe(params.legacyBackupPath),
      readJsonSafe(params.legacyPrevBackupPath),
    ]);

    let combined: any = null;
    for (const candidate of [legacyPrev, legacyBackup, legacyVaultSync, localState]) {
      if (!candidate || typeof candidate !== "object") continue;
      if (!Array.isArray(candidate.tasks) && !Array.isArray(candidate.notes) && !Array.isArray(candidate.yearPlans)) {
        continue;
      }
      combined = combined ? this.deps.mergeStates(combined, candidate) : candidate;
    }

    if (!combined) {
      return { state: null, migrated: false, source: "none" };
    }

    ensureImmutableNoteCreatedAt(combined.notes);
    await this.saveState(combined, { force: true, allowShrink: true, writeMeta: true });
    console.log(`[SunMoonGlow] 已自动将旧版工作台数据无损迁移至 ${this.dataFolder}/`);
    return { state: combined, migrated: true, source: "migrated" };
  }

  /**
   * 外部同步检查（供文件监听、窗口聚焦、移动端切回前台、手动刷新按钮共用）。
   * 1. 若磁盘文件指纹与本机已知一致，直接返回 changed=false（零重绘、零写盘）。
   * 2. 若外部有新变更，与当前内存状态逐条合并；合并结果与磁盘一致时不反手回写（杜绝乒乓同步）。
   */
  async syncFromExternal(currentState: any, forceFullScan = false): Promise<ExternalSyncResult> {
    const prevHashes = new Map(this.lastKnownHash);
    const sharded = await this.readAllShards();
    if (!sharded.hasDataDir || !sharded.state) {
      return { changed: false, mergedState: null, wroteBack: false };
    }

    // 检查是否真的有至少一个分片文件指纹变化或新增/删除
    let anyFileChanged = forceFullScan || sharded.conflictCopies.length > 0;
    if (!anyFileChanged) {
      if (sharded.fileHashes.size !== prevHashes.size) {
        anyFileChanged = true;
      } else {
        for (const [fp, h] of sharded.fileHashes.entries()) {
          if (prevHashes.get(fp) !== h) {
            anyFileChanged = true;
            break;
          }
        }
      }
    }

    if (!anyFileChanged) {
      return { changed: false, mergedState: null, wroteBack: false };
    }

    const merged = currentState ? this.deps.mergeStates(currentState, sharded.state) : sharded.state;
    if (!merged) {
      return { changed: false, mergedState: null, wroteBack: false };
    }

    // 清理已合并的同步冲突副本
    if (sharded.conflictCopies.length > 0) {
      for (const cp of sharded.conflictCopies) {
        await this.safeRemoveFile(cp).catch(() => {});
      }
    }

    // 判断合并后的业务状态与刚才读到的磁盘分片是否一致：
    // - 一致（纯拉取对端数据）：绝不回写磁盘，彻底杜绝双端乒乓同步
    // - 不一致（双端并发离线编辑产生合并结果）：只回写有差异的分片
    const mergedHash = computeBusinessStateHash(merged);
    const diskHash = computeBusinessStateHash(sharded.state);
    let wroteBack = false;
    if (mergedHash !== diskHash) {
      const saveRes = await this.saveState(merged, { allowShrink: false });
      wroteBack = saveRes.writtenFiles.length > 0 || saveRes.removedFiles.length > 0;
    }

    const currentHash = currentState ? computeBusinessStateHash(currentState) : "";
    const changed = forceFullScan || mergedHash !== currentHash;
    return { changed, mergedState: merged, wroteBack };
  }

  /** 将现有数据迁移到用户新设置的数据目录 */
  async migrateToNewFolder(nextFolder: string, currentState: any): Promise<string> {
    const target = normalizeDataFolder(nextFolder, this.normalizeFn);
    const prevFolder = this.dataFolder;
    if (target === prevFolder) return target;

    // 先读出旧目录最新数据并与当前状态合并
    const oldRead = await this.readAllShards();
    const oldZhiku = await this.readZhikuShards();
    const merged =
      oldRead.state && currentState
        ? this.deps.mergeStates(currentState, oldRead.state)
        : currentState || oldRead.state;

    this.setDataFolder(target);
    if (merged) {
      await this.saveState(merged, { force: true, allowShrink: true, writeMeta: true });
    }
    if (oldZhiku.hasAny) {
      await this.saveZhikuShard("chat-memory", oldZhiku.bundle.chatMemory, true);
      await this.saveZhikuShard("activity-log", oldZhiku.bundle.activityLog, true);
      await this.saveZhikuShard("chapter-actions", oldZhiku.bundle.chapterActions, true);
    }
    return target;
  }

  /** 读取 <dataFolder>/zhiku/ 下的 3 类书房同步分片（含冲突副本自动合并） */
  async readZhikuShards(): Promise<{
    bundle: ZhikuLocalBundle;
    hasAny: boolean;
    conflictCopies: string[];
    fileHashes: Map<string, string>;
  }> {
    const zhikuDir = joinVaultPath(this.normalizeFn, this.dataFolder, "zhiku");
    const files = await this.listJsonFilesRecursive(zhikuDir);
    const fileHashes = new Map<string, string>();
    const conflictCopies: string[] = [];

    let chatMemory: ZhikuChatMemoryPayload = { items: [], deletedIds: {}, clearedAt: 0 };
    let activityLog: Record<string, ZhikuActivityDay> = {};
    let chapterActions: Record<string, ZhikuChapterActionEntry> = {};
    let hasAny = false;

    const prefix = `${zhikuDir}/`;
    for (const filePath of files) {
      let raw = "";
      try {
        raw = await this.adapter.read(filePath);
      } catch (_) {
        continue;
      }
      if (!raw || !raw.trim().startsWith("{")) continue;
      const h = hashContent(raw);
      fileHashes.set(filePath, h);
      this.lastKnownHash.set(filePath, h);

      let parsed: any;
      try {
        parsed = JSON.parse(raw);
      } catch (_) {
        continue;
      }
      if (!parsed || typeof parsed !== "object") continue;

      const rel = filePath.slice(prefix.length);
      const baseName = rel.split("/").pop() || "";
      if (isConflictCopyName(baseName)) conflictCopies.push(filePath);

      if (/^chat-memory.*\.json$/i.test(rel)) {
        hasAny = true;
        chatMemory = mergeZhikuChatMemories(chatMemory, {
          items: Array.isArray(parsed.items) ? parsed.items : [],
          deletedIds: parsed.deletedIds && typeof parsed.deletedIds === "object" ? parsed.deletedIds : {},
          clearedAt: Number(parsed.clearedAt) || 0,
        });
      } else if (/^activity-log.*\.json$/i.test(rel)) {
        hasAny = true;
        activityLog = mergeZhikuActivityLogs(activityLog, parsed.days || {});
      } else if (/^chapter-actions.*\.json$/i.test(rel)) {
        hasAny = true;
        chapterActions = mergeZhikuChapterActions(chapterActions, parsed.actions || {});
      }
    }

    return {
      bundle: { chatMemory, activityLog, chapterActions },
      hasAny,
      conflictCopies,
      fileHashes,
    };
  }

  /** 将单一书房分片增量落盘（内容未变则零写入，并带自写指纹防回环） */
  async saveZhikuShard(
    kind: "chat-memory" | "activity-log" | "chapter-actions",
    data: any,
    force = false
  ): Promise<{ written: boolean; path: string }> {
    const paths = this.getZhikuShardPaths();
    let targetPath: string;
    let payload: string;

    if (kind === "chat-memory") {
      targetPath = paths.chatMemory;
      const normalized = mergeZhikuChatMemories(data, null);
      payload = JSON.stringify({ version: VAULT_STORE_SCHEMA_VERSION, ...normalized }, null, 2);
    } else if (kind === "activity-log") {
      targetPath = paths.activityLog;
      const normalized = mergeZhikuActivityLogs(data, null);
      payload = JSON.stringify({ version: VAULT_STORE_SCHEMA_VERSION, days: normalized }, null, 2);
    } else {
      targetPath = paths.chapterActions;
      const normalized = mergeZhikuChapterActions(data, null);
      payload = JSON.stringify({ version: VAULT_STORE_SCHEMA_VERSION, actions: normalized }, null, 2);
    }

    let written = false;
    const task = this.writeChain.then(async () => {
      const h = hashContent(payload);
      if (!force && this.lastKnownHash.get(targetPath) === h) {
        return;
      }
      await this.safeWriteFile(targetPath, payload);
      written = true;
    });
    this.writeChain = task.catch(() => {});
    await task;
    return { written, path: targetPath };
  }

  /** 启动时无损迁移并合并智慧书房 3 类 localStorage 数据到 <dataFolder>/zhiku/ */
  async loadOrMigrateZhiku(localBundle: ZhikuLocalBundle): Promise<{
    merged: ZhikuLocalBundle;
    migrated: boolean;
    changedLocal: boolean;
  }> {
    const disk = await this.readZhikuShards();
    const merged: ZhikuLocalBundle = {
      chatMemory: mergeZhikuChatMemories(localBundle.chatMemory, disk.bundle.chatMemory),
      activityLog: mergeZhikuActivityLogs(localBundle.activityLog, disk.bundle.activityLog),
      chapterActions: mergeZhikuChapterActions(localBundle.chapterActions, disk.bundle.chapterActions),
    };

    // 清理已合并的冲突副本
    if (disk.conflictCopies.length > 0) {
      for (const cp of disk.conflictCopies) {
        await this.safeRemoveFile(cp).catch(() => {});
      }
    }

    const hasLocalData =
      localBundle.chatMemory.items.length > 0 ||
      Object.keys(localBundle.activityLog).length > 0 ||
      Object.keys(localBundle.chapterActions).length > 0;

    let migrated = false;
    if (!disk.hasAny && hasLocalData) {
      await this.saveZhikuShard("chat-memory", merged.chatMemory, true);
      await this.saveZhikuShard("activity-log", merged.activityLog, true);
      await this.saveZhikuShard("chapter-actions", merged.chapterActions, true);
      migrated = true;
    } else if (disk.hasAny) {
      // 仅当合并结果与磁盘不同时才回写对应分片（纯拉取零回写）
      if (JSON.stringify(merged.chatMemory) !== JSON.stringify(disk.bundle.chatMemory)) {
        await this.saveZhikuShard("chat-memory", merged.chatMemory);
      }
      if (JSON.stringify(merged.activityLog) !== JSON.stringify(disk.bundle.activityLog)) {
        await this.saveZhikuShard("activity-log", merged.activityLog);
      }
      if (JSON.stringify(merged.chapterActions) !== JSON.stringify(disk.bundle.chapterActions)) {
        await this.saveZhikuShard("chapter-actions", merged.chapterActions);
      }
    }

    const changedLocal =
      JSON.stringify(merged.chatMemory) !== JSON.stringify(mergeZhikuChatMemories(localBundle.chatMemory, null)) ||
      JSON.stringify(merged.activityLog) !== JSON.stringify(mergeZhikuActivityLogs(localBundle.activityLog, null)) ||
      JSON.stringify(merged.chapterActions) !== JSON.stringify(mergeZhikuChapterActions(localBundle.chapterActions, null));

    return { merged, migrated, changedLocal };
  }

  /** 外部同步检查（<dataFolder>/zhiku/*.json 变更时合并到本地并避免乒乓回写） */
  async syncZhikuFromExternal(
    localBundle: ZhikuLocalBundle,
    forceFullScan = false
  ): Promise<{ changed: boolean; merged: ZhikuLocalBundle; wroteBack: boolean }> {
    const prevHashes = new Map<string, string>();
    const zhikuPrefix = `${this.dataFolder}/zhiku/`;
    for (const [k, v] of this.lastKnownHash.entries()) {
      if (k.startsWith(zhikuPrefix)) prevHashes.set(k, v);
    }

    const disk = await this.readZhikuShards();
    if (!disk.hasAny) {
      return { changed: false, merged: localBundle, wroteBack: false };
    }

    let anyFileChanged = forceFullScan || disk.conflictCopies.length > 0;
    if (!anyFileChanged) {
      if (disk.fileHashes.size !== prevHashes.size) {
        anyFileChanged = true;
      } else {
        for (const [fp, h] of disk.fileHashes.entries()) {
          if (prevHashes.get(fp) !== h) {
            anyFileChanged = true;
            break;
          }
        }
      }
    }
    if (!anyFileChanged) {
      return { changed: false, merged: localBundle, wroteBack: false };
    }

    const merged: ZhikuLocalBundle = {
      chatMemory: mergeZhikuChatMemories(localBundle.chatMemory, disk.bundle.chatMemory),
      activityLog: mergeZhikuActivityLogs(localBundle.activityLog, disk.bundle.activityLog),
      chapterActions: mergeZhikuChapterActions(localBundle.chapterActions, disk.bundle.chapterActions),
    };

    if (disk.conflictCopies.length > 0) {
      for (const cp of disk.conflictCopies) {
        await this.safeRemoveFile(cp).catch(() => {});
      }
    }

    let wroteBack = false;
    if (JSON.stringify(merged.chatMemory) !== JSON.stringify(disk.bundle.chatMemory)) {
      const r = await this.saveZhikuShard("chat-memory", merged.chatMemory);
      if (r.written) wroteBack = true;
    }
    if (JSON.stringify(merged.activityLog) !== JSON.stringify(disk.bundle.activityLog)) {
      const r = await this.saveZhikuShard("activity-log", merged.activityLog);
      if (r.written) wroteBack = true;
    }
    if (JSON.stringify(merged.chapterActions) !== JSON.stringify(disk.bundle.chapterActions)) {
      const r = await this.saveZhikuShard("chapter-actions", merged.chapterActions);
      if (r.written) wroteBack = true;
    }

    const changed =
      forceFullScan ||
      JSON.stringify(merged.chatMemory) !== JSON.stringify(mergeZhikuChatMemories(localBundle.chatMemory, null)) ||
      JSON.stringify(merged.activityLog) !== JSON.stringify(mergeZhikuActivityLogs(localBundle.activityLog, null)) ||
      JSON.stringify(merged.chapterActions) !== JSON.stringify(mergeZhikuChapterActions(localBundle.chapterActions, null));

    return { changed, merged, wroteBack };
  }

  /** 等待所有排队中的写盘完成 */
  async flush(): Promise<void> {
    await this.writeChain;
  }
}
