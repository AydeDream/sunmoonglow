/**
 * 日月同辉 (SunMoonGlow) - 出勤统计表模板下载与智能导入解析引擎
 *
 * 特性：
 * - 零外部依赖，同时支持 `.xlsx`（Excel 工作簿）与 `.csv` / `.tsv` / `.txt`
 * - CSV 自动识别 UTF-8 与 GB18030（兼容 Windows Excel 另存 CSV 无乱码）
 * - XLSX 原生解析 ZIP Central Directory + Deflate + sharedStrings + Excel 日期序列号
 * - 完全以导入文件第 1 行为准自动同步表头（支持改名、增删列、重排），智能识别文本列 vs 考勤状态列
 */

import type { AttendanceAlign, AttendanceCellStyle, AttendanceColKind, AttendanceColumn, AttendanceRow, AttendanceSheetState } from '../views/attendance-view';

export interface AttendanceImportResult {
  columns: AttendanceColumn[];
  rows: AttendanceRow[];
  colAligns: Record<string, AttendanceAlign>;
  headerStyles: Record<string, AttendanceCellStyle>;
  cellStyles: Record<string, AttendanceCellStyle>;
  styledCellCount: number;
  textColCount: number;
  statusColCount: number;
  skippedSystemCols: string[];
}

interface ParsedCellMeta {
  style?: AttendanceCellStyle;
  align?: AttendanceAlign;
}

interface ParsedTableWithMeta {
  matrix: string[][];
  meta?: (ParsedCellMeta | undefined)[][];
}

const SYSTEM_DERIVED_HEADERS = new Set([
  '#',
  '序号',
  '编号#',
  'no',
  'no.',
  '出勤率',
  '平均出勤率',
  '操作',
]);

const SUMMARY_ROW_FIRST_CELLS = new Set([
  '合',
  '合计',
  '总计',
  '汇总',
  '小计',
  '实到人数',
  '出勤汇总',
  'total',
  'summary',
]);

const TEXT_HEADER_KEYWORDS = [
  '姓名', '名字', '成员', '人员', '员工', '学生', '学员',
  '性别', '年龄', '出生', '生日',
  '小组', '分组', '组别', '部门', '团队', '班级', '年级', '专业',
  '岗位', '职位', '职务', '角色', '工号', '学号', '编号', 'id',
  '电话', '手机', '联系方式', '微信', '邮箱', 'email', '地址',
  '备注', '说明', '注释', '标签', '类型', '分类', '来源',
  'name', 'gender', 'sex', 'age', 'group', 'team', 'dept', 'department', 'class', 'phone', 'remark', 'note', 'memo',
];

const STRICT_STATUS_MAP: Record<string, string> = {
  '✓': '✓',
  '√': '✓',
  '✔': '✓',
  '☑': '✓',
  '出勤': '✓',
  '到': '✓',
  '已到': '✓',
  '正常': '✓',
  '准时': '✓',
  '全勤': '✓',
  'present': '✓',
  'yes': '✓',
  'y': '✓',
  'ok': '✓',
  'p': '✓',
  '迟': '迟',
  '迟到': '迟',
  '晚到': '迟',
  'late': '迟',
  'l': '迟',
  '假': '假',
  '请假': '假',
  '事假': '假',
  '病假': '假',
  '年假': '假',
  '调休': '假',
  '休假': '假',
  '休': '假',
  'leave': '假',
  '缺': '缺',
  '缺勤': '缺',
  '旷': '缺',
  '旷课': '缺',
  '旷工': '缺',
  '未到': '缺',
  '缺席': '缺',
  '×': '缺',
  '✗': '缺',
  '✘': '缺',
  'x': '缺',
  'absent': '缺',
  'a': '缺',
  '·': '',
  '-': '',
  '--': '',
  '—': '',
};

/** 生成出勤表导入模板 CSV（UTF-8 BOM，自动同步当前表头，附示例数据） */
export function buildAttendanceTemplateCsv(sheet: AttendanceSheetState): string {
  const csvEsc = (v: string) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const cols: AttendanceColumn[] = sheet.columns.length > 0
    ? sheet.columns
    : [
        { id: 'c_name', label: '姓名', kind: 'text' },
        { id: 'c_group', label: '小组/备注', kind: 'text' },
        { id: 'c_d1', label: '12/01', kind: 'status' },
        { id: 'c_d2', label: '12/02', kind: 'status' },
        { id: 'c_d3', label: '12/03', kind: 'status' },
      ];

  const headerRow = cols.map(c => c.label);

  const samplePatterns = sheet.category === 'meeting'
    ? [
        ['✓', '✓', '', '✓', '缺'],
        ['✓', '缺', '✓', '', '✓'],
      ]
    : [
        ['✓', '✓', '迟', '✓', '假'],
        ['✓', '缺', '✓', '✓', '✓'],
      ];

  const sampleRows = [0, 1].map(rowIdx => {
    let statusIdx = 0;
    return cols.map((col, colIdx) => {
      if (col.kind === 'status') {
        const pat = samplePatterns[rowIdx];
        const val = pat[statusIdx % pat.length];
        statusIdx += 1;
        return val;
      }
      const lbl = col.label.trim().toLowerCase();
      if (colIdx === 0 || lbl.includes('姓名') || lbl.includes('成员') || lbl.includes('name')) {
        return rowIdx === 0 ? '张三' : '李四';
      }
      if (lbl.includes('性别') || lbl.includes('gender') || lbl.includes('sex')) {
        return rowIdx === 0 ? '男' : '女';
      }
      if (lbl.includes('年龄') || lbl.includes('age')) {
        return rowIdx === 0 ? '26' : '24';
      }
      if (lbl.includes('组') || lbl.includes('部门') || lbl.includes('班')) {
        return rowIdx === 0 ? '一组' : '二组';
      }
      return rowIdx === 0 ? '示例内容1' : '示例内容2';
    });
  });

  const lines = [headerRow, ...sampleRows].map(r => r.map(csvEsc).join(','));
  return '\uFEFF' + lines.join('\r\n');
}

/** 自动识别 UTF-8 / GB18030 解码文本（解决 Windows Excel 保存 CSV 中文乱码） */
export function decodeTextBuffer(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  // UTF-8 BOM
  if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    return new TextDecoder('utf-8').decode(bytes.subarray(3));
  }
  // UTF-16 LE BOM
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
    return new TextDecoder('utf-16le').decode(bytes.subarray(2));
  }
  // UTF-16 BE BOM
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    return new TextDecoder('utf-16be').decode(bytes.subarray(2));
  }
  // 先尝试严格 UTF-8
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    // 回退 GB18030（兼容 GBK / GB2312）
    try {
      return new TextDecoder('gb18030').decode(bytes);
    } catch {
      return new TextDecoder('utf-8').decode(bytes);
    }
  }
}

/** RFC 4180 CSV / TSV 解析器（支持引号、双引号转义、单元格内换行与分隔符自动嗅探） */
export function parseDelimitedTable(rawText: string): string[][] {
  const text = rawText.replace(/^\uFEFF/, '');
  if (!text.trim()) return [];

  // 嗅探首行分隔符（优先 tab 或逗号）
  const firstLine = text.split(/\r?\n/, 1)[0] || '';
  const tabCount = (firstLine.match(/\t/g) || []).length;
  const commaCount = (firstLine.match(/,/g) || []).length;
  const semiCount = (firstLine.match(/;/g) || []).length;
  let sep = ',';
  if (tabCount > commaCount && tabCount > 0) sep = '\t';
  else if (commaCount === 0 && semiCount > 0) sep = ';';

  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === sep) {
        row.push(field);
        field = '';
      } else if (ch === '\r') {
        if (text[i + 1] === '\n') i += 1;
        row.push(field);
        rows.push(row);
        row = [];
        field = '';
      } else if (ch === '\n') {
        row.push(field);
        rows.push(row);
        row = [];
        field = '';
      } else {
        field += ch;
      }
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

/* ============================================================================
 * 零依赖 XLSX（OOXML ZIP）解析器
 * ============================================================================ */

function xmlUnescape(str: string): string {
  return str
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&amp;/g, '&');
}

async function inflateRawBytes(compressed: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('当前运行环境不支持 DecompressionStream，请另存为 CSV 后导入');
  }
  const ds = new DecompressionStream('deflate-raw');
  const writer = ds.writable.getWriter();
  const ab = new ArrayBuffer(compressed.byteLength);
  new Uint8Array(ab).set(compressed);
  const writePromise = writer.write(new Uint8Array(ab)).then(() => writer.close());
  const reader = ds.readable.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      total += value.byteLength;
    }
  }
  await writePromise;
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.byteLength;
  }
  return out;
}

async function unzipEntries(buffer: ArrayBuffer): Promise<Map<string, Uint8Array>> {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  const decoder = new TextDecoder('utf-8');

  // 定位 End of Central Directory (EOCD: 0x06054b50)
  const minPos = Math.max(0, bytes.length - 65557);
  let eocdOffset = -1;
  for (let i = bytes.length - 22; i >= minPos; i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) {
    throw new Error('无效的 Excel (.xlsx) 文件格式');
  }

  const entryCount = view.getUint16(eocdOffset + 10, true);
  let cdOffset = view.getUint32(eocdOffset + 16, true);
  const files = new Map<string, Uint8Array>();

  for (let i = 0; i < entryCount; i++) {
    if (cdOffset + 46 > bytes.length || view.getUint32(cdOffset, true) !== 0x02014b50) break;
    const method = view.getUint16(cdOffset + 10, true);
    const compSize = view.getUint32(cdOffset + 20, true);
    const nameLen = view.getUint16(cdOffset + 28, true);
    const extraLen = view.getUint16(cdOffset + 30, true);
    const commentLen = view.getUint16(cdOffset + 32, true);
    const localHeaderOffset = view.getUint32(cdOffset + 42, true);
    const name = decoder.decode(bytes.subarray(cdOffset + 46, cdOffset + 46 + nameLen));
    cdOffset += 46 + nameLen + extraLen + commentLen;

    // 仅解压解析表格所需的 xml/rels 文件，跳过媒体和无关文件以提升性能
    const lower = name.toLowerCase();
    if (!lower.endsWith('.xml') && !lower.endsWith('.rels')) continue;
    if (localHeaderOffset + 30 > bytes.length || view.getUint32(localHeaderOffset, true) !== 0x04034b50) continue;

    const lNameLen = view.getUint16(localHeaderOffset + 26, true);
    const lExtraLen = view.getUint16(localHeaderOffset + 28, true);
    const dataStart = localHeaderOffset + 30 + lNameLen + lExtraLen;
    const rawSlice = bytes.subarray(dataStart, dataStart + compSize);

    if (method === 0) {
      files.set(name, rawSlice);
    } else if (method === 8) {
      const inflated = await inflateRawBytes(rawSlice);
      files.set(name, inflated);
    }
  }
  return files;
}

function colRefToIndex(ref: string): number {
  const letters = ref.replace(/[^A-Za-z]/g, '').toUpperCase();
  let col = 0;
  for (let i = 0; i < letters.length; i++) {
    col = col * 26 + (letters.charCodeAt(i) - 64);
  }
  return Math.max(0, col - 1);
}

function formatExcelDateSerial(serial: number): string {
  // Excel 1900 日期系统（含 1900 闰年偏移）
  const utcDays = Math.floor(serial) - 25569;
  const date = new Date(utcDays * 86400 * 1000);
  if (Number.isNaN(date.getTime())) return String(serial);
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(date.getUTCDate()).padStart(2, '0');
  return `${mm}/${dd}`;
}

/* ============================================================================
 * XLSX 颜色、字体、填充与对齐样式解析（轻量零依赖，支持 RGB / Theme+Tint / Indexed）
 * ============================================================================ */

const DEFAULT_OFFICE_THEME_COLORS = [
  '#FFFFFF', // 0: lt1
  '#000000', // 1: dk1
  '#E7E6E6', // 2: lt2
  '#44546A', // 3: dk2
  '#4472C4', // 4: accent1
  '#ED7D31', // 5: accent2
  '#A5A5A5', // 6: accent3
  '#FFC000', // 7: accent4
  '#5B9BD5', // 8: accent5
  '#70AD47', // 9: accent6
  '#0563C1', // 10: hlink
  '#954F72', // 11: folHlink
];

const EXCEL_INDEXED_COLORS: Record<number, string> = {
  0: '#000000', 1: '#FFFFFF', 2: '#FF0000', 3: '#00FF00', 4: '#0000FF', 5: '#FFFF00', 6: '#FF00FF', 7: '#00FFFF',
  8: '#000000', 9: '#FFFFFF', 10: '#FF0000', 11: '#00FF00', 12: '#0000FF', 13: '#FFFF00', 14: '#FF00FF', 15: '#00FFFF',
  16: '#800000', 17: '#008000', 18: '#000080', 19: '#808000', 20: '#800080', 21: '#008080', 22: '#C0C0C0', 23: '#808080',
  24: '#9999FF', 25: '#993366', 26: '#FFFFCC', 27: '#CCFFFF', 28: '#660066', 29: '#FF8080', 30: '#0066CC', 31: '#CCCCFF',
  40: '#00CCFF', 41: '#CCFFFF', 42: '#CCFFCC', 43: '#FFFF99', 44: '#99CCFF', 45: '#FF99CC', 46: '#CC99FF', 47: '#FFCC99',
  48: '#3366FF', 49: '#33CCCC', 50: '#99CC00', 51: '#FFCC00', 52: '#FF9900', 53: '#FF6600', 54: '#666699', 55: '#969696',
  56: '#003366', 57: '#339966', 58: '#003300', 59: '#333300', 60: '#993300', 61: '#993366', 62: '#333399', 63: '#333333',
};

function parseThemePalette(themeXml: string): string[] {
  const palette = [...DEFAULT_OFFICE_THEME_COLORS];
  if (!themeXml) return palette;
  const schemeMatch = themeXml.match(/<a:clrScheme\b[^>]*>([\s\S]*?)<\/a:clrScheme>/i);
  if (!schemeMatch) return palette;
  const body = schemeMatch[1];
  const tags = ['lt1', 'dk1', 'lt2', 'dk2', 'accent1', 'accent2', 'accent3', 'accent4', 'accent5', 'accent6', 'hlink', 'folHlink'];
  tags.forEach((tag, idx) => {
    const m = body.match(new RegExp(`<a:${tag}\\b[^>]*>([\\s\\S]*?)<\\/a:${tag}>`, 'i'));
    if (!m) return;
    const srgb = m[1].match(/\bval="([0-9a-fA-F]{6})"/i);
    const sys = m[1].match(/\blastClr="([0-9a-fA-F]{6})"/i);
    const hex = srgb?.[1] || sys?.[1];
    if (hex) palette[idx] = `#${hex.toUpperCase()}`;
  });
  return palette;
}

function applyExcelTint(hex: string, tint: number): string {
  if (!Number.isFinite(tint) || Math.abs(tint) < 0.001) return hex;
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  let l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h /= 6;
  }
  l = tint < 0 ? l * (1 + tint) : l * (1 - tint) + tint;
  l = Math.max(0, Math.min(1, l));
  const hue2rgb = (p: number, q: number, t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  let nr = l;
  let ng = l;
  let nb = l;
  if (s !== 0) {
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    nr = hue2rgb(p, q, h + 1 / 3);
    ng = hue2rgb(p, q, h);
    nb = hue2rgb(p, q, h - 1 / 3);
  }
  const toHex = (v: number) => Math.round(v * 255).toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(nr)}${toHex(ng)}${toHex(nb)}`;
}

function resolveColorTag(tagAttrs: string, themePalette: string[]): string | undefined {
  if (!tagAttrs) return undefined;
  const rgbMatch = tagAttrs.match(/\brgb="([0-9a-fA-F]{6,8})"/i);
  if (rgbMatch) {
    const raw = rgbMatch[1].toUpperCase();
    // 8 位 ARGB 中 alpha === 00 代表透明占位
    if (raw.length === 8 && raw.slice(0, 2) === '00') return undefined;
    return `#${raw.slice(-6)}`;
  }
  const themeMatch = tagAttrs.match(/\btheme="(\d+)"/i);
  if (themeMatch) {
    const idx = parseInt(themeMatch[1], 10);
    const base = themePalette[idx];
    if (!base) return undefined;
    const tintMatch = tagAttrs.match(/\btint="(-?\d*\.?\d+)"/i);
    return tintMatch ? applyExcelTint(base, parseFloat(tintMatch[1])) : base;
  }
  const idxMatch = tagAttrs.match(/\bindexed="(\d+)"/i);
  if (idxMatch) {
    const idx = parseInt(idxMatch[1], 10);
    if (idx === 64 || idx === 65) return undefined; // 系统默认前景/背景
    return EXCEL_INDEXED_COLORS[idx];
  }
  return undefined;
}

interface ParsedWorkbookStyles {
  dateStyleIndices: Set<number>;
  cellMetaByStyleIdx: Map<number, ParsedCellMeta>;
}

function parseWorkbookStyles(stylesXml: string, themeXml = ''): ParsedWorkbookStyles {
  const dateStyleIndices = new Set<number>();
  const cellMetaByStyleIdx = new Map<number, ParsedCellMeta>();
  if (!stylesXml) return { dateStyleIndices, cellMetaByStyleIdx };

  const themePalette = parseThemePalette(themeXml);

  // 1. 解析自定义日期 numFmt
  const customDateFmtIds = new Set<number>();
  const numFmtRe = /<numFmt\b[^>]*numFmtId="(\d+)"[^>]*formatCode="([^"]*)"[^>]*\/?>/gi;
  let m: RegExpExecArray | null;
  while ((m = numFmtRe.exec(stylesXml)) !== null) {
    const id = parseInt(m[1], 10);
    const code = m[2].replace(/"[^"]*"/g, '').toLowerCase();
    if (/[ymd]/.test(code) && !/\[h\]/.test(code)) {
      customDateFmtIds.add(id);
    }
  }
  const builtinDateIds = new Set([14, 15, 16, 17, 18, 19, 20, 21, 22, 27, 28, 29, 30, 31, 36, 45, 46, 47, 50, 51, 52, 53, 54, 55, 56, 57, 58]);

  // 2. 解析 <fonts>
  const fonts: Array<Partial<AttendanceCellStyle>> = [];
  const fontsMatch = stylesXml.match(/<fonts\b[^>]*>([\s\S]*?)<\/fonts>/i);
  if (fontsMatch) {
    const fontRe = /<font\b[^>]*>([\s\S]*?)<\/font>/gi;
    while ((m = fontRe.exec(fontsMatch[1])) !== null) {
      const fBody = m[1];
      const f: Partial<AttendanceCellStyle> = {};
      const bMatch = fBody.match(/<b(?:\s+val="([^"]*)")?\s*\/?>/i);
      if (bMatch && bMatch[1] !== '0' && bMatch[1] !== 'false') f.bold = true;
      const iMatch = fBody.match(/<i(?:\s+val="([^"]*)")?\s*\/?>/i);
      if (iMatch && iMatch[1] !== '0' && iMatch[1] !== 'false') f.italic = true;
      const uMatch = fBody.match(/<u(?:\s+val="([^"]*)")?\s*\/?>/i);
      if (uMatch && uMatch[1] !== 'none') f.underline = true;
      const szMatch = fBody.match(/<sz\b[^>]*val="(\d+(?:\.\d+)?)"[^>]*\/?>/i);
      if (szMatch) {
        const pt = parseFloat(szMatch[1]);
        // 仅当明显区别于默认 11pt 时记录字号，并换算为合理 px
        if (Number.isFinite(pt) && Math.abs(pt - 11) >= 1.5) {
          f.fontSize = Math.max(11, Math.min(18, Math.round(pt * 1.18)));
        }
      }
      const colorMatch = fBody.match(/<color\b([^>]*?)\/?>/i);
      if (colorMatch) {
        const hex = resolveColorTag(colorMatch[1], themePalette);
        if (hex) f.color = hex;
      }
      fonts.push(f);
    }
  }

  // 3. 解析 <fills>
  const fills: Array<string | undefined> = [];
  const fillsMatch = stylesXml.match(/<fills\b[^>]*>([\s\S]*?)<\/fills>/i);
  if (fillsMatch) {
    const fillRe = /<fill\b[^>]*>([\s\S]*?)<\/fill>/gi;
    while ((m = fillRe.exec(fillsMatch[1])) !== null) {
      const fillBody = m[1];
      const patMatch = fillBody.match(/<patternFill\b([^>]*?)(?:\/>|>([\s\S]*?)<\/patternFill>)/i);
      if (!patMatch) {
        fills.push(undefined);
        continue;
      }
      const patAttrs = patMatch[1] || '';
      const patInner = patMatch[2] || '';
      const patType = (patAttrs.match(/\bpatternType="([^"]+)"/i)?.[1] || '').toLowerCase();
      if (!patType || patType === 'none' || patType === 'gray125') {
        fills.push(undefined);
        continue;
      }
      const fgMatch = patInner.match(/<fgColor\b([^>]*?)\/?>/i);
      const bgMatch = patInner.match(/<bgColor\b([^>]*?)\/?>/i);
      const hex = (fgMatch && resolveColorTag(fgMatch[1], themePalette)) || (bgMatch && resolveColorTag(bgMatch[1], themePalette));
      // 过滤纯白/纯黑无意义默认底，保护暗色皮肤
      if (!hex || hex === '#FFFFFF' || hex === '#FEFEFE') {
        fills.push(undefined);
      } else {
        fills.push(hex);
      }
    }
  }

  // 4. 解析 <cellXfs>
  const cellXfsMatch = stylesXml.match(/<cellXfs\b[^>]*>([\s\S]*?)<\/cellXfs>/i);
  if (!cellXfsMatch) return { dateStyleIndices, cellMetaByStyleIdx };

  const xfRe = /<xf\b([^>]*?)(?:\/>|>([\s\S]*?)<\/xf>)/gi;
  let xfIdx = 0;
  while ((m = xfRe.exec(cellXfsMatch[1])) !== null) {
    const attrs = m[1] || '';
    const inner = m[2] || '';
    const fmtIdMatch = attrs.match(/\bnumFmtId="(\d+)"/i);
    if (fmtIdMatch) {
      const fmtId = parseInt(fmtIdMatch[1], 10);
      if (builtinDateIds.has(fmtId) || customDateFmtIds.has(fmtId)) {
        dateStyleIndices.add(xfIdx);
      }
    }

    const fontId = parseInt(attrs.match(/\bfontId="(\d+)"/i)?.[1] || '-1', 10);
    const fillId = parseInt(attrs.match(/\bfillId="(\d+)"/i)?.[1] || '-1', 10);
    const font = fontId >= 0 ? fonts[fontId] : undefined;
    const bg = fillId >= 0 ? fills[fillId] : undefined;

    const style: AttendanceCellStyle = {};
    if (bg) style.bg = bg;
    if (font?.bold) style.bold = true;
    if (font?.italic) style.italic = true;
    if (font?.underline) style.underline = true;
    if (font?.fontSize) style.fontSize = font.fontSize;
    if (font?.color) {
      // 无高亮底色时过滤默认纯黑/纯白文字以兼容浅色与暗色皮肤；有底色时保留以确保对比度
      const isDefaultMono = font.color === '#000000' || font.color === '#000001' || font.color === '#FFFFFF';
      if (!isDefaultMono || Boolean(bg)) {
        style.color = font.color;
      }
    }

    const hAlignRaw = inner.match(/<alignment\b[^>]*\bhorizontal="([^"]+)"/i)?.[1]?.toLowerCase();
    const align: AttendanceAlign | undefined =
      hAlignRaw === 'left' || hAlignRaw === 'center' || hAlignRaw === 'right' ? hAlignRaw : undefined;

    const hasStyle = Object.keys(style).length > 0;
    if (hasStyle || align) {
      cellMetaByStyleIdx.set(xfIdx, {
        style: hasStyle ? style : undefined,
        align,
      });
    }
    xfIdx += 1;
  }
  return { dateStyleIndices, cellMetaByStyleIdx };
}

interface SharedStringEntry {
  text: string;
  style?: AttendanceCellStyle;
}

function parseSharedStrings(xml: string, themePalette: string[]): SharedStringEntry[] {
  if (!xml) return [];
  const list: SharedStringEntry[] = [];
  const siRe = /<si\b[^>]*>([\s\S]*?)<\/si>/gi;
  let m: RegExpExecArray | null;
  while ((m = siRe.exec(xml)) !== null) {
    const body = m[1];
    const tRe = /<t\b[^>]*>([\s\S]*?)<\/t>/gi;
    let text = '';
    let tm: RegExpExecArray | null;
    while ((tm = tRe.exec(body)) !== null) {
      text += xmlUnescape(tm[1]);
    }
    // 解析 Excel/WPS 富文本 run 里的字体样式（<rPr> 中的颜色/加粗/斜体/下划线/字号）
    let style: AttendanceCellStyle | undefined;
    const rPrMatch = body.match(/<rPr\b[^>]*>([\s\S]*?)<\/rPr>/i);
    if (rPrMatch) {
      const rp = rPrMatch[1];
      const st: AttendanceCellStyle = {};
      const bM = rp.match(/<b(?:\s+val="([^"]*)")?\s*\/?>/i);
      if (bM && bM[1] !== '0' && bM[1] !== 'false') st.bold = true;
      const iM = rp.match(/<i(?:\s+val="([^"]*)")?\s*\/?>/i);
      if (iM && iM[1] !== '0' && iM[1] !== 'false') st.italic = true;
      const uM = rp.match(/<u(?:\s+val="([^"]*)")?\s*\/?>/i);
      if (uM && uM[1] !== 'none') st.underline = true;
      const szM = rp.match(/<sz\b[^>]*val="(\d+(?:\.\d+)?)"[^>]*\/?>/i);
      if (szM) {
        const pt = parseFloat(szM[1]);
        if (Number.isFinite(pt) && Math.abs(pt - 11) >= 1.5) {
          st.fontSize = Math.max(11, Math.min(18, Math.round(pt * 1.18)));
        }
      }
      const cM = rp.match(/<color\b([^>]*?)\/?>/i);
      if (cM) {
        const hex = resolveColorTag(cM[1], themePalette);
        if (hex && hex !== '#000000' && hex !== '#000001' && hex !== '#FFFFFF') {
          st.color = hex;
        }
      }
      if (Object.keys(st).length > 0) style = st;
    }
    list.push({ text, style });
  }
  return list;
}

function resolveFirstSheetPath(files: Map<string, Uint8Array>, decoder: TextDecoder): string {
  const wbBytes = files.get('xl/workbook.xml');
  const relsBytes = files.get('xl/_rels/workbook.xml.rels');
  if (wbBytes && relsBytes) {
    const wbXml = decoder.decode(wbBytes);
    const relsXml = decoder.decode(relsBytes);
    const firstSheetMatch = wbXml.match(/<sheet\b[^>]*r:id="([^"]+)"/i);
    if (firstSheetMatch) {
      const rId = firstSheetMatch[1];
      const relRe = new RegExp(`<Relationship\\b[^>]*Id="${rId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*Target="([^"]+)"`, 'i');
      const relMatch = relsXml.match(relRe);
      if (relMatch) {
        const target = relMatch[1].replace(/^\/+/, '');
        const fullPath = target.startsWith('xl/') ? target : `xl/${target}`;
        if (files.has(fullPath)) return fullPath;
      }
    }
  }
  if (files.has('xl/worksheets/sheet1.xml')) return 'xl/worksheets/sheet1.xml';
  for (const key of files.keys()) {
    if (/^xl\/worksheets\/sheet\d+\.xml$/i.test(key)) return key;
  }
  throw new Error('未在 Excel 文件中找到工作表');
}

/** 解析 .xlsx 文件为二维字符串矩阵 + 单元格样式/对齐元数据 */
async function parseXlsxBufferWithMeta(buffer: ArrayBuffer): Promise<ParsedTableWithMeta> {
  const files = await unzipEntries(buffer);
  const decoder = new TextDecoder('utf-8');
  const sheetPath = resolveFirstSheetPath(files, decoder);
  const sheetXml = decoder.decode(files.get(sheetPath)!);
  const themeXml = files.has('xl/theme/theme1.xml') ? decoder.decode(files.get('xl/theme/theme1.xml')!) : '';
  const themePalette = parseThemePalette(themeXml);
  const sharedStrings = files.has('xl/sharedStrings.xml')
    ? parseSharedStrings(decoder.decode(files.get('xl/sharedStrings.xml')!), themePalette)
    : [];
  const { dateStyleIndices, cellMetaByStyleIdx } = files.has('xl/styles.xml')
    ? parseWorkbookStyles(decoder.decode(files.get('xl/styles.xml')!), themeXml)
    : { dateStyleIndices: new Set<number>(), cellMetaByStyleIdx: new Map<number, ParsedCellMeta>() };

  const rows: string[][] = [];
  const metaRows: (ParsedCellMeta | undefined)[][] = [];
  const rowRe = /<row\b[^>]*>([\s\S]*?)<\/row>/gi;
  let rm: RegExpExecArray | null;
  while ((rm = rowRe.exec(sheetXml)) !== null) {
    const rowXml = rm[1];
    const rowArr: string[] = [];
    const metaArr: (ParsedCellMeta | undefined)[] = [];
    const cellRe = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/gi;
    let cm: RegExpExecArray | null;
    let fallbackCol = 0;

    while ((cm = cellRe.exec(rowXml)) !== null) {
      const attrs = cm[1] || '';
      const inner = cm[2] || '';
      const refMatch = attrs.match(/\br="([A-Za-z]+\d+)"/i);
      const colIdx = refMatch ? colRefToIndex(refMatch[1]) : fallbackCol;
      fallbackCol = colIdx + 1;

      const typeMatch = attrs.match(/\bt="([^"]+)"/i);
      const cellType = typeMatch ? typeMatch[1] : '';
      const styleMatch = attrs.match(/\bs="(\d+)"/i);
      const styleIdx = styleMatch ? parseInt(styleMatch[1], 10) : -1;

      let val = '';
      let inlineStyle: AttendanceCellStyle | undefined;
      if (cellType === 'inlineStr') {
        const tRe = /<t\b[^>]*>([\s\S]*?)<\/t>/gi;
        let tm: RegExpExecArray | null;
        while ((tm = tRe.exec(inner)) !== null) {
          val += xmlUnescape(tm[1]);
        }
      } else {
        const vMatch = inner.match(/<v\b[^>]*>([\s\S]*?)<\/v>/i);
        const rawV = vMatch ? xmlUnescape(vMatch[1]) : '';
        if (cellType === 's') {
          const sIdx = parseInt(rawV, 10);
          const entry = Number.isFinite(sIdx) && sIdx >= 0 && sIdx < sharedStrings.length ? sharedStrings[sIdx] : undefined;
          val = entry?.text || '';
          inlineStyle = entry?.style;
        } else if (cellType === 'b') {
          val = rawV === '1' ? '✓' : '';
        } else if (cellType === 'str' || cellType === 'e') {
          val = rawV;
        } else if (rawV !== '') {
          // 数值型：若单元格样式为日期格式且处于合理日期序列号范围（1970~2100），转 MM/DD
          const num = Number(rawV);
          if (styleIdx >= 0 && dateStyleIndices.has(styleIdx) && Number.isFinite(num) && num > 25000 && num < 80000) {
            val = formatExcelDateSerial(num);
          } else {
            val = rawV;
          }
        }
      }

      while (rowArr.length <= colIdx) {
        rowArr.push('');
        metaArr.push(undefined);
      }
      rowArr[colIdx] = val;
      const baseMeta = styleIdx >= 0 ? cellMetaByStyleIdx.get(styleIdx) : undefined;
      if (baseMeta || inlineStyle) {
        const mergedStyle: AttendanceCellStyle = { ...(baseMeta?.style || {}), ...(inlineStyle || {}) };
        metaArr[colIdx] = {
          align: baseMeta?.align,
          style: Object.keys(mergedStyle).length > 0 ? mergedStyle : undefined,
        };
      }
    }
    rows.push(rowArr);
    metaRows.push(metaArr);
  }
  return { matrix: rows, meta: metaRows };
}

/** 解析 .xlsx 文件为二维字符串矩阵 */
export async function parseXlsxBuffer(buffer: ArrayBuffer): Promise<string[][]> {
  const { matrix } = await parseXlsxBufferWithMeta(buffer);
  return matrix;
}

/* ============================================================================
 * 动态表头识别与列类型智能推断
 * ============================================================================ */

function normalizeHeaderKey(label: string): string {
  return String(label || '').trim().toLowerCase().replace(/\s+/g, '');
}

function isDateOrAttendanceHeader(label: string): boolean {
  const s = String(label || '').trim();
  if (!s) return false;
  // 常见日期：12/17、12-17、12.17、2026/12/17、12月17日、12/19(三)、12/19（三）
  if (/^\d{4}[-/.年]\d{1,2}([-/.月]\d{1,2}日?)?/.test(s)) return true;
  if (/^\d{1,2}[-/.月]\d{1,2}日?(\s*[（(][一二三四五六日天周\w]+[）)])?$/.test(s)) return true;
  // 星期/周次/第N次/Day N/考勤
  if (/^(周[一二三四五六日天]|星期[一二三四五六日天]|第\s*\d+\s*[次周天节讲课]|day\s*\d+|week\s*\d+)/i.test(s)) return true;
  if (/(考勤|出勤|签到|打卡)/.test(s) && !/(率|汇总|统计)/.test(s)) return true;
  return false;
}

function isLikelyTextHeader(label: string): boolean {
  const lower = normalizeHeaderKey(label);
  if (!lower) return false;
  return TEXT_HEADER_KEYWORDS.some(k => lower === k || lower.includes(k));
}

export function normalizeAttendanceStatusValue(raw: string, allowBinaryDigits = false): string | null {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  const key = trimmed.toLowerCase();
  if (Object.prototype.hasOwnProperty.call(STRICT_STATUS_MAP, key)) {
    return STRICT_STATUS_MAP[key];
  }
  if (allowBinaryDigits) {
    if (key === '1') return '✓';
    if (key === '0') return '缺';
  }
  return null;
}

function inferColumnKind(headerLabel: string, colValues: string[], colIndex: number): AttendanceColKind {
  const nonEmpty = colValues.map(v => String(v || '').trim()).filter(Boolean);
  const dateLike = isDateOrAttendanceHeader(headerLabel);
  const textLike = isLikelyTextHeader(headerLabel);

  // 第 1 列若名字像姓名/成员且非日期表头，优先保持为文本列
  if (colIndex === 0 && !dateLike) {
    if (nonEmpty.length === 0) return 'text';
    const strictMatches = nonEmpty.filter(v => normalizeAttendanceStatusValue(v, false) !== null).length;
    if (strictMatches / nonEmpty.length < 0.9) return 'text';
  }

  // 明确文本表头（如 姓名 / 性别 / 年龄 / 小组 / 部门 / 备注）优先判为文本列
  if (textLike && !dateLike) {
    return 'text';
  }

  // 明确日期/考勤表头：若该列为空，或绝大多数值属于考勤状态（含 1/0），判为 status 列
  if (dateLike) {
    if (nonEmpty.length === 0) return 'status';
    const matched = nonEmpty.filter(v => normalizeAttendanceStatusValue(v, true) !== null).length;
    return matched / nonEmpty.length >= 0.7 ? 'status' : 'text';
  }

  // 自定义表头（非日期非常见文本词）：根据数据内容驱动识别
  if (nonEmpty.length > 0) {
    const strictMatches = nonEmpty.filter(v => normalizeAttendanceStatusValue(v, false) !== null).length;
    if (strictMatches / nonEmpty.length >= 0.8) {
      return 'status';
    }
  }

  return 'text';
}

/** 将二维矩阵（及可选单元格样式元数据）转化为动态表头同步的出勤表结构 */
export function buildAttendanceSheetFromMatrix(
  matrix: string[][],
  idFactory: (prefix: string) => string = (p) => `${p}_${Math.random().toString(36).slice(2, 9)}`,
  metaMatrix?: (ParsedCellMeta | undefined)[][]
): AttendanceImportResult {
  // 过滤全空行，同时保持行索引映射以便关联样式元数据
  const indexedRows: Array<{ cells: string[]; meta?: (ParsedCellMeta | undefined)[] }> = [];
  matrix.forEach((r, rIdx) => {
    const cleaned = r.map(cell => String(cell ?? '').trim());
    if (cleaned.some(cell => cell.length > 0)) {
      indexedRows.push({ cells: cleaned, meta: metaMatrix?.[rIdx] });
    }
  });

  if (indexedRows.length === 0) {
    throw new Error('表格内容为空，未检测到有效表头或数据');
  }

  const headerEntry = indexedRows[0];
  const rawHeader = headerEntry.cells;
  let dataEntries = indexedRows.slice(1);

  // 若末行是汇总行（如 合计 / 实到人数），自动剥离
  while (dataEntries.length > 0) {
    const last = dataEntries[dataEntries.length - 1].cells;
    const firstNonEmpty = last.find(c => c.length > 0) || '';
    if (SUMMARY_ROW_FIRST_CELLS.has(firstNonEmpty.toLowerCase()) || /^(实到人数|合计|总计|汇总)/.test(firstNonEmpty)) {
      dataEntries = dataEntries.slice(0, -1);
    } else {
      break;
    }
  }

  // 确定最大有效列数（表头有值或数据列有值）
  const maxCols = Math.max(
    rawHeader.length,
    ...dataEntries.map(e => e.cells.length)
  );

  const keptIndices: number[] = [];
  const headerLabels: string[] = [];
  const skippedSystemCols: string[] = [];

  for (let c = 0; c < maxCols; c++) {
    const rawLbl = String(rawHeader[c] || '').trim();
    const hasData = dataEntries.some(e => String(e.cells[c] || '').trim().length > 0);
    if (!rawLbl && !hasData) continue;

    const norm = normalizeHeaderKey(rawLbl);
    if (norm && SYSTEM_DERIVED_HEADERS.has(norm)) {
      skippedSystemCols.push(rawLbl);
      continue;
    }

    keptIndices.push(c);
    headerLabels.push(rawLbl || `列 ${keptIndices.length}`);
  }

  if (keptIndices.length === 0) {
    throw new Error('未识别到有效的数据列，请检查表头行');
  }

  const colAligns: Record<string, AttendanceAlign> = {};
  const headerStyles: Record<string, AttendanceCellStyle> = {};
  const cellStyles: Record<string, AttendanceCellStyle> = {};
  let styledCellCount = 0;

  const columns: AttendanceColumn[] = keptIndices.map((srcColIdx, outIdx) => {
    const label = headerLabels[outIdx];
    const colVals = dataEntries.map(e => String(e.cells[srcColIdx] || '').trim());
    const kind = inferColumnKind(label, colVals, outIdx);
    const id = idFactory('att_c');

    // 提取表头样式与对齐
    const hMeta = headerEntry.meta?.[srcColIdx];
    if (hMeta?.style) {
      headerStyles[id] = { ...hMeta.style };
      styledCellCount += 1;
    }
    // 统计数据格中明确的对齐方式，否则回退表头对齐
    const alignCounts: Record<AttendanceAlign, number> = { left: 0, center: 0, right: 0 };
    for (const entry of dataEntries) {
      const a = entry.meta?.[srcColIdx]?.align;
      if (a) alignCounts[a] += 1;
    }
    const topDataAlign = (['left', 'center', 'right'] as AttendanceAlign[])
      .sort((a, b) => alignCounts[b] - alignCounts[a])[0];
    if (alignCounts[topDataAlign] > 0) {
      colAligns[id] = topDataAlign;
    } else if (hMeta?.align) {
      colAligns[id] = hMeta.align;
    }

    return { id, label, kind };
  });

  const rows: AttendanceRow[] = dataEntries.map(entry => {
    const rowId = idFactory('att_r');
    const cells: Record<string, string> = {};
    columns.forEach((col, outIdx) => {
      const srcColIdx = keptIndices[outIdx];
      const rawVal = String(entry.cells[srcColIdx] || '').trim();
      if (col.kind === 'status') {
        const normalized = normalizeAttendanceStatusValue(rawVal, isDateOrAttendanceHeader(col.label));
        cells[col.id] = normalized !== null ? normalized : rawVal;
      } else {
        cells[col.id] = rawVal;
      }
      const cMeta = entry.meta?.[srcColIdx];
      if (cMeta?.style) {
        cellStyles[`${rowId}::${col.id}`] = { ...cMeta.style };
        styledCellCount += 1;
      }
    });
    return { id: rowId, cells };
  });

  const textColCount = columns.filter(c => c.kind === 'text').length;
  const statusColCount = columns.filter(c => c.kind === 'status').length;

  return {
    columns,
    rows,
    colAligns,
    headerStyles,
    cellStyles,
    styledCellCount,
    textColCount,
    statusColCount,
    skippedSystemCols,
  };
}

/** 统一解析上传文件（自动识别 .xlsx vs .csv/.tsv/.txt，.xlsx 自动还原字体/底色/对齐样式） */
export async function parseAttendanceImportFile(
  fileName: string,
  buffer: ArrayBuffer,
  idFactory?: (prefix: string) => string
): Promise<AttendanceImportResult> {
  const lower = String(fileName || '').toLowerCase();
  const bytes = new Uint8Array(buffer);
  const isZipMagic = bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;

  if (lower.endsWith('.xlsx') || isZipMagic) {
    const { matrix, meta } = await parseXlsxBufferWithMeta(buffer);
    return buildAttendanceSheetFromMatrix(matrix, idFactory, meta);
  }
  if (lower.endsWith('.xls')) {
    throw new Error('暂不支持旧版 .xls 二进制格式，请在 Excel 中另存为 .xlsx 或 .csv 后导入');
  }
  const text = decodeTextBuffer(buffer);
  const matrix = parseDelimitedTable(text);
  return buildAttendanceSheetFromMatrix(matrix, idFactory);
}
