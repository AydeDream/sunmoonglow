import { Notice, Platform, requestUrl } from "obsidian";
import nacl from "tweetnacl";
import type IStarryPlugin from "./main";
import { DEFAULT_SERVER_URL, getCandidateServerUrls } from "./edition";

export interface RiyueLicenseData {
  isActivated: boolean;
  licenseCode: string;
  deviceId: string;
  hardwareAnchor?: string;
  token: string;
  activatedAt: string; // e.g. "2026-11-09 11:20"
  expiresAt: string;   // e.g. "2027-11-09 11:20" (1年有效期)
  duration: string;    // "1年 (365天)"
  planType?: 'month' | 'quarter' | 'half_year' | 'year' | 'lifetime' | string;
  planName?: string;
  serverUrl: string;
  status?: "active" | "disabled" | "unbound" | "unused";
  freezeReason?: string;
  lastVerifiedAt?: string;
  lastActiveTimestamp?: number; // 毫秒单调时间戳（防本地系统时钟回拨作弊）
  unbindCount?: number;
  maxUnbinds?: number;
  remainingUnbinds?: number;
  /** 当前授权码已绑定设备数量与上限（默认 3 台：电脑 + 平板 + 手机） */
  boundDeviceCount?: number;
  maxDevices?: number;
  boundDevices?: string[];
  /** 历史"本地地址 → 正式地址"迁移是否已执行过（只迁一次，之后允许手动切回本地调试） */
  serverUrlMigrated?: boolean;
}

/**
 * 根据授权数据推断展示名称（年度VIP版 / 30天月度版 / 3天体验版）
 */
export function getPlanDisplayName(lic: Pick<RiyueLicenseData, "planType" | "duration">): { name: string; isTrial: boolean; isLifetime: boolean } {
  if (lic.planType === "trial_3d" || lic.duration?.includes("3天") || lic.duration?.includes("三天") || lic.duration?.includes("3d")) {
    return { name: "3天体验版", isTrial: true, isLifetime: false };
  }
  if (lic.planType === "month" || lic.duration?.includes("30天") || lic.duration?.includes("月度")) {
    return { name: "30天月度版", isTrial: false, isLifetime: false };
  }
  return { name: "年度VIP版", isTrial: false, isLifetime: false };
}

export const RIYUE_SERVER_PUBLIC_KEY = "MCowBQYDK2VwAyEACDfAndNGBEKbm/p+EWVNkkcaH7Qlw5laID8wwDrU0FM=";

/** 受信任的授权公钥池（包含正式云端公钥与本地调试公钥，防由于服务器重置公钥导致的签名拦截） */
export const RIYUE_TRUSTED_PUBLIC_KEYS = [
  "MCowBQYDK2VwAyEACDfAndNGBEKbm/p+EWVNkkcaH7Qlw5laID8wwDrU0FM=", // 线上阿里云生产公钥 (psytt.cn)
  "MCowBQYDK2VwAyEAKG0Ld5KtvtLcgQBT2KOF6+YHkxrQvfuTb/j37GFrb/A="  // 本地备用调试公钥
];

function getNodeCrypto(): any {
  try {
    if (typeof (window as any)?.require === "function") {
      return (window as any).require("crypto");
    }
  } catch (_) {}
  try {
    if (typeof require === "function") {
      return require("crypto");
    }
  } catch (_) {}
  return null;
}

/** 桌面系统安装标识的摘要；只在本机计算，原始系统 ID 不上传。虚拟机克隆仍可能复制该标识。 */
let cachedHardwareAnchor: string | null | undefined;
function getHardwareAnchor(): string | null {
  if (cachedHardwareAnchor !== undefined) return cachedHardwareAnchor;
  cachedHardwareAnchor = null;
  try {
    const nodeRequire = typeof (window as any)?.require === "function" ? (window as any).require : require;
    const crypto = nodeRequire("crypto");
    const os = nodeRequire("os");
    const cp = nodeRequire("child_process");
    let raw = "";
    if (os.platform() === "darwin") {
      const out = cp.execFileSync("/usr/sbin/ioreg", ["-rd1", "-c", "IOPlatformExpertDevice"], { encoding: "utf8", timeout: 2000 });
      raw = out.match(/"IOPlatformUUID"\s*=\s*"([^"]+)"/)?.[1] || "";
    } else if (os.platform() === "win32") {
      raw = String(cp.execFileSync("powershell.exe", ["-NoProfile", "-Command", "(Get-CimInstance Win32_ComputerSystemProduct).UUID"], { encoding: "utf8", timeout: 2500 })).trim();
    } else if (os.platform() === "linux") {
      raw = String(nodeRequire("fs").readFileSync("/etc/machine-id", "utf8")).trim();
    }
    if (raw && !/^0+$/.test(raw.replace(/-/g, ""))) {
      cachedHardwareAnchor = crypto.createHash("sha256").update(`riyue-license-v1|${os.platform()}|${raw}`).digest("hex");
    }
  } catch (_) { /* 系统 ID 不可用时维持原有授权方式 */ }
  return cachedHardwareAnchor;
}

/**
 * 客户端离线密码学验签：利用 Node Crypto (桌面端) 或 Web Crypto API 验证服务端的 Ed25519 数字签名
 * 杜绝任何通过手动修改 data.json 中 expiresAt 或 deviceId 的作弊篡改
 */
export async function verifyLicenseTokenOffline(
  pubKeyBase64: string,
  code: string,
  deviceId: string,
  expiresAt: string,
  token: string
): Promise<boolean> {
  try {
    if (!token || typeof token !== "string" || !token.startsWith("RYTH_V2_")) return false;
    const body = token.slice("RYTH_V2_".length);
    const dotIdx = body.lastIndexOf(".");
    if (dotIdx === -1) return false;

    const sigB64 = body.slice(dotIdx + 1);
    const message = `${code.trim().toUpperCase()}|${deviceId.trim()}|${expiresAt.trim()}`;

    // 1. 优先使用 Obsidian 桌面端原生的 Node.js crypto 模块（100%原生、稳固）
    const nodeCrypto = getNodeCrypto();
    if (nodeCrypto && typeof nodeCrypto.createPublicKey === "function") {
      try {
        const pubKey = nodeCrypto.createPublicKey({
          key: Buffer.from(pubKeyBase64, "base64"),
          format: "der",
          type: "spki"
        });
        return nodeCrypto.verify(null, Buffer.from(message, "utf8"), pubKey, Buffer.from(sigB64, "base64"));
      } catch (err) {
        console.warn("[日月同辉] Node Crypto 验签异常:", err);
      }
    }

    // 2. 移动端/无Node环境下降级使用 Web Crypto API
    const rawPub = Uint8Array.from(atob(pubKeyBase64), c => c.charCodeAt(0));
    const rawSig = Uint8Array.from(atob(sigB64), c => c.charCodeAt(0));
    const rawMsg = new TextEncoder().encode(message);

    const subtle = window.crypto?.subtle || (globalThis as any).crypto?.subtle;
    if (subtle && typeof subtle.importKey === "function") {
      try {
        const key = await subtle.importKey(
          "spki",
          rawPub,
          { name: "Ed25519" },
          false,
          ["verify"]
        );
        return await subtle.verify({ name: "Ed25519" }, key, rawSig, rawMsg);
      } catch (err) {
        console.warn("[日月同辉] WebCrypto Ed25519 不可用，切换纯 JS Ed25519 验签:", err);
      }
    }

    // 3. 纯 JS Ed25519 密码学验签（兼容老版本 iPadOS / iOS WebKit 不支持 WebCrypto Ed25519 的环境）
    // SPKI DER 编码的 Ed25519 公钥固定为 44 字节（12 字节算法头 + 32 字节原始公钥）
    if (rawPub.length >= 32 && rawSig.length === 64) {
      const pub32 = rawPub.length === 32 ? rawPub : rawPub.slice(rawPub.length - 32);
      return nacl.sign.detached.verify(rawMsg, rawSig, pub32);
    }

    // 4. 密码学验签失败或异常一律判定未通过，严防构造非法 Payload 绕过离线验证
    return false;
  } catch (e) {
    console.warn("[日月同辉] 离线签名验签异常:", e);
    return false;
  }
}

/** 正式授权后台地址（统一引用 edition.ts 单一配置入口） */
export const DEFAULT_PRODUCTION_SERVER_URL = DEFAULT_SERVER_URL;

/** 旧版本里写死的本地调试地址，启动时会被迁移到正式地址 */
const LEGACY_LOCAL_SERVER_RE = /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?\/?$/i;
const LEGACY_WRONG_SERVER_RE = /^https?:\/\/psyytt\.cn\/?$/i;

export const DEFAULT_LICENSE_DATA: RiyueLicenseData = {
  isActivated: false,
  licenseCode: "",
  deviceId: "",
  token: "",
  activatedAt: "",
  expiresAt: "",
  duration: "1年 (365天)",
  serverUrl: DEFAULT_PRODUCTION_SERVER_URL,
  status: "unused",
  freezeReason: "",
  lastActiveTimestamp: 0
};

/** 识别当前设备清晰前缀（方便后台和用户一眼区分设备类型） */
function detectDevicePrefix(): string {
  const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
  if (Platform?.isIosApp && Platform?.isTablet) return "IPAD";
  if (Platform?.isIosApp) return "IPHONE";
  if (/HarmonyOS|HUAWEI|HMSCore|HONOR/i.test(ua)) return "HUAWEI";
  if (Platform?.isAndroidApp || /Android/i.test(ua)) return "ANDROID";
  if (/iPad/i.test(ua)) return "IPAD";
  if (/iPhone|iPod/i.test(ua)) return "IPHONE";
  if (/Macintosh|Mac OS X/i.test(ua)) return "MAC";
  if (/Windows/i.test(ua)) return "WIN";
  if (/Linux/i.test(ua)) return "LIN";
  return "DEV";
}

/** 生成稳定、易读且唯一的设备指纹 (例如 MAC_D52C_9C4 / IPAD_817C_10D3 / IPHONE_64E4_C2C / HUAWEI_... / ANDROID_... / WIN_...) */
export function getOrCreateDeviceId(app?: any): string {
  const STORAGE_KEY = "riyue_device_fingerprint_v1";
  const prefix = detectDevicePrefix();
  try {
    const existing = localStorage.getItem(STORAGE_KEY);
    if (existing && existing.length >= 8) {
      // 修正早期移动端因 UA 含 "like Mac OS X" 被误生成为 MAC_ 前缀的旧指纹（仅当本机尚未激活或已解绑时安全替换前缀）
      if (Platform?.isMobile && existing.startsWith("MAC_") && prefix !== "MAC") {
        let canMigrate = true;
        try {
          const mirrorRaw = localStorage.getItem(`smg_community_license_v1:${existing}`);
          if (mirrorRaw) {
            const mirror = JSON.parse(mirrorRaw);
            if (mirror?.isActivated && mirror?.status === "active") canMigrate = false;
          }
        } catch (_) {}
        if (canMigrate) {
          const migrated = `${prefix}_${existing.slice(4)}`;
          localStorage.setItem(STORAGE_KEY, migrated);
          return migrated;
        }
      }
      return existing;
    }
  } catch (_) {}

  const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";

  // 组合 Vault ID 与环境特征
  let seed = "";
  try {
    if (app && app.appId) seed += app.appId;
  } catch (_) {}
  seed += ua;
  if (typeof screen !== "undefined") {
    seed += `${screen.width}x${screen.height}`;
  }

  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = ((hash << 5) - hash + seed.charCodeAt(i)) | 0;
  }

  const hexPart1 = Math.abs(hash).toString(16).toUpperCase().padStart(4, "0").slice(-4);
  const randomPart = Math.floor(1000 + Math.random() * 9000).toString(16).toUpperCase().slice(-4);
  const generatedId = `${prefix}_${hexPart1}_${randomPart}`;

  try {
    localStorage.setItem(STORAGE_KEY, generatedId);
  } catch (_) {}

  return generatedId;
}

export interface LicenseCheckResult {
  isValid: boolean;
  reason?: "NOT_ACTIVATED" | "DEVICE_MISMATCH" | "EXPIRED" | "DISABLED" | "UNBOUND" | "CORRUPTED";
  remainingDays?: number;
  message?: string;
  activatedAt?: string;
  expiresAt?: string;
  licenseCode?: string;
}

export class LicenseManager {
  private plugin: IStarryPlugin;
  private data: RiyueLicenseData = { ...DEFAULT_LICENSE_DATA };
  public onStatusChanged: ((result: LicenseCheckResult) => void) | null = null;
  private isSyncing = false;
  private isSignatureValid = true;
  private saveTimeoutId: number | null = null;

  constructor(plugin: IStarryPlugin) {
    this.plugin = plugin;
  }

  private getLocalStorageLicenseKey(deviceId: string): string {
    return `smg_community_license_v1:${deviceId}`;
  }

  private readLocalLicenseMirror(deviceId: string): Partial<RiyueLicenseData> | null {
    try {
      const raw = localStorage.getItem(this.getLocalStorageLicenseKey(deviceId));
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : null;
    } catch (_) {
      return null;
    }
  }

  private writeLocalLicenseMirror(deviceId: string, data: RiyueLicenseData): void {
    try {
      localStorage.setItem(this.getLocalStorageLicenseKey(deviceId), JSON.stringify(data));
    } catch (_) {}
  }

  async init(): Promise<void> {
    try {
      const localDeviceId = getOrCreateDeviceId(this.plugin.app);
      const raw = (await this.plugin.loadData()) || {};
      const byDevice = (raw.riyueLicensesByDevice && typeof raw.riyueLicensesByDevice === "object")
        ? raw.riyueLicensesByDevice as Record<string, Partial<RiyueLicenseData>>
        : {};
      const legacy = (raw.riyueLicense && typeof raw.riyueLicense === "object")
        ? raw.riyueLicense as Partial<RiyueLicenseData>
        : null;
      const localMirror = this.readLocalLicenseMirror(localDeviceId);

      // 按本机 deviceId 隔离加载：
      // 1. 优先读取本机专属槽位（data.json 分槽 或 本机 localStorage 镜像）
      // 2. 仅当历史单槽 legacy.deviceId 与本机一致时迁移，避免 iCloud 同步把别的设备授权/标识串到本机
      const slotFromVault = byDevice[localDeviceId] || null;
      const matchedLegacy = legacy && String(legacy.deviceId || "").trim() === localDeviceId ? legacy : null;
      const picked = slotFromVault || localMirror || matchedLegacy || null;
      const inheritedServerUrl = picked?.serverUrl || legacy?.serverUrl || DEFAULT_PRODUCTION_SERVER_URL;

      // 如果移动端因旧版 BUG 保留了 MAC_ 前缀且本机未处于激活态，强制修正为当前平台前缀（如 IPHONE_）
      let effectiveDeviceId = localDeviceId;
      const expectedPrefix = detectDevicePrefix();
      if (
        Platform?.isMobile &&
        effectiveDeviceId.startsWith("MAC_") &&
        expectedPrefix !== "MAC" &&
        (!picked?.isActivated || picked?.status === "unbound" || picked?.status === "unused")
      ) {
        effectiveDeviceId = `${expectedPrefix}_${effectiveDeviceId.slice(4)}`;
        try { localStorage.setItem("riyue_device_fingerprint_v1", effectiveDeviceId); } catch (_) {}
      }

      this.data = Object.assign({}, DEFAULT_LICENSE_DATA, picked || {}, {
        deviceId: effectiveDeviceId,
        serverUrl: inheritedServerUrl,
      });

      // 修正已保存的拼错域名；保留用户手动设置的其他私有服务地址。
      if (LEGACY_WRONG_SERVER_RE.test(String(this.data.serverUrl || "").trim())) {
        this.data.serverUrl = DEFAULT_PRODUCTION_SERVER_URL;
        await this.save();
      }

      // 迁移：早期版本把授权后台写死成 127.0.0.1:3333（本地调试），
      // 服务端上云后这些旧数据会导致"永远连不上"，这里纠正为正式地址。
      // 只迁移一次：迁完打个标记，之后你在设置里手动改回本地调试地址不会被反复覆盖。
      if (!this.data.serverUrlMigrated) {
        if (!this.data.serverUrl || LEGACY_LOCAL_SERVER_RE.test(this.data.serverUrl.trim())) {
          this.data.serverUrl = DEFAULT_PRODUCTION_SERVER_URL;
        }
        this.data.serverUrlMigrated = true;
        void this.save();
      }

      const hardwareAnchor = getHardwareAnchor();
      if (hardwareAnchor && !this.data.hardwareAnchor) {
        this.data.hardwareAnchor = hardwareAnchor;
        await this.save();
      }
      // 离线验签启动检测
      await this.verifySignature();
    } catch (e) {
      console.error("[日月同辉] 加载授权信息异常:", e);
      this.data = { ...DEFAULT_LICENSE_DATA, deviceId: getOrCreateDeviceId(this.plugin.app) };
    }
  }

  /**
   * 使用服务端公开的公钥进行离线数字签名比对
   */
  async verifySignature(): Promise<boolean> {
    if (!this.data.isActivated) {
      this.isSignatureValid = true;
      return true;
    }
    if (!this.data.token || !this.data.licenseCode) {
      this.isSignatureValid = false;
      return false;
    }
    for (const pubKey of RIYUE_TRUSTED_PUBLIC_KEYS) {
      const ok = await verifyLicenseTokenOffline(
        pubKey,
        this.data.licenseCode,
        this.getDeviceId(),
        this.data.expiresAt,
        this.data.token
      );
      if (ok) {
        this.isSignatureValid = true;
        return true;
      }
    }
    this.isSignatureValid = false;
    return false;
  }

  private debouncedSaveTimestamp(): void {
    if (this.saveTimeoutId !== null) return;
    this.saveTimeoutId = window.setTimeout(() => {
      this.saveTimeoutId = null;
      void this.save();
    }, 20000);
  }

  getLicenseData(): RiyueLicenseData {
    return { ...this.data };
  }

  getDeviceId(): string {
    if (!this.data.deviceId) {
      this.data.deviceId = getOrCreateDeviceId(this.plugin.app);
    }
    return this.data.deviceId;
  }

  getServerUrl(): string {
    return this.data.serverUrl || DEFAULT_LICENSE_DATA.serverUrl;
  }

  async setServerUrl(url: string): Promise<void> {
    this.data.serverUrl = url.trim() || DEFAULT_LICENSE_DATA.serverUrl;
    await this.save();
  }

  /**
   * 本地实时状态门禁（同步检测）：
   * 检查本地持久化状态，若被标记为已冻结、已解绑、时钟异常或数字签名失效则立即拦截
   */
  checkValidity(): LicenseCheckResult {
    // 0. 本地系统时钟倒拨检测（防修改电脑系统时间白嫖，允许最多10分钟正常时钟同步漂移）
    const now = Date.now();
    if (this.data.lastActiveTimestamp && now < this.data.lastActiveTimestamp - 10 * 60 * 1000) {
      return {
        isValid: false,
        reason: "CORRUPTED",
        message: "检测到电脑系统时间异常（本地时钟疑似被倒拨），请校准时钟后继续使用",
        licenseCode: this.data.licenseCode
      };
    }
    if (!this.data.lastActiveTimestamp || now > this.data.lastActiveTimestamp) {
      this.data.lastActiveTimestamp = now;
      this.debouncedSaveTimestamp();
    }

    // 0.5. 密码学 Ed25519 离线数字签名校验（防手动修改 data.json 里的到期时间或设备指纹）
    if (!this.isSignatureValid) {
      return {
        isValid: false,
        reason: "CORRUPTED",
        message: "离线许可凭据签名校验未通过（数据可能已被非法篡改），请重新输入授权码激活",
        licenseCode: this.data.licenseCode
      };
    }

    // 1. 未激活
    if (!this.data.isActivated || !this.data.licenseCode) {
      if (this.data.status === "disabled") {
        return {
          isValid: false,
          reason: "DISABLED",
          message: this.data.freezeReason || "该授权码已被作者在后台冻结停用",
          licenseCode: this.data.licenseCode
        };
      }
      if (this.data.status === "unbound") {
        return {
          isValid: false,
          reason: "UNBOUND",
          message: this.data.freezeReason || "该设备已被后台解绑，需重新输入授权码激活",
          licenseCode: this.data.licenseCode
        };
      }
      return {
        isValid: false,
        reason: "NOT_ACTIVATED",
        message: "尚未激活日月同辉商业授权"
      };
    }

    // 2. 被标记为冻结状态
    if (this.data.status === "disabled") {
      return {
        isValid: false,
        reason: "DISABLED",
        message: this.data.freezeReason || "该授权码已被作者在后台冻结停用",
        licenseCode: this.data.licenseCode
      };
    }

    // 3. 被标记为后台已解绑
    if (this.data.status === "unbound" || !this.data.token) {
      return {
        isValid: false,
        reason: "UNBOUND",
        message: this.data.freezeReason || "该设备已被后台解绑，需重新输入授权码激活",
        licenseCode: this.data.licenseCode
      };
    }

    // 4. 对比独立于 data.json 的系统安装标识，阻止直接复制插件数据到另一台电脑。
    const currentHardwareAnchor = getHardwareAnchor();
    if (this.data.hardwareAnchor && currentHardwareAnchor && this.data.hardwareAnchor !== currentHardwareAnchor) {
      return {
        isValid: false,
        reason: "DEVICE_MISMATCH",
        message: "该授权码已绑定其他设备，无法在当前电脑使用。如需更换设备请联系卖家解绑。",
        licenseCode: this.data.licenseCode
      };
    }

    // 5. 1 年有效期检测
    if (this.data.expiresAt) {
      const expireTimestamp = new Date(this.data.expiresAt.replace(" ", "T") + ":00").getTime();
      const now = Date.now();

      if (!isNaN(expireTimestamp)) {
        if (now > expireTimestamp) {
          return {
            isValid: false,
            reason: "EXPIRED",
            message: `您的年度授权已于 ${this.data.expiresAt} 到期，请续费后继续使用`,
            expiresAt: this.data.expiresAt,
            remainingDays: 0,
            licenseCode: this.data.licenseCode
          };
        }

		// 到期时刻仍按完整 365 天判断；展示数字在本地日期切换时递减。
		const currentDate = new Date(now);
		const expiryDate = new Date(expireTimestamp);
		const remainingDays = Math.max(0, Math.round((
		  Date.UTC(expiryDate.getFullYear(), expiryDate.getMonth(), expiryDate.getDate()) -
		  Date.UTC(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate())
		) / (1000 * 60 * 60 * 24)));
        return {
          isValid: true,
          remainingDays,
          activatedAt: this.data.activatedAt,
          expiresAt: this.data.expiresAt,
          licenseCode: this.data.licenseCode
        };
      }
    }

    return {
      isValid: true,
      remainingDays: 365,
      activatedAt: this.data.activatedAt,
      expiresAt: this.data.expiresAt,
      licenseCode: this.data.licenseCode
    };
  }

  private async postWithFallback(
    apiPath: string,
    payload: Record<string, any>,
    timeoutMs?: number
  ): Promise<{ ok: boolean; status: number; json: () => Promise<any> }> {
    const candidates = getCandidateServerUrls(this.getServerUrl());
    let lastError: unknown = null;
    for (const base of candidates) {
      const endpoint = `${base}${apiPath}`;
      try {
        // 优先使用 Obsidian 原生 requestUrl（iOS / iPadOS / Android 移动端完全免受 WebView CORS 拦截）
        if (typeof requestUrl === "function") {
          const reqPromise = requestUrl({
            url: endpoint,
            method: "POST",
            contentType: "application/json",
            body: JSON.stringify(payload),
            throw: false,
          });
          const res = timeoutMs
            ? await Promise.race([
                reqPromise,
                new Promise<never>((_, reject) =>
                  window.setTimeout(() => reject(new Error("请求超时 (timeout)")), timeoutMs)
                ),
              ])
            : await reqPromise;
          if (base !== this.getServerUrl().replace(/\/+$/, "")) {
            this.data.serverUrl = base;
            void this.save();
          }
          const status = Number(res.status || 0);
          return {
            ok: status >= 200 && status < 300,
            status,
            json: async () => {
              if (res.json !== undefined && res.json !== null) return res.json;
              return JSON.parse(res.text || "{}");
            },
          };
        }

        const controller = timeoutMs ? new AbortController() : null;
        const timerId = controller && timeoutMs ? window.setTimeout(() => controller.abort(), timeoutMs) : null;
        try {
          const res = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
            signal: controller?.signal
          });
          if (timerId !== null) window.clearTimeout(timerId);
          if (base !== this.getServerUrl().replace(/\/+$/, "")) {
            this.data.serverUrl = base;
            void this.save();
          }
          return res;
        } catch (err) {
          if (timerId !== null) window.clearTimeout(timerId);
          throw err;
        }
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError ?? new Error("无法连接授权服务器");
  }

  /**
   * 联网与后台服务进行状态同步（核验冻结/解绑）
   * 采用“混合离线保障”：
   * - 若网络畅通：以服务端实时结果为准（服务端冻结/解绑立即生效拦截！）
   * - 若无网络/离线：降级为本地离线 365 天凭据，保障无网环境下正常使用
   */
  async syncWithServer(): Promise<LicenseCheckResult> {
    if (!this.data.licenseCode) {
      return this.checkValidity();
    }
    if (this.isSyncing) {
      return this.checkValidity();
    }

    this.isSyncing = true;
    const deviceId = this.getDeviceId();

    try {
      const res = await this.postWithFallback("/api/client/verify", {
        code: this.data.licenseCode,
        deviceId: deviceId,
        hardwareAnchor: getHardwareAnchor()
      }, 3500);

      const json = await res.json();

      if (!json.valid) {
        // 服务端明确返回不可用状态（已冻结 或 已解绑）
        let reason: LicenseCheckResult["reason"] = "NOT_ACTIVATED";

        if (json.code === "CODE_DISABLED") {
          reason = "DISABLED";
          this.data.isActivated = false;
          this.data.status = "disabled";
          this.data.freezeReason = json.message || "该授权码已被作者在后台冻结停用";
        } else if (json.code === "REVOKED") {
          reason = "DISABLED";
          this.data.isActivated = false;
          this.data.status = "disabled";
          this.data.token = "";
          this.data.freezeReason = json.message || "该授权码已被作者作废退款，无法继续使用";
        } else if (json.code === "DEVICE_UNBOUND" || json.code === "HARDWARE_MISMATCH") {
          reason = "UNBOUND";
          this.data.isActivated = false;
          this.data.status = "unbound";
          this.data.token = "";
          this.data.freezeReason = json.message || "该设备已被后台解绑，需重新输入授权码激活";
        } else if (json.code === "NOT_FOUND") {
          reason = "NOT_ACTIVATED";
          this.data.isActivated = false;
          this.data.status = "unused";
          this.data.token = "";
          this.data.licenseCode = "";
          this.data.freezeReason = json.message || "该授权码已被后台彻底删除作废";
        } else if (json.code === "LICENSE_EXPIRED") {
          reason = "EXPIRED";
          this.data.isActivated = false;
          this.data.freezeReason = json.message || `${getPlanDisplayName(this.data).name}授权已到期`;
        } else {
          this.data.isActivated = false;
          this.data.status = "unused";
          this.data.token = "";
          this.data.freezeReason = json.message || "授权已失效";
        }

        await this.save();

        const result: LicenseCheckResult = {
          isValid: false,
          reason,
          message: this.data.freezeReason,
          licenseCode: this.data.licenseCode
        };

        // 触发 UI 刷新
        this.onStatusChanged?.(result);
        return result;
      }

      // 服务端返回有效：
      // 同步最新密码学 Token 与授时基准
      if (json.token) this.data.token = json.token;
      if (json.serverNow) {
        const sTime = new Date(json.serverNow.replace(" ", "T") + ":00").getTime();
        if (!isNaN(sTime)) {
          this.data.lastActiveTimestamp = Math.max(this.data.lastActiveTimestamp || 0, sTime);
        }
      }
      await this.verifySignature();

      // 严格门禁：如果本地 token 为空（此前被解绑），绝不自动放行，必须手动点击激活！
      if (!this.data.token) {
        return {
          isValid: false,
          reason: "UNBOUND",
          message: "该设备尚未激活绑定此授权码，需手动输入授权码激活",
          licenseCode: this.data.licenseCode
        };
      }

      // 状态恢复为正常 active
      if (this.data.status !== "active" || !this.data.isActivated) {
        this.data.isActivated = true;
        this.data.status = "active";
        this.data.freezeReason = "";
        if (json.expiresAt) this.data.expiresAt = json.expiresAt;
        await this.save();
        const result = this.checkValidity();
        this.onStatusChanged?.(result);
        return result;
      }

      // 仅更新最新到期时间、换机额度与多设备绑定汇总
      let metaDirty = false;
      if (typeof json.unbindCount === "number") this.data.unbindCount = json.unbindCount;
      if (typeof json.maxUnbinds === "number") this.data.maxUnbinds = json.maxUnbinds;
      if (typeof json.remainingUnbinds === "number") this.data.remainingUnbinds = json.remainingUnbinds;
      if (typeof json.boundDeviceCount === "number" && json.boundDeviceCount !== this.data.boundDeviceCount) {
        this.data.boundDeviceCount = json.boundDeviceCount;
        metaDirty = true;
      }
      if (typeof json.maxDevices === "number" && json.maxDevices !== this.data.maxDevices) {
        this.data.maxDevices = json.maxDevices;
        metaDirty = true;
      }
      if (Array.isArray(json.boundDevices)) {
        this.data.boundDevices = json.boundDevices.map((x: any) => String(x));
      }
      if (json.expiresAt && json.expiresAt !== this.data.expiresAt) {
        this.data.expiresAt = json.expiresAt;
        metaDirty = true;
      }
      if (metaDirty) {
        await this.save();
      }

      return this.checkValidity();
    } catch (e) {
      // 网络请求超时或不可达：执行优雅降级（保持离线可用）
      return this.checkValidity();
    } finally {
      this.isSyncing = false;
    }
  }

  /**
   * 调用本地/云端服务进行联网激活，获取 1 年离线凭证
   */
  async activate(rawCode: string): Promise<{ success: boolean; message: string; expiresAt?: string }> {
    let code = rawCode.trim().toUpperCase().replace(/[－—–]/g, "-");
    const matched = code.match(/RYTH-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}/);
    if (matched) {
      code = matched[0];
    }
    if (!code) {
      return { success: false, message: "请输入有效的授权码" };
    }

    const deviceId = this.getDeviceId();
    const hardwareAnchor = getHardwareAnchor();
    if (this.data.isActivated && this.data.hardwareAnchor && hardwareAnchor && this.data.hardwareAnchor !== hardwareAnchor) {
      return { success: false, message: "该授权码已绑定另一台电脑，请联系卖家办理换机" };
    }
    const serverUrl = this.getServerUrl();

    try {
      const res = await this.postWithFallback("/api/client/activate", {
        code: code,
        deviceId: deviceId,
        hardwareAnchor,
        currentExpiresAt: this.data.isActivated ? this.data.expiresAt : undefined
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        return {
          success: false,
          message: json.message || "授权码激活未通过，请核对后再试"
        };
      }

      // 激活成功，持久化存储离线凭据
      this.data.isActivated = true;
      this.data.status = "active";
      this.data.freezeReason = "";
      this.data.licenseCode = code;
      this.data.deviceId = json.deviceId || deviceId;
      this.data.hardwareAnchor = getHardwareAnchor() || undefined;
      this.data.token = json.token;
      this.data.activatedAt = json.activatedAt;
      this.data.expiresAt = json.expiresAt;
      this.data.duration = json.duration || "1年 (365天)";
      if (json.planType) this.data.planType = json.planType;
      if (json.planName) this.data.planName = json.planName;
      this.data.unbindCount = typeof json.unbindCount === "number" ? json.unbindCount : 0;
      this.data.maxUnbinds = typeof json.maxUnbinds === "number" ? json.maxUnbinds : (this.data.planType === "trial_3d" ? 1 : 3);
      this.data.remainingUnbinds = typeof json.remainingUnbinds === "number" ? json.remainingUnbinds : Math.max(0, this.data.maxUnbinds - (this.data.unbindCount || 0));
      this.data.boundDeviceCount = typeof json.boundDeviceCount === "number" ? json.boundDeviceCount : 1;
      this.data.maxDevices = typeof json.maxDevices === "number" ? json.maxDevices : 5;
      if (Array.isArray(json.boundDevices)) {
        this.data.boundDevices = json.boundDevices.map((x: any) => String(x));
      }
      this.data.lastActiveTimestamp = Date.now();

      await this.verifySignature();
      await this.save();

      new Notice(`🎉 日月同辉激活成功！有效期至：${json.expiresAt || "1年后"}`);
      const validRes = this.checkValidity();
      this.onStatusChanged?.(validRes);

      return {
        success: true,
        message: json.message || "激活成功！已解锁 1 年期商业版",
        expiresAt: json.expiresAt
      };
    } catch (e: any) {
      console.error("[日月同辉] 激活请求异常:", e);

      // 把底层原因带出来：证书链缺失、DNS、超时、被拦截，处理方式完全不同
      const raw = String(e?.message || e || "").trim();
      let hint = "网络不通或被拦截";
      if (/certificate|CERT_|SSL|TLS|self.signed|ERR_CERT/i.test(raw)) {
        hint = "HTTPS 证书校验失败（多半是服务器没装完整证书链）";
      } else if (/ENOTFOUND|EAI_AGAIN|getaddrinfo|Name or service not known/i.test(raw)) {
        hint = "域名解析失败";
      } else if (/ECONNREFUSED/i.test(raw)) {
        hint = "服务器拒绝连接";
      } else if (/timeout|timed out|ETIMEDOUT/i.test(raw)) {
        hint = "请求超时";
      } else if (/Failed to fetch|NetworkError|Load failed/i.test(raw)) {
        hint = "请求被拦截或服务未启动";
      }

      return {
        success: false,
        message: `无法连接授权服务器（${serverUrl}）：${hint}。技术细节：${raw || "无返回"}`
      };
    }
  }

  /**
   * 安全解绑当前设备（换机流程：必须联网同步服务端以释放授权绑定）
   */
  async unbind(): Promise<{ success: boolean; message: string }> {
    const code = this.data.licenseCode;
    const deviceId = this.getDeviceId();
    const token = this.data.token;

    if (!code || !token) {
      this.data.isActivated = false;
      this.data.status = "unbound";
      this.data.token = "";
      this.data.activatedAt = "";
      this.data.expiresAt = "";
      this.data.freezeReason = "已在本地清理";
      await this.save();
      const validRes = this.checkValidity();
      this.onStatusChanged?.(validRes);
      return { success: true, message: "本地状态已清理" };
    }

    try {
      const res = await this.postWithFallback("/api/client/unbind", {
        code,
        deviceId,
        token
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        let msg = json.message || "解绑失败，请重试";
        if (msg.includes("readonly database")) {
          msg = "服务器数据库被锁定为只读状态。请登录宝塔面板将网站 data 目录及 licenses.db 权限设为 777，或执行 chmod -R 777 data";
        }
        new Notice(`解绑失败：${msg}`, 8000);
        return { success: false, message: msg };
      }

      this.data.isActivated = false;
      this.data.status = "unbound";
      this.data.token = "";
      this.data.activatedAt = "";
      this.data.expiresAt = "";
      this.data.freezeReason = "已在服务器成功解绑此设备";
      this.data.unbindCount = json.unbindCount || 1;
      this.data.maxUnbinds = json.maxUnbinds || (this.data.planType === "trial_3d" ? 1 : 3);
      this.data.remainingUnbinds = typeof json.remainingUnbinds === "number" ? json.remainingUnbinds : Math.max(0, this.data.maxUnbinds - (this.data.unbindCount || 0));
      if (typeof json.boundDeviceCount === "number") this.data.boundDeviceCount = json.boundDeviceCount;
      if (typeof json.maxDevices === "number") this.data.maxDevices = json.maxDevices;
      if (Array.isArray(json.boundDevices)) this.data.boundDevices = json.boundDevices.map((x: any) => String(x));
      await this.save();

      new Notice(json.message || "已成功解除本机日月同辉授权绑定 ✨");
      const validRes = this.checkValidity();
      this.onStatusChanged?.(validRes);

      return {
        success: true,
        message: json.message || "解绑成功"
      };
    } catch (e: any) {
      console.error("[日月同辉] 解绑请求异常:", e);
      const raw = String(e?.message || e || "").trim();
      const msg = `无法连接授权服务器完成换机解绑，请检查网络连接。（技术细节：${raw || "服务无响应"}）`;
      new Notice(msg, 8000);
      return {
        success: false,
        message: msg
      };
    }
  }

  private async save(): Promise<void> {
    try {
      const localDeviceId = this.getDeviceId();
      this.data.deviceId = localDeviceId;
      this.writeLocalLicenseMirror(localDeviceId, this.data);
      const raw = (await this.plugin.loadData()) || {};
      const prevMap = (raw.riyueLicensesByDevice && typeof raw.riyueLicensesByDevice === "object")
        ? raw.riyueLicensesByDevice
        : {};
      await this.plugin.saveData({
        ...raw,
        riyueLicensesByDevice: {
          ...prevMap,
          [localDeviceId]: { ...this.data },
        },
        // 仅当历史单槽本身就是本机（或尚未写入）时同步更新，避免覆盖其他同步设备的旧槽
        ...( (!raw.riyueLicense || raw.riyueLicense.deviceId === localDeviceId) ? { riyueLicense: { ...this.data } } : {} ),
      });
    } catch (e) {
      console.error("[日月同辉] 保存授权数据失败:", e);
    }
  }
}
