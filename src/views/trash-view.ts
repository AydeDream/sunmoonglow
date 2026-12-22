/**
 * 日月同辉 (SunMoonGlow) - 回收站视图模块
 *
 * 规范：复古手账 · 像素微实体 · 紧凑条目
 */

import { ViewContext } from './types';
import { esc, renderGlowFilterBar } from '../ui-components';
import { editPencilIcon } from '../one-line-plan';

export function renderTrashPage(ctx: ViewContext): string {
  const { st } = ctx;
  const query = (st.trashSearchQuery || '').trim().toLowerCase();
  const filterCat = st.trashFilter || 'all';
  const trashItems = (st.trash || []).slice().sort((a: any, b: any) => (b.deletedAt || 0) - (a.deletedAt || 0));
  const trashSelection = new Set<string>(st.trashSelection || []);

  const countTasks = trashItems.filter((e: any) => e.kind === 'task').length;
  const countInspiration = trashItems.filter((e: any) => e.kind === 'note' && (e.record?.category === '灵感' || e.record?.tag === '灵感' || (!e.record?.tag && !e.record?.category))).length;
  const countCreation = trashItems.filter((e: any) => e.kind === 'note' && (e.record?.category === '创作' || e.record?.tag === '创作')).length;

  const trashMatches = trashItems.filter((entry: any) => {
    const record = entry.record || {};
    const matchCat = filterCat === 'all'
      || (filterCat === 'task' && entry.kind === 'task')
      || (filterCat === 'inspiration' && entry.kind === 'note' && (record.category === '灵感' || record.tag === '灵感' || (!record.tag && !record.category)))
      || (filterCat === 'creation' && entry.kind === 'note' && (record.category === '创作' || record.tag === '创作'))
      || (filterCat === 'note' && entry.kind === 'note');
    if (!matchCat) return false;
    return !query
      || String(entry.title || '').toLowerCase().includes(query)
      || String(record.body || record.description || record.target || record.wins || '').toLowerCase().includes(query);
  });
  const allTrashSelected = trashMatches.length > 0 && trashMatches.every((entry: any) => trashSelection.has(entry.id));
  const selectedCount = trashMatches.filter((entry: any) => trashSelection.has(entry.id)).length;

  const trashMarkup = trashMatches.length ? `
    <div class="trash-cards-grid">
      ${trashMatches.map((entry: any) => {
        const record = entry.record || {};
        const title = String(entry.title || '未命名记录').trim();
        const isTask = entry.kind === 'task';
        const isCreation = entry.kind === 'note' && (record.category === '创作' || record.tag === '创作');
        const isPlan = ['yearPlan','monthPlan','weekPlan'].includes(entry.kind);
        const isFlow = entry.kind === 'flowStats';

        let flowDetail = '';
        if (isFlow) {
          const flowTotal = Object.values(record.focusStats || {}).reduce((a: number, b: any) => a + Number(b || 0), 0);
          const flowDays = Object.keys(record.focusStats || {}).length;
          const flowSessions = (record.focusSessions || []).length;
          flowDetail = `归档档案：累计 ${flowTotal} 轮打卡 · ${flowDays} 天活跃足迹 · ${flowSessions} 条专注时段明细。点击恢复可一键还原至心流热力图。`;
        }

        const rawDetail = isFlow ? flowDetail : [record.body, record.description, record.target, record.note, record.wins, record.leader ? `关系：${record.leader}` : '', record.savedAt ? `日期：${record.savedAt}` : '', ''].filter(Boolean).join(' · ').trim();
        const detail = rawDetail.startsWith(title) ? rawDetail.slice(title.length).replace(/^[\s，,。:：·-]+/, '').trim() : rawDetail;
        const deletedAt = entry.deletedAt ? new Date(entry.deletedAt).toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
        const kindBadgeClass = isTask ? 'is-task' : (isCreation ? 'is-creation' : (isPlan ? 'is-plan' : (isFlow ? 'is-flow' : 'is-inspiration')));
        const kindLabel = isTask ? '待办' : (isCreation ? '创作' : (isPlan ? '计划' : (isFlow ? '心流打卡' : '灵感')));
        const kindIcon = isTask ? '☑' : (isCreation ? editPencilIcon() : (isPlan ? '📅' : (isFlow ? '⏱' : '✧')));
        const kindVariant = isTask ? 'info' : (isCreation ? 'coral' : (isPlan ? 'neutral' : (isFlow ? 'gold' : 'warm')));

        return `
          <article class="glow-card trash-card ${trashSelection.has(entry.id) ? 'is-selected' : ''}" data-variant="item" data-trash-card="${esc(entry.id)}">
            <label class="trash-select-label">
              <input type="checkbox" class="glow-checkbox" data-size="sm" data-trash-select="${esc(entry.id)}" ${trashSelection.has(entry.id) ? 'checked' : ''} aria-label="选择${esc(entry.title || '已删除记录')}">
            </label>
            <div class="trash-card-main">
              <div class="trash-card-title-row">
                <span class="glow-tag trash-kind-badge ${kindBadgeClass}" data-variant="${kindVariant}" data-size="sm">${kindIcon} ${esc(kindLabel)}</span>
                <h3 class="trash-card-title">${esc(title)}</h3>
              </div>
              <div class="trash-card-meta">
                <time title="删除时间">删除于 ${esc(deletedAt)}</time>
                ${record.due ? `<span class="trash-meta-due">截止 ${esc(String(record.due))}</span>` : ''}
                ${detail ? `<span class="trash-meta-desc" title="${esc(String(detail))}">${esc(String(detail).slice(0, 180))}</span>` : ''}
              </div>
            </div>
            <div class="trash-card-actions">
              <button type="button" class="gradient-glow-btn trash-action-link is-restore" data-variant="secondary" data-size="sm" data-particle="off" data-trash-restore="${esc(entry.id)}" title="恢复到原位置">
                <span>恢复</span>
              </button>
              <button type="button" class="gradient-glow-btn trash-action-link is-delete" data-variant="danger" data-size="sm" data-particle="off" data-trash-delete="${esc(entry.id)}" title="从磁盘彻底粉碎">
                <span>彻底删除</span>
              </button>
            </div>
          </article>
        `;
      }).join('')}
    </div>
  ` : `
    <div class="glow-card trash-empty-state" data-variant="section">
      <h3>${query ? '没有匹配的记录' : `暂无${filterCat === 'all' ? '' : '此类'}已删除记录`}</h3>
      <p>${query ? '换个关键词试试。' : '删除的内容会暂存在这里。'}</p>
    </div>
  `;

  return `
    <div class="wp-capture-wrap trash-page-wrap trash-page-v2">
      <div class="capture-page trash-page">
        <header class="capture-page-header">
          <div class="capture-page-heading">
            <span class="capture-eyebrow">ARCHIVE · 回收站</span>
            <h2>回收站</h2>
            <p>已删除的内容可恢复，或从这里彻底删除。</p>
          </div>
          <div class="capture-search-wrap trash-header-search">
            <input type="text" class="capture-search-input glow-input" data-trash-search aria-label="搜索回收站内容" placeholder="搜索已删除内容…" value="${esc(st.trashSearchQuery || '')}">
            ${st.trashSearchQuery ? `<button type="button" class="search-clear-btn" data-clear-trash-search title="清空搜索" aria-label="清空搜索">×</button>` : ''}
          </div>
        </header>

        <div class="trash-controls-row">
          <nav class="trash-filter-tabs-bar" aria-label="回收站分类">
            ${renderGlowFilterBar({
              activeId: filterCat,
              dataAttr: 'data-trash-filter',
              size: 'md',
              extraClass: 'trash-capsule-nav',
              ariaLabel: '回收站分类筛选',
              items: [
                { id: 'all', label: '全部', tone: 'all', count: trashItems.length, extraClass: 'capsule-tab-item' },
                { id: 'creation', label: '创作', tone: 'coral', icon: editPencilIcon(), count: countCreation, extraClass: 'capsule-tab-item' },
                { id: 'inspiration', label: '灵感', tone: 'warm', icon: '✧', count: countInspiration, extraClass: 'capsule-tab-item' },
                { id: 'task', label: '待办', tone: 'info', icon: '☑', count: countTasks, extraClass: 'capsule-tab-item' },
              ],
            })}
          </nav>
          ${trashMatches.length ? `
            <div class="trash-actions-toolbar ${selectedCount > 0 ? 'has-selection' : ''}">
              <button type="button" class="gradient-glow-btn trash-tool-btn" data-variant="secondary" data-size="sm" data-particle="off" data-trash-toggle-all>${allTrashSelected ? '取消全选' : '全选所有'}</button>
              <span class="trash-selection-badge ${selectedCount > 0 ? 'is-active' : ''}">已选 ${selectedCount} / ${trashMatches.length}</span>
              <span class="trash-toolbar-divider" aria-hidden="true"></span>
              <button type="button" class="gradient-glow-btn trash-bulk-action is-restore" data-variant="secondary" data-size="sm" data-particle="off" data-trash-restore-selected ${selectedCount > 0 ? '' : 'disabled'}>恢复</button>
              <button type="button" class="gradient-glow-btn trash-bulk-action is-danger" data-variant="danger" data-size="sm" data-particle="off" data-trash-delete-selected ${selectedCount > 0 ? '' : 'disabled'}>彻底删除</button>
            </div>` : ''}
        </div>

        <div class="trash-workspace-body">
          ${trashMarkup}
        </div>
      </div>
    </div>
  `;
}
