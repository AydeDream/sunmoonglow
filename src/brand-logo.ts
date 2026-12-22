/** The single SunMoonGlow celestial emblem used across brand header, top bar, navigation and ribbon. */
export function sunMoonLogoSvg(id: string, size = 34): string {
  const sun = `${id}-sun-glow`;
  const moon = `${id}-moon-surface`;
  const clip = `${id}-moon-clip`;
  const crater = `${id}-crater-grad`;
  return `<svg viewBox="0 0 640 640" width="${size}" height="${size}" class="logo-celestial-orb" aria-hidden="true"><defs><radialGradient id="${sun}" cx="42%" cy="40%" r="58%"><stop offset="0%" stop-color="#ffffff"/><stop offset="18%" stop-color="#fff8db"/><stop offset="42%" stop-color="#fcd34d"/><stop offset="72%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#d97706"/></radialGradient><linearGradient id="${moon}" x1="45%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#fffef9"/><stop offset="35%" stop-color="#f7f1e6"/><stop offset="70%" stop-color="#ebdfcf"/><stop offset="100%" stop-color="#d8c8b4"/></linearGradient><clipPath id="${clip}"><path d="M 320,30 A 290,290 0 0,1 320,610 A 100,290 0 0,0 320,30 Z"/></clipPath><linearGradient id="${crater}" x1="20%" y1="20%" x2="80%" y2="80%"><stop offset="0%" stop-color="#bfb099"/><stop offset="100%" stop-color="#dcd0be"/></linearGradient></defs><circle cx="320" cy="320" r="290" fill="url(#${sun})"/><g transform="translate(180, 180) scale(1.4)"><path d="M 0,-30 Q 0,0 30,0 Q 0,0 0,30 Q 0,0 -30,0 Q 0,0 0,-30 Z" fill="#ffffff" opacity="0.95"/><circle cx="0" cy="0" r="5" fill="#ffffff"/></g><ellipse cx="180" cy="330" rx="20" ry="48" fill="#fff5cc" opacity="0.75" transform="rotate(-6 180 330)"/><path d="M 320,30 A 290,290 0 0,1 320,610 A 100,290 0 0,0 320,30 Z" fill="url(#${moon})"/><g clip-path="url(#${clip})"><ellipse cx="440" cy="180" rx="26" ry="22" fill="url(#${crater})" opacity="0.75"/><ellipse cx="436" cy="176" rx="20" ry="17" fill="#ebe0ce" opacity="0.9"/><ellipse cx="495" cy="280" rx="22" ry="20" fill="url(#${crater})" opacity="0.7"/><ellipse cx="490" cy="276" rx="17" ry="15" fill="#ebe0ce" opacity="0.9"/><ellipse cx="430" cy="385" rx="25" ry="22" fill="url(#${crater})" opacity="0.75"/><ellipse cx="425" cy="381" rx="19" ry="17" fill="#ebe0ce" opacity="0.9"/><ellipse cx="450" cy="460" rx="28" ry="24" fill="url(#${crater})" opacity="0.8"/><ellipse cx="445" cy="456" rx="22" ry="19" fill="#ebe0ce" opacity="0.92"/><circle cx="505" cy="210" r="11" fill="#cfc1ac" opacity="0.6"/><circle cx="390" cy="515" r="14" fill="#cfc1ac" opacity="0.65"/></g></svg>`;
}

/**
 * 动态日月同辉天标 (Dynamic SunMoonGlow Celestial Mark)
 * - 太阳：从晨曦微明升温盛放为盛阳炽热
 * - 月亮：从初生细弯月牙逐渐充盈，纯净月牙与金阳交相辉映
 * - 杜绝满屏灰斑奶酪圆孔，保持清透温润的手账质感
 */
export function dynamicSunMoonLogoSvg(id: string, size = 34, progress = 0.5): string {
  const p = Math.max(0, Math.min(1, progress));
  const sun = `${id}-dyn-sun`;
  const moon = `${id}-dyn-moon`;

  const sunOpacity = (0.75 + 0.25 * p).toFixed(2);
  const sunStop0 = p < 0.4 ? '#ffffff' : '#fffbeb';
  const sunStop1 = p < 0.4 ? '#fef9c3' : '#fde047';
  const sunStop2 = p < 0.4 ? '#fde68a' : '#f59e0b';
  const sunStop3 = p < 0.4 ? '#f59e0b' : '#d97706';

  const rx = Math.max(12, Math.round(38 - 23 * p));
  const moonArc = `A 45,45 0 0,1 50,95 A ${rx},45 0 0,0 50,5 Z`;
  const sparkleScale = (0.6 + 0.5 * p).toFixed(2);

  return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" class="logo-celestial-orb is-dynamic" aria-hidden="true" data-celestial-phase="${p.toFixed(2)}"><defs><radialGradient id="${sun}" cx="36%" cy="46%" r="62%"><stop offset="0%" stop-color="${sunStop0}"/><stop offset="28%" stop-color="${sunStop1}"/><stop offset="65%" stop-color="${sunStop2}"/><stop offset="100%" stop-color="${sunStop3}"/></radialGradient><linearGradient id="${moon}" x1="40%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#fef9eb"/><stop offset="35%" stop-color="#f5ede0"/><stop offset="70%" stop-color="#e9dfcf"/><stop offset="100%" stop-color="#d5c8b2"/></linearGradient></defs><circle cx="50" cy="50" r="47.5" fill="none" stroke="#2a233c" stroke-width="1.5"/><circle cx="50" cy="50" r="45" fill="url(#${sun})" opacity="${sunOpacity}"/><g transform="translate(19.5, 33.5) scale(${sparkleScale}) translate(-19.5, -33.5)" opacity="${sunOpacity}"><path d="M 18,32 L 19.5,27 L 21,32 L 26,33.5 L 21,35 L 19.5,40 L 18,35 L 13,33.5 Z" fill="#fff8cb"/><ellipse cx="24" cy="56" rx="3" ry="7" fill="#ffe78b"/></g><path d="M 50,5 ${moonArc}" fill="url(#${moon})"/><circle cx="50" cy="50" r="45" fill="none" stroke="#2a233c" stroke-width="2.2"/></svg>`;
}

/**
 * 日月同辉 · 专属专注双子天象台 (Dual Celestial Hero SVG)
 * - 左侧月亮：一开始是细弯月牙（月牙），随着时间流逝逐渐充盈饱满，倒计时结束时演变为纯净皎洁的偏白色圆月（圆月）
 * - 右侧太阳：圆盘常在，一开始光芒暗淡（暗淡），随着时间推进越来越明亮炽热，最终大放盛阳耀目光彩
 * - 紧密填充视窗，饱满清晰，杜绝微缩与空洞
 */
export function renderCelestialDualHeroSvg(id: string, size = 76, progress = 0.0): string {
  const p = Math.max(0, Math.min(1, progress));
  const sunGrad = `${id}-hero-sun`;
  const moonGrad = `${id}-hero-moon`;
  const pearlMoonGrad = `${id}-hero-pearl`;

  // 1. 月亮演化：从细小月牙 (p=0) 盈润为圆满白玉盘 (p=1.0)
  // 月亮颜色由月牙淡金渐变为皎洁珍珠白
  const moonFill = p > 0.85 ? `url(#${pearlMoonGrad})` : `url(#${moonGrad})`;
  const moonRx = Math.max(0, Math.round(18 * (1 - p)));
  const isFullMoon = p >= 0.95;

  // 2. 太阳演化：一开始为内敛沉静的暖赭金，随专注推进升温为盛阳炽金
  const sunOpacity = (0.75 + 0.25 * p).toFixed(2);
  const sunColor = p < 0.35 ? '#c27803' : (p < 0.7 ? '#f59e0b' : `url(#${sunGrad})`);
  const rayStroke = p < 0.35 ? '#b45309' : (p < 0.7 ? '#f59e0b' : '#ea580c');
  const rayLen = 3 + 4 * p;
  const rayWidth = (1.4 + 0.8 * p).toFixed(1);

  // 太阳8道光芒 (以中心 71, 50 计算)
  const sunCx = 71;
  const sunCy = 50;
  const sunR = 14;
  const rays = [0, 45, 90, 135, 180, 225, 270, 315].map(deg => {
    const rad = (deg * Math.PI) / 180;
    const x1 = (sunCx + (sunR + 2.5) * Math.cos(rad)).toFixed(1);
    const y1 = (sunCy + (sunR + 2.5) * Math.sin(rad)).toFixed(1);
    const x2 = (sunCx + (sunR + 2.5 + rayLen) * Math.cos(rad)).toFixed(1);
    const y2 = (sunCy + (sunR + 2.5 + rayLen) * Math.sin(rad)).toFixed(1);
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${rayStroke}" stroke-width="${rayWidth}" stroke-linecap="round" opacity="${sunOpacity}"/>`;
  }).join('');

  return `
    <svg viewBox="0 0 100 100" width="${size}" height="${size}" class="celestial-dual-hero-svg" aria-label="日月同辉天象演变 (进度: ${Math.round(p * 100)}%)">
      <defs>
        <!-- 金辉盛阳渐变 -->
        <radialGradient id="${sunGrad}" cx="35%" cy="32%" r="68%">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="25%" stop-color="#fef08a"/>
          <stop offset="60%" stop-color="#f59e0b"/>
          <stop offset="90%" stop-color="#ea580c"/>
          <stop offset="100%" stop-color="#9a3412"/>
        </radialGradient>
        <!-- 月牙温润淡金渐变 -->
        <linearGradient id="${moonGrad}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="35%" stop-color="#fef9c3"/>
          <stop offset="75%" stop-color="#fde68a"/>
          <stop offset="100%" stop-color="#f59e0b"/>
        </linearGradient>
        <!-- 圆满皎洁偏白玉盘渐变 -->
        <radialGradient id="${pearlMoonGrad}" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="40%" stop-color="#fffef7"/>
          <stop offset="75%" stop-color="#f4f0e6"/>
          <stop offset="100%" stop-color="#e2dacb"/>
        </radialGradient>
        <filter id="${id}-celestial-glow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="1.5" stdDeviation="2.5" flood-color="#2a233c" flood-opacity="0.25"/>
        </filter>
      </defs>

      <!-- 双星温润外轮廓衬底 -->
      <g filter="url(#${id}-celestial-glow)">
        <!-- 1. 左侧：月亮 (Moon) -->
        <g class="celestial-hero-moon-group">
          ${isFullMoon ? `
            <!-- 专注圆满：皎洁偏白色的纯净圆月 -->
            <circle cx="31" cy="50" r="18" fill="${moonFill}" stroke="#2a233c" stroke-width="1.4"/>
            <ellipse cx="26" cy="43" rx="4" ry="2" transform="rotate(-30 26 43)" fill="#ffffff" opacity="0.9"/>
            <circle cx="34" cy="44" r="1" fill="#ffffff" opacity="0.85"/>
          ` : `
            <!-- 专注进行中：月牙逐渐充盈 (A rx,ry 动态演变) -->
            <path d="M 31,32 A 18,18 0 0,0 31,68 A ${moonRx},18 0 0,1 31,32 Z" 
                  fill="${moonFill}" stroke="#2a233c" stroke-width="1.3" stroke-linejoin="round"/>
            <path d="M 19,45 Q 17,50 19,55" stroke="#ffffff" stroke-width="1.1" stroke-linecap="round" fill="none" opacity="0.85"/>
          `}
        </g>

        <!-- 2. 右侧：太阳 (Sun) 始终为圆形，随时间越来越亮 -->
        <g class="celestial-hero-sun-group">
          ${rays}
          <circle cx="${sunCx}" cy="${sunCy}" r="${sunR}" fill="${sunColor}" stroke="#2a233c" stroke-width="1.4" opacity="${sunOpacity}"/>
          ${p >= 0.5 ? `
            <!-- 亮阳核心金辉与高光 -->
            <circle cx="${sunCx}" cy="${sunCy}" r="${sunR * 0.7}" fill="#ffffff" opacity="${(0.2 + 0.35 * p).toFixed(2)}" pointer-events="none"/>
            <circle cx="${sunCx - 4}" cy="${sunCy - 4}" r="2" fill="#ffffff" opacity="0.85" pointer-events="none"/>
          ` : `
            <!-- 暗淡起步期内敛微晕 -->
            <circle cx="${sunCx}" cy="${sunCy}" r="${sunR * 0.6}" fill="#fffdf9" opacity="0.15" pointer-events="none"/>
          `}
        </g>
      </g>

      <!-- 3. 中央微光星辉连接 (✦ 星位) -->
      <path d="M 50,47 L 51,44 L 52,47 L 55,48 L 52,49 L 51,52 L 50,49 L 47,48 Z" 
            fill="${p >= 0.7 ? '#ea580c' : '#f59e0b'}" opacity="${(0.5 + 0.5 * p).toFixed(2)}"/>
    </svg>
  `;
}

/**
 * ☀️ 烈日盛阳 · 独立太阳时钟 Hero SVG
 * - 一开始是沉静内敛的暖赭金圆盘（暗淡），随着专注时间推进升温为盛阳炽金
 * - 8 道太阳光芒随专注逐步舒展放光，核心金辉渐进明亮
 */
export function renderSunHeroSvg(id: string, size = 68, progress = 0.0): string {
  const p = Math.max(0, Math.min(1, progress));
  const sunGrad = `${id}-sun-hero-grad`;

  const sunOpacity = (0.78 + 0.22 * p).toFixed(2);
  const sunColor = p < 0.35 ? '#c27803' : (p < 0.7 ? '#f59e0b' : `url(#${sunGrad})`);
  const rayStroke = p < 0.35 ? '#b45309' : (p < 0.7 ? '#f59e0b' : '#ea580c');
  const rayLen = 4 + 7 * p;
  const rayWidth = (1.5 + 1.2 * p).toFixed(1);

  const cx = 50;
  const cy = 50;
  const r = 21;
  const rays = [0, 45, 90, 135, 180, 225, 270, 315].map(deg => {
    const rad = (deg * Math.PI) / 180;
    const x1 = (cx + (r + 3) * Math.cos(rad)).toFixed(1);
    const y1 = (cy + (r + 3) * Math.sin(rad)).toFixed(1);
    const x2 = (cx + (r + 3 + rayLen) * Math.cos(rad)).toFixed(1);
    const y2 = (cy + (r + 3 + rayLen) * Math.sin(rad)).toFixed(1);
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${rayStroke}" stroke-width="${rayWidth}" stroke-linecap="round" opacity="${sunOpacity}"/>`;
  }).join('');

  return `
    <svg viewBox="0 0 100 100" width="${size}" height="${size}" class="sun-hero-svg" aria-label="烈日盛阳天象演变 (${Math.round(p * 100)}%)">
      <defs>
        <radialGradient id="${sunGrad}" cx="35%" cy="32%" r="68%">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="25%" stop-color="#fef08a"/>
          <stop offset="60%" stop-color="#f59e0b"/>
          <stop offset="85%" stop-color="#ea580c"/>
          <stop offset="100%" stop-color="#c2410c"/>
        </radialGradient>
        <filter id="${id}-sun-glow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="1.5" stdDeviation="2.5" flood-color="#2a233c" flood-opacity="0.25"/>
        </filter>
      </defs>
      <g filter="url(#${id}-sun-glow)">
        ${rays}
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="${sunColor}" stroke="#2a233c" stroke-width="1.6" opacity="${sunOpacity}"/>
        ${p >= 0.4 ? `
          <circle cx="${cx}" cy="${cy}" r="${r * 0.7}" fill="#ffffff" opacity="${(0.15 + 0.4 * p).toFixed(2)}" pointer-events="none"/>
          <circle cx="${cx - 5}" cy="${cy - 5}" r="2.8" fill="#ffffff" opacity="0.9" pointer-events="none"/>
        ` : `
          <circle cx="${cx}" cy="${cy}" r="${r * 0.6}" fill="#fffdf9" opacity="0.2" pointer-events="none"/>
        `}
      </g>
    </svg>
  `;
}

/**
 * 🌙 皓月天象 · 独立月亮时钟 Hero SVG
 * - 一开始是优雅淡金月牙（月牙），随着专注推进充盈舒展，完成时演化为皎洁偏白玉盘（圆月）
 * - 纯净实体手账质感，黑白清晰分明
 */
export function renderMoonHeroSvg(id: string, size = 68, progress = 0.0): string {
  const p = Math.max(0, Math.min(1, progress));
  const moonGrad = `${id}-moon-hero-grad`;
  const pearlMoonGrad = `${id}-moon-pearl-grad`;

  const isFullMoon = p >= 0.95;
  const moonFill = p > 0.8 ? `url(#${pearlMoonGrad})` : `url(#${moonGrad})`;
  const moonRx = Math.max(0, Math.round(22 * (1 - p)));

  return `
    <svg viewBox="0 0 100 100" width="${size}" height="${size}" class="moon-hero-svg" aria-label="皓月天象演变 (${Math.round(p * 100)}%)">
      <defs>
        <linearGradient id="${moonGrad}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="35%" stop-color="#fef9c3"/>
          <stop offset="75%" stop-color="#fde68a"/>
          <stop offset="100%" stop-color="#f59e0b"/>
        </linearGradient>
        <radialGradient id="${pearlMoonGrad}" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="38%" stop-color="#fffef7"/>
          <stop offset="72%" stop-color="#f4f0e6"/>
          <stop offset="100%" stop-color="#e0d6c4"/>
        </radialGradient>
        <filter id="${id}-moon-glow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="1.5" stdDeviation="2.5" flood-color="#2a233c" flood-opacity="0.25"/>
        </filter>
      </defs>
      <g filter="url(#${id}-moon-glow)">
        ${isFullMoon ? `
          <circle cx="50" cy="50" r="23" fill="${moonFill}" stroke="#2a233c" stroke-width="1.6"/>
          <ellipse cx="43" cy="41" rx="5" ry="2.5" transform="rotate(-30 43 41)" fill="#ffffff" opacity="0.9"/>
          <circle cx="54" cy="43" r="1.3" fill="#ffffff" opacity="0.85"/>
        ` : `
          <path d="M 50,27 A 23,23 0 0,0 50,73 A ${moonRx},23 0 0,1 50,27 Z" 
                fill="${moonFill}" stroke="#2a233c" stroke-width="1.6" stroke-linejoin="round"/>
          <path d="M 35,44 Q 32,50 35,56" stroke="#ffffff" stroke-width="1.3" stroke-linecap="round" fill="none" opacity="0.88"/>
        `}
      </g>
    </svg>
  `;
}
