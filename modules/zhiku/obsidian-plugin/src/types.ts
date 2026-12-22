// 智库 · 拆书数据模型（对齐 schema.json）

export interface Point {
  k: string; // 知识点标题（概念名）
  d: string; // 知识点解释
  one?: string; // 一句话人话版（可选，拆书后由脚本补写）
  kind?: "theory" | "view" | "fact" | "method";
  src?: string; // 已核对的原文短句；旧数据可能为空
  source?: SourceEvidence;
}

export interface SourceEvidence {
  status: "verified" | "pending";
  sourceId?: string; // 规范化原文的 SHA-256
  chapterIndex?: number; // 从 0 开始
  start?: number; // 在规范化全文中的字符位置
  end?: number;
  quote?: string; // 原文连续片段
}

export interface Chapter {
  t: string; // 章节标题
  skippedReason?: string; // 服务商拒绝时保留原文、明确标记未拆解
  domains?: string[]; // 本章命中的学科维度，可跨学科
  pts: Point[]; // 核心知识点
  quotes?: string[]; // 金句摘录
  actions?: string[]; // 行动清单
  summary?: string; // 章节摘要（AI 生成，缺失时占位）
  cases?: string[]; // 案例（AI 生成，缺失时占位）
}

export interface Persona {
  emoji: string; // 席位头像表情
  voice: string; // 代言人称呼
  line?: string; // 一句主张/口头禅（智囊团卡片展示用）
}

export interface BookOverview {
  problem?: string; // 这本书解决什么问题
  insight?: string; // 核心观点是什么
  learn?: string; // 能学到什么
  answer?: string; // 这本书回答的是什么
}

export interface Method {
  name: string;
  scene?: string[]; // 适用场景
  steps?: string[]; // 操作步骤
  boundary?: string; // 使用边界
  sourcePoints?: string[];
  sourceEvidence?: SourceEvidence[];
}

export interface Book {
  id: string;
  title: string;
  author: string;
  color: string; // 封面渐变色（CSS gradient）
  nodeColor: string; // 知识图谱节点色（hex）
  persona: Persona;
  chapters: Chapter[];
  category?: string; // 书籍分类（心理学 / 哲学 / 历史 / 商业，AI 自动识别）
  domain?: string;
  source?: { id: string; path: string };
  coverUrl?: string; // 自定义或提取到的封面图片路径/URL
  overview?: BookOverview; // 全书总览（AI 生成，缺失时占位）
  methods?: Method[]; // 方法应用（AI 生成，缺失时占位）
  skills?: string[]; // 关联实战技能 ID 列表
  pending?: BookPending; // 拆解后处理候选（等待用户确认）
  importState?: { status: "ready"; originalPath?: string; originalFilePath?: string; introBasis?: string };
  rawChapters?: Array<[string, string]>;
}

export interface SkillPersona {
  emoji: string; // 书灵头像
  voice: string; // 作者称呼（如：欧文·D·亚隆）
  line: string; // 第一人称引言（一句口头禅）
}

export interface Skill {
  id: string;
  icon: string;
  name: string;
  from: string;
  desc: string;
  steps: string[];
  input: { label: string; ph: string };
  prompt: string;
  category?: string; // 场景分组（决策判断 / 复盘成长 / 育儿陪伴…）
  trigger?: string; // 一句话触发语（什么时候用）
  persona?: SkillPersona; // 书灵人格（技能 = 请作者出场）
  when?: string[]; // 何时调用（适用场景）
  criteria?: string[]; // 完成标准（怎么算用到位了）
  boundary?: string[]; // 使用边界（什么时候别用）
  src?: { bookId?: string; book?: string; chapters?: string[]; addedAt?: string; status?: "verified" | "pending"; evidence?: SourceEvidence[] }; // 来源（可追溯）
}

// ---------- 拆解后处理：等待确认的候选（写在 book.pending，确认后才入 skills/people） ----------
export interface PendingSkill {
  name: string;
  icon?: string;
  category?: string;
  trigger?: string;
  desc?: string;
  when?: string[];
  steps?: string[];
  criteria?: string[];
  boundary?: string[];
  input?: { label: string; ph: string };
  prompt?: string;
  persona?: SkillPersona;
  sourceChapters?: string[];
  sourcePoints?: string[];
  sourceEvidence?: SourceEvidence[];
  rationale?: string; // 为什么判定为技能
  _off?: boolean; // 界面内：被取消勾选
}

export interface PendingThinker {
  name: string;
  emoji?: string;
  rgb?: string;
  title?: string;
  known?: string;
  gives?: string;
  line?: string;
  rationale?: string;
  matchedExisting?: string | null; // 已匹配到现有顾问（只做关联）
  authorRaw?: string;
  _off?: boolean;
}

export interface BookPending {
  kind?: string;
  v?: number;
  createdAt?: string;
  model?: string;
  skills?: PendingSkill[];
  thinker?: PendingThinker | null;
  authorRaw?: string;
}

// people.json 的条目：新建顾问（key=paN）或对已有顾问的关联记录（mapsTo）
export interface PersonExtra {
  key: string;
  mapsTo?: string;
  bookKeys?: string[];
  name?: string;
  emoji?: string;
  rgb?: string;
  title?: string;
  known?: string;
  gives?: string;
  line?: string;
  createdAt?: string;
  deleted?: boolean;
}

// 拆解断点/待继续任务
export interface PendingDissection {
  sourceId: string;
  title: string;
  author: string;
  coverUrl?: string;
  completedChapters: number;
  totalChapters: number;
  updatedAt: string;
  error?: string;
  failedChapterIndex?: number;
}

// 从 Book 统计知识点数
export function countPoints(b: Book): number {
  return b.chapters.reduce((n, c) => n + (c.pts?.length ?? 0), 0);
}
