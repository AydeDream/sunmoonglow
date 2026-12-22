import { Notice, normalizePath, requestUrl } from "obsidian";
import type IStarryPlugin from "./main";
import { getWorkbenchStateKey } from "./edition";
import { mergeWorkbenchStates } from "./utils/state-sync";
import {
  countCoreBusinessItems,
  mergeZhikuActivityLogs,
  mergeZhikuChapterActions,
  mergeZhikuChatMemories,
  type ZhikuLocalBundle,
} from "./utils/vault-store";
import { applyZhikuBundleToLocalStorage, readZhikuLocalBundle } from "./utils/zhiku-sync-bridge";

const ZHIKU_DATA_DIR = "智库";
const ZHIKU_JSON_FILES = [
  "books.json",
  "skills.json",
  "people.json",
  "learning.json",
  "review.json",
  "sessions.json",
  "avatars.json",
  "reading.json",
  "study.json",
  "ai-policy.json",
] as const;

const SAFE_COVER_EXT_RE = /\.(png|jpg|jpeg|webp|gif|svg)$/i;
const MAX_SINGLE_ASSET_RAW_BYTES = 2.5 * 1024 * 1024; // 原始文件上限 2.5MB（加密+base64 后 < 4MB）
const PUSH_DEBOUNCE_MS = 1800;
const POLL_INTERVAL_MS = 10 * 1000; // 前台亮屏每 10 秒轻查一次 meta（约 150 字节），切后台/锁屏自动暂停不耗电

export interface CloudEnvelope {
  v: 1;
  iv: string;
  ct: string;
}

export interface CloudHotPayload {
  schemaVersion: 1;
  savedAt: number;
  deviceId: string;
  workbench: any;
  zhikuBundle?: ZhikuLocalBundle;
  zhikuFiles?: Record<string, any>;
  /** 智慧书房 AI 配置（含服务商、模型、API Key，经本地 AES-256-GCM 加密后同步） */
  zhikuSettings?: Record<string, any>;
}

export interface CloudSyncHistoryItem {
  rev: number;
  updatedAt: number;
  deviceId: string | null;
  sizeBytes: number;
  isCurrent: boolean;
}

export type CloudSyncPhase = "idle" | "syncing" | "synced" | "offline" | "error";

export interface CloudSyncStatus {
  phase: CloudSyncPhase;
  rev: number;
  lastSyncAt: number;
  message: string;
  assetSummary?: string;
}

// === 纯 Web Crypto 加密与安全 Base64 工具（桌面端 & 手机/平板全平台原生兼容） ===

export function bytesToBase64(bytes: Uint8Array): string {
  const CHUNK = 0x8000;
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i += CHUNK) {
    const slice = bytes.subarray(i, i + CHUNK);
    let s = "";
    for (let j = 0; j < slice.length; j++) {
      s += String.fromCharCode(slice[j]);
    }
    parts.push(s);
  }
  return btoa(parts.join(""));
}

export function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

export async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const buf = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  const digest = await crypto.subtle.digest("SHA-256", buf);
  const arr = new Uint8Array(digest);
  let hex = "";
  for (let i = 0; i < arr.length; i++) {
    hex += arr[i].toString(16).padStart(2, "0");
  }
  return hex;
}

export async function deriveCloudAesKey(syncId: string, syncSalt: string): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    enc.encode(`sunmoonglow-cloud-v1:${syncId}`),
    "PBKDF2",
    false,
    ["deriveKey"]
  );
  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: enc.encode(`salt:${syncSalt}`),
      iterations: 60000,
      hash: "SHA-256",
    },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

export async function encryptBytesEnvelope(plain: Uint8Array, key: CryptoKey): Promise<CloudEnvelope> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const buf = plain.buffer.slice(plain.byteOffset, plain.byteOffset + plain.byteLength) as ArrayBuffer;
  const ctBuf = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, buf);
  return {
    v: 1,
    iv: bytesToBase64(iv),
    ct: bytesToBase64(new Uint8Array(ctBuf)),
  };
}

export async function decryptBytesEnvelope(envelope: CloudEnvelope, key: CryptoKey): Promise<Uint8Array> {
  if (!envelope || envelope.v !== 1 || !envelope.iv || !envelope.ct) {
    throw new Error("无效的云端密文格式");
  }
  const iv = base64ToBytes(envelope.iv);
  const ct = base64ToBytes(envelope.ct);
  const ivBuf = iv.buffer.slice(iv.byteOffset, iv.byteOffset + iv.byteLength) as ArrayBuffer;
  const ctBuf = ct.buffer.slice(ct.byteOffset, ct.byteOffset + ct.byteLength) as ArrayBuffer;
  const plainBuf = await crypto.subtle.decrypt({ name: "AES-GCM", iv: new Uint8Array(ivBuf) }, key, ctBuf);
  return new Uint8Array(plainBuf);
}

export async function encryptJsonEnvelope(data: any, key: CryptoKey): Promise<CloudEnvelope> {
  const bytes = new TextEncoder().encode(JSON.stringify(data));
  return encryptBytesEnvelope(bytes, key);
}

export async function decryptJsonEnvelope<T = any>(envelope: CloudEnvelope, key: CryptoKey): Promise<T> {
  const bytes = await decryptBytesEnvelope(envelope, key);
  return JSON.parse(new TextDecoder().decode(bytes)) as T;
}

// === 数据清洗与跨端智能合并（纯函数，可直接单测） ===

export function sanitizeWorkbenchForCloud(raw: any): any {
  if (!raw || typeof raw !== "object") return null;
  const copy = { ...raw };
  // 绝对不上传任何授权凭据或敏感本地连接信息
  delete copy.riyueLicense;
  delete copy.token;
  delete copy.licenseCode;
  delete copy.deviceId;
  delete copy.serverUrl;
  delete copy.hardwareAnchor;
  return copy;
}

/** 计算热数据内容的稳定指纹（忽略 savedAt / deviceId 等易变元信息），彻底杜绝多端拉取后再无意义回推的乒乓循环 */
export function computeHotPayloadSignature(payload: CloudHotPayload | null | undefined): string {
  if (!payload || typeof payload !== "object") return "";
  const wb = payload.workbench && typeof payload.workbench === "object" ? { ...payload.workbench } : null;
  if (wb) {
    delete wb.savedAt;
    delete wb.lastSavedAt;
    delete wb.syncSeq;
  }
  const canonical = {
    workbench: wb,
    zhikuBundle: payload.zhikuBundle || null,
    zhikuFiles: payload.zhikuFiles || null,
    zhikuSettings: payload.zhikuSettings || null,
  };
  try {
    return JSON.stringify(canonical);
  } catch (_) {
    return "";
  }
}

function getEntityTs(item: any): number {
  if (!item || typeof item !== "object") return 0;
  const t = Number(item.updatedAt ?? item.updated ?? item.ts ?? item.createdAt ?? item.addedAt ?? 0);
  return Number.isFinite(t) && t > 0 ? t : 0;
}

function mergeArrayById(localArr: any[], remoteArr: any[]): any[] {
  const map = new Map<string, any>();
  const noId: any[] = [];
  for (const item of remoteArr) {
    if (item && typeof item === "object" && item.id != null) {
      map.set(String(item.id), item);
    } else if (item != null) {
      noId.push(item);
    }
  }
  for (const item of localArr) {
    if (item && typeof item === "object" && item.id != null) {
      const id = String(item.id);
      const existing = map.get(id);
      if (!existing) {
        map.set(id, item);
      } else {
        const lt = getEntityTs(item);
        const rt = getEntityTs(existing);
        if (lt >= rt) {
          map.set(id, item);
        }
      }
    } else if (item != null && !noId.some((x) => JSON.stringify(x) === JSON.stringify(item))) {
      noId.push(item);
    }
  }
  return [...map.values(), ...noId];
}

export function mergeZhikuFiles(
  localFiles: Record<string, any> | undefined,
  remoteFiles: Record<string, any> | undefined,
  localSavedAt = 0,
  remoteSavedAt = 0
): Record<string, any> {
  const out: Record<string, any> = {};
  const keys = new Set([
    ...Object.keys(remoteFiles || {}),
    ...Object.keys(localFiles || {}),
  ]);
  for (const name of keys) {
    const lv = localFiles?.[name];
    const rv = remoteFiles?.[name];
    if (lv == null) {
      if (rv != null) out[name] = rv;
      continue;
    }
    if (rv == null) {
      out[name] = lv;
      continue;
    }
    if (Array.isArray(lv) && Array.isArray(rv)) {
      out[name] = mergeArrayById(lv, rv);
      continue;
    }
    if (typeof lv === "object" && typeof rv === "object" && !Array.isArray(lv) && !Array.isArray(rv)) {
      // 像 books.json 可能是 { books: [...] } 或直接对象映射
      const mergedObj: Record<string, any> = { ...(localSavedAt >= remoteSavedAt ? rv : lv) };
      const allSubKeys = new Set([...Object.keys(rv), ...Object.keys(lv)]);
      for (const sk of allSubKeys) {
        const a = lv[sk];
        const b = rv[sk];
        if (Array.isArray(a) && Array.isArray(b)) {
          mergedObj[sk] = mergeArrayById(a, b);
        } else if (a == null) {
          mergedObj[sk] = b;
        } else if (b == null) {
          mergedObj[sk] = a;
        } else {
          const lt = getEntityTs(a) || localSavedAt;
          const rt = getEntityTs(b) || remoteSavedAt;
          mergedObj[sk] = lt >= rt ? a : b;
        }
      }
      out[name] = mergedObj;
      continue;
    }
    out[name] = localSavedAt >= remoteSavedAt ? lv : rv;
  }
  return out;
}

export function mergeZhikuSettings(
  localSettings: Record<string, any> | undefined,
  remoteSettings: Record<string, any> | undefined,
  localSavedAt = 0,
  remoteSavedAt = 0
): Record<string, any> | undefined {
  if (!localSettings && !remoteSettings) return undefined;
  if (!localSettings) return { ...remoteSettings };
  if (!remoteSettings) return { ...localSettings };

  const localHasKey = Boolean(String(localSettings.apiKey || "").trim());
  const remoteHasKey = Boolean(String(remoteSettings.apiKey || "").trim());

  // 合并各服务商的 API Key 映射：保留双方所有非空 Key，同服务商以较新端为准
  const mergedKeys: Record<string, string> = {};
  const olderKeys = localSavedAt >= remoteSavedAt ? remoteSettings.backendApiKeys : localSettings.backendApiKeys;
  const newerKeys = localSavedAt >= remoteSavedAt ? localSettings.backendApiKeys : remoteSettings.backendApiKeys;
  for (const src of [olderKeys, newerKeys]) {
    if (src && typeof src === "object") {
      for (const [k, v] of Object.entries(src)) {
        const s = String(v || "").trim();
        if (s) mergedKeys[k] = s;
      }
    }
  }

  // 若一端空白（新设备）而另一端已配置 API Key，优先采用已配置的那一端，避免空配置冲掉有效 Key
  const preferLocal =
    localHasKey && !remoteHasKey
      ? true
      : !localHasKey && remoteHasKey
        ? false
        : localSavedAt >= remoteSavedAt;

  const base = preferLocal ? { ...remoteSettings, ...localSettings } : { ...localSettings, ...remoteSettings };
  base.backendApiKeys = mergedKeys;
  if (!String(base.apiKey || "").trim() && base.backend && mergedKeys[base.backend]) {
    base.apiKey = mergedKeys[base.backend];
  }
  return base;
}

export function mergeCloudHotPayloads(
  local: CloudHotPayload | null,
  remote: CloudHotPayload | null
): CloudHotPayload | null {
  if (!local && !remote) return null;
  if (!local) return remote;
  if (!remote) return local;

  const mergedWorkbench =
    local.workbench && remote.workbench
      ? mergeWorkbenchStates(local.workbench, remote.workbench)
      : local.workbench || remote.workbench;

  let mergedZhikuBundle: ZhikuLocalBundle | undefined;
  if (local.zhikuBundle && remote.zhikuBundle) {
    mergedZhikuBundle = {
      chatMemory: mergeZhikuChatMemories(local.zhikuBundle.chatMemory, remote.zhikuBundle.chatMemory),
      activityLog: mergeZhikuActivityLogs(local.zhikuBundle.activityLog, remote.zhikuBundle.activityLog),
      chapterActions: mergeZhikuChapterActions(local.zhikuBundle.chapterActions, remote.zhikuBundle.chapterActions),
    };
  } else {
    mergedZhikuBundle = local.zhikuBundle || remote.zhikuBundle;
  }

  const mergedZhikuFiles = mergeZhikuFiles(
    local.zhikuFiles,
    remote.zhikuFiles,
    local.savedAt || 0,
    remote.savedAt || 0
  );

  const mergedZhikuSettings = mergeZhikuSettings(
    local.zhikuSettings,
    remote.zhikuSettings,
    local.savedAt || 0,
    remote.savedAt || 0
  );

  return {
    schemaVersion: 1,
    savedAt: Math.max(local.savedAt || 0, remote.savedAt || 0, Date.now()),
    deviceId: local.deviceId || remote.deviceId,
    workbench: sanitizeWorkbenchForCloud(mergedWorkbench),
    zhikuBundle: mergedZhikuBundle,
    zhikuFiles: mergedZhikuFiles,
    zhikuSettings: mergedZhikuSettings,
  };
}

// === 客户端云同步管理器 ===

export class CloudSyncManager {
  private plugin: IStarryPlugin;
  private status: CloudSyncStatus;
  private listeners = new Set<(st: CloudSyncStatus) => void>();
  private keyCache: { cacheKey: string; cryptoKey: CryptoKey } | null = null;
  private syncInFlight: Promise<void> | null = null;
  private pendingPush = false;
  /** 断网或异常导致本机改动尚未推送成功时置 true，联网后自动补推 */
  private hasPendingLocalChanges = false;
  /** 最近一次与云端达成一致时的内容指纹，避免无实质改动重复上传 */
  private lastSyncedSig = "";
  private pushTimer: number | null = null;
  private pollTimer: number | null = null;
  private isApplyingRemote = false;
  private destroyed = false;

  private boundOnVisibilityChange = () => {
    if (document.visibilityState === "visible" && this.isEnabled()) {
      void this.syncNow({ silent: true, pushLocal: this.hasPendingLocalChanges });
    }
  };
  private boundOnOnline = () => {
    if (this.isEnabled()) {
      void this.syncNow({ silent: true, pushLocal: this.hasPendingLocalChanges });
    }
  };

  constructor(plugin: IStarryPlugin) {
    this.plugin = plugin;
    this.status = {
      phase: "idle",
      rev: plugin.workbenchSettings?.cloudSyncRev || 0,
      lastSyncAt: plugin.workbenchSettings?.cloudSyncLastAt || 0,
      message: plugin.workbenchSettings?.cloudSyncEnabled ? "等待同步" : "未开启",
    };
  }

  isEnabled(): boolean {
    return Boolean(this.plugin.workbenchSettings?.cloudSyncEnabled);
  }

  getStatus(): CloudSyncStatus {
    return { ...this.status };
  }

  onStatusChange(cb: (st: CloudSyncStatus) => void): () => void {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }

  private setStatus(partial: Partial<CloudSyncStatus>): void {
    this.status = { ...this.status, ...partial };
    for (const cb of this.listeners) {
      try {
        cb(this.getStatus());
      } catch (_) {}
    }
  }

  start(): void {
    if (this.destroyed) return;
    document.addEventListener("visibilitychange", this.boundOnVisibilityChange);
    window.addEventListener("online", this.boundOnOnline);
    this.restartPollTimer();
    if (this.isEnabled()) {
      window.setTimeout(() => {
        if (!this.destroyed && this.isEnabled()) {
          void this.syncNow({ silent: true });
        }
      }, 2500);
    }
  }

  destroy(): void {
    this.destroyed = true;
    document.removeEventListener("visibilitychange", this.boundOnVisibilityChange);
    window.removeEventListener("online", this.boundOnOnline);
    if (this.pushTimer !== null) {
      window.clearTimeout(this.pushTimer);
      this.pushTimer = null;
    }
    if (this.pollTimer !== null) {
      window.clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
    this.listeners.clear();
  }

  restartPollTimer(): void {
    if (this.pollTimer !== null) {
      window.clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
    if (!this.isEnabled() || this.destroyed) return;
    this.pollTimer = window.setInterval(() => {
      if (!this.destroyed && this.isEnabled() && document.visibilityState === "visible") {
        void this.syncNow({ silent: true, pushLocal: this.hasPendingLocalChanges });
      }
    }, POLL_INTERVAL_MS);
  }

  /** 本地业务数据落盘时调用，防抖触发自动云推送（远端回填期间自动屏蔽，防死循环） */
  notifyLocalChange(): void {
    if (this.destroyed || this.isApplyingRemote || !this.isEnabled()) return;
    this.pendingPush = true;
    this.hasPendingLocalChanges = true;
    if (this.pushTimer !== null) {
      window.clearTimeout(this.pushTimer);
    }
    this.pushTimer = window.setTimeout(() => {
      this.pushTimer = null;
      if (!this.destroyed && this.isEnabled()) {
        void this.syncNow({ silent: true, pushLocal: true });
      }
    }, PUSH_DEBOUNCE_MS);
  }

  private getAuthCredentials(): { serverUrl: string; code: string; deviceId: string; hardwareAnchor: string } | null {
    const lm = this.plugin.licenseManager;
    if (!lm) return null;
    const lic = lm.getLicenseData();
    const code = String(lic.licenseCode || "").trim();
    if (!code) return null;
    return {
      serverUrl: lm.getServerUrl().replace(/\/+$/, ""),
      code,
      deviceId: lm.getDeviceId(),
      hardwareAnchor: String(lic.hardwareAnchor || ""),
    };
  }

  private async postApi(endpoint: string, extraBody: Record<string, any> = {}): Promise<{ status: number; data: any }> {
    const auth = this.getAuthCredentials();
    if (!auth) {
      throw new Error("请先输入授权码激活插件后再开启云同步");
    }
    const resp = await requestUrl({
      url: `${auth.serverUrl}${endpoint}`,
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: auth.code,
        deviceId: auth.deviceId,
        hardwareAnchor: auth.hardwareAnchor,
        ...extraBody,
      }),
      throw: false,
    });
    let data: any = {};
    try {
      data = resp.json ?? JSON.parse(resp.text || "{}");
    } catch (_) {
      data = { success: false, message: resp.text || `HTTP ${resp.status}` };
    }
    return { status: resp.status, data };
  }

  private async getCryptoKey(syncId: string, syncSalt: string): Promise<CryptoKey> {
    const cacheKey = `${syncId}:${syncSalt}`;
    if (this.keyCache && this.keyCache.cacheKey === cacheKey) {
      return this.keyCache.cryptoKey;
    }
    const cryptoKey = await deriveCloudAesKey(syncId, syncSalt);
    this.keyCache = { cacheKey, cryptoKey };
    return cryptoKey;
  }

  private async collectLocalHotPayload(): Promise<CloudHotPayload> {
    const stateKey = getWorkbenchStateKey(this.plugin.app);
    let wb: any = null;
    try {
      const raw = localStorage.getItem(stateKey);
      if (raw) wb = JSON.parse(raw);
    } catch (_) {}
    if (!wb) {
      try {
        const sharded = await this.plugin.vaultStore.readAllShards();
        if (sharded?.state) wb = sharded.state;
      } catch (_) {}
    }

    const includeZhiku = this.plugin.workbenchSettings?.cloudSyncIncludeZhiku !== false;
    let zhikuBundle: ZhikuLocalBundle | undefined;
    let zhikuFiles: Record<string, any> | undefined;
    let zhikuSettings: Record<string, any> | undefined;

    if (includeZhiku) {
      zhikuBundle = readZhikuLocalBundle();
      if (this.plugin.settings && typeof this.plugin.settings === "object") {
        const sCopy: Record<string, any> = { ...this.plugin.settings };
        if (!this.plugin.workbenchSettings?.cloudSyncIncludeApiKey) {
          delete sCopy.apiKey;
          delete sCopy.backendApiKeys;
        }
        zhikuSettings = sCopy;
      }
      zhikuFiles = {};
      const adapter = this.plugin.app.vault.adapter;
      for (const name of ZHIKU_JSON_FILES) {
        const p = normalizePath(`${ZHIKU_DATA_DIR}/${name}`);
        try {
          if (await adapter.exists(p)) {
            const txt = await adapter.read(p);
            if (txt && txt.trim()) {
              zhikuFiles[name] = JSON.parse(txt);
            }
          }
        } catch (_) {}
      }
    }

    return {
      schemaVersion: 1,
      savedAt: Date.now(),
      deviceId: this.plugin.licenseManager.getDeviceId(),
      workbench: sanitizeWorkbenchForCloud(wb),
      zhikuBundle,
      zhikuFiles,
      zhikuSettings,
    };
  }

  private async applyRemotePayloadLocally(payload: CloudHotPayload): Promise<void> {
    this.isApplyingRemote = true;
    try {
      const adapter = this.plugin.app.vault.adapter;

      if (payload.workbench && typeof payload.workbench === "object") {
        const stateKey = getWorkbenchStateKey(this.plugin.app);
        const cleanWb = sanitizeWorkbenchForCloud(payload.workbench);
        const str = JSON.stringify(cleanWb);
        localStorage.setItem(stateKey, str);
        await this.plugin.vaultStore.saveState(cleanWb, { force: true, allowShrink: true, writeMeta: true });
        const backupPath = normalizePath(`${this.plugin.app.vault.configDir}/plugins/${this.plugin.manifest.id}/workbench-backup.json`);
        await adapter.write(backupPath, str);
        window.dispatchEvent(new CustomEvent("riyue-external-state-sync", { detail: cleanWb }));
      }

      if (this.plugin.workbenchSettings?.cloudSyncIncludeZhiku !== false) {
        if (payload.zhikuBundle) {
          applyZhikuBundleToLocalStorage(payload.zhikuBundle);
          await this.plugin.vaultStore.saveZhikuShard("chat-memory", payload.zhikuBundle.chatMemory);
          await this.plugin.vaultStore.saveZhikuShard("activity-log", payload.zhikuBundle.activityLog);
          await this.plugin.vaultStore.saveZhikuShard("chapter-actions", payload.zhikuBundle.chapterActions);
        }

        if (payload.zhikuSettings && typeof payload.zhikuSettings === "object" && this.plugin.settings) {
          const incomingSettings: Record<string, any> = { ...payload.zhikuSettings };
          if (!this.plugin.workbenchSettings?.cloudSyncIncludeApiKey) {
            // 未开启同步 API Key 时，保留本机已填的 Key 不被覆盖，也不导入云端 Key
            delete incomingSettings.apiKey;
            delete incomingSettings.backendApiKeys;
          }
          Object.assign(this.plugin.settings, incomingSettings);
          const rawData = (await this.plugin.loadData()) || {};
          await this.plugin.saveData({ ...rawData, zhikuSettings: this.plugin.settings });
        }

        if (payload.zhikuFiles && typeof payload.zhikuFiles === "object") {
          const dir = normalizePath(ZHIKU_DATA_DIR);
          if (!(await adapter.exists(dir))) {
            await adapter.mkdir(dir);
          }
          for (const [name, content] of Object.entries(payload.zhikuFiles)) {
            if (!ZHIKU_JSON_FILES.includes(name as any)) continue;
            const p = normalizePath(`${ZHIKU_DATA_DIR}/${name}`);
            try {
              await adapter.write(p, JSON.stringify(content, null, 2));
            } catch (_) {}
          }
        }
      }
    } finally {
      window.setTimeout(() => {
        this.isApplyingRemote = false;
      }, 600);
    }
  }

  private async persistSyncMeta(rev: number, ts: number): Promise<void> {
    this.plugin.workbenchSettings.cloudSyncRev = rev;
    this.plugin.workbenchSettings.cloudSyncLastAt = ts;
    await this.plugin.saveWorkbenchSettings();
  }

  /** 执行一次完整云同步（含热数据双向合并 + 书房原文与封面增量同步） */
  async syncNow(opts: { silent?: boolean; pushLocal?: boolean; syncAssets?: boolean } = {}): Promise<void> {
    if (this.syncInFlight) {
      if (opts.pushLocal) this.pendingPush = true;
      return this.syncInFlight;
    }
    const run = this.doSyncNow(opts).finally(() => {
      this.syncInFlight = null;
      if (this.pendingPush && !this.destroyed && this.isEnabled()) {
        this.pendingPush = false;
        void this.syncNow({ silent: true, pushLocal: true });
      }
    });
    this.syncInFlight = run;
    return run;
  }

  private async doSyncNow(opts: { silent?: boolean; pushLocal?: boolean; syncAssets?: boolean }): Promise<void> {
    const auth = this.getAuthCredentials();
    if (!auth) {
      this.setStatus({ phase: "error", message: "未激活授权码，无法云同步" });
      if (!opts.silent) new Notice("⚠️ 请先激活授权码后再使用云同步");
      return;
    }

    this.setStatus({ phase: "syncing", message: "正在连接云端检查版本..." });

    try {
      const metaRes = await this.postApi("/api/sync/meta");
      if (metaRes.status === 401) {
        const msg = metaRes.data?.message || "授权校验未通过";
        this.setStatus({ phase: "error", message: msg });
        if (!opts.silent) new Notice(`❌ 云同步授权校验失败：${msg}`);
        return;
      }
      if (metaRes.status !== 200 || !metaRes.data?.success) {
        throw new Error(metaRes.data?.message || `服务器返回 ${metaRes.status}`);
      }

      const { syncId, syncSalt, rev: remoteRev } = metaRes.data;
      const key = await this.getCryptoKey(syncId, syncSalt);
      let localRev = Number(this.plugin.workbenchSettings.cloudSyncRev) || 0;
      const localPayload = await this.collectLocalHotPayload();
      const localItemCount = countCoreBusinessItems(localPayload.workbench);

      let workingPayload: CloudHotPayload = localPayload;
      let needPush = Boolean(opts.pushLocal || this.hasPendingLocalChanges);
      let remoteSig = "";

      // 场景 1：云端有更新（或本机首次开启同步 localRev === 0 且云端已有数据）→ 先拉取并智能合并
      if (remoteRev > 0 && remoteRev !== localRev) {
        this.setStatus({ phase: "syncing", message: "正在拉取云端最新数据..." });
        const pullRes = await this.postApi("/api/sync/pull");
        if (pullRes.status !== 200 || !pullRes.data?.success) {
          throw new Error(pullRes.data?.message || "拉取云端数据失败");
        }
        if (pullRes.data.envelope) {
          const remotePayload = await decryptJsonEnvelope<CloudHotPayload>(pullRes.data.envelope, key);
          remoteSig = computeHotPayloadSignature(remotePayload);
          if (localRev === 0 && localItemCount === 0 && !Object.keys(localPayload.zhikuFiles || {}).length) {
            // 全新空白设备：直接采用云端数据，避免覆盖云端
            workingPayload = remotePayload;
            needPush = false;
          } else {
            workingPayload = mergeCloudHotPayloads(localPayload, remotePayload) || remotePayload;
            const mergedSig = computeHotPayloadSignature(workingPayload);
            // 仅当合并后确实包含云端尚无的本地改动时才回推，彻底杜绝多端互相乒乓推送
            needPush = Boolean(mergedSig && remoteSig && mergedSig !== remoteSig);
          }
          await this.applyRemotePayloadLocally(workingPayload);
          localRev = Number(pullRes.data.rev) || remoteRev;
          if (!needPush) {
            this.lastSyncedSig = remoteSig || computeHotPayloadSignature(workingPayload);
          }
          await this.persistSyncMeta(localRev, Date.now());
        }
      } else if (remoteRev === 0 && (localItemCount > 0 || Object.keys(localPayload.zhikuFiles || {}).length > 0)) {
        // 云端为空且本机有数据 → 首次初始化推送
        needPush = true;
      }

      // 若本次要推送的内容与上次已同步完全一致（且云端版本未变），跳过无意义上传
      if (needPush && remoteRev > 0 && remoteRev === localRev) {
        const curSig = computeHotPayloadSignature(workingPayload);
        if (curSig && this.lastSyncedSig && curSig === this.lastSyncedSig) {
          needPush = false;
        }
      }

      // 场景 2：需要推送本地变更（带乐观锁重试，最多 3 次防并发冲突）
      if (needPush) {
        let attempts = 0;
        let baseRev = localRev;
        while (attempts < 3) {
          attempts++;
          this.setStatus({ phase: "syncing", message: "正在加密上传本地数据..." });
          const envelope = await encryptJsonEnvelope(workingPayload, key);
          const pushRes = await this.postApi("/api/sync/push", {
            baseRev,
            envelope,
            summary: {
              items: countCoreBusinessItems(workingPayload.workbench),
              zhikuFiles: Object.keys(workingPayload.zhikuFiles || {}).length,
            },
          });

          if (pushRes.status === 200 && pushRes.data?.success) {
            localRev = Number(pushRes.data.rev) || baseRev + 1;
            this.lastSyncedSig = computeHotPayloadSignature(workingPayload);
            await this.persistSyncMeta(localRev, Date.now());
            break;
          }

          if (pushRes.status === 409 && pushRes.data?.conflict) {
            // 并发冲突：拉取最新云端快照重新合并后重试
            const pullAgain = await this.postApi("/api/sync/pull");
            if (pullAgain.status === 200 && pullAgain.data?.envelope) {
              const latestRemote = await decryptJsonEnvelope<CloudHotPayload>(pullAgain.data.envelope, key);
              const latestSig = computeHotPayloadSignature(latestRemote);
              workingPayload = mergeCloudHotPayloads(workingPayload, latestRemote) || latestRemote;
              const mergedSig = computeHotPayloadSignature(workingPayload);
              await this.applyRemotePayloadLocally(workingPayload);
              baseRev = Number(pullAgain.data.rev) || Number(pushRes.data.currentRev) || baseRev;
              if (mergedSig && latestSig && mergedSig === latestSig) {
                localRev = baseRev;
                this.lastSyncedSig = latestSig;
                await this.persistSyncMeta(localRev, Date.now());
                break;
              }
              continue;
            }
          }

          throw new Error(pushRes.data?.message || `上传失败（HTTP ${pushRes.status}）`);
        }
      }

      // 场景 3：书房静态资源增量同步（原文 .txt + 书籍封皮 covers/*）
      let assetSummary = "";
      if (
        this.plugin.workbenchSettings?.cloudSyncIncludeZhiku !== false &&
        (opts.syncAssets !== false)
      ) {
        const assetRes = await this.syncZhikuAssets(key);
        if (assetRes.uploaded > 0 || assetRes.downloaded > 0) {
          assetSummary = `书房资源 +${assetRes.uploaded}上传 / +${assetRes.downloaded}下载`;
        }
      }

      const now = Date.now();
      this.hasPendingLocalChanges = false;
      await this.persistSyncMeta(localRev, now);
      this.setStatus({
        phase: "synced",
        rev: localRev,
        lastSyncAt: now,
        message: "已同步",
        assetSummary,
      });
      if (!opts.silent) {
        new Notice(`☁️ 云同步完成${assetSummary ? `（${assetSummary}）` : ""}`);
      }
    } catch (err: any) {
      if (opts.pushLocal) {
        this.hasPendingLocalChanges = true;
      }
      const msg = String(err?.message || err || "网络连接异常");
      const isNetErr = /failed to fetch|network|enotfound|econnrefused|timeout|offline/i.test(msg);
      const offlineMsg = this.hasPendingLocalChanges
        ? "离线模式（有未上传改动，联网后自动补同步）"
        : "离线模式（联网后自动补同步）";
      this.setStatus({
        phase: isNetErr ? "offline" : "error",
        message: isNetErr ? offlineMsg : msg,
      });
      if (!opts.silent) {
        new Notice(`⚠️ 云同步暂未完成：${msg}`);
      }
    }
  }

  /** 增量同步智库原文（sources/*.txt）与书籍封皮（covers/*） */
  private async syncZhikuAssets(key: CryptoKey): Promise<{ uploaded: number; downloaded: number }> {
    const adapter = this.plugin.app.vault.adapter;
    const listRes = await this.postApi("/api/sync/assets/list");
    if (listRes.status !== 200 || !listRes.data?.success) {
      return { uploaded: 0, downloaded: 0 };
    }
    const remoteAssets: Record<string, { hash: string; size: number; updatedAt: number }> =
      listRes.data.assets || {};

    // 1. 扫描本地 sources/*.txt 与 covers/*
    const localMap = new Map<string, { fullPath: string; bytes: Uint8Array; hash: string }>();
    const scanDirs = [
      { sub: "sources", test: (f: string) => f.endsWith(".txt") },
      { sub: "covers", test: (f: string) => SAFE_COVER_EXT_RE.test(f) },
    ];
    for (const { sub, test } of scanDirs) {
      const dirPath = normalizePath(`${ZHIKU_DATA_DIR}/${sub}`);
      if (!(await adapter.exists(dirPath))) continue;
      try {
        const listed = await adapter.list(dirPath);
        for (const fullPath of listed.files || []) {
          const base = fullPath.split("/").pop() || "";
          if (!base || !test(base)) continue;
          const relKey = `${sub}/${base}`;
          try {
            const ab = await adapter.readBinary(fullPath);
            if (ab.byteLength === 0 || ab.byteLength > MAX_SINGLE_ASSET_RAW_BYTES) continue;
            const bytes = new Uint8Array(ab);
            const hash = await sha256Hex(bytes);
            localMap.set(relKey, { fullPath, bytes, hash });
          } catch (_) {}
        }
      } catch (_) {}
    }

    let uploaded = 0;
    let downloaded = 0;

    // 2. 增量上传本地新增或已修改的资源
    for (const [relKey, info] of localMap.entries()) {
      const rem = remoteAssets[relKey];
      if (rem && rem.hash === info.hash) continue;
      this.setStatus({ phase: "syncing", message: `正在上传书房资源：${relKey}...` });
      try {
        const envelope = await encryptBytesEnvelope(info.bytes, key);
        const up = await this.postApi("/api/sync/assets/push", {
          key: relKey,
          hash: info.hash,
          envelope,
        });
        if (up.status === 200 && up.data?.success) {
          uploaded++;
        }
      } catch (_) {}
    }

    // 3. 增量下载本机缺失的云端资源
    for (const [relKey] of Object.entries(remoteAssets)) {
      if (localMap.has(relKey)) continue;
      this.setStatus({ phase: "syncing", message: `正在下载书房资源：${relKey}...` });
      try {
        const down = await this.postApi("/api/sync/assets/pull", { key: relKey });
        if (down.status === 200 && down.data?.success && down.data?.envelope) {
          const plainBytes = await decryptBytesEnvelope(down.data.envelope, key);
          const subDir = normalizePath(`${ZHIKU_DATA_DIR}/${relKey.split("/")[0]}`);
          if (!(await adapter.exists(subDir))) {
            await adapter.mkdir(subDir);
          }
          const targetPath = normalizePath(`${ZHIKU_DATA_DIR}/${relKey}`);
          const ab = plainBytes.buffer.slice(plainBytes.byteOffset, plainBytes.byteOffset + plainBytes.byteLength) as ArrayBuffer;
          await adapter.writeBinary(targetPath, ab);
          downloaded++;
        }
      } catch (_) {}
    }

    return { uploaded, downloaded };
  }

  /** 拉取云端最近历史快照列表（最多 5 个历史版本 + 当前版本） */
  async listHistory(): Promise<CloudSyncHistoryItem[]> {
    const res = await this.postApi("/api/sync/history");
    if (res.status !== 200 || !res.data?.success) {
      throw new Error(res.data?.message || "获取云端历史版本失败");
    }
    return Array.isArray(res.data.items) ? res.data.items : [];
  }

  /** 从指定历史版本号恢复数据到本地并生成新版本 */
  async restoreFromHistory(targetRev: number): Promise<void> {
    this.setStatus({ phase: "syncing", message: `正在恢复历史快照 v${targetRev}...` });
    const res = await this.postApi("/api/sync/restore", { rev: targetRev });
    if (res.status !== 200 || !res.data?.success || !res.data?.envelope) {
      throw new Error(res.data?.message || "拉取历史快照失败");
    }
    const key = await this.getCryptoKey(res.data.syncId, res.data.syncSalt);
    const restored = await decryptJsonEnvelope<CloudHotPayload>(res.data.envelope, key);
    await this.applyRemotePayloadLocally(restored);
    this.setStatus({
      phase: "synced",
      lastSyncAt: Date.now(),
      message: `已恢复至历史版本 v${targetRev}`,
    });
    new Notice(`🎉 已从云端历史快照 v${targetRev} 恢复本地数据！`, 6000);
  }
}
