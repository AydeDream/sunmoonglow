export function renderPomodoroHeroSvg(_isRun: boolean): string {
  return `
    <svg class="altar-hero-svg pomo-hero-svg" viewBox="0 0 76 76" width="68" height="68">
      <defs>
        <radialGradient id="pomoBody3D" cx="34%" cy="32%" r="66%">
          <stop offset="0%" stop-color="#ff7970"/>
          <stop offset="26%" stop-color="#f03e3e"/>
          <stop offset="65%" stop-color="#c92a2a"/>
          <stop offset="88%" stop-color="#991b1b"/>
          <stop offset="100%" stop-color="#581010"/>
        </radialGradient>
        <linearGradient id="pomoStemGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#22c55e"/>
          <stop offset="45%" stop-color="#15803d"/>
          <stop offset="100%" stop-color="#14532d"/>
        </linearGradient>
        <linearGradient id="pomoCalyxGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#4ade80"/>
          <stop offset="60%" stop-color="#16a34a"/>
          <stop offset="100%" stop-color="#14532d"/>
        </linearGradient>
        <radialGradient id="dewDropGrad" cx="35%" cy="35%" r="65%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.95"/>
          <stop offset="50%" stop-color="#ffffff" stop-opacity="0.3"/>
          <stop offset="100%" stop-color="#b91c1c" stop-opacity="0.2"/>
        </radialGradient>
      </defs>
      <ellipse cx="38" cy="67" rx="23" ry="5" fill="#2a233c" opacity="0.18"/>
      <ellipse cx="38" cy="66.5" rx="15" ry="3" fill="#2a233c" opacity="0.22"/>
      <path d="M 38 23 C 27 18, 14 24, 15 41 C 16 57, 28 65, 38 65 C 48 65, 60 57, 61 41 C 62 24, 49 18, 38 23 Z" fill="url(#pomoBody3D)" stroke="#2a233c" stroke-width="1.8"/>
      <path d="M 30 25 C 26 36, 26 51, 32 63" stroke="#7f1d1d" stroke-width="1.3" stroke-linecap="round" fill="none" opacity="0.4"/>
      <path d="M 46 25 C 50 36, 50 51, 44 63" stroke="#7f1d1d" stroke-width="1.3" stroke-linecap="round" fill="none" opacity="0.4"/>
      <path d="M 23 58 C 31 63, 45 63, 53 58" stroke="#fca5a5" stroke-width="1.6" stroke-linecap="round" fill="none" opacity="0.4"/>
      <path d="M 22 30 C 18 37, 18 47, 23 54" stroke="#ffffff" stroke-width="3" stroke-linecap="round" fill="none" opacity="0.82"/>
      <circle cx="27" cy="27" r="2.2" fill="#ffffff" opacity="0.9"/>
      <path d="M 54 32 C 56 38, 55 45, 52 50" stroke="#ffffff" stroke-width="1.2" stroke-linecap="round" fill="none" opacity="0.4"/>
      <ellipse cx="49" cy="42" rx="3.2" ry="4" fill="url(#dewDropGrad)" stroke="#991b1b" stroke-width="0.5"/>
      <circle cx="48.2" cy="40.8" r="1.1" fill="#ffffff" opacity="0.95"/>
      <path d="M 47.8 44.2 C 49 45, 50.2 44.6, 50.8 43.8" stroke="#ffffff" stroke-width="0.7" fill="none" opacity="0.65"/>
      <ellipse cx="38" cy="24" rx="9" ry="3" fill="#450a0a" opacity="0.35"/>
      <path d="M 38 23 C 38 15, 42 10, 47 7 C 48 6.4, 48.8 7.2, 48 8 C 44 11.5, 41 15.5, 40 23 Z" fill="url(#pomoStemGrad)" stroke="#2a233c" stroke-width="1.2"/>
      <circle cx="38" cy="23" r="3.4" fill="#15803d" stroke="#2a233c" stroke-width="1.1"/>
      <path d="M 38 23 C 32 20, 24 23, 20 26 C 25 25.5, 32 25, 38 23 Z" fill="url(#pomoCalyxGrad)" stroke="#2a233c" stroke-width="1.1"/>
      <path d="M 38 23 C 44 20, 52 23, 56 26 C 51 25.5, 45 25, 38 23 Z" fill="url(#pomoCalyxGrad)" stroke="#2a233c" stroke-width="1.1"/>
      <path d="M 38 23 C 35 28, 32 34, 33 37 C 35 32, 37 27, 38 23 Z" fill="#22c55e" stroke="#2a233c" stroke-width="1.1"/>
      <path d="M 38 23 C 41 28, 44 34, 43 37 C 41 32, 39 27, 38 23 Z" fill="#15803d" stroke="#2a233c" stroke-width="1.1"/>
      <path d="M 38 23 C 35 18, 33 13, 30 12 C 33 16, 36 19, 38 23 Z" fill="#4ade80" stroke="#2a233c" stroke-width="1.1"/>
    </svg>
  `;
}

export function renderCoffeeHeroSvg(isRun: boolean): string {
  return `
    <svg class="altar-hero-svg coffee-hero-svg" viewBox="0 0 76 76" width="68" height="68">
      <defs>
        <linearGradient id="ceramicGlaze" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="22%" stop-color="#fffdfa"/>
          <stop offset="65%" stop-color="#f5efe6"/>
          <stop offset="90%" stop-color="#dfd4c4"/>
          <stop offset="100%" stop-color="#b8a892"/>
        </linearGradient>
        <radialGradient id="espressoCrema" cx="42%" cy="45%" r="58%">
          <stop offset="0%" stop-color="#f6cf8a"/>
          <stop offset="25%" stop-color="#c9823b"/>
          <stop offset="65%" stop-color="#7a3d16"/>
          <stop offset="90%" stop-color="#3e1a08"/>
          <stop offset="100%" stop-color="#230e04"/>
        </radialGradient>
        <linearGradient id="saucerGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="50%" stop-color="#f5efe6"/>
          <stop offset="100%" stop-color="#d9ccba"/>
        </linearGradient>
      </defs>
      <ellipse cx="38" cy="67" rx="26" ry="4.8" fill="#2a233c" opacity="0.2"/>
      <path d="M 31 19 C 28 13, 34 8, 30 2" stroke="#d4c3aa" stroke-width="2" stroke-linecap="round" fill="none" opacity="0.75">
        ${isRun ? '<animate attributeName="d" values="M 31 19 C 28 13, 34 8, 30 2; M 30 19 C 33 13, 28 8, 31 2; M 31 19 C 28 13, 34 8, 30 2" dur="2.4s" repeatCount="indefinite"/>' : ''}
      </path>
      <path d="M 43 17 C 46 11, 40 6, 44 1" stroke="#d4c3aa" stroke-width="2" stroke-linecap="round" fill="none" opacity="0.85">
        ${isRun ? '<animate attributeName="d" values="M 43 17 C 46 11, 40 6, 44 1; M 44 17 C 41 11, 47 6, 43 1; M 43 17 C 46 11, 40 6, 44 1" dur="2.8s" repeatCount="indefinite"/>' : ''}
      </path>
      <ellipse cx="38" cy="61" rx="28" ry="6.2" fill="#2a233c"/>
      <ellipse cx="38" cy="60" rx="27" ry="5.5" fill="url(#saucerGrad)"/>
      <ellipse cx="38" cy="59.8" rx="21" ry="4" fill="#ede2d2" stroke="#cfbeaa" stroke-width="0.8"/>
      <path d="M 49 34 C 62 34, 63 51, 47 52" stroke="#2a233c" stroke-width="6" stroke-linecap="round" fill="none"/>
      <path d="M 49 34 C 60 34, 61 51, 47 52" stroke="url(#ceramicGlaze)" stroke-width="3.6" stroke-linecap="round" fill="none"/>
      <path d="M 49 33.5 C 58 33.5, 59 49, 48 50" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round" fill="none" opacity="0.9"/>
      <path d="M 20 30 L 56 30 C 55 49, 49 57, 38 57 C 27 57, 21 49, 20 30 Z" fill="url(#ceramicGlaze)" stroke="#2a233c" stroke-width="1.8"/>
      <path d="M 23 33 C 24 46, 28 53, 33 55" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round" fill="none" opacity="0.9"/>
      <ellipse cx="38" cy="30" rx="18" ry="6" fill="#2a233c"/>
      <ellipse cx="38" cy="29.5" rx="17" ry="5.2" fill="#fffdfa"/>
      <ellipse cx="38" cy="30" rx="15" ry="4.5" fill="url(#espressoCrema)"/>
      <path d="M 38 29 C 35 26.5, 31 27.5, 33 29.5 C 35 31, 37 32, 38 33 C 39 32, 41 31, 43 29.5 C 45 27.5, 41 26.5, 38 29 Z" fill="#fffbeb" opacity="0.95"/>
      <path d="M 34 31.5 C 31 31, 30 32.5, 33 33.2 C 36 33.6, 37 33.8, 38 34 C 39 33.8, 40 33.6, 43 33.2 C 46 32.5, 45 31, 42 31.5 C 39 32.5, 36 32.5, 34 31.5 Z" fill="#fffbeb" opacity="0.88"/>
      <ellipse cx="38" cy="34.6" rx="3.2" ry="1.1" fill="#fffbeb" opacity="0.82"/>
      <circle cx="38" cy="27.5" r="1.1" fill="#fffbeb" opacity="0.9"/>
    </svg>
  `;
}

export function renderHourglassHeroSvg(isRun: boolean, duration = 1500, remaining?: number): string {
  const dur = duration || 1500;
  const rem = remaining !== undefined ? remaining : dur;
  const progress = dur > 0 ? Math.min(1, Math.max(0, 1 - rem / dur)) : 0;
  const topSandY = 17 + Math.round(progress * 17);
  const botSandY = 56 - Math.round(progress * 17);

  return `
    <svg class="altar-hero-svg hourglass-hero-svg" viewBox="0 0 76 76" width="68" height="68">
      <defs>
        <linearGradient id="hgGlassRefract" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.85"/>
          <stop offset="18%" stop-color="#e0f2fe" stop-opacity="0.25"/>
          <stop offset="50%" stop-color="#f8fafc" stop-opacity="0.08"/>
          <stop offset="82%" stop-color="#bae6fd" stop-opacity="0.25"/>
          <stop offset="100%" stop-color="#ffffff" stop-opacity="0.8"/>
        </linearGradient>
        <linearGradient id="hgSandGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#fef08a"/>
          <stop offset="25%" stop-color="#f59e0b"/>
          <stop offset="70%" stop-color="#d97706"/>
          <stop offset="100%" stop-color="#78350f"/>
        </linearGradient>
        <linearGradient id="hgMahoganyGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#3b1304"/>
          <stop offset="18%" stop-color="#9a3412"/>
          <stop offset="42%" stop-color="#d97706"/>
          <stop offset="52%" stop-color="#fed7aa"/>
          <stop offset="68%" stop-color="#b45309"/>
          <stop offset="100%" stop-color="#2a0d02"/>
        </linearGradient>
        <linearGradient id="hgBrassGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#78350f"/>
          <stop offset="30%" stop-color="#fde047"/>
          <stop offset="65%" stop-color="#f59e0b"/>
          <stop offset="100%" stop-color="#451a03"/>
        </linearGradient>
      </defs>
      <ellipse cx="38" cy="70" rx="27" ry="4.5" fill="#2a233c" opacity="0.22"/>
      <circle cx="38" cy="5" r="3.2" fill="url(#hgBrassGrad)" stroke="#2a233c" stroke-width="1.1"/>
      <ellipse cx="38" cy="7.5" rx="14" ry="2.8" fill="url(#hgBrassGrad)" stroke="#2a233c" stroke-width="1"/>
      <ellipse cx="38" cy="9.5" rx="26" ry="4.8" fill="#451a03" stroke="#2a233c" stroke-width="1.2"/>
      <path d="M 12 9.5 C 12 11, 64 11, 64 9.5 L 64 12.8 C 64 14.8, 12 14.8, 12 12.8 Z" fill="url(#hgMahoganyGrad)"/>
      <ellipse cx="38" cy="12.8" rx="26" ry="4.8" fill="#78350f" stroke="#2a233c" stroke-width="1.2"/>
      <ellipse cx="38" cy="13.2" rx="19" ry="3.2" fill="url(#hgBrassGrad)" opacity="0.85"/>
      <ellipse cx="38" cy="61.5" rx="26" ry="4.8" fill="#78350f" stroke="#2a233c" stroke-width="1.2"/>
      <ellipse cx="38" cy="61.2" rx="19" ry="3.2" fill="url(#hgBrassGrad)" opacity="0.85"/>
      <path d="M 12 61.5 C 12 60, 64 60, 64 61.5 L 64 64.8 C 64 66.8, 12 66.8, 12 64.8 Z" fill="url(#hgMahoganyGrad)"/>
      <ellipse cx="38" cy="64.8" rx="26" ry="4.8" fill="#451a03" stroke="#2a233c" stroke-width="1.2"/>
      <ellipse cx="38" cy="67" rx="14" ry="2.8" fill="url(#hgBrassGrad)" stroke="#2a233c" stroke-width="1"/>
      <circle cx="38" cy="69.5" r="3.2" fill="url(#hgBrassGrad)" stroke="#2a233c" stroke-width="1.1"/>
      <rect x="36.5" y="13" width="3" height="49" fill="#3b1304" opacity="0.4"/>
      <path d="M 22 13.5 C 22 26.5, 34.5 32.5, 36.2 35.8 C 34.5 39, 22 45, 22 61 L 54 61 C 54 45, 41.5 39, 39.8 35.8 C 41.5 32.5, 54 26.5, 54 13.5 Z" fill="url(#hgGlassRefract)" stroke="#2a233c" stroke-width="1.4"/>
      ${progress < 0.96 ? `
        <path d="M 23 ${topSandY} C 30 ${topSandY + 2.5}, 46 ${topSandY + 2.5}, 53 ${topSandY} C 53 26.5, 41 32.5, 39 35.8 L 37 35.8 C 35 32.5, 23 26.5, 23 ${topSandY} Z" fill="url(#hgSandGrad)"/>
        <ellipse cx="38" cy="${topSandY}" rx="${Math.max(2, 14.5 * (1 - progress * 0.75))}" ry="2.8" fill="#fef08a"/>
        <ellipse cx="38" cy="${topSandY + 0.6}" rx="${Math.max(1, 10.5 * (1 - progress * 0.75))}" ry="1.7" fill="#fbbf24" opacity="0.85"/>
      ` : ''}
      ${progress > 0.04 ? `
        <path d="M 23 61 L 53 61 C 53 56, 47 ${botSandY + 7}, 38 ${botSandY} C 29 ${botSandY + 7}, 23 56, 23 61 Z" fill="url(#hgSandGrad)"/>
        <polygon points="38,${botSandY} 41.5,${botSandY + 4} 34.5,${botSandY + 4}" fill="#fef08a"/>
        <path d="M 38 ${botSandY} L 53 61 L 38 61 Z" fill="#78350f" opacity="0.22"/>
      ` : `<ellipse cx="38" cy="60.5" rx="8" ry="1.8" fill="url(#hgSandGrad)"/>`}
      ${(isRun || progress > 0) && progress < 0.98 ? `
        <line x1="38" y1="35.5" x2="38" y2="${Math.max(38, botSandY)}" stroke="#f59e0b" stroke-width="2.2" stroke-linecap="round"/>
        <line x1="38" y1="36" x2="38" y2="${Math.max(39, botSandY)}" stroke="#fef08a" stroke-width="1.1" stroke-linecap="round"/>
        ${isRun ? `
          <circle cx="38" cy="43" r="1.3" fill="#fef08a">
            <animate attributeName="cy" values="36;${botSandY};36" dur="0.52s" repeatCount="indefinite"/>
            <animate attributeName="opacity" values="1;0.4;1" dur="0.52s" repeatCount="indefinite"/>
          </circle>
          <circle cx="38.5" cy="48" r="1.1" fill="#fde047">
            <animate attributeName="cy" values="38;${botSandY};38" dur="0.4s" repeatCount="indefinite"/>
          </circle>
        ` : ''}
      ` : ''}
      <rect x="14" y="13" width="4.2" height="49" rx="1.4" fill="url(#hgMahoganyGrad)" stroke="#2a233c" stroke-width="1.1"/>
      <ellipse cx="16.1" cy="14" rx="2.8" ry="1" fill="url(#hgBrassGrad)"/>
      <ellipse cx="16.1" cy="61" rx="2.8" ry="1" fill="url(#hgBrassGrad)"/>
      <circle cx="16.1" cy="24" r="2.3" fill="url(#hgBrassGrad)" stroke="#2a233c" stroke-width="0.8"/>
      <circle cx="16.1" cy="50" r="2.3" fill="url(#hgBrassGrad)" stroke="#2a233c" stroke-width="0.8"/>
      <rect x="57.8" y="13" width="4.2" height="49" rx="1.4" fill="url(#hgMahoganyGrad)" stroke="#2a233c" stroke-width="1.1"/>
      <ellipse cx="59.9" cy="14" rx="2.8" ry="1" fill="url(#hgBrassGrad)"/>
      <ellipse cx="59.9" cy="61" rx="2.8" ry="1" fill="url(#hgBrassGrad)"/>
      <circle cx="59.9" cy="24" r="2.3" fill="url(#hgBrassGrad)" stroke="#2a233c" stroke-width="0.8"/>
      <circle cx="59.9" cy="50" r="2.3" fill="url(#hgBrassGrad)" stroke="#2a233c" stroke-width="0.8"/>
      <path d="M 24 16.5 C 24 26, 33 30.5, 34.8 33.5" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" fill="none" opacity="0.95"/>
      <path d="M 24 58 C 24 48, 33 43.5, 34.8 40" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" fill="none" opacity="0.9"/>
      <path d="M 51 16.5 C 51 24, 44 28.5, 42.2 31.5" stroke="#ffffff" stroke-width="1.2" stroke-linecap="round" fill="none" opacity="0.5"/>
      <path d="M 51 58 C 51 50, 44 45.5, 42.2 42" stroke="#ffffff" stroke-width="1.2" stroke-linecap="round" fill="none" opacity="0.45"/>
      <circle cx="48" cy="19" r="1.5" fill="#ffffff" opacity="0.9"/>
    </svg>
  `;
}

export function renderMiniPomodoroSvg(): string {
  return `
    <svg viewBox="0 0 34 34" width="28" height="28" style="display:block;filter:drop-shadow(0 1px 2px rgba(42,35,60,0.25));">
      <defs>
        <radialGradient id="miniPomoGrad" cx="36%" cy="32%" r="65%">
          <stop offset="0%" stop-color="#ff7b72"/>
          <stop offset="40%" stop-color="#ef4444"/>
          <stop offset="85%" stop-color="#b91c1c"/>
          <stop offset="100%" stop-color="#7f1d1d"/>
        </radialGradient>
      </defs>
      <ellipse cx="17" cy="30" rx="9" ry="2.2" fill="#2a233c" opacity="0.2"/>
      <path d="M 17 9 C 11 6.5, 5 11, 6 18 C 7 26, 12 29, 17 29 C 22 29, 27 26, 28 18 C 29 11, 23 6.5, 17 9 Z" fill="url(#miniPomoGrad)" stroke="#2a233c" stroke-width="1.1"/>
      <path d="M 9.5 13 C 7.5 16, 7.5 21, 9.5 24" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round" fill="none" opacity="0.8"/>
      <circle cx="12" cy="11.5" r="1.1" fill="#ffffff" opacity="0.9"/>
      <path d="M 17 9 C 17 5.5, 18.5 3.5, 20 2.5" stroke="#15803d" stroke-width="1.8" stroke-linecap="round" fill="none"/>
      <circle cx="17" cy="9.2" r="1.8" fill="#16a34a" stroke="#2a233c" stroke-width="0.8"/>
      <path d="M 17 9.2 L 11 11 L 14 9.5 Z" fill="#22c55e"/>
      <path d="M 17 9.2 L 23 11 L 20 9.5 Z" fill="#16a34a"/>
      <path d="M 17 9.2 L 16 14 L 17 12 Z" fill="#22c55e"/>
      <path d="M 17 9.2 L 18 14 L 17 12 Z" fill="#15803d"/>
    </svg>
  `;
}

export function renderCatpawHeroSvg(isRun: boolean): string {
  return renderCoffeeHeroSvg(isRun);
}

export function renderMiniPomoSvg(isLit = true): string {
  if (isLit) {
    return `
      <svg class="mini-slot-pixel-svg" viewBox="0 0 24 24" width="26" height="26" style="display:inline-block;vertical-align:middle;">
        <circle cx="12" cy="13.5" r="8" fill="#ef4444" stroke="#2a233c" stroke-width="1.3"/>
        <ellipse cx="9" cy="11.5" rx="1.6" ry="2.6" fill="#ffffff" opacity="0.85"/>
        <path d="M 12 6 C 12 4.5, 14 3, 15.5 2.5" stroke="#047857" stroke-width="1.6" stroke-linecap="round" fill="none"/>
        <polygon points="12,6.5 8.5,8 10,5.8 12,4.5 14,5.8 15.5,8" fill="#10b981"/>
      </svg>
    `;
  }
  return `
    <svg class="mini-slot-pixel-svg is-unlit-svg" viewBox="0 0 24 24" width="26" height="26" style="display:inline-block;vertical-align:middle;opacity:0.45;">
      <circle cx="12" cy="13.5" r="8" fill="#f1ece4" stroke="#a89f91" stroke-width="1.3" stroke-dasharray="2,2"/>
      <path d="M 12 6 C 12 4.5, 14 3, 15.5 2.5" stroke="#a89f91" stroke-width="1.6" stroke-linecap="round" fill="none"/>
    </svg>
  `;
}

export function renderMiniCoffeeSvg(isLit = true): string {
  if (isLit) {
    return `
      <svg class="mini-slot-pixel-svg" viewBox="0 0 24 24" width="26" height="26" style="display:inline-block;vertical-align:middle;">
        <ellipse cx="12" cy="18.5" rx="8.5" ry="2.2" fill="#d4c3aa" stroke="#2a233c" stroke-width="1.1"/>
        <path d="M 16.5 11 C 19.8 11, 20.2 16, 16 16.5" stroke="#2a233c" stroke-width="1.9" fill="none"/>
        <path d="M 6.5 10 L 17.5 10 C 17 16.5, 14.8 18, 12 18 C 9.2 18, 7 16.5, 6.5 10 Z" fill="#fffdfa" stroke="#2a233c" stroke-width="1.3"/>
        <ellipse cx="12" cy="10" rx="5.5" ry="1.8" fill="#54321d"/>
        <path d="M 10 7 C 9 4.8, 11 3.2, 10 1.5" stroke="#d4c3aa" stroke-width="1.3" stroke-linecap="round" fill="none"/>
      </svg>
    `;
  }
  return `
    <svg class="mini-slot-pixel-svg is-unlit-svg" viewBox="0 0 24 24" width="26" height="26" style="display:inline-block;vertical-align:middle;opacity:0.45;">
      <ellipse cx="12" cy="18.5" rx="8.5" ry="2.2" fill="#f1ece4" stroke="#a89f91" stroke-width="1.1" stroke-dasharray="2,2"/>
      <path d="M 6.5 10 L 17.5 10 C 17 16.5, 14.8 18, 12 18 C 9.2 18, 7 16.5, 6.5 10 Z" fill="#f1ece4" stroke="#a89f91" stroke-width="1.3" stroke-dasharray="2,2"/>
    </svg>
  `;
}

export function renderMiniHourglassSvg(isLit = true): string {
  if (isLit) {
    return `
      <svg class="mini-slot-pixel-svg" viewBox="0 0 30 30" width="32" height="32" style="display:inline-block;vertical-align:middle;">
        <ellipse cx="15" cy="28.5" rx="10.5" ry="1.4" fill="#2a233c" opacity="0.18"/>
        <circle cx="15" cy="1.2" r="1.4" fill="#fef08a" stroke="#2a233c" stroke-width="0.8"/>
        <rect x="2.5" y="1.5" width="25" height="3.5" rx="1.6" fill="#f59e0b" stroke="#2a233c" stroke-width="1.3"/>
        <line x1="5" y1="2.6" x2="25" y2="2.6" stroke="#fef08a" stroke-width="1" stroke-linecap="round"/>
        <rect x="2.5" y="24.8" width="25" height="3.5" rx="1.6" fill="#d97706" stroke="#2a233c" stroke-width="1.3"/>
        <line x1="5" y1="26" x2="25" y2="26" stroke="#fef08a" stroke-width="1" stroke-linecap="round"/>
        <circle cx="15" cy="28.8" r="1.4" fill="#fef08a" stroke="#2a233c" stroke-width="0.8"/>
        <rect x="4" y="4.8" width="2.4" height="20.2" rx="0.8" fill="#b45309" stroke="#2a233c" stroke-width="1"/>
        <rect x="23.6" y="4.8" width="2.4" height="20.2" rx="0.8" fill="#b45309" stroke="#2a233c" stroke-width="1"/>
        <circle cx="5.2" cy="14.8" r="1.4" fill="#fef08a" stroke="#2a233c" stroke-width="0.8"/>
        <circle cx="24.8" cy="14.8" r="1.4" fill="#fef08a" stroke="#2a233c" stroke-width="0.8"/>
        <path d="M 7.2 4.8 C 7.2 12, 13.5 13.8, 14.5 15 C 13.5 16.2, 7.2 18, 7.2 25 L 22.8 25 C 22.8 18, 16.5 16.2, 15.5 15 C 16.5 13.8, 22.8 12, 22.8 4.8 Z" fill="#fffdf9" stroke="#2a233c" stroke-width="1.4"/>
        <path d="M 8.5 7.2 C 12 8.8, 18 8.8, 21.5 7.2 C 21.5 11.5, 17.5 13.2, 15.5 14.5 L 14.5 14.5 C 12.5 13.2, 8.5 11.5, 8.5 7.2 Z" fill="#f59e0b"/>
        <ellipse cx="15" cy="7.2" rx="6.5" ry="1.4" fill="#fef08a"/>
        <path d="M 8.2 24.5 L 21.8 24.5 C 21.8 20.6, 18.5 18.5, 15 17 C 11.5 18.5, 8.2 20.6, 8.2 24.5 Z" fill="#d97706"/>
        <polygon points="15,17 16.6,19.2 13.4,19.2" fill="#fef08a"/>
        <line x1="15" y1="13.8" x2="15" y2="18.2" stroke="#fef08a" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M 8.8 6.8 C 8.8 10.8, 12 12.8, 13.5 14.2" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round" fill="none" opacity="0.95"/>
      </svg>
    `;
  }
  return `
    <svg class="mini-slot-pixel-svg is-unlit-svg" viewBox="0 0 30 30" width="32" height="32" style="display:inline-block;vertical-align:middle;opacity:0.65;">
      <rect x="3" y="2" width="24" height="3" rx="1.2" fill="#e2d9cd" stroke="#a89f91" stroke-width="1.1"/>
      <rect x="3" y="25" width="24" height="3" rx="1.2" fill="#e2d9cd" stroke="#a89f91" stroke-width="1.1"/>
      <rect x="4.5" y="5" width="2" height="20" rx="0.6" fill="#e2d9cd" stroke="#a89f91" stroke-width="0.9"/>
      <rect x="23.5" y="5" width="2" height="20" rx="0.6" fill="#e2d9cd" stroke="#a89f91" stroke-width="0.9"/>
      <path d="M 7.5 5 C 7.5 11.5, 13.5 13.5, 14.5 15 C 13.5 16.5, 7.5 18.5, 7.5 25 L 22.5 25 C 22.5 18.5, 16.5 16.5, 15.5 15 C 16.5 13.5, 22.5 11.5, 22.5 5 Z" fill="#fdfbf7" stroke="#b0a79a" stroke-width="1.2" stroke-dasharray="2.5,2"/>
    </svg>
  `;
}

export function renderMiniSunSvg(isLit: boolean): string {
  if (isLit) {
    const rays = [0, 45, 90, 135, 180, 225, 270, 315]
      .map((deg) => {
        const rad = (deg * Math.PI) / 180;
        const x1 = (16 + 9.5 * Math.cos(rad)).toFixed(1);
        const y1 = (16 + 9.5 * Math.sin(rad)).toFixed(1);
        const x2 = (16 + 13 * Math.cos(rad)).toFixed(1);
        const y2 = (16 + 13 * Math.sin(rad)).toFixed(1);
        return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#f59e0b" stroke-width="1.8" stroke-linecap="round"/>`;
      })
      .join('');
    return `
      <svg class="mini-slot-pixel-svg is-lit-sun" viewBox="0 0 32 32" width="28" height="28" style="display:inline-block;vertical-align:middle;filter:drop-shadow(0 0 4px rgba(245,158,11,0.6));">
        <defs>
          <radialGradient id="miniSunGrad" cx="35%" cy="32%" r="68%">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="25%" stop-color="#fef08a"/>
            <stop offset="65%" stop-color="#f59e0b"/>
            <stop offset="100%" stop-color="#ea580c"/>
          </radialGradient>
        </defs>
        ${rays}
        <circle cx="16" cy="16" r="8" fill="url(#miniSunGrad)" stroke="#2a233c" stroke-width="1.3"/>
        <circle cx="13.8" cy="13.8" r="1.4" fill="#ffffff" opacity="0.9"/>
      </svg>
    `;
  }
  return `
    <svg class="mini-slot-pixel-svg is-unlit-sun" viewBox="0 0 32 32" width="28" height="28" style="display:inline-block;vertical-align:middle;opacity:0.55;">
      <circle cx="16" cy="16" r="11" fill="#F5EFE6" stroke="#b0a79a" stroke-width="1.2" stroke-dasharray="2.5,2"/>
    </svg>
  `;
}

export function renderMiniFullMoonSvg(isLit: boolean): string {
  if (isLit) {
    return `
      <svg class="mini-slot-pixel-svg is-lit-full-moon" viewBox="0 0 32 32" width="28" height="28" style="display:inline-block;vertical-align:middle;filter:drop-shadow(0 0 4px rgba(254,249,235,0.85)) drop-shadow(0 0 2px rgba(245,158,11,0.45));">
        <defs>
          <radialGradient id="fullMoonLitGrad" cx="35%" cy="32%" r="68%">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="35%" stop-color="#fffef7"/>
            <stop offset="70%" stop-color="#f5f0e6"/>
            <stop offset="100%" stop-color="#e3dacb"/>
          </radialGradient>
          <linearGradient id="fullMoonRimGlow" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.95"/>
            <stop offset="100%" stop-color="#fef3c7" stop-opacity="0.35"/>
          </linearGradient>
        </defs>
        <circle cx="16" cy="16" r="13" fill="url(#fullMoonLitGrad)" stroke="#2a233c" stroke-width="1.3"/>
        <circle cx="16" cy="16" r="11.8" fill="none" stroke="url(#fullMoonRimGlow)" stroke-width="0.8"/>
        <ellipse cx="12" cy="10" rx="3.5" ry="1.8" transform="rotate(-30 12 10)" fill="#ffffff" opacity="0.85"/>
        <circle cx="18" cy="11" r="0.8" fill="#ffffff" opacity="0.9"/>
      </svg>
    `;
  }
  return `
    <svg class="mini-slot-pixel-svg is-unlit-full-moon" viewBox="0 0 32 32" width="28" height="28" style="display:inline-block;vertical-align:middle;opacity:0.55;">
      <circle cx="16" cy="16" r="13" fill="#F5EFE6" stroke="#b0a79a" stroke-width="1.2" stroke-dasharray="2.5,2"/>
    </svg>
  `;
}

export function renderDragonBallMartialBadge(tierLevel: number, size = 28): string {
  switch (tierLevel) {
    case 0:
      return `
        <svg viewBox="0 0 36 36" width="${size}" height="${size}" style="display:inline-block;vertical-align:middle;flex-shrink:0;">
          <circle cx="18" cy="18" r="16.5" fill="#f97316" stroke="#2a233c" stroke-width="1.8"/>
          <circle cx="18" cy="18" r="12" fill="#ffffff" stroke="#2a233c" stroke-width="1.3"/>
          <text x="18" y="22.5" font-family="'Songti SC', 'SimSun', 'Noto Serif SC', serif" font-weight="900" font-size="14.5" text-anchor="middle" fill="#2a233c">龜</text>
        </svg>
      `;
    case 1:
      return `
        <svg viewBox="0 0 36 36" width="${size}" height="${size}" style="display:inline-block;vertical-align:middle;flex-shrink:0;">
          <defs>
            <linearGradient id="dbKintoGrad_${size}" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#fff59d"/>
              <stop offset="50%" stop-color="#fbc02d"/>
              <stop offset="100%" stop-color="#f57f17"/>
            </linearGradient>
          </defs>
          <circle cx="18" cy="18" r="16.5" fill="#38bdf8" stroke="#2a233c" stroke-width="1.8"/>
          <path d="M 6 25 Q 10 27 14 25" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" fill="none"/>
          <path d="M 11 23 C 8 23 6 19 9 17 C 8 13 13 11 16 13 C 18 9 25 9 27 13 C 30 13 32 16 30 19 C 32 22 29 24 25 24 C 21 24 19 25 14 24 Z" fill="url(#dbKintoGrad_${size})" stroke="#2a233c" stroke-width="1.4" stroke-linejoin="round"/>
          <path d="M 12 20 Q 15 17 19 19 Q 23 17 26 21" stroke="#d97706" stroke-width="1.2" stroke-linecap="round" fill="none"/>
          <polygon points="27,7 28.5,10.5 32,12 28.5,13.5 27,17 25.5,13.5 22,12 25.5,10.5" fill="#ffffff" stroke="#2a233c" stroke-width="0.8"/>
        </svg>
      `;
    case 2:
      return `
        <svg viewBox="0 0 36 36" width="${size}" height="${size}" style="display:inline-block;vertical-align:middle;flex-shrink:0;">
          <defs>
            <linearGradient id="dbBeanGrad_${size}" x1="20%" y1="0%" x2="80%" y2="100%">
              <stop offset="0%" stop-color="#86efac"/>
              <stop offset="60%" stop-color="#22c55e"/>
              <stop offset="100%" stop-color="#15803d"/>
            </linearGradient>
          </defs>
          <circle cx="18" cy="18" r="16.5" fill="#fef3c7" stroke="#2a233c" stroke-width="1.8"/>
          <ellipse cx="14" cy="20" rx="8" ry="7" fill="#d97706" stroke="#2a233c" stroke-width="1.4"/>
          <rect x="10.5" y="11" width="7" height="3" rx="1.5" fill="#b45309" stroke="#2a233c" stroke-width="1.2"/>
          <circle cx="14" cy="20" r="4.2" fill="#fffbeb" stroke="#2a233c" stroke-width="1"/>
          <text x="14" y="23" font-family="'Songti SC', 'SimSun', serif" font-weight="900" font-size="6.5" text-anchor="middle" fill="#78350f">仙</text>
          <ellipse cx="24.5" cy="18" rx="5" ry="7.5" transform="rotate(28 24.5 18)" fill="url(#dbBeanGrad_${size})" stroke="#2a233c" stroke-width="1.4"/>
          <path d="M 23 13 C 24 16 24 20 25.5 23" stroke="#86efac" stroke-width="1.2" stroke-linecap="round" fill="none"/>
          <circle cx="28" cy="10" r="1.5" fill="#f59e0b"/>
        </svg>
      `;
    case 3:
      return `
        <svg viewBox="0 0 36 36" width="${size}" height="${size}" style="display:inline-block;vertical-align:middle;flex-shrink:0;">
          <circle cx="18" cy="18" r="16.5" fill="#b91c1c" stroke="#2a233c" stroke-width="1.8"/>
          <path d="M 18 2 L 22 7 L 28 4 L 28 11 L 34 12 L 31 17 L 35 22 L 29 25 L 31 31 L 24 30 L 21 35 L 18 31 L 14 35 L 12 30 L 5 31 L 7 25 L 1 22 L 5 17 L 2 12 L 8 11 L 8 4 L 14 7 Z" fill="#ef4444" stroke="#2a233c" stroke-width="1.2" stroke-linejoin="round"/>
          <circle cx="18" cy="18" r="10.5" fill="#ffffff" stroke="#2a233c" stroke-width="1.4"/>
          <text x="18" y="16.5" font-family="'Songti SC', 'SimSun', serif" font-weight="900" font-size="7.5" text-anchor="middle" fill="#2a233c">界</text>
          <text x="18" y="24" font-family="'Songti SC', 'SimSun', serif" font-weight="900" font-size="7.5" text-anchor="middle" fill="#2a233c">王</text>
        </svg>
      `;
    case 4:
      return `
        <svg viewBox="0 0 36 36" width="${size}" height="${size}" style="display:inline-block;vertical-align:middle;flex-shrink:0;">
          <defs>
            <linearGradient id="dbSaiyanGrad_${size}" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#fef08a"/>
              <stop offset="50%" stop-color="#facc15"/>
              <stop offset="100%" stop-color="#eab308"/>
            </linearGradient>
          </defs>
          <circle cx="18" cy="18" r="16.5" fill="#f59e0b" stroke="#2a233c" stroke-width="1.8"/>
          <path d="M 18 2 L 22 8 L 29 4 L 28 11 L 35 12 L 31 18 L 36 24 L 29 26 L 30 33 L 23 31 L 18 36 L 13 31 L 6 33 L 7 26 L 0 24 L 5 18 L 1 12 L 8 11 L 7 4 L 14 8 Z" fill="url(#dbSaiyanGrad_${size})" stroke="#2a233c" stroke-width="1.4" stroke-linejoin="round"/>
          <circle cx="18" cy="18" r="10" fill="#ffffff" stroke="#2a233c" stroke-width="1.4"/>
          <text x="18" y="22.5" font-family="'Songti SC', 'SimSun', serif" font-weight="900" font-size="12" text-anchor="middle" fill="#2a233c">悟</text>
        </svg>
      `;
    case 5:
    default:
      return `
        <svg viewBox="0 0 36 36" width="${size}" height="${size}" style="display:inline-block;vertical-align:middle;flex-shrink:0;">
          <defs>
            <radialGradient id="dbShenBg_${size}" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stop-color="#fffbeb"/>
              <stop offset="60%" stop-color="#fef3c7"/>
              <stop offset="100%" stop-color="#fed7aa"/>
            </radialGradient>
            <radialGradient id="dbShenBall_${size}" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stop-color="#fef08a"/>
              <stop offset="60%" stop-color="#f59e0b"/>
              <stop offset="100%" stop-color="#d97706"/>
            </radialGradient>
          </defs>
          <circle cx="18" cy="18" r="16.5" fill="url(#dbShenBg_${size})" stroke="#2a233c" stroke-width="1.8"/>
          <path d="M 6 22 C 4 12 11 5 21 5 C 31 5 33 14 30 19" fill="none" stroke="#047857" stroke-width="4.8" stroke-linecap="round"/>
          <path d="M 6 22 C 4 12 11 5 21 5 C 31 5 33 14 30 19" fill="none" stroke="#10b981" stroke-width="3" stroke-linecap="round"/>
          <path d="M 8 13 L 6 10 M 12 7 L 11 4 M 18 5 L 18 2 M 25 7 L 27 4 M 31 12 L 34 10" stroke="#f59e0b" stroke-width="1.4" stroke-linecap="round"/>
          <path d="M 15 9 L 10 3 L 8 4 L 12 7 L 8 8 L 9 10 L 14 10 Z" fill="#fbbf24" stroke="#2a233c" stroke-width="0.8"/>
          <path d="M 21 9 L 26 3 L 28 4 L 24 7 L 28 8 L 27 10 L 22 10 Z" fill="#fbbf24" stroke="#2a233c" stroke-width="0.8"/>
          <polygon points="18,8 23,12 21,17 18,19 15,17 13,12" fill="#059669" stroke="#2a233c" stroke-width="1.3" stroke-linejoin="round"/>
          <polygon points="18,9.5 21.5,12.5 20,16 18,17.5 16,16 14.5,12.5" fill="#10b981"/>
          <ellipse cx="15.8" cy="13.2" rx="1.6" ry="1.1" transform="rotate(-15 15.8 13.2)" fill="#ef4444" stroke="#2a233c" stroke-width="0.6"/>
          <circle cx="15.6" cy="13" r="0.4" fill="#ffffff"/>
          <ellipse cx="20.2" cy="13.2" rx="1.6" ry="1.1" transform="rotate(15 20.2 13.2)" fill="#ef4444" stroke="#2a233c" stroke-width="0.6"/>
          <circle cx="20.4" cy="13" r="0.4" fill="#ffffff"/>
          <path d="M 14 16 Q 7 18 3 24" stroke="#d97706" stroke-width="1.4" stroke-linecap="round" fill="none"/>
          <path d="M 22 16 Q 29 18 33 24" stroke="#d97706" stroke-width="1.4" stroke-linecap="round" fill="none"/>
          <circle cx="18" cy="26" r="6" fill="url(#dbShenBall_${size})" stroke="#2a233c" stroke-width="1.2"/>
          <polygon points="18,22.2 18.4,23.1 19.3,23.1 18.6,23.6 18.9,24.5 18,23.9 17.1,24.5 17.4,23.6 16.7,23.1 17.6,23.1" fill="#dc2626"/>
          <polygon points="18,26.7 18.4,27.6 19.3,27.6 18.6,28.1 18.9,29.0 18,28.4 17.1,29.0 17.4,28.1 16.7,27.6 17.6,27.6" fill="#dc2626"/>
          <polygon points="15.5,24.5 15.9,25.4 16.8,25.4 16.1,25.9 16.4,26.8 15.5,26.2 14.6,26.8 14.9,25.9 14.2,25.4 15.1,25.4" fill="#dc2626"/>
          <polygon points="20.5,24.5 20.9,25.4 21.8,25.4 21.1,25.9 21.4,26.8 20.5,26.2 19.6,26.8 19.9,25.9 19.2,25.4 20.1,25.4" fill="#dc2626"/>
        </svg>
      `;
  }
}
