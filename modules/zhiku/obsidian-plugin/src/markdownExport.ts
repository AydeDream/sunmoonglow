import { App, DataAdapter } from "obsidian";
import { Book, Chapter, Point } from "./types";
import { DATA_DIR } from "./store";

const BAD_CHARS = /[\\/:*?"<>|#^\[\]\n\r\t]/g;

export function safeFilename(name: string, fallback = "未命名"): string {
  const s = String(name || "").replace(BAD_CHARS, " ").trim().replace(/\s+/g, " ");
  return s.slice(0, 80) || fallback;
}

export function yamlStr(s: any): string {
  const str = String(s || "").replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, " ");
  return `"${str}"`;
}

export function chapterLabel(c: { t?: string }, i: number): string {
  const num = String(i + 1).padStart(2, "0");
  return `${num} ${safeFilename(c.t || `第${i + 1}章`)}`;
}

export function buildPointOwners(books: Book[]): Record<string, string[]> {
  const idx: Record<string, string[]> = {};
  for (const b of books) {
    for (const c of b.chapters || []) {
      for (const p of c.pts || []) {
        const k = (p.k || "").trim();
        if (!k) continue;
        if (!idx[k]) idx[k] = [];
        if (!idx[k].includes(b.id)) idx[k].push(b.id);
      }
    }
  }
  return idx;
}

export function pointFilename(k: string, owners: Record<string, string[]>, book: Book): string {
  const name = safeFilename(k);
  const ownerList = owners[k] || [];
  if (ownerList.length > 1) {
    return `${name}（${safeFilename(book.title)}）`;
  }
  return name;
}

export async function loadConceptsMap(app: App): Promise<{ concepts: any[]; conceptOf: Record<string, string> }> {
  const conceptsPath = `${DATA_DIR}/concepts.json`;
  let concepts: any[] = [];
  const conceptOf: Record<string, string> = {};

  if (await app.vault.adapter.exists(conceptsPath)) {
    try {
      const raw = await app.vault.adapter.read(conceptsPath);
      concepts = JSON.parse(raw);
      if (Array.isArray(concepts)) {
        for (const g of concepts) {
          const cName = g.concept;
          for (const ref of g.points || []) {
            conceptOf[ref] = cName;
          }
        }
      }
    } catch (e) {
      console.warn("读取 concepts.json 失败", e);
    }
  }
  return { concepts, conceptOf };
}

async function ensureDir(adapter: DataAdapter, dir: string): Promise<void> {
  const parts = dir.split("/").filter(Boolean);
  let cur = "";
  for (const p of parts) {
    cur = cur ? `${cur}/${p}` : p;
    if (!(await adapter.exists(cur))) {
      await adapter.mkdir(cur);
    }
  }
}

async function writeVaultFile(adapter: DataAdapter, filePath: string, content: string): Promise<void> {
  const lastSlash = filePath.lastIndexOf("/");
  if (lastSlash > 0) {
    const dir = filePath.substring(0, lastSlash);
    await ensureDir(adapter, dir);
  }
  await adapter.write(filePath, content);
}

/**
 * 导出单本书到 Vault 的 Markdown 笔记系统（自动生成关系图谱双链）
 */
export async function exportBookMarkdown(
  app: App,
  book: Book,
  allBooks: Book[],
  baseDir = "智库书籍"
): Promise<{ chaptersCount: number; pointsCount: number }> {
  const adapter = app.vault.adapter;
  const owners = buildPointOwners(allBooks);
  const { concepts, conceptOf } = await loadConceptsMap(app);

  const title = book.title || "未命名";
  const author = book.author || "";
  const domain = (book as any).domain || "";
  const bookDir = `${baseDir}/${safeFilename(title)}`;
  const chapters = book.chapters || [];

  // 1. 章文件名映射
  const chapFiles: Record<number, string> = {};
  for (let i = 0; i < chapters.length; i++) {
    chapFiles[i] = chapterLabel(chapters[i], i);
  }

  // 2. 本书知识点文件名映射
  const ptFile: Record<string, string> = {};
  for (const c of chapters) {
    for (const p of c.pts || []) {
      const k = (p.k || "").trim();
      if (k) {
        ptFile[k] = pointFilename(k, owners, book);
      }
    }
  }

  // ---------- 3. 书 MOC（全书总览知识枢纽） ----------
  let totalPts = 0;
  for (const c of chapters) totalPts += (c.pts || []).length;

  const insightText = (book.overview?.insight || "").trim().replace(/\n/g, "<br>");
  const insightBox = insightText ? `\n    <div class="hero-quote-box">💡 <b>全书核心思想</b><br>${insightText}</div>` : "";

  const showcaseHtml = `<div class="book-showcase">
  <div class="book-3d-cover has-cover-image" data-book-id="${book.id}" data-cover="${book.id}.jpg">
    <img src="智库/covers/${book.id}.jpg" class="book-3d-cover-img" alt="《${title}》封面">
    <div class="cover-tag">智库藏书</div>
    <div class="cover-title">《${title}》</div>
    <div class="cover-author">${author || "佚名"}</div>
  </div>
  <div class="hero-info">
    <h1 class="hero-title-main">《${title}》</h1>
    <div class="hero-pills">
      <span class="hero-pill author">著者：${author || "未知"}</span>
      <span class="hero-pill domain">领域：${domain || "未分类"}</span>
      <span class="hero-pill stat">体量：${chapters.length} 章节</span>
      <span class="hero-pill stat">沉淀：${totalPts} 张知识卡片</span>
    </div>${insightBox}
  </div>
</div>`;

  const mocLines: string[] = [
    "---",
    "type: 书",
    `title: ${yamlStr(title)}`,
    `author: ${yamlStr(author)}`,
    `domain: ${yamlStr(domain)}`,
    `chapters: ${chapters.length}`,
    `points: ${totalPts}`,
    "cssclasses:",
    "  - zhiku-notion",
    "tags:",
    "  - 智库藏书",
    `  - ${safeFilename(domain) || "未分类"}`,
    "---",
    "",
    showcaseHtml,
    "",
  ];

  if (book.overview?.problem && book.overview.problem.trim()) {
    mocLines.push("> [!question] ❓ 本书试图解决的核心问题", ...book.overview.problem.trim().split("\n").map((l) => `> ${l}`), "");
  }
  if (book.overview?.answer && book.overview.answer.trim()) {
    mocLines.push("> [!success] 🎯 核心破局思路", ...book.overview.answer.trim().split("\n").map((l) => `> ${l}`), "");
  }

  // 章节全览导航（画廊视图）
  mocLines.push(`> [!gallery] 📚 章节画廊全览（共 ${chapters.length} 章）`);
  for (let i = 0; i < chapters.length; i++) {
    const c = chapters[i];
    const n = (c.pts || []).length;
    const summary = (c.summary || "").trim().replace(/\s+/g, " ");
    const summarySnippet = summary.length > 45 ? `${summary.slice(0, 45)}…` : (summary || "点击深入浏览本章提炼的重点知识卡片");
    mocLines.push(`> - [[${chapFiles[i]}]]`);
    mocLines.push(`>   \`${n} 张知识卡\``);
    mocLines.push(`>   ${summarySnippet}`);
  }
  mocLines.push("");

  // 知识卡片全量索引（折叠卡片，避免刷屏流水账）
  mocLines.push(`> [!note]- 展开知识卡片全量索引（共 ${totalPts} 个 · 点击展开）`);
  for (let i = 0; i < chapters.length; i++) {
    const pts = (chapters[i].pts || []).filter((p) => (p.k || "").trim());
    if (pts.length === 0) continue;
    mocLines.push(`> \n> #### ${chapters[i].t || `第${i + 1}章`}`);
    for (const p of pts) {
      const k = p.k.trim();
      mocLines.push(`> - [[${ptFile[k]}|${k}]]`);
    }
  }
  mocLines.push("");

  await writeVaultFile(adapter, `${bookDir}/${safeFilename(title)}.md`, mocLines.join("\n").trimEnd() + "\n");

  // ---------- 4. 章笔记（章节知识导读卡） ----------
  for (let i = 0; i < chapters.length; i++) {
    const c = chapters[i];
    const cn = chapFiles[i];
    const chapBc = `<div class="breadcrumbs"><span class="bc-item">智库藏书</span><span class="bc-sep">/</span><span class="bc-item">[[${safeFilename(title)}|《${title}》]]</span><span class="bc-sep">/</span><span class="bc-item active">${c.t || `第${i + 1}章`}</span></div>`;
    const cl: string[] = [
      "---",
      "type: 章节",
      `book: ${yamlStr(title)}`,
      `chapter: ${yamlStr(c.t || "")}`,
      `order: ${i + 1}`,
      "cssclasses:",
      "  - zhiku-notion",
      "tags:",
      "  - 智库章节",
      "---",
      "",
      chapBc,
      "",
      `# ${c.t || `第${i + 1}章`}`,
      "",
    ];
    if (c.summary && c.summary.trim()) {
      cl.push("> [!abstract] 章节精要", ...c.summary.trim().split("\n").map((l) => `> ${l}`), "");
    }
    const pts = (c.pts || []).filter((p) => (p.k || "").trim());
    if (pts.length > 0) {
      cl.push(`> [!gallery] 💡 本章核心知识卡（共 ${pts.length} 张）`);
      for (const p of pts) {
        const k = p.k.trim();
        const badge = p.one && p.one.length > 30 ? `\`${p.one.slice(0, 30)}…\`` : (p.one ? `\`${p.one}\`` : "`核心概念`");
        const desc = (p.d || "").trim().replace(/\s+/g, " ");
        const descSnippet = desc.length > 45 ? `${desc.slice(0, 45)}…` : (desc || "点击卡片进入深度认知与出处脉络");
        cl.push(`> - [[${ptFile[k]}|${k}]]`);
        cl.push(`>   ${badge}`);
        cl.push(`>   ${descSnippet}`);
      }
      cl.push("");
    }
    if (c.quotes && c.quotes.length > 0) {
      cl.push("> [!quote] 核心金句", ...c.quotes.map((q) => `> - ${q}`), "");
    }
    if (c.actions && c.actions.length > 0) {
      cl.push("> [!example] 落地行动要领", ...c.actions.map((a) => `> - ${a}`), "");
    }
    if (c.cases && c.cases.length > 0) {
      cl.push("> [!note] 实践案例与故事", ...c.cases.map((cs) => `> - ${cs}`), "");
    }
    await writeVaultFile(adapter, `${bookDir}/${cn}.md`, cl.join("\n").trimEnd() + "\n");
  }

  // ---------- 5. 知识点笔记（精炼知识卡片） ----------
  for (let i = 0; i < chapters.length; i++) {
    const c = chapters[i];
    for (const p of c.pts || []) {
      const k = (p.k || "").trim();
      if (!k) continue;
      const fn = ptFile[k];
      const others = (owners[k] || []).filter((bid) => bid !== book.id);
      const cardBc = `<div class="breadcrumbs"><span class="bc-item">智库藏书</span><span class="bc-sep">/</span><span class="bc-item">[[${safeFilename(title)}|《${title}》]]</span><span class="bc-sep">/</span><span class="bc-item">[[${chapFiles[i]}|${c.t || `第${i + 1}章`}]]</span><span class="bc-sep">/</span><span class="bc-item active">知识卡片</span></div>`;

      const pl: string[] = [
        "---",
        "type: 知识点",
        `book: ${yamlStr(title)}`,
        `chapter: ${yamlStr(c.t || "")}`,
        `author: ${yamlStr(author)}`,
        `domain: ${yamlStr(domain)}`,
      ];
      if (typeof p.src === "string" && p.src.trim()) {
        pl.push(`source: ${yamlStr(p.src)}`);
      } else if (p.source && typeof p.source === "object" && (p.source as any).quote) {
        pl.push(`source: ${yamlStr(String((p.source as any).quote).slice(0, 60))}`);
      }
      pl.push(
        "cssclasses:",
        "  - zhiku-notion",
        "tags:",
        "  - 智库知识卡",
        `  - ${safeFilename(domain) || "未分类"}`,
        "---",
        "",
        cardBc,
        "",
        `# ${k}`,
        ""
      );

      // 1. 核心洞见卡片 (Golden Quote Banner)
      if (p.one && p.one.trim()) {
        pl.push(`<div class="quote-banner"><div class="qb-tag">💡 核心洞见</div><div class="qb-text">${p.one.trim()}</div></div>\n`);
      }

      // 2. 深度解读与概念阐述
      if (p.d && p.d.trim()) {
        pl.push("> [!abstract] 📖 深度解读与概念阐述", ...p.d.trim().split("\n").map((l) => `> ${l}`), "");
      }

      // 3. 原书出处纸笺
      const rawSrc = typeof p.src === "string" ? p.src : (p.source && typeof p.source === "object" ? (p.source as any).quote : "");
      if (rawSrc && rawSrc !== p.d && rawSrc !== p.one) {
        pl.push(`<div class="source-slip"><div class="ss-head">📜 原书出处文摘</div><div class="ss-text">${String(rawSrc).trim()}</div></div>\n`);
      }

      // 3. 原文依据/出处文本
      const rawQuote = typeof p.src === "string" ? p.src.trim() : ((p.source as any)?.quote || "");
      if (rawQuote && rawQuote !== p.d && rawQuote !== p.one) {
        pl.push("> [!cite] 原书出处与溯源", ...rawQuote.split("\n").map((l: string) => `> ${l}`), "");
      }

      // 4. 知识网络与关联脉络
      const relLines: string[] = [
        "> [!info] 知识网络与关联脉络",
        `> - 所属书籍：[[${safeFilename(title)}]]`,
        `> - 所在章节：[[${chapFiles[i]}]]`,
      ];
      const cname = conceptOf[`《${title}》${k}`];
      if (cname) {
        relLines.push(`> - 聚合概念：[[${safeFilename(cname)}|${cname}]]`);
      }
      for (const bid of others) {
        const ob = allBooks.find((x) => x.id === bid);
        if (!ob) continue;
        const ok = pointFilename(k, owners, ob);
        relLines.push(`> - 跨书同类知识点：[[${ok}|《${ob.title || ""}》]]`);
      }
      pl.push(...relLines, "");

      await writeVaultFile(adapter, `${baseDir}/知识点/${fn}.md`, pl.join("\n").trimEnd() + "\n");
    }
  }

  // ---------- 6. 概念页更新 ----------
  if (concepts && concepts.length > 0) {
    for (const g of concepts) {
      const cname = g.concept;
      if (!cname) continue;
      const byBook: Record<string, string[]> = {};
      for (const ref of g.points || []) {
        const m = String(ref).match(/^《(.+?)》(.*)$/);
        if (m) {
          const bt = m[1].trim();
          const bk = m[2].trim();
          if (!byBook[bt]) byBook[bt] = [];
          byBook[bt].push(bk);
        }
      }
      if (Object.keys(byBook).length === 0) continue;

      let totalGroupPts = 0;
      for (const klist of Object.values(byBook)) totalGroupPts += klist.length;

      const cl: string[] = [
        "---",
        "type: 概念",
        `concept: ${yamlStr(cname)}`,
        `books: ${Object.keys(byBook).length}`,
        `points: ${totalGroupPts}`,
        "cssclasses:",
        "  - zhiku-notion",
        "tags:",
        "  - 概念枢纽",
        "---",
        "",
        `# ${cname}`,
        "",
        `> [!abstract] 跨书概念枢纽`,
        `> 该心智模型跨越了 **${Object.keys(byBook).length}** 本书，关联 **${totalGroupPts}** 个知识卡片。`,
        "",
      ];

      for (const [bt, ks] of Object.entries(byBook)) {
        cl.push(`> [!tip] 《${bt}》中的应用`);
        const matchedBook = allBooks.find((x) => x.title === bt);
        for (const bk of ks) {
          const pfn = matchedBook ? pointFilename(bk, owners, matchedBook) : safeFilename(bk);
          cl.push(`> - [[${pfn}|${bk}]]`);
        }
        cl.push("");
      }

      await writeVaultFile(adapter, `${baseDir}/概念/${safeFilename(cname)}.md`, cl.join("\n").trimEnd() + "\n");
    }
  }

  return { chaptersCount: chapters.length, pointsCount: totalPts };
}

/**
 * 全量导出所有藏书到 Vault 的 Markdown 笔记系统（生成全库关系图谱）
 */
export async function exportAllBooksMarkdown(
  app: App,
  allBooks: Book[],
  baseDir = "智库书籍"
): Promise<{ booksCount: number; chaptersCount: number; pointsCount: number; conceptsCount: number }> {
  let totalChaps = 0;
  let totalPts = 0;

  for (const b of allBooks) {
    const res = await exportBookMarkdown(app, b, allBooks, baseDir);
    totalChaps += res.chaptersCount;
    totalPts += res.pointsCount;
  }

  const { concepts } = await loadConceptsMap(app);
  return {
    booksCount: allBooks.length,
    chaptersCount: totalChaps,
    pointsCount: totalPts,
    conceptsCount: concepts.length,
  };
}

/**
 * 精简单篇导出：1 本书 = 1 篇排版干净的标准 Markdown 精华笔记（不产生几百个碎文件，绝不污染用户仓库）
 */
export async function exportBookDigestMarkdown(
  app: App,
  book: Book,
  baseDir = "智库书籍",
  excerpts?: Array<{ quote?: string; note?: string; chapterTitle?: string }>,
): Promise<{ path: string; chaptersCount: number; pointsCount: number }> {
  const cleanDir = String(baseDir || "智库书籍").trim().replace(/\\/g, "/").replace(/^\/+|\/+$/g, "") || "智库书籍";
  const segs = cleanDir.split("/").filter(Boolean);
  let acc = "";
  for (const seg of segs) {
    acc = acc ? `${acc}/${seg}` : seg;
    if (!app.vault.getAbstractFileByPath(acc)) {
      try { await app.vault.createFolder(acc); } catch (_) {}
    }
  }

  const fileName = `${safeFilename(book.title)}.md`;
  const filePath = `${cleanDir}/${fileName}`;
  const chapters = book.chapters || [];
  let pointsCount = 0;
  for (const ch of chapters) pointsCount += (ch.pts || []).length;

  const nowDate = new Date().toISOString().slice(0, 10);
  const lines: string[] = [
    "---",
    `title: ${yamlStr(book.title)}`,
    `author: ${yamlStr(book.author || "")}`,
    `tags: [读书笔记, 智慧书房]`,
    `chapters: ${chapters.length}`,
    `points: ${pointsCount}`,
    `exported: ${nowDate}`,
    "---",
    "",
    `# 《${book.title}》`,
    "",
  ];

  if (book.author) {
    lines.push(`> **作者**：${book.author}　｜　**共 ${chapters.length} 章 · ${pointsCount} 个核心要点**`, "");
  }

  const coreIdea = String((book as any).core || (book as any).coreIdea || (book as any).summary || "").trim();
  if (coreIdea) {
    lines.push("## 全书核心思想", "", coreIdea, "");
  }

  const coreQuestion = String((book as any).question || (book as any).coreQuestion || "").trim();
  if (coreQuestion) {
    lines.push("## 本书试图解决的核心问题", "", coreQuestion, "");
  }

  const validExcerpts = (excerpts || []).filter((e) => (e.quote && e.quote.trim()) || (e.note && e.note.trim()));
  if (validExcerpts.length > 0) {
    lines.push("## 我的划线摘录与笔记", "");
    for (const ex of validExcerpts) {
      if (ex.quote?.trim()) lines.push(`> ${ex.quote.trim().replace(/\n+/g, "\n> ")}`);
      if (ex.note?.trim()) lines.push(`- **思考**：${ex.note.trim()}`);
      if (ex.chapterTitle?.trim()) lines.push(`  *—— ${ex.chapterTitle.trim()}*`);
      lines.push("");
    }
  }

  if (chapters.length > 0) {
    lines.push("## 章节与核心要点", "");
    chapters.forEach((ch, idx) => {
      const chTitle = ch.t ? `第 ${idx + 1} 章 · ${ch.t}` : `第 ${idx + 1} 章`;
      lines.push(`### ${chTitle}`, "");
      const chSum = String((ch as any).summary || (ch as any).s || "").trim();
      if (chSum) lines.push(chSum, "");
      const pts = ch.pts || [];
      for (const pt of pts) {
        const k = String(pt.k || "").trim();
        const d = String(pt.d || "").trim();
        if (k && d) lines.push(`- **${k}**：${d}`);
        else if (k) lines.push(`- **${k}**`);
        else if (d) lines.push(`- ${d}`);
      }
      if (pts.length > 0) lines.push("");
    });
  }

  const mdContent = lines.join("\n").trim() + "\n";
  const existing = app.vault.getAbstractFileByPath(filePath);
  if (existing && (existing as any).stat) {
    await app.vault.modify(existing as any, mdContent);
  } else {
    await app.vault.create(filePath, mdContent);
  }

  return { path: filePath, chaptersCount: chapters.length, pointsCount };
}
