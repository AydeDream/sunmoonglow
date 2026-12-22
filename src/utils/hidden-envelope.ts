/**
 * 日月同辉 (SunMoonGlow) - 立体信封 + 火漆蜡封印章隐藏卡 SVG 工具
 * 供 灵感创作 / 创作空间 / 首页待办 / 首页随手记录 共用同一套封缄视觉
 */

/** 立体信封层叠背景 SVG（面片微色差 + 圆润倒三角翻盖 + feDropShadow 柔和向下投影） */
export function envelopeCreaseSvg(compact = false, uid = 'e'): string {
  const safeId = String(uid || 'e').replace(/[^a-zA-Z0-9_-]/g, '');
  const fId = `env-sh-${safeId}`;
  if (compact) {
    return `<svg class="capture-envelope-bg" viewBox="0 0 240 44" preserveAspectRatio="none" aria-hidden="true"><defs><filter id="${fId}" x="-10%" y="-20%" width="120%" height="180%"><feDropShadow dx="0" dy="2" stdDeviation="2.5" style="flood-color:var(--env-sh-color,#7c562c);flood-opacity:var(--env-sh-opacity,0.14)"/></filter></defs><path class="env-bottom-face" d="M0,44 L94,20 Q120,14 146,20 L240,44 Z"/><path class="env-flap-face" d="M0,0 L240,0 L132,24 Q120,28 108,24 Z" filter="url(#${fId})"/></svg>`;
  }
  return `<svg class="capture-envelope-bg" viewBox="0 0 300 164" preserveAspectRatio="none" aria-hidden="true"><defs><filter id="${fId}" x="-10%" y="-15%" width="120%" height="150%"><feDropShadow dx="0" dy="3.5" stdDeviation="4.5" style="flood-color:var(--env-sh-color,#7c562c);flood-opacity:var(--env-sh-opacity,0.14)"/></filter></defs><path class="env-side-face" d="M0,0 L146,84 L0,164 Z"/><path class="env-side-face" d="M300,0 L154,84 L300,164 Z"/><path class="env-bottom-face" d="M0,164 L134,82 Q150,73 166,82 L300,164 Z"/><path class="env-seam-line" d="M0,164 L134,82 M300,164 L166,82" fill="none" stroke-width="1" vector-effect="non-scaling-stroke"/><path class="env-flap-face" d="M0,0 L300,0 L166,84 Q150,94 134,84 Z" filter="url(#${fId})"/><path class="env-flap-seam" d="M0,0 L134,84 Q150,94 166,84 L300,0" fill="none" stroke-width="1" vector-effect="non-scaling-stroke"/></svg>`;
}

/** 饱满同色系立体浮雕火漆蜡封印章 SVG：柔和有机蜡滴边 + 径向渐变 + 双色凹凸环 + 同色系浮雕弯月星芒 */
export function waxSealSvg(size: number, uid: string): string {
  const safeId = String(uid || 's').replace(/[^a-zA-Z0-9_-]/g, '');
  const gOuter = `wax-rg-${safeId}`;
  const gInner = `wax-in-${safeId}`;
  const waxPath = 'M32 3.4C38.5 2.8 44.2 5.4 48.8 9.2C53.4 13.0 58.6 17.8 59.8 24.2C61.0 30.6 59.6 37.2 57.6 43.2C55.6 49.2 51.6 55.4 45.4 58.2C39.2 61.0 32.6 59.6 26.2 59.8C19.8 60.0 13.0 57.6 8.8 52.4C4.6 47.2 3.4 40.4 3.4 33.8C3.4 27.2 4.6 19.8 8.8 14.4C13.0 9.0 19.2 5.6 25.6 4.2C27.8 3.7 29.9 3.6 32 3.4Z';
  const moonPath = 'M30.8 20.6A11.2 11.2 0 1 0 41.6 35.8A8.6 8.6 0 1 1 30.8 20.6Z';
  const starPath = 'M41.2 19.8L42.5 23.1L45.8 24.4L42.5 25.7L41.2 29.0L39.9 25.7L36.6 24.4L39.9 23.1Z';
  return `<svg class="capture-wax-svg" viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><defs><radialGradient id="${gOuter}" cx="35%" cy="30%" r="70%"><stop offset="0%" style="stop-color:var(--wax-hi-c,#e89b6b)"/><stop offset="56%" style="stop-color:var(--wax-mid-c,#c97240)"/><stop offset="100%" style="stop-color:var(--wax-edge-c,#9a4a22)"/></radialGradient><radialGradient id="${gInner}" cx="62%" cy="64%" r="68%"><stop offset="0%" style="stop-color:var(--wax-in-hi,#d98452)"/><stop offset="100%" style="stop-color:var(--wax-in-lo,#b35c2e)"/></radialGradient></defs><path d="${waxPath}" fill="url(#${gOuter})" stroke="var(--wax-rim,rgba(255,222,196,0.34))" stroke-width="1"/><circle cx="32" cy="32" r="21.5" fill="url(#${gInner})" stroke="var(--wax-groove-dark,rgba(110,44,14,0.44))" stroke-width="1.6"/><circle cx="32" cy="32" r="20" fill="none" stroke="var(--wax-groove-light,rgba(252,208,176,0.38))" stroke-width="1"/><g transform="translate(0.9,1.0)" fill="var(--wax-emb-shadow,rgba(104,40,12,0.52))"><path d="${moonPath}"/><path d="${starPath}"/></g><g transform="translate(-0.7,-0.7)" fill="var(--wax-emb-highlight,rgba(248,198,162,0.58))"><path d="${moonPath}"/><path d="${starPath}"/></g><g fill="var(--wax-emb-body,#df8e5e)"><path d="${moonPath}"/><path d="${starPath}"/></g></svg>`;
}
