import type { App, TFile } from "obsidian";
import type { AISettings } from "./ai";

export interface VaultNoteHit {
  path: string;
  basename: string;
  folder: string;
  excerpt: string;
  score: number;
}

const STOP_WORDS = new Set([
  "怎么", "如何", "什么", "为什么", "可以", "应该", "需要", "关于", "一下", "一些",
  "这个", "那个", "这些", "那些", "自己", "我们", "你们", "他们", "现在", "最近",
  "问题", "建议", "帮我", "请问", "能不能", "有没有", "是否", "还是", "或者", "以及",
  "因为", "所以", "但是", "如果", "就是", "已经", "一直", "比较", "非常", "真的",
]);

export function getZhikuExportDir(settings?: AISettings | null): string {
  const raw = String(settings?.markdownExportDir || "").trim().replace(/\\/g, "/").replace(/^\/+|\/+$/g, "");
  return raw || "智库书籍";
}

function parseScopeDirs(settings?: AISettings | null): string[] {
  const raw = String(settings?.vaultNoteScopeDirs || "").trim();
  if (!raw) return [];
  return raw
    .split(/[\n,，;；]+/)
    .map((s) => s.trim().replace(/\\/g, "/").replace(/^\/+|\/+$/g, ""))
    .filter(Boolean);
}

/** 列出当前 Obsidian 仓库中属于用户自己的 Markdown 笔记（自动排除插件内部数据与导出书籍目录） */
export function listUserVaultNotes(app: App, settings?: AISettings | null): TFile[] {
  const exportDir = getZhikuExportDir(settings);
  const excludedPrefixes = [
    "智库/",
    "智库书籍/",
    "智库笔记/",
    "SunMoonData/",
    ".obsidian/",
    `${exportDir}/`,
  ];
  const scopes = parseScopeDirs(settings);
  const all = app.vault.getMarkdownFiles();
  return all.filter((f) => {
    const p = f.path.replace(/\\/g, "/");
    if (excludedPrefixes.some((pre) => p.startsWith(pre) || p === pre.slice(0, -1))) {
      return false;
    }
    if (scopes.length > 0) {
      return scopes.some((sc) => p === sc || p.startsWith(`${sc}/`));
    }
    return true;
  });
}

function extractQueryTerms(query: string): string[] {
  const clean = String(query || "")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/[《》【】「」『』（）()\[\].,，。！？!?:：;；、"'\-—_~`@#$%^&*+=|\\/]/g, " ")
    .trim();
  if (!clean) return [];
  const terms = new Set<string>();

  // 1. 英文/数字词
  for (const m of clean.match(/[a-zA-Z0-9]{2,}/g) || []) {
    terms.add(m.toLowerCase());
  }
  // 2. 中文片段提取 2~4 字词组
  for (const seg of clean.match(/[\u4e00-\u9fa5]{2,}/g) || []) {
    if (seg.length <= 4) {
      if (!STOP_WORDS.has(seg)) terms.add(seg);
    } else {
      for (let len = 4; len >= 2; len--) {
        for (let i = 0; i <= seg.length - len; i++) {
          const sub = seg.slice(i, i + len);
          if (!STOP_WORDS.has(sub)) terms.add(sub);
          if (terms.size >= 28) break;
        }
        if (terms.size >= 28) break;
      }
    }
  }
  return Array.from(terms).slice(0, 24);
}

function stripFrontmatterAndNoise(md: string): string {
  return String(md || "")
    .replace(/^---[\s\S]*?---\s*/m, "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/!\[\[[^\]]+\]\]/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, "$2")
    .replace(/\[\[([^\]]+)\]\]/g, "$1")
    .replace(/\[![a-zA-Z-]+\]\s*/g, " ")
    .replace(/[#>*`~]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function buildSmartExcerpt(plain: string, terms: string[], maxLen = 260): string {
  if (!plain) return "";
  if (plain.length <= maxLen) return plain;
  const lower = plain.toLowerCase();
  let bestPos = -1;
  for (const t of terms) {
    const idx = lower.indexOf(t.toLowerCase());
    if (idx >= 0 && (bestPos === -1 || idx < bestPos)) {
      bestPos = idx;
    }
  }
  if (bestPos < 0) return plain.slice(0, maxLen) + "…";
  const start = Math.max(0, bestPos - 60);
  const end = Math.min(plain.length, start + maxLen);
  return `${start > 0 ? "…" : ""}${plain.slice(start, end)}${end < plain.length ? "…" : ""}`;
}

export const NOTE_STATUS_OPTIONS = ["收集", "进行中", "已完成", "常青", "归档"] as const;

interface CachedNoteText {
  mtime: number;
  plain: string;
}

const vaultTextCache = new Map<string, CachedNoteText>();

async function readCachedPlainText(app: App, file: TFile): Promise<string> {
  const mtime = file.stat?.mtime || 0;
  const hit = vaultTextCache.get(file.path);
  if (hit && hit.mtime === mtime) return hit.plain;
  try {
    const raw = await app.vault.cachedRead(file);
    const plain = stripFrontmatterAndNoise(raw);
    // 单篇最多缓存前 6000 字纯文本，兼顾检索精度与低内存占用
    const compact = plain.length > 6000 ? plain.slice(0, 6000) : plain;
    vaultTextCache.set(file.path, { mtime, plain: compact });
    return compact;
  } catch (_) {
    return "";
  }
}

export interface SearchVaultNotesOptions {
  /** 可选：仅在指定路径集合内检索（如当前选中的目录或标签范围） */
  allowedPaths?: Set<string>;
  /** 可选：是否把智库导出的书房双链笔记一并纳入检索 */
  includeZhikuBooks?: boolean;
}

/** 检索当前 Obsidian 仓库中与提问最相关的本地 Markdown 笔记（增量缓存 + 全库精准检索） */
export async function searchVaultNotesForQuestion(
  app: App,
  settings: AISettings | null | undefined,
  question: string,
  maxResults = 3,
  options?: SearchVaultNotesOptions,
): Promise<VaultNoteHit[]> {
  const terms = extractQueryTerms(question);
  if (!terms.length) return [];

  let files: TFile[];
  if (options?.includeZhikuBooks) {
    files = app.vault.getMarkdownFiles().filter((f) => {
      const p = f.path.replace(/\\/g, "/");
      return !p.startsWith("智库/") && !p.startsWith("SunMoonData/") && !p.startsWith(".obsidian/");
    });
  } else {
    files = listUserVaultNotes(app, settings);
  }
  if (options?.allowedPaths && options.allowedPaths.size > 0) {
    files = files.filter((f) => options.allowedPaths!.has(f.path));
  }
  if (!files.length) return [];

  // 清理已删除文件的旧缓存，防止内存泄漏
  if (vaultTextCache.size > files.length + 120) {
    const live = new Set(app.vault.getMarkdownFiles().map((f) => f.path));
    for (const k of vaultTextCache.keys()) {
      if (!live.has(k)) vaultTextCache.delete(k);
    }
  }

  // 先按文件名/路径/标签快速粗排；使用增量缓存后可覆盖更多笔记（最多 400 篇），旧笔记也能秒级命中
  const ranked = files
    .map((file) => {
      const nameLower = file.basename.toLowerCase();
      const pathLower = file.path.toLowerCase();
      const cache = app.metadataCache.getFileCache(file);
      const tagStr = (cache?.tags || []).map((t) => String(t?.tag || "").toLowerCase()).join(" ");
      let preScore = 0;
      for (const t of terms) {
        const tl = t.toLowerCase();
        if (nameLower.includes(tl)) preScore += t.length >= 3 ? 12 : 7;
        else if (tagStr.includes(tl)) preScore += 6;
        else if (pathLower.includes(tl)) preScore += 3;
      }
      return { file, preScore };
    })
    .sort((a, b) => (b.preScore - a.preScore) || ((b.file.stat?.mtime || 0) - (a.file.stat?.mtime || 0)))
    .slice(0, 400);

  const hits: VaultNoteHit[] = [];
  for (const { file, preScore } of ranked) {
    const plain = await readCachedPlainText(app, file);
    if (!plain) continue;
    const plainLower = plain.toLowerCase();

    let bodyScore = 0;
    let matchedTerms = 0;
    for (const t of terms) {
      const tl = t.toLowerCase();
      if (plainLower.includes(tl)) {
        matchedTerms++;
        bodyScore += t.length >= 3 ? 4 : 2;
      }
    }
    const totalScore = preScore + bodyScore;
    if (totalScore < 4 || (preScore === 0 && matchedTerms < 1)) continue;

    const folder = file.parent?.path && file.parent.path !== "/" ? file.parent.path : "";
    hits.push({
      path: file.path,
      basename: file.basename,
      folder,
      excerpt: buildSmartExcerpt(plain, terms, 300),
      score: totalScore,
    });
  }

  return hits
    .sort((a, b) => b.score - a.score)
    .slice(0, maxResults);
}

/** 安全更新笔记的 YAML Frontmatter status 字段（使用 Obsidian 官方 processFrontMatter） */
export async function updateVaultNoteStatus(app: App, path: string, nextStatus: string): Promise<boolean> {
  const file = app.vault.getAbstractFileByPath(path);
  if (!file || !("extension" in file)) return false;
  try {
    await app.fileManager.processFrontMatter(file as TFile, (fm) => {
      const clean = String(nextStatus || "").trim();
      if (clean) {
        fm.status = clean;
      } else {
        delete fm.status;
        if ("状态" in fm) delete fm["状态"];
      }
    });
    return true;
  } catch (_) {
    return false;
  }
}

/** 将命中的本地笔记拼装为注入 AI 提示词的结构化上下文块 */
export function formatVaultNotesContext(hits: VaultNoteHit[]): string {
  if (!hits.length) return "";
  const lines = hits.map((h, i) => {
    const loc = h.folder ? `${h.folder}/${h.basename}` : h.basename;
    return `${i + 1}. 《${h.basename}》（位置：${loc}）\n   内容摘录：${h.excerpt}`;
  });
  return `\n\n【用户本地 Obsidian 仓库相关笔记（请结合用户自身记录与藏书知识综合回答，自然引用笔记标题即可）】\n${lines.join("\n")}`;
}

export interface VaultNoteLinkRef {
  path: string;
  title: string;
  folder: string;
}

export interface VaultNoteItem {
  path: string;
  title: string;
  folderPath: string;
  /** 动态归一化后的一级目录（自动解包单根容器目录，如 I.P.A.R.A/工作领域 -> 工作领域） */
  topGroup: string;
  /** 动态归一化后的二级子目录（如 工作领域/项目 -> 项目） */
  subGroup: string;
  excerpt: string;
  tags: string[];
  status: string;
  outlinks: VaultNoteLinkRef[];
  backlinks: VaultNoteLinkRef[];
  mtime: number;
  wordCount: number;
  isZhikuBookNote?: boolean;
}

export interface VaultNotesIndex {
  /** 如果用户所有个人笔记都在同一个根容器（如 I.P.A.R.A）下，记录该容器名以便展示 */
  unwrappedRoot: string;
  items: VaultNoteItem[];
  topGroups: Array<{ name: string; count: number; subGroups: Array<{ name: string; count: number }> }>;
  allTags: Array<{ tag: string; count: number }>;
  totalLinks: number;
  hasPersonalNotes: boolean;
  zhikuBookNotesCount: number;
}

/** 扫描当前 Obsidian 仓库，通用自适应构建结构化笔记索引（兼容 I.P.A.R.A / P.A.R.A / 日记流 / 卡片盒等任意目录） */
export async function buildVaultNotesIndex(
  app: App,
  settings?: AISettings | null,
  options?: { includeZhikuBooks?: boolean },
): Promise<VaultNotesIndex> {
  const personalFiles = listUserVaultNotes(app, settings);
  const exportDir = getZhikuExportDir(settings);
  const allMd = app.vault.getMarkdownFiles().filter((f) => {
    const p = f.path.replace(/\\/g, "/");
    return !p.startsWith("智库/") && !p.startsWith("SunMoonData/") && !p.startsWith(".obsidian/");
  });
  const zhikuBookNotesCount = Math.max(0, allMd.length - personalFiles.length);
  const targetFiles: TFile[] = options?.includeZhikuBooks ? allMd : personalFiles;

  // 构建全库双向链接反查表（O(N) 一次遍历 resolvedLinks）
  const resolvedLinks = (app.metadataCache as any)?.resolvedLinks || {};
  const backlinksMap = new Map<string, Set<string>>();
  for (const [srcPath, targets] of Object.entries(resolvedLinks)) {
    if (!targets || typeof targets !== "object") continue;
    for (const dstPath of Object.keys(targets as Record<string, number>)) {
      if (dstPath === srcPath) continue;
      if (!backlinksMap.has(dstPath)) backlinksMap.set(dstPath, new Set());
      backlinksMap.get(dstPath)!.add(srcPath);
    }
  }

  // 检测是否所有笔记都位于单一顶层容器目录（如 I.P.A.R.A/...），若是则自动解包一级，避免多点一层
  const rawTopFolders = new Set<string>();
  let hasRootLooseFiles = false;
  for (const f of targetFiles) {
    const parts = f.path.replace(/\\/g, "/").split("/");
    if (parts.length <= 1) {
      hasRootLooseFiles = true;
    } else {
      rawTopFolders.add(parts[0]);
    }
  }
  let unwrappedRoot = "";
  if (!hasRootLooseFiles && rawTopFolders.size === 1) {
    const onlyTop = Array.from(rawTopFolders)[0];
    // 只有当该单一根目录下确实还有子文件夹时才解包（如 I.P.A.R.A/工作领域/...）
    const hasNestedSubdir = targetFiles.some((f) => f.path.replace(/\\/g, "/").split("/").length >= 3);
    if (hasNestedSubdir) {
      unwrappedRoot = onlyTop;
    }
  }

  const fileByPath = new Map<string, TFile>();
  for (const f of app.vault.getMarkdownFiles()) {
    fileByPath.set(f.path, f);
  }
  const toLinkRef = (p: string): VaultNoteLinkRef => {
    const tf = fileByPath.get(p);
    const title = tf ? tf.basename : p.replace(/\.md$/i, "").split("/").pop() || p;
    const folder = tf?.parent?.path && tf.parent.path !== "/" ? tf.parent.path : "";
    return { path: p, title, folder };
  };

  // 按最近修改排序，读取正文摘要（最多精读前 240 篇，保证大库丝滑不卡顿）
  const sortedFiles = targetFiles
    .slice()
    .sort((a, b) => (b.stat?.mtime || 0) - (a.stat?.mtime || 0));

  const items: VaultNoteItem[] = [];
  const topMap = new Map<string, { count: number; subs: Map<string, number> }>();
  const tagCounts = new Map<string, number>();
  let totalLinks = 0;

  for (let i = 0; i < sortedFiles.length; i++) {
    const file = sortedFiles[i];
    const normPath = file.path.replace(/\\/g, "/");
    const folderPath = file.parent?.path && file.parent.path !== "/" ? file.parent.path.replace(/\\/g, "/") : "";

    let relFolder = folderPath;
    if (unwrappedRoot && (relFolder === unwrappedRoot || relFolder.startsWith(`${unwrappedRoot}/`))) {
      relFolder = relFolder === unwrappedRoot ? "" : relFolder.slice(unwrappedRoot.length + 1);
    }
    const segs = relFolder ? relFolder.split("/").filter(Boolean) : [];
    const topGroup = segs[0] || "未分类";
    const subGroup = segs[1] || "";

    // 提取标签（正文 + frontmatter）
    const cache = app.metadataCache.getFileCache(file);
    const tagSet = new Set<string>();
    for (const t of cache?.tags || []) {
      const cleanTag = String(t?.tag || "").replace(/^#/, "").trim();
      if (cleanTag) tagSet.add(cleanTag);
    }
    const fmTags = cache?.frontmatter?.tags ?? cache?.frontmatter?.tag;
    if (Array.isArray(fmTags)) {
      for (const t of fmTags) {
        const cleanTag = String(t || "").replace(/^#/, "").trim();
        if (cleanTag) tagSet.add(cleanTag);
      }
    } else if (typeof fmTags === "string") {
      for (const t of fmTags.split(/[\s,，]+/)) {
        const cleanTag = t.replace(/^#/, "").trim();
        if (cleanTag) tagSet.add(cleanTag);
      }
    }
    const tags = Array.from(tagSet);
    for (const tg of tags) {
      tagCounts.set(tg, (tagCounts.get(tg) || 0) + 1);
    }

    const fmStatusRaw = cache?.frontmatter?.status ?? cache?.frontmatter?.["状态"];
    const status = typeof fmStatusRaw === "string" ? fmStatusRaw.trim() : "";

    // 出链 & 反向链接
    const rawOut = resolvedLinks[file.path] && typeof resolvedLinks[file.path] === "object"
      ? Object.keys(resolvedLinks[file.path]).filter((p) => p !== file.path && p.endsWith(".md"))
      : [];
    const outlinks = rawOut.map(toLinkRef);
    const rawBack = Array.from(backlinksMap.get(file.path) || []).filter((p) => p.endsWith(".md"));
    const backlinks = rawBack.map(toLinkRef);
    totalLinks += outlinks.length;

    let excerpt = "";
    let wordCount = 0;
    if (i < 60) {
      try {
        const raw = await app.vault.cachedRead(file);
        const plain = stripFrontmatterAndNoise(raw);
        wordCount = plain.replace(/\s+/g, "").length;
        excerpt = plain.length > 120 ? `${plain.slice(0, 120)}…` : plain;
      } catch (_) {}
    }

    const isZhikuBookNote =
      normPath.startsWith("智库书籍/") ||
      normPath.startsWith(`${exportDir}/`);

    items.push({
      path: file.path,
      title: file.basename,
      folderPath,
      topGroup,
      subGroup,
      excerpt,
      tags,
      status,
      outlinks,
      backlinks,
      mtime: file.stat?.mtime || 0,
      wordCount,
      isZhikuBookNote,
    });

    if (!topMap.has(topGroup)) topMap.set(topGroup, { count: 0, subs: new Map() });
    const entry = topMap.get(topGroup)!;
    entry.count += 1;
    if (subGroup) {
      entry.subs.set(subGroup, (entry.subs.get(subGroup) || 0) + 1);
    }
  }

  const topGroups = Array.from(topMap.entries())
    .map(([name, info]) => ({
      name,
      count: info.count,
      subGroups: Array.from(info.subs.entries())
        .map(([sn, sc]) => ({ name: sn, count: sc }))
        .sort((a, b) => a.name.localeCompare(b.name, "zh-CN")),
    }))
    .sort((a, b) => {
      if (a.name === "未分类") return 1;
      if (b.name === "未分类") return -1;
      return a.name.localeCompare(b.name, "zh-CN");
    });

  const allTags = Array.from(tagCounts.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 24);

  return {
    unwrappedRoot,
    items,
    topGroups,
    allTags,
    totalLinks,
    hasPersonalNotes: personalFiles.length > 0,
    zhikuBookNotesCount,
  };
}

const IPARA_DEMO_FILES: Array<{ path: string; content: string }> = [
  {
    path: "I.P.A.R.A/0-收集箱/（演示）临时灵感与待整理.md",
    content: `---\ntags: [演示, 收集箱, 灵感]\n---\n\n# 临时灵感与待整理\n\n- 周五例会提到：可以把「读过的书」和「工作项目复盘」用双链打通，这样每次写方案都能直接引用书里的底层模型。\n- 关联项目：[[（演示）Q4 知识库升级项目]]\n- 关联阅读：[[（演示）阿德勒心理学阅读笔记]]\n`,
  },
  {
    path: "I.P.A.R.A/工作领域/收集/（演示）周会待整理要点.md",
    content: `---\nstatus: 收集\ntags: [演示, 工作, 会议]\n---\n\n# 周会待整理要点\n\n- 客户反馈最看重「不改原目录结构 + 像独立软件一样好看的浏览体验」。\n- 本周优先验证 [[（演示）Q4 知识库升级项目]] 的双链阅读与 AI 问答联动。\n- 后续可结合 [[（演示）阿德勒心理学阅读笔记]] 中的课题分离思路，优化团队沟通边界。\n`,
  },
  {
    path: "I.P.A.R.A/工作领域/项目/（演示）Q4 知识库升级项目.md",
    content: `---\nstatus: 进行中\ntags: [演示, 工作, 项目]\n---\n\n# Q4 知识库升级项目\n\n## 项目目标\n把零散的工作日志、会议纪要与书房藏书整合成一套可检索、可复盘的个人知识系统。\n\n## 关键进展\n1. 已完成目录规范梳理（采用 I.P.A.R.A 四大领域划分）。\n2. 每次周会结论统一沉淀到 [[（演示）周会待整理要点]]，月底归档至 [[（演示）月度工作复盘]]。\n3. 正在把书房读过的书与工作项目用 AI 知识库打通，参考 [[（演示）第一阶段读书拆解总结]]。\n\n> 核心原则：少即是多，先跑通「记录 → 关联 → 复盘」最小闭环。\n`,
  },
  {
    path: "I.P.A.R.A/生活领域/资源/（演示）秋季生活与精力管理.md",
    content: `---\nstatus: 进行中\ntags: [演示, 生活, 精力管理]\n---\n\n# 秋季生活与精力管理\n\n- 每天保证 25 分钟深度散步与规律睡眠，下午效率提升明显。\n- 情绪波动时提醒自己回到 [[（演示）阿德勒心理学阅读笔记]] 里的「课题分离」原则：只专注自己能掌控的部分。\n`,
  },
  {
    path: "I.P.A.R.A/学习领域/项目/（演示）第一阶段读书拆解总结.md",
    content: `---\nstatus: 已完成\ntags: [演示, 学习, 复盘]\n---\n\n# 第一阶段读书拆解总结\n\n- 已完成《穷查理宝典》《被讨厌的勇气》核心章节的知识点与金句拆解。\n- 实践发现：在「笔记库」开启「联合藏书」后提问，AI 可以直接把书里的思维模型套用到 [[（演示）Q4 知识库升级项目]] 里，比单独看书有用得多。\n`,
  },
  {
    path: "I.P.A.R.A/学习领域/资源/（演示）阿德勒心理学阅读笔记.md",
    content: `---\nstatus: 常青\ntags: [演示, 学习, 心理学]\n---\n\n# 阿德勒心理学阅读笔记\n\n## 核心启发：课题分离\n区分「这是谁的课题」——别人如何评价你是别人的课题，你是否把当下该做的事做好是自己的课题。\n\n## 现实应用\n- 在 [[（演示）周会待整理要点]] 与 [[（演示）秋季生活与精力管理]] 中实践：减少情绪内耗，把精力集中在行动本身。\n`,
  },
  {
    path: "I.P.A.R.A/学习领域/资源/（演示）AI 知识库 3 分钟上手指南.md",
    content: `---\nstatus: 常青\ntags: [演示, 指南, 知识库]\n---\n\n# AI 知识库 3 分钟上手指南\n\n## 4 步玩转你的个人知识库\n1. **随时记**：点右上角「＋ 新建笔记」，输入标题回车直接创建到当前目录。\n2. **像 Notion 一样管**：右上角切换 **卡片 / 列表 / 表格 / 看板** 4 种视图；在表格里点状态胶囊、或在看板里点「→ 下一状态」，会自动写回笔记 YAML 属性。\n3. **向整个库提问**：在顶部 AI 问答栏直接提问（可先点下方目录或标签缩小范围，也能开启「📚 联合藏书」把书架里的书一起问）。\n4. **把答案存回库**：AI 回答下方会列出可点击的「引用笔记」，点「＋ 沉淀为新笔记」就能把答案和双链一键存成新笔记。\n`,
  },
  {
    path: "I.P.A.R.A/工作领域/归档/（演示）月度工作复盘.md",
    content: `---\nstatus: 归档\ntags: [演示, 工作, 复盘]\n---\n\n# 月度工作复盘\n\n## 做得好的地方\n- 坚持每天花 10 分钟整理 [[（演示）临时灵感与待整理]]，信息不再堆积失控。\n\n## 下月改进\n- 围绕 [[（演示）Q4 知识库升级项目]] 建立每周一次的智囊团复盘习惯。\n`,
  },
];

/** 检查仓库中是否存在通过本功能创建的 I.P.A.R.A 演示笔记 */
export function hasIparaDemoNotes(app: App): boolean {
  return IPARA_DEMO_FILES.some((f) => !!app.vault.getAbstractFileByPath(f.path));
}

/** 仅在用户主动点击时创建 I.P.A.R.A 演示目录与样例笔记（已存在的文件跳过，绝不覆盖用户数据） */
export async function createIparaDemoNotes(app: App): Promise<number> {
  let created = 0;
  for (const item of IPARA_DEMO_FILES) {
    const parts = item.path.split("/");
    parts.pop();
    let acc = "";
    for (const seg of parts) {
      acc = acc ? `${acc}/${seg}` : seg;
      if (!app.vault.getAbstractFileByPath(acc)) {
        try { await app.vault.createFolder(acc); } catch (_) {}
      }
    }
    if (!app.vault.getAbstractFileByPath(item.path)) {
      await app.vault.create(item.path, item.content);
      created++;
    }
  }
  return created;
}

/** 仅清理本功能生成的 6 篇 I.P.A.R.A 演示笔记，绝不触碰用户自己的任何笔记 */
export async function clearIparaDemoNotes(app: App): Promise<number> {
  let removed = 0;
  for (const item of IPARA_DEMO_FILES) {
    const af = app.vault.getAbstractFileByPath(item.path);
    if (af) {
      try {
        await app.vault.trash(af, true);
        removed++;
      } catch (_) {}
    }
  }
  return removed;
}

/** 读取单篇本地笔记原文 */
export async function readVaultNoteRaw(app: App, path: string): Promise<{ file: TFile; content: string } | null> {
  const af = app.vault.getAbstractFileByPath(path);
  if (!af || !(af as TFile).stat) return null;
  const file = af as TFile;
  try {
    const content = await app.vault.cachedRead(file);
    return { file, content };
  } catch (_) {
    return null;
  }
}

/** 在 Obsidian 原生编辑器中打开指定本地笔记 */
export async function openVaultNoteInObsidian(app: App, path: string): Promise<void> {
  try {
    await app.workspace.openLinkText(path, "", false);
  } catch (_) {}
}
