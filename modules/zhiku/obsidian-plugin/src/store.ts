// vault 内数据读写：智库/books.json、skills.json 与 people.json
import { App } from "obsidian";
import type { Book, PersonExtra, Skill, PendingSkill, PendingThinker, PendingDissection } from "./types";
import { skillEvidence } from "./sourceEvidence";
import { fallbackSkillsFromMethods } from "./post";
import { IS_PERSONAL } from "../../../../src/edition";
import { DEFAULT_BOOK_HOW_TO_READ, DEFAULT_HOW_TO_READ_SKILLS } from "./default-book";

export const DATA_DIR = "智库";
const BOOKS_PATH = `${DATA_DIR}/books.json`;
const SKILLS_PATH = `${DATA_DIR}/skills.json`;
const PEOPLE_PATH = `${DATA_DIR}/people.json`;
const LEARNING_PATH = `${DATA_DIR}/learning.json`;
const REVIEW_PATH = `${DATA_DIR}/review.json`;
const SESSIONS_PATH = `${DATA_DIR}/sessions.json`;
const AVATARS_PATH = `${DATA_DIR}/avatars.json`;
const READING_PATH = `${DATA_DIR}/reading.json`;
const STUDY_PATH = `${DATA_DIR}/study.json`;
const AI_POLICY_PATH = `${DATA_DIR}/ai-policy.json`;

export interface SessionRecord {
  id: string;
  kind: "thinker" | "salon";
  q: string;
  ts?: number;
  date?: string;
  people?: string[];
  bookIds?: string[];
  content?: string;
  mode?: "consult" | "meeting";
  participantIds?: string[];
  messages?: Array<{ role: "user" | "advisor" | "summary"; text: string; personId?: string; personName?: string; phase?: string; ts: number; citations?: Array<{ id: string; book: string; chapter: string; point: string; quote?: string; sourceId?: string; start?: number | null; end?: number | null }> }>;
  phase?: "opening" | "cross" | "ongoing";
  pendingIds?: string[];
  pendingTask?: string;
  notes?: Array<{ text: string; ts?: number }>;
}

export async function loadAvatars(app: App): Promise<Record<string, string>> {
  const data = await readJson<Record<string, string>>(app, AVATARS_PATH, {});
  return data && !Array.isArray(data) && typeof data === "object" ? data : {};
}

export async function saveAvatar(app: App, id: string, data: string | null): Promise<Record<string, string>> {
  if (!/^[A-Za-z0-9_-]{1,80}$/.test(id)) throw new Error("人物 ID 无效");
  if (data !== null && (!/^data:image\/(jpeg|png|webp);base64,/.test(data) || data.length > 700_000)) {
    throw new Error("头像图片格式或大小无效");
  }
  const avatars = await loadAvatars(app);
  if (data === null) delete avatars[id];
  else avatars[id] = data;
  await writeJson(app, AVATARS_PATH, avatars);
  return avatars;
}

export interface LearningEntry {
  ownWords: string;
  scenario: string;
  analysis: string;
}
export type LearningRecords = Record<string, LearningEntry>;

async function readJson<T>(app: App, path: string, fallback: T, strict = false): Promise<T> {
  try {
    if (await app.vault.adapter.exists(path)) {
      const raw = await app.vault.adapter.read(path);
      return JSON.parse(raw) as T;
    }
  } catch (e) {
    console.warn("读取失败", path, e);
    if (strict) throw new Error("藏书数据读取失败，请检查数据文件后重新读取。");
  }
  return fallback;
}

async function writeJson(app: App, path: string, data: unknown): Promise<void> {
  if (!(await app.vault.adapter.exists(DATA_DIR))) await app.vault.adapter.mkdir(DATA_DIR);
  await app.vault.adapter.write(path, JSON.stringify(data, null, 2));
}

export async function loadBooks(app: App): Promise<Book[]> {
  const books = await readJson<Book[]>(app, BOOKS_PATH, [], true);
  if (!Array.isArray(books)) throw new Error("藏书数据格式不正确，请恢复数据后重新读取。");
  if (books.length === 0) {
    const defaultBooks = [DEFAULT_BOOK_HOW_TO_READ];
    try {
      await writeJson(app, BOOKS_PATH, defaultBooks);
    } catch (_) {}
    return defaultBooks;
  }
  return books;
}

export async function loadSkills(app: App): Promise<Skill[]> {
  const skills = await readJson<Skill[]>(app, SKILLS_PATH, [], true);
  if (!Array.isArray(skills)) throw new Error("技能数据格式不正确，请恢复数据后重新读取。");
  if (skills.length === 0 && DEFAULT_HOW_TO_READ_SKILLS.length > 0) {
    try {
      await writeJson(app, SKILLS_PATH, DEFAULT_HOW_TO_READ_SKILLS);
    } catch (_) {}
    return DEFAULT_HOW_TO_READ_SKILLS;
  }
  return skills;
}

export async function loadPeople(app: App): Promise<PersonExtra[]> {
  const people = await readJson<PersonExtra[]>(app, PEOPLE_PATH, []);
  return Array.isArray(people) ? people : [];
}

export async function savePeople(app: App, people: PersonExtra[]): Promise<void> {
  await writeJson(app, PEOPLE_PATH, people);
}

/** AI 回答规则与模式配置（ai-policy.json）：不存在时返回 null，由调用方用内置兜底 */
export async function loadAiPolicy(app: App): Promise<any | null> {
  const v = await readJson<any>(app, AI_POLICY_PATH, null as any);
  return v && typeof v === "object" ? v : null;
}

/** 复习数据（review.json）：不存在时返回 null（由调用方决定迁移或初始化） */
export async function loadReview(app: App): Promise<unknown | null> {
  try {
    if (await app.vault.adapter.exists(REVIEW_PATH)) {
      const raw = await app.vault.adapter.read(REVIEW_PATH);
      return JSON.parse(raw) as unknown;
    }
  } catch (e) {
    console.warn("读取失败", REVIEW_PATH, e);
  }
  return null;
}

export async function saveReview(app: App, data: unknown): Promise<void> {
  await writeJson(app, REVIEW_PATH, data);
}

export async function loadLearning(app: App): Promise<LearningRecords> {
  return readJson<LearningRecords>(app, LEARNING_PATH, {});
}

export async function saveLearningEntry(app: App, key: string, entry: LearningEntry): Promise<void> {
  const records = await loadLearning(app);
  records[key] = entry;
  await writeJson(app, LEARNING_PATH, records);
}

export async function saveBook(app: App, book: Book): Promise<void> {
  const books = await loadBooks(app);
  const idx = books.findIndex((b) => b.id === book.id);
  if (idx >= 0) books[idx] = book;
  else books.push(book);
  await writeJson(app, BOOKS_PATH, books);
}

export async function saveBooks(app: App, books: Book[]): Promise<void> {
  await writeJson(app, BOOKS_PATH, books);
}

export async function saveSkills(app: App, skills: Skill[]): Promise<void> {
  await writeJson(app, SKILLS_PATH, skills);
}

export function sanitizeSkill(c: PendingSkill, n: number, book: Book): Skill {
  const voice = String(
    (c.persona && c.persona.voice) || (book.persona && book.persona.voice) || (book.author || "").split("/")[0].trim()
  ).slice(0, 30);
  return {
    id: `sk${n}`,
    icon: (c.icon || "⚡").slice(0, 4),
    name: (c.name || "").slice(0, 30),
    from: `《${book.title}》· ${voice}`,
    desc: (c.desc || "").slice(0, 120),
    when: (c.when || []).slice(0, 4),
    steps: (c.steps || []).slice(0, 6),
    criteria: (c.criteria || []).slice(0, 4),
    boundary: (c.boundary || []).slice(0, 4),
    input: c.input || { label: "你的具体情况", ph: "例如：说说你现在的处境…" },
    prompt: (c.prompt || "").slice(0, 1500),
    category: c.category || "书里方法",
    trigger: c.trigger || "",
    persona: c.persona || { emoji: c.icon || "⚡", voice, line: "" },
    src: {
      bookId: book.id,
      book: book.title,
      chapters: (c.sourceChapters || []).slice(0, 5),
      addedAt: new Date().toISOString().slice(0, 10),
      evidence: skillEvidence(book, c),
      status: skillEvidence(book, c).length ? "verified" : "pending",
    },
  };
}

export async function commitBookSkills(
  app: App,
  book: Book
): Promise<{ addedSkills: number }> {
  let addedSkills = 0;
  let candidateSkills: PendingSkill[] = [...(book.pending?.skills || [])];

  // 兜底：若后处理 runPostDissect 未产出足够技能，直接使用 fallbackSkillsFromMethods 提炼高质量实践技能
  if (candidateSkills.length === 0) {
    candidateSkills = fallbackSkillsFromMethods(book, []);
  }

  if (candidateSkills.length > 0) {
    const skills = await loadSkills(app);
    const existing = new Set(skills.map((s) => s.name));
    let nextN = 1;
    for (const s of skills) {
      const m = /^sk(\d+)$/.exec(String(s.id || ""));
      if (m) nextN = Math.max(nextN, parseInt(m[1], 10) + 1);
    }
    for (const c of candidateSkills) {
      const name = String(c.name || "").trim();
      if (!name || existing.has(name)) continue;
      skills.push(sanitizeSkill(c, nextN, book));
      existing.add(name);
      addedSkills++;
      nextN++;
    }
    if (addedSkills > 0) {
      await saveSkills(app, skills);
    }
  }

  return { addedSkills };
}

export async function loadSessions(app: App): Promise<SessionRecord[]> {
  const s = await readJson<SessionRecord[]>(app, SESSIONS_PATH, []);
  return Array.isArray(s) ? s : [];
}

export async function saveSessions(app: App, sessions: SessionRecord[]): Promise<void> {
  await writeJson(app, SESSIONS_PATH, sessions);
}

export async function saveLearningRecords(app: App, records: LearningRecords): Promise<void> {
  await writeJson(app, LEARNING_PATH, records);
}

/** 阅读数据（reading.json）：进度 + 高亮批注；不存在时返回 null */
export async function loadReading(app: App): Promise<unknown | null> {
  try {
    if (await app.vault.adapter.exists(READING_PATH)) {
      const raw = await app.vault.adapter.read(READING_PATH);
      return JSON.parse(raw) as unknown;
    }
  } catch (e) {
    console.warn("读取失败", READING_PATH, e);
  }
  return null;
}

export async function saveReading(app: App, data: unknown): Promise<void> {
  await writeJson(app, READING_PATH, data);
}

/** 知识学习专属批注与书签，和原文阅读 reading.json 分开保存 */
export async function loadStudy(app: App): Promise<{ v?: number; marks?: unknown[]; bookmarks?: unknown[] } | null> {
  return readJson(app, STUDY_PATH, null, true);
}

export async function saveStudy(app: App, data: unknown): Promise<void> {
  await writeJson(app, STUDY_PATH, data);
}

// ---------------------------------------------------------------- 书籍删除级联
export interface DeleteImpact {
  chapters: number;
  points: number;
  skills: Array<{ id?: string; name?: string }>;
  people: Array<{ key?: string; name?: string }>;
  peopleUnlink: Array<{ name: string; remain: number }>;
  sessions: Array<{ id?: string; q?: string }>;
  reviewCards: number;
  reviewCardsTotal: number;
  learningNotes: number;
  readingMarks: number;
  readingBookmarks: number;
  studyMarks: number;
  studyBookmarks: number;
}

function skillFromBook(s: Skill, bookId: string, title: string): boolean {
  const src = s.src;
  if (!src) return false;
  return src.bookId === bookId || (!!title && src.book === title);
}

/** 统计删除一本书的影响范围（预览用） */
export async function collectDeleteImpact(app: App, bookId: string): Promise<{ book: Book; impact: DeleteImpact } | null> {
  const books = await loadBooks(app);
  const book = books.find((b) => b.id === bookId);
  if (!book) return null;
  const title = book.title || "";
  const skills = await loadSkills(app);
  const hitSkills = skills.filter((s) => skillFromBook(s, bookId, title));
  const people = await loadPeople(app);
  const hitPeople: Array<{ key?: string; name?: string }> = [];
  const unlinkPeople: Array<{ name: string; remain: number }> = [];
  for (const p of people) {
    const bk = p.bookKeys && p.bookKeys.length ? p.bookKeys : [];
    if (bk.includes(bookId)) {
      const remain = bk.filter((x) => x !== bookId);
      if (remain.length) unlinkPeople.push({ name: p.name || p.mapsTo || p.key, remain: remain.length });
      else hitPeople.push({ key: p.key, name: p.name || p.mapsTo });
    }
  }
  const sessions = await loadSessions(app);
  const hitSessions = sessions.filter((s) => (s.bookIds || []).includes(bookId));
  const rv = (await loadReview(app)) as { cards?: Record<string, unknown> } | null;
  const cards = (rv && rv.cards) || {};
  const reviewCards = Object.keys(cards).filter((k) => k.startsWith(bookId + ":")).length;
  const learning = await loadLearning(app);
  const learningNotes = Object.keys(learning).filter((k) => k.startsWith(bookId + ":")).length;
  const reading = (await loadReading(app)) as { marks?: Array<{ bookId?: string }>; bookmarks?: Array<{ bookId?: string }> } | null;
  const readingMarks = ((reading && reading.marks) || []).filter((m) => m && m.bookId === bookId).length;
  const readingBookmarks = ((reading && reading.bookmarks) || []).filter((m) => m && m.bookId === bookId).length;
  const study = await loadStudy(app);
  const studyMarks = ((study?.marks || []) as Array<{ bookId?: string }>).filter((m) => m && m.bookId === bookId).length;
  const studyBookmarks = ((study?.bookmarks || []) as Array<{ bookId?: string }>).filter((m) => m && m.bookId === bookId).length;
  return {
    book,
    impact: {
      chapters: (book.chapters || []).length,
      points: (book.chapters || []).reduce((n, c) => n + (c.pts?.length ?? 0), 0),
      skills: hitSkills.map((s) => ({ id: s.id, name: s.name })),
      people: hitPeople,
      peopleUnlink: unlinkPeople,
      sessions: hitSessions.map((s) => ({ id: s.id, q: s.q })),
      reviewCards,
      reviewCardsTotal: Object.keys(cards).length,
      learningNotes,
      readingMarks,
      readingBookmarks,
      studyMarks,
      studyBookmarks,
    },
  };
}

/** 执行书籍级联删除：备份与清理专属数据文件 */
export async function deleteBookData(app: App, bookId: string): Promise<{
  title: string;
  removedSkills: Array<{ id?: string; name?: string }>;
  removedPeople: Array<{ key?: string; name?: string }>;
  unlinkedPeople: Array<{ name: string; remain: number }>;
  removedSessions: number;
  removedReviewCards: number;
  removedLearningNotes: number;
  removedReadingMarks: number;
  removedReadingBookmarks: number;
  removedStudyMarks: number;
  removedStudyBookmarks: number;
  backup: string;
} | null> {
  const collected = await collectDeleteImpact(app, bookId);
  if (!collected) return null;
  const { book, impact } = collected;
  const title = book.title || "";

  // 备份
  const stamp = new Date().toISOString().replace(/[-:T]/g, "").slice(0, 14);
  const backupDir = `${DATA_DIR}/.backups/delete-${bookId}-${stamp}`;
  try {
    if (!(await app.vault.adapter.exists(`${DATA_DIR}/.backups`))) {
      await app.vault.adapter.mkdir(`${DATA_DIR}/.backups`);
    }
    await app.vault.adapter.mkdir(backupDir);
    for (const name of ["books.json", "skills.json", "people.json", "sessions.json", "review.json", "learning.json", "reading.json", "study.json"]) {
      const p = `${DATA_DIR}/${name}`;
      if (await app.vault.adapter.exists(p)) {
        const raw = await app.vault.adapter.read(p);
        await app.vault.adapter.write(`${backupDir}/${name}`, raw);
      }
    }
  } catch (e) {
    console.warn("备份失败（继续删除）", e);
  }

  // 1) 书籍
  const books = await loadBooks(app);
  await saveBooks(app, books.filter((b) => b.id !== bookId));

  // 2) 技能
  const skills = await loadSkills(app);
  await saveSkills(app, skills.filter((s) => !skillFromBook(s, bookId, title)));

  // 3) 顾问
  const people = await loadPeople(app);
  const keptPeople: PersonExtra[] = [];
  for (const p of people) {
    const bk = p.bookKeys || [];
    if (bk.includes(bookId)) {
      const remain = bk.filter((x) => x !== bookId);
      if (!remain.length) continue;
      p.bookKeys = remain;
    }
    keptPeople.push(p);
  }
  await savePeople(app, keptPeople);

  // 4) 会话
  const sessions = await loadSessions(app);
  await saveSessions(app, sessions.filter((s) => !(s.bookIds || []).includes(bookId)));

  // 5) 复习
  const rv = (await loadReview(app)) as { cards?: Record<string, unknown>; logs?: Array<{ key?: string }> } | null;
  if (rv && typeof rv === "object") {
    const cards = rv.cards || {};
    rv.cards = Object.fromEntries(Object.entries(cards).filter(([k]) => !k.startsWith(bookId + ":")));
    if (Array.isArray(rv.logs)) {
      for (const entry of rv.logs) {
        if (entry && typeof entry.key === "string" && entry.key.startsWith(bookId + ":")) entry.key = "";
      }
    }
    await saveReview(app, rv);
  }

  // 6) 学习随记
  try {
    if (await app.vault.adapter.exists(LEARNING_PATH)) {
      const learning = await loadLearning(app);
      const kept = Object.fromEntries(Object.entries(learning).filter(([k]) => !k.startsWith(bookId + ":")));
      await saveLearningRecords(app, kept);
    }
  } catch (e) {
    console.warn("随记清理失败", e);
  }

  // 7) 阅读进度 / 高亮 / 批注
  try {
    if (await app.vault.adapter.exists(READING_PATH)) {
      const reading = (await loadReading(app)) as {
        progress?: Record<string, unknown>;
        marks?: Array<{ bookId?: string }>;
        bookmarks?: Array<{ bookId?: string }>;
      } | null;
      if (reading && typeof reading === "object") {
        if (reading.progress && typeof reading.progress === "object") {
          delete reading.progress[bookId];
        }
        reading.marks = (reading.marks || []).filter((m) => !(m && m.bookId === bookId));
        reading.bookmarks = (reading.bookmarks || []).filter((m) => !(m && m.bookId === bookId));
        await saveReading(app, reading);
      }
    }
  } catch (e) {
    console.warn("阅读标注清理失败", e);
  }

  // 8) 知识学习专属摘录 / 笔记 / 书签
  try {
    const study = await loadStudy(app);
    if (study) {
      study.marks = ((study.marks || []) as Array<{ bookId?: string }>).filter((m) => m?.bookId !== bookId);
      study.bookmarks = ((study.bookmarks || []) as Array<{ bookId?: string }>).filter((m) => m?.bookId !== bookId);
      await saveStudy(app, study);
    }
  } catch (e) {
    console.warn("知识学习标注清理失败", e);
  }

  // 9) 阅读缓存 read/ 目录与 manifest.json 条目
  try {
    const readPaths = [`${DATA_DIR}/read/${bookId}`, `${DATA_DIR}/read/b${bookId}`];
    for (const rp of readPaths) {
      if (await app.vault.adapter.exists(rp)) {
        await app.vault.adapter.rmdir(rp, true);
      }
    }
    const manifestPath = `${DATA_DIR}/read/manifest.json`;
    if (await app.vault.adapter.exists(manifestPath)) {
      try {
        const manifest = JSON.parse(await app.vault.adapter.read(manifestPath));
        if (manifest && typeof manifest === "object") {
          let changed = false;
          const bookEntries = (manifest.books && typeof manifest.books === "object") ? manifest.books : manifest;
          if (bookEntries[bookId]) { delete bookEntries[bookId]; changed = true; }
          if (bookEntries[`b${bookId}`]) { delete bookEntries[`b${bookId}`]; changed = true; }
          for (const [k, v] of Object.entries(bookEntries)) {
            if (v && typeof v === "object" && ((v as any).title === title || (v as any).title === book.title)) {
              delete bookEntries[k];
              changed = true;
            }
          }
          if (changed) {
            await app.vault.adapter.write(manifestPath, JSON.stringify(manifest, null, 2));
          }
        }
      } catch {}
    }
  } catch (e) {
    console.warn("阅读缓存清理失败", e);
  }

  // 10) 拆解缓存 .dissect-cache/ 与 sources/
  try {
    const cacheDir = `${DATA_DIR}/.dissect-cache`;
    if (await app.vault.adapter.exists(cacheDir)) {
      const list = await app.vault.adapter.list(cacheDir);
      for (const f of list.files || []) {
        if (!f.endsWith(".json")) continue;
        try {
          const txt = await app.vault.adapter.read(f);
          const d = JSON.parse(txt);
          const t = (d.meta?.meta?.title || d.meta?.title || "").trim();
          const sId = String(d.sourceId || "");
          if (t === title || (book.source?.id && sId === String(book.source.id))) {
            await app.vault.adapter.remove(f);
            if (await app.vault.adapter.exists(f + ".bak")) await app.vault.adapter.remove(f + ".bak");
          }
        } catch {}
      }
    }
    if (book.source?.id) {
      const srcFile = `${DATA_DIR}/sources/${book.source.id}.txt`;
      if (await app.vault.adapter.exists(srcFile)) {
        await app.vault.adapter.remove(srcFile);
      }
    }
  } catch (e) {
    console.warn("拆解断点缓存清理失败", e);
  }

  // 11) 封面文件 covers/
  try {
    const coverDir = `${DATA_DIR}/covers`;
    if (await app.vault.adapter.exists(coverDir)) {
      for (const ext of [".jpg", ".png", ".webp", ".jpeg"]) {
        const cp = `${coverDir}/${bookId}${ext}`;
        if (await app.vault.adapter.exists(cp)) await app.vault.adapter.remove(cp);
      }
    }
  } catch (e) {
    console.warn("封面文件清理失败", e);
  }

  if (IS_PERSONAL) {
    try {
      const noteDirs = [`智库书籍/${title}`, `智库书籍/《${title}》`, `智库笔记/${title}`, `智库笔记/《${title}》`];
      for (const nd of noteDirs) {
        if (await app.vault.adapter.exists(nd)) {
          await app.vault.adapter.rmdir(nd, true);
        }
      }
      for (const ptDir of ["智库书籍/知识点", "智库笔记/知识点"]) {
        if (await app.vault.adapter.exists(ptDir)) {
          const ptList = await app.vault.adapter.list(ptDir);
          for (const f of ptList.files || []) {
            if (!f.endsWith(".md")) continue;
            try {
              const content = await app.vault.adapter.read(f);
              if (
                content.includes(`book: "${title}"`) ||
                content.includes(`book: "《${title}》"`) ||
                content.includes(`book: '${title}'`) ||
                content.includes(`bookId: "${bookId}"`) ||
                content.includes(`所属：[[${title}]]`) ||
                content.includes(`所属书籍：[[${title}]]`)
              ) {
                await app.vault.adapter.remove(f);
              }
            } catch {}
          }
        }
      }
    } catch (e) {
      console.warn("导出笔记文件清理失败", e);
    }
  }

  return {
    title,
    removedSkills: impact.skills,
    removedPeople: impact.people,
    unlinkedPeople: impact.peopleUnlink,
    removedSessions: impact.sessions.length,
    removedReviewCards: impact.reviewCards,
    removedLearningNotes: impact.learningNotes,
    removedReadingMarks: impact.readingMarks,
    removedReadingBookmarks: impact.readingBookmarks,
    removedStudyMarks: impact.studyMarks,
    removedStudyBookmarks: impact.studyBookmarks,
    backup: backupDir,
  };
}

export async function dataProblem(app: App): Promise<string> {
  if (!(await app.vault.adapter.exists(BOOKS_PATH))) {
    try {
      if (!(await app.vault.adapter.exists(DATA_DIR))) await app.vault.adapter.mkdir(DATA_DIR);
      await app.vault.adapter.write(BOOKS_PATH, "[]");
    } catch (_) {}
    return "";
  }
  return "";
}

/**
 * 读取本地未完成或中断的拆解断点任务（保存在智库/.dissect-cache/中）
 */
export async function loadPendingDissections(app: App, books?: Book[]): Promise<PendingDissection[]> {
  const adapter = app.vault.adapter;
  const cacheDir = `${DATA_DIR}/.dissect-cache`;
  const sourceDir = `${DATA_DIR}/sources`;
  if (!(await adapter.exists(cacheDir))) return [];

  const listResult = await adapter.list(cacheDir);
  const files = listResult.files || [];
  const list: PendingDissection[] = [];

  const loadedBooks = books || await loadBooks(app).catch(() => []);
  const existingBookSourceIds = new Set(loadedBooks.map((b) => b.source?.id).filter(Boolean));

  const pending = await Promise.all(files.map(async (file): Promise<PendingDissection | null> => {
    if (!file.endsWith(".json") || file.endsWith(".bak")) return null;
    try {
      const data = JSON.parse(await adapter.read(file));
      if (!data || !data.sourceId) return null;
      const sourceId = String(data.sourceId);
      if (existingBookSourceIds.has(sourceId)) return null;

      const title = (data.meta?.meta?.title || data.meta?.title || "").trim();
      if (!title || title === "未知") return null;

      const author = (data.meta?.meta?.author || data.meta?.author || "").trim();
      const chapters = data.chapters || {};
      const completed = Object.keys(chapters).length;
      const total = data.total || (data.meta?.toc || []).length || 0;

      // 确保原文字符文件存在，方可直接恢复拆解
      const sourcePath = `${sourceDir}/${sourceId}.txt`;
      if (await adapter.exists(sourcePath)) {
        return {
          sourceId,
          title,
          author,
          completedChapters: completed,
          totalChapters: total,
          updatedAt: data.updatedAt || "",
          error: typeof data.error === "string" ? data.error : undefined,
          failedChapterIndex: /^chapter:(\d+)$/.test(String(data.stage || ""))
            ? Number(String(data.stage).slice(8)) - 1 : undefined,
        };
      }
    } catch {}
    return null;
  }));
  list.push(...pending.filter((item): item is PendingDissection => item !== null));

  // 按更新时间倒序排列，最新中断的排在最前
  list.sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
  return list;
}

/**
 * 放弃并清理指定的未完成拆解任务断点缓存
 */
export async function removePendingDissection(app: App, sourceId: string): Promise<void> {
  const adapter = app.vault.adapter;
  const cacheDir = `${DATA_DIR}/.dissect-cache`;
  const path = `${cacheDir}/${sourceId}.json`;
  const bak = `${cacheDir}/${sourceId}.json.bak`;
  if (await adapter.exists(path)) await adapter.remove(path);
  if (await adapter.exists(bak)) await adapter.remove(bak);
}
