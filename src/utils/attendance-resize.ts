/**
 * 日月同辉 (SunMoonGlow) - 出勤统计表类 Excel 列宽/行高拖拽与双击自适应模块
 *
 * 交互规范：
 * - 表头右边缘手柄：拖动实时调整列宽（64~560px）；双击自适应内容宽度（72~480px）
 * - 序号列下边缘手柄：拖动实时调整行高（34~280px）；双击自适应内容高度
 * - 所有事件均为具名监听并在返回 cleanup 中完整清理，杜绝内存泄漏
 */

import { applyCssProps } from "./safe-dom";
import type { AttendanceColumn, AttendanceSheetState } from '../views/attendance-view';

export const ATT_COL_MIN_WIDTH = 56;
export const ATT_COL_MAX_WIDTH = 560;
export const ATT_COL_AUTOFIT_MIN = 60;
export const ATT_COL_AUTOFIT_MAX = 480;
export const ATT_ROW_MIN_HEIGHT = 34;
export const ATT_ROW_MAX_HEIGHT = 280;

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function measureTextWidthPx(text: string, font: string): number {
  const s = String(text || '');
  if (!s) return 0;
  try {
    const canvas = (measureTextWidthPx as any)._canvas || ((measureTextWidthPx as any)._canvas = document.createElement('canvas'));
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.font = font;
      return ctx.measureText(s).width;
    }
  } catch {
    // 非浏览器环境回退估算
  }
  let width = 0;
  for (const ch of s) {
    width += ch.charCodeAt(0) > 255 ? 13 : 7.5;
  }
  return width;
}

/** 计算单列允许缩窄的安全最小宽度（日期列保证表头完整不截断；平板端文本列保底容纳 3 个中文字不换行） */
export function computeMinColumnWidth(
  col: AttendanceColumn | undefined,
  fontFamily = 'sans-serif',
  isTablet = typeof document !== 'undefined' && document.body?.classList?.contains('sb-tablet-mode')
): number {
  if (!col) return ATT_COL_MIN_WIDTH;
  if (col.kind === 'status') {
    const pad = isTablet ? 14 : 28;
    const fontSize = isTablet ? 12 : 13;
    const longestLineW = Math.max(
      ...String(col.label || '').split(/\r?\n/).map(line => measureTextWidthPx(line.trim(), `700 ${fontSize}px ${fontFamily}`))
    );
    const headerW = Math.ceil(longestLineW + pad);
    const floor = isTablet ? 58 : 66;
    return clamp(Math.max(floor, headerW), floor, ATT_COL_MAX_WIDTH);
  }
  if (isTablet) {
    // 平板端：紧凑内边距下保证至少完整容纳 3 个中文字不换行，超过 3 字再自然折行
    const threeCjkW = Math.ceil(measureTextWidthPx('中文字', `400 12.5px ${fontFamily}`) + 18);
    return Math.max(56, threeCjkW);
  }
  return ATT_COL_MIN_WIDTH;
}

/** 计算单列自适应内容所需的最佳像素宽度（纯计算，便于单测验证） */
export function computeAutoFitColumnWidth(
  col: AttendanceColumn,
  sheet: AttendanceSheetState,
  fontFamily = 'sans-serif'
): number {
  const headerFont = `700 13px ${fontFamily}`;
  const cellFont = `400 13px ${fontFamily}`;
  // 表头最长单行文字 + 左右内边距（支持手动换行后的紧凑自适应）
  const longestHeaderLineW = Math.max(
    ...String(col.label || '').split(/\r?\n/).map(line => measureTextWidthPx(line.trim(), headerFont))
  );
  let maxW = longestHeaderLineW + 28;

  if (col.kind === 'status') {
    maxW = Math.max(maxW, 80);
    for (const row of sheet.rows) {
      const val = String(row.cells?.[col.id] || '').trim();
      if (val && val.length > 2) {
        maxW = Math.max(maxW, measureTextWidthPx(val, `700 12.5px ${fontFamily}`) + 36);
      }
    }
    return clamp(Math.ceil(maxW), computeMinColumnWidth(col, fontFamily), ATT_COL_AUTOFIT_MAX);
  }

  let hasAnyText = false;
  for (const row of sheet.rows) {
    const raw = String(row.cells?.[col.id] || '');
    if (!raw.trim()) continue;
    hasAnyText = true;
    for (const line of raw.split(/\r?\n/)) {
      const w = measureTextWidthPx(line.trim(), cellFont) + 30;
      if (w > maxW) maxW = w;
    }
  }
  if (!hasAnyText) {
    maxW = Math.max(maxW, measureTextWidthPx('点击输入…', cellFont) + 28);
  }

  const minFloor = Math.max(ATT_COL_AUTOFIT_MIN, computeMinColumnWidth(col, fontFamily));
  return clamp(Math.ceil(maxW), minFloor, ATT_COL_AUTOFIT_MAX);
}

function applyColumnWidthDom(table: HTMLTableElement, colId: string, widthPx: number): void {
  const escaped = CSS.escape(colId);
  const colEl = table.querySelector<HTMLTableColElement>(`col[data-att-colgroup-col="${escaped}"]`);
  if (colEl) {
    colEl.style.width = `${widthPx}px`;
  }
  const cells = table.querySelectorAll<HTMLElement>(`th[data-att-col="${escaped}"], td[data-att-col="${escaped}"]`);
  cells.forEach((cell) => {
    cell.style.width = `${widthPx}px`;
    cell.style.minWidth = `${widthPx}px`;
    cell.style.maxWidth = `${widthPx}px`;
  });
}

/** 挂载出勤表列宽/行高拖拽与双击自适应事件，返回 cleanup 清理函数 */
export function installAttendanceResizeHandlers(
  rootEl: HTMLElement,
  getSheet: () => AttendanceSheetState,
  onPersist: () => void
): () => void {
  let activeCleanup: (() => void) | null = null;

  const stopActiveDrag = () => {
    if (activeCleanup) {
      activeCleanup();
      activeCleanup = null;
    }
  };

  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement | null;
    if (!target) return;

    const colHandle = target.closest<HTMLElement>('[data-att-resize-col]');
    if (colHandle) {
      const colId = colHandle.dataset.attResizeCol || '';
      const th = colHandle.closest<HTMLTableCellElement>('th[data-att-col]');
      const table = colHandle.closest<HTMLTableElement>('table.attendance-excel-table');
      if (!colId || !th || !table) return;

      e.preventDefault();
      e.stopPropagation();
      stopActiveDrag();

      const startX = e.clientX;
      const startW = Math.round(th.getBoundingClientRect().width);
      const sheet = getSheet();
      const targetCol = sheet.columns.find(c => c.id === colId);
      const fontFamily = window.getComputedStyle(table).fontFamily || 'sans-serif';
      const minW = computeMinColumnWidth(targetCol, fontFamily);
      let latestW = startW;
      let moved = false;

      colHandle.classList.add('is-dragging');
      document.body.classList.add('is-att-col-resizing');

      const onMove = (ev: PointerEvent) => {
        const dx = ev.clientX - startX;
        if (Math.abs(dx) >= 2) moved = true;
        latestW = clamp(Math.round(startW + dx), minW, ATT_COL_MAX_WIDTH);
        applyColumnWidthDom(table, colId, latestW);
      };

      const finish = () => {
        colHandle.classList.remove('is-dragging');
        document.body.classList.remove('is-att-col-resizing');
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', finish);
        window.removeEventListener('pointercancel', finish);
        activeCleanup = null;
        if (moved) {
          const sheet = getSheet();
          if (!sheet.colWidths) sheet.colWidths = {};
          sheet.colWidths[colId] = latestW;
          onPersist();
        }
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', finish);
      window.addEventListener('pointercancel', finish);
      activeCleanup = finish;
      return;
    }

    const rowHandle = target.closest<HTMLElement>('[data-att-resize-row]');
    if (rowHandle) {
      const rowId = rowHandle.dataset.attResizeRow || '';
      const tr = rowHandle.closest<HTMLTableRowElement>('tr[data-att-row]');
      if (!rowId || !tr) return;

      e.preventDefault();
      e.stopPropagation();
      stopActiveDrag();

      const startY = e.clientY;
      const startH = Math.round(tr.getBoundingClientRect().height);
      let latestH = startH;
      let moved = false;

      rowHandle.classList.add('is-dragging');
      document.body.classList.add('is-att-row-resizing');

      const onMove = (ev: PointerEvent) => {
        const dy = ev.clientY - startY;
        if (Math.abs(dy) >= 2) moved = true;
        latestH = clamp(Math.round(startH + dy), ATT_ROW_MIN_HEIGHT, ATT_ROW_MAX_HEIGHT);
        tr.style.height = `${latestH}px`;
      };

      const finish = () => {
        rowHandle.classList.remove('is-dragging');
        document.body.classList.remove('is-att-row-resizing');
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', finish);
        window.removeEventListener('pointercancel', finish);
        activeCleanup = null;
        if (moved) {
          const sheet = getSheet();
          if (!sheet.rowHeights) sheet.rowHeights = {};
          sheet.rowHeights[rowId] = latestH;
          onPersist();
        }
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', finish);
      window.addEventListener('pointercancel', finish);
      activeCleanup = finish;
    }
  };

  const onDblClick = (e: MouseEvent) => {
    const target = e.target as HTMLElement | null;
    if (!target) return;

    const colHandle = target.closest<HTMLElement>('[data-att-resize-col]');
    if (colHandle) {
      const colId = colHandle.dataset.attResizeCol || '';
      const table = colHandle.closest<HTMLTableElement>('table.attendance-excel-table');
      if (!colId || !table) return;

      e.preventDefault();
      e.stopPropagation();

      const sheet = getSheet();
      const col = sheet.columns.find(c => c.id === colId);
      if (!col) return;

      const fontFamily = window.getComputedStyle(table).fontFamily || 'sans-serif';
      const fittedW = computeAutoFitColumnWidth(col, sheet, fontFamily);
      applyColumnWidthDom(table, colId, fittedW);
      if (!sheet.colWidths) sheet.colWidths = {};
      sheet.colWidths[colId] = fittedW;
      onPersist();
      return;
    }

    const rowHandle = target.closest<HTMLElement>('[data-att-resize-row]');
    if (rowHandle) {
      const rowId = rowHandle.dataset.attResizeRow || '';
      const tr = rowHandle.closest<HTMLTableRowElement>('tr[data-att-row]');
      if (!rowId || !tr) return;

      e.preventDefault();
      e.stopPropagation();

      const sheet = getSheet();
      // 清除固定行高，恢复浏览器按单元格内容自动撑开/收缩的自然高度
      applyCssProps(tr, { "height": '' });
      if (sheet.rowHeights && Object.prototype.hasOwnProperty.call(sheet.rowHeights, rowId)) {
        delete sheet.rowHeights[rowId];
      }
      onPersist();
    }
  };

  rootEl.addEventListener('pointerdown', onPointerDown);
  rootEl.addEventListener('dblclick', onDblClick);

  return () => {
    stopActiveDrag();
    rootEl.removeEventListener('pointerdown', onPointerDown);
    rootEl.removeEventListener('dblclick', onDblClick);
  };
}
