export type SkyPeriod = 'morning' | 'noon' | 'afternoon' | 'dusk' | 'night';
export type SkyWeather = 'sunny' | 'rain' | 'cloudy' | 'snow';

export function getEffectiveSkyPeriod(hour: number, override?: string): SkyPeriod {
  if (override && override !== 'auto') {
    if (override === 'day') return 'morning';
    return override as SkyPeriod;
  }
  if (hour >= 6 && hour < 11) return 'morning';
  if (hour >= 11 && hour < 14) return 'noon';
  if (hour >= 14 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 19.5) return 'dusk';
  return 'night';
}

export function getLunarDayName(dayNum: number): string {
  const cn = [
    '', '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
    '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
    '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十',
  ];
  return cn[Math.min(30, Math.max(1, dayNum))] || `初${dayNum}`;
}

export function getEffectiveMoonPhase(override: string | undefined, date: Date = new Date()) {
  const knownNewMoon = new Date('2024-01-11T11:57:00Z').getTime();
  const synodicMonth = 29.53058867 * 86400 * 1000;
  const diff = date.getTime() - knownNewMoon;
  const cyclePos = ((diff % synodicMonth) + synodicMonth) % synodicMonth;
  const age = (cyclePos / synodicMonth) * 29.53058867;
  const lunarDayNum = Math.min(30, Math.max(1, Math.floor(age) + 1));
  const lunarDayName = getLunarDayName(lunarDayNum);

  const map: Record<string, any> = {
    full: { phase: 'full', name: '满月 / 望日', symbol: '🌕', lunarDayName: '十五', schedule: '农历十五~十八' },
    first_quarter: { phase: 'first_quarter', name: '上弦月', symbol: '🌓', lunarDayName: '初八', schedule: '农历初八~初十' },
    last_quarter: { phase: 'last_quarter', name: '下弦月', symbol: '🌗', lunarDayName: '廿二', schedule: '农历廿二~廿三' },
    waxing_crescent: { phase: 'waxing_crescent', name: '蛾眉月', symbol: '🌙', lunarDayName: '初四', schedule: '农历初三~初七' },
    waning_crescent: { phase: 'waning_crescent', name: '残月 / 晓月', symbol: '🌘', lunarDayName: '廿六', schedule: '农历廿四~廿九' },
  };
  if (override && override !== 'auto' && map[override]) {
    return { ...map[override], age, lunarDayNum };
  }

  if (age < 2.5 || age >= 27.5) {
    return { phase: 'waning_crescent', name: '残月 · 晓月', symbol: '🌘', lunarDayName, lunarDayNum, age, schedule: '农历廿四~廿九' };
  } else if (age < 6.8) {
    return { phase: 'waxing_crescent', name: '蛾眉月 · 弯月', symbol: '🌙', lunarDayName, lunarDayNum, age, schedule: '农历初三~初七' };
  } else if (age < 10.5) {
    return { phase: 'first_quarter', name: '上弦月 · 半月', symbol: '🌓', lunarDayName, lunarDayNum, age, schedule: '农历初八~初十' };
  } else if (age < 18.5) {
    return { phase: 'full', name: '满月 · 望日', symbol: '🌕', lunarDayName, lunarDayNum, age, schedule: '农历十五~十八' };
  } else if (age < 23.5) {
    return { phase: 'last_quarter', name: '下弦月 · 半月', symbol: '🌗', lunarDayName, lunarDayNum, age, schedule: '农历廿二~廿三' };
  } else {
    return { phase: 'waning_crescent', name: '残月 · 晓弧', symbol: '🌘', lunarDayName, lunarDayNum, age, schedule: '农历廿四~廿九' };
  }
}

export function getEffectiveSkyWeather(override?: string, realWeather?: any): SkyWeather {
  if (override && override !== 'auto') {
    return override as SkyWeather;
  }
  if (realWeather) {
    if (realWeather.isRaining) return 'rain';
    if (realWeather.isSnowing) return 'snow';
    if (realWeather.isCloudy) return 'cloudy';
  }
  return 'sunny';
}

export interface MoonPhaseInfo {
  phase: string;
  name: string;
  symbol: string;
  lunarDayNum?: number;
  lunarDayName?: string;
}

export function renderLunarGuideCardInnerView(
  st: any,
  getEffectiveMoonPhase: (override?: string, date?: Date) => MoonPhaseInfo
): string {
  const realLunar = getEffectiveMoonPhase('auto');
  const dayNum = realLunar.lunarDayNum || 27;
  const isShuo = dayNum <= 2 || dayNum >= 30;
  const isEmei = dayNum >= 3 && dayNum <= 7;
  const isShangxian = dayNum >= 8 && dayNum <= 10;
  const isWang = dayNum >= 15 && dayNum <= 18;
  const isXiaxian = dayNum >= 22 && dayNum <= 23;
  const isCan = dayNum >= 24 && dayNum <= 29;

  let currentPhaseName = '残月 · 晓月';
  let currentPhaseGlyph = '🌘';
  let currentPhaseDesc = '破晓拂晓 · 晨见东方';
  if (isShuo) {
    currentPhaseName = '朔日 · 新月';
    currentPhaseGlyph = '🌑';
    currentPhaseDesc = '日月同升 · 隐于夜空';
  } else if (isEmei) {
    currentPhaseName = '蛾眉月';
    currentPhaseGlyph = '🌙';
    currentPhaseDesc = '黄昏斜照 · 见于西南';
  } else if (isShangxian) {
    currentPhaseName = '上弦月';
    currentPhaseGlyph = '🌓';
    currentPhaseDesc = '上半夜明 · 高照南天';
  } else if (isWang) {
    currentPhaseName = '望日 · 满月';
    currentPhaseGlyph = '🌕';
    currentPhaseDesc = '通宵圆照 · 彻夜澄明';
  } else if (isXiaxian) {
    currentPhaseName = '下弦月';
    currentPhaseGlyph = '🌗';
    currentPhaseDesc = '下半夜升 · 现于东方';
  }

  const isCollapsed = st.lunarGuideCollapsed !== false;

  return `
    <div class="sky-station-sec-header" data-toggle-lunar-guide style="cursor: pointer;" title="点击${isCollapsed ? '展开' : '收起'}月相观察规律">
      <div class="sky-sec-title-wrap">
        <span class="sky-sec-icon">🏮</span>
        <span class="sky-sec-title">农历月相规律</span>
        <span class="glow-tag sky-sec-tag" data-variant="neutral" data-size="sm">${isCollapsed ? '精简模式' : '全览模式'}</span>
      </div>
      <button type="button" class="sky-lunar-fold-btn" data-toggle-lunar-guide title="${isCollapsed ? '展开完整六相规律' : '收起月相规律'}">
        ${isCollapsed ? '展开规律 ⌄' : '收起 ⌃'}
      </button>
    </div>
    ${
      isCollapsed
        ? `
      <div class="sky-lunar-compact-strip" data-toggle-lunar-guide title="点击展开完整六阶段农历天文规律">
        <div class="lunar-compact-left">
          <span class="lunar-compact-glyph">${currentPhaseGlyph}</span>
          <span class="lunar-compact-day">今日${realLunar.lunarDayName || ''}</span>
          <span class="lunar-compact-sep">·</span>
          <span class="lunar-compact-name">${currentPhaseName.split(' · ')[0]}</span>
        </div>
        <div class="lunar-compact-desc">${currentPhaseDesc}</div>
        <span class="lunar-compact-hint">展开 ⌄</span>
      </div>
    `
        : `
      <div class="sky-lunar-guide">
        <div class="lunar-guide-item ${isShuo ? 'is-today' : ''}">
          <div class="lunar-item-head">
            <span class="lunar-glyph">🌑</span>
            <span class="lunar-name">朔日 · 新月 <small>(初一~初二)</small></span>
          </div>
          <div class="lunar-desc">日月同升 · 隐于夜空</div>
          ${isShuo ? `<span class="lunar-today-badge">✦ 今日(${realLunar.lunarDayName || ''})</span>` : ''}
        </div>
        <div class="lunar-guide-item ${isEmei ? 'is-today' : ''}">
          <div class="lunar-item-head">
            <span class="lunar-glyph">🌙</span>
            <span class="lunar-name">蛾眉月 <small>(初三~初七)</small></span>
          </div>
          <div class="lunar-desc">黄昏斜照 · 见于西南</div>
          ${isEmei ? `<span class="lunar-today-badge">✦ 今日(${realLunar.lunarDayName || ''})</span>` : ''}
        </div>
        <div class="lunar-guide-item ${isShangxian ? 'is-today' : ''}">
          <div class="lunar-item-head">
            <span class="lunar-glyph">🌓</span>
            <span class="lunar-name">上弦月 <small>(初八~初十)</small></span>
          </div>
          <div class="lunar-desc">上半夜明 · 高照南天</div>
          ${isShangxian ? `<span class="lunar-today-badge">✦ 今日(${realLunar.lunarDayName || ''})</span>` : ''}
        </div>
        <div class="lunar-guide-item ${isWang ? 'is-today' : ''}">
          <div class="lunar-item-head">
            <span class="lunar-glyph">🌕</span>
            <span class="lunar-name">望日 · 满月 <small>(十五~十八)</small></span>
          </div>
          <div class="lunar-desc">通宵圆照 · 彻夜澄明</div>
          ${isWang ? `<span class="lunar-today-badge">✦ 今日(${realLunar.lunarDayName || ''})</span>` : ''}
        </div>
        <div class="lunar-guide-item ${isXiaxian ? 'is-today' : ''}">
          <div class="lunar-item-head">
            <span class="lunar-glyph">🌗</span>
            <span class="lunar-name">下弦月 <small>(廿二~廿三)</small></span>
          </div>
          <div class="lunar-desc">下半夜升 · 现于东方</div>
          ${isXiaxian ? `<span class="lunar-today-badge">✦ 今日(${realLunar.lunarDayName || ''})</span>` : ''}
        </div>
        <div class="lunar-guide-item ${isCan ? 'is-today' : ''}">
          <div class="lunar-item-head">
            <span class="lunar-glyph">🌘</span>
            <span class="lunar-name">残月 · 晓月 <small>(廿四~廿九)</small></span>
          </div>
          <div class="lunar-desc">破晓拂晓 · 晨见东方</div>
          ${isCan ? `<span class="lunar-today-badge">✦ 今日(${realLunar.lunarDayName || ''})</span>` : ''}
        </div>
      </div>
    `
    }
  `;
}

export function renderSkyStationPopoverView(params: {
  st: any;
  effectivePeriod: string;
  effectiveWeather: string;
  hour: number;
  popPosStyle: string;
  getEffectiveMoonPhase: (override?: string, date?: Date) => MoonPhaseInfo;
}): string {
  const { st, effectivePeriod, effectiveWeather, hour, popPosStyle, getEffectiveMoonPhase } = params;
  if (!st.skyStationOpen) return '';
  const now = new Date();
  const curHourStr = `${String(hour).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const periodOverride = st.skyPeriodOverride || 'auto';
  const weatherOverride = st.skyWeatherOverride || 'auto';
  const moonOverride = st.skyMoonPhaseOverride || 'auto';
  const realLunar = getEffectiveMoonPhase('auto');
  const effectiveMoon = getEffectiveMoonPhase(st.skyMoonPhaseOverride).phase;

  const isTouchNoDrag = typeof document !== 'undefined'
    && (document.body.classList.contains('sb-phone-mode') || document.body.classList.contains('sb-tablet-mode'));

  return `
    <div class="glow-modal-backdrop sky-station-backdrop" id="skyStationBackdrop" data-sky-station-close="1"></div>
    <div class="glow-modal sky-station-popover ${st.skyStationPos && !isTouchNoDrag ? 'has-been-dragged' : 'popover-anim'}" id="skyStationPopover" style="${isTouchNoDrag ? '' : popPosStyle}">
      <div class="glow-modal-head sky-station-header"${isTouchNoDrag ? '' : ' data-sky-station-drag-header title="按住标题栏可随意拖动位置"'}>
        <div class="sky-station-title">
          <div class="sky-station-title-row">
            <span class="sky-station-pulse-dot"></span>
            <span class="sky-station-main-title">心流天幕 · 时空光景调控台</span>
            ${isTouchNoDrag ? '' : '<span class="glow-tag sky-drag-tag" data-variant="neutral" data-size="sm">⠿ 按住可拖动</span>'}
          </div>
        </div>
        <button type="button" class="glow-modal-close sky-station-close-btn" data-sky-station-close="1" aria-label="关闭调控台" title="关闭调控台 (ESC 或点击空白处)">
          <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>
      </div>

      <div class="glow-modal-body sky-station-body">
      <div class="glow-card sky-station-tip" data-variant="item">
        <span class="sky-tip-sparkle">✦</span>
        <div class="sky-tip-text">
          <b>时空机制：</b>天幕跟随系统时间、设备所在地天气与农历；每小时自动检查位置和天气。
        </div>
      </div>

      <div class="sky-station-body-grid">
        <div class="sky-station-col">
          <div class="glow-card sky-station-card" data-variant="section">
            <div class="sky-station-sec-header">
              <div class="sky-sec-title-wrap">
                <span class="sky-sec-icon">⏱</span>
                <span class="sky-sec-title">时段光景 (TIME OF DAY)</span>
              </div>
              <span class="glow-tag sky-sec-tag" data-variant="info" data-size="sm">自然昼夜</span>
            </div>
            <div class="sky-station-grid">
              <button type="button" class="gradient-glow-btn station-chip chip-span-2 ${periodOverride === 'auto' ? 'is-active' : ''}" data-variant="secondary" data-size="sm" data-particle="off" data-set-sky-period="auto">
                <span>◷ 实时自动跟随 (系统时间 ${curHourStr})</span>
              </button>
              <button type="button" class="gradient-glow-btn station-chip ${effectivePeriod === 'morning' && periodOverride !== 'auto' ? 'is-active' : ''}" data-variant="secondary" data-size="sm" data-particle="off" data-set-sky-period="morning" title="清晨旭日，朝气澄明 (06:00 ~ 11:00)">
                <span>🌅 晨曦初照 <small style="opacity:0.75;font-size:10px">(06:00~11:00)</small></span>
              </button>
              <button type="button" class="gradient-glow-btn station-chip ${effectivePeriod === 'noon' && periodOverride !== 'auto' ? 'is-active' : ''}" data-variant="secondary" data-size="sm" data-particle="off" data-set-sky-period="noon" title="正午烈日，天朗气清 (11:00 ~ 14:00)">
                <span>☀️ 烈日长空 <small style="opacity:0.75;font-size:10px">(11:00~14:00)</small></span>
              </button>
              <button type="button" class="gradient-glow-btn station-chip ${effectivePeriod === 'afternoon' && periodOverride !== 'auto' ? 'is-active' : ''}" data-variant="secondary" data-size="sm" data-particle="off" data-set-sky-period="afternoon" title="午后晴空，温和阳光 (14:00 ~ 17:00)">
                <span>🌤️ 晴空微醺 <small style="opacity:0.75;font-size:10px">(14:00~17:00)</small></span>
              </button>
              <button type="button" class="gradient-glow-btn station-chip ${effectivePeriod === 'dusk' && periodOverride !== 'auto' ? 'is-active' : ''}" data-variant="secondary" data-size="sm" data-particle="off" data-set-sky-period="dusk" title="傍晚日落，霞光漫天 (17:00 ~ 19:30)">
                <span>🌇 晚霞漫天 <small style="opacity:0.75;font-size:10px">(17:00~19:30)</small></span>
              </button>
              <button type="button" class="gradient-glow-btn station-chip chip-span-2 ${effectivePeriod === 'night' && periodOverride !== 'auto' ? 'is-active' : ''}" data-variant="secondary" data-size="sm" data-particle="off" data-set-sky-period="night" title="夜幕降临，幽夜星河 (19:30 ~ 次日06:00)">
                <span>🌙 幽夜星河 (夜间天幕 <small style="opacity:0.75;font-size:10px">19:30~06:00</small>)</span>
              </button>
            </div>
          </div>

          <div class="glow-card sky-station-card" data-variant="section">
            <div class="sky-station-sec-header">
              <div class="sky-sec-title-wrap">
                <span class="sky-sec-icon">☁</span>
                <span class="sky-sec-title">气象氛围 (WEATHER MATRIX)</span>
              </div>
              <span class="glow-tag sky-sec-tag" data-variant="info" data-size="sm">动效渲染</span>
            </div>
            <div class="sky-station-grid">
              <button type="button" class="gradient-glow-btn station-chip chip-span-2 ${weatherOverride === 'auto' ? 'is-active' : ''}" data-variant="secondary" data-size="sm" data-particle="off" data-set-sky-weather="auto">
                <span data-sky-local-weather-label>🌐 本地天气 (${st.realWeather?.condition || '待定位'} ${st.realWeather?.temp || ''})</span>
              </button>
              <button type="button" class="gradient-glow-btn station-chip ${effectiveWeather === 'sunny' && weatherOverride !== 'auto' ? 'is-active' : ''}" data-variant="secondary" data-size="sm" data-particle="off" data-set-sky-weather="sunny">
                <span>☀️ 晴空万里</span>
              </button>
              <button type="button" class="gradient-glow-btn station-chip ${effectiveWeather === 'rain' && weatherOverride !== 'auto' ? 'is-active' : ''}" data-variant="secondary" data-size="sm" data-particle="off" data-set-sky-weather="rain">
                <span>🌧️ 淅沥霖雨</span>
              </button>
              <button type="button" class="gradient-glow-btn station-chip ${effectiveWeather === 'cloudy' && weatherOverride !== 'auto' ? 'is-active' : ''}" data-variant="secondary" data-size="sm" data-particle="off" data-set-sky-weather="cloudy">
                <span>☁️ 闲云漫卷</span>
              </button>
              <button type="button" class="gradient-glow-btn station-chip ${effectiveWeather === 'snow' && weatherOverride !== 'auto' ? 'is-active' : ''}" data-variant="secondary" data-size="sm" data-particle="off" data-set-sky-weather="snow">
                <span>❄️ 静谧飘雪</span>
              </button>
            </div>
          </div>
        </div>

        <div class="sky-station-col">
          <div class="glow-card sky-station-card" data-variant="section">
            <div class="sky-station-sec-header">
              <div class="sky-sec-title-wrap">
                <span class="sky-sec-icon">🌙</span>
                <span class="sky-sec-title">夜幕月相 (LUNAR PHASE)</span>
              </div>
              <span class="glow-tag sky-sec-tag" data-variant="info" data-size="sm">夜间生效</span>
            </div>
            <div class="sky-station-grid">
              <button type="button" class="gradient-glow-btn station-chip chip-span-2 ${moonOverride === 'auto' ? 'is-active' : ''}" data-variant="secondary" data-size="sm" data-particle="off" data-set-sky-moon="auto">
                <span>◷ 真实农历跟随 (${realLunar.lunarDayName || ''} · ${realLunar.name.split(' · ')[0]} ${realLunar.symbol})</span>
              </button>
              <button type="button" class="gradient-glow-btn station-chip ${effectiveMoon === 'full' && moonOverride !== 'auto' ? 'is-active' : ''}" data-variant="secondary" data-size="sm" data-particle="off" data-set-sky-moon="full" title="农历十五 ~ 十八">
                <span>🌕 满月 · 望日 (十五~十八)</span>
              </button>
              <button type="button" class="gradient-glow-btn station-chip ${effectiveMoon === 'waxing_crescent' && moonOverride !== 'auto' ? 'is-active' : ''}" data-variant="secondary" data-size="sm" data-particle="off" data-set-sky-moon="waxing_crescent" title="农历初三 ~ 初七">
                <span>🌙 蛾眉月 (初三~初七)</span>
              </button>
              <button type="button" class="gradient-glow-btn station-chip ${effectiveMoon === 'first_quarter' && moonOverride !== 'auto' ? 'is-active' : ''}" data-variant="secondary" data-size="sm" data-particle="off" data-set-sky-moon="first_quarter" title="农历初八 ~ 初十">
                <span>🌓 上弦月 (初八~初十)</span>
              </button>
              <button type="button" class="gradient-glow-btn station-chip ${effectiveMoon === 'last_quarter' && moonOverride !== 'auto' ? 'is-active' : ''}" data-variant="secondary" data-size="sm" data-particle="off" data-set-sky-moon="last_quarter" title="农历廿二 ~ 廿三">
                <span>🌗 下弦月 (廿二~廿三)</span>
              </button>
              <button type="button" class="gradient-glow-btn station-chip chip-span-2 ${effectiveMoon === 'waning_crescent' && moonOverride !== 'auto' ? 'is-active' : ''}" data-variant="secondary" data-size="sm" data-particle="off" data-set-sky-moon="waning_crescent" title="农历廿四 ~ 廿九">
                <span>🌘 残月 · 晓月 (廿四~廿九)</span>
              </button>
            </div>
          </div>

          <div class="glow-card sky-station-card sky-lunar-guide-card" data-variant="section">
            ${renderLunarGuideCardInnerView(st, getEffectiveMoonPhase)}
          </div>
        </div>
      </div>
      </div>

      <div class="glow-modal-foot sky-station-footer">
        <span class="sky-footer-note">✦ 按 ESC、点击右上叉号或点击遮罩空白处均可退出</span>
        <button type="button" class="gradient-glow-btn station-reset-btn" data-variant="secondary" data-size="sm" data-particle="off" data-reset-all-sky title="全部维度重置为真实网络与系统时间自动跟随">
          ↺ 恢复全自动跟随
        </button>
      </div>
    </div>
  `;
}

export interface PixelSkyData {
  skyClass: string;
  statusChipClass: string;
  telemetryTag: string;
  skyKicker: string;
  skyPoem: string;
  skyBg: string;
  celestialHtml: string;
  skySvg: string;
  weatherHtml: string;
}

export function buildPixelSkyScene(
  period: SkyPeriod,
  weather: SkyWeather,
  realWeatherInfo: any,
  moonPhaseOverride: string | undefined,
  getEffectiveMoonPhase: (override?: string, date?: Date) => MoonPhaseInfo
): PixelSkyData {
  const skyClass = `pixel-sky-${period} weather-${weather}`;
  const statusChipClass = `telemetry-${period}`;
  let telemetryTag = '';
  let skyKicker = '';
  let skyPoem = '';
  let skyBg = '';
  let celestialHtml = '';
  let skySvg = '';
  let weatherHtml = '';

  if (weather === 'rain') {
    weatherHtml = `
      <div class="sky-weather-layer sky-weather-rain">
        <div class="rain-motion-layer rain-motion-back"><svg class="pixel-rain-canvas" viewBox="0 0 1000 120" preserveAspectRatio="none">
          <defs>
            <pattern id="rainPatBack" width="100" height="60" patternUnits="userSpaceOnUse">
              <line x1="12" y1="0" x2="8" y2="18" stroke="#93c5fd" stroke-width="1.2" opacity="0.4" stroke-dasharray="8 6"/>
              <line x1="45" y1="20" x2="41" y2="38" stroke="#bfdbfe" stroke-width="1.2" opacity="0.35" stroke-dasharray="7 5"/>
              <line x1="78" y1="10" x2="74" y2="28" stroke="#93c5fd" stroke-width="1.2" opacity="0.45" stroke-dasharray="9 7"/>
            </pattern>
          </defs>
          <rect x="-200" y="-120" width="1400" height="360" fill="url(#rainPatBack)"/>
        </svg></div>
        <div class="rain-motion-layer rain-motion-front"><svg class="pixel-rain-canvas" viewBox="0 0 1000 120" preserveAspectRatio="none">
          <defs>
            <pattern id="rainPatFront" width="120" height="75" patternUnits="userSpaceOnUse">
              <line x1="20" y1="0" x2="15" y2="24" stroke="#dbeafe" stroke-width="1.8" opacity="0.75" stroke-dasharray="12 8"/>
              <line x1="68" y1="25" x2="63" y2="50" stroke="#ffffff" stroke-width="1.6" opacity="0.7" stroke-dasharray="11 9"/>
              <line x1="105" y1="12" x2="100" y2="36" stroke="#dbeafe" stroke-width="1.8" opacity="0.65" stroke-dasharray="10 8"/>
            </pattern>
          </defs>
          <rect x="-200" y="-120" width="1400" height="360" fill="url(#rainPatFront)"/>
        </svg></div>
        <div class="sky-rain-mist"></div>
      </div>
    `;
  } else if (weather === 'snow') {
    weatherHtml = `
      <div class="sky-weather-layer sky-weather-snow">
        <div class="snow-motion-layer"><svg class="pixel-snow-canvas" viewBox="0 0 1000 120" preserveAspectRatio="none">
          <defs>
            <pattern id="pixelSnowPat" width="110" height="70" patternUnits="userSpaceOnUse">
              <rect x="15" y="10" width="3" height="3" fill="#ffffff" opacity="0.85"/>
              <rect x="45" y="35" width="2" height="2" fill="#e0e7ff" opacity="0.75"/>
              <rect x="75" y="15" width="4" height="4" fill="#ffffff" opacity="0.9"/>
              <rect x="90" y="55" width="2" height="2" fill="#ffffff" opacity="0.7"/>
              <polygon points="30,50 32,48 34,50 32,52" fill="#ffffff" opacity="0.8"/>
            </pattern>
          </defs>
          <rect x="-200" y="-120" width="1400" height="360" fill="url(#pixelSnowPat)"/>
        </svg></div>
      </div>
    `;
  }

  if (weather === 'rain') {
    if (period === 'morning') {
      telemetryTag = '晨雨  · 听雨心流 🌧️';
      skyKicker = '✦ 晨雨 · 听雨心流';
      skyPoem = '窗外霖雨霏霏，心安于室，在淅沥雨声中写就专注篇章。';
      skyBg = 'linear-gradient(180deg, #2b394e 0%, #3f4f66 34%, #586c85 64%, #7c90aa 82%, #b5c7db 94%, #f1f5f9 100%)';
    } else if (period === 'noon') {
      telemetryTag = '午雨  · 霖雨霏霏 🌧️';
      skyKicker = '✦ 雨幕 · 霖雨霏霏';
      skyPoem = '云深雨润，心无外物，在清凉水汽中专注当下。';
      skyBg = 'linear-gradient(180deg, #243447 0%, #35475c 34%, #4d617a 64%, #6d84a0 82%, #a8bdd5 94%, #e2e8f0 100%)';
    } else if (period === 'afternoon') {
      telemetryTag = '微雨  · 细雨润物 🌧️';
      skyKicker = '✦ 润物 · 细雨润物';
      skyPoem = '午后微雨敲窗，岁月静好，从容安享一段深耕。';
      skyBg = 'linear-gradient(180deg, #2a3446 0%, #3e485c 34%, #5a6478 64%, #7d889c 82%, #b6c3d4 94%, #f1f5f9 100%)';
    } else if (period === 'dusk') {
      telemetryTag = '暮雨  · 昏雨叩窗 🌧️';
      skyKicker = '✦ 暮雨 · 昏雨叩窗';
      skyPoem = '暮雨湿流光，灯火初暖，最宜沉浸一隅安享独处。';
      skyBg = 'linear-gradient(180deg, #231c2d 0%, #372b3f 30%, #543b59 58%, #7e4d6a 78%, #b36b77 90%, #fed7aa 100%)';
    } else {
      telemetryTag = '夜雨  · 深宵听雨 🌧️';
      skyKicker = '✦ 夜雨 · 深宵听雨';
      skyPoem = '夜雨敲窗，万籁沉寂，在温润水声中理清所有思绪。';
      skyBg = 'linear-gradient(180deg, #070913 0%, #0c1424 32%, #141f36 62%, #223253 84%, #34486f 100%)';
    }
  } else if (weather === 'cloudy') {
    skyKicker = '✦ 浮云 · 闲云漫卷';
    skyPoem = '浮云聚散，心无挂碍，在平静中沉潜发力。';
    if (period === 'night') {
      telemetryTag = '幽夜  · 浓云遮月 ☁️';
      skyBg = 'linear-gradient(180deg, #090d1a 0%, #11192e 32%, #1a2744 65%, #273859 86%, #3a4b6e 100%)';
    } else if (period === 'dusk') {
      telemetryTag = '暮色  · 苍茫云海 ☁️';
      skyBg = 'linear-gradient(180deg, #2b1f3d 0%, #452b52 28%, #6d3b64 54%, #a84e62 74%, #e2755b 88%, #fed7aa 96%, #fef3c7 100%)';
    } else {
      telemetryTag = `${period === 'morning' ? '晨曦' : period === 'noon' ? '正午' : '午后'} · 闲云漫卷 ☁️`;
      skyBg = 'linear-gradient(180deg, #334862 0%, #476182 30%, #6885a7 58%, #9bb2ce 78%, #e2e8f0 90%, #fef3c7 100%)';
    }
  } else if (weather === 'snow') {
    skyKicker = '✦ 银雪 · 飞雪漫漫';
    skyPoem = '落雪无声，万物沉寂，于纯白世界独享片刻专注。';
    if (period === 'night') {
      telemetryTag = '夜雪  · 深宵听雪 ❄️';
      skyBg = 'linear-gradient(180deg, #0f1226 0%, #1b213d 32%, #293259 64%, #404d7c 85%, #566494 100%)';
    } else if (period === 'dusk') {
      telemetryTag = '暮雪  · 暮雪千山 ❄️';
      skyBg = 'linear-gradient(180deg, #2a1f33 0%, #44324f 30%, #6d476f 58%, #9f5e82 78%, #d87d85 90%, #fed7aa 100%)';
    } else {
      telemetryTag = `${period === 'morning' ? '晨雪' : period === 'noon' ? '素雪' : '午雪'} · 银雪漫漫 ❄️`;
      skyBg = 'linear-gradient(180deg, #3d5170 0%, #577094 32%, #7c98c0 62%, #abc3e2 84%, #dbe7f6 94%, #f8fafc 100%)';
    }
  } else {
    if (period === 'morning') {
      telemetryTag = '晨光  · 晴空初照 ☀️';
      skyKicker = '✦ 晨光 · 清晨初照';
      skyPoem = '云端初晴，万物澄明，在此安放今日的心流与创作。';
      skyBg = 'linear-gradient(180deg, #2563eb 0%, #4f46e5 30%, #818cf8 60%, #fed7aa 85%, #fef3c7 100%)';
    } else if (period === 'noon') {
      telemetryTag = '正午  · 烈日长空 ☀️';
      skyKicker = '✦ 正午 · 烈日长空';
      skyPoem = '碧空无垠，光芒炽热，在此保持全神贯注的高能心流。';
      skyBg = 'linear-gradient(180deg, #1d4ed8 0%, #2563eb 28%, #3b82f6 56%, #60a5fa 78%, #bae6fd 90%, #fef9c3 100%)';
    } else if (period === 'afternoon') {
      telemetryTag = '午后  · 晴空微醺 🌤️';
      skyKicker = '✦ 暖阳 · 晴空微醺';
      skyPoem = '暖阳西斜，微风渐起，不疾不徐安享属于自己的深耕。';
      skyBg = 'linear-gradient(180deg, #1e4f9b 0%, #2e6db5 30%, #5b96d6 58%, #93c5fd 78%, #fed7aa 92%, #fef3c7 100%)';
    } else if (period === 'dusk') {
      telemetryTag = '暮光  · 晚霞漫天 🌇';
      skyKicker = '✦ 暮光 · 晚霞漫天';
      skyPoem = '暮色正浓，心神内敛，沉入这段最专注的时光。';
      skyBg = 'linear-gradient(180deg, #1e1b4b 0%, #3b1344 26%, #701a45 52%, #b91c1c 74%, #ea580c 88%, #fed7aa 96%, #fef3c7 100%)';
    } else {
      telemetryTag = '幽夜  · 星河长明 🌙';
      skyKicker = '✦ 幽夜星河  · 万籁归寂';
      skyPoem = '万籁俱寂，星河长明，在深夜的安宁中从容生长。';
      skyBg = 'linear-gradient(180deg, #050713 0%, #0b1124 28%, #131c38 58%, #1f2552 80%, #333a6b 94%, #444b7d 100%)';
    }
  }

  if (realWeatherInfo && realWeatherInfo.temp) {
    telemetryTag += ` · ${realWeatherInfo.temp}`;
  }

  const isRain = weather === 'rain';
  const isSnow = weather === 'snow';
  const isNight = period === 'night';
  const isDusk = period === 'dusk';
  const isCloudy = weather === 'cloudy';

  if (isRain || isSnow) {
    celestialHtml = '';
  } else if (period === 'morning') {
    celestialHtml = `
      <div class="sky-celestial morning-celestial">
        <svg viewBox="0 0 108 108" width="108" height="108" style="overflow:visible;">
          <defs>
            <radialGradient id="sunCoronaMorn" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="#fffbeb" stop-opacity="1"/>
              <stop offset="35%" stop-color="#fed7aa" stop-opacity="0.8"/>
              <stop offset="68%" stop-color="#fde047" stop-opacity="0.38"/>
              <stop offset="88%" stop-color="#fbbf24" stop-opacity="0.12"/>
              <stop offset="100%" stop-color="#f59e0b" stop-opacity="0"/>
            </radialGradient>
            <radialGradient id="sunFireRimMorn" cx="50%" cy="50%" r="50%">
              <stop offset="50%" stop-color="#fed7aa" stop-opacity="0.95"/>
              <stop offset="75%" stop-color="#fde047" stop-opacity="0.8"/>
              <stop offset="92%" stop-color="#fbbf24" stop-opacity="0.35"/>
              <stop offset="100%" stop-color="#f59e0b" stop-opacity="0"/>
            </radialGradient>
            <radialGradient id="sunDiskMorn" cx="44%" cy="40%" r="58%">
              <stop offset="0%" stop-color="#ffffff"/>
              <stop offset="30%" stop-color="#fffbeb"/>
              <stop offset="65%" stop-color="#fed7aa"/>
              <stop offset="88%" stop-color="#fde047"/>
              <stop offset="100%" stop-color="#f59e0b"/>
            </radialGradient>
          </defs>
          <circle cx="54" cy="54" r="53" fill="url(#sunCoronaMorn)"/>
          <circle cx="54" cy="54" r="42" fill="url(#sunFireRimMorn)"/>
          <circle cx="54" cy="54" r="31" fill="url(#sunDiskMorn)"/>
          <ellipse cx="45" cy="44" rx="7" ry="4" transform="rotate(-30 45 44)" fill="#ffffff" opacity="0.65"/>
        </svg>
      </div>
    `;
  } else if (period === 'noon') {
    celestialHtml = `
      <div class="sky-celestial noon-celestial">
        <svg viewBox="0 0 108 108" width="108" height="108" style="overflow:visible;">
          <defs>
            <radialGradient id="sunCoronaNoon" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="#ffffff" stop-opacity="1"/>
              <stop offset="35%" stop-color="#fef08a" stop-opacity="0.85"/>
              <stop offset="68%" stop-color="#fde047" stop-opacity="0.45"/>
              <stop offset="88%" stop-color="#f59e0b" stop-opacity="0.12"/>
              <stop offset="100%" stop-color="#f59e0b" stop-opacity="0"/>
            </radialGradient>
            <radialGradient id="sunFireRimNoon" cx="50%" cy="50%" r="50%">
              <stop offset="50%" stop-color="#ffffff" stop-opacity="0.95"/>
              <stop offset="75%" stop-color="#fef08a" stop-opacity="0.85"/>
              <stop offset="92%" stop-color="#fde047" stop-opacity="0.35"/>
              <stop offset="100%" stop-color="#f59e0b" stop-opacity="0"/>
            </radialGradient>
            <radialGradient id="sunDiskNoon" cx="46%" cy="42%" r="56%">
              <stop offset="0%" stop-color="#ffffff"/>
              <stop offset="30%" stop-color="#ffffff"/>
              <stop offset="65%" stop-color="#fffde7"/>
              <stop offset="88%" stop-color="#fef08a"/>
              <stop offset="100%" stop-color="#fde047"/>
            </radialGradient>
          </defs>
          <circle cx="54" cy="54" r="53" fill="url(#sunCoronaNoon)"/>
          <circle cx="54" cy="54" r="44" fill="url(#sunFireRimNoon)"/>
          <circle cx="54" cy="54" r="34" fill="url(#sunDiskNoon)"/>
          <ellipse cx="45" cy="44" rx="8" ry="4.5" transform="rotate(-30 45 44)" fill="#ffffff" opacity="0.75"/>
        </svg>
      </div>
    `;
  } else if (period === 'afternoon') {
    celestialHtml = `
      <div class="sky-celestial afternoon-celestial">
        <svg viewBox="0 0 108 108" width="108" height="108" style="overflow:visible;">
          <defs>
            <radialGradient id="sunCoronaAft" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="#fffbeb" stop-opacity="1"/>
              <stop offset="35%" stop-color="#fef08a" stop-opacity="0.8"/>
              <stop offset="68%" stop-color="#f59e0b" stop-opacity="0.4"/>
              <stop offset="88%" stop-color="#d97706" stop-opacity="0.12"/>
              <stop offset="100%" stop-color="#d97706" stop-opacity="0"/>
            </radialGradient>
            <radialGradient id="sunFireRimAft" cx="50%" cy="50%" r="50%">
              <stop offset="50%" stop-color="#fef08a" stop-opacity="0.95"/>
              <stop offset="75%" stop-color="#f59e0b" stop-opacity="0.8"/>
              <stop offset="92%" stop-color="#d97706" stop-opacity="0.35"/>
              <stop offset="100%" stop-color="#b45309" stop-opacity="0"/>
            </radialGradient>
            <radialGradient id="sunDiskAft" cx="44%" cy="40%" r="58%">
              <stop offset="0%" stop-color="#ffffff"/>
              <stop offset="25%" stop-color="#fffde7"/>
              <stop offset="60%" stop-color="#fef08a"/>
              <stop offset="85%" stop-color="#f59e0b"/>
              <stop offset="100%" stop-color="#d97706"/>
            </radialGradient>
          </defs>
          <circle cx="54" cy="54" r="53" fill="url(#sunCoronaAft)"/>
          <circle cx="54" cy="54" r="43" fill="url(#sunFireRimAft)"/>
          <circle cx="54" cy="54" r="32" fill="url(#sunDiskAft)"/>
          <ellipse cx="45" cy="45" rx="7" ry="4" transform="rotate(-30 45 45)" fill="#ffffff" opacity="0.65"/>
        </svg>
      </div>
    `;
  } else if (period === 'dusk') {
    celestialHtml = `
      <div class="sky-celestial dusk-celestial">
        <svg viewBox="0 0 108 108" width="108" height="108" style="overflow:visible;">
          <defs>
            <radialGradient id="duskCorona" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="#fde047" stop-opacity="1"/>
              <stop offset="35%" stop-color="#f97316" stop-opacity="0.9"/>
              <stop offset="65%" stop-color="#ea580c" stop-opacity="0.55"/>
              <stop offset="85%" stop-color="#c2410c" stop-opacity="0.18"/>
              <stop offset="100%" stop-color="#9a3412" stop-opacity="0"/>
            </radialGradient>
            <radialGradient id="duskFireRim" cx="50%" cy="50%" r="50%">
              <stop offset="50%" stop-color="#fde047" stop-opacity="0.95"/>
              <stop offset="75%" stop-color="#f97316" stop-opacity="0.8"/>
              <stop offset="92%" stop-color="#ea580c" stop-opacity="0.35"/>
              <stop offset="100%" stop-color="#c2410c" stop-opacity="0"/>
            </radialGradient>
            <radialGradient id="duskDisk" cx="44%" cy="40%" r="58%">
              <stop offset="0%" stop-color="#fffbeb"/>
              <stop offset="30%" stop-color="#fde047"/>
              <stop offset="65%" stop-color="#f97316"/>
              <stop offset="85%" stop-color="#ea580c"/>
              <stop offset="100%" stop-color="#c2410c"/>
            </radialGradient>
          </defs>
          <circle cx="54" cy="54" r="53" fill="url(#duskCorona)"/>
          <circle cx="54" cy="54" r="44" fill="url(#duskFireRim)"/>
          <circle cx="54" cy="54" r="33" fill="url(#duskDisk)"/>
          <ellipse cx="45" cy="44" rx="7" ry="4" transform="rotate(-30 45 44)" fill="#fffbeb" opacity="0.65"/>
        </svg>
      </div>
    `;
  } else {
    const moon = getEffectiveMoonPhase(moonPhaseOverride, new Date());
    telemetryTag = `幽夜 · ${moon.name.split(' · ')[0]} ${moon.symbol}`;
    if (realWeatherInfo && realWeatherInfo.temp) {
      telemetryTag += ` · ${realWeatherInfo.temp}`;
    }
    skyKicker = `✦ 幽夜星河 · ${moon.name} · 万籁归寂`;

    let moonSvgBody = '';
    if (moon.phase === 'first_quarter') {
      moonSvgBody = `
        <circle cx="54" cy="54" r="32" fill="#12162d" opacity="0.6" stroke="#263152" stroke-width="0.8"/>
        <path d="M 54 4 A 50 50 0 0 1 54 104 Z" fill="url(#pearlHalo)" opacity="0.8"/>
        <path d="M 54 22 A 32 32 0 0 1 54 86 Z" fill="url(#pearlDisk)" filter="drop-shadow(0 0 18px rgba(224, 231, 255, 0.9))"/>
        <line x1="54" y1="22" x2="54" y2="86" stroke="#ffffff" stroke-width="1.0" opacity="0.75"/>
      `;
    } else if (moon.phase === 'last_quarter') {
      moonSvgBody = `
        <circle cx="54" cy="54" r="32" fill="#12162d" opacity="0.6" stroke="#263152" stroke-width="0.8"/>
        <path d="M 54 4 A 50 50 0 0 0 54 104 Z" fill="url(#pearlHalo)" opacity="0.8"/>
        <path d="M 54 22 A 32 32 0 0 0 54 86 Z" fill="url(#pearlDisk)" filter="drop-shadow(0 0 18px rgba(224, 231, 255, 0.9))"/>
        <line x1="54" y1="22" x2="54" y2="86" stroke="#ffffff" stroke-width="1.0" opacity="0.75"/>
      `;
    } else if (moon.phase === 'waxing_crescent') {
      moonSvgBody = `
        <circle cx="54" cy="54" r="32" fill="#12162d" opacity="0.6" stroke="#263152" stroke-width="0.8"/>
        <path d="M 54 22 A 32 32 0 0 1 54 86 A 16 32 0 0 0 54 22 Z" fill="url(#pearlDisk)" filter="drop-shadow(0 0 16px rgba(224, 231, 255, 0.92))"/>
      `;
    } else if (moon.phase === 'waning_crescent') {
      moonSvgBody = `
        <circle cx="54" cy="54" r="32" fill="#12162d" opacity="0.6" stroke="#263152" stroke-width="0.8"/>
        <path d="M 54 22 A 32 32 0 0 0 54 86 A 16 32 0 0 1 54 22 Z" fill="url(#pearlDisk)" filter="drop-shadow(0 0 16px rgba(224, 231, 255, 0.92))"/>
      `;
    } else {
      moonSvgBody = `
        <circle cx="54" cy="54" r="53" fill="url(#pearlHalo)"/>
        <circle cx="54" cy="54" r="42" fill="url(#pearlRim)"/>
        <circle cx="54" cy="54" r="32" fill="url(#pearlDisk)"/>
        <g filter="url(#mariaBlur)" opacity="0.22" fill="#64748b">
          <path d="M 46 42 Q 54 36 60 44 Q 56 52 48 50 Z"/>
          <path d="M 52 58 Q 60 56 64 62 Q 58 68 50 64 Z"/>
          <path d="M 40 52 Q 46 48 48 56 Q 42 60 38 54 Z"/>
        </g>
      `;
    }

    celestialHtml = `
      <div class="sky-celestial night-celestial">
        <svg viewBox="0 0 108 108" width="108" height="108" style="overflow:visible;">
          <defs>
            <radialGradient id="pearlHalo" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="#e0e7ff" stop-opacity="0.85"/>
              <stop offset="42%" stop-color="#c7d2fe" stop-opacity="0.45"/>
              <stop offset="75%" stop-color="#a5b4fc" stop-opacity="0.15"/>
              <stop offset="100%" stop-color="#6366f1" stop-opacity="0"/>
            </radialGradient>
            <radialGradient id="pearlRim" cx="50%" cy="50%" r="50%">
              <stop offset="50%" stop-color="#ffffff" stop-opacity="0.95"/>
              <stop offset="78%" stop-color="#e0e7ff" stop-opacity="0.6"/>
              <stop offset="92%" stop-color="#c7d2fe" stop-opacity="0.2"/>
              <stop offset="100%" stop-color="#818cf8" stop-opacity="0"/>
            </radialGradient>
            <radialGradient id="pearlDisk" cx="44%" cy="40%" r="60%">
              <stop offset="0%" stop-color="#ffffff"/>
              <stop offset="42%" stop-color="#f8fafc"/>
              <stop offset="78%" stop-color="#e2e8f0"/>
              <stop offset="94%" stop-color="#cbd5e1"/>
              <stop offset="100%" stop-color="#94a3b8"/>
            </radialGradient>
            <filter id="mariaBlur" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="2"/>
            </filter>
          </defs>
          ${moonSvgBody}
        </svg>
      </div>
    `;
  }

  let cloudMainFill = '#ffffff';
  let cloudShadowFill = '#ccd8ff';
  let cloudOpacity = 0.94;
  if (isRain) {
    cloudMainFill = isNight ? '#161928' : '#334155';
    cloudShadowFill = isNight ? '#0b0e18' : '#1e293b';
    cloudOpacity = 0.96;
  } else if (isSnow) {
    cloudMainFill = isNight ? '#1a2034' : '#64748b';
    cloudShadowFill = isNight ? '#0d1322' : '#334155';
    cloudOpacity = 0.94;
  } else if (isNight) {
    cloudMainFill = isCloudy ? '#221b3a' : '#1e1838';
    cloudShadowFill = '#473d6b';
    cloudOpacity = 0.75;
  } else if (isCloudy) {
    cloudMainFill = '#cbd5e1';
    cloudShadowFill = '#94a3b8';
    cloudOpacity = 0.95;
  } else if (isDusk) {
    cloudMainFill = '#fed7aa';
    cloudShadowFill = '#be123c';
    cloudOpacity = 0.88;
  } else if (period === 'morning') {
    cloudMainFill = '#ffffff';
    cloudShadowFill = '#fed7aa';
    cloudOpacity = 0.95;
  } else if (period === 'afternoon') {
    cloudMainFill = '#ffffff';
    cloudShadowFill = '#fde047';
    cloudOpacity = 0.95;
  } else {
    cloudMainFill = '#ffffff';
    cloudShadowFill = '#ccd8ff';
    cloudOpacity = 0.96;
  }

  let skySvgContent = '';
  if (isRain) {
    skySvgContent = `
      <g fill="${cloudShadowFill}" opacity="0.72">
        <rect x="0" y="0" width="1000" height="26"/>
        <rect x="30" y="26" width="940" height="12"/>
        <rect x="70" y="38" width="340" height="14"/>
        <rect x="440" y="38" width="360" height="16"/>
        <rect x="820" y="38" width="180" height="12"/>
      </g>
      <g fill="${cloudMainFill}" opacity="${cloudOpacity}">
        <rect x="0" y="0" width="1000" height="20"/>
        <rect x="50" y="20" width="280" height="16"/>
        <rect x="350" y="20" width="320" height="18"/>
        <rect x="690" y="20" width="290" height="16"/>
        <rect x="90" y="34" width="200" height="12"/>
        <rect x="390" y="36" width="240" height="14"/>
        <rect x="730" y="34" width="210" height="12"/>
      </g>
    `;
  } else if (isSnow) {
    skySvgContent = `
      <g fill="${cloudShadowFill}" opacity="0.65">
        <rect x="0" y="0" width="1000" height="24"/>
        <rect x="40" y="24" width="920" height="12"/>
        <rect x="100" y="34" width="280" height="12"/>
        <rect x="460" y="34" width="360" height="14"/>
      </g>
      <g fill="${cloudMainFill}" opacity="${cloudOpacity}">
        <rect x="0" y="0" width="1000" height="18"/>
        <rect x="60" y="18" width="260" height="14"/>
        <rect x="360" y="18" width="300" height="16"/>
        <rect x="700" y="18" width="260" height="14"/>
        <rect x="110" y="30" width="170" height="10"/>
        <rect x="410" y="32" width="210" height="12"/>
        <rect x="750" y="30" width="170" height="10"/>
      </g>
    `;
  } else if (isNight) {
    skySvgContent = `
      <defs>
        <linearGradient id="meteorGrad1" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0"/>
          <stop offset="35%" stop-color="#93c5fd" stop-opacity="0.4"/>
          <stop offset="75%" stop-color="#fef08a" stop-opacity="0.85"/>
          <stop offset="100%" stop-color="#ffffff" stop-opacity="1"/>
        </linearGradient>
        <linearGradient id="meteorGrad2" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0"/>
          <stop offset="45%" stop-color="#c4b5fd" stop-opacity="0.5"/>
          <stop offset="80%" stop-color="#e0e7ff" stop-opacity="0.85"/>
          <stop offset="100%" stop-color="#ffffff" stop-opacity="1"/>
        </linearGradient>
        <linearGradient id="meteorGrad3" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0"/>
          <stop offset="40%" stop-color="#67e8f9" stop-opacity="0.5"/>
          <stop offset="85%" stop-color="#a5f3fc" stop-opacity="0.9"/>
          <stop offset="100%" stop-color="#ffffff" stop-opacity="1"/>
        </linearGradient>
        <linearGradient id="meteorGrad4" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0"/>
          <stop offset="50%" stop-color="#fed7aa" stop-opacity="0.5"/>
          <stop offset="85%" stop-color="#fef08a" stop-opacity="0.9"/>
          <stop offset="100%" stop-color="#ffffff" stop-opacity="1"/>
        </linearGradient>
        <linearGradient id="meteorGrad5" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0"/>
          <stop offset="45%" stop-color="#f472b6" stop-opacity="0.45"/>
          <stop offset="80%" stop-color="#fbcfe8" stop-opacity="0.85"/>
          <stop offset="100%" stop-color="#ffffff" stop-opacity="1"/>
        </linearGradient>
        <filter id="pStarGlow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="1.8" result="blur"/>
          <feComposite in="SourceGraphic" in2="blur" operator="over"/>
        </filter>
      </defs>
      <g class="night-meteor night-meteor-1">
        <line x1="0" y1="0" x2="65" y2="20" stroke="url(#meteorGrad1)" stroke-width="2.2" stroke-linecap="round"/>
        <circle cx="65" cy="20" r="5.2" fill="#93c5fd" opacity="0.32"/>
        <circle cx="65" cy="20" r="3.2" fill="#ffffff" opacity="0.65"/>
        <circle cx="65" cy="20" r="1.8" fill="#ffffff"/>
      </g>
      <g class="night-meteor night-meteor-2">
        <line x1="0" y1="0" x2="52" y2="16" stroke="url(#meteorGrad2)" stroke-width="1.8" stroke-linecap="round"/>
        <circle cx="52" cy="16" r="4.4" fill="#fde047" opacity="0.32"/>
        <circle cx="52" cy="16" r="2.7" fill="#ffffff" opacity="0.65"/>
        <circle cx="52" cy="16" r="1.5" fill="#ffffff"/>
      </g>
      <g class="night-meteor night-meteor-3">
        <line x1="0" y1="0" x2="58" y2="18" stroke="url(#meteorGrad3)" stroke-width="2.0" stroke-linecap="round"/>
        <circle cx="58" cy="18" r="4.8" fill="#67e8f9" opacity="0.32"/>
        <circle cx="58" cy="18" r="2.9" fill="#ffffff" opacity="0.65"/>
        <circle cx="58" cy="18" r="1.6" fill="#ffffff"/>
      </g>
      <g class="night-meteor night-meteor-4">
        <line x1="0" y1="0" x2="48" y2="15" stroke="url(#meteorGrad4)" stroke-width="1.6" stroke-linecap="round"/>
        <circle cx="48" cy="15" r="4.0" fill="#e0e7ff" opacity="0.32"/>
        <circle cx="48" cy="15" r="2.5" fill="#ffffff" opacity="0.65"/>
        <circle cx="48" cy="15" r="1.4" fill="#ffffff"/>
      </g>
      <g class="night-meteor night-meteor-5">
        <line x1="0" y1="0" x2="62" y2="19" stroke="url(#meteorGrad5)" stroke-width="2.1" stroke-linecap="round"/>
        <circle cx="62" cy="19" r="4.6" fill="#f472b6" opacity="0.32"/>
        <circle cx="62" cy="19" r="2.8" fill="#ffffff" opacity="0.65"/>
        <circle cx="62" cy="19" r="1.7" fill="#ffffff"/>
      </g>
      <g opacity="${isCloudy ? '0.75' : '1.0'}">
        <polygon class="pixel-star-twinkle star-twinkle-1" points="85,22 87,27 92,29 87,31 85,36 83,31 78,29 83,27" fill="#ffffff"/>
        <polygon class="pixel-star-twinkle star-twinkle-2" points="210,16 211.5,20 216,21.5 211.5,23 210,27 208.5,23 204,21.5 208.5,20" fill="#fef08a"/>
        <polygon class="pixel-star-twinkle star-twinkle-3" points="340,36 341.5,40 346,41.5 341.5,43 340,47 338.5,43 334,41.5 338.5,40" fill="#ffffff"/>
        <polygon class="pixel-star-twinkle star-twinkle-4" points="480,24 481.5,28 486,29.5 481.5,31 480,35 478.5,31 474,29.5 478.5,28" fill="#fed7aa"/>
        <polygon class="pixel-star-twinkle star-twinkle-5" points="620,18 621.5,22 626,23.5 621.5,25 620,29 618.5,25 614,23.5 618.5,22" fill="#93c5fd"/>
        <polygon class="pixel-star-twinkle star-twinkle-2" points="740,32 741.5,36 746,37.5 741.5,39 740,43 738.5,39 734,37.5 738.5,36" fill="#fef08a"/>
        <polygon class="pixel-star-twinkle star-twinkle-3" points="860,20 861.5,24 866,25.5 861.5,27 860,31 858.5,27 854,25.5 858.5,24" fill="#ffffff"/>
        <polygon class="pixel-star-twinkle star-twinkle-4" points="950,44 951.5,47 955,48 951.5,49 950,52 948.5,49 945,48 948.5,47" fill="#fed7aa"/>
      </g>
      <g fill="#ffffff" opacity="${isCloudy ? '0.65' : '0.92'}">
        <rect class="star-pulse-1" x="35" y="42" width="2" height="2"/>
        <rect class="star-pulse-2" x="65" y="18" width="2.5" height="2.5"/>
        <rect class="star-pulse-3" x="115" y="55" width="2" height="2"/>
        <rect class="star-pulse-4" x="155" y="28" width="3" height="3"/>
        <rect class="star-pulse-1" x="190" y="65" width="2" height="2"/>
        <rect class="star-pulse-2" x="240" y="22" width="2.5" height="2.5"/>
        <rect class="star-pulse-3" x="275" y="48" width="2" height="2"/>
        <rect class="star-pulse-4" x="315" y="15" width="2.5" height="2.5"/>
        <rect class="star-pulse-1" x="370" y="62" width="3" height="3"/>
        <rect class="star-pulse-2" x="415" y="26" width="2" height="2"/>
        <rect class="star-pulse-3" x="445" y="52" width="2.5" height="2.5"/>
        <rect class="star-pulse-4" x="510" y="18" width="2" height="2"/>
        <rect class="star-pulse-1" x="545" y="68" width="3" height="3"/>
        <rect class="star-pulse-2" x="580" y="30" width="2" height="2"/>
        <rect class="star-pulse-3" x="650" y="22" width="2.5" height="2.5"/>
        <rect class="star-pulse-4" x="685" y="58" width="2" height="2"/>
        <rect class="star-pulse-1" x="715" y="16" width="2.5" height="2.5"/>
        <rect class="star-pulse-2" x="770" y="64" width="2" height="2"/>
        <rect class="star-pulse-3" x="805" y="32" width="3" height="3"/>
        <rect class="star-pulse-4" x="840" y="72" width="2" height="2"/>
        <rect class="star-pulse-1" x="890" y="24" width="2.5" height="2.5"/>
        <rect class="star-pulse-2" x="915" y="58" width="2" height="2"/>
        <rect class="star-pulse-3" x="970" y="26" width="2.5" height="2.5"/>
        <rect class="star-pulse-4" x="988" y="56" width="2" height="2"/>
      </g>
      <g fill="${cloudMainFill}" opacity="${cloudOpacity}">
        <rect x="70" y="46" width="116" height="10"/>
        <rect x="84" y="36" width="92" height="10"/>
        <rect x="100" y="26" width="56" height="10"/>
        <rect x="116" y="18" width="28" height="8"/>
      </g>
      <g fill="${cloudShadowFill}" opacity="0.80">
        <rect x="650" y="58" width="128" height="10"/>
        <rect x="668" y="50" width="96" height="8"/>
        <rect x="688" y="42" width="56" height="8"/>
        <rect x="668" y="48" width="96" height="2" fill="${cloudShadowFill}" opacity="0.65"/>
      </g>
    `;
  } else if (isDusk) {
    skySvgContent = `
      <g fill="${cloudMainFill}" opacity="0.88">
        <rect x="50" y="52" width="138" height="10"/>
        <rect x="68" y="44" width="106" height="8"/>
        <rect x="88" y="38" width="66" height="6"/>
        <rect x="60" y="62" width="118" height="5" fill="#f43f5e" opacity="0.45"/>
      </g>
      <g fill="#fbcfe8" opacity="0.84">
        <rect x="310" y="40" width="148" height="10"/>
        <rect x="330" y="32" width="112" height="8"/>
        <rect x="354" y="24" width="70" height="8"/>
        <rect x="320" y="50" width="128" height="5" fill="${cloudShadowFill}" opacity="0.4"/>
      </g>
      <g fill="${cloudMainFill}" opacity="0.80">
        <rect x="680" y="70" width="124" height="8"/>
        <rect x="696" y="64" width="94" height="6"/>
        <rect x="688" y="78" width="108" height="4" fill="#c2410c" opacity="0.5"/>
      </g>
      ${!isRain && !isSnow ? `
        <g opacity="0.88">
          <path d="M 440 28 L 443 25 L 446 28 L 449 25 L 452 28" stroke="#fce7f3" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
          <path d="M 458 23 L 460.5 20.5 L 463 23 L 465.5 20.5 L 468 23" stroke="#fed7aa" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
          <path d="M 448 35 L 450.5 33 L 453 35 L 455.5 33 L 458 35" stroke="#fed7aa" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        </g>
      ` : ''}
    `;
  } else {
    skySvgContent = `
      <g fill="${cloudMainFill}" opacity="${cloudOpacity}">
        <rect x="80" y="36" width="144" height="12"/>
        <rect x="96" y="24" width="116" height="12"/>
        <rect x="114" y="14" width="76" height="10"/>
        <rect x="132" y="6" width="40" height="8"/>
        <rect x="92" y="48" width="124" height="5" fill="${cloudShadowFill}" opacity="0.45"/>
      </g>
      <g fill="${cloudMainFill}" opacity="${cloudOpacity - 0.03}">
        <rect x="400" y="44" width="150" height="12"/>
        <rect x="418" y="32" width="120" height="12"/>
        <rect x="440" y="22" width="74" height="10"/>
        <rect x="460" y="14" width="38" height="8"/>
        <rect x="414" y="56" width="126" height="5" fill="${cloudShadowFill}" opacity="0.4"/>
      </g>
      <g fill="${cloudMainFill}" opacity="${cloudOpacity - 0.08}">
        <rect x="660" y="68" width="108" height="10"/>
        <rect x="674" y="58" width="84" height="10"/>
        <rect x="692" y="50" width="48" height="8"/>
        <rect x="672" y="78" width="90" height="4" fill="${cloudShadowFill}" opacity="0.35"/>
      </g>
      ${!isRain && !isCloudy && (period === 'morning' || period === 'afternoon') ? `
        <g opacity="0.82">
          <path d="M 480 24 L 483 21 L 486 24 L 489 21 L 492 24" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round" fill="none"/>
          <path d="M 498 19 L 500.5 16.5 L 503 19 L 505.5 16.5 L 508 19" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round" fill="none"/>
        </g>
      ` : ''}
    `;
  }

  skySvg = `
    <svg class="sky-svg-decor" viewBox="0 0 1000 120" preserveAspectRatio="none">
      ${skySvgContent}
    </svg>
  `;

  return {
    skyClass,
    statusChipClass,
    telemetryTag,
    skyKicker,
    skyPoem,
    skyBg,
    celestialHtml,
    skySvg,
    weatherHtml,
  };
}
