/**
 * 日月同辉 (SunMoonGlow) - 灵感汇流与创作空间手稿台模块
 *
 * 规范：复古手账 · 像素实体微质感 · 纯净稿纸书写
 */

import { setSafeHtml } from "../utils/safe-dom";
import { ViewContext } from './types';
import { esc, glowButton, renderGlowFilterBar } from '../ui-components';
import { copyDuplicateIcon, deleteCloseIcon, editPencilIcon } from '../one-line-plan';
import { captureDisplayTitle, stripRichMarkup } from '../capture-title';
import { matchesCaptureSearch } from '../capture-search';

const STUDIO_ICONS: Record<string, string> = {
  bold: '<path d="M7 4.5h5.2a3.6 3.6 0 0 1 0 7.2H7z"/><path d="M7 11.7h6a3.9 3.9 0 0 1 0 7.8H7z"/>',
  italic: '<text x="12" y="19.5" font-size="22" font-weight="700" font-style="italic" font-family="Georgia,Times New Roman,serif" text-anchor="middle" fill="currentColor" stroke="none">I</text>',
  underline: '<path d="M6.5 4.5v6.2a5.5 5.5 0 0 0 11 0V4.5"/><line x1="5" y1="20" x2="19" y2="20"/>',
  strike: '<text x="12" y="19.5" font-size="22" font-weight="700" font-family="Georgia,Times New Roman,serif" text-anchor="middle" fill="currentColor" stroke="none">S</text><line x1="4.6" y1="12" x2="19.4" y2="12" stroke-width="2.1"/>',
  highlight: '<path d="M4 20h5l9.5-9.5a2.4 2.4 0 0 0-3.4-3.4L5.6 16.6z"/><path d="M13 7.5 16.5 11"/><line x1="3" y1="21.2" x2="21" y2="21.2"/>',
  heading: '<path d="M5 5v14"/><path d="M15 5v14"/><line x1="5" y1="12" x2="15" y2="12"/>',
  list: '<line x1="9" y1="6.5" x2="20" y2="6.5"/><line x1="9" y1="12" x2="20" y2="12"/><line x1="9" y1="17.5" x2="20" y2="17.5"/><circle cx="4.6" cy="6.5" r="1.2"/><circle cx="4.6" cy="12" r="1.2"/><circle cx="4.6" cy="17.5" r="1.2"/>',
  ordered: '<line x1="9.5" y1="6.5" x2="20" y2="6.5"/><line x1="9.5" y1="12" x2="20" y2="12"/><line x1="9.5" y1="17.5" x2="20" y2="17.5"/><text x="3" y="8.6" font-size="6.4" font-weight="800" fill="currentColor" stroke="none">1</text><text x="3" y="14.1" font-size="6.4" font-weight="800" fill="currentColor" stroke="none">2</text><text x="3" y="19.6" font-size="6.4" font-weight="800" fill="currentColor" stroke="none">3</text>',
  quote: '<path d="M6 6.5h3.6v6.2c0 2.3-1.4 3.6-3.6 4"/><path d="M14.4 6.5H18v6.2c0 2.3-1.4 3.6-3.6 4"/>',
  clear: '<path d="m7 20.5-3.3-3.3a1.8 1.8 0 0 1 0-2.6l8.2-8.2a1.8 1.8 0 0 1 2.6 0l4.2 4.2a1.8 1.8 0 0 1 0 2.6l-7.3 7.3z"/><path d="m5.4 10.6 8 8"/><path d="M11.8 20.5H20"/>',
  undo: '<path d="M4 9h9.5a5.5 5.5 0 0 1 0 11H8"/><polyline points="8 4.5 3.5 9 8 13.5"/>',
  redo: '<path d="M20 9h-9.5a5.5 5.5 0 0 0 0 11H16"/><polyline points="16 4.5 20.5 9 16 13.5"/>',
  cut: '<circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="18" r="2.5"/><line x1="8.2" y1="16" x2="16" y2="5"/><line x1="15.8" y1="16" x2="8" y2="5"/>',
  copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5V7a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v6.5a2 2 0 0 0 2 2h1.5"/>',
  paste: '<path d="M9 4.5h6a1.5 1.5 0 0 1 0 3H9a1.5 1.5 0 0 1 0-3z"/><path d="M8 6H6.5A1.5 1.5 0 0 0 5 7.5v11A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5v-11A1.5 1.5 0 0 0 17.5 6H16"/>',
  fontUp: '<path d="M3.4 18.5 8 5.5h1.8l4.6 13"/><line x1="4.9" y1="14.2" x2="12.9" y2="14.2"/><line x1="17.6" y1="8.4" x2="17.6" y2="12.6"/><line x1="15.5" y1="10.5" x2="19.7" y2="10.5"/>',
  fontDown: '<path d="M3.4 18.5 8 5.5h1.8l4.6 13"/><line x1="4.9" y1="14.2" x2="12.9" y2="14.2"/><line x1="15.5" y1="10.5" x2="19.7" y2="10.5"/>',
  textColor: '<path d="M5.2 16.6 9.4 5.6h1.4l4.2 11"/><line x1="6.8" y1="12.8" x2="13.4" y2="12.8"/>',
  highlightColor: '<path d="M4.2 18.6h5L17.4 10.4a2.2 2.2 0 0 0-3.1-3.1L5.2 16.4z"/><path d="M12.8 8.1 15.6 10.9"/>',
  painter: '<rect x="3.2" y="3.6" width="9.6" height="5.2" rx="1.4"/><path d="M12.8 6.2h3.8a1.5 1.5 0 0 1 1.5 1.5v2.6a1.5 1.5 0 0 1-1.5 1.5H10a1.6 1.6 0 0 0-1.6 1.6v1.4"/><rect x="6.6" y="15.6" width="4.4" height="4.6" rx="1.4"/>',
  alignLeft: '<line x1="3" y1="5" x2="21" y2="5"/><line x1="3" y1="9.6" x2="12" y2="9.6"/><line x1="3" y1="14.2" x2="17" y2="14.2"/><line x1="3" y1="18.8" x2="9.5" y2="18.8"/>',
  alignCenter: '<line x1="3" y1="5" x2="21" y2="5"/><line x1="7.5" y1="9.6" x2="16.5" y2="9.6"/><line x1="5" y1="14.2" x2="19" y2="14.2"/><line x1="8.5" y1="18.8" x2="15.5" y2="18.8"/>',
  alignRight: '<line x1="3" y1="5" x2="21" y2="5"/><line x1="12" y1="9.6" x2="21" y2="9.6"/><line x1="7" y1="14.2" x2="21" y2="14.2"/><line x1="14.5" y1="18.8" x2="21" y2="18.8"/>',
  hr: '<line x1="3" y1="12" x2="21" y2="12"/>',
  code: '<polyline points="8 7 3 12 8 17"/><polyline points="16 7 21 12 16 17"/><line x1="13.5" y1="5.5" x2="10.5" y2="18.5"/>',
  checkbox: '<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><polyline points="8 12.2 10.8 15 16.2 9.2"/>',
  selectAll: '<rect x="4" y="4" width="16" height="16" rx="2.5" stroke-dasharray="3 2.5"/><line x1="8.5" y1="9.5" x2="15.5" y2="9.5"/><line x1="8.5" y1="14.5" x2="15.5" y2="14.5"/>',
  hideKeyboard: '<rect x="2.5" y="4" width="19" height="11" rx="2"/><line x1="6.5" y1="7.5" x2="6.51" y2="7.5"/><line x1="10" y1="7.5" x2="10.01" y2="7.5"/><line x1="14" y1="7.5" x2="14.01" y2="7.5"/><line x1="17.5" y1="7.5" x2="17.51" y2="7.5"/><line x1="8" y1="11.5" x2="16" y2="11.5"/><polyline points="9 18 12 21 15 18"/>'
};

export function studioIcon(name: string, size = 18): string {
  const body = STUDIO_ICONS[name] || '';
  return `<svg class="studio-tool-icon" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

/** 卡片操作图标统一尺寸（与编辑/复制/删除的 18px 视觉重量对齐） */
const CARD_ACTION_SVG_ATTRS = 'viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="card-action-svg"';

/** 转为待办：清单列表（无框，避免「方框内打勾」看起来像已选中） */
function convertToTaskIcon(): string {
  return `<svg ${CARD_ACTION_SVG_ATTRS}><path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M3.5 6h.01"/><path d="M3.5 12h.01"/><path d="M3.5 18h.01"/></svg>`;
}

/** 隐私隐藏图标（复用 Obsidian Lucide eye-off 路径） */
function eyeOffIcon(size = 16, extraClass = 'card-action-svg'): string {
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="${extraClass}"><path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/><path d="m2 2 20 20"/></svg>`;
}

/** 立体信封层叠背景 SVG（面片微色差 + 圆润倒三角翻盖 + feDropShadow 柔和向下投影） */
function envelopeCreaseSvg(compact = false, uid = 'e'): string {
  const safeId = String(uid || 'e').replace(/[^a-zA-Z0-9_-]/g, '');
  const fId = `env-sh-${safeId}`;
  if (compact) {
    return `<svg class="capture-envelope-bg" viewBox="0 0 240 44" preserveAspectRatio="none" aria-hidden="true"><defs><filter id="${fId}" x="-10%" y="-20%" width="120%" height="180%"><feDropShadow dx="0" dy="2" stdDeviation="2.5" style="flood-color:var(--env-sh-color,#7c562c);flood-opacity:var(--env-sh-opacity,0.14)"/></filter></defs><path class="env-bottom-face" d="M0,44 L94,20 Q120,14 146,20 L240,44 Z"/><path class="env-flap-face" d="M0,0 L240,0 L132,24 Q120,28 108,24 Z" filter="url(#${fId})"/></svg>`;
  }
  return `<svg class="capture-envelope-bg" viewBox="0 0 300 164" preserveAspectRatio="none" aria-hidden="true"><defs><filter id="${fId}" x="-10%" y="-15%" width="120%" height="150%"><feDropShadow dx="0" dy="3.5" stdDeviation="4.5" style="flood-color:var(--env-sh-color,#7c562c);flood-opacity:var(--env-sh-opacity,0.14)"/></filter></defs><path class="env-side-face" d="M0,0 L146,84 L0,164 Z"/><path class="env-side-face" d="M300,0 L154,84 L300,164 Z"/><path class="env-bottom-face" d="M0,164 L134,82 Q150,73 166,82 L300,164 Z"/><path class="env-seam-line" d="M0,164 L134,82 M300,164 L166,82" fill="none" stroke-width="1" vector-effect="non-scaling-stroke"/><path class="env-flap-face" d="M0,0 L300,0 L166,84 Q150,94 134,84 Z" filter="url(#${fId})"/><path class="env-flap-seam" d="M0,0 L134,84 Q150,94 166,84 L300,0" fill="none" stroke-width="1" vector-effect="non-scaling-stroke"/></svg>`;
}

/** 饱满同色系立体浮雕火漆蜡封印章 SVG：柔和有机蜡滴边 + 径向渐变 + 双色凹凸环 + 同色系浮雕弯月星芒 */
function waxSealSvg(size: number, uid: string): string {
  const safeId = String(uid || 's').replace(/[^a-zA-Z0-9_-]/g, '');
  const gOuter = `wax-rg-${safeId}`;
  const gInner = `wax-in-${safeId}`;
  const waxPath = 'M32 3.4C38.5 2.8 44.2 5.4 48.8 9.2C53.4 13.0 58.6 17.8 59.8 24.2C61.0 30.6 59.6 37.2 57.6 43.2C55.6 49.2 51.6 55.4 45.4 58.2C39.2 61.0 32.6 59.6 26.2 59.8C19.8 60.0 13.0 57.6 8.8 52.4C4.6 47.2 3.4 40.4 3.4 33.8C3.4 27.2 4.6 19.8 8.8 14.4C13.0 9.0 19.2 5.6 25.6 4.2C27.8 3.7 29.9 3.6 32 3.4Z';
  const moonPath = 'M30.8 20.6A11.2 11.2 0 1 0 41.6 35.8A8.6 8.6 0 1 1 30.8 20.6Z';
  const starPath = 'M41.2 19.8L42.5 23.1L45.8 24.4L42.5 25.7L41.2 29.0L39.9 25.7L36.6 24.4L39.9 23.1Z';
  return `<svg class="capture-wax-svg" viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><defs><radialGradient id="${gOuter}" cx="35%" cy="30%" r="70%"><stop offset="0%" style="stop-color:var(--wax-hi-c,#e89b6b)"/><stop offset="56%" style="stop-color:var(--wax-mid-c,#c97240)"/><stop offset="100%" style="stop-color:var(--wax-edge-c,#9a4a22)"/></radialGradient><radialGradient id="${gInner}" cx="62%" cy="64%" r="68%"><stop offset="0%" style="stop-color:var(--wax-in-hi,#d98452)"/><stop offset="100%" style="stop-color:var(--wax-in-lo,#b35c2e)"/></radialGradient></defs><path d="${waxPath}" fill="url(#${gOuter})" stroke="var(--wax-rim,rgba(255,222,196,0.34))" stroke-width="1"/><circle cx="32" cy="32" r="21.5" fill="url(#${gInner})" stroke="var(--wax-groove-dark,rgba(110,44,14,0.44))" stroke-width="1.6"/><circle cx="32" cy="32" r="20" fill="none" stroke="var(--wax-groove-light,rgba(252,208,176,0.38))" stroke-width="1"/><g transform="translate(0.9,1.0)" fill="var(--wax-emb-shadow,rgba(104,40,12,0.52))"><path d="${moonPath}"/><path d="${starPath}"/></g><g transform="translate(-0.7,-0.7)" fill="var(--wax-emb-highlight,rgba(248,198,162,0.58))"><path d="${moonPath}"/><path d="${starPath}"/></g><g fill="var(--wax-emb-body,#df8e5e)"><path d="${moonPath}"/><path d="${starPath}"/></g></svg>`;
}

/** 只保留颜色 / 底色 / 字号 / 对齐 / 块级展示这几种安全声明，兼容 Word 的 background / mso-highlight / 命名颜色 / pt 字号 */
export function sanitizeStudioInlineStyle(style: string): string {
  const safeColor = (val: string) =>
    /^#[0-9a-f]{3,8}$/i.test(val)
    || /^(rgb|hsl)a?\([\d\s.,%]+\)$/i.test(val)
    || (/^[a-z]{3,20}$/i.test(val) && !/^(none|inherit|initial|unset|revert|transparent|auto)$/i.test(val));

  const safeValue = (prop: string, val: string) => {
    if (/^display$/i.test(prop)) return /^block$/i.test(val);
    if (/^text-align$/i.test(prop)) return /^(left|center|right|justify)$/i.test(val);
    if (/^font-size$/i.test(prop)) return /^\d{1,3}(\.\d+)?(px|pt)$/i.test(val);
    return safeColor(val);
  };

  const out: string[] = [];
  let hasBgColor = false;
  let fallbackBg = '';

  for (const rawDecl of String(style || '').split(';')) {
    const decl = rawDecl.trim();
    if (!decl) continue;
    const idx = decl.indexOf(':');
    if (idx < 0) continue;
    let prop = decl.slice(0, idx).trim().toLowerCase();
    let val = decl.slice(idx + 1).trim();

    if (prop === 'mso-highlight' || prop === 'background') {
      const colorToken = val.match(/#[0-9a-f]{3,8}|(?:rgb|hsl)a?\([^)]+\)|[a-z]{3,20}/i)?.[0] || '';
      if (colorToken && safeColor(colorToken)) {
        fallbackBg = colorToken;
      }
      continue;
    }

    if (!/^(color|background-color|font-size|text-align|display)$/i.test(prop)) continue;
    if (prop === 'font-size' && /^\d{1,3}(\.\d+)?pt$/i.test(val)) {
      const pt = parseFloat(val);
      val = `${Math.round(pt * 1.333)}px`;
    }
    if (!safeValue(prop, val)) continue;
    if (prop === 'background-color') hasBgColor = true;
    out.push(`${prop}: ${val}`);
  }

  if (!hasBgColor && fallbackBg) {
    out.push(`background-color: ${fallbackBg}`);
  }
  return out.join('; ');
}

const DANGEROUS_URL_ATTRS = new Set(['href', 'src', 'xlink:href', 'action', 'formaction']);

function isUnsafeUrlValue(val: string): boolean {
  const normalized = String(val || '').replace(/[\u0000-\u001F\u007F\s]+/g, '').toLowerCase();
  return normalized.startsWith('javascript:')
    || normalized.startsWith('vbscript:')
    || normalized.startsWith('data:');
}

function sanitizeDomSubtree(root: HTMLElement, stripEditorMeta = false): void {
  root.querySelectorAll('script, style, iframe, object, embed, applet, svg, math, template, form, textarea, base, link, meta, noscript').forEach((n) => n.remove());
  root.querySelectorAll('*').forEach((node) => {
    const attrs = Array.from(node.attributes);
    for (const attr of attrs) {
      const name = attr.name.toLowerCase();
      if (name.startsWith('on') || name === 'srcdoc') {
        node.removeAttribute(attr.name);
      } else if (DANGEROUS_URL_ATTRS.has(name) && isUnsafeUrlValue(attr.value)) {
        node.removeAttribute(attr.name);
      } else if (stripEditorMeta && (name === 'id' || name === 'contenteditable')) {
        node.removeAttribute(attr.name);
      } else if (name === 'style') {
        const safe = sanitizeStudioInlineStyle(attr.value);
        if (safe) node.setAttribute('style', safe);
        else node.removeAttribute('style');
      } else if (stripEditorMeta && name === 'class') {
        if (attr.value !== 'studio-mark') node.removeAttribute('class');
      }
    }
  });
}

export function renderNoteBodyToLiveHtml(body: string): string {
  if (!body) return '';
  // 原样保真策略：
  // 1. 已是富文本 HTML 时仅剔除 Word 元数据块与脚本/事件注入等危险节点，保留用户排版与安全样式；
  // 2. 纯文本（含历史笔记或手打账目/符号）仅转义并保留原有换行，绝不把 *、-、1.、# 自动转成星号/列表/斜体。
  if (/<(?:p|div|br|ul|ol|li|h[1-6]|blockquote|pre|table|strong|b|em|i|u|s|del|mark|span|code)\b/i.test(body)) {
    const cleaned = stripWordMetadataBlocks(body);
    if (typeof DOMParser !== 'undefined') {
      try {
        const doc = new DOMParser().parseFromString(cleaned, 'text/html');
        sanitizeDomSubtree(doc.body, false);
        return doc.body.innerHTML;
      } catch (_) {}
    }
    return cleaned;
  }
  return esc(body).replace(/\n/g, '<br>');
}

/**
 * 加载旧手稿时，顺手清理正文 HTML 里残留的 Word / WPS 配置块
 * （条件注释、<xml>、<style>、<script>、<head>、<title>、<noscript>、
 *  StartFragment/EndFragment、Office 命名空间标签），
 * 保留正文段落与高亮/颜色等正常排版，避免旧垃圾数据长期留在存储与编辑器里。
 */
export function stripWordMetadataBlocks(html: string): string {
  let out = String(html || '');
  if (!out) return '';
  out = out
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<xml[\s>][\s\S]*?<\/xml\s*>/gi, '')
    .replace(/<style\b[\s\S]*?<\/style\s*>/gi, '')
    .replace(/<script\b[\s\S]*?<\/script\s*>/gi, '')
    .replace(/<head\b[\s\S]*?<\/head\s*>/gi, '')
    .replace(/<title\b[\s\S]*?<\/title\s*>/gi, '')
    .replace(/<noscript\b[\s\S]*?<\/noscript\s*>/gi, '')
    .replace(/<\/?[a-z]+:[^>]*>/gi, '');
  return out;
}

/**
 * 原样保真提取富文本 HTML：只剔除危险标签与不安全属性，
 * 100% 保留用户输入的每一行换行、符号（* / - / 1. / #）以及主动通过工具栏设置的富文本格式。
 */
export function extractPreservedRichHtml(el: HTMLElement): string {
  const clone = el.cloneNode(true) as HTMLElement;
  sanitizeDomSubtree(clone, true);
  const textOnly = (clone.textContent || '').replace(/\u200B/g, '').trim();
  if (!textOnly && !clone.querySelector('img, hr, table')) return '';
  return clone.innerHTML;
}

export function extractPlainTextFromEditor(el: HTMLElement): string {
  const clone = el.cloneNode(true) as HTMLElement;
  // 删除非正文节点：Office XML / style / script / head / meta / link / title / noscript
  clone.querySelectorAll('xml, style, script, head, meta, link, title, noscript').forEach((n) => n.remove());
  // 删除所有 HTML 注释节点（含 Word 条件注释、Start/EndFragment）
  const walk = (root: Node) => {
    Array.from(root.childNodes).forEach((node) => {
      if (node.nodeType === Node.COMMENT_NODE) {
        node.remove();
        return;
      }
      if (node.nodeType === 1) {
        const tag = (node as HTMLElement).tagName;
        // 清理带命名空间的 Office XML 标签（w:* / o:* / m:* / v:*）
        if (tag.includes(':')) {
          node.remove();
          return;
        }
        walk(node);
      }
    });
  };
  walk(clone);
  clone.querySelectorAll('br').forEach(br => br.replaceWith('\n'));
  clone.querySelectorAll('div, p, li, h1, h2, h3, h4, blockquote').forEach(node => {
    node.replaceWith('\n' + (node.textContent || ''));
  });
  return (clone.textContent || '').replace(/\r/g, '').replace(/\n{3,}/g, '\n\n').replace(/^\n+/, '').trimEnd();
}

/**
 * 创作空间字数统计：参考 Word「字符数（不计空格）」。
 * 只统计正文纯文本（富文本先提取纯文本、剔除 HTML 标签），
 * 剔除所有空白字符（空格 / 制表符 / 换行 / 全角空格等 \s），
 * 数学上严格满足：总计 = 文字 + 符号。
 *   文字 = 汉字/英文字母/数字（Unicode \p{L}\p{N}，Array.from 正确按码点切分，含 Emoji 不会被拆坏）
 *   符号 = 总非空字符数 - 文字数
 */
export function countStudioWords(text: string): { total: number; letters: number; symbols: number } {
  const clean = String(text || '').replace(/\s+/gu, '');
  const chars = Array.from(clean);
  let letters = 0;
  const re = /[\p{L}\p{N}]/u;
  for (const ch of chars) {
    if (re.test(ch)) letters += 1;
  }
  return { total: chars.length, letters, symbols: chars.length - letters };
}

/**
 * 读取当前创作空间正文并刷新字数统计栏。
 * 返回是否找到了字数统计元素（供调用方判断当前是否在创作空间视图）。
 */
export function updateStudioWordCount(rootEl: HTMLElement): boolean {
  const counter = rootEl.querySelector<HTMLElement>('[data-studio-word-count]');
  if (!counter) return false;
  const body = rootEl.querySelector<HTMLElement>('.capture-studio .studio-paper-body.studio-live-editor');
  const text = body ? extractPlainTextFromEditor(body) : '';
  const { total, letters, symbols } = countStudioWords(text);
  counter.textContent = `共 ${total} 字（文字 ${letters} · 符号 ${symbols}）`;
  return true;
}

/**
 * 列表/卡片摘要：去掉行内 HTML 与 Markdown 记号，只留干净的文字。
 * （正文里允许 <span style="..."> 承载颜色/对齐，直接截断会把标签漏到摘要上）
 */
export function capturePreviewText(raw: string, limit: number): string {
  return stripRichMarkup(raw)
    .replace(/\u00a0/g, ' ')
    .replace(/^\s*[-*—]\s+/gm, '')
    .replace(/^\s*\d+[.)、]\s*/gm, '')
    .replace(/^\s*#{1,6}\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, limit);
}

export function renderCaptureStudio(allNotes: any[], query: string, ctx: ViewContext): string {
  const { st, getNoteCategory } = ctx;
  const filteredNotes = allNotes.filter((n: any) => {
    if (query && n.hidden) return false;
    return matchesCaptureSearch(n.title, n.body, query);
  });
  // 未隐藏手稿：置顶优先，其余保持原序；隐藏手稿统一沉底排在手稿库最底部
  const visibleNotes = filteredNotes.filter((n: any) => !n.hidden);
  const hiddenNotes = filteredNotes.filter((n: any) => !!n.hidden);
  const visibleMatches = [...visibleNotes.filter((n: any) => n.pinned), ...visibleNotes.filter((n: any) => !n.pinned)];
  const matches = [...visibleMatches, ...hiddenNotes];
  // 手稿库宽度：拖动两栏之间的竖线可调整；未拖动过时保持原来的自适应栅格
  const savedWidth = Math.round(Number(st.studioListWidth) || 0);
  const listWidth = savedWidth ? Math.max(212, Math.min(560, savedWidth)) : 0;
  const isPhoneMode = typeof document !== 'undefined' && document.body.classList.contains('sb-phone-mode');
  const isTabletMode = typeof document !== 'undefined' && document.body.classList.contains('sb-tablet-mode');
  const allHidden = false;
  // 右侧编辑器只允许加载未隐藏手稿；全部隐藏或刚取消隐藏防误触（'__none__'）时返回 null 显示空态，严禁残留隐私正文
  const note = st.selectedNote === '__none__'
    ? null
    : (isPhoneMode
      ? (st.selectedNote ? (visibleMatches.find((n: any) => n.id === st.selectedNote) || null) : null)
      : (visibleMatches.find((n: any) => n.id === st.selectedNote) || visibleMatches[0] || null));
  const isListCollapsed = !isPhoneMode && !!st.studioListCollapsed;
  const noteHidden = false;
  // 上一篇 / 下一篇：仅在未隐藏手稿间翻页，防止翻入隐藏内容
  const noteIndex = note ? visibleMatches.findIndex((n: any) => n.id === note.id) : -1;
  const canPrev = noteIndex > 0;
  const canNext = noteIndex >= 0 && noteIndex < visibleMatches.length - 1;
  return `
    <div class="glow-card capture-studio${isListCollapsed ? ' is-list-collapsed' : ''}${allHidden ? ' is-all-hidden' : ''}" data-variant="section"${listWidth ? ` style="--studio-list-w:${listWidth}px"` : ''}>
      <!-- 左侧手稿库列表 -->
      <aside class="capture-studio-list" aria-label="创作记录列表">
        <div class="capture-studio-list-head">
          <div class="studio-list-title-row">
            <span class="studio-list-icon" aria-hidden="true">✦</span>
            <div class="studio-list-heading">
              <h3>手稿库 <span class="glow-tag studio-badge-count" data-variant="neutral" data-size="sm">${matches.length}</span></h3>
            </div>
            ${!isPhoneMode ? `<button type="button" class="gradient-glow-btn studio-list-collapse-btn" data-variant="secondary" data-size="sm" data-particle="off" data-toggle-studio-list aria-label="收起手稿库" title="收起手稿库"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="9" y1="4" x2="9" y2="20"/><polyline points="15 9 12 12 15 15"/></svg></button>` : ''}
          </div>
        </div>
        <div class="capture-studio-items">
          ${matches.map((n: any) => {
            const itemCat = getNoteCategory(n);
            const title = captureDisplayTitle(n).replace(/^(?:创作|灵感|工作)\s*·\s*/, '').trim() || '未命名记录';
            const date = new Date(n.updated || Date.now()).toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' });
            const isItemCreation = itemCat === '创作';
            const isSelected = note?.id === n.id;
            const snippet = capturePreviewText(n.body || '', 48);
            const itemHidden = !!n.hidden;

            if (itemHidden) {
              return `
                <div role="button" tabindex="0" class="glow-card capture-studio-item is-hidden-card is-envelope-seal-card" data-variant="item" data-hover="none" data-unhide-capture="${esc(n.id)}" title="点击取消隐藏" aria-label="点击取消隐藏">
                  ${envelopeCreaseSvg(true, `st-${n.id}`)}
                  <span class="capture-wax-seal is-mini" aria-hidden="true">${waxSealSvg(28, `st-${n.id}`)}</span>
                  <span class="hidden-card-badge ${isItemCreation ? 'is-creation' : 'is-inspiration'}" aria-hidden="true">${isItemCreation ? '创作' : '灵感'}</span>
                </div>
              `;
            }

            return `
              <div role="button"${isPhoneMode ? '' : ' tabindex="0"'} class="glow-card capture-studio-item ${isItemCreation ? 'is-creation' : 'is-inspiration'} ${isSelected ? 'is-selected' : ''} ${itemHidden ? 'is-private' : ''} ${n.pinned ? 'is-pinned' : ''}" data-variant="item" data-hover="border" data-select-note="${esc(n.id)}">
                <div class="capture-studio-item-top">
                  <span class="capture-studio-item-name ${itemHidden ? 'is-hidden' : ''}">${itemHidden ? `<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="10" width="16" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg><span>已隐藏</span>` : (/^(?:（演示）|\(演示\)|演示\s+)/.test(title) ? `<span class="demo-prefix-red">（演示）</span>${esc(title.replace(/^(?:（演示）|\(演示\)|演示\s+)/, ''))}` : esc(title))}</span>
                  <button type="button" class="gradient-glow-btn studio-item-pin-btn${n.pinned ? ' is-on' : ''}" data-variant="ghost" data-size="sm" data-particle="off" data-pin-note="${esc(n.id)}" title="${n.pinned ? '取消置顶' : '置顶'}" aria-label="${n.pinned ? '取消置顶' : '置顶'}" aria-pressed="${n.pinned ? 'true' : 'false'}"><svg viewBox="0 0 24 24" width="13" height="13" fill="${n.pinned ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 17v5"/><path d="M9 3h6l-1 6 3 3v2H7v-2l3-3-1-6Z"/></svg></button>
                  ${isPhoneMode && !itemHidden ? `<span class="glow-tag studio-item-cat-pill ${isItemCreation ? 'is-creation' : 'is-inspiration'}" data-variant="${isItemCreation ? 'coral' : 'warm'}" data-size="sm">${isItemCreation ? `${editPencilIcon()} 创作` : '✧ 灵感'}</span>` : ''}
                </div>
                ${!itemHidden && snippet ? `<div class="capture-studio-item-snippet">${esc(snippet)}</div>` : ''}
                <div class="capture-studio-item-meta">
                  <div class="studio-item-meta-left">
                    ${glowButton({
                      variant: 'ghost',
                      size: 'sm',
                      particle: 'off',
                      extraClass: 'studio-item-more-btn',
                      title: '快捷操作',
                      ariaLabel: '快捷操作',
                      dataAttrs: { 'studio-item-menu': String(n.id) },
                      icon: '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" stroke="none" aria-hidden="true"><circle cx="5.5" cy="12" r="1.75"/><circle cx="12" cy="12" r="1.75"/><circle cx="18.5" cy="12" r="1.75"/></svg>',
                    })}
                  </div>
                  <time class="studio-item-date">${esc(date)}</time>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </aside>

      <!-- 可拖拽的竖线：左右拖动改手稿库宽度（双击复位） -->
      <div class="capture-studio-resizer" data-studio-resizer role="separator" aria-orientation="vertical" aria-label="左右拖动调整手稿库宽度，双击复位" tabindex="0" title="拖动调整宽度 · 双击复位"></div>

      <!-- 右侧沉浸书写稿纸区 (去除双层灰色边框，呈现纯净温润稿纸) -->
      <section class="capture-studio-editor" data-note-id="${note ? esc(note.id) : ''}"${isPhoneMode && !note ? ' style="display:none !important"' : ''}>
        ${note ? `
          ${allHidden ? '' : `<div class="studio-editor-head">
            <div class="studio-editor-nav" role="group" aria-label="手稿翻页">
              ${glowButton({
                variant: 'secondary',
                size: 'sm',
                particle: 'off',
                extraClass: 'studio-nav-btn',
                disabled: !canPrev,
                title: '上一篇手稿',
                ariaLabel: '上一篇手稿',
                dataAttrs: { 'studio-nav': 'prev' },
                icon: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="14.5 5.5 8 12 14.5 18.5"/></svg>',
              })}
              ${glowButton({
                variant: 'secondary',
                size: 'sm',
                particle: 'off',
                extraClass: 'studio-nav-btn',
                disabled: !canNext,
                title: '下一篇手稿',
                ariaLabel: '下一篇手稿',
                dataAttrs: { 'studio-nav': 'next' },
                icon: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9.5 5.5 16 12 9.5 18.5"/></svg>',
              })}
            </div>
            ${isListCollapsed ? `<button type="button" class="gradient-glow-btn studio-list-expand-btn" data-variant="secondary" data-size="sm" data-particle="off" data-toggle-studio-list aria-label="展开手稿库" title="展开手稿库"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="9" y1="4" x2="9" y2="20"/><polyline points="13 9 16 12 13 15"/></svg><span>手稿库 (${matches.length})</span></button>` : ''}
            <div class="studio-editor-head-right">
              <div class="studio-editor-actions">
                ${glowButton({
                  variant: 'secondary',
                  size: 'sm',
                  particle: 'off',
                  extraClass: 'capture-action-link is-icon-btn is-hide',
                  title: '隐藏此手稿',
                  ariaLabel: '隐藏此手稿',
                  dataAttrs: { 'hide-capture': String(note.id) },
                  icon: eyeOffIcon(15, 'card-action-svg'),
                })}
                ${glowButton({
                  variant: 'secondary',
                  size: 'sm',
                  particle: 'off',
                  extraClass: 'capture-action-link is-icon-btn is-convert',
                  title: '转为待办',
                  ariaLabel: '转为待办',
                  dataAttrs: { 'capture-to-task': String(note.id) },
                  icon: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M3.5 6h.01"/><path d="M3.5 12h.01"/><path d="M3.5 18h.01"/></svg>',
                })}
                ${glowButton({
                  variant: 'secondary',
                  size: 'sm',
                  particle: 'off',
                  extraClass: 'capture-action-link is-icon-btn is-copy',
                  title: '复制',
                  ariaLabel: '复制',
                  dataAttrs: { 'copy-capture': String(note.id) },
                  icon: copyDuplicateIcon(),
                })}
                ${glowButton({
                  variant: 'secondary',
                  size: 'sm',
                  particle: 'off',
                  extraClass: 'capture-action-link is-icon-btn is-delete',
                  title: '删除',
                  ariaLabel: '删除',
                  dataAttrs: { 'delete-capture': String(note.id) },
                  icon: deleteCloseIcon(),
                })}
              </div>
            </div>
          </div>`}

          <div class="studio-manuscript-paper ${noteHidden ? 'is-private' : ''}"${noteHidden ? ' style="width:100% !important;align-self:stretch !important;flex:1 1 auto !important;min-height:62vh !important;padding:0 !important;border:none !important;background:transparent !important;box-shadow:none !important;display:flex !important;align-items:center !important;justify-content:center !important;"' : ''}>
            <div class="studio-title-field">
              <span class="studio-field-label">标题</span>
              ${isPhoneMode || isTabletMode ? `
                <div class="studio-title-scroll">
                  <div class="studio-title-sizer">
                    <span class="studio-title-mirror" aria-hidden="true">${esc(captureDisplayTitle(note) || '在此输入手稿标题…')}</span>
                    <input id="capture-studio-title" class="studio-paper-title" data-studio-note="${esc(note.id)}" data-editor-title value="${esc(captureDisplayTitle(note))}"${note.titleAlign && note.titleAlign !== 'left' ? ` style="text-align:${esc(note.titleAlign)}"` : ''} placeholder="在此输入手稿标题…" maxlength="120" autocomplete="off">
                  </div>
                </div>
              ` : `
                <input id="capture-studio-title" class="studio-paper-title" data-studio-note="${esc(note.id)}" data-editor-title value="${esc(captureDisplayTitle(note))}"${note.titleAlign && note.titleAlign !== 'left' ? ` style="text-align:${esc(note.titleAlign)}"` : ''} placeholder="在此输入手稿标题…" maxlength="120" autocomplete="off">
              `}
            </div>
            <div class="studio-body-field">
              <div class="studio-body-heading">
                <span class="studio-field-label">正文</span>
              </div>
              <div class="studio-toolbar-sticky-sentinel" aria-hidden="true"></div>
              <div class="studio-toolbar-top-mask" aria-hidden="true"></div>
              <div class="studio-markdown-toolbar" role="toolbar" aria-label="正文格式">
                <!-- 第一组：高频字体与填充 -->
                <span class="studio-split-group" data-studio-split="highlight"><button type="button" class="studio-tool-btn studio-tool-palette-btn studio-split-main" data-studio-color="highlight" title="高亮：直接套用当前颜色（⇧⌘/Ctrl+Shift+H）" aria-label="套用当前高亮颜色"><span class="studio-split-icon">${studioIcon('highlightColor')}</span><span class="studio-color-chip" style="--chip:${esc(st.studioHighlightColor || '#ffff00')}" aria-hidden="true"></span></button><button type="button" class="studio-tool-btn studio-split-caret-btn" data-studio-color-menu="highlight" title="选择高亮颜色" aria-label="选择高亮颜色"><span class="studio-tool-caret" aria-hidden="true"></span></button></span>
                <span class="studio-split-group" data-studio-split="text"><button type="button" class="studio-tool-btn studio-tool-palette-btn studio-split-main" data-studio-color="text" title="文字颜色：直接套用当前颜色" aria-label="套用当前文字颜色"><span class="studio-split-icon">${studioIcon('textColor')}</span><span class="studio-color-chip" style="--chip:${esc(st.studioTextColor || '#c00000')}" aria-hidden="true"></span></button><button type="button" class="studio-tool-btn studio-split-caret-btn" data-studio-color-menu="text" title="选择文字颜色" aria-label="选择文字颜色"><span class="studio-tool-caret" aria-hidden="true"></span></button></span>
                <button type="button" class="studio-tool-btn" data-studio-format="bold" title="加粗（⌘/Ctrl+B）" aria-label="加粗">${studioIcon('bold')}</button>
                <button type="button" class="studio-tool-btn" data-studio-font="-1" title="字号减小（⌘/Ctrl+Shift+,）" aria-label="字号减小">${studioIcon('fontDown')}</button>
                <button type="button" class="studio-tool-btn" data-studio-font="1" title="字号增大（⌘/Ctrl+Shift+.）" aria-label="字号增大">${studioIcon('fontUp')}</button>
                <button type="button" class="studio-tool-btn" data-studio-format="italic" title="斜体（⌘/Ctrl+I）" aria-label="斜体">${studioIcon('italic')}</button>
                <button type="button" class="studio-tool-btn" data-studio-format="underline" title="下划线（⌘/Ctrl+U）" aria-label="下划线">${studioIcon('underline')}</button>
                <button type="button" class="studio-tool-btn is-group-end" data-studio-format="strike" title="删除线（⇧⌘/Ctrl+Shift+X）" aria-label="删除线">${studioIcon('strike')}</button>
                <!-- 第二组：标题与对齐布局 -->
                <button type="button" class="studio-tool-btn" data-studio-format="heading" title="标题（⌥⌘/Ctrl+Alt+1）" aria-label="标题">${studioIcon('heading')}</button>
                <button type="button" class="studio-tool-btn" data-studio-format="alignLeft" title="左对齐（⇧⌘/Ctrl+Shift+L）" aria-label="左对齐">${studioIcon('alignLeft')}</button>
                <button type="button" class="studio-tool-btn" data-studio-format="alignCenter" title="居中（⇧⌘/Ctrl+Shift+E）" aria-label="居中">${studioIcon('alignCenter')}</button>
                <button type="button" class="studio-tool-btn is-group-end" data-studio-format="alignRight" title="右对齐（⇧⌘/Ctrl+Shift+R）" aria-label="右对齐">${studioIcon('alignRight')}</button>
                <!-- 第三组：剪贴板与撤销 -->
                <button type="button" class="studio-tool-btn" data-studio-format="copy" title="复制（⌘/Ctrl+C）" aria-label="复制">${studioIcon('copy')}</button>
                <button type="button" class="studio-tool-btn" data-studio-format="paste" title="粘贴（⌘/Ctrl+V）" aria-label="粘贴">${studioIcon('paste')}</button>
                <button type="button" class="studio-tool-btn" data-studio-format="cut" title="剪切（⌘/Ctrl+X）" aria-label="剪切">${studioIcon('cut')}</button>
                <button type="button" class="studio-tool-btn" data-studio-format="undo" title="撤销（⌘/Ctrl+Z）" aria-label="撤销">${studioIcon('undo')}</button>
                <button type="button" class="studio-tool-btn is-group-end" data-studio-format="redo" title="重做（⇧⌘/Ctrl+Y）" aria-label="重做">${studioIcon('redo')}</button>
                <!-- 第四组：扩展排版与清理 -->
                <button type="button" class="studio-tool-btn" data-studio-format="list" title="项目符号列表（⇧⌘/Ctrl+Shift+8）" aria-label="项目符号列表">${studioIcon('list')}</button>
                <button type="button" class="studio-tool-btn" data-studio-format="ordered" title="编号列表（⇧⌘/Ctrl+Shift+7）" aria-label="编号列表">${studioIcon('ordered')}</button>
                <button type="button" class="studio-tool-btn" data-studio-format="checkbox" title="插入待办勾选框" aria-label="待办勾选框">${studioIcon('checkbox')}</button>
                <button type="button" class="studio-tool-btn" data-studio-format="quote" title="引用块（⇧⌘/Ctrl+Shift+9）" aria-label="引用块">${studioIcon('quote')}</button>
                <button type="button" class="studio-tool-btn" data-studio-format="hr" title="插入水平分割线" aria-label="分割线">${studioIcon('hr')}</button>
                <button type="button" class="studio-tool-btn" data-studio-format="code" title="行内代码（</>）" aria-label="行内代码">${studioIcon('code')}</button>
                <button type="button" class="studio-tool-btn" data-studio-format="selectAll" title="全选正文（⌘/Ctrl+A）" aria-label="全选正文">${studioIcon('selectAll')}</button>
                <button type="button" class="studio-tool-btn studio-painter-btn" data-studio-painter title="格式刷：光标放到带格式的文字上点一下取格式，再选中目标文字即可套用（再点一次取消）" aria-label="格式刷">${studioIcon('painter')}</button>
                <button type="button" class="studio-tool-btn studio-toolbar-clear" data-studio-format="clear" title="清除格式（⌘/Ctrl+\\）" aria-label="清除格式">${studioIcon('clear')}</button>
                <!-- 仅手机 / 平板显示的「收起键盘」专属按钮（手机端 sticky 固定最右侧） -->
                <button type="button" class="studio-tool-btn studio-hide-kb-btn" data-studio-hide-keyboard title="收起键盘" aria-label="收起键盘">${studioIcon('hideKeyboard')}</button>
              </div>
              <div id="capture-studio-body" class="studio-paper-body studio-live-editor" contenteditable="true" data-studio-note="${esc(note.id)}" data-editor-body role="textbox" aria-multiline="true" spellcheck="false" placeholder="从这里静心落笔，沉淀你的长文构思、剧本心路或落地方案…">${renderNoteBodyToLiveHtml(note.body || '')}</div>
            </div>
            <div class="studio-word-count" data-studio-word-count aria-live="polite">共 0 字（文字 0 · 符号 0）</div>
          </div>
        ` : (isPhoneMode ? '' : `
          <div class="capture-studio-editor-empty">
            <span class="empty-sparkle">✦</span>
            <h3>沉浸手稿创作台</h3>
            <p>从左侧手稿库选择一篇记录，或直接新建开始挥洒。</p>
          </div>
        `)}
      </section>
    </div>
  `;
}

export function renderCapturePage(ctx: ViewContext): string {
  const { st, getNoteCategory } = ctx;
  const allNotes = st.notes || [];
  const isPhoneMode = typeof document !== 'undefined' && document.body.classList.contains('sb-phone-mode');
  const isTabletMode = typeof document !== 'undefined' && document.body.classList.contains('sb-tablet-mode');
  let filter = isPhoneMode ? 'studio' : (st.captureFilter || 'all');
  if (!['all', 'creation', 'inspiration', 'studio'].includes(filter)) {
    filter = (filter === '手稿' || filter === '创作') ? 'creation' : (filter === '灵感' ? 'inspiration' : 'all');
  }
  const query = (st.captureSearchQuery || '').trim().toLowerCase();

  const countCreation = allNotes.filter(n => getNoteCategory(n) === '创作').length;
  const countInspiration = allNotes.filter(n => getNoteCategory(n) === '灵感').length;
  const allNotesHidden = false;

  const matchedNotes = allNotes.filter((n: any) => {
    const cat = getNoteCategory(n);
    const matchCat = filter === 'all'
      || (filter === 'creation' && cat === '创作')
      || (filter === 'inspiration' && cat === '灵感');
    if (!matchCat) return false;
    if (query && n.hidden) return false;
    return matchesCaptureSearch(n.title, n.body, query);
  });
  // 隐藏条目自动沉底排在所有未隐藏卡片之后（保持各自原时间顺序）
  const notes = [
    ...matchedNotes.filter((n: any) => !n.hidden),
    ...matchedNotes.filter((n: any) => !!n.hidden),
  ];

  return `
    <div class="wp-capture-wrap">
      <div class="capture-page ${filter === 'studio' ? 'is-studio-page' : ''}">
        <!-- 统一整体大框内的头部区（与下方手稿库+编辑区共用同一外框与暖白底色） -->
        <div class="capture-top-card">
          <header class="capture-page-header"${isTabletMode ? ' style="display:grid !important;grid-template-columns:minmax(0,1fr) auto !important;align-items:start !important;gap:12px !important;flex-wrap:nowrap !important;"' : ''}>
            <div class="capture-page-heading"${isTabletMode ? ' style="min-width:0 !important;flex:none !important;"' : ''}>
              <span class="capture-eyebrow">INSPIRATION & CREATIVE HUB · 灵感汇流</span>
              <div class="capture-heading-line">
                <h2>灵感创作${allNotesHidden ? '' : ` <span class="glow-tag capture-total-badge" data-variant="neutral" data-size="md">${allNotes.length}</span>`}</h2>
                ${isPhoneMode ? `<div class="capture-heading-actions"><button type="button" class="gradient-glow-btn capture-quick-new capture-header-new" data-variant="primary" data-size="sm" data-particle="auto" data-capture-studio-new title="新建创作手稿">＋ 新建</button></div>` : ''}
              </div>
              <p>把一闪而过的念头留住，再慢慢变成作品与行动。</p>
            </div>
            <div class="capture-header-right"${isTabletMode ? ' style="margin:0 !important;align-self:start !important;width:auto !important;flex:none !important;"' : ''}>
              <div class="capture-search-wrap"${isTabletMode ? ' style="width:180px !important;max-width:180px !important;flex:0 0 180px !important;"' : ''}>
                <input type="text" class="capture-search-input glow-input" data-capture-search aria-label="搜索灵感内容" placeholder="搜索灵感内容…" value="${esc(st.captureSearchQuery || '')}">
                ${st.captureSearchQuery ? `<button type="button" class="search-clear-btn" data-clear-capture-search title="清空搜索" aria-label="清空搜索">×</button>` : ''}
              </div>
            </div>
          </header>

          <!-- 统一手账胶囊导航: 手机端仅保留创作空间，直接隐藏多余分类条 -->
          ${isPhoneMode ? '' : `
          <nav class="capture-section-tabs-bar" aria-label="灵感分类">
            ${renderGlowFilterBar({
              items: [
                { id: 'all', label: '全部', tone: 'all', count: allNotesHidden ? null : allNotes.length, extraClass: 'capsule-tab-item' },
                { id: 'creation', label: '创作', tone: 'coral', icon: editPencilIcon(), count: allNotesHidden ? null : countCreation, extraClass: 'capsule-tab-item' },
                { id: 'inspiration', label: '灵感', tone: 'warm', icon: '✧', count: allNotesHidden ? null : countInspiration, extraClass: 'capsule-tab-item' },
              ],
              activeId: filter,
              dataAttr: 'data-capture-filter',
              size: 'md',
              extraClass: 'segmented-capsule-bar capture-capsule-nav',
              ariaLabel: '灵感分类筛选',
              trailingHtml: `<button type="button" class="gradient-glow-btn capsule-tab-item capture-studio-tab ${filter === 'studio' ? 'active' : ''}" data-variant="filter" data-size="sm" data-particle="off" data-capture-filter="studio" title="进入沉浸式手稿创作空间"><span>✦ 创作空间</span></button>`,
            })}
            <div class="capture-tabs-right">
              <button type="button" class="gradient-glow-btn capture-quick-new" data-variant="primary" data-size="sm" data-particle="auto" data-capture-studio-new title="新建创作手稿">＋ 新建</button>
            </div>
          </nav>
          `}
        </div>

        <div class="capture-workspace">
          ${filter === 'studio' ? renderCaptureStudio(allNotes, query, ctx) : `
          <section class="capture-results-column">
            ${allNotesHidden ? `
              <div class="capture-list-all-hidden">
                <div class="capture-privacy-shield-zone">
                  <div class="privacy-shield-icon-mount" aria-hidden="true"><svg viewBox="0 0 24 24" width="38" height="38" fill="none" stroke="#2a233c" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><rect x="9" y="11" width="6" height="5" rx="1" fill="#fde047" stroke="#2a233c" stroke-width="1.6"/><path d="M10 11V9a2 2 0 1 1 4 0v2" stroke="#2a233c" stroke-width="1.6"/></svg></div>
                  <h3 class="privacy-shield-title">内容已全部隐藏</h3>
                  <button type="button" class="main-btn privacy-shield-action-btn" data-toggle-all-notes-visibility><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="margin-right:6px;"><path d="M2.5 12s3.3-6 9.5-6 9.5 6 9.5 6-3.3 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="2.7"/></svg>显示全部内容</button>
                </div>
              </div>
            ` : `
            <div class="capture-stream-list">
              ${notes.map((n: any) => {
                const cat = getNoteCategory(n);
                const isCreation = (cat === '创作');
                const dateStr = new Date(n.updated || Date.now()).toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
                const nHidden = !!n.hidden;
                if (nHidden) return `
                  <article role="button" tabindex="0" class="glow-card capture-compact-card is-hidden-card is-envelope-seal-card" data-variant="item" data-hover="none" data-unhide-capture="${esc(n.id)}" title="点击取消隐藏" aria-label="点击取消隐藏">
                    ${envelopeCreaseSvg(false, `cd-${n.id}`)}
                    <span class="capture-wax-seal" aria-hidden="true">${waxSealSvg(64, `cd-${n.id}`)}</span>
                    <span class="hidden-card-badge is-large ${isCreation ? 'is-creation' : 'is-inspiration'}" aria-hidden="true">${isCreation ? '创作' : '灵感'}</span>
                  </article>`;
                const cardTitle = captureDisplayTitle(n).replace(/^(?:创作|灵感|工作)\s*·\s*/, '').trim() || '未命名记录';
                const rawBodyPreview = capturePreviewText(n.body || '', 160);
                // 兼容未手动填写标题的历史条目：若正文摘要与自动提取的标题完全一致，不重复显示第二行
                const bodyPreview = rawBodyPreview && !(n.titleAuto !== false && rawBodyPreview === cardTitle)
                  ? rawBodyPreview
                  : '';
                return `
                  <article class="glow-card capture-compact-card capture-type-${isCreation ? 'creation' : 'inspiration'}" data-variant="item" data-hover="none" data-capture-id="${esc(n.id)}" tabindex="0">
                    <div class="capture-card-header-bar">
                      <div class="capture-meta-left">
                        <span class="glow-tag capture-stamp-badge ${isCreation ? 'is-creation' : 'is-inspiration'}" data-variant="${isCreation ? 'coral' : 'warm'}" data-size="sm">${isCreation ? `${editPencilIcon()} 创作` : '✧ 灵感'}</span>
                      </div>
                      <div class="capture-meta-right">
                        <time class="capture-card-time">${esc(dateStr)}</time>
                      </div>
                    </div>
                    <div class="capture-card-content">
                      <h4 class="capture-card-title">${esc(cardTitle)}</h4>
                      ${bodyPreview ? `<p class="capture-card-preview">${esc(bodyPreview)}</p>` : ''}
                    </div>
                    <!-- 底部操作栏依次为转为待办、编辑、复制和删除，统一接入 glowButton 组件。 -->
                    <div class="capture-card-actions">
                      <div class="capture-card-actions-left">
                        ${glowButton({
                          variant: 'ghost',
                          size: 'sm',
                          particle: 'off',
                          extraClass: 'capture-action-link is-convert',
                          title: '提取为今日待办事项',
                          ariaLabel: '转为待办',
                          dataAttrs: { 'capture-to-task': String(n.id) },
                          icon: `<span class="btn-icon">${convertToTaskIcon()}</span>`,
                        })}
                        ${glowButton({
                          variant: 'ghost',
                          size: 'sm',
                          particle: 'off',
                          extraClass: 'capture-action-link is-edit',
                          title: '编辑此记录',
                          ariaLabel: '编辑',
                          dataAttrs: { 'edit-capture': String(n.id) },
                          icon: `<span class="btn-icon">${editPencilIcon()}</span>`,
                        })}
                        ${glowButton({
                          variant: 'ghost',
                          size: 'sm',
                          particle: 'off',
                          extraClass: 'capture-action-link is-copy',
                          title: '复制此记录',
                          ariaLabel: '复制',
                          dataAttrs: { 'copy-capture': String(n.id) },
                          icon: `<span class="btn-icon">${copyDuplicateIcon()}</span>`,
                        })}
                        ${glowButton({
                          variant: 'ghost',
                          size: 'sm',
                          particle: 'off',
                          extraClass: 'capture-action-link is-hide',
                          title: '隐藏此条',
                          ariaLabel: '隐藏此条',
                          dataAttrs: { 'hide-capture': String(n.id) },
                          icon: `<span class="btn-icon">${eyeOffIcon(16, 'card-action-svg')}</span>`,
                        })}
                      </div>
                      <div class="capture-card-actions-right">
                        ${glowButton({
                          variant: 'ghost',
                          size: 'sm',
                          particle: 'off',
                          extraClass: 'capture-action-link is-delete',
                          title: '移到回收站',
                          ariaLabel: '删除',
                          dataAttrs: { 'delete-capture': String(n.id) },
                          icon: `<span class="btn-icon">${deleteCloseIcon()}</span>`,
                        })}
                      </div>
                    </div>
                  </article>`;
              }).join('') || `<div class="capture-empty-state ${query ? 'is-search-empty' : ''}"><span class="empty-sparkle" aria-hidden="true">${query ? '⌕' : '✧'}</span>${query ? '<h3>没有找到匹配内容</h3>' : ''}<p>${query ? `没有与“${esc(st.captureSearchQuery || '')}”相关的记录。试试其他关键词，或清空搜索。` : '在工作台首页随手写下第一条灵感或创作片段吧。'}</p>${query ? '<button type="button" class="capture-empty-clear" data-clear-capture-search>清空搜索</button>' : ''}</div>`}
            </div>
            `}
          </section>
          `}
        </div>
        ${st.captureModalMode ? (() => {
          const editing = st.captureModalMode === 'edit';
          const current = editing ? allNotes.find((n: any) => n.id === st.editingCaptureId) : null;
          if (editing && !current) return '';
          const category = current ? getNoteCategory(current) : (st.selectedCaptureTag === '创作' ? '创作' : '灵感');
          const titleVal = current?.titleAuto ? '' : (current?.title || '');
          return `<div class="glow-modal-backdrop capture-modal-backdrop" data-capture-modal-backdrop>
            <section class="glow-modal capture-modal" data-size="md" role="dialog" aria-modal="true" aria-labelledby="capture-modal-title" data-edit-category="${esc(category)}">
              <header class="glow-modal-head capture-modal-header"${isPhoneMode || isTabletMode ? '' : ' data-capture-modal-drag-handle'}>
                <div class="capture-modal-header-left">
                  <span class="capture-modal-header-icon" aria-hidden="true">✦</span>
                  <div class="capture-modal-heading-text">
                    <h3 id="capture-modal-title">${editing ? '编辑灵感记录' : '新建灵感 / 创作手稿'}</h3>
                    <p class="capture-modal-subtitle">沉淀瞬时灵感，记录点滴心流 · 支持沉浸扩写与任务联动</p>
                  </div>
                </div>
                <div class="capture-modal-header-right">
                  ${isPhoneMode || isTabletMode ? '' : '<span class="capture-modal-drag-pill" aria-hidden="true">⠿</span>'}
                  
                  <button type="button" class="glow-modal-close capture-modal-close-btn" data-cancel-edit-capture title="关闭 (Esc)">×</button>
                </div>
              </header>

              <div class="glow-modal-body capture-modal-body">
                <div class="capture-modal-cols">
                  <div class="capture-modal-col">
                    <div class="capture-modal-field">
                      <div class="capture-field-head">
                        <span class="capture-edit-label">选择分类</span>
                      </div>
                      <div class="capture-edit-category" role="group" aria-label="选择记录分类">
                        <button type="button" class="capture-edit-category-btn is-creation ${category === '创作' ? 'is-active' : ''}" data-capture-edit-category="创作" aria-pressed="${category === '创作'}">
                          <span class="cat-btn-icon">${editPencilIcon()}</span>
                          <span>创作</span>
                        </button>
                        <button type="button" class="capture-edit-category-btn is-inspiration ${category === '灵感' ? 'is-active' : ''}" data-capture-edit-category="灵感" aria-pressed="${category === '灵感'}">
                          <span class="cat-btn-icon">✧</span>
                          <span>灵感</span>
                        </button>
                      </div>
                    </div>

                    <div class="capture-modal-field">
                      <div class="capture-field-head">
                        <span class="capture-edit-label">标题（可选）</span>
                        <span class="capture-field-hint">留空将自动提取首句</span>
                      </div>
                      <input name="edit-title" class="glow-input capture-modal-title-input" placeholder="输入灵感主题或手稿标题…" value="${esc(titleVal)}" maxlength="120">
                    </div>
                  </div>

                  <div class="capture-modal-col">
                    <div class="capture-modal-field is-textarea">
                      <div class="capture-field-head">
                        <span class="capture-edit-label">正文内容</span>
                        <span class="capture-field-hint">支持富文本粘贴，原格式保留</span>
                      </div>
                      <div class="glow-input edit-textarea capture-modal-body-editor" data-capture-modal-body contenteditable="true" role="textbox" aria-multiline="true" spellcheck="false" placeholder="写下此刻的想法、灵感火花或长文构思…">${renderNoteBodyToLiveHtml(current?.body || current?.title || '')}</div>
                    </div>
                  </div>
                </div>
              </div>

              <footer class="glow-modal-foot capture-modal-footer">
                <div class="capture-modal-footer-hint">
                  <span><span class="capture-modal-shortcut-icon" aria-hidden="true">⌨</span> Esc 取消 · ⌘/Ctrl + Enter 保存</span>
                </div>
                <div class="capture-modal-footer-actions">
                  <button type="button" class="gradient-glow-btn" data-variant="secondary" data-size="sm" data-particle="off" data-cancel-edit-capture>取消</button>
                  <button type="button" class="gradient-glow-btn" data-variant="primary" data-size="sm" data-particle="off" data-save-capture="${editing ? esc(current.id) : 'new'}">
                    <span>保存</span>
                  </button>
                </div>
              </footer>
            </section>
          </div>`;
        })() : ''}
      </div>
    </div>
  `;
}

const STUDIO_PASTE_TAGS = new Set(['STRONG', 'B', 'EM', 'I', 'U', 'S', 'DEL', 'MARK', 'BR', 'SPAN', 'CODE', 'H1', 'H2', 'H3', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'DIV', 'P']);

/**
 * 粘贴清洗：只保留稿纸认识的标签与三种安全样式，
 * 这样从本编辑器/Word 复制过来的加粗、高亮、颜色、字号能带过来，
 * 而从网页复制的脏 DOM（脚本、内联定位、外部图片）会被剥掉。
 */
export function sanitizeStudioPastedHtml(html: string): string {
  const box = typeof DOMParser !== 'undefined'
    ? new DOMParser().parseFromString(String(html || ''), 'text/html').body
    : (() => { const d = document.createElement('div'); setSafeHtml(d, stripWordMetadataBlocks(html)); return d; })();
  // 1. 彻底删除 Word / WPS 非正文节点与潜在危险标签
  box.querySelectorAll('script,style,meta,link,iframe,object,embed,applet,img,svg,math,template,video,audio,form,textarea,input,button,title,noscript,head').forEach(n => n.remove());
  // 2. 删除 Office 专属标签（<o:p>、<w:*>、<m:*>、<v:*>、<xml> 等命名空间标签）
  box.querySelectorAll('*').forEach(el => {
    if (el.tagName.includes(':')) {
      const frag = document.createDocumentFragment();
      while (el.firstChild) frag.appendChild(el.firstChild);
      el.replaceWith(frag);
    }
  });
  // 3. 删除所有注释节点（含 <!--StartFragment--> / <!--EndFragment--> / 条件注释）
  const stripComments = (root: Node) => {
    Array.from(root.childNodes).forEach(node => {
      if (node.nodeType === Node.COMMENT_NODE) {
        node.remove();
        return;
      }
      if (node.nodeType === 1) stripComments(node);
    });
  };
  stripComments(box);
  // Word/WPS 常见 <font color="..."> 转成 <span style="color: ...">
  box.querySelectorAll('font').forEach(fontEl => {
    const span = document.createElement('span');
    const c = fontEl.getAttribute('color');
    const existingStyle = fontEl.getAttribute('style') || '';
    const mergedStyle = [c ? `color: ${c}` : '', existingStyle].filter(Boolean).join('; ');
    if (mergedStyle) span.setAttribute('style', mergedStyle);
    while (fontEl.firstChild) span.appendChild(fontEl.firstChild);
    fontEl.replaceWith(span);
  });
  const walk = (root: Node) => {
    Array.from(root.childNodes).forEach(node => {
      if (node.nodeType !== 1) return;
      const el = node as HTMLElement;
      if (!STUDIO_PASTE_TAGS.has(el.tagName)) {
        const frag = document.createDocumentFragment();
        while (el.firstChild) frag.appendChild(el.firstChild);
        el.replaceWith(frag);
        walk(root);
        return;
      }
      Array.from(el.attributes).forEach(attr => {
        if (attr.name === 'style') {
          // 清理 mso-* 内联样式（保留正常颜色/高亮/字号/对齐）
          const styleNoMso = (attr.value || '').replace(/;?\s*mso-[a-z-]+\s*:[^;]+/gi, '').trim();
          const keep = styleNoMso ? sanitizeStudioInlineStyle(styleNoMso) : '';
          if (keep) el.setAttribute('style', keep);
          else el.removeAttribute('style');
        } else if (attr.name === 'class') {
          // 清理 Word 的 class="Mso..." 等冗余类（仅保留高亮标记的 studio-mark）
          if (el.tagName === 'MARK') el.setAttribute('class', 'studio-mark');
          else el.removeAttribute('class');
        } else {
          el.removeAttribute(attr.name);
        }
      });
      walk(el);
    });
  };
  walk(box);
  return box.innerHTML.trim();
}
