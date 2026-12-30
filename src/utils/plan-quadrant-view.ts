/**
 * 日月同辉 (SunMoonGlow) - 计划管理「四象限」视图模块
 *
 * 严格调用已封版 UI 组件（UI_COMPONENTS.md）：
 *   - glowButton / .gradient-glow-btn
 *   - .glow-card (data-variant="section" / "item", data-hover="none")
 *   - glowTag / .glow-tag
 *   - .glow-input + .glow-input-wrap
 *   - .glow-checkbox
 *   - .glow-modal + .glow-modal-backdrop (body div 门户，非 <dialog>)
 *   - renderGlowSegment (.glow-segment)
 */

import { setCssTextSafe, setSafeHtml } from "./safe-dom";
import { esc, glowButton, renderGlowSegment } from '../ui-components';

export type QuadrantKey = 'q1' | 'q2' | 'q3' | 'q4';

export interface QuadrantItem {
  id: string;
  title: string;
  quadrant: QuadrantKey;
  done: boolean;
  note?: string;
  linkedTaskId?: string;
  createdAt?: number;
  updatedAt?: number;
}

export interface QuadrantMeta {
  key: QuadrantKey;
  code: string;
  title: string;
  subtitle: string;
  tone: 'coral' | 'warm' | 'gold' | 'info';
}

export const QUADRANT_META: QuadrantMeta[] = [
  { key: 'q1', code: 'Q1', title: '重要且紧急', subtitle: '立即去做', tone: 'coral' },
  { key: 'q2', code: 'Q2', title: '重要不紧急', subtitle: '重点规划', tone: 'warm' },
  { key: 'q3', code: 'Q3', title: '紧急不重要', subtitle: '委托速办', tone: 'gold' },
  { key: 'q4', code: 'Q4', title: '不重要不紧急', subtitle: '酌情删减', tone: 'info' },
];

export function isValidQuadrantKey(val: any): val is QuadrantKey {
  return val === 'q1' || val === 'q2' || val === 'q3' || val === 'q4';
}

export function getQuadrantMeta(key: QuadrantKey): QuadrantMeta {
  return QUADRANT_META.find((q) => q.key === key) || QUADRANT_META[0];
}

export interface PlanQuadrantViewParams {
  items: QuadrantItem[];
  liveTaskIds: Set<string>;
  filter: 'all' | 'active' | 'done';
  inlineAddQuadrant: QuadrantKey | null;
  editingId: string | null;
  renderTitle?: (title: string) => string;
  glowTag: (o: {
    label: string;
    variant?: 'neutral' | 'warm' | 'gold' | 'coral' | 'success' | 'danger' | 'info';
    size?: 'sm' | 'md';
    extraClass?: string;
    dataAttrs?: Record<string, string>;
  }) => string;
}

const GRIP_SVG = `<svg viewBox="0 0 12 16" width="10" height="14" fill="currentColor" aria-hidden="true"><circle cx="3.5" cy="3.5" r="1.2"/><circle cx="8.5" cy="3.5" r="1.2"/><circle cx="3.5" cy="8" r="1.2"/><circle cx="8.5" cy="8" r="1.2"/><circle cx="3.5" cy="12.5" r="1.2"/><circle cx="8.5" cy="12.5" r="1.2"/></svg>`;
const PLUS_SVG = `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M8 3.2v9.6M3.2 8h9.6"/></svg>`;
const CLOSE_SVG = `<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>`;
const IMPORT_SVG = `<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2.5v7.5"/><path d="M5.2 7.2 8 10l2.8-2.8"/><path d="M2.8 11.2v1.3a1 1 0 0 0 1 1h8.4a1 1 0 0 0 1-1v-1.3"/></svg>`;
const PUSH_TASK_SVG = `<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 3h3.5v3.5"/><path d="M13 3 7.5 8.5"/><path d="M12 9v3a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h3"/></svg>`;
const COPY_SVG = `<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5.5" y="5.5" width="7.5" height="7.5" rx="1.5"/><path d="M10.5 5.5V4a1.5 1.5 0 0 0-1.5-1.5H4A1.5 1.5 0 0 0 2.5 4v5A1.5 1.5 0 0 0 4 10.5h1.5"/></svg>`;
const EDIT_SVG = `<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11.4 2.4a1.6 1.6 0 0 1 2.2 2.2L6.1 12.1l-3 .8.8-3 7.5-7.5Z"/></svg>`;
const TRASH_SVG = `<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.8 4.4h10.4M6 4.4V3.1a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v1.3M4.4 4.4l.6 8.2a1.2 1.2 0 0 0 1.2 1.1h3.6a1.2 1.2 0 0 0 1.2-1.1l.6-8.2"/></svg>`;

export function renderPlanQuadrantTabView(params: PlanQuadrantViewParams): string {
  const { items, liveTaskIds, filter, inlineAddQuadrant, editingId, renderTitle, glowTag } = params;
  const list = Array.isArray(items) ? items : [];
  const totalAll = list.length;
  const activeAll = list.filter((it) => !it.done).length;
  const doneAll = totalAll - activeAll;

  const visibleItems = list.filter((it) => {
    if (filter === 'active') return !it.done;
    if (filter === 'done') return !!it.done;
    return true;
  });

  const filterSegmentHtml = renderGlowSegment({
    items: [
      { id: 'all', label: '全部', count: totalAll },
      { id: 'active', label: '进行中', count: activeAll },
      { id: 'done', label: '已完成', count: doneAll },
    ],
    activeId: filter,
    dataAttr: 'data-quadrant-filter',
    size: 'sm',
    extraClass: 'quadrant-status-segment',
    ariaLabel: '四象限状态筛选',
  });

  const boxesHtml = QUADRANT_META.map((q) => {
    const qAll = list.filter((it) => (isValidQuadrantKey(it.quadrant) ? it.quadrant : 'q1') === q.key);
    const qActive = qAll.filter((it) => !it.done).length;
    const qVisible = visibleItems.filter((it) => (isValidQuadrantKey(it.quadrant) ? it.quadrant : 'q1') === q.key);
    const showInlineAdd = inlineAddQuadrant === q.key;

    const cardsHtml = qVisible.map((item) => {
      const isEditing = editingId === item.id;
      const isLinked = !!item.linkedTaskId && liveTaskIds.has(String(item.linkedTaskId));
      if (isEditing) {
        return `
          <article class="glow-card quadrant-card is-editing" data-variant="item" data-hover="none" data-quadrant-card="${esc(item.id)}" data-quadrant-key="${q.key}" data-no-drag="1">
            <form class="quadrant-edit-form" data-form="quadrant-edit" data-quadrant-id="${esc(item.id)}">
              <input name="title" class="glow-input quadrant-edit-title" data-size="sm" value="${esc(item.title)}" placeholder="事项标题" maxlength="140" required autofocus />
              <input name="note" class="glow-input quadrant-edit-note" data-size="sm" value="${esc(item.note || '')}" placeholder="补充备注（选填）" maxlength="200" />
              <div class="quadrant-edit-actions">
                ${glowButton({ variant: 'secondary', size: 'sm', particle: 'off', label: '取消', dataAttrs: { 'quadrant-cancel-edit': '' } })}
                ${glowButton({ variant: 'primary', size: 'sm', type: 'submit', label: '保存' })}
              </div>
            </form>
          </article>
        `;
      }

      return `
        <article class="glow-card quadrant-card ${item.done ? 'is-done' : ''}" data-variant="item" data-hover="none" data-quadrant-card="${esc(item.id)}" data-quadrant-key="${q.key}">
          <span class="quadrant-drag-grip" title="按住拖拽排序或跨象限移动" aria-hidden="true">${GRIP_SVG}</span>
          <input type="checkbox" class="glow-checkbox quadrant-card-check" data-size="sm" data-quadrant-toggle="${esc(item.id)}" ${item.done ? 'checked' : ''} aria-label="切换完成状态" />
          <div class="quadrant-card-main" data-quadrant-dbl-edit="${esc(item.id)}" title="双击编辑 · 拖拽可自由移动位置">
            <div class="quadrant-card-title-row">
              <span class="quadrant-card-title">${renderTitle ? renderTitle(item.title) : esc(item.title)}</span>
              ${isLinked ? glowTag({ variant: 'info', size: 'sm', extraClass: 'quadrant-linked-tag', label: '已联待办' }) : ''}
            </div>
            ${item.note ? `<div class="quadrant-card-note">${esc(item.note)}</div>` : ''}
          </div>
          <div class="quadrant-card-actions" data-no-drag="1">
            ${!isLinked ? glowButton({
              variant: 'ghost',
              size: 'sm',
              particle: 'off',
              extraClass: 'quadrant-card-action-btn is-push',
              icon: PUSH_TASK_SVG,
              title: '一键转入首页待办与周日程',
              ariaLabel: '一键转入待办',
              dataAttrs: { 'quadrant-to-task': item.id },
            }) : ''}
            ${glowButton({
              variant: 'ghost',
              size: 'sm',
              particle: 'off',
              extraClass: 'quadrant-card-action-btn',
              icon: COPY_SVG,
              title: '复制',
              ariaLabel: '复制事项',
              dataAttrs: { 'quadrant-copy': item.id },
            })}
            ${glowButton({
              variant: 'ghost',
              size: 'sm',
              particle: 'off',
              extraClass: 'quadrant-card-action-btn',
              icon: EDIT_SVG,
              title: '编辑',
              ariaLabel: '编辑事项',
              dataAttrs: { 'quadrant-edit': item.id },
            })}
            ${glowButton({
              variant: 'ghost',
              size: 'sm',
              particle: 'off',
              extraClass: 'quadrant-card-action-btn is-del',
              icon: TRASH_SVG,
              title: '移入回收站',
              ariaLabel: '移入回收站',
              dataAttrs: { 'quadrant-del': item.id },
            })}
          </div>
        </article>
      `;
    }).join('');

    const emptyHtml = qVisible.length === 0
      ? `<button type="button" class="quadrant-empty-hint" data-quadrant-open-add="${q.key}">${filter === 'done' ? '此象限暂无已完成事项' : '拖入卡片，或点击此处添加事项'}</button>`
      : '';

    const inlineFormHtml = showInlineAdd ? `
      <form class="quadrant-inline-form" data-form="quadrant-inline-add" data-quadrant-target="${q.key}">
        <div class="glow-input-wrap quadrant-inline-input-wrap">
          <input name="title" class="glow-input" data-variant="ghost" data-size="sm" placeholder="添加到「${q.title}」，回车确认…" maxlength="140" autocomplete="off" autofocus />
          <div class="quadrant-inline-btns">
            ${glowButton({ variant: 'primary', size: 'sm', type: 'submit', extraClass: 'quadrant-inline-submit', label: '添加' })}
            ${glowButton({ variant: 'ghost', size: 'sm', particle: 'off', extraClass: 'quadrant-inline-cancel', icon: CLOSE_SVG, title: '收起', ariaLabel: '收起', dataAttrs: { 'quadrant-close-add': '' } })}
          </div>
        </div>
      </form>
    ` : '';

    return `
      <section class="glow-card quadrant-box" data-variant="section" data-hover="none" data-quadrant-zone="${q.key}" data-tone="${q.tone}">
        <header class="quadrant-box-head">
          <div class="quadrant-box-title-group">
            ${glowTag({ variant: q.tone, size: 'sm', extraClass: 'quadrant-code-tag', label: q.code })}
            <h3 class="quadrant-box-title">${q.title}</h3>
            <span class="quadrant-box-sub">${q.subtitle}</span>
          </div>
          <div class="quadrant-box-head-right">
            ${glowTag({ variant: 'neutral', size: 'sm', extraClass: 'quadrant-count-tag', label: `${qActive}/${qAll.length}` })}
            ${glowButton({
              variant: 'ghost',
              size: 'sm',
              particle: 'off',
              extraClass: `quadrant-inline-add-btn ${showInlineAdd ? 'is-open' : ''}`,
              icon: PLUS_SVG,
              title: `在「${q.title}」添加事项`,
              ariaLabel: `在「${q.title}」添加事项`,
              dataAttrs: { 'quadrant-open-add': q.key },
            })}
          </div>
        </header>
        ${inlineFormHtml}
        <div class="quadrant-card-list" data-quadrant-list="${q.key}">
          ${cardsHtml}
          ${emptyHtml}
        </div>
      </section>
    `;
  }).join('');

  return `
    <div class="plan-quadrant-view">
      <div class="quadrant-top-header">
        <div class="quadrant-top-titles">
          <h2 class="quadrant-heading">四象限法</h2>
          <p class="quadrant-desc">按重要与紧急程度自由归类，按住卡片即可跨象限拖拽排序。</p>
        </div>
        <div class="quadrant-top-controls">
          ${filterSegmentHtml}
          ${glowButton({
            variant: 'secondary',
            size: 'sm',
            particle: 'off',
            extraClass: 'quadrant-import-btn',
            icon: IMPORT_SVG,
            label: '从待办引入',
            title: '选择首页待办拉入四象限排序（完成状态双向同步）',
            dataAttrs: { 'quadrant-import-open': '' },
          })}
        </div>
      </div>

      <div class="quadrant-matrix-grid">
        ${boxesHtml}
      </div>
    </div>
  `;
}

export interface QuadrantImportCandidate {
  id: string;
  title: string;
  dueLabel: string;
  periodLabel: string;
  periodTone: 'danger' | 'warm' | 'gold' | 'info';
}

export interface OpenQuadrantImportModalOptions {
  candidates: QuadrantImportCandidate[];
  skin: string;
  setupModalShell: (el: HTMLElement) => void;
  onConfirm: (selectedIds: string[], targetQuadrant: QuadrantKey) => void;
}

/**
 * 渲染并挂载「从待办引入到四象限」body div 门户弹窗（严格遵循 DESIGN-CONTRACT M-01~M-15 & glowModal）
 */
export function openQuadrantImportModal(opts: OpenQuadrantImportModalOptions): void {
  const existing = document.getElementById('quadrantImportPortal');
  if (existing) existing.remove();

  let targetQ: QuadrantKey = 'q1';
  const selected = new Set<string>();

  const backdrop = document.createElement('div');
  backdrop.id = 'quadrantImportPortal';
  backdrop.className = 'glow-modal-backdrop quadrant-import-backdrop istarry-v5-root';
  backdrop.dataset.layout = 'pixel';
  backdrop.dataset.skin = opts.skin;
  if (opts.skin === 'lunar' || opts.skin === 'vinyl') {
    backdrop.setAttribute('data-riyue-theme', opts.skin);
  }
  setCssTextSafe(backdrop, 'position:fixed;inset:0;z-index:2147482000;display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;');

  const close = () => {
    window.removeEventListener('keydown', onKeyDown, true);
    backdrop.remove();
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    }
  };
  window.addEventListener('keydown', onKeyDown, true);

  const segHtml = renderGlowSegment({
    items: QUADRANT_META.map((q) => ({ id: q.key, label: `${q.code} ${q.title}` })),
    activeId: targetQ,
    dataAttr: 'data-qi-target',
    size: 'sm',
    extraClass: 'quadrant-import-seg',
    ariaLabel: '选择引入的目标象限',
  });

  const listHtml = opts.candidates.length
    ? opts.candidates.map((c) => `
        <label class="glow-card quadrant-import-row" data-variant="item" data-hover="none" data-qi-row="${esc(c.id)}">
          <input type="checkbox" class="glow-checkbox" data-size="sm" data-qi-check="${esc(c.id)}" />
          <span class="quadrant-import-row-title">${esc(c.title)}</span>
          <span class="glow-tag" data-variant="${c.periodTone}" data-size="sm">${esc(c.periodLabel)}</span>
          <span class="quadrant-import-row-due">${esc(c.dueLabel)}</span>
        </label>
      `).join('')
    : `<div class="quadrant-import-empty">当前没有可引入的未完成待办（或均已在四象限中）。</div>`;

  setSafeHtml(backdrop, `
    <div class="glow-modal quadrant-import-modal" data-size="md" role="dialog" aria-modal="true" data-draggable-panel style="width:min(560px,100%);max-height:min(80vh,640px);display:flex;flex-direction:column;margin:auto;box-sizing:border-box;overflow:hidden;">
      <div class="glow-modal-head" data-drag-handle style="flex:0 0 auto;display:flex;align-items:center;justify-content:space-between;gap:12px;">
        <div class="quadrant-import-head-copy">
          <h3 style="margin:0;font-size:15.5px;font-weight:700;">从待办引入到四象限</h3>
          <span class="quadrant-import-sub">勾选后拉入象限拖拽排序，打勾完成将与原待办双向同步</span>
        </div>
        <button type="button" class="glow-modal-close" data-qi-close data-no-drag aria-label="关闭">×</button>
      </div>
      <div class="glow-modal-body quadrant-import-body" style="flex:1 1 auto;overflow-y:auto;display:flex;flex-direction:column;gap:12px;">
        <div class="quadrant-import-target-block">
          <div class="quadrant-import-label-row">
            <span class="quadrant-import-label">引入到哪个象限</span>
            ${opts.candidates.length ? glowButton({ variant: 'ghost', size: 'sm', particle: 'off', extraClass: 'quadrant-import-all-btn', label: '全选待办', dataAttrs: { 'qi-toggle-all': '' } }) : ''}
          </div>
          ${segHtml}
        </div>
        <div class="quadrant-import-list">
          ${listHtml}
        </div>
      </div>
      <div class="glow-modal-foot" style="flex:0 0 auto;display:flex;flex-direction:row;align-items:center;justify-content:space-between;gap:12px;">
        <span class="quadrant-import-count">已选 <b data-qi-selected-num>0</b> / ${opts.candidates.length} 项</span>
        <div style="display:flex;align-items:center;gap:8px;">
          ${glowButton({ variant: 'secondary', size: 'sm', particle: 'off', label: '取消', dataAttrs: { 'qi-close': '' } })}
          ${glowButton({ variant: 'primary', size: 'sm', label: '确认引入', disabled: true, dataAttrs: { 'qi-confirm': '' } })}
        </div>
      </div>
    </div>
  `);

  // 仅就地同步状态，绝不重写 innerHTML（零闪烁、不重播入场动画、不丢失拖动位置）
  const syncUI = () => {
    backdrop.querySelectorAll<HTMLElement>('[data-qi-target]').forEach((btn) => {
      const isActive = btn.dataset.qiTarget === targetQ;
      btn.classList.toggle('active', isActive);
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));
    });
    backdrop.querySelectorAll<HTMLElement>('[data-qi-row]').forEach((row) => {
      const id = row.dataset.qiRow || '';
      const isSel = selected.has(id);
      row.classList.toggle('is-selected', isSel);
      const cb = row.querySelector<HTMLInputElement>('[data-qi-check]');
      if (cb && cb.checked !== isSel) cb.checked = isSel;
    });
    const allBtn = backdrop.querySelector<HTMLElement>('[data-qi-toggle-all] .glow-btn-label');
    if (allBtn) {
      allBtn.textContent = (opts.candidates.length > 0 && selected.size === opts.candidates.length) ? '取消全选' : '全选待办';
    }
    const numEl = backdrop.querySelector<HTMLElement>('[data-qi-selected-num]');
    if (numEl) numEl.textContent = String(selected.size);
    const confirmBtn = backdrop.querySelector<HTMLButtonElement>('[data-qi-confirm]');
    if (confirmBtn) {
      confirmBtn.disabled = selected.size === 0;
      confirmBtn.setAttribute('aria-disabled', String(selected.size === 0));
      const lbl = confirmBtn.querySelector<HTMLElement>('.glow-btn-label');
      if (lbl) lbl.textContent = `确认引入${selected.size ? ` (${selected.size})` : ''}`;
    }
  };

  backdrop.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    if (t === backdrop || t.closest('[data-qi-close]')) {
      close();
      return;
    }
    const targetBtn = t.closest<HTMLElement>('[data-qi-target]');
    if (targetBtn && isValidQuadrantKey(targetBtn.dataset.qiTarget)) {
      targetQ = targetBtn.dataset.qiTarget;
      syncUI();
      return;
    }
    if (t.closest('[data-qi-toggle-all]')) {
      if (selected.size === opts.candidates.length) {
        selected.clear();
      } else {
        opts.candidates.forEach((c) => selected.add(c.id));
      }
      syncUI();
      return;
    }
    if (t.closest('[data-qi-confirm]')) {
      if (selected.size === 0) return;
      const ids = Array.from(selected);
      close();
      opts.onConfirm(ids, targetQ);
    }
  });

  backdrop.addEventListener('change', (e) => {
    const input = e.target as HTMLInputElement;
    if (input?.matches?.('[data-qi-check]')) {
      const id = input.dataset.qiCheck || '';
      if (input.checked) selected.add(id);
      else selected.delete(id);
      syncUI();
    }
  });

  document.body.appendChild(backdrop);
  const modal = backdrop.querySelector<HTMLElement>('.glow-modal');
  if (modal) opts.setupModalShell(modal);
  syncUI();
}
