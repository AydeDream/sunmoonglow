/**
 * 日月同辉 (SunMoonGlow) - 出勤统计表类 Excel 多选与右键上下文菜单模块
 *
 * 功能：
 * - 多选：支持单元格左键拖拽矩形框选、左侧行号点击/拖选整行、Cmd/Ctrl 加选、Shift 区间连选
 * - 右键菜单：支持对单个或多个选中单元格批量设置对齐（左/中/右）、格式（B/I/S）、7色字色、7色底色
 * - 连续调色不关闭：点击对齐/格式/字色/底色后菜单保持打开并实时同步选中态，点空白处或按 Esc 关闭
 * - 支持在选中行上方/下方插行、选中列左侧/右侧插文本列或日期列、重命名、自适应宽、删行/删列
 * - 所有全局监听均为具名函数并在 cleanup 中完整解绑，完整适配浅色 / lunar / vinyl 三皮肤
 */

import { applyCssProps, setSafeHtml } from "./safe-dom";
import type { AttendanceAlign, AttendanceCellStyle, AttendanceColKind, AttendanceSheetState } from '../views/attendance-view';
import { computeAutoFitColumnWidth } from './attendance-resize';

/** 7 个精选单元格高亮底色 */
export const ATT_BG_SWATCHES: ReadonlyArray<{ hex: string; name: string }> = [
  { hex: '#FDE2E2', name: '柔红' },
  { hex: '#FDEBD0', name: '暖橙' },
  { hex: '#FEF9C3', name: '淡黄' },
  { hex: '#DCFCE7', name: '浅绿' },
  { hex: '#DBEAFE', name: '冰蓝' },
  { hex: '#EDE9FE', name: '淡紫' },
  { hex: '#E5E7EB', name: '浅灰' },
];

/** 7 个精选字体颜色 */
export const ATT_TEXT_SWATCHES: ReadonlyArray<{ hex: string; name: string }> = [
  { hex: '#D93848', name: '绯红' },
  { hex: '#D97706', name: '暖橙' },
  { hex: '#A16207', name: '琥珀' },
  { hex: '#059669', name: '翠绿' },
  { hex: '#2563EB', name: '湖蓝' },
  { hex: '#7C3AED', name: '绛紫' },
  { hex: '#6B7280', name: '暖灰' },
];

export type AttendanceStyleTarget =
  | { scope: 'header'; colId: string }
  | { scope: 'cell'; rowId: string; colId: string };

/** 更新单个表头或单元格的样式（底色 / 字色 / 加粗 / 斜体 / 删除线），空字段自动清理 */
export function updateAttendanceStyle(
  sheet: AttendanceSheetState,
  target: AttendanceStyleTarget,
  patch: Partial<AttendanceCellStyle>
): void {
  const mapKey = target.scope === 'header' ? target.colId : `${target.rowId}::${target.colId}`;
  const store = target.scope === 'header'
    ? (sheet.headerStyles || (sheet.headerStyles = {}))
    : (sheet.cellStyles || (sheet.cellStyles = {}));

  const next: AttendanceCellStyle = { ...(store[mapKey] || {}), ...patch };
  if (!next.bg) delete next.bg;
  if (!next.color) delete next.color;
  if (!next.bold) delete next.bold;
  if (!next.italic) delete next.italic;
  if (!next.strike) delete next.strike;
  if (!next.underline) delete next.underline;
  if (!next.fontSize) delete next.fontSize;

  if (Object.keys(next).length === 0) {
    delete store[mapKey];
  } else {
    store[mapKey] = next;
  }
}

/** 批量应用样式到多个选中目标 */
export function applyStyleToTargets(
  sheet: AttendanceSheetState,
  targets: AttendanceStyleTarget[],
  patch: Partial<AttendanceCellStyle>
): void {
  for (const t of targets) {
    updateAttendanceStyle(sheet, t, patch);
  }
}

export interface AttendanceContextMenuHooks {
  rootEl: HTMLElement;
  getSheet: () => AttendanceSheetState;
  uid: (prefix: string) => string;
  save: () => void;
  drawKeep: () => void;
  toast: (msg: string) => void;
}

/** 在指定行上方或下方插入新行，返回新行 ID */
export function insertAttendanceRowAt(
  sheet: AttendanceSheetState,
  targetRowId: string,
  position: 'above' | 'below',
  uid: (prefix: string) => string
): string | null {
  const idx = sheet.rows.findIndex(r => r.id === targetRowId);
  if (idx < 0) return null;
  const newId = uid('att_r');
  const cells: Record<string, string> = {};
  sheet.columns.forEach((c, cIdx) => {
    cells[c.id] = cIdx === 0 && c.kind === 'text' ? `成员 ${sheet.rows.length + 1}` : '';
  });
  const insertIdx = position === 'above' ? idx : idx + 1;
  sheet.rows.splice(insertIdx, 0, { id: newId, cells });
  return newId;
}

/** 在指定列左侧或右侧插入新列，返回新列 ID */
export function insertAttendanceColAt(
  sheet: AttendanceSheetState,
  targetColId: string,
  position: 'left' | 'right',
  kind: AttendanceColKind,
  uid: (prefix: string) => string
): string | null {
  const idx = sheet.columns.findIndex(c => c.id === targetColId);
  if (idx < 0) return null;
  const newColId = uid('att_c');
  const now = new Date();
  const label = kind === 'status'
    ? `${String(now.getMonth() + 1).padStart(2, '0')}/${String(now.getDate()).padStart(2, '0')}`
    : `自定义列 ${sheet.columns.filter(c => c.kind === 'text').length + 1}`;
  const insertIdx = position === 'left' ? idx : idx + 1;
  sheet.columns.splice(insertIdx, 0, { id: newColId, label, kind });
  sheet.rows.forEach(r => {
    if (!r.cells) r.cells = {};
    r.cells[newColId] = '';
  });
  return newColId;
}

/** 设置指定列的水平对齐方式（left / center / right） */
export function setAttendanceColAlign(
  sheet: AttendanceSheetState,
  colId: string,
  align: AttendanceAlign
): void {
  if (!sheet.colAligns) sheet.colAligns = {};
  sheet.colAligns[colId] = align;
}

function alignIconSvg(align: AttendanceAlign): string {
  if (align === 'left') {
    return '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><line x1="2.5" y1="3.5" x2="13.5" y2="3.5"/><line x1="2.5" y1="7" x2="10" y2="7"/><line x1="2.5" y1="10.5" x2="13.5" y2="10.5"/><line x1="2.5" y1="14" x2="8.5" y2="14"/></svg>';
  }
  if (align === 'center') {
    return '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><line x1="2.5" y1="3.5" x2="13.5" y2="3.5"/><line x1="4.2" y1="7" x2="11.8" y2="7"/><line x1="2.5" y1="10.5" x2="13.5" y2="10.5"/><line x1="4.8" y1="14" x2="11.2" y2="14"/></svg>';
  }
  return '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><line x1="2.5" y1="3.5" x2="13.5" y2="3.5"/><line x1="6" y1="7" x2="13.5" y2="7"/><line x1="2.5" y1="10.5" x2="13.5" y2="10.5"/><line x1="7.5" y1="14" x2="13.5" y2="14"/></svg>';
}

function keyOfTarget(t: AttendanceStyleTarget): string {
  return t.scope === 'header' ? `h::${t.colId}` : `c::${t.rowId}::${t.colId}`;
}

function parseSelectionKey(k: string): AttendanceStyleTarget | null {
  if (k.startsWith('h::')) return { scope: 'header', colId: k.slice(3) };
  if (k.startsWith('c::')) {
    const rest = k.slice(3);
    const sep = rest.indexOf('::');
    if (sep > 0) return { scope: 'cell', rowId: rest.slice(0, sep), colId: rest.slice(sep + 2) };
  }
  return null;
}

interface MenuItemDef {
  type?: 'item' | 'divider' | 'badge' | 'align' | 'format' | 'colors';
  label?: string;
  icon?: string;
  danger?: boolean;
  getCurrentAlign?: () => AttendanceAlign;
  onAlign?: (align: AttendanceAlign) => void;
  getCurrentStyle?: () => AttendanceCellStyle;
  onToggleFormat?: (fmt: 'bold' | 'italic' | 'strike') => void;
  swatches?: ReadonlyArray<{ hex: string; name: string }>;
  getActiveColor?: () => string;
  clearTitle?: string;
  onPickColor?: (hex: string) => void;
  onSelect?: () => void;
}

/** 挂载出勤表多选、右键菜单与表头双击改名支持，返回 cleanup 清理函数 */
export function installAttendanceContextMenu(hooks: AttendanceContextMenuHooks): () => void {
  const { rootEl, getSheet, uid, save, drawKeep, toast } = hooks;
  let menuEl: HTMLDivElement | null = null;
  let menuSyncers: Array<() => void> = [];
  let ctxTargetKey: string | null = null;

  // 多选状态（含平板端触控多选模式）
  const selectedKeys = new Set<string>();
  let anchorTarget: AttendanceStyleTarget | null = null;
  let activeDragCleanup: (() => void) | null = null;
  let swallowClickUntil = 0;
  let touchSelectMode = false;
  let longPressTimer: number | null = null;
  let longPressStart = { x: 0, y: 0 };

  const clearLongPress = () => {
    if (longPressTimer !== null) {
      window.clearTimeout(longPressTimer);
      longPressTimer = null;
    }
  };

  const syncTouchToolbarDom = () => {
    const toggleBtn = rootEl.querySelector<HTMLElement>('[data-att-touch-select-toggle]');
    const styleBtn = rootEl.querySelector<HTMLElement>('[data-att-touch-open-style]');
    if (toggleBtn) {
      toggleBtn.classList.toggle('is-active', touchSelectMode);
      toggleBtn.textContent = touchSelectMode ? '完成多选' : '多选样式';
    }
    if (styleBtn) {
      applyCssProps(styleBtn, { "display": touchSelectMode ? '' : 'none' });
      const cnt = selectedKeys.size;
      styleBtn.textContent = cnt > 0 ? `设置样式 (${cnt})` : '设置样式';
      (styleBtn as HTMLButtonElement).disabled = cnt === 0;
    }
  };

  const stopDragSelect = () => {
    if (activeDragCleanup) {
      activeDragCleanup();
      activeDragCleanup = null;
    }
  };

  /** 将 selectedKeys 与 ctxTargetKey 的高亮类名同步到当前表格 DOM */
  const syncSelectionDom = () => {
    const table = rootEl.querySelector<HTMLTableElement>('table.attendance-excel-table');
    if (!table) return;
    table.querySelectorAll('.is-att-selected, .is-att-ctx-target').forEach(el => {
      el.classList.remove('is-att-selected', 'is-att-ctx-target');
    });
    const markKey = (k: string, cls: string) => {
      const parsed = parseSelectionKey(k);
      if (!parsed) return;
      if (parsed.scope === 'header') {
        const th = table.querySelector<HTMLElement>(`thead th[data-att-col="${CSS.escape(parsed.colId)}"]`);
        th?.classList.add(cls);
      } else {
        const td = table.querySelector<HTMLElement>(
          `tbody tr[data-att-row="${CSS.escape(parsed.rowId)}"] td[data-att-col="${CSS.escape(parsed.colId)}"]`
        );
        td?.classList.add(cls);
      }
    };
    for (const k of selectedKeys) markKey(k, 'is-att-selected');
    if (ctxTargetKey && !selectedKeys.has(ctxTargetKey)) {
      markKey(ctxTargetKey, 'is-att-ctx-target');
    }
    syncTouchToolbarDom();
  };

  const clearSelection = () => {
    if (selectedKeys.size === 0 && !anchorTarget) return;
    selectedKeys.clear();
    anchorTarget = null;
    syncSelectionDom();
  };

  const closeMenu = () => {
    ctxTargetKey = null;
    menuSyncers = [];
    if (menuEl) {
      menuEl.remove();
      menuEl = null;
    }
    syncSelectionDom();
  };

  const refreshMenuState = () => {
    for (const fn of menuSyncers) fn();
  };

  const getVisibleRowIds = (table: HTMLTableElement): string[] =>
    Array.from(table.querySelectorAll<HTMLTableRowElement>('tbody tr[data-att-row]'))
      .map(tr => tr.dataset.attRow || '')
      .filter(Boolean);

  const getVisibleColIds = (table: HTMLTableElement): string[] =>
    Array.from(table.querySelectorAll<HTMLTableCellElement>('thead th[data-att-col]'))
      .map(th => th.dataset.attCol || '')
      .filter(Boolean);

  const selectRangeBetween = (
    table: HTMLTableElement,
    from: AttendanceStyleTarget,
    to: AttendanceStyleTarget,
    additive: boolean
  ) => {
    if (!additive) selectedKeys.clear();
    const colIds = getVisibleColIds(table);
    const rowIds = getVisibleRowIds(table);
    const c1 = colIds.indexOf(from.colId);
    const c2 = colIds.indexOf(to.colId);
    if (c1 < 0 || c2 < 0) return;
    const cMin = Math.min(c1, c2);
    const cMax = Math.max(c1, c2);

    if (from.scope === 'header' && to.scope === 'header') {
      for (let c = cMin; c <= cMax; c++) {
        selectedKeys.add(`h::${colIds[c]}`);
      }
    } else {
      const r1 = from.scope === 'cell' ? rowIds.indexOf(from.rowId) : 0;
      const r2 = to.scope === 'cell' ? rowIds.indexOf(to.rowId) : 0;
      if (r1 >= 0 && r2 >= 0) {
        const rMin = Math.min(r1, r2);
        const rMax = Math.max(r1, r2);
        for (let r = rMin; r <= rMax; r++) {
          for (let c = cMin; c <= cMax; c++) {
            selectedKeys.add(`c::${rowIds[r]}::${colIds[c]}`);
          }
        }
      }
    }
    syncSelectionDom();
  };

  const selectRowRange = (
    table: HTMLTableElement,
    fromRowId: string,
    toRowId: string,
    additive: boolean
  ) => {
    if (!additive) selectedKeys.clear();
    const rowIds = getVisibleRowIds(table);
    const colIds = getVisibleColIds(table);
    const r1 = rowIds.indexOf(fromRowId);
    const r2 = rowIds.indexOf(toRowId);
    if (r1 < 0 || r2 < 0) return;
    const rMin = Math.min(r1, r2);
    const rMax = Math.max(r1, r2);
    for (let r = rMin; r <= rMax; r++) {
      for (const cId of colIds) {
        selectedKeys.add(`c::${rowIds[r]}::${cId}`);
      }
    }
    syncSelectionDom();
  };

  const targetFromElement = (el: HTMLElement | null): AttendanceStyleTarget | null => {
    if (!el) return null;
    const th = el.closest<HTMLTableCellElement>('thead th[data-att-col]');
    if (th && th.dataset.attCol) return { scope: 'header', colId: th.dataset.attCol };
    const td = el.closest<HTMLTableCellElement>('tbody td[data-att-col]');
    const tr = td?.closest<HTMLTableRowElement>('tr[data-att-row]');
    if (td?.dataset.attCol && tr?.dataset.attRow) {
      return { scope: 'cell', rowId: tr.dataset.attRow, colId: td.dataset.attCol };
    }
    return null;
  };

  // 多选拖拽 & 行号整行选择 & Cmd/Shift 多选 & 平板触控长按/点选多选
  const onTablePointerDown = (e: PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const target = e.target as HTMLElement | null;
    if (!target) return;
    // 正在编辑或拖动边框手柄时不介入多选
    if (target.closest('input, textarea, [data-att-resize-col], [data-att-resize-row], .att-row-del-btn')) return;

    const table = target.closest<HTMLTableElement>('table.attendance-excel-table');
    if (!table) return;

    const isTouchPointer = e.pointerType === 'touch' || e.pointerType === 'pen';
    const isTabletMode = document.body.classList.contains('sb-tablet-mode');

    // 0. 平板端触控多选模式：轻点行号/单元格/表头直接勾选或取消，不触发编辑
    if (touchSelectMode && (isTouchPointer || isTabletMode)) {
      const idxCellTouch = target.closest<HTMLTableCellElement>('tbody td.att-td-index');
      if (idxCellTouch) {
        const tr = idxCellTouch.closest<HTMLTableRowElement>('tr[data-att-row]');
        const rowId = tr?.dataset.attRow || '';
        if (!rowId) return;
        e.preventDefault();
        swallowClickUntil = Date.now() + 320;
        const colIds = getVisibleColIds(table);
        const allSelected = colIds.length > 0 && colIds.every(cId => selectedKeys.has(`c::${rowId}::${cId}`));
        for (const cId of colIds) {
          const k = `c::${rowId}::${cId}`;
          if (allSelected) selectedKeys.delete(k);
          else selectedKeys.add(k);
        }
        syncSelectionDom();
        return;
      }
      const touchCell = targetFromElement(target);
      if (touchCell) {
        e.preventDefault();
        swallowClickUntil = Date.now() + 320;
        const k = keyOfTarget(touchCell);
        if (selectedKeys.has(k)) selectedKeys.delete(k);
        else selectedKeys.add(k);
        syncSelectionDom();
        return;
      }
    }

    // 0b. 平板/触控非多选模式：长按 420ms 呼出样式与插删菜单（手指移动 >=10px 自动取消，绝不影响滑屏）
    if (isTouchPointer) {
      clearLongPress();
      longPressStart = { x: e.clientX, y: e.clientY };
      const pressedTarget = target;
      const onTouchMove = (ev: PointerEvent) => {
        if (Math.hypot(ev.clientX - longPressStart.x, ev.clientY - longPressStart.y) >= 10) {
          clearLongPress();
          cleanupTouchWatch();
        }
      };
      const cleanupTouchWatch = () => {
        clearLongPress();
        window.removeEventListener('pointermove', onTouchMove);
        window.removeEventListener('pointerup', cleanupTouchWatch);
        window.removeEventListener('pointercancel', cleanupTouchWatch);
      };
      window.addEventListener('pointermove', onTouchMove, { passive: true });
      window.addEventListener('pointerup', cleanupTouchWatch);
      window.addEventListener('pointercancel', cleanupTouchWatch);
      longPressTimer = window.setTimeout(() => {
        longPressTimer = null;
        cleanupTouchWatch();
        swallowClickUntil = Date.now() + 450;
        openContextMenuForTarget(pressedTarget, longPressStart.x, longPressStart.y);
      }, 420);
      return;
    }

    // 1. 左侧行号点击/拖动：整行选择与多行连选
    const idxCell = target.closest<HTMLTableCellElement>('tbody td.att-td-index');
    if (idxCell) {
      const tr = idxCell.closest<HTMLTableRowElement>('tr[data-att-row]');
      const rowId = tr?.dataset.attRow || '';
      if (!rowId) return;

      e.preventDefault();
      stopDragSelect();

      const colIds = getVisibleColIds(table);
      const isMod = e.metaKey || e.ctrlKey;
      const isShift = e.shiftKey;

      if (isShift && anchorTarget && anchorTarget.scope === 'cell') {
        selectRowRange(table, anchorTarget.rowId, rowId, false);
      } else if (isMod) {
        const allSelected = colIds.length > 0 && colIds.every(cId => selectedKeys.has(`c::${rowId}::${cId}`));
        for (const cId of colIds) {
          const k = `c::${rowId}::${cId}`;
          if (allSelected) selectedKeys.delete(k);
          else selectedKeys.add(k);
        }
        anchorTarget = colIds[0] ? { scope: 'cell', rowId, colId: colIds[0] } : null;
        syncSelectionDom();
      } else {
        selectRowRange(table, rowId, rowId, false);
        anchorTarget = colIds[0] ? { scope: 'cell', rowId, colId: colIds[0] } : null;
      }

      document.body.classList.add('is-att-selecting');
      const onMove = (ev: PointerEvent) => {
        const overEl = document.elementFromPoint(ev.clientX, ev.clientY) as HTMLElement | null;
        const overTr = overEl?.closest<HTMLTableRowElement>('tbody tr[data-att-row]');
        const overRowId = overTr?.dataset.attRow || '';
        if (overRowId) {
          selectRowRange(table, rowId, overRowId, isMod);
        }
      };
      const finish = () => {
        document.body.classList.remove('is-att-selecting');
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', finish);
        window.removeEventListener('pointercancel', finish);
        activeDragCleanup = null;
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', finish);
      window.addEventListener('pointercancel', finish);
      activeDragCleanup = finish;
      return;
    }

    // 2. 数据格 / 表头格：Cmd/Ctrl 点选、Shift 区间选、左键拖动矩形框选
    const startCell = targetFromElement(target);
    if (!startCell) return;

    const isMod = e.metaKey || e.ctrlKey;
    const isShift = e.shiftKey;
    if (isMod || isShift) {
      e.preventDefault();
      swallowClickUntil = Date.now() + 260;
      const k = keyOfTarget(startCell);
      if (isShift && anchorTarget) {
        selectRangeBetween(table, anchorTarget, startCell, false);
      } else {
        if (selectedKeys.has(k)) selectedKeys.delete(k);
        else selectedKeys.add(k);
        anchorTarget = startCell;
        syncSelectionDom();
      }
      return;
    }

    // 普通左键：移动超阈值或跨格后进入矩形框选，不干扰正常单击编辑/切换考勤
    stopDragSelect();
    const startX = e.clientX;
    const startY = e.clientY;
    let dragging = false;

    const onMove = (ev: PointerEvent) => {
      const dist = Math.hypot(ev.clientX - startX, ev.clientY - startY);
      const overEl = document.elementFromPoint(ev.clientX, ev.clientY) as HTMLElement | null;
      const overCell = targetFromElement(overEl);
      if (!dragging) {
        const crossed = overCell && keyOfTarget(overCell) !== keyOfTarget(startCell);
        if (!crossed && dist < 8) return;
        dragging = true;
        anchorTarget = startCell;
        document.body.classList.add('is-att-selecting');
      }
      if (overCell) {
        selectRangeBetween(table, startCell, overCell, false);
      }
    };

    const finish = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', finish);
      window.removeEventListener('pointercancel', finish);
      activeDragCleanup = null;
      if (dragging) {
        document.body.classList.remove('is-att-selecting');
        swallowClickUntil = Date.now() + 260;
      } else if (selectedKeys.size > 0) {
        // 普通单击时清空旧多选
        clearSelection();
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', finish);
    window.addEventListener('pointercancel', finish);
    activeDragCleanup = finish;
  };

  // 框选松手后吞掉紧随的一次 click，避免误触发编辑输入框或考勤状态切换
  const onCaptureClickSwallow = (e: MouseEvent) => {
    if (Date.now() <= swallowClickUntil) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  const focusHeaderInput = (colId: string) => {
    requestAnimationFrame(() => {
      const inp = rootEl.querySelector<HTMLInputElement>(`[data-att-header-input="${CSS.escape(colId)}"]`);
      inp?.focus();
      inp?.select();
    });
  };

  const focusCellInput = (cellKey: string) => {
    requestAnimationFrame(() => {
      const inp = rootEl.querySelector<HTMLInputElement>(`[data-att-cell-input="${CSS.escape(cellKey)}"]`);
      inp?.focus();
      inp?.select();
    });
  };

  const openMenuAt = (clientX: number, clientY: number, items: MenuItemDef[], targetKey: string | null) => {
    closeMenu();
    ctxTargetKey = targetKey;
    syncSelectionDom();

    const el = document.createElement('div');
    el.className = 'att-context-menu';
    el.setAttribute('role', 'menu');
    const skin = rootEl.dataset.skin || '';
    if (skin) el.dataset.skin = skin;

    for (const item of items) {
      if (item.type === 'divider') {
        const sep = document.createElement('div');
        sep.className = 'att-ctx-divider';
        el.appendChild(sep);
        continue;
      }
      if (item.type === 'badge') {
        const badge = document.createElement('div');
        badge.className = 'att-ctx-sel-badge';
        badge.textContent = item.label || '';
        el.appendChild(badge);
        continue;
      }
      if (item.type === 'align') {
        const row = document.createElement('div');
        row.className = 'att-ctx-align-row';
        const lbl = document.createElement('span');
        lbl.className = 'att-ctx-align-label';
        lbl.textContent = '对齐';
        const grp = document.createElement('div');
        grp.className = 'att-ctx-align-group';
        const defs: Array<{ key: AttendanceAlign; title: string }> = [
          { key: 'left', title: '左对齐' },
          { key: 'center', title: '居中对齐' },
          { key: 'right', title: '右对齐' },
        ];
        const btns: Array<{ key: AttendanceAlign; btn: HTMLButtonElement }> = [];
        for (const d of defs) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'att-ctx-align-btn';
          b.title = d.title;
          b.setAttribute('aria-label', d.title);
          setSafeHtml(b, alignIconSvg(d.key));
          b.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            item.onAlign?.(d.key);
            syncSelectionDom();
            refreshMenuState();
          });
          grp.appendChild(b);
          btns.push({ key: d.key, btn: b });
        }
        const sync = () => {
          const cur = item.getCurrentAlign?.() || 'center';
          for (const entry of btns) {
            const on = cur === entry.key;
            entry.btn.classList.toggle('is-active', on);
            entry.btn.setAttribute('aria-pressed', on ? 'true' : 'false');
          }
        };
        sync();
        menuSyncers.push(sync);
        row.appendChild(lbl);
        row.appendChild(grp);
        el.appendChild(row);
        continue;
      }
      if (item.type === 'format') {
        const row = document.createElement('div');
        row.className = 'att-ctx-align-row';
        const lbl = document.createElement('span');
        lbl.className = 'att-ctx-align-label';
        lbl.textContent = '格式';
        const grp = document.createElement('div');
        grp.className = 'att-ctx-align-group';
        const fmts: Array<{ key: 'bold' | 'italic' | 'strike'; text: string; title: string; cls: string }> = [
          { key: 'bold', text: 'B', title: '加粗', cls: 'is-fmt-bold' },
          { key: 'italic', text: 'I', title: '斜体', cls: 'is-fmt-italic' },
          { key: 'strike', text: 'S', title: '删除线', cls: 'is-fmt-strike' },
        ];
        const btns: Array<{ key: 'bold' | 'italic' | 'strike'; btn: HTMLButtonElement }> = [];
        for (const f of fmts) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = `att-ctx-fmt-btn ${f.cls}`;
          b.title = f.title;
          b.setAttribute('aria-label', f.title);
          b.textContent = f.text;
          b.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            item.onToggleFormat?.(f.key);
            syncSelectionDom();
            refreshMenuState();
          });
          grp.appendChild(b);
          btns.push({ key: f.key, btn: b });
        }
        const sync = () => {
          const cur = item.getCurrentStyle?.() || {};
          for (const entry of btns) {
            const on = Boolean(cur[entry.key]);
            entry.btn.classList.toggle('is-active', on);
            entry.btn.setAttribute('aria-pressed', on ? 'true' : 'false');
          }
        };
        sync();
        menuSyncers.push(sync);
        row.appendChild(lbl);
        row.appendChild(grp);
        el.appendChild(row);
        continue;
      }
      if (item.type === 'colors') {
        const row = document.createElement('div');
        row.className = 'att-ctx-color-row';
        const lbl = document.createElement('span');
        lbl.className = 'att-ctx-align-label';
        lbl.textContent = item.label || '';
        const grp = document.createElement('div');
        grp.className = 'att-ctx-swatch-group';
        const btns: Array<{ hex: string; btn: HTMLButtonElement }> = [];
        for (const sw of item.swatches || []) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'att-ctx-swatch';
          b.style.setProperty('--swatch-hex', sw.hex);
          b.title = sw.name;
          b.setAttribute('aria-label', `${item.label || ''}${sw.name}`);
          b.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            const curHex = (item.getActiveColor?.() || '').toUpperCase();
            item.onPickColor?.(curHex === sw.hex.toUpperCase() ? '' : sw.hex);
            syncSelectionDom();
            refreshMenuState();
          });
          grp.appendChild(b);
          btns.push({ hex: sw.hex.toUpperCase(), btn: b });
        }
        const clearBtn = document.createElement('button');
        clearBtn.type = 'button';
        clearBtn.className = 'att-ctx-swatch is-clear';
        clearBtn.title = item.clearTitle || '恢复默认';
        clearBtn.setAttribute('aria-label', item.clearTitle || '恢复默认');
        clearBtn.textContent = '×';
        clearBtn.addEventListener('click', (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          item.onPickColor?.('');
          syncSelectionDom();
          refreshMenuState();
        });
        grp.appendChild(clearBtn);
        const sync = () => {
          const curHex = (item.getActiveColor?.() || '').toUpperCase();
          for (const entry of btns) {
            entry.btn.classList.toggle('is-active', curHex === entry.hex);
          }
        };
        sync();
        menuSyncers.push(sync);
        row.appendChild(lbl);
        row.appendChild(grp);
        el.appendChild(row);
        continue;
      }
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `att-ctx-item${item.danger ? ' is-danger' : ''}`;
      btn.setAttribute('role', 'menuitem');
      const iconSpan = document.createElement('span');
      iconSpan.className = 'att-ctx-icon';
      iconSpan.textContent = item.icon || '';
      const labelSpan = document.createElement('span');
      labelSpan.className = 'att-ctx-label';
      labelSpan.textContent = item.label || '';
      btn.appendChild(iconSpan);
      btn.appendChild(labelSpan);
      btn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        closeMenu();
        item.onSelect?.();
      });
      el.appendChild(btn);
    }

    applyCssProps(el, { "visibility": 'hidden' });
    el.style.left = `${clientX}px`;
    el.style.top = `${clientY}px`;
    document.body.appendChild(el);
    menuEl = el;

    // 边界防溢出定位
    const rect = el.getBoundingClientRect();
    const pad = 8;
    let left = clientX;
    let top = clientY;
    if (left + rect.width > window.innerWidth - pad) {
      left = Math.max(pad, window.innerWidth - rect.width - pad);
    }
    if (top + rect.height > window.innerHeight - pad) {
      top = Math.max(pad, window.innerHeight - rect.height - pad);
    }
    el.style.left = `${Math.round(left)}px`;
    el.style.top = `${Math.round(top)}px`;
    applyCssProps(el, { "visibility": 'visible' });
  };

  const openContextMenuForTarget = (target: HTMLElement, clientX: number, clientY: number): boolean => {
    if (target.closest('input, textarea')) return false;

    const table = target.closest<HTMLTableElement>('table.attendance-excel-table');
    if (!table) return false;

    const th = target.closest<HTMLTableCellElement>('thead th[data-att-col]');
    const tr = target.closest<HTMLTableRowElement>('tbody tr[data-att-row]');
    if (!th && !tr) return false;

    const sheet = getSheet();
    const items: MenuItemDef[] = [];

    const doInsertRow = (rowId: string, pos: 'above' | 'below') => {
      const s = getSheet();
      const newId = insertAttendanceRowAt(s, rowId, pos, uid);
      if (!newId) return;
      clearSelection();
      const firstTextCol = s.columns.find(c => c.kind === 'text');
      s.editingCellKey = firstTextCol ? `${newId}::${firstTextCol.id}` : null;
      s.editingHeaderId = null;
      s.editingTitle = false;
      save();
      drawKeep();
      if (s.editingCellKey) focusCellInput(s.editingCellKey);
    };

    const doInsertCol = (colId: string, pos: 'left' | 'right', kind: AttendanceColKind) => {
      const s = getSheet();
      const newColId = insertAttendanceColAt(s, colId, pos, kind, uid);
      if (!newColId) return;
      clearSelection();
      s.editingHeaderId = newColId;
      s.editingCellKey = null;
      s.editingTitle = false;
      save();
      drawKeep();
      focusHeaderInput(newColId);
    };

    const doDeleteCol = (colId: string) => {
      const s = getSheet();
      if (s.columns.length <= 1) {
        toast('至少保留一列');
        return;
      }
      clearSelection();
      s.columns = s.columns.filter(c => c.id !== colId);
      s.rows.forEach(r => { if (r.cells) delete r.cells[colId]; });
      if (s.colWidths) delete s.colWidths[colId];
      if (s.colAligns) delete s.colAligns[colId];
      if (s.headerStyles) delete s.headerStyles[colId];
      if (s.cellStyles) {
        const suffix = `::${colId}`;
        for (const k of Object.keys(s.cellStyles)) { if (k.endsWith(suffix)) delete s.cellStyles[k]; }
      }
      save();
      drawKeep();
      toast('已删除该列');
    };

    const doDeleteRow = (rowId: string) => {
      const s = getSheet();
      clearSelection();
      s.rows = s.rows.filter(r => r.id !== rowId);
      if (s.rowHeights) delete s.rowHeights[rowId];
      if (s.cellStyles) {
        const prefix = `${rowId}::`;
        for (const k of Object.keys(s.cellStyles)) { if (k.startsWith(prefix)) delete s.cellStyles[k]; }
      }
      save();
      drawKeep();
      toast('已删除该行');
    };

    // 确定本次右键对应的样式/对齐目标集合（若右键落在已选多选区内，则批量作用全部选中格！）
    const clickedCell = targetFromElement(target);
    const clickedKey = clickedCell ? keyOfTarget(clickedCell) : null;
    const isRowIdxRightClick = Boolean(target.closest('tbody td.att-td-index'));
    const clickedRowId = tr?.dataset.attRow || '';

    let batchTargets: AttendanceStyleTarget[] = [];
    if (isRowIdxRightClick && clickedRowId) {
      // 在行号上右键：若该行已在多选区内，沿用整个多选区；否则选中该整行
      const colIds = getVisibleColIds(table);
      const rowInSel = colIds.some(cId => selectedKeys.has(`c::${clickedRowId}::${cId}`));
      if (!rowInSel) {
        selectRowRange(table, clickedRowId, clickedRowId, false);
      }
      batchTargets = Array.from(selectedKeys).map(parseSelectionKey).filter((x): x is AttendanceStyleTarget => Boolean(x));
    } else if (clickedKey && selectedKeys.size > 0 && selectedKeys.has(clickedKey)) {
      batchTargets = Array.from(selectedKeys).map(parseSelectionKey).filter((x): x is AttendanceStyleTarget => Boolean(x));
    } else {
      if (selectedKeys.size > 0) clearSelection();
      if (clickedCell) batchTargets = [clickedCell];
    }

    const batchColIds = Array.from(new Set(batchTargets.map(t => t.colId)));
    const primaryTarget = clickedCell || batchTargets[0] || null;

    const readPrimaryStyle = (): AttendanceCellStyle => {
      const s = getSheet();
      if (!primaryTarget) return {};
      return primaryTarget.scope === 'header'
        ? (s.headerStyles?.[primaryTarget.colId] || {})
        : (s.cellStyles?.[`${primaryTarget.rowId}::${primaryTarget.colId}`] || {});
    };

    const readPrimaryAlign = (): AttendanceAlign => {
      const s = getSheet();
      const cid = primaryTarget?.colId || batchColIds[0] || '';
      return (cid && s.colAligns?.[cid]) || 'center';
    };

    const pushBatchStyleAndAlignRows = () => {
      if (batchTargets.length === 0) return;
      if (batchTargets.length > 1) {
        items.push({ type: 'badge', label: `已选中 ${batchTargets.length} 个单元格 · 批量设置` });
      }
      items.push(
        {
          type: 'align',
          getCurrentAlign: readPrimaryAlign,
          onAlign: (a) => {
            const s = getSheet();
            for (const cid of batchColIds) setAttendanceColAlign(s, cid, a);
            save();
            drawKeep();
          },
        },
        {
          type: 'format',
          getCurrentStyle: readPrimaryStyle,
          onToggleFormat: (fmt) => {
            const s = getSheet();
            const nextVal = !readPrimaryStyle()[fmt];
            applyStyleToTargets(s, batchTargets, { [fmt]: nextVal });
            save();
            drawKeep();
          },
        },
        {
          type: 'colors',
          label: '字色',
          swatches: ATT_TEXT_SWATCHES,
          getActiveColor: () => readPrimaryStyle().color || '',
          clearTitle: '恢复默认字色',
          onPickColor: (hex) => {
            const s = getSheet();
            applyStyleToTargets(s, batchTargets, { color: hex });
            save();
            drawKeep();
          },
        },
        {
          type: 'colors',
          label: '底色',
          swatches: ATT_BG_SWATCHES,
          getActiveColor: () => readPrimaryStyle().bg || '',
          clearTitle: '清除底色',
          onPickColor: (hex) => {
            const s = getSheet();
            applyStyleToTargets(s, batchTargets, { bg: hex });
            save();
            drawKeep();
          },
        }
      );
    };

    if (th) {
      const colId = th.dataset.attCol || '';
      if (!colId) return;
      pushBatchStyleAndAlignRows();
      items.push(
        { type: 'divider' },
        { icon: '←', label: '在左侧插入文本列', onSelect: () => doInsertCol(colId, 'left', 'text') },
        { icon: '→', label: '在右侧插入文本列', onSelect: () => doInsertCol(colId, 'right', 'text') },
        { icon: '←', label: '在左侧插入日期列', onSelect: () => doInsertCol(colId, 'left', 'status') },
        { icon: '→', label: '在右侧插入日期列', onSelect: () => doInsertCol(colId, 'right', 'status') },
        { type: 'divider' },
        {
          icon: sheet.freezeHeader ? '✓' : '📌',
          label: sheet.freezeHeader ? '取消冻结表头' : '冻结表头',
          onSelect: () => {
            const s = getSheet();
            s.freezeHeader = !s.freezeHeader;
            save();
            drawKeep();
            if (s.freezeHeader) {
              requestAnimationFrame(() => {
                rootEl.querySelector<HTMLElement>('.attendance-sheet-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              });
            }
            toast(s.freezeHeader ? '已冻结表头（表格全屏滚动，表头始终吸顶）📌' : '已取消冻结表头');
          },
        },
        {
          icon: sheet.wrapHeader !== false ? '✓' : '↵',
          label: sheet.wrapHeader !== false ? '关闭表头自动换行' : '开启表头自动换行',
          onSelect: () => {
            const s = getSheet();
            s.wrapHeader = s.wrapHeader === false;
            save();
            drawKeep();
            toast(s.wrapHeader !== false ? '已开启表头换行（编辑时 Shift+Enter 可手动换行）' : '已切换为表头单行显示');
          },
        },
        {
          icon: '↔',
          label: '自适应此列宽度',
          onSelect: () => {
            const s = getSheet();
            const col = s.columns.find(c => c.id === colId);
            if (!col) return;
            const fontFamily = window.getComputedStyle(table).fontFamily || 'sans-serif';
            const fittedW = computeAutoFitColumnWidth(col, s, fontFamily);
            if (!s.colWidths) s.colWidths = {};
            s.colWidths[colId] = fittedW;
            save();
            drawKeep();
          },
        }
      );
      if (sheet.columns.length > 1) {
        items.push(
          { type: 'divider' },
          { icon: '×', label: '删除此列', danger: true, onSelect: () => doDeleteCol(colId) }
        );
      }
      openMenuAt(clientX, clientY, items, clickedKey);
      return true;
    }

    if (tr) {
      const rowId = tr.dataset.attRow || '';
      if (!rowId) return false;
      const td = target.closest<HTMLTableCellElement>('td');
      const colId = td?.dataset.attCol || '';

      if (batchTargets.length > 0) {
        pushBatchStyleAndAlignRows();
        items.push({ type: 'divider' });
      }

      items.push(
        { icon: '↑', label: '在上方插入一行', onSelect: () => doInsertRow(rowId, 'above') },
        { icon: '↓', label: '在下方插入一行', onSelect: () => doInsertRow(rowId, 'below') }
      );

      if (colId) {
        items.push(
          { type: 'divider' },
          { icon: '←', label: '在左侧插入文本列', onSelect: () => doInsertCol(colId, 'left', 'text') },
          { icon: '→', label: '在右侧插入文本列', onSelect: () => doInsertCol(colId, 'right', 'text') },
          { icon: '←', label: '在左侧插入日期列', onSelect: () => doInsertCol(colId, 'left', 'status') },
          { icon: '→', label: '在右侧插入日期列', onSelect: () => doInsertCol(colId, 'right', 'status') }
        );
      }

      items.push(
        { type: 'divider' },
        { icon: '×', label: '删除此行', danger: true, onSelect: () => doDeleteRow(rowId) }
      );
      if (colId && sheet.columns.length > 1) {
        items.push(
          { icon: '×', label: '删除此列', danger: true, onSelect: () => doDeleteCol(colId) }
        );
      }

      openMenuAt(clientX, clientY, items, clickedKey);
      return true;
    }
    return false;
  };

  const onContextMenu = (e: MouseEvent) => {
    const target = e.target as HTMLElement | null;
    if (!target) return;
    if (openContextMenuForTarget(target, e.clientX, e.clientY)) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  // 平板专属按钮：开启/退出「多选样式」与点击「设置样式」呼出批量调色菜单
  const onTouchToolbarClick = (e: MouseEvent) => {
    const target = e.target as HTMLElement | null;
    if (!target) return;
    const toggleBtn = target.closest<HTMLElement>('[data-att-touch-select-toggle]');
    if (toggleBtn) {
      e.preventDefault();
      e.stopPropagation();
      touchSelectMode = !touchSelectMode;
      if (!touchSelectMode) {
        closeMenu();
        clearSelection();
      } else {
        syncTouchToolbarDom();
        toast('已进入多选模式：轻点单元格或行号勾选，选完点「设置样式」');
      }
      return;
    }
    const openStyleBtn = target.closest<HTMLElement>('[data-att-touch-open-style]');
    if (openStyleBtn) {
      e.preventDefault();
      e.stopPropagation();
      if (selectedKeys.size === 0) {
        toast('请先轻点至少一个单元格');
        return;
      }
      const table = rootEl.querySelector<HTMLTableElement>('table.attendance-excel-table');
      const firstKey = Array.from(selectedKeys)[0];
      const parsed = firstKey ? parseSelectionKey(firstKey) : null;
      if (!table || !parsed) return;
      const anchorEl = parsed.scope === 'header'
        ? table.querySelector<HTMLElement>(`thead th[data-att-col="${CSS.escape(parsed.colId)}"]`)
        : table.querySelector<HTMLElement>(
            `tbody tr[data-att-row="${CSS.escape(parsed.rowId)}"] td[data-att-col="${CSS.escape(parsed.colId)}"]`
          );
      if (!anchorEl) return;
      const btnRect = openStyleBtn.getBoundingClientRect();
      openContextMenuForTarget(anchorEl, btnRect.left, btnRect.bottom + 6);
    }
  };

  // 双击表头文字/空白区域也支持进入改名（不干扰右边缘 .att-col-resizer 双击自适应列宽）
  const onHeaderDblClick = (e: MouseEvent) => {
    const target = e.target as HTMLElement | null;
    if (!target) return;
    if (target.closest('[data-att-resize-col], [data-att-del-col], input')) return;
    const th = target.closest<HTMLTableCellElement>('thead th[data-att-col]');
    const colId = th?.dataset.attCol || '';
    if (!colId) return;
    e.preventDefault();
    e.stopPropagation();
    const s = getSheet();
    s.editingHeaderId = colId;
    s.editingCellKey = null;
    s.editingTitle = false;
    drawKeep();
    focusHeaderInput(colId);
  };

  const onGlobalOutsideDismiss = (e: Event) => {
    const target = e.target as HTMLElement | null;
    if (menuEl) {
      if (target && menuEl.contains(target)) return;
      closeMenu();
    }
    if (selectedKeys.size > 0 && e.type === 'pointerdown' && !touchSelectMode) {
      if (target && (target.closest('table.attendance-excel-table') || (menuEl && menuEl.contains(target)))) return;
      clearSelection();
    }
  };

  const onDocContextMenu = (e: MouseEvent) => {
    if (!menuEl) return;
    const target = e.target as HTMLElement | null;
    if (target && (menuEl.contains(target) || target.closest('table.attendance-excel-table'))) return;
    closeMenu();
  };

  const onGlobalKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      if (menuEl) closeMenu();
      else if (selectedKeys.size > 0) clearSelection();
    }
  };

  const onGlobalScrollOrResize = () => {
    if (menuEl) closeMenu();
  };

  rootEl.addEventListener('pointerdown', onTablePointerDown);
  rootEl.addEventListener('click', onCaptureClickSwallow, true);
  rootEl.addEventListener('click', onTouchToolbarClick);
  rootEl.addEventListener('contextmenu', onContextMenu);
  rootEl.addEventListener('dblclick', onHeaderDblClick);
  document.addEventListener('pointerdown', onGlobalOutsideDismiss, true);
  document.addEventListener('mousedown', onGlobalOutsideDismiss, true);
  document.addEventListener('click', onGlobalOutsideDismiss, true);
  document.addEventListener('contextmenu', onDocContextMenu, true);
  window.addEventListener('blur', onGlobalScrollOrResize);
  window.addEventListener('keydown', onGlobalKeyDown, true);
  window.addEventListener('resize', onGlobalScrollOrResize);
  window.addEventListener('scroll', onGlobalScrollOrResize, true);

  return () => {
    clearLongPress();
    stopDragSelect();
    closeMenu();
    selectedKeys.clear();
    rootEl.removeEventListener('pointerdown', onTablePointerDown);
    rootEl.removeEventListener('click', onCaptureClickSwallow, true);
    rootEl.removeEventListener('click', onTouchToolbarClick);
    rootEl.removeEventListener('contextmenu', onContextMenu);
    rootEl.removeEventListener('dblclick', onHeaderDblClick);
    document.removeEventListener('pointerdown', onGlobalOutsideDismiss, true);
    document.removeEventListener('mousedown', onGlobalOutsideDismiss, true);
    document.removeEventListener('click', onGlobalOutsideDismiss, true);
    document.removeEventListener('contextmenu', onDocContextMenu, true);
    window.removeEventListener('blur', onGlobalScrollOrResize);
    window.removeEventListener('keydown', onGlobalKeyDown, true);
    window.removeEventListener('resize', onGlobalScrollOrResize);
    window.removeEventListener('scroll', onGlobalScrollOrResize, true);
  };
}
