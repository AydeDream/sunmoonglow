/**
 * 日月同辉 (SunMoonGlow) - 核心通用 UI 组件库
 *
 * 统一收敛所有高频复用组件的 HTML 结构、CSS 类名与设计规约。
 * 杜绝裸字符串拼接、杜绝样式漂移、杜绝原生原生表单标签的生硬侵入。
 */

/**
 * HTML 转义函数，杜绝 XSS 注入风险
 */
export function esc(str: any): string {
  return String(str ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[c] || c));
}

export interface CapsuleNavItem {
  id: string;
  label: string;
  count?: number;
  icon?: string;
  active?: boolean;
}

/**
 * 渲染标准分段胶囊导航栏（用于过滤标签、回收站类型切换等）
 */
export function renderSegmentedNav(
  items: CapsuleNavItem[],
  dataKey: string,
  extraClass = ''
): string {
  const renderedItems = items.map((item) => {
    const activeCls = item.active ? 'active' : '';
    const countBadge = typeof item.count === 'number' ? `<span class="capsule-count">${item.count}</span>` : '';
    const iconSpan = item.icon ? `<span class="capsule-icon">${item.icon}</span>` : '';
    return `<button type="button" class="capsule-tab-item ${activeCls}" data-${dataKey}="${esc(item.id)}" title="${esc(item.label)}">${iconSpan}<span class="capsule-label">${esc(item.label)}</span>${countBadge}</button>`;
  }).join('');

  return `<nav class="segmented-capsule-bar ${extraClass}">${renderedItems}</nav>`;
}

export interface CustomDropdownOption {
  value: string | number;
  label: string;
  active?: boolean;
}

/**
 * 渲染标准手账像素下拉菜单（替代生硬的原生 <select> 标签）
 */
export interface GlowSelectOptions {
  currentLabel: string;
  options: CustomDropdownOption[];
  toggleAttr: string;
  selectAttr: string;
  wrapClass?: string;
  dropdownClass?: string;
  title?: string;
  /** 回填目标 hidden input 的 name，默认 parentYearPlanId */
  fieldName?: string;
}

/**
 * 标准统一自定义下拉组件（glowSelect）：
 * 全站所有关联目标/分类下拉框统一调用此组件，弹出菜单自动挂至 body 浮层定位，
 * 杜绝被父容器裁切、杜绝各处宽度/圆角/对齐不一致与悬停跳动。
 */
export function glowSelect(opts: GlowSelectOptions): string {
  const {
    currentLabel,
    options,
    toggleAttr,
    selectAttr,
    wrapClass = '',
    dropdownClass = '',
    title = '',
    fieldName = 'parentYearPlanId',
  } = opts;

  const optionBtns = options.map((opt) => {
    const activeCls = opt.active ? 'active' : '';
    return `<button type="button" class="glow-select-opt custom-dropdown-opt ${activeCls}" ${selectAttr}="${esc(opt.value)}" title="${esc(opt.label)}">${esc(opt.label)}</button>`;
  }).join('');

  return `
    <div class="glow-select-wrap custom-dropdown-wrap ${wrapClass}" data-dd-name="${esc(fieldName)}">
      <button type="button" class="glow-select custom-dropdown-toggle" ${toggleAttr}="1" title="${esc(title)}">
        <span class="glow-select-label custom-dropdown-val">${esc(currentLabel)}</span>
        <svg class="glow-select-caret custom-dropdown-chevron" viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <polyline points="2 4 6 8 10 4"/>
        </svg>
      </button>
      <div class="glow-select-menu custom-dropdown-menu is-hidden ${dropdownClass}" role="listbox">
        ${optionBtns}
      </div>
    </div>
  `;
}

/** 兼容旧调用名，内部统一转发至标准 glowSelect 组件 */
export function renderCustomDropdown(opts: GlowSelectOptions): string {
  return glowSelect(opts);
}

export interface SlimInputBarOptions {
  formDataset: string;
  inputName: string;
  inputValue?: string;
  placeholder?: string;
  buttonText?: string;
  extraInputsHtml?: string;
  extraActionsHtml?: string;
  formClass?: string;
}

/**
 * 渲染极简紧凑单行录入条（高度约 34px，精致手账实体风格）
 */
export function renderSlimInputBar(opts: SlimInputBarOptions): string {
  const {
    formDataset,
    inputName,
    inputValue = '',
    placeholder = '随手记录...',
    buttonText = '+ 添加',
    extraInputsHtml = '',
    extraActionsHtml = '',
    formClass = '',
  } = opts;

  return `
    <form class="slim-retro-entry-form ${formClass}" data-form="${esc(formDataset)}">
      ${extraInputsHtml}
      <div class="slim-entry-input-wrap">
        <input type="text" name="${esc(inputName)}" class="slim-entry-input" placeholder="${esc(placeholder)}" value="${esc(inputValue)}" autocomplete="off" />
      </div>
      ${extraActionsHtml}
      <button type="submit" class="slim-entry-submit-btn">${esc(buttonText)}</button>
    </form>
  `;
}

export interface RetroCardAction {
  label: string;
  title: string;
  actionAttr: string;
  icon?: string;
  variant?: 'default' | 'danger';
}

export interface RetroCardOptions {
  id: string;
  title: string;
  category?: string;
  dateStr?: string;
  contentPreview?: string;
  actions?: RetroCardAction[];
  extraClass?: string;
  datasetItemAttr?: string;
}

/**
 * 渲染标准复古便签流卡片
 */
export function renderRetroCard(opts: RetroCardOptions): string {
  const {
    id,
    title,
    category = '灵感',
    dateStr = '',
    contentPreview = '',
    actions = [],
    extraClass = '',
    datasetItemAttr = 'data-note-id',
  } = opts;

  const actionButtons = actions.map((act) => {
    const dangerCls = act.variant === 'danger' ? 'danger' : '';
    return `<button type="button" class="card-action-btn ${dangerCls}" ${act.actionAttr}="${esc(id)}" title="${esc(act.title)}">${act.icon ? `<span class="action-icon">${act.icon}</span>` : ''}<span>${esc(act.label)}</span></button>`;
  }).join('');

  return `
    <article class="retro-stream-card ${extraClass}" ${datasetItemAttr}="${esc(id)}">
      <div class="card-header-bar">
        <span class="card-cat-badge cat-${esc(category)}">${esc(category)}</span>
        ${dateStr ? `<span class="card-date-meta">${esc(dateStr)}</span>` : ''}
      </div>
      <h3 class="card-item-title">${esc(title || '未命名手稿')}</h3>
      ${contentPreview ? `<p class="card-body-snippet">${esc(contentPreview)}</p>` : ''}
      <div class="card-footer-toolbar">
        ${actionButtons}
      </div>
    </article>
  `;
}

export interface SegmentedToggleItem {
  label: string;
  value: string | boolean;
  active: boolean;
}

/**
 * 渲染标准复古双态/多态分段开关组
 */
export function renderSegmentedToggle(opts: {
  prefKey: string;
  items: SegmentedToggleItem[];
  extraClass?: string;
}): string {
  return `
    <div class="pref-segmented-group ${opts.extraClass || ''}" style="display:flex;gap:6px;flex-wrap:wrap;">
      ${opts.items.map(it => `
        <button type="button" class="nav-btn ${it.active ? 'active' : ''}" data-set-pref="${opts.prefKey}:${it.value}">
          ${it.active ? '✓ ' : ''}${esc(it.label)}
        </button>
      `).join('')}
    </div>
  `;
}

import { copyDuplicateIcon, editPencilIcon, deleteCloseIcon } from './one-line-plan';

/**
 * 渲染标准事项操作工具条（复制 / 编辑 / 删除，统一复古微实体图标与尺寸）
 */
export interface ItemActionToolbarOptions {
  id: string;
  copyAttr?: string;
  editAttr?: string;
  deleteAttr?: string;
  copyTitle?: string;
  editTitle?: string;
  deleteTitle?: string;
  extraClass?: string;
}

export function renderItemActionToolbar(opts: ItemActionToolbarOptions): string {
  const {
    id,
    copyAttr = '',
    editAttr = '',
    deleteAttr = '',
    copyTitle = '复制',
    editTitle = '编辑',
    deleteTitle = '删除',
    extraClass = '',
  } = opts;

  const buttons: string[] = [];
  if (copyAttr) {
    buttons.push(`<button type="button" class="gradient-glow-btn action-tool-btn copy-btn" data-variant="ghost" data-size="sm" data-particle="off" ${copyAttr}="${esc(id)}" title="${esc(copyTitle)}" aria-label="${esc(copyTitle)}">${copyDuplicateIcon()}</button>`);
  }
  if (editAttr) {
    buttons.push(`<button type="button" class="gradient-glow-btn action-tool-btn edit-btn" data-variant="ghost" data-size="sm" data-particle="off" ${editAttr}="${esc(id)}" title="${esc(editTitle)}" aria-label="${esc(editTitle)}">${editPencilIcon()}</button>`);
  }
  if (deleteAttr) {
    buttons.push(`<button type="button" class="gradient-glow-btn action-tool-btn delete-btn danger" data-variant="ghost" data-size="sm" data-particle="off" ${deleteAttr}="${esc(id)}" title="${esc(deleteTitle)}" aria-label="${esc(deleteTitle)}">${deleteCloseIcon()}</button>`);
  }

  return `<div class="item-action-toolbar ${extraClass}">${buttons.join('')}</div>`;
}

/**
 * 渲染标准状态胶囊（进行中 / 已完成 / 留白）
 */
export function renderStatusBadge(status: 'done' | 'active' | 'blank', customLabel?: string): string {
  if (status === 'done') {
    return `<span class="glow-tag wt-status-tag is-done" data-variant="success" data-size="sm">${esc(customLabel || '✓ 已完成')}</span>`;
  }
  if (status === 'active') {
    return `<span class="glow-tag wt-status-tag is-active" data-variant="info" data-size="sm">${esc(customLabel || '进行中')}</span>`;
  }
  return `<span class="wt-muted-dash">${esc(customLabel || '/')}</span>`;
}

/**
 * 渲染目标承接关联标签（🎯 目标名称 / /）
 */
export function renderParentGoalBadge(goalTitle?: string, fallback = '/', goalId?: string): string {
  if (goalTitle) {
    const rawTitle = String(goalTitle).trim();
    const targetSvg = '<svg class="wt-parent-badge-ico" viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none;vertical-align:-1px;margin-right:3px;"><circle cx="12" cy="12" r="8.4"/><circle cx="12" cy="12" r="4.6"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/></svg>';
    if (goalId) {
      return `<button type="button" class="glow-tag wt-parent-badge is-clickable" data-variant="info" data-size="sm" data-plan-tab="month" data-select-month-goal="${esc(goalId)}" title="承接月度目标：${esc(rawTitle)} · 点击跳转月计划查看">${targetSvg}<span class="wt-parent-badge-text">${esc(rawTitle)}</span></button>`;
    }
    return `<span class="glow-tag wt-parent-badge" data-variant="info" data-size="sm" title="承接月度目标：${esc(rawTitle)}">${targetSvg}<span class="wt-parent-badge-text">${esc(rawTitle)}</span></span>`;
  }
  return `<span class="wt-muted-dash">${esc(fallback)}</span>`;
}

export type GlowFilterTone = 'all' | 'coral' | 'warm' | 'gold' | 'info' | 'neutral';

export interface GlowFilterItem {
  id: string;
  label: string;
  tone?: GlowFilterTone;
  dot?: boolean;
  icon?: string;
  count?: number | string | null;
  title?: string;
  extraClass?: string;
  dataAttrs?: Record<string, string>;
}

export interface GlowFilterBarOptions {
  items: GlowFilterItem[];
  activeId: string;
  dataAttr: string;
  size?: 'sm' | 'md';
  extraClass?: string;
  ariaLabel?: string;
  trailingHtml?: string;
}

/**
 * 渲染标准语义筛选胶囊栏（glowFilterBar）
 * 统一承载首页待办/随手记录、灵感创作页等语义筛选胶囊，支持圆点/图标前缀、计数角标与三皮肤令牌
 */
export function renderGlowFilterBar(opts: GlowFilterBarOptions): string {
  const {
    items,
    activeId,
    dataAttr,
    size = 'sm',
    extraClass = '',
    ariaLabel = '',
    trailingHtml = '',
  } = opts;

  const pillsHtml = items.map((item) => {
    const isActive = item.id === activeId;
    const tone: GlowFilterTone = item.tone || (item.id === 'all' ? 'all' : 'neutral');
    const cls = [
      'gradient-glow-btn',
      'glow-filter-pill',
      item.extraClass || '',
      isActive ? 'active is-active' : '',
    ].filter(Boolean).join(' ');
    const extraData = item.dataAttrs
      ? Object.entries(item.dataAttrs).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('')
      : '';
    const dotHtml = item.dot ? '<span class="glow-filter-dot period-dot" aria-hidden="true"></span>' : '';
    const iconHtml = item.icon ? `<span class="glow-filter-icon" aria-hidden="true">${item.icon}</span>` : '';
    const hasCount = item.count !== undefined && item.count !== null && item.count !== '';
    const countHtml = hasCount ? `<span class="glow-filter-count capsule-count">${esc(item.count)}</span>` : '';
    const titleAttr = item.title ? ` title="${esc(item.title)}"` : '';
    return `<button type="button" class="${cls}" data-variant="filter" data-size="${size}" data-particle="off" data-tone="${tone}" ${dataAttr}="${esc(item.id)}" aria-pressed="${isActive}"${titleAttr}${extraData}>${dotHtml}${iconHtml}<span class="glow-btn-label">${esc(item.label)}</span>${countHtml}</button>`;
  }).join('');

  const barCls = ['glow-filter-bar', extraClass].filter(Boolean).join(' ');
  const aria = ariaLabel ? ` role="group" aria-label="${esc(ariaLabel)}"` : ' role="group"';
  return `<div class="${barCls}" data-size="${size}"${aria}>${pillsHtml}${trailingHtml}</div>`;
}

export interface GlowSegmentItem {
  id: string;
  label: string;
  count?: number | string;
  extraClass?: string;
  title?: string;
}

export interface GlowSegmentOptions {
  items: GlowSegmentItem[];
  activeId: string;
  dataAttr: string;
  size?: 'sm' | 'md';
  extraClass?: string;
  ariaLabel?: string;
}

/**
 * 渲染标准轻量分段器组件（glowSegment / .glow-segment）
 * 统一用于计划管理页状态筛选（全部 / 进行中 / 已达成或已完成）。
 */
export function renderGlowSegment(opts: GlowSegmentOptions): string {
  const {
    items,
    activeId,
    dataAttr,
    size = 'sm',
    extraClass = '',
    ariaLabel = '',
  } = opts;

  const btnsHtml = items.map((item) => {
    const isActive = item.id === activeId;
    const cls = [
      'gradient-glow-btn',
      'glow-segment-item',
      item.extraClass || '',
      isActive ? 'active is-active' : '',
    ].filter(Boolean).join(' ');
    const hasCount = item.count !== undefined && item.count !== null && item.count !== '';
    const text = hasCount ? `${esc(item.label)} (${esc(item.count)})` : esc(item.label);
    const titleAttr = item.title ? ` title="${esc(item.title)}"` : '';
    return `<button type="button" class="${cls}" data-variant="filter" data-size="${size}" data-particle="off" ${dataAttr}="${esc(item.id)}" aria-pressed="${isActive}"${titleAttr}>${text}</button>`;
  }).join('');

  const wrapCls = ['glow-segment', extraClass].filter(Boolean).join(' ');
  const aria = ariaLabel ? ` role="group" aria-label="${esc(ariaLabel)}"` : ' role="group"';
  return `<div class="${wrapCls}" data-size="${size}"${aria}>${btnsHtml}</div>`;
}

export interface GlowButtonOptions {
  label?: string;
  icon?: string | HTMLElement;
  variant?: 'primary' | 'secondary' | 'danger' | 'filter' | 'nav' | 'ghost';
  size?: 'sm' | 'md' | 'lg' | 'icon' | 'icon-sm';
  active?: boolean;
  disabled?: boolean;
  particle?: 'auto' | 'on' | 'off';
  ariaLabel?: string;
  title?: string;
  dataAttrs?: Record<string, string>;
  extraClass?: string;
  type?: 'button' | 'submit';
}

/**
 * 生成一颗符合 UI_COMPONENTS.md 规范的辉光按钮 HTML 字符串。
 */
export function glowButton(o: GlowButtonOptions): string {
  const variant = o.variant || 'secondary';
  const size = o.size || 'md';
  const particle = o.particle || 'auto';
  const shouldCanvas =
    particle === 'on' ||
    (particle === 'auto' && (variant === 'primary' || variant === 'nav'));

  const cls = [
    'gradient-glow-btn',
    o.extraClass || '',
  ].filter(Boolean).join(' ');

  const attrs = [
    `data-variant="${variant}"`,
    `data-size="${size}"`,
    `data-particle="${particle}"`,
  ];
  if (o.active) {
    attrs.push('active', 'is-active', 'aria-pressed="true"');
  }
  if (o.disabled) {
    attrs.push('disabled', 'aria-disabled="true"');
  }
  if (o.title) {
    attrs.push(`title="${esc(o.title)}"`);
  }
  if (o.ariaLabel) {
    attrs.push(`aria-label="${esc(o.ariaLabel)}"`);
  }
  if (o.dataAttrs) {
    for (const [k, v] of Object.entries(o.dataAttrs)) {
      attrs.push(`data-${k}="${esc(v)}"`);
    }
  }

  const canvas = shouldCanvas ? '<canvas class="particle-layer" aria-hidden="true"></canvas>' : '';
  const iconHtml = o.icon
    ? (o.icon instanceof HTMLElement ? o.icon.outerHTML : String(o.icon))
    : '';
  const labelHtml = o.label ? `<span class="glow-btn-label">${o.label}</span>` : '';

  return `<button type="${o.type || 'button'}" class="${cls}" ${attrs.join(' ')}>${canvas}${iconHtml}${labelHtml}</button>`;
}

/**
 * 渲染删除提示模态框（含今日不再提示）
 */
export function renderTrashFirstNoticeModal(): string {
  return `
    <div class="glow-modal-backdrop trash-notice-modal-overlay" id="trashNoticeOverlay">
      <div class="glow-modal trash-notice-modal" data-size="sm" role="dialog" aria-modal="true" data-draggable-panel>
        <div class="glow-modal-head trash-notice-head" data-drag-handle>
          <div class="trash-notice-head-left">
            <div class="trash-notice-icon-box" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                <line x1="10" y1="11" x2="10" y2="17" />
                <line x1="14" y1="11" x2="14" y2="17" />
              </svg>
            </div>
            <h3 class="trash-notice-title">移入回收站</h3>
          </div>
          <button type="button" class="glow-modal-close" data-cancel-trash-notice data-no-drag aria-label="关闭">×</button>
        </div>
        <div class="glow-modal-body trash-notice-body">
          <p class="trash-notice-desc">
            内容已移入回收站。若为误删，可随时在左侧导航<strong>「回收站」</strong>中恢复或彻底删除。
          </p>
        </div>
        <div class="glow-modal-foot trash-notice-foot">
          <label class="trash-notice-checkbox-label">
            <input type="checkbox" class="glow-checkbox" data-size="sm" id="trashNoticeDismissToday" checked />
            <span class="checkbox-text">今日不再提示</span>
          </label>
          <div class="trash-notice-actions">
            <button type="button" class="gradient-glow-btn trash-notice-cancel-btn" data-variant="secondary" data-size="sm" data-particle="off" data-cancel-trash-notice>取消</button>
            <button type="button" class="gradient-glow-btn trash-notice-confirm-btn" data-variant="primary" data-size="sm" data-particle="off" data-confirm-trash-notice>我知道了</button>
          </div>
        </div>
      </div>
    </div>
  `;
}
