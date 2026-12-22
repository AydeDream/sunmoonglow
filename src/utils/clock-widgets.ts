function starPolygon(cx: number, cy: number, r = 3.6): string {
  const points: string[] = [];
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? r : r * 0.42;
    const x = (cx + rad * Math.cos(angle)).toFixed(1);
    const y = (cy + rad * Math.sin(angle)).toFixed(1);
    points.push(`${x},${y}`);
  }
  return `<polygon points="${points.join(' ')}"/>`;
}

export function renderPixelFlipClockView(params: {
  dateStr: string;
  liveTimeStr: string;
  progress: number;
  caption: { sun: string; moon: string };
  logoHtml: string;
}): string {
  const { dateStr, liveTimeStr, progress, caption, logoHtml } = params;
  const parts = (liveTimeStr || '00:00:00').split(':');
  const hh = parts[0] || '00';
  const mm = parts[1] || '00';
  const ss = parts[2] || '00';

  return `
    <div class="nav-flip-clock-slab" data-flip-clock-slab="1">
      <div class="flip-clock-head">
        <div class="flip-clock-logo-slot" title="日月同辉 · 天象时钟 (${Math.round(progress * 100)}%)">
          ${logoHtml}
        </div>
        <div class="flip-clock-title-col">
          <span class="flip-clock-brand">SunMoonGlow</span>
          <span class="flip-clock-date">${dateStr}</span>
        </div>
        <button type="button" class="flip-clock-style-toggle" data-toggle-clock-style="1" title="切换时钟样式：翻页钟 / 龙珠机械表" aria-label="切换时钟样式">
          <svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="1 4 4 1 7 4"/>
            <path d="M4 1v9a4 4 0 0 0 4 4h7"/>
            <polyline points="15 12 12 15 9 12"/>
          </svg>
        </button>
      </div>

      <div class="flip-clock-display" aria-label="实时翻页时钟 ${liveTimeStr}">
        <div class="flip-card-unit" data-unit="hours">
          <div class="flip-card-flap flip-flap-top"><span class="flip-num" id="flipHoursTop">${hh}</span></div>
          <div class="flip-card-crease"></div>
          <div class="flip-card-flap flip-flap-bottom"><span class="flip-num" id="flipHoursBottom">${hh}</span></div>
        </div>
        <div class="flip-colon">:</div>
        <div class="flip-card-unit" data-unit="minutes">
          <div class="flip-card-flap flip-flap-top"><span class="flip-num" id="flipMinutesTop">${mm}</span></div>
          <div class="flip-card-crease"></div>
          <div class="flip-card-flap flip-flap-bottom"><span class="flip-num" id="flipMinutesBottom">${mm}</span></div>
        </div>
        <div class="flip-colon">:</div>
        <div class="flip-card-unit" data-unit="seconds">
          <div class="flip-card-flap flip-flap-top"><span class="flip-num" id="flipSecondsTop">${ss}</span></div>
          <div class="flip-card-crease"></div>
          <div class="flip-card-flap flip-flap-bottom"><span class="flip-num" id="flipSecondsBottom">${ss}</span></div>
        </div>
      </div>

      <div class="flip-clock-celestial-caption">
        <span class="celestial-state-sun" id="celestialSunCaption">${caption.sun}</span>
        <span class="celestial-divider">·</span>
        <span class="celestial-state-moon" id="celestialMoonCaption">${caption.moon}</span>
      </div>
    </div>
  `;
}

export function renderPixelMiniFlipWatchView(liveTimeStr: string, logoHtml: string): string {
  const parts = (liveTimeStr || '00:00:00').split(':');
  const hh = parts[0] || '00';
  const mm = parts[1] || '00';
  return `
    <div class="nav-mini-flip-icon" data-toggle-clock-style="1" title="SunMoonGlow 翻页时钟 · 点击切换样式 (${hh}:${mm})">
      ${logoHtml}
    </div>
  `;
}

export function renderPixelPocketWatchView(
  dateStr: string,
  liveTimeStr: string,
  initHourDeg: string,
  initMinDeg: string,
  initSecDeg: string
): string {
  return `
    <div class="glow-card nav-dragon-pocket-watch-slab" data-variant="section" data-watch-interact="1">
      <div class="pocket-watch-mount">
        <svg class="dragon-pocket-watch-svg" viewBox="0 0 100 100" width="102" height="102" fill="none">
          <defs>
            <linearGradient id="proWatchGoldBezel" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#fff4b8"/>
              <stop offset="30%" stop-color="#f59e0b"/>
              <stop offset="65%" stop-color="#b45309"/>
              <stop offset="85%" stop-color="#78350f"/>
              <stop offset="100%" stop-color="#fde68a"/>
            </linearGradient>
            <linearGradient id="proWatchInnerRim" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#3d2a14"/>
              <stop offset="100%" stop-color="#1c1206"/>
            </linearGradient>
            <radialGradient id="proWatchDragonCore" cx="40%" cy="38%" r="62%">
              <stop offset="0%" stop-color="#fff59d"/>
              <stop offset="22%" stop-color="#ffb74d"/>
              <stop offset="62%" stop-color="#f57c00"/>
              <stop offset="88%" stop-color="#e65100"/>
              <stop offset="100%" stop-color="#bf360c"/>
            </radialGradient>
            <linearGradient id="proWatchGlassGloss" x1="15%" y1="0%" x2="70%" y2="100%">
              <stop offset="0%" stop-color="#ffffff" stop-opacity="0.82"/>
              <stop offset="42%" stop-color="#ffffff" stop-opacity="0.22"/>
              <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
            </linearGradient>
            <filter id="proWatchDropShadow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="2.5" stdDeviation="2.5" flood-color="#000000" flood-opacity="0.35"/>
            </filter>
          </defs>

          <g class="watch-case-group">
            <circle cx="50" cy="50" r="48" fill="url(#proWatchGoldBezel)" stroke="#522404" stroke-width="1.2" filter="url(#proWatchDropShadow)"/>
            <circle cx="50" cy="50" r="44" fill="url(#proWatchInnerRim)" stroke="#f59e0b" stroke-width="0.7"/>
            <circle cx="50" cy="50" r="42" fill="#2d1c0b"/>
            <circle cx="50" cy="50" r="40.5" fill="url(#proWatchDragonCore)"/>

            <g class="watch-ticks" stroke-linecap="round" opacity="0.9">
              <line x1="68.3" y1="18.4" x2="66.5" y2="21.4" stroke="#ffe082" stroke-width="1.4"/>
              <line x1="81.6" y1="31.8" x2="78.6" y2="33.5" stroke="#ffe082" stroke-width="1.4"/>
              <line x1="86.5" y1="50" x2="81.5" y2="50" stroke="#fff8e1" stroke-width="2.4"/>
              <line x1="81.6" y1="68.3" x2="78.6" y2="66.5" stroke="#ffe082" stroke-width="1.4"/>
              <line x1="68.3" y1="81.6" x2="66.5" y2="78.6" stroke="#ffe082" stroke-width="1.4"/>
              <line x1="50" y1="86.5" x2="50" y2="81.5" stroke="#fff8e1" stroke-width="2.4"/>
              <line x1="31.8" y1="81.6" x2="33.5" y2="78.6" stroke="#ffe082" stroke-width="1.4"/>
              <line x1="18.4" y1="68.3" x2="21.4" y2="66.5" stroke="#ffe082" stroke-width="1.4"/>
              <line x1="13.5" y1="50" x2="18.5" y2="50" stroke="#fff8e1" stroke-width="2.4"/>
              <line x1="18.4" y1="31.7" x2="21.4" y2="33.5" stroke="#ffe082" stroke-width="1.4"/>
              <line x1="31.7" y1="18.4" x2="33.5" y2="21.4" stroke="#ffe082" stroke-width="1.4"/>
              <line x1="50" y1="13.5" x2="50" y2="18.5" stroke="#fff8e1" stroke-width="2.4"/>
            </g>

            <g class="watch-dragon-stars" fill="#dc2626" stroke="#991b1b" stroke-width="0.35" stroke-linejoin="round">
              ${starPolygon(50, 29.5, 4.2)}
              ${starPolygon(66, 37.2, 4.2)}
              ${starPolygon(70, 54.5, 4.2)}
              ${starPolygon(59, 68.2, 4.2)}
              ${starPolygon(41, 68.2, 4.2)}
              ${starPolygon(30, 54.5, 4.2)}
              ${starPolygon(34, 37.2, 4.2)}
            </g>

            <path d="M 20 44 A 36 36 0 0 1 80 44 A 36 18 0 0 0 20 44 Z" fill="url(#proWatchGlassGloss)" pointer-events="none"/>
            <circle cx="32" cy="25" r="2.2" fill="#ffffff" opacity="0.65" pointer-events="none"/>

            <g class="watch-hands-center" transform="translate(50, 50)">
              <g id="liveWatchHourHand" class="live-watch-hour-hand" transform="rotate(${initHourDeg})">
                <line x1="0" y1="5" x2="0" y2="-21" stroke="#1f182c" stroke-width="3.2" stroke-linecap="round"/>
                <polygon points="0,-24 -3,-18 3,-18" fill="#1f182c"/>
                <circle cx="0" cy="-15" r="1.5" fill="#ffd54f"/>
              </g>
              <g id="liveWatchMinuteHand" class="live-watch-minute-hand" transform="rotate(${initMinDeg})">
                <line x1="0" y1="6" x2="0" y2="-30" stroke="#2a1e35" stroke-width="2.3" stroke-linecap="round"/>
                <polygon points="0,-34 -2.2,-27 2.2,-27" fill="#2a1e35"/>
                <circle cx="0" cy="-23" r="1.3" fill="#ffe082"/>
              </g>
              <g id="liveWatchSecondHand" class="live-watch-second-hand" transform="rotate(${initSecDeg})">
                <line x1="0" y1="9" x2="0" y2="-35" stroke="#dc2626" stroke-width="1.3" stroke-linecap="round"/>
                <circle cx="0" cy="8" r="2.2" fill="#dc2626"/>
              </g>
              <circle cx="0" cy="0" r="3.6" fill="url(#proWatchGoldBezel)" stroke="#522404" stroke-width="0.7"/>
              <circle cx="0" cy="0" r="1.6" fill="#dc2626"/>
            </g>
          </g>
        </svg>
      </div>

      <div class="watch-integrated-hud">
        <div class="watch-date-row">
          <span class="pixel-clock-date">${dateStr}</span>
        </div>
        <div class="watch-time-row">
          <span class="pixel-clock-time" id="pixelLiveClockTime">${liveTimeStr}</span>
        </div>
      </div>
    </div>
  `;
}

export function renderPixelMiniWatchView(
  initHourDeg: string,
  initMinDeg: string,
  initSecDeg: string
): string {
  return `
    <div class="nav-mini-watch-icon" data-watch-interact="1">
      <svg viewBox="0 0 100 100" width="30" height="30">
        <circle cx="50" cy="50" r="38" fill="#f59e0b" stroke="#78350f" stroke-width="3"/>
        <circle cx="50" cy="50" r="31" fill="#ea580c"/>
        <g transform="translate(50, 50)">
          <g class="live-watch-hour-hand" transform="rotate(${initHourDeg})">
            <line x1="0" y1="2" x2="0" y2="-14" stroke="#221828" stroke-width="3.5" stroke-linecap="round"/>
          </g>
          <g class="live-watch-minute-hand" transform="rotate(${initMinDeg})">
            <line x1="0" y1="2" x2="0" y2="-20" stroke="#221828" stroke-width="2.5" stroke-linecap="round"/>
          </g>
          <g class="live-watch-second-hand" transform="rotate(${initSecDeg})">
            <line x1="0" y1="4" x2="0" y2="-23" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
          </g>
          <circle cx="0" cy="0" r="3.5" fill="#fef08a"/>
        </g>
      </svg>
    </div>
  `;
}

export function workbenchViewIcon(columns: 1 | 2): string {
  return `<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="3" width="15" height="14" rx="1.5"/>${columns === 1 ? '<path d="M5.5 7h9M5.5 10h9M5.5 13h9"/>' : '<path d="M10 3v14M5.5 7h2M12.5 7h2M5.5 10h2M12.5 10h2M5.5 13h2M12.5 13h2"/>'}</svg>`;
}

export function workbenchCollapseIcon(collapsed: boolean): string {
  return `<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${collapsed ? 'm5 8 5 5 5-5' : 'm5 12 5-5 5 5'}"/></svg>`;
}

export function renderPixelFloatingWidgetView(params: {
  isRun: boolean;
  currentTimerVal: number;
  timerDuration: number;
  themeKey: string;
  isDragonTheme: boolean;
  displayShenron: boolean;
  displayStars: number;
  isCol: boolean;
  isDockRight: boolean;
  isDockBottom: boolean;
  viewKey: string;
  customFocusImgSrc: string;
  saiyanUnlocked: boolean;
  saiyanSpritePos: string;
  renderStars: (stars: number, cx: number, cy: number) => string;
  esc: (val: any) => string;
}): string {
  const {
    isRun,
    currentTimerVal,
    timerDuration,
    themeKey,
    isDragonTheme,
    displayShenron,
    displayStars,
    isCol,
    isDockRight,
    isDockBottom,
    viewKey,
    customFocusImgSrc,
    saiyanUnlocked,
    saiyanSpritePos,
    renderStars,
    esc,
  } = params;

  const posStyle = `opacity:0;`;

  return `
    <div class="pixel-dragon-widget ${isCol ? 'is-collapsed' : 'is-expanded'} ${isDockRight ? 'dock-right' : ''} ${isDockBottom ? 'dock-bottom' : ''} theme-${themeKey}" id="pixelDragonWidget" data-dragon-view-key="${viewKey}" style="${posStyle}">
      <div class="pixel-dragon-core" data-dragon-drag-handle="1">
        <svg class="pixel-dragon-ring-svg" viewBox="0 0 86 86" width="44" height="44">
          <defs>
            <linearGradient id="dragonRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#ffe082"/>
              <stop offset="45%" stop-color="#ff9100"/>
              <stop offset="100%" stop-color="#ff3d00"/>
            </linearGradient>
          </defs>
          <circle class="pixel-dragon-ring-bg" cx="43" cy="43" r="38"/>
          <circle class="pixel-dragon-ring-val" cx="43" cy="43" r="38" style="stroke-dashoffset:${238.76 * (1 - Math.max(0, Math.min(1, currentTimerVal / (timerDuration || 1500))))}px"/>
        </svg>
        <div class="pixel-dragon-ki ${isRun ? 'is-active' : ''}"></div>
        <div class="pixel-dragon-ball ${isRun ? 'is-focusing' : 'is-idle'} ${displayShenron ? 'is-shenron' : ''}" data-dragon-toggle="1">
          ${
            !isDragonTheme
              ? `<span class="saiyan-floating-icon ${saiyanUnlocked ? '' : 'is-locked'}" style="background-position:${saiyanSpritePos}" aria-label="赛亚人专注形态"></span>`
              : customFocusImgSrc
                ? `<img src="${esc(customFocusImgSrc)}" style="width:34px;height:34px;border-radius:50%;object-fit:cover;border:1.5px solid #2a233c;" onerror="this.style.opacity='0.4';">`
                : displayShenron
                  ? `<div class="shenron-avatar-orb shenron-avatar-mini"><div class="shenron-dragon-emblem">🐉</div></div>`
                  : `<svg class="pixel-dragon-art" viewBox="0 0 68 68" width="34" height="34">
            <defs>
              <radialGradient id="proAmberCrystalCoreLive" cx="36%" cy="28%" r="68%">
                <stop offset="0%" stop-color="#ffffff" stop-opacity="0.95"/>
                <stop offset="12%" stop-color="#fef08a"/>
                <stop offset="38%" stop-color="#f59e0b"/>
                <stop offset="72%" stop-color="#d97706"/>
                <stop offset="92%" stop-color="#92400e"/>
                <stop offset="100%" stop-color="#451a03"/>
              </radialGradient>
              <linearGradient id="proCrystalGlintLive" x1="0%" y1="0%" x2="70%" y2="70%">
                <stop offset="0%" stop-color="#ffffff" stop-opacity="0.95"/>
                <stop offset="40%" stop-color="#ffffff" stop-opacity="0.4"/>
                <stop offset="80%" stop-color="#ffffff" stop-opacity="0"/>
              </linearGradient>
              <linearGradient id="proCrystalRimRefractLive" x1="100%" y1="100%" x2="0%" y2="0%">
                <stop offset="0%" stop-color="#fed7aa" stop-opacity="0.75"/>
                <stop offset="30%" stop-color="#f59e0b" stop-opacity="0.3"/>
                <stop offset="100%" stop-color="transparent"/>
              </linearGradient>
            </defs>
            <circle cx="34" cy="34" r="30" fill="url(#proAmberCrystalCoreLive)"/>
            <circle cx="34" cy="34" r="29.2" fill="url(#proCrystalRimRefractLive)"/>
            ${displayStars > 0 ? renderStars(displayStars, 34, 34) : ''}
            <ellipse cx="24" cy="19" rx="8" ry="4" transform="rotate(-35 24 19)" fill="url(#proCrystalGlintLive)"/>
            <circle cx="17" cy="24" r="1.5" fill="#ffffff" opacity="0.9"/>
          </svg>`
          }
        </div>
      </div>
    </div>
  `;
}
