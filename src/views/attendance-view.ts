/**
 * 日月同辉 (SunMoonGlow) - 人员出勤统计表视图模块
 *
 * 规范：遵循 UI_COMPONENTS.md（glowButton / .glow-card / glowTag / .glow-input），
 * 完整支持浅色 / lunar / vinyl 三皮肤令牌，类 Excel 交互：
 * - 表头带铅笔图标，点击即可自主改名（支持增删列）
 * - 姓名/备注单元格直接点击编辑，出勤格一键轮换状态（出勤/迟到/请假/缺勤）
 * - 自动实时统计每人出勤率、每列实到人数与整体平均出勤率，支持导出 CSV
 */

import { esc, glowButton } from '../ui-components';

function renderGlowTag(variant: string, size: 'sm' | 'md', label: string): string {
  return `<span class="glow-tag" data-variant="${esc(variant)}" data-size="${esc(size)}">${esc(label)}</span>`;
}

export type AttendanceColKind = 'text' | 'status';
export type AttendanceAlign = 'left' | 'center' | 'right';
export type AttendanceCategory = 'attendance' | 'meeting' | 'activity' | 'other';
export type AttendanceCategoryFilter = 'all' | AttendanceCategory;

export const ATTENDANCE_CATEGORIES: ReadonlyArray<{ key: AttendanceCategory; label: string; tagVariant: string }> = [
  { key: 'attendance', label: '出勤', tagVariant: 'warm' },
  { key: 'meeting', label: '会议', tagVariant: 'info' },
  { key: 'activity', label: '活动', tagVariant: 'success' },
  { key: 'other', label: '其他', tagVariant: 'neutral' },
];

export interface AttendanceCellStyle {
  bg?: string;
  color?: string;
  bold?: boolean;
  italic?: boolean;
  strike?: boolean;
  underline?: boolean;
  fontSize?: number;
}

export interface AttendanceColumn {
  id: string;
  label: string;
  kind: AttendanceColKind;
}

export interface AttendanceRow {
  id: string;
  cells: Record<string, string>;
}

export interface AttendanceSheetState {
  id?: string;
  year?: number;
  month?: number; // 1 ~ 12
  category?: AttendanceCategory;
  title: string;
  columns: AttendanceColumn[];
  rows: AttendanceRow[];
  colWidths?: Record<string, number>;
  rowHeights?: Record<string, number>;
  colAligns?: Record<string, AttendanceAlign>;
  headerStyles?: Record<string, AttendanceCellStyle>;
  cellStyles?: Record<string, AttendanceCellStyle>;
  freezeHeader?: boolean;
  wrapHeader?: boolean;
  editingHeaderId?: string | null;
  editingCellKey?: string | null; // `${rowId}::${colId}`
  editingTitle?: boolean;
  searchQuery?: string;
}

export interface AttendanceBookState {
  selectedYear: number;
  selectedMonth: number; // 1 ~ 12，0 表示「全年」
  selectedCategory: AttendanceCategoryFilter;
  activeSheetId: string;
  sheets: AttendanceSheetState[];
  // 临时 UI 状态（内联新建面板）
  creatingOpen?: boolean;
  creatingCategory?: AttendanceCategory;
  creatingTitle?: string;
  creatingReuseRoster?: boolean;
  headerCollapsed?: boolean;
}

export const ATTENDANCE_STATUS_CYCLE = ['', '✓', '迟', '假', '缺'] as const;
export const MEETING_STATUS_CYCLE = ['', '✓', '缺'] as const;

export function getAttendanceStatusCycle(category?: AttendanceCategory): readonly string[] {
  return category === 'meeting' ? MEETING_STATUS_CYCLE : ATTENDANCE_STATUS_CYCLE;
}

function parseYearMonthFromTitle(title: string): { year: number; month: number } {
  const now = new Date();
  const m = String(title || '').match(/(20\d{2})\s*年\s*(\d{1,2})\s*月/);
  if (m) {
    const y = parseInt(m[1], 10);
    const mo = parseInt(m[2], 10);
    if (y >= 2000 && y <= 2100 && mo >= 1 && mo <= 12) {
      return { year: y, month: mo };
    }
  }
  return { year: now.getFullYear(), month: now.getMonth() + 1 };
}

export function getCategoryMeta(cat?: AttendanceCategory): { key: AttendanceCategory; label: string; tagVariant: string } {
  return ATTENDANCE_CATEGORIES.find(c => c.key === cat) || ATTENDANCE_CATEGORIES[0];
}

export function createDefaultAttendanceSheet(year?: number, month?: number): AttendanceSheetState {
  const now = new Date();
  const y = year || now.getFullYear();
  const m = month || (now.getMonth() + 1);
  const ym = `${y}年${m}月`;
  const mm = String(m).padStart(2, '0');
  return {
    id: `att_s_${y}_${m}_init`,
    year: y,
    month: m,
    category: 'attendance',
    title: `${ym} 人员出勤统计表`,
    columns: [
      { id: 'c_name', label: '姓名', kind: 'text' },
      { id: 'c_group', label: '小组/备注', kind: 'text' },
      { id: 'c_d1', label: `${mm}/01`, kind: 'status' },
      { id: 'c_d2', label: `${mm}/05`, kind: 'status' },
      { id: 'c_d3', label: `${mm}/10`, kind: 'status' },
      { id: 'c_d4', label: `${mm}/15`, kind: 'status' },
      { id: 'c_d5', label: `${mm}/20`, kind: 'status' },
    ],
    rows: [
      { id: 'r_1', cells: { c_name: '示例成员 A', c_group: '一组', c_d1: '✓', c_d2: '✓', c_d3: '✓', c_d4: '迟', c_d5: '✓' } },
      { id: 'r_2', cells: { c_name: '示例成员 B', c_group: '一组', c_d1: '✓', c_d2: '✓', c_d3: '假', c_d4: '✓', c_d5: '✓' } },
      { id: 'r_3', cells: { c_name: '示例成员 C', c_group: '二组', c_d1: '✓', c_d2: '缺', c_d3: '✓', c_d4: '✓', c_d5: '' } },
    ],
  };
}

/** 按分类与年月创建新工作表（支持一键复用来源表的人员文本列名单） */
export function createAttendanceSheetFromTemplate(options: {
  year: number;
  month: number;
  category: AttendanceCategory;
  title?: string;
  reuseRosterFrom?: AttendanceSheetState | null;
  idFactory?: (prefix: string) => string;
}): AttendanceSheetState {
  const { year, month, category, reuseRosterFrom } = options;
  const uid = options.idFactory || ((p: string) => `${p}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`);
  const mm = String(month).padStart(2, '0');
  const defaultTitleMap: Record<AttendanceCategory, string> = {
    attendance: `${year}年${month}月 人员出勤统计表`,
    meeting: `${year}年${month}月 会议签到表`,
    activity: `${year}年${month}月 活动统计表`,
    other: `${year}年${month}月 自定义统计表`,
  };
  const title = (options.title || '').trim() || defaultTitleMap[category];

  // 提取可复用的人员文本列与名单
  const sourceTextCols = reuseRosterFrom ? reuseRosterFrom.columns.filter(c => c.kind === 'text') : [];
  const baseTextCols: AttendanceColumn[] = sourceTextCols.length > 0
    ? sourceTextCols.map(c => ({ id: uid('att_c'), label: c.label, kind: 'text' }))
    : [
        { id: uid('att_c'), label: '姓名', kind: 'text' },
        { id: uid('att_c'), label: '分组/备注', kind: 'text' },
      ];

  let extraCols: AttendanceColumn[];
  if (category === 'attendance') {
    extraCols = [
      { id: uid('att_c'), label: `${mm}/01`, kind: 'status' },
      { id: uid('att_c'), label: `${mm}/05`, kind: 'status' },
      { id: uid('att_c'), label: `${mm}/10`, kind: 'status' },
      { id: uid('att_c'), label: `${mm}/15`, kind: 'status' },
      { id: uid('att_c'), label: `${mm}/20`, kind: 'status' },
    ];
  } else if (category === 'meeting') {
    extraCols = [
      { id: uid('att_c'), label: '第1次例会', kind: 'status' },
      { id: uid('att_c'), label: '第2次例会', kind: 'status' },
      { id: uid('att_c'), label: '专题会议', kind: 'status' },
      { id: uid('att_c'), label: '会议备注', kind: 'text' },
    ];
  } else if (category === 'activity') {
    extraCols = [
      { id: uid('att_c'), label: '报名确认', kind: 'status' },
      { id: uid('att_c'), label: '现场签到', kind: 'status' },
      { id: uid('att_c'), label: '活动备注', kind: 'text' },
    ];
  } else {
    extraCols = [
      { id: uid('att_c'), label: '完成情况', kind: 'status' },
      { id: uid('att_c'), label: '说明', kind: 'text' },
    ];
  }

  const columns: AttendanceColumn[] = [...baseTextCols, ...extraCols];
  let rows: AttendanceRow[];
  if (reuseRosterFrom && reuseRosterFrom.rows.length > 0 && sourceTextCols.length > 0) {
    rows = reuseRosterFrom.rows.map(srcRow => {
      const cells: Record<string, string> = {};
      columns.forEach(c => { cells[c.id] = ''; });
      sourceTextCols.forEach((srcCol, i) => {
        const destCol = baseTextCols[i];
        if (destCol) cells[destCol.id] = String(srcRow.cells?.[srcCol.id] || '');
      });
      return { id: uid('att_r'), cells };
    });
  } else {
    rows = [1, 2, 3].map(n => {
      const cells: Record<string, string> = {};
      columns.forEach((c, idx) => { cells[c.id] = idx === 0 ? `成员 ${n}` : ''; });
      return { id: uid('att_r'), cells };
    });
  }

  return {
    id: uid('att_s'),
    year,
    month,
    category,
    title,
    columns,
    rows,
  };
}

/** 保证多工作表簿存在，并无损迁移旧版单表 st.attendanceSheet */
export function ensureAttendanceBook(st: any): AttendanceBookState {
  if (!st.attendanceBook || !Array.isArray(st.attendanceBook.sheets) || st.attendanceBook.sheets.length === 0) {
    const existing: AttendanceSheetState =
      st.attendanceSheet && Array.isArray(st.attendanceSheet.columns) && Array.isArray(st.attendanceSheet.rows)
        ? st.attendanceSheet
        : createDefaultAttendanceSheet();
    const parsed = parseYearMonthFromTitle(existing.title);
    if (!existing.id) existing.id = `att_s_${parsed.year}_${parsed.month}_main`;
    if (!existing.year) existing.year = parsed.year;
    if (!existing.month) existing.month = parsed.month;
    if (!existing.category) existing.category = 'attendance';
    st.attendanceBook = {
      selectedYear: existing.year,
      selectedMonth: existing.month,
      selectedCategory: 'all',
      activeSheetId: existing.id,
      sheets: [existing],
    } as AttendanceBookState;
  }

  const book = st.attendanceBook as AttendanceBookState;
  const now = new Date();
  if (!Number.isFinite(book.selectedYear)) book.selectedYear = now.getFullYear();
  if (!Number.isFinite(book.selectedMonth) || book.selectedMonth < 0 || book.selectedMonth > 12) {
    book.selectedMonth = now.getMonth() + 1;
  }
  if (!book.selectedCategory) book.selectedCategory = 'all';

  // 兜底补齐每张表的元数据字段
  book.sheets.forEach((s, idx) => {
    const parsed = parseYearMonthFromTitle(s.title);
    if (!s.id) s.id = `att_s_${parsed.year}_${parsed.month}_${idx + 1}`;
    if (!s.year) s.year = parsed.year;
    if (!s.month) s.month = parsed.month;
    if (!s.category) s.category = 'attendance';
  });

  if (!book.sheets.some(s => s.id === book.activeSheetId)) {
    book.activeSheetId = book.sheets[0].id!;
  }
  return book;
}

/** 获取当前「年份 + 月份(0为全年) + 分类」筛选下的工作表列表 */
export function getFilteredAttendanceSheets(book: AttendanceBookState): AttendanceSheetState[] {
  return book.sheets.filter(s => {
    if (s.year !== book.selectedYear) return false;
    if (book.selectedMonth > 0 && s.month !== book.selectedMonth) return false;
    if (book.selectedCategory !== 'all' && s.category !== book.selectedCategory) return false;
    return true;
  });
}

/** 获取当前激活的出勤表，并与 st.attendanceSheet 保持指针同步 */
export function ensureAttendanceSheet(st: any): AttendanceSheetState {
  const book = ensureAttendanceBook(st);
  const filtered = getFilteredAttendanceSheets(book);
  let active = filtered.find(s => s.id === book.activeSheetId)
    || filtered[0]
    || book.sheets.find(s => s.id === book.activeSheetId)
    || book.sheets[0];
  if (filtered.length > 0 && active && book.activeSheetId !== active.id) {
    book.activeSheetId = active.id!;
  }
  st.attendanceSheet = active;
  return active;
}

export function computeRowAttendanceRate(row: AttendanceRow, statusCols: AttendanceColumn[]): {
  present: number;
  recorded: number;
  rate: number | null;
} {
  let present = 0;
  let recorded = 0;
  for (const col of statusCols) {
    const val = String(row.cells?.[col.id] || '').trim();
    if (!val) continue;
    recorded += 1;
    if (val === '✓' || val === '出勤' || val === '到') present += 1;
    else if (val === '迟' || val === '迟到') present += 0.5;
  }
  const rate = recorded > 0 ? Math.round((present / recorded) * 100) : null;
  return { present, recorded, rate };
}

function sanitizeHexColor(v?: string): string {
  if (!v) return '';
  const s = v.trim();
  return /^#[0-9a-fA-F]{6}$/.test(s) ? s : '';
}

function cellStyleToInlineCss(st?: AttendanceCellStyle): string {
  if (!st) return '';
  const parts: string[] = [];
  const bg = sanitizeHexColor(st.bg);
  const color = sanitizeHexColor(st.color);
  if (bg) parts.push(`background-color:${bg} !important`);
  if (color) {
    parts.push(`color:${color} !important`);
  } else if (bg) {
    // 浅色高亮底在暗色皮肤下自动配深墨字，保证清晰可读
    parts.push('color:#2a233c !important');
  }
  if (st.bold) parts.push('font-weight:700');
  if (st.italic) parts.push('font-style:italic');
  const decos: string[] = [];
  if (st.underline) decos.push('underline');
  if (st.strike) decos.push('line-through');
  if (decos.length > 0) parts.push(`text-decoration:${decos.join(' ')}`);
  if (st.fontSize && Number.isFinite(st.fontSize) && st.fontSize >= 11 && st.fontSize <= 18) {
    parts.push(`font-size:${Math.round(st.fontSize)}px`);
  }
  return parts.length > 0 ? `${parts.join(';')};` : '';
}

function statusPillMeta(val: string, category?: AttendanceCategory): { cls: string; text: string; title: string } {
  const v = String(val || '').trim();
  const isMeeting = category === 'meeting';
  if (v === '✓' || v === '出勤' || v === '到') {
    return { cls: 'is-present', text: '✓', title: isMeeting ? '出勤（点击切换为缺勤）' : '出勤（点击切换状态）' };
  }
  if (v === '迟' || v === '迟到') return { cls: 'is-late', text: '迟', title: '迟到 · 计 0.5 次（点击切换状态）' };
  if (v === '假' || v === '请假') return { cls: 'is-leave', text: '假', title: '请假（点击切换状态）' };
  if (v === '缺' || v === '缺勤') {
    return { cls: 'is-absent', text: '缺', title: isMeeting ? '缺勤（点击切换为未登记）' : '缺勤（点击切换状态）' };
  }
  if (!v) return { cls: 'is-empty', text: '·', title: '未登记（点击标记出勤）' };
  return { cls: 'is-custom', text: v, title: `${v}（点击切换状态）` };
}

export function renderAttendancePage(st: any): string {
  const book = ensureAttendanceBook(st);
  const filteredSheets = getFilteredAttendanceSheets(book);
  const hasFilteredSheet = filteredSheets.length > 0;
  const sheet = ensureAttendanceSheet(st);

  // 统计当前年份下各月份是否有表格（用于月份胶囊小圆点提示）
  const monthSheetCounts = new Map<number, number>();
  for (const s of book.sheets) {
    if (s.year !== book.selectedYear) continue;
    if (book.selectedCategory !== 'all' && s.category !== book.selectedCategory) continue;
    const mo = Number(s.month) || 0;
    if (mo >= 1 && mo <= 12) monthSheetCounts.set(mo, (monthSheetCounts.get(mo) || 0) + 1);
  }
  const yearTotalCount = Array.from(monthSheetCounts.values()).reduce((a, b) => a + b, 0);

  const targetMonthForCreate = book.selectedMonth > 0 ? book.selectedMonth : (new Date().getMonth() + 1);
  const creatingCat: AttendanceCategory = book.creatingCategory || (book.selectedCategory !== 'all' ? book.selectedCategory : 'attendance');
  const creatingReuse = book.creatingReuseRoster !== false;
  const isTopCollapsed = Boolean(book.headerCollapsed);
  const catMeta = getCategoryMeta(sheet.category);

  const bookNavHtml = `
    <div class="attendance-book-bar${isTopCollapsed ? ' is-collapsed' : ''}">
      <div class="att-book-row-top">
        <div class="att-year-switcher" role="group" aria-label="年份切换">
          <button type="button" class="att-year-arrow" data-att-year-delta="-1" title="上一年" aria-label="上一年">‹</button>
          <span class="att-year-label">${book.selectedYear}年</span>
          <button type="button" class="att-year-arrow" data-att-year-delta="1" title="下一年" aria-label="下一年">›</button>
        </div>
        <div class="att-month-strip" role="tablist" aria-label="月份切换">
          <button type="button" class="att-month-pill ${book.selectedMonth === 0 ? 'is-active' : ''}" data-att-select-month="0" role="tab" aria-selected="${book.selectedMonth === 0 ? 'true' : 'false'}">
            全年${yearTotalCount > 0 ? `<span class="att-pill-count">${yearTotalCount}</span>` : ''}
          </button>
          ${Array.from({ length: 12 }, (_, idx) => {
            const m = idx + 1;
            const cnt = monthSheetCounts.get(m) || 0;
            const active = book.selectedMonth === m;
            return `<button type="button" class="att-month-pill ${active ? 'is-active' : ''} ${cnt > 0 ? 'has-sheets' : ''}" data-att-select-month="${m}" role="tab" aria-selected="${active ? 'true' : 'false'}">${m}月${cnt > 0 ? '<span class="att-month-dot" aria-hidden="true"></span>' : ''}</button>`;
          }).join('')}
        </div>
        <div class="att-cat-strip" role="group" aria-label="分类筛选">
          <button type="button" class="att-cat-pill ${book.selectedCategory === 'all' ? 'is-active' : ''}" data-att-select-cat="all">全部</button>
          ${ATTENDANCE_CATEGORIES.map(c => `<button type="button" class="att-cat-pill ${book.selectedCategory === c.key ? 'is-active' : ''}" data-att-select-cat="${c.key}">${c.label}</button>`).join('')}
          <button type="button" class="att-collapse-top-btn ${isTopCollapsed ? 'is-collapsed' : ''}" data-att-toggle-header-collapse="1" title="${isTopCollapsed ? '展开顶部操作区' : '收起顶部，全屏看表格'}" aria-expanded="${isTopCollapsed ? 'false' : 'true'}">
            <span class="att-collapse-arrow" aria-hidden="true">${isTopCollapsed ? '▾' : '▴'}</span>
            <span>${isTopCollapsed ? '展开' : '收起'}</span>
          </button>
        </div>
      </div>

      ${isTopCollapsed ? '' : `
      <div class="att-sheet-tabs-row">
        <div class="att-sheet-tabs-scroll" role="tablist" aria-label="工作表标签">
          ${filteredSheets.map(s => {
            const isActive = s.id === book.activeSheetId;
            const cm = getCategoryMeta(s.category);
            const monthPrefix = book.selectedMonth === 0 && s.month ? `${s.month}月 · ` : '';
            return `<div class="att-sheet-tab ${isActive ? 'is-active' : ''}" data-att-select-sheet="${esc(s.id || '')}" role="tab" aria-selected="${isActive ? 'true' : 'false'}" title="${esc(s.title)}">
              <span class="att-sheet-tab-badge is-cat-${cm.key}">${cm.label}</span>
              <span class="att-sheet-tab-name">${esc(monthPrefix)}${/^(?:（演示）|\(演示\)|演示\s+)/.test(String(s.title || '')) ? `<span class="demo-prefix-red">（演示）</span>${esc(String(s.title).replace(/^(?:（演示）|\(演示\)|演示\s+)/, ''))}` : esc(s.title)}</span>
              ${book.sheets.length > 1 ? `<button type="button" class="att-sheet-tab-del" data-att-del-sheet="${esc(s.id || '')}" title="删除此工作表" aria-label="删除此工作表">×</button>` : ''}
            </div>`;
          }).join('')}
          <button type="button" class="att-sheet-new-btn ${book.creatingOpen ? 'is-active' : ''}" data-att-toggle-create="1" title="新建工作表（出勤 / 会议 / 活动 / 其他）">＋ 新建表格</button>
        </div>
      </div>

      ${book.creatingOpen ? `
        <div class="att-create-bar">
          <span class="att-create-label">新建到 ${book.selectedYear}年${targetMonthForCreate}月：</span>
          <div class="att-create-cats">
            ${ATTENDANCE_CATEGORIES.map(c => `<button type="button" class="att-cat-pill ${creatingCat === c.key ? 'is-active' : ''}" data-att-create-cat="${c.key}">${c.label}</button>`).join('')}
          </div>
          <input type="text" class="glow-input att-create-title-input" data-size="sm" data-att-create-title placeholder="输入表名（留空自动命名）" value="${esc(book.creatingTitle || '')}" maxlength="60" aria-label="新建表格名称">
          <label class="att-create-reuse">
            <input type="checkbox" class="glow-checkbox" data-size="sm" data-att-create-reuse ${creatingReuse ? 'checked' : ''}>
            <span>复用现有名单（${sheet.rows.length}人）</span>
          </label>
          ${glowButton({ variant: 'primary', size: 'sm', particle: 'off', label: '确认创建', dataAttrs: { 'att-confirm-create': '1' } })}
          ${glowButton({ variant: 'ghost', size: 'sm', particle: 'off', label: '取消', dataAttrs: { 'att-cancel-create': '1' } })}
        </div>
      ` : ''}
      `}
    </div>
  `;

  if (!hasFilteredSheet) {
    const scopeText = book.selectedMonth === 0 ? `${book.selectedYear}年全年` : `${book.selectedYear}年${book.selectedMonth}月`;
    const catText = book.selectedCategory === 'all' ? '' : `「${getCategoryMeta(book.selectedCategory).label}」`;
    return `
      <div class="wp-attendance-wrap">
        <div class="attendance-page">
          <div class="attendance-top-card">
            ${bookNavHtml}
          </div>
          <section class="glow-card attendance-empty-month-card" data-variant="section" data-hover="none">
            <div class="att-empty-month-title">${esc(scopeText)} 暂无${esc(catText)}表格</div>
            <p class="att-empty-month-desc">你可以直接新建一张表，系统会自动复用现有 ${sheet.rows.length} 人名单，无需重复录入姓名。</p>
            <div class="att-empty-month-actions">
              ${glowButton({ variant: 'primary', size: 'sm', particle: 'auto', label: `＋ 新建${targetMonthForCreate}月出勤表`, dataAttrs: { 'att-quick-create': 'attendance' } })}
              ${glowButton({ variant: 'secondary', size: 'sm', particle: 'off', label: '＋ 新建会议签到表', dataAttrs: { 'att-quick-create': 'meeting' } })}
              ${glowButton({ variant: 'secondary', size: 'sm', particle: 'off', label: '＋ 新建活动统计表', dataAttrs: { 'att-quick-create': 'activity' } })}
              ${glowButton({ variant: 'secondary', size: 'sm', particle: 'off', label: '＋ 新建自定义表', dataAttrs: { 'att-quick-create': 'other' } })}
            </div>
          </section>
        </div>
      </div>
    `;
  }

  const cols = sheet.columns;
  const statusCols = cols.filter(c => c.kind === 'status');
  const query = String(sheet.searchQuery || '').trim().toLowerCase();
  const visibleRows = query
    ? sheet.rows.filter(r => cols.some(c => String(r.cells?.[c.id] || '').toLowerCase().includes(query)))
    : sheet.rows;

  let rateSum = 0;
  let rateCount = 0;
  let totalPresent = 0;
  let totalRecorded = 0;
  for (const row of sheet.rows) {
    const stat = computeRowAttendanceRate(row, statusCols);
    totalPresent += stat.present;
    totalRecorded += stat.recorded;
    if (stat.rate !== null) {
      rateSum += stat.rate;
      rateCount += 1;
    }
  }
  const avgRate = rateCount > 0 ? Math.round(rateSum / rateCount) : null;

  return `
    <div class="wp-attendance-wrap">
      <div class="attendance-page${isTopCollapsed ? ' is-top-collapsed' : ''}">
        <div class="attendance-top-card">
          ${bookNavHtml}
          ${isTopCollapsed ? '' : `
          <header class="attendance-page-header">
            <div class="attendance-page-heading">
              <span class="capture-eyebrow">ATTENDANCE SHEET · ${book.selectedYear}年${sheet.month || targetMonthForCreate}月 · ${catMeta.label}统计</span>
              <div class="attendance-title-row">
                ${sheet.editingTitle
                  ? `<input type="text" class="glow-input attendance-title-input" data-att-title-input value="${esc(sheet.title)}" maxlength="60" aria-label="编辑表格标题">`
                  : `<h2 class="attendance-title-text" data-att-edit-title title="点击修改表格名称">${/^(?:（演示）|\(演示\)|演示\s+)/.test(String(sheet.title || '')) ? `<span class="demo-prefix-red">（演示）</span>${esc(String(sheet.title).replace(/^(?:（演示）|\(演示\)|演示\s+)/, ''))}` : esc(sheet.title)}</h2>`
                }
                <button type="button" class="att-cycle-cat-btn" data-att-cycle-cat="1" title="点击切换此表分类（出勤 / 会议 / 活动 / 其他）">
                  ${renderGlowTag(catMeta.tagVariant, 'md', catMeta.label)}
                </button>
                ${renderGlowTag('neutral', 'md', `${sheet.rows.length} 人`)}
                ${avgRate !== null
                  ? renderGlowTag(avgRate >= 90 ? 'success' : avgRate >= 60 ? 'warm' : 'coral', 'md', `平均出勤率 ${avgRate}%`)
                  : renderGlowTag('info', 'md', '待登记出勤')
                }
              </div>
              <p class="attendance-subtitle">点击或双击表头可修改列名，右键表格可设置对齐或插入/删除行列，拖拽边框可调宽高（双击自适应）；支持导入 .xlsx 保留字体与底色样式。</p>
            </div>
            <div class="attendance-header-actions">
              <div class="capture-search-wrap attendance-search-wrap">
                <input type="text" class="glow-input capture-search-input attendance-search-input" data-variant="search" data-size="sm" data-att-search placeholder="筛选姓名/分组…" value="${esc(sheet.searchQuery || '')}" aria-label="筛选出勤表">
                ${sheet.searchQuery ? `<button type="button" class="search-clear-btn" data-att-clear-search title="清空筛选" aria-label="清空筛选">×</button>` : ''}
              </div>
              ${glowButton({ variant: 'primary', size: 'sm', particle: 'auto', label: '＋ 添加人员', dataAttrs: { 'att-add-row': '1' } })}
              ${glowButton({ variant: 'secondary', size: 'sm', particle: 'off', label: '＋ 日期列', dataAttrs: { 'att-add-col': 'status' } })}
              ${glowButton({ variant: 'secondary', size: 'sm', particle: 'off', label: '＋ 文本列', dataAttrs: { 'att-add-col': 'text' } })}
              ${glowButton({ variant: 'secondary', size: 'sm', particle: 'off', label: '下载模板', dataAttrs: { 'att-download-template': '1' } })}
              ${glowButton({ variant: 'secondary', size: 'sm', particle: 'off', label: '导入表格', dataAttrs: { 'att-import-file': '1' } })}
              ${glowButton({ variant: 'secondary', size: 'sm', particle: 'off', label: '导出 CSV', dataAttrs: { 'att-export-csv': '1' } })}
              ${glowButton({ variant: 'secondary', size: 'sm', particle: 'off', extraClass: 'att-tablet-only-btn', label: '多选样式', dataAttrs: { 'att-touch-select-toggle': '1' } })}
              ${glowButton({ variant: 'primary', size: 'sm', particle: 'off', extraClass: 'att-tablet-only-btn att-tablet-style-btn', label: '设置样式', dataAttrs: { 'att-touch-open-style': '1' } })}
            </div>
          </header>

          <div class="attendance-summary-strip">
            <div class="glow-card attendance-kpi-card" data-variant="section" data-hover="none">
              <span class="att-kpi-label">统计人数</span>
              <strong class="att-kpi-val">${sheet.rows.length}</strong>
            </div>
            <div class="glow-card attendance-kpi-card" data-variant="section" data-hover="none">
              <span class="att-kpi-label">考勤列数</span>
              <strong class="att-kpi-val">${statusCols.length}</strong>
            </div>
            <div class="glow-card attendance-kpi-card" data-variant="section" data-hover="none">
              <span class="att-kpi-label">累计实到 / 应到</span>
              <strong class="att-kpi-val">${totalPresent} / ${totalRecorded}</strong>
            </div>
            <div class="glow-card attendance-kpi-card" data-variant="section" data-hover="none">
              <span class="att-kpi-label">平均出勤率</span>
              <strong class="att-kpi-val is-accent">${avgRate !== null ? `${avgRate}%` : '--'}</strong>
            </div>
          </div>
          `}
        </div>

        <section class="glow-card attendance-sheet-card" data-variant="section" data-hover="none">
          <div class="attendance-table-scroll${sheet.freezeHeader ? ' is-header-frozen' : ''}${sheet.wrapHeader !== false ? ' is-header-wrap' : ''}">
            <table class="attendance-excel-table" role="grid" aria-label="${esc(sheet.title)}">
              <colgroup>
                <col class="att-colgroup-index">
                ${cols.map(col => {
                  const w = Number(sheet.colWidths?.[col.id]);
                  const styleAttr = Number.isFinite(w) && w > 0 ? ` style="width:${Math.round(w)}px;"` : '';
                  return `<col data-att-colgroup-col="${esc(col.id)}"${styleAttr}>`;
                }).join('')}
                <col class="att-colgroup-rate">
                <col class="att-colgroup-ops">
              </colgroup>
              <thead>
                <tr>
                  <th class="att-col-index" scope="col">#</th>
                  ${cols.map((col, cIdx) => {
                    const isEditing = sheet.editingHeaderId === col.id;
                    const stickyCls = cIdx === 0 ? ' is-sticky-first' : '';
                    const align: AttendanceAlign = sheet.colAligns?.[col.id] || 'center';
                    const w = Number(sheet.colWidths?.[col.id]);
                    const wCss = Number.isFinite(w) && w > 0 ? `width:${Math.round(w)}px;min-width:${Math.round(w)}px;max-width:${Math.round(w)}px;` : '';
                    const stCss = cellStyleToInlineCss(sheet.headerStyles?.[col.id]);
                    const styleAttr = wCss || stCss ? ` style="${wCss}${stCss}"` : '';
                    return `<th class="att-th ${col.kind === 'status' ? 'is-status-col' : 'is-text-col'}${stickyCls}" scope="col" data-att-col="${esc(col.id)}" data-att-align="${align}"${styleAttr}>
                      ${isEditing
                        ? `<textarea rows="2" class="glow-input att-header-input" data-att-header-input="${esc(col.id)}" maxlength="40" aria-label="编辑列标题" title="Shift+Enter 换行，Enter 保存">${esc(col.label)}</textarea>`
                        : `<div class="att-th-inner">
                            <button type="button" class="att-th-edit-btn" data-att-edit-header="${esc(col.id)}" title="点击或双击修改表头名称（编辑时 Shift+Enter 可换行）">
                              <span class="att-th-label">${esc(col.label)}</span>
                            </button>
                          </div>`
                      }
                      <span class="att-col-resizer" data-att-resize-col="${esc(col.id)}" title="拖动调整列宽 · 双击自适应内容宽度"></span>
                    </th>`;
                  }).join('')}
                  <th class="att-col-rate" scope="col">出勤率</th>
                  <th class="att-col-ops" scope="col">操作</th>
                </tr>
              </thead>
              <tbody>
                ${visibleRows.length === 0
                  ? `<tr><td colspan="${cols.length + 3}" class="att-empty-cell">暂无人员记录，点击右上角「＋ 添加人员」开始统计。</td></tr>`
                  : visibleRows.map((row, idx) => {
                      const stat = computeRowAttendanceRate(row, statusCols);
                      const rateVariant = stat.rate === null ? 'neutral' : stat.rate >= 90 ? 'success' : stat.rate >= 60 ? 'warm' : 'coral';
                      const rh = Number(sheet.rowHeights?.[row.id]);
                      const rowStyleAttr = Number.isFinite(rh) && rh > 0 ? ` style="height:${Math.round(rh)}px;"` : '';
                      return `<tr data-att-row="${esc(row.id)}"${rowStyleAttr}>
                        <td class="att-td-index">
                          <span class="att-row-idx-num">${idx + 1}</span>
                          <span class="att-row-resizer" data-att-resize-row="${esc(row.id)}" title="拖动调整行高 · 双击自适应内容高度"></span>
                        </td>
                        ${cols.map((col, cIdx) => {
                          const cellKey = `${row.id}::${col.id}`;
                          const rawVal = String(row.cells?.[col.id] || '');
                          const stickyCls = cIdx === 0 ? ' is-sticky-first' : '';
                          const align: AttendanceAlign = sheet.colAligns?.[col.id] || 'center';
                          const cw = Number(sheet.colWidths?.[col.id]);
                          const cwCss = Number.isFinite(cw) && cw > 0 ? `width:${Math.round(cw)}px;min-width:${Math.round(cw)}px;max-width:${Math.round(cw)}px;` : '';
                          const cStCss = cellStyleToInlineCss(sheet.cellStyles?.[cellKey]);
                          const cellWStyle = cwCss || cStCss ? ` style="${cwCss}${cStCss}"` : '';
                          if (col.kind === 'text') {
                            const isEditingCell = sheet.editingCellKey === cellKey;
                            return `<td class="att-td is-text-cell${stickyCls}" data-att-cell="${esc(cellKey)}" data-att-col="${esc(col.id)}" data-att-align="${align}"${cellWStyle}>
                              ${isEditingCell
                                ? `<input type="text" class="glow-input att-cell-input" data-size="sm" data-att-cell-input="${esc(cellKey)}" value="${esc(rawVal)}" maxlength="80" aria-label="编辑单元格">`
                                : `<button type="button" class="att-text-cell-btn" data-att-edit-cell="${esc(cellKey)}" title="点击编辑内容">
                                    <span class="att-text-cell-val ${rawVal ? '' : 'is-placeholder'}">${esc(rawVal || '点击输入…')}</span>
                                  </button>`
                              }
                            </td>`;
                          }
                          const pill = statusPillMeta(rawVal, sheet.category);
                          return `<td class="att-td is-status-cell${stickyCls}" data-att-col="${esc(col.id)}" data-att-align="${align}"${cellWStyle}>
                            <button type="button" class="att-status-btn ${pill.cls}" data-att-toggle-cell="${esc(cellKey)}" title="${esc(pill.title)}" aria-label="${esc(pill.title)}">${esc(pill.text)}</button>
                          </td>`;
                        }).join('')}
                        <td class="att-td-rate">
                          ${renderGlowTag(rateVariant, 'sm', stat.rate !== null ? `${stat.rate}%` : '--')}
                        </td>
                        <td class="att-td-ops">
                          <button type="button" class="att-row-del-btn" data-att-del-row="${esc(row.id)}" title="删除此行" aria-label="删除行">×</button>
                        </td>
                      </tr>`;
                    }).join('')
                }
              </tbody>
              ${sheet.rows.length > 0 && statusCols.length > 0 ? `
              <tfoot>
                <tr class="att-summary-row">
                  <td class="att-td-index">合</td>
                  ${cols.map((col, cIdx) => {
                    const stickyCls = cIdx === 0 ? ' is-sticky-first' : '';
                    const align: AttendanceAlign = sheet.colAligns?.[col.id] || 'center';
                    if (col.kind === 'text') {
                      return `<td class="att-td-foot${stickyCls}" data-att-align="${align}">${cIdx === 0 ? '实到人数' : ''}</td>`;
                    }
                    let colPresent = 0;
                    let colRecorded = 0;
                    for (const r of sheet.rows) {
                      const v = String(r.cells?.[col.id] || '').trim();
                      if (!v) continue;
                      colRecorded += 1;
                      if (v === '✓' || v === '出勤' || v === '到') colPresent += 1;
                      else if (v === '迟' || v === '迟到') colPresent += 0.5;
                    }
                    return `<td class="att-td-foot is-status-foot${stickyCls}" data-att-align="${align}">${colRecorded > 0 ? `${colPresent}/${colRecorded}` : '--'}</td>`;
                  }).join('')}
                  <td class="att-td-foot is-rate-foot">${avgRate !== null ? `${avgRate}%` : '--'}</td>
                  <td class="att-td-foot att-foot-ops"></td>
                </tr>
              </tfoot>
              ` : ''}
            </table>
          </div>
        </section>
      </div>
    </div>
  `;
}

export function buildAttendanceCsv(sheet: AttendanceSheetState): string {
  const statusCols = sheet.columns.filter(c => c.kind === 'status');
  const csvEsc = (v: string) => `"${String(v || '').replace(/"/g, '""')}"`;
  const header = [...sheet.columns.map(c => c.label), '出勤率'].map(csvEsc).join(',');
  const lines = sheet.rows.map(row => {
    const stat = computeRowAttendanceRate(row, statusCols);
    return [
      ...sheet.columns.map(c => String(row.cells?.[c.id] || '')),
      stat.rate !== null ? `${stat.rate}%` : '--',
    ].map(csvEsc).join(',');
  });
  return '\uFEFF' + [header, ...lines].join('\n');
}
