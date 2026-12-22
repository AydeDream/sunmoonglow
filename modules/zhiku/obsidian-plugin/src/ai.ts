// 可插拔 AI 后端：内置服务与 OpenAI 兼容接口；保留旧 Ollama 配置的调用能力。
import { requestUrl } from "obsidian";

export type BackendKind = "deepseek" | "kimi" | "doubao" | "glm" | "hunyuan" | "openai" | "ollama";

export interface AISettings {
  backend: BackendKind;
  baseUrl: string;
  apiKey: string;
  model: string;
  backendApiKeys?: Partial<Record<BackendKind, string>>;
  showLibraryDataFolder?: boolean;
  /** 拆书双链笔记导出目录（默认：智库书籍，可改为如 I.P.A.R.A/学习领域/资源/智库书籍） */
  markdownExportDir?: string;
  /** 智囊团/首页提问检索本地笔记的限定目录（留空则自动检索全库非系统 .md 笔记） */
  vaultNoteScopeDirs?: string;
}

export const BACKEND_PRESETS: Record<
  BackendKind,
  { label: string; baseUrl: string; model: string; needsKey: boolean }
> = {
  deepseek: {
    label: "DeepSeek（深度求索 · 推荐）",
    baseUrl: "https://api.deepseek.com",
    model: "deepseek-flash",
    needsKey: true,
  },
  kimi: {
    label: "Kimi（月之暗面）",
    baseUrl: "https://api.moonshot.cn/v1",
    model: "kimi-k2.5",
    needsKey: true,
  },
  doubao: {
    label: "豆包（火山方舟）",
    baseUrl: "https://ark.cn-beijing.volces.com/api/v3",
    model: "doubao-seed-1-6-250615",
    needsKey: true,
  },
  glm: {
    label: "GLM（智谱 · 可选）",
    baseUrl: "https://open.bigmodel.cn/api/paas/v4",
    model: "glm-5.3",
    needsKey: true,
  },
  hunyuan: {
    label: "混元（腾讯 TokenHub）",
    baseUrl: "https://tokenhub.tencentmaas.com/v1",
    model: "hy3",
    needsKey: true,
  },
  openai: {
    label: "自定义接口（云端或本机）",
    baseUrl: "https://api.openai.com/v1",
    model: "gpt-4o-mini",
    needsKey: true,
  },
  ollama: {
    label: "Ollama（本地模型 · 进阶）",
    baseUrl: "http://localhost:11434",
    model: "llama3",
    needsKey: false,
  },
};

/** 各服务商官方自助申请 API Key / 下载控制台直达入口（供用户浏览器一键打开配置） */
export const BACKEND_KEY_PORTALS: Partial<
  Record<BackendKind, { name: string; url: string; linkText: string; hint: string }>
> = {
  deepseek: {
    name: "DeepSeek",
    url: "https://platform.deepseek.com/api_keys",
    linkText: "前往 DeepSeek 官方控制台获取 API Key ↗",
    hint: "登录后创建密钥，复制粘贴到下方 API Key 即可。",
  },
  kimi: {
    name: "月之暗面 Kimi",
    url: "https://platform.moonshot.cn/console/api-keys",
    linkText: "前往 Kimi（月之暗面）开放平台获取 API Key ↗",
    hint: "登录后在 API Key 管理页新建密钥；默认模型 kimi-k2.5，也支持 kimi-k2-0905-preview / moonshot-v1-auto。",
  },
  doubao: {
    name: "火山方舟（豆包）",
    url: "https://console.volcengine.com/ark/region:ark+cn-beijing/apiKey",
    linkText: "前往火山方舟（豆包）控制台获取 API Key ↗",
    hint: "登录后创建 API Key；模型名称可填控制台 Model ID（如 doubao-seed-1-6-250615）或推理接入点 ID（ep-...）。",
  },
  glm: {
    name: "智谱开放平台",
    url: "https://bigmodel.cn/usercenter/proj-mgmt/apikeys",
    linkText: "前往智谱 GLM 开放平台获取 API Key ↗",
    hint: "登录后在 API Key 管理页创建密钥，复制粘贴到下方即可。",
  },
  hunyuan: {
    name: "腾讯 TokenHub",
    url: "https://console.cloud.tencent.com/tokenhub/apikey",
    linkText: "前往腾讯 TokenHub 控制台获取 API Key ↗",
    hint: "登录后选择广州地域创建密钥（旧混元平台密钥不通用）。",
  },
  ollama: {
    name: "Ollama 官网",
    url: "https://ollama.com/download",
    linkText: "前往 Ollama 官网下载本地客户端 ↗",
    hint: "本机安装并运行模型后无需填写 API Key，直接点击测试连接即可。",
  },
};

/** 自定义接口指向本机时，允许不填写 API Key。 */
export function isLocalAI(s: AISettings): boolean {
  if (s.backend === "ollama") return true; // 兼容已有的 Ollama 配置
  if (s.backend !== "openai") return false;
  try {
    const host = new URL(s.baseUrl).hostname.toLowerCase();
    if (["localhost", "[::1]", "::1"].includes(host) || host.endsWith(".local")) return true;
    const parts = host.split(".").map(Number);
    if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return false;
    return parts[0] === 127 || parts[0] === 10 || (parts[0] === 192 && parts[1] === 168)
      || (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31)
      || (parts[0] === 169 && parts[1] === 254);
  } catch { return false; }
}

export function needsApiKey(s: AISettings): boolean {
  return !isLocalAI(s);
}

export function hasAIConfiguration(s: AISettings): boolean {
  return Boolean(s.baseUrl && s.model && (!needsApiKey(s) || s.apiKey));
}

export const DEFAULT_SETTINGS: AISettings = {
  backend: "deepseek",
  baseUrl: "https://api.deepseek.com",
  apiKey: "",
  model: "deepseek-flash",
  showLibraryDataFolder: false,
};

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface ChatOptions {
  json?: boolean;
  maxTokens?: number;
  temperature?: number;
  connectionTest?: boolean;
  signal?: AbortSignal;
}

export interface WebSource { title: string; url: string; snippet: string }

function decodeBingUrl(raw: string): string {
  try {
    const u = new URL(raw);
    if (u.hostname.endsWith("bing.com") && u.pathname.startsWith("/ck/a")) {
      const encoded = u.searchParams.get("u") || "";
      if (encoded.startsWith("a1")) {
        const b64 = encoded.slice(2).replace(/-/g, "+").replace(/_/g, "/");
        const decoded = decodeURIComponent(escape(atob(b64)));
        if (/^https?:\/\//i.test(decoded)) return decoded;
      }
    }
  } catch {}
  return raw;
}

function isDictionaryNoise(title: string, url: string, query: string): boolean {
  if (/拼音|读音|组词|造句|的意思|是什么意思|怎么读/.test(query)) return false;
  const host = (() => { try { return new URL(url).hostname.toLowerCase(); } catch { return ""; } })();
  if (/(^|\.)(zdic\.net|hanyu\.baidu\.com|xh\.5156edu\.com|cidianwang\.com|hanyuguoxue\.com|chazidian\.com)$/.test(host)) {
    return true;
  }
  if (/汉典|百度汉语|汉语词语|汉语国学|新华字典|在线词典|的意思与解释|拼音.*解释/.test(title)) {
    return true;
  }
  return false;
}

function dedupeWebSources(items: WebSource[], limit = 4, query = ""): WebSource[] {
  const seen = new Set<string>();
  const out: WebSource[] = [];
  for (const item of items) {
    const url = String(item.url || "").trim();
    const title = String(item.title || "网页资料").replace(/\s+/g, " ").trim().slice(0, 120) || "网页资料";
    if (!/^https?:\/\//i.test(url) || seen.has(url)) continue;
    if (isDictionaryNoise(title, url, query)) continue;
    seen.add(url);
    out.push({
      title,
      url,
      snippet: String(item.snippet || "").replace(/\s+/g, " ").trim().slice(0, 180),
    });
    if (out.length >= limit) break;
  }
  return out;
}

async function searchBingCn(question: string): Promise<WebSource[]> {
  const resp = await requestUrl({
    url: "https://cn.bing.com/search?q=" + encodeURIComponent(question.slice(0, 128)),
    method: "GET",
    headers: {
      "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
      "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
    },
  });
  const doc = new DOMParser().parseFromString(resp.text || "", "text/html");
  const items: WebSource[] = [];
  doc.querySelectorAll("li.b_algo").forEach((li) => {
    const anchor = li.querySelector("h2 a") as HTMLAnchorElement | null;
    if (!anchor) return;
    const rawHref = anchor.getAttribute("href") || "";
    const url = decodeBingUrl(rawHref);
    const title = anchor.textContent || "";
    const snippetEl = li.querySelector(".b_caption p, p, .b_lineclamp2, .b_lineclamp3, .b_lineclamp4");
    const snippet = (snippetEl?.textContent || "").replace(/^\s*·\s*/, "");
    items.push({ title, url, snippet });
  });
  return dedupeWebSources(items, 4, question);
}

async function searchDuckDuckGo(question: string): Promise<WebSource[]> {
  const resp = await requestUrl({
    url: "https://html.duckduckgo.com/html/?q=" + encodeURIComponent(question.slice(0, 128)),
    method: "GET",
    headers: {
      "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
      "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
    },
  });
  const doc = new DOMParser().parseFromString(resp.text || "", "text/html");
  const items: WebSource[] = [];
  doc.querySelectorAll(".result").forEach((el) => {
    const anchor = el.querySelector("a.result__a") as HTMLAnchorElement | null;
    if (!anchor) return;
    const url = anchor.getAttribute("href") || "";
    const title = anchor.textContent || "";
    const snippet = el.querySelector(".result__snippet")?.textContent || "";
    items.push({ title, url, snippet });
  });
  return dedupeWebSources(items, 4, question);
}

/** 联网搜索：优先尝试服务商原生搜索接口（GLM / OpenAI Responses），其余主流接口与回退统一走实时网页检索。 */
export async function searchWeb(s: AISettings, question: string): Promise<WebSource[]> {
  const q = String(question || "").trim();
  if (!q) return [];
  const base = (s.baseUrl || "").replace(/\/+$/, "");

  if (s.backend === "glm" && s.apiKey && base) {
    try {
      const resp = await requestUrl({
        url: base + "/web_search",
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${s.apiKey}` },
        body: JSON.stringify({ search_query: q, search_engine: "search_std", count: 4 }),
      });
      const data = resp.json as any;
      if (!data?.error && Array.isArray(data?.search_result)) {
        const mapped = dedupeWebSources(
          data.search_result.map((item: any) => ({
            title: String(item.title || item.media || "网页资料"),
            url: String(item.link || item.url || ""),
            snippet: String(item.content || ""),
          })),
          4
        );
        if (mapped.length) return mapped;
      }
    } catch {}
  }

  if (s.backend === "openai" && s.apiKey && base) {
    try {
      const resp = await requestUrl({
        url: base + "/responses",
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${s.apiKey}` },
        body: JSON.stringify({ model: s.model, input: q, tools: [{ type: "web_search", search_context_size: "low" }], tool_choice: "required", include: ["web_search_call.action.sources"] }),
      });
      const data = resp.json as any;
      const output = Array.isArray(data?.output) ? data.output : [];
      if (!data?.error && output.some((item: any) => item.type === "web_search_call")) {
        const candidates = output.flatMap((item: any) => {
          if (item.type === "web_search_call") return item.action?.sources || [];
          if (item.type === "message") return (item.content || []).flatMap((c: any) => c.annotations || []);
          return [];
        });
        const mapped = dedupeWebSources(
          candidates.map((item: any) => ({
            title: String(item.title || item.caption || "网页资料"),
            url: String(item.url || ""),
            snippet: String(item.caption || ""),
          })),
          4
        );
        if (mapped.length) return mapped;
      }
    } catch {}
  }

  let lastError: unknown = null;
  try {
    const bing = await searchBingCn(q);
    if (bing.length) return bing;
  } catch (err) {
    lastError = err;
  }
  try {
    const ddg = await searchDuckDuckGo(q);
    if (ddg.length) return ddg;
  } catch (err) {
    lastError = err;
  }
  if (lastError) {
    throw new Error("网页检索失败，请检查当前网络环境后重试");
  }
  return [];
}

// 通用对话接口：三种后端统一收敛到「返回 assistant 文本」。
export async function chatCompletion(
  s: AISettings,
  messages: ChatMessage[],
  opts: ChatOptions = {}
): Promise<string> {
  if (s.backend === "ollama") {
    return ollamaChat(s, messages, opts);
  }
  return openaiChat(s, messages, opts);
}

/** 流式对话接口（SSE）：首字约 0.5~1s 即可呈现，失败时自动回退到普通请求 */
export async function chatCompletionStream(
  s: AISettings,
  messages: ChatMessage[],
  onDelta: (fullTextSoFar: string) => void,
  opts: ChatOptions = {}
): Promise<string> {
  if (s.backend === "ollama") {
    const out = await ollamaChat(s, messages, opts);
    if (out) onDelta(out);
    return out;
  }
  const url = normalizeChatCompletionsUrl(s.baseUrl);
  const body = buildOpenAIChatBody(s, messages, opts, true);

  try {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (s.apiKey) headers.Authorization = `Bearer ${s.apiKey}`;
    const resp = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: opts.signal,
    });
    if (!resp.ok || !resp.body) {
      if (opts.signal?.aborted) throw new DOMException("Aborted", "AbortError");
      const fallback = await openaiChat(s, messages, opts);
      if (fallback) onDelta(fallback);
      return fallback;
    }
    const reader = resp.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let buffer = "";
    let full = "";
    let lastEmit = 0;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith("data:")) continue;
        const payload = trimmed.slice(5).trim();
        if (payload === "[DONE]") continue;
        try {
          const parsed = JSON.parse(payload);
          const chunk = parsed?.choices?.[0]?.delta?.content;
          if (typeof chunk === "string" && chunk) {
            full += chunk;
            const now = Date.now();
            if (now - lastEmit >= 40) {
              lastEmit = now;
              onDelta(full);
            }
          }
        } catch {
          // ignore partial JSON frames
        }
      }
    }
    if (full) onDelta(full);
    return full;
  } catch (err: any) {
    if (err?.name === "AbortError" || opts.signal?.aborted) throw err;
    const fallback = await openaiChat(s, messages, opts);
    if (fallback) onDelta(fallback);
    return fallback;
  }
}

export class AIRequestError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
    this.name = "AIRequestError";
  }
}

// DeepSeek 走 OpenAI 兼容协议，但多一个「思考模式」参数需要显式关闭（见 buildOpenAIChatBody 注释）。
function isDeepSeek(s: AISettings): boolean {
  return s.backend === "deepseek" || /deepseek/i.test(s.baseUrl || "");
}

function isKimi(s: AISettings): boolean {
  return s.backend === "kimi" || /moonshot\.(?:cn|ai)|api\.kimi\.com/i.test(s.baseUrl || "");
}

function isDoubao(s: AISettings): boolean {
  return s.backend === "doubao" || /volces\.com/i.test(s.baseUrl || "");
}

/** 归一化 OpenAI 兼容接口地址，兼容用户直接粘贴完整 /chat/completions 的情况 */
export function normalizeChatCompletionsUrl(baseUrl: string): string {
  const trimmed = String(baseUrl || "").trim().replace(/\/+$/, "");
  if (/\/chat\/completions$/i.test(trimmed)) return trimmed;
  return trimmed + "/chat/completions";
}

/** 构造 OpenAI 兼容请求体，按服务商/模型精确适配特殊参数约束 */
export function buildOpenAIChatBody(
  s: AISettings,
  messages: ChatMessage[],
  opts: ChatOptions = {},
  stream = false
): Record<string, unknown> {
  const modelName = String(s.model || "").trim();
  const body: Record<string, unknown> = {
    model: modelName,
    messages,
    max_tokens: opts.maxTokens ?? 4000,
    temperature: opts.temperature ?? 0.3,
  };
  if (stream) body.stream = true;
  if (opts.json) body.response_format = { type: "json_object" };

  // Kimi（月之暗面）参数兼容：
  // 1. kimi-k2.5 强制校验 temperature（思考模式仅接受 1.0，关闭思考即时模式仅接受 0.6），传 0.3 会直接 HTTP 400；
  // 2. kimi-k2-thinking 为推理模型，官方要求 temperature = 1.0。
  if (isKimi(s)) {
    if (/^kimi-k2\.5(?:$|-)/i.test(modelName)) {
      body.thinking = { type: "disabled" };
      body.temperature = 0.6;
    } else if (/kimi-k2-thinking/i.test(modelName)) {
      body.temperature = 1.0;
    }
  }

  // 豆包（火山方舟）思考模型默认开启深度思考；对明确标明 doubao-seed / thinking 的模型关闭思考以提升速度与结构化稳定性。
  // 对用户自定义的 ep-... 推理接入点不强行传 thinking，避免非思考老模型报参数不支持。
  if (isDoubao(s) && /(?:doubao-seed|thinking)/i.test(modelName)) {
    body.thinking = { type: "disabled" };
  }

  // GLM 5.3 强制思考；测试连接时降低思考量，避免短 token 预算耗尽而误报失败。
  if (opts.connectionTest && s.backend === "glm" && /^glm-5\.3(?:$|-)/.test(modelName)) {
    body.reasoning_effort = "low";
  }

  // DeepSeek V4 系列默认开启「思考模式」，token 预算会先被 reasoning_content 吃掉：
  // max_tokens 较小时可能出现 finish_reason=length 且 content 为空。
  // 智库的调用都是「结构化输出 / 短文回答」，一律显式关闭思考模式。
  if (isDeepSeek(s)) body.thinking = { type: "disabled" };

  return body;
}

async function openaiChat(
  s: AISettings,
  messages: ChatMessage[],
  opts: ChatOptions
): Promise<string> {
  const url = normalizeChatCompletionsUrl(s.baseUrl);
  const body = buildOpenAIChatBody(s, messages, opts, false);

  const resp = await requestUrl({
    url,
    method: "POST",
    headers: s.apiKey ? { "Content-Type": "application/json", Authorization: `Bearer ${s.apiKey}` } : { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    throw: false,
  });
  let data: any;
  try { data = resp.json; } catch { data = null; }
  if (resp.status >= 400) {
    const providerMessage = String(data?.error?.message || data?.message || resp.text || "服务商未返回具体原因").slice(0, 500);
    const detail = /Content Exists Risk/i.test(providerMessage)
      ? `本段内容被服务商审核拒绝（${providerMessage}），原样重试无法继续`
      : providerMessage;
    throw new AIRequestError(resp.status, `AI 服务商拒绝请求（HTTP ${resp.status}）：${detail}`);
  }
  const msg = data?.choices?.[0]?.message;
  const content = msg?.content ?? "";
  if (data?.error) throw new Error(`AI 返回错误：${data.error.message ?? JSON.stringify(data.error)}`);
  if (!String(content).trim() && opts.connectionTest && typeof msg?.reasoning_content === "string" && msg.reasoning_content.trim()) {
    return msg.reasoning_content;
  }
  return content;
}

async function ollamaChat(
  s: AISettings,
  messages: ChatMessage[],
  opts: ChatOptions
): Promise<string> {
  const url = s.baseUrl.replace(/\/+$/, "") + "/api/chat";
  const resp = await requestUrl({
    url,
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model: s.model, messages, stream: false }),
  });
  const data = resp.json as any;
  return data?.message?.content ?? "";
}
