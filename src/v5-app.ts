/* ====================================================================
 * iStarry V5 Nine Themes App Runtime (Mounted inside Obsidian ItemView)
 * ==================================================================== */

import { applyCssProps, insertSafeHtml, replaceWithSafeHtml, setCssPropImportant, setCssTextSafe, setSafeHtml } from "./utils/safe-dom";
import { Platform } from 'obsidian';
import { sunMoonLogoSvg, dynamicSunMoonLogoSvg } from './brand-logo';
import { isProUnlocked, openProUpgradeModal, proLabel } from './pro-gate';
import gokuFormsDataUrl from '../assets/goku-forms.webp';
import gokuNimbusDataUrl from '../assets/images/goku_nimbus_clean.webp';
import { parseBatchScheduleFromText, parseMonthGoalEntry, parseNaturalDateAndTitle, extractScheduleTimeRange, editPencilIcon, deleteCloseIcon } from './one-line-plan';
import { renderCapturePage as renderCapturePageModular, renderCaptureStudio as renderCaptureStudioModular, renderTrashPage as renderTrashPageModular, renderAttendancePage as renderAttendancePageModular, renderFinancePageModular, buildFinanceCsv, parseSmartFinanceText, EXPENSE_CATEGORIES, INCOME_CATEGORIES, FINANCE_ACCOUNTS, type FinanceType, ensureAttendanceSheet, ensureAttendanceBook, getFilteredAttendanceSheets, createAttendanceSheetFromTemplate, ATTENDANCE_CATEGORIES, getAttendanceStatusCycle, buildAttendanceCsv, type AttendanceCategory, ViewContext, extractPreservedRichHtml, extractPlainTextFromEditor, studioIcon, sanitizeStudioPastedHtml, updateStudioWordCount } from './views';
import { buildAttendanceTemplateCsv, parseAttendanceImportFile } from './utils/attendance-io';
import { installAttendanceResizeHandlers } from './utils/attendance-resize';
import { installAttendanceContextMenu } from './utils/attendance-context-menu';
import { updateDeletedTombstones, mergeWorkbenchStates, stampChangedItemsUpdatedAt } from './utils/state-sync';
import { computeBusinessStateHash, ensureImmutableNoteCreatedAt } from './utils/vault-store';
import { inferCaptureTitle, captureDisplayTitle, stripRichMarkup, htmlToEditablePlainText } from './capture-title';
import { matchesCaptureSearch } from './capture-search';
import { normalizeCreativeNote, detectCategoryFromText, getNoteCategory, extractPlanDate } from './utils/text-parsers';
import { renderDragonStars, renderMiniDragonBall } from './utils/dragon-svg';
import { getTodayStr, saiyanSpritePosition, resolveFocusImageSrc, getSaiyanFocusTotal, getSaiyanUnlockedStage, getSelectedSaiyanStage, getTodayFocusModeCount, getTodayDragonBalls, getSaiyanBadge, getDragonBadge, getTodayFocusCount, getFocusThemeKey, FOCUS_THEME_CONFIGS, getFocusThemeConfig, getFocusGoal } from './utils/focus-utils';
import { stripInlineProp, hasInlineProp, cloneInlineShellWithoutProp, fragHasContent } from './utils/studio-dom-utils';
import { formatGoalDeadlineDisplay, formatWeekPlanDateLabel } from './utils/plan-dates';
import { nextCopyTitle } from './utils/title-utils';
import { weekViewIcon, planCalendarIcon, monthGoalIcon, monthScheduleIcon } from './utils/plan-icons';
import { renderPlanQuadrantTabView, openQuadrantImportModal, isValidQuadrantKey, getQuadrantMeta, type QuadrantKey, type QuadrantImportCandidate } from './utils/plan-quadrant-view';
import { renderHomeDailyQuoteCard, getDailyQuote, buildDailyQuotePool, type DailyQuoteSource } from './utils/daily-quote';
import {
  createEmptyStudySnapshot,
  loadHomeStudySnapshot,
  renderHomeStudyCard,
  renderHomeStudyTabBody,
  type HomeStudySnapshot,
  type HomeStudyTab,
} from './utils/home-study-card';
import { envelopeCreaseSvg, waxSealSvg } from './utils/hidden-envelope';
import { BACKEND_KEY_PORTALS, BACKEND_PRESETS, chatCompletion, needsApiKey, type BackendKind } from '../modules/zhiku/obsidian-plugin/src/ai';
import { armModalCloseClickSwallow, installModalClickGuard } from './modal-click-guard';
import { purgeContactArtifacts } from './utils/contact-purge';
import { installModalOpenStateObserver } from './utils/modal-open-state';
import { FEATURES, IS_PERSONAL, EDITION, ATTENDANCE_ENABLED, NOTES_LIBRARY_ENABLED, getWorkbenchStateKey, getDragonPosKey, getDragonStarsKey, getTrashNoticeDateKey } from './edition';
declare const __PLUGIN_VERSION__: string;
const FEATURE_PLAN_CHART = FEATURES.planChart;  // 计划图表仅个人版显示
let _gokuDecoded = false;
let dailyQuoteOffset = 0;
import { bindUniversalDraggable } from './draggable-modal';
import { installUnifiedDragSort, reorderItemsByOrderedIds } from './utils/unified-drag-sort';
import { setupModalShell, syncModalCenterOffset } from './modal-shell';
import { Component, MarkdownRenderer, requestUrl, type App } from 'obsidian';
import { glowButton, renderTrashFirstNoticeModal, renderItemActionToolbar, renderCustomDropdown, renderGlowSegment, renderGlowFilterBar } from './ui-components';
import { buildHomeTaskItems, getTaskPeriod } from './utils/task-helpers';
import { filterHomeMemos, formatHomeMemoItem } from './utils/memo-helpers';
import { day, addDays, getWeekStart, getWeekNumber, shiftMonth } from './utils/date-helpers';
import { buildFlowHeatmapModel, formatMonthDotDay } from './utils/heatmap-helpers';
import { getDefaultSampleData } from './utils/sample-data';
import { attachMobileSwipeTrack, type SwipePagerController } from './utils/mobile-swipe-pager';
import MobileTaskEditSheet from './components/MobileTaskEditSheet.svelte';
import {
  buildPixelSkyScene,
  renderLunarGuideCardInnerView,
  renderSkyStationPopoverView,
  getEffectiveSkyPeriod,
  getEffectiveMoonPhase,
  getEffectiveSkyWeather,
} from './utils/sky-builder';
import {
  DOMESTIC_CITY_COORDS,
  classifyOpenMeteoWeather,
  classifyTencentWeather,
  classifyWttrWeather,
  parseDomesticProvinceCity,
} from './utils/weather-service';
import {
  type DecomposePayload,
} from './utils/decompose-helpers';
import {
  readDecomposeForm,
  validateDecomposeForm,
  applyDecomposePayload,
  syncDecomposePortalView,
} from './utils/decompose-portal';
import {
  dailyRepeatDays,
  formatScheduleDuration,
  planMonthProgress,
  planYearProgress,
} from './utils/plan-helpers';
import {
  renderPlanChartsTabView,
  renderMonthDatePopoverView,
} from './utils/plan-charts-view';
import {
  isDayTableExpanded,
  renderWeekPlansTabView,
  renderWeekOverviewModalHtml,
  toggleMobileWeekDayCollapsed,
} from './utils/week-views';
import {
  FLOW_LEVEL_TIERS,
  computeDualTrackFlowLevel,
  buildFlowRuleModalHtml,
} from './utils/flow-level';
import {
  renderPixelFlipClockView,
  renderPixelMiniFlipWatchView,
  renderPixelPocketWatchView as renderPixelPocketWatch,
  renderPixelMiniWatchView as renderPixelMiniWatch,
  workbenchCollapseIcon,
  renderPixelFloatingWidgetView,
} from './utils/clock-widgets';
import {
  renderDragonBallMartialBadge,
} from './utils/focus-svg';
import { mountSvelteComponent } from './svelte-adapter';
import FlowStatsStrip from './components/FlowStatsStrip.svelte';
import TodoFilterBar from './components/TodoFilterBar.svelte';
import PillFilterBar from './components/PillFilterBar.svelte';
import HomeMemoList from './components/HomeMemoList.svelte';
import HomeTaskList from './components/HomeTaskList.svelte';

/**
 * 下次挂载工作台时要优先使用的状态。
 * 由 WorkbenchView 在读过 vault 备份后注入：因为 st 是在 mount 里同步取好的，
 * 而读备份文件是异步的——不提前注入，界面会先按空状态画出来，之后保存又把空状态写回备份。
 */
let preloadedState: any = null;

/** 数据装载时出过问题：留到界面渲染完再提示用户（此时 toast 容器还不存在） */
let pendingLoadWarning = '';

/** 统计状态里的内容条目数（用于判断"这份状态是不是空的"） */
function stateItemCount(o: any): number {
  return ["yearPlans", "monthPlans", "weekPlans", "tasks", "notes", "trash"]
    .reduce((n, k) => n + (Array.isArray(o?.[k]) ? o[k].length : 0), 0);
}

/** 当前已挂载的状态引用（重绘时要把这份带过去，不能重新读可能为空的存储） */
let exposedState: any = null;

/** 取当前挂载中的状态（重绘前用它回填，别去读可能为空的存储） */
export function getWorkbenchStateSnapshot(): any {
  return exposedState;
}

/** 注入下一次挂载使用的状态；不传参数则清除（下次照常读存储）。 */
export function reloadWorkbenchState(state?: any): void {
  preloadedState = (state && typeof state === 'object') ? state : null;
}

export function mountIStarryV5(rootEl: HTMLElement, mountZhiku: (host: HTMLElement, mode: string) => void, navigateZhiku: (mode: string, resetHome?: boolean) => void, dissectBook: () => void, app?: App, hostPlugin?: any, openZhikuBook?: (bookId: string, chapterIndex?: number, preferTab?: 'read' | 'overview' | 'chapters', jumpQuote?: string) => void): () => void {
  const homeStudyCacheKey = `smg-home-study-snap-v1:${String((app as any)?.appId || 'default')}`;
  let lastStudySnapSig = '';
  let homeStudySnapshot: HomeStudySnapshot = (() => {
    try {
      const raw = localStorage.getItem(homeStudyCacheKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && Array.isArray(parsed.shelfBooks)) {
          lastStudySnapSig = raw;
          return parsed as HomeStudySnapshot;
        }
      }
    } catch (_) {}
    return createEmptyStudySnapshot();
  })();
  let homeStudyTab: HomeStudyTab = 'shelf';
  let dailyQuoteSource: DailyQuoteSource = (() => {
    try {
      const saved = localStorage.getItem('sb-daily-quote-source-v2');
      if (saved === 'all' || saved === 'book' || saved === 'excerpt' || saved === 'classic') return saved;
    } catch (_) {}
    return 'all';
  })();
  let homeStudyLoadSeq = 0;
  let homeStudyDisposed = false;
  const renderDailyQuoteWithStudy = () => renderHomeDailyQuoteCard({
    todayStr: day(0),
    offset: dailyQuoteOffset,
    source: dailyQuoteSource,
    bookQuotes: homeStudySnapshot.bookQuotes,
    excerptQuotes: homeStudySnapshot.excerptQuotes,
    glowTag,
  });
  const patchDailyQuoteCardInPlace = () => {
    if (homeStudyDisposed) return;
    const card = rootEl.querySelector<HTMLElement>('.home-daily-quote-card');
    if (card) {
      replaceWithSafeHtml(card, renderDailyQuoteWithStudy());
    }
  };
  const patchHomeStudyCardInPlace = () => {
    if (homeStudyDisposed) return;
    const card = rootEl.querySelector<HTMLElement>('.home-study-card');
    if (card) {
      replaceWithSafeHtml(card, renderHomeStudyCard({ snapshot: homeStudySnapshot, activeTab: homeStudyTab, glowTag }));
    }
  };
  const refreshHomeStudySnapshot = () => {
    const seq = ++homeStudyLoadSeq;
    const pluginId = String(hostPlugin?.manifest?.id || '');
    void loadHomeStudySnapshot(app, pluginId, hostPlugin?.settings).then((snap) => {
      if (homeStudyDisposed || seq !== homeStudyLoadSeq) return;
      let nextSig = '';
      try { nextSig = JSON.stringify(snap); } catch (_) {}
      const unchanged = !!nextSig && nextSig === lastStudySnapSig;
      homeStudySnapshot = snap;
      if (nextSig) {
        lastStudySnapSig = nextSig;
        try { localStorage.setItem(homeStudyCacheKey, nextSig); } catch (_) {}
      }
      // 若当前每日一句来源为「我的摘录」但摘录已被删空，自动回落到混合随机池
      let sourceReset = false;
      if (dailyQuoteSource === 'excerpt' && snap.excerptQuotes.length === 0) {
        dailyQuoteSource = 'all';
        dailyQuoteOffset = 0;
        sourceReset = true;
        try { localStorage.setItem('sb-daily-quote-source-v2', dailyQuoteSource); } catch (_) {}
      }
      // 快照未变化时跳过 DOM 替换，彻底消除启动时「智慧书房」与「每日一句」闪一下的问题
      if (unchanged && !sourceReset) return;
      patchHomeStudyCardInPlace();
      patchDailyQuoteCardInPlace();
    }).catch(() => {});
  };
  const onZhikuReadingUpdated = () => {
    refreshHomeStudySnapshot();
  };
  window.addEventListener('riyue-zhiku-reading-updated', onZhikuReadingUpdated);
  window.addEventListener('riyue-zhiku-external-sync', onZhikuReadingUpdated);
  refreshHomeStudySnapshot();
  const gokuFormsUrl = gokuFormsDataUrl;
  const GOKU_NIMBUS_BASE64 = gokuNimbusDataUrl;
  rootEl.style.setProperty('--goku-forms-image', `url("${gokuFormsUrl}")`);
  const preloadGoku = new Image();
  preloadGoku.src = gokuFormsUrl;
  if (!_gokuDecoded) {
    _gokuDecoded = true;
    const preloadNimbus = new Image();
    preloadNimbus.src = GOKU_NIMBUS_BASE64;
    preloadNimbus.decode?.().catch(() => {});
  }
  preloadGoku.decode?.().catch(() => {});

// 存储键按版本 + 当前 Obsidian 库（appId）双重隔离，彻底杜绝多库共用 localStorage 串数据
const LEGACY_KEY = 'riyue-workbench-v1';

/** 数据结构版本号：以后改字段（改名/合并）时，在这里加一版并写迁移逻辑 */
const STATE_SCHEMA_VERSION = 2;
const KEY = getWorkbenchStateKey(app);
/** 个人版首次启动继承旧数据；用户版保持空白，从零开始 */
function migrateLegacyState(): void {
  try {
    // 个人版首次启动时继承旧数据；用户版直接用自己的新键（本来就没有数据），
    // 这里绝不做任何删除操作——重载插件不应该影响已经保存的内容。
    if ((EDITION as string) !== 'personal') return;
    if (localStorage.getItem(KEY)) return;
    const legacy = localStorage.getItem(LEGACY_KEY);
    if (legacy) localStorage.setItem(KEY, legacy);
  } catch (_) {}
}
let studioPreviewMode = false;
let studioPreviewComponent: Component | null = null;
function syncStudioMarkdownPreview(){
  const body = rootEl.querySelector<HTMLTextAreaElement>('.capture-studio .studio-paper-body');
  const preview = rootEl.querySelector<HTMLElement>('[data-studio-markdown-preview]');
  if (!body || !preview) return;
  body.hidden = studioPreviewMode;
  preview.hidden = !studioPreviewMode;
  rootEl.querySelector<HTMLButtonElement>('[data-studio-preview-toggle]')?.setAttribute('aria-pressed', String(studioPreviewMode));
  studioPreviewComponent?.unload();
  studioPreviewComponent = null;
  if (!studioPreviewMode || !app) return;
  preview.replaceChildren();
  studioPreviewComponent = new Component();
  studioPreviewComponent.load();
  void MarkdownRenderer.render(app, body.value || '*从这里开始书写…*', preview, '', studioPreviewComponent).catch((error) => {
    console.error('[SunMoonGlow] Markdown 预览失败:', error);
    if (preview.isConnected) preview.textContent = body.value;
  });
}
const DRAGON_POS_KEY=getDragonPosKey(app);
const DRAGON_STARS_KEY=getDragonStarsKey(app);
const DEFAULT_DRAGON_POS={x:70,y:4};
function storedDragonPos(){
  try{
    const value=JSON.parse(localStorage.getItem(DRAGON_POS_KEY)||'null');
    if(value&&Number.isFinite(value.x)&&Number.isFinite(value.y))return {x:value.x,y:value.y};
  }catch(_){/* Keep the position from the main workspace state. */}
  return null;
}
function persistDragonPos(pos:{x:number;y:number}){
  try{localStorage.setItem(DRAGON_POS_KEY,JSON.stringify(pos))}catch(_){/* Main workspace save still retains this position. */}
}
function storedDragonStars(): number | 'shenron' | null {
  try {
    const raw = localStorage.getItem(DRAGON_STARS_KEY);
    if (raw === 'shenron') return 'shenron';
    const num = parseInt(raw || '', 10);
    if (Number.isFinite(num) && num >= 1 && num <= 7) return num;
  } catch (_) {}
  return null;
}
function persistDragonStars(val: number | 'shenron') {
  try { localStorage.setItem(DRAGON_STARS_KEY, String(val)); } catch (_) {}
}
const layouts=[
  {id:'pixel',name:'日月同辉',sub:'动态天幕 · 温暖日常'}
];

const seed=()=>{
  const today=day(0);
  const demo=getDefaultSampleData(today, IS_PERSONAL);
  return {
    preferenceDefaultsVersion:1,layout:'pixel',skin:'auto',navPos:'left',navCollapsed:false,navGroups:{workbench:true,library:false},hiddenModules:{workbench:false,library:false},hiddenSubModules:{} as Record<string,boolean>,dragonCollapsed:true,dragonPos:storedDragonPos()||{...DEFAULT_DRAGON_POS},dragonSummoned:false,dragonStars:storedDragonStars()||4,skyBannerHeight:140,skyBannerCollapsed:false,showSkyBanner:true,skyStationPos:null,skyPeriodOverride:'auto',skyWeatherOverride:'auto',skyWeatherLocation:null as {name:string;lat:number;lon:number;source:'device'}|null,skyMoonPhaseOverride:'auto',skyStationOpen:false,lunarGuideCollapsed:true,realWeather:{temp:'',condition:'待定位',isRaining:false,isSnowing:false,isCloudy:false,lastFetched:0},vpetCollapsed:false,vpetTab:'timer',showSidebarGoku:true,showSidebarClock:true,showSkyFlyingGoku:true,showFloatingDragon:true,sidebarClockStyle:'flip' as 'flip'|'pocket',workbenchWideMode:'golden' as 'golden'|'full',celestialManualPhase:null as number|null,
    plansTab:'month' as 'year'|'month'|'week'|'chart',
    yearPlanFilter:'all' as 'all'|'active'|'done',
    monthPlanFilter:'all' as 'all'|'active'|'done',
    weekPlanFilter:'all' as 'all'|'active'|'done',
    quadrantFilter:'all' as 'all'|'active'|'done',
    quadrantDraftTarget:'q1' as QuadrantKey,
    quadrantInlineAdd:null as QuadrantKey|null,
    editingQuadrantId:null as string|null,
    financeMonth:today.slice(0,7),
    financeFilter:'all' as 'all'|'expense'|'income'|'transfer',
    financeSearchQuery:'',
    financeDraftType:'expense' as FinanceType,
    financeDraftCategory:'餐饮',
    financeDraftAccount:'微信',
    financeDraftToAccount:'支付宝',
    financeMonthlyBudget:0,
    financeAccountInit:{} as Record<string, number>,
    financeEditingBudget:false,
    financeEditingAccount:null as string|null,
    editingFinanceId:null as string|null,
    selectedMonth:today.slice(0,7),
    selectedYear:new Date().getFullYear(),
    weekOffset:0,
    selectedMonthGoalId:null as string|null,
    monthGoalModalOpen:false,
    /** 拆解校验弹窗：{yearId,yearTitle,target,month,title,due}，null 表示关闭 */
    decomposeDraft:null as any,
    weekPlanViewMode:'grid' as 'grid'|'list',
    weekFocusCols: 1 as 1 | 2,
    weekTableColWidths: {} as Record<string, number>,
    weekTableColHeaders: {} as Record<string, string>,
    weekTableRowHeight: 40,
    weekTableRowHeights: {} as Record<string, number>,
    settingsPrefThemeCollapsed: false,
    settingsPrefDataCollapsed: false,
    editingYearPlanId:null as string|null,
    editingMonthPlanId:null as string|null,
    editingWeekPlanId:null as string|null,
    editingCompassId:null as string|null,
    prefillYearPlan:null as any,
    prefillMonthPlan:null as any,
    prefillWeekPlan:null as any,
    noteVisibility:{},captureFilter:'all',trash:demo.trash,trashSelection:[],captureSearchQuery:'',editingCaptureId:null,selectedCaptureTag:'灵感',activeDraftTag:'灵感',trashSearchQuery:'',compassFilter:'all',compassSearchQuery:'',
    compassGoals:demo.compassGoals,
    yearPlans:demo.yearPlans,
    monthPlans:demo.monthPlans,
    weekPlans:demo.weekPlans,
    quadrantItems:[] as any[],
    financeRecords:[] as any[],
        reviews:[],
    tasks:demo.tasks,
    notes:demo.notes,
    projects:demo.projects,
    selectedNote:demo.notes[0]?.id||null,draft:'',memosCollapsed:false,canvas:{tasks:{x:5,y:145},notes:{x:36,y:110},capture:{x:68,y:160},projects:{x:24,y:480},focus:{x:65,y:490}},timer:{duration:900,remaining:900,endAt:0,running:false,completed:0},focusStats:{},focusModeStats:{dragonball:{},saiyan:{}},focusTheme:'dragonball',selectedSaiyanForm:null,selectedDay:day(0),inkChapter:0,scrolls:{},page:'home',zhikuMode:'home',selectedProject:null,taskFilter:'all',homeTaskFilter:'all',memoTagFilter:'all',taskViewMode:'single',memoViewMode:'single',todoCollapsed:false,homeTaskListCollapsed:false,captureCollapsed:false,memosLimit3:false,taskDraft:'',projectDraft:{title:'',description:''}
  };
};

function get(){
  try{
    migrateLegacyState();
    const n = preloadedState ? preloadedState : JSON.parse(localStorage.getItem(KEY));
    if(n&&typeof n==='object'&&!Array.isArray(n)){
      const s = seed();
      const demo = getDefaultSampleData(day(0), IS_PERSONAL);
      // 注意：这里不能用 PAGE_META——它声明在文件后半段，
      // 而 get() 在模块初始化阶段就执行了，会踩 TDZ 抛错，整份数据被丢弃、退回空种子。
      const KNOWN_PAGES = ['home','plans','quadrant','capture','attendance','finance','trash','tasks','notes','focus','settings','zhiku'];
      const finalPage = (n.page && KNOWN_PAGES.includes(n.page)) ? n.page : 'home';
      const finalPlansTab = ['chart','year','month','week'].includes(n.plansTab) ? n.plansTab : 'month';

      /**
       * 字段取值三档：
       *   是数组 → 直接用
       *   字段不存在（老版本没有这个字段）→ 用默认/示例，保证升级后不空
       *   字段存在但不是数组（被写坏）→ 用空数组，绝不能塞示例数据盖掉用户记录
       */
      const damagedFields: string[] = [];
      const pickArr = (value: any, fallback: any[], name: string) => {
        if (Array.isArray(value)) return value;
        // 被存成字符串的数组（双重 JSON.stringify）先试着解回来，能救就别丢
        if (typeof value === 'string') {
          try {
            const parsed = JSON.parse(value);
            if (Array.isArray(parsed)) { damagedFields.push(`${name}(已修复)`); return parsed; }
          } catch (_) {}
        }
        // 字段缺失（老版本没这个字段 / 被写坏）一律给空数组。
        // 绝不能再塞演示数据：那样每一端一加载就把示例数据、示例回收站记录写进账本，
        // 合并后又回流到其它端，表现就是「演示数据重复添加 / 回收站清空又冒出一堆」。
        // 演示数据只在「首次安装」（完全没有存档）时由 seed() 播一次。
        damagedFields.push(name);
        return [];
      };
      const finalTasks = pickArr(n.tasks, demo.tasks, '待办');
      const finalNotes = pickArr(n.notes, demo.notes, '灵感');
      const finalMonthPlans = pickArr(n.monthPlans, demo.monthPlans, '月计划');
      const finalWeekPlans = pickArr(n.weekPlans, demo.weekPlans, '日程');
            const finalProjects = pickArr(n.projects, demo.projects, '项目');
      const finalTrash = pickArr(n.trash, demo.trash, '回收站');
      const finalCompass = pickArr(n.compassGoals, demo.compassGoals, '罗盘目标');
      const finalYearPlans = pickArr(n.yearPlans, demo.yearPlans, '年计划');
      const finalQuadrantItems = n.quadrantItems === undefined ? [] : pickArr(n.quadrantItems, [], '四象限');
      const finalFinanceRecords = n.financeRecords === undefined ? [] : pickArr(n.financeRecords, [], '财务管理');

      const result = {
        ...s,
        ...n,
        preferenceDefaultsVersion:1,
        schemaVersion: STATE_SCHEMA_VERSION,
        page: finalPage === 'notes' ? 'capture' : finalPage,
        plansTab: finalPlansTab,
        tasks: finalTasks,
        notes: finalNotes,
        projects: finalProjects,
        monthPlans: finalMonthPlans,
        weekPlans: finalWeekPlans,
                // 通讯录模块已彻底移除：回收站里遗留的联系人记录一并剔除，避免恢复时又把 contacts 集合带回来
        trash: finalTrash.filter((e: any) => e?.kind !== 'contact' && e?.collection !== 'contacts'),
        compassGoals: finalCompass,
        yearPlans: finalYearPlans,
        quadrantItems: finalQuadrantItems,
        financeRecords: finalFinanceRecords,
        selectedNote: n.selectedNote || finalNotes[0]?.id || null,
        homeTaskFilter: n.homeTaskFilter || 'all',
        memoTagFilter: n.memoTagFilter === '工作' ? 'all' : (n.memoTagFilter || 'all'),
        taskViewMode: n.taskViewMode || 'single',
        memoViewMode: n.memoViewMode || 'single',
        todoCollapsed: false,
        homeTaskListCollapsed: !!n.homeTaskListCollapsed || !!n.todoCollapsed,
        captureCollapsed: false,
        memosLimit3: n.memosLimit3 !== undefined ? !!n.memosLimit3 : false,
        trashSelection:Array.isArray(n.trashSelection)?n.trashSelection:[],
        yearPlanFilter:n.yearPlanFilter||'all',
        monthPlanFilter:n.monthPlanFilter||'all',
        weekPlanFilter:n.weekPlanFilter||'all',
        quadrantFilter:['all','active','done'].includes(n.quadrantFilter)?n.quadrantFilter:'all',
        quadrantDraftTarget:isValidQuadrantKey(n.quadrantDraftTarget)?n.quadrantDraftTarget:'q1',
        quadrantInlineAdd:null,
        editingQuadrantId:null,
        financeMonth:/^\d{4}-\d{2}$/.test(String(n.financeMonth||''))?String(n.financeMonth):day(0).slice(0,7),
        financeFilter:['all','expense','income','transfer'].includes(n.financeFilter)?n.financeFilter:'all',
        financeSearchQuery:'',
        financeDraftType:(['expense','income','transfer'].includes(n.financeDraftType)?n.financeDraftType:'expense') as FinanceType,
        financeDraftCategory:String(n.financeDraftCategory||'餐饮'),
        financeDraftAccount:String(n.financeDraftAccount||'微信'),
        financeDraftToAccount:String(n.financeDraftToAccount||'支付宝'),
        financeMonthlyBudget:Number.isFinite(Number(n.financeMonthlyBudget))?Math.max(0,Number(n.financeMonthlyBudget)):0,
        financeAccountInit:(n.financeAccountInit&&typeof n.financeAccountInit==='object'&&!Array.isArray(n.financeAccountInit))?n.financeAccountInit:{},
        financeEditingBudget:false,
        financeEditingAccount:null,
        editingFinanceId:null,
        selectedMonth:n.selectedMonth||day(0).slice(0,7),
        selectedYear:n.selectedYear||new Date().getFullYear(),
        weekOffset:typeof n.weekOffset==='number'?n.weekOffset:0,
        weekFocusCols: n.weekFocusCols === 2 ? 2 : 1,
        weekTableColWidths: (n.weekTableColWidths && typeof n.weekTableColWidths === 'object') ? n.weekTableColWidths : {},
        weekTableColHeaders: (n.weekTableColHeaders && typeof n.weekTableColHeaders === 'object') ? n.weekTableColHeaders : {},
        weekTableRowHeight: typeof n.weekTableRowHeight === 'number' ? n.weekTableRowHeight : 40,
        weekTableRowHeights: (n.weekTableRowHeights && typeof n.weekTableRowHeights === 'object') ? n.weekTableRowHeights : {},
        settingsPrefThemeCollapsed: !!n.settingsPrefThemeCollapsed,
        settingsPrefDataCollapsed: !!n.settingsPrefDataCollapsed,
        editingYearPlanId:n.editingYearPlanId||null,
        editingMonthPlanId:n.editingMonthPlanId||null,
        editingWeekPlanId:n.editingWeekPlanId||null,
        editingCompassId:n.editingCompassId||null,
        captureFilter:finalPage === 'notes' ? 'studio' : (n.captureFilter||'all'),
        captureSearchQuery:n.captureSearchQuery||'',
        editingCaptureId:null,
        captureModalMode:null,
        selectedCaptureTag:n.selectedCaptureTag==='创作'?'创作':'灵感',
        activeDraftTag:n.activeDraftTag==='创作'?'创作':'灵感',
        trashSearchQuery:n.trashSearchQuery||'',
        compassFilter:n.compassFilter||'all',
        compassSearchQuery:n.compassSearchQuery||'',
        reviews:Array.isArray(n.reviews)?n.reviews:s.reviews,
        memosCollapsed:!!n.memosCollapsed || !!n.captureCollapsed,
        navPos:['top','left','right'].includes(n.navPos)?n.navPos:'left',
        navCollapsed:!!n.navCollapsed,
        skyBannerCollapsed:!!n.skyBannerCollapsed,
        dragonCollapsed:n.dragonCollapsed!==undefined?!!n.dragonCollapsed:true,
        dragonPos:storedDragonPos()||(n.dragonPos&&Number.isFinite(n.dragonPos.x)&&Number.isFinite(n.dragonPos.y)?n.dragonPos:{...DEFAULT_DRAGON_POS}),
        dragonSummoned:!!n.dragonSummoned,
        dragonStars:storedDragonStars()||(n.dragonStars==='shenron'||(typeof n.dragonStars==='number'&&n.dragonStars>=1&&n.dragonStars<=7)?n.dragonStars:4),
        activeDragonView:storedDragonStars()||(n.activeDragonView==='shenron'||(typeof n.activeDragonView==='number'&&n.activeDragonView>=1&&n.activeDragonView<=7)?n.activeDragonView:4),
        skyBannerHeight:n.preferenceDefaultsVersion===1&&[140, 170, 210, 250].includes(n.skyBannerHeight)?n.skyBannerHeight:140,
        skyStationPos:n.skyStationPos||null,
        skyPeriodOverride:n.skyPeriodOverride||'auto',
        skyWeatherOverride:n.skyWeatherOverride||'auto',
        skyWeatherLocation:n.skyWeatherLocation?.source==='device'&&Number.isFinite(n.skyWeatherLocation.lat)&&Number.isFinite(n.skyWeatherLocation.lon)?n.skyWeatherLocation:null,
        skyMoonPhaseOverride:n.skyMoonPhaseOverride||'auto',
        skyStationOpen:!!n.skyStationOpen,
        lunarGuideCollapsed:n.lunarGuideCollapsed!==undefined?!!n.lunarGuideCollapsed:true,
        realWeather:n.skyWeatherLocation?.source==='device'&&n.realWeather?.locationName===n.skyWeatherLocation.name?n.realWeather:{temp:'',condition:'待定位',isRaining:false,isSnowing:false,isCloudy:false,lastFetched:0},
        vpetCollapsed:!!n.vpetCollapsed,
        vpetTab:n.vpetTab||'timer',
        showSidebarGoku: n.showSidebarGoku !== undefined ? !!n.showSidebarGoku : true,
        showSidebarClock: n.showSidebarClock !== undefined ? !!n.showSidebarClock : true,
        showSkyFlyingGoku: n.showSkyFlyingGoku !== undefined ? !!n.showSkyFlyingGoku : true,
        showFloatingDragon: n.showFloatingDragon !== undefined ? !!n.showFloatingDragon : true,
        showSkyBanner: n.showSkyBanner !== undefined ? !!n.showSkyBanner : true,
        sidebarClockStyle: n.sidebarClockStyle || 'flip',
        workbenchWideMode: n.workbenchWideMode || 'golden',
        timer:n.preferenceDefaultsVersion===1?{...s.timer,...n.timer}:{...s.timer,completed:n.timer?.completed||0},
        focusStats:n.focusStats||{},
        focusModeStats:n.focusModeStats&&typeof n.focusModeStats==='object'?{dragonball:n.focusModeStats.dragonball||{},saiyan:n.focusModeStats.saiyan||{}}:{dragonball:{...(n.focusStats||{})},saiyan:{}},
        focusTheme:n.focusTheme==='saiyan'?'saiyan':'dragonball',
        selectedSaiyanForm:Number.isInteger(n.selectedSaiyanForm)&&n.selectedSaiyanForm>=1&&n.selectedSaiyanForm<=8?n.selectedSaiyanForm:null,
        canvas:{...s.canvas,...n.canvas},
        scrolls:n.scrolls||{}
      };

      // 1.1.8：通讯录模块彻底下线 → 老账本里的 contacts 集合 / contactXxx 字段 /
      // 回收站联系人记录 / 对应删除墓碑，一次性清干净并写入迁移标记。
      purgeContactArtifacts(result);

      // A record still in the recycle bin must never also reappear in its source list.
      const deletedByCollection = new Map<string, Set<string>>();
      for (const entry of result.trash) {
        const collection = String(entry.collection || '');
        if (!deletedByCollection.has(collection)) deletedByCollection.set(collection, new Set());
        deletedByCollection.get(collection)!.add(String(entry.itemId));
      }
      for (const collection of ['tasks','notes','projects','yearPlans','monthPlans','weekPlans','compassGoals','reviews']) {
        const deleted = deletedByCollection.get(collection);
        if (deleted && Array.isArray(result[collection])) result[collection] = result[collection].filter((item: any) => !deleted.has(String(item.id)));
      }
      result.notes.forEach(normalizeCreativeNote);
      // 历史遗留：标题为空的日程/目标（早期快速添加可能生成）直接丢掉
      const notBlank = (x: any) => String(x?.title || '').trim().length > 0;
      if (Array.isArray(result.weekPlans)) result.weekPlans = result.weekPlans.filter(notBlank);
      if (Array.isArray(result.monthPlans)) result.monthPlans = result.monthPlans.filter(notBlank);
      if (Array.isArray(result.yearPlans)) result.yearPlans = result.yearPlans.filter(notBlank);

      if (Array.isArray(result.tasks)) {
        result.tasks.forEach((t: any) => {
          if (t && t.title && (t.title.includes('下个月') || t.title.includes('下周') || t.title.includes('天后') || t.title.includes('明天') || t.title.includes('后天'))) {
            const p = parseNaturalDateAndTitle(t.title, day(0));
            if (p.hasExplicitDate) {
              t.due = p.due;
              t.title = p.title;
            }
          }
        });
      }

      if (damagedFields.length) {
        // 字段被写坏过：留一份原始副本，并告知用户，别让他们以为数据凭空少了
        try {
          const rawText = preloadedState ? JSON.stringify(preloadedState) : (localStorage.getItem(KEY) || '');
          if (rawText) localStorage.setItem(`${KEY}:recovered-${Date.now()}`, rawText);
        } catch (_) {}
        console.warn('[SunMoonGlow] 以下字段格式异常：', damagedFields.join('、'));
        pendingLoadWarning = `有 ${damagedFields.length} 处数据格式不对（${damagedFields.slice(0, 3).join('、')}），已尽量修复并另存了原始副本`;
      }

      // 隐藏功能已下线：隐藏标记不再有任何渲染作用，直接清空，
      // 避免历史遗留数据继续跨端并集传播（它曾让首页整块变成「内容已全部隐藏」）。
      result.noteVisibility = {};

      // 用的是注入进来的状态（vault 备份）：顺手写回本地缓存，
      // 这样即使本地存储以前是空的，下一次挂载也能直接读到
      if (preloadedState) {
        try { localStorage.setItem(KEY, JSON.stringify(result)); } catch (_) {}
      }
      return result;
    }
  }catch(e){
    console.warn('[SunMoonGlow] 数据装载异常', e);
    /**
     * 这里以前直接 return seed()，等于拿「示例数据」顶掉用户的真实记录，
     * 而且 seed 的条目数不为 0，写入守卫也拦不住 —— 历史上有几次「重载后数据变样」就是这里。
     * 现在：先把原始 JSON 留一份副本，再按原样宽松装载，用户数据一条都不丢。
     */
    try {
      const rawText = preloadedState ? JSON.stringify(preloadedState) : (localStorage.getItem(KEY) || '');
      if (rawText) {
        const raw = JSON.parse(rawText);
        if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
          try { localStorage.setItem(`${KEY}:recovered-${Date.now()}`, rawText); } catch (_) {}
          pendingLoadWarning = '这次读取数据出了点小问题，已按原样保住你的记录（另存了一份备份）';
          return { ...seed(), ...raw };
        }
      }
    } catch (_) {}
  }
  return seed();
}
let st=get(),storageOK=true,editingTaskId:string|null=null;
if (st.celestialManualPhase !== undefined) delete st.celestialManualPhase;
// 注入的状态只用于这次挂载；用完立刻清掉，避免之后的重绘把旧快照盖回来
preloadedState = null;
exposedState = st;
let captureCardClicks={id:'',count:0,at:0};
/** 手机端手稿刚收起的时间与 id：用于吞掉随后误触发的 dblclick，避免收起后又被自动展开 */
let lastStudioCollapseAt = 0;
let lastStudioCollapseId = '';
/** 手机端上次点击卡片的时间与 id：用于区分「单击展开/折叠」与「双击滚动到内容区」，避免重叠 */
let lastPhoneClickAt = 0;
let lastPhoneClickId = '';
try{if(!localStorage.getItem(KEY))localStorage.setItem(KEY,JSON.stringify(st))}catch(e){storageOK=false}const $ = <T = any>(sel: string): T => rootEl.querySelector(sel) as any;const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));const uid=prefix=>prefix+Date.now().toString(36)+Math.random().toString(36).slice(2,7);/** 保存失败时给一个看得见的提示（以前只 console.warn，用户以为存上了） */
let saveErrorBarAt = 0;
function showSaveErrorBar(text: string) {
  if (Date.now() - saveErrorBarAt < 15000) return;
  saveErrorBarAt = Date.now();
  try {
    const bar = document.createElement('div');
    bar.className = 'save-error-bar';
    bar.textContent = text;
    setCssTextSafe(bar, [
      'position:fixed', 'left:50%', 'top:16px', 'transform:translateX(-50%)',
      'z-index:2147483601', 'max-width:92vw', 'padding:10px 16px',
      'border-radius:8px', 'background:#dc2626', 'color:#fff',
      'font:700 12px/1.6 -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif',
      'box-shadow:0 8px 24px rgba(0,0,0,0.28)', 'cursor:pointer', 'text-align:center'
    ].join(';'));
    bar.addEventListener('click', () => bar.remove());
    document.body.appendChild(bar);
    window.setTimeout(() => bar.remove(), 12000);
  } catch (_) {}
}

/**
 * 回收站上限：超过 800 条才动手，且优先保留最近 60 天的记录，
 * 最新 300 条无论如何都留着 —— 绝不出现「刚删的东西自己没了」。
 */
function trimTrash(): number {
  const list = st.trash || [];
  if (list.length <= 800) return 0;
  const cutoff = Date.now() - 60 * 86400000;
  const sorted = list.slice().sort((a: any, b: any) => (Number(b.deletedAt) || 0) - (Number(a.deletedAt) || 0));
  const keep: any[] = [];
  sorted.forEach((t: any, i: number) => {
    if ((Number(t.deletedAt) || 0) >= cutoff || i < 300) keep.push(t);
  });
  const capped = keep.length > 1000 ? keep.slice(0, 1000) : keep;
  if (capped.length >= list.length) return 0;
  const alive = new Set(capped.map((t: any) => String(t.id)));
  st.trash = capped;
  st.trashSelection = (st.trashSelection || []).filter((id: string) => alive.has(String(id)));
  console.warn(`[SunMoonGlow] 回收站超过 800 条，已清理 ${list.length - capped.length} 条最早记录`);
  return list.length - capped.length;
}

/**
 * 待办事项 ↔ 周计划/本月日程 双向合二为一同步：
 * - 待办默认生成一条无月目标归属（parentMonthPlanId: ''）的临时日程，自动出现在对应周计划当天与本月日程中；
 * - 任一端修改标题/日期/完成态，另一端实时同步。
 */
function syncTaskToWeekPlan(task: any): void {
  if (!task || !task.id) return;
  if (!Array.isArray(st.weekPlans)) st.weekPlans = [];
  const due = String(task.due || '').slice(0, 10) || day(0);
  const weekStart = getWeekStart(due);
  const weekEnd = addDays(weekStart, 6);
  const month = due.slice(0, 7);
  let wp = st.weekPlans.find(
    (w: any) =>
      String(w.linkedTaskId || '') === String(task.id) ||
      (task.linkedWeekPlanId && String(w.id) === String(task.linkedWeekPlanId))
  );
  if (wp) {
    wp.title = task.title;
    wp.due = due;
    wp.weekStart = weekStart;
    wp.weekEnd = weekEnd;
    wp.month = month;
    wp.done = !!task.done;
    wp.progress = task.done ? 100 : 0;
    wp.status = task.done ? '已达成' : '进行中';
    wp.linkedTaskId = task.id;
    wp.source = wp.source || 'task';
    task.linkedWeekPlanId = wp.id;
  } else {
    wp = {
      id: uid('wp'),
      title: task.title,
      due,
      weekStart,
      weekEnd,
      month,
      parentMonthPlanId: '',
      parentYearPlanId: '',
      category: '临时待办',
      status: task.done ? '已达成' : '进行中',
      progress: task.done ? 100 : 0,
      done: !!task.done,
      source: 'task',
      linkedTaskId: task.id,
    };
    st.weekPlans.unshift(wp);
    task.linkedWeekPlanId = wp.id;
  }
}

function syncWeekPlanToTask(wp: any): void {
  if (!wp || !wp.id) return;
  if (!Array.isArray(st.tasks)) return;
  const task = st.tasks.find(
    (t: any) =>
      (wp.linkedTaskId && String(t.id) === String(wp.linkedTaskId)) ||
      String(t.linkedWeekPlanId || '') === String(wp.id)
  );
  if (!task) return;
  task.title = wp.title;
  const due = String(wp.due || '').slice(0, 10);
  if (due) task.due = due;
  task.done = !!wp.done;
  task.linkedWeekPlanId = wp.id;
  wp.linkedTaskId = task.id;
}

function ensureTasksSyncedToWeekPlans(): void {
  if (!Array.isArray(st.tasks) || !st.tasks.length) return;
  if (!Array.isArray(st.weekPlans)) st.weekPlans = [];
  for (const t of st.tasks) {
    if (!t || !t.id) continue;
    const exists = st.weekPlans.some(
      (w: any) =>
        String(w.linkedTaskId || '') === String(t.id) ||
        (t.linkedWeekPlanId && String(w.id) === String(t.linkedWeekPlanId))
    );
    if (!exists) syncTaskToWeekPlan(t);
  }
}
ensureTasksSyncedToWeekPlans();

let lastSavedSnapshotObj: any = null;
let lastBusinessHash: string = computeBusinessStateHash(st);
function save(){
  let nextJson: string | null = null;
  let businessChanged = false;
  try{
    trimTrash();
    delete st.celestialManualPhase;
    if (Array.isArray(st.notes)) {
      ensureImmutableNoteCreatedAt(st.notes);
    }
    if (!lastSavedSnapshotObj) {
      try { lastSavedSnapshotObj = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (_) {}
    }
    const nowTs = Date.now();
    stampChangedItemsUpdatedAt(lastSavedSnapshotObj, st, nowTs);
    st.deletedIds = updateDeletedTombstones(lastSavedSnapshotObj, st, nowTs);
    if (st.notes && st.notes.some((n: any) => n.tag === '工作' || n.category === '工作')) {
      st.notes.forEach(normalizeCreativeNote);
    }
    if(st.memoTagFilter==='工作')st.memoTagFilter='all';
    if(st.selectedCaptureTag==='工作')st.selectedCaptureTag='灵感';
    if(st.activeDraftTag==='工作')st.activeDraftTag='灵感';
    if(st.dragonPos)persistDragonPos(st.dragonPos);
    if(st.dragonStars)persistDragonStars(st.dragonStars);

    const nextBusinessHash = computeBusinessStateHash(st);
    businessChanged = nextBusinessHash !== lastBusinessHash;
    if (businessChanged) {
      st.savedAt = nowTs;
    }

    {
      nextJson = JSON.stringify(st);
      let blocked = false;
      // 只有即将写入空状态时才需要核对旧数据，普通编辑无须反复解析整份备份。
      if (stateItemCount(st) === 0) {
        const prevRaw = localStorage.getItem(KEY);
        if (prevRaw) {
          try { blocked = stateItemCount(JSON.parse(prevRaw)) > 0; } catch (_) {}
        }
      }
      // 空状态绝不覆盖已有内容：静默保护已有持久化数据，避免折叠或纯UI操作时触发误报提示
      if (blocked) {
        console.warn('[SunMoonGlow] 检测到空状态，已在后台安全保护本地数据');
        return;
      } else {
        localStorage.setItem(KEY, nextJson);
        try { lastSavedSnapshotObj = JSON.parse(nextJson); } catch (_) {}
        if (businessChanged) lastBusinessHash = nextBusinessHash;
        storageOK = true;
      }
    }
  }catch(e){
    storageOK=false;
    console.warn('[SunMoonGlow] LocalStorage quota/access issue:', e);
    showSaveErrorBar('数据没能保存到本地（存储已满或被禁用）。请到「回收站」删掉一些旧记录，或先导出备份，别急着关窗口。');
  }
  // 仅当核心业务数据确实发生变化时才通知外层写入 Vault 分片目录，纯 UI 偏好操作零磁盘写入
  if (businessChanged) {
    try{rootEl.dispatchEvent(new CustomEvent('riyue-state-save',{detail:nextJson ?? JSON.stringify(st)}))}catch(_){}
  }
}
function saveUiRouteSilently(){
  try{
    const prevRaw = localStorage.getItem(KEY);
    if (!prevRaw) return;
    const prevObj = JSON.parse(prevRaw);
    if (!prevObj || typeof prevObj !== 'object') return;
    prevObj.page = st.page;
    prevObj.zhikuMode = st.zhikuMode;
    if (st.navGroups) prevObj.navGroups = { ...(prevObj.navGroups || {}), ...st.navGroups };
    localStorage.setItem(KEY, JSON.stringify(prevObj));
  }catch(_){}
}
function toast(t){let a=$('#toast');a.textContent=t;a.classList.add('show');clearTimeout((window as any)._toastTimer);(window as any)._toastTimer=setTimeout(()=>a.classList.remove('show'),1800)}
const TRASH_TYPES:any={note:{collection:'notes',label:'灵感/创作'},task:{collection:'tasks',label:'待办'},yearPlan:{collection:'yearPlans',label:'年计划'},monthPlan:{collection:'monthPlans',label:'月计划'},weekPlan:{collection:'weekPlans',label:'周计划'},quadrantItem:{collection:'quadrantItems',label:'四象限'},financeRecord:{collection:'financeRecords',label:'财务记录'},compassGoal:{collection:'compassGoals',label:'目标'},review:{collection:'reviews',label:'复盘'},project:{collection:'projects',label:'项目'}};
/**
 * 分级规则（用户口径）：
 *   年计划 ＞ 月计划 ＞ 周 / 日计划
 * · 删高级：下级自动一起进回收站，整条可还原
 * · 删低级：高级不动，只是进度重新汇总（没有下级就归 0）
 * 级联写在这里而不是调用方，任何入口删父级都不会留下孤儿。
 */
function moveToTrash(kind: string, id: string, label?: string, commit = true) {
  const type = TRASH_TYPES[kind];
  if (!type) return false;
  const list = st[type.collection] || [];
  const index = list.findIndex((item: any) => String(item.id) === String(id));
  if (index < 0) return false;

  const childTrashIds: string[] = [];
  const cascade = (childKind: string, childId: string) => {
    const before = (st.trash || []).length;
    if (!moveToTrash(childKind, childId, undefined, false)) return;
    const after = st.trash || [];
    after.slice(0, Math.max(0, after.length - before)).forEach((t: any) => childTrashIds.push(String(t.id)));
  };
  if (kind === 'monthPlan') {
    (st.weekPlans || [])
      .filter((w: any) => String(w.parentMonthPlanId) === String(id))
      .forEach((w: any) => cascade('weekPlan', String(w.id)));
  } else if (kind === 'yearPlan') {
    (st.monthPlans || [])
      .filter((m: any) => String(m.parentYearPlanId) === String(id))
      .forEach((m: any) => cascade('monthPlan', String(m.id)));
  }

  const [record] = list.splice(index, 1);
  if (kind === 'task' && Array.isArray(st.weekPlans)) {
    st.weekPlans = st.weekPlans.filter(
      (w: any) =>
        String(w.linkedTaskId || '') !== String(record.id) &&
        (!record.linkedWeekPlanId || String(w.id) !== String(record.linkedWeekPlanId))
    );
  } else if (kind === 'weekPlan' && Array.isArray(st.tasks)) {
    st.tasks = st.tasks.filter(
      (t: any) =>
        (!record.linkedTaskId || String(t.id) !== String(record.linkedTaskId)) &&
        String(t.linkedWeekPlanId || '') !== String(record.id)
    );
  }
  if (!Array.isArray(st.trash)) st.trash = [];
  const copy = JSON.parse(JSON.stringify(record));
  st.trash.unshift({
    id: uid('trash'),
    kind,
    collection: type.collection,
    itemId: record.id,
    label: label || type.label,
    title: record.title || record.name || record.label || '未命名记录',
    deletedAt: Date.now(),
    record: copy,
    ...(childTrashIds.length ? { childTrashIds } : {})
  });
  if (kind === 'note') {
    if (st.selectedNote === record.id) st.selectedNote = st.notes[0]?.id || null;
    st.editingCaptureId = null;
  }
  if (kind === 'monthPlan' && st.selectedMonthGoalId === record.id) st.selectedMonthGoalId = null;
  if (kind === 'yearPlan' && st.yearFocusId === record.id) st.yearFocusId = null;
  st.trashSelection = (st.trashSelection || []).filter((trashId: string) => trashId !== id);
  if (commit) save();
  return true;
}

const TRASH_NOTICE_DATE_KEY = getTrashNoticeDateKey(app);
let pendingTrashNoticeAction: (() => void) | null = null;

let trashNoticeUnbindDrag: (() => void) | null = null;

function closeTrashNoticeModal(cancel = true) {
  document.removeEventListener('keydown', onTrashNoticeKeyDown, true);
  trashNoticeUnbindDrag?.();
  trashNoticeUnbindDrag = null;
  document.getElementById('trashNoticeOverlay')?.remove();
  rootEl.querySelector('#trashNoticeOverlay')?.remove();
  if (cancel) pendingTrashNoticeAction = null;
}

function onTrashNoticeKeyDown(e: KeyboardEvent) {
  if (e.key !== 'Escape') return;
  if (!document.getElementById('trashNoticeOverlay')) return;
  e.preventDefault();
  e.stopPropagation();
  closeTrashNoticeModal(true);
}

function showTrashFirstNotice(onConfirm: () => void) {
  const todayStr = day(0);
  let dismissed: string | null = null;
  try { dismissed = localStorage.getItem(TRASH_NOTICE_DATE_KEY); } catch (_) {}
  if (dismissed === todayStr) {
    onConfirm();
    return;
  }
  pendingTrashNoticeAction = onConfirm;
  closeTrashNoticeModal(false);
  const temp = document.createElement('div');
  setSafeHtml(temp, renderTrashFirstNoticeModal());
  const overlay = temp.firstElementChild as HTMLElement | null;
  if (overlay) {
    const activeSkin = rootEl.dataset.skin || st.skin || 'pixel';
    overlay.classList.add('istarry-v5-root');
    overlay.dataset.skin = activeSkin;
    if (activeSkin === 'lunar' || activeSkin === 'vinyl') {
      overlay.setAttribute('data-riyue-theme', activeSkin);
    }
    setCssPropImportant(overlay, 'flex-direction', 'row', 'important');
    setCssPropImportant(overlay, 'overflow', 'hidden', 'important');
    overlay.addEventListener('click', (ev) => {
      const target = ev.target as HTMLElement | null;
      if (!target) return;
      if (target === overlay || target.closest('[data-cancel-trash-notice]')) {
        armModalCloseClickSwallow();
        closeTrashNoticeModal(true);
    closeWeekOverviewModal();
        return;
      }
      if (target.closest('[data-confirm-trash-notice]')) {
        armModalCloseClickSwallow();
        const chk = overlay.querySelector<HTMLInputElement>('#trashNoticeDismissToday');
        if (chk?.checked) {
          try { localStorage.setItem(TRASH_NOTICE_DATE_KEY, day(0)); } catch (_) {}
        }
        const act = pendingTrashNoticeAction;
        pendingTrashNoticeAction = null;
        closeTrashNoticeModal(false);
        act?.();
      }
    });
    document.body.appendChild(overlay);
    if (!document.body.classList.contains('sb-phone-mode')) {
      trashNoticeUnbindDrag = bindUniversalDraggable(overlay, {
        threshold: 4,
        boundsPadding: 12,
        handleSelector: '.trash-notice-head, [data-drag-handle]',
      });
    }
    closeCustomDropdowns();
    document.removeEventListener('click', onDocumentDropdownClick, true);
    document.removeEventListener('keydown', onTrashNoticeKeyDown, true);
    document.addEventListener('keydown', onTrashNoticeKeyDown, true);
  }
}

/** 统计删一个目标会连带删掉多少子项 */
function trashDescendants(kind: string, id: string): { months: string[]; weeks: string[] } {
  const months: string[] = [];
  const weeks: string[] = [];
  if (kind === 'yearPlan') {
    (st.monthPlans || []).forEach((m: any) => { if (String(m.parentYearPlanId) === String(id)) months.push(String(m.id)); });
  }
  const monthPool = months.length ? months : (kind === 'monthPlan' ? [String(id)] : []);
  (st.weekPlans || []).forEach((w: any) => { if (monthPool.includes(String(w.parentMonthPlanId))) weeks.push(String(w.id)); });
  return { months, weeks };
}

const retroConfirm = async (opts: {
  title: string;
  badge?: string;
  items?: string[];
  message?: string;
  question?: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
}): Promise<boolean> => {
  if (typeof (window as any).showRetroConfirm === 'function') {
    return await (window as any).showRetroConfirm(opts);
  }
  return window.confirm(opts.question || opts.message || opts.title);
};


async function promptMoveToTrash(kind: string, id: string, label?: string, commit = true, customToast?: string) {
  const kids = trashDescendants(kind, id);
  const total = kids.months.length + kids.weeks.length;
  if (total > 0) {
    const target = (st as any)[TRASH_TYPES[kind]?.collection || ''] || [];
    const rec = target.find((x: any) => String(x.id) === String(id));
    const name = rec?.title || rec?.name || label || '这个目标';
    const parts: string[] = [];
    if (kids.months.length) parts.push(`${kids.months.length} 条月目标`);
    if (kids.weeks.length) parts.push(`${kids.weeks.length} 条日程`);
    const ok = await retroConfirm({
      title: "级联移入回收站",
      badge: "关联删除",
      items: [
        `当前目标：「${name}」`,
        `包含下属：${parts.join(' 和 ')}`,
        "移入回收站后可在回收站整条恢复"
      ],
      question: "是否一起移入回收站？",
      confirmText: "✦ 一起移入回收站",
      cancelText: "取消",
      danger: true
    });
    if (!ok) return;
  }
  const doTrash = () => {
    moveToTrash(kind, id, label, false); // 级联在 moveToTrash 内部完成
    save();
    drawKeep();
    toast(customToast || (total > 0 ? `已连同 ${total} 个子项移入回收站 🗑️` : '已移入回收站 🗑️'));
  };
  try { showTrashFirstNotice(doTrash); } catch (_) { doTrash(); }
}

function isNoteHidden(noteId:string){return !!(st.noteVisibility&&st.noteVisibility[String(noteId)])}
function toggleNoteVisibility(noteId:string){st.noteVisibility=st.noteVisibility||{};const id=String(noteId);if(st.noteVisibility[id])delete st.noteVisibility[id];else st.noteVisibility[id]=true;save()}
/**
 * 从回收站彻底删除时给源条目打墓碑。
 * 以前只从本机 trash 里摘掉记录、不写墓碑，而跨端合并对回收站是取并集，
 * 于是「清空回收站」在别的端/旧副本看来只是「少看了几条」，下次合并全部回来。
 */
function tombstoneTrashEntries(entries: any[]): void {
  if (!Array.isArray(entries) || !entries.length) return;
  if (!st.deletedIds || typeof st.deletedIds !== 'object') st.deletedIds = {} as any;
  const ts = Date.now();
  for (const entry of entries) {
    const itemId = entry && entry.itemId != null ? String(entry.itemId) : '';
    if (!itemId) continue;
    (st.deletedIds as any)[itemId] = Math.max(Number((st.deletedIds as any)[itemId]) || 0, ts);
  }
}

function restoreTrashItem(trashId:string){const entry=(st.trash||[]).find((item:any)=>item.id===trashId);if(!entry)return false;if(entry.kind==='contact'||entry.collection==='contacts')return false;if(entry.kind==='flowStats'){if(entry.record){st.focusStats={...(entry.record.focusStats||{})};(st as any).focusModeStats=entry.record.focusModeStats||{dragonball:{...(entry.record.focusStats||{})},saiyan:{}};st.focusSessions=[...(entry.record.focusSessions||[])];st.dragonSummoned=!!entry.record.dragonSummoned;st.dragonStars=entry.record.dragonStars??0;st.activeDragonView=entry.record.activeDragonView??null;(st as any).selectedSaiyanForm=entry.record.selectedSaiyanForm??null;if(entry.record.maxFlowTier!==undefined)st.maxFlowTier=entry.record.maxFlowTier;if(entry.record.maxFlowDays!==undefined)st.maxFlowDays=entry.record.maxFlowDays;if(entry.record.maxFlowFocus!==undefined)st.maxFlowFocus=entry.record.maxFlowFocus;if(entry.record.customFlowLevel!==undefined)st.customFlowLevel=entry.record.customFlowLevel;}st.trash=st.trash.filter((item:any)=>item.id!==trashId);st.trashSelection=(st.trashSelection||[]).filter((id:string)=>id!==trashId);save();return true;}if(entry.kind==='attendanceBook'){if(entry.record){st.attendanceBook=JSON.parse(JSON.stringify(entry.record));}st.trash=st.trash.filter((item:any)=>item.id!==trashId);st.trashSelection=(st.trashSelection||[]).filter((id:string)=>id!==trashId);save();return true;}if(Array.isArray(entry.childTrashIds)){entry.childTrashIds.slice().reverse().forEach((cid:string)=>restoreTrashItem(cid));const again=(st.trash||[]).find((item:any)=>item.id===trashId);if(!again)return false;}const target=entry.collection||TRASH_TYPES[entry.kind]?.collection;if(!target)return false;if(!Array.isArray(st[target]))st[target]=[];if(entry.kind==='note')normalizeCreativeNote(entry.record);if(st[target].some((item:any)=>String(item.id)===String(entry.itemId))&&entry.record){const _nid=uid('restored_');entry.record.id=_nid;entry.itemId=_nid;}st[target].unshift(entry.record);entry.record.updated=Date.now();if(entry.kind==='task')syncTaskToWeekPlan(entry.record);if(entry.clearedLinks&&Array.isArray(entry.clearedLinks.ids)){const pool=st[entry.clearedLinks.collection]||[];const field=entry.clearedLinks.field;pool.forEach((child:any)=>{if(entry.clearedLinks.ids.indexOf(String(child.id))>=0)child[field]=entry.itemId;});}if(entry.kind==='note'&&!st.selectedNote)st.selectedNote=entry.itemId;st.trash=st.trash.filter((item:any)=>item.id!==trashId);st.trashSelection=(st.trashSelection||[]).filter((id:string)=>id!==trashId);save();return true}

const numDone=()=>st.tasks.filter(t=>t.done).length;const progress=id=>{const q=st.tasks.filter(t=>t.projectId===id);return q.length?Math.round(q.filter(t=>t.done).length/q.length*100):0};const fmt=d=>{const x=new Date(d+'T12:00:00');return `${x.getMonth()+1}月${x.getDate()}日`};const sd=()=>new Date(st.selectedDay+'T12:00:00');
const fmtMMDD=(d:any)=>{if(!d)return'';const x=new Date(typeof d==='string'&&d.length===10?`${d}T12:00:00`:d);if(isNaN(x.getTime()))return String(d);return `${String(x.getMonth()+1).padStart(2,'0')}/${String(x.getDate()).padStart(2,'0')}`};
const calcDiffDays=(dStr:string,todayStr:string)=>{if(!dStr)return 0;const d1=new Date(`${dStr.slice(0,10)}T12:00:00`);const d2=new Date(`${todayStr.slice(0,10)}T12:00:00`);return Math.round((d1.getTime()-d2.getTime())/(1000*60*60*24))};
const fmtTimer=(sec:number)=>String(Math.floor(Math.max(0,sec)/60)).padStart(2,'0')+':'+String(Math.floor(Math.max(0,sec))%60).padStart(2,'0');
const getViewContext = (): ViewContext => ({
  st,
  save,
  draw,
  drawKeep,
  toast,
  uid,
  esc,
  day,
  fmt,
  fmtMMDD,
  getNoteCategory,
  layouts
});

function addTodayFocus(): number {
  const ds = getTodayStr();
  if (!st.focusStats) st.focusStats = {};
  st.focusStats[ds] = (st.focusStats[ds] || 0) + 1;
  st.timer.completed = (st.timer.completed || 0) + 1;
  const count = st.focusStats[ds];
  const themeKey = getFocusThemeKey(st.focusTheme) as 'dragonball' | 'saiyan';
  (st as any).focusModeStats ||= {dragonball:{},saiyan:{}};
  (st as any).focusModeStats[themeKey] ||= {};
  (st as any).focusModeStats[themeKey][ds] = getTodayFocusModeCount(st.focusModeStats, themeKey) + 1;

  // 累加神龛龙珠收集进度（上限 7 颗）
  (st as any).dragonDailyBalls = getTodayDragonBalls(st.focusModeStats);

  // 永久累加历史最高专注战力，修为只增不退
  let totalFocus = 0;
  for (const c of Object.values((st as any).focusStats || {})) {
    totalFocus += Number(c || 0);
  }
  (st as any).maxFlowFocus = Math.max(Number((st as any).maxFlowFocus || 0), totalFocus);

  if (!st.focusSessions) st.focusSessions = [];
  const now = new Date();
  const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const mins = Math.round((st.timer.duration || 1500) / 60);
  st.focusSessions.unshift({
    id: `fs_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    date: ds,
    time: timeStr,
    duration: mins,
    theme: themeKey,
    title: `第 ${count} 轮专注达成 · 深度聚焦 ${mins} 分钟`
  });
  if (st.focusSessions.length > 100) st.focusSessions = st.focusSessions.slice(0, 100);

  save();
  return getTodayFocusModeCount(st.focusModeStats, themeKey);
}

function renderCopyTitle(title: string): string {
  const value = String(title || '');
  const demoMatch = value.match(/^(?:（演示）|\(演示\)|演示\s+)(.*)$/);
  const demoPrefixHtml = demoMatch ? `<span class="demo-prefix-red">（演示）</span>` : '';
  const rest = demoMatch ? demoMatch[1] : value;
  const prefixMatch = rest.match(/^(\s*[（(]副本\d*[)）]\s*)(.*)$/);
  if (prefixMatch) return `${demoPrefixHtml}<span class="copy-title-suffix">${esc(prefixMatch[1])}</span>${esc(prefixMatch[2])}`;
  const suffixMatch = rest.match(/^(.*?)(\s*[（(]副本\d*[)）])$/);
  return suffixMatch
    ? `${demoPrefixHtml}${esc(suffixMatch[1])}<span class="copy-title-suffix">${esc(suffixMatch[2])}</span>`
    : `${demoPrefixHtml}${esc(rest)}`;
}

const SAIYAN_FORM_MARKS = [
  { label: '超一', name: '超サイヤ人' },
  { label: '超二', name: '超サイヤ人2' },
  { label: '超三', name: '超サイヤ人3' },
  { label: '超四', name: '超サイヤ人4' },
  { label: '超神', name: '超サイヤ人ゴッド' },
  { label: '超蓝', name: '超サイヤ人ブルー' },
  { label: '极意·兆', name: '身勝手の極意・兆' },
  { label: '极意', name: '身勝手の極意' },
] as const;

function renderMiniSaiyanForm(index: number, unlocked: boolean): string {
  const form = SAIYAN_FORM_MARKS[index];
  if (!form) return '';
  const column = index % 4;
  const row = Math.floor(index / 4);
  const selected = unlocked && getSelectedSaiyanStage(st.focusModeStats, st.selectedSaiyanForm) === index + 1;
  return `<button type="button" class="dragon-form-step ${unlocked ? 'is-unlocked' : 'is-locked'} ${selected ? 'is-selected' : ''}" ${unlocked ? `data-select-saiyan-form="${index + 1}"` : 'disabled'} aria-pressed="${selected}" title="${form.name}${unlocked ? ' · 点击切换' : ' · 未解放'}">
    <span class="dragon-form-icon" style="background-position:${column * 100 / 3}% ${row * 100}%;" aria-hidden="true"></span>
    <span class="dragon-form-name">${form.label}</span>
  </button>`;
}

function renderMiniShenronBall(isSevenGathered: boolean, isSummoned: boolean, isSelected = false): string {
  if (!isSevenGathered) {
    return `
      <button type="button" class="dragon-pip-ball dragon-pip-shenron is-unlit" data-select-dragon-view="shenron" title="神龙形态：需集齐 7 颗龙珠解锁">
        <div class="mini-shenron-orb-wrap is-locked">
          <span class="mini-shenron-emoji">🐉</span>
        </div>
      </button>
    `;
  }

  if (!isSummoned) {
    // 恰好达到 7 星，神龙不是自动亮起，而是灰色的，上面有“召唤”二字，点击后才会亮起
    return `
      <button type="button" class="dragon-pip-ball dragon-pip-shenron is-ready-to-summon" data-summon-dragon="1" data-select-dragon-view="shenron" title="🐉 七星聚齐！点击立即召唤神龙！">
        <div class="mini-shenron-orb-wrap is-dormant-gray">
          <span class="mini-shenron-emoji dormant-dragon">🐉</span>
          <span class="shenron-summon-tag">召唤</span>
        </div>
      </button>
    `;
  }

  // 点击召唤后：神龙正式亮起！金鳞碧绿！
  return `
    <button type="button" class="dragon-pip-ball dragon-pip-shenron is-lit is-summoned ${isSelected ? 'is-selected' : ''}" data-select-dragon-view="shenron" title="🐉 神龙已降临！点击切换为此形态">
      <div class="mini-shenron-orb-wrap is-summoned-active">
        <span class="mini-shenron-emoji active-dragon">🐉</span>
      </div>
    </button>
  `;
}
function taskList(ts=st.tasks, emptyMsg='这里还是空的，可以添加第一件事。'){if(!ts.length)return `<p class="muted">${emptyMsg}</p>`;const todayStr=day(0);const rawWeekEnd=addDays(getWeekStart(todayStr),6);const weekEnd=todayStr===rawWeekEnd?addDays(todayStr,6):rawWeekEnd;const daysInCurMonth=new Date(Number(todayStr.slice(0,4)),Number(todayStr.slice(5,7)),0).getDate();const calMonthEnd=`${todayStr.slice(0,7)}-${String(daysInCurMonth).padStart(2,'0')}`;const monthEnd=weekEnd<calMonthEnd?calMonthEnd:addDays(weekEnd,20);const periodLabelMap:Record<string,string>={today:'今日',week:'本周',month:'本月',other:'其他'};const ordered=[...ts.filter((t:any)=>!t.hidden),...ts.filter((t:any)=>t.hidden)];return ordered.map((t:any)=>{if(t.hidden){const pd=getTaskPeriod(t.due,todayStr,weekEnd,calcDiffDays,monthEnd);return `<div role="button" tabindex="0" class="task retro-task-item glow-card is-hidden-card is-envelope-seal-card" data-variant="item" data-hover="none" data-unhide-task="${esc(t.id)}" title="点击取消隐藏" aria-label="点击取消隐藏">${envelopeCreaseSvg(true, `tklist-${esc(t.id)}`)}<span class="capture-wax-seal is-mini" aria-hidden="true">${waxSealSvg(28, `tklist-${esc(t.id)}`)}</span><span class="hidden-card-badge is-period-${pd}" aria-hidden="true">${periodLabelMap[pd]||'其他'}</span></div>`;}return `<div class="task retro-task-item ${t.done?'is-done':''}" data-task-id="${esc(t.id)}"><input type="checkbox" id="chk_${esc(t.id)}" data-task="${esc(t.id)}" ${t.done?'checked':''} class="glow-checkbox retro-task-checkbox" data-size="md" title="${t.done?'点击取消完成':'点击标记完成'}"><label for="chk_${esc(t.id)}" class="text ${t.done?'done':''}">${esc(t.title)}</label>${t.due?`<span class="date-tag"><svg class="date-tag-icon" viewBox="0 0 16 16" width="11" height="11" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="3.5" width="12" height="10.5" rx="2"/><path d="M2 7h12M5 2v3M11 2v3"/><circle cx="5" cy="10" r="0.7" fill="currentColor"/><circle cx="8" cy="10" r="0.7" fill="currentColor"/><circle cx="11" cy="10" r="0.7" fill="currentColor"/></svg><span>${fmt(t.due)}</span></span>`:''}<button type="button" class="task-more-btn retro-task-more-btn" data-task-item-menu="${esc(t.id)}" title="更多操作（复制 / 隐藏 / 删除）" aria-label="待办更多操作"><svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg></button><button type="button" class="task-del-btn" data-delete-task="${esc(t.id)}" title="删除此待办">×</button></div>`;}).join('')}
function inputTask(extra=''){return `<form class="slim-retro-entry-form task-slim-entry" data-form="task"><div class="slim-entry-input-wrap"><input aria-label="添加待办任务" name="title" class="slim-entry-input" maxlength="180" placeholder="添加一条待办任务，支持回车确立…" value="${esc(st.taskDraft||'')}" required ${extra} autocomplete="off"></div>${glowButton({ variant: 'primary', size: 'sm', type: 'submit', label: '＋ 添加' })}</form>`}
function selected(){return st.notes.find(n=>n.id===st.selectedNote)||st.notes[0]||null}

let lastWeatherFetch = 0;
let weatherFetchInFlight = false;
let lastLocationCheck = 0;
let locationCheckInFlight = false;
let locationFailureReason = '';

// 晴天天幕孙悟空筋斗云飞行轨道状态与安全空域高程系统
const GOKU_FLIGHT_CYCLE = 19; // 18 秒飞行，边界停留 1 秒；CSS 循环兜底防止飞出后永久消失。
let gokuSkyEpoch = Date.now() - Math.floor(Math.random() * GOKU_FLIGHT_CYCLE * 1000);
const gokuSkySeed = Math.random() * 1000;
function gokuFliesFromRight(cycle: number): boolean {
  const value = Math.sin((cycle + 1) * 12.9898 + gokuSkySeed) * 43758.5453;
  return value - Math.floor(value) >= 0.5;
}
// 严格避开下方诗词 (.sky-words) 的安全天幕基线高度 (结合 ±15px 丝滑正弦波浪，全空域绝不遮字)
const SAFE_GOKU_SKY_TOPS = [18, 24, 20, 26, 22, 25, 19, 23];
let observedGokuSkyStage: HTMLElement | null = null;
const skyVisibilityObserver = typeof IntersectionObserver !== 'undefined'
  ? new IntersectionObserver(entries => {
      for (const entry of entries) {
        (entry.target as HTMLElement).classList.toggle('is-sky-offscreen', !entry.isIntersecting);
      }
    }, { rootMargin: '600px 0px' })
  : null;
const gokuTravelObserver = typeof ResizeObserver !== 'undefined'
  ? new ResizeObserver(entries => {
      for (const entry of entries) {
        const stage = entry.target as HTMLElement;
        stage.style.setProperty('--goku-travel-x', `${Math.ceil(stage.clientWidth + 130)}px`);
      }
    })
  : null;
function syncGokuTravelDistance() {
  const stage = rootEl.querySelector<HTMLElement>('.pixel-sky-stage');
  if (stage === observedGokuSkyStage) return;
  gokuTravelObserver?.disconnect();
  skyVisibilityObserver?.disconnect();
  observedGokuSkyStage = stage;
  if (!stage) return;
  stage.style.setProperty('--goku-travel-x', `${Math.ceil(stage.clientWidth + 130)}px`);
  gokuTravelObserver?.observe(stage);
  skyVisibilityObserver?.observe(stage);
}
function syncGokuFlight() {
  const corridor = rootEl.querySelector<HTMLElement>('[data-wukong-sky-corridor]');
  if (!corridor) return;
  const elapsed = Math.max(0, (Date.now() - gokuSkyEpoch) / 1000);
  const cycle = Math.floor(elapsed / GOKU_FLIGHT_CYCLE);
  if (corridor.dataset.flightCycle === String(cycle)) return;
  corridor.dataset.flightCycle = String(cycle);
  corridor.style.top = `${SAFE_GOKU_SKY_TOPS[cycle % SAFE_GOKU_SKY_TOPS.length]}px`;
  corridor.style.animationDelay = `-${(elapsed % GOKU_FLIGHT_CYCLE).toFixed(2)}s`;
  corridor.classList.toggle('is-reverse', gokuFliesFromRight(cycle));
}

async function fetchRealWeatherAsync(force = false) {
  const location = st.skyWeatherLocation;
  if (!location) return;
  const nowMs = Date.now();
  if (weatherFetchInFlight || (!force && nowMs - lastWeatherFetch < 60 * 60 * 1000)) return;
  weatherFetchInFlight = true;
  lastWeatherFetch = nowMs;
  try {
    let classified: { temp: string; condition: string; isRaining: boolean; isSnowing: boolean; isCloudy: boolean; source?: string } | null = null;

    // 1. 优先查询中国气象局实况观测源（腾讯天气 observe 接口，走 Obsidian requestUrl 无 CORS 问题，避免海外数值模型误报雪天）
    const cnPair = parseDomesticProvinceCity(location.name);
    if (cnPair && /[\u4e00-\u9fa5]/.test(cnPair.city)) {
      try {
        const qqUrl = `https://wis.qq.com/weather/common?source=pc&weather_type=observe&province=${encodeURIComponent(cnPair.province)}&city=${encodeURIComponent(cnPair.city)}`;
        const qqRes = await requestUrl({ url: qqUrl, timeout: 6000 } as any);
        const obs = qqRes?.json?.data?.observe;
        if (obs && obs.degree !== undefined && obs.degree !== '' && Number.isFinite(Number(obs.degree))) {
          classified = {
            ...classifyTencentWeather(String(obs.weather || obs.weather_short || ''), Number(obs.degree)),
            source: 'cma-qq',
          };
        }
      } catch (_) {}
    }

    // 2. 海外或国内实况源失败时，回退至 Open-Meteo（走 requestUrl）
    if (!classified) {
      try {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${location.lat}&longitude=${location.lon}&current=temperature_2m,weather_code&timezone=auto`;
        const res = await requestUrl({ url, timeout: 6000 } as any);
        const data = res?.json;
        if (data && data.current && typeof data.current.temperature_2m === 'number') {
          classified = {
            ...classifyOpenMeteoWeather(
              Number(data.current.weather_code),
              Number(data.current.temperature_2m)
            ),
            source: 'open-meteo',
          };
        }
      } catch (_) {}
    }

    // 3. 最终兜底：wttr.in（走 requestUrl）
    if (!classified) {
      try {
        const res2 = await requestUrl({ url: `https://wttr.in/${location.lat},${location.lon}?format=j1`, timeout: 6000 } as any);
        const cur = res2?.json?.current_condition?.[0];
        if (cur && cur.temp_C !== undefined) {
          classified = {
            ...classifyWttrWeather(Number(cur.weatherCode), Number(cur.temp_C)),
            source: 'wttr',
          };
        }
      } catch (_) {}
    }

    if (classified && st.skyWeatherLocation?.name === location.name) {
      st.realWeather = { ...classified, lastFetched: Date.now(), locationName: location.name };
      save();
      const nowW = new Date();
      const epW = getEffectiveSkyPeriod(nowW.getHours(), st.skyPeriodOverride);
      const ewW = getEffectiveSkyWeather(st.skyWeatherOverride, st.realWeather);
      syncTopbarSkyChip(buildPixelSky(epW, ewW, st.realWeather));
      syncSkyStationPopoverInPlace(st);
      if (!st.skyWeatherOverride || st.skyWeatherOverride === 'auto') {
        syncPixelSkyStage(st);
      }
    } else if (!classified) {
      lastWeatherFetch = Date.now() - 55 * 60 * 1000;
    }
  } catch (e) {
    lastWeatherFetch = Date.now() - 55 * 60 * 1000;
  } finally {
    weatherFetchInFlight = false;
  }
}

async function setSkyWeatherLocation(name: string, lat: number, lon: number) {
  st.skyWeatherLocation = { name, lat, lon, source:'device' };
  st.skyWeatherOverride = 'auto';
  st.realWeather = {temp:'',condition:'更新中',isRaining:false,isSnowing:false,isCloudy:false,lastFetched:0};
  lastWeatherFetch = 0;
  save();
  drawKeep();
  await fetchRealWeatherAsync(true);
}

async function refreshDeviceLocationAndWeather(force = false): Promise<void> {
  if (st.skyWeatherLocation?.name === 'Singapore' || (st.skyWeatherLocation?.name || '').includes('Singapore')) {
    st.skyWeatherLocation = null;
    force = true;
  }
  // 升级自旧版非实况源（如 Open-Meteo 误报飘雪缓存）时，自动清掉旧缓存并强制拉取实况
  if (
    st.skyWeatherLocation
    && /[\u4e00-\u9fa5]/.test(st.skyWeatherLocation.name || '')
    && st.realWeather?.source !== 'cma-qq'
  ) {
    st.realWeather = { temp: '', condition: '更新中', isRaining: false, isSnowing: false, isCloudy: false, lastFetched: 0 };
    lastWeatherFetch = 0;
    lastLocationCheck = 0;
    force = true;
  }
  if (force) {
    lastWeatherFetch = 0;
  }
  if (locationCheckInFlight || (!force && Date.now() - lastLocationCheck < 60 * 60 * 1000)) return;
  lastLocationCheck = Date.now();
  if (force) {
    locationFailureReason = '';
    updateWeatherLocationHint();
  }

  locationCheckInFlight = true;
  try {
  // 1. 国内直连权威定位（使用 requestUrl 彻底绕过浏览器 CORS，直连国内直达线路，不受海外 VPN 代理节点影响）
  try {
    let rawProv = '';
    let rawCity = '';
    try {
      const res = await requestUrl({ url: 'https://myip.ipip.net/json', timeout: 3500 } as any);
      if (res?.json?.ret === 'ok') {
        const loc = res.json.data?.location || [];
        rawProv = (loc[1] || '').trim();
        rawCity = (loc[2] || '').trim();
      }
    } catch (_) {}

    if (!rawCity && !rawProv) {
      try {
        const res2 = await requestUrl({ url: 'https://whois.pconline.com.cn/ipJson.jsp?json=true', timeout: 3500 } as any);
        if (res2?.arrayBuffer) {
          const text = new TextDecoder('gbk').decode(res2.arrayBuffer);
          const data = JSON.parse(text.trim());
          rawCity = (data.city || '').replace(/(市|地区|盟|特别行政区|自治州)$/, '').trim();
          rawProv = (data.pro || '').replace(/(省|市|自治区)$/, '').trim();
        }
      } catch (_) {}
    }

    if (rawCity || rawProv) {
      let coords: [number, number] | undefined = DOMESTIC_CITY_COORDS[rawCity] || DOMESTIC_CITY_COORDS[rawProv];
      if (!coords && rawCity) {
        for (const [k, c] of Object.entries(DOMESTIC_CITY_COORDS)) {
          if (rawCity.includes(k) || k.includes(rawCity)) { coords = c; break; }
        }
      }
      if (coords) {
        const [lat, lon] = coords;
        const locName = rawProv && rawCity && rawProv !== rawCity ? `${rawProv} · ${rawCity}` : (rawCity || rawProv);
        const old = st.skyWeatherLocation;
        if (!old || Math.abs(old.lat - lat) > 0.002 || Math.abs(old.lon - lon) > 0.002 || old.name !== locName) {
          await setSkyWeatherLocation(locName, lat, lon);
        } else {
          await fetchRealWeatherAsync(force);
        }
        locationFailureReason = '';
        updateWeatherLocationHint();
        return;
      }
    }
  } catch (_) {}

  // 2. 备用：系统 OS 定位
  if (!navigator.geolocation) {
    if (!st.skyWeatherLocation) {
      locationFailureReason = '当前环境无法使用系统定位';
      updateWeatherLocationHint();
    } else {
      await fetchRealWeatherAsync(force);
    }
    return;
  }

  try {
    const position = await new Promise<GeolocationPosition>((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, {enableHighAccuracy: false, timeout: 6000, maximumAge: 3600000});
    });
    const {latitude: lat, longitude: lon} = position.coords;
    locationFailureReason = '';
    let name = '当前位置';
    try {
      const res = await requestUrl({ url: `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&accept-language=zh`, timeout: 4000 } as any);
      const place = res?.json;
      if (place) {
        const addr = place.address || {};
        name = [addr.state || addr.province, addr.city || addr.town || addr.county].filter(Boolean).join(' · ') || name;
      }
    } catch (_) {}
    const old = st.skyWeatherLocation;
    if (!old || Math.abs(old.lat - lat) > 0.002 || Math.abs(old.lon - lon) > 0.002 || old.name !== name) {
      await setSkyWeatherLocation(name, lat, lon);
    } else {
      await fetchRealWeatherAsync(force);
    }
  } catch (error) {
    locationFailureReason = (error as GeolocationPositionError)?.code === 1
      ? '系统定位未授权 · 点击重试'
      : '定位失败 · 点击重试';
    updateWeatherLocationHint();
    await fetchRealWeatherAsync(force);
  }
  } finally {
    locationCheckInFlight = false;
  }
}

const NIGHT_METEORS_HTML = `<div class="night-meteors-layer" aria-hidden="true">
  <span class="night-meteor night-meteor-1"><i class="meteor-streak"></i><i class="meteor-head"></i></span>
  <span class="night-meteor night-meteor-2"><i class="meteor-streak"></i><i class="meteor-head"></i></span>
  <span class="night-meteor night-meteor-3"><i class="meteor-streak"></i><i class="meteor-head"></i></span>
  <span class="night-meteor night-meteor-4"><i class="meteor-streak"></i><i class="meteor-head"></i></span>
  <span class="night-meteor night-meteor-5"><i class="meteor-streak"></i><i class="meteor-head"></i></span>
</div>`;

function buildPixelSky(period: 'morning' | 'noon' | 'afternoon' | 'dusk' | 'night', weather: 'sunny' | 'rain' | 'cloudy' | 'snow', realWeatherInfo?: any) {
  return buildPixelSkyScene(period, weather, realWeatherInfo, st.skyMoonPhaseOverride, getEffectiveMoonPhase);
}

function renderLunarGuideCardInner(st: any): string {
  return renderLunarGuideCardInnerView(st, getEffectiveMoonPhase);
}

function renderSkyStationPopover(st: any, effectivePeriod: string, effectiveWeather: string, hour: number) {
  if (!st.skyStationOpen) return '';
  const isTouchNoDrag = typeof document !== 'undefined'
    && (document.body.classList.contains('sb-phone-mode') || document.body.classList.contains('sb-tablet-mode'));
  const rootRect = rootEl.getBoundingClientRect();
  const availW = Math.round(rootRect.width > 0 ? Math.min(window.innerWidth, rootRect.width) : window.innerWidth);
  const availH = Math.round(rootRect.height > 0 ? Math.min(window.innerHeight, rootRect.height) : window.innerHeight);
  const popW = Math.min(780, Math.max(280, availW - 24));
  const minLeft = Math.max(12, Math.round(rootRect.left + 12));
  const maxLeft = Math.max(minLeft, Math.round(rootRect.left + availW - popW - 12));
  let popPosStyle = '';
  // 默认严格水平垂直居中（始终由 CSS inset:0 + margin:auto 居中）；电脑端拖拽后仅叠加 translate3d 偏移，零跳动、零回流
  if (!isTouchNoDrag && st.skyStationPos && typeof st.skyStationPos.tx === 'number' && typeof st.skyStationPos.ty === 'number') {
    const maxTx = Math.max(0, Math.round((window.innerWidth - popW) / 2 - 12));
    const maxTy = Math.max(0, Math.round(window.innerHeight * 0.35));
    const tx = Math.max(-maxTx, Math.min(maxTx, Math.round(st.skyStationPos.tx)));
    const ty = Math.max(-maxTy, Math.min(maxTy, Math.round(st.skyStationPos.ty)));
    popPosStyle = `transform: translate3d(${tx}px, ${ty}px, 0);`;
  }
  return renderSkyStationPopoverView({
    st,
    effectivePeriod,
    effectiveWeather,
    hour,
    popPosStyle,
    getEffectiveMoonPhase,
  });
}

function syncSkyStationPopoverInPlace(st: any) {
  const pop = document.querySelector<HTMLElement>('#skyStationPopover');
  if (!pop) return;

  const curPeriod = st.skyPeriodOverride || 'auto';
  pop.querySelectorAll<HTMLElement>('[data-set-sky-period]').forEach(btn => {
    btn.classList.toggle('is-active', btn.dataset.setSkyPeriod === curPeriod);
  });

  const curWeather = st.skyWeatherOverride || 'auto';
  pop.querySelectorAll<HTMLElement>('[data-set-sky-weather]').forEach(btn => {
    btn.classList.toggle('is-active', btn.dataset.setSkyWeather === curWeather);
  });

  const curMoon = st.skyMoonPhaseOverride || 'auto';
  pop.querySelectorAll<HTMLElement>('[data-set-sky-moon]').forEach(btn => {
    btn.classList.toggle('is-active', btn.dataset.setSkyMoon === curMoon);
  });

  const localWeatherLabel = pop.querySelector<HTMLElement>('[data-sky-local-weather-label]');
  if (localWeatherLabel) {
    localWeatherLabel.textContent = `🌐 本地天气 (${st.realWeather?.condition || '待定位'} ${st.realWeather?.temp || ''})`;
  }

  const guideCard = pop.querySelector<HTMLElement>('.sky-lunar-guide-card');
  if (guideCard) {
    setSafeHtml(guideCard, renderLunarGuideCardInner(st));
  }

}

function syncTopbarSkyChip(skyData:any){
  const chip=rootEl.querySelector<HTMLButtonElement>('.topbar-weather-chip');
  if(!chip)return;
  const fullText=st.skyWeatherOverride==='auto'&&!st.skyWeatherLocation?(locationFailureReason || '天气定位中…'):skyData.telemetryTag;
  const isPhone=document.body.classList.contains('sb-phone-mode');
  if (isPhone) {
    const tempMatch = String(fullText || '').match(/(-?\d+\s*°C)/);
    const iconMatch = String(fullText || '').match(/([☀️🌤⛅☁️🌧⛈❄️🌙✨🌘🌗🌖🌕🌒🌓🌔])/);
    chip.textContent = tempMatch ? `${iconMatch ? iconMatch[1] + ' ' : ''}${tempMatch[1].replace(/\s+/g, '')}` : '气象';
  } else {
    chip.textContent = fullText;
  }
  chip.className=`telemetry-chip sky-sun-chip topbar-weather-chip ${skyData.statusChipClass}`;
  chip.setAttribute('aria-label',`${fullText}，打开时空气象台与时空罗盘`);
}

function updateWeatherLocationHint(){
  const chip=rootEl.querySelector<HTMLButtonElement>('.topbar-weather-chip');
  if(chip && st.skyWeatherOverride==='auto' && !st.skyWeatherLocation) chip.textContent=locationFailureReason || '天气定位中…';
}

function syncPixelSkyStage(st: any) {
  const now = new Date();
  const hour = now.getHours();
  const effectivePeriod = getEffectiveSkyPeriod(hour, st.skyPeriodOverride);
  const effectiveWeather = getEffectiveSkyWeather(st.skyWeatherOverride, st.realWeather);

  const skyData = buildPixelSky(effectivePeriod, effectiveWeather, st.realWeather);
  syncTopbarSkyChip(skyData);

  const root = document.querySelector<HTMLElement>('.istarry-v5-root');
  const skyStage = root?.querySelector<HTMLElement>('.pixel-sky-stage');
  if (!skyStage) return;
  skyStage.className = `pixel-sky-stage ${skyData.skyClass}`;
  skyStage.style.background = skyData.skyBg;
  skyStage.dataset.period = effectivePeriod;
  skyStage.dataset.weather = effectiveWeather;

  const oldSvg = skyStage.querySelector('.sky-svg-decor');
  if (oldSvg) {
    const temp = document.createElement('div');
    setSafeHtml(temp, skyData.skySvg);
    if (temp.firstElementChild) oldSvg.replaceWith(temp.firstElementChild);
  }
  const oldWeather = skyStage.querySelector('.sky-weather-layer');
  if (skyData.weatherHtml) {
    const temp = document.createElement('div');
    setSafeHtml(temp, skyData.weatherHtml);
    const newEl = temp.firstElementChild;
    if (newEl) {
      if (oldWeather) {
        oldWeather.replaceWith(newEl);
      } else {
        const svgDecor = skyStage.querySelector('.sky-svg-decor');
        if (svgDecor && svgDecor.nextSibling) {
          skyStage.insertBefore(newEl, svgDecor.nextSibling);
        } else {
          skyStage.prepend(newEl);
        }
      }
    }
  } else if (oldWeather) {
    oldWeather.remove();
  }
  const cluster = skyStage.querySelector('.sky-celestial-cluster');
  if (cluster) {
    setSafeHtml(cluster, `
      ${skyData.celestialHtml ? `
        <div class="sky-celestial-wrap">
          ${skyData.celestialHtml}
        </div>
      ` : ''}
    `);
  }
  const words = skyStage.querySelector('.sky-words');
  if (words) {
    setSafeHtml(words, `
      <div class="sky-kicker">${skyData.skyKicker}</div>
      <div class="sky-poem">${skyData.skyPoem}</div>
    `);
  }
}

function calculateDualTrackFlowLevel(activeDays: number, focusSum: number) {
  return computeDualTrackFlowLevel(st, activeDays, focusSum);
}

function openFlowRuleModal() {
  const existing = document.getElementById('riyue-flow-rule-portal');
  if (existing) existing.remove();

  // 境界与足迹热力图共用专注打卡数据；随手记录不应在重置后重新解锁等级。
  const focusStats = (st as any).focusStats || {};
  let activeDays = 0;
  let totalFocusCount = 0;
  for (const count of Object.values(focusStats)) {
    const focusCount = Number(count || 0);
    if (focusCount > 0) {
      activeDays++;
      totalFocusCount += focusCount;
    }
  }

  const flowLevel = calculateDualTrackFlowLevel(activeDays, totalFocusCount);

  const isPhoneMode = document.body.classList.contains('sb-phone-mode');
  const holder = document.createElement('div');
  holder.id = 'riyue-flow-rule-portal';
  holder.className = 'flow-rule-portal istarry-v5-root';
  holder.dataset.skin = 'pixel';
  holder.dataset.layout = 'pixel';
  setCssTextSafe(holder, [
    'position:fixed', 'top:0', 'left:0', 'right:0', 'bottom:0',
    'z-index:2147483600', 'display:flex', 'align-items:center', 'justify-content:center',
    'box-sizing:border-box',
    isPhoneMode ? 'padding:calc(env(safe-area-inset-top, 0px) + 64px) 10px calc(env(safe-area-inset-bottom, 0px) + 72px)' : 'padding:16px',
    // 统一弹窗：柔和毛玻璃遮罩（与年度目标弹窗一致）
    'background:rgba(250,246,240,0.22)', 'backdrop-filter:blur(6px)', '-webkit-backdrop-filter:blur(6px)', 'overflow:hidden'
  ].join(';'));

  setSafeHtml(holder, buildFlowRuleModalHtml({
    flowLevel,
    activeDays,
    totalFocusCount,
    renderBadge: renderDragonBallMartialBadge,
  }));

  document.body.appendChild(holder);

  // 弹窗挂载到 body（rootEl 之外）：对其内部 primary 主按钮补挂粒子层并绑定 hover
  initGlowParticles(holder);

  if (!isPhoneMode) {
    bindUniversalDraggable(holder, {
      threshold: 4,
      boundsPadding: 12,
      handleSelector: '.flow-rule-head, [data-drag-handle]'
    });
  }

  holder.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    if (target === holder || target.closest('[data-close-rule-modal]')) {
      holder.remove();
      return;
    }
    const selBtn = target.closest<HTMLElement>('[data-select-tier]');
    if (selBtn) {
      const idx = parseInt(selBtn.dataset.selectTier || '0', 10);
      if (!isNaN(idx) && idx >= 0 && idx < FLOW_LEVEL_TIERS.length) {
        if (idx > flowLevel.autoIdx) {
          toast(`尚未解锁该境界（需累计打卡 ${FLOW_LEVEL_TIERS[idx].minDays} 天或专注 ${FLOW_LEVEL_TIERS[idx].minFocus} 轮）`);
          return;
        }
        (st as any).customFlowLevel = idx;
        save();
        drawKeep();
        openFlowRuleModal();
        toast(`已切换心流境界为【${FLOW_LEVEL_TIERS[idx].title}】 ✨`);
      }
      return;
    }
    const resetBtn = target.closest<HTMLElement>('[data-reset-tier-auto]');
    if (resetBtn) {
      delete (st as any).customFlowLevel;
      save();
      drawKeep();
      openFlowRuleModal();
      toast('已恢复为心流战力自适应晋阶模式 ✨');
      return;
    }
  });
}

let heatmapPickedDate: string | null = null;
let cachedHeatmapHtml: string = '';
let cachedHeatmapKey: string = '';

function renderFlowHeatmap() {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const todayStr = getTodayStr();

  const notesCount = (st.notes || []).length;
  const latestNoteUpdated = st.notes?.[0]?.updated || 0;
  const focusStatsKey = JSON.stringify(st.focusStats || {});
  const focusModeStatsKey = JSON.stringify((st as any).focusModeStats || {});
  const customFlowLevelVal = (st as any).customFlowLevel || '';
  const focusThemeVal = getFocusThemeKey(st.focusTheme);
  const flowViewVal = st.flowViewMode || '';
  const timerDurVal = st.timer?.duration || 1500;
  const currentKey = `${todayStr}_${notesCount}_${latestNoteUpdated}_${focusStatsKey}_${focusModeStatsKey}_${heatmapPickedDate || ''}_${customFlowLevelVal}_${focusThemeVal}_${flowViewVal}_${timerDurVal}`;

  if (cachedHeatmapKey === currentKey && cachedHeatmapHtml) {
    return cachedHeatmapHtml;
  }

  const todayFocus = Number(getTodayFocusCount(st.focusStats) || 0);
  const md = formatMonthDotDay;
  const weekdayNames = ['一', '二', '三', '四', '五', '六', '日'];
  const {
    weeksCount,
    cells,
    countByDate,
    activeDays,
    focusSum,
    notesSum,
    weekActive,
    longest,
    streak,
    monthLabels,
  } = buildFlowHeatmapModel({
    now,
    todayStr,
    focusStats: st.focusStats || {},
    notes: st.notes || [],
  });

  const flowLevel = calculateDualTrackFlowLevel(activeDays, focusSum);
  const curIdx = flowLevel.curIdx;
  const level = flowLevel.level;
  const levelPct = flowLevel.levelPct;
  const levelHint = flowLevel.levelHint;

  if (heatmapPickedDate && !countByDate.has(heatmapPickedDate)) heatmapPickedDate = null;
  const pickedCell = heatmapPickedDate ? countByDate.get(heatmapPickedDate) : null;

  const focusThemeKey = getFocusThemeKey(st.focusTheme);
  const currentGoal = getFocusGoal(st.focusTheme);
  const timerMins = Math.round((st.timer.duration || 1500) / 60);

  const resultHtml = `
    <section class="glow-card pixel-flow-heatmap-card ${st.heatmapCollapsed ? 'is-collapsed' : ''}" data-variant="page" data-hover="none">
      ${['top-left','top-right','bottom-left','bottom-right'].map(corner => `<button type="button" class="altar-corner-toggle is-${corner}" data-toggle-heatmap-collapse title="${st.heatmapCollapsed ? '展开心流热力图' : '折叠心流热力图'}" aria-label="${st.heatmapCollapsed ? '展开心流热力图' : '折叠心流热力图'}"></button>`).join('')}
      <header class="heatmap-card-header" style="display:flex;flex-direction:column;gap:8px;border-bottom:1.5px dashed #e8dccb;padding-bottom:10px;">
        <div class="heatmap-title-block" style="width:100%;">
          <div class="heatmap-title-row" style="display:flex;align-items:center;justify-content:space-between;width:100%;flex-wrap:wrap;gap:8px;">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <span class="heatmap-spark-icon">✦</span>
              <h3>心流足迹 · 创作与专注热点图</h3>
              <span class="glow-tag heatmap-range-tag" data-variant="neutral" data-size="sm">近 ${weeksCount} 周心流档案 · ${md(cells[0].date)} — ${md(cells[cells.length - 1].date)}</span>
            </div>
          </div>
          <div class="heatmap-header-sub-row" style="display:flex;align-items:center;justify-content:space-between;width:100%;gap:8px;margin-top:6px;">
            <button type="button" class="gradient-glow-btn heatmap-level-rule-pill" data-variant="secondary" data-size="sm" data-particle="off" data-open-flow-rule-modal="1" title="点击查看心流段位晋升规则与成长法则" style="display:inline-flex;align-items:center;gap:6px;border-radius:20px;padding:3px 10px;font-size:11.5px;height:auto;">
              <span class="pill-icon" style="display:inline-flex;align-items:center;">${renderDragonBallMartialBadge(curIdx, 18)}</span>
              <b class="pill-name" style="color:var(--text);font-weight:900;">${level.title}</b>
              ${glowTag({ variant: 'gold', size: 'sm', label: level.badge })}
              <span style="opacity:0.65;font-size:10px;color:#6b7280;">成长法则 ⓘ</span>
            </button>
          </div>
        </div>
      </header>

      <!-- 核心统计概览条 (Svelte 4 组件挂载宿主) -->
      <div class="heatmap-stats-strip-host" id="flow-stats-strip-host"
        data-today-focus="${todayFocus}"
        data-current-goal="${currentGoal}"
        data-today-sub="${esc(focusThemeKey === 'dragonball' ? (getTodayDragonBalls(st.focusModeStats) >= 7 ? '✨ 七星集齐 · 可召神龙' : `已集龙珠 ${getTodayDragonBalls(st.focusModeStats)}/7 颗`) : (getSaiyanUnlockedStage(st.focusModeStats) >= 8 ? '⚡ 全形态已觉醒' : `已解锁 ${getSaiyanUnlockedStage(st.focusModeStats)}/8 形态`))}"
        data-streak="${streak}"
        data-longest="${longest}"
        data-focus-sum="${focusSum}"
        data-focus-hours="${Math.round(focusSum * timerMins / 60 * 10) / 10}"
        data-notes-sum="${notesSum}"
        data-week-active="${weekActive}"></div>

      <!-- 近 16~26 周习惯热力图矩阵 -->
      <div class="heatmap-calendar">
        <div class="heatmap-months-row" aria-hidden="true" style="grid-template-columns:repeat(${weeksCount}, minmax(0, 1fr))">
          ${monthLabels.map(month => `<span class="heatmap-month-label" style="grid-column:${month.week + 1} / span ${month.span}">${month.label}</span>`).join('')}
        </div>
        <div class="heatmap-board">
          <div class="heatmap-days-col" aria-hidden="true">
            <span>周一</span>
            <span>周二</span>
            <span>周三</span>
            <span>周四</span>
            <span>周五</span>
            <span>周六</span>
            <span>周日</span>
          </div>
          <div class="heatmap-cells-grid" role="group" aria-label="近 ${weeksCount} 周心流热力图" style="grid-template-columns:repeat(${weeksCount}, minmax(0, 1fr))">
            ${cells.map(cell => `
              <button type="button"
                      class="heatmap-cell lvl-${cell.lvl} ${cell.isToday ? 'is-today' : ''} ${cell.isFuture ? 'is-future' : ''} ${cell.date === heatmapPickedDate ? 'is-picked' : ''}"
                      style="grid-column:${cell.week + 1};grid-row:${cell.weekday + 1}"
                      title="${esc(cell.tip)}"
                      aria-label="${esc(cell.tip)}"
                      data-heat-day="${cell.date}"
                      ${cell.isFuture ? 'disabled tabindex="-1"' : ''}></button>
            `).join('')}
          </div>
        </div>
      </div>

      ${pickedCell ? `
      <div class="heatmap-day-detail">
        <div class="heatmap-day-detail-head" style="display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span class="heatmap-detail-date-badge">${Number(pickedCell.date.slice(5, 7))}月${Number(pickedCell.date.slice(8, 10))}日 · 周${weekdayNames[pickedCell.weekday]}</span>
            <span class="heatmap-stat-pill"><svg viewBox="0 0 16 16" width="12" height="12" style="display:inline-block;vertical-align:-1.5px;margin-right:2px;flex-shrink:0;"><circle cx="8" cy="9" r="6" fill="#FFFDF9" stroke="#2a233c" stroke-width="1.3"/><path d="M 8 3 L 8 1.8 M 6.5 1.8 L 9.5 1.8" stroke="#2a233c" stroke-width="1.3" stroke-linecap="round"/><line x1="12.5" y1="4.5" x2="13.5" y2="3.5" stroke="#2a233c" stroke-width="1.2" stroke-linecap="round"/><polyline points="8,6 8,9 10.5,10.5" fill="none" stroke="#f59e0b" stroke-width="1.3" stroke-linecap="round"/></svg>专注 <b>${pickedCell.focusCount}</b> 轮</span>
            <span class="heatmap-stat-pill"><svg viewBox="0 0 16 16" width="12" height="12" style="display:inline-block;vertical-align:-1.5px;margin-right:2px;flex-shrink:0;"><path d="M 3 2 L 10 2 L 13 5 L 13 14 L 3 14 Z" fill="#FFFDF9" stroke="#2a233c" stroke-width="1.2"/><polyline points="10,2 10,5 13,5" fill="none" stroke="#2a233c" stroke-width="1.1"/><line x1="5" y1="7" x2="11" y2="7" stroke="#ea580c" stroke-width="1.1"/><line x1="5" y1="10" x2="10" y2="10" stroke="#ea580c" stroke-width="1.1"/></svg>创作 <b>${pickedCell.noteCount}</b> 篇</span>
          </div>
          <button type="button" class="heatmap-day-detail-close" data-heat-close aria-label="收起当日明细" title="关闭当日明细">×</button>
        </div>
        <div class="heatmap-day-detail-notes">
          ${pickedCell.notes.length
            ? pickedCell.notes.slice(0, 6).map(note => `
                <button type="button" class="heatmap-day-note" data-open-note="${esc(note.id)}" title="${esc(note.title)}">
                  <span class="heatmap-day-note-main">
                    <span class="note-icon" style="display:inline-flex;align-items:center;"><svg viewBox="0 0 16 16" width="12" height="12" style="display:inline-block;flex-shrink:0;"><path d="M 3 2 L 10 2 L 13 5 L 13 14 L 3 14 Z" fill="#FFFDF9" stroke="#2a233c" stroke-width="1.2"/><polyline points="10,2 10,5 13,5" fill="none" stroke="#2a233c" stroke-width="1.1"/><line x1="5" y1="7" x2="11" y2="7" stroke="#ea580c" stroke-width="1.1"/><line x1="5" y1="10" x2="10" y2="10" stroke="#ea580c" stroke-width="1.1"/></svg></span>
                    <span class="note-text">${esc(note.title)}</span>
                  </span>
                  <span class="note-arrow" aria-hidden="true">↗</span>
                </button>
              `).join('') + (pickedCell.notes.length > 6 ? `<span class="heatmap-day-more">+${pickedCell.notes.length - 6} 篇</span>` : '')
            : `<span class="heatmap-day-detail-empty">这一天暂无随手记录手稿${pickedCell.isToday ? '，可在上方随手写一笔' : ''}</span>`}
        </div>
      </div>` : ''}

      <div class="heatmap-level-row" style="display:flex;align-items:center;gap:10px;padding:6px 2px;">
        <span class="heatmap-level-caption" style="font-weight:700;color:#2a233c;white-space:nowrap;">境界进阶</span>
        <div class="heatmap-level-meter" role="progressbar" aria-label="心流等级进度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${levelPct}" style="flex:1;min-width:120px;"><i style="width:${levelPct}%"></i></div>
        <span class="heatmap-level-hint" style="font-size:11.5px;color:#6b7280;white-space:nowrap;">${levelHint}</span>
      </div>

      <footer class="heatmap-card-footer">
        <span class="heatmap-foot-note">${pickedCell ? '点击其他方格切换日期，点 × 收起明细。' : (activeDays > 0 ? `近 ${weeksCount} 周点亮 ${activeDays} / ${weeksCount * 7} 天 · 点击方格查看当日` : '每个方格代表一天，专注与记录都会让它亮起。')}</span>
        <div class="heatmap-legend" aria-hidden="true">
          <span>轻</span>
          <span class="heatmap-swatch lvl-0"></span>
          <span class="heatmap-swatch lvl-1"></span>
          <span class="heatmap-swatch lvl-2"></span>
          <span class="heatmap-swatch lvl-3"></span>
          <span class="heatmap-swatch lvl-4"></span>
          <span>满</span>
        </div>
      </footer>
    </section>
  `;
  cachedHeatmapKey = currentKey;
  cachedHeatmapHtml = resultHtml;
  return resultHtml;
}

function renderPixelNavItems(){
  const curTab=st.page||'home';
  const navIcon=(paths:string)=>`<svg class="nav-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
  const groupIcons={
    workbench:navIcon('<rect x="3" y="3" width="7" height="7" rx="1.2"/><rect x="14" y="3" width="7" height="7" rx="1.2"/><rect x="3" y="14" width="7" height="7" rx="1.2"/><path d="M14 17.5h7M17.5 14v7"/>'),
    library:navIcon('<path d="M12 5.5C9.5 3.9 6.3 3.4 3 4v14c3.3-.6 6.5-.1 9 1.5 2.5-1.6 5.7-2.1 9-1.5V4c-3.3-.6-6.5-.1-9 1.5Z"/><path d="M12 5.5v14"/>')
  };
  const libraryIcons:Record<string,string>={
    home:navIcon('<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V10Z"/><path d="M8 21v-7h8v7M9 10h6"/>'),
    shelf:navIcon('<rect x="4" y="4" width="4" height="15" rx="1"/><rect x="10" y="3" width="4" height="16" rx="1"/><rect x="16" y="5" width="4" height="14" rx="1"/><path d="M3 21h18"/>'),
    notes:navIcon('<path d="M6 4h12a1.5 1.5 0 0 1 1.5 1.5v13A1.5 1.5 0 0 1 18 20H6a1.5 1.5 0 0 1-1.5-1.5v-13A1.5 1.5 0 0 1 6 4Z"/><line x1="8.5" y1="9" x2="15.5" y2="9"/><line x1="8.5" y1="13" x2="15.5" y2="13"/><line x1="8.5" y1="17" x2="12.5" y2="17"/>'),
    roundtable:navIcon('<circle cx="8" cy="7" r="2"/><circle cx="16" cy="7" r="2"/><path d="M3.5 14c.3-2.1 1.8-3 4.5-3s4.2.9 4.5 3M11.5 14c.3-2.1 1.8-3 4.5-3s4.2.9 4.5 3M6 17h12M8 17l1 4m7-4-1 4"/>'),
    memory:navIcon('<path d="M12 3a9 9 0 1 0 8.5 12"/><path d="M12 6v6l4 2M17 3h4v4M21 3l-4 4"/>'),
    dissect:navIcon('<path d="M12 5.5C9.5 4 6.4 3.7 3 4.5v14c3.4-.8 6.5-.5 9 1 2.5-1.5 5.6-1.8 9-1v-14c-3.4-.8-6.5-.5-9 1Z"/><path d="M12 5.5v14M16 9v5m-2.5-2.5h5"/>')
  };
  const isSubHidden = (k: string) => !!st.hiddenSubModules?.[k];
  const navVisSig = [
    st.hiddenModules?.workbench ? 'W0' : 'W1',
    st.hiddenModules?.library ? 'L0' : 'L1',
    Object.keys(st.hiddenSubModules || {}).filter(k => st.hiddenSubModules[k]).sort().join(','),
  ].join('|');
  return `
    ${st.hiddenModules?.workbench ? '' : `
    <div class="pixel-nav-group ${st.navGroups?.workbench !== false ? 'is-open' : 'is-closed'}" data-nav-group="workbench" data-nav-vis-sig="${esc(navVisSig)}">
      <button class="pixel-nav-group-toggle" type="button" data-toggle-nav-group="workbench" aria-label="展开或收起心流工作台" aria-expanded="${st.navGroups?.workbench !== false}">
        <span class="pixel-nav-group-main"><span class="pixel-nav-group-icon">${groupIcons.workbench}</span><span class="pixel-nav-group-label">心流工作台</span></span><span class="pixel-nav-group-chevron" aria-hidden="true"></span>
      </button>
      <div class="pixel-nav-group-items">
    ${isSubHidden('wb:home') ? '' : glowButton({ variant: 'nav', active: curTab === 'home', extraClass: 'nav-btn', dataAttrs: { home: '1' }, icon: `<span class="nav-icon-slot"><svg class="nav-svg-icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5v9.5a1.5 1.5 0 0 1-1.5 1.5h-5a1 1 0 0 1-1-1v-4.5h-3v4.5a1 1 0 0 1-1 1h-5A1.5 1.5 0 0 1 3 20z" /><circle cx="12" cy="10.5" r="1.5" fill="currentColor" stroke="none"/></svg></span>`, label: '工作台首页' })}
    ${isSubHidden('wb:plans') ? '' : glowButton({ variant: 'nav', active: curTab === 'plans', extraClass: 'nav-btn', dataAttrs: { panel: 'plans' }, icon: `<span class="nav-icon-slot"><svg class="nav-svg-icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2.5" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /><path d="M8 14h4" /><path d="M8 17h6" /></svg></span>`, label: '计划管理' })}
    ${isSubHidden('wb:capture') ? '' : glowButton({ variant: 'nav', active: curTab === 'capture', extraClass: 'nav-btn', dataAttrs: { panel: 'capture' }, icon: `<span class="nav-icon-slot"><svg class="nav-svg-icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4.5" /><line x1="12" y1="2" x2="12" y2="5" /><line x1="12" y1="19" x2="12" y2="22" /><line x1="2" y1="12" x2="5" y2="12" /><line x1="19" y1="12" x2="22" y2="12" /><circle cx="12" cy="2" r="0.9" fill="currentColor" /><circle cx="12" cy="22" r="0.9" fill="currentColor" /><circle cx="2" cy="12" r="0.9" fill="currentColor" /><circle cx="22" cy="12" r="0.9" fill="currentColor" /></svg></span>`, label: '灵感创作' })}
    ${isSubHidden('wb:quadrant') ? '' : glowButton({ variant: 'nav', active: curTab === 'quadrant', extraClass: 'nav-btn', dataAttrs: { panel: 'quadrant' }, icon: `<span class="nav-icon-slot"><svg class="nav-svg-icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v18M3 12h18" /><polyline points="9.5 5.5 12 3 14.5 5.5" /><polyline points="18.5 9.5 21 12 18.5 14.5" /><circle cx="16.8" cy="7.2" r="2.2" fill="currentColor" stroke="none" /><circle cx="7.2" cy="7.2" r="1.5" /><circle cx="7.2" cy="16.8" r="1.5" /><circle cx="16.8" cy="16.8" r="1.5" /></svg></span>`, label: proLabel('四象限法') })}
    ${(!ATTENDANCE_ENABLED || isSubHidden('wb:attendance') || (typeof document !== 'undefined' && document.body.classList.contains('sb-phone-mode'))) ? '' : glowButton({ variant: 'nav', active: curTab === 'attendance', extraClass: 'nav-btn', dataAttrs: { panel: 'attendance' }, icon: `<span class="nav-icon-slot"><svg class="nav-svg-icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2.5"/><line x1="3" y1="9.5" x2="21" y2="9.5"/><line x1="9.5" y1="4" x2="9.5" y2="20"/><line x1="15.5" y1="9.5" x2="15.5" y2="20"/></svg></span>`, label: proLabel('出勤统计') })}
    ${(!ATTENDANCE_ENABLED || isSubHidden('wb:finance')) ? '' : glowButton({ variant: 'nav', active: curTab === 'finance', extraClass: 'nav-btn', dataAttrs: { panel: 'finance' }, icon: `<span class="nav-icon-slot"><svg class="nav-svg-icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M16 12h5"/><circle cx="16.5" cy="12" r="1" fill="currentColor" stroke="none"/><path d="M3 9h18"/></svg></span>`, label: proLabel('财务管理') })}
    ${isSubHidden('wb:trash') ? '' : glowButton({ variant: 'nav', active: curTab === 'trash', extraClass: 'nav-btn', dataAttrs: { panel: 'trash' }, icon: `<span class="nav-icon-slot"><svg class="nav-svg-icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /><line x1="10" y1="11" x2="10" y2="17" /><line x1="14" y1="11" x2="14" y2="17" /></svg></span>`, label: '回收站' })}
      </div>
    </div>
    `}
    ${st.hiddenModules?.library ? '' : `
    <div class="pixel-nav-group ${st.navGroups?.library ? 'is-open' : 'is-closed'}" data-nav-group="library" data-nav-vis-sig="${esc(navVisSig)}">
      <button class="pixel-nav-group-toggle" type="button" data-toggle-nav-group="library" aria-label="展开或收起智慧书房" aria-expanded="${!!st.navGroups?.library}">
        <span class="pixel-nav-group-main"><span class="pixel-nav-group-icon">${groupIcons.library}</span><span class="pixel-nav-group-label">智慧书房</span></span><span class="pixel-nav-group-chevron" aria-hidden="true"></span>
      </button>
      <div class="pixel-nav-group-items">
        ${([['home','首页'],['shelf','书架'],...(NOTES_LIBRARY_ENABLED ? [['notes', proLabel('笔记库')]] : []),['roundtable', proLabel('智囊团')]] as Array<[string,string]>).filter(([id]) => !isSubHidden(`lib:${id}`)).map(([id,label])=>glowButton({ variant: 'nav', active: curTab==='zhiku' && (st.zhikuMode||'home')===id, extraClass: 'nav-btn', dataAttrs: { 'zhiku-mode': id }, icon: `<span class="nav-icon-slot">${libraryIcons[id]}</span>`, label })).join('')}
      </div>
    </div>
    `}
  `;

}

function getFocusCelestialProgress(): number {
  const duration = st.timer?.duration || 1500;
  const remaining = typeof st.timer?.remaining === 'number' ? st.timer.remaining : duration;
  if (!st.timer?.running && remaining >= duration) {
    return 0.0;
  }
  return Math.min(1.0, Math.max(0.0, 1.0 - (remaining / duration)));
}

function getCelestialProgress(): number {
  // 若当前正在专注倒计时或有倒计时进展，严格关联倒计时真实进度
  if (st.timer?.running || (st.timer?.remaining < (st.timer?.duration || 1500))) {
    return getFocusCelestialProgress();
  }
  const d = new Date();
  const hour = d.getHours() + d.getMinutes() / 60;
  if (hour >= 6 && hour < 18) {
    if (hour <= 12) {
      return (hour - 6) / 6;
    } else {
      return 1.0 - ((hour - 12) / 6) * 0.55;
    }
  } else {
    const nightHour = hour >= 18 ? (hour - 18) : (hour + 6);
    return Math.min(1.0, nightHour / 6);
  }
}

function getCelestialCaptions(p: number): { sun: string; moon: string } {
  if (p < 0.25) {
    return { sun: '☀ 晨曦微明', moon: '☽ 蛾眉细月' };
  } else if (p < 0.55) {
    return { sun: '☀ 朝晖渐暖', moon: '☽ 上弦清影' };
  } else if (p < 0.85) {
    return { sun: '☀ 晴阳普照', moon: '☽ 盈凸朗然' };
  } else {
    return { sun: '☀ 盛阳金辉', moon: '● 玉盘满圆' };
  }
}

function renderPixelFlipClock(dateStr: string, liveTimeStr: string) {
  const p = getCelestialProgress();
  return renderPixelFlipClockView({
    dateStr,
    liveTimeStr,
    progress: p,
    caption: getCelestialCaptions(p),
    logoHtml: dynamicSunMoonLogoSvg('flip-clock', 34, p),
  });
}

function renderPixelMiniFlipWatch(liveTimeStr: string) {
  const p = getCelestialProgress();
  return renderPixelMiniFlipWatchView(liveTimeStr, dynamicSunMoonLogoSvg('mini-flip', 26, p));
}

function getHomeTaskItems() {
  const todayStr = day(0);
  const rawWeekEnd = addDays(getWeekStart(todayStr), 6);
  // 周日当天本周已无未来日期，自动顺延展示未来 6 天作为「本周」区间（仍严格不含今日）
  const weekEnd = todayStr === rawWeekEnd ? addDays(todayStr, 6) : rawWeekEnd;
  const daysInCurMonth = new Date(Number(todayStr.slice(0, 4)), Number(todayStr.slice(5, 7)), 0).getDate();
  const calMonthEnd = `${todayStr.slice(0, 7)}-${String(daysInCurMonth).padStart(2, '0')}`;
  // 月末若本周区间已覆盖到月末，自动顺延 20 天作为「本月」区间，保证「今日/本周/本月/其他」四档始终互斥且有数据
  const monthEnd = weekEnd < calMonthEnd ? calMonthEnd : addDays(weekEnd, 20);
  return buildHomeTaskItems(
    st.tasks || [],
    st.homeTaskFilter || 'all',
    todayStr,
    weekEnd,
    calcDiffDays,
    fmtMMDD,
    renderCopyTitle,
    monthEnd
  );
}

function getHomeMemoItems() {
  const filteredNotes = filterHomeMemos(st.notes || [], st.memoTagFilter || 'all', getNoteCategory);
  return filteredNotes.map((n: any) => formatHomeMemoItem(n, getNoteCategory, fmtMMDD));
}

function renderPixelBody(st: any): string {
  const isRun = st.timer.running;
  const curTab = st.page || 'home';
  const now = new Date();
  const weekDays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const dateStr = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')} ${weekDays[now.getDay()]}`;

  const currentTimerVal = currentTimer();
  const timerLabel = String(Math.floor(currentTimerVal/60)).padStart(2,'0') + ':' + String(currentTimerVal%60).padStart(2,'0');
  const todayFocusCount = getTodayFocusCount(st.focusStats);
  const collectedBalls = getTodayDragonBalls(st.focusModeStats);
  const isShenronSummoned = collectedBalls >= 7 && !!st.dragonSummoned;

  const currentSavedStar = st.dragonStars || storedDragonStars() || 4;
  const isShenronActive = currentSavedStar === 'shenron' || st.activeDragonView === 'shenron';
  const displayShenron = isShenronActive;
  const displayStars = displayShenron ? 0 : (collectedBalls === 0 ? 0 : (typeof currentSavedStar === 'number' && currentSavedStar >= 1 && currentSavedStar <= collectedBalls ? currentSavedStar : collectedBalls));

  // Core Body Content
  let bodyContent = '';
  if (curTab === 'plans') {
    bodyContent = `
      <section class="pixel-subview-card pixel-plans-card">
        ${renderPlansPage()}
      </section>
    `;
  } else if (curTab === 'quadrant') {
    bodyContent = `
      <section class="pixel-subview-card pixel-plans-card pixel-quadrant-card">
        ${renderPlanQuadrantTab()}
      </section>
    `;
  } else if (curTab === 'capture') {
    bodyContent = `
      <section class="glow-card pixel-card pixel-subview-card pixel-capture-card" data-variant="page">
        ${renderCapturePage()}
      </section>
    `;
  } else if (curTab === 'attendance' && ATTENDANCE_ENABLED) {
    bodyContent = `
      <section class="glow-card pixel-card pixel-subview-card pixel-attendance-card" data-variant="page">
        ${renderAttendancePageModular(st)}
      </section>
    `;
  } else if (curTab === 'finance' && ATTENDANCE_ENABLED) {
    bodyContent = `
      <section class="pixel-subview-card pixel-plans-card pixel-finance-card">
        ${renderFinancePage()}
      </section>
    `;
  } else if (curTab === 'trash') {
    bodyContent = `
      <section class="glow-card pixel-card pixel-subview-card pixel-trash-card" data-variant="page">
        ${renderTrashPage()}
      </section>
    `;
  } else if (curTab === 'tasks') {
    const filter = st.taskFilter || 'all';
    const displayTasks = st.tasks.filter(t => filter === 'all' ? true : filter === 'open' ? !t.done : t.done);
    const emptyTip = filter === 'done' ? '暂无已完成的记录' : filter === 'open' ? '所有待办均已达成，太棒了！✨' : '这里还是空的，可以添加第一件事。';
    bodyContent = `
      <section class="glow-card pixel-card pixel-tasks-card" data-variant="page">
        <div class="pixel-card-header task-collection-header">
          <div class="pixel-card-title">
            <span class="task-collection-icon" aria-hidden="true"><svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="14" height="14" rx="3.5"/><path d="m6.8 10.2 2.3 2.3L13.8 7.5"/></svg></span>
            <h3>行动待办清单</h3>
            <span class="task-collection-count">${numDone()} / ${st.tasks.length} 完成</span>
          </div>
          <div class="pixel-card-actions task-collection-filters" role="group">
            ${glowButton({ variant: 'filter', active: filter==='all', dataAttrs: { 'task-filter': 'all' }, label: `全部 (${st.tasks.length})` })}
            ${glowButton({ variant: 'filter', active: filter==='open', dataAttrs: { 'task-filter': 'open' }, label: `待完成 (${st.tasks.length - numDone()})` })}
            ${glowButton({ variant: 'filter', active: filter==='done', dataAttrs: { 'task-filter': 'done' }, label: `已完成 (${numDone()})` })}
            ${numDone() > 0 ? glowButton({ variant: 'danger', extraClass: 'clear-done-btn', dataAttrs: { 'clear-done-tasks': '1' }, ariaLabel: '清除所有已完成任务记录', label: `🧹 清除已完成 (${numDone()})` }) : ''}
          </div>
        </div>
        <div class="pixel-task-list task-collection-list">
          ${taskList(displayTasks, emptyTip)}
        </div>
        <div class="pixel-add-task-bar">
          ${(typeof document !== 'undefined' && (document.body.classList.contains('sb-phone-mode') || document.body.classList.contains('sb-tablet-mode')))
            ? `<button type="button" class="pixel-add-task-trigger" data-open-new-task-sheet>＋ 添加一条待办任务…</button>`
            : inputTask()}
        </div>
      </section>
    `;
  } else if (curTab === 'notes') {
    bodyContent = `
      <section class="glow-card pixel-card pixel-subview-card pixel-capture-card" data-variant="page">
        ${renderCapturePage()}
      </section>
    `;
  } else if (curTab === 'settings') {
    const focusThemeKey = getFocusThemeKey(st.focusTheme);
    const focusThemeConf = getFocusThemeConfig(st.focusTheme);
    const currentGoal = getFocusGoal(st.focusTheme);
    const isRun = !!st.timer.running;
    const currentTimerVal = currentTimer();

    // 待办数据概览统计（隐私保护：仅展示数量与状态分布，不暴露具体事项内容）
    const allTasksList = st.tasks || [];
    const totalTasksCount = allTasksList.length;
    const doneTasksCount = allTasksList.filter((t: any) => t.done).length;
    const pendingTasksCount = totalTasksCount - doneTasksCount;
    const todayStrStat = day(0);
    const todayDueTasksCount = allTasksList.filter((t: any) => !t.done && String(t.due || '').slice(0, 10) === todayStrStat).length;
    const datedPendingTasksCount = allTasksList.filter((t: any) => !t.done && Boolean(t.due)).length;
    const hiddenTasksCount = allTasksList.filter((t: any) => Boolean(t.hidden)).length;
    const tasksSummaryDesc = totalTasksCount === 0
      ? '待办清单当前为空。'
      : `共 <b>${totalTasksCount}</b> 项待办（<b>${doneTasksCount}</b> 项已完成，<b>${pendingTasksCount}</b> 项进行中）。<div style="margin-top:4px;color:#796c5e;">进行中含今日到期 <b>${todayDueTasksCount}</b> 项、已排期 <b>${datedPendingTasksCount}</b> 项${hiddenTasksCount > 0 ? `、已隐藏 <b>${hiddenTasksCount}</b> 项` : ''}；清空后将移入回收站可随时恢复。</div>`;

    // 随手记录与手稿概览统计（隐私保护：仅展示篇数、字数与状态分布，不暴露具体标题与正文）
    const allNotesList = st.notes || [];
    const totalNotesCount = allNotesList.length;
    const creationNotesCount = allNotesList.filter((n: any) => n.type === 'creation' || n.category === 'creation' || n.category === '创作' || n.tag === '创作').length;
    const inspirationNotesCount = totalNotesCount - creationNotesCount;
    const hiddenNotesCount = allNotesList.filter((n: any) => Boolean(n.hidden)).length;
    const totalNotesChars = allNotesList.reduce((acc: number, n: any) => acc + String(n?.title || '').trim().length + String(n?.body || '').replace(/<[^>]+>/g, '').trim().length, 0);
    const notesSummaryDesc = totalNotesCount === 0
      ? '随手手稿库当前为空。'
      : `共 <b>${totalNotesCount}</b> 篇记录（<b>${creationNotesCount}</b> 篇创作手稿，<b>${inspirationNotesCount}</b> 篇灵感片段）。<div style="margin-top:4px;color:#796c5e;">累计收录约 <b>${totalNotesChars}</b> 字${hiddenNotesCount > 0 ? `，其中已隐藏 <b>${hiddenNotesCount}</b> 篇` : ''}；清空后将移入回收站可随时恢复。</div>`;

    // 计划管理体系概览统计 (年/月/周/日)
    const yearPlansList = st.yearPlans || [];
    const monthPlansList = st.monthPlans || [];
    const weekPlansList = st.weekPlans || [];

    // 提取年度大目标具体年份分布
    const yearMap: { [y: string]: number } = {};
    for (const yp of yearPlansList) {
      const yStr = yp.year ? `${yp.year}年` : '未指定年份';
      yearMap[yStr] = (yearMap[yStr] || 0) + 1;
    }
    const yearBreakdownText = Object.keys(yearMap).length > 0
      ? Object.entries(yearMap).map(([y, c]) => `<b>${y}</b> (${c}项)`).join('、')
      : '暂无年度目标';

    // 提取月度计划具体年份与月份分布
    const monthMap: { [m: string]: number } = {};
    for (const mp of monthPlansList) {
      let mStr = '未指定月份';
      if (mp.month) {
        const parts = String(mp.month).split('-');
        if (parts.length >= 2) {
          mStr = `${parts[0]}年${parseInt(parts[1], 10)}月`;
        } else {
          mStr = String(mp.month);
        }
      }
      monthMap[mStr] = (monthMap[mStr] || 0) + 1;
    }
    const monthBreakdownText = Object.keys(monthMap).length > 0
      ? Object.entries(monthMap).map(([m, c]) => `<b>${m}</b> (${c}项)`).join('、')
      : '暂无月度计划';

    const allDatedWeekPlans = weekPlansList.map((w: any) => (w.due || '').slice(0, 10)).filter(Boolean).sort();
    const uniqueDatesCount = new Set(allDatedWeekPlans).size;
    const dateSpanSummary = allDatedWeekPlans.length > 0
      ? `${allDatedWeekPlans[0]} ~ ${allDatedWeekPlans[allDatedWeekPlans.length - 1]}`
      : '暂无明确排期';
    const totalPlansItems = yearPlansList.length + monthPlansList.length + weekPlansList.length;
    const plansSummaryDesc = totalPlansItems === 0
      ? '当前计划体系为空，暂无目标与日程。'
      : `<div style="display:flex;flex-direction:column;gap:5px;font-size:12px;color:#2a233c;">
          <div><span style="color:#d97706;font-weight:700;">🎯 年度大目标 (${yearPlansList.length}项)：</span><span style="color:#374151;">${yearBreakdownText}</span></div>
          <div><span style="color:#2563eb;font-weight:700;">📋 月度拆解计划 (${monthPlansList.length}项)：</span><span style="color:#374151;">${monthBreakdownText}</span></div>
          <div><span style="color:#059669;font-weight:700;">⏱ 周与日日程 (${weekPlansList.length}条)：</span><span style="color:#6b7280;">覆盖 <b>${uniqueDatesCount}</b> 个工作日 · 排期：${dateSpanSummary}</span></div>
        </div>`;

    // 心流足迹与历史专注概览统计
    const focusStatsMap = (st as any).focusStats || {};
    let totalFocusCount = 0;
    let focusActiveDaysCount = 0;
    for (const [ds, count] of Object.entries(focusStatsMap)) {
      const c = Number(count || 0);
      if (c > 0) {
        totalFocusCount += c;
        focusActiveDaysCount++;
      }
    }
    const todayFocusCount = Number(getTodayFocusCount(st.focusStats) || 0);
    const timerMins = Math.round((st.timer?.duration || 1500) / 60);
    const totalFocusHours = Math.round(totalFocusCount * timerMins / 60 * 10) / 10;
    const flowLevelInfo = calculateDualTrackFlowLevel(focusActiveDaysCount, totalFocusCount);
    const curRank = flowLevelInfo.level;
    const totalSessionsCount = (st.focusSessions || []).length;
    const latestFlowTrash = (st.trash || []).find((item: any) => item.kind === 'flowStats');

    const focusSummaryDesc = (totalFocusCount === 0 && focusActiveDaysCount === 0 && totalSessionsCount === 0)
      ? '心流足迹当前为空，暂无历史打卡记录。'
      : `<div style="display:flex;flex-direction:column;gap:5px;font-size:12px;color:#2a233c;">
          <div><span style="color:#d97706;font-weight:700;">⏱ 累计专注历程：</span><span style="color:#374151;">共 <b>${totalFocusCount}</b> 轮 (约 <b>${totalFocusHours}</b> 小时 · ${totalSessionsCount} 条时段明细)</span></div>
          <div><span style="color:#2563eb;font-weight:700;">📅 打卡活跃习惯：</span><span style="color:#374151;">已累计点亮 <b>${focusActiveDaysCount}</b> 天 · 今日专注 <b>${todayFocusCount}</b> 轮</span></div>
          <div><span style="color:#059669;font-weight:700;">🏆 当前心流段位：</span><span style="color:#6b7280;"><b>${curRank.icon} ${curRank.name}</b> (${curRank.badge}) · 阶段「${curRank.desc}」</span></div>
        </div>`;

    // 出勤统计与财务管理概览统计（仅个人版，隐私保护：不暴露具体表格名、流水文案与金额明细）
    const attSheetsList: any[] = ATTENDANCE_ENABLED && Array.isArray(st.attendanceBook?.sheets)
      ? st.attendanceBook.sheets
      : [];
    const totalAttSheetsCount = attSheetsList.length;
    const totalAttRowsCount = attSheetsList.reduce((acc, s) => acc + (Array.isArray(s?.rows) ? s.rows.length : 0), 0);
    const totalAttColsCount = attSheetsList.reduce((acc, s) => acc + (Array.isArray(s?.columns) ? s.columns.length : 0), 0);
    const latestAttendanceTrash = (st.trash || []).find((item: any) => item.kind === 'attendanceBook');
    const attendanceSummaryDesc = totalAttSheetsCount === 0
      ? '出勤统计当前为空，尚未创建考勤工作表。'
      : `共 <b>${totalAttSheetsCount}</b> 张工作表，累计 <b>${totalAttRowsCount}</b> 条人员记录。<div style="margin-top:4px;color:#796c5e;">涵盖 <b>${totalAttColsCount}</b> 个统计字段，支持随时导入导出与多表切换；清空后可从回收站恢复。</div>`;

    const allFinanceList: any[] = ATTENDANCE_ENABLED && Array.isArray(st.financeRecords) ? st.financeRecords : [];
    const totalFinanceCount = allFinanceList.length;
    const curFinMonth = day(0).slice(0, 7);
    let finIncomeCnt = 0;
    let finExpenseCnt = 0;
    let finTransferCnt = 0;
    let finMonthCnt = 0;
    const finCategories = new Set<string>();
    for (const r of allFinanceList) {
      if (!r) continue;
      if (r.type === 'income') finIncomeCnt++;
      else if (r.type === 'transfer') finTransferCnt++;
      else finExpenseCnt++;
      if (String(r.date || '').slice(0, 7) === curFinMonth) finMonthCnt++;
      if (r.category) finCategories.add(String(r.category));
    }
    const financeSummaryDesc = totalFinanceCount === 0
      ? '财务账本当前为空，暂无收支与转账流水。'
      : `共 <b>${totalFinanceCount}</b> 笔流水（收入 <b>${finIncomeCnt}</b> 笔 · 支出 <b>${finExpenseCnt}</b> 笔${finTransferCnt > 0 ? ` · 转账 <b>${finTransferCnt}</b> 笔` : ''}）。<div style="margin-top:4px;color:#796c5e;">本月已记账 <b>${finMonthCnt}</b> 笔，涵盖 <b>${finCategories.size}</b> 个收支分类；清空后全部流水将移入回收站可恢复。</div>`;

    const prefTab = st.settingsPrefActiveTab || 'all';

    bodyContent = `
      <section class="pixel-card pixel-settings-card" style="display:flex;flex-direction:column;gap:16px;">
        <div class="pixel-card-header" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
          <div class="pixel-card-title">
            <span style="color:#e58460;font-size:20px">⚙</span>
            <h3>偏好设置</h3>
          </div>
        </div>

        <!-- 偏好设置模块分类胶囊按钮（参考图1复古手账胶囊规范） -->
        <div class="riyue-nav-capsule-track pref-nav-capsule-track">
          <button type="button" class="riyue-nav-capsule-btn ${prefTab === 'all' ? 'is-active' : ''}" data-pref-tab="all">
            <svg viewBox="0 0 16 16" width="13" height="13" fill="currentColor"><rect x="1.5" y="1.5" width="5.5" height="5.5" rx="1.5"/><rect x="9" y="1.5" width="5.5" height="5.5" rx="1.5"/><rect x="1.5" y="9" width="5.5" height="5.5" rx="1.5"/><rect x="9" y="9" width="5.5" height="5.5" rx="1.5"/></svg>
            <span>全部</span>
          </button>
          <button type="button" class="riyue-nav-capsule-btn ${prefTab === 'visual' ? 'is-active' : ''}" data-pref-tab="visual">
            <span>模块与视觉</span>
          </button>
          <button type="button" class="riyue-nav-capsule-btn ${prefTab === 'ai' ? 'is-active' : ''}" data-pref-tab="ai">
            <span>✦ 智库 AI</span>
          </button>
          <button type="button" class="riyue-nav-capsule-btn ${prefTab === 'focus' ? 'is-active' : ''}" data-pref-tab="focus">
            <svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="8" r="6"/><path d="M8 4v4l2.5 2.5"/></svg>
            <span>龙珠专注</span>
          </button>
          <button type="button" class="riyue-nav-capsule-btn ${prefTab === 'data' ? 'is-active' : ''}" data-pref-tab="data">
            <svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 4.5h11M4.5 4.5V13a1.5 1.5 0 0 0 1.5 1.5h4a1.5 1.5 0 0 0 1.5-1.5V4.5M6 2h4"/></svg>
            <span>数据与备份</span>
          </button>
        </div>

        ${(prefTab === 'all' || prefTab === 'visual') ? `
        <!-- 核心大模块显隐管理（心流工作台 / 智慧书房 / 数据目录） -->
        <div class="settings-group-card pref-section-card">
          <div class="settings-group-title pref-section-head">
            <div class="pref-section-head-text">
              <h3>核心大模块显隐</h3>
              <p>可随时开启或隐藏「心流工作台」与「智慧书房」（至少保留一个主模块），关闭后左侧边栏不再显示对应分组。</p>
            </div>
          </div>
          <div class="pref-visual-grid">
            <div class="pref-visual-item pref-core-module-card ${st.hiddenModules?.workbench ? 'is-parent-off' : ''}">
              <div class="pref-core-module-head">
                <div class="pref-visual-meta">
                  <div>
                    <b>心流工作台</b>
                    <small>可按需关闭下方任意子页面，关闭后仅隐藏入口不删数据</small>
                  </div>
                </div>
                <button type="button" class="pref-switch ${!st.hiddenModules?.workbench ? 'is-on' : ''}" role="switch" aria-checked="${!st.hiddenModules?.workbench}" data-toggle-core-module="workbench" aria-label="切换心流工作台显隐">
                  <span class="pref-switch-thumb"></span>
                </button>
              </div>
              <div class="pref-submod-grid" role="group" aria-label="心流工作台子模块开关">
                ${([
                  ['wb:home', '工作台首页', '<path d="M3 10.5L12 3l9 7.5v9.5a1.5 1.5 0 0 1-1.5 1.5h-5a1 1 0 0 1-1-1v-4.5h-3v4.5a1 1 0 0 1-1 1h-5A1.5 1.5 0 0 1 3 20z"/><circle cx="12" cy="10.5" r="1.5" fill="currentColor" stroke="none"/>'],
                  ['wb:plans', '计划管理', '<rect x="3" y="4" width="18" height="18" rx="2.5"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><path d="M8 14h4M8 17h6"/>'],
                  ['wb:quadrant', '四象限法', '<path d="M12 3v18M3 12h18"/><circle cx="16.8" cy="7.2" r="2.2" fill="currentColor" stroke="none"/><circle cx="7.2" cy="7.2" r="1.5"/><circle cx="7.2" cy="16.8" r="1.5"/><circle cx="16.8" cy="16.8" r="1.5"/>'],
                  ['wb:capture', '灵感创作', '<circle cx="12" cy="12" r="4.5"/><line x1="12" y1="2" x2="12" y2="5"/><line x1="12" y1="19" x2="12" y2="22"/><line x1="2" y1="12" x2="5" y2="12"/><line x1="19" y1="12" x2="22" y2="12"/>'],
                  ...(ATTENDANCE_ENABLED && !(typeof document !== 'undefined' && document.body.classList.contains('sb-phone-mode')) ? [['wb:attendance', '出勤统计', '<rect x="3" y="4" width="18" height="16" rx="2.5"/><line x1="3" y1="9.5" x2="21" y2="9.5"/><line x1="9.5" y1="4" x2="9.5" y2="20"/><line x1="15.5" y1="9.5" x2="15.5" y2="20"/>']] : []),
                  ...(ATTENDANCE_ENABLED ? [['wb:finance', '财务管理', '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M16 12h5"/><circle cx="16.5" cy="12" r="1" fill="currentColor" stroke="none"/><path d="M3 9h18"/>']] : []),
                  ['wb:trash', '回收站', '<polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>'],
                ] as Array<[string, string, string]>).map(([k, lbl, svgPath]) => {
                  const on = !st.hiddenSubModules?.[k];
                  return `<div class="pref-submod-row ${on ? 'is-on' : 'is-off'}"><div class="pref-submod-meta"><span class="pref-submod-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${svgPath}</svg></span><span class="pref-submod-label">${lbl}</span></div><button type="button" class="pref-switch is-mini ${on ? 'is-on' : ''}" role="switch" aria-checked="${on}" data-toggle-sub-module="${k}" aria-label="切换${lbl}显隐" title="${on ? `点击隐藏「${lbl}」` : `点击开启「${lbl}」`}"><span class="pref-switch-thumb"></span></button></div>`;
                }).join('')}
              </div>
            </div>
            <div class="pref-visual-item pref-core-module-card ${st.hiddenModules?.library ? 'is-parent-off' : ''}">
              <div class="pref-core-module-head">
                <div class="pref-visual-meta">
                  <div>
                    <b>智慧书房</b>
                    <small>可按需开关书房内的书架、笔记库与智囊团等子入口</small>
                  </div>
                </div>
                <button type="button" class="pref-switch ${!st.hiddenModules?.library ? 'is-on' : ''}" role="switch" aria-checked="${!st.hiddenModules?.library}" data-toggle-core-module="library" aria-label="切换智慧书房显隐">
                  <span class="pref-switch-thumb"></span>
                </button>
              </div>
              <div class="pref-submod-grid" role="group" aria-label="智慧书房子模块开关">
                ${([
                  ['lib:home', '首页', '<path d="M4 10.5L12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19v-8.5z"/><path d="M9.5 20.5v-5.5h5v5.5"/>'],
                  ['lib:shelf', '书架', '<rect x="4" y="4" width="4" height="15" rx="1"/><rect x="10" y="3" width="4" height="16" rx="1"/><rect x="16" y="5" width="4" height="14" rx="1"/><path d="M3 21h18"/>'],
                  ...(NOTES_LIBRARY_ENABLED ? [['lib:notes', '笔记库', '<path d="M6 4h12a1.5 1.5 0 0 1 1.5 1.5v13A1.5 1.5 0 0 1 18 20H6a1.5 1.5 0 0 1-1.5-1.5v-13A1.5 1.5 0 0 1 6 4Z"/><line x1="8.5" y1="9" x2="15.5" y2="9"/><line x1="8.5" y1="13" x2="15.5" y2="13"/><line x1="8.5" y1="17" x2="12.5" y2="17"/>']] : []),
                  ['lib:roundtable', '智囊团', '<circle cx="8" cy="7" r="2"/><circle cx="16" cy="7" r="2"/><path d="M3.5 14c.3-2.1 1.8-3 4.5-3s4.2.9 4.5 3M11.5 14c.3-2.1 1.8-3 4.5-3s4.2.9 4.5 3M6 17h12"/>'],
                ] as Array<[string, string, string]>).map(([k, lbl, svgPath]) => {
                  const on = !st.hiddenSubModules?.[k];
                  return `<div class="pref-submod-row ${on ? 'is-on' : 'is-off'}"><div class="pref-submod-meta"><span class="pref-submod-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${svgPath}</svg></span><span class="pref-submod-label">${lbl}</span></div><button type="button" class="pref-switch is-mini ${on ? 'is-on' : ''}" role="switch" aria-checked="${on}" data-toggle-sub-module="${k}" aria-label="切换${lbl}显隐" title="${on ? `点击隐藏「${lbl}」` : `点击开启「${lbl}」`}"><span class="pref-switch-thumb"></span></button></div>`;
                }).join('')}
              </div>
            </div>
          </div>
        </div>

        <!-- 孙悟空筋斗云视觉挂件（双列开关卡片，告别套娃硬框） -->
        <div class="settings-group-card pref-section-card">
          <div class="settings-group-title pref-section-head">
            <div class="pref-section-head-text">
              <h3>☁️ 视觉伴侣</h3>
              <p>${document.body.classList.contains('sb-phone-mode') ? '自主选择开启或隐藏顶部天幕横幅与悬浮专注球。' : '自主选择开启或隐藏侧边栏筋斗云、天幕巡游悟空、悬浮专注球与天幕横幅。'}</p>
            </div>
          </div>
          <div class="pref-visual-grid">
            ${!document.body.classList.contains('sb-phone-mode') ? `
            <div class="pref-visual-item">
              <div class="pref-visual-meta">
                <span class="pref-visual-ico is-goku-nimbus" aria-hidden="true">
                  <img src="${GOKU_NIMBUS_BASE64}" alt="筋斗云" />
                </span>
                <div>
                  <b>左侧栏筋斗云守护</b>
                  <small>常驻在左侧边栏时钟上方，点击可触发打气互动</small>
                </div>
              </div>
              <button type="button" class="pref-switch ${st.showSidebarGoku !== false ? 'is-on' : ''}" role="switch" aria-checked="${st.showSidebarGoku !== false}" data-toggle-pref="showSidebarGoku" aria-label="切换左侧栏筋斗云守护显示状态">
                <span class="pref-switch-thumb"></span>
              </button>
            </div>

            <div class="pref-visual-item">
              <div class="pref-visual-meta">
                <span class="pref-visual-ico is-sky-patrol" aria-hidden="true">
                  <svg viewBox="0 0 36 36" width="26" height="26" fill="none">
                    <defs>
                      <linearGradient id="prefSkyBg" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stop-color="#3b82f6"/>
                        <stop offset="100%" stop-color="#93c5fd"/>
                      </linearGradient>
                    </defs>
                    <rect x="2" y="2" width="32" height="32" rx="8" fill="url(#prefSkyBg)"/>
                    <circle cx="27" cy="9" r="3.5" fill="#fde047"/>
                    <path d="M8 22c0-2.2 1.8-4 4-4 .4 0 .8.1 1.2.2A5 5 0 0 1 22.8 19c2 .2 3.5 1.8 3.5 3.8 0 2.1-1.7 3.7-3.8 3.7H11.8C9.7 26.5 8 24.5 8 22Z" fill="#FFFDF9"/>
                    <path d="M13 14.5l4.5-2.5 2 2.2-3 2.5z" fill="#ea580c"/>
                    <circle cx="18" cy="11.2" r="2.1" fill="#2a233c"/>
                  </svg>
                </span>
                <div>
                  <b>天幕天际巡游孙悟空</b>
                  <small>在顶部日升月落、白云漫卷的晴空背景中定时巡游</small>
                </div>
              </div>
              <button type="button" class="pref-switch ${st.showSkyFlyingGoku !== false ? 'is-on' : ''}" role="switch" aria-checked="${st.showSkyFlyingGoku !== false}" data-toggle-pref="showSkyFlyingGoku" aria-label="切换天幕巡游孙悟空显示状态">
                <span class="pref-switch-thumb"></span>
              </button>
            </div>

            <div class="pref-visual-item">
              <div class="pref-visual-meta">
                <span class="pref-visual-ico" aria-hidden="true">⏱️</span>
                <div>
                  <b>左侧栏机械怀表 / 时钟</b>
                  <small>常驻在左侧边栏底部，关闭后可为导航留出更多空间</small>
                </div>
              </div>
              <button type="button" class="pref-switch ${st.showSidebarClock !== false ? 'is-on' : ''}" role="switch" aria-checked="${st.showSidebarClock !== false}" data-toggle-pref="showSidebarClock" aria-label="切换左侧栏时钟显示状态">
                <span class="pref-switch-thumb"></span>
              </button>
            </div>
            ` : ''}

            <div class="pref-visual-item">
              <div class="pref-visual-meta">
                <span class="pref-visual-ico" aria-hidden="true">🌅</span>
                <div>
                  <b>顶部天幕横幅</b>
                  <small>常驻在工作台顶部的日升月落晴空横幅，关闭后下方内容直接上移</small>
                </div>
              </div>
              <button type="button" class="pref-switch ${st.showSkyBanner !== false ? 'is-on' : ''}" role="switch" aria-checked="${st.showSkyBanner !== false}" data-toggle-pref="showSkyBanner" aria-label="切换顶部天幕横幅显示状态">
                <span class="pref-switch-thumb"></span>
              </button>
            </div>

            <div class="pref-visual-item">
              <div class="pref-visual-meta">
                <span class="pref-visual-ico" aria-hidden="true">🔮</span>
                <div>
                  <b>悬浮龙珠 / 赛亚人专注球</b>
                  <small>常驻在工作台角落的悬浮专注球，可随时开启或隐藏</small>
                </div>
              </div>
              <button type="button" class="pref-switch ${st.showFloatingDragon !== false ? 'is-on' : ''}" role="switch" aria-checked="${st.showFloatingDragon !== false}" data-toggle-pref="showFloatingDragon" aria-label="切换悬浮专注球显示状态">
                <span class="pref-switch-thumb"></span>
              </button>
            </div>
          </div>
        </div>
        ` : ''}

        ${(prefTab === 'all' || prefTab === 'ai') && hostPlugin?.settings ? (() => {
          const zs = hostPlugin.settings;
          const curBackend: BackendKind = (zs.backend && BACKEND_PRESETS[zs.backend as BackendKind]) ? zs.backend : 'deepseek';
          const backendSeg = renderGlowSegment({
            items: [
              { id: 'deepseek', label: 'DeepSeek' },
              { id: 'kimi', label: 'Kimi' },
              { id: 'doubao', label: '豆包' },
              { id: 'glm', label: 'GLM 智谱' },
              { id: 'hunyuan', label: '腾讯混元' },
              { id: 'openai', label: '自定义接口' },
            ],
            activeId: curBackend === 'ollama' ? 'openai' : curBackend,
            dataAttr: 'data-zhiku-ai-backend',
            size: 'sm',
            extraClass: 'pref-ai-backend-seg',
            ariaLabel: 'AI 服务商选择',
          });
          const portal = BACKEND_KEY_PORTALS[curBackend];
          const customHint = curBackend === 'openai'
            ? '支持 OpenAI、通义千问、硅基流动、OpenRouter 及任意 OpenAI 兼容接口；连接本机 Ollama / LM Studio 只需填本地地址（如 http://localhost:11434/v1），API Key 可留空。'
            : '';
          return `
        <!-- 智慧书房 · AI 接入与本地仓库融合 -->
        <div class="settings-group-card pref-section-card pref-ai-card">
          <div class="settings-group-title pref-section-head">
            <div class="pref-section-head-text">
              <h3>${NOTES_LIBRARY_ENABLED ? '✦ 智库 AI 与本地仓库融合' : '✦ 智库 AI 模型配置'}</h3>
              <p>${NOTES_LIBRARY_ENABLED ? '配置拆书与智囊团使用的大语言模型，以及智慧书房与你现有 Obsidian 笔记库（如 I.P.A.R.A）的双链导出与检索路径。' : '配置拆书与智囊团使用的大语言模型，支持 DeepSeek、Kimi、豆包、GLM 智谱、腾讯混元及任意自定义兼容接口。'}</p>
            </div>
          </div>
          <form class="pref-ai-form" data-form="pref-zhiku-ai">
            <div class="pref-ai-field">
              <span class="pref-ai-label">模型服务商</span>
              ${backendSeg}
            </div>
            ${portal ? `
            <div class="pref-ai-portal-bar">
              <a class="pref-ai-portal-link" href="${esc(portal.url)}" target="_blank" rel="noopener noreferrer">${esc(portal.linkText)}</a>
              <span class="pref-ai-portal-hint">${esc(portal.hint)}</span>
            </div>
            ` : customHint ? `
            <div class="pref-ai-portal-bar">
              <span class="pref-ai-portal-hint">${esc(customHint)}</span>
            </div>
            ` : ''}
            <div class="pref-ai-grid-2">
              <label class="pref-ai-field">
                <span class="pref-ai-label">API Key${curBackend === 'ollama' ? '（本地模型可留空）' : ''}</span>
                <div style="position:relative;display:flex;align-items:center;">
                  <input type="password" name="apiKey" class="glow-input" data-size="sm" style="width:100%;padding-right:34px;" value="${esc(zs.apiKey || '')}" placeholder="粘贴对应平台的 API Key…" autocomplete="off" />
                  <button type="button" data-toggle-ai-key-vis="1" title="显示 API Key" aria-label="显示或隐藏 API Key" style="position:absolute;right:6px;width:24px;height:24px;padding:0;border:none;border-radius:6px;background:transparent;color:#78716c;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="pointer-events:none;"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg></button>
                </div>
              </label>
              <label class="pref-ai-field">
                <span class="pref-ai-label">模型名称</span>
                <input type="text" name="model" class="glow-input" data-size="sm" value="${esc(zs.model || BACKEND_PRESETS[curBackend].model)}" placeholder="${esc(BACKEND_PRESETS[curBackend].model)}" />
              </label>
            </div>
            <label class="pref-ai-field">
              <span class="pref-ai-label">接口地址 (Base URL · 程序调用地址，无需浏览器打开)</span>
              <input type="text" name="baseUrl" class="glow-input" data-size="sm" value="${esc(zs.baseUrl || BACKEND_PRESETS[curBackend].baseUrl)}" placeholder="${esc(BACKEND_PRESETS[curBackend].baseUrl)}" />
            </label>
            ${NOTES_LIBRARY_ENABLED ? `<div class="pref-ai-grid-2">
              <label class="pref-ai-field">
                <span class="pref-ai-label">双链笔记导出目录</span>
                <input type="text" name="markdownExportDir" class="glow-input" data-size="sm" value="${esc(zs.markdownExportDir || '')}" placeholder="默认：智库书籍（如 I.P.A.R.A/学习领域/资源/智库书籍）" />
              </label>
              <label class="pref-ai-field">
                <span class="pref-ai-label">本地笔记检索目录（可选）</span>
                <input type="text" name="vaultNoteScopeDirs" class="glow-input" data-size="sm" value="${esc(zs.vaultNoteScopeDirs || '')}" placeholder="留空 = 全库个人笔记（如填：I.P.A.R.A）" />
              </label>
            </div>` : ''}
            <div class="pref-ai-actions">
              ${glowButton({ variant: 'primary', size: 'sm', type: 'submit', label: NOTES_LIBRARY_ENABLED ? '保存 AI 与融合设置' : '保存 AI 设置' })}
              ${glowButton({ variant: 'secondary', size: 'sm', particle: 'off', label: '测试连接', dataAttrs: { 'pref-zhiku-ai-test': '1' } })}
              <span class="pref-ai-test-status" id="prefZhikuAiStatus"></span>
            </div>
          </form>
        </div>
          `;
        })() : ''}

        ${(prefTab === 'all' || prefTab === 'focus') ? `
        <!-- 七星龙珠与专注伴侣偏好 -->
        <div class="settings-group-card pref-section-card">
          <div class="settings-group-title pref-section-head">
            <div class="pref-section-head-text">
              <h3>${focusThemeKey === 'saiyan' ? '⚡ 专注模式 · 赛亚人修行' : '🔮 专注模式 · 七星龙珠'}</h3>
              <p>切换专注神龛视觉主题、调试单次番茄钟时长并预览点亮轨迹。</p>
            </div>
            <div class="focus-mode-switch pref-segmented" role="group" aria-label="专注模式切换">
              <button type="button" class="pref-seg-btn ${focusThemeKey === 'dragonball' ? 'active' : ''}" data-set-focus-theme="dragonball">龙珠模式</button>
              <button type="button" class="pref-seg-btn ${focusThemeKey === 'saiyan' ? 'active' : ''}" data-set-focus-theme="saiyan">赛亚人模式</button>
            </div>
          </div>

          <div class="pref-focus-body">
            <!-- 即时预览视窗 -->
            <div class="focus-theme-preview-box ${focusThemeKey === 'saiyan' ? 'is-saiyan-theme' : ''}">
              <div class="focus-preview-header">
                <span class="focus-preview-title">
                  <span>${focusThemeConf.name}</span>
                </span>
                <span class="glow-tag focus-preview-badge" data-variant="warm" data-size="sm">${focusThemeKey === 'saiyan' ? getSaiyanBadge(st.focusModeStats) : getDragonBadge(st.focusModeStats, st.activeDragonView)}</span>
              </div>
              <div class="focus-preview-body">
                <div class="dragon-orb-mount focus-preview-orb-mount ${isRun ? 'is-focusing' : ''} ${focusThemeKey === 'dragonball' && getTodayDragonBalls(st.focusModeStats) >= 7 && st.activeDragonView === 'shenron' ? 'is-shenron' : ''}" data-dragon-toggle="1" title="${focusThemeKey === 'dragonball' && getTodayDragonBalls(st.focusModeStats) >= 7 && st.activeDragonView === 'shenron' ? '✨ 神龙形态 · 单击启动/暂停专注' : '单击启动/暂停专注'}">
                  <svg class="altar-dragon-ring-svg" viewBox="0 0 100 100">
                    <defs>
                      <linearGradient id="prevDragonRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stop-color="#ffe082"/>
                        <stop offset="45%" stop-color="#ff9100"/>
                        <stop offset="100%" stop-color="#ea580c"/>
                      </linearGradient>
                    </defs>
                    <circle class="altar-dragon-ring-bg" cx="50" cy="50" r="44"/>
                    <circle class="altar-dragon-ring-val" cx="50" cy="50" r="44" transform="rotate(-90 50 50)" style="stroke-dashoffset:${(276.46 * (1 - Math.max(0, Math.min(1, currentTimerVal / (st.timer.duration || 1500))))).toFixed(2)}px"/>
                  </svg>
                  ${focusThemeKey === 'saiyan' ? `<span class="saiyan-hero-icon ${getSaiyanUnlockedStage(st.focusModeStats) ? '' : 'is-locked'}" style="background-position:${saiyanSpritePosition(getSelectedSaiyanStage(st.focusModeStats, st.selectedSaiyanForm))}" aria-label="${getSelectedSaiyanStage(st.focusModeStats, st.selectedSaiyanForm) ? SAIYAN_FORM_MARKS[getSelectedSaiyanStage(st.focusModeStats, st.selectedSaiyanForm) - 1].name : '尚未解锁赛亚人形态'}"></span>` : (getTodayDragonBalls(st.focusModeStats) >= 7 && st.activeDragonView === 'shenron' ? `
                    <div class="shenron-avatar-orb">
                      <div class="shenron-dragon-emblem">🐉</div>
                    </div>
                  ` : `
                    <svg class="dragon-svg-hero" viewBox="0 0 68 68">
                      <defs>
                        <radialGradient id="alGradPrevLive" cx="35%" cy="30%" r="70%">
                          <stop offset="0%" stop-color="#fffbeb"/>
                          <stop offset="25%" stop-color="#fbbf24"/>
                          <stop offset="65%" stop-color="#f59e0b"/>
                          <stop offset="100%" stop-color="#78350f"/>
                        </radialGradient>
                        <radialGradient id="alRimPrevLive" cx="50%" cy="50%" r="50%">
                          <stop offset="85%" stop-color="transparent"/>
                          <stop offset="96%" stop-color="#fff" stop-opacity="0.35"/>
                          <stop offset="100%" stop-color="#451a03" stop-opacity="0.9"/>
                        </radialGradient>
                        <linearGradient id="alGlossPrevLive" x1="0%" y1="0%" x2="60%" y2="80%">
                          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.92"/>
                          <stop offset="35%" stop-color="#ffffff" stop-opacity="0.38"/>
                          <stop offset="85%" stop-color="#ffffff" stop-opacity="0"/>
                        </linearGradient>
                      </defs>
                      <circle cx="34" cy="34" r="30" fill="url(#alGradPrevLive)"/>
                      <circle cx="34" cy="34" r="28.8" fill="url(#alRimPrevLive)"/>
                      ${getTodayDragonBalls(st.focusModeStats) > 0 ? renderDragonStars(getTodayDragonBalls(st.focusModeStats), 34, 34) : renderDragonStars(4, 34, 34)}
                      <ellipse cx="24" cy="20" rx="8" ry="4" transform="rotate(-36 24 20)" fill="url(#alGlossPrevLive)"/>
                      <circle cx="18" cy="25" r="1.5" fill="#ffffff" fill-opacity="0.9"/>
                    </svg>
                  `)}
                </div>
                <div class="focus-preview-info">
                  <div class="focus-preview-clock">${Math.floor(st.timer.duration/60)}:00</div>
                  <div class="focus-preview-desc">
                    ${focusThemeKey === 'saiyan' ? `已累计 ${getSaiyanFocusTotal(st.focusModeStats)} 轮，已解放 ${getSaiyanUnlockedStage(st.focusModeStats)}/8 种形态；点击已解放形态切换。` : `今日已完成 ${getTodayFocusModeCount(st.focusModeStats, 'dragonball')} 轮，七颗龙珠点亮后可唤醒神龙。`}
                  </div>
                  <div class="focus-preview-collection-row">
                    <div class="focus-preview-slots ${focusThemeKey === 'saiyan' ? 'dragon-form-progression saiyan-settings-progression' : 'dragon-balls-horizontal-row'}" ${focusThemeKey === 'saiyan' ? '' : 'style="display:inline-flex;align-items:center;justify-content:flex-start;gap:8px;padding:6px 12px;width:fit-content;max-width:100%;box-sizing:border-box;"'}>
                      ${focusThemeKey === 'saiyan' ? SAIYAN_FORM_MARKS.map((_, index) => renderMiniSaiyanForm(index, getSaiyanUnlockedStage(st.focusModeStats) >= index + 1)).join('') : [1,2,3,4,5,6,7].map(n => renderMiniDragonBall(n, getTodayDragonBalls(st.focusModeStats) >= n, st.activeDragonView === n)).join('') + renderMiniShenronBall(getTodayDragonBalls(st.focusModeStats) >= 7, !!st.dragonSummoned, st.activeDragonView === 'shenron')}
                    </div>
                    <div class="pref-focus-actions">
                      <button type="button" class="settings-focus-complete-btn" data-quick-focus title="手动计入一次专注">专注达成</button>
                      <button type="button" class="settings-focus-reset-btn" data-reset-focus-mode title="只归零当前模式的形态进度，心流足迹和累计专注保留">↺ 归零</button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- 单次专注时长 -->
            <div class="pref-duration-row">
              <span class="pref-duration-label">单次专注时长</span>
              <div class="pref-duration-pills">
                <button type="button" class="pref-dur-btn ${st.timer.duration===15*60?'active':''}" data-timer-preset="15">15 分钟 · 快速聚焦</button>
                <button type="button" class="pref-dur-btn ${st.timer.duration===25*60?'active':''}" data-timer-preset="25">25 分钟 · 经典番茄</button>
                <button type="button" class="pref-dur-btn ${st.timer.duration===45*60?'active':''}" data-timer-preset="45">45 分钟 · 深度心流</button>
                <button type="button" class="pref-dur-btn ${st.timer.duration===60*60?'active':''}" data-timer-preset="60">60 分钟 · 大块创作</button>
              </div>
            </div>
          </div>
        </div>
        ` : ''}

        ${(prefTab === 'all' || prefTab === 'data') ? (() => {
          const csEnabled = Boolean(hostPlugin?.workbenchSettings?.cloudSyncEnabled);
          const csApiKey = Boolean(hostPlugin?.workbenchSettings?.cloudSyncIncludeApiKey);
          const csStatus = hostPlugin?.cloudSync?.getStatus?.() || {
            phase: 'idle',
            rev: hostPlugin?.workbenchSettings?.cloudSyncRev || 0,
            lastSyncAt: hostPlugin?.workbenchSettings?.cloudSyncLastAt || 0,
            message: csEnabled ? '等待同步' : '未开启',
          };
          const fmtTs = (ts: number) => {
            if (!ts) return '尚未同步';
            try {
              const d = new Date(ts);
              const p = (n: number) => String(n).padStart(2, '0');
              return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
            } catch (_) { return '未知'; }
          };
          const tagVariant = !csEnabled
            ? 'neutral'
            : csStatus.phase === 'error'
              ? 'danger'
              : csStatus.phase === 'syncing' || csStatus.phase === 'offline'
                ? 'warning'
                : 'success';
          const tagLabel = !csEnabled
            ? '未开启'
            : csStatus.phase === 'syncing'
              ? '同步中...'
              : '已开启';
          const lastText = fmtTs(csStatus.lastSyncAt || hostPlugin?.workbenchSettings?.cloudSyncLastAt || 0);
          const assetExtra = csStatus.assetSummary ? ` · ${csStatus.assetSummary}` : '';
          return `
        <!-- 凭授权码一键云同步（数据与备份页首位） -->
        <div class="settings-group-card pref-section-card pref-cloud-sync-card">
          <div class="settings-group-title pref-section-head">
            <div class="pref-section-head-text">
              <h3>☁️ 凭授权码一键云同步（跨平台推荐）</h3>
              <p>只需输入同一个授权码，就能在电脑、手机和平板之间自动加密同步工作台与书房数据，不用再额外付费买官方同步，也不用折腾第三方同步工具。如果您已经在使用 Obsidian 官方同步或 iCloud 同步整个笔记库，保持关闭即可，两边互不影响。</p>
            </div>
            ${glowTag({ variant: tagVariant as any, size: 'sm', label: tagLabel })}
          </div>
          <div style="margin:0 0 12px 0;padding:10px 13px;border-radius:10px;background:#FFF9F2;border:1px solid #F2C9A0;color:#9A3412;font-size:12.5px;line-height:1.55;">
            <strong style="color:#C2410C;">⚠️ 安全提醒：</strong>同一授权码会自动同步您的工作台与智慧书房数据；若开启下方「同步 AI API Key」，您的 AI 密钥也会一并同步（<strong>直接关联个人账户余额与费用</strong>）。<strong>切记请勿将授权码交给不熟悉的人、外借或与他人拼单共享</strong>，以免隐私泄露或造成财产损失；在公共电脑使用后，请及时关闭云同步并解绑设备。
          </div>
          <div class="pref-visual-grid" style="margin-bottom:12px;">
            <div class="pref-visual-item">
              <div class="pref-visual-meta">
                <div>
                  <b>开启一键云同步</b>
                  <small>自动加密同步工作台与智慧书房全部数据，断网不影响离线使用</small>
                </div>
              </div>
              <button type="button" class="pref-switch ${csEnabled ? 'is-on' : ''}" role="switch" aria-checked="${csEnabled}" data-cloud-sync-toggle="1" aria-label="开启或关闭一键云同步">
                <span class="pref-switch-thumb"></span>
              </button>
            </div>
            <div class="pref-visual-item">
              <div class="pref-visual-meta">
                <div>
                  <b>同时同步 AI API Key（默认关闭）</b>
                  <small>开启后手机/平板免重填；涉及个人 AI 账户余额，请仅在私人设备开启</small>
                </div>
              </div>
              <button type="button" class="pref-switch ${csApiKey ? 'is-on' : ''}" role="switch" aria-checked="${csApiKey}" data-cloud-sync-apikey-toggle="1" aria-label="切换是否同步 AI API Key">
                <span class="pref-switch-thumb"></span>
              </button>
            </div>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;padding-top:10px;border-top:1px solid rgba(180,155,120,0.22);">
            <div style="font-size:12px;color:#6b7280;">
              当前状态：${esc(csStatus.message || (csEnabled ? '已就绪' : '未开启'))} ｜ 上次同步：${esc(lastText)}${esc(assetExtra)}
            </div>
            <div class="pref-backup-actions" style="margin:0;flex-wrap:wrap;">
              ${csEnabled ? glowButton({
                variant: 'primary',
                size: 'sm',
                label: '立即同步',
                dataAttrs: { 'cloud-sync-now': '1' }
              }) : ''}
            </div>
          </div>
        </div>
        `;
        })() : ''}

        ${(prefTab === 'all' || prefTab === 'data') ? `
        <!-- 数据概览与一键清理中心 (工整 2×2 对称网格 + 独立底部重置横条) -->
        <div class="settings-group-card pref-section-card ${st.settingsPrefDataCollapsed ? 'is-collapsed' : ''}">
          <div class="settings-group-title pref-section-head">
            <div class="pref-section-head-text">
              <h3>🧹 数据概览与清理中心</h3>
              <p>集中查看待办清单、灵感手稿与计划数据概况，支持分模块清理或还原初始样例。</p>
            </div>
            <button type="button" class="settings-collapse-toggle-btn pref-collapse-btn" data-toggle-pref-card="data" title="${st.settingsPrefDataCollapsed ? '点击展开数据概览面板' : '点击收起数据概览面板'}">
              <span>${st.settingsPrefDataCollapsed ? '展开 ▾' : '收起 ▴'}</span>
            </button>
          </div>

          ${!st.settingsPrefDataCollapsed ? `
          <div class="data-clean-grid pref-data-grid-2col">
            <!-- 1. 待办清单清理卡片 -->
            <div class="data-clean-card">
              <div class="data-clean-head">
                <div class="data-clean-title">
                  <span>☑</span>
                  <b>待办清单事项</b>
                </div>
                ${glowTag({ variant: 'info', size: 'sm', extraClass: 'data-clean-count-badge', label: `${totalTasksCount} 项` })}
              </div>
              <div class="data-clean-body">
                ${tasksSummaryDesc}
              </div>
              <div class="data-clean-actions">
                <button type="button" class="gradient-glow-btn" data-variant="danger" data-size="sm" data-particle="off" data-clean-data="all-tasks" title="清空全部待办，内容会移入回收站可恢复">清空待办清单</button>
              </div>
            </div>

            <!-- 2. 随手记录与手稿清理卡片 -->
            <div class="data-clean-card">
              <div class="data-clean-head">
                <div class="data-clean-title">
                  <span>✍️</span>
                  <b>随手记录 · 灵感创作</b>
                </div>
                ${glowTag({ variant: 'coral', size: 'sm', extraClass: 'data-clean-count-badge', label: `${totalNotesCount} 篇` })}
              </div>
              <div class="data-clean-body">
                ${notesSummaryDesc}
              </div>
              <div class="data-clean-actions">
                <button type="button" class="gradient-glow-btn" data-variant="danger" data-size="sm" data-particle="off" data-clean-data="all-notes" title="清空全部随手记录，内容会移入回收站可恢复">清空随手记录</button>
              </div>
            </div>

            <!-- 3. 计划管理体系清理卡片 (年/月/周/日) -->
            <div class="data-clean-card">
              <div class="data-clean-head">
                <div class="data-clean-title">
                  <span>📅</span>
                  <b>计划管理体系</b>
                </div>
                ${glowTag({ variant: 'warm', size: 'sm', extraClass: 'data-clean-count-badge', label: `年${yearPlansList.length} · 月${monthPlansList.length} · 周日${weekPlansList.length}` })}
              </div>
              <div class="data-clean-body">
                ${plansSummaryDesc}
              </div>
              <div class="data-clean-actions">
                <button type="button" class="gradient-glow-btn" data-variant="danger" data-size="sm" data-particle="off" data-clean-data="all-plans" title="清空全部年、月、周、日计划与目标，内容会移入回收站可恢复">清空计划体系</button>
              </div>
            </div>

            <!-- 4. 心流足迹与历史专注清理卡片 -->
            <div class="data-clean-card">
              <div class="data-clean-head">
                <div class="data-clean-title">
                  <span>⏱</span>
                  <b>心流足迹 · 专注历程</b>
                </div>
                ${glowTag({ variant: 'gold', size: 'sm', extraClass: 'data-clean-count-badge', label: `${totalFocusCount} 轮 · ${focusActiveDaysCount} 天` })}
              </div>
              <div class="data-clean-body">
                ${focusSummaryDesc}
              </div>
              <div class="data-clean-actions">
                ${latestFlowTrash ? `
                  <button type="button" class="gradient-glow-btn" data-variant="secondary" data-size="sm" data-particle="off" data-restore-flow-stats="${esc(latestFlowTrash.id)}" title="从最近备份恢复心流足迹">↺ 恢复档案</button>
                ` : ''}
                <button type="button" class="gradient-glow-btn" data-variant="danger" data-size="sm" data-particle="off" data-clean-data="all-focus" title="一键重置心流足迹并自动归档至回收站">重置心流足迹</button>
              </div>
            </div>

            ${ATTENDANCE_ENABLED ? `
            <!-- 5. 出勤统计清理卡片（仅个人版） -->
            <div class="data-clean-card">
              <div class="data-clean-head">
                <div class="data-clean-title">
                  <span>📊</span>
                  <b>出勤统计</b>
                </div>
                ${glowTag({ variant: 'success', size: 'sm', extraClass: 'data-clean-count-badge', label: `${totalAttSheetsCount} 表 · ${totalAttRowsCount} 人` })}
              </div>
              <div class="data-clean-body">
                ${attendanceSummaryDesc}
              </div>
              <div class="data-clean-actions">
                ${latestAttendanceTrash ? `
                  <button type="button" class="gradient-glow-btn" data-variant="secondary" data-size="sm" data-particle="off" data-restore-attendance-book="${esc(latestAttendanceTrash.id)}" title="从最近备份恢复出勤统计">↺ 恢复档案</button>
                ` : ''}
                <button type="button" class="gradient-glow-btn" data-variant="danger" data-size="sm" data-particle="off" data-clean-data="all-attendance" title="清空全部出勤工作表并自动归档至回收站">清空出勤统计</button>
              </div>
            </div>

            <!-- 6. 财务管理清理卡片（仅个人版） -->
            <div class="data-clean-card">
              <div class="data-clean-head">
                <div class="data-clean-title">
                  <span>💳</span>
                  <b>财务管理</b>
                </div>
                ${glowTag({ variant: 'gold', size: 'sm', extraClass: 'data-clean-count-badge', label: `${totalFinanceCount} 笔` })}
              </div>
              <div class="data-clean-body">
                ${financeSummaryDesc}
              </div>
              <div class="data-clean-actions">
                <button type="button" class="gradient-glow-btn" data-variant="danger" data-size="sm" data-particle="off" data-clean-data="all-finance" title="清空全部财务流水，内容会移入回收站可恢复">清空财务记录</button>
              </div>
            </div>
            ` : ''}
          </div>

          <!-- 5. 独立底部还原横条（消除原先右下角大块留白） -->
          <div class="pref-factory-reset-bar">
            <div class="pref-factory-reset-text">
              <b>增加演示数据</b>
              <span>只增加官方演示样例供参考，不会删除或覆盖你已有的任何数据；已存在的同类内容会自动跳过。</span>
            </div>
            <button type="button" class="gradient-glow-btn" data-variant="secondary" data-size="sm" data-particle="off" data-clean-data="factory-reset" title="增加官方演示样例，不删除任何现有数据">
              ＋ 增加演示数据
            </button>
          </div>
          ` : ''}
        </div>
        ` : ''}

        ${(prefTab === 'all' || prefTab === 'data') ? `
        <!-- 数据备份、换机迁移与授权概览 -->
        <div class="settings-group-card pref-section-card pref-backup-card">
          <div class="settings-group-title pref-section-head">
            <div class="pref-section-head-text">
              <h3>数据备份与换机迁移</h3>
              <p>所有数据均本地保存在当前 Obsidian 仓库中。换机或重装前可一键导出完整 JSON 备份，在新电脑一键导入即可无痛恢复。</p>
            </div>
            ${glowTag({ variant: 'success', size: 'sm', label: hostPlugin?.pluginData?.syncDataFolder ? `同步目录：${hostPlugin.pluginData.syncDataFolder}` : '同步目录：SunMoonData' })}
          </div>
          <div class="pref-backup-actions">
            ${glowButton({ variant: 'primary', size: 'sm', label: '导出完整 JSON 备份', dataAttrs: { 'pref-export-backup': '1' } })}
            <label class="gradient-glow-btn pref-import-backup-label" data-variant="secondary" data-size="sm" data-particle="off" style="cursor:pointer;">
              <span class="glow-btn-label">导入 JSON 备份</span>
              <input type="file" id="jsonImport" accept=".json,application/json" style="display:none;" />
            </label>
            ${glowButton({ variant: 'ghost', size: 'sm', particle: 'off', label: '查看商业授权', dataAttrs: { 'pref-open-obsidian-license': '1' } })}
          </div>
        </div>
        ` : ''}

        <!-- 版本与更新提醒（左对齐清爽横卡） -->
        <div class="settings-group-card pref-section-card pref-update-card">
          <div class="pref-update-row">
            <div class="pref-section-head-text">
              <h3>✦ 版本与更新提醒</h3>
              <p>当前版本 v${typeof __PLUGIN_VERSION__ !== 'undefined' ? __PLUGIN_VERSION__ : '1.1.1'} · 使用期间发现新版将在右上角持续显示「新版本」提醒胶囊（不打断操作）；重新打开软件时弹出升级提示，跨多版本也可一键直升最新版。</p>
            </div>
            <div class="pref-update-actions">
              <button type="button" class="gradient-glow-btn" data-variant="primary" data-size="sm" data-particle="off" data-check-update="1">检查最新版本</button>
            </div>
          </div>
        </div>
      </section>
    `;
  } else {
    // Restored Fig 1: 工作台首页 (Workbench Home) 4 大区域完美复原
    // 左列: 上方【待办事项】 + 下方【心流足迹·创作与专注热点图】
    // 右列: 上方【随手记录】 + 下方【七星龙珠·专注神龛】

    const todayStr = day(0);
    const homeTaskFilter = st.homeTaskFilter || 'all';
    const memoTagFilter = st.memoTagFilter || 'all';

    const allActiveTasks = (st.tasks || []).filter((t: any) => !t.done && !t.hidden);
    const alignTopCards = st.homeTaskListCollapsed === st.memosCollapsed;
    const hasLongHomeContent = !alignTopCards;

    const isRun = st.timer.running;
    const currentTimerVal = currentTimer();
    const timerLabel = fmtTimer(currentTimerVal);
    const todayFocusCount = getTodayFocusCount(st.focusStats);
    const themeKey = getFocusThemeKey(st.focusTheme);
    const themeConf = getFocusThemeConfig(st.focusTheme);
    const focusGoal = getFocusGoal(st.focusTheme);
    const isDragonTheme = themeKey === 'dragonball';
    const collectedBalls = getTodayDragonBalls(st.focusModeStats);
    const collectedGoal = isDragonTheme ? collectedBalls : Math.min(focusGoal, todayFocusCount);
    const currentSavedStar = st.dragonStars || storedDragonStars() || 4;
    const displayShenron = isDragonTheme && collectedBalls >= 7 && (currentSavedStar === 'shenron' || st.activeDragonView === 'shenron');
    const displayStars = displayShenron ? 0 : (collectedBalls === 0 ? 0 : (typeof currentSavedStar === 'number' && currentSavedStar >= 1 && currentSavedStar <= collectedBalls ? currentSavedStar : collectedBalls));
    const isShenronSummoned = isDragonTheme && !!st.dragonSummoned;

    bodyContent = `
      <main class="workbench-layout ${hasLongHomeContent ? 'has-long-home-content' : ''}">
        <!-- LEFT COLUMN (中央核心主列): 上方【待办事项】 + 下方【心流足迹·热点图】 -->
        <div class="workbench-center-col">
          <!-- 卡片 1: 待办事项 -->
          <section class="glow-card desk-slab workbench-todo-slab ${st.homeTaskListCollapsed ? 'is-list-collapsed' : ''}" data-variant="page">
            <div class="slab-ribbon">
              <div class="slab-tabs">
                <span class="slab-tab home-task-all-btn current">
                  <span class="slab-tab-dot"></span>
                  <span class="slab-tab-title">待办事项 (${allActiveTasks.length})</span>
                  <span class="slab-tab-subtitle">把要做的事，逐件接住</span>
                </span>
              </div>
              <div class="slab-actions">
                ${glowButton({ variant: 'secondary', size: 'sm', extraClass: 'slab-link-btn', label: '任务清单', dataAttrs: { panel: 'tasks' }, ariaLabel: '查看所有任务清单' })}
              </div>
            </div>

            <div class="workbench-todo-body">
              <!-- 新建任务输入框 -->
              <form class="workbench-add-task-form" data-form="task">
                <span class="add-task-icon">＋</span>
                <input type="text" name="title" class="workbench-task-input" placeholder="写下待办事项，可附日期或时间…" maxlength="180" value="${esc(st.taskDraft || '')}" required>
                ${glowButton({ variant: 'primary', size: 'sm', type: 'submit', extraClass: 'workbench-task-add-btn', label: '添加' })}
              </form>

              <!-- 分类筛选胶囊滑轨 (Svelte 4 组件挂载宿主) -->
              <div id="todo-filter-bar-host"></div>

              <!-- 待办任务清单 (Svelte 4 组件挂载宿主) -->
              ${st.homeTaskListCollapsed ? '<button type="button" class="gradient-glow-btn workbench-list-collapsed-hint" data-variant="secondary" data-size="md" data-particle="off" data-toggle-home-task-list title="展开待办事项">展开待办列表</button>' : '<div id="home-task-list-host"></div>'}
            </div>
          </section>

          ${st.hiddenModules?.library ? '' : `<!-- 卡片 2: 智慧书房 · 强化书架 -->
          ${renderHomeStudyCard({ snapshot: homeStudySnapshot, activeTab: homeStudyTab, glowTag })}`}

          <!-- 卡片 3: 心流足迹与创作专注热点图 -->
          <section class="workbench-heatmap-slab">
            ${renderFlowHeatmap()}
          </section>
        </div>

        <!-- RIGHT: 随手记录 (上方) + 每日一句 + 专注神龛 (下方) -->
        <aside class="side-stack">
          <!-- 卡片 4: 随手记录 (置于右上角) -->
          <section class="glow-card missions-slab workbench-capture-slab ${st.memosCollapsed ? 'is-list-collapsed' : ''}" data-variant="page">
            <div class="missions-head">
              <div class="capture-title-wrap">
                <span class="missions-title"><span class="slab-tab-dot" aria-hidden="true"></span><span>${document.body.classList.contains('sb-phone-mode') ? '灵感创作' : '随手记录'} (${(st.notes || []).filter((n: any) => !n.hidden).length})</span></span>
                <span class="missions-badge">灵感与片段，随手接住</span>
              </div>
              <div class="slab-actions">
                ${glowButton({ variant: 'secondary', size: 'sm', extraClass: 'slab-link-btn', label: '创作空间', dataAttrs: { 'open-capture-studio': '' }, ariaLabel: '进入创作空间' })}
              </div>
            </div>

            <div class="workbench-capture-body">
              <form data-form="capture" class="quick-capture-form">
                <div class="workbench-capture-input-shell">
                  <span class="add-task-icon">＋</span>
                  <textarea name="content" class="workbench-quick-textarea capture-input" placeholder="写下此刻灵感或创作片段…">${esc(st.draft || '')}</textarea>
                  ${glowButton({ variant: 'primary', size: 'sm', type: 'submit', extraClass: 'quick-save-btn', label: '添加' })}
                </div>
                <div class="quick-capture-bottom-row">
                  <div id="memo-filter-bar-host" style="display:contents;"></div>
                  <button type="button" class="gradient-glow-btn home-memo-list-toggle" data-variant="secondary" data-size="sm" data-particle="off" data-toggle-memos="1" aria-controls="home-workbench-memo-section" aria-expanded="${!st.memosCollapsed}" title="${st.memosCollapsed ? '展开随手记录' : '收起随手记录'}" aria-label="${st.memosCollapsed ? '展开随手记录' : '收起随手记录'}">${workbenchCollapseIcon(!!st.memosCollapsed)}</button>
                </div>
              </form>

              <div id="home-workbench-memo-section" class="recent-memos-section ${st.memosCollapsed ? 'is-collapsed' : ''}">
                ${st.memosCollapsed ? '<button type="button" class="gradient-glow-btn workbench-list-collapsed-hint" data-variant="secondary" data-size="md" data-particle="off" data-toggle-memos="1" title="展开随手记录">展开随手记录</button>' : '<div id="home-memo-list-host"></div>'}
              </div>
            </div>
          </section>

          <!-- 卡片 4.5: 每日一句 (置于专注神龛上方，三端文字完整显示自适应高度) -->
          ${renderDailyQuoteWithStudy()}

          <!-- 卡片 5: 专注神龛 (根据偏好设置自适应番茄/猫爪/青莲/龙珠) -->
          <section class="glow-card altar-slab altar-radar-slab ${isDragonTheme ? 'is-dragon-theme' : 'is-saiyan-theme'} ${st.altarCollapsed ? 'is-collapsed' : ''}" data-variant="page">
            ${['top-left','top-right','bottom-left','bottom-right'].map(corner => `<button type="button" class="altar-corner-toggle is-${corner}" data-toggle-altar-collapse title="${st.altarCollapsed ? '展开专注面板' : '折叠专注面板'}" aria-label="${st.altarCollapsed ? '展开专注面板' : '折叠专注面板'}"></button>`).join('')}
            <!-- Both focus themes share the same radar background. -->
            <div class="altar-dragonball-bg" aria-hidden="true">
              <svg class="altar-db-radar-svg" viewBox="0 0 380 320" preserveAspectRatio="xMidYMid meet">
                <defs>
                  <radialGradient id="radarGridGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stop-color="#f59e0b" stop-opacity="0.16"/>
                    <stop offset="60%" stop-color="#f59e0b" stop-opacity="0.05"/>
                    <stop offset="100%" stop-color="#f59e0b" stop-opacity="0"/>
                  </radialGradient>
                </defs>
                <circle cx="190" cy="160" r="140" fill="url(#radarGridGlow)" stroke="#f59e0b" stroke-width="1.2" stroke-dasharray="4,4" opacity="0.32"/>
                <circle cx="190" cy="160" r="105" fill="none" stroke="#f59e0b" stroke-width="1.2" opacity="0.38"/>
                <circle cx="190" cy="160" r="70" fill="none" stroke="#f59e0b" stroke-width="1" stroke-dasharray="2,3" opacity="0.35"/>
                <circle cx="190" cy="160" r="35" fill="none" stroke="#f59e0b" stroke-width="1" opacity="0.3"/>
                <line x1="190" y1="20" x2="190" y2="300" stroke="#f59e0b" stroke-width="1" opacity="0.3"/>
                <line x1="50" y1="160" x2="330" y2="160" stroke="#f59e0b" stroke-width="1" opacity="0.3"/>
                <line x1="91" y1="61" x2="289" y2="259" stroke="#f59e0b" stroke-width="0.7" stroke-dasharray="3,3" opacity="0.25"/>
                <line x1="91" y1="259" x2="289" y2="61" stroke="#f59e0b" stroke-width="0.7" stroke-dasharray="3,3" opacity="0.25"/>
                <path d="M35 70 Q 50 55 70 60 Q 90 45 110 65 Q 125 55 140 70 Q 125 85 105 80 Q 85 95 65 80 Z" fill="#fed7aa" opacity="0.22"/>
                <path d="M245 235 Q 260 220 280 225 Q 300 210 320 230 Q 335 220 350 235 Q 335 250 315 245 Q 295 260 275 245 Z" fill="#fed7aa" opacity="0.22"/>
                <path d="M350 35 Q 310 55 270 40 Q 230 25 200 60 Q 170 95 210 125 Q 240 145 220 175 Q 190 215 150 205 Q 110 195 80 225 Q 60 245 30 255" fill="none" stroke="#ea580c" stroke-width="2.6" stroke-linecap="round" opacity="0.18"/>
                <circle cx="350" cy="35" r="5" fill="#ea580c" opacity="0.25"/>
              </svg>
            </div>

            <div class="altar-header">
              <span class="altar-title">${themeConf.name}</span>
              <span class="glow-tag altar-badge ${isRun ? 'active' : ''}" data-variant="warm" data-size="sm">${isDragonTheme ? (isRun ? '全集中 · ドラゴンボール' : getDragonBadge(st.focusModeStats, st.activeDragonView)) : (isRun ? '全集中 · サイヤ人' : getSaiyanBadge(st.focusModeStats))}</span>
            </div>

            <div class="altar-interactive-stage">
              <div class="dragon-orb-mount ${isRun ? 'is-focusing' : ''} ${displayShenron ? 'is-shenron' : ''}" data-dragon-toggle="1" title="${displayShenron ? '✨ 神龙形态 · 单击启动/暂停专注' : '单击启动/暂停专注'}">
                <svg class="altar-dragon-ring-svg" viewBox="0 0 100 100">
                  <defs>
                    <linearGradient id="altarDragonRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stop-color="#ffe082"/>
                      <stop offset="45%" stop-color="#ff9100"/>
                      <stop offset="100%" stop-color="#ea580c"/>
                    </linearGradient>
                  </defs>
                  <circle class="altar-dragon-ring-bg" cx="50" cy="50" r="44"/>
                  <circle class="altar-dragon-ring-val" cx="50" cy="50" r="44" transform="rotate(-90 50 50)" style="stroke-dashoffset:${(276.46 * (1 - Math.max(0, Math.min(1, currentTimerVal / (st.timer.duration || 1500))))).toFixed(2)}px"/>
                </svg>
                ${!isDragonTheme ? `<span class="saiyan-hero-icon ${getSaiyanUnlockedStage(st.focusModeStats) ? '' : 'is-locked'}" style="background-position:${saiyanSpritePosition(getSelectedSaiyanStage(st.focusModeStats, st.selectedSaiyanForm))}" aria-label="${getSelectedSaiyanStage(st.focusModeStats, st.selectedSaiyanForm) ? SAIYAN_FORM_MARKS[getSelectedSaiyanStage(st.focusModeStats, st.selectedSaiyanForm) - 1].name : '尚未解锁赛亚人形态'}"></span>` : st.customFocusImg ? `
                  <img src="${esc(resolveFocusImageSrc(st.customFocusImg))}" alt="Hero" class="altar-custom-hero-img" onerror="this.classList.add('is-broken');">
                ` : (displayShenron ? `
                  <div class="shenron-avatar-orb">
                    <div class="shenron-dragon-emblem">🐉</div>
                  </div>
                ` : `
                  <svg class="dragon-svg-hero" viewBox="0 0 68 68">
                    <defs>
                      <radialGradient id="alGradLive" cx="35%" cy="30%" r="70%">
                        <stop offset="0%" stop-color="#fffbeb"/>
                        <stop offset="25%" stop-color="#fbbf24"/>
                        <stop offset="65%" stop-color="#f59e0b"/>
                        <stop offset="90%" stop-color="#b45309"/>
                        <stop offset="100%" stop-color="#78350f"/>
                      </radialGradient>
                      <radialGradient id="alRimLive" cx="50%" cy="50%" r="50%">
                        <stop offset="85%" stop-color="transparent"/>
                        <stop offset="96%" stop-color="#fff" stop-opacity="0.35"/>
                        <stop offset="100%" stop-color="#451a03" stop-opacity="0.9"/>
                      </radialGradient>
                      <linearGradient id="alGlossLive" x1="0%" y1="0%" x2="60%" y2="80%">
                        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.92"/>
                        <stop offset="35%" stop-color="#ffffff" stop-opacity="0.38"/>
                        <stop offset="85%" stop-color="#ffffff" stop-opacity="0"/>
                      </linearGradient>
                    </defs>
                    <circle cx="34" cy="34" r="30" fill="url(#alGradLive)"/>
                    <circle cx="34" cy="34" r="28.8" fill="url(#alRimLive)"/>
                    ${displayStars > 0 ? renderDragonStars(displayStars, 34, 34) : ''}
                    <ellipse cx="24" cy="20" rx="8" ry="4" transform="rotate(-36 24 20)" fill="url(#alGlossLive)"/>
                    <circle cx="18" cy="25" r="1.5" fill="#ffffff" fill-opacity="0.9"/>
                  </svg>
                `)}
              </div>

              <div class="altar-clock-block">
                <div class="altar-clock-top-row">
                  <div class="altar-clock-digits altar-radar-digits" data-timer>${timerLabel}</div>
                </div>
                <div class="altar-clock-actions">
                  <div class="altar-ignite-wrap">
                    <button class="gradient-glow-btn altar-btn-ignite ${isRun ? 'is-running' : ''}" data-variant="primary" data-size="md" data-particle="on" data-timer-toggle>
                      <span class="altar-ctl-ico">${isRun ? '<svg viewBox="0 0 16 16" width="13" height="13" fill="currentColor" aria-hidden="true"><rect x="3" y="2.5" width="3.5" height="11" rx="1"/><rect x="9.5" y="2.5" width="3.5" height="11" rx="1"/></svg>' : '<svg viewBox="0 0 16 16" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M4.2 2.8a.9.9 0 0 1 1.35-.78l8.1 5.2a.9.9 0 0 1 0 1.56l-8.1 5.2A.9.9 0 0 1 4.2 13.2V2.8z"/></svg>'}</span>
                      <span class="altar-ignite-label">${isRun ? '暂停' : (currentTimerVal === st.timer.duration ? '开始专注' : '继续专注')}</span>
                    </button>
                    ${glowButton({ variant: 'secondary', size: 'sm', extraClass: 'altar-sub-action-btn altar-reset-timer-btn', icon: '<span class="sub-btn-icon"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg></span>', label: '重置', dataAttrs: { 'timer-reset': '' }, ariaLabel: '重置当前专注倒计时' })}
                  </div>
                </div>
              </div>
            </div>

            <!-- Horizontal Collection Row (七星龙珠与神龙唤醒珠) -->
            ${isDragonTheme ? `<div class="altar-collect-card">
              <div class="dragon-balls-horizontal-row">
                ${[1, 2, 3, 4, 5, 6, 7].map(num => renderMiniDragonBall(num, collectedBalls >= num, !displayShenron && displayStars === num)).join('')}
                ${renderMiniShenronBall(collectedBalls >= 7, isShenronSummoned, displayShenron)}
              </div>
            </div>` : `<div class="altar-collect-card dragon-form-card">
              <div class="dragon-form-progression">
                ${SAIYAN_FORM_MARKS.map((_, index) => renderMiniSaiyanForm(index, getSaiyanUnlockedStage(st.focusModeStats) >= index + 1)).join('')}
              </div>
            </div>`}
          </section>

          ${ATTENDANCE_ENABLED && isProUnlocked() && !(st.hiddenSubModules && st.hiddenSubModules['wb:finance']) ? `
          <!-- 卡片 6: 财务管理简化版（点击四角折叠至金额输入框，点击标题进完整面板） -->
          <section class="glow-card home-finance-slab ${st.homeFinanceCollapsed ? 'is-collapsed' : ''}" data-variant="page" data-hover="none">
            ${['top-left','top-right','bottom-left','bottom-right'].map(corner => `<button type="button" class="altar-corner-toggle is-${corner}" data-toggle-home-finance-collapse title="${st.homeFinanceCollapsed ? '展开支出分类构成' : '折叠支出分类构成'}" aria-label="${st.homeFinanceCollapsed ? '展开支出分类构成' : '折叠支出分类构成'}"></button>`).join('')}
            ${renderFinancePage({ compact: true })}
          </section>` : ''}
        </aside>
      </main>
    `;
  }
  return bodyContent;
}

function renderPixelFloatingWidget(st: any): string {
  if (st.showFloatingDragon === false) return '';
  const isRun = st.timer.running;
  const currentTimerVal = currentTimer();
  const themeKey = getFocusThemeKey(st.focusTheme);
  const isDragonTheme = themeKey === 'dragonball';
  const collectedBalls = getTodayDragonBalls(st.focusModeStats);
  const currentSavedStar = st.dragonStars || storedDragonStars() || 4;
  const isShenronActive = currentSavedStar === 'shenron' || st.activeDragonView === 'shenron';
  const displayShenron = isDragonTheme && collectedBalls >= 7 && isShenronActive;
  const displayStars = displayShenron ? 0 : (collectedBalls === 0 ? 0 : (typeof currentSavedStar === 'number' && currentSavedStar >= 1 && currentSavedStar <= collectedBalls ? currentSavedStar : collectedBalls));
  const isCol = st.dragonCollapsed !== undefined ? !!st.dragonCollapsed : true;
  const isDockRight = (st.dragonPos?.x ?? 2) > 50;
  const isDockBottom = (st.dragonPos?.y ?? 40) > 50;
  const viewKey = `${isCol ? 'closed' : 'open'}:${themeKey}:${isDragonTheme ? (displayShenron ? 'shenron' : displayStars) : getSelectedSaiyanStage(st.focusModeStats, st.selectedSaiyanForm)}`;
  return renderPixelFloatingWidgetView({
    isRun,
    currentTimerVal,
    timerDuration: st.timer.duration || 1500,
    themeKey,
    isDragonTheme,
    displayShenron,
    displayStars,
    isCol,
    isDockRight,
    isDockBottom,
    viewKey,
    customFocusImgSrc: st.customFocusImg ? resolveFocusImageSrc(st.customFocusImg) : '',
    saiyanUnlocked: !!getSaiyanUnlockedStage(st.focusModeStats),
    saiyanSpritePos: saiyanSpritePosition(getSelectedSaiyanStage(st.focusModeStats, st.selectedSaiyanForm)),
    renderStars: renderDragonStars,
    esc,
  });
}

function effectiveNavPos(): 'top' | 'left' | 'right' {
  return (st.navPos === 'top' || st.navPos === 'right') ? st.navPos : 'left';
}
function pixel(){
  const now = new Date();
  const weekDays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const dateStr = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')} ${weekDays[now.getDay()]}`;

  const hour = now.getHours();
  const effectivePeriod = getEffectiveSkyPeriod(hour, st.skyPeriodOverride);
  const effectiveWeather = getEffectiveSkyWeather(st.skyWeatherOverride, st.realWeather);
  const skyData = buildPixelSky(effectivePeriod, effectiveWeather, st.realWeather);
  syncTopbarSkyChip(skyData);
  void refreshDeviceLocationAndWeather();

  const bodyContent = renderPixelBody(st);
  const floatingWidget = renderPixelFloatingWidget(st);

  const liveTimeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
  const currentSkyHeight = [140, 170, 210, 250].includes(st.skyBannerHeight) ? st.skyBannerHeight : 140;
  const skyHeight = currentSkyHeight;
  const navPos = effectiveNavPos();
  const isNavCollapsed = !!st.navCollapsed;

  const navItemsHtml = renderPixelNavItems();

  const nowForWatch = new Date();
  const curWatchMs = nowForWatch.getMilliseconds();
  const curWatchSec = nowForWatch.getSeconds() + curWatchMs / 1000;
  const curWatchMin = nowForWatch.getMinutes() + curWatchSec / 60;
  const curWatchHour = (nowForWatch.getHours() % 12) + curWatchMin / 60;
  const initSecDeg = (curWatchSec * 6).toFixed(1);
  const initMinDeg = (curWatchMin * 6).toFixed(1);
  const initHourDeg = (curWatchHour * 30).toFixed(1);

  const pocketWatchHudHtml = renderPixelPocketWatch(dateStr,liveTimeStr,initHourDeg,initMinDeg,initSecDeg);
  const miniWatchHudHtml = renderPixelMiniWatch(initHourDeg,initMinDeg,initSecDeg);

  const renderSideRail = (side: 'left' | 'right') => `
    <aside class="pixel-side-rail is-${side} ${isNavCollapsed ? 'is-collapsed' : ''}">
      <div class="glow-card pixel-rail-box" data-variant="page">
        <div class="pixel-rail-head">
          <div class="pixel-rail-brand-col">
            ${sunMoonLogoSvg('rail-workbench', 34)}
            <b class="pixel-rail-brand-title">SunMoonGlow</b>
          </div>
        </div>

        <!-- 工作区主导航菜单 -->
        <nav class="pixel-rail-menu">
          ${navItemsHtml}
        </nav>

        <!-- 七龙珠 · 孙悟空驾筋斗云守护区 (导航栏专属元素) -->
        ${(!isNavCollapsed && st.showSidebarGoku !== false) ? `
          <div class="glow-card nav-dragon-goku-slab" data-variant="section" draggable="false">
            <div class="nav-goku-aura-wrap" data-wukong-interact="1" draggable="false">
              <img class="nav-goku-img" src="${GOKU_NIMBUS_BASE64}" alt="七龙珠 · 孙悟空驾筋斗云" decoding="sync" draggable="false" />
            </div>
          </div>
        ` : ''}

        <!-- 七龙珠 · 时空悬挂怀表组件 (机械时钟与数字时间统一模块) -->
        ${st.showSidebarClock !== false ? (!isNavCollapsed ? pocketWatchHudHtml : miniWatchHudHtml) : ''}
      </div>
    </aside>
  `;

  // 晴空与澄澈天幕孙悟空筋斗云巡游参数计算 (非雨雪天气常驻向右滑翔巡游，随机起始空域且避开文字)
  const isSkySunny = effectiveWeather !== 'rain' && effectiveWeather !== 'snow';
  const gokuElapsedSec = (Date.now() - gokuSkyEpoch) / 1000;
  const gokuCycle = Math.floor(gokuElapsedSec / GOKU_FLIGHT_CYCLE);
  const gokuDelaySec = (gokuElapsedSec % GOKU_FLIGHT_CYCLE).toFixed(2);
  const gokuSkyTop = SAFE_GOKU_SKY_TOPS[Math.abs(gokuCycle) % SAFE_GOKU_SKY_TOPS.length];

  const isSkyHidden = st.showSkyBanner === false;
  const effectiveSkyHeight = isSkyHidden ? 0 : (document.body.classList.contains('sb-phone-mode') ? 64 : skyHeight);

  return `
    <div class="pixel-flow-wrap" data-nav-mode="${navPos}" data-nav-collapsed="${isNavCollapsed ? '1' : '0'}" data-sky-hidden="${isSkyHidden ? '1' : '0'}" style="--pixel-sky-height:${effectiveSkyHeight}px;">
      ${navPos === 'left' && !isNavCollapsed ? renderSideRail('left') : ''}
      <div class="pixel-inner-container">
        <!-- 1. Living Pixel Sky Horizon Viewport (Dynamic Real-Time Sky & Living Weather) -->
        <section class="pixel-sky-stage ${skyData.skyClass} ${isSkyHidden ? 'is-hidden' : ''}" style="background:${skyData.skyBg};--pixel-sky-height:${effectiveSkyHeight}px;height:${effectiveSkyHeight}px;${isSkyHidden ? 'display:none;' : ''}" data-period="${effectivePeriod}" data-weather="${effectiveWeather}">
          ${['top-left','top-right','bottom-left','bottom-right'].map(corner => `<button type="button" class="sky-banner-corner-toggle is-${corner}" data-toggle-sky-banner-collapse title="隐藏顶部天幕横幅（可在偏好设置中重新开启）" aria-label="隐藏顶部天幕横幅"></button>`).join('')}
          ${skyData.skySvg}
          ${skyData.weatherHtml}
          ${NIGHT_METEORS_HTML}
          
          <!-- 七龙珠 · 孙悟空驾筋斗云天幕巡游 (自左向右滑翔巡游，随机高度，安全避开文字) -->
          ${st.showSkyFlyingGoku !== false ? `
          <div class="sky-flying-goku-corridor ${gokuFliesFromRight(gokuCycle) ? 'is-reverse' : ''}" style="top:${gokuSkyTop}px;animation-delay:-${gokuDelaySec}s;" data-wukong-sky-corridor="1" data-flight-cycle="${gokuCycle}">
            <div class="sky-flying-goku-inner" data-wukong-sky-interact="1">
              <img class="sky-flying-goku-img" src="${GOKU_NIMBUS_BASE64}" alt="晴空筋斗云孙悟空" draggable="false" />
            </div>
          </div>
          ` : ''}

          <!-- Celestial body; the weather control lives in the top bar. -->
          <div class="sky-celestial-cluster">
            ${skyData.celestialHtml ? `
              <div class="sky-celestial-wrap">
                ${skyData.celestialHtml}
              </div>
            ` : ''}
          </div>

          <div class="sky-words">
            <div class="sky-kicker">${skyData.skyKicker}</div>
            <div class="sky-poem">${skyData.skyPoem}</div>
          </div>
        </section>

        <!-- 2. When navPos is 'top', Centered Navigation Bar Strip placed strictly UNDER the banner -->
        ${navPos === 'top' && !isNavCollapsed ? `
          <nav class="glow-card pixel-nav-center-row" data-variant="section" aria-label="工作台主导航">
            <div class="nav-strip-box">
              ${navItemsHtml}
            </div>
          </nav>
        ` : ''}

        <!-- 3. Main Two-Column Living Workbench -->
        <div class="pixel-body-slot" id="pixelBodySlot">
          ${bodyContent}
        </div>
      </div>
      ${navPos === 'right' && !isNavCollapsed ? renderSideRail('right') : ''}
      ${floatingWidget}
      ${renderSkyStationPopover(st, effectivePeriod, effectiveWeather, hour)}
    </div>
  `;
}

function getDragonBounds(w = 44, h = 44) {
  // 浮动龙珠可到达工作区四边，只留 2px 防止本体被裁切。
  const margin = 2;
  let viewLeft = 0;
  let viewTop = 0;
  let viewRight = window.innerWidth;
  let viewBottom = window.innerHeight;

  if (rootEl && typeof rootEl.getBoundingClientRect === 'function') {
    const r = rootEl.getBoundingClientRect();
    if (r.width > 50 && r.height > 50) {
      viewLeft = Math.max(0, r.left);
      viewTop = Math.max(0, r.top);
      // 客户区扣除滚动条，再与可视窗口相交；边界以龙珠本体尺寸计算。
      const clientW = rootEl.clientWidth > 0 ? rootEl.clientWidth : r.width;
      const clientH = rootEl.clientHeight > 0 ? rootEl.clientHeight : r.height;
      viewRight = Math.min(window.innerWidth, r.left + clientW);
      viewBottom = Math.min(window.innerHeight, r.top + clientH);
    }
  }

  const minX = Math.round(viewLeft + margin);
  const maxX = Math.round(Math.max(minX, viewRight - w - margin));
  const minY = Math.round(viewTop + margin);
  const maxY = Math.round(Math.max(minY, viewBottom - h - margin));

  return { minX, maxX, minY, maxY };
}

function syncDragonWidgetPos() {
  const widget = rootEl.querySelector('#pixelDragonWidget') as HTMLElement;
  if (!widget) return;
  const w = widget.offsetWidth || 44;
  const h = widget.offsetHeight || 44;
  const { minX, maxX, minY, maxY } = getDragonBounds(w, h);
  const availW = Math.max(1, maxX - minX);
  const availH = Math.max(1, maxY - minY);
  const curPos = st.dragonPos || storedDragonPos() || DEFAULT_DRAGON_POS;
  const pX = typeof curPos?.x === 'number' ? Math.max(0, Math.min(100, curPos.x)) : DEFAULT_DRAGON_POS.x;
  const pY = typeof curPos?.y === 'number' ? Math.max(0, Math.min(100, curPos.y)) : DEFAULT_DRAGON_POS.y;
  let screenX = minX + (pX / 100) * availW;
  const screenY = minY + (pY / 100) * availH;
  const weatherChip = rootEl.querySelector<HTMLElement>('.topbar-weather-chip');
  if (weatherChip) {
    const wr = weatherChip.getBoundingClientRect();
    if (wr.width > 0 && screenY < wr.bottom + 8 && screenX + w > wr.left - 8 && screenX < wr.right + 8) {
      screenX = Math.max(minX, wr.left - w - 10);
    }
  }
  applyCssProps(widget, { "right": 'auto' });
  applyCssProps(widget, { "bottom": 'auto' });
  widget.style.left = `${Math.round(screenX)}px`;
  widget.style.top = `${Math.round(screenY)}px`;
  const actual = widget.getBoundingClientRect();
  const offsetParentX = actual.left - (parseFloat(widget.style.left) || 0);
  const offsetParentY = actual.top - (parseFloat(widget.style.top) || 0);
  if (Math.abs(offsetParentX) > 1 || Math.abs(offsetParentY) > 1) {
    widget.style.left = `${Math.round(screenX - offsetParentX)}px`;
    widget.style.top = `${Math.round(screenY - offsetParentY)}px`;
  }
  applyCssProps(widget, { "opacity": '1' });
  applyCssProps(widget, { "pointer-events": 'auto' });
  const isRight = pX > 50;
  const isBottom = pY > 50;
  widget.classList.toggle('dock-right', isRight);
  widget.classList.toggle('dock-bottom', isBottom);
}

let zhikuHost: HTMLElement | null = null;
rootEl.addEventListener('zhiku-mode-changed', (event: Event) => {
  const detail = (event as CustomEvent)?.detail;
  const mode = typeof detail === 'string' ? detail : detail?.mode;
  if (!mode) return;
  st.zhikuMode = mode;
  const onZhikuPage = st.page === 'zhiku';
  rootEl.querySelectorAll<HTMLElement>('[data-zhiku-mode]').forEach(button => {
    const matched = onZhikuPage && button.dataset.zhikuMode === mode;
    button.classList.toggle('active', matched);
    button.classList.toggle('is-active', matched);
    if (matched) button.setAttribute('aria-pressed', 'true'); else button.removeAttribute('aria-pressed');
  });
  const title = rootEl.querySelector<HTMLElement>('[data-zhiku-page-title]');
  if (title && onZhikuPage) title.textContent = LIBRARY_TITLES[mode] || LIBRARY_TITLES.home;
});
rootEl.addEventListener('open-zhiku', () => { st.zhikuMode = 'home'; navigate('zhiku'); navigateZhiku('home', true); });

const designs={pixel};
const STUDIO_TEXT_COLORS = [
  { label: '红', value: '#c00000' },
  { label: '橙', value: '#ed7d31' },
  { label: '金黄', value: '#ffc000' },
  { label: '绿', value: '#00b050' },
  { label: '蓝', value: '#0070c0' },
  { label: '紫', value: '#7030a0' },
  { label: '天蓝', value: '#00b0f0' },
  { label: '玫红', value: '#e8368f' },
  { label: '棕', value: '#843c0c' },
  { label: '橄榄', value: '#7f6000' },
  { label: '深绿', value: '#1e4620' },
  { label: '深蓝', value: '#1f3864' },
  { label: '中灰', value: '#808080' },
  { label: '深灰', value: '#404040' },
  { label: '黑', value: '#000000' }
];
const STUDIO_HIGHLIGHT_COLORS = [
  { label: '黄', value: '#ffff00' },
  { label: '绿', value: '#00e676' },
  { label: '青', value: '#40e0d0' },
  { label: '粉', value: '#ff9ecd' },
  { label: '橙', value: '#ffb74d' },
  { label: '蓝', value: '#90caf9' },
  { label: '红', value: '#ff6b6b' },
  { label: '紫', value: '#ce93d8' },
  { label: '灰', value: '#d9d9d9' },
  { label: '蓝绿', value: '#80cbc4' }
];

/* ── 稿纸按住 Alt 不连续多选（类似 Word 多选文本，基于 CSS.highlights 零 DOM 污染） ── */
let studioMultiRanges: Range[] = [];

function mergeCharIntervals(intervals: Array<{ start: number; end: number }>): Array<{ start: number; end: number }> {
  const clean = intervals
    .filter(iv => iv.start >= 0 && iv.end > iv.start)
    .sort((a, b) => a.start - b.start || a.end - b.end);
  const merged: Array<{ start: number; end: number }> = [];
  for (const iv of clean) {
    const prev = merged[merged.length - 1];
    if (prev && iv.start <= prev.end) {
      if (iv.end > prev.end) prev.end = iv.end;
    } else {
      merged.push({ start: iv.start, end: iv.end });
    }
  }
  return merged;
}

function syncStudioMultiHighlight(): void {
  try {
    const cssAny = (window as any).CSS;
    const HighlightCtor = (window as any).Highlight;
    if (!cssAny?.highlights || typeof HighlightCtor !== 'function') return;
    const valid = studioMultiRanges.filter(r => {
      try { return !r.collapsed && r.startContainer.isConnected && r.endContainer.isConnected; }
      catch (_) { return false; }
    });
    studioMultiRanges = valid;
    if (valid.length === 0) {
      cssAny.highlights.delete('studio-multi-sel');
      return;
    }
    const body = rootEl?.querySelector<HTMLElement>('.capture-studio .studio-paper-body.studio-live-editor');
    const sel = window.getSelection();
    const live = (body && sel && sel.rangeCount > 0 && !sel.isCollapsed && body.contains(sel.getRangeAt(0).commonAncestorContainer))
      ? sel.getRangeAt(0)
      : null;

    if (!body) {
      cssAny.highlights.set('studio-multi-sel', new HighlightCtor(...valid));
      return;
    }

    // 合并已有区间，并扣掉与当前原生选区重合的部分，彻底杜绝半透明选区叠色（即使拖拽实时扫过旧选区也零重影）
    const merged = mergeCharIntervals(valid.map(r => ({
      start: nodeOffsetToCharIndex(body, r.startContainer, r.startOffset),
      end: nodeOffsetToCharIndex(body, r.endContainer, r.endOffset),
    })));
    const liveStart = live ? nodeOffsetToCharIndex(body, live.startContainer, live.startOffset) : -1;
    const liveEnd = live ? nodeOffsetToCharIndex(body, live.endContainer, live.endOffset) : -1;
    const displayIntervals: Array<{ start: number; end: number }> = [];
    for (const iv of merged) {
      if (liveStart >= 0 && liveEnd > liveStart && iv.start < liveEnd && iv.end > liveStart) {
        if (iv.start < liveStart) displayIntervals.push({ start: iv.start, end: liveStart });
        if (iv.end > liveEnd) displayIntervals.push({ start: liveEnd, end: iv.end });
      } else {
        displayIntervals.push(iv);
      }
    }
    const displayRanges = displayIntervals
      .map(iv => charOffsetsToRange(body, iv.start, iv.end))
      .filter((r): r is Range => !!r && !r.collapsed);
    if (displayRanges.length === 0) cssAny.highlights.delete('studio-multi-sel');
    else cssAny.highlights.set('studio-multi-sel', new HighlightCtor(...displayRanges));
  } catch (_) {}
}

function clearStudioMultiSelection(): void {
  if (!studioMultiRanges.length) return;
  studioMultiRanges = [];
  syncStudioMultiHighlight();
}

function addRangeToStudioMulti(body: HTMLElement, range: Range): void {
  if (range.collapsed || !body.contains(range.commonAncestorContainer)) return;
  const nextIntervals = mergeCharIntervals([
    ...studioMultiRanges.map(r => ({
      start: nodeOffsetToCharIndex(body, r.startContainer, r.startOffset),
      end: nodeOffsetToCharIndex(body, r.endContainer, r.endOffset),
    })),
    {
      start: nodeOffsetToCharIndex(body, range.startContainer, range.startOffset),
      end: nodeOffsetToCharIndex(body, range.endContainer, range.endOffset),
    },
  ]);
  studioMultiRanges = nextIntervals
    .map(iv => charOffsetsToRange(body, iv.start, iv.end))
    .filter((r): r is Range => !!r && !r.collapsed);
  syncStudioMultiHighlight();
}

function getStudioMultiActiveRanges(body: HTMLElement): Range[] {
  const valid = studioMultiRanges.filter(r => {
    try {
      return !r.collapsed && r.startContainer.isConnected && r.endContainer.isConnected && body.contains(r.commonAncestorContainer);
    } catch (_) { return false; }
  });
  studioMultiRanges = valid;
  const rawIntervals: Array<{ start: number; end: number }> = valid.map(r => ({
    start: nodeOffsetToCharIndex(body, r.startContainer, r.startOffset),
    end: nodeOffsetToCharIndex(body, r.endContainer, r.endOffset),
  }));
  const sel = window.getSelection();
  if (sel && sel.rangeCount > 0 && !sel.isCollapsed) {
    const live = sel.getRangeAt(0);
    if (body.contains(live.commonAncestorContainer)) {
      rawIntervals.push({
        start: nodeOffsetToCharIndex(body, live.startContainer, live.startOffset),
        end: nodeOffsetToCharIndex(body, live.endContainer, live.endOffset),
      });
    }
  }
  const merged = mergeCharIntervals(rawIntervals);
  return merged
    .map(iv => charOffsetsToRange(body, iv.start, iv.end))
    .filter((r): r is Range => !!r && !r.collapsed);
}

function nodeOffsetToCharIndex(body: HTMLElement, container: Node, offset: number): number {
  try {
    const pre = document.createRange();
    pre.selectNodeContents(body);
    pre.setEnd(container, offset);
    return pre.toString().length;
  } catch (_) {
    return -1;
  }
}

function charIndexToTextPoint(body: HTMLElement, targetOffset: number, preferStart: boolean): { node: Text; offset: number } | null {
  const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
  let remaining = Math.max(0, targetOffset);
  let node: Node | null;
  let lastText: Text | null = null;
  while ((node = walker.nextNode())) {
    const tn = node as Text;
    const len = tn.length;
    if (len === 0) continue;
    lastText = tn;
    if (preferStart ? remaining < len : remaining <= len) {
      return { node: tn, offset: remaining };
    }
    remaining -= len;
  }
  if (lastText) return { node: lastText, offset: lastText.length };
  return null;
}

function charOffsetsToRange(body: HTMLElement, startChar: number, endChar: number): Range | null {
  if (startChar < 0 || endChar <= startChar) return null;
  const startPt = charIndexToTextPoint(body, startChar, true);
  const endPt = charIndexToTextPoint(body, endChar, false);
  if (!startPt || !endPt) return null;
  try {
    const r = document.createRange();
    r.setStart(startPt.node, startPt.offset);
    r.setEnd(endPt.node, endPt.offset);
    return r.collapsed ? null : r;
  } catch (_) {
    return null;
  }
}

/** 对多选的所有不连续选区按字符偏移书签逆序批量执行格式动作，彻底免疫 execCommand/splitText 拆节点导致的旧 Range 失效，并完整保留全部选区 */
function runOnStudioMultiRanges(
  body: HTMLElement,
  fn: (idx: number, range: Range) => boolean | void,
  precomputedRanges?: Range[]
): boolean {
  const ranges = precomputedRanges || getStudioMultiActiveRanges(body);
  if (ranges.length <= 1) return false;
  const sel = window.getSelection();
  if (!sel) return false;
  // 先把全部选区冻结并合并重叠区间为互不相交的字符偏移区间 [start, end]
  const bookmarks = mergeCharIntervals(ranges.map(r => ({
    start: nodeOffsetToCharIndex(body, r.startContainer, r.startOffset),
    end: nodeOffsetToCharIndex(body, r.endContainer, r.endOffset),
  })));
  if (bookmarks.length === 0) return false;
  if (bookmarks.length === 1) {
    const onlyRange = charOffsetsToRange(body, bookmarks[0].start, bookmarks[0].end);
    if (!onlyRange) return false;
    clearStudioMultiSelection();
    sel.removeAllRanges();
    sel.addRange(onlyRange);
    const res = fn(0, onlyRange);
    return res !== false;
  }

  let anyChanged = false;
  for (let i = bookmarks.length - 1; i >= 0; i--) {
    const liveRange = charOffsetsToRange(body, bookmarks[i].start, bookmarks[i].end);
    if (!liveRange) continue;
    try {
      sel.removeAllRanges();
      sel.addRange(liveRange);
      const res = fn(i, liveRange);
      if (res !== false) anyChanged = true;
    } catch (_) {}
  }

  // 所有段落改完后，按原字符偏移重新还原全部选区，避免前几段选区丢失
  const kept = bookmarks
    .map(b => charOffsetsToRange(body, b.start, b.end))
    .filter((r): r is Range => !!r && !r.collapsed);
  if (kept.length > 0) {
    const last = kept[kept.length - 1];
    studioMultiRanges = kept.slice(0, -1);
    sel.removeAllRanges();
    sel.addRange(last);
    syncStudioMultiHighlight();
  } else {
    clearStudioMultiSelection();
  }
  return anyChanged;
}

/**
 * 给选区套一层受控的行内样式（文字颜色 / 高亮底色 / 字号）
 * 若整段选区已经落在同一个带样式的容器里，则直接改那个容器，避免层层嵌套
 */
function applyStudioInlineStyle(body: HTMLElement, prop: string, value: string | null): boolean {
  studioSeedHistory(body);
  const ok = getStudioMultiActiveRanges(body).length > 1
    ? runOnStudioMultiRanges(body, () => applyStudioInlineStyleCore(body, prop, value))
    : applyStudioInlineStyleCore(body, prop, value);
  if (ok) studioPushHistory(body);
  return ok;
}

/** 收集选区内真正被选中的文本节点，并在首尾边界原地切分 TextNode（绝不调用 extractContents，永不拆裂或复制 blockquote/h3/div/li 块级容器） */
function collectSelectedTextNodes(body: HTMLElement, range: Range): Text[] {
  const list: Text[] = [];
  const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
  let node: Node | null;
  while ((node = walker.nextNode())) {
    const tn = node as Text;
    if (tn.length === 0) continue;
    let hit = false;
    try { hit = range.intersectsNode(tn); } catch (_) { hit = false; }
    if (!hit) continue;
    if (tn === range.startContainer && range.startOffset >= tn.length) continue;
    if (tn === range.endContainer && range.endOffset === 0) continue;
    list.push(tn);
  }
  if (!list.length) return list;

  if (list.length === 1 && list[0] === range.startContainer && list[0] === range.endContainer) {
    let tn = list[0];
    const startOff = range.startOffset;
    const endOff = range.endOffset;
    if (endOff < tn.length) tn.splitText(endOff);
    if (startOff > 0) tn = tn.splitText(startOff);
    list[0] = tn;
  } else {
    const last = list[list.length - 1];
    if (last === range.endContainer && range.endOffset < last.length) {
      last.splitText(range.endOffset);
    }
    const first = list[0];
    if (first === range.startContainer && range.startOffset > 0) {
      list[0] = first.splitText(range.startOffset);
    }
  }
  return list.filter(tn => tn.length > 0 && tn.isConnected);
}

function applyStudioInlineStyleCore(body: HTMLElement, prop: string, value: string | null): boolean {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return false;
  const range = sel.getRangeAt(0);
  if (!body.contains(range.commonAncestorContainer)) return false;
  if (sel.isCollapsed) return false;

  // 清除：把选区内所有同类样式剥掉（原地切分文本节点，绝不破坏 blockquote/h3/div 等块级容器）
  if (!value) {
    const matchingAncestors: HTMLElement[] = [];
    let cur: HTMLElement | null = (range.commonAncestorContainer.nodeType === 1
      ? range.commonAncestorContainer as HTMLElement
      : range.commonAncestorContainer.parentElement);
    while (cur && cur !== body && body.contains(cur)) {
      if (hasInlineProp(cur, prop)) matchingAncestors.push(cur);
      cur = cur.parentElement;
    }

    if (matchingAncestors.length > 0) {
      const outerHost = matchingAncestors[matchingAncestors.length - 1];
      const afterRange = document.createRange();
      afterRange.setStart(range.endContainer, range.endOffset);
      afterRange.setEnd(outerHost, outerHost.childNodes.length);
      const afterFrag = afterRange.extractContents();

      const midFrag = range.extractContents();
      stripInlineProp(midFrag, prop);

      const beforeRange = document.createRange();
      beforeRange.setStart(outerHost, 0);
      beforeRange.setEnd(outerHost, outerHost.childNodes.length);
      const beforeFrag = beforeRange.extractContents();

      const parent = outerHost.parentNode;
      if (!parent) return false;

      if (fragHasContent(beforeFrag)) {
        const beforeShell = outerHost.cloneNode(false) as HTMLElement;
        beforeShell.appendChild(beforeFrag);
        parent.insertBefore(beforeShell, outerHost);
      }

      const midRoot = document.createDocumentFragment();
      // 若外层祖先还带有其他样式（如 color / font-size），为中间段保留这些样式壳
      const keepShell = cloneInlineShellWithoutProp(outerHost, prop);
      let midTarget: ParentNode = midRoot;
      if (keepShell) {
        keepShell.appendChild(midFrag);
        midTarget.appendChild(keepShell);
      } else {
        midRoot.appendChild(midFrag);
      }
      const firstMid = midRoot.firstChild;
      const lastMid = midRoot.lastChild;
      parent.insertBefore(midRoot, outerHost);

      if (fragHasContent(afterFrag)) {
        const afterShell = outerHost.cloneNode(false) as HTMLElement;
        afterShell.appendChild(afterFrag);
        parent.insertBefore(afterShell, outerHost);
      }

      parent.removeChild(outerHost);
      if (firstMid && lastMid) {
        const nextRange = document.createRange();
        nextRange.setStartBefore(firstMid);
        nextRange.setEndAfter(lastMid);
        sel.removeAllRanges();
        sel.addRange(nextRange);
      }
      return true;
    }

    const selectedTexts = collectSelectedTextNodes(body, range);
    if (!selectedTexts.length) return false;
    selectedTexts.forEach(tn => {
      let ancestor: HTMLElement | null = tn.parentElement;
      while (ancestor && ancestor !== body && body.contains(ancestor)) {
        if (STUDIO_BLOCK_UNIT.test(ancestor.tagName) || ancestor.tagName === 'LI') break;
        const nextAnc = ancestor.parentElement;
        if (hasInlineProp(ancestor, prop)) {
          // 如果该行内容器里还有未选中的兄弟文本，不能把整层都剥掉；只剥离整层都在选区内的容器
          const allTextInsideSelected = (ancestor.textContent || '') === selectedTexts
            .filter(t => ancestor!.contains(t))
            .map(t => t.nodeValue || '')
            .join('');
          if (allTextInsideSelected) {
            if (ancestor.tagName === 'MARK' && prop === 'background-color') {
              const p = ancestor.parentNode;
              if (p) {
                while (ancestor.firstChild) p.insertBefore(ancestor.firstChild, ancestor);
                p.removeChild(ancestor);
              }
            } else {
              ancestor.style.removeProperty(prop);
              if (prop === 'background-color') ancestor.style.removeProperty('background');
              if (ancestor.tagName === 'FONT' && prop === 'color') ancestor.removeAttribute('color');
              if (!ancestor.getAttribute('style')?.trim() && ancestor.tagName === 'SPAN') {
                const p = ancestor.parentNode;
                if (p) {
                  while (ancestor.firstChild) p.insertBefore(ancestor.firstChild, ancestor);
                  p.removeChild(ancestor);
                }
              }
            }
          }
        }
        ancestor = nextAnc;
      }
    });
    const nextRange = document.createRange();
    nextRange.setStart(selectedTexts[0], 0);
    nextRange.setEnd(selectedTexts[selectedTexts.length - 1], selectedTexts[selectedTexts.length - 1].length);
    sel.removeAllRanges();
    sel.addRange(nextRange);
    return true;
  }

  // 上色 / 高亮 / 改字号：原地收集并切分选中文本节点，绝不调用 range.extractContents()，
  // 彻底杜绝三击或全选 blockquote/h3/div 整行时产生空引用条或重复块级标签的 bug
  const selectedTexts = collectSelectedTextNodes(body, range);
  if (!selectedTexts.length) return false;
  const selectedCombined = selectedTexts.map(t => t.nodeValue || '').join('');

  // 快捷复用：若全部选中文本刚好完整落在一个行内 span[style] 内，直接改这一层并清理内层同名冲突样式
  const firstParentSpan = selectedTexts[0].parentElement?.closest('span[style]') as HTMLElement | null;
  if (
    firstParentSpan
    && firstParentSpan !== body
    && body.contains(firstParentSpan)
    && firstParentSpan.style.display !== 'block'
    && selectedTexts.every(t => firstParentSpan.contains(t))
    && (firstParentSpan.textContent || '') === selectedCombined
  ) {
    firstParentSpan.style.setProperty(prop, value);
    stripInlineProp(firstParentSpan, prop);
    const after = document.createRange();
    after.selectNodeContents(firstParentSpan);
    sel.removeAllRanges();
    sel.addRange(after);
    return true;
  }

  selectedTexts.forEach(tn => {
    const parent = tn.parentElement;
    if (
      parent
      && parent.tagName === 'SPAN'
      && parent !== body
      && parent.style.display !== 'block'
      && parent.childNodes.length === 1
    ) {
      parent.style.setProperty(prop, value);
      return;
    }
    const span = document.createElement('span');
    span.style.setProperty(prop, value);
    tn.parentNode?.insertBefore(span, tn);
    span.appendChild(tn);
  });

  const after = document.createRange();
  after.setStart(selectedTexts[0], 0);
  after.setEnd(selectedTexts[selectedTexts.length - 1], selectedTexts[selectedTexts.length - 1].length);
  sel.removeAllRanges();
  sel.addRange(after);
  return true;
}

/** 字号加减：以当前选区真实计算字号为基准，±1px，范围 11~30 */
function applyStudioFontStep(body: HTMLElement, delta: number): void {
  studioSeedHistory(body);
  if (getStudioMultiActiveRanges(body).length > 1) {
    runOnStudioMultiRanges(body, () => { applyStudioFontStepCore(body, delta); return true; });
  } else {
    applyStudioFontStepCore(body, delta);
  }
  studioPushHistory(body);
}

function applyStudioFontStepCore(body: HTMLElement, delta: number): void {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0 || sel.isCollapsed) {
    toast('先选中要调整字号的文字');
    return;
  }
  const range = sel.getRangeAt(0);
  if (!body.contains(range.commonAncestorContainer)) return;
  let sampleEl: HTMLElement | null = null;
  if (range.startContainer.nodeType === Node.TEXT_NODE) {
    sampleEl = range.startContainer.parentElement;
  } else if (range.startContainer.nodeType === 1) {
    const startHost = range.startContainer as HTMLElement;
    const childAtOffset = startHost.childNodes[range.startOffset] || startHost.childNodes[range.startOffset - 1] || startHost;
    const deepText = childAtOffset ? studioDeepTextNode(childAtOffset, false) : null;
    sampleEl = deepText?.parentElement || (childAtOffset?.nodeType === 1 ? childAtOffset as HTMLElement : startHost);
  }
  const hostSpan = sampleEl?.closest('span[style*="font-size"]') as HTMLElement | null;
  const baseFromSpan = hostSpan && body.contains(hostSpan) ? parseFloat(hostSpan.style.fontSize || '') : NaN;
  const baseFromComputed = sampleEl && body.contains(sampleEl) ? parseFloat(getComputedStyle(sampleEl).fontSize || '') : NaN;
  const current = Number.isFinite(baseFromSpan)
    ? baseFromSpan
    : (Number.isFinite(baseFromComputed) ? baseFromComputed : (parseFloat(getComputedStyle(body).fontSize) || 15));
  const next = Math.max(11, Math.min(30, Math.round(current + delta)));
  if (next === Math.round(current)) {
    toast(delta > 0 ? '已经到最大字号' : '已经到最小字号');
    return;
  }
  applyStudioInlineStyleCore(body, 'font-size', `${next}px`);
}

let studioPaletteEl: HTMLElement | null = null;
let studioPaletteKind: 'text' | 'highlight' | null = null;
let studioPaletteCleanup: (() => void) | null = null;
function closeStudioPalette(): void {
  studioPaletteCleanup?.();
  studioPaletteCleanup = null;
  studioPaletteKind = null;
  if (!studioPaletteEl) return;
  studioPaletteEl.remove();
  studioPaletteEl = null;
}
function openStudioPalette(kind: 'text' | 'highlight', x: number, y: number, body: HTMLElement): void {
  const wasSameKind = studioPaletteEl && studioPaletteKind === kind;
  closeStudioPalette();
  closeStudioContextMenu();
  if (wasSameKind) return;
  const colors = kind === 'text' ? STUDIO_TEXT_COLORS : STUDIO_HIGHLIGHT_COLORS;
  const activeColor = (kind === 'text' ? (st.studioTextColor || '#c00000') : (st.studioHighlightColor || '#ffff00')).toLowerCase();
  const panel = document.createElement('div');
  panel.className = 'studio-color-palette';
  setSafeHtml(panel, `<div class="studio-palette-title">${kind === 'text' ? `文字颜色 · ${colors.length} 色` : `高亮颜色 · ${colors.length} 色`}</div>
    <button type="button" class="studio-palette-none" data-color=""><span class="studio-palette-none-icon" aria-hidden="true"></span>${kind === 'text' ? '自动（默认墨色）' : '无（清除高亮）'}</button>
    <div class="studio-palette-grid">${colors.map(c => `<button type="button" class="${c.value.toLowerCase() === activeColor ? 'is-current' : ''}" data-color="${c.value}" title="${c.label}" aria-label="${c.label}" aria-pressed="${c.value.toLowerCase() === activeColor ? 'true' : 'false'}"><i style="background:${c.value}"></i></button>`).join('')}</div>`);
  applyCssProps(panel, { "left": '-9999px' });
  applyCssProps(panel, { "top": '-9999px' });
  document.body.appendChild(panel);
  const rect = panel.getBoundingClientRect();
  panel.style.left = `${Math.max(8, Math.min(x, window.innerWidth - rect.width - 10))}px`;
  panel.style.top = `${Math.max(8, Math.min(y, window.innerHeight - rect.height - 10))}px`;
  studioPaletteEl = panel;
  studioPaletteKind = kind;
  panel.addEventListener('mousedown', ev => ev.preventDefault());
  panel.addEventListener('click', ev => {
    const btn = (ev.target as HTMLElement).closest('[data-color]') as HTMLElement | null;
    if (!btn) return;
    const value = btn.getAttribute('data-color') || '';
    closeStudioPalette();
    // 选了具体颜色时：先记住当前色并同步色条（即便此刻没选中文字，也能像 Word 一样切好默认色）
    if (value) {
      if (kind === 'text') st.studioTextColor = value;
      else st.studioHighlightColor = value;
      save();
      const chip = rootEl.querySelector(`[data-studio-color="${kind}"] .studio-color-chip`) as HTMLElement | null;
      if (chip) chip.style.setProperty('--chip', value);
    }
    if (!applyStudioInlineStyle(body, kind === 'text' ? 'color' : 'background-color', value || null)) {
      toast(value ? '已切换当前颜色，选中文字后点图标即可直接上色' : '先选中要清除颜色的文字');
      return;
    }
    body.dispatchEvent(new Event('input', { bubbles: true }));
    syncStudioToolbarState();
  });
  const onDocDown = (ev: Event) => {
    const target = ev.target as HTMLElement | null;
    if (studioPaletteEl && studioPaletteEl.contains(target)) return;
    if (target?.closest?.(`[data-studio-color-menu="${kind}"]`)) return;
    closeStudioPalette();
  };
  const onEsc = (ev: KeyboardEvent) => {
    if (ev.key === 'Escape') closeStudioPalette();
  };
  document.addEventListener('mousedown', onDocDown, true);
  document.addEventListener('keydown', onEsc, true);
  studioPaletteCleanup = () => {
    document.removeEventListener('mousedown', onDocDown, true);
    document.removeEventListener('keydown', onEsc, true);
  };
}

/** 清理多层嵌套的块级标签（反复点「标题」会出现 <h3><h3> 叠加，上下边距累加导致整段不断下移） */
function unwrapNestedBlocks(body: HTMLElement): void {
  for (let guard = 0; guard < 6; guard++) {
    const nested = body.querySelector('h1 h1, h1 h2, h1 h3, h2 h1, h2 h2, h2 h3, h3 h1, h3 h2, h3 h3, h4 h1, h4 h2, h4 h3, blockquote blockquote, blockquote h3, h3 blockquote');
    if (!nested) break;
    const parent = nested.parentNode;
    if (!parent) break;
    while (nested.firstChild) parent.insertBefore(nested.firstChild, nested);
    parent.removeChild(nested);
  }
}

/** 标题 / 引用的开关式切换：支持光标单行与拖选多行，基于行单元原地换标签，绝不吞掉相邻行或拆裂块容器 */
function toggleStudioBlock(body: HTMLElement, tag: 'H3' | 'BLOCKQUOTE'): void {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return;
  const range = sel.getRangeAt(0);
  if (!body.contains(range.commonAncestorContainer)) return;
  unwrapNestedBlocks(body);

  studioAnchorCaretToText(range);
  const collapsed = range.collapsed;
  const startAnchor = range.startContainer;
  const startOffset = range.startOffset;
  const endAnchor = range.endContainer;
  const endOffset = range.endOffset;

  const units = studioLineUnits(body);
  if (!units.length) return;
  const indexOfAnchor = (anchor: Node) => units.findIndex(u => u.nodes.some(n => n === anchor || n.contains(anchor)));
  let from = indexOfAnchor(startAnchor);
  let to = collapsed ? from : indexOfAnchor(endAnchor);
  // 三击/拖选整行时 endContainer 往往落在下一行第 0 位，不应把下一行误纳入标题/引用
  if (!collapsed && to > from && endOffset === 0) {
    const endUnit = units[to];
    const firstTextInEnd = endUnit ? studioDeepTextNode(endUnit.el || endUnit.nodes[0], false) : null;
    if (endAnchor === firstTextInEnd || endAnchor === endUnit?.el || endAnchor === endUnit?.nodes[0]) {
      to -= 1;
    }
  }
  if (from < 0) from = to;
  if (to < 0) to = from;
  if (from < 0) return;
  if (to < from) { const swap = from; from = to; to = swap; }

  const targetUnits = units.slice(from, to + 1).filter(u => !(u.el && /^(LI|UL|OL)$/.test(u.el.tagName)));
  if (!targetUnits.length) return;
  const allSame = targetUnits.every(u => u.el && u.el.tagName === tag);
  const nextTag = allSame ? 'div' : tag.toLowerCase();
  const replacedEls: HTMLElement[] = [];

  targetUnits.forEach(unit => {
    if (unit.el && unit.el !== body) {
      const el = unit.el;
      if (el.tagName.toLowerCase() === nextTag) {
        replacedEls.push(el);
        return;
      }
      const replacement = document.createElement(nextTag);
      if (el.style.textAlign) replacement.style.textAlign = el.style.textAlign;
      while (el.firstChild) replacement.appendChild(el.firstChild);
      if (!replacement.firstChild) replacement.appendChild(document.createElement('br'));
      el.replaceWith(replacement);
      replacedEls.push(replacement);
    } else if (unit.nodes.length && unit.nodes[0]?.parentNode === body) {
      const replacement = document.createElement(nextTag);
      body.insertBefore(replacement, unit.nodes[0]);
      unit.nodes.forEach(n => replacement.appendChild(n));
      if (!replacement.firstChild) replacement.appendChild(document.createElement('br'));
      replacedEls.push(replacement);
    }
  });

  unwrapNestedBlocks(body);
  try {
    const restored = document.createRange();
    if (collapsed && startAnchor.isConnected) {
      const clamp = (n: Node, off: number) => Math.max(0, Math.min(off, n.nodeType === Node.TEXT_NODE ? (n.nodeValue || '').length : n.childNodes.length));
      restored.setStart(startAnchor, clamp(startAnchor, startOffset));
      restored.collapse(true);
    } else if (replacedEls.length > 0) {
      const firstText = studioDeepTextNode(replacedEls[0], false);
      const lastText = studioDeepTextNode(replacedEls[replacedEls.length - 1], true);
      if (firstText && lastText) {
        restored.setStart(firstText, 0);
        restored.setEnd(lastText, (lastText.nodeValue || '').length);
      } else {
        restored.selectNodeContents(replacedEls[replacedEls.length - 1]);
        restored.collapse(false);
      }
    }
    sel.removeAllRanges();
    sel.addRange(restored);
  } catch (_) {}
}

/* ── 稿纸撤销栈 ──────────────────────────────────────────────────────
 * 颜色 / 字号 / 高亮 / 清除格式 / 对齐都是直接改 DOM，不会进浏览器原生
 * undo 栈（这正是"改了格式后 ⌘Z 没反应"的原因）。这里自己维护快照历史，
 * 并记录字符级光标偏移，让 ⌘Z / ⇧⌘Z 撤销后光标留在原位而不是甩到文末。
 */
interface StudioHistorySnap { html: string; textOffset: number }
const studioHistory = new Map<string, { stack: StudioHistorySnap[]; idx: number }>();
function studioHistoryKey(body: HTMLElement): string {
  return `${body.getAttribute('data-studio-note') || 'x'}::rich`;
}
function getStudioCaretTextOffset(body: HTMLElement): number {
  try {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return -1;
    const range = sel.getRangeAt(0);
    if (!body.contains(range.startContainer)) return -1;
    const pre = document.createRange();
    pre.selectNodeContents(body);
    pre.setEnd(range.startContainer, range.startOffset);
    return pre.toString().length;
  } catch (_) {
    return -1;
  }
}
function restoreStudioCaretTextOffset(body: HTMLElement, offset: number): void {
  const sel = window.getSelection();
  if (!sel) return;
  const caret = document.createRange();
  if (offset >= 0) {
    const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
    let remaining = offset;
    let node: Node | null;
    while ((node = walker.nextNode())) {
      const len = (node.nodeValue || '').length;
      if (remaining <= len) {
        caret.setStart(node, remaining);
        caret.collapse(true);
        sel.removeAllRanges();
        sel.addRange(caret);
        return;
      }
      remaining -= len;
    }
  }
  caret.selectNodeContents(body);
  caret.collapse(false);
  sel.removeAllRanges();
  sel.addRange(caret);
}
function studioSeedHistory(body: HTMLElement): void {
  const key = studioHistoryKey(body);
  if (!studioHistory.has(key)) studioHistory.set(key, { stack: [{ html: body.innerHTML, textOffset: getStudioCaretTextOffset(body) }], idx: 0 });
}
function studioPushHistory(body: HTMLElement): void {
  const key = studioHistoryKey(body);
  const html = body.innerHTML;
  const textOffset = getStudioCaretTextOffset(body);
  const entry = studioHistory.get(key);
  if (!entry) { studioHistory.set(key, { stack: [{ html, textOffset }], idx: 0 }); return; }
  if (entry.stack[entry.idx]?.html === html) return;
  entry.stack = entry.stack.slice(0, entry.idx + 1);
  entry.stack.push({ html, textOffset });
  if (entry.stack.length > 200) entry.stack.shift();
  entry.idx = entry.stack.length - 1;
}
function studioStepHistory(body: HTMLElement, dir: -1 | 1): boolean {
  const entry = studioHistory.get(studioHistoryKey(body));
  if (!entry) return false;
  const next = entry.idx + dir;
  if (next < 0 || next >= entry.stack.length) return false;
  entry.idx = next;
  const snap = entry.stack[next];
  setSafeHtml(body, snap.html);
  restoreStudioCaretTextOffset(body, snap.textOffset);
  return true;
}
function studioUndo(body: HTMLElement): boolean {
  // 先把"此刻"记进去，否则重做回不到改之前的样子
  studioPushHistory(body);
  return studioStepHistory(body, -1);
}
// 连续打字时合并成一次快照（400ms），避免每个字符都占一格撤销
let studioHistoryTimer: number | null = null;
function scheduleStudioHistory(body: HTMLElement): void {
  if (studioHistoryTimer) window.clearTimeout(studioHistoryTimer);
  studioHistoryTimer = window.setTimeout(() => {
    studioHistoryTimer = null;
    studioPushHistory(body);
  }, 400);
}

/**
 * 顶层 <div>/<p> 段落拍平：让每一行都成为可单独对齐的行单元。
 * 浏览器回车会塞出 <div>，若不拍平，整块内容会被当成"一行"一起对齐。
 */
function studioFlattenParagraphBlock(body: HTMLElement, target: Node): void {
  if (!target || target === body) return;
  for (let guard = 0; guard < 24; guard++) {
    let child: Node | null = target;
    while (child && child.parentNode !== body) child = child.parentNode;
    if (!child || child.nodeType !== 1) return;
    const el = child as HTMLElement;
    if (el.tagName !== 'DIV' && el.tagName !== 'P') return;
    // 内部还有列表/引用/标题等复杂块时保持原结构，交给行单元自身处理
    if (el.querySelector('ul,ol,blockquote,h1,h2,h3,h4,h5,h6')) return;
    const frag = document.createDocumentFragment();
    while (el.firstChild) frag.appendChild(el.firstChild);
    const next = el.nextSibling;
    el.replaceWith(frag);
    // 只在后面还有"行内内容"时补换行；后面已是块级元素就不用多插一个空行
    const nextIsBlock = !!next && next.nodeType === 1
      && (/^(DIV|P|H1|H2|H3|H4|H5|H6|BLOCKQUOTE|PRE|TABLE|UL|OL)$/.test((next as HTMLElement).tagName)
        || (next as HTMLElement).style.display === 'block');
    if (next && next.nodeName !== 'BR' && !nextIsBlock) body.insertBefore(document.createElement('br'), next);
  }
}

const STUDIO_BLOCK_UNIT = /^(DIV|P|H1|H2|H3|H4|H5|H6|BLOCKQUOTE|PRE|TABLE|UL|OL)$/;

interface StudioLineUnit { nodes: Node[]; el?: HTMLElement }

/** 把正文拆成「行单元」：块级元素各自一行，连续的 inline 节点按 <br> 切开 */
function studioLineUnits(body: HTMLElement): StudioLineUnit[] {
  const units: StudioLineUnit[] = [];
  let run: Node[] = [];
  const flush = () => { if (run.length) { units.push({ nodes: run }); run = []; } };
  Array.from(body.childNodes).forEach(node => {
    if (node.nodeName === 'BR') { flush(); return; }
    if (node.nodeType === 1) {
      const el = node as HTMLElement;
      // 列表按每一项单独成行，回车续号时也只影响当前这一条
      if (el.tagName === 'UL' || el.tagName === 'OL') {
        flush();
        Array.from(el.children).forEach(li => units.push({ nodes: [li], el: li as HTMLElement }));
        return;
      }
      if (STUDIO_BLOCK_UNIT.test(el.tagName) || (el.tagName === 'SPAN' && el.style.display === 'block')) {
        flush();
        units.push({ nodes: [el], el });
        return;
      }
    }
    run.push(node);
  });
  flush();
  return units;
}

/** 取光标/选区落点所在的行单元（用于格式刷读取对段落格式） */
function studioUnitOf(body: HTMLElement, node: Node): StudioLineUnit | null {
  const units = studioLineUnits(body);
  return units.find(u => u.nodes.some(n => n === node || n.contains(node))) || null;
}

/** 往节点内部找最近的文本节点（跳过 <br>），用于把"元素边界光标"落到具体文字上 */
function studioDeepTextNode(node: Node, preferEnd: boolean): Node | null {
  if (node.nodeType === Node.TEXT_NODE) return node;
  const kids = Array.from(node.childNodes).filter(kid => kid.nodeName !== 'BR');
  if (!kids.length) return null;
  const ordered = preferEnd ? kids.slice().reverse() : kids;
  for (const kid of ordered) {
    const found = studioDeepTextNode(kid, preferEnd);
    if (found) return found;
  }
  return null;
}

/**
 * 光标停在元素边界（而不是文字里）时，先把它推进到最近的文本节点。
 * 否则拍平 div/p 后这个边界会失效，对齐会落到别的一行上。
 */
function studioAnchorCaretToText(range: Range): void {
  if (!range.collapsed || range.startContainer.nodeType !== 1) return;
  const el = range.startContainer as HTMLElement;
  const offset = range.startOffset;
  const next = el.childNodes[offset];
  const prev = el.childNodes[offset - 1];
  const nextText = next ? studioDeepTextNode(next, false) : null;
  const prevText = prev ? studioDeepTextNode(prev, true) : null;
  const target = nextText || prevText;
  if (!target) return;
  range.setStart(target, nextText ? 0 : (target.nodeValue || '').length);
  range.collapse(true);
}

/**
 * 段落对齐：只作用于光标所在的那一行（选区跨多行则逐行套用）。
 * 用 span[display:block] 承载对齐，而不是 div，避免触发渲染层「整篇按 HTML 原样输出」
 * 的分支，让其它行的 Markdown 继续生效。
 */
function applyStudioAlign(body: HTMLElement, align: 'left' | 'center' | 'right'): boolean {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return false;
  const range = sel.getRangeAt(0);
  if (!body.contains(range.commonAncestorContainer)) return false;

  studioAnchorCaretToText(range);
  const collapsed = range.collapsed;
  const startAnchor = range.startContainer;
  const startOffset = range.startOffset;
  const endAnchor = range.endContainer;
  const endOffset = range.endOffset;

  // 拍平 div/p 会把节点搬进临时片段，浏览器随即丢弃原 range，
  // 所以先用"节点引用"记下行首行尾，后面按引用找回行单元。
  studioFlattenParagraphBlock(body, startAnchor);
  if (!collapsed) studioFlattenParagraphBlock(body, endAnchor);

  const units = studioLineUnits(body);
  if (!units.length) return false;
  const indexOfAnchor = (anchor: Node) => units.findIndex(u => u.nodes.some(n => n === anchor || n.contains(anchor)));
  let from = indexOfAnchor(startAnchor);
  let to = collapsed ? from : indexOfAnchor(endAnchor);
  if (from < 0) from = to;
  if (to < 0) to = from;
  if (from < 0) return false;
  if (to < from) { const swap = from; from = to; to = swap; }

  let changed = false;
  units.slice(from, to + 1).forEach(unit => {
    // 1) 本来就是一个块 → 直接改它自己的对齐，不嵌套
    if (unit.el) {
      const el = unit.el;
      if (/^(UL|OL)$/.test(el.tagName)) {
        el.querySelectorAll('li').forEach(li => { (li as HTMLElement).style.textAlign = align; });
        changed = true;
        return;
      }
      if (align === 'left') el.style.removeProperty('text-align');
      else el.style.textAlign = align;
      if (!el.getAttribute('style')) el.removeAttribute('style');
      changed = true;
      return;
    }
    // 2) 一行 inline 节点 → 包进块级 span；居左即默认，不需要再包
    if (align === 'left') { changed = true; return; }
    const first = unit.nodes[0];
    if (!first?.parentNode) return;
    const span = document.createElement('span');
    applyCssProps(span, { "display": 'block' });
    span.style.textAlign = align;
    first.parentNode.insertBefore(span, first);
    unit.nodes.forEach(node => span.appendChild(node));
    changed = true;
  });

  // 光标/选区复位（节点被搬动后浏览器已经把 range 丢到 body 上了）
  try {
    const clampOffset = (node: Node, offset: number) => Math.max(0, Math.min(offset, node.nodeType === Node.TEXT_NODE ? (node.nodeValue || '').length : node.childNodes.length));
    const restored = document.createRange();
    restored.setStart(startAnchor, clampOffset(startAnchor, startOffset));
    if (collapsed) restored.collapse(true);
    else restored.setEnd(endAnchor, clampOffset(endAnchor, endOffset));
    sel.removeAllRanges();
    sel.addRange(restored);
  } catch (_) { /* 复位失败不影响格式本身 */ }
  return changed;
}

/**
 * 统一的稿纸格式命令：工具栏、右键菜单、键盘快捷键共用一份实现
 */
function applyStudioFormatLocal(format: string, body: HTMLElement): void {
  studioSeedHistory(body);
  if (format === 'undo' || format === 'redo') {
    clearStudioMultiSelection();
  }
  const multiRanges = getStudioMultiActiveRanges(body);
  const supportsMulti = ['bold', 'italic', 'underline', 'strike', 'highlight', 'code', 'clear', 'alignLeft', 'alignCenter', 'alignRight', 'heading', 'quote'].includes(format);
  if (multiRanges.length > 1 && supportsMulti) {
    const toggleMap: Record<string, { cmd: string; sel: string }> = {
      bold: { cmd: 'bold', sel: 'strong,b' },
      italic: { cmd: 'italic', sel: 'em,i' },
      underline: { cmd: 'underline', sel: 'u' },
      strike: { cmd: 'strikeThrough', sel: 's,del,strike' },
    };
    const toggleSpec = toggleMap[format];
    if (toggleSpec) {
      // 先冻结全部选区书签再探测各段状态，绝不让探测阶段的 selObj.addRange() 冲掉用户最后选中的那一段
      const frozenRanges = multiRanges.map(r => r.cloneRange());
      const selObj = window.getSelection();
      const states = frozenRanges.map(r => {
        try {
          selObj?.removeAllRanges();
          selObj?.addRange(r);
          return document.queryCommandState(toggleSpec.cmd) || !!studioAnchorElement(r.startContainer)?.closest(toggleSpec.sel);
        } catch (_) { return false; }
      });
      // Word 逻辑：全部都已开启才取消，否则统一开启
      const wantOn = !states.every(Boolean);
      runOnStudioMultiRanges(body, (idx) => {
        if (states[idx] !== wantOn) document.execCommand(toggleSpec.cmd, false);
        return true;
      }, frozenRanges);
      studioPushHistory(body);
      return;
    }
    runOnStudioMultiRanges(body, () => {
      applyStudioFormatSingle(format, body);
      return true;
    }, multiRanges);
    studioPushHistory(body);
    return;
  }
  applyStudioFormatSingle(format, body);
  if (format !== 'undo' && format !== 'redo') studioPushHistory(body);
}

function applyStudioFormatSingle(format: string, body: HTMLElement): void {
  const sel = window.getSelection();
  const range = sel && sel.rangeCount > 0 ? sel.getRangeAt(0) : null;
  const inBody = !!range && body.contains(range.commonAncestorContainer);
  const hasSelection = !!range && inBody && !sel!.isCollapsed;

  if (format === 'bold') {
    document.execCommand('bold', false);
  } else if (format === 'italic') {
    document.execCommand('italic', false);
  } else if (format === 'underline') {
    document.execCommand('underline', false);
  } else if (format === 'strike') {
    document.execCommand('strikeThrough', false);
  } else if (format === 'hr') {
    document.execCommand('insertHTML', false, '<hr><p><br></p>');
  } else if (format === 'checkbox') {
    if (hasSelection) {
      const lines = range!.toString().split(/\r?\n/);
      const html = lines.map(line => {
        const cleaned = line.replace(/^[☐☑]\s*/, '');
        return `<div>☐ ${esc(cleaned)}</div>`;
      }).join('');
      document.execCommand('insertHTML', false, html);
    } else {
      document.execCommand('insertHTML', false, '<div>☐ </div>');
    }
  } else if (format === 'code') {
    if (!hasSelection) {
      document.execCommand('insertHTML', false, '<code>代码</code>&nbsp;');
    } else {
      // 原地按文本节点包裹/拆掉 <code>，绝不调用 range.extractContents() 破坏引用块或跨段结构
      const selectedTexts = collectSelectedTextNodes(body, range!);
      if (!selectedTexts.length) return;
      const allInCode = selectedTexts.every(tn => !!tn.parentElement?.closest('code'));
      if (allInCode) {
        const touchedCodes = new Set<HTMLElement>();
        selectedTexts.forEach(tn => {
          const codeEl = tn.parentElement?.closest('code') as HTMLElement | null;
          if (codeEl && body.contains(codeEl)) touchedCodes.add(codeEl);
        });
        touchedCodes.forEach(codeEl => {
          const allTextInside = (codeEl.textContent || '') === selectedTexts
            .filter(t => codeEl.contains(t))
            .map(t => t.nodeValue || '')
            .join('');
          const parent = codeEl.parentNode;
          if (!parent) return;
          if (allTextInside) {
            while (codeEl.firstChild) parent.insertBefore(codeEl.firstChild, codeEl);
            parent.removeChild(codeEl);
          } else {
            // 仅拆掉选中的那一段，前后保留原 <code>
            selectedTexts.filter(t => codeEl.contains(t)).forEach(tn => {
              const afterRange = document.createRange();
              afterRange.setStartAfter(tn);
              afterRange.setEnd(codeEl, codeEl.childNodes.length);
              const afterFrag = afterRange.extractContents();
              const beforeRange = document.createRange();
              beforeRange.setStart(codeEl, 0);
              beforeRange.setEndBefore(tn);
              const beforeFrag = beforeRange.extractContents();
              if (fragHasContent(beforeFrag)) {
                const beforeCode = document.createElement('code');
                beforeCode.appendChild(beforeFrag);
                parent.insertBefore(beforeCode, codeEl);
              }
              parent.insertBefore(tn, codeEl);
              if (fragHasContent(afterFrag)) {
                const afterCode = document.createElement('code');
                afterCode.appendChild(afterFrag);
                parent.insertBefore(afterCode, codeEl);
              }
              parent.removeChild(codeEl);
            });
          }
        });
      } else {
        selectedTexts.forEach(tn => {
          if (tn.parentElement?.closest('code')) return;
          const codeEl = document.createElement('code');
          tn.parentNode?.insertBefore(codeEl, tn);
          codeEl.appendChild(tn);
        });
      }
      const after = document.createRange();
      after.setStart(selectedTexts[0], 0);
      after.setEnd(selectedTexts[selectedTexts.length - 1], selectedTexts[selectedTexts.length - 1].length);
      sel?.removeAllRanges();
      sel?.addRange(after);
    }
  } else if (format === 'highlight') {
    // 高亮快捷键与工具栏保持完全一致：已高亮则再按一次取消，否则套用当前记住的高亮色
    if (!hasSelection) {
      toast('先选中要高亮的文字，再点「高亮」');
      return;
    }
    const anchorEl = (range!.commonAncestorContainer.nodeType === 1
      ? (range!.commonAncestorContainer as HTMLElement)
      : range!.commonAncestorContainer.parentElement);
    const alreadyMarked = !!anchorEl?.closest('mark, span[style*="background-color"]');
    const currentBg = st.studioHighlightColor || '#ffff00';
    applyStudioInlineStyleCore(body, 'background-color', alreadyMarked ? null : currentBg);
  } else if (format === 'heading') {
    toggleStudioBlock(body, 'H3');
  } else if (format === 'list') {
    document.execCommand('insertUnorderedList', false);
  } else if (format === 'ordered') {
    document.execCommand('insertOrderedList', false);
  } else if (format === 'quote') {
    toggleStudioBlock(body, 'BLOCKQUOTE');
  } else if (format === 'alignLeft' || format === 'alignCenter' || format === 'alignRight') {
    applyStudioAlign(body, format === 'alignLeft' ? 'left' : format === 'alignCenter' ? 'center' : 'right');
  } else if (format === 'clear') {
    clearStudioFormatting(body);
  } else if (format === 'undo') {
    if (!studioUndo(body)) document.execCommand('undo', false);
  } else if (format === 'redo') {
    if (!studioStepHistory(body, 1)) document.execCommand('redo', false);
  }
}

/** 格式刷：记住光标处的一份格式，再刷到下一段选中的文字上 */
interface StudioFormatSpec {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strike: boolean;
  color: string;
  background: string;
  fontSize: string;
  align: 'left' | 'center' | 'right';
  block: '' | 'H3' | 'BLOCKQUOTE';
}
let studioFormatSpec: StudioFormatSpec | null = null;

function studioFormatPainterUI(armed: boolean): void {
  rootEl.querySelectorAll<HTMLElement>('[data-studio-painter]').forEach(btn => btn.classList.toggle('is-armed', armed));
  rootEl.querySelectorAll<HTMLElement>('.capture-studio .studio-paper-body').forEach(el => el.classList.toggle('is-format-painter', armed));
}

function cancelStudioFormatPainter(): void {
  if (!studioFormatSpec) return;
  studioFormatSpec = null;
  studioFormatPainterUI(false);
  toast('已收起格式刷');
}

function studioAnchorElement(node: Node | null): HTMLElement | null {
  if (!node) return null;
  return (node.nodeType === 1 ? node as HTMLElement : node.parentElement);
}

function captureStudioFormatSpec(body: HTMLElement): StudioFormatSpec | null {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return null;
  const range = sel.getRangeAt(0);
  if (!body.contains(range.commonAncestorContainer)) return null;
  const el = studioAnchorElement(range.startContainer);
  if (!el || !body.contains(el)) return null;
  const cs = getComputedStyle(el);
  const unit = studioUnitOf(body, range.startContainer);
  const blockEl = el.closest('h1,h2,h3,h4,h5,h6,blockquote') as HTMLElement | null;
  const decoration = `${cs.textDecorationLine || ''} ${cs.textDecoration || ''}`;
  const alignRaw = `${unit?.el?.style.textAlign || cs.textAlign || 'left'}`.toLowerCase();
  return {
    bold: !!el.closest('strong,b') || Number(cs.fontWeight) >= 600,
    italic: !!el.closest('em,i') || cs.fontStyle === 'italic',
    underline: !!el.closest('u') || /underline/.test(decoration),
    strike: !!el.closest('s,del,strike') || /line-through/.test(decoration),
    color: cs.color,
    background: cs.backgroundColor,
    fontSize: cs.fontSize,
    align: (alignRaw === 'center' || alignRaw === 'right' ? alignRaw : 'left'),
    block: blockEl && body.contains(blockEl) ? (blockEl.tagName === 'BLOCKQUOTE' ? 'BLOCKQUOTE' : 'H3') : ''
  };
}

function armStudioFormatPainter(body: HTMLElement): void {
  if (studioFormatSpec) { cancelStudioFormatPainter(); return; }
  const spec = captureStudioFormatSpec(body);
  if (!spec) {
    toast('先把光标放到要取格式的文字上，再点格式刷');
    return;
  }
  studioFormatSpec = spec;
  studioFormatPainterUI(true);
  toast('格式刷已取好 ✏️ 选中目标文字即可套用（再点一次格式刷收起）');
}

function applyStudioFormatSpec(body: HTMLElement, spec: StudioFormatSpec): boolean {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return false;
  const range = sel.getRangeAt(0);
  if (!body.contains(range.commonAncestorContainer)) return false;
  if (sel.isCollapsed) {
    toast('先选中要套用格式的文字');
    return false;
  }
  studioSeedHistory(body);

  // 段落级：标题 / 引用
  const blockEl = studioAnchorElement(range.startContainer)?.closest('h1,h2,h3,h4,h5,h6,blockquote') as HTMLElement | null;
  if (spec.block) {
    if (!blockEl || !body.contains(blockEl)) toggleStudioBlock(body, spec.block);
  } else if (blockEl && body.contains(blockEl)) {
    toggleStudioBlock(body, blockEl.tagName as 'H3');
  }

  // 字符级：先清干净（含自定义颜色/底色/字号），再照取到的格式重新套一层
  document.execCommand('removeFormat', false);
  applyStudioInlineStyleCore(body, 'color', null);
  applyStudioInlineStyleCore(body, 'background-color', null);
  applyStudioInlineStyleCore(body, 'font-size', null);
  if (spec.bold) document.execCommand('bold', false);
  if (spec.italic) document.execCommand('italic', false);
  if (spec.underline) document.execCommand('underline', false);
  if (spec.strike) document.execCommand('strikeThrough', false);

  const bodyStyle = getComputedStyle(body);
  if (spec.color && spec.color !== bodyStyle.color) applyStudioInlineStyleCore(body, 'color', spec.color);
  const background = spec.background || '';
  if (background && background !== 'transparent' && !/rgba\([^)]*,\s*0\)$/.test(background)) {
    applyStudioInlineStyleCore(body, 'background-color', background);
  }
  if (spec.fontSize && spec.fontSize !== bodyStyle.fontSize) applyStudioInlineStyleCore(body, 'font-size', spec.fontSize);

  if (spec.align) applyStudioAlign(body, spec.align);
  studioPushHistory(body);
  return true;
}

/** 刷子已就绪时，选好目标文字（鼠标松开）立即套用 */
function applyStudioFormatPainterToSelection(): void {
  if (!studioFormatSpec) return;
  const body = rootEl.querySelector<HTMLElement>('.capture-studio .studio-paper-body');
  if (!body) { studioFormatSpec = null; studioFormatPainterUI(false); return; }
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return;
  if (!body.contains(sel.getRangeAt(0).commonAncestorContainer)) return;
  const spec = studioFormatSpec;
  studioFormatSpec = null;
  studioFormatPainterUI(false);
  if (applyStudioFormatSpec(body, spec)) {
    body.dispatchEvent(new Event('input', { bubbles: true }));
    toast('格式已刷上 ✨');
  }
}

/** 插入剪贴板内容：有 HTML 就清洗后按富文本插入，否则退回纯文本 */
function insertStudioClipboard(payload: { html?: string; text?: string }, body: HTMLElement): boolean {
  const clean = payload.html ? sanitizeStudioPastedHtml(payload.html) : '';
  if (clean && /<(strong|b|em|i|u|s|del|mark|span|h[1-3]|ul|ol|li|blockquote|code|p|div)\b/i.test(clean)) {
    document.execCommand('insertHTML', false, clean);
    return true;
  }
  const text = payload.text || '';
  if (!text) return false;
  document.execCommand('insertText', false, text);
  return true;
}

/**
 * 右键菜单 / 快捷键触发的命令（含剪贴板动作）
 */
async function runStudioEditorCommand(cmd: string, body: HTMLElement): Promise<void> {
  if (cmd === 'cut' || cmd === 'copy') {
    const multi = getStudioMultiActiveRanges(body);
    if (multi.length > 1) {
      const joined = multi.map(r => r.toString()).join('\n');
      try {
        await navigator.clipboard.writeText(joined);
      } catch (_) {
        const ta = document.createElement('textarea');
        ta.value = joined;
        setCssTextSafe(ta, 'position:fixed;left:-9999px;top:0;opacity:0;');
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      if (cmd === 'cut') {
        studioSeedHistory(body);
        for (let i = multi.length - 1; i >= 0; i--) {
          try { multi[i].deleteContents(); } catch (_) {}
        }
        clearStudioMultiSelection();
        studioPushHistory(body);
        body.dispatchEvent(new Event('input', { bubbles: true }));
        toast(`已剪切 ${multi.length} 处选中内容 ✂️`);
      } else {
        toast(`已复制 ${multi.length} 处选中内容 📋`);
      }
      return;
    }
    document.execCommand(cmd, false);
    return;
  }
  if (cmd === 'pastePlain') {
    let done = false;
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        studioSeedHistory(body);
        done = insertStudioClipboard({ text }, body);
        if (done) studioPushHistory(body);
      }
    } catch (_) {
      toast('无法读取剪贴板，请先允许剪贴板权限或直接粘贴');
      return;
    }
    if (done) body.dispatchEvent(new Event('input', { bubbles: true }));
    return;
  }
  if (cmd === 'paste') {
    let done = false;
    try {
      const items = await navigator.clipboard.read();
      for (const item of items) {
        if (item.types.includes('text/html')) {
          const html = await (await item.getType('text/html')).text();
          done = insertStudioClipboard({ html }, body);
          if (done) break;
        }
      }
      if (!done) {
        const text = await navigator.clipboard.readText();
        done = insertStudioClipboard({ text }, body);
      }
    } catch (_) {
      try {
        const text = await navigator.clipboard.readText();
        done = insertStudioClipboard({ text }, body);
      } catch (__) {
        toast('无法读取剪贴板，请直接用 ⌘V / Ctrl+V 粘贴');
        return;
      }
    }
    if (done) body.dispatchEvent(new Event('input', { bubbles: true }));
    return;
  }
  applyStudioFormatLocal(cmd, body);
  body.dispatchEvent(new Event('input', { bubbles: true }));
}

let studioCtxMenuEl: HTMLElement | null = null;
let studioCtxMenuCleanup: (() => void) | null = null;
function closeStudioContextMenu(): void {
  studioCtxMenuCleanup?.();
  studioCtxMenuCleanup = null;
  if (!studioCtxMenuEl) return;
  studioCtxMenuEl.remove();
  studioCtxMenuEl = null;
}
function openStudioContextMenu(x: number, y: number, body: HTMLElement): void {
  closeStudioContextMenu();
  const isMac = Platform.isMacOS;
  const mod = isMac ? '⌘' : 'Ctrl+';
  const rowClipboard: Array<{ icon: string; cmd: string; label: string; key?: string }> = [
    { icon: 'cut', cmd: 'cut', label: '剪切', key: `${mod}X` },
    { icon: 'copy', cmd: 'copy', label: '复制（保留格式）', key: `${mod}C` },
    { icon: 'paste', cmd: 'paste', label: '粘贴（保留格式）', key: `${mod}V` },
    { icon: 'undo', cmd: 'undo', label: '撤回', key: `${mod}Z` },
    { icon: 'redo', cmd: 'redo', label: '重做', key: isMac ? '⇧⌘Z' : 'Ctrl+Y' },
  ];
  const rowFormat: Array<{ icon: string; cmd: string; label: string; key?: string }> = [
    { icon: 'bold', cmd: 'bold', label: '加粗', key: `${mod}B` },
    { icon: 'italic', cmd: 'italic', label: '斜体', key: `${mod}I` },
    { icon: 'underline', cmd: 'underline', label: '下划线', key: `${mod}U` },
    { icon: 'highlightColor', cmd: 'colorHighlight', label: '高亮颜色', key: isMac ? '⇧⌘H' : 'Ctrl+Shift+H' },
    { icon: 'textColor', cmd: 'colorText', label: '文字颜色' },
    { icon: 'heading', cmd: 'heading', label: '标题', key: isMac ? '⌥⌘1' : 'Ctrl+Alt+1' },
    { icon: 'clear', cmd: 'clear', label: '清除格式', key: isMac ? '⌘\\' : 'Ctrl+\\' },
  ];
  const renderRow = (list: typeof rowClipboard) => list
    .map(item => `<button type="button" data-ctx-cmd="${item.cmd}" title="${item.label}${item.key ? `（${item.key}）` : ''}" aria-label="${item.label}">${studioIcon(item.icon, 16)}</button>`)
    .join('');
  const activeSkin = rootEl?.dataset.skin || st.skin || 'pixel';
  const menu = document.createElement('div');
  menu.className = 'studio-context-menu';
  menu.dataset.skin = activeSkin;
  if (activeSkin === 'lunar' || activeSkin === 'vinyl') {
    menu.setAttribute('data-riyue-theme', activeSkin);
  }
  setSafeHtml(menu, `<div class="studio-ctx-row">${renderRow(rowClipboard)}</div><div class="studio-ctx-sep" role="separator"></div><div class="studio-ctx-row">${renderRow(rowFormat)}</div>`);
  applyCssProps(menu, { "left": '-9999px' });
  applyCssProps(menu, { "top": '-9999px' });
  document.body.appendChild(menu);
  const rect = menu.getBoundingClientRect();
  const left = Math.max(8, Math.min(x, window.innerWidth - rect.width - 10));
  const top = Math.max(8, Math.min(y, window.innerHeight - rect.height - 10));
  menu.style.left = `${left}px`;
  menu.style.top = `${top}px`;
  studioCtxMenuEl = menu;
  // 保住稿纸里的选区，避免菜单抢焦点后命令落空
  menu.addEventListener('mousedown', ev => ev.preventDefault());
  menu.addEventListener('click', ev => {
    const btn = (ev.target as HTMLElement).closest('[data-ctx-cmd]') as HTMLElement | null;
    if (!btn?.dataset.ctxCmd) return;
    const cmd = btn.dataset.ctxCmd;
    closeStudioContextMenu();
    // 调色板不需要抢焦点：直接操作选区，避免 focus() 把选区折叠掉
    if (cmd === 'colorText' || cmd === 'colorHighlight') {
      openStudioPalette(cmd === 'colorText' ? 'text' : 'highlight', x, y, body);
      return;
    }
    body.focus();
    if (cmd === 'fontUp' || cmd === 'fontDown') {
      applyStudioFontStep(body, cmd === 'fontUp' ? 1 : -1);
      body.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }
    void runStudioEditorCommand(cmd, body);
  });
  const onDocDown = (ev: Event) => {
    if (studioCtxMenuEl && studioCtxMenuEl.contains(ev.target as Node)) return;
    closeStudioContextMenu();
  };
  const onEscKey = (ev: KeyboardEvent) => {
    if (ev.key === 'Escape') closeStudioContextMenu();
  };
  document.addEventListener('mousedown', onDocDown, true);
  document.addEventListener('keydown', onEscKey, true);
  window.addEventListener('blur', closeStudioContextMenu);
  studioCtxMenuCleanup = () => {
    document.removeEventListener('mousedown', onDocDown, true);
    document.removeEventListener('keydown', onEscKey, true);
    window.removeEventListener('blur', closeStudioContextMenu);
  };
}

/**
 * 清除稿纸选中文字的格式（加粗/斜体/下划线/删除线/颜色/高亮/字号/代码/标题/引用/列表/对齐）
 * 原地处理文本节点与全部受影响的行单元，绝不调用 extractContents() 拆裂引用块/标题块
 */
function clearStudioFormatting(body: HTMLElement): void {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return;
  const range = sel.getRangeAt(0);
  if (!body.contains(range.commonAncestorContainer)) return;
  const collapsed = sel.isCollapsed;

  if (!collapsed) {
    document.execCommand('removeFormat', false);
    applyStudioInlineStyleCore(body, 'color', null);
    applyStudioInlineStyleCore(body, 'background-color', null);
    applyStudioInlineStyleCore(body, 'font-size', null);
    const liveSel = window.getSelection();
    if (liveSel && liveSel.rangeCount > 0 && !liveSel.isCollapsed) {
      const liveRange = liveSel.getRangeAt(0);
      if (body.contains(liveRange.commonAncestorContainer)) {
        const selectedTexts = collectSelectedTextNodes(body, liveRange);
        if (selectedTexts.length) {
          selectedTexts.forEach(tn => {
            let anc: HTMLElement | null = tn.parentElement;
            while (anc && anc !== body && body.contains(anc)) {
              if (STUDIO_BLOCK_UNIT.test(anc.tagName) || anc.tagName === 'LI') break;
              const nextAnc = anc.parentElement;
              if (/^(STRONG|B|EM|I|U|S|DEL|STRIKE|MARK|CODE)$/.test(anc.tagName)) {
                const allInside = (anc.textContent || '') === selectedTexts
                  .filter(t => anc!.contains(t))
                  .map(t => t.nodeValue || '')
                  .join('');
                const parent = anc.parentNode;
                if (parent && allInside) {
                  while (anc.firstChild) parent.insertBefore(anc.firstChild, anc);
                  parent.removeChild(anc);
                }
              }
              anc = nextAnc;
            }
          });
          const nextRange = document.createRange();
          nextRange.setStart(selectedTexts[0], 0);
          nextRange.setEnd(selectedTexts[selectedTexts.length - 1], selectedTexts[selectedTexts.length - 1].length);
          liveSel.removeAllRanges();
          liveSel.addRange(nextRange);
        }
      }
    }
  }

  // 块级：把选区覆盖的所有标题 / 引用 / 列表行全部拍平成普通段落，并还原左对齐
  const liveSelAfter = window.getSelection();
  const liveRangeAfter = liveSelAfter && liveSelAfter.rangeCount > 0 ? liveSelAfter.getRangeAt(0) : range;
  const units = studioLineUnits(body);
  const indexOfAnchor = (anchor: Node) => units.findIndex(u => u.nodes.some(n => n === anchor || n.contains(anchor)));
  let from = indexOfAnchor(liveRangeAfter.startContainer);
  let to = collapsed ? from : indexOfAnchor(liveRangeAfter.endContainer);
  if (!collapsed && to > from && liveRangeAfter.endOffset === 0) {
    const endUnit = units[to];
    const firstTextInEnd = endUnit ? studioDeepTextNode(endUnit.el || endUnit.nodes[0], false) : null;
    if (liveRangeAfter.endContainer === firstTextInEnd || liveRangeAfter.endContainer === endUnit?.el || liveRangeAfter.endContainer === endUnit?.nodes[0]) {
      to -= 1;
    }
  }
  if (from < 0) from = to;
  if (to < 0) to = from;
  if (from >= 0) {
    if (to < from) { const swap = from; from = to; to = swap; }
    const handledLists = new Set<HTMLElement>();
    units.slice(from, to + 1).forEach(unit => {
      const el = unit.el;
      if (!el || el === body) return;
      if (el.tagName === 'LI') {
        const list = el.parentElement;
        if (list && /^(UL|OL)$/.test(list.tagName) && !handledLists.has(list)) {
          handledLists.add(list);
          const lines = Array.from(list.querySelectorAll('li')).map(li => li.textContent || '');
          const flat = document.createElement('div');
          lines.forEach((line, index) => {
            if (index) flat.appendChild(document.createElement('br'));
            flat.appendChild(document.createTextNode(line));
          });
          list.replaceWith(flat);
        }
      } else if (/^(H1|H2|H3|H4|H5|H6|BLOCKQUOTE)$/.test(el.tagName)) {
        const div = document.createElement('div');
        while (el.firstChild) div.appendChild(el.firstChild);
        if (!div.firstChild) div.appendChild(document.createElement('br'));
        el.replaceWith(div);
      }
    });
  }
  applyStudioAlign(body, 'left');
}

/** 同步创作空间格式工具栏的激活状态（类似 Word：光标所在处有加粗/斜体/标题/居中时点亮对应按钮） */
function syncStudioToolbarState(): void {
  const toolbar = rootEl?.querySelector<HTMLElement>('.studio-markdown-toolbar');
  const body = rootEl?.querySelector<HTMLElement>('.capture-studio .studio-paper-body.studio-live-editor');
  if (!toolbar || !body) return;
  const sel = window.getSelection();
  const range = sel && sel.rangeCount > 0 ? sel.getRangeAt(0) : null;
  const inBody = !!range && body.contains(range.commonAncestorContainer);
  const setActive = (fmt: string, active: boolean) => {
    const btn = toolbar.querySelector<HTMLElement>(`[data-studio-format="${fmt}"]`);
    if (btn) btn.classList.toggle('is-active', active);
  };
  if (!inBody) {
    ['bold', 'italic', 'underline', 'strike', 'heading', 'quote', 'code', 'list', 'ordered', 'alignLeft', 'alignCenter', 'alignRight'].forEach(f => setActive(f, false));
    return;
  }
  const anchorEl = studioAnchorElement(range!.startContainer);
  const safeAnchor = anchorEl && body.contains(anchorEl) ? anchorEl : body;
  let isBold = false;
  let isItalic = false;
  let isUnderline = false;
  let isStrike = false;
  try {
    isBold = document.queryCommandState('bold') || !!safeAnchor.closest('strong,b');
    isItalic = document.queryCommandState('italic') || !!safeAnchor.closest('em,i');
    isUnderline = document.queryCommandState('underline') || !!safeAnchor.closest('u');
    isStrike = document.queryCommandState('strikeThrough') || !!safeAnchor.closest('s,del,strike');
  } catch (_) {
    isBold = !!safeAnchor.closest('strong,b');
    isItalic = !!safeAnchor.closest('em,i');
    isUnderline = !!safeAnchor.closest('u');
    isStrike = !!safeAnchor.closest('s,del,strike');
  }
  const headingEl = safeAnchor.closest('h1,h2,h3,h4,h5,h6');
  const quoteEl = safeAnchor.closest('blockquote');
  const codeEl = safeAnchor.closest('code');
  const listEl = safeAnchor.closest('ul,ol');
  const unit = studioUnitOf(body, range!.startContainer);
  const alignRaw = `${unit?.el?.style.textAlign || getComputedStyle(safeAnchor).textAlign || 'left'}`.toLowerCase();
  setActive('bold', isBold);
  setActive('italic', isItalic);
  setActive('underline', isUnderline);
  setActive('strike', isStrike);
  setActive('heading', !!(headingEl && body.contains(headingEl)));
  setActive('quote', !!(quoteEl && body.contains(quoteEl)));
  setActive('code', !!(codeEl && body.contains(codeEl)));
  setActive('list', !!(listEl && listEl.tagName === 'UL' && body.contains(listEl)));
  setActive('ordered', !!(listEl && listEl.tagName === 'OL' && body.contains(listEl)));
  setActive('alignLeft', alignRaw !== 'center' && alignRaw !== 'right');
  setActive('alignCenter', alignRaw === 'center');
  setActive('alignRight', alignRaw === 'right');
}

/**
 * 拆解校验弹窗（挂到 body，避免被工作台的 transform/overflow 裁掉）
 * 硬规则（DESIGN-CONTRACT.md / M-01~M-05）：
 *  1. 水平+垂直居中于视口；2. 不允许暗色遮罩；3. 可拖动且按下不位移；4. 内容可改、可校验。
 */
function validateDecompose(payload: DecomposePayload, form?: HTMLFormElement): string[] {
  return validateDecomposeForm(payload, st.monthPlans || [], form);
}

function applyDecompose(payload: DecomposePayload): void {
  applyDecomposePayload({ st, esc, uid, save, drawKeep, toast }, payload);
}

function syncDecomposePortal(): void {
  syncDecomposePortalView({ st, esc, uid, save, drawKeep, toast });
  // 拆解弹窗挂载在 body（rootEl 之外）：对其内部 primary 主按钮补挂粒子层并绑定 hover
  const decomposeHolder = document.getElementById('riyue-decompose-portal');
  if (decomposeHolder) initGlowParticles(decomposeHolder);
}

/** 月目标一键完成：勾上就把本月所有日程（含每日重复的每一天）一起打勾；取消则全部恢复 */
function toggleMonthGoalDone(id: string): void {
  const plan = (st.monthPlans || []).find((p: any) => String(p.id) === String(id));
  if (!plan) return;
  const done = (Number(plan.progress) || 0) < 100;
  const kids = (st.weekPlans || []).filter((w: any) => String(w.parentMonthPlanId) === String(id));
  kids.forEach((w: any) => {
    if (w.repeat === 'daily') {
      if (done) {
        const map: any = { ...(w.doneDays || {}) };
        let cursor = String(w.due || '');
        const end = String(w.dueEnd || w.due || '');
        let guard = 0;
        while (cursor && cursor <= end && guard < 400) {
          map[cursor] = true;
          cursor = addDays(cursor, 1);
          guard++;
        }
        w.doneDays = map;
        w.done = true;
      } else {
        w.doneDays = {};
        w.done = false;
      }
    } else {
      w.done = done;
      if (done) w.doneDays = { [String(w.due || '')]: true };
      else if (w.doneDays) w.doneDays = {};
    }
  });
  // manualDone 表示「用户亲自勾的完成」，没有下级日程时靠它维持 100%
  plan.manualDone = done;
  plan.progress = done ? 100 : 0;
  plan.status = done ? '已达成' : '进行中';
  save();
  drawKeep();
  toast(done
    ? `本月目标已勾完成${kids.length ? `，${kids.length} 项日程一并打勾` : ''} ✨`
    : `已取消完成${kids.length ? `，${kids.length} 项日程恢复未完成` : ''}`);
}

function derivePlanProgress(): void {
  let changed = false;
  (st.monthPlans || []).forEach((p: any) => {
    const next = Math.max(0, Math.min(100, planMonthProgress(p, st.weekPlans)));
    const nextStatus = next >= 100 ? '已达成' : '进行中';
    if (p.progress !== next || p.status !== nextStatus) {
      p.progress = next;
      p.status = nextStatus;
      changed = true;
    }
  });
  (st.yearPlans || []).forEach((y: any) => {
    const next = Math.max(0, Math.min(100, planYearProgress(y, st.monthPlans, st.weekPlans)));
    const nextStatus = next >= 100 ? '已达成' : '进行中';
    if (y.progress !== next || y.status !== nextStatus) {
      y.progress = next;
      y.status = nextStatus;
      changed = true;
    }
  });
  if (changed) save();
}

/* ============================================================================
 * 通用按钮组件 · .gradient-glow-btn
 * ----------------------------------------------------------------------------
 * 设计规范（用户 2026-12-11）：
 *   - 真正组件化：glowButton(options) 一行生成按钮 HTML，自动处理变体、尺寸、
 *     选中态（is-active + aria-pressed）、禁用态、Canvas 粒子层挂载。
 *   - 多端策略定死：精准指针设备（hover:hover + pointer:fine，含外接键鼠平板）
 *     开启 Canvas 粒子；纯触屏设备完全禁用 Canvas，走纯 CSS 按压反馈。
 *   - 外观样式全部收敛 styles/components.css，本文件只负责实例化/事件/粒子挂载。
 * ========================================================================== */

// 与按钮渐变同色系的暖色粒子板：以米白/浅金为主，点缀淡橙/暖黄，避免突兀
const __taskParticlePalette: [number, number, number][] = [
  [255, 246, 222], // 米白
  [255, 250, 236], // 奶白
  [253, 236, 184], // 浅金
  [246, 211, 101], // 金黄（渐变起点 #f6d365）
  [249, 195, 120], // 金橙过渡
  [252, 178, 112], // 杏橙过渡
  [253, 160, 133], // 蜜桃橙（渐变终点 #fda085）
  [255, 214, 165], // 杏色
  [255, 224, 170], // 淡杏金
];

// 粒子状态（每个 canvas 独立）：raf 句柄、粒子数组、画布宽高
const __taskParticleState = new WeakMap<HTMLCanvasElement, { raf: number; pts: any[]; w: number; h: number }>();
// 已绑定的按钮：draw() 会被频繁调用，用 WeakSet 防止重复 addEventListener 堆积
const __taskParticleBound = new WeakSet<HTMLElement>();
// 当前正在运行粒子动画的按钮（同一时刻只允许一个），离开/销毁时清空
let __activeParticleBtn: HTMLElement | null = null;

/** 标签 / 徽章组件参数 */
interface GlowTagOptions {
  label?: string;
  variant?: 'neutral' | 'warm' | 'gold' | 'coral' | 'success' | 'danger' | 'info'; // 默认 'neutral'
  size?: 'sm' | 'md';                    // 默认 'sm'
  extraClass?: string;                   // 追加原有业务类名（保持血统）
  dataAttrs?: Record<string, string>;
}

/**
 * 生成一颗符合规范的标签/徽章 HTML 字符串。
 * 收敛内联硬编码徽章（计数徽章、成就徽章、状态胶囊），统一走 .glow-tag 组件。
 */
function glowTag(o: GlowTagOptions): string {
  const variant = o.variant || 'neutral';
  const size = o.size || 'sm';
  const cls = ['glow-tag', o.extraClass || ''].filter(Boolean).join(' ');
  const attrs = [`data-variant="${variant}"`, `data-size="${size}"`];
  if (o.dataAttrs) {
    for (const [k, v] of Object.entries(o.dataAttrs)) {
      attrs.push(`data-${k}="${esc(v)}"`);
    }
  }
  const labelHtml = o.label ? `<span>${o.label}</span>` : '';
  return `<span class="${cls}" ${attrs.join(' ')}>${labelHtml}</span>`;
}

/** 是否「精准指针设备」：桌面端、外接鼠标/触控板的平板 → true；纯触屏手机/平板 → false */
function supportsFinePointer(): boolean {
  try {
    return window.matchMedia?.('(hover: hover) and (pointer: fine)').matches ?? false;
  } catch { return false; }
}

/** 系统是否开启「减少动态效果」 */
function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  } catch { return false; }
}

/**
 * 通用粒子引擎：
 *   - 密度 0.015~0.025 个/平方像素（修正原 0.9/px² 偏高）
 *   - 上限：常规 md 35~60，大按钮/lg/nav 55~90，全局硬上限 100
 *   - 高分屏：Canvas 宽高按 min(dpr, 2) 缩放
 *   - 触屏分流：纯触屏设备不挂载/不运行粒子，走 CSS 按压反馈
 *   - 生命周期：按钮从 DOM 移除时自动取消 rAF（isConnected 检测）+ 释放引用
 *   - 单实例：同一时刻仅当前悬停按钮运行动画
 */
function initGlowParticles(container?: ParentNode | HTMLElement | null): void {
  // 纯触屏设备 / 减少动态效果 → 完全不运行 Canvas 粒子（CSS 已处理按压反馈）
  const canParticle = supportsFinePointer() && !prefersReducedMotion();

  // 容器：默认主根 rootEl；弹窗等动态挂载节点可传入自身容器（如 portal / modal root）
  const scope: ParentNode = (container || rootEl) as ParentNode;

  // 幂等：给尚无粒子层的「需粒子」按钮补挂 canvas（仅精准指针设备才挂，触屏连 canvas 都不留）
  // 需粒子 = data-particle="on"，或 data-particle="auto" 且变体为 primary / nav。
  // filter / secondary / danger / ghost 一律不挂 canvas（filter 小尺寸放粒子会遮字显挤）。
  if (canParticle) {
    scope.querySelectorAll<HTMLElement>('.gradient-glow-btn').forEach((btn) => {
      if (btn.dataset.particle === 'off') return;
      const wantsParticle =
        btn.dataset.particle === 'on' ||
        btn.dataset.variant === 'primary';
      if (!wantsParticle) return;
      if (btn.querySelector('.particle-layer')) return;
      const cv = document.createElement('canvas');
      cv.className = 'particle-layer';
      cv.setAttribute('aria-hidden', 'true');
      btn.insertBefore(cv, btn.firstChild);
    });
  }

  const buttons = scope.querySelectorAll<HTMLElement>('.gradient-glow-btn');
  buttons.forEach((btn) => {
    if (__taskParticleBound.has(btn)) return;
    __taskParticleBound.add(btn);

    const cv = btn.querySelector<HTMLCanvasElement>('.particle-layer');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    const start = () => {
      if (!canParticle) return; // 触屏 / 减少动效：不启动
      if (!btn.isConnected) return; // 已移除：不启动
      // 若自身已有在跑的粒子循环，先停掉防止重复启动僵尸 rAF
      if (__taskParticleState.has(cv)) stop();
      // 同一时刻只允许一个按钮运行，先停掉上一个
      if (__activeParticleBtn && __activeParticleBtn !== btn) {
        stopButton(__activeParticleBtn);
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = btn.clientWidth;
      const h = btn.clientHeight;
      if (!w || !h) return;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = Math.min(32, Math.max(18, Math.round(w * h * 0.012))); // 轻量上限 32，避免 hover 掉帧

      const pts: any[] = [];
      for (let i = 0; i < count; i++) {
        const c = __taskParticlePalette[(Math.random() * __taskParticlePalette.length) | 0];
        pts.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: Math.random() * 1.1 + 0.35,
          vx: (Math.random() - 0.5) * 0.28,
          vy: (Math.random() - 0.5) * 0.28,
          wob: Math.random() * 0.6 + 0.18,
          wph: Math.random() * Math.PI * 2,
          a: Math.random() * 0.5 + 0.4,
          ph: Math.random() * Math.PI * 2,
          cr: c[0], cg: c[1], cb: c[2],
        });
      }

      const loop = () => {
        // 按钮已从 DOM 移除 → 自毁：清空画布、释放引用、停 rAF
        if (!btn.isConnected) {
          const rec = __taskParticleState.get(cv);
          if (rec) { window.cancelAnimationFrame(rec.raf); __taskParticleState.delete(cv); }
          if (__activeParticleBtn === btn) __activeParticleBtn = null;
          ctx.clearRect(0, 0, cv.width, cv.height);
          return;
        }
        ctx.clearRect(0, 0, w, h);
        for (const p of pts) {
          p.wph += p.wob * 0.06;
          p.x += p.vx + Math.sin(p.wph) * 0.12;
          p.y += p.vy + Math.cos(p.wph * 1.3) * 0.12;
          p.ph += 0.035;
          if (p.y < -2) p.y = h + 2;
          if (p.y > h + 2) p.y = -2;
          if (p.x < -2) p.x = w + 2;
          if (p.x > w + 2) p.x = -2;
          const tw = 0.55 + 0.45 * Math.sin(p.ph);
          ctx.fillStyle = `rgba(${p.cr},${p.cg},${p.cb},${(p.a * tw).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, 6.2832);
          ctx.fill();
        }
        const rec = __taskParticleState.get(cv);
        if (rec) rec.raf = window.requestAnimationFrame(loop);
      };

      __taskParticleState.set(cv, { raf: window.requestAnimationFrame(loop), pts, w, h });
      __activeParticleBtn = btn;
    };

    const stop = () => {
      const rec = __taskParticleState.get(cv);
      if (rec) {
        window.cancelAnimationFrame(rec.raf);
        __taskParticleState.delete(cv);
      }
      if (__activeParticleBtn === btn) __activeParticleBtn = null;
      ctx.clearRect(0, 0, cv.width, cv.height);
    };

    btn.addEventListener('mouseenter', start);
    btn.addEventListener('focusin', () => {
      try { if (btn.matches(':focus-visible')) start(); } catch (_) {}
    });
    btn.addEventListener('mouseleave', stop);
    btn.addEventListener('blur', stop);
    // 仅触屏短暂接触时立即停掉，桌面鼠标点击保持悬停粒子不中断
    btn.addEventListener('pointerdown', (ev: PointerEvent) => {
      if (ev.pointerType !== 'mouse') stop();
    });
  });
}

/** 停掉某按钮的粒子动画（供单实例切换复用） */
function stopButton(btn: HTMLElement): void {
  const cv = btn.querySelector<HTMLCanvasElement>('.particle-layer');
  if (!cv) return;
  const rec = __taskParticleState.get(cv);
  if (rec) {
    window.cancelAnimationFrame(rec.raf);
    __taskParticleState.delete(cv);
  }
  const ctx = cv.getContext('2d');
  ctx?.clearRect(0, 0, cv.width, cv.height);
  if (__activeParticleBtn === btn) __activeParticleBtn = null;
}

let _postDrawRafId: number | null = null;
function draw(restore=false){
  drawCore(restore);
  syncDecomposePortal();
  syncAnnualEditorPortal();
  syncCapturePortal();
  // 创作空间字数统计：重绘/切换手稿后实时刷新
  try { updateStudioWordCount(rootEl); } catch (_) {}
  // 将非首帧必需的几何测量与粒子绑定延后到下一帧，避免点击导航栏时触发同步强制回流
  if (_postDrawRafId !== null) cancelAnimationFrame(_postDrawRafId);
  _postDrawRafId = requestAnimationFrame(() => {
    _postDrawRafId = null;
    syncCaptureModalOffset();
    initGlowParticles();
  });
}

/**
 * 年目标弹窗「搬家」到根节点（平板端）
 * ----------------------------------------------------------------------------
 * 问题：新建 / 编辑年度目标这段 HTML 原本渲染在
 *   #main > .pixel-flow-wrap > … > .annual-map-v4-workspace > .annual-map-v4-rail 里面，
 * 遮罩 .annual-editor-backdrop 虽然写的是 position:fixed;inset:0，却被这个深层容器
 * 关在里面（层叠上下文 + 容器自身的尺寸/裁剪），表现就是：
 *   · 侧栏、顶栏根本没被模糊，还是清晰的；
 *   · 遮罩只盖住弹窗所在那一小块，弹窗下面露出一条原色底带（就是「多出来的一块」）。
 * 对照「编辑待办」弹窗（.sb-mobile-edit-sheet）：它是 target:document.body 挂到 <body> 下的，
 * 所以遮罩天然铺满整屏、顶栏侧栏一起糊掉，下面也不会露出底带。
 * 做法：把遮罩和弹窗本体挂到 .istarry-v5-root 这一层（与待办卡同级），
 * 所有点击/提交/拖拽都是委托在 rootEl 上的，事件照样冒泡，行为不变。
 * 注意：#main 每次重绘都会重建这两个节点，所以要先把上一次挂到根部的副本清掉。
 */
function syncAnnualEditorPortal(): void {
  if (!document.body.classList.contains("sb-tablet-mode")) return;
  const kids = Array.from(rootEl.children) as HTMLElement[];
  let host = kids.find((el) => el.classList?.contains("annual-editor-portal")) || null;
  const panel = rootEl.querySelector<HTMLElement>("#main .annual-map-v4-editor[open][data-modal-editor='1']");
  const backdrop = rootEl.querySelector<HTMLElement>("#main .annual-editor-backdrop");
  // 弹窗已关：把上一帧挂到根部的容器整个收掉
  if (!panel || !backdrop) {
    host?.remove();
    return;
  }
  // 正在输入就别动 DOM，避免把焦点 / 软键盘弄没。
  // 若焦点在「已经搬到根部的那份」里，就把 #main 这次重绘出来的空壳扔掉（否则屏幕上会出现两个弹窗）；
  // 若焦点刚落在 #main 那份里，则先不搬，等下一次渲染再说。
  if (host && document.activeElement && host.contains(document.activeElement)) {
    panel.remove();
    backdrop.remove();
    return;
  }
  if (document.activeElement && panel.contains(document.activeElement)) return;
  if (!host) {
    host = document.createElement("div");
    // 保留 .annual-map-v4 这层「血统」：很多颜色/字体规则是写在 .annual-map-v4 下面的，
    // 直接搬到根部会丢；display:contents 让它不生成盒子，只做选择器载体。
    host.className = "annual-editor-portal annual-map-v4";
  } else {
    host.replaceChildren();
  }
  rootEl.appendChild(host); // 放到最后一个，保证盖在卡片之上
  host.appendChild(backdrop);
  host.appendChild(panel);
}
// 平板弹窗（新建灵感 / 新建年度目标）：让其真正居中于「内容区」而非整个视口（左侧导航会让内容区偏右）。
// 计算内容区中心相对视口中心的水平偏移，写入 CSS 变量，供弹窗定位使用。
// 弹窗居中偏移统一由 modal-shell 组件计算（--modal-center-dx），这里只做转发
function syncCaptureModalOffset(){
  syncModalCenterOffset();
}

/**
 * 把一个「占满全屏的弹窗容器」在右侧内容区里水平居中。
 * 做法：容器本身是 flex 居中，把左右内边距改成「内容区左边界 / 视口右边界」，
 * 内容盒就等于内容区，居中结果自然落在内容区中线上。
 * 比 CSS 变量靠谱：导航栏宽度、分屏、横竖版切换都是实测值，不会算错或漏执行。
 */
function centerLayerInContentBox(layer: HTMLElement | null): void {
  if (!layer) return;
  try {
    const content = rootEl.querySelector<HTMLElement>(".pixel-inner-container")
      || document.querySelector<HTMLElement>(".pixel-inner-container");
    const vw = document.documentElement.clientWidth || window.innerWidth;
    if (!content || !vw) return;
    const r = content.getBoundingClientRect();
    if (r.width < 160 || r.width > vw + 2) return;
    // 用 important：平板 CSS 里写死了 padding:… 16px 16px !important，普通内联会被压掉
    // 两侧各留 14px 呼吸位，左右同时加，不影响居中
    layer.style.setProperty("padding-left", `${Math.max(8, Math.round(r.left) + 14)}px`, "important");
    layer.style.setProperty("padding-right", `${Math.max(8, Math.round(vw - r.right) + 14)}px`, "important");
  } catch (_) {}
}

let captureCenterHooked = false;
let cleanupCaptureCenter: (() => void) | null = null;

/**
 * 灵感创作「新建 / 编辑」弹窗（平板端）搬到根节点。
 * ----------------------------------------------------------------------------
 * 与年目标弹窗同一个病根：这段 HTML 渲染在 `#main > .wp-capture-wrap > .capture-page` 里面，
 * 遮罩 `.capture-modal-backdrop` 虽然写着 position:fixed;inset:0，却被 #main 这一层的
 * 滚动 / 层叠上下文关住 —— 结果顶栏、侧栏不模糊，弹窗下方还露出原色底带。
 * 待办编辑卡（.sb-mobile-edit-sheet）是挂到 body 上的，所以它天生没这问题。
 * 做法：把遮罩连同弹窗整体搬到 .istarry-v5-root 的最后，和年目标弹窗一样处理。
 * 事件仍然冒泡到 rootEl，点击 / 保存 / 拖拽都不受影响。
 */
function syncCapturePortal(): void {
  if (!document.body.classList.contains("sb-tablet-mode")) return;

  if (!captureCenterHooked) {
    captureCenterHooked = true;
    const recenter = () => {
      const el = Array.from(rootEl.children).find(
        (c) => c.classList?.contains("capture-modal-backdrop"),
      ) as HTMLElement | undefined;
      centerLayerInContentBox(el || null);
    };
    window.addEventListener("resize", recenter);
    window.addEventListener("orientationchange", recenter);
    cleanupCaptureCenter = () => {
      window.removeEventListener("resize", recenter);
      window.removeEventListener("orientationchange", recenter);
      captureCenterHooked = false;
    };
  }

  const atRoot = Array.from(rootEl.children).find(
    (el) => el.classList?.contains("capture-modal-backdrop"),
  ) as HTMLElement | undefined;
  const fresh = rootEl.querySelector<HTMLElement>("#main .capture-modal-backdrop");

  // 弹窗已关：把上一帧搬到根部的副本收掉
  if (!fresh) {
    atRoot?.remove();
    return;
  }
  // 正在输入就别动 DOM，避免把焦点 / 软键盘弄没；
  // 这时 #main 里那份是本次重绘出来的空壳，直接扔掉，保留根部正在编辑的那份。
  if (atRoot && document.activeElement && atRoot.contains(document.activeElement)) {
    fresh.remove();
    centerLayerInContentBox(atRoot);
    return;
  }
  atRoot?.remove();
  rootEl.appendChild(fresh); // 放到最后，保证盖在顶栏 / @侧栏之上
  requestAnimationFrame(() => centerLayerInContentBox(fresh));
  window.setTimeout(() => centerLayerInContentBox(fresh), 180);
}

function drawCore(restore=false){
  try {
    derivePlanProgress();
    if(st.hiddenModules?.workbench && st.page!=='zhiku' && st.page!=='settings') st.page='zhiku';
    if(st.hiddenModules?.library && st.page==='zhiku') st.page='home';
    if(st.page!=='home'&&!PAGE_META[st.page]&&st.page!=='zhiku') st.page='home';
    rootEl.classList.toggle('zhiku-active', st.page === 'zhiku');
    st.layout = 'pixel';
    if(!st.skin) st.skin = 'auto';
    rootEl.dataset.layout = st.layout;
    rootEl.dataset.skin = st.skin==='auto' ? st.layout : st.skin;
    rootEl.parentElement?.setAttribute('data-riyue-theme', rootEl.dataset.skin);
    rootEl.dataset.mixed = st.skin!=='auto' && st.skin!==st.layout ? '1' : '0';
    rootEl.dataset.page = st.page || 'home';
    const effNav = effectiveNavPos();
    rootEl.dataset.navPos = effNav;
    rootEl.dataset.navCollapsed = st.navCollapsed ? '1' : '0';
    rootEl.dataset.wideMode = st.workbenchWideMode || 'golden';
    rootEl.querySelectorAll<HTMLElement>('[data-set-nav]').forEach(btn=>{
      btn.classList.toggle('active', btn.dataset.setNav === effNav);
    });
    const colBtn = rootEl.querySelector<HTMLElement>('[data-toggle-nav-collapse]');
    if(colBtn){
      colBtn.classList.toggle('is-collapsed', !!st.navCollapsed);
      colBtn.title = st.navCollapsed ? '展开导航栏' : '折叠导航栏';
      setSafeHtml(colBtn, st.navCollapsed
        ? '<svg class="icon-nav-collapse" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="2.5" x2="3" y2="13.5"/><polyline points="8,4.5 12,8 8,11.5"/></svg>'
        : '<svg class="icon-nav-collapse" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="2.5" x2="3" y2="13.5"/><polyline points="12,4.5 8,8 12,11.5"/></svg>');
    }
    rootEl.querySelectorAll('.pixel-nav-group .nav-btn').forEach((btn: any) => {
      const setActive = (on: boolean) => { btn.classList.toggle('active', on); btn.classList.toggle('is-active', on); if (on) btn.setAttribute('aria-pressed', 'true'); else btn.removeAttribute('aria-pressed'); };
      if(btn.hasAttribute('data-home')) setActive(st.page === 'home');
      else if(btn.dataset.panel === 'plans') setActive(st.page === 'plans');
      else if(btn.dataset.panel === 'quadrant') setActive(st.page === 'quadrant');
      else if(btn.dataset.panel === 'finance') setActive(st.page === 'finance');
      else if(btn.dataset.panel === 'capture') setActive(st.page === 'capture');
      else if(btn.dataset.panel === 'trash') setActive(st.page === 'trash');
      else if(btn.dataset.panel) setActive(st.page === btn.dataset.panel);
      else if(btn.hasAttribute('data-zhiku-mode')) setActive(st.page === 'zhiku' && (st.zhikuMode || 'home') === btn.dataset.zhikuMode);
    });
    const pos = restore ? (st.page==='home' ? (st.scrolls[st.layout]||0) : 0) : rootEl.scrollTop;
    const currentSkyHeight = [140, 170, 210, 250].includes(st.skyBannerHeight) ? st.skyBannerHeight : 140;
    rootEl.style.setProperty('--pixel-sky-height', `${currentSkyHeight}px`);
    const mainEl = $('#main') as HTMLElement | null;
    if(mainEl) {
      const isZhikuPage = st.page === 'zhiku';
      const existingZhikuWorkspace = mainEl.querySelector<HTMLElement>('.zhiku-workspace');
      const existingFlowWrap = mainEl.querySelector<HTMLElement>('.pixel-flow-wrap');
      const bodySlot = mainEl.querySelector<HTMLElement>('#pixelBodySlot');
      const skyStage = mainEl.querySelector<HTMLElement>('.pixel-sky-stage');

      const expectedNavVisSig = [
        st.hiddenModules?.workbench ? 'W0' : 'W1',
        st.hiddenModules?.library ? 'L0' : 'L1',
        Object.keys(st.hiddenSubModules || {}).filter(k => st.hiddenSubModules[k]).sort().join(','),
      ].join('|');
      const navMatchesHiddenModules = (container: Element | null) => {
        if (!container) return false;
        const hasWb = !!container.querySelector('.pixel-nav-group[data-nav-group="workbench"]');
        const hasLib = !!container.querySelector('.pixel-nav-group[data-nav-group="library"]');
        if (hasWb !== !st.hiddenModules?.workbench || hasLib !== !st.hiddenModules?.library) return false;
        const firstGroup = container.querySelector<HTMLElement>('.pixel-nav-group[data-nav-vis-sig]');
        return !!firstGroup && firstGroup.dataset.navVisSig === expectedNavVisSig;
      };

      if (isZhikuPage && existingZhikuWorkspace) {
        // Fast-path for Zhiku: in-place navigation rail/topbar update without tearing down Zhiku DOM!
        // Preserves active book details, chapter scroll positions, and current tabs 100%!
        const currentRail = existingZhikuWorkspace.querySelector<HTMLElement>('.zhiku-pixel-rail');
        const currentTopNav = existingZhikuWorkspace.querySelector<HTMLElement>('.zhiku-top-nav');
        if (effNav === 'top') {
          currentRail?.remove();
          if (!currentTopNav) {
            const wpBody = existingZhikuWorkspace.querySelector<HTMLElement>('.wp-body');
            if (wpBody) {
              const tempNav = document.createElement('div');
              setSafeHtml(tempNav, `<nav class="glow-card zhiku-top-nav" data-variant="section" aria-label="工作台主导航"><div class="nav-strip-box">${renderPixelNavItems()}</div></nav>`);
              if (tempNav.firstElementChild) wpBody.prepend(tempNav.firstElementChild);
            }
          } else {
            currentTopNav.classList.add('glow-card');
            currentTopNav.dataset.variant = 'section';
            if (!currentTopNav.querySelector('.pixel-nav-group') || !navMatchesHiddenModules(currentTopNav)) {
              const strip = currentTopNav.querySelector<HTMLElement>('.nav-strip-box');
              if (strip) setSafeHtml(strip, renderPixelNavItems());
              else setSafeHtml(currentTopNav, `<div class="nav-strip-box">${renderPixelNavItems()}</div>`);
            } else if (!currentTopNav.querySelector('.nav-strip-box')) {
              setSafeHtml(currentTopNav, `<div class="nav-strip-box">${renderPixelNavItems()}</div>`);
            }
          }
        } else {
          currentTopNav?.remove();
          if (st.navCollapsed) {
            currentRail?.remove();
          } else {
            const wantSide = st.navPos === 'right' ? 'is-right' : 'is-left';
            const railMatches = !!currentRail && currentRail.classList.contains(wantSide) && !currentRail.classList.contains('is-collapsed');
            if (!railMatches) {
              const targetRailHtml = renderZhikuRail();
              if (currentRail) {
                replaceWithSafeHtml(currentRail, targetRailHtml);
              } else {
                const temp = document.createElement('div');
                setSafeHtml(temp, targetRailHtml);
                if (temp.firstElementChild) existingZhikuWorkspace.prepend(temp.firstElementChild);
              }
            } else if (currentRail && !navMatchesHiddenModules(currentRail)) {
              const zRailMenu = currentRail.querySelector<HTMLElement>('.pixel-rail-menu');
              if (zRailMenu) setSafeHtml(zRailMenu, renderPixelNavItems());
            }
          }
        }
        existingZhikuWorkspace.querySelectorAll('.pixel-nav-group .nav-btn').forEach((btn: any) => {
          const on = btn.dataset.zhikuMode ? (btn.dataset.zhikuMode === (st.zhikuMode || 'home')) : false;
          btn.classList.toggle('active', on);
          btn.classList.toggle('is-active', on);
          if (on) btn.setAttribute('aria-pressed', 'true'); else btn.removeAttribute('aria-pressed');
        });
      } else if (!isZhikuPage && st.layout === 'pixel' && existingFlowWrap && bodySlot && skyStage && existingFlowWrap.dataset.navMode === effNav && existingFlowWrap.dataset.navCollapsed === (st.navCollapsed ? '1' : '0')) {
        // Fast-path: in-place DOM update without tearing down .pixel-sky-stage!
        // Goku's DOM element and running animation remain 100% untouched and smooth!
        const isSkyHidden = st.showSkyBanner === false;
        const effectiveSkyHeight = isSkyHidden ? 0 : currentSkyHeight;
        existingFlowWrap.style.setProperty('--pixel-sky-height', `${effectiveSkyHeight}px`);
        existingFlowWrap.dataset.skyHidden = isSkyHidden ? '1' : '0';
        skyStage.style.setProperty('--pixel-sky-height', `${effectiveSkyHeight}px`);
        if (isSkyHidden) {
          setCssPropImportant(skyStage, 'display', 'none', 'important');
        } else {
          skyStage.style.removeProperty('display');
          skyStage.style.height = `${effectiveSkyHeight}px`;
        }
        skyStage.classList.toggle('is-hidden', isSkyHidden);
        skyStage.classList.remove('is-collapsed');

        setSafeHtml(bodySlot, renderPixelBody(st));

        // Update nav active states and badges
        const syncNavActiveClasses = (menuEl: Element | null) => {
          if (!menuEl) return;
          const cur = st.page || 'home';
          menuEl.querySelectorAll<HTMLElement>('.nav-btn').forEach(btn => {
            const on = btn.hasAttribute('data-home')
              ? (cur === 'home')
              : btn.dataset.panel
                ? (cur === btn.dataset.panel)
                : btn.dataset.zhikuMode
                  ? (cur === 'zhiku' && (st.zhikuMode || 'home') === btn.dataset.zhikuMode)
                  : false;
            btn.classList.toggle('active', on);
            btn.classList.toggle('is-active', on);
            if (on) btn.setAttribute('aria-pressed', 'true'); else btn.removeAttribute('aria-pressed');
          });
        };
        const railMenu = existingFlowWrap.querySelector('.pixel-rail-menu');
        const navStrip = existingFlowWrap.querySelector('.pixel-nav-center-row .nav-strip-box');
        if (railMenu && railMenu.querySelector('.pixel-nav-group') && navMatchesHiddenModules(railMenu)) {
          syncNavActiveClasses(railMenu);
        } else if (railMenu) {
          setSafeHtml(railMenu, renderPixelNavItems());
        }
        if (navStrip && navStrip.querySelector('.pixel-nav-group') && navMatchesHiddenModules(navStrip)) {
          syncNavActiveClasses(navStrip);
        } else if (navStrip) {
          setSafeHtml(navStrip, renderPixelNavItems());
        }

        // Sync Sidebar Rail elements (Goku & Pocket Watch)
        const railBox = existingFlowWrap.querySelector('.pixel-rail-box');
        if (railBox) {
          const gokuSlab = railBox.querySelector('.nav-dragon-goku-slab');
          if (st.showSidebarGoku === false || st.navCollapsed) {
            gokuSlab?.remove();
          } else if (!gokuSlab && !st.navCollapsed) {
            const temp = document.createElement('div');
            setSafeHtml(temp, `
              <div class="nav-dragon-goku-slab" draggable="false">
                <div class="nav-goku-aura-wrap" data-wukong-interact="1" draggable="false">
                  <img class="nav-goku-img" src="${GOKU_NIMBUS_BASE64}" alt="七龙珠 · 孙悟空驾筋斗云" decoding="sync" draggable="false" />
                </div>
              </div>
            `);
            const menu = railBox.querySelector('.pixel-rail-menu');
            if (menu && temp.firstElementChild) {
              menu.insertAdjacentElement('afterend', temp.firstElementChild);
            }
          }

          // 折叠态是 .nav-mini-watch-icon，展开态是 .nav-dragon-pocket-watch-slab：类型不符或重复的一律先清掉，避免每次同步都追加一个时钟
          const wantWatchSel = st.navCollapsed ? '.nav-mini-watch-icon' : '.nav-dragon-pocket-watch-slab';
          const staleWatchSel = st.navCollapsed ? '.nav-dragon-pocket-watch-slab' : '.nav-mini-watch-icon';
          railBox.querySelectorAll(staleWatchSel).forEach(el => el.remove());
          railBox.querySelectorAll(wantWatchSel).forEach((el, idx) => { if (idx > 0) el.remove(); });
          const watchSlab = railBox.querySelector(wantWatchSel);
          if (st.showSidebarClock === false) {
            watchSlab?.remove();
          } else if (!watchSlab) {
            const d = new Date();
            const dateStr = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')} ${['周日','周一','周二','周三','周四','周五','周六'][d.getDay()]}`;
            const liveTimeStr = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
            const curWatchMs = d.getMilliseconds();
            const curWatchSec = d.getSeconds() + curWatchMs / 1000;
            const curWatchMin = d.getMinutes() + curWatchSec / 60;
            const curWatchHour = (d.getHours() % 12) + curWatchMin / 60;
            const initSecDeg = (curWatchSec * 6).toFixed(1);
            const initMinDeg = (curWatchMin * 6).toFixed(1);
            const initHourDeg = (curWatchHour * 30).toFixed(1);

            const watchHtml = st.navCollapsed
              ? renderPixelMiniWatch(initHourDeg, initMinDeg, initSecDeg)
              : renderPixelPocketWatch(dateStr, liveTimeStr, initHourDeg, initMinDeg, initSecDeg);
            const temp = document.createElement('div');
            setSafeHtml(temp, watchHtml);
            if (temp.firstElementChild) railBox.appendChild(temp.firstElementChild);
          }
        }

        // Sync Sky Flying Goku
        const skyGoku = skyStage.querySelector('.sky-flying-goku-corridor');
        if (st.showSkyFlyingGoku === false) {
          skyGoku?.remove();
        } else if (!skyGoku) {
          const gokuElapsedSec = (Date.now() - gokuSkyEpoch) / 1000;
          const gokuCycle = Math.floor(gokuElapsedSec / GOKU_FLIGHT_CYCLE);
          const gokuDelaySec = (gokuElapsedSec % GOKU_FLIGHT_CYCLE).toFixed(2);
          const gokuSkyTop = SAFE_GOKU_SKY_TOPS[Math.abs(gokuCycle) % SAFE_GOKU_SKY_TOPS.length];

          const temp = document.createElement('div');
          setSafeHtml(temp, `
            <div class="sky-flying-goku-corridor ${gokuFliesFromRight(gokuCycle) ? 'is-reverse' : ''}" style="top:${gokuSkyTop}px;animation-delay:-${gokuDelaySec}s;" data-wukong-sky-corridor="1" data-flight-cycle="${gokuCycle}">
              <div class="sky-flying-goku-inner" data-wukong-sky-interact="1">
                <img class="sky-flying-goku-img" src="${GOKU_NIMBUS_BASE64}" alt="晴空筋斗云孙悟空" draggable="false" />
              </div>
            </div>
          `);
          const celestial = skyStage.querySelector('.sky-celestial-cluster');
          if (celestial && temp.firstElementChild) {
            celestial.insertAdjacentElement('beforebegin', temp.firstElementChild);
          } else if (temp.firstElementChild) {
            skyStage.appendChild(temp.firstElementChild);
          }
        }

        // Check if sky stage period / weather changed
        const now = new Date();
        const hour = now.getHours();
        const effectivePeriod = getEffectiveSkyPeriod(hour, st.skyPeriodOverride);
        const effectiveWeather = getEffectiveSkyWeather(st.skyWeatherOverride, st.realWeather);

        const skyData = buildPixelSky(effectivePeriod, effectiveWeather, st.realWeather);
        syncTopbarSkyChip(skyData);
        if (skyStage.dataset.period !== effectivePeriod || skyStage.dataset.weather !== effectiveWeather) {
          skyStage.className = `pixel-sky-stage ${skyData.skyClass}`;
          skyStage.style.background = skyData.skyBg;
          skyStage.dataset.period = effectivePeriod;
          skyStage.dataset.weather = effectiveWeather;

          const oldSvg = skyStage.querySelector('.sky-svg-decor');
          if (oldSvg) {
            const temp = document.createElement('div');
            setSafeHtml(temp, skyData.skySvg);
            if (temp.firstElementChild) oldSvg.replaceWith(temp.firstElementChild);
          }
          const oldWeather = skyStage.querySelector('.sky-weather-layer');
          if (skyData.weatherHtml) {
            const temp = document.createElement('div');
            setSafeHtml(temp, skyData.weatherHtml);
            const newEl = temp.firstElementChild;
            if (newEl) {
              if (oldWeather) {
                oldWeather.replaceWith(newEl);
              } else {
                const svgDecor = skyStage.querySelector('.sky-svg-decor');
                if (svgDecor && svgDecor.nextSibling) {
                  skyStage.insertBefore(newEl, svgDecor.nextSibling);
                } else {
                  skyStage.prepend(newEl);
                }
              }
            }
          } else if (oldWeather) {
            oldWeather.remove();
          }
          const cluster = skyStage.querySelector('.sky-celestial-cluster');
          if (cluster) {
            setSafeHtml(cluster, `
              ${skyData.celestialHtml ? `
                <div class="sky-celestial-wrap">
                  ${skyData.celestialHtml}
                </div>
              ` : ''}
            `);
          }
          const words = skyStage.querySelector('.sky-words');
          if (words) {
            setSafeHtml(words, `
              <div class="sky-kicker">${skyData.skyKicker}</div>
              <div class="sky-poem">${skyData.skyPoem}</div>
            `);
          }
        }

        // Update Sky Station popover if needed
        const oldBackdrop = existingFlowWrap.querySelector('#skyStationBackdrop') || rootEl.querySelector('#skyStationBackdrop') || document.querySelector('#skyStationBackdrop');
        const oldPopover = existingFlowWrap.querySelector('#skyStationPopover') || rootEl.querySelector('#skyStationPopover') || document.querySelector('#skyStationPopover');
        if (st.skyStationOpen) {
          if (!oldPopover) {
            const newPopoverHtml = renderSkyStationPopover(st, effectivePeriod, effectiveWeather, hour);
            const temp = document.createElement('div');
            setSafeHtml(temp, newPopoverHtml);
            while (temp.firstElementChild) {
              existingFlowWrap.appendChild(temp.firstElementChild);
            }
          } else {
            // Already mounted: update in place without re-animating or screen flashing
            syncSkyStationPopoverInPlace(st);
          }
        } else {
          oldBackdrop?.remove();
          oldPopover?.remove();
          rootEl.querySelectorAll('#skyStationPopover, #skyStationBackdrop').forEach(el => el.remove());
          document.querySelectorAll('#skyStationPopover, #skyStationBackdrop').forEach(el => el.remove());
        }

        // Preserve the same animated node on ordinary redraws. Replacing an
        // opacity:0 widget on each click restarted its animation and flashed.
        const newDragonHtml = renderPixelFloatingWidget(st);
        const existingDragon = rootEl.querySelector('#pixelDragonWidget');
        if (!newDragonHtml) {
          existingDragon?.remove();
        } else if (existingDragon) {
          const temp = document.createElement('div');
          setSafeHtml(temp, newDragonHtml);
          const nextDragon = temp.firstElementChild as HTMLElement | null;
          if (nextDragon && existingDragon.getAttribute('data-dragon-view-key') === nextDragon.dataset.dragonViewKey) {
            existingDragon.className = nextDragon.className;
            const nextRing = nextDragon.querySelector<HTMLElement>('.pixel-dragon-ring-val');
            const ring = existingDragon.querySelector<HTMLElement>('.pixel-dragon-ring-val');
            if (ring && nextRing) ring.style.strokeDashoffset = nextRing.style.strokeDashoffset;
            existingDragon.querySelector('.pixel-dragon-ball')?.classList.toggle('is-focusing', !!st.timer.running);
            existingDragon.querySelector('.pixel-dragon-ball')?.classList.toggle('is-idle', !st.timer.running);
          } else if (nextDragon) {
            setCssTextSafe(nextDragon, (existingDragon as HTMLElement).style.cssText);
            existingDragon.replaceWith(nextDragon);
          }
        } else {
          const temp = document.createElement('div');
          setSafeHtml(temp, newDragonHtml);
          if (temp.firstElementChild) rootEl.appendChild(temp.firstElementChild);
        }
        syncDragonWidgetPos();
        requestAnimationFrame(() => syncDragonWidgetPos());
        setTimeout(() => syncDragonWidgetPos(), 60);
        if (!st.skyStationOpen) {
          rootEl.querySelectorAll('#skyStationPopover, #skyStationBackdrop').forEach(el => el.remove());
          document.querySelectorAll('#skyStationPopover, #skyStationBackdrop').forEach(el => el.remove());
        }
      } else {
        const retainedDragon = rootEl.querySelector<HTMLElement>(':scope > #pixelDragonWidget');
        const renderFn = designs.pixel;
        const existingHost = mainEl.querySelector('.zhiku-embedded-host') as HTMLElement | null;
        if (existingHost) zhikuHost = existingHost;
        if (zhikuHost?.isConnected) zhikuHost.remove();
        setSafeHtml(mainEl, isZhikuPage ? renderWorkspacePage() : renderFn());
        void rootEl.scrollHeight;
        if (isZhikuPage) {
          const placeholder = mainEl.querySelector('.zhiku-embedded-host') as HTMLElement | null;
          if (placeholder) {
            if (zhikuHost) placeholder.replaceWith(zhikuHost);
            else { zhikuHost = placeholder; mountZhiku(zhikuHost, st.zhikuMode || 'home'); }
          }
        }
        const floatingDragon = mainEl.querySelector('#pixelDragonWidget');
        if (floatingDragon && retainedDragon) {
          floatingDragon.remove();
          rootEl.appendChild(retainedDragon);
        } else if (floatingDragon) {
          rootEl.appendChild(floatingDragon);
        } else if (retainedDragon) {
          rootEl.appendChild(retainedDragon);
        } else {
          const temp = document.createElement('div');
          setSafeHtml(temp, renderPixelFloatingWidget(st));
          if (temp.firstElementChild) rootEl.appendChild(temp.firstElementChild);
        }
        if (!isZhikuPage) {
          const newFlowWrap = mainEl.querySelector<HTMLElement>('.pixel-flow-wrap');
          if (newFlowWrap) newFlowWrap.style.setProperty('--pixel-sky-height', `${currentSkyHeight}px`);
          const newSkyStage = mainEl.querySelector<HTMLElement>('.pixel-sky-stage');
          if (newSkyStage) {
            newSkyStage.style.setProperty('--pixel-sky-height', `${currentSkyHeight}px`);
            newSkyStage.style.height = `${currentSkyHeight}px`;
          }
        }
        syncDragonWidgetPos();
        requestAnimationFrame(() => syncDragonWidgetPos());
        setTimeout(() => syncDragonWidgetPos(), 60);
        if (!st.skyStationOpen) {
          rootEl.querySelectorAll('#skyStationPopover, #skyStationBackdrop').forEach(el => el.remove());
          document.querySelectorAll('#skyStationPopover, #skyStationBackdrop').forEach(el => el.remove());
        }
      }
      // 无论当前处于工作台还是智慧书房（含快速路径），每次渲染后都同步天幕调控台弹窗与顶栏胶囊
      if (!st.skyStationOpen) {
        rootEl.querySelectorAll('#skyStationPopover, #skyStationBackdrop').forEach(el => el.remove());
        document.querySelectorAll('#skyStationPopover, #skyStationBackdrop').forEach(el => el.remove());
      } else {
        const existingPopover = document.querySelector('#skyStationPopover');
        if (!existingPopover) {
          const nowP = new Date();
          const hourP = nowP.getHours();
          const effPeriodP = getEffectiveSkyPeriod(hourP, st.skyPeriodOverride);
          const effWeatherP = getEffectiveSkyWeather(st.skyWeatherOverride, st.realWeather);
          const popHtml = renderSkyStationPopover(st, effPeriodP, effWeatherP, hourP);
          if (popHtml) {
            const temp = document.createElement('div');
            setSafeHtml(temp, popHtml);
            while (temp.firstElementChild) rootEl.appendChild(temp.firstElementChild);
          }
        }
      }
      // 无论当前处于工作台还是智慧书房（含快速路径），每次渲染后都同步天幕调控台弹窗与顶栏胶囊
      if (!st.skyStationOpen) {
        rootEl.querySelectorAll('#skyStationPopover, #skyStationBackdrop').forEach(el => el.remove());
        document.querySelectorAll('#skyStationPopover, #skyStationBackdrop').forEach(el => el.remove());
      } else {
        const existingPopover = document.querySelector('#skyStationPopover');
        if (!existingPopover) {
          const nowP = new Date();
          const hourP = nowP.getHours();
          const effPeriodP = getEffectiveSkyPeriod(hourP, st.skyPeriodOverride);
          const effWeatherP = getEffectiveSkyWeather(st.skyWeatherOverride, st.realWeather);
          const popHtml = renderSkyStationPopover(st, effPeriodP, effWeatherP, hourP);
          if (popHtml) {
            const temp = document.createElement('div');
            setSafeHtml(temp, popHtml);
            while (temp.firstElementChild) rootEl.appendChild(temp.firstElementChild);
          }
        }
      }
      // 无论当前处于工作台还是智慧书房页面，每次渲染后都确保顶栏天气天象胶囊同步刷新
      const topNow = new Date();
      const topPeriod = getEffectiveSkyPeriod(topNow.getHours(), st.skyPeriodOverride);
      const topWeather = getEffectiveSkyWeather(st.skyWeatherOverride, st.realWeather);
      syncTopbarSkyChip(buildPixelSky(topPeriod, topWeather, st.realWeather));
    } else {
      console.error("[iStarry V5] #main element not found in rootEl!");
    }
    mountFlowStatsStrip();
    mountTodoFilterBar();
    mountMemoFilterBar();
    mountHomeTaskList();
    mountHomeMemoList();
    fitHomeTaskList(true);
    fitHomeMemoList(true);
    fitHomeCardHeights();
    setupMobileHomeSwipe();
    setupMobileBottomTabBar();
    syncGokuTravelDistance();
    syncGokuFlight();
    lockPixelSkyHeight();
    syncStudioMarkdownPreview();
    clockQueryCache.clear();
    lastTimerUiKey = '';
    updateClock();
    if(restore) requestAnimationFrame(() => rootEl.scrollTop = pos);
  } catch(err) {
    console.error("[iStarry V5] Error in draw():", err);
    const m = $('#main');
    if(m) setSafeHtml(m, `<div style="padding:30px;color:#ff6688;background:#200a18;border-radius:12px;"><b>渲染出错:</b> ${esc(err?.message || String(err))}<pre>${esc(err?.stack || '')}</pre></div>`);
  }
}
function currentTimer(){return st.timer.running?Math.max(0,Math.ceil((st.timer.endAt-Date.now())/1000)):st.timer.remaining}
let lastTimerUiKey = '';
function tick(){
  if (st.timer.running && currentTimer() <= 0) {
    st.timer.running = false;
    st.timer.endAt = 0;
    st.timer.remaining = st.timer.duration;
    const c = addTodayFocus();
    drawKeep();
    const conf = getFocusThemeConfig(st.focusTheme);
    const goal = getFocusGoal(st.focusTheme);
    toast(conf.toastText(c, goal));
    if (getFocusThemeKey(st.focusTheme) === 'dragonball' && c === 7) { toast('✨ 恭喜集齐七颗龙珠！可以召唤神龙了！'); }
    else if (getFocusThemeKey(st.focusTheme) === 'saiyan' && getSaiyanFocusTotal(st.focusModeStats) === 8) { toast(`🎉 ${conf.celebrationText}`); }
  }
  if (typeof document !== 'undefined' && document.hidden && !st.timer.running) return;
  if (st.page === 'zhiku' && st.showSidebarClock === false && !st.timer.running) return;
  if (st.page !== 'zhiku' && st.showSkyFlyingGoku !== false) syncGokuFlight();
  updateClock();
}
const clockQueryCache = new Map<string, Element[]>();
function clockNodes(selector: string): Element[] {
  let nodes = clockQueryCache.get(selector);
  if (!nodes || nodes.some(node => !node.isConnected)) {
    nodes = Array.from(rootEl.querySelectorAll(selector));
    clockQueryCache.set(selector, nodes);
  }
  return nodes;
}
function updateClock(){
  const setTextIfChanged = (node: Element, value: string) => {
    if (node.textContent !== value) node.textContent = value;
  };
  const v = currentTimer();
  const label = String(Math.floor(v/60)).padStart(2,'0')+':'+String(v%60).padStart(2,'0');
  const d = new Date();

  if (st.showSidebarClock !== false) {
    const curLive = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
    clockNodes('.pixel-clock-time, #pixelLiveClockTime').forEach(el => setTextIfChanged(el, curLive));
    const weekDays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    const curDateStr = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')} ${weekDays[d.getDay()]}`;
    clockNodes('.pixel-clock-date').forEach(el => setTextIfChanged(el, curDateStr));

    const curSec = d.getSeconds();
    const curMin = d.getMinutes() + curSec / 60;
    const curHour = (d.getHours() % 12) + curMin / 60;
    const secDeg = (curSec * 6).toFixed(1);
    const minDeg = (curMin * 6).toFixed(1);
    const hourDeg = (curHour * 30).toFixed(1);

    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    const ss = String(d.getSeconds()).padStart(2, '0');
    const setFlap = (id: string, val: string) => {
      const el = clockNodes(`#${id}`)[0];
      if (el && el.textContent !== val) el.textContent = val;
    };
    setFlap('flipHoursTop', hh);
    setFlap('flipHoursBottom', hh);
    setFlap('flipMinutesTop', mm);
    setFlap('flipMinutesBottom', mm);
    setFlap('flipSecondsTop', ss);
    setFlap('flipSecondsBottom', ss);

    const flipDateEl = clockNodes('.flip-clock-date')[0];
    if (flipDateEl && flipDateEl.textContent !== curDateStr) {
      flipDateEl.textContent = curDateStr;
    }

    clockNodes('#liveWatchHourHand, .live-watch-hour-hand').forEach(el => {
      el.setAttribute('transform', `rotate(${hourDeg})`);
    });
    clockNodes('#liveWatchMinuteHand, .live-watch-minute-hand').forEach(el => {
      el.setAttribute('transform', `rotate(${minDeg})`);
    });
    clockNodes('#liveWatchSecondHand, .live-watch-second-hand').forEach(el => {
      el.setAttribute('transform', `rotate(${secDeg})`);
    });
  }

  const timerUiKey = `${st.page}:${st.timer.running ? 1 : 0}:${v}:${st.timer.duration}:${st.timer.completed || 0}:${getFocusThemeKey(st.focusTheme)}`;
  if (timerUiKey === lastTimerUiKey) return;
  lastTimerUiKey = timerUiKey;
  clockNodes('[data-timer]').forEach(n=>setTextIfChanged(n,label));
  const currentThemeKey = getFocusThemeKey(st.focusTheme);
  const currentThemeConf = getFocusThemeConfig(st.focusTheme);
  const isDragon = currentThemeKey === 'dragonball';

  const altarBadge = clockNodes('.altar-badge')[0];
  if (altarBadge) {
    if (isDragon) {
      setTextIfChanged(altarBadge, st.timer.running ? '全集中 · ドラゴンボール' : getDragonBadge(st.focusModeStats, st.activeDragonView));
    } else {
      setTextIfChanged(altarBadge, st.timer.running ? '全集中 · サイヤ人' : getSaiyanBadge(st.focusModeStats));
    }
    altarBadge.classList.toggle('active', !!st.timer.running);
  }
  const orbMount = clockNodes('.dragon-orb-mount')[0];
  if (orbMount) {
    orbMount.classList.toggle('is-focusing', !!st.timer.running);
  }
  const skyPill = clockNodes('.sky-pill.flow-pill')[0];
  if (skyPill) {
    setTextIfChanged(skyPill, st.timer.running ? `● 正在专注 ${label}` : `今日已专注 ${st.timer.completed || 0} 次`);
    skyPill.classList.toggle('is-focusing', !!st.timer.running);
  }
  clockNodes('[data-timer-toggle]').forEach(n=>{
    if(n.classList.contains('dragon-capsule-play')){
      const icon = n.querySelector('.dragon-capsule-icon') || n;
      setTextIfChanged(icon, st.timer.running ? '⏸' : '▶');
    }else if(n.classList.contains('radar-action-btn')){
      setTextIfChanged(n, st.timer.running ? '⏸ 暂停' : '▶ 聚气');
    }else if(n.classList.contains('pixel-dragon-btn') || n.classList.contains('pixel-vpet-btn')){
      setTextIfChanged(n, st.timer.running?'⏸':'▶');
    }else if(n.classList.contains('altar-btn-ignite')){
      const lbl = n.querySelector('.altar-ignite-label');
      const nextText = st.timer.running ? '暂停' : (v === st.timer.duration ? '开始专注' : '继续专注');
      if (lbl) setTextIfChanged(lbl, nextText);
      n.classList.toggle('is-running', !!st.timer.running);
      const ico = n.querySelector('.altar-ctl-ico');
      const runFlag = st.timer.running ? '1' : '0';
      if (ico && ico.getAttribute('data-run-ico') !== runFlag) {
        ico.setAttribute('data-run-ico', runFlag);
        setSafeHtml(ico, st.timer.running
          ? '<svg viewBox="0 0 16 16" width="13" height="13" fill="currentColor" aria-hidden="true"><rect x="3" y="2.5" width="3.5" height="11" rx="1"/><rect x="9.5" y="2.5" width="3.5" height="11" rx="1"/></svg>'
          : '<svg viewBox="0 0 16 16" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M4.2 2.8a.9.9 0 0 1 1.35-.78l8.1 5.2a.9.9 0 0 1 0 1.56l-8.1 5.2A.9.9 0 0 1 4.2 13.2V2.8z"/></svg>');
      }
    }else{
      setTextIfChanged(n, st.timer.running?'⏸ 暂停':(v===st.timer.duration?'▶ 开始专注':'▶ 继续专注'));
    }
  });
  clockNodes('.dragon-capsule-icon, .dragon-mini-play, .dragon-mini-ctl').forEach(n=>{
    setTextIfChanged(n, st.timer.running?'⏸':'▶');
  });
  const capsule = clockNodes('.pixel-dragon-capsule')[0];
  if(capsule){
    capsule.classList.toggle('is-active', !!st.timer.running);
  }
  const ki = clockNodes('.pixel-dragon-ki')[0];
  if(ki){
    ki.classList.toggle('is-active', !!st.timer.running);
  }
  const dragonBall = clockNodes('.pixel-dragon-ball')[0];
  if(dragonBall){
    dragonBall.classList.toggle('is-focusing', !!st.timer.running);
    dragonBall.classList.toggle('is-idle', !st.timer.running);
  }
  const radarDot = clockNodes('.radar-status-dot')[0];
  if(radarDot){
    radarDot.classList.toggle('active', !!st.timer.running);
  }
  const ringProgress = clockNodes('.pixel-dragon-ring-val')[0] as SVGElement | undefined;
  if(ringProgress){
    const circ = 238.76;
    const dur = st.timer.duration || 900;
    const ratio = Math.max(0, Math.min(1, v / dur));
    ringProgress.style.strokeDashoffset = (circ * (1 - ratio)) + 'px';
  }
  const altarRingProgress = clockNodes('.altar-dragon-ring-val')[0] as SVGElement | undefined;
  if(altarRingProgress){
    const circ = 276.46;
    const dur = st.timer.duration || 900;
    const ratio = Math.max(0, Math.min(1, v / dur));
    altarRingProgress.style.strokeDashoffset = (circ * (1 - ratio)) + 'px';
  }
}
function dragonInteract(){
  const ball = rootEl.querySelector('.pixel-dragon-ball');
  if(ball){
    ball.classList.add('pulse');
    setTimeout(()=>ball.classList.remove('pulse'),450);
  }
  startPause();
  const themeConf = getFocusThemeConfig(st.focusTheme);
  const mins = Math.max(1, Math.round((st.timer.duration || 900) / 60));
  toast(st.timer.running ? `${themeConf.emoji} 全集中 · ${mins} 分钟 ✨` : `${themeConf.emoji} 全集中 · 专注已暂停 ☕`);
}
function startPause(){tick();if(st.timer.running){st.timer.remaining=currentTimer();st.timer.running=false;st.timer.endAt=0}else{st.timer.running=true;st.timer.endAt=Date.now()+st.timer.remaining*1000}save();updateClock()}
function resetTimer(){st.timer.running=false;st.timer.endAt=0;st.timer.remaining=st.timer.duration;save();updateClock();toast('专注已重置')}
function newNote(){st.page='capture';st.captureFilter='all';st.captureModalMode='new';st.editingCaptureId=null;st.selectedCaptureTag='创作';save();draw();if(!document.body.classList.contains('sb-phone-mode')&&!document.body.classList.contains('sb-tablet-mode'))requestAnimationFrame(()=>rootEl.querySelector<HTMLTextAreaElement>('.capture-modal .edit-textarea')?.focus())}

/** 切换前把稿纸里尚未落盘的内容同步回数据（输入法组合中直接点翻页也不会丢字） */
function syncStudioEditorBeforeSwitch(): void {
  clearStudioMultiSelection();
  const body = rootEl.querySelector<HTMLElement>('.capture-studio .studio-paper-body.studio-live-editor');
  const title = rootEl.querySelector<HTMLInputElement>('.capture-studio .studio-paper-title');
  const noteId = body?.getAttribute('data-studio-note') || title?.getAttribute('data-studio-note') || '';
  const note = (st.notes || []).find((item: any) => item.id === noteId);
  if (!note) return;
  let changed = false;
  if (body) {
    try {
      const nextBody = extractPreservedRichHtml(body);
      if (nextBody !== (note.body || '')) {
        note.body = nextBody;
        changed = true;
      }
    } catch (_) {}
  }
  if (title && title.value !== (note.title || '')) {
    note.title = title.value;
    note.titleAuto = false;
    changed = true;
  }
  if (changed) {
    note.updated = Date.now();
  }
}

/**
 * 只重绘创作空间这一张卡片（不走整页 drawKeep）：
 * 列表滚动位置保持，正文编辑区做一次轻量淡入，翻页手感不卡。
 */
function redrawStudioCard(): boolean {
  const current = rootEl.querySelector<HTMLElement>('.capture-studio');
  if (!current) return false;
  const holder = document.createElement('div');
  setSafeHtml(holder, renderCaptureStudioModular(st.notes || [], (st.captureSearchQuery || '').trim().toLowerCase(), getViewContext()));
  const next = holder.firstElementChild as HTMLElement | null;
  if (!next) return false;
  const prevItems = current.querySelector<HTMLElement>('.capture-studio-items');
  const prevList = current.querySelector<HTMLElement>('.capture-studio-list');
  const itemScroll = prevItems ? prevItems.scrollTop : 0;
  const listScroll = prevList ? prevList.scrollTop : 0;
  current.replaceWith(next);
  const nextItems = next.querySelector<HTMLElement>('.capture-studio-items');
  if (nextItems && itemScroll) nextItems.scrollTop = itemScroll;
  const nextList = next.querySelector<HTMLElement>('.capture-studio-list');
  if (nextList && listScroll) nextList.scrollTop = listScroll;
  const editor = next.querySelector<HTMLElement>('.capture-studio-editor');
  if (editor) {
    editor.classList.add('is-note-enter');
    window.setTimeout(() => editor.classList.remove('is-note-enter'), 320);
  }
  // 列表里刚切到的那篇给一次轻微高亮脉冲，让人一眼看到翻到哪儿了
  const selectedItem = next.querySelector<HTMLElement>('.capture-studio-item.is-selected');
  if (selectedItem) {
    selectedItem.classList.add('is-nav-flash');
    window.setTimeout(() => selectedItem.classList.remove('is-nav-flash'), 520);
  }
  return true;
}

/** 手稿库「上一篇 / 下一篇」：按列表显示顺序切换相邻一篇 */
function switchStudioNote(step: 1 | -1): void {
  const items = Array.from(rootEl.querySelectorAll<HTMLElement>('.capture-studio-item[data-select-note]'));
  const ids = items.map(el => el.dataset.selectNote || '').filter(Boolean);
  if (!ids.length) return;
  const editorEl = rootEl.querySelector<HTMLElement>('.capture-studio-editor');
  const editorNoteId = editorEl?.getAttribute('data-note-id') || '';
  const currentId = (st.selectedNote && ids.includes(st.selectedNote))
    ? st.selectedNote
    : (editorNoteId && ids.includes(editorNoteId) ? editorNoteId : ids[0]);
  const currentIdx = Math.max(0, ids.indexOf(currentId));
  const nextId = ids[currentIdx + step];
  if (!nextId) { toast(step > 0 ? '已经是最后一篇手稿' : '已经是第一篇手稿'); return; }
  syncStudioEditorBeforeSwitch();
  st.selectedNote = nextId;
  save();
  if (!redrawStudioCard()) { drawKeep(); return; }
  try { updateStudioWordCount(rootEl); } catch (_) {}
  // 手机端列表在上、稿纸在下：翻页后把正文带到视野里，否则看起来像没反应
  if (document.body.classList.contains('sb-phone-mode')) {
    requestAnimationFrame(() => {
      rootEl.querySelector<HTMLElement>('.capture-studio-editor')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }
}
function linkScheduleToMonthGoal(scheduleId: string, monthGoalId: string): string {
  st.weekPlans = st.weekPlans || [];
  st.monthPlans = st.monthPlans || [];
  const schedule = st.weekPlans.find((s: any) => String(s.id) === String(scheduleId));
  const goal = st.monthPlans.find((g: any) => String(g.id) === String(monthGoalId));
  if (!schedule || !goal) return 'error';
  if (schedule.parentMonthPlanId === goal.id) return 'already';
  if (schedule.due && goal.month && schedule.due.slice(0, 7) !== goal.month) {
    return 'outside-month';
  }
  schedule.parentMonthPlanId = goal.id;
  if (goal.parentYearPlanId) {
    schedule.parentYearPlanId = goal.parentYearPlanId;
  }
  save();
  return 'linked';
}

function renderPlanChartsTab() {
  const today = day(0);
  const monday = getWeekStart(today);
  const sunday = addDays(monday, 6);
  return renderPlanChartsTabView({
    st,
    today,
    monday,
    sunday,
    addDays,
    planYearProgress: (y: any) => planYearProgress(y, st.monthPlans, st.weekPlans),
    esc,
  });
}
function syncTaskToQuadrant(task: any) {
  if (!task || !task.id || !Array.isArray(st.quadrantItems)) return;
  const tid = String(task.id);
  let changed = false;
  for (const qi of st.quadrantItems) {
    if (qi && String(qi.linkedTaskId || '') === tid) {
      if (!!qi.done !== !!task.done) {
        qi.done = !!task.done;
        qi.updatedAt = Date.now();
        changed = true;
      }
    }
  }
  return changed;
}
function renderPlanQuadrantTab(){
  const liveTaskIds = new Set<string>((st.tasks || []).map((t: any) => String(t?.id || '')).filter(Boolean));
  return renderPlanQuadrantTabView({
    items: Array.isArray(st.quadrantItems) ? st.quadrantItems : [],
    liveTaskIds,
    filter: (['all', 'active', 'done'].includes(st.quadrantFilter) ? st.quadrantFilter : 'all') as 'all' | 'active' | 'done',
    inlineAddQuadrant: isValidQuadrantKey(st.quadrantInlineAdd) ? st.quadrantInlineAdd : null,
    editingId: st.editingQuadrantId || null,
    renderTitle: renderCopyTitle,
    glowTag,
  });
}
function refreshQuadrantUi(): boolean {
  let updated = false;
  const fullQuad = rootEl.querySelector<HTMLElement>('.pixel-quadrant-card');
  if (fullQuad) {
    setSafeHtml(fullQuad, renderPlanQuadrantTab());
    updated = true;
  }
  const slideQuad = rootEl.querySelector<HTMLElement>('.mobile-home-quadrant-slab');
  if (slideQuad) {
    setSafeHtml(slideQuad, renderPlanQuadrantTab());
    mobileHomeSwipeCtrl?.syncHeight();
    updated = true;
  }
  return updated;
}
function refreshHomeTaskSlabUi(): boolean {
  const slab = rootEl.querySelector<HTMLElement>('.workbench-todo-slab');
  if (!slab) return false;
  const titleEl = slab.querySelector<HTMLElement>('.slab-tab-title');
  if (titleEl) {
    const activeCnt = (st.tasks || []).filter((t: any) => !t.done && !t.hidden).length;
    titleEl.textContent = `待办事项 (${activeCnt})`;
  }
  const taskHost = slab.querySelector<HTMLElement>('#home-task-list-host');
  if (taskHost) {
    mountHomeTaskList();
    fitHomeTaskList(true);
    mobileHomeSwipeCtrl?.syncHeight();
    return true;
  }
  return false;
}
function refreshHomeMemoSlabUi(): boolean {
  const slab = rootEl.querySelector<HTMLElement>('.workbench-capture-slab');
  if (!slab) return false;
  const titleSpan = slab.querySelector<HTMLElement>('.missions-title > span:last-child');
  if (titleSpan) {
    const visCnt = (st.notes || []).filter((n: any) => !n.hidden).length;
    const prefix = document.body.classList.contains('sb-phone-mode') ? '灵感创作' : '随手记录';
    titleSpan.textContent = `${prefix} (${visCnt})`;
  }
  const memoHost = slab.querySelector<HTMLElement>('#home-memo-list-host');
  if (memoHost) {
    mountHomeMemoList();
    fitHomeMemoList(true);
    mobileHomeSwipeCtrl?.syncHeight();
    return true;
  }
  return false;
}
function refreshFinanceUi(): boolean {
  let updated = false;
  const homeFin = rootEl.querySelector<HTMLElement>('.home-finance-slab');
  if (homeFin) {
    const corners = ['top-left', 'top-right', 'bottom-left', 'bottom-right']
      .map((corner) => `<button type="button" class="altar-corner-toggle is-${corner}" data-toggle-home-finance-collapse title="${st.homeFinanceCollapsed ? '展开支出分类构成' : '折叠支出分类构成'}" aria-label="${st.homeFinanceCollapsed ? '展开支出分类构成' : '折叠支出分类构成'}"></button>`)
      .join('');
    setSafeHtml(homeFin, corners + renderFinancePage({ compact: true }));
    updated = true;
  }
  const fullFin = rootEl.querySelector<HTMLElement>('.pixel-finance-card');
  if (fullFin) {
    setSafeHtml(fullFin, renderFinancePage());
    updated = true;
  }
  const finSlide = rootEl.querySelector<HTMLElement>('.mobile-home-finance-slab');
  if (finSlide) {
    setSafeHtml(finSlide, renderMobileHomeFinanceSlideInner());
    mobileHomeSwipeCtrl?.syncHeight();
    updated = true;
  }
  return updated;
}
function renderFinancePage(opts?: { compact?: boolean }){
  const draftType: FinanceType = (['expense', 'income', 'transfer'].includes(st.financeDraftType) ? st.financeDraftType : 'expense') as FinanceType;
  return renderFinancePageModular({
    records: Array.isArray(st.financeRecords) ? st.financeRecords : [],
    month: st.financeMonth || day(0).slice(0, 7),
    todayStr: day(0),
    filter: (['all', 'expense', 'income', 'transfer'].includes(st.financeFilter) ? st.financeFilter : 'all') as 'all' | 'expense' | 'income' | 'transfer',
    searchQuery: String(st.financeSearchQuery || ''),
    draftType,
    draftCategory: String(st.financeDraftCategory || (draftType === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0])),
    draftAccount: String(st.financeDraftAccount || FINANCE_ACCOUNTS[0]),
    draftToAccount: String(st.financeDraftToAccount || FINANCE_ACCOUNTS[1]),
    monthlyBudget: Number(st.financeMonthlyBudget) || 0,
    editingBudget: !!st.financeEditingBudget,
    accountInitBalances: (st.financeAccountInit && typeof st.financeAccountInit === 'object') ? st.financeAccountInit : {},
    editingAccountName: st.financeEditingAccount || null,
    editingId: st.editingFinanceId || null,
    compact: !!opts?.compact,
    glowTag,
  });
}
function renderPlansPage(){
  const activeTabRaw = ['chart','year','month','week'].includes(st.plansTab) ? st.plansTab : 'month';
  // 图表页签在售卖版/关闭时直接回退到月计划，避免落到空页面
  const activeTab = (activeTabRaw === 'chart' && !FEATURE_PLAN_CHART) ? 'month' : activeTabRaw;
  const weekViewMode = st.weekViewMode === 'table' ? 'table' : 'focus';
  const yearPlans = st.yearPlans || [];
  const monthPlans = st.monthPlans || [];
  const weekPlans = st.weekPlans || [];

  return `
    <div class="wp-plans-container">
      <!-- 计划导航 -->
      <div class="plans-nav-tabs-bar">
        ${FEATURE_PLAN_CHART ? `<button type="button" class="gradient-glow-btn plans-tab-btn ${activeTab==='chart'?'active':''}" data-variant="filter" data-size="sm" data-particle="off" data-plan-tab="chart"><span class="plans-tab-icon">${weekViewIcon('chart')}</span><span class="plans-tab-text">计划图表</span></button>` : ''}
        <button type="button" class="gradient-glow-btn plans-tab-btn ${activeTab==='year'?'active':''}" data-variant="filter" data-size="sm" data-particle="off" data-plan-tab="year">
          <span class="plans-tab-icon">${weekViewIcon('year')}</span>
          <span class="plans-tab-text">年计划</span>
          <span class="plans-tab-count">${yearPlans.length}</span>
        </button>
        <button type="button" class="gradient-glow-btn plans-tab-btn ${activeTab==='month'?'active':''}" data-variant="filter" data-size="sm" data-particle="off" data-plan-tab="month">
          <span class="plans-tab-icon">${weekViewIcon('month')}</span>
          <span class="plans-tab-text">月计划</span>
          <span class="plans-tab-count">${monthPlans.length}</span>
        </button>
        <button type="button" class="gradient-glow-btn plans-tab-btn ${activeTab==='week'&&weekViewMode==='table'?'active':''}" data-variant="filter" data-size="sm" data-particle="off" data-plan-tab="week" data-week-view="table" title="周计划（整周日程总览）">
          <span class="plans-tab-icon">${weekViewIcon('plan')}</span>
          <span class="plans-tab-text">周计划</span>
          <span class="plans-tab-count">${weekPlans.length}</span>
        </button>
        <button type="button" class="gradient-glow-btn plans-tab-btn ${activeTab==='week'&&weekViewMode==='focus'?'active':''}" data-variant="filter" data-size="sm" data-particle="off" data-plan-tab="week" data-week-view="focus" title="单日聚焦视图">
          <span class="plans-tab-icon">${weekViewIcon('focus')}</span>
          <span class="plans-tab-text">单日聚焦</span>
        </button>
      </div>

      <!-- 子页面主区域 -->
      <div class="plans-tab-body">
        ${activeTab === 'chart' ? renderPlanChartsTab() : activeTab === 'year' ? renderYearPlansTab(yearPlans) : activeTab === 'month' ? renderMonthPlansTab(monthPlans, yearPlans) : renderWeekPlansTab(weekPlans, monthPlans)}
      </div>

      <!-- 快速新建月目标模态框 (统一 glowModal 组件，支持 Esc、回车确认与点击空白处关闭) -->
      ${st.monthGoalModalOpen ? `
        <div class="glow-modal-backdrop month-goal-modal-overlay" data-close-month-goal-modal>
          <div class="glow-modal month-goal-modal" data-size="md" role="dialog" aria-modal="true" data-draggable-panel onclick="event.stopPropagation()">
            <div class="glow-modal-head month-goal-modal-head" data-drag-handle>
              <div class="month-goal-modal-title-row">
                <span class="month-goal-badge-icon" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="10"></circle>
                    <circle cx="12" cy="12" r="6"></circle>
                    <circle cx="12" cy="12" r="2"></circle>
                  </svg>
                </span>
                <div class="month-goal-modal-title-text">
                  <h3>新建月度核心冲刺</h3>
                  ${glowTag({ variant: 'warm', size: 'sm', extraClass: 'month-goal-month-tag', label: esc(st.selectedMonth || day(0).slice(0, 7)) })}
                </div>
              </div>
              <button type="button" class="glow-modal-close month-goal-modal-close" data-close-month-goal-modal data-no-drag title="关闭 (Esc)" aria-label="关闭">×</button>
            </div>
            <form data-form="month-goal-quick" class="month-goal-modal-form-wrap">
              <div class="glow-modal-body month-goal-modal-form">
                <label>
                  <span class="modal-field-label">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
                    月度目标内容 / 核心冲刺
                  </span>
                  <input name="title" class="glow-input month-goal-input" placeholder="例：12月赞美之夜 截止12月23日" maxlength="120" required autofocus>
                </label>
                <div class="month-goal-form-row">
                  <label style="flex:1.1;">
                    <span class="modal-field-label">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
                      截止日期
                    </span>
                    <input name="due" class="glow-input month-goal-input" placeholder="例：12月23日 或 本月末" value="本月末">
                  </label>
                  <label style="flex:0.9;">
                    <span class="modal-field-label">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"></path><line x1="7" y1="7" x2="7.01" y2="7"></line></svg>
                      分类领域
                    </span>
                    <select name="category" class="glow-input month-goal-select">
                      ${(() => {
                        const cats = ['重点冲刺', '心智精进', '日常事务', '身心修养'];
                        const wanted = (st.prefillMonthPlan && st.prefillMonthPlan.category) || '重点冲刺';
                        if (!cats.includes(wanted) && wanted) cats.unshift(wanted);
                        return cats.map((cat: string) => `<option value="${cat}" ${cat === wanted ? 'selected' : ''}>${cat}</option>`).join('');
                      })()}
                    </select>
                  </label>
                </div>
              </div>
              <div class="glow-modal-foot month-goal-modal-actions">
                <span class="month-goal-key-hint">按 <b>Enter ↵</b> 快速确立 · <b>Esc</b> 关闭</span>
                <div class="month-goal-btn-group">
                  ${glowButton({ variant: 'secondary', size: 'sm', extraClass: 'month-goal-cancel-btn', label: '取消', dataAttrs: { 'close-month-goal-modal': '' } })}
                  ${glowButton({ variant: 'primary', size: 'sm', type: 'submit', extraClass: 'month-goal-confirm-btn', label: '＋ 确立目标' })}
                </div>
              </div>
            </form>
          </div>
        </div>
      ` : ''}
    </div>
  `;
}

function renderYearPlansTab(yearPlans: any[]) {
  const year = Number(st.selectedYear || new Date().getFullYear());
  // 进度一律现算，口径和月计划页一致：月度=子日程完成率平均，年度=月目标平均
  const items = yearPlans
    .filter((item: any) => !item.year || Number(item.year) === year)
    .map((item: any) => ({ ...item, progress: planYearProgress(item, st.monthPlans, st.weekPlans) }));
  const filter = st.yearPlanFilter || 'all';
  const done = items.filter((item: any) => Number(item.progress || 0) >= 100).length;
  const average = items.length ? Math.round(items.reduce((sum: number, item: any) => sum + Math.max(0, Math.min(100, Number(item.progress) || 0)), 0) / items.length) : 0;
  const visible = items.filter((item: any) => filter === 'done' ? Number(item.progress || 0) >= 100 : filter === 'active' ? Number(item.progress || 0) < 100 : true);
  const focused = st.yearFocusId === '__none__' ? null : (visible.find((item: any) => item.id === st.yearFocusId) || visible[0]);
  const editing = st.editingYearPlanId ? yearPlans.find((item: any) => item.id === st.editingYearPlanId) : null;
  const prefill = st.prefillYearPlan;
  const monthPlans = st.monthPlans || [];
  const selectedCategory = editing?.category || prefill?.category || '核心事业';
  const categories = ['核心事业', '个人精进', '健康身心', '财富管理', '美好生活'];
  if (!categories.includes(selectedCategory)) categories.unshift(selectedCategory);
  const focusedProgress = focused ? Math.max(0, Math.min(100, Number(focused.progress) || 0)) : 0;
  const focusedChildren = focused ? monthPlans.filter((goal: any) => goal.parentYearPlanId === focused.id && goal.month?.startsWith(`${year}-`)) : [];
  const months = Array.from({ length: 12 }, (_, index) => {
    const key = `${year}-${String(index + 1).padStart(2, '0')}`;
    return { number: index + 1, goals: focusedChildren.filter((goal: any) => goal.month === key) };
  });
  const isTabletMode = document.body.classList.contains('sb-tablet-mode');
  const isTabletPortraitAnnual = isTabletMode && window.innerWidth <= 960;
  const isCreating = !!st.creatingYearPlan;
  const annualActionsHtml = focused ? `<div class="annual-map-v4-actions"><span class="annual-auto-progress-hint" title="进度由下面的月目标自动汇总，不用手调">${focusedChildren.length > 0 ? '进度按月度节点自动汇总' : '拆到月计划后，进度会自动算'}</span>${glowButton({ variant: 'secondary', size: 'sm', label: '编辑目标', dataAttrs: { 'edit-year-plan': String(focused.id) }, ariaLabel: '修改名称、领域、成果标准' })}${glowButton({ variant: 'primary', size: 'sm', label: '拆解到月计划', dataAttrs: { 'decompose-year': `${focused.id}:::${focused.title}` }, ariaLabel: '把这项目标拆成具体月份的计划' })}${glowButton({ variant: 'danger', size: 'sm', extraClass: 'annual-action-danger', label: '删除', dataAttrs: { 'delete-year-plan': String(focused.id) }, ariaLabel: '移入回收站，可恢复' })}</div>` : '';
  const isTouchNoDragAnnual = document.body.classList.contains('sb-phone-mode') || isTabletMode;
  const isModalOpen = !!(editing || isCreating || prefill);
  const annualEditorHtml = `${isModalOpen ? '<div class="glow-modal-backdrop annual-editor-backdrop" data-cancel-edit-year-plan></div>' : ''}<details class="${isModalOpen ? 'glow-modal ' : ''}annual-map-v4-editor" ${isModalOpen ? 'data-size="md" ' : ''}${editing ? 'data-editing="1" ' : ''}${isModalOpen ? 'data-modal-editor="1" ' : ''}${isModalOpen || (!items.length && !st.yearEditorDismissed) ? 'open' : ''}><summary><span class="annual-editor-summary-text">${editing ? '编辑目标' : '写下新目标'}</span><span class="annual-editor-summary-ico" aria-hidden="true">＋</span></summary><div class="glow-modal-head annual-editor-modal-head"${isTouchNoDragAnnual ? '' : ' data-annual-drag-handle'}><span>${editing ? '编辑年度目标' : '新建年度目标'}</span><div class="annual-editor-head-actions">${isTouchNoDragAnnual ? '' : '<span class="annual-editor-drag-grip" data-annual-drag-handle title="按住拖动" aria-hidden="true"><svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg></span>'}<button type="button" class="glow-modal-close annual-editor-close-btn" data-cancel-edit-year-plan aria-label="关闭">×</button></div></div><form data-form="${editing ? 'year-plan-edit' : 'year-plan'}" ${editing ? `data-year-id="${esc(editing.id)}"` : ''}><div class="glow-modal-body annual-editor-body"><label>目标名称<input name="title" class="glow-input" required maxlength="100" placeholder="例如：完成一项长期创作" value="${esc(editing?.title || prefill?.title || '')}"></label><label>成果标准 / 关键指标<textarea name="target" class="glow-input" rows="1" placeholder="什么结果代表目标完成？">${esc(editing?.target || '')}</textarea></label></div><div class="glow-modal-foot annual-map-v4-form-actions">${editing || isCreating ? `${glowButton({ variant: 'secondary', size: 'sm', label: '取消', dataAttrs: { 'cancel-edit-year-plan': '' } })}` : ''}${glowButton({ variant: 'primary', size: 'sm', type: 'submit', extraClass: 'annual-map-v4-submit', label: editing ? '保存修改' : '确立目标' })}</div></form></details>`;
  return `
    <div class="annual-map-v4">
      <header class="annual-map-v4-header"><div><span>ANNUAL / FIELD NOTES</span><h2>${year} 年度目标</h2><p>点左侧目标，看它这一年的推进情况。</p></div><div class="annual-map-v4-nav"><button type="button" class="gradient-glow-btn orbit-nav-arrow" data-variant="ghost" data-size="sm" data-particle="off" data-year-step="-1" aria-label="上一年">‹</button><strong class="orbit-nav-year">${year}</strong><button type="button" class="gradient-glow-btn orbit-nav-arrow" data-variant="ghost" data-size="sm" data-particle="off" data-year-step="1" aria-label="下一年">›</button>${glowButton({ variant: 'primary', size: 'sm', extraClass: 'orbit-nav-today', label: '今年', dataAttrs: { 'year-current': '' } })}</div></header>
      
      <div class="annual-map-v4-workspace"><aside class="annual-map-v4-rail"><div class="annual-map-v4-rail-head"><span>GOAL INDEX</span><h3>目标索引</h3></div><div class="annual-map-v4-filters" role="group" aria-label="筛选年度目标">${glowButton({ variant: 'filter', size: 'sm', active: filter === 'all', label: `全部 ${items.length}`, dataAttrs: { 'year-filter': 'all' } })}${glowButton({ variant: 'filter', size: 'sm', active: filter === 'active', label: '推进中', dataAttrs: { 'year-filter': 'active' } })}${glowButton({ variant: 'filter', size: 'sm', active: filter === 'done', label: '已达成', dataAttrs: { 'year-filter': 'done' } })}${glowButton({ variant: 'primary', size: 'sm', active: isCreating, extraClass: 'annual-new-goal-btn', label: '＋ 新建目标', dataAttrs: { 'new-year-plan': '' } })}</div><div class="annual-map-v4-index">${visible.map((item: any, index: number) => { const progress = Math.max(0, Math.min(100, Number(item.progress) || 0)); const children = monthPlans.filter((goal: any) => goal.parentYearPlanId === item.id && goal.month?.startsWith(`${year}-`)); return `<button type="button" data-year-focus="${esc(item.id)}" class="${focused?.id === item.id ? 'is-active' : ''}" title="点击查看「${esc(item.title)}」的详情"><em>${String(index + 1).padStart(2, '0')}</em><span><strong class="annual-index-title">${esc(item.title)}</strong><small class="annual-index-meta"><i>${esc(item.category || '年度目标')}</i><span>${children.length} 个月度节点</span><b class="annual-index-pct">${progress}%</b></small><i class="annual-index-bar"><b style="width:${progress}%"></b></i></span></button>`; }).join('') || '<div class="annual-map-v4-no-goals">这里还没有目标。用上方的「＋ 新建目标」开始。</div>'}</div>${(editing || isCreating || prefill || !items.length) ? (isTabletPortraitAnnual ? `${annualActionsHtml}${annualEditorHtml}` : annualEditorHtml) : (isTabletPortraitAnnual ? annualActionsHtml : '')}<div class="annual-rail-summary"><div class="annual-rail-summary-head"><span>节点覆盖</span><strong>${monthPlans.filter((g: any) => g.month?.startsWith(`${year}-`)).length}</strong></div><p>全年已拆解 ${monthPlans.filter((g: any) => g.month?.startsWith(`${year}-`)).length} 个月度节点 · ${items.filter((it: any) => !monthPlans.some((g: any) => g.parentYearPlanId === it.id && g.month?.startsWith(`${year}-`))).length} 项目标还没拆到月份</p></div></aside>
      <section class="annual-map-v4-detail">${focused ? `<div class="annual-map-v4-detail-head"><span>GOAL ${String(visible.indexOf(focused) + 1).padStart(2, '0')} / ${year}</span><span>${esc(focused.category || '年度目标')}</span></div><h3>${esc(focused.title)}</h3><p class="annual-map-v4-target">${focused.target ? esc(focused.target) : '尚未写下成果标准。可以编辑目标，明确达成时的样子。'}</p><div class="annual-map-v4-progress"><div><span>当前进度</span><strong>${focusedProgress}%</strong></div><i><b style="width:${focusedProgress}%"></b></i><p>${focusedProgress >= 100
                  ? '这项年度目标已达成，可以在下方调整或归档。'
                  : focusedChildren.length > 0
                    ? `还差 ${100 - focusedProgress} 个百分点；进度由下面 ${focusedChildren.length} 个月度节点自动汇总，勾掉日程就会往上走。`
                    : `距离完成还差 ${100 - focusedProgress} 个百分点，可用下方「进度 +10%」手动推进。`}</p></div><div class="annual-map-v4-timeline-head"><span>MONTHLY ROUTE / ${year}</span><strong>${focusedChildren.length} 个已拆解节点</strong></div><div class="annual-map-v4-months">${months.map(entry => `<div class="${entry.goals.length ? 'has-goal' : ''}" title="${entry.number} 月 · ${entry.goals.length ? entry.goals.length + ' 个月度节点' : '还没有拆解'}"><small>${entry.number}月</small><span></span><strong>${entry.goals.length ? `${entry.goals.length} 项` : '—'}</strong></div>`).join('')}</div><div class="annual-map-v4-milestones">${focusedChildren.map((child: any) => `<div><time>${esc(child.month?.slice(5) || '—')}月</time><span>${esc(child.title)}</span><b>${Math.max(0, Math.min(100, planMonthProgress(child, st.weekPlans)))}%</b></div>`).join('') || '<p class="annual-milestones-empty">还没拆到月份，点右下「拆解到月计划」开始第一个。</p>'}</div>${isTabletPortraitAnnual ? '' : annualActionsHtml}` : (visible.length ? '<div class="annual-map-v4-empty"><span>✧</span><h3>未选中年度目标</h3><p>点击任意年度目标即可查看详情与月度推进。</p></div>' : '<div class="annual-map-v4-empty"><span>✧</span><h3>等待第一个方向</h3><p>写下想在这一年达成的成果，它会出现在这里。</p></div>')}</section></div>
    </div>
  `;
}
function renderMonthDatePopover(month: string, selected: string): string {
  return renderMonthDatePopoverView(month, selected, day(0));
}

function renderMonthPlansTab(monthPlans: any[], annualPlans: any[] = []) {
  const curMonth = st.selectedMonth || day(0).slice(0, 7);
  const [curY, curM] = curMonth.split('-');
  const firstMonthYear = Math.min(2026, Number(curY) - 5);
  const lastMonthYear = Math.max(2050, Number(curY) + 5);
  const monthYears = Array.from({length: lastMonthYear - firstMonthYear + 1}, (_, index) => firstMonthYear + index);
  const filter = st.monthPlanFilter || 'all';

  // 孤儿月目标：没有挂到任何「还存在的」年度目标（删年计划时留下的残渣）
  const orphanMonths = monthPlans.filter((p: any) =>
    !p.parentYearPlanId || !annualPlans.some((y: any) => String(y.id) === String(p.parentYearPlanId))
  );
  const orphanPick: any = st.orphanPick || {};
  const orphanPickedIds = orphanMonths
    .map((p: any) => String(p.id))
    .filter((pid: string) => orphanPick[pid] !== false);
  // 挂在孤儿月目标下面的日程 + 父级已经不存在的日程，都算这次要清的范围（排除独立临时待办/随手记录日程）
  const orphanWeeksAll = (st.weekPlans || []).filter((w: any) =>
    w.source !== 'task' && w.source !== 'capture' &&
    (!w.parentMonthPlanId || !monthPlans.some((m: any) => String(m.id) === String(w.parentMonthPlanId)))
  );
  const orphanWeekCount = orphanMonths.reduce((n: number, p: any) =>
    n + (st.weekPlans || []).filter((w: any) => String(w.parentMonthPlanId) === String(p.id)).length, 0)
    + orphanWeeksAll.length;
  const orphanOpen = !!st.orphanOpen;

  const allDatedItems = (st.weekPlans || []).slice();
  // 用「与本月的区间是否重叠」判断，而不是只看开始月：
  // 11/28–12/03 这种跨月日程，12 月的月计划里也该看得到。
  const monthStart = `${curMonth}-01`;
  const monthEnd = `${curMonth}-${String(new Date(Number(curMonth.slice(0,4)), Number(curMonth.slice(5,7)), 0).getDate()).padStart(2,'0')}`;
  const thisMonthDated = allDatedItems.filter((item: any) => {
    const from = String(item.due || '');
    if (!from) return false;
    const to = String(item.dueEnd || from);
    return from <= monthEnd && to >= monthStart;
  });

  // 有子日程的目标：进度按完成率派生。必须在筛选之前算好并落盘，
  // 否则"卡片显示按子日程算、存储还留着手动值"，切页/重开就会出现进度跳变。
  derivePlanProgress();

  const rawMonthTargetPlans = monthPlans.filter((p: any) => {
    const matchMonth = !p.month || p.month === curMonth;
    if (!matchMonth) return false;
    if (filter === 'active') return (p.progress || 0) < 100;
    if (filter === 'done') return (p.progress || 0) >= 100;
    return true;
  });
  // 已完成项自动沉底，组内保持原有相对顺序不变
  const monthTargetPlans = [
    ...rawMonthTargetPlans.filter((p: any) => (p.progress || 0) < 100),
    ...rawMonthTargetPlans.filter((p: any) => (p.progress || 0) >= 100),
  ];

  // 右侧「本月日程」同步跟随顶部状态筛选（全部 / 进行中 / 已达成）
  const statusFilteredDated = thisMonthDated.filter((item: any) => {
    if (filter === 'active') return !item.done;
    if (filter === 'done') return !!item.done;
    return true;
  });
  // 若用户点击了左侧某个具体月目标进行聚焦筛选，则在关联日程基础上叠加状态筛选
  const selectedGoal = st.selectedMonthGoalId ? monthPlans.find((p: any) => p.id === st.selectedMonthGoalId) : null;
  const rawFilteredDated = selectedGoal
    ? statusFilteredDated.filter((item: any) => item.parentMonthPlanId === selectedGoal.id)
    : statusFilteredDated;
  // 排序：今日置顶 → 未来（由近到远）→ 已完成 → 已逾期未完成沉到最底部
  const todayKey = day(0);
  const datedBucket = (item: any): number => {
    if (item.done) return 2;
    const from = String(item.due || '');
    const to = String(item.dueEnd || from);
    if (!from) return 1;
    if (from === todayKey || (from <= todayKey && to >= todayKey)) return 0; // 今日置顶
    if (to < todayKey) return 3; // 已逾期未完成沉到最底部
    return 1; // 未来按日期从近到远
  };
  const filteredDated = rawFilteredDated
    .map((item: any, idx: number) => ({ item, idx, bucket: datedBucket(item) }))
    .sort((a: any, b: any) => {
      if (a.bucket !== b.bucket) return a.bucket - b.bucket;
      // 未来与逾期组内按日期升序（由近到远 / 由早到晚），同日期保持原相对顺序
      if (a.bucket === 1 || a.bucket === 3) {
        const da = String(a.item.due || '9999-99-99');
        const db = String(b.item.due || '9999-99-99');
        if (da !== db) return da < db ? -1 : 1;
      }
      return a.idx - b.idx;
    })
    .map((x: any) => x.item);

  return `
    <div class="month-plan-management-view" style="display:flex;flex-direction:column;gap:8px;">
      <!-- 月份切换与快速工具栏 (复用标准 .glow-card 组件) -->
      <div class="glow-card plan-month-navigator-bar" data-variant="section" data-hover="none">
        <div class="month-nav-left-group">
          <div class="month-nav-capsule">
            <button type="button" class="gradient-glow-btn month-nav-arrow-btn" data-variant="ghost" data-size="sm" data-particle="off" data-nav-month="-1" title="切换到上一月" aria-label="上个月">‹</button>
            <div class="month-nav-display">
              <div class="month-picker-cell" data-month-picker-wrap="year">
                <button type="button" class="month-picker-trigger" data-toggle-picker="year" aria-haspopup="listbox" aria-expanded="false" title="点击选择年份">${curY}年</button>
                <div class="month-picker-dropdown month-picker-year-grid is-hidden" data-picker-menu="year">
                  ${monthYears.map(year => `<button type="button" class="month-picker-item ${year === Number(curY) ? 'is-selected' : ''}" data-select-year="${year}">${year}年</button>`).join('')}
                </div>
              </div>
              <span class="month-nav-sep">·</span>
              <div class="month-picker-cell" data-month-picker-wrap="month">
                <button type="button" class="month-picker-trigger" data-toggle-picker="month" aria-haspopup="listbox" aria-expanded="false" title="点击选择月份">${Number(curM)}月</button>
                <div class="month-picker-dropdown month-picker-month-list is-hidden" data-picker-menu="month">
                  ${Array.from({length: 12}, (_, index) => index + 1).map(month => `<button type="button" class="month-picker-item ${month === Number(curM) ? 'is-selected' : ''}" data-select-month="${month}">${month}月</button>`).join('')}
                </div>
              </div>
            </div>
            <button type="button" class="gradient-glow-btn month-nav-arrow-btn" data-variant="ghost" data-size="sm" data-particle="off" data-nav-month="1" title="切换到下一月" aria-label="下个月">›</button>
          </div>
          ${curMonth !== day(0).slice(0, 7) ? `
            <button type="button" class="gradient-glow-btn month-nav-today-btn" data-variant="secondary" data-size="sm" data-particle="off" data-nav-month="0" title="回到当前月份">本月</button>
          ` : ''}
        </div>

        <div class="month-nav-right-group">
          <div class="month-plan-summary">
            <button type="button" class="month-stat-capsule is-goal ${mobileMonthPane === 'goal' ? 'is-mobile-active' : ''}" data-mobile-month-pane="goal">${monthGoalIcon()} <span>月计划 <b>${monthTargetPlans.length}</b></span></button>
            <button type="button" class="month-stat-capsule is-agenda ${mobileMonthPane === 'agenda' ? 'is-mobile-active' : ''}" data-mobile-month-pane="agenda">${monthScheduleIcon()} <span>月日程 <b>${filteredDated.length}</b></span></button>
          </div>
          ${renderGlowSegment({
            activeId: filter,
            dataAttr: 'data-month-filter',
            size: 'sm',
            extraClass: 'segmented-capsule-bar plan-filter-pills',
            ariaLabel: '月计划状态筛选',
            items: [
              { id: 'all', label: '全部', extraClass: 'capsule-tab-item' },
              { id: 'active', label: '进行中', extraClass: 'capsule-tab-item' },
              { id: 'done', label: '已达成', extraClass: 'capsule-tab-item' },
            ],
          })}
        </div>

      </div>

      <!-- 双战场协同布局: 左侧月计划 + 右侧月日程（支持区块折叠收起，横版与移动端均可清爽操作） -->
      <div class="month-dual-battlefield" data-mobile-month-pane="${mobileMonthPane}">
        <!-- 左侧: 本月计划 (紧凑5计划一屏尽收) -->
        <section class="glow-card month-sprint-zone" data-variant="section">
          <div class="battlefield-zone-header">
            <div>
              <h3>${monthGoalIcon()} 本月计划 <span class="zone-badge is-goal">${monthTargetPlans.length} 个</span></h3>
              <p class="zone-subtitle zone-subtitle-goal">选定计划，查看并安排对应日程</p>
            </div>
          </div>

          <form class="month-entry-form month-goal-entry is-compact" data-form="month-goal-quick" novalidate>
            <input type="hidden" name="parentYearPlanId" value="${esc(st.prefillMonthPlan?.parentYearPlanId || '')}">
            <input name="title" class="month-entry-title" placeholder="${st.prefillMonthPlan?.title ? `承接年度目标：${esc(st.prefillMonthPlan.title)}` : '写下本月核心计划…'}" value="" maxlength="120" aria-label="本月计划内容" required>
            ${glowButton({ variant: 'primary', size: 'sm', type: 'submit', extraClass: 'month-entry-submit', label: '＋ 添加' })}
          </form>

          <div class="month-sprint-cards">
            ${monthTargetPlans.map((p: any) => {
              const isDone = (p.progress || 0) >= 100;
              const childScheduleCount = thisMonthDated.filter((item: any) => item.parentMonthPlanId === p.id).length;
              const isSelected = st.selectedMonthGoalId === p.id;
              const parentYear = annualPlans.find((y: any) => y.id === p.parentYearPlanId);

              if (st.editingMonthPlanId === p.id) {
                return `
                  <div class="glow-card pixel-card plan-modern-card month-sprint-card is-editing" data-variant="item">
                    <form class="month-goal-edit-form" data-form="month-plan-edit" data-month-id="${esc(p.id)}" style="display:flex;flex-direction:column;gap:8px;">
                      <div style="display:flex;justify-content:space-between;align-items:center;">
                        <strong class="month-goal-edit-heading" style="font-size:13px;font-weight:800;color:#2a233c;display:flex;align-items:center;gap:6px;">${editPencilIcon()} 编辑月度计划</strong>
                        <button type="button" class="slab-btn-mini" data-cancel-edit-month-plan aria-label="关闭编辑">×</button>
                      </div>
                      <div style="display:flex;flex-direction:column;gap:3px;">
                        <input name="title" value="${esc(p.title)}" required placeholder="输入月度计划名称…" aria-label="月度计划名称">
                      </div>
                      <div class="month-goal-edit-details">
                        <input name="due" value="${esc((!p.due || p.due === '本月末' || p.due === '暂无截止日期' || p.due === '暂无' || p.due === '/') ? '暂无截止日期' : p.due)}" placeholder="暂无截止日期（例：12月23日）" aria-label="截止日期">
                        <input type="hidden" name="parentYearPlanId" value="${esc(p.parentYearPlanId || '')}">
                        ${(() => {
                          const goalList = annualPlans || [];
                          const currentYear = goalList.find((y: any) => y.id === p.parentYearPlanId);
                          const emptyYearLabel = goalList.length ? '未关联年度目标' : '暂无年度目标';
                          return renderCustomDropdown({
                            currentLabel: currentYear ? currentYear.title : emptyYearLabel,
                            options: [
                              { value: '', label: emptyYearLabel, active: !currentYear },
                              ...goalList.map((y: any) => ({ value: y.id, label: y.title, active: !!currentYear && y.id === currentYear.id }))
                            ],
                            toggleAttr: 'data-toggle-year-goal-dd',
                            selectAttr: 'data-select-year-goal',
                            wrapClass: 'month-goal-year-dd',
                            dropdownClass: 'month-goal-year-dd-menu',
                            title: '选择所属年度目标'
                          });
                        })()}
                      </div>
                      <div class="month-goal-edit-actions">
                        ${glowButton({ variant: 'secondary', size: 'sm', extraClass: 'month-goal-edit-btn', label: '取消', dataAttrs: { 'cancel-edit-month-plan': '' } })}
                        ${glowButton({ variant: 'primary', size: 'sm', type: 'submit', extraClass: 'month-goal-edit-btn is-save', label: '保存' })}
                      </div>
                    </form>
                  </div>
                `;
              }

              return `
                <div class="glow-card pixel-card plan-modern-card month-sprint-card ${isDone ? 'is-complete' : ''} ${isSelected ? 'is-selected' : ''}" data-variant="item" data-month-goal-drag="${esc(p.id)}" data-select-month-goal="${esc(p.id)}" role="button" tabindex="0" aria-pressed="${isSelected}" aria-label="${esc(p.title)}，点击筛选关联日程" title="拖动调整顺序；点击筛选关联日程">
                  <div class="month-goal-heading" style="display:flex;justify-content:space-between;align-items:center;">
                    <div style="display:flex;align-items:center;gap:6px;min-width:0;flex:1;">
                      <button type="button" class="glow-checkbox month-goal-check ${isDone ? 'is-on is-checked' : ''}" data-size="md" data-checked="${isDone ? 'true' : 'false'}" data-month-goal-done="${esc(p.id)}" role="checkbox" aria-checked="${isDone}" title="${isDone ? '取消完成（相关日程也会恢复未完成）' : '一键完成：本月目标和它下面所有日程一起打勾'}">${isDone ? '✓' : ''}</button>
                      <h3 class="plan-card-title" style="margin:0;font-size:13px;font-weight:800;color:${isDone ? '#166534' : '#272134'};${isDone ? 'text-decoration:line-through;' : ''}">${renderCopyTitle(p.title)}</h3>
                    </div>
                    ${renderItemActionToolbar({
                      id: p.id,
                      copyAttr: 'data-copy-month-plan',
                      editAttr: 'data-edit-month-plan',
                      deleteAttr: 'data-delete-month-plan',
                      copyTitle: '复制此月度目标',
                      editTitle: '编辑此月度目标',
                      deleteTitle: '删除此月度目标',
                      extraClass: 'month-goal-actions'
                    })}
                  </div>
                  <div class="month-goal-meta" style="display:flex;gap:8px;align-items:center;margin-top:6px;font-size:11.5px;flex-wrap:wrap;">
                    <span class="glow-tag month-goal-state" data-variant="${isDone ? 'success' : 'info'}" data-size="sm" style="font-weight:700;">${isDone ? '✓ 已完成' : `${p.progress || 0}% 进行中`}</span>
                    <span class="date-tag" style="color:#64748b;font-weight:600;">${esc(formatGoalDeadlineDisplay(p.due))}</span>
                    ${parentYear ? `<span class="glow-tag month-parent-year-tag" data-variant="info" data-size="sm" title="承接年度目标：${esc(parentYear.title)}"><span class="glow-tag-ico" aria-hidden="true">🎯</span><span class="glow-tag-ellipsis">${esc(parentYear.title)}</span></span>` : ''}
                    <span class="child-count" style="margin-left:auto;color:#64748b;font-weight:700;">${childScheduleCount} 项</span>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </section>

        <!-- 右侧: 本月日程 (不展示周计划与周导航) -->
        <section class="glow-card month-schedule-zone" data-variant="section">
          <div class="battlefield-zone-header">
            <div>
              <h3>${monthScheduleIcon()} 本月日程 <span class="zone-badge is-schedule">${filteredDated.length} 项</span></h3>
              <p class="zone-subtitle zone-subtitle-sched">${selectedGoal ? '可拖动排序或关联其他目标' : '按日期安排行动，拖动即可关联目标'}</p>
            </div>
          </div>

          <!-- 紧凑纤薄日程录入栏 -->
          <form class="month-entry-form month-schedule-entry is-compact" data-form="month-quick-schedule">
            <input name="title" class="month-entry-title" placeholder="${selectedGoal ? '为所选计划安排一条日程…' : '安排本月日程，可写日期或具体行动…'}" aria-label="本月日程内容" required>
            ${glowButton({ variant: 'primary', size: 'sm', type: 'submit', extraClass: 'month-entry-submit', label: '＋ 添加' })}
          </form>

          <!-- 日程流瀑列表（涉及多天的默认收起为概览，点击行本身展开/收起全部日期） -->
          <div class="month-dated-list" style="display:flex;flex-direction:column;gap:6px;">
            ${(() => {
              const todayStr = day(0);
              const renderSingleScheduleRow = (item: any, extraCls = '', toggleGroupKey = '', hideCopyBtn = false) => {
                const isToday = item.due === todayStr || (item.dueEnd && item.due <= todayStr && item.dueEnd >= todayStr);
                const isOverdue = !item.done && !isToday && !!item.due && (item.dueEnd ? item.dueEnd < todayStr : item.due < todayStr);
                const parentMonth = monthPlans.find((m: any) => m.id === item.parentMonthPlanId);
                const durationTag = formatScheduleDuration(item);
                if (st.editingWeekPlanId === item.id) {
                  // 与「编辑月计划」统一为块状表单：日程内容 / 截止日期 / 关联月目标 / 操作按钮
                  const curGoal = monthPlans.find((m: any) => m.id === item.parentMonthPlanId);
                  return `
                    <article class="glow-card dated-plan-row is-editing is-block-edit ${extraCls}" data-variant="item">
                      <form class="plan-edit-block" data-form="week-plan-edit" data-week-id="${esc(item.id)}">
                        <label class="peb-field">
                          <span>日程内容</span>
                          <input name="title" class="glow-input peb-input" value="${esc(item.title)}" required placeholder="日程内容…" autocomplete="off">
                        </label>
                        <div class="peb-row">
                          <label class="peb-field">
                            <span>截止日期</span>
                            <div class="peb-date">
                              <input type="text" name="due" id="plan-date-${esc(item.id)}" class="plan-date-input" value="${esc(item.due || todayStr)}" placeholder="YYYY-MM-DD" autocomplete="off" spellcheck="false" aria-label="日程日期，可直接输入或点日历选择">
                              <button type="button" class="plan-date-trigger" data-open-plan-date-picker aria-label="打开日历选择日期" title="打开日历选择日期">${planCalendarIcon()}</button>
                            </div>
                          </label>
                          <div class="peb-field">
                            <span>关联月目标</span>
                            <input type="hidden" name="parentMonthPlanId" value="${esc(item.parentMonthPlanId || '')}">
                            ${renderCustomDropdown({
                              currentLabel: curGoal ? curGoal.title : '/',
                              fieldName: 'parentMonthPlanId',
                              options: [
                                { value: '', label: '/', active: !curGoal },
                                ...monthPlans.map((m: any) => ({ value: m.id, label: m.title, active: !!curGoal && m.id === curGoal.id })),
                              ],
                              toggleAttr: 'data-toggle-year-goal-dd',
                              selectAttr: 'data-select-year-goal',
                              wrapClass: 'peb-goal-dd',
                              dropdownClass: 'peb-goal-dd-menu',
                              title: '选择关联月目标（/ 表示独立安排）',
                            })}
                          </div>
                        </div>
                        <div class="peb-actions">
                          ${glowButton({ variant: 'secondary', size: 'sm', extraClass: 'peb-btn is-cancel', label: '取消', dataAttrs: { 'cancel-edit-week-plan': '' } })}
                          ${glowButton({ variant: 'primary', size: 'sm', type: 'submit', extraClass: 'peb-btn is-save', label: '保存' })}
                        </div>
                      </form>
                    </article>
                  `;
                }
                const toggleAttr = toggleGroupKey ? `data-toggle-month-sched-group="${esc(toggleGroupKey)}"` : '';
                const actionsHtml = hideCopyBtn
                  ? `<div class="item-action-toolbar dated-plan-actions"><button type="button" class="gradient-glow-btn action-tool-btn delete-btn danger" data-variant="ghost" data-size="sm" data-particle="off" data-delete-week-plan="${esc(item.id)}" title="删除此日程" aria-label="删除此日程">${deleteCloseIcon()}</button></div>`
                  : renderItemActionToolbar({
                      id: item.id,
                      copyAttr: 'data-copy-week-plan',
                      editAttr: '',
                      deleteAttr: 'data-delete-week-plan',
                      copyTitle: '复制此日程',
                      deleteTitle: '删除此日程',
                      extraClass: 'dated-plan-actions'
                    });
                return `
                  <article class="glow-card dated-plan-row ${item.done ? 'is-done' : ''} ${isOverdue ? 'is-overdue' : ''} ${isToday ? 'is-today' : ''} ${toggleGroupKey ? 'is-multi-day-toggle' : ''} ${extraCls}" data-variant="item" data-month-schedule-drag="${esc(item.id)}" ${toggleAttr} style="display:flex !important;align-items:center !important;justify-content:space-between !important;gap:8px !important;background:${item.done ? 'var(--glow-done-bg)' : (isOverdue ? 'var(--glow-overdue-bg)' : 'var(--glow-card-bg, #fffdf9)')};border:1px solid ${item.done ? 'var(--glow-done-border)' : (isOverdue ? 'var(--glow-overdue-border)' : 'var(--glow-border-subtle)')} !important;box-shadow:none !important;margin-bottom:0 !important;box-sizing:border-box !important;">
                    <div style="display:flex;align-items:center;gap:7px;min-width:0;flex:1 1 auto;overflow:hidden;">
                      ${item.repeat === 'daily'
                        ? `<span title="每天进行，点击可展开逐天勾选" style="width:15px;height:15px;flex-shrink:0;display:inline-flex;align-items:center;justify-content:center;"><span style="width:9px;height:9px;border-radius:50%;border:1.6px solid #f59e0b;display:block;"></span></span>`
                        : `<input type="checkbox" class="glow-checkbox plan-item-checkbox" data-size="md" data-toggle-week-plan="${esc(item.id)}" ${item.done ? 'checked' : ''}>`}
                      <span class="dated-item-title ${item.done ? 'is-done' : ''}" title="${esc(item.title)}" style="font-size:12.5px;font-weight:750;color:${item.done ? '#166534' : '#272134'};${item.done ? 'text-decoration:line-through;opacity:0.75;' : ''};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;">
                        ${renderCopyTitle(item.title)}
                      </span>
                      <span class="dated-plan-datetime-stack ${item.done ? 'is-done' : ''} ${isOverdue ? 'is-overdue' : ''}">
                        <span class="dated-plan-date-line">${esc(item.dueEnd && item.dueEnd !== item.due ? `${item.due.slice(5).replace('-', '/')}–${item.dueEnd.slice(5).replace('-', '/')}` : (item.due ? item.due.slice(5).replace('-', '/') : ''))}</span>
                        ${item.timeStart ? `<span class="dated-plan-time-line">${esc(item.timeStart)}${item.timeEnd ? `–${esc(item.timeEnd)}` : ''}</span>` : ''}
                      </span>
                      ${item.status === '进行中' && durationTag ? `<span class="glow-tag" data-variant="info" data-size="sm" style="font-weight:700;flex-shrink:0;">进行中</span>` : ''}
                      ${durationTag ? `<span class="glow-tag" data-variant="neutral" data-size="sm" style="font-weight:700;flex-shrink:0;">${durationTag}</span>` : ''}
                      ${isToday ? `<span class="glow-tag" data-variant="danger" data-size="sm" style="font-weight:700;flex-shrink:0;">今</span>` : ''}
                      ${parentMonth ? `<span class="dated-plan-goal-chip"><svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.4"/><circle cx="12" cy="12" r="4.6"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/></svg><span>${esc(parentMonth.title)}</span></span>` : `<span style="padding:1px 6px;border-radius:3px;font-size:9.5px;color:#64748b;background:#f1f5f9;border:1px solid #cbd5e1;flex-shrink:0;" title="未关联月计划">/</span>`}
                    </div>
                    ${actionsHtml}
                  </article>
                `;
              };

              return filteredDated.map((item: any) => renderSingleScheduleRow(item)).join('');
            })()}
          </div>
        </section>
      </div>
    </div>
  `;
}

function renderWeekPlansTab(weekPlans: any[], monthPlans: any[]) {
  return renderWeekPlansTabView(
    { st, day, addDays, getWeekStart, getWeekNumber, esc, renderCopyTitle },
    weekPlans,
    monthPlans
  );
}
// 月计划「日程分组」展开状态（与通讯录无关，删除通讯录时误删，已恢复）
const expandedMonthScheduleGroups = new Set<string>();
let editingMonthSchedGroupKey: string | null = null;

function renderCapturePage(){
  return renderCapturePageModular(getViewContext());
}

function renderTrashPage(){
  return renderTrashPageModular(getViewContext());
}

const PAGE_META={plans:['计划管理','有条不紊，心流自现 · 年计划 · 月计划 · 周计划','PLANS & NETWORK / MANAGEMENT'],quadrant:['四象限法','按重要与紧急自由排布 · 拖拽调整优先级','EISENHOWER / PRIORITY MATRIX'],capture:['灵感创作','灵光乍现 · 随时捕获 · 滋养成作','INSPIRATION / CREATIVE HUB'],attendance:['出勤统计','自定义表头 · 类 Excel 考勤记录 · 自动汇总出勤率','ATTENDANCE / SHEET'],finance:['财务管理','按月记录收支明细 · 自动汇总结余与消费构成','FINANCE / LEDGER'],trash:['回收站','废纸篓 · 误删恢复 · 永久清理','TRASH / ARCHIVE'],tasks:['行动计划','把目标变成下一步','TASKS / ACTION HUB'],notes:['知识笔记','认真写下值得积累的东西','NOTES / WORKING LIBRARY'],focus:['专注工作室','把注意力留给眼前的事情','FOCUS / TIME'],settings:['设置与备份','工作台属于你，数据也属于你','SYSTEM / LOCAL DATA'],zhiku:['智慧书房','读书、提问与多视角思考','KNOWLEDGE / LIBRARY']};
const LIBRARY_TITLES={home:'智库首页',shelf:'书架',roundtable:'智囊团',memory:'记忆'};
let navSaveTimer: any = null;
function saveDebounced(delay = 300) {
  if (navSaveTimer) clearTimeout(navSaveTimer);
  navSaveTimer = setTimeout(() => {
    navSaveTimer = null;
    save();
  }, delay);
}

function navigate(p: string, detail?: any) {
  syncStudioEditorBeforeSwitch();
  if (p === 'notes') {
    p = 'capture';
    st.captureFilter = 'studio';
    if (detail) st.selectedNote = detail;
  }
  if (p === 'attendance' && (!ATTENDANCE_ENABLED || (typeof document !== 'undefined' && document.body.classList.contains('sb-phone-mode')))) {
    p = 'home';
  }
  if (!PAGE_META[p] && p !== 'home') { st.page = 'home'; } else { st.page = p; if (p === 'projects' && detail) { st.selectedProject = detail; } }
  st.navGroups ||= { workbench: true, library: false };
  if (st.page === 'zhiku') st.navGroups.library = true; else if (st.page !== 'settings') st.navGroups.workbench = true;
  const resetScrollInstant = () => {
    const scrollers: Array<HTMLElement | null> = [
      rootEl,
      rootEl.parentElement,
      rootEl.querySelector<HTMLElement>('#main'),
      rootEl.querySelector<HTMLElement>('.pixel-inner-container'),
      rootEl.querySelector<HTMLElement>('.wp-body'),
    ];
    for (const el of scrollers) {
      if (!el || el.scrollTop === 0) continue;
      el.scrollTop = 0;
    }
  };
  draw();
  resetScrollInstant();
  if (st.page === 'zhiku') saveUiRouteSilently();
  else saveDebounced(300);
}
function openPanel(p: string, detail?: any) { navigate(p, detail); }
const PAGE_RENDER={plans:renderPlansPage,quadrant:renderPlanQuadrantTab,capture:renderCapturePage,attendance:()=>renderAttendancePageModular(st),finance:renderFinancePage,trash:renderTrashPage,zhiku:()=>'<div class="zhiku-embedded-host"></div>'};
function renderZhikuRail(){
  const collapsed=!!st.navCollapsed;
  const side=st.navPos==='right'?'right':'left';
  const now=new Date();
  const dateStr=`${now.getFullYear()}.${String(now.getMonth()+1).padStart(2,'0')}.${String(now.getDate()).padStart(2,'0')} ${['周日','周一','周二','周三','周四','周五','周六'][now.getDay()]}`;
  const liveTimeStr=`${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}:${String(now.getSeconds()).padStart(2,'0')}`;
  const seconds=now.getSeconds()+now.getMilliseconds()/1000;
  const minutes=now.getMinutes()+seconds/60;
  const hours=(now.getHours()%12)+minutes/60;
  const hourDeg=(hours*30).toFixed(1),minuteDeg=(minutes*6).toFixed(1),secondDeg=(seconds*6).toFixed(1);
  return `<aside class="pixel-side-rail zhiku-pixel-rail is-${side} ${collapsed?'is-collapsed':''}"><div class="glow-card pixel-rail-box" data-variant="page"><div class="pixel-rail-head"><div class="pixel-rail-brand-col">${sunMoonLogoSvg('rail-zhiku', 34)}<b class="pixel-rail-brand-title">SunMoonGlow</b></div></div><nav class="pixel-rail-menu" aria-label="工作台导航">${renderPixelNavItems()}</nav>${!collapsed && st.showSidebarGoku !== false ? `<div class="glow-card nav-dragon-goku-slab" data-variant="section" draggable="false"><div class="nav-goku-aura-wrap" data-wukong-interact="1" draggable="false"><img class="nav-goku-img" src="${GOKU_NIMBUS_BASE64}" alt="孙悟空驾筋斗云" decoding="sync" draggable="false" /></div></div>`:''}${st.showSidebarClock !== false ? (collapsed?renderPixelMiniWatch(hourDeg,minuteDeg,secondDeg):renderPixelPocketWatch(dateStr,liveTimeStr,hourDeg,minuteDeg,secondDeg)) : ''}</div></aside>`;
}
function renderWorkspacePage(){
  const key=st.page||'zhiku';
  const meta=PAGE_META[key]||PAGE_META.zhiku;
  const title=key==='zhiku'?(LIBRARY_TITLES[st.zhikuMode||'home']||LIBRARY_TITLES.home):meta[0];
  const effNav = effectiveNavPos();
  const topNav=effNav==='top'?`<nav class="glow-card zhiku-top-nav" data-variant="section" aria-label="工作台主导航"><div class="nav-strip-box">${renderPixelNavItems()}</div></nav>`:'';
  const layoutName = layouts.find(l=>l.id===st.layout)?.name || layouts[0]?.name || '';
  const pageRenderer = PAGE_RENDER[key as keyof typeof PAGE_RENDER] || PAGE_RENDER.zhiku;
  return `<div class="workspace-page ${key==='zhiku'?'zhiku-workspace':''}">${effNav==='top'||st.navCollapsed?'':renderZhikuRail()}<div class="wp-body">${topNav}${key==='zhiku'?'':`<header class="wp-heading"><div class="mini-label">${meta[2]} &nbsp;/ &nbsp; ${esc(layoutName)}</div><div class="wp-heading-main"><div><h1>${title}</h1><p>${meta[1]}</p></div><button class="outline-btn" data-home="1">⌂ 工作台首页</button></div></header>`}<div class="wp-page-content">${pageRenderer()}</div></div></div>`;
}
function exportJSON(){const blob=new Blob([JSON.stringify({...st,version:2,exportedAt:new Date().toISOString()},null,2)],{type:'application/json;charset=utf-8'});let u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download='日月同辉_工作台_本地备份_'+day()+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),3000)}
function triggerShenronBlessing(){
  const wishes=[
    '🐉【神龙显灵】吼——！七星圆满！愿你笔耕不辍，所思皆成佳作！✨',
    '⚡【神龙护佑】心流龙气已灌注你的灵感神龛，今日专注力达至巅峰！🌟',
    '🚀【神龙庇佑】七星齐聚！明日朝阳升起时，灵感依然澎湃奔涌！🔥',
    '✨【神龙显灵】所向披靡！保持这份纯粹的心流，去创造属于你的伟大作品！💫'
  ];
  const chosen=wishes[Math.floor(Math.random()*wishes.length)];
  toast(chosen);
  const orb = rootEl.querySelector('.dragon-orb-mount');
  if(orb){
    orb.classList.add('shenron-blessed');
    setTimeout(()=>orb.classList.remove('shenron-blessed'), 1500);
  }
}
let homeTaskListHandle: { destroy: () => void } | null = null;
function mountHomeTaskList(): void {
  if (homeTaskListHandle) {
    homeTaskListHandle.destroy();
    homeTaskListHandle = null;
  }
  const host = rootEl.querySelector<HTMLElement>('#home-task-list-host');
  if (!host) return;
  const rawItems = getHomeTaskItems();
  const items = document.body.classList.contains('sb-phone-mode')
    ? [...rawItems.filter((it) => !it.done), ...rawItems.filter((it) => it.done)]
    : rawItems;
  homeTaskListHandle = mountSvelteComponent(HomeTaskList, host, {
    items,
    isDoubleColumn: false,
    editingTaskId,
    homeTaskFilter: st.homeTaskFilter || 'all',
  });
}
let todoFilterBarHandle: { instance: any; destroy: () => void } | null = null;
function setHomeTaskListCollapsed(collapsed: boolean): boolean {
  st.homeTaskListCollapsed = !!collapsed;
  saveDebounced(200);
  const slab = rootEl.querySelector<HTMLElement>('.workbench-todo-slab');
  const body = slab?.querySelector<HTMLElement>('.workbench-todo-body');
  if (slab && body) {
    slab.classList.toggle('is-list-collapsed', !!st.homeTaskListCollapsed);
    const oldHost = body.querySelector<HTMLElement>('#home-task-list-host');
    const oldHint = body.querySelector<HTMLElement>('.workbench-list-collapsed-hint');
    if (st.homeTaskListCollapsed) {
      homeTaskListObserver?.disconnect();
      homeTaskListObserver = null;
      if (homeTaskListHandle) { homeTaskListHandle.destroy(); homeTaskListHandle = null; }
      oldHost?.remove();
      if (!oldHint) {
        insertSafeHtml(body, 'beforeend', '<button type="button" class="gradient-glow-btn workbench-list-collapsed-hint" data-variant="secondary" data-size="md" data-particle="off" data-toggle-home-task-list title="展开待办事项">展开待办列表</button>');
      }
    } else {
      oldHint?.remove();
      if (!oldHost) {
        insertSafeHtml(body, 'beforeend', '<div id="home-task-list-host"></div>');
      }
      mountHomeTaskList();
      fitHomeTaskList(true);
    }
    if (todoFilterBarHandle?.instance?.$set) {
      todoFilterBarHandle.instance.$set({
        activeFilter: (st.homeTaskFilter || 'all') as any,
        collapsed: !!st.homeTaskListCollapsed,
      });
    } else {
      mountTodoFilterBar();
    }
    mobileHomeSwipeCtrl?.syncHeight();
    return true;
  }
  return false;
}
function toggleHomeTaskList(): void {
  if (!setHomeTaskListCollapsed(!st.homeTaskListCollapsed)) {
    drawKeep();
  }
}
function setHomeMemoListCollapsed(collapsed: boolean): boolean {
  st.memosCollapsed = !!collapsed;
  saveDebounced(200);
  const slab = rootEl.querySelector<HTMLElement>('.workbench-capture-slab');
  const sec = rootEl.querySelector<HTMLElement>('#home-workbench-memo-section');
  const toggleBtn = rootEl.querySelector<HTMLElement>('.home-memo-list-toggle');
  if (slab && sec) {
    slab.classList.toggle('is-list-collapsed', !!st.memosCollapsed);
    sec.classList.toggle('is-collapsed', !!st.memosCollapsed);
    if (toggleBtn) {
      const label = st.memosCollapsed ? '展开随手记录' : '收起随手记录';
      toggleBtn.setAttribute('aria-expanded', String(!st.memosCollapsed));
      toggleBtn.title = label;
      toggleBtn.setAttribute('aria-label', label);
      setSafeHtml(toggleBtn, workbenchCollapseIcon(!!st.memosCollapsed));
    }
    if (st.memosCollapsed) {
      homeMemoListObserver?.disconnect();
      homeMemoListObserver = null;
      if (homeMemoListHandle) { homeMemoListHandle.destroy(); homeMemoListHandle = null; }
      setSafeHtml(sec, '<button type="button" class="gradient-glow-btn workbench-list-collapsed-hint" data-variant="secondary" data-size="md" data-particle="off" data-toggle-memos="1" title="展开随手记录">展开随手记录</button>');
    } else {
      setSafeHtml(sec, '<div id="home-memo-list-host"></div>');
      mountHomeMemoList();
      fitHomeMemoList(true);
    }
    mobileHomeSwipeCtrl?.syncHeight();
    return true;
  }
  return false;
}
function selectHomeTaskFilter(key: string): void {
  st.homeTaskFilter = key;
  saveDebounced(200);
  if (st.homeTaskListCollapsed || !rootEl.querySelector<HTMLElement>('#home-task-list-host')) {
    if (setHomeTaskListCollapsed(false)) return;
    drawKeep();
    return;
  }
  if (todoFilterBarHandle?.instance?.$set) {
    todoFilterBarHandle.instance.$set({ activeFilter: key as any, collapsed: false });
  } else {
    mountTodoFilterBar();
  }
  mountHomeTaskList();
  fitHomeTaskList(true);
  mobileHomeSwipeCtrl?.syncHeight();
}
function selectHomeMemoFilter(key: string): void {
  st.memoTagFilter = key;
  if (key !== 'all') st.selectedCaptureTag = key;
  saveDebounced(200);
  if (memoFilterBarHandle?.instance?.$set) {
    memoFilterBarHandle.instance.$set({ activeKey: key });
  } else {
    mountMemoFilterBar();
  }
  if (st.memosCollapsed || !rootEl.querySelector<HTMLElement>('#home-memo-list-host')) {
    if (setHomeMemoListCollapsed(false)) return;
    drawKeep();
    return;
  }
  mountHomeMemoList();
  fitHomeMemoList(true);
  mobileHomeSwipeCtrl?.syncHeight();
}
function mountTodoFilterBar(): void {
  if (todoFilterBarHandle) {
    todoFilterBarHandle.destroy();
    todoFilterBarHandle = null;
  }
  const host = rootEl.querySelector<HTMLElement>('#todo-filter-bar-host');
  if (!host) return;
  todoFilterBarHandle = mountSvelteComponent(TodoFilterBar, host, {
    activeFilter: (st.homeTaskFilter || 'all') as any,
    collapsed: !!st.homeTaskListCollapsed,
    onSelectFilter: (key: string) => {
      selectHomeTaskFilter(key);
    },
    onToggleCollapse: () => {
      toggleHomeTaskList();
    },
  });
}
let memoFilterBarHandle: { instance: any; destroy: () => void } | null = null;
const MEMO_FILTER_ITEMS = [
  { key: 'all', label: '全部', cls: 'is-auto', tone: 'all' as const },
  { key: '创作', label: '创作', cls: 'is-creation', tone: 'coral' as const },
  { key: '灵感', label: '灵感', cls: 'is-inspiration', tone: 'warm' as const },
];
function mountMemoFilterBar(): void {
  if (memoFilterBarHandle) {
    memoFilterBarHandle.destroy();
    memoFilterBarHandle = null;
  }
  const host = rootEl.querySelector<HTMLElement>('#memo-filter-bar-host');
  if (!host) return;
  memoFilterBarHandle = mountSvelteComponent(PillFilterBar, host, {
    items: MEMO_FILTER_ITEMS,
    activeKey: st.memoTagFilter || 'all',
    barClass: 'quick-tag-pills',
    btnClass: 'quick-pill',
    activeClass: 'is-active',
    dataKey: 'capture-tag-filter',
    onSelect: (key: string) => {
      selectHomeMemoFilter(key);
    },
  });
}
let homeMemoListHandle: { destroy: () => void } | null = null;
function mountHomeMemoList(): void {
  if (homeMemoListHandle) {
    homeMemoListHandle.destroy();
    homeMemoListHandle = null;
  }
  const host = rootEl.querySelector<HTMLElement>('#home-memo-list-host');
  if (!host) return;
  homeMemoListHandle = mountSvelteComponent(HomeMemoList, host, {
    items: getHomeMemoItems(),
    isDouble: false,
    editIconHtml: editPencilIcon(),
  });
}
let flowStatsStripHandle: { destroy: () => void } | null = null;
function mountFlowStatsStrip(): void {
  if (flowStatsStripHandle) {
    flowStatsStripHandle.destroy();
    flowStatsStripHandle = null;
  }
  const host = rootEl.querySelector<HTMLElement>('#flow-stats-strip-host');
  if (!host) return;
  flowStatsStripHandle = mountSvelteComponent(FlowStatsStrip, host, {
    todayFocus: Number(host.dataset.todayFocus || 0),
    currentGoal: Number(host.dataset.currentGoal || 8),
    todaySub: host.dataset.todaySub || '',
    streak: Number(host.dataset.streak || 0),
    longest: Number(host.dataset.longest || 0),
    focusSum: Number(host.dataset.focusSum || 0),
    focusHours: Number(host.dataset.focusHours || 0),
    notesSum: Number(host.dataset.notesSum || 0),
    weekActive: Number(host.dataset.weekActive || 0),
  });
}
let homeTaskListObserver: ResizeObserver | null = null;
let homeMemoListObserver: ResizeObserver | null = null;
function fitHomeTaskList(skipFit?: boolean): void {
  homeTaskListObserver?.disconnect();
  homeTaskListObserver = null;
  const list = rootEl.querySelector<HTMLElement>('.workbench-todo-slab:not(.is-collapsed):not(.is-list-collapsed) .workbench-task-list');
  const rows = list?.querySelectorAll<HTMLElement>(':scope > .workbench-task-item');
  if (!list || !rows || rows.length === 0) return;
  const limit = 5;
  if (rows.length <= limit) {
    setCssPropImportant(list, 'max-height', 'none', 'important');
    setCssPropImportant(list, 'overflow-y', 'visible', 'important');
    list.classList.remove('has-home-task-overflow');
    if (!skipFit) fitHomeCardHeights();
    return;
  }
  const updateHeight = (suppressFit = false) => {
    const lastVisible = rows[limit - 1];
    if (!lastVisible || !lastVisible.isConnected) return;
    const paddingBottom = parseFloat(getComputedStyle(list).paddingBottom) || 0;
    const height = Math.ceil(lastVisible.getBoundingClientRect().bottom - list.getBoundingClientRect().top + list.scrollTop + paddingBottom) + 1;
    list.style.setProperty('max-height', `${height}px`, 'important');
    setCssPropImportant(list, 'overflow-y', 'auto', 'important');
    list.classList.add('has-home-task-overflow');
    if (!suppressFit) fitHomeCardHeights();
  };
  updateHeight(!!skipFit);
  if (typeof ResizeObserver !== 'undefined') {
    let rafId = 0;
    homeTaskListObserver = new ResizeObserver(() => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        updateHeight(false);
      });
    });
    rows.forEach((row, index) => { if (index < limit) homeTaskListObserver?.observe(row); });
  }
}
function fitHomeMemoList(skipFit?: boolean): void {
  homeMemoListObserver?.disconnect();
  homeMemoListObserver = null;
  const list = rootEl.querySelector<HTMLElement>('.workbench-capture-slab:not(.is-collapsed) .recent-memos-list');
  const rows = list?.querySelectorAll<HTMLElement>(':scope > .recent-memo-item');
  if (!list || !rows) return;
  if (rows.length <= 5) {
    setCssPropImportant(list, 'max-height', 'none', 'important');
    setCssPropImportant(list, 'overflow-y', 'visible', 'important');
    if (!skipFit) fitHomeCardHeights();
    return;
  }
  const updateHeight = (suppressFit = false) => {
    const fifth = rows[4];
    if (!fifth.isConnected) return;
    const paddingBottom = parseFloat(getComputedStyle(list).paddingBottom) || 0;
    const height = Math.ceil(fifth.getBoundingClientRect().bottom - list.getBoundingClientRect().top + list.scrollTop + paddingBottom) + 1;
    list.style.setProperty('max-height', `${height}px`, 'important');
    setCssPropImportant(list, 'overflow-y', 'auto', 'important');
    list.classList.add('has-home-memo-overflow');
    if (!suppressFit) fitHomeCardHeights();
  };
  updateHeight(!!skipFit);
  if (typeof ResizeObserver !== 'undefined') {
    let rafId = 0;
    homeMemoListObserver = new ResizeObserver(() => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        updateHeight(false);
      });
    });
    rows.forEach((row, index) => { if (index < 5) homeMemoListObserver?.observe(row); });
  }
}
let mobileMoreDrawerOpen = false;
function setupMobileBottomTabBar(): void {
  const existing = rootEl.querySelector<HTMLElement>(':scope > .mobile-bottom-dock');
  const existingDrawer = rootEl.querySelector<HTMLElement>(':scope > .mobile-more-layer');
  const isPhone = document.body.classList.contains('sb-phone-mode');
  if (!isPhone) {
    mobileMoreDrawerOpen = false;
    existing?.remove();
    existingDrawer?.remove();
    return;
  }

  const curPage = st.page || 'home';
  const curZhiku = st.zhikuMode || 'home';
  const wbOn = !st.hiddenModules?.workbench;
  const libOn = !st.hiddenModules?.library;
  const subOn = (k: string) => !st.hiddenSubModules?.[k];

  const primaryTabs: Array<{ key: string; label: string; active: boolean; dataAttr: string; svg: string }> = [];
  if (wbOn && subOn('wb:home')) {
    primaryTabs.push({
      key: 'home', label: '首页', active: curPage === 'home', dataAttr: 'data-home="1"',
      svg: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.8V20a1 1 0 0 0 1 1h4.5v-5.5a1.5 1.5 0 0 1 3 0V21H18a1 1 0 0 0 1-1V9.8"/>',
    });
  }
  if (wbOn && subOn('wb:plans')) {
    primaryTabs.push({
      key: 'plans', label: '计划', active: curPage === 'plans', dataAttr: 'data-panel="plans"',
      svg: '<rect x="3.5" y="4.5" width="17" height="16" rx="2.5"/><path d="M8 2.8v3.4M16 2.8v3.4M3.5 9.5h17"/><path d="M8 14h4M8 17.2h8"/>',
    });
  }
  if (wbOn && subOn('wb:capture')) {
    primaryTabs.push({
      key: 'capture', label: '创作', active: curPage === 'capture', dataAttr: 'data-panel="capture"',
      svg: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    });
  }
  if (libOn) {
    primaryTabs.push({
      key: 'zhiku', label: '书房', active: curPage === 'zhiku', dataAttr: 'data-open-zhiku="1"',
      svg: '<path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H11a3 3 0 0 1 3 3v14.5a2 2 0 0 0-2-2H4.5A2.5 2.5 0 0 1 2 16V5.5Z"/><path d="M22 5.5A2.5 2.5 0 0 0 19.5 3H13a3 3 0 0 0-3 3v14.5a2 2 0 0 1 2-2h7.5a2.5 2.5 0 0 0 2.5-2.5V5.5Z"/>',
    });
  }

  if (wbOn && subOn('wb:trash')) {
    primaryTabs.push({
      key: 'trash', label: '回收站', active: curPage === 'trash', dataAttr: 'data-panel="trash"',
      svg: '<path d="M3.5 6h17"/><path d="M8.5 6V4a1.5 1.5 0 0 1 1.5-1.5h4A1.5 1.5 0 0 1 15.5 4v2"/><path d="M6.5 6l.9 13.2a2 2 0 0 0 2 1.8h5.2a2 2 0 0 0 2-1.8L17.5 6"/>',
    });
  }

  mobileMoreDrawerOpen = false;
  existingDrawer?.remove();
  const totalCols = Math.max(1, primaryTabs.length);

  const zhikuSubItems = ([
    ['home', '书房首页'],
    ['shelf', '书架'],
    ...(NOTES_LIBRARY_ENABLED ? [['notes', '笔记库']] : []),
    ['roundtable', '智囊团'],
  ] as Array<[string, string]>).filter(([id]) => subOn(`lib:${id}`));

  const dock = existing || document.createElement('div');
  dock.className = 'mobile-bottom-dock';
  setSafeHtml(dock, `
    ${curPage === 'zhiku' && zhikuSubItems.length > 1 ? `
      <div class="glow-card mobile-zhiku-subbar" data-variant="section" role="tablist" aria-label="智慧书房页面切换" style="--mob-zhiku-cols:${zhikuSubItems.length}">
        ${zhikuSubItems.map(([id, lbl]) => `<button type="button" class="gradient-glow-btn mobile-zhiku-subbtn ${curZhiku === id ? 'is-active active' : ''}" data-variant="nav" data-size="sm" data-particle="off" aria-pressed="${curZhiku === id ? 'true' : 'false'}" data-zhiku-mode="${id}">${lbl}</button>`).join('')}
      </div>
    ` : ''}
    <nav class="mobile-bottom-tabbar" aria-label="移动端主导航" style="--mob-tab-cols:${totalCols}">
      ${primaryTabs.map(t => `
        <button type="button" class="gradient-glow-btn mobile-tab-btn ${t.active ? 'is-active active' : ''}" data-variant="nav" data-size="sm" data-particle="off" aria-pressed="${t.active ? 'true' : 'false'}" ${t.dataAttr}>
          <span class="mobile-tab-ico"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${t.svg}</svg></span><span class="mobile-tab-lbl">${t.label}</span>
        </button>
      `).join('')}
    </nav>
  `);
  if (!existing) rootEl.appendChild(dock);
}

let mobileHomeSwipeIdx = 0;
let mobileHomeSwipeCtrl: SwipePagerController | null = null;
let mobileMonthPane: 'goal' | 'agenda' = 'goal';
function renderMobileHomeFinanceSlideInner(): string {
  // 手机 & 平板竖屏首页「随手记账」专属页：完整融合财务账本全部能力（KPI / 预算 / 账户资产 / 极速记账 / 图表 / 按天明细）
  return renderFinancePage();
}

function setupMobileHomeSwipe(): void {
  const layout = rootEl.querySelector<HTMLElement>('.workbench-layout');
  if (!layout) return;
  const isPhone = document.body.classList.contains('sb-phone-mode')
    || (document.body.classList.contains('sb-tablet-mode') && window.innerWidth <= 960);
  const existingWrap = layout.querySelector<HTMLElement>(':scope > .mobile-home-swipe-wrap');

  if (!isPhone) {
    layout.classList.remove('is-finance-exclusive');
    if (existingWrap) {
      mobileHomeSwipeCtrl?.destroy();
      mobileHomeSwipeCtrl = null;
      const centerCol = layout.querySelector<HTMLElement>(':scope > .workbench-center-col');
      const sideStack = layout.querySelector<HTMLElement>(':scope > .side-stack');
      const todo = existingWrap.querySelector<HTMLElement>('.workbench-todo-slab');
      const capture = existingWrap.querySelector<HTMLElement>('.workbench-capture-slab');
      if (centerCol && todo) centerCol.prepend(todo);
      if (sideStack && capture) sideStack.prepend(capture);
      existingWrap.remove();
    }
    return;
  }

  const todo = layout.querySelector<HTMLElement>('.workbench-todo-slab');
  const capture = layout.querySelector<HTMLElement>('.workbench-capture-slab');
  if (!todo || !capture) return;

  const enableQuadrantSlide = isProUnlocked() && !(st.hiddenSubModules && st.hiddenSubModules['wb:quadrant']);
  const enableFinanceSlide = ATTENDANCE_ENABLED && isProUnlocked() && !(st.hiddenSubModules && st.hiddenSubModules['wb:finance']);
  const tabDefs: Array<{ kind: 'todo' | 'capture' | 'quadrant' | 'finance'; label: string }> = [
    { kind: 'todo', label: '待办事项' },
    { kind: 'capture', label: '灵感创作' },
    ...(enableQuadrantSlide ? [{ kind: 'quadrant' as const, label: '四象限法' }] : []),
    ...(enableFinanceSlide ? [{ kind: 'finance' as const, label: '财务管理' }] : []),
  ];
  const maxIdx = tabDefs.length - 1;
  if (mobileHomeSwipeIdx > maxIdx) mobileHomeSwipeIdx = 0;

  if (!existingWrap) {
    const wrap = document.createElement('div');
    wrap.className = 'mobile-home-swipe-wrap';
    // 手机端与平板竖屏统一调用封版 .glow-card + glowButton 组件，视觉与交互 100% 一致
    setSafeHtml(wrap, `
      <div class="glow-card mobile-home-swipe-tabs has-${tabDefs.length}-tabs" data-variant="section" role="tablist" aria-label="首页核心模块切换">
        ${tabDefs.map((td, idx) => `<button type="button" class="gradient-glow-btn mobile-swipe-tab ${mobileHomeSwipeIdx === idx ? 'is-active active' : ''}" data-variant="nav" data-size="sm" data-particle="off" aria-pressed="${mobileHomeSwipeIdx === idx ? 'true' : 'false'}" data-swipe-idx="${idx}">${td.label}</button>`).join('')}
      </div>
      <div class="mobile-home-swipe-track"></div>
    `);
    const track = wrap.querySelector<HTMLElement>('.mobile-home-swipe-track')!;
    track.appendChild(todo);
    track.appendChild(capture);
    const slides: HTMLElement[] = [todo, capture];
    if (enableQuadrantSlide) {
      const quadSlide = document.createElement('section');
      quadSlide.className = 'glow-card mobile-home-quadrant-slab';
      quadSlide.setAttribute('data-variant', 'page');
      quadSlide.setAttribute('data-hover', 'none');
      setSafeHtml(quadSlide, renderPlanQuadrantTab());
      track.appendChild(quadSlide);
      slides.push(quadSlide);
    }
    if (enableFinanceSlide) {
      const finSlide = document.createElement('section');
      finSlide.className = 'glow-card mobile-home-finance-slab';
      finSlide.setAttribute('data-variant', 'page');
      finSlide.setAttribute('data-hover', 'none');
      setSafeHtml(finSlide, renderMobileHomeFinanceSlideInner());
      track.appendChild(finSlide);
      slides.push(finSlide);
    }
    layout.prepend(wrap);

    const tabs = wrap.querySelectorAll<HTMLButtonElement>('.mobile-swipe-tab');
    const syncPlaceholders = () => {
      const taskInp = todo.querySelector<HTMLInputElement>('.workbench-task-input');
      if (taskInp) taskInp.placeholder = '添加待办…';
      const memoInp = capture.querySelector<HTMLTextAreaElement>('.workbench-quick-textarea');
      if (memoInp) memoInp.placeholder = '随手记点什么…';
    };

    const syncTabVisual = (idx: number) => {
      mobileHomeSwipeIdx = Math.max(0, Math.min(slides.length - 1, idx));
      layout.classList.toggle('is-finance-exclusive', mobileHomeSwipeIdx >= 2);
      tabs.forEach((t, i) => {
        const on = i === mobileHomeSwipeIdx;
        t.classList.toggle('is-active', on);
        t.classList.toggle('active', on);
        t.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    };

    layout.classList.toggle('is-finance-exclusive', mobileHomeSwipeIdx >= 2);

    mobileHomeSwipeCtrl?.destroy();
    mobileHomeSwipeCtrl = attachMobileSwipeTrack({
      track,
      slides,
      initialIndex: mobileHomeSwipeIdx,
      onIndexChange: (idx) => syncTabVisual(idx),
    });

    tabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Math.max(0, Math.min(slides.length - 1, Number(btn.dataset.swipeIdx || 0)));
        syncTabVisual(idx);
        mobileHomeSwipeCtrl?.goTo(idx, true);
      });
    });

    syncPlaceholders();
  } else {
    layout.classList.toggle('is-finance-exclusive', mobileHomeSwipeIdx >= 2);
    const taskInp = todo.querySelector<HTMLInputElement>('.workbench-task-input');
    if (taskInp) taskInp.placeholder = '添加待办…';
    const memoInp = capture.querySelector<HTMLTextAreaElement>('.workbench-quick-textarea');
    if (memoInp) memoInp.placeholder = '随手记点什么…';
    const quadSlide = existingWrap.querySelector<HTMLElement>('.mobile-home-quadrant-slab');
    if (quadSlide) {
      setSafeHtml(quadSlide, renderPlanQuadrantTab());
    }
    const finSlide = existingWrap.querySelector<HTMLElement>('.mobile-home-finance-slab');
    if (finSlide) {
      setSafeHtml(finSlide, renderMobileHomeFinanceSlideInner());
    }
    mobileHomeSwipeCtrl?.syncHeight();
  }
}

function fitHomeCardHeights(): void {
  const todo = rootEl.querySelector<HTMLElement>('.workbench-todo-slab');
  const memo = rootEl.querySelector<HTMLElement>('.workbench-capture-slab');
  if (!todo || !memo) return;
  // 左右卡片头部(50px)、输入框(48px)、筛选栏(30px)、5条列表(42px×5+6px×4)与内边距完全对称：
  // 不再互锁外框固定 height，满5条自然像素级等高，任一侧折叠/展开绝不影响另一侧。
  todo.style.removeProperty('height');
  memo.style.removeProperty('height');
}
let weekOverviewKeyHandler: ((ev: KeyboardEvent) => void) | null = null;
function closeWeekOverviewModal(): void {
  const portal = document.getElementById('riyue-week-overview-portal');
  if (portal) portal.remove();
  if (weekOverviewKeyHandler) {
    window.removeEventListener('keydown', weekOverviewKeyHandler, true);
    weekOverviewKeyHandler = null;
  }
}
function openWeekOverviewModal(): void {
  if (document.body.classList.contains('sb-phone-mode')) return;
  closeWeekOverviewModal();
  const holder = document.createElement('div');
  holder.id = 'riyue-week-overview-portal';
  holder.className = 'glow-modal-backdrop week-overview-portal istarry-v5-root';
  holder.dataset.skin = rootEl.dataset.skin || st.skin || 'pixel';
  holder.dataset.layout = rootEl.dataset.layout || 'pixel';
  setSafeHtml(holder, renderWeekOverviewModalHtml(
    { st, day, addDays, getWeekStart, getWeekNumber, esc, renderCopyTitle },
    st.weekPlans || [],
    st.monthPlans || []
  ));
  document.body.appendChild(holder);

  holder.addEventListener('click', (e) => {
    const target = e.target as HTMLElement | null;
    if (!target) return;
    if (target === holder || target.closest('[data-close-week-overview]')) {
      armModalCloseClickSwallow();
      closeWeekOverviewModal();
      return;
    }
    const jumpBtn = target.closest<HTMLElement>('[data-wov-jump-day]');
    if (jumpBtn && jumpBtn.dataset.wovJumpDay) {
      st.weekFocusDate = jumpBtn.dataset.wovJumpDay;
      st.weekViewMode = 'focus';
      save();
      closeWeekOverviewModal();
      drawKeep();
    }
  });

  weekOverviewKeyHandler = (ev: KeyboardEvent) => {
    if (ev.key === 'Escape') {
      ev.preventDefault();
      ev.stopPropagation();
      closeWeekOverviewModal();
    }
  };
  window.addEventListener('keydown', weekOverviewKeyHandler, true);
}

function drawKeep(restoreSelector?: string){
  const y = rootEl.scrollTop;
  const mainScroll = rootEl.querySelector<HTMLElement>('#main')?.scrollTop || 0;
  const innerScroll = rootEl.querySelector<HTMLElement>('.pixel-inner-container')?.scrollTop || 0;
  const taskListScroll = rootEl.querySelector<HTMLElement>('.workbench-task-list')?.scrollTop || 0;
  const monthGoalsScroll = rootEl.querySelector<HTMLElement>('.month-sprint-cards')?.scrollTop || 0;
  const monthDatedScroll = rootEl.querySelector<HTMLElement>('.month-dated-list')?.scrollTop || 0;
  const weekAgendaScroll = rootEl.querySelector<HTMLElement>('.week-desk-v4-agenda')?.scrollTop || 0;
  const weekTableEl = rootEl.querySelector<HTMLElement>('.week-excel-sheet-table');
  const weekTableScrollLeft = weekTableEl?.scrollLeft || 0;
  const weekTableScrollTop = weekTableEl?.scrollTop || 0;
  const studioListScroll = rootEl.querySelector<HTMLElement>('.capture-studio-list')?.scrollTop || 0;
  const active = document.activeElement as HTMLInputElement;
  const activeSelector = restoreSelector || (active?.hasAttribute('data-capture-search') ? '[data-capture-search]' : (active?.hasAttribute('data-compass-search') ? '[data-compass-search]' : null));
  const selStart = active?.selectionStart;
  const selEnd = active?.selectionEnd;
  draw();
  rootEl.scrollTop = y;
  const mainEl2 = rootEl.querySelector<HTMLElement>('#main');
  if (mainEl2) mainEl2.scrollTop = mainScroll;
  const innerEl = rootEl.querySelector<HTMLElement>('.pixel-inner-container');
  if (innerEl) innerEl.scrollTop = innerScroll;
  const taskList = rootEl.querySelector<HTMLElement>('.workbench-task-list');
  if (taskList) {
    applyCssProps(taskList, { "scroll-behavior": 'auto' });
    taskList.scrollTop = taskListScroll;
    applyCssProps(taskList, { "scroll-behavior": '' });
  }
  const monthGoals = rootEl.querySelector<HTMLElement>('.month-sprint-cards');
  if (monthGoals) {
    applyCssProps(monthGoals, { "scroll-behavior": 'auto' });
    monthGoals.scrollTop = monthGoalsScroll;
    applyCssProps(monthGoals, { "scroll-behavior": '' });
  }
  const monthDated = rootEl.querySelector<HTMLElement>('.month-dated-list');
  if (monthDated) {
    applyCssProps(monthDated, { "scroll-behavior": 'auto' });
    monthDated.scrollTop = monthDatedScroll;
    applyCssProps(monthDated, { "scroll-behavior": '' });
  }
  const weekAgenda = rootEl.querySelector<HTMLElement>('.week-desk-v4-agenda');
  if (weekAgenda) weekAgenda.scrollTop = weekAgendaScroll;
  const weekTableEl2 = rootEl.querySelector<HTMLElement>('.week-excel-sheet-table');
  if (weekTableEl2) {
    weekTableEl2.scrollLeft = weekTableScrollLeft;
    weekTableEl2.scrollTop = weekTableScrollTop;
  }
  const studioListEl2 = rootEl.querySelector<HTMLElement>('.capture-studio-list');
  if (studioListEl2) studioListEl2.scrollTop = studioListScroll;
  if(activeSelector) {
    const el = rootEl.querySelector<HTMLInputElement>(activeSelector);
    if(el) {
      el.focus();
      try {
        if(selStart !== null && selStart !== undefined && selEnd !== null && selEnd !== undefined) {
          el.setSelectionRange(selStart, selEnd);
        }
      } catch(e) {}
    }
  }
  // 防止弹窗/表单重绘销毁聚焦中的输入框导致 focusout 不触发、sb-kb-open 残留卡死隐藏手机端底部导航栏
  if (document.body.classList.contains('sb-kb-open')) {
    const ae = document.activeElement as HTMLElement | null;
    const isLiveInput = Boolean(
      ae && ae.isConnected && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.isContentEditable)
    );
    if (!isLiveInput) {
      document.body.classList.remove('sb-kb-open');
      document.documentElement.style.removeProperty('--sb-kb-pad');
      document.documentElement.style.removeProperty('--sb-kb-height');
    }
  }
}
function syncTrashSelectionUI(){
  const selected=new Set<string>(st.trashSelection||[]);
  const checkboxes=[...rootEl.querySelectorAll<HTMLInputElement>('[data-trash-select]')];
  checkboxes.forEach(input=>{
    const checked = selected.has(input.dataset.trashSelect||'');
    input.checked = checked;
    const itemCard = input.closest('.trash-card, .trash-item');
    if (itemCard) itemCard.classList.toggle('is-selected', checked);
  });
  const visibleSelected=checkboxes.filter(input=>input.checked).length;
  rootEl.querySelector('.trash-actions-toolbar')?.classList.toggle('has-selection',visibleSelected>0);
  const toggle=rootEl.querySelector<HTMLButtonElement>('[data-trash-toggle-all]');
  if(toggle) {
    const isAll = checkboxes.length>0&&visibleSelected===checkboxes.length;
    toggle.classList.toggle('is-active', isAll);
    toggle.textContent = isAll ? '取消全选' : '全选所有';
  }
  const count=rootEl.querySelector<HTMLElement>('.trash-selection-badge, [data-trash-selection-count]');
  if(count) {
    count.textContent = `已选 ${visibleSelected} / ${checkboxes.length} 项`;
    count.classList.toggle('is-active', visibleSelected > 0);
  }
  rootEl.querySelectorAll<HTMLButtonElement>('[data-trash-restore-selected],[data-trash-delete-selected]').forEach(button=>{
    button.disabled = visibleSelected === 0;
  });
}
function lockPixelSkyHeight(){
  const isPhoneSky = document.body.classList.contains('sb-phone-mode');
  const baseHeight = isPhoneSky ? 64 : ([140,170,210,250].includes(st.skyBannerHeight)?st.skyBannerHeight:140);
  const hidden = st.showSkyBanner === false;
  const height = hidden ? 0 : baseHeight;
  rootEl.style.setProperty('--pixel-sky-height',`${height}px`);
  rootEl.querySelectorAll<HTMLElement>('.pixel-sky-stage').forEach(stage=>{
    stage.classList.toggle('is-hidden', hidden);
    stage.classList.remove('is-collapsed');
    stage.style.setProperty('--pixel-sky-height',`${height}px`);
    if (hidden) {
      setCssPropImportant(stage, 'display', 'none', 'important');
      stage.style.removeProperty('height');
      stage.style.removeProperty('min-height');
      stage.style.removeProperty('max-height');
      stage.style.removeProperty('flex-basis');
    } else {
      stage.style.removeProperty('display');
      stage.style.setProperty('height',`${height}px`,'important');
      stage.style.setProperty('min-height',`${height}px`,'important');
      stage.style.setProperty('max-height',`${height}px`,'important');
      stage.style.setProperty('flex-basis',`${height}px`,'important');
    }
  });
  rootEl.querySelectorAll<HTMLElement>('.pixel-flow-wrap').forEach(flow=>{
    flow.style.setProperty('--pixel-sky-height',`${height}px`);
    flow.dataset.skyHidden = hidden ? '1' : '0';
  });
}
// Single event delegation: all nine distinct render trees invoke the same data operations.
rootEl.addEventListener('click',async e=>{
  const target=e.target as HTMLElement;
  const refreshHeatmapCardOnly=()=>{
    const card=rootEl.querySelector<HTMLElement>('.pixel-flow-heatmap-card');
    if(card){replaceWithSafeHtml(card, renderFlowHeatmap());mountFlowStatsStrip();}else{drawKeep();}
  };
  const heatClose=target.closest('[data-heat-close]');
  if(heatClose){heatmapPickedDate=null;refreshHeatmapCardOnly();e.stopImmediatePropagation();return}
  const heatCell=target.closest<HTMLElement>('[data-heat-day]');
  if(heatCell){const picked=heatCell.dataset.heatDay||'';heatmapPickedDate=heatmapPickedDate===picked?null:picked;refreshHeatmapCardOnly();e.stopImmediatePropagation();return}
  if(target.id==='trashNoticeOverlay'){
    target.remove();
    pendingTrashNoticeAction=null;
    return;
  }
  if(st.monthGoalModalOpen){
    const modalBox=target.closest('.month-goal-modal');
    const closeBtn=target.closest('[data-close-month-goal-modal]');
    if(closeBtn||!modalBox){
      st.monthGoalModalOpen=false;
      save();drawKeep();return;
    }
  }
  const trashCatBtn=target.closest<HTMLButtonElement>('[data-trash-category-filter]');
  if(trashCatBtn){
    st.trashCategoryFilter=trashCatBtn.dataset.trashCategoryFilter||'all';
    save();drawKeep();return;
  }
  const clearTrashSearch=target.closest('[data-clear-trash-search]');
  if(clearTrashSearch){
    st.trashSearchQuery='';
    save();drawKeep();return;
  }
  const progressButton=target.closest<HTMLButtonElement>('[data-plan-progress-step]');
  if(progressButton){
    const [type,id,deltaText]=progressButton.dataset.planProgressStep!.split(':');
    const delta=Number(deltaText);const list=type==='year'?(st.yearPlans||[]):type==='month'?(st.monthPlans||[]):(st.weekPlans||[]);const item=list.find((x:any)=>x.id===id);
    if(item){if(delta===100){if(Number(item.progress||0)>=100){item.progress=90;item.status='进行中';delete item.completedAt;save();drawKeep();toast('已恢复推进，进度调整为 90%')}else{item.progress=100;item.status='已达成';item.completedAt=Date.now();save();drawKeep();toast('目标已标记达成 · 进度 100%')}}else{item.progress=Math.max(0,Math.min(100,(Number(item.progress)||0)+delta));item.status=item.progress>=100?'已达成':'进行中';if(item.progress<100)delete item.completedAt;save();drawKeep();toast(`进度已更新为 ${item.progress}%`)}}
    e.stopImmediatePropagation();return;
  }
  const progressSetButton=target.closest<HTMLButtonElement>('[data-plan-progress-set]');
  if(progressSetButton){
    const [type,id,valText]=progressSetButton.dataset.planProgressSet!.split(':');
    const val=Number(valText);const list=type==='year'?(st.yearPlans||[]):type==='month'?(st.monthPlans||[]):(st.weekPlans||[]);const item=list.find((x:any)=>x.id===id);
    if(item){
      item.progress=Math.max(0,Math.min(100,val));
      item.status=item.progress>=100?'已达成':'进行中';
      if(item.progress>=100)item.completedAt=Date.now();else delete item.completedAt;
      save();drawKeep();toast(`进度已设定为 ${item.progress}%`);
    }
    e.stopImmediatePropagation();return;
  }
},true);
rootEl.addEventListener('change', e => {
  const monthSelect=(e.target as HTMLElement).closest<HTMLSelectElement>('[data-month-year], [data-month-month]');
  if(monthSelect){
    const controls=monthSelect.closest('.month-nav-display');
    const year=Number(controls?.querySelector<HTMLSelectElement>('[data-month-year]')?.value);
    const month=Number(controls?.querySelector<HTMLSelectElement>('[data-month-month]')?.value);
    if(year>=1900&&year<=2200&&month>=1&&month<=12){
      st.selectedMonth=`${year}-${String(month).padStart(2,'0')}`;
      st.selectedMonthGoalId=null;
      save();drawKeep();
    }
    return;
  }
  const planDateInput=(e.target as HTMLElement).closest<HTMLInputElement>('.task-inline-edit input[name="due"], .wie-form input[name="due"], input.plan-date-input');
  if(planDateInput){
    const form=planDateInput.closest<HTMLFormElement>('form');
    const dateBtn=form?.querySelector<HTMLButtonElement>('.task-edit-date-btn, .wie-date-btn');
    if(dateBtn){
      const val=planDateInput.value;
      const isWie=form?.classList.contains('wie-form') || dateBtn.classList.contains('wie-date-btn');
      if(val){
        dateBtn.classList.add('has-date');
        const titleText=isWie ? `日程日期：${val}` : `截止日期：${val}`;
        dateBtn.title=titleText;
        dateBtn.setAttribute('aria-label',titleText);
        let textSpan=dateBtn.querySelector('.task-edit-date-text');
        if(!textSpan){
          textSpan=document.createElement('span');
          textSpan.className='task-edit-date-text';
          dateBtn.appendChild(textSpan);
        }
        textSpan.textContent=isWie ? val : fmtMMDD(val.slice(0,10));
      } else {
        dateBtn.classList.remove('has-date');
        const defaultTitle=isWie ? '选择日程日期' : '选择截止日期';
        dateBtn.title=defaultTitle;
        dateBtn.setAttribute('aria-label',defaultTitle);
        if(isWie){
          let textSpan=dateBtn.querySelector('.task-edit-date-text');
          if(textSpan) textSpan.textContent='选择日期';
        } else {
          dateBtn.querySelector('.task-edit-date-text')?.remove();
        }
      }
    }
    return;
  }
  const input=(e.target as HTMLElement).closest<HTMLInputElement>('.month-entry-date');
  if(!input)return;
  const form=input.closest<HTMLFormElement>('.month-entry-form');
  form?.classList.toggle('has-date',!!input.value);
  const calendar=form?.querySelector<HTMLButtonElement>('.month-entry-calendar');
  if(calendar){const label=input.value?`已选择 ${input.value}，点击修改日期`:'点击选择日期';calendar.title=label;calendar.setAttribute('aria-label',label)}
});

rootEl.addEventListener('mousedown', (e: MouseEvent) => {
  const target = e.target as HTMLElement;

  // 1. 全周一览：列宽默认采用固定规范布局，移除拖拽调整宽窄干扰

  // 2. 全周一览：横向单行独立行高拖拽调节 (每一行如数列般独立调节)
  const rowResizer = target.closest<HTMLElement>('.wt-row-resizer');
  if (rowResizer) {
    e.preventDefault();
    const tr = rowResizer.closest<HTMLTableRowElement>('tr.wt-row');
    if (!tr) return;
    const rowKey = rowResizer.dataset.resizeRowKey || tr.dataset.weekPlanId || tr.dataset.rowDate;
    if (!rowKey) return;

    rowResizer.classList.add('is-active');
    applyCssProps(document.body, { "cursor": 'row-resize' });
    const startY = e.clientY;
    const startHeight = tr.getBoundingClientRect().height || 40;
    let currentNewHeight = startHeight;
    let rafId: number | null = null;

    const onMouseMove = (moveEv: MouseEvent) => {
      const delta = moveEv.clientY - startY;
      currentNewHeight = Math.max(26, Math.min(260, Math.round(startHeight + delta)));
      if (rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        tr.style.height = `${currentNewHeight}px`;
      });
    };

    const onMouseUp = () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
      applyCssProps(document.body, { "cursor": '' });
      rowResizer.classList.remove('is-active');
      st.weekTableRowHeights = st.weekTableRowHeights || {};
      st.weekTableRowHeights[rowKey] = currentNewHeight;
      save();
    };

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
    return;
  }
});
const datePopoverInput = (popover: HTMLElement): HTMLInputElement | null => {
  const id = popover.dataset.targetInput || '';
  const bound = id ? document.getElementById(id) as HTMLInputElement | null : null;
  if (bound) return bound;
  return rootEl.querySelector<HTMLInputElement>(`.month-${popover.dataset.inputSide === 'goal' ? 'goal' : 'schedule'}-entry .month-entry-date`);
};
const onDocumentChange = (e: Event) => {
  const select=(e.target as HTMLElement).closest<HTMLSelectElement>('[data-month-date-year], [data-month-date-month]');
  const popover=select?.closest<HTMLElement>('.month-date-popover');
  if(!popover)return;
  const year=Number(popover.querySelector<HTMLSelectElement>('[data-month-date-year]')?.value);
  const month=Number(popover.querySelector<HTMLSelectElement>('[data-month-date-month]')?.value);
  if(year<1900||year>2200||month<1||month>12)return;
  const dateInput=datePopoverInput(popover);
  const replacement=document.createElement('div');
  setSafeHtml(replacement, renderMonthDatePopover(`${year}-${String(month).padStart(2,'0')}`,dateInput?.value||''));
  const nextPopover=replacement.firstElementChild as HTMLElement;
  nextPopover.dataset.skin=rootEl.getAttribute('data-skin')||'pixel';
  applyCssProps(nextPopover, { "position": 'fixed' });nextPopover.style.left=popover.style.left;nextPopover.style.top=popover.style.top;
  nextPopover.dataset.inputSide=popover.dataset.inputSide;
  nextPopover.dataset.targetInput=popover.dataset.targetInput||'';
  popover.replaceWith(nextPopover);
};
document.addEventListener('change', onDocumentChange);

const onDocumentClick = (e: MouseEvent) => {
  const target=e.target as HTMLElement;
  const pickerToggle = target.closest<HTMLElement>('[data-toggle-picker]');
  if (pickerToggle) {
    const wrap = pickerToggle.closest<HTMLElement>('[data-month-picker-wrap], [data-week-picker-wrap]');
    const pop = wrap?.querySelector<HTMLElement>('.month-picker-dropdown, .week-picker-dropdown');
    if (pop) {
      const isHidden = pop.classList.contains('is-hidden');
      document.querySelectorAll('.month-picker-dropdown, .week-picker-dropdown').forEach(p => p.classList.add('is-hidden'));
      document.querySelectorAll('[data-toggle-picker]').forEach(button => button.setAttribute('aria-expanded', 'false'));
      if (isHidden) pop.classList.remove('is-hidden');
      pickerToggle.setAttribute('aria-expanded', String(isHidden));
    }
    return;
  }
  const selectWeekBtn = target.closest<HTMLElement>('[data-select-week-monday]');
  if (selectWeekBtn) {
    const targetMonday = selectWeekBtn.dataset.selectWeekMonday;
    if (targetMonday) {
      const curMonday = getWeekStart(day(0));
      const diffMs = new Date(`${targetMonday}T12:00:00`).getTime() - new Date(`${curMonday}T12:00:00`).getTime();
      st.weekOffset = Math.round(diffMs / (7 * 24 * 60 * 60 * 1000));
      st.weekFocusDate = null;
      st.weekQuickAddDate = null;
      save(); drawKeep();
      return;
    }
  }
  const selectYearBtn = target.closest<HTMLElement>('[data-select-year]');
  if (selectYearBtn) {
    const year = Number(selectYearBtn.dataset.selectYear);
    const curParts = (st.selectedMonth || day(0).slice(0, 7)).split('-');
    const month = curParts[1] || '01';
    st.selectedMonth = `${year}-${month}`;
    st.selectedMonthGoalId = null;
    save(); drawKeep();
    return;
  }
  const selectMonthBtn = target.closest<HTMLElement>('[data-select-month]');
  if (selectMonthBtn) {
    const month = Number(selectMonthBtn.dataset.selectMonth);
    const curParts = (st.selectedMonth || day(0).slice(0, 7)).split('-');
    const year = curParts[0] || String(new Date().getFullYear());
    st.selectedMonth = `${year}-${String(month).padStart(2, '0')}`;
    st.selectedMonthGoalId = null;
    save(); drawKeep();
    return;
  }
  if (!target.closest('[data-month-picker-wrap], [data-week-picker-wrap]')) {
    const openPicks = document.querySelectorAll('.month-picker-dropdown:not(.is-hidden), .week-picker-dropdown:not(.is-hidden)');
    if (openPicks.length > 0) {
      openPicks.forEach(p => p.classList.add('is-hidden'));
      document.querySelectorAll('[data-toggle-picker][aria-expanded="true"]').forEach(button => button.setAttribute('aria-expanded', 'false'));
    }
  }
  const popover=target.closest<HTMLElement>('.month-date-popover');
  if(!popover){
    if(!target.closest('[data-open-month-entry-calendar], [data-open-plan-date-picker]')) {
      const openPops = document.querySelectorAll('.month-date-popover');
      if (openPops.length > 0) openPops.forEach(el => el.remove());
    }
    return;
  }
  const dateInput=datePopoverInput(popover);
  const nav=target.closest<HTMLButtonElement>('[data-month-date-nav]');
  if(nav){
    const [year,month]=popover.dataset.calendarMonth!.split('-').map(Number);
    const next=new Date(year,month-1+Number(nav.dataset.monthDateNav),1);
    const nextMonth=`${next.getFullYear()}-${String(next.getMonth()+1).padStart(2,'0')}`;
    const replacement=document.createElement('div');setSafeHtml(replacement, renderMonthDatePopover(nextMonth,dateInput?.value||''));
    const nextPopover=replacement.firstElementChild as HTMLElement;
    nextPopover.dataset.skin=rootEl.getAttribute('data-skin')||'pixel';
    applyCssProps(nextPopover, { "position": 'fixed' });nextPopover.style.left=popover.style.left;nextPopover.style.top=popover.style.top;
    nextPopover.dataset.inputSide=popover.dataset.inputSide;
    nextPopover.dataset.targetInput=popover.dataset.targetInput||'';
    popover.replaceWith(nextPopover);return;
  }
  const choice=target.closest<HTMLButtonElement>('[data-month-date-choice]');
  if(choice&&dateInput)dateInput.value=choice.dataset.monthDateChoice||'';
  else if(target.closest('[data-month-date-clear]')&&dateInput)dateInput.value='';
  else return;
  dateInput.dispatchEvent(new Event('change',{bubbles:true}));
  popover.remove();
};
document.addEventListener('click', onDocumentClick);
/**
 * 统一兜底：任何弹窗遮罩的空白处被按下，都等同于点了「取消」。
 * 捕获阶段执行，DOM 重绘之前就把关闭动作发出去，不会被 drawKeep 冲掉。
 * 第三项是「虽然是浮层但属于弹窗本体」的豁免选择器（拆解弹窗的下拉菜单 / 日历
 * 是挪到 holder 上的，DOM 上已经不在 .decompose-modal 里，必须单独豁免，否则
 * 点「每天 / 每周固定」的选项会被当成点空白把弹窗关掉）。
 */
const MODAL_BACKDROP_PAIRS: Array<[string, string, string?]> = [
  ['.capture-modal-backdrop', '.capture-modal'],
  ['.annual-editor-backdrop', '.annual-map-v4-editor'],
  ['.month-goal-modal-overlay', '.month-goal-modal'],
  ['.decompose-portal', '.decompose-modal', '[data-dc-select-menu], [data-dc-select], .dc-calendar, [data-dc-calendar]'],
  ['.sb-mobile-edit-backdrop', '.sb-mobile-edit-sheet'],
  ['.riyue-retro-confirm-overlay', '.riyue-retro-confirm-card'],
  ['.trash-notice-modal-overlay', '.trash-notice-modal'],
  ['.week-overview-portal', '.week-overview-modal'],
  ['.flow-rule-portal', '.flow-rule-modal'],
  ['.flow-reset-portal', '.flow-reset-modal'],
  ['.sky-station-backdrop', '.sky-station-popover'],
  ['.glow-modal-backdrop', '.glow-modal'],
];
const findBackdropBlankLayer = (t: HTMLElement | null): HTMLElement | null => {
  if (!t || !t.isConnected || typeof t.closest !== 'function') return null;
  for (const [layerSel, bodySel, exemptSel] of MODAL_BACKDROP_PAIRS) {
    const layer = t.closest(layerSel) as HTMLElement | null;
    if (!layer) continue;
    // 点在弹窗本体里 → 不处理
    if (t.closest(bodySel)) return null;
    // 点在弹窗自己的浮层（下拉 / 日历）里 → 不处理
    if (exemptSel && t.closest(exemptSel)) return null;
    return layer;
  }
  return null;
};
let pendingBackdropCloseLayer: HTMLElement | null = null;
let lastModalInsidePressAt = 0;
// 按下阶段（pointerdown / mousedown / touchstart）：严禁直接移除遮罩，仅阻断事件并登记待关闭遮罩，
// 从根源消灭移动端/平板端 Ghost Click 穿透；若按下落在弹窗本体内部，则打上时间戳，防止软键盘弹起导致弹窗位移后误触发遮罩关闭。
const onModalBackdropBlankDown = (ev: Event) => {
  if (!ev.isTrusted) return;
  const target = ev.target as HTMLElement | null;
  const layer = findBackdropBlankLayer(target);
  if (!layer) {
    pendingBackdropCloseLayer = null;
    if (target && typeof target.closest === 'function') {
      for (const [, bodySel, exemptSel] of MODAL_BACKDROP_PAIRS) {
        if (target.closest(bodySel) || (exemptSel && target.closest(exemptSel))) {
          lastModalInsidePressAt = Date.now();
          break;
        }
      }
    }
    return;
  }
  pendingBackdropCloseLayer = layer;
  if (ev.cancelable) ev.preventDefault();
  ev.stopPropagation();
  try { (ev as any).stopImmediatePropagation?.(); } catch (_) {}
};
// 抬起/点击阶段（touchend / pointerup / click）：仅当「按下阶段确实落在遮罩空白处」才关闭弹窗并上膛 320ms 物理拦截锁；
// 若按下在弹窗内部（如平板/手机点输入框后软键盘顶起导致弹窗收缩、抬手/click 错落到遮罩上），直接吞掉该错位 click，绝不关窗！
const onModalBackdropBlankRelease = (ev: Event) => {
  if (!ev.isTrusted) return;
  const targetLayer = findBackdropBlankLayer(ev.target as HTMLElement | null);
  if (!pendingBackdropCloseLayer || !pendingBackdropCloseLayer.isConnected) {
    // 软键盘弹出导致弹窗上移后的错位 click：按下在弹窗内、click 落到遮罩上 → 直接吞掉，绝不关闭弹窗
    if (targetLayer && Date.now() - lastModalInsidePressAt < 1200) {
      if (ev.cancelable) ev.preventDefault();
      ev.stopPropagation();
      try { (ev as any).stopImmediatePropagation?.(); } catch (_) {}
    }
    return;
  }
  const layer = pendingBackdropCloseLayer;
  if (ev.type === 'click' && Date.now() - Number(document.documentElement.dataset.modalDragAt || 0) < 300) {
    pendingBackdropCloseLayer = null;
    return;
  }
  pendingBackdropCloseLayer = null;
  if (ev.cancelable) ev.preventDefault();
  ev.stopPropagation();
  try { (ev as any).stopImmediatePropagation?.(); } catch (_) {}
  layer.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  armModalCloseClickSwallow();
};
window.addEventListener('pointerdown', onModalBackdropBlankDown, { capture: true, passive: false });
window.addEventListener('mousedown', onModalBackdropBlankDown, { capture: true, passive: false });
window.addEventListener('touchstart', onModalBackdropBlankDown, { capture: true, passive: false });
window.addEventListener('touchend', onModalBackdropBlankRelease, { capture: true, passive: false });
window.addEventListener('pointerup', onModalBackdropBlankRelease, { capture: true, passive: false });
window.addEventListener('click', onModalBackdropBlankRelease, { capture: true, passive: false });
installModalClickGuard();

/**
 * 年计划「新建 / 编辑年度目标」：点遮罩空白直接关，不再依赖事件委托与 :has() 兼容性。
 * 之前这条路上的关闭要靠 rootEl 的 click 委托 + 卡片层叠抬升，任一处不成立就关不掉。
 */
const isYearEditorBackdropBlank = (ev: Event): boolean => {
  const t = ev.target as HTMLElement | null;
  if (!t || typeof t.closest !== 'function') return false;
  if (t.closest('.annual-map-v4-editor')) return false;
  return !!t.closest('.annual-editor-backdrop');
};
const onYearEditorBackdropPress = (ev: Event) => {
  if (!isYearEditorBackdropBlank(ev)) return;
  ev.stopPropagation();
};
const onYearEditorBackdropClose = (ev: Event) => {
  if (!isYearEditorBackdropBlank(ev)) return;
  ev.stopPropagation();
  ev.preventDefault();
  if (!(st.editingYearPlanId || st.creatingYearPlan)) return;
  st.editingYearPlanId = null;
  st.creatingYearPlan = false;
  st.prefillYearPlan = null;
  if (!(st.yearPlans || []).length) st.yearEditorDismissed = true;
  save();
  requestAnimationFrame(() => drawKeep());
};
document.addEventListener('pointerdown', onYearEditorBackdropPress, true);
document.addEventListener('mousedown', onYearEditorBackdropPress, true);
document.addEventListener('click', onYearEditorBackdropClose, true);

/**
 * 强制把「正在开弹窗的那张卡片」抬到导航栏之上。
 * CSS 的 :has() 在部分 WebView 内核里不生效，一旦失效卡片就不会抬升，
 * 遮罩只能罩住卡片、盖不住顶栏底栏，点空白也容易穿到卡片上。
 * 这里绕开选择器兼容性，直接写 inline !important。
 */
const MODAL_BACKDROP_ANY = '.capture-modal-backdrop, .annual-editor-backdrop, .month-goal-modal-overlay, .trash-notice-modal-overlay, .sb-mobile-edit-backdrop';
const syncModalHostLift = () => {
  const hosts = new Set<HTMLElement>();
  rootEl.querySelectorAll<HTMLElement>(MODAL_BACKDROP_ANY).forEach((bd) => {
    const card = bd.closest<HTMLElement>('.pixel-card');
    if (card) hosts.add(card);
  });
  rootEl.querySelectorAll<HTMLElement>('.pixel-card.is-modal-host').forEach((card) => {
    if (hosts.has(card)) return;
    card.classList.remove('is-modal-host');
    card.style.removeProperty('z-index');
  });
  hosts.forEach((card) => {
    card.classList.add('is-modal-host');
    setCssPropImportant(card, 'z-index', '3000', 'important');
  });
};
let modalHostLiftRaf: number | null = null;
const scheduleModalHostLift = () => {
  if (modalHostLiftRaf !== null) return;
  modalHostLiftRaf = window.requestAnimationFrame(() => {
    modalHostLiftRaf = null;
    syncModalHostLift();
  });
};
const modalHostObserver = new MutationObserver((records) => {
  for (const rec of records) {
    if (rec.addedNodes.length || rec.removedNodes.length) {
      scheduleModalHostLift();
      return;
    }
  }
});
modalHostObserver.observe(rootEl, { childList: true, subtree: true });
syncModalHostLift();

/**
 * 弹窗（带遮罩）打开期间，浮动专注球（龙珠）必须让位。
 * 它自己是 position:fixed + z-index:99999，会飘在遮罩之上，弹窗一开就露在正中。
 * 具体判定与监听放在 utils/modal-open-state.ts（遮罩可能挂在 root 里，也可能挂在 body）。
 */
const teardownModalOpenState = installModalOpenStateObserver(rootEl);

/** 把指定集合的条目整体搬进回收站（软删除、可恢复、不打墓碑），并清空这些集合。返回搬入条数。 */
function bulkMoveToTrash(cols: Array<[string, string, string]>): number {
  const nowTs = Date.now();
  if (!Array.isArray(st.trash)) st.trash = [];
  let binned = 0;
  for (const [kind, col, label] of cols) {
    const list = Array.isArray((st as any)[col]) ? (st as any)[col] : [];
    for (const item of list) {
      if (!item || item.id == null) continue;
      st.trash.unshift({
        id: uid('trash'),
        kind,
        collection: col,
        itemId: item.id,
        label,
        title: String(item.title || item.name || item.text || (item.date ? `${label} ${item.date}` : label)),
        deletedAt: nowTs,
        record: JSON.parse(JSON.stringify(item)),
      });
      binned++;
    }
    (st as any)[col] = [];
  }
  return binned;
}

/** 把演示数据按 id 去重后追加进现有集合：只增不删、不覆盖已有、不复活用户彻底删过的条目。返回新增条数。 */
function appendDemoData(): number {
  const ensureDemoPrefix = (raw: any): string => {
    const text = String(raw || '')
      .replace(/^(?:（演示）|\(演示\)|演示\s+)/, '')
      .replace(/\s*[（(]演示[)）]\s*$/, '')
      .trim();
    return text ? `（演示）${text}` : '（演示）';
  };
  const demo = getDefaultSampleData(day(0), true) as any;
  let added = 0;
  const cols: Array<[string, any[]]> = [
    ['tasks', demo.tasks],
    ['notes', demo.notes],
    ['projects', demo.projects],
    ['yearPlans', demo.yearPlans],
    ['monthPlans', demo.monthPlans],
    ['weekPlans', demo.weekPlans],
    ['compassGoals', demo.compassGoals],
  ];
  for (const [col, arr] of cols) {
    if (!Array.isArray((st as any)[col])) (st as any)[col] = [];
    const existing = new Set(((st as any)[col] as any[]).map((x: any) => String(x?.id)));
    for (const item of (arr || [])) {
      if (!item || item.id == null) continue;
      const id = String(item.id);
      if (existing.has(id)) continue;
      // 用户主动点「增加演示数据」时不再受历史删除记录（墓碑）影响，否则永远加不回来
      const cloned = JSON.parse(JSON.stringify(item));
      if (typeof cloned.title === 'string' && cloned.title.trim()) {
        cloned.title = ensureDemoPrefix(cloned.title);
      }
      if (col === 'notes') {
        cloned.titleAuto = false;
      }
      (st as any)[col].push(cloned);
      existing.add(id);
      added++;
    }
    // 同时清除这些 id 的墓碑，避免下次同步又被判成「已删除」而清掉
    if (st.deletedIds) {
      for (const item of (arr || [])) {
        if (item?.id != null) delete (st.deletedIds as any)[String(item.id)];
      }
    }
  }

  // 个人版（出勤统计 + 财务管理）演示数据：按固定 demo id 去重，绝不覆盖或删除已有数据
  if (ATTENDANCE_ENABLED) {
    const todayStr = day(0);
    const curMonthPrefix = todayStr.slice(0, 7);
    const curYearNum = Number(todayStr.slice(0, 4)) || new Date().getFullYear();
    const curMonthNum = Number(todayStr.slice(5, 7)) || (new Date().getMonth() + 1);
    const mm = String(curMonthNum).padStart(2, '0');
    const nowTs = Date.now();

    // 1. 财务管理演示流水（6 笔当月典型收入/支出/转账）
    if (!Array.isArray(st.financeRecords)) st.financeRecords = [];
    const existingFinMap = new Map<string, any>(st.financeRecords.map((r: any) => [String(r?.id), r]));
    const demoFinRecords = [
      { id: 'demo_fin_salary', type: 'income', amount: 12000, category: '工资', date: `${curMonthPrefix}-05`, note: '（演示）月度薪资到账', account: '银行卡', createdAt: nowTs - 600000, updatedAt: nowTs - 600000 },
      { id: 'demo_fin_rent', type: 'expense', amount: 2600, category: '居住', date: `${curMonthPrefix}-06`, note: '（演示）房租与物业水电', account: '银行卡', createdAt: nowTs - 500000, updatedAt: nowTs - 500000 },
      { id: 'demo_fin_transfer', type: 'transfer', amount: 1500, category: '账户转账', date: `${curMonthPrefix}-07`, note: '（演示）日常消费备用金', account: '银行卡', toAccount: '微信', createdAt: nowTs - 400000, updatedAt: nowTs - 400000 },
      { id: 'demo_fin_food', type: 'expense', amount: 48.5, category: '餐饮', date: day(-2), note: '（演示）工作午餐与手冲咖啡', account: '微信', createdAt: nowTs - 300000, updatedAt: nowTs - 300000 },
      { id: 'demo_fin_book', type: 'expense', amount: 89, category: '学习', date: day(-1), note: '（演示）购买深度阅读书籍', account: '支付宝', createdAt: nowTs - 200000, updatedAt: nowTs - 200000 },
      { id: 'demo_fin_transport', type: 'expense', amount: 24, category: '交通', date: todayStr, note: '（演示）地铁与打车通勤', account: '微信', createdAt: nowTs - 100000, updatedAt: nowTs - 100000 },
    ];
    for (const rec of demoFinRecords) {
      const prev = existingFinMap.get(rec.id);
      if (prev) {
        if (typeof prev.note === 'string' && !prev.note.startsWith('（演示）')) {
          prev.note = ensureDemoPrefix(prev.note);
        }
        continue;
      }
      st.financeRecords.push(rec);
      existingFinMap.set(rec.id, rec);
      if (st.deletedIds) delete (st.deletedIds as any)[rec.id];
      added++;
    }
    if (!Number(st.financeMonthlyBudget)) {
      st.financeMonthlyBudget = 5000;
    }

    // 2. 出勤统计演示工作表（1 张当月演示考勤表，追加不覆盖现有工作表）
    const attBook = ensureAttendanceBook(st);
    const demoSheetId = 'demo_att_sheet_sample';
    const existingDemoSheet = attBook.sheets.find((s: any) => String(s?.id) === demoSheetId);
    if (existingDemoSheet) {
      if (typeof existingDemoSheet.title === 'string' && !existingDemoSheet.title.startsWith('（演示）')) {
        existingDemoSheet.title = ensureDemoPrefix(existingDemoSheet.title);
      }
    } else {
      attBook.sheets.push({
        id: demoSheetId,
        year: curYearNum,
        month: curMonthNum,
        category: 'attendance',
        title: `（演示）${curYearNum}年${curMonthNum}月 团队出勤统计`,
        columns: [
          { id: 'demo_att_c_name', label: '姓名', kind: 'text' },
          { id: 'demo_att_c_group', label: '分组/备注', kind: 'text' },
          { id: 'demo_att_c_d1', label: `${mm}/01`, kind: 'status' },
          { id: 'demo_att_c_d2', label: `${mm}/05`, kind: 'status' },
          { id: 'demo_att_c_d3', label: `${mm}/10`, kind: 'status' },
          { id: 'demo_att_c_d4', label: `${mm}/15`, kind: 'status' },
          { id: 'demo_att_c_d5', label: `${mm}/20`, kind: 'status' },
        ],
        rows: [
          { id: 'demo_att_r_1', cells: { demo_att_c_name: '林晨', demo_att_c_group: '产品组', demo_att_c_d1: '✓', demo_att_c_d2: '✓', demo_att_c_d3: '✓', demo_att_c_d4: '✓', demo_att_c_d5: '✓' } },
          { id: 'demo_att_r_2', cells: { demo_att_c_name: '周明远', demo_att_c_group: '研发组', demo_att_c_d1: '✓', demo_att_c_d2: '迟', demo_att_c_d3: '✓', demo_att_c_d4: '✓', demo_att_c_d5: '✓' } },
          { id: 'demo_att_r_3', cells: { demo_att_c_name: '苏清禾', demo_att_c_group: '设计组', demo_att_c_d1: '✓', demo_att_c_d2: '✓', demo_att_c_d3: '假', demo_att_c_d4: '✓', demo_att_c_d5: '✓' } },
          { id: 'demo_att_r_4', cells: { demo_att_c_name: '陈安', demo_att_c_group: '运营组', demo_att_c_d1: '✓', demo_att_c_d2: '✓', demo_att_c_d3: '✓', demo_att_c_d4: '缺', demo_att_c_d5: '✓' } },
        ],
      });
      added++;
    }
  }
  return added;
}

function resetFlowFootprintWithBackup(): void {
  const focusStatsMap = (st as any).focusStats || {};
  let totalCount = 0;
  let activeDays = 0;
  for (const [ds, count] of Object.entries(focusStatsMap)) {
    const c = Number(count || 0);
    if (c > 0) {
      totalCount += c;
      activeDays++;
    }
  }
  const sessionCount = (st.focusSessions || []).length;
  if (totalCount === 0 && activeDays === 0 && sessionCount === 0 && getTodayDragonBalls(st.focusModeStats) === 0 && !st.dragonSummoned) {
    toast('当前心流足迹与专注记录为空，无需重置');
    return;
  }

  const existing = document.getElementById('riyue-flow-reset-portal');
  if (existing) {
    (existing as any)._cleanup?.();
    existing.remove();
  }

  const activeSkin = rootEl?.dataset.skin || st.skin || 'pixel';
  const holder = document.createElement('div');
  holder.id = 'riyue-flow-reset-portal';
  holder.className = 'glow-modal-backdrop flow-reset-portal istarry-v5-root';
  holder.dataset.skin = activeSkin;
  holder.dataset.layout = rootEl?.dataset.layout || 'pixel';
  if (activeSkin === 'lunar' || activeSkin === 'vinyl') {
    holder.setAttribute('data-riyue-theme', activeSkin);
  }
  setCssTextSafe(holder, [
    'position:fixed', 'top:0', 'left:0', 'right:0', 'bottom:0',
    'z-index:2147483600', 'display:flex', 'align-items:center', 'justify-content:center',
    'box-sizing:border-box', 'padding:16px', 'background:transparent', 'overflow:auto'
  ].join(';'));

  setSafeHtml(holder, `
    <div class="glow-modal flow-reset-modal" data-size="sm" role="dialog" aria-modal="true" data-draggable-panel>
      <div class="glow-modal-head flow-reset-head" data-drag-handle>
        <div class="flow-reset-title-row">
          <span class="flow-reset-title-icon" aria-hidden="true">⏱</span>
          <b class="flow-reset-title-text">心流足迹 · 安全重置确认</b>
        </div>
        <button type="button" class="glow-modal-close flow-reset-close-btn" data-close-reset-modal data-no-drag aria-label="关闭">×</button>
      </div>

      <div class="glow-modal-body flow-reset-body">
        <div class="glow-card flow-reset-summary" data-variant="section">
          <div class="flow-reset-summary-title">
            <span>✦</span>
            <span>当前待重置心流数据概况</span>
          </div>
          <div class="flow-reset-stats-grid">
            <div class="glow-card flow-reset-stat-card" data-variant="item">
              <div class="flow-reset-stat-label">累计专注</div>
              <div class="flow-reset-stat-val is-warm">${totalCount} <span class="flow-reset-stat-unit">轮</span></div>
            </div>
            <div class="glow-card flow-reset-stat-card" data-variant="item">
              <div class="flow-reset-stat-label">习惯点亮</div>
              <div class="flow-reset-stat-val">${activeDays} <span class="flow-reset-stat-unit">天</span></div>
            </div>
            <div class="glow-card flow-reset-stat-card" data-variant="item">
              <div class="flow-reset-stat-label">时段明细</div>
              <div class="flow-reset-stat-val is-muted">${sessionCount} <span class="flow-reset-stat-unit">条</span></div>
            </div>
          </div>
        </div>

        <div class="flow-reset-safe-box">
          <div class="flow-reset-safe-title">
            <span>💡</span>
            <span>安全可逆保障机制</span>
          </div>
          <div class="flow-reset-safe-desc">
            系统已为您提供完备的可逆保障！重置前将自动生成历史归档快照并备份至【回收站】与【设置】。若需恢复，可随时在【回收站】或【设置】中一键撤销并完整恢复至当前状态。
          </div>
        </div>

        <div class="flow-reset-warn-box">
          ⚠️ 确认后心流战力将归零，修为境界将恢复至第一阶【龟仙流 · 初涉武道】，七龙珠集星状态重置。确定要继续吗？
        </div>
      </div>

      <div class="glow-modal-foot flow-reset-foot">
        ${glowButton({ variant: 'secondary', size: 'sm', extraClass: 'flow-reset-btn is-cancel', dataAttrs: { 'close-reset-modal': '' }, label: '再想想' })}
        ${glowButton({ variant: 'danger', size: 'sm', extraClass: 'flow-reset-btn is-danger', dataAttrs: { 'confirm-reset-flow': '' }, label: '确认重置归零' })}
      </div>
    </div>
  `);

  document.body.appendChild(holder);

  bindUniversalDraggable(holder, {
    threshold: 4,
    boundsPadding: 16,
    handleSelector: '.flow-reset-head, [data-drag-handle]'
  });

  const closeModal = () => {
    holder.remove();
    document.removeEventListener('keydown', onKeyDown);
  };
  (holder as any)._cleanup = closeModal;

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') closeModal();
  };
  document.addEventListener('keydown', onKeyDown);

  holder.addEventListener('click', (e: MouseEvent) => {
    const target = e.target as HTMLElement;
    if (target === holder || target.closest('[data-close-reset-modal]')) {
      closeModal();
      return;
    }
    if (target.closest('[data-confirm-reset-flow]')) {
      closeModal();

      const trashId = uid('tr_flow');
      const record = {
        focusStats: JSON.parse(JSON.stringify(st.focusStats || {})),
        focusModeStats: JSON.parse(JSON.stringify((st as any).focusModeStats || {})),
        selectedSaiyanForm: (st as any).selectedSaiyanForm ?? null,
        focusSessions: JSON.parse(JSON.stringify(st.focusSessions || [])),
        dragonSummoned: !!st.dragonSummoned,
        dragonStars: st.dragonStars,
        activeDragonView: st.activeDragonView,
        maxFlowTier: st.maxFlowTier,
        maxFlowDays: st.maxFlowDays,
        maxFlowFocus: st.maxFlowFocus,
        customFlowLevel: st.customFlowLevel
      };
      if (!Array.isArray(st.trash)) st.trash = [];
      st.trash.unshift({
        id: trashId,
        kind: 'flowStats',
        title: `心流足迹历史打卡档案（共 ${totalCount} 轮 · ${activeDays} 天活跃）`,
        deletedAt: Date.now(),
        record
      });

      st.focusStats = {};
      (st as any).focusModeStats = {dragonball:{},saiyan:{}};
      (st as any).selectedSaiyanForm = null;
      st.focusSessions = [];
      st.maxFlowDays = 0;
      st.maxFlowFocus = 0;
      st.maxFlowTier = 0;
      delete (st as any).customFlowLevel;
      if (st.timer) {
        st.timer.completed = 0;
        st.timer.running = false;
        st.timer.remaining = st.timer.duration || 1500;
      }
      st.dragonSummoned = false;
      st.activeDragonView = null;
      st.todayStars = 0;
      st.dragonStars = 0;
      (st as any).dragonDailyBalls = 0;
      try {
        localStorage.setItem(DRAGON_STARS_KEY, '0');
      } catch (_) {}
      save();
      drawKeep();
      toast('心流足迹已重置，已自动归档至回收站，可随时恢复 ✨');
    }
  });
}

rootEl.addEventListener('click', async (e: any) => {
  let gokuSkyInteract = (e.target as HTMLElement).closest('[data-wukong-sky-interact]');
  if (gokuSkyInteract) {
    gokuSkyInteract.classList.add('goku-sky-boost');
    setTimeout(() => gokuSkyInteract?.classList.remove('goku-sky-boost'), 900);
    toast('☁️ 孙悟空：「筋斗云，全速前进！向着下一个目标冲刺！」✨');
    return;
  }

  // 翻页时钟 / 机械怀表样式切换
  const toggleClockBtn = (e.target as HTMLElement).closest('[data-toggle-clock-style]');
  if (toggleClockBtn) {
    e.preventDefault();
    e.stopPropagation();
    st.sidebarClockStyle = (st.sidebarClockStyle === 'pocket') ? 'flip' : 'pocket';
    save();
    drawKeep();
    toast(st.sidebarClockStyle === 'flip' ? '已切换至：SunMoonGlow 复古翻页时钟 ⏳' : '已切换至：七星龙珠机械怀表 ⌚');
    return;
  }


  // 27 英寸超宽屏黄金视域 (1600px 护眼居中) 与全屏超宽切换
  const toggleWideBtn = (e.target as HTMLElement).closest('[data-toggle-wide-mode]');
  if (toggleWideBtn) {
    e.preventDefault();
    e.stopPropagation();
    st.workbenchWideMode = (st.workbenchWideMode === 'full') ? 'golden' : 'full';
    save();
    drawKeep();
    toast(st.workbenchWideMode === 'golden' ? '已开启：27寸黄金视域模式 (1600px 护眼居中)' : '已开启：全屏超宽平铺模式 (100% 满宽)');
    return;
  }

  let watchInteract = (e.target as HTMLElement).closest('[data-watch-interact]');
  if (watchInteract) {
    const d = new Date();
    const curLive = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
    watchInteract.classList.add('watch-pulse-anim');
    setTimeout(() => watchInteract?.classList.remove('watch-pulse-anim'), 600);
    toast(`⏱ 龙珠时空怀表同频 · 当前时间 ${curLive} ✨`);
    return;
  }

  let pill=(e.target as HTMLElement).closest('[data-dragon-timer-pill]');
  if(pill){dragonInteract();return}

  const saiyanForm = (e.target as HTMLElement).closest<HTMLElement>('[data-select-saiyan-form]');
  if (saiyanForm) {
    const stage = Number(saiyanForm.dataset.selectSaiyanForm);
    if (Number.isInteger(stage) && stage >= 1 && stage <= getSaiyanUnlockedStage(st.focusModeStats)) {
      (st as any).selectedSaiyanForm = stage;
      save();
      const inSettings = !!saiyanForm.closest('.focus-preview-card, .pixel-settings-card');
      const altarEl = !inSettings ? rootEl.querySelector<HTMLElement>('.altar-slab') : null;
      if (altarEl) {
        const pos = saiyanSpritePosition(stage);
        const heroIcon = altarEl.querySelector<HTMLElement>('.saiyan-hero-icon');
        if (heroIcon) {
          heroIcon.style.backgroundPosition = pos;
          heroIcon.classList.remove('is-locked');
          heroIcon.setAttribute('aria-label', SAIYAN_FORM_MARKS[stage - 1].name);
        }
        altarEl.querySelectorAll<HTMLElement>('[data-select-saiyan-form]').forEach((btn) => {
          const on = Number(btn.dataset.selectSaiyanForm) === stage;
          btn.classList.toggle('is-selected', on);
          btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        const floatIcon = rootEl.querySelector<HTMLElement>('#pixelDragonWidget .saiyan-floating-icon');
        if (floatIcon) {
          floatIcon.style.backgroundPosition = pos;
          floatIcon.classList.remove('is-locked');
        }
      } else {
        drawKeep();
      }
      toast(`已切换至「${SAIYAN_FORM_MARKS[stage - 1].name}」`);
    }
    return;
  }

  let selView = (e.target as HTMLElement).closest('[data-select-dragon-view]');
  if (selView) {
    const targetView = (selView as HTMLElement).dataset.selectDragonView;
    const collectedBalls = getTodayDragonBalls(st.focusModeStats);
    const inPreview = !!selView.closest('.focus-preview-card, .pixel-settings-card');
    const patchDragonAltarInPlace = (displayShenron: boolean, displayStars: number): boolean => {
      if (inPreview) return false;
      const altarEl = rootEl.querySelector<HTMLElement>('.altar-slab');
      if (!altarEl) return false;
      const badgeEl = altarEl.querySelector<HTMLElement>('.altar-badge');
      if (badgeEl && !st.timer?.running) {
        badgeEl.textContent = getDragonBadge(st.focusModeStats, st.activeDragonView);
      }
      const orbMount = altarEl.querySelector<HTMLElement>('.dragon-orb-mount');
      if (orbMount && !st.customFocusImg) {
        orbMount.classList.toggle('is-shenron', displayShenron);
        orbMount.title = displayShenron ? '✨ 神龙形态 · 单击启动/暂停专注' : '单击启动/暂停专注';
        orbMount.querySelectorAll('.shenron-avatar-orb, .dragon-svg-hero').forEach((n) => n.remove());
        const heroHtml = displayShenron
          ? `<div class="shenron-avatar-orb"><div class="shenron-dragon-emblem">🐉</div></div>`
          : `<svg class="dragon-svg-hero" viewBox="0 0 68 68">
              <defs>
                <radialGradient id="alGradLive" cx="35%" cy="30%" r="70%">
                  <stop offset="0%" stop-color="#fffbeb"/>
                  <stop offset="25%" stop-color="#fbbf24"/>
                  <stop offset="65%" stop-color="#f59e0b"/>
                  <stop offset="90%" stop-color="#b45309"/>
                  <stop offset="100%" stop-color="#78350f"/>
                </radialGradient>
                <radialGradient id="alRimLive" cx="50%" cy="50%" r="50%">
                  <stop offset="85%" stop-color="transparent"/>
                  <stop offset="96%" stop-color="#fff" stop-opacity="0.35"/>
                  <stop offset="100%" stop-color="#451a03" stop-opacity="0.9"/>
                </radialGradient>
                <linearGradient id="alGlossLive" x1="0%" y1="0%" x2="60%" y2="80%">
                  <stop offset="0%" stop-color="#ffffff" stop-opacity="0.92"/>
                  <stop offset="35%" stop-color="#ffffff" stop-opacity="0.38"/>
                  <stop offset="85%" stop-color="#ffffff" stop-opacity="0"/>
                </linearGradient>
              </defs>
              <circle cx="34" cy="34" r="30" fill="url(#alGradLive)"/>
              <circle cx="34" cy="34" r="28.8" fill="url(#alRimLive)"/>
              ${displayStars > 0 ? renderDragonStars(displayStars, 34, 34) : ''}
              <ellipse cx="24" cy="20" rx="8" ry="4" transform="rotate(-36 24 20)" fill="url(#alGlossLive)"/>
              <circle cx="18" cy="25" r="1.5" fill="#ffffff" fill-opacity="0.9"/>
            </svg>`;
        insertSafeHtml(orbMount, 'beforeend', heroHtml);
      }
      const rowEl = altarEl.querySelector<HTMLElement>('.dragon-balls-horizontal-row');
      if (rowEl) {
        const isShenronSummoned = !!st.dragonSummoned;
        setSafeHtml(rowEl, [1, 2, 3, 4, 5, 6, 7].map((num) => renderMiniDragonBall(num, collectedBalls >= num, !displayShenron && displayStars === num)).join('')
          + renderMiniShenronBall(collectedBalls >= 7, isShenronSummoned, displayShenron));
      }
      // 同步更新悬浮龙珠（如显示）
      const floatBall = rootEl.querySelector<HTMLElement>('#pixelDragonWidget .pixel-dragon-ball');
      if (floatBall && !st.customFocusImg) {
        floatBall.classList.toggle('is-shenron', displayShenron);
        const floatSvg = floatBall.querySelector<SVGSVGElement>('svg.dragon-svg');
        const floatShenron = floatBall.querySelector<HTMLElement>('.shenron-avatar-mini');
        if (displayShenron) {
          if (floatSvg) floatSvg.remove();
          if (!floatShenron) {
            insertSafeHtml(floatBall, 'beforeend', '<div class="shenron-avatar-mini">🐉</div>');
          }
        } else {
          if (floatShenron) floatShenron.remove();
          const newFloatSvg = `<svg class="dragon-svg" viewBox="0 0 68 68">
            <defs>
              <radialGradient id="dbGradFloat" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stop-color="#fffbeb"/>
                <stop offset="25%" stop-color="#fbbf24"/>
                <stop offset="65%" stop-color="#f59e0b"/>
                <stop offset="90%" stop-color="#b45309"/>
                <stop offset="100%" stop-color="#78350f"/>
              </radialGradient>
              <radialGradient id="dbRimFloat" cx="50%" cy="50%" r="50%">
                <stop offset="85%" stop-color="transparent"/>
                <stop offset="96%" stop-color="#fff" stop-opacity="0.35"/>
                <stop offset="100%" stop-color="#451a03" stop-opacity="0.9"/>
              </radialGradient>
              <linearGradient id="dbGlossFloat" x1="0%" y1="0%" x2="60%" y2="80%">
                <stop offset="0%" stop-color="#ffffff" stop-opacity="0.9"/>
                <stop offset="35%" stop-color="#ffffff" stop-opacity="0.35"/>
                <stop offset="85%" stop-color="#ffffff" stop-opacity="0"/>
              </linearGradient>
            </defs>
            <circle cx="34" cy="34" r="30" fill="url(#dbGradFloat)"/>
            <circle cx="34" cy="34" r="28.8" fill="url(#dbRimFloat)"/>
            ${displayStars > 0 ? renderDragonStars(displayStars, 34, 34) : ''}
            <ellipse cx="24" cy="20" rx="8" ry="4" transform="rotate(-36 24 20)" fill="url(#dbGlossFloat)"/>
            <circle cx="18" cy="25" r="1.5" fill="#ffffff" fill-opacity="0.9"/>
          </svg>`;
          if (floatSvg) replaceWithSafeHtml(floatSvg, newFloatSvg);
          else insertSafeHtml(floatBall, 'beforeend', newFloatSvg);
        }
      }
      return true;
    };
    if (targetView === 'shenron') {
      if (inPreview && collectedBalls >= 7) {
        st.activeDragonView = 'shenron';
        st.dragonSummoned = true;
        st.dragonStars = 'shenron';
        persistDragonStars('shenron');
        save();
        drawKeep();
        toast('🐉 偏好预览：已切换为神龙降临形态 ✨');
        return;
      }
      if (!st.dragonSummoned) {
        if (collectedBalls >= 7) {
          st.dragonSummoned = true;
          st.activeDragonView = 'shenron';
          st.dragonStars = 'shenron';
          persistDragonStars('shenron');
          save();
          if (!patchDragonAltarInPlace(true, 0)) drawKeep();
          triggerShenronBlessing();
          return;
        } else {
          toast(`今日需集齐 7 颗龙珠方可召唤神龙 (当前: ${collectedBalls}/7)`);
          return;
        }
      }
      st.activeDragonView = 'shenron';
      st.dragonStars = 'shenron';
      persistDragonStars('shenron');
      save();
      if (!patchDragonAltarInPlace(true, 0)) drawKeep();
      return;
    }
    const starNum = parseInt(targetView || '', 10);
    if (!isNaN(starNum) && starNum >= 1 && starNum <= collectedBalls) {
      st.activeDragonView = starNum;
      st.dragonStars = starNum;
      persistDragonStars(starNum);
      save();
      if (!patchDragonAltarInPlace(false, starNum)) drawKeep();
      toast(`已切换为 ${starNum} 星龙珠`);
      return;
    }
  }

  let dragonToggle = (e.target as HTMLElement).closest('[data-dragon-toggle]');
  if(dragonToggle && !e.target.closest('button, [data-dragon-drag-handle]')) {
    dragonInteract();
    return;
  }

  const memosToggle = (e.target as HTMLElement).closest('[data-toggle-memos]');
  if (memosToggle && !(e.target as HTMLElement).closest('[data-new-note]')) {
    if (!setHomeMemoListCollapsed(!st.memosCollapsed)) {
      drawKeep();
    }
    return;
  }

  const brandHome = (e.target as HTMLElement).closest('[data-brand-home]');
  if (brandHome) {
    st.navPos = 'left';
    st.navCollapsed = false;
    st.navGroups = { workbench: true, library: false };
    save();
    navigate('home');
    return;
  }

  // Sky Station Popover: Toggle, Close button, Backdrop click, or Click-outside
  const stationToggle = (e.target as HTMLElement)?.closest('[data-toggle-sky-station]');
  if (stationToggle) {
    if (!st.skyWeatherLocation || st.realWeather?.source !== 'cma-qq') {
      void refreshDeviceLocationAndWeather(true);
    }
    st.skyStationOpen = !st.skyStationOpen;
    if (st.skyStationOpen) {
      st.skyStationPos = null;
    }
    save();
    if (!st.skyStationOpen) {
      rootEl.querySelectorAll('#skyStationPopover, #skyStationBackdrop').forEach(el => el.remove());
      document.querySelectorAll('#skyStationPopover, #skyStationBackdrop').forEach(el => el.remove());
    }
    drawKeep();
    return;
  }

  const stationClose = (e.target as HTMLElement)?.closest('[data-sky-station-close]');
  if (stationClose) {
    st.skyStationOpen = false;
    save();
    rootEl.querySelectorAll('#skyStationPopover, #skyStationBackdrop').forEach(el => el.remove());
    document.querySelectorAll('#skyStationPopover, #skyStationBackdrop').forEach(el => el.remove());
    drawKeep();
    return;
  }

  const lunarFold = (e.target as HTMLElement)?.closest('[data-toggle-lunar-guide]');
  if (lunarFold) {
    st.lunarGuideCollapsed = !st.lunarGuideCollapsed;
    save();
    const guideCard = document.querySelector<HTMLElement>('#skyStationPopover .sky-lunar-guide-card');
    if (guideCard) {
      setSafeHtml(guideCard, renderLunarGuideCardInner(st));
    }
    return;
  }

  const stationPeriod = (e.target as HTMLElement)?.closest('[data-set-sky-period]');
  if (stationPeriod) {
    const p = (stationPeriod as HTMLElement).dataset.setSkyPeriod;
    st.skyPeriodOverride = p;
    save();
    syncSkyStationPopoverInPlace(st);
    syncPixelSkyStage(st);
    return;
  }

  const stationWeather = (e.target as HTMLElement)?.closest('[data-set-sky-weather]');
  if (stationWeather) {
    const w = (stationWeather as HTMLElement).dataset.setSkyWeather;
    st.skyWeatherOverride = w;
    if (w === 'auto') {
      st.realWeather = { temp: '', condition: '更新中', isRaining: false, isSnowing: false, isCloudy: false, lastFetched: 0 };
      lastWeatherFetch = 0;
      lastLocationCheck = 0;
    }
    save();
    syncSkyStationPopoverInPlace(st);
    syncPixelSkyStage(st);
    if (w === 'auto') {
      void refreshDeviceLocationAndWeather(true);
    }
    return;
  }

  const stationMoon = (e.target as HTMLElement)?.closest('[data-set-sky-moon]');
  if (stationMoon) {
    const m = (stationMoon as HTMLElement).dataset.setSkyMoon;
    st.skyMoonPhaseOverride = m;
    save();
    syncSkyStationPopoverInPlace(st);
    syncPixelSkyStage(st);
    return;
  }

  const stationReset = (e.target as HTMLElement)?.closest('[data-reset-all-sky]');
  if (stationReset) {
    st.skyPeriodOverride = 'auto';
    st.skyWeatherOverride = 'auto';
    st.skyMoonPhaseOverride = 'auto';
    st.skyStationPos = null;
    st.realWeather = { temp: '', condition: '更新中', isRaining: false, isSnowing: false, isCloudy: false, lastFetched: 0 };
    lastWeatherFetch = 0;
    lastLocationCheck = 0;
    save();
    syncSkyStationPopoverInPlace(st);
    syncPixelSkyStage(st);
    void refreshDeviceLocationAndWeather(true);
    toast('天幕已全部重置为真实自动跟随，正在刷新本地天气…');
    return;
  }

  if (st.skyStationOpen && !(e.target as HTMLElement)?.closest('#skyStationPopover, [data-toggle-sky-station], .ambient-telemetry, .sky-sun-chip')) {
    st.skyStationOpen = false;
    save();
    rootEl.querySelectorAll('#skyStationPopover, #skyStationBackdrop').forEach(el => el.remove());
    document.querySelectorAll('#skyStationPopover, #skyStationBackdrop').forEach(el => el.remove());
    drawKeep();
    return;
  }

  if ((e.target as HTMLElement).closest('[data-toggle-altar-collapse]')) {
    st.altarCollapsed = !st.altarCollapsed;
    const altarEl = rootEl.querySelector<HTMLElement>('.altar-slab');
    if (altarEl) {
      altarEl.classList.toggle('is-collapsed', !!st.altarCollapsed);
      const tip = st.altarCollapsed ? '展开专注面板' : '折叠专注面板';
      altarEl.querySelectorAll<HTMLElement>('.altar-corner-toggle').forEach((btn) => {
        btn.title = tip;
        btn.setAttribute('aria-label', tip);
      });
      saveDebounced(250);
    } else {
      saveDebounced(250);
      drawKeep();
    }
    return;
  }
  if ((e.target as HTMLElement).closest('[data-toggle-heatmap-collapse]')) {
    const toggleCorner = (e.target as HTMLElement).closest<HTMLElement>('[data-toggle-heatmap-collapse]');
    st.heatmapCollapsed = !st.heatmapCollapsed;
    const cardEl = rootEl.querySelector<HTMLElement>('.pixel-flow-heatmap-card');
    if (cardEl) {
      cardEl.classList.toggle('is-collapsed', !!st.heatmapCollapsed);
      const tip = st.heatmapCollapsed ? '展开心流热力图' : '折叠心流热力图';
      cardEl.querySelectorAll<HTMLElement>('[data-toggle-heatmap-collapse]').forEach((btn) => {
        btn.title = tip;
        btn.setAttribute('aria-label', tip);
      });
      toggleCorner?.blur?.();
      saveDebounced(250);
    } else {
      saveDebounced(250);
      drawKeep();
    }
    return;
  }
  if ((e.target as HTMLElement).closest('[data-toggle-home-finance-collapse]')) {
    st.homeFinanceCollapsed = !st.homeFinanceCollapsed;
    const cardEl = rootEl.querySelector<HTMLElement>('.home-finance-slab');
    if (cardEl) {
      cardEl.classList.toggle('is-collapsed', !!st.homeFinanceCollapsed);
      const tip = st.homeFinanceCollapsed ? '展开支出分类构成' : '折叠支出分类构成';
      cardEl.querySelectorAll<HTMLElement>('[data-toggle-home-finance-collapse]').forEach((btn) => {
        btn.title = tip;
        btn.setAttribute('aria-label', tip);
      });
      saveDebounced(250);
    } else {
      saveDebounced(250);
      drawKeep();
    }
    return;
  }
  if ((e.target as HTMLElement).closest('[data-toggle-sky-banner-collapse]')) {
    st.showSkyBanner = false;
    st.skyBannerCollapsed = false;
    save();
    drawKeep();
    toast('已隐藏顶部天幕横幅，可在「偏好设置」中重新开启');
    return;
  }
  const multiDayRow = (e.target as HTMLElement).closest<HTMLElement>('[data-toggle-month-sched-group]');
  if (multiDayRow && !(e.target as HTMLElement).closest('input, button, a, form, .dated-plan-actions')) {
    const gk = multiDayRow.dataset.toggleMonthSchedGroup || '';
    if (gk) {
      if (expandedMonthScheduleGroups.has(gk)) expandedMonthScheduleGroups.delete(gk);
      else expandedMonthScheduleGroups.add(gk);
      drawKeep();
      return;
    }
  }
  if((e.target as HTMLElement).matches('[data-capture-modal-backdrop]')){
    // 点空白处一律关闭：先收键盘，再关弹窗（不再因为 sb-kb-open 残留而吞掉这次点击）
    try { (document.activeElement as HTMLElement | null)?.blur?.(); } catch (_) {}
    document.body.classList.remove('sb-kb-open');
    st.captureModalMode=null;st.editingCaptureId=null;save();drawKeep();return;
  }
  const captureCard=(e.target as HTMLElement).closest<HTMLElement>('.capture-compact-card[data-capture-id]');
  if(!captureCard || (e.target as HTMLElement).closest('button,input,textarea,a'))captureCardClicks={id:'',count:0,at:0};
  if(captureCard && !(e.target as HTMLElement).closest('button,input,textarea,a')){
    const note=(st.notes||[]).find((item:any)=>item.id===captureCard.dataset.captureId);
    if(!note)return;
    const now=Date.now();
    captureCardClicks=(captureCardClicks.id===note.id && now-captureCardClicks.at<700)
      ? {id:note.id,count:captureCardClicks.count+1,at:now}
      : {id:note.id,count:1,at:now};
    if(captureCardClicks.count>=2){
      captureCardClicks={id:'',count:0,at:0};
      st.selectedNote=note.id;
      if(note.titleAuto!==false){const suggested=captureDisplayTitle(note);if(suggested!==note.title){note.title=suggested;note.titleAuto=true}}
      st.captureFilter='studio';
      st.captureSearchQuery='';
      save();drawKeep();
    }
    return;
  }
  const toggleStudioBtn = (e.target as HTMLElement).closest<HTMLElement>('[data-toggle-studio-list]');
  if (toggleStudioBtn) {
    st.studioListCollapsed = !st.studioListCollapsed;
    save();
    drawKeep();
    return;
  }
  const studioNavBtn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-studio-nav]');
  if (studioNavBtn) {
    if (studioNavBtn.disabled) return;
    switchStudioNote(studioNavBtn.dataset.studioNav === 'next' ? 1 : -1);
    return;
  }
  const hideCaptureEl = (e.target as HTMLElement).closest<HTMLElement>('[data-hide-capture]');
  if (hideCaptureEl) {
    e.preventDefault();
    e.stopPropagation();
    const hid = hideCaptureEl.getAttribute('data-hide-capture') || '';
    const allNotesList: any[] = st.notes || [];
    const targetNote = allNotesList.find((x: any) => x.id === hid);
    if (targetNote) {
      const inStudio = !!rootEl.querySelector('.capture-studio');
      if (inStudio) syncStudioEditorBeforeSwitch();
      // 按创作空间未隐藏顺序计算下一篇未隐藏手稿，确保隐藏后右侧立刻切换或进入空态，绝不残留隐私正文
      const query = (st.captureSearchQuery || '').trim().toLowerCase();
      const visibleBefore = allNotesList.filter((n: any) => !n.hidden && matchesCaptureSearch(n.title, n.body, query));
      const orderedVisible = [...visibleBefore.filter((n: any) => n.pinned), ...visibleBefore.filter((n: any) => !n.pinned)];
      const curIdx = orderedVisible.findIndex((n: any) => n.id === hid);
      const nextVisibleId = curIdx >= 0
        ? (orderedVisible[curIdx + 1]?.id || orderedVisible[curIdx - 1]?.id || null)
        : (orderedVisible.find((n: any) => n.id !== hid)?.id || null);
      targetNote.hidden = true;
      if (st.selectedNote === hid || inStudio) {
        st.selectedNote = nextVisibleId;
      }
      save();
      if (inStudio) {
        if (!redrawStudioCard()) drawKeep();
        try { updateStudioWordCount(rootEl); } catch (_) {}
      } else {
        drawKeep();
      }
      toast('已隐藏，点击底部图标卡可恢复');
    }
    return;
  }
  const unhideTaskEl = (e.target as HTMLElement).closest<HTMLElement>('[data-unhide-task]');
  if ((e.target as HTMLElement).closest?.('[data-mobile-more-close]')) {
    e.preventDefault();
    e.stopPropagation();
    mobileMoreDrawerOpen = false;
    setupMobileBottomTabBar();
    return;
  }
  if (unhideTaskEl) {
    e.preventDefault();
    e.stopPropagation();
    const uidTask = unhideTaskEl.getAttribute('data-unhide-task') || '';
    const targetTask = (st.tasks || []).find((x: any) => x.id === uidTask);
    if (targetTask) {
      targetTask.hidden = false;
      targetTask.updatedAt = Date.now();
      save();
      if (!(st.page === 'home' && refreshHomeTaskSlabUi())) {
        drawKeep();
      }
      toast('已取消隐藏');
    }
    return;
  }
  const unhideCaptureEl = (e.target as HTMLElement).closest<HTMLElement>('[data-unhide-capture]');
  if (unhideCaptureEl) {
    e.preventDefault();
    e.stopPropagation();
    const uidNote = unhideCaptureEl.getAttribute('data-unhide-capture') || '';
    const targetNote = (st.notes || []).find((x: any) => x.id === uidNote);
    if (targetNote) {
      const inStudio = !!rootEl.querySelector('.capture-studio');
      const hadOtherVisible = inStudio && (st.notes || []).some((x: any) => !x.hidden && x.id !== uidNote);
      targetNote.hidden = false;
      // 创作空间取消隐藏时不直接把隐私正文加载到右侧编辑器，防止误触泄密
      if (inStudio && (!hadOtherVisible || !st.selectedNote || st.selectedNote === uidNote)) {
        st.selectedNote = '__none__';
      }
      save();
      if (inStudio) {
        if (!redrawStudioCard()) drawKeep();
      } else if (!(st.page === 'home' && refreshHomeMemoSlabUi())) {
        drawKeep();
      }
      toast('已取消隐藏');
    }
    return;
  }
  const pinBtn = (e.target as HTMLElement).closest<HTMLElement>('[data-pin-note]');
  if (pinBtn) {
    e.preventDefault();
    e.stopPropagation();
    const pid = pinBtn.dataset.pinNote || '';
    const list: any[] = st.notes || [];
    const idx = list.findIndex((x: any) => x.id === pid);
    if (idx >= 0) {
      const item = list[idx];
      item.pinned = !item.pinned;
      if (item.pinned) { list.splice(idx, 1); list.unshift(item); }
      save();
      if (!redrawStudioCard()) drawKeep();
      toast(item.pinned ? '已置顶' : '已取消置顶');
    }
    return;
  }
  const memoMenuTrigger = (e.target as HTMLElement).closest<HTMLElement>('[data-memo-item-menu]');
  if (memoMenuTrigger) {
    e.preventDefault();
    e.stopPropagation();
    const nid = memoMenuTrigger.dataset.memoItemMenu || '';
    if (nid) {
      const rect = memoMenuTrigger.getBoundingClientRect();
      openStudioNoteActionMenu(nid, { x: rect.left, y: rect.bottom + 6, anchorBtn: memoMenuTrigger });
    }
    return;
  }
  // 统一内联编辑「点击空白处自动关闭」声明式规则（新增内联编辑框只需加一行，无需重复手写）
  const inlineEditDismissRules: Array<{ isOpen: () => boolean; insideSelector: string; close: () => void }> = [
    { isOpen: () => !!st.financeEditingAccount, insideSelector: 'form[data-form="finance-acc-init"], [data-finance-acc-edit]', close: () => { st.financeEditingAccount = null; } },
    { isOpen: () => !!st.financeEditingBudget, insideSelector: 'form[data-form="finance-budget-set"], [data-finance-budget-edit]', close: () => { st.financeEditingBudget = false; } },
    { isOpen: () => !!st.editingFinanceId, insideSelector: 'form[data-form="finance-edit"], [data-finance-edit], .month-date-popover', close: () => { st.editingFinanceId = null; } },
    { isOpen: () => !!st.editingQuadrantId, insideSelector: 'form[data-form="quadrant-edit"], [data-quadrant-edit]', close: () => { st.editingQuadrantId = null; } },
    { isOpen: () => !!st.quadrantInlineAdd, insideSelector: 'form[data-form="quadrant-inline-add"], [data-quadrant-open-add]', close: () => { st.quadrantInlineAdd = null; } },
  ];
  let dismissedInlineEdit = false;
  const clickTargetEl = e.target as HTMLElement;
  for (const rule of inlineEditDismissRules) {
    if (rule.isOpen() && !clickTargetEl.closest(rule.insideSelector)) {
      rule.close();
      dismissedInlineEdit = true;
    }
  }
  if (dismissedInlineEdit && !clickTargetEl.closest('button, a, input, textarea, select, label, [data-att-select-sheet], [data-att-edit-title]')) {
    drawKeep();
    return;
  }
  const attEditTitleEl = (e.target as HTMLElement).closest<HTMLElement>('[data-att-edit-title]');
  if (attEditTitleEl) {
    const sheet = ensureAttendanceSheet(st);
    sheet.editingTitle = true;
    sheet.editingHeaderId = null;
    sheet.editingCellKey = null;
    drawKeep();
    requestAnimationFrame(() => {
      const inp = rootEl.querySelector<HTMLInputElement>('[data-att-title-input]');
      inp?.focus();
      inp?.select();
    });
    return;
  }
  const attSheetTab = (e.target as HTMLElement).closest<HTMLElement>('[data-att-select-sheet]');
  if (attSheetTab && !(e.target as HTMLElement).closest('[data-att-del-sheet]')) {
    const sid = attSheetTab.dataset.attSelectSheet || '';
    if (sid) {
      const book = ensureAttendanceBook(st);
      if (book.sheets.some(s => s.id === sid)) {
        book.activeSheetId = sid;
        ensureAttendanceSheet(st);
        save();
        drawKeep();
      }
    }
    return;
  }
  let b=e.target.closest('button') as HTMLButtonElement | null;
  if (b?.dataset?.studioItemMenu) {
    e.preventDefault();
    e.stopPropagation();
    const rect = b.getBoundingClientRect();
    openStudioNoteActionMenu(b.dataset.studioItemMenu, { x: rect.left, y: rect.bottom + 6, anchorBtn: b });
    return;
  }
  const selectNoteEl = (e.target as HTMLElement).closest<HTMLElement>('[data-select-note]');
  if(selectNoteEl && !(e.target as HTMLElement).closest('button[data-copy-capture]') && !(e.target as HTMLElement).closest('button[data-delete-capture]') && !(e.target as HTMLElement).closest('button[data-note-visibility]') && !(e.target as HTMLElement).closest('button[data-pin-note]') && !(e.target as HTMLElement).closest('button[data-studio-item-menu]')){
    if (unifiedDragSort.isClickSuppressed()) return;
    syncStudioEditorBeforeSwitch();
    const sid = selectNoteEl.dataset.selectNote || '';
    // 点手稿库只做「选中」：三端统一收起正文编辑态，绝不主动把光标送进内容区。
    // 只有用户点击稿纸正文时才进入编辑（此前自动 focus 会让平板一点卡片就弹键盘、出光标）。
    const activeEl = document.activeElement as HTMLElement | null;
    if (activeEl && activeEl !== selectNoteEl && activeEl.closest?.('.studio-live-editor, [data-capture-modal-body]')) {
      try { activeEl.blur(); } catch (_) {}
    }
    const note=(st.notes||[]).find((item:any)=>item.id===sid);
    if(st.page==='capture'&&note&&note.titleAuto!==false){const suggested=captureDisplayTitle(note);if(suggested!==note.title){note.title=suggested;note.titleAuto=true}}
    const isPhone = document.body.classList.contains('sb-phone-mode');
    if (isPhone && selectNoteEl.classList.contains('capture-studio-item')) {
      const now = Date.now();
      // 双击的第二下 click：跳过「展开/折叠」，交给 dblclick 去「选中 + 滚动到内容区」，避免与单击功能重叠
      if (lastPhoneClickId === sid && now - lastPhoneClickAt < 320) {
        lastPhoneClickAt = now;
        return;
      }
      lastPhoneClickId = sid;
      lastPhoneClickAt = now;
      // 整页重绘最可靠：点一次选中并展开下方内容区，再点同一条收起。重绘后恢复滚动位置。
      const scroller = rootEl.querySelector<HTMLElement>('.pixel-inner-container') || rootEl.querySelector<HTMLElement>('.mainview') || (document.scrollingElement as HTMLElement | null);
      const beforeTop = scroller ? scroller.scrollTop : 0;
      if (st.selectedNote === sid) {
        st.selectedNote = null;
        lastStudioCollapseAt = Date.now();
        lastStudioCollapseId = sid;
      } else {
        st.selectedNote = sid;
        lastStudioCollapseId = '';
      }
      save();
      drawKeep();
      if (scroller) scroller.scrollTop = beforeTop;
      return;
    }
    st.selectedNote=sid;
    save();
    drawKeep();
    return;
  }
  if(b&&(b.hasAttribute('data-dragon-toggle-collapse')||b.closest('[data-dragon-toggle-collapse]'))){st.dragonCollapsed=!st.dragonCollapsed;save();drawKeep();toast(st.dragonCollapsed?'已收起龙珠面板':'已展开龙珠面板');return}
  let vpet=e.target.closest('[data-pet-interact]');
  if(vpet&&!e.target.closest('button')){dragonInteract();return}
  // 刚拖动完弹窗抬手：这一下 click 是拖动的尾巴，不能当成「点空白关闭 / 点卡片切换」
  // （只拦弹窗外的目标，弹窗内部的点击照常走）
  if(b&&(b.hasAttribute('data-open-month-entry-calendar')||b.hasAttribute('data-open-plan-date-picker'))){
    const prevEl=b.previousElementSibling as HTMLInputElement|null;
    const dateInput=(prevEl&&prevEl.matches('input.month-entry-date, input.plan-date-input'))
      ? prevEl
      : b.closest('form')?.querySelector<HTMLInputElement>('input.month-entry-date, input.plan-date-input');
    document.querySelectorAll('.month-date-popover').forEach(el => el.remove());
    if(dateInput){
      const selected=dateInput.value;
      const month=(parsePlanDateText(selected, `${(st.selectedMonth || day(0)).slice(0, 7)}-01`) || selected || st.selectedMonth || day(0)).slice(0,7);
      const holder=document.createElement('div');
      setSafeHtml(holder, renderMonthDatePopover(month,selected));
      const popover=holder.firstElementChild as HTMLElement;
      const bounds=b.getBoundingClientRect();
      const isWie=b.classList.contains('wie-date-btn');
      const popWidth=268;
      const popHeight=320;
      let left = isWie
        ? Math.max(8, Math.min(bounds.left, window.innerWidth - popWidth - 8))
        : Math.max(8, Math.min(bounds.left - 110, window.innerWidth - popWidth - 8));
      let top = bounds.bottom + 6;
      if (top + popHeight > window.innerHeight && bounds.top > popHeight) {
        top = Math.max(8, bounds.top - popHeight - 4);
      } else {
        top = Math.max(8, Math.min(top, window.innerHeight - popHeight - 8));
      }
      popover.dataset.skin=rootEl.getAttribute('data-skin')||'pixel';
      applyCssProps(popover, { "position": 'fixed' });
      popover.style.left=`${left}px`;
      popover.style.top=`${top}px`;
      popover.dataset.inputSide=dateInput.closest('.month-goal-entry')?'goal':'schedule';
      if (dateInput.id) popover.dataset.targetInput=dateInput.id;
      document.body.appendChild(popover);
    }
    return;
  }
  const finRowEdit = (e.target as HTMLElement).closest<HTMLElement>('[data-finance-edit]');
  if (finRowEdit && !(e.target as HTMLElement).closest('[data-finance-del], form[data-form="finance-edit"], input, button')) {
    const fid = finRowEdit.dataset.financeEdit || '';
    if (fid) {
      st.editingFinanceId = fid;
      const finSlide = rootEl.querySelector<HTMLElement>('.mobile-home-finance-slab');
      if (finSlide && finRowEdit.closest('.mobile-home-finance-slab')) {
        setSafeHtml(finSlide, renderMobileHomeFinanceSlideInner());
        mobileHomeSwipeCtrl?.syncHeight();
        return;
      }
      drawKeep();
      return;
    }
  }
  const monthDoneBtn=(e.target as HTMLElement).closest<HTMLElement>('[data-month-goal-done]');
  if(monthDoneBtn){toggleMonthGoalDone(String(monthDoneBtn.dataset.monthGoalDone||''));return;}
  const monthGoalCard=(e.target as HTMLElement).closest<HTMLElement>('[data-select-month-goal]');
  if(monthGoalCard&&!(e.target as HTMLElement).closest('button,input,select,textarea')){
    const id=monthGoalCard.dataset.selectMonthGoal;
    st.selectedMonthGoalId=st.selectedMonthGoalId===id?null:id;
    st.prefillMonthPlan=null;
    save();drawKeep();return;
  }
  const mwkToggleEl=(e.target as HTMLElement).closest<HTMLElement>('[data-mwk-toggle-day]');
  if(mwkToggleEl&&!(e.target as HTMLElement).closest('button,input,select,textarea')){
    const dateKey=mwkToggleEl.dataset.mwkToggleDay||'';
    if(dateKey){
      const collapsed=toggleMobileWeekDayCollapsed(dateKey);
      const card=mwkToggleEl.closest<HTMLElement>('.mwk-day-card');
      if(card) card.classList.toggle('is-collapsed', collapsed);
      mwkToggleEl.setAttribute('aria-expanded', String(!collapsed));
    }
    return;
  }
  const weekFocusEl=(e.target as HTMLElement).closest<HTMLElement>('[data-week-focus-day]');
  if(weekFocusEl&&!(e.target as HTMLElement).closest('button,input,select,textarea')){
    st.weekFocusDate=weekFocusEl.dataset.weekFocusDay;
    st.weekViewMode='focus';
    save();drawKeep();return;
  }
  if(!b)return;
  if (b.hasAttribute('data-cancel-trash-notice') || b.closest('[data-cancel-trash-notice]')) {
    closeTrashNoticeModal(true);
    closeWeekOverviewModal();
    return;
  }
  if (b.hasAttribute('data-confirm-trash-notice') || b.closest('[data-confirm-trash-notice]')) {
    const overlay = rootEl.querySelector('#trashNoticeOverlay');
    const chk = overlay?.querySelector<HTMLInputElement>('#trashNoticeDismissToday');
    if (chk?.checked) {
      try { localStorage.setItem(TRASH_NOTICE_DATE_KEY, day(0)); } catch (_) {}
    }
    const act = pendingTrashNoticeAction;
    pendingTrashNoticeAction = null;
    closeTrashNoticeModal(false);
    if (act) act();
    return;
  }
  if(b.dataset.setNav){st.navPos=b.dataset.setNav;save();drawKeep();return}
  if(b.hasAttribute('data-toggle-nav-collapse')||b.closest('[data-toggle-nav-collapse]')){st.navCollapsed=!st.navCollapsed;save();drawKeep();return}
  if(b.dataset.toggleNavGroup){
    const group=b.dataset.toggleNavGroup as 'workbench'|'library';
    if(group!=='workbench'&&group!=='library')return;
    st.navGroups ||= {workbench:true,library:false};
    st.navGroups[group]=st.navCollapsed ? true : !st.navGroups[group];
    if(st.navCollapsed){st.navCollapsed=false;save();drawKeep();return}
    save();
    rootEl.querySelectorAll<HTMLElement>(`[data-nav-group="${group}"]`).forEach(node=>{
      node.classList.toggle('is-open',st.navGroups[group]);
      node.classList.toggle('is-closed',!st.navGroups[group]);
      node.querySelector('button[data-toggle-nav-group]')?.setAttribute('aria-expanded',String(st.navGroups[group]));
    });
    return;
  }
  if(b.dataset.setFocusTheme){
    const themeKey = b.dataset.setFocusTheme;
    if(FOCUS_THEME_CONFIGS[themeKey]){
      st.focusTheme = themeKey;
      save();
      drawKeep();
      toast(`已切换专注主题为「${FOCUS_THEME_CONFIGS[themeKey].name.replace('✦', '').trim()}」`);
    }
    return;
  }
  if(b.dataset.setFocusGoal){
    const g = parseInt(b.dataset.setFocusGoal, 10);
    if(!isNaN(g)){
      st.focusGoal = g;
      save();
      drawKeep();
      toast(`已设置每日专注目标为 ${g} 轮`);
    }
    return;
  }
  if(b.dataset.customGoalStep){
    const delta = Number(b.dataset.customGoalStep) || 0;
    const inp = rootEl.querySelector<HTMLInputElement>('[data-custom-goal-input]');
    if(inp){
      const cur = parseInt(inp.value, 10) || 4;
      const next = Math.max(1, Math.min(50, cur + delta));
      inp.value = String(next);
      st.focusGoal = next;
      save();
      drawKeep();
      toast(`已调整每日目标为 ${next} 轮 ✨`);
    }
    return;
  }
  const prefTabBtn = b.closest<HTMLElement>('[data-pref-tab]');
  if (prefTabBtn) {
    st.settingsPrefActiveTab = prefTabBtn.dataset.prefTab || 'all';
    save();
    drawKeep();
    return;
  }
  if (b.closest('[data-check-update]')) {
    window.dispatchEvent(new CustomEvent('riyue-update-manual-check'));
    return;
  }
  if (b.closest('[data-preview-update]')) {
    window.dispatchEvent(new CustomEvent('riyue-update-preview'));
    return;
  }
  const togglePrefBtn = b.closest<HTMLElement>('[data-toggle-pref-card]');
  if (togglePrefBtn) {
    const cardType = togglePrefBtn.dataset.togglePrefCard;
    if (cardType === 'theme') {
      st.settingsPrefThemeCollapsed = !st.settingsPrefThemeCollapsed;
    } else if (cardType === 'data') {
      st.settingsPrefDataCollapsed = !st.settingsPrefDataCollapsed;
    }
    save();
    drawKeep();
    return;
  }
  if(b.hasAttribute('data-apply-custom-goal')){
    const inp = rootEl.querySelector<HTMLInputElement>('[data-custom-goal-input]');
    const val = parseInt(inp?.value || '', 10);
    if (!isNaN(val) && val >= 1 && val <= 50) {
      st.focusGoal = val;
      save();
      drawKeep();
      toast(`已自定义每日目标为 ${val} 轮 ✨`);
    } else {
      toast('请输入 1~50 之间的有效轮次数');
    }
    return;
  }
  if(b.closest('[data-trigger-file-upload]')){
    const fi = rootEl.querySelector<HTMLInputElement>('[data-focus-file-input]');
    if(fi){
      fi.value = '';
      fi.click();
    }
    return;
  }
  if(b.hasAttribute('data-apply-custom-focus-img')){
    const input = rootEl.querySelector<HTMLInputElement>('[data-focus-custom-img-input]');
    const val = (input?.value || '').trim();
    st.customFocusImg = val;
    save();
    drawKeep();
    toast(val ? '已应用自定义专注插图' : '自定义插图已清空');
    return;
  }
  if(b.hasAttribute('data-clear-custom-focus-img')){
    st.customFocusImg = '';
    save();
    drawKeep();
    toast('已恢复默认预设插图');
    return;
  }
  if(b.dataset.cleanData){
    const action = b.dataset.cleanData;
    // 用户显式清理：打时间戳，让数据骤减保护在 15 秒内放行，避免「点了清空又自动加回来」
    (window as any).__riyueIntentionalChangeAt = Date.now();
    if(action === 'done-tasks'){
      const doneCount = (st.tasks || []).filter((t: any) => t.done).length;
      if(doneCount === 0){
        toast('当前没有已完成的待办事项');
        return;
      }
      const ok = await retroConfirm({
        title: "清理已完成待办",
        badge: "待办事项",
        items: [
          `已完成事项：共 ${doneCount} 项`,
          "未完成的任务将完整保留，不影响后续推进",
          "清理的已完成项会先移入「回收站」，可随时恢复"
        ],
        question: `确定要清理已完成的 ${doneCount} 项待办吗？`,
        confirmText: "✦ 确认清理",
        cancelText: "取消",
        danger: true
      });
      if(ok){
        const ts = Date.now();
        if (!Array.isArray(st.trash)) st.trash = [];
        (st.tasks || []).filter((t: any) => t.done).forEach((t: any) => {
          st.trash.unshift({ id: uid('trash'), kind: 'task', collection: 'tasks', itemId: t.id, label: '待办', title: String(t.title || '待办'), deletedAt: ts, record: JSON.parse(JSON.stringify(t)) });
        });
        st.tasks = (st.tasks || []).filter((t: any) => !t.done);
        const aliveIds = new Set((st.tasks || []).map((t: any) => String(t.id)));
        st.weekPlans = (st.weekPlans || []).filter((w: any) => {
          const linked = w && w.linkedTaskId != null ? String(w.linkedTaskId) : '';
          if (!linked || aliveIds.has(linked)) return true;
          return w.source !== 'task';
        });
        save();
        drawKeep();
        toast(`已清理 ${doneCount} 项已完成待办，已存入回收站`);
      }
      return;
    }
    if(action === 'all-tasks'){
      const count = (st.tasks || []).length;
      if(count === 0){
        toast('当前待办清单为空，无需清空');
        return;
      }
      const ok = await retroConfirm({
        title: "清空全部待办事项",
        badge: "不可逆操作",
        items: [
          `待办总数：共 ${count} 项待办`,
          "清空的内容会先移入「回收站」，可随时恢复"
        ],
        question: `确定要清空全部 ${count} 项待办事项吗？`,
        confirmText: "✦ 确认清空",
        cancelText: "取消",
        danger: true
      });
      if(ok){
        bulkMoveToTrash([['task', 'tasks', '待办']]);
        const mirrors = (st.weekPlans || []).filter((w: any) => w && w.source === 'task');
        if (mirrors.length) {
          const ts = Date.now();
          for (const w of mirrors) {
            st.trash.unshift({ id: uid('trash'), kind: 'weekPlan', collection: 'weekPlans', itemId: w.id, label: '周计划', title: String(w.title || '周计划'), deletedAt: ts, record: JSON.parse(JSON.stringify(w)) });
          }
          st.weekPlans = (st.weekPlans || []).filter((w: any) => !(w && w.source === 'task'));
        }
        save();
        drawKeep();
        toast(`已清空 ${count} 项待办，已存入回收站`);
      }
      return;
    }
    if(action === 'all-notes'){
      const count = (st.notes || []).length;
      if(count === 0){
        toast('当前随手记录为空，无需清空');
        return;
      }
      const ok = await retroConfirm({
        title: "清空随手记录与手稿",
        badge: "不可逆操作",
        items: [
          `随手记录总数：共 ${count} 篇`,
          "清空的内容会先移入「回收站」，可随时恢复"
        ],
        question: `确定要清空全部 ${count} 篇随手记录与手稿吗？`,
        confirmText: "✦ 确认清空",
        cancelText: "取消",
        danger: true
      });
      if(ok){
        bulkMoveToTrash([['note', 'notes', '灵感/创作']]);
        st.selectedNote = null;
        save();
        drawKeep();
        toast(`已清空 ${count} 篇随手记录，已存入回收站`);
      }
      return;
    }
    if(action === 'week-plans'){
      const count = (st.weekPlans || []).length;
      if(count === 0){
        toast('当前周/日日程为空，无需清空');
        return;
      }
      const ok = await retroConfirm({
        title: "清空周与日细化日程",
        badge: "日程计划",
        items: [
          `细化日程总数：共 ${count} 条`,
          "年度宏观大目标与月度计划将完整保留",
          "清空的内容会先移入「回收站」，可随时恢复"
        ],
        question: `确定要清空全部 ${count} 条周与日日程吗？`,
        confirmText: "✦ 确认清空",
        cancelText: "取消",
        danger: true
      });
      if(ok){
        bulkMoveToTrash([['weekPlan', 'weekPlans', '周计划']]);
        st.editingWeekPlanId = null;
        save();
        drawKeep();
        toast(`已清空 ${count} 条周/日细化日程，已存入回收站`);
      }
      return;
    }
    if(action === 'all-plans'){
      const yPlans = st.yearPlans || [];
      const mPlans = st.monthPlans || [];
      const wPlans = st.weekPlans || [];
      const yCount = yPlans.length;
      const mCount = mPlans.length;
      const wCount = wPlans.length;
      if(yCount + mCount + wCount === 0){
        toast('当前计划管理体系为空，无需清空');
        return;
      }

      // 提取年与月具体信息便于用户在确认弹窗中清晰确认，避免误删
      const yearsSet = Array.from(new Set(yPlans.map((yp: any) => yp.year ? `${yp.year}年` : ''))).filter(Boolean);
      const monthsSet = Array.from(new Set(mPlans.map((mp: any) => {
        if (!mp.month) return '';
        const p = String(mp.month).split('-');
        return p.length >= 2 ? `${p[0]}年${parseInt(p[1],10)}月` : String(mp.month);
      }))).filter(Boolean);

      const yearDetailStr = yearsSet.length > 0 ? ` [${yearsSet.join('、')}]` : '';
      const monthDetailStr = monthsSet.length > 0 ? ` [${monthsSet.join('、')}]` : '';

      const ok = await retroConfirm({
        title: "清空整套计划体系",
        badge: "最高警戒",
        items: [
          `年度大目标：${yCount} 项${yearDetailStr}`,
          `月度拆解计划：${mCount} 项${monthDetailStr}`,
          `周与日细化日程：${wCount} 条`,
          "清空的内容会先移入「回收站」，可随时恢复"
        ],
        question: "确定要清空整套计划体系吗？",
        confirmText: "✦ 确认全部清空",
        cancelText: "取消",
        danger: true
      });
      if(ok){
        bulkMoveToTrash([
          ['yearPlan', 'yearPlans', '年计划'],
          ['monthPlan', 'monthPlans', '月计划'],
          ['weekPlan', 'weekPlans', '周计划'],
        ]);
        st.editingYearPlanId = null;
        st.editingMonthPlanId = null;
        st.editingWeekPlanId = null;
        save();
        drawKeep();
        toast('已清空年、月、周全部计划体系，已存入回收站');
      }
      return;
    }
    if(action === 'all-focus'){
      resetFlowFootprintWithBackup();
      return;
    }
    if(action === 'all-attendance' && ATTENDANCE_ENABLED){
      const sheets = Array.isArray(st.attendanceBook?.sheets) ? st.attendanceBook.sheets : [];
      if(sheets.length === 0){
        toast('当前出勤统计为空，无需清空');
        return;
      }
      const totalRows = sheets.reduce((acc: number, s: any) => acc + (Array.isArray(s?.rows) ? s.rows.length : 0), 0);
      const ok = await retroConfirm({
        title: "清空出勤统计",
        badge: "出勤档案",
        items: [
          `工作表总数：共 ${sheets.length} 张（累计 ${totalRows} 条人员记录）`,
          "清空前会自动将完整出勤档案备份至「回收站」，可随时一键恢复"
        ],
        question: `确定要清空全部 ${sheets.length} 张出勤工作表吗？`,
        confirmText: "✦ 确认清空",
        cancelText: "取消",
        danger: true
      });
      if(ok){
        st.trash = Array.isArray(st.trash) ? st.trash : [];
        st.trash.unshift({
          id: uid('tr'),
          kind: 'attendanceBook',
          label: '出勤统计档案',
          title: `出勤统计备份（${sheets.length} 张表 · ${totalRows} 条记录）`,
          deletedAt: Date.now(),
          record: JSON.parse(JSON.stringify(st.attendanceBook)),
        });
        const nowD = new Date();
        st.attendanceBook = {
          selectedYear: nowD.getFullYear(),
          selectedMonth: nowD.getMonth() + 1,
          selectedCategory: 'all',
          activeSheetId: '',
          sheets: [],
        };
        st.attendanceSheet = null;
        save();
        drawKeep();
        toast(`已清空 ${sheets.length} 张出勤工作表，完整档案已存入回收站`);
      }
      return;
    }
    if(action === 'all-finance' && ATTENDANCE_ENABLED){
      const count = (st.financeRecords || []).length;
      if(count === 0){
        toast('当前财务管理记录为空，无需清空');
        return;
      }
      const ok = await retroConfirm({
        title: "清空财务管理记录",
        badge: "财务账本",
        items: [
          `收支与转账流水：共 ${count} 笔`,
          "清空的内容会先移入「回收站」，可随时恢复"
        ],
        question: `确定要清空全部 ${count} 笔财务流水吗？`,
        confirmText: "✦ 确认清空",
        cancelText: "取消",
        danger: true
      });
      if(ok){
        bulkMoveToTrash([['financeRecord', 'financeRecords', '财务记录']]);
        st.editingFinanceId = null;
        save();
        drawKeep();
        toast(`已清空 ${count} 笔财务记录，已存入回收站`);
      }
      return;
    }
    if(action === 'factory-reset'){
      const ok = await retroConfirm({
        title: "增加演示数据",
        badge: "只增不删",
        items: [
          ATTENDANCE_ENABLED
            ? "只会增加官方演示样例（待办 / 创作 / 计划 / 项目 / 目标 / 出勤 / 财务）"
            : "只会增加官方演示样例（待办 / 创作 / 计划 / 项目 / 目标）",
          "不会删除或覆盖你自己已有的任何数据",
          "已存在的同类内容会自动跳过，不会重复"
        ],
        question: "确定要增加演示数据吗？",
        confirmText: "✦ 确认增加",
        cancelText: "取消",
        danger: false
      });
      if(ok){
        const added = appendDemoData();
        save();
        drawKeep();
        toast(added > 0 ? `已增加 ${added} 条演示数据 ✨` : '演示数据已存在，无需增加');
      }
      return;
    }
  }
  if(b.closest('[data-open-flow-rule-modal]')){
    openFlowRuleModal();
    return;
  }
  if(b.closest('[data-reset-focus-mode]')){
    const mode = (st.focusTheme === 'saiyan' ? 'saiyan' : 'dragonball') as 'dragonball' | 'saiyan';
    (st as any).focusModeStats ||= {dragonball:{},saiyan:{}};
    (st as any).focusModeStats[mode] = {};
    if (mode === 'saiyan') (st as any).selectedSaiyanForm = null;
    if (mode === 'dragonball') {
      st.dragonSummoned = false;
      st.activeDragonView = null;
      st.todayStars = 0;
      st.dragonStars = 0;
      (st as any).dragonDailyBalls = 0;
      try { localStorage.setItem(DRAGON_STARS_KEY, '0'); } catch (_) {}
    }
    save();
    drawKeep();
    toast(mode === 'saiyan' ? '赛亚人形态进度已归零，专注足迹保留' : '龙珠收集进度已归零，专注足迹保留');
    return;
  }
  if(b.closest('[data-reset-flow-footprint]')){
    resetFlowFootprintWithBackup();
    return;
  }
  if(b.dataset.restoreFlowStats || b.closest('[data-restore-flow-stats]')){
    const btn = b.dataset.restoreFlowStats ? b : b.closest<HTMLElement>('[data-restore-flow-stats]');
    const trashId = btn?.dataset.restoreFlowStats;
    if (trashId && restoreTrashItem(trashId)) {
      save();
      drawKeep();
      toast('已成功恢复心流足迹打卡记录 ✨');
    }
    return;
  }
  if(b.dataset.restoreAttendanceBook || b.closest('[data-restore-attendance-book]')){
    const btn = b.dataset.restoreAttendanceBook ? b : b.closest<HTMLElement>('[data-restore-attendance-book]');
    const trashId = btn?.dataset.restoreAttendanceBook;
    if (trashId && restoreTrashItem(trashId)) {
      save();
      drawKeep();
      toast('已成功恢复出勤统计档案 ✨');
    }
    return;
  }
  if(b.dataset.setFlowView){
    st.flowViewMode = b.dataset.setFlowView;
    save();
    drawKeep();
    return;
  }
  if(b.dataset.timerPreset){
    const mins=parseInt(b.dataset.timerPreset,10);
    if(!isNaN(mins)){
      st.timer.duration=mins*60;
      st.timer.remaining=mins*60;
      st.timer.running=false;
      st.timer.endAt=0;
      saveDebounced(200);
      updateClock();
      rootEl.querySelectorAll<HTMLElement>('[data-timer-preset]').forEach((btn) => {
        const on = Number(btn.dataset.timerPreset) === mins;
        btn.classList.toggle('active', on);
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      toast(`已设置专注时长为 ${mins} 分钟`);
    }
    return;
  }
  if(b.dataset.setPref){
    const [pref, valStr] = b.dataset.setPref.split(':');
    let val: any = valStr;
    if (valStr === 'true') val = true;
    else if (valStr === 'false') val = false;
    (st as any)[pref] = val;

    if (pref === 'showSidebarGoku') toast(val ? '已开启侧栏筋斗云悟空守护' : '已隐藏侧栏筋斗云悟空');
    else if (pref === 'showSidebarClock') toast(val ? '已开启侧栏机械怀表' : '已隐藏侧栏机械怀表');
    else if (pref === 'showSkyFlyingGoku') toast(val ? '已开启天幕巡游悟空' : '已停飞天幕巡游悟空');
    else if (pref === 'showFloatingDragon') toast(val ? '已开启悬浮专注球' : '已隐藏悬浮专注球');
    else if (pref === 'showSkyBanner') {
      if (val) st.skyBannerCollapsed = false;
      toast(val ? '已开启顶部天幕横幅' : '已隐藏顶部天幕横幅');
    }
    else if (pref === 'memosLimit3') toast(val ? '随手记已设为收缩前 4 条' : '随手记已设为显示完整列表');
    else if (pref === 'taskViewMode') toast(val === 'double' ? '待办列表已设为双列紧凑排布' : '待办列表已设为单列常规排布');

    save();
    drawKeep();
    return;
  }
  if(b.dataset.togglePref){
    const pref=b.dataset.togglePref;
    if(pref==='showSidebarGoku'){
      st.showSidebarGoku = st.showSidebarGoku === false ? true : false;
      toast(st.showSidebarGoku ? '已开启侧栏筋斗云悟空守护' : '已隐藏侧栏筋斗云悟空');
    } else if(pref==='showSidebarClock'){
      st.showSidebarClock = st.showSidebarClock === false ? true : false;
      toast(st.showSidebarClock ? '已开启侧栏机械怀表' : '已隐藏侧栏机械怀表');
    } else if(pref==='showSkyFlyingGoku'){
      st.showSkyFlyingGoku = st.showSkyFlyingGoku === false ? true : false;
      toast(st.showSkyFlyingGoku ? '已开启天幕巡游悟空' : '已停飞天幕巡游悟空');
    } else if(pref==='showFloatingDragon'){
      st.showFloatingDragon = st.showFloatingDragon === false ? true : false;
      toast(st.showFloatingDragon ? '已开启悬浮专注球' : '已隐藏悬浮专注球');
    } else if(pref==='showSkyBanner'){
      st.showSkyBanner = st.showSkyBanner === false ? true : false;
      if (st.showSkyBanner) st.skyBannerCollapsed = false;
      toast(st.showSkyBanner ? '已开启顶部天幕横幅' : '已隐藏顶部天幕横幅');
    } else if(pref==='memosLimit3'){
      st.memosLimit3 = !st.memosLimit3;
      toast(st.memosLimit3 ? '随手记已设为收缩前 4 条' : '随手记已设为显示完整列表');
    } else if(pref==='taskViewMode'){
      st.taskViewMode = st.taskViewMode === 'double' ? 'single' : 'double';
      toast(st.taskViewMode === 'double' ? '待办列表已设为双列紧凑排布' : '待办列表已设为单列常规排布');
    }
    save();
    drawKeep();
    return;
  }
  if(b.hasAttribute('data-dragon-toggle')||b.hasAttribute('data-pet-interact')){dragonInteract();return}
  if(b.hasAttribute('data-brand-home')){st.navPos='left';st.navCollapsed=false;st.navGroups={workbench:true,library:false};save();navigate('home');return}
  if(b.hasAttribute('data-home')){navigate('home');rootEl.querySelectorAll('[data-zhiku-mode]').forEach((x:any)=>{x.classList.remove('active');x.classList.remove('is-active');});return}
  if(b.dataset.taskFilter){st.taskFilter=b.dataset.taskFilter;save();drawKeep();return}
  if(b.hasAttribute('data-open-new-task-sheet')||b.closest('[data-open-new-task-sheet]')){openNewTaskSheet();return}
  if(b.dataset.homeTaskPeriod){
    selectHomeTaskFilter(b.dataset.homeTaskPeriod);
    return;
  }
  if(b.hasAttribute('data-toggle-home-task-list')){
    toggleHomeTaskList();
    return;
  }
  if(b.dataset.captureTagFilter){
    selectHomeMemoFilter(b.dataset.captureTagFilter);
    return;
  }
  if(b.hasAttribute('data-toggle-memos-limit')||b.closest('[data-toggle-memos-limit]')){st.memosLimit3=!st.memosLimit3;save();drawKeep();return}
  if(b.dataset.taskView){
    st.taskViewMode=b.dataset.taskView;
    save();
    const taskHost = rootEl.querySelector<HTMLElement>('#home-task-list-host');
    const viewBtns = rootEl.querySelectorAll<HTMLElement>('.workbench-todo-slab .slab-view-btn');
    if (taskHost && viewBtns.length > 0) {
      viewBtns.forEach(btn => btn.classList.toggle('is-active', btn.dataset.taskView === st.taskViewMode));
      mountHomeTaskList();
      fitHomeTaskList();
      fitHomeCardHeights();
      return;
    }
    drawKeep();
    return;
  }
  if(b.dataset.memoView){
    st.memoViewMode=b.dataset.memoView;
    save();
    const memoHost = rootEl.querySelector<HTMLElement>('#home-memo-list-host');
    const viewBtns = rootEl.querySelectorAll<HTMLElement>('.workbench-capture-slab .slab-view-btn');
    if (memoHost && viewBtns.length > 0) {
      viewBtns.forEach(btn => btn.classList.toggle('is-active', btn.dataset.memoView === st.memoViewMode));
      mountHomeMemoList();
      fitHomeMemoList();
      fitHomeCardHeights();
      return;
    }
    drawKeep();
    return;
  }
  if(b.dataset.taskItemMenu){
    const rect = b.getBoundingClientRect();
    openHomeTaskActionMenu(b.dataset.taskItemMenu, { x: rect.left, y: rect.bottom + 6, anchorBtn: b });
    return;
  }
  if(b.dataset.copyTask){
    const taskItem=(st.tasks||[]).find((x:any)=>x.id===b.dataset.copyTask);
    if(taskItem){
      const copy={...taskItem,id:uid('t'),linkedWeekPlanId:undefined,title:nextCopyTitle(taskItem.title,(st.tasks||[]).map((task:any)=>task.title)),done:false};
      st.tasks.unshift(copy);
      syncTaskToWeekPlan(copy);
      save();
      const taskHost = rootEl.querySelector<HTMLElement>('#home-task-list-host');
      if (st.page === 'home' && taskHost) {
        mountHomeTaskList();
        fitHomeTaskList(true);
        const titleEl = rootEl.querySelector<HTMLElement>('.workbench-todo-slab .slab-tab-title');
        if (titleEl) {
          const activeCnt = (st.tasks || []).filter((t: any) => !t.done && !t.hidden).length;
          titleEl.textContent = `待办事项 (${activeCnt})`;
        }
        mobileHomeSwipeCtrl?.syncHeight();
      } else {
        drawKeep();
      }
      toast(`已复制待办【${copy.title}】`);
    }
    return;
  }
  if(b.dataset.editTask){
    startTaskInlineEdit(b.dataset.editTask);
    return;
  }
  if(b.hasAttribute('data-cancel-task-edit')){
    editingTaskId=null;
    const taskHost = rootEl.querySelector<HTMLElement>('#home-task-list-host');
    if (st.page === 'home' && taskHost) {
      mountHomeTaskList();
      fitHomeTaskList(true);
    } else {
      drawKeep();
    }
    return;
  }
  if(b.dataset.deleteTask){promptMoveToTrash('task',b.dataset.deleteTask,undefined,true,'待办已移入回收站');return}
  if(b.hasAttribute('data-clear-done-tasks')||b.closest('[data-clear-done-tasks]')){const doneCount=numDone();if(doneCount===0){toast('暂无已完成的记录');return}showTrashFirstNotice(()=>{st.tasks.filter(x=>x.done).slice().forEach((task:any)=>moveToTrash('task',task.id,'已完成待办',false));save();drawKeep();toast(`${doneCount} 条已完成待办已移入回收站`);});return}
  if(b.hasAttribute('data-quick-focus')||b.closest('[data-quick-focus]')){
    st.timer.running=false;
    st.timer.endAt=0;
    st.timer.remaining=st.timer.duration;
    const c=addTodayFocus();
    if(!st.dragonSummoned) st.activeDragonView = null;
    save();
    drawKeep();
    const conf = getFocusThemeConfig(st.focusTheme);
    const goal = getFocusGoal(st.focusTheme);
    toast(conf.toastText(c, goal));
    if(getFocusThemeKey(st.focusTheme) === 'dragonball' && c===7 && !st.dragonSummoned){
      toast('✨ 七星已聚齐！点击右侧神龙珠唤醒神龙！');
    } else if (getFocusThemeKey(st.focusTheme) === 'saiyan' && getSaiyanFocusTotal(st.focusModeStats) === 8) {
      toast(`🎉 ${conf.celebrationText}`);
    }
    return;
  }
  if(b.hasAttribute('data-summon-dragon')||b.closest('[data-summon-dragon]')){
    st.dragonSummoned = true;
    st.activeDragonView = 'shenron';
    save();
    drawKeep();
    triggerShenronBlessing();
    return;
  }
  if (b.hasAttribute('data-mobile-more-toggle')) {
    mobileMoreDrawerOpen = !mobileMoreDrawerOpen;
    setupMobileBottomTabBar();
    return;
  }
  if (b.hasAttribute('data-mobile-more-close')) {
    mobileMoreDrawerOpen = false;
    setupMobileBottomTabBar();
    return;
  }
  if (mobileMoreDrawerOpen && (b.hasAttribute('data-mobile-more-nav') || b.hasAttribute('data-home') || b.hasAttribute('data-panel') || b.hasAttribute('data-open-zhiku') || b.hasAttribute('data-zhiku-mode'))) {
    mobileMoreDrawerOpen = false;
  }
  if(b.hasAttribute('data-open-zhiku')){st.zhikuMode='home';navigate('zhiku');navigateZhiku('home',true);return}
  if(b.dataset.zhikuMode){
    const nextMode = b.dataset.zhikuMode;
    if (!isProUnlocked() && (nextMode === 'notes' || nextMode === 'roundtable')) {
      openProUpgradeModal(nextMode === 'notes' ? 'AI 知识库（笔记库）' : '8 位智囊团圆桌研讨');
      return;
    }
    const wasOnZhiku = st.page === 'zhiku';
    const modeChanged = (st.zhikuMode || 'home') !== nextMode;
    st.zhikuMode = nextMode;
    st.navGroups.library = true;
    if(!wasOnZhiku){
      const hadMountedHost = !!zhikuHost;
      if(hadMountedHost) navigateZhiku(nextMode, false);
      navigate('zhiku');
    }else if(modeChanged){
      navigateZhiku(nextMode, false);
      rootEl.querySelectorAll<HTMLElement>('[data-zhiku-mode]').forEach(item=>{
        const matched = item.dataset.zhikuMode === nextMode;
        item.classList.toggle('active', matched);
        item.classList.toggle('is-active', matched);
      });
      const title = rootEl.querySelector('[data-zhiku-page-title]');
      if(title) title.textContent = LIBRARY_TITLES[nextMode] || LIBRARY_TITLES.home;
      saveUiRouteSilently();
    }else if(nextMode === 'home'){
      navigateZhiku('home', true);
      saveUiRouteSilently();
    }
    return;
  }
  if(b.dataset.close){b.closest('.scrim')?.classList.remove('show');return}
  if(b.hasAttribute('data-open-capture-studio')){st.captureFilter='studio';navigate('capture');return}
  if(b.dataset.studioToggleTag){
    const note=(st.notes||[]).find((x:any)=>x.id===st.selectedNote);
    if(note){
      note.category=b.dataset.studioToggleTag;
      note.tag=b.dataset.studioToggleTag;
      note.updated=Date.now();
      save();drawKeep();
      toast(`已切换为「${b.dataset.studioToggleTag}」分类 ✨`);
    }
    return;
  }
  if(b.dataset.studioColorMenu){
    const body = rootEl.querySelector<HTMLElement>('.capture-studio .studio-paper-body');
    if (!body) return;
    const kind: 'text' | 'highlight' = b.dataset.studioColorMenu === 'text' ? 'text' : 'highlight';
    const anchor = b.closest<HTMLElement>('.studio-split-group') || b;
    const rect = anchor.getBoundingClientRect();
    openStudioPalette(kind, rect.left, rect.bottom + 6, body);
    return;
  }
  if(b.dataset.studioColor){
    const body = rootEl.querySelector<HTMLElement>('.capture-studio .studio-paper-body');
    if (!body) return;
    const kind: 'text' | 'highlight' = b.dataset.studioColor === 'text' ? 'text' : 'highlight';
    closeStudioPalette();
    const current = kind === 'text' ? (st.studioTextColor || '#c00000') : (st.studioHighlightColor || '#ffff00');
    if (!applyStudioInlineStyle(body, kind === 'text' ? 'color' : 'background-color', current)) {
      toast('先选中要上色的文字');
      return;
    }
    body.dispatchEvent(new Event('input', { bubbles: true }));
    syncStudioToolbarState();
    return;
  }
  if(b.dataset.studioFont){
    const body = rootEl.querySelector<HTMLElement>('.capture-studio .studio-paper-body');
    if (!body) return;
    applyStudioFontStep(body, Number(b.dataset.studioFont) || 0);
    body.dispatchEvent(new Event('input', { bubbles: true }));
    return;
  }
  if(b.hasAttribute('data-studio-hide-keyboard')){
    e.preventDefault();
    e.stopPropagation();
    const scroller = rootEl.closest<HTMLElement>('.view-content') || rootEl.querySelector<HTMLElement>('.pixel-inner-container') || rootEl.querySelector<HTMLElement>('.mainview');
    const beforeTop = scroller ? scroller.scrollTop : 0;
    try { (document.activeElement as HTMLElement | null)?.blur?.(); } catch (_) {}
    try { b.blur(); } catch (_) {}
    try { rootEl.querySelector<HTMLElement>('.capture-studio .studio-paper-body')?.blur?.(); } catch (_) {}
    try { rootEl.querySelector<HTMLElement>('.capture-studio .studio-paper-title')?.blur?.(); } catch (_) {}
    try { window.getSelection()?.removeAllRanges(); } catch (_) {}
    if (scroller) {
      requestAnimationFrame(() => { scroller.scrollTop = beforeTop; });
    }
    return;
  }
  if(b.hasAttribute('data-studio-painter')){
    const body = rootEl.querySelector<HTMLElement>('.capture-studio .studio-paper-body');
    if (!body) return;
    armStudioFormatPainter(body);
    return;
  }
  if(b.dataset.studioFormat){
    const body = rootEl.querySelector<HTMLElement>('.capture-studio .studio-paper-body');
    if (!body) return;
    const fmt = b.dataset.studioFormat;
    const isAlign = fmt === 'alignLeft' || fmt === 'alignCenter' || fmt === 'alignRight';
    const titleInput = rootEl.querySelector<HTMLInputElement>('.studio-paper-title');
    const titleFocused = !!titleInput && document.activeElement === titleInput;
    // 光标停在标题行时，居左/居中/居右直接作用于标题（单行文本框只吃对齐）
    if (titleFocused && isAlign) {
      const value = fmt === 'alignLeft' ? 'left' : fmt === 'alignCenter' ? 'center' : 'right';
      titleInput!.style.textAlign = value;
      const note = (st.notes || []).find((item: any) => item.id === titleInput!.dataset.studioNote);
      if (note) {
        note.titleAlign = value;
        save();
      }
      return;
    }
    // 标题是单行输入框，撑不起加粗/高亮等字符格式：不要静默把光标踢进正文
    if (titleFocused) {
      toast('标题行只支持左 / 中 / 右对齐，字符格式请在正文里用');
      return;
    }
    // 保持原有行为：先把焦点还给稿纸，再执行命令，避免按钮抢焦点后命令落空
    body.focus();
    if (fmt === 'selectAll') {
      clearStudioMultiSelection();
      const range = document.createRange();
      range.selectNodeContents(body);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
      return;
    }
    if (fmt === 'cut' || fmt === 'copy' || fmt === 'paste') {
      void runStudioEditorCommand(fmt, body);
      return;
    }
    applyStudioFormatLocal(fmt, body);
    body.dispatchEvent(new Event('input', { bubbles: true }));
    syncStudioToolbarState();
    return;
  }
  if(b.hasAttribute('data-studio-copy')||b.closest('[data-studio-copy]')){
    syncStudioEditorBeforeSwitch();
    const note=(st.notes||[]).find((x:any)=>x.id===st.selectedNote);
    if(note){
      const text=((note.title?note.title+'\n\n':'')+(note.body||'')).trim();
      const fallbackCopy = () => {
        try {
          const ta = document.createElement('textarea');
          ta.value = text;
          ta.setAttribute('readonly', '');
          setCssTextSafe(ta, 'position:fixed;left:-9999px;top:0;opacity:0;');
          document.body.appendChild(ta);
          ta.select();
          const ok = document.execCommand('copy');
          ta.remove();
          toast(ok ? '手稿全文已复制到剪贴板 📋' : '复制失败，请手动选择复制');
        } catch (_) {
          toast('复制失败，请手动选择复制');
        }
      };
      if(navigator.clipboard&&navigator.clipboard.writeText){
        navigator.clipboard.writeText(text).then(()=>{
          toast('手稿全文已复制到剪贴板 📋');
        }).catch(fallbackCopy);
      } else {
        fallbackCopy();
      }
    }
    return;
  }
  if(b.hasAttribute('data-capture-studio-new')){st.captureModalMode='new';st.editingCaptureId=null;st.selectedCaptureTag='创作';save();drawKeep();if(!document.body.classList.contains('sb-phone-mode')&&!document.body.classList.contains('sb-tablet-mode'))requestAnimationFrame(()=>rootEl.querySelector<HTMLTextAreaElement>('.capture-modal .edit-textarea')?.focus());return}
  if(b.dataset.attYearDelta){
    const book = ensureAttendanceBook(st);
    const delta = parseInt(b.dataset.attYearDelta, 10) || 0;
    book.selectedYear = Math.max(2000, Math.min(2100, book.selectedYear + delta));
    book.creatingOpen = false;
    const filtered = getFilteredAttendanceSheets(book);
    if (filtered.length > 0 && !filtered.some(s => s.id === book.activeSheetId)) {
      book.activeSheetId = filtered[0].id!;
    }
    ensureAttendanceSheet(st);
    save();
    drawKeep();
    return;
  }
  if(b.dataset.attSelectMonth !== undefined){
    const book = ensureAttendanceBook(st);
    const m = parseInt(b.dataset.attSelectMonth, 10);
    if (Number.isFinite(m) && m >= 0 && m <= 12) {
      book.selectedMonth = m;
      book.creatingOpen = false;
      const filtered = getFilteredAttendanceSheets(book);
      if (filtered.length > 0 && !filtered.some(s => s.id === book.activeSheetId)) {
        book.activeSheetId = filtered[0].id!;
      }
      ensureAttendanceSheet(st);
      save();
      drawKeep();
    }
    return;
  }
  if(b.hasAttribute('data-att-toggle-header-collapse') || b.closest('[data-att-toggle-header-collapse]')){
    const book = ensureAttendanceBook(st);
    book.headerCollapsed = !book.headerCollapsed;
    if (book.headerCollapsed) book.creatingOpen = false;
    save();
    drawKeep();
    return;
  }
  if(b.dataset.attSelectCat){
    const book = ensureAttendanceBook(st);
    book.selectedCategory = b.dataset.attSelectCat as any;
    book.creatingOpen = false;
    const filtered = getFilteredAttendanceSheets(book);
    if (filtered.length > 0 && !filtered.some(s => s.id === book.activeSheetId)) {
      book.activeSheetId = filtered[0].id!;
    }
    ensureAttendanceSheet(st);
    save();
    drawKeep();
    return;
  }
  if(b.dataset.attDelSheet){
    const book = ensureAttendanceBook(st);
    if (book.sheets.length <= 1) { toast('至少保留一张工作表'); return; }
    const delId = b.dataset.attDelSheet;
    book.sheets = book.sheets.filter(s => s.id !== delId);
    if (book.activeSheetId === delId) {
      const filtered = getFilteredAttendanceSheets(book);
      book.activeSheetId = filtered[0]?.id || book.sheets[0].id!;
    }
    ensureAttendanceSheet(st);
    save();
    drawKeep();
    toast('已删除该工作表');
    return;
  }
  if(b.dataset.attSelectSheet || b.closest('[data-att-select-sheet]')){
    const tabEl = (b.dataset.attSelectSheet ? b : b.closest<HTMLElement>('[data-att-select-sheet]'))!;
    const sid = tabEl.dataset.attSelectSheet || '';
    if (sid) {
      const book = ensureAttendanceBook(st);
      if (book.sheets.some(s => s.id === sid)) {
        book.activeSheetId = sid;
        ensureAttendanceSheet(st);
        save();
        drawKeep();
      }
    }
    return;
  }
  if(b.hasAttribute('data-att-toggle-create')){
    const book = ensureAttendanceBook(st);
    book.creatingOpen = !book.creatingOpen;
    if (book.creatingOpen) {
      book.creatingCategory = book.selectedCategory !== 'all' ? book.selectedCategory : 'attendance';
      book.creatingTitle = '';
      book.creatingReuseRoster = true;
    }
    drawKeep();
    if (book.creatingOpen) {
      requestAnimationFrame(() => rootEl.querySelector<HTMLInputElement>('[data-att-create-title]')?.focus());
    }
    return;
  }
  if(b.hasAttribute('data-att-cancel-create')){
    const book = ensureAttendanceBook(st);
    book.creatingOpen = false;
    drawKeep();
    return;
  }
  if(b.dataset.attCreateCat){
    const book = ensureAttendanceBook(st);
    book.creatingCategory = b.dataset.attCreateCat as AttendanceCategory;
    drawKeep();
    return;
  }
  if(b.hasAttribute('data-att-confirm-create') || b.dataset.attQuickCreate){
    const book = ensureAttendanceBook(st);
    const currentSheet = ensureAttendanceSheet(st);
    const cat: AttendanceCategory = (b.dataset.attQuickCreate as AttendanceCategory)
      || book.creatingCategory
      || (book.selectedCategory !== 'all' ? book.selectedCategory : 'attendance');
    const targetMonth = book.selectedMonth > 0 ? book.selectedMonth : (new Date().getMonth() + 1);
    const titleInput = rootEl.querySelector<HTMLInputElement>('[data-att-create-title]');
    const customTitle = b.dataset.attQuickCreate ? '' : (titleInput?.value ?? book.creatingTitle ?? '');
    const reuse = b.dataset.attQuickCreate ? true : (book.creatingReuseRoster !== false);
    const newSheet = createAttendanceSheetFromTemplate({
      year: book.selectedYear,
      month: targetMonth,
      category: cat,
      title: customTitle,
      reuseRosterFrom: reuse ? currentSheet : null,
      idFactory: uid,
    });
    book.sheets.push(newSheet);
    book.activeSheetId = newSheet.id!;
    if (book.selectedCategory !== 'all' && book.selectedCategory !== cat) {
      book.selectedCategory = 'all';
    }
    book.creatingOpen = false;
    book.creatingTitle = '';
    ensureAttendanceSheet(st);
    save();
    drawKeep();
    toast(`已创建「${newSheet.title}」${reuse && currentSheet.rows.length > 0 ? `（已复用 ${currentSheet.rows.length} 人名单）` : ''} 📋`);
    return;
  }
  if(b.hasAttribute('data-att-cycle-cat') || b.closest('[data-att-cycle-cat]')){
    const sheet = ensureAttendanceSheet(st);
    const idx = ATTENDANCE_CATEGORIES.findIndex(c => c.key === sheet.category);
    const next = ATTENDANCE_CATEGORIES[(idx + 1) % ATTENDANCE_CATEGORIES.length];
    sheet.category = next.key;
    save();
    drawKeep();
    toast(`已切换此表分类为「${next.label}」`);
    return;
  }
  if(b.hasAttribute('data-att-edit-title')){
    const sheet = ensureAttendanceSheet(st);
    sheet.editingTitle = true;
    sheet.editingHeaderId = null;
    sheet.editingCellKey = null;
    drawKeep();
    requestAnimationFrame(() => {
      const inp = rootEl.querySelector<HTMLInputElement>('[data-att-title-input]');
      inp?.focus();
      inp?.select();
    });
    return;
  }
  if(b.dataset.attEditHeader){
    const sheet = ensureAttendanceSheet(st);
    sheet.editingHeaderId = b.dataset.attEditHeader;
    sheet.editingCellKey = null;
    sheet.editingTitle = false;
    drawKeep();
    requestAnimationFrame(() => {
      const inp = rootEl.querySelector<HTMLInputElement>(`[data-att-header-input="${CSS.escape(sheet.editingHeaderId || '')}"]`);
      inp?.focus();
      inp?.select();
    });
    return;
  }
  if(b.dataset.attEditCell){
    const sheet = ensureAttendanceSheet(st);
    sheet.editingCellKey = b.dataset.attEditCell;
    sheet.editingHeaderId = null;
    sheet.editingTitle = false;
    drawKeep();
    requestAnimationFrame(() => {
      const inp = rootEl.querySelector<HTMLInputElement>(`[data-att-cell-input="${CSS.escape(sheet.editingCellKey || '')}"]`);
      inp?.focus();
      inp?.select();
    });
    return;
  }
  if(b.dataset.attToggleCell){
    const sheet = ensureAttendanceSheet(st);
    const [rowId, colId] = b.dataset.attToggleCell.split('::');
    const row = sheet.rows.find(r => r.id === rowId);
    if (row && colId) {
      const cur = String(row.cells?.[colId] || '').trim();
      const cycle = getAttendanceStatusCycle(sheet.category);
      const idx = cycle.indexOf(cur);
      const next = cycle[(idx + 1) % cycle.length];
      row.cells[colId] = next;
      save();
      drawKeep();
    }
    return;
  }
  if(b.hasAttribute('data-att-add-row')){
    const sheet = ensureAttendanceSheet(st);
    const newId = uid('att_r');
    const cells: Record<string, string> = {};
    sheet.columns.forEach((c, idx) => { cells[c.id] = idx === 0 ? `成员 ${sheet.rows.length + 1}` : ''; });
    sheet.rows.push({ id: newId, cells });
    sheet.editingCellKey = sheet.columns[0] ? `${newId}::${sheet.columns[0].id}` : null;
    sheet.editingHeaderId = null;
    sheet.editingTitle = false;
    save();
    drawKeep();
    requestAnimationFrame(() => {
      const inp = rootEl.querySelector<HTMLInputElement>(`[data-att-cell-input="${CSS.escape(sheet.editingCellKey || '')}"]`);
      inp?.focus();
      inp?.select();
    });
    return;
  }
  if(b.dataset.attDelRow){
    const sheet = ensureAttendanceSheet(st);
    const rowId = b.dataset.attDelRow;
    sheet.rows = sheet.rows.filter(r => r.id !== rowId);
    if (sheet.rowHeights) delete sheet.rowHeights[rowId];
    if (sheet.cellStyles) {
      const prefix = `${rowId}::`;
      for (const k of Object.keys(sheet.cellStyles)) { if (k.startsWith(prefix)) delete sheet.cellStyles[k]; }
    }
    save();
    drawKeep();
    toast('已删除该行');
    return;
  }
  if(b.dataset.attAddCol){
    const sheet = ensureAttendanceSheet(st);
    const kind = b.dataset.attAddCol === 'text' ? 'text' : 'status';
    const newColId = uid('att_c');
    const now = new Date();
    const defaultLabel = kind === 'status'
      ? `${String(now.getMonth() + 1).padStart(2, '0')}/${String(now.getDate()).padStart(2, '0')}`
      : `自定义列 ${sheet.columns.filter(c => c.kind === 'text').length + 1}`;
    sheet.columns.push({ id: newColId, label: defaultLabel, kind });
    sheet.rows.forEach(r => { if (!r.cells) r.cells = {}; r.cells[newColId] = ''; });
    sheet.editingHeaderId = newColId;
    sheet.editingCellKey = null;
    sheet.editingTitle = false;
    save();
    drawKeep();
    requestAnimationFrame(() => {
      const inp = rootEl.querySelector<HTMLInputElement>(`[data-att-header-input="${CSS.escape(newColId)}"]`);
      inp?.focus();
      inp?.select();
    });
    return;
  }
  if(b.dataset.attDelCol){
    const sheet = ensureAttendanceSheet(st);
    if (sheet.columns.length <= 1) { toast('至少保留一列'); return; }
    const colId = b.dataset.attDelCol;
    sheet.columns = sheet.columns.filter(c => c.id !== colId);
    sheet.rows.forEach(r => { if (r.cells) delete r.cells[colId]; });
    if (sheet.colWidths) delete sheet.colWidths[colId];
    if (sheet.colAligns) delete sheet.colAligns[colId];
    if (sheet.headerStyles) delete sheet.headerStyles[colId];
    if (sheet.cellStyles) {
      const suffix = `::${colId}`;
      for (const k of Object.keys(sheet.cellStyles)) { if (k.endsWith(suffix)) delete sheet.cellStyles[k]; }
    }
    save();
    drawKeep();
    toast('已删除该列');
    return;
  }
  if(b.hasAttribute('data-att-clear-search')){
    const sheet = ensureAttendanceSheet(st);
    sheet.searchQuery = '';
    drawKeep();
    return;
  }
  if(b.hasAttribute('data-att-download-template')){
    const sheet = ensureAttendanceSheet(st);
    const tplCsv = buildAttendanceTemplateCsv(sheet);
    try {
      const blob = new Blob([tplCsv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${(sheet.title || '出勤统计表').replace(/[\\/:*?"<>|]/g, '_')}_导入模板.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast('已下载导入模板（用 Excel 改表头/填数据后可直接导入）📥');
    } catch (_) {
      toast('模板下载失败，请重试');
    }
    return;
  }
  if(b.hasAttribute('data-att-import-file')){
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.xlsx,.csv,.tsv,.txt,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv';
    setCssTextSafe(input, 'position:fixed;left:-9999px;top:0;opacity:0;');
    document.body.appendChild(input);
    const cleanupInput = () => { try { input.remove(); } catch (_) {} };
    input.addEventListener('change', async () => {
      const file = input.files?.[0];
      cleanupInput();
      if (!file) return;
      try {
        const buf = await file.arrayBuffer();
        const imported = await parseAttendanceImportFile(file.name, buf, uid);
        const sheet = ensureAttendanceSheet(st);
        sheet.columns = imported.columns;
        sheet.rows = imported.rows;
        sheet.colWidths = {};
        sheet.rowHeights = {};
        sheet.colAligns = imported.colAligns || {};
        sheet.headerStyles = imported.headerStyles || {};
        sheet.cellStyles = imported.cellStyles || {};
        sheet.editingHeaderId = null;
        sheet.editingCellKey = null;
        sheet.editingTitle = false;
        sheet.searchQuery = '';
        save();
        drawKeep();
        const styleHint = imported.styledCellCount > 0 ? ` · 已保留 ${imported.styledCellCount} 处表格样式` : '';
        const extraHint = imported.skippedSystemCols.length > 0 ? `（已自动跳过 ${imported.skippedSystemCols.join('/')}）` : '';
        toast(`已导入 ${imported.rows.length} 人 · ${imported.columns.length} 列（${imported.textColCount} 文本列 / ${imported.statusColCount} 考勤列${styleHint}）📊${extraHint}`);
      } catch (err: any) {
        toast(`导入失败：${err?.message || '请确认文件为 .xlsx 或 .csv 格式'}`);
      }
    }, { once: true });
    input.addEventListener('cancel', cleanupInput, { once: true });
    input.click();
    return;
  }
  if(b.hasAttribute('data-att-export-csv')){
    const sheet = ensureAttendanceSheet(st);
    const csv = buildAttendanceCsv(sheet);
    try {
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${(sheet.title || '出勤统计表').replace(/[\\/:*?"<>|]/g, '_')}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast('已导出 CSV 表格（可用 Excel 直接打开）📊');
    } catch (_) {
      toast('导出失败，请重试');
    }
    return;
  }
  if(b.dataset.panel){
    if (!isProUnlocked() && (b.dataset.panel === 'quadrant' || b.dataset.panel === 'finance' || b.dataset.panel === 'attendance')) {
      const featureMap: Record<string, string> = { quadrant: '四象限法', finance: '财务管理', attendance: '出勤统计' };
      openProUpgradeModal(featureMap[b.dataset.panel] || b.dataset.panel);
      return;
    }
    openPanel(b.dataset.panel);return
  }
  if(b.hasAttribute('data-new-note')){newNote();return}
  if(b.dataset.openCaptureRecord){
    const note=(st.notes||[]).find((item:any)=>item.id===b.dataset.openCaptureRecord);
    if(!note)return;
    captureCardClicks={id:'',count:0,at:0};
    st.selectedNote=note.id;
    st.captureFilter='all';
    st.captureSearchQuery='';
    navigate('capture');
    requestAnimationFrame(()=>{
      const card=Array.from(rootEl.querySelectorAll<HTMLElement>('.capture-compact-card[data-capture-id]')).find(el=>el.dataset.captureId===note.id);
      card?.scrollIntoView({block:'nearest'});
    });
    return;
  }
  if(b.dataset.openNote){navigate('notes',b.dataset.openNote);return}

  if(b.hasAttribute('data-cycle-sky')){
      const periods = ['auto', 'morning', 'noon', 'afternoon', 'dusk', 'night'];
      const cur = st.skyPeriodOverride || 'auto';
      const next = periods[(periods.indexOf(cur) + 1) % periods.length];
      st.skyPeriodOverride = next;
      save();
      drawKeep();
      const labelMap: any = { auto: '实时自动跟随', morning: '上午 · 晨曦初照', noon: '中午 · 烈日长空', afternoon: '下午 · 晴空微醺', dusk: '傍晚 · 晚霞漫天', night: '晚上 · 幽夜星河' };
      toast(`天幕已切换：${labelMap[next]}`);
      return;
    }
    if(b.dataset.setSkyHeight){
      const h = parseInt(b.dataset.setSkyHeight, 10);
      if([140, 170, 210, 250].includes(h)){
        st.skyBannerHeight = h;
        rootEl.style.setProperty('--pixel-sky-height', `${h}px`);
        const skyStage = rootEl.querySelector<HTMLElement>('.pixel-sky-stage');
        if (skyStage) {
          skyStage.style.setProperty('--pixel-sky-height', `${h}px`);
          skyStage.style.height = `${h}px`;
        }
        const flowWrap = rootEl.querySelector<HTMLElement>('.pixel-flow-wrap');
        if (flowWrap) {
          flowWrap.style.setProperty('--pixel-sky-height', `${h}px`);
        }
        save();
        drawKeep();
        const heightNames: Record<number, string> = { 140: '紧凑 (140px)', 170: '标准 (170px)', 210: '舒朗 (210px)', 250: '全景 (250px)' };
        toast(`天幕视窗高度已设为 ${heightNames[h] || h + 'px'}`);
      }
      return;
    }
    if(b.hasAttribute('data-reset-dragon-pos')||b.closest('[data-reset-dragon-pos]')){
      st.dragonPos = {...DEFAULT_DRAGON_POS};
      persistDragonPos(st.dragonPos);
      save();
      drawKeep();
      toast('龙珠停靠位置已复位至顶部');
      return;
    }
    if(b.dataset.unhideTask){
      const tid = b.dataset.unhideTask;
      const targetTask = (st.tasks || []).find((x: any) => String(x?.id) === String(tid));
      if (targetTask) {
        targetTask.hidden = false;
        targetTask.updatedAt = Date.now();
        save();
        drawKeep();
        toast('已取消隐藏');
      }
      return;
    }
    if(b.hasAttribute('data-daily-quote-next')){
      const poolOpts = {
        source: dailyQuoteSource,
        bookQuotes: homeStudySnapshot.bookQuotes,
        excerptQuotes: homeStudySnapshot.excerptQuotes,
      };
      const cur = getDailyQuote(day(0), dailyQuoteOffset, poolOpts);
      const poolLen = buildDailyQuotePool(poolOpts).length;
      if (poolLen > 1) {
        let pickedOffset = dailyQuoteOffset + 1;
        for (let attempt = 0; attempt < 16; attempt++) {
          const step = 1 + Math.floor(Math.random() * (poolLen - 1));
          const candidateOffset = dailyQuoteOffset + step;
          const next = getDailyQuote(day(0), candidateOffset, poolOpts);
          pickedOffset = candidateOffset;
          const diffText = next.text !== cur.text;
          const diffBookOrSource =
            (dailyQuoteSource === 'all' && next.actualSource !== cur.actualSource)
            || (!cur.bookId || !next.bookId || next.bookId !== cur.bookId);
          if (diffText && diffBookOrSource) break;
        }
        dailyQuoteOffset = pickedOffset;
      } else {
        dailyQuoteOffset += 1;
      }
      patchDailyQuoteCardInPlace();
      return;
    }
    if(b.hasAttribute('data-daily-quote-copy')){
      const q = getDailyQuote(day(0), dailyQuoteOffset, {
        source: dailyQuoteSource,
        bookQuotes: homeStudySnapshot.bookQuotes,
        excerptQuotes: homeStudySnapshot.excerptQuotes,
      });
      const copyText = `${q.text}\n—— ${q.author}`;
      const onCopied = () => toast('已复制金句与出处 📋');
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(copyText).then(onCopied).catch(() => {
          try {
            const ta = document.createElement('textarea');
            ta.value = copyText;
            setCssTextSafe(ta, 'position:fixed;opacity:0;pointer-events:none;');
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            ta.remove();
            onCopied();
          } catch (_) {
            toast('复制失败，请手动选中复制');
          }
        });
      } else {
        try {
          const ta = document.createElement('textarea');
          ta.value = copyText;
          setCssTextSafe(ta, 'position:fixed;opacity:0;pointer-events:none;');
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          ta.remove();
          onCopied();
        } catch (_) {
          toast('复制失败，请手动选中复制');
        }
      }
      return;
    }
    if(b.hasAttribute('data-daily-quote-source-cycle')){
      const order: DailyQuoteSource[] = ['all'];
      if (homeStudySnapshot.bookQuotes.length > 0) order.push('book');
      if (homeStudySnapshot.excerptQuotes.length > 0) order.push('excerpt');
      order.push('classic');
      const curIdx = order.indexOf(dailyQuoteSource);
      dailyQuoteSource = order[(curIdx + 1) % order.length];
      dailyQuoteOffset = 0;
      try { localStorage.setItem('sb-daily-quote-source-v2', dailyQuoteSource); } catch (_) {}
      patchDailyQuoteCardInPlace();
      const modeName = dailyQuoteSource === 'all'
        ? '三源混合随机（金句 / 摘录 / 名言）'
        : dailyQuoteSource === 'book'
          ? '仅看书房金句'
          : dailyQuoteSource === 'excerpt'
            ? '仅看我的摘录'
            : '仅看经典名言';
      toast(`每日一句已切换：${modeName}`);
      return;
    }
    if(b.dataset.mobileEditField && b.dataset.mobileEditVal){
      const editForm = b.closest<HTMLFormElement>('form[data-form="finance-edit"]');
      if (editForm) {
        const field = b.dataset.mobileEditField;
        const val = b.dataset.mobileEditVal;
        const hidden = editForm.querySelector<HTMLInputElement>(`input[name="${field}"]`);
        if (hidden) hidden.value = val;
        editForm.querySelectorAll<HTMLElement>(`[data-mobile-edit-field="${field}"]`).forEach((btn) => {
          const on = btn === b;
          btn.classList.toggle('is-active', on);
          btn.classList.toggle('active', on);
          btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
      }
      return;
    }
    if(b.dataset.studyTab){
      const nextTab = b.dataset.studyTab as HomeStudyTab;
      if (nextTab === 'shelf' || nextTab === 'recent' || nextTab === 'notes') {
        homeStudyTab = nextTab;
        // 仅局部更新标签激活态与列表区，不重绘上方书籍封面 DOM，彻底消除手机端切页封面闪烁
        const studyCard = rootEl.querySelector<HTMLElement>('.home-study-card');
        const studyBody = studyCard?.querySelector<HTMLElement>('.home-study-body');
        if (studyCard && studyBody) {
          studyCard.querySelectorAll<HTMLElement>('.home-study-tabs-bar [data-study-tab]').forEach((tabBtn) => {
            const on = tabBtn.dataset.studyTab === homeStudyTab;
            tabBtn.classList.toggle('active', on);
            tabBtn.classList.toggle('is-active', on);
            tabBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
          });
          setSafeHtml(studyBody, renderHomeStudyTabBody(homeStudySnapshot, homeStudyTab));
          studyBody.scrollTop = 0;
        } else {
          patchHomeStudyCardInPlace();
        }
      }
      return;
    }
    if(b.dataset.studyOpenBook){
      const bookId = b.dataset.studyOpenBook;
      const chIdx = Number(b.dataset.studyChapter);
      const preferTab = b.dataset.studyTabTarget === 'chapters' ? 'chapters' : (b.dataset.studyTabTarget === 'overview' ? 'overview' : 'read');
      const jumpQuote = b.dataset.studyQuote || undefined;
      st.zhikuMode = 'shelf';
      // 先切换到智慧书房页确保宿主容器已挂载到可见 DOM，再定位书籍与原文高亮，避免离屏 scrollIntoView 失效
      navigate('zhiku');
      if (openZhikuBook) {
        openZhikuBook(bookId, Number.isFinite(chIdx) && chIdx >= 0 ? chIdx : 0, preferTab, jumpQuote);
      }
      return;
    }
    if(b.hasAttribute('data-study-dissect')){
      dissectBook();
      return;
    }
    if(b.hasAttribute('data-daily-quote-save')){
      const q = getDailyQuote(day(0), dailyQuoteOffset, {
        source: dailyQuoteSource,
        bookQuotes: homeStudySnapshot.bookQuotes,
        excerptQuotes: homeStudySnapshot.excerptQuotes,
      });
      const bodyText = `${q.text}\n—— ${q.author}`;
      st.notes = Array.isArray(st.notes) ? st.notes : [];
      const dup = st.notes.some((n: any) => String(n?.body || '').trim() === bodyText);
      if (dup) {
        toast('这句话已经在随手记录里啦');
        return;
      }
      st.notes.unshift({
        id: uid('n'),
        title: inferCaptureTitle(q.text),
        titleAuto: true,
        tag: '灵感',
        category: '灵感',
        body: bodyText,
        updated: Date.now(),
      });
      save();
      drawKeep();
      toast('已收藏到随手记录 ✨');
      return;
    }
    if(b.dataset.toggleSubModule){
      const key = b.dataset.toggleSubModule;
      st.hiddenSubModules = st.hiddenSubModules || {};
      const nextHidden = !st.hiddenSubModules[key];
      const isWb = key.startsWith('wb:');
      const groupKeys = isWb
        ? ['wb:home', 'wb:plans', 'wb:quadrant', 'wb:capture', ...(ATTENDANCE_ENABLED && !document.body.classList.contains('sb-phone-mode') ? ['wb:attendance'] : []), ...(ATTENDANCE_ENABLED ? ['wb:finance'] : []), 'wb:trash']
        : ['lib:home', 'lib:shelf', ...(NOTES_LIBRARY_ENABLED ? ['lib:notes'] : []), 'lib:roundtable'];
      const remainingVisible = groupKeys.filter(k => k === key ? !nextHidden : !st.hiddenSubModules[k]);
      if (nextHidden && remainingVisible.length === 0) {
        toast('该大模块至少需保留一个子入口，如需全部隐藏请关闭上方主开关');
        return;
      }
      if (nextHidden) st.hiddenSubModules[key] = true;
      else delete st.hiddenSubModules[key];
      if (!isWb && nextHidden && `lib:${st.zhikuMode || 'home'}` === key && remainingVisible.length > 0) {
        st.zhikuMode = remainingVisible[0].slice(4);
      }
      save();
      drawKeep();
      return;
    }
    if(b.dataset.toggleCoreModule){
      const mod = b.dataset.toggleCoreModule as 'workbench' | 'library';
      st.hiddenModules = st.hiddenModules || { workbench: false, library: false };
      const nextHidden = !st.hiddenModules[mod];
      const otherMod = mod === 'workbench' ? 'library' : 'workbench';
      if (nextHidden && st.hiddenModules[otherMod]) {
        toast('心流工作台与智慧书房至少需保留一个模块');
        return;
      }
      st.hiddenModules[mod] = nextHidden;
      save();
      drawKeep();
      toast(nextHidden ? `已隐藏${mod === 'workbench' ? '心流工作台' : '智慧书房'}` : `已开启${mod === 'workbench' ? '心流工作台' : '智慧书房'} ✨`);
      return;
    }
    if(b.dataset.zhikuAiBackend && hostPlugin?.settings){
      const nextB = b.dataset.zhikuAiBackend as BackendKind;
      if (BACKEND_PRESETS[nextB]) {
        const zs = hostPlugin.settings;
        zs.backendApiKeys = zs.backendApiKeys || {};
        if (zs.backend && zs.apiKey) zs.backendApiKeys[zs.backend as BackendKind] = zs.apiKey;
        zs.backend = nextB;
        zs.baseUrl = BACKEND_PRESETS[nextB].baseUrl;
        zs.model = BACKEND_PRESETS[nextB].model;
        zs.apiKey = zs.backendApiKeys[nextB] || '';
        void hostPlugin.saveSettings?.();
        drawKeep();
      }
      return;
    }
    if(b.hasAttribute('data-toggle-ai-key-vis')){
      const wrap = b.parentElement;
      const inp = wrap?.querySelector('input[name="apiKey"]') as HTMLInputElement | null;
      if (inp) {
        const show = inp.type === 'password';
        inp.type = show ? 'text' : 'password';
        b.setAttribute('title', show ? '隐藏 API Key' : '显示 API Key');
        setSafeHtml(b, show
          ? '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="pointer-events:none;"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/></svg>'
          : '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="pointer-events:none;"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>');
      }
      return;
    }
    if(b.hasAttribute('data-pref-zhiku-ai-test') && hostPlugin?.settings){
      const form = rootEl.querySelector<HTMLFormElement>('form[data-form="pref-zhiku-ai"]');
      const statusEl = rootEl.querySelector<HTMLElement>('#prefZhikuAiStatus');
      const zs = hostPlugin.settings;
      if (form) {
        const fd = new FormData(form);
        zs.apiKey = String(fd.get('apiKey') || '').trim();
        zs.model = String(fd.get('model') || '').trim() || BACKEND_PRESETS[zs.backend as BackendKind]?.model || '';
        zs.baseUrl = String(fd.get('baseUrl') || '').trim() || BACKEND_PRESETS[zs.backend as BackendKind]?.baseUrl || '';
        zs.markdownExportDir = String(fd.get('markdownExportDir') || '').trim();
        zs.vaultNoteScopeDirs = String(fd.get('vaultNoteScopeDirs') || '').trim();
        zs.backendApiKeys = zs.backendApiKeys || {};
        zs.backendApiKeys[zs.backend as BackendKind] = zs.apiKey;
        void hostPlugin.saveSettings?.();
      }
      if (statusEl) { statusEl.textContent = '正在测试连接…'; statusEl.className = 'pref-ai-test-status'; }
      (async () => {
        try {
          if (!zs.baseUrl || !zs.model) throw new Error('请先填写接口地址和模型名称');
          if (needsApiKey(zs) && !zs.apiKey) throw new Error('请先填写当前模型服务商的 API Key');
          const reply = await chatCompletion(zs, [{ role: 'user', content: '请只回复 ok' }], { maxTokens: 1024, connectionTest: true });
          if (!String(reply || '').trim()) throw new Error('模型返回为空，请检查模型名称与接口地址');
          if (statusEl) { statusEl.textContent = '✓ 连接成功，模型已响应'; statusEl.className = 'pref-ai-test-status is-ok'; }
          toast('智库 AI 连接成功 ✨');
        } catch (err: any) {
          const rawMsg = String(err?.message || err || '连接失败');
          const safeMsg = zs.apiKey ? rawMsg.split(zs.apiKey).join('••••') : rawMsg;
          const msg = safeMsg.slice(0, 140);
          if (statusEl) { statusEl.textContent = `✕ 连接失败：${msg}`; statusEl.className = 'pref-ai-test-status is-err'; }
          toast(`连接失败：${msg}`);
        }
      })();
      return;
    }
    if(b.hasAttribute('data-pref-export-backup')){
      try {
        const payload = JSON.stringify(st, null, 2);
        const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `sunmoonglow-backup-${day(0)}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        toast(`已导出完整备份 sunmoonglow-backup-${day(0)}.json ✨`);
      } catch (err: any) {
        toast(`导出失败：${err?.message || '未知错误'}`);
      }
      return;
    }
    if(b.hasAttribute('data-pref-open-obsidian-license')){
      try {
        (app as any)?.setting?.open?.();
        (app as any)?.setting?.openTabById?.('riyue-tonghui-pro');
      } catch (_) {
        toast('请在 Obsidian 左下角设置 → 第三方插件 → SunMoonGlow Pro 查看授权');
      }
      return;
    }
    if(b.hasAttribute('data-cloud-sync-toggle')){
      (async () => {
        if (!hostPlugin?.workbenchSettings || !hostPlugin?.cloudSync) {
          toast('云同步模块尚未初始化，请按 Cmd+R 重载 Obsidian');
          return;
        }
        const next = !Boolean(hostPlugin.workbenchSettings.cloudSyncEnabled);
        if (next) {
          const lic = hostPlugin.licenseManager?.getLicenseData?.();
          if (!lic?.licenseCode) {
            toast('⚠️ 请先在「查看商业授权」中输入授权码激活后再开启云同步');
            return;
          }
        }
        hostPlugin.workbenchSettings.cloudSyncEnabled = next;
        await hostPlugin.saveWorkbenchSettings();
        hostPlugin.cloudSync.restartPollTimer();
        drawKeep();
        if (next) {
          toast('☁️ 已开启云同步，正在执行首次同步...');
          await hostPlugin.cloudSync.syncNow({ silent: false });
          drawKeep();
        } else {
          toast('已关闭云同步（本地数据不受影响）');
        }
      })();
      return;
    }
    if(b.hasAttribute('data-cloud-sync-apikey-toggle')){
      (async () => {
        if (!hostPlugin?.workbenchSettings) return;
        const next = !Boolean(hostPlugin.workbenchSettings.cloudSyncIncludeApiKey);
        if (next) {
          const ok = await retroConfirm({
            title: '开启同步 AI API Key 安全确认',
            badge: '安全提醒',
            items: [
              '开启后，您配置的 DeepSeek / Kimi / 豆包等 API Key 会加密同步到同一授权码下的其他设备，方便手机/平板免重填。',
              '切记请勿将授权码交给不熟悉的人或与他人共享，以免他人消耗您的 AI 账户余额。',
              '可随时关闭此开关，关闭后 API Key 仅保存在本机。'
            ],
            question: '确认仅在本人私人设备使用，并开启同步 AI API Key？',
            confirmText: '✦ 确认开启',
            cancelText: '保持关闭',
          });
          if (!ok) return;
        }
        hostPlugin.workbenchSettings.cloudSyncIncludeApiKey = next;
        await hostPlugin.saveWorkbenchSettings();
        drawKeep();
        if (next && hostPlugin.workbenchSettings.cloudSyncEnabled) {
          toast('已开启同步 AI API Key，正在同步...');
          await hostPlugin.cloudSync?.syncNow({ silent: false, pushLocal: true });
          drawKeep();
        } else {
          toast(next ? '已开启同步 AI API Key' : '已关闭同步 AI API Key（API Key 仅保留在本机）');
        }
      })();
      return;
    }
    if(b.hasAttribute('data-cloud-sync-now')){
      (async () => {
        if (!hostPlugin?.cloudSync) return;
        toast('☁️ 正在同步云端数据...');
        await hostPlugin.cloudSync.syncNow({ silent: false, pushLocal: true, syncAssets: true });
        drawKeep();
      })();
      return;
    }
    if(b.hasAttribute('data-cloud-sync-history')){
      (async () => {
        const box = rootEl.querySelector('#riyueCloudHistoryBox') as HTMLElement | null;
        if (!box || !hostPlugin?.cloudSync) return;
        if (box.style.display === 'block' && box.dataset.loaded === '1') {
          applyCssProps(box, { "display": 'none' });
          return;
        }
        applyCssProps(box, { "display": 'block' });
        box.dataset.loaded = '0';
        box.textContent = '正在加载云端历史快照...';
        try {
          const items = await hostPlugin.cloudSync.listHistory();
          box.textContent = '';
          box.dataset.loaded = '1';
          if (!items.length) {
            box.textContent = '云端暂无历史快照，请先开启云同步并点击「立即同步」。';
            return;
          }
          const head = document.createElement('div');
          applyCssProps(head, { "font-weight": '600' });
          applyCssProps(head, { "margin-bottom": '6px' });
          head.textContent = `云端可恢复快照（共 ${items.length} 个版本）：`;
          box.appendChild(head);
          for (const item of items) {
            const row = document.createElement('div');
            applyCssProps(row, { "display": 'flex' });
            applyCssProps(row, { "align-items": 'center' });
            applyCssProps(row, { "justify-content": 'space-between' });
            applyCssProps(row, { "gap": '8px' });
            applyCssProps(row, { "padding": '5px 0' });
            applyCssProps(row, { "border-top": '1px dashed #e2dbd0' });
            const sizeKb = Math.max(1, Math.round((item.sizeBytes || 0) / 1024));
            const d = item.updatedAt ? new Date(item.updatedAt) : null;
            const pad = (n: number) => String(n).padStart(2, '0');
            const tStr = d ? `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}` : '未知时间';
            const info = document.createElement('span');
            info.textContent = `v${item.rev}${item.isCurrent ? '（最新）' : ''} · ${tStr} · ${sizeKb}KB`;
            row.appendChild(info);
            const rBtn = document.createElement('button');
            rBtn.type = 'button';
            rBtn.className = 'gradient-glow-btn';
            rBtn.setAttribute('data-variant', 'secondary');
            rBtn.setAttribute('data-size', 'sm');
            rBtn.setAttribute('data-particle', 'off');
            rBtn.textContent = '恢复此版本';
            rBtn.addEventListener('click', async (ev) => {
              ev.stopPropagation();
              const ok = await retroConfirm({
                title: `确认恢复至云端快照 v${item.rev}`,
                badge: '快照回滚',
                items: [`目标版本：v${item.rev}`, `备份时间：${tStr}`, `数据大小：${sizeKb} KB`],
                question: '恢复后将用该云端快照覆盖当前本地工作台与书房数据，是否继续？',
                confirmText: '✦ 确认恢复',
                cancelText: '取消',
              });
              if (!ok) return;
              try {
                await hostPlugin.cloudSync.restoreFromHistory(item.rev);
                drawKeep();
              } catch (err: any) {
                toast(`❌ 恢复失败：${err?.message || err}`);
              }
            });
            row.appendChild(rBtn);
            box.appendChild(row);
          }
        } catch (err: any) {
          box.textContent = `加载失败：${err?.message || err}`;
        }
      })();
      return;
    }
    if(b.dataset.financeMonthStep){
      const curM = /^\d{4}-\d{2}$/.test(String(st.financeMonth || '')) ? String(st.financeMonth) : day(0).slice(0, 7);
      st.financeMonth = shiftMonth(curM, Number(b.dataset.financeMonthStep) || 0);
      st.editingFinanceId = null;
      saveDebounced(200); if (!refreshFinanceUi()) drawKeep(); return;
    }
    if(b.hasAttribute('data-finance-month-today')){
      st.financeMonth = day(0).slice(0, 7);
      st.editingFinanceId = null;
      saveDebounced(200); if (!refreshFinanceUi()) drawKeep(); return;
    }
    if(b.dataset.financeDraftType){
      const nextType: FinanceType = (['expense','income','transfer'].includes(b.dataset.financeDraftType) ? b.dataset.financeDraftType : 'expense') as FinanceType;
      st.financeDraftType = nextType;
      if (nextType !== 'transfer') {
        const cats = nextType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
        if (!(cats as readonly string[]).includes(st.financeDraftCategory)) {
          st.financeDraftCategory = cats[0];
        }
      }
      if (!refreshFinanceUi()) drawKeep(); return;
    }
    if(b.dataset.financeDraftCat){
      st.financeDraftCategory = b.dataset.financeDraftCat;
      if (!refreshFinanceUi()) drawKeep(); return;
    }
    if(b.dataset.financeDraftAcc){
      st.financeDraftAccount = b.dataset.financeDraftAcc;
      if (st.financeDraftToAccount === st.financeDraftAccount) {
        st.financeDraftToAccount = FINANCE_ACCOUNTS.find((a) => a !== st.financeDraftAccount) || FINANCE_ACCOUNTS[1];
      }
      if (!refreshFinanceUi()) drawKeep(); return;
    }
    if(b.dataset.financeDraftToAcc){
      st.financeDraftToAccount = b.dataset.financeDraftToAcc;
      if (!refreshFinanceUi()) drawKeep(); return;
    }
    if(b.hasAttribute('data-finance-budget-edit')){
      st.financeEditingBudget = true;
      st.financeEditingAccount = null;
      if (refreshFinanceUi()) {
        const inp = rootEl.querySelector<HTMLInputElement>('form[data-form="finance-budget-set"] input[name="budget"]');
        if (inp) { inp.focus(); inp.select(); }
        return;
      }
      drawKeep(); return;
    }
    if(b.hasAttribute('data-finance-budget-cancel')){
      st.financeEditingBudget = false;
      if (!refreshFinanceUi()) drawKeep(); return;
    }
    if(b.dataset.financeAccEdit){
      st.financeEditingAccount = b.dataset.financeAccEdit;
      st.financeEditingBudget = false;
      if (refreshFinanceUi()) {
        const inp = rootEl.querySelector<HTMLInputElement>('form[data-form="finance-acc-init"] input[name="initBalance"]');
        if (inp) { inp.focus(); inp.select(); }
        return;
      }
      drawKeep(); return;
    }
    if(b.hasAttribute('data-finance-acc-cancel')){
      st.financeEditingAccount = null;
      if (!refreshFinanceUi()) drawKeep(); return;
    }
    if(b.dataset.financeFilter){
      st.financeFilter = (['all','expense','income','transfer'].includes(b.dataset.financeFilter) ? b.dataset.financeFilter : 'all') as any;
      if (!refreshFinanceUi()) drawKeep(); return;
    }
    if(b.dataset.financeDel){
      const fid = b.dataset.financeDel;
      showTrashFirstNotice(() => {
        moveToTrash('financeRecord', fid, '财务记录');
        if (st.editingFinanceId === fid) st.editingFinanceId = null;
        save(); if (!refreshFinanceUi()) drawKeep(); toast('已移入回收站');
      });
      return;
    }
    if(b.dataset.financeEdit){
      st.editingFinanceId = b.dataset.financeEdit;
      if (!refreshFinanceUi()) drawKeep(); return;
    }
    if(b.hasAttribute('data-finance-cancel-edit')){
      st.editingFinanceId = null;
      if (!refreshFinanceUi()) drawKeep(); return;
    }
    if(b.hasAttribute('data-finance-export-csv')){
      const curM = /^\d{4}-\d{2}$/.test(String(st.financeMonth || '')) ? String(st.financeMonth) : day(0).slice(0, 7);
      const list = (st.financeRecords || []).filter((r: any) => r && String(r.date || '').slice(0, 7) === curM);
      if (!list.length) { toast(`${curM} 暂无可导出的账单记录`); return; }
      const csv = buildFinanceCsv(list);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `财务账单-${curM}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast(`已导出 ${curM} 财务账单 (${list.length} 笔) ✨`);
      return;
    }
    if(b.dataset.planTab){
      st.plansTab=b.dataset.planTab;
      if(b.dataset.weekView){
        st.weekViewMode=b.dataset.weekView as any;
      }
      if(b.dataset.weekFocusDay){st.weekFocusDate=b.dataset.weekFocusDay;}
      if(b.dataset.selectMonthGoal){st.selectedMonthGoalId=b.dataset.selectMonthGoal;}
      save();drawKeep();return;
    }
    if(b.dataset.quadrantFilter){
      st.quadrantFilter=b.dataset.quadrantFilter as any;
      save();drawKeep();return;
    }
    if(b.dataset.quadrantOpenAdd){
      const qk=b.dataset.quadrantOpenAdd;
      if(isValidQuadrantKey(qk)){
        st.quadrantInlineAdd = st.quadrantInlineAdd === qk ? null : qk;
        st.editingQuadrantId = null;
        drawKeep();
        if(st.quadrantInlineAdd){
          rootEl.querySelector<HTMLInputElement>(`form[data-form="quadrant-inline-add"][data-quadrant-target="${qk}"] input[name="title"]`)?.focus();
        }
      }
      return;
    }
    if(b.hasAttribute('data-quadrant-close-add')){
      st.quadrantInlineAdd=null;
      drawKeep();return;
    }
    if(b.hasAttribute('data-quadrant-import-open')){
      const todayStr = day(0);
      const weekEnd = addDays(getWeekStart(todayStr), 6);
      const existingLinked = new Set<string>(
        (st.quadrantItems || []).map((q: any) => String(q?.linkedTaskId || '')).filter(Boolean)
      );
      const candidates: QuadrantImportCandidate[] = (st.tasks || [])
        .filter((t: any) => t && !t.done && !existingLinked.has(String(t.id)))
        .map((t: any) => {
          const due = String(t.due || '').slice(0, 10);
          let periodLabel = '其他';
          let periodTone: 'danger' | 'warm' | 'gold' | 'info' = 'info';
          if (due) {
            if (due <= todayStr) { periodLabel = due < todayStr ? '逾期' : '今日'; periodTone = 'danger'; }
            else if (due <= weekEnd) { periodLabel = '本周'; periodTone = 'warm'; }
            else if (due.slice(0, 7) === todayStr.slice(0, 7)) { periodLabel = '本月'; periodTone = 'gold'; }
          }
          return {
            id: String(t.id),
            title: String(t.title || ''),
            dueLabel: due ? fmt(due) : '待定',
            periodLabel,
            periodTone,
          };
        });
      openQuadrantImportModal({
        candidates,
        skin: rootEl?.dataset.skin || st.skin || 'pixel',
        setupModalShell,
        onConfirm: (selectedIds, targetQ) => {
          st.quadrantItems = Array.isArray(st.quadrantItems) ? st.quadrantItems : [];
          const nowTs = Date.now();
          let added = 0;
          for (const tid of selectedIds) {
            const task = (st.tasks || []).find((x: any) => String(x?.id) === tid);
            if (!task) continue;
            st.quadrantItems.unshift({
              id: uid('qd'),
              title: String(task.title || ''),
              quadrant: targetQ,
              done: !!task.done,
              linkedTaskId: String(task.id),
              createdAt: nowTs,
              updatedAt: nowTs,
            });
            added++;
          }
          if (added > 0) {
            save();
            drawKeep();
            const meta = getQuadrantMeta(targetQ);
            toast(`已引入 ${added} 条待办至「${meta.code} · ${meta.title}」✨`);
          }
        },
      });
      return;
    }
    if(b.dataset.quadrantToTask){
      const qid = b.dataset.quadrantToTask;
      const item = (st.quadrantItems || []).find((x: any) => String(x?.id) === String(qid));
      if (item) {
        const alreadyLive = item.linkedTaskId && (st.tasks || []).some((t: any) => String(t?.id) === String(item.linkedTaskId));
        if (alreadyLive) {
          toast('该事项已关联首页待办');
          return;
        }
        st.tasks = Array.isArray(st.tasks) ? st.tasks : [];
        const newTask = {
          id: uid('t'),
          title: String(item.title || '').trim() || '未命名事项',
          done: !!item.done,
          due: day(0),
          projectId: '',
        };
        st.tasks.unshift(newTask);
        syncTaskToWeekPlan(newTask);
        item.linkedTaskId = newTask.id;
        item.updatedAt = Date.now();
        save();
        drawKeep();
        toast('已转入首页待办与周日程（完成状态双向同步）✨');
      }
      return;
    }
    if(b.dataset.quadrantCopy){
      const srcId=b.dataset.quadrantCopy;
      const list=Array.isArray(st.quadrantItems)?st.quadrantItems:[];
      const idx=list.findIndex((x:any)=>String(x?.id)===String(srcId));
      if(idx!==-1){
        const src=list[idx];
        const nowTs=Date.now();
        const dup={
          ...src,
          id:uid('qd'),
          linkedTaskId:undefined,
          title:nextCopyTitle(src.title,list.map((x:any)=>x.title)),
          done:false,
          createdAt:nowTs,
          updatedAt:nowTs,
        };
        list.splice(idx+1,0,dup);
        st.quadrantItems=list;
        save();drawKeep();toast('已复制该事项 ✨');
      }
      return;
    }
    if(b.dataset.quadrantEdit){
      st.editingQuadrantId=b.dataset.quadrantEdit;
      st.quadrantInlineAdd=null;
      drawKeep();
      rootEl.querySelector<HTMLInputElement>(`form[data-form="quadrant-edit"][data-quadrant-id="${b.dataset.quadrantEdit}"] input[name="title"]`)?.focus();
      return;
    }
    if(b.hasAttribute('data-quadrant-cancel-edit')){
      st.editingQuadrantId=null;
      drawKeep();return;
    }
    if(b.dataset.quadrantDel){
      const delId=b.dataset.quadrantDel;
      showTrashFirstNotice(()=>{
        moveToTrash('quadrantItem',delId,'四象限事项');
        if(st.editingQuadrantId===delId)st.editingQuadrantId=null;
        save();drawKeep();toast('已移入回收站');
      });
      return;
    }
    if(b.dataset.chartYearStep){st.chartYear=Number(st.chartYear||new Date().getFullYear())+Number(b.dataset.chartYearStep);st.chartMonth=`${st.chartYear}-${day(0).slice(5,7)}`;save();drawKeep();return}
    if(b.hasAttribute('data-chart-reset')){st.chartYear=new Date().getFullYear();st.chartMonth=day(0).slice(0,7);save();drawKeep();return}
    if(b.dataset.chartMonth){st.chartMonth=b.dataset.chartMonth;save();drawKeep();return}
    if(b.dataset.densityMonth){st.selectedMonth=b.dataset.densityMonth;st.selectedMonthGoalId=null;save();drawKeep();return}
    if(b.dataset.yearFocus){const clickedId=b.dataset.yearFocus;const wasSelected=st.yearFocusId===clickedId||(!st.yearFocusId&&b.classList.contains('is-active'));if(wasSelected){st.yearFocusId='__none__';st.editingYearPlanId=null;}else{st.yearFocusId=clickedId;if(st.editingYearPlanId)st.editingYearPlanId=clickedId;}save();drawKeep();if(st.yearFocusId!=='__none__'&&window.innerWidth<=680)rootEl.querySelector('.annual-map-v4-detail')?.scrollIntoView({block:'start',behavior:'smooth'});return}
    if(b.hasAttribute('data-new-year-plan')||b.closest('[data-new-year-plan]')){st.creatingYearPlan=!st.creatingYearPlan;st.editingYearPlanId=null;st.yearEditorDismissed=false;save();drawKeep();return}
    if(b.hasAttribute('data-open-week-overview')||b.closest('[data-open-week-overview]')){openWeekOverviewModal();return}
    if(b.dataset.weekFocusDay){
      st.weekFocusDate = b.dataset.weekFocusDay;
      if (st.weekViewMode === 'table') st.weekViewMode = 'focus';
      save();
      drawKeep();
      return;
    }
    if(b.dataset.weekView){
      st.plansTab='week';
      st.weekViewMode=b.dataset.weekView as any;
      save();drawKeep();return;
    }
    if(b.dataset.weekAddDay){st.weekFocusDate=b.dataset.weekAddDay;st.weekViewMode='focus';save();drawKeep();rootEl.querySelector<HTMLInputElement>('.week-desk-v4-add input[name="title"]')?.focus();return}
    if(b.dataset.yearStep){st.selectedYear=Number(st.selectedYear||new Date().getFullYear())+Number(b.dataset.yearStep);st.editingYearPlanId=null;save();drawKeep();return}
    if(b.hasAttribute('data-year-current')){st.selectedYear=new Date().getFullYear();st.editingYearPlanId=null;save();drawKeep();return}
    if(b.dataset.yearFilter){st.yearPlanFilter=b.dataset.yearFilter;save();drawKeep();return}
    if(b.dataset.mobileMonthPane){
    if (!document.body.classList.contains('sb-phone-mode')) return;
    mobileMonthPane = b.dataset.mobileMonthPane === 'agenda' ? 'agenda' : 'goal';
    rootEl.querySelectorAll<HTMLElement>('[data-mobile-month-pane].month-stat-capsule').forEach(btn => {
      btn.classList.toggle('is-mobile-active', btn.dataset.mobileMonthPane === mobileMonthPane);
    });
    const field = rootEl.querySelector<HTMLElement>('.month-dual-battlefield');
    if (field) field.dataset.mobileMonthPane = mobileMonthPane;
    return;
  }
  if(b.dataset.monthFilter){st.monthPlanFilter=b.dataset.monthFilter;save();drawKeep();return}
    if(b.dataset.weekFilter){st.weekPlanFilter=b.dataset.weekFilter;save();drawKeep();return}
    if(b.dataset.setWeekFocusCols){st.weekFocusCols=Number(b.dataset.setWeekFocusCols)===2?2:1;save();drawKeep();return}
    if(b.dataset.setWeekTableCols){st.weekTableCols=Number(b.dataset.setWeekTableCols)===2?2:1;save();drawKeep();return}
    if(b.dataset.toggleExpandDay){
      const dayDate=b.dataset.toggleExpandDay;
      st.weekTableExpandedDays=st.weekTableExpandedDays||{};
      const currentlyExpanded=isDayTableExpanded(st, dayDate);
      st.weekTableExpandedDays[dayDate]=!currentlyExpanded;
      save();drawKeep();return;
    }
    if(b.hasAttribute('data-toggle-table-all-expand')){
      st.weekTableAllExpanded=!st.weekTableAllExpanded;
      st.weekTableExpandedDays={};
      save();drawKeep();return;
    }
    if(b.dataset.navMonth){
      const shift=parseInt(b.dataset.navMonth,10);
      if(shift===0)st.selectedMonth=day(0).slice(0,7);
      else st.selectedMonth=shiftMonth(st.selectedMonth||day(0).slice(0,7),shift);
      st.selectedMonthGoalId=null;
      save();drawKeep();return;
    }
    if(b.dataset.toggleMonthGoal){
      const id=b.dataset.toggleMonthGoal;
      const goal=(st.monthPlans||[]).find((g:any)=>g.id===id);
      if(goal){
        const becomeDone=(goal.progress||0)<100;
        goal.progress=becomeDone?100:0;
        goal.status=becomeDone?'已达成':'进行中';
        // 有子日程的目标，进度是按子日程完成率派生的；只改目标会被下一次渲染算回去，
        // 所以这里把子日程一并结清，让"达成"这件事有唯一真源。
        const children=(st.weekPlans||[]).filter((w:any)=>w.parentMonthPlanId===goal.id);
        children.forEach((w:any)=>{ w.done=becomeDone; });
        save();drawKeep();
        toast(becomeDone?(children.length?`月度目标与 ${children.length} 项日程已结清 ✨`:'月度目标标记为已完成 ✨'):'月度目标恢复为推进中');
      }
      return;
    }
    if(b.dataset.tableAddPlan){
      const targetDate=b.dataset.tableAddPlan;
      if (document.body.classList.contains('sb-tablet-mode') || document.body.classList.contains('sb-phone-mode')) {
        openTouchWeekPlanCreateSheet(targetDate);
        return;
      }
      const newId=uid('wp');
      const weekStart=getWeekStart(targetDate);
      st.weekPlans=st.weekPlans||[];
      st.weekPlans.unshift({
        id:newId,
        title:'',
        due:targetDate,
        timeStart:'',
        weekStart,
        weekEnd:addDays(weekStart,6),
        month:targetDate.slice(0,7),
        parentMonthPlanId:st.selectedMonthGoalId||'',
        status:'进行中',
        progress:0,
        done:false
      });
      st.editingWeekPlanId=newId;
      save();drawKeep();
      setTimeout(()=>{
        const el = rootEl.querySelector<HTMLInputElement>(`tr[data-editing-row="${newId}"] input[data-edit-field="title"]`)
          || rootEl.querySelector<HTMLInputElement>(`form[data-form="week-plan-edit"][data-week-id="${newId}"] input[name="title"]`);
        el?.focus();
      },30);
      return;
    }
    if(b.dataset.navWeek){
      const shift=parseInt(b.dataset.navWeek,10);
      if(shift===0)st.weekOffset=0;
      else st.weekOffset=(st.weekOffset||0)+shift;
      st.weekQuickAddDate=null;
      st.weekFocusDate=null;
      save();drawKeep();return;
    }
    if(b.dataset.copyWeekPlan){
      const id=b.dataset.copyWeekPlan;
      const item=(st.weekPlans||[]).find((x:any)=>x.id===id);
      if(item){
        // 复制「每天重复」或跨天日程时，只复制被点的那一天，
        // 否则副本还带着整月区间，一周七天会同时多出来
        const rowDate = (b.closest('tr') as HTMLElement | null)?.dataset.rowDate
          || (b.closest('.dated-plan-row') ? item.due : st.weekFocusDate || item.due);
        const copy:any={...item,id:uid('wp'),title:nextCopyTitle(item.title,(st.weekPlans||[]).map((plan:any)=>plan.title)),done:false,doneDays:{},status:'进行中',progress:0};
        if(item.repeat==='daily' || (item.dueEnd && item.dueEnd!==item.due)){
          copy.due = rowDate;
          copy.month = rowDate.slice(0, 7);
          copy.weekStart = getWeekStart(rowDate);
          copy.weekEnd = addDays(copy.weekStart, 6);
          delete copy.dueEnd;
          delete copy.repeat;
        }
        const insideGroup=!!b.closest('.is-group-child');
        if(insideGroup){
          // 复制的是展开组内的某一天：绑定同一 groupId，作为同组子项紧跟在原条目后面，避免跳到组外顶部
          const itemMonth=item.month||String(item.due||'').slice(0,7);
          const siblings=(st.weekPlans||[]).filter((x:any)=>item.groupId
            ? x.groupId===item.groupId
            : (String(x.parentMonthPlanId||'')===String(item.parentMonthPlanId||'')&&String(x.title||'').trim()===String(item.title||'').trim()&&(x.month||String(x.due||'').slice(0,7))===itemMonth));
          const gid=item.groupId||siblings.find((x:any)=>x.groupId)?.groupId||uid('grp');
          for(const s of siblings)s.groupId=gid;
          copy.groupId=gid;
          expandedMonthScheduleGroups.add(`group::gid::${gid}`);
          const idxSrc=st.weekPlans.findIndex((x:any)=>x.id===item.id);
          st.weekPlans.splice(idxSrc>=0?idxSrc+1:0,0,copy);
        }else{
          st.weekPlans.unshift(copy);
        }
        save();drawKeep();
        toast(`已复制日程【${copy.title}】✨ 可点击编辑按钮进行修改`);
        return;
      }
    }
    if(b.dataset.editWeekPlanGroup){
      const gk=b.dataset.editWeekPlanGroup;
      editingMonthSchedGroupKey=gk;
      st.editingWeekPlanId=null;
      expandedMonthScheduleGroups.add(gk);
      drawKeep();
      return;
    }
    if(b.hasAttribute('data-cancel-edit-week-plan-group')||b.closest('[data-cancel-edit-week-plan-group]')){
      editingMonthSchedGroupKey=null;
      drawKeep();
      return;
    }
    if(b.dataset.deleteWeekPlanGroup){
      const ids=String(b.dataset.deleteWeekPlanGroup||'').split(',').filter(Boolean);
      if(ids.length){
        for(const wid of ids)moveToTrash('weekPlan',wid,'多天日程',false);
        save();drawKeep();
        toast(`已将 ${ids.length} 天日程移入回收站`);
      }
      return;
    }
    if(b.dataset.rangeSubCopy||b.dataset.rangeSubEdit||b.dataset.rangeSubDelete){
      const payload=b.dataset.rangeSubCopy||b.dataset.rangeSubEdit||b.dataset.rangeSubDelete||'';
      const [rangeId, targetDate]=payload.split(':::');
      const srcIdx=(st.weekPlans||[]).findIndex((x:any)=>String(x.id)===String(rangeId));
      if(srcIdx>=0&&targetDate){
        const src=st.weekPlans[srcIdx];
        const gid=src.groupId||uid('grp');
        const expandedItems:any[]=[];
        let curD=src.due;
        for(let step=0;step<31&&curD<=src.dueEnd;step++){
          const dayDone=!!src.done||!!(src.doneDays&&src.doneDays[curD]);
          expandedItems.push({
            ...src,
            id:uid('wp'),
            groupId:gid,
            due:curD,
            dueEnd:undefined,
            doneDays:undefined,
            done:dayDone,
            progress:dayDone?100:0,
            status:dayDone?'已达成':'进行中',
            weekStart:getWeekStart(curD),
            weekEnd:addDays(getWeekStart(curD),6),
            month:curD.slice(0,7)
          });
          curD=addDays(curD,1);
        }
        st.weekPlans.splice(srcIdx,1,...expandedItems);
        const targetItem=expandedItems.find((x:any)=>x.due===targetDate);
        const groupKey=`group::gid::${gid}`;
        expandedMonthScheduleGroups.delete(`range::${src.id}`);
        expandedMonthScheduleGroups.add(groupKey);
        if(targetItem){
          if(b.dataset.rangeSubCopy){
            const dup={...targetItem,id:uid('wp'),groupId:gid,title:nextCopyTitle(targetItem.title,(st.weekPlans||[]).map((p:any)=>p.title)),done:false,progress:0,status:'进行中'};
            const idxTarget=st.weekPlans.findIndex((x:any)=>x.id===targetItem.id);
            st.weekPlans.splice(idxTarget>=0?idxTarget+1:0,0,dup);
            save();drawKeep();
            toast(`已复制日程【${dup.title}】✨`);
            return;
          }
          if(b.dataset.rangeSubEdit){
            st.editingWeekPlanId=targetItem.id;
            save();drawKeep();
            return;
          }
          if(b.dataset.rangeSubDelete){
            moveToTrash('weekPlan',targetItem.id,'单日日程',false);
            save();drawKeep();
            toast(`已删除 ${targetDate.slice(5)} 日程`);
            return;
          }
        }
        save();drawKeep();
      }
      return;
    }
    if(b.dataset.copyMonthPlan){
      const id=b.dataset.copyMonthPlan;
      const plan=(st.monthPlans||[]).find((p:any)=>p.id===id);
      if(plan){
        const copy={...plan,id:uid('mp'),title:nextCopyTitle(plan.title,(st.monthPlans||[]).map((goal:any)=>goal.title)),progress:0,status:'进行中'};
        st.monthPlans.unshift(copy);
        const childSchedules=(st.weekPlans||[]).filter((w:any)=>String(w.parentMonthPlanId)===String(plan.id));
        if(childSchedules.length){
          st.weekPlans=st.weekPlans||[];
          for(const child of childSchedules){
            const childCopy:any={...child,id:uid('wp'),parentMonthPlanId:copy.id,done:false,progress:0,status:'进行中'};
            delete childCopy.doneDays;
            st.weekPlans.unshift(childCopy);
          }
        }
        save();drawKeep();
        toast(childSchedules.length?`已复制月计划【${copy.title}】及 ${childSchedules.length} 项关联日程 ✨`:`已复制月计划【${copy.title}】✨`);
        return;
      }
    }
    if(b.dataset.selectMonthGoal){
      const id=b.dataset.selectMonthGoal;
      st.selectedMonthGoalId=st.selectedMonthGoalId===id?null:id;
      save();drawKeep();
      return;
    }
    if(b.hasAttribute('data-open-month-goal-modal')||b.closest('[data-open-month-goal-modal]')){
      st.monthGoalModalOpen=true;
      save();drawKeep();
      return;
    }
    if(b.hasAttribute('data-close-month-goal-modal')||b.closest('[data-close-month-goal-modal]')){
      st.monthGoalModalOpen=false;
      save();drawKeep();
      return;
    }
    if(b.dataset.editYearPlan){st.creatingYearPlan=false;st.editingYearPlanId=b.dataset.editYearPlan;save();drawKeep();return}
    if(b.hasAttribute('data-cancel-edit-year-plan')||b.closest('[data-cancel-edit-year-plan]')){st.editingYearPlanId=null;st.creatingYearPlan=false;st.prefillYearPlan=null;if(!(st.yearPlans||[]).length)st.yearEditorDismissed=true;save();drawKeep();return}
    if(b.dataset.editMonthPlan){
      const mid=b.dataset.editMonthPlan;
      if (document.body.classList.contains('sb-tablet-mode') || document.body.classList.contains('sb-phone-mode')) {
        const mp = (st.monthPlans || []).find((x: any) => x.id === mid);
        if (mp) { openTouchMonthPlanSheet(mp); return; }
      }
      st.editingMonthPlanId=mid;save();drawKeep();return
    }
    if(b.hasAttribute('data-cancel-edit-month-plan')||b.closest('[data-cancel-edit-month-plan]')){st.editingMonthPlanId=null;save();drawKeep();return}
    if(b.dataset.editWeekPlan){
      const wid=b.dataset.editWeekPlan;
      if(b.closest('.is-group-child')){
        const item=(st.weekPlans||[]).find((x:any)=>x.id===wid);
        if(item){
          const itemMonth=item.month||String(item.due||'').slice(0,7);
          const siblings=(st.weekPlans||[]).filter((x:any)=>item.groupId
            ? x.groupId===item.groupId
            : (String(x.parentMonthPlanId||'')===String(item.parentMonthPlanId||'')&&String(x.title||'').trim()===String(item.title||'').trim()&&(x.month||String(x.due||'').slice(0,7))===itemMonth));
          if(siblings.length>=2){
            const gid=item.groupId||siblings.find((x:any)=>x.groupId)?.groupId||uid('grp');
            for(const s of siblings)s.groupId=gid;
            expandedMonthScheduleGroups.add(`group::gid::${gid}`);
          }
        }
      }
      editingMonthSchedGroupKey=null;
      if (document.body.classList.contains('sb-tablet-mode') || document.body.classList.contains('sb-phone-mode')) {
        const planItem = (st.weekPlans || []).find((x: any) => x.id === wid);
        if (planItem) {
          openTouchWeekPlanEditSheet(planItem);
          return;
        }
      }
      st.editingWeekPlanId=wid;save();drawKeep();return
    }
    if(b.hasAttribute('data-cancel-edit-week-plan')||b.closest('[data-cancel-edit-week-plan]')){
      if(st.editingWeekPlanId){
        const item=(st.weekPlans||[]).find((x:any)=>x.id===st.editingWeekPlanId);
        if(item&&!item.title.trim()){
          st.weekPlans=st.weekPlans.filter((x:any)=>x.id!==st.editingWeekPlanId);
        }
      }
      st.editingWeekPlanId=null;save();drawKeep();return;
    }
    if(b.dataset.saveWeekPlan){
      const id=b.dataset.saveWeekPlan;
      const row=b.closest('tr');
      if(row){
        const titleInput=row.querySelector<HTMLInputElement>('input[data-edit-field="title"]');
        const timeInput=row.querySelector<HTMLInputElement>('input[data-edit-field="timeStart"]');
        const parentSelect=row.querySelector<HTMLInputElement|HTMLSelectElement>('select[data-edit-field="parentMonthPlanId"], input[data-edit-field="parentMonthPlanId"]');
        const rawTitle=titleInput?.value.trim()||'';
        if(!rawTitle){toast('日程事项内容不能为空');return}
        const plan=(st.weekPlans||[]).find((p:any)=>p.id===id);
        if(plan){
          const manualTime=timeInput?.value.trim()||'';
          const parsedTime=extractScheduleTimeRange(rawTitle);
          let nextTitle=rawTitle;
          if(parsedTime.timeStart && !manualTime){
            plan.timeStart=parsedTime.timeStart;
            if(parsedTime.timeEnd) plan.timeEnd=parsedTime.timeEnd;
            else delete plan.timeEnd;
            nextTitle=parsedTime.text || rawTitle;
          }else if(timeInput){
            plan.timeStart=manualTime;
            if(!manualTime) delete plan.timeEnd;
          }
          const parsedDate=parseNaturalDateAndTitle(nextTitle,plan.due||day(0));
          if(parsedDate.hasExplicitDate && parsedDate.due){
            plan.due=parsedDate.due;
            plan.weekStart=getWeekStart(plan.due);
            plan.weekEnd=addDays(plan.weekStart,6);
            plan.month=plan.due.slice(0,7);
            nextTitle=parsedDate.title || nextTitle;
          }
          plan.title=nextTitle.trim() || rawTitle;
          if(parentSelect) plan.parentMonthPlanId=parentSelect.value;
          st.editingWeekPlanId=null;
          save();drawKeep();
          toast('日程已更新 ✓');
        }
      }
      return;
    }
    if(b.dataset.quickAddDay){
      st.editingWeekPlanId=null;
      const dayDate = b.dataset.quickAddDay;
      st.weekQuickAddDate=st.weekQuickAddDate===dayDate?null:dayDate;
      save();drawKeep();
      rootEl.querySelector<HTMLInputElement>('.weekly-v3-inline input[name="title"]')?.focus();
      return;
    }
    if(b.dataset.decomposeYear){
      const [id,title]=(b.dataset.decomposeYear||'').split(':::');
      const parent=(st.yearPlans||[]).find((y:any)=>String(y.id)===String(id));
      const month = st.selectedMonth || day(0).slice(0,7);
      const [yy,mm] = month.split('-').map(Number);
      const lastDay = new Date(yy, mm, 0).getDate();
      // 先弹出"拆解校验"：把将要创建的内容摆出来，用户改完再确认
      st.decomposeDraft = {
        yearId: id,
        yearTitle: title,
        target: parent?.target || '',
        category: parent?.category || '',
        month,
        title,
        due: `${month}-${String(lastDay).padStart(2,'0')}`
      };
      save();drawKeep();
      return;
    }
    if(b.hasAttribute('data-close-decompose')||b.closest('[data-close-decompose]')){
      st.decomposeDraft=null;
      save();drawKeep();
      return;
    }
    if(b.dataset.decomposeMonth){
      const [id,title]=(b.dataset.decomposeMonth||'').split(':::');
      st.plansTab='week';
      st.prefillWeekPlan={parentMonthPlanId:id,title:`推进：${title}`,due:day(0)};
      save();drawKeep();toast(`已定位至周计划！承接月度目标：${title}`);
      return;
    }
if(b.dataset.selectTag||b.dataset.selectCaptureTag){
  const tag = b.dataset.selectTag || b.dataset.selectCaptureTag;
  st.selectedCaptureTag=tag;
  st.activeDraftTag=tag;
  save();drawKeep();return;
}
if(b.dataset.captureFilter){st.captureFilter=b.dataset.captureFilter;save();drawKeep();return}
if(b.hasAttribute('data-clear-capture-search')||b.closest('[data-clear-capture-search]')){st.captureSearchQuery='';save();drawKeep();return}
if(b.hasAttribute('data-clear-trash-search')||b.closest('[data-clear-trash-search]')){st.trashSearchQuery='';save();drawKeep();return}
if(b.hasAttribute('data-note-visibility')||b.closest('[data-note-visibility]')){const _nv=(b.closest('[data-note-visibility]')||b) as HTMLElement;const _id=_nv.getAttribute('data-note-visibility');if(_id)toggleNoteVisibility(_id);drawKeep();return}
if(b.hasAttribute('data-toggle-all-notes-visibility')||b.closest('[data-toggle-all-notes-visibility]')){const _list=st.notes||[];const _allHidden=_list.length>0&&_list.every((n:any)=>isNoteHidden(n.id));st.noteVisibility=st.noteVisibility||{};if(_allHidden){for(const n of _list)delete st.noteVisibility[String(n.id)]}else{for(const n of _list)st.noteVisibility[String(n.id)]=true}save();drawKeep();return}
if(b.dataset.deleteCapture){
  promptMoveToTrash('note', b.dataset.deleteCapture, undefined, true, '记录已移入回收站 🗑️');
  return;
}
if(b.dataset.editCapture){st.editingCaptureId=b.dataset.editCapture;st.captureModalMode='edit';save();drawKeep();return}
if(b.dataset.captureEditCategory){
  const card=b.closest<HTMLElement>('.capture-modal');
  if(card){
    card.dataset.editCategory=b.dataset.captureEditCategory;
    card.querySelectorAll<HTMLButtonElement>('[data-capture-edit-category]').forEach(button=>{
      const selected=button.dataset.captureEditCategory===b.dataset.captureEditCategory;
      button.classList.toggle('is-active',selected);
      button.setAttribute('aria-pressed',String(selected));
    });
  }
  return;
}
if(b.hasAttribute('data-cancel-edit-capture')||b.closest('[data-cancel-edit-capture]')){st.editingCaptureId=null;st.captureModalMode=null;save();drawKeep();return}
if(b.dataset.saveCapture){
  const targetId=b.dataset.saveCapture;
  const card=b.closest<HTMLElement>('.capture-modal');
  // 正文是富文本编辑区：保存时原样提取 HTML，绝不再把整篇格式转成纯文本。
  // 只改标题 / 分类时，正文文本若未变，直接沿用原 body（连 Word 原始排版一起保住）。
  const bodyField=card?.querySelector<HTMLElement>('[data-capture-modal-body]');
  const bodyHtml=bodyField?extractPreservedRichHtml(bodyField):'';
  const bodyText=bodyField?extractPlainTextFromEditor(bodyField).trim():'';
  if(!bodyText){toast('请先填写内容');return}
  const titleInput=card?.querySelector<HTMLInputElement>('input[name="edit-title"]');
  const explicitTitle=titleInput?.value.trim()||'';
  const editCategory=card?.dataset.editCategory==='创作'?'创作':'灵感';
  const finalTitle=explicitTitle||inferCaptureTitle(bodyHtml);
  const note=targetId==='new'
    ? {id:uid('n'),title:finalTitle,titleAuto:!explicitTitle,body:bodyHtml,tag:editCategory,category:editCategory,updated:Date.now()}
    : (st.notes||[]).find((x:any)=>x.id===targetId);
  if(note){
    if(targetId==='new'){
      st.notes.unshift(note);
      st.selectedNote=note.id;
      if(st.captureFilter!=='studio')st.captureFilter='all';
    }
    else{
      const originalPlain=htmlToEditablePlainText(note.body||'').replace(/\s+/g,' ').trim();
      const nextPlain=bodyText.replace(/\s+/g,' ');
      note.title=finalTitle;
      note.titleAuto=!explicitTitle;
      note.body=nextPlain===originalPlain?(note.body||bodyHtml):bodyHtml;
      note.tag=editCategory;
      note.category=editCategory;
    }
    note.updated=Date.now();
    st.editingCaptureId=null;
    st.captureModalMode=null;
    save();drawKeep();toast(targetId==='new'?'记录已新建 ✨':'记录已更新 ✨');
  }
  return;
}
if(b.dataset.captureFilter){
  st.captureFilter=b.dataset.captureFilter;
  save();drawKeep();return;
}
if(b.dataset.trashFilter){
  st.trashFilter=b.dataset.trashFilter;
  save();drawKeep();return;
}
if(b.hasAttribute('data-trash-toggle-all')||b.closest('[data-trash-toggle-all]')){
  const ids=[...rootEl.querySelectorAll<HTMLInputElement>('[data-trash-select]')].map(input=>input.dataset.trashSelect||'').filter(Boolean);
  const selected=new Set<string>(st.trashSelection||[]);
  const allSelected=ids.length>0&&ids.every(id=>selected.has(id));
  ids.forEach(id=>allSelected?selected.delete(id):selected.add(id));
  st.trashSelection=[...selected];save();syncTrashSelectionUI();return;
}
if(b.hasAttribute('data-trash-restore-selected')||b.hasAttribute('data-trash-delete-selected')||b.closest('[data-trash-restore-selected]')||b.closest('[data-trash-delete-selected]')){
  const selected=new Set<string>(st.trashSelection||[]);
  const ids=[...rootEl.querySelectorAll<HTMLInputElement>('[data-trash-select]')].map(input=>input.dataset.trashSelect||'').filter(id=>selected.has(id));
  if(!ids.length)return;
  if(b.hasAttribute('data-trash-restore-selected')||b.closest('[data-trash-restore-selected]')){
    ids.forEach(id=>restoreTrashItem(id));
    st.trashSelection=(st.trashSelection||[]).filter((id:string)=>!ids.includes(id));
    save();drawKeep();toast(`已恢复 ${ids.length} 条记录 ✨`);return;
  }
  const ok = await retroConfirm({
    title: "永久删除所选记录",
    badge: "不可逆",
    items: [
      `将永久清除 ${ids.length} 条已选记录`,
      "此操作将直接从回收站移除，无法恢复"
    ],
    question: `确定永久删除所选的 ${ids.length} 条记录？`,
    confirmText: "✦ 永久删除",
    cancelText: "取消",
    danger: true
  });
  if(!ok)return;
  tombstoneTrashEntries((st.trash||[]).filter((item:any)=>ids.includes(item.id)));
  st.trash=(st.trash||[]).filter((item:any)=>!ids.includes(item.id));
  st.trashSelection=(st.trashSelection||[]).filter((id:string)=>!ids.includes(id));
  save();drawKeep();toast(`已永久删除 ${ids.length} 条记录`);return;
}
const restoreTarget = b.dataset.trashRestore ? b : b.closest<HTMLElement>('[data-trash-restore]');
if(restoreTarget&&restoreTarget.dataset.trashRestore){
  const trashId=restoreTarget.dataset.trashRestore;
  if(restoreTrashItem(trashId)){
    st.trashSelection=(st.trashSelection||[]).filter((id:string)=>id!==trashId);
    save();drawKeep();toast('记录已恢复 ✨');
  }
  return;
}
const deleteTarget = b.dataset.trashDelete ? b : b.closest<HTMLElement>('[data-trash-delete]');
if(deleteTarget&&deleteTarget.dataset.trashDelete){
  const trashId=deleteTarget.dataset.trashDelete;
  const entry=(st.trash||[]).find((item:any)=>item.id===trashId);
  if(!entry)return;
  const ok = await retroConfirm({
    title: "永久删除记录",
    badge: "不可逆",
    items: [
      `目标记录：「${entry.title||'未命名记录'}」`,
      "此操作将从回收站彻底清除，无法恢复"
    ],
    question: `确定永久删除「${entry.title||'未命名记录'}」？`,
    confirmText: "✦ 永久删除",
    cancelText: "取消",
    danger: true
  });
  if(!ok)return;
  tombstoneTrashEntries([entry]);
  st.trash=st.trash.filter((item:any)=>item.id!==entry.id);
  st.trashSelection=(st.trashSelection||[]).filter((id:string)=>id!==entry.id);
  save();drawKeep();toast('记录已彻底删除');return;
}
if(b.dataset.deleteCapture){
  const targetId=b.dataset.deleteCapture;
  moveToTrash('note',targetId);
  drawKeep();toast('已移入回收站');return;
}
if(b.dataset.captureToTask){
  const targetId=b.dataset.captureToTask;
  const note=(st.notes||[]).find((x:any)=>x.id===targetId);
  if(note){
    const firstLine=stripRichMarkup(note.body||'').split('\n')[0].trim();
    const taskTitle=firstLine.length>0?(firstLine.length>50?firstLine.slice(0,48)+'…':firstLine):(note.title||'灵感行动项');
    const newTask={id:uid('t'),title:taskTitle,done:false,due:day(0),projectId:''};
    st.tasks.unshift(newTask);
    syncTaskToWeekPlan(newTask);
    save();drawKeep();toast('✨ 灵感已提取为待办事项，并同步至今日日程');
  }
  return;
}
if(b.dataset.copyCapture){
  syncStudioEditorBeforeSwitch();
  const targetId=b.dataset.copyCapture;
  const note=(st.notes||[]).find((x:any)=>x.id===targetId);
  if(note){
    const copy={...note,id:uid('n'),title:nextCopyTitle(captureDisplayTitle(note),(st.notes||[]).map((item:any)=>captureDisplayTitle(item))),titleAuto:false,updated:Date.now()};
    st.notes.unshift(copy);
    st.selectedNote=copy.id;
    save();drawKeep();toast(`已复制记录【${copy.title}】`);
  }
  return;
}
if(b.dataset.orphanToggle!==undefined){st.orphanOpen=!st.orphanOpen;save();drawKeep();return}if(b.dataset.orphanAll!==undefined){const all=b.dataset.orphanAll==='1';st.orphanPick=st.orphanPick||{};(st.monthPlans||[]).forEach((p:any)=>{const orphan=!p.parentYearPlanId||!(st.yearPlans||[]).some((y:any)=>String(y.id)===String(p.parentYearPlanId));if(orphan)st.orphanPick[p.id]=all});save();drawKeep();return}if(b.dataset.orphanPick){const pid=String(b.dataset.orphanPick);st.orphanPick=st.orphanPick||{};st.orphanPick[pid]=st.orphanPick[pid]===false?true:false;save();drawKeep();return}if(b.hasAttribute('data-orphan-trash')){
  const chosen=(st.monthPlans||[]).filter((p:any)=>{const orphan=!p.parentYearPlanId||!(st.yearPlans||[]).some((y:any)=>String(y.id)===String(p.parentYearPlanId));return orphan&&(st.orphanPick||{})[p.id]!==false});
  if(!chosen.length){toast('先勾选要清理的月目标');return}
  const kidN=(st.weekPlans||[]).filter((w:any)=>chosen.some((p:any)=>String(p.id)===String(w.parentMonthPlanId))).length;
  const ok = await retroConfirm({
    title: "清理无主月目标与日程",
    badge: "清理孤儿",
    items: [
      `将清理 ${chosen.length} 条选中的月目标`,
      kidN ? `及其下属关联的 ${kidN} 条日程` : "包含所有已勾选目标",
      "移入回收站后可在回收站整条恢复"
    ],
    question: `把这 ${chosen.length} 条月目标${kidN?`和它下面的 ${kidN} 条日程`:''}一起移入回收站？`,
    confirmText: "✦ 一起移入回收站",
    cancelText: "取消",
    danger: true
  });
  if(!ok)return;
  chosen.forEach((p:any)=>moveToTrash('monthPlan',p.id,undefined,false));
  const looseWeeks=(st.weekPlans||[]).filter((w:any)=>w.source!=='task'&&w.source!=='capture'&&(!w.parentMonthPlanId||!(st.monthPlans||[]).some((m:any)=>String(m.id)===String(w.parentMonthPlanId))));
  looseWeeks.forEach((w:any)=>moveToTrash('weekPlan',w.id,undefined,false));
  st.orphanPick={};
  st.orphanOpen=false;
  save();drawKeep();
  toast(`已清理 ${chosen.length} 条月目标${kidN?` + ${kidN} 条日程`:''} 🗑️`);
  return;
}if(b.dataset.deleteYearPlan){promptMoveToTrash('yearPlan',b.dataset.deleteYearPlan,undefined,true,'年度计划已移入回收站');return}if(b.dataset.deleteMonthPlan){promptMoveToTrash('monthPlan',b.dataset.deleteMonthPlan,undefined,true,'月度计划已移入回收站');return}if(b.dataset.deleteWeekPlan){promptMoveToTrash('weekPlan',b.dataset.deleteWeekPlan,undefined,true,'周计划已移入回收站');return}if(b.dataset.planProgressStep){const [type,id,deltaStr]=b.dataset.planProgressStep.split(':');const delta=parseInt(deltaStr,10);const list=type==='year'?(st.yearPlans||[]):type==='week'?(st.weekPlans||[]):(st.monthPlans||[]);const item=list.find((x:any)=>x.id===id);if(item){item.progress=Math.max(0,Math.min(100,(item.progress||0)+delta));if(item.progress>=100)item.status='已达成';else item.status='进行中';save();drawKeep()}return}if(b.dataset.planProgressSet){const [type,id,valStr]=b.dataset.planProgressSet.split(':');const val=parseInt(valStr,10);const list=type==='year'?(st.yearPlans||[]):type==='week'?(st.weekPlans||[]):(st.monthPlans||[]);const item=list.find((x:any)=>x.id===id);if(item){item.progress=Math.max(0,Math.min(100,val));item.status=item.progress>=100?'已达成':'进行中';save();drawKeep()}return}if(b.hasAttribute('data-timer-toggle')){startPause();return}if(b.hasAttribute('data-timer-reset')){resetTimer();return}if(b.dataset.day){st.selectedDay=b.dataset.day;save();drawKeep();return}if(b.hasAttribute('data-reset-canvas')){
  const ok = await retroConfirm({
    title: "恢复画布默认位置",
    badge: "位置重置",
    items: [
      "将把五张自由画布卡片恢复到初始网格位置",
      "所有卡片中的记录与内容均完整保留，不会丢失"
    ],
    question: "确认把五张自由画布卡片恢复到初始位置？",
    confirmText: "✦ 恢复初始位置",
    cancelText: "取消",
    danger: false
  });
  if(ok){st.canvas=seed().canvas;save();drawKeep();}
  return;
}
if(b.hasAttribute('data-export')){exportJSON();return}
if(b.hasAttribute('data-import')){$('#jsonImport')?.click();return}
if(b.hasAttribute('data-reset-all')){
  const ok = await retroConfirm({
    title: "清空工作台全部数据",
    badge: "最高警戒",
    items: [
      "这会清空全部工作台记录、待办、日程与布局设置",
      "所有自增内容将被清除"
    ],
    question: "确定清空全部工作台数据吗？",
    confirmText: "✦ 确认清空全部",
    cancelText: "取消",
    danger: true
  });
  if(ok){st=seed();exposedState=st;save();draw();toast('工作台数据已清空');}
  return;
}});
rootEl.addEventListener('submit',e=>{
  const form=e.target as HTMLFormElement;
  if(form.dataset.form!=='task-edit')return;
  e.preventDefault();
  e.stopImmediatePropagation();
  const task=(st.tasks||[]).find((item:any)=>item.id===form.dataset.taskId);
  const titleInput=form.querySelector<HTMLInputElement>('input[name="title"]');
  const dueInput=form.querySelector<HTMLInputElement>('input[name="due"]');
  if(!task||!titleInput?.value.trim())return;
  const parsed=parseNaturalDateAndTitle(titleInput.value.trim(),day(0));
  const oldDue=String(task.due||'').slice(0,10);
  const selectedDue=dueInput?.value||'';
  task.title=parsed.title;
  task.due=selectedDue!==oldDue?selectedDue:(parsed.hasExplicitDate?parsed.due:oldDue);
  syncTaskToWeekPlan(task);
  editingTaskId=null;
  save();drawKeep();toast('待办事项已更新 ✨');
},true);
let activeMobileTaskEditSheet: any = null;
function closeTouchEditSheet(): void {
  if (activeMobileTaskEditSheet) {
    try { activeMobileTaskEditSheet.$destroy(); } catch {}
    activeMobileTaskEditSheet = null;
  }
}
function mountTouchEditSheet(props: Record<string, any>): void {
  closeCustomDropdowns();
  closeTouchEditSheet();
  activeMobileTaskEditSheet = new MobileTaskEditSheet({
    target: document.body,
    props: {
      ...props,
      onClose: closeTouchEditSheet,
    },
  });
}
/** 任务清单底部「添加待办」：以弹窗形式新建（空标题），保存后写入待办 */
function openNewTaskSheet(): void {
  const todayStr = day(0);
  const tomorrowStr = day(1);
  const weekEndStr = addDays(getWeekStart(todayStr), 6);
  mountTouchEditSheet({
    headerLabel: '新建待办',
    title: '',
    due: todayStr,
    todayStr,
    tomorrowStr,
    weekEndStr,
    onSave: (nextTitle: string, nextDue: string) => {
      const raw = String(nextTitle || '').trim();
      if (!raw) return;
      const parsed = parseNaturalDateAndTitle(raw, day(0));
      const due = nextDue || parsed.due || day(0);
      const newTask = { id: uid('t'), title: parsed.title, done: false, due, projectId: '' };
      st.tasks.unshift(newTask);
      syncTaskToWeekPlan(newTask);
      st.taskDraft = '';
      save();
      drawKeep();
      toast('新待办已添加 ✨');
    },
  });
}
function openMobileTaskEditSheet(taskItem: any): void {
  const todayStr = day(0);
  const tomorrowStr = day(1);
  const weekEndStr = addDays(getWeekStart(todayStr), 6);
  const oldDue = String(taskItem.due || '').slice(0, 10);
  mountTouchEditSheet({
    title: String(taskItem.title || ''),
    due: oldDue,
    todayStr,
    tomorrowStr,
    weekEndStr,
    onSave: (nextTitle: string, nextDue: string) => {
      const live = (st.tasks || []).find((x: any) => x.id === taskItem.id);
      if (!live) return;
      const cleanNext = nextTitle.trim();
      const titleChanged = cleanNext !== String(live.title || '').trim();
      if (titleChanged) {
        const parsed = parseNaturalDateAndTitle(cleanNext, day(0));
        live.title = parsed.title;
        live.due = nextDue !== oldDue ? nextDue : (parsed.hasExplicitDate ? parsed.due : oldDue);
      } else {
        live.title = cleanNext;
        live.due = nextDue;
      }
      syncTaskToWeekPlan(live);
      editingTaskId = null;
      save();
      drawKeep();
      toast('待办事项已更新 ✨');
    },
    onDuplicate: (nextTitle: string, nextDue: string) => {
      const live = (st.tasks || []).find((x: any) => x.id === taskItem.id);
      if (!live) return;
      const baseTitle = nextTitle.trim() || live.title;
      const copy = {
        ...live,
        id: uid('t'),
        linkedWeekPlanId: undefined,
        title: nextCopyTitle(baseTitle, (st.tasks || []).map((t: any) => t.title)),
        due: nextDue,
        done: false,
      };
      st.tasks.unshift(copy);
      syncTaskToWeekPlan(copy);
      save();
      drawKeep();
      toast(`已复制待办【${copy.title}】`);
    },
  });
}

function openTouchMonthPlanSheet(planItem?: any): void {
  const todayStr = day(0);
  const tomorrowStr = day(1);
  const weekEndStr = addDays(getWeekStart(todayStr), 6);
  const curMonth = st.selectedMonth || todayStr.slice(0, 7);
  const curYear = Number(curMonth.slice(0, 4)) || new Date().getFullYear();
  const yearGoals = (st.yearPlans || [])
    .filter((y: any) => !y.year || Number(y.year) === curYear)
    .map((y: any) => ({ id: y.id, title: y.title }));
  const isEdit = !!planItem;
  mountTouchEditSheet({
    mode: 'month-plan',
    headerLabel: isEdit ? '编辑本月计划' : `新建本月计划 · ${Number(curMonth.slice(5, 7))}月`,
    title: isEdit ? String(planItem.title || '') : '',
    due: todayStr,
    timeStart: isEdit && planItem.due && planItem.due !== '暂无截止日期' && planItem.due !== '本月末' && planItem.due !== '/' ? String(planItem.due) : '',
    parentMonthPlanId: isEdit ? String(planItem.parentYearPlanId || '') : String(st.prefillMonthPlan?.parentYearPlanId || ''),
    monthGoals: yearGoals,
    todayStr,
    tomorrowStr,
    weekEndStr,
    onSaveMonthPlan: (nextTitle: string, nextDue: string, nextParentYearPlanId: string) => {
      const dueText = nextDue || '暂无截止日期';
      if (isEdit) {
        const live = (st.monthPlans || []).find((x: any) => x.id === planItem.id);
        if (!live) return;
        live.title = nextTitle;
        live.due = dueText;
        live.parentYearPlanId = nextParentYearPlanId || '';
        st.editingMonthPlanId = null;
        save();
        drawKeep();
        toast('月度计划已更新 ✨');
      } else {
        const parsed = parseMonthGoalEntry(nextTitle, curMonth, nextDue ? { dueText } : undefined);
        st.monthPlans = st.monthPlans || [];
        if (parsed.goals.length > 0) {
          for (const g of parsed.goals) {
            const goalId = uid('mp');
            const goalMonth = (g.schedules && g.schedules.length > 0) ? g.schedules[0].due.slice(0, 7) : curMonth;
            const targetDue = nextDue ? nextDue.replace(/^截止\s*/, '').trim() : (g.due || '暂无截止日期');
            st.monthPlans.unshift({ id: goalId, month: goalMonth, title: g.title, category: '重点冲刺', status: '进行中', progress: 0, due: targetDue, parentYearPlanId: nextParentYearPlanId || '' });
            if (g.schedules && g.schedules.length > 0) {
              st.weekPlans = st.weekPlans || [];
              for (const s of g.schedules) {
                st.weekPlans.unshift({ id: uid('wp'), title: s.title, due: s.due, dueEnd: s.dueEnd, timeStart: s.timeStart, timeEnd: s.timeEnd, weekStart: getWeekStart(s.due), weekEnd: addDays(getWeekStart(s.due), 6), month: s.due.slice(0, 7), parentMonthPlanId: goalId, parentYearPlanId: nextParentYearPlanId || '', category: '重点冲刺', status: '进行中', progress: 0, done: false });
              }
            }
          }
        } else {
          st.monthPlans.unshift({ id: uid('mp'), month: curMonth, title: nextTitle, category: '重点冲刺', status: '进行中', progress: 0, due: dueText, parentYearPlanId: nextParentYearPlanId || '' });
        }
        st.prefillMonthPlan = null;
        save();
        drawKeep();
        toast('月度目标已确立 ✨');
      }
    },
  });
}

function openTouchWeekPlanCreateSheet(targetDate: string): void {
  const todayStr = day(0);
  const tomorrowStr = day(1);
  const weekEndStr = addDays(getWeekStart(todayStr), 6);
  const safeDate = String(targetDate || todayStr).slice(0, 10);
  const targetMonth = safeDate.slice(0, 7);
  const monthGoals = (st.monthPlans || [])
    .filter((g: any) => !g.month || g.month === targetMonth)
    .map((g: any) => ({ id: g.id, title: g.title }));
  mountTouchEditSheet({
    mode: 'week-plan',
    headerLabel: `新建周日程 · ${formatWeekPlanDateLabel(safeDate)}`,
    title: '',
    due: safeDate,
    timeStart: '',
    parentMonthPlanId: st.selectedMonthGoalId || '',
    monthGoals,
    todayStr,
    tomorrowStr,
    weekEndStr,
    onSaveWeekPlan: (nextTitle: string, nextDue: string, nextTimeStart: string, nextParentMonthPlanId: string) => {
      const parsedTime = extractScheduleTimeRange(nextTitle);
      let finalTitle = nextTitle;
      let finalTimeStart = nextTimeStart;
      let finalTimeEnd: string | undefined;
      if (parsedTime.timeStart && !nextTimeStart) {
        finalTimeStart = parsedTime.timeStart;
        finalTimeEnd = parsedTime.timeEnd;
        finalTitle = parsedTime.text || nextTitle;
      }
      const parsedDate = parseNaturalDateAndTitle(finalTitle, nextDue || safeDate);
      const resolvedDue = (parsedDate.hasExplicitDate && parsedDate.due) ? parsedDate.due : (nextDue || safeDate);
      if (parsedDate.hasExplicitDate && parsedDate.title) finalTitle = parsedDate.title;
      const ws = getWeekStart(resolvedDue);
      const newPlan: any = {
        id: uid('wp'),
        title: finalTitle.trim() || nextTitle,
        due: resolvedDue,
        timeStart: finalTimeStart || '',
        ...(finalTimeEnd ? { timeEnd: finalTimeEnd } : {}),
        weekStart: ws,
        weekEnd: addDays(ws, 6),
        month: resolvedDue.slice(0, 7),
        parentMonthPlanId: nextParentMonthPlanId || '',
        parentYearPlanId: (st.monthPlans || []).find((m: any) => m.id === nextParentMonthPlanId)?.parentYearPlanId || '',
        category: '重点聚焦',
        status: '进行中',
        progress: 0,
        done: false,
      };
      st.weekPlans = st.weekPlans || [];
      st.weekPlans.unshift(newPlan);
      syncWeekPlanToTask(newPlan);
      st.editingWeekPlanId = null;
      save();
      drawKeep();
      toast('已加入周计划 ✨');
    },
  });
}

function openTouchWeekPlanEditSheet(planItem: any): void {
  const todayStr = day(0);
  const tomorrowStr = day(1);
  const weekEndStr = addDays(getWeekStart(todayStr), 6);
  const oldDue = String(planItem.due || todayStr).slice(0, 10);
  const targetMonth = oldDue.slice(0, 7);
  const monthGoals = (st.monthPlans || [])
    .filter((g: any) => !g.month || g.month === targetMonth)
    .map((g: any) => ({ id: g.id, title: g.title }));
  mountTouchEditSheet({
    mode: 'week-plan',
    headerLabel: `编辑周日程 · ${formatWeekPlanDateLabel(oldDue)}`,
    title: String(planItem.title || ''),
    due: oldDue,
    timeStart: String(planItem.timeStart || ''),
    parentMonthPlanId: String(planItem.parentMonthPlanId || ''),
    monthGoals,
    todayStr,
    tomorrowStr,
    weekEndStr,
    onSaveWeekPlan: (nextTitle: string, nextDue: string, nextTimeStart: string, nextParentMonthPlanId: string) => {
      const live = (st.weekPlans || []).find((x: any) => x.id === planItem.id);
      if (!live) return;
      const parsedTime = extractScheduleTimeRange(nextTitle);
      let finalTitle = nextTitle;
      if (parsedTime.timeStart && !nextTimeStart) {
        live.timeStart = parsedTime.timeStart;
        if (parsedTime.timeEnd) live.timeEnd = parsedTime.timeEnd;
        else delete live.timeEnd;
        finalTitle = parsedTime.text || nextTitle;
      } else {
        live.timeStart = nextTimeStart;
        if (!nextTimeStart) delete live.timeEnd;
      }
      const parsedDate = parseNaturalDateAndTitle(finalTitle, todayStr);
      const manualDueChanged = Boolean(nextDue && nextDue !== oldDue);
      const resolvedDue = manualDueChanged
        ? nextDue
        : (parsedDate.hasExplicitDate && parsedDate.due ? parsedDate.due : (nextDue || oldDue || todayStr));
      if (parsedDate.hasExplicitDate && parsedDate.title) {
        finalTitle = parsedDate.title;
      }
      live.title = finalTitle.trim() || nextTitle;
      live.due = resolvedDue;
      const ws = getWeekStart(resolvedDue);
      live.weekStart = ws;
      live.weekEnd = addDays(ws, 6);
      live.month = resolvedDue.slice(0, 7);
      live.parentMonthPlanId = nextParentMonthPlanId || '';
      live.parentYearPlanId = (st.monthPlans || []).find((m: any) => m.id === live.parentMonthPlanId)?.parentYearPlanId || '';
      syncWeekPlanToTask(live);
      st.editingWeekPlanId = null;
      save();
      drawKeep();
      toast('日程已更新 ✓');
    },
  });
}

function startTaskInlineEdit(id: string): void {
  const taskItem = (st.tasks || []).find((x: any) => x.id === id);
  if (!taskItem) return;
  if (document.body.classList.contains('sb-phone-mode') || document.body.classList.contains('sb-tablet-mode')) {
    openMobileTaskEditSheet(taskItem);
    return;
  }
  editingTaskId = id;
  drawKeep();
  rootEl.querySelector<HTMLInputElement>(`[data-task-row="${CSS.escape(id)}"] .task-inline-edit input[name="title"]`)?.focus();
}

rootEl.addEventListener('dblclick', (e: MouseEvent) => {
  const target = e.target as HTMLElement | null;
  if (!target || target.closest('button, input, textarea, select, label, a, form')) return;
  const studioCard = target.closest<HTMLElement>('.capture-studio-item[data-select-note]');
  if (studioCard && document.body.classList.contains('sb-phone-mode')) {
    const sid = studioCard.dataset.selectNote || '';
    if (sid && st.selectedNote !== sid) {
      st.selectedNote = sid;
      save();
      drawKeep();
    }
    requestAnimationFrame(() => {
      const editorEl = rootEl.querySelector<HTMLElement>('.capture-studio-editor');
      if (!editorEl) return;
      let scroller = rootEl.querySelector<HTMLElement>('.pixel-inner-container')
        || rootEl.querySelector<HTMLElement>('.mainview')
        || rootEl.closest<HTMLElement>('.view-content, .workspace-leaf-content')
        || document.scrollingElement as HTMLElement | null;
      if (!scroller || scroller.scrollHeight <= scroller.clientHeight + 4) {
        editorEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      const startTop = scroller.scrollTop;
      const rect = editorEl.getBoundingClientRect();
      const sRect = scroller === document.scrollingElement ? { top: 0 } : scroller.getBoundingClientRect();
      const targetTop = Math.max(0, startTop + (rect.top - sRect.top) - 6);
      const distance = targetTop - startTop;
      if (Math.abs(distance) < 4) return;
      const duration = 680;
      const startTime = performance.now();
      const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
      const step = (now: number) => {
        const elapsed = Math.min(1, (now - startTime) / duration);
        scroller.scrollTop = startTop + distance * easeInOut(elapsed);
        if (elapsed < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
    return;
  }
  const row = target.closest<HTMLElement>('.workbench-task-item[data-task-row]:not(.is-editing)');
  const id = row?.dataset.taskRow;
  if (id) startTaskInlineEdit(id);
});

rootEl.addEventListener('click', (e: MouseEvent) => {
  if (!document.body.classList.contains('sb-phone-mode')) return;
  const target = e.target as HTMLElement | null;
  if (!target || target.closest('button, input, textarea, select, label, a, form')) return;
  const row = target.closest<HTMLElement>('.workbench-task-item[data-task-row]:not(.is-editing)');
  const id = row?.dataset.taskRow;
  if (id) { startTaskInlineEdit(id); return; }
  const qMain = target.closest<HTMLElement>('[data-quadrant-dbl-edit]');
  const qid = qMain?.dataset.quadrantDblEdit;
  if (qid) {
    st.editingQuadrantId = qid;
    st.quadrantInlineAdd = null;
    drawKeep();
    rootEl.querySelector<HTMLInputElement>(`form[data-form="quadrant-edit"][data-quadrant-id="${qid}"] input[name="title"]`)?.focus();
  }
});

rootEl.addEventListener('submit',e=>{let f=e.target as any;if(!f.dataset.form)return;e.preventDefault();if(f.dataset.form==='pref-zhiku-ai' && hostPlugin?.settings){const zs=hostPlugin.settings;const fd=new FormData(f);zs.apiKey=String(fd.get('apiKey')||'').trim();zs.model=String(fd.get('model')||'').trim()||BACKEND_PRESETS[zs.backend as BackendKind]?.model||'';zs.baseUrl=String(fd.get('baseUrl')||'').trim()||BACKEND_PRESETS[zs.backend as BackendKind]?.baseUrl||'';zs.markdownExportDir=String(fd.get('markdownExportDir')||'').trim();zs.vaultNoteScopeDirs=String(fd.get('vaultNoteScopeDirs')||'').trim();zs.backendApiKeys=zs.backendApiKeys||{};zs.backendApiKeys[zs.backend as BackendKind]=zs.apiKey;void hostPlugin.saveSettings?.();const statusEl=rootEl.querySelector<HTMLElement>('#prefZhikuAiStatus');if(statusEl){statusEl.textContent='✓ 已保存配置';statusEl.className='pref-ai-test-status is-ok';}toast('智库 AI 与本地仓库融合设置已保存 ✨');return}else if(f.dataset.form==='finance-smart-add'){const raw=String(f.elements.smartText?.value||'').trim();if(!raw)return;const curM=/^\d{4}-\d{2}$/.test(String(st.financeMonth||''))?String(st.financeMonth):day(0).slice(0,7);const defaultD=curM===day(0).slice(0,7)?day(0):`${curM}-01`;const parsed=parseSmartFinanceText(raw,defaultD,st.financeDraftAccount||'微信',{defaultType:st.financeDraftType,defaultCategory:st.financeDraftCategory,defaultToAccount:st.financeDraftToAccount});if(!parsed){toast('未识别到金额，请包含数字，例如「打车 18 微信」');return}st.financeRecords=Array.isArray(st.financeRecords)?st.financeRecords:[];const nowTs=Date.now();st.financeRecords.unshift({id:uid('fn'),...parsed,createdAt:nowTs,updatedAt:nowTs});st.financeMonth=parsed.date.slice(0,7);save();if(!refreshFinanceUi())drawKeep();toast(parsed.type==='transfer'?`已记转账 ${parsed.account} → ${parsed.toAccount} ¥${parsed.amount.toFixed(2)} ✨`:(parsed.type==='income'?`速记收入「${parsed.category}」+¥${parsed.amount.toFixed(2)} ✨`:`速记支出「${parsed.category}」-¥${parsed.amount.toFixed(2)} ✨`));return}else if(f.dataset.form==='finance-budget-set'){const val=Number(f.elements.budget?.value);if(!Number.isFinite(val)||val<0){toast('请输入有效的预算金额');return}st.financeMonthlyBudget=Math.round(val*100)/100;st.financeEditingBudget=false;save();if(!refreshFinanceUi())drawKeep();toast(st.financeMonthlyBudget>0?`本月预算已设为 ¥${st.financeMonthlyBudget.toFixed(2)} ✨`:'已清除月度预算');return}else if(f.dataset.form==='finance-acc-init'){const accName=String(f.dataset.accName||'').trim();const targetBal=Number(f.elements.initBalance?.value);const flowDelta=Number(f.dataset.flowDelta||0);if(!accName||!Number.isFinite(targetBal)){toast('请输入有效的当前余额');return}st.financeAccountInit=(st.financeAccountInit&&typeof st.financeAccountInit==='object')?st.financeAccountInit:{};st.financeAccountInit[accName]=Math.round((targetBal-flowDelta)*100)/100;st.financeEditingAccount=null;save();if(!refreshFinanceUi())drawKeep();toast(`已校准「${accName}」当前余额为 ¥${targetBal.toFixed(2)} ✨`);return}else if(f.dataset.form==='finance-add'){const rawT=f.elements.type?.value;let type:FinanceType=(['expense','income','transfer'].includes(rawT)?rawT:'expense') as FinanceType;let amount=Number(f.elements.amount?.value);const rawDate=String(f.elements.date?.value||'').trim();const date=/^\d{4}-\d{2}-\d{2}$/.test(rawDate)?rawDate:day(0);let account=String(f.elements.account?.value||FINANCE_ACCOUNTS[0]).trim();let toAccount=type==='transfer'?String(f.elements.toAccount?.value||FINANCE_ACCOUNTS[1]).trim():undefined;let category=type==='transfer'?'账户转账':String(f.elements.category?.value||(type==='income'?INCOME_CATEGORIES[0]:EXPENSE_CATEGORIES[0])).trim();let note=String(f.elements.note?.value||'').trim();if((!Number.isFinite(amount)||amount<=0)&&note){const smart=parseSmartFinanceText(note,date,account,{defaultType:type,defaultCategory:category,defaultToAccount:toAccount});if(smart){type=smart.type;amount=smart.amount;category=smart.category;account=smart.account||account;toAccount=smart.toAccount;note=smart.note||'';}}if(!Number.isFinite(amount)||amount<=0){toast('请输入大于 0 的金额');return}if(type==='transfer'&&account===toAccount){toast('转出与转入账户不能相同');return}st.financeRecords=Array.isArray(st.financeRecords)?st.financeRecords:[];const nowTs=Date.now();st.financeRecords.unshift({id:uid('fn'),type,amount:Math.round(amount*100)/100,category,date,account,toAccount,note:note||undefined,createdAt:nowTs,updatedAt:nowTs});st.financeMonth=date.slice(0,7);st.financeDraftType=type;if(type!=='transfer')st.financeDraftCategory=category;st.financeDraftAccount=account;if(toAccount)st.financeDraftToAccount=toAccount;save();if(!refreshFinanceUi())drawKeep();toast(type==='transfer'?`已记转账 ${account} → ${toAccount} ¥${amount.toFixed(2)} ✨`:(type==='income'?`已记录收入 +¥${amount.toFixed(2)} ✨`:`已记录支出 -¥${amount.toFixed(2)} ✨`));return}else if(f.dataset.form==='finance-edit'){const fid=f.dataset.financeId;const rec=(st.financeRecords||[]).find((x:any)=>String(x?.id)===String(fid));if(rec){const amount=Number(f.elements.amount?.value);if(!Number.isFinite(amount)||amount<=0){toast('请输入大于 0 的金额');return}const rawDate=String(f.elements.date?.value||'').trim();if(/^\d{4}-\d{2}-\d{2}$/.test(rawDate))rec.date=rawDate;const editType=String(f.elements.type?.value||'').trim();if(rec.type!=='transfer'&&(editType==='expense'||editType==='income'))rec.type=editType;const editAcc=String(f.elements.account?.value||'').trim();const editToAcc=String(f.elements.toAccount?.value||'').trim();if(rec.type==='transfer'){if(editAcc&&editToAcc&&editAcc===editToAcc){toast('转出与转入账户不能相同');return}if(editAcc)rec.account=editAcc;if(editToAcc)rec.toAccount=editToAcc;}else if(editAcc){rec.account=editAcc;}rec.category=String(f.elements.category?.value||rec.category||'其他').trim();rec.amount=Math.round(amount*100)/100;rec.note=String(f.elements.note?.value||'').trim()||undefined;rec.updatedAt=Date.now();st.editingFinanceId=null;save();if(!refreshFinanceUi())drawKeep();toast('财务记录已更新 ✨')}return}else if(f.dataset.form==='quadrant-quick-add'){const title=String(f.elements.title?.value||'').trim();if(!title)return;const qRaw=f.elements.quadrant?.value||st.quadrantDraftTarget||'q1';const qKey:QuadrantKey=isValidQuadrantKey(qRaw)?qRaw:'q1';st.quadrantDraftTarget=qKey;st.quadrantItems=Array.isArray(st.quadrantItems)?st.quadrantItems:[];const nowTs=Date.now();st.quadrantItems.unshift({id:uid('qd'),title,quadrant:qKey,done:false,createdAt:nowTs,updatedAt:nowTs});f.reset();const hiddenQ=f.querySelector('input[name="quadrant"]') as HTMLInputElement|null;if(hiddenQ)hiddenQ.value=qKey;save();if(!refreshQuadrantUi())drawKeep();const meta=getQuadrantMeta(qKey);toast(`已加入「${meta.code} · ${meta.title}」✨`);return}else if(f.dataset.form==='quadrant-inline-add'){const title=String(f.elements.title?.value||'').trim();if(!title)return;const qRaw=f.dataset.quadrantTarget||'q1';const qKey:QuadrantKey=isValidQuadrantKey(qRaw)?qRaw:'q1';st.quadrantItems=Array.isArray(st.quadrantItems)?st.quadrantItems:[];const nowTs=Date.now();st.quadrantItems.unshift({id:uid('qd'),title,quadrant:qKey,done:false,createdAt:nowTs,updatedAt:nowTs});st.quadrantInlineAdd=null;save();if(!refreshQuadrantUi())drawKeep();const meta=getQuadrantMeta(qKey);toast(`已加入「${meta.code} · ${meta.title}」✨`);return}else if(f.dataset.form==='quadrant-edit'){const qid=f.dataset.quadrantId;const title=String(f.elements.title?.value||'').trim();const note=String(f.elements.note?.value||'').trim();if(!title){toast('事项标题不能为空');return}const item=(st.quadrantItems||[]).find((x:any)=>String(x.id)===String(qid));if(item){item.title=title;item.note=note||undefined;item.updatedAt=Date.now();st.editingQuadrantId=null;save();if(!refreshQuadrantUi())drawKeep();toast('四象限事项已更新 ✨')}return}else if(f.dataset.form==='task'){let rawText=f.elements.title.value.trim();if(!rawText)return;const parsed=parseNaturalDateAndTitle(rawText,day(0));const due=f.elements.due?.value||parsed.due||day(0);const newTask={id:uid('t'),title:parsed.title,done:false,due,projectId:''};st.tasks.unshift(newTask);syncTaskToWeekPlan(newTask);st.taskDraft='';save();if(st.page==='home'&&f.classList.contains('workbench-add-task-form')){f.elements.title.value='';if(st.homeTaskListCollapsed)setHomeTaskListCollapsed(false);if(!refreshHomeTaskSlabUi())drawKeep();else f.elements.title.focus();}else{drawKeep();}toast('新待办已添加，已同步至周/月日程 ✨')}else if(f.dataset.form==='capture'||f.dataset.form==='capture-hub'){let v=f.elements.content?.value?.trim()||'';if(!v){toast('请先输入内容');return}const detected=detectCategoryFromText(v);const tag=f.elements.tag?.value||st.activeDraftTag||(st.memoTagFilter&&st.memoTagFilter!=='all'?st.memoTagFilter:detected)||'灵感';st.selectedCaptureTag=tag;const parsedMemo=parseNaturalDateAndTitle(v,day(0));const memoDateStr=parsedMemo.hasExplicitDate?parsedMemo.due:day(0);const [my,mm,md]=memoDateStr.split('-').map(Number);const nowDt=new Date();const memoTs=parsedMemo.hasExplicitDate&&my&&mm&&md?new Date(my,mm-1,md,nowDt.getHours(),nowDt.getMinutes()).getTime():Date.now();const memoBody=parsedMemo.hasExplicitDate?parsedMemo.title:v;const noteTitle=inferCaptureTitle(memoBody);st.notes.unshift({id:uid('n'),title:noteTitle,titleAuto:true,tag,category:tag,body:memoBody,updated:memoTs});const plannedDate=extractPlanDate(v)||(parsedMemo.hasExplicitDate?parsedMemo.due:'');if(plannedDate){const weekStart=getWeekStart(plannedDate);st.weekPlans=st.weekPlans||[];const parentMonth=(st.monthPlans||[]).find((m:any)=>m.month===plannedDate.slice(0,7));st.weekPlans.unshift({id:uid('wp'),title:v,due:plannedDate,weekStart,weekEnd:addDays(weekStart,6),month:plannedDate.slice(0,7),parentMonthPlanId:parentMonth?.id||'',parentYearPlanId:parentMonth?.parentYearPlanId||(st.yearPlans||[]).find((y:any)=>Number(y.year)===Number(plannedDate.slice(0,4)))?.id||'',category:'随手记录同步',status:'进行中',progress:0,source:'capture'});}st.draft='';save();if(st.page==='home'&&f.dataset.form==='capture'&&f.classList.contains('quick-capture-form')){if(f.elements.content)f.elements.content.value='';if(st.memosCollapsed)setHomeMemoListCollapsed(false);if(!refreshHomeMemoSlabUi())drawKeep();else f.elements.content?.focus?.();}else{drawKeep();}toast([plannedDate?`已同步到${fmt(plannedDate)}所在月计划和周计划`:`已存入【${tag}】收集库`].filter(Boolean).join(' · '))}else if(f.dataset.form==='project'){let t=f.elements.title.value.trim(),d=f.elements.description.value.trim();if(!t)return;let id=uid('p');st.projects.push({id,title:t,description:d});st.selectedProject=id;st.projectDraft={title:'',description:''};save();openPanel('projects',id);toast('项目创建成功')}else if(f.dataset.form==='flow-reflection'){const val=f.elements.reflection?.value?.trim()||'';if(!val){toast('请先输入感悟内容');return}const now=new Date();const timeStr=`${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;st.focusSessions=st.focusSessions||[];st.focusSessions.unshift({id:uid('fs'),date:day(0),time:timeStr,title:`心流感悟：${val}`,duration:0,type:'reflection'});st.notes=st.notes||[];st.notes.unshift({id:uid('n'),title:`心流感悟 · ${timeStr}`,titleAuto:true,tag:'灵感',category:'灵感',body:val,updated:Date.now()});f.reset();save();drawKeep();toast('✦ 心流感悟已记录并沉淀至足迹 ✨');return}else if(f.dataset.form==='decompose-year'){
      const dcPayload = readDecomposeForm(f as HTMLFormElement);
      const dcErrs = validateDecompose(dcPayload, f as HTMLFormElement);
      if (dcErrs.length) { toast(dcErrs[0]); return; }
      applyDecompose(dcPayload);
      return;
    }else if(f.dataset.form==='year-plan'){const title=f.elements.title.value.trim(),category=f.elements.category?.value.trim()||'核心事业',target=f.elements.target?.value.trim()||'',progress=parseInt(f.elements.progress?.value||'0',10)||0,parentCompassId=f.elements.parentCompassId?.value||'';if(!title)return;if(!st.yearPlans)st.yearPlans=[];const newYearId=uid('yp');st.yearPlans.unshift({id:newYearId,year:st.selectedYear||new Date().getFullYear(),title,category,status:progress>=100?'已达成':'进行中',progress,target,parentCompassId});st.yearFocusId=newYearId;st.creatingYearPlan=false;st.prefillYearPlan=null;save();drawKeep();toast('年度目标已确立 ✨')}else if(f.dataset.form==='year-plan-edit'){const id=f.dataset.yearId;const plan=(st.yearPlans||[]).find((p:any)=>p.id===id);if(plan){plan.title=f.elements.title.value.trim();plan.category=f.elements.category?.value.trim()||plan.category;plan.target=f.elements.target?.value.trim()||'';if(f.elements.progress){const prog=parseInt(f.elements.progress.value,10);if(!isNaN(prog))plan.progress=Math.max(0,Math.min(100,prog));}plan.status=plan.progress>=100?'已达成':'进行中';plan.parentCompassId=f.elements.parentCompassId?.value||'';st.editingYearPlanId=null;save();drawKeep();toast('年度目标已更新 ✨')}return}else if(f.dataset.form==='month-plan'){const title=f.elements.title.value.trim(),category=f.elements.category?.value.trim()||'重点冲刺',due=f.elements.due?.value.trim()||'本月末',parentYearPlanId=f.elements.parentYearPlan?.value||'',monthVal=f.elements.month?.value||st.selectedMonth||day(0).slice(0,7),progress=parseInt(f.elements.progress?.value||'0',10)||0;if(!title)return;if(!st.monthPlans)st.monthPlans=[];st.monthPlans.unshift({id:uid('mp'),month:monthVal,title,category,status:progress>=100?'已达成':'进行中',progress,due,parentYearPlanId});st.prefillMonthPlan=null;save();drawKeep();toast('月度计划已确立 ✨')}else if(f.dataset.form==='month-plan-edit'){const id=f.dataset.monthId;const plan=(st.monthPlans||[]).find((p:any)=>p.id===id);if(plan){const prevTitle=String(plan.title||'').trim();const rawTitle=f.elements.title.value.trim();const rawDue=f.elements.due?.value.trim()||'';const targetMonth=f.elements.month?.value||plan.month||st.selectedMonth||day(0).slice(0,7);const existingKids=(st.weekPlans||[]).filter((w:any)=>String(w.parentMonthPlanId)===String(plan.id));const prevParsed=parseMonthGoalEntry(prevTitle,targetMonth);const prevCleanTitle=String(prevParsed.goals[0]?.title||prevTitle).trim();const parsed=parseMonthGoalEntry(rawTitle,targetMonth);const g=parsed.goals[0];const newCleanTitle=String(g?.title||rawTitle).trim();if(existingKids.length>0&&newCleanTitle&&(rawTitle!==prevTitle||newCleanTitle!==prevCleanTitle)){for(const kid of existingKids){const kt=String(kid.title||'').trim();if(kt===prevTitle||kt===prevCleanTitle)kid.title=newCleanTitle;}}const isEmptyDue=!rawDue||rawDue==='/'||rawDue==='暂无'||rawDue==='暂无截止日期'||rawDue==='本月末';let createdCount=0;const sharedGid=existingKids.find((k:any)=>k.groupId)?.groupId||'';if(g&&(g.schedules.length>0||g.hasExplicitDate||g.repeatDaily)){plan.title=rawTitle||g.title;plan.due=isEmptyDue?(g.due||'/'):rawDue;plan.month=(existingKids.length===0&&g.schedules&&g.schedules.length>0)?g.schedules[0].due.slice(0,7):targetMonth;st.weekPlans=st.weekPlans||[];for(const s of (g.schedules||[])){const exists=st.weekPlans.some((w:any)=>String(w.parentMonthPlanId)===String(plan.id)&&(w.due===s.due||(w.dueEnd&&w.due<=s.due&&w.dueEnd>=s.due)));if(!exists){st.weekPlans.unshift({id:uid('wp'),groupId:sharedGid||undefined,title:s.title||newCleanTitle,due:s.due,dueEnd:s.dueEnd,timeStart:s.timeStart,timeEnd:s.timeEnd,weekStart:getWeekStart(s.due),weekEnd:addDays(getWeekStart(s.due),6),month:s.due.slice(0,7),parentMonthPlanId:plan.id,parentYearPlanId:f.elements.parentYearPlanId?.value||f.elements.parentYearPlan?.value||plan.parentYearPlanId||'',category:plan.category||'重点冲刺',status:'进行中',progress:0,done:false});createdCount++;}}if(g.repeatDaily){const monthEnd=`${plan.month}-${String(new Date(Number(plan.month.slice(0,4)),Number(plan.month.slice(5,7)),0).getDate()).padStart(2,'0')}`;const firstDay=`${plan.month}-01`;const exists=st.weekPlans.some((w:any)=>String(w.parentMonthPlanId)===String(plan.id)&&w.repeat==='daily');if(!exists){st.weekPlans.unshift({id:uid('wp'),title:g.repeatDaily,due:firstDay,dueEnd:monthEnd,repeat:'daily',doneDays:{},weekStart:getWeekStart(firstDay),weekEnd:addDays(getWeekStart(firstDay),6),month:plan.month,parentMonthPlanId:plan.id,parentYearPlanId:f.elements.parentYearPlanId?.value||f.elements.parentYearPlan?.value||plan.parentYearPlanId||'',category:plan.category||'重点冲刺',status:'进行中',progress:0,done:false});createdCount++;}}}else{plan.title=rawTitle;plan.due=isEmptyDue?'/':rawDue;plan.month=targetMonth;}plan.category=f.elements.category?.value.trim()||plan.category;const progField=f.elements.progress;if(progField){const prog=parseInt(progField.value,10);if(!isNaN(prog))plan.progress=Math.max(0,Math.min(100,prog));}plan.status=plan.progress>=100?'已达成':'进行中';plan.parentYearPlanId=f.elements.parentYearPlanId?.value||f.elements.parentYearPlan?.value||'';st.editingMonthPlanId=null;save();drawKeep();toast(createdCount>0?`月度计划已更新，并补全 ${createdCount} 项日程 ✨`:'月度计划已更新 ✨')}return}else if(f.dataset.form==='week-plan-group-edit'){const ids=String(f.dataset.groupIds||'').split(',').filter(Boolean);const newTitle=String(f.elements.title?.value||'').trim();if(!newTitle){toast('日程名称不能为空');return;}const items=(st.weekPlans||[]).filter((w:any)=>ids.includes(w.id));if(!items.length){editingMonthSchedGroupKey=null;drawKeep();return;}const gid=items.find((x:any)=>x.groupId)?.groupId||uid('grp');const rawStart=String(f.elements.dueStart?.value||'').trim();const rawEnd=String(f.elements.dueEnd?.value||'').trim();let dStart=parsePlanDateText(rawStart,'');let dEnd=parsePlanDateText(rawEnd,'');if(dStart&&dEnd&&dStart>dEnd){const tmp=dStart;dStart=dEnd;dEnd=tmp;}let trimmedCount=0;for(const item of items){item.groupId=gid;item.title=newTitle;if(dStart&&dEnd&&(item.due<dStart||item.due>dEnd)){moveToTrash('weekPlan',item.id,'周期调整',false);trimmedCount++;}}const oldKey=f.dataset.groupKey||'';if(oldKey)expandedMonthScheduleGroups.delete(oldKey);expandedMonthScheduleGroups.add(`group::gid::${gid}`);editingMonthSchedGroupKey=null;save();drawKeep();toast(trimmedCount>0?`已同步修改组内日程，并按新周期移除 ${trimmedCount} 天 ✨`:'已同步更新该组全部日程 ✨');return}else if(f.dataset.form==='week-plan'){const rawTitle=f.elements.title.value.trim();if(!rawTitle)return;const parsedTime=extractScheduleTimeRange(rawTitle);let finalTitle=parsedTime.timeStart?(parsedTime.text||rawTitle):rawTitle;const baseDue=f.elements.due?.value||day(0);const parsedDate=parseNaturalDateAndTitle(finalTitle,baseDue);const due=(parsedDate.hasExplicitDate&&parsedDate.due)?parsedDate.due:baseDue;if(parsedDate.hasExplicitDate&&parsedDate.title)finalTitle=parsedDate.title;const weekStart=getWeekStart(due),month=due.slice(0,7),category=f.elements.category?.value.trim()||'重点聚焦',parentMonthPlanId=f.elements.parentMonthPlanId?.value||(st.monthPlans||[]).find((m:any)=>m.month===month)?.id||'',parentYearPlanId=(st.monthPlans||[]).find((m:any)=>m.id===parentMonthPlanId)?.parentYearPlanId||'';if(!st.weekPlans)st.weekPlans=[];st.weekPlans.unshift({id:uid('wp'),title:finalTitle,due,timeStart:parsedTime.timeStart,timeEnd:parsedTime.timeEnd,weekStart,weekEnd:addDays(weekStart,6),month,parentMonthPlanId,parentYearPlanId,category,status:'进行中',progress:0,done:false});st.prefillWeekPlan=null;save();drawKeep();toast('周计划已添加 ✨')}else if(f.dataset.form==='week-plan-edit'){const id=f.dataset.weekId;const plan=(st.weekPlans||[]).find((p:any)=>p.id===id);if(plan){const rawTitle=f.elements.title.value.trim();if(!rawTitle){toast('日程内容不能为空');return}const parsedTime=extractScheduleTimeRange(rawTitle);let finalTitle=rawTitle;if(parsedTime.timeStart){plan.timeStart=parsedTime.timeStart;if(parsedTime.timeEnd)plan.timeEnd=parsedTime.timeEnd;else delete plan.timeEnd;finalTitle=parsedTime.text||rawTitle;}let targetDue=parsePlanDateText(f.elements.due?.value||'',plan.due)||plan.due;const parsedDate=parseNaturalDateAndTitle(finalTitle,targetDue);if(parsedDate.hasExplicitDate&&parsedDate.due){targetDue=parsedDate.due;finalTitle=parsedDate.title||finalTitle;}plan.title=finalTitle.replace(/^[，,、；;：:\s]+|[，,、；;：:\s]+$/g,'').trim()||rawTitle;plan.due=targetDue;plan.weekStart=getWeekStart(plan.due);plan.weekEnd=addDays(plan.weekStart,6);plan.month=plan.due.slice(0,7);plan.category=f.elements.category?.value.trim()||plan.category;const goalField=f.elements.parentMonthPlanId;if(goalField)plan.parentMonthPlanId=goalField.value||'';plan.parentYearPlanId=(st.monthPlans||[]).find((m:any)=>m.id===plan.parentMonthPlanId)?.parentYearPlanId||'';st.editingWeekPlanId=null;save();drawKeep();toast('周计划安排已更新 ✨')}return}else if(f.dataset.form==='month-quick-schedule'){const titleRaw=f.elements.title.value.trim();const dueRaw=f.elements.due?.value?.trim()||f.elements.dueText?.value?.trim()||'';if(!titleRaw)return;const curMonth=st.selectedMonth||day(0).slice(0,7);const parentGoalId=st.selectedMonthGoalId||'';const defaultMonthDue = (curMonth === day(0).slice(0, 7)) ? day(0) : `${curMonth}-01`;const initialDue=dueRaw||defaultMonthDue;const batch=parseBatchScheduleFromText(titleRaw,curMonth,parentGoalId,initialDue);st.weekPlans=st.weekPlans||[];if(batch.length>0){for(const sched of batch){if(!String(sched.title||'').trim())continue;const finalDue=dueRaw||sched.due||defaultMonthDue;st.weekPlans.unshift({id:uid('wp'),title:sched.title,due:finalDue,dueEnd:sched.dueEnd,timeStart:sched.timeStart,timeEnd:sched.timeEnd,weekStart:getWeekStart(finalDue),weekEnd:addDays(getWeekStart(finalDue),6),month:finalDue.slice(0,7),parentMonthPlanId:parentGoalId||'',parentYearPlanId:(st.monthPlans||[]).find((m:any)=>m.id===parentGoalId)?.parentYearPlanId||'',category:'月度日程',status:'进行中',progress:0,done:false});}f.reset();save();drawKeep();toast(batch.length>1?`已智能生成 ${batch.length} 项日程 ✨`:`日程【${batch[0].title}】已添加 ✨`);}else{st.weekPlans.unshift({id:uid('wp'),title:titleRaw,due:initialDue,weekStart:getWeekStart(initialDue),weekEnd:addDays(getWeekStart(initialDue),6),month:curMonth,parentMonthPlanId:parentGoalId||'',parentYearPlanId:(st.monthPlans||[]).find((m:any)=>m.id===parentGoalId)?.parentYearPlanId||'',category:'月度日程',status:'进行中',progress:0,done:false});f.reset();save();drawKeep();toast(`日程【${titleRaw}】已添加 ✨`);}return}else if(f.dataset.form==='week-tab-quick'){const titleRaw=f.elements.title.value.trim();const parentGoalId=f.elements.parentMonthPlanId?.value||'';const dueVal=f.elements.due?.value||day(0);if(!titleRaw)return;const curMonth=dueVal.slice(0,7);const batch=parseBatchScheduleFromText(titleRaw,curMonth,parentGoalId,dueVal);st.weekPlans=st.weekPlans||[];if(batch.length>0){for(const sched of batch){const targetDue=sched.due||dueVal;st.weekPlans.unshift({id:uid('wp'),title:sched.title,due:targetDue,dueEnd:sched.dueEnd,timeStart:sched.timeStart,timeEnd:sched.timeEnd,weekStart:getWeekStart(targetDue),weekEnd:addDays(getWeekStart(targetDue),6),month:targetDue.slice(0,7),parentMonthPlanId:parentGoalId||'',parentYearPlanId:(st.monthPlans||[]).find((m:any)=>m.id===parentGoalId)?.parentYearPlanId||'',category:'重点聚焦',status:'进行中',progress:0,done:false});}}else{st.weekPlans.unshift({id:uid('wp'),title:titleRaw,due:dueVal,weekStart:getWeekStart(dueVal),weekEnd:addDays(getWeekStart(dueVal),6),month:curMonth,parentMonthPlanId:parentGoalId||'',parentYearPlanId:(st.monthPlans||[]).find((m:any)=>m.id===parentGoalId)?.parentYearPlanId||'',category:'重点聚焦',status:'进行中',progress:0,done:false});}f.reset();st.weekQuickAddDate=null;save();drawKeep();toast('已加入周计划 ✨');return}else if(f.dataset.form==='month-goal-quick'){const title=f.elements.title.value.trim();const category=f.elements.category?.value||'重点冲刺';const dueRaw=f.elements.due?.value?.trim()||'暂无截止日期';const parentYearPlanId=f.elements.parentYearPlanId?.value||st.prefillMonthPlan?.parentYearPlanId||'';const curMonth=st.selectedMonth||day(0).slice(0,7);if(!title)return;const parsed=parseMonthGoalEntry(title,curMonth,dueRaw&&dueRaw!=='本月末'&&dueRaw!=='暂无截止日期'?{dueText:dueRaw}:undefined);st.monthPlans=st.monthPlans||[];const movedMonths=new Set<string>();if(parsed.goals.length>0){for(const g of parsed.goals){
              // 「每月读100章」→ 全年 12 个月各一条月目标；「每天读4章」→ 每月一条每日重复日程
              if(g.repeatMonthly){
                const year=curMonth.slice(0,4);
                st.weekPlans=st.weekPlans||[];
                for(let mth=1;mth<=12;mth++){
                  const mm=`${year}-${String(mth).padStart(2,'0')}`;
                  const lastD=new Date(Number(year),mth,0).getDate();
                  const mid=uid('mp');
                  st.monthPlans.unshift({id:mid,month:mm,title:g.title,category,status:'进行中',progress:0,due:`${mm}-${String(lastD).padStart(2,'0')}`,parentYearPlanId});
                  if(g.repeatDaily){
                    st.weekPlans.unshift({id:uid('wp'),title:g.repeatDaily,due:`${mm}-01`,dueEnd:`${mm}-${String(lastD).padStart(2,'0')}`,repeat:'daily',weekStart:getWeekStart(`${mm}-01`),weekEnd:addDays(getWeekStart(`${mm}-01`),6),month:mm,parentMonthPlanId:mid,parentYearPlanId,category,status:'进行中',progress:0,done:false});
                  }
                }
                continue;
              }
              const goalId=uid('mp');const goalMonth=(g.schedules&&g.schedules.length>0)?g.schedules[0].due.slice(0,7):curMonth;if(goalMonth!==curMonth)movedMonths.add(goalMonth);const targetDue=(dueRaw&&dueRaw!=='本月末'&&dueRaw!=='暂无截止日期')?dueRaw.replace(/^截止\s*/,'').trim():(g.due||'暂无截止日期');st.monthPlans.unshift({id:goalId,month:goalMonth,title:g.title,category,status:'进行中',progress:0,due:targetDue,parentYearPlanId});if(g.schedules&&g.schedules.length>0){st.weekPlans=st.weekPlans||[];for(const s of g.schedules){st.weekPlans.unshift({id:uid('wp'),title:s.title,due:s.due,dueEnd:s.dueEnd,timeStart:s.timeStart,timeEnd:s.timeEnd,weekStart:getWeekStart(s.due),weekEnd:addDays(getWeekStart(s.due),6),month:s.due.slice(0,7),parentMonthPlanId:goalId,parentYearPlanId,category,status:'进行中',progress:0,done:false});}}}}else{st.monthPlans.unshift({id:uid('mp'),month:curMonth,title,category,status:'进行中',progress:0,due:dueRaw,parentYearPlanId});}st.prefillMonthPlan=null;st.monthGoalModalOpen=false;try{f.reset()}catch(_){}save();drawKeep();toast(movedMonths.size>0?`已放到 ${[...movedMonths].map((m:string)=>Number(m.slice(5))+' 月').join('、')} 的月计划 ✨`:'月度目标已确立 ✨');return}else if(f.dataset.form==='week-plan-edit'){const id=f.dataset.weekId;const plan=(st.weekPlans||[]).find((p:any)=>p.id===id);if(plan){const rawTitle=f.elements.title?.value.trim();if(!rawTitle){toast('日程内容不能为空');return}const oldDue=String(plan.due||'').slice(0,10);const inputDue=String(f.elements.due?.value||'').slice(0,10);const parsedDate=parseNaturalDateAndTitle(rawTitle,day(0));const manualDueChanged=Boolean(inputDue&&inputDue!==oldDue);const nextDue=manualDueChanged?inputDue:(parsedDate.hasExplicitDate&&parsedDate.due?parsedDate.due:(inputDue||oldDue));plan.title=parsedDate.title||rawTitle;if(nextDue){plan.due=nextDue;const ws=getWeekStart(plan.due);plan.weekStart=ws;plan.weekEnd=addDays(ws,6);plan.month=plan.due.slice(0,7);}if(f.elements.parentMonthPlanId)plan.parentMonthPlanId=f.elements.parentMonthPlanId.value;syncWeekPlanToTask(plan);st.editingWeekPlanId=null;save();drawKeep();toast('周计划已更新 ✨')}return}});
rootEl.addEventListener('change',e=>{let t=e.target as any;if(t.matches('[data-quadrant-toggle]')){
  const qid=t.dataset.quadrantToggle;
  const item=(st.quadrantItems||[]).find((x:any)=>String(x.id)===String(qid));
  if(item){
    item.done=!!t.checked;
    item.updatedAt=Date.now();
    if(item.linkedTaskId){
      const linkedTask=(st.tasks||[]).find((x:any)=>String(x?.id)===String(item.linkedTaskId));
      if(linkedTask && !!linkedTask.done !== item.done){
        linkedTask.done=item.done;
        linkedTask.updatedAt=Date.now();
        syncTaskToWeekPlan(linkedTask);
      }
    }
    save();if(!refreshQuadrantUi())drawKeep();
  }
  return;
}
if(t.matches('[data-toggle-week-plan-group]')){
  const ids=String(t.dataset.toggleWeekPlanGroup||'').split(',').filter(Boolean);
  if(ids.length){
    for(const wid of ids){
      const item=(st.weekPlans||[]).find((x:any)=>String(x.id)===wid);
      if(item){item.done=t.checked;item.progress=item.done?100:0;item.status=item.done?'已达成':'进行中';}
    }
    save();drawKeep();
    toast(t.checked?`已勾选完成全部 ${ids.length} 天日程 ✓`:`已将 ${ids.length} 天日程恢复为待办`);
  }
  return;
}if(t.matches('[data-toggle-week-plan]')){
  const id=t.dataset.toggleWeekPlan;
  const date=t.dataset.weekPlanDate||'';
  const item=(st.weekPlans||[]).find((x:any)=>x.id===id);
  if(item){
    // 每日重复或跨天日程：展开后按天勾选，其它天不受影响
    if((item.repeat==='daily'||(item.dueEnd&&item.dueEnd>item.due))&&date){
      item.doneDays=item.doneDays||{};
      if(t.checked)item.doneDays[date]=true;else delete item.doneDays[date];
      const total=item.repeat==='daily'?dailyRepeatDays(item):Math.max(1,Math.round((new Date(`${item.dueEnd}T12:00:00`).getTime()-new Date(`${item.due}T12:00:00`).getTime())/86400000)+1);
      const doneN=Object.keys(item.doneDays).filter((k:string)=>item.doneDays[k]).length;
      item.done=total>0&&doneN>=total;
      item.progress=total?Math.round(doneN/total*100):0;
      item.status=item.done?'已达成':'进行中';
      save();drawKeep();
      toast(t.checked?`${date.slice(5)} · ${item.title} 已完成 ✓`:`${date.slice(5)} · ${item.title} 已改回待办`);
      return;
    }
    item.done=t.checked;item.progress=item.done?100:0;item.status=item.done?'已达成':'进行中';
    syncWeekPlanToTask(item);
    save();drawKeep();toast(item.done?'日程已完成 ✓':'日程恢复为待办')
  }
  return}if(t.matches('.capture-tag-select')){st.selectedCaptureTag=t.value;save();return}if(t.matches('[data-trash-select]')){const id=t.dataset.trashSelect;const selected=new Set<string>(st.trashSelection||[]);if(t.checked)selected.add(id);else selected.delete(id);st.trashSelection=[...selected];save();syncTrashSelectionUI();return}if(t.id==='skinSelect'){st.skin=t.value;save();rootEl.dataset.skin=st.skin==='auto'?st.layout:st.skin;rootEl.dataset.mixed=st.skin!=='auto'&&st.skin!==st.layout?'1':'0';toast(st.skin==='auto'?'已恢复布局配套视觉':'已统一更新整个工作区视觉 · 结构未改变')}else if(t.matches('[data-task]')){let o=st.tasks.find(x=>x.id===t.dataset.task);if(o){o.done=t.checked;syncTaskToWeekPlan(o);syncTaskToQuadrant(o);save();drawKeep()}}else if(t.id==='jsonImport'){let file=t.files[0];if(!file)return;if(file.size>5e6){toast('JSON 文件过大');return}const reader=new FileReader();reader.onload=async ()=>{try{const v=JSON.parse(String(reader.result||''));if(!Array.isArray(v.tasks)||!Array.isArray(v.notes)||!Array.isArray(v.projects))throw Error('不是 iStarry 数据备份');if(v.tasks.length>10000||v.notes.length>10000||v.projects.length>10000)throw Error('内容超出演示限制');const ok = await retroConfirm({title:'导入数据备份',badge:'覆盖导入',items:['导入会覆盖当前演示与自增内容','建议在导入前先导出备份'],question:'确认从所选文件导入并覆盖吗？',confirmText:'✦ 确认导入',cancelText:'取消',danger:true});if(!ok)return;st={...seed(),...v,layout:layouts.some(x=>x.id===v.layout)?v.layout:'pixel',skin:['auto',...layouts.map(x=>x.id)].includes(v.skin)?v.skin:'auto',timer:{...seed().timer,...v.timer},canvas:{...seed().canvas,...v.canvas},page:v.page==='notes'?'capture':(PAGE_META[v.page]?v.page:'home'),captureFilter:v.page==='notes'?'studio':(v.captureFilter||'all'),projectDraft:{title:'',description:''}};exposedState=st;save();draw();toast('数据已导入')}catch(err){toast(err.message||'导入失败')}};reader.readAsText(file)}});
rootEl.addEventListener('change',e=>{
  const el = e.target as HTMLInputElement;
  if(el.id==='skinSelect') rootEl.parentElement?.setAttribute('data-riyue-theme',rootEl.dataset.skin);
});
rootEl.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&st.captureModalMode){st.captureModalMode=null;st.editingCaptureId=null;save();drawKeep();return}
  if(e.key==='Escape'&&st.editingWeekPlanId){st.editingWeekPlanId=null;save();drawKeep();return}
  if(e.key==='Enter'&&(e.target as HTMLElement).matches('.wt-inline-input')){
    e.preventDefault();
    const row=(e.target as HTMLElement).closest('tr');
    row?.querySelector<HTMLButtonElement>('[data-save-week-plan]')?.click();
    return;
  }
  const unhideCard = (e.target as HTMLElement).closest<HTMLElement>('[data-unhide-capture], [data-unhide-task]');
  if (unhideCard && e.target === unhideCard && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    unhideCard.click();
    return;
  }
  const card=(e.target as HTMLElement).closest<HTMLElement>('.capture-compact-card[data-capture-id]');
  if(card && e.target===card && (e.key==='Enter' || e.key===' ')){
    e.preventDefault();
    card.click();
  }
});
// 统一 glowSelect 下拉组件：弹出菜单挂至 document.body 顶层门户定位，绝不被任何滚动卡片裁切
let hasOpenCustomDropdown = false;
let activeDropdownMenu: HTMLElement | null = null;
let activeDropdownWrap: HTMLElement | null = null;
let activeDropdownToggle: HTMLElement | null = null;

function closeCustomDropdowns(): void {
  if (activeDropdownMenu) {
    const menu = activeDropdownMenu;
    const wrap = activeDropdownWrap;
    menu.classList.add('is-hidden');
    menu.classList.remove('glow-select-portal-menu', 'istarry-v5-root', 'is-menu-up');
    menu.removeAttribute('data-skin');
    ['position', 'top', 'left', 'width', 'min-width', 'right', 'bottom', 'max-height', 'z-index'].forEach(prop => menu.style.removeProperty(prop));
    if (wrap && wrap.isConnected) {
      wrap.appendChild(menu);
    } else {
      menu.remove();
    }
  }
  activeDropdownToggle?.setAttribute('aria-expanded', 'false');
  activeDropdownMenu = null;
  activeDropdownWrap = null;
  activeDropdownToggle = null;
  if (!hasOpenCustomDropdown) return;
  const openMenus = rootEl.querySelectorAll('.custom-dropdown-menu:not(.is-hidden)');
  openMenus.forEach(el => el.classList.add('is-hidden'));
  document.querySelectorAll('.glow-select-portal-menu').forEach(el => el.remove());
  rootEl.querySelectorAll('[data-toggle-year-goal-dd][aria-expanded="true"]').forEach(el => el.setAttribute('aria-expanded', 'false'));
  hasOpenCustomDropdown = false;
}

function placeCustomDropdown(toggle: HTMLElement, menu: HTMLElement, wrap: HTMLElement): void {
  const skin = rootEl.getAttribute('data-skin') || 'pixel';
  menu.classList.remove('is-menu-up', 'is-hidden');
  menu.classList.add('glow-select-portal-menu', 'istarry-v5-root');
  menu.dataset.skin = skin;
  document.body.appendChild(menu);

  const rect = toggle.getBoundingClientRect();
  const margin = 12;
  const maxMenuH = 260;
  const menuW = Math.min(Math.max(Math.round(rect.width), 240), window.innerWidth - margin * 2);

  setCssPropImportant(menu, 'position', 'fixed', 'important');
  setCssPropImportant(menu, 'z-index', '2147483000', 'important');
  menu.style.setProperty('width', `${menuW}px`, 'important');
  menu.style.setProperty('min-width', `${menuW}px`, 'important');
  setCssPropImportant(menu, 'right', 'auto', 'important');
  setCssPropImportant(menu, 'bottom', 'auto', 'important');
  menu.style.setProperty('max-height', `${maxMenuH}px`, 'important');

  const measuredH = Math.min(Math.max(menu.scrollHeight + 12, 48), maxMenuH);
  const left = Math.max(margin, Math.min(Math.round(rect.left), window.innerWidth - menuW - margin));
  const spaceBelow = window.innerHeight - rect.bottom - margin;
  const spaceAbove = rect.top - margin;

  let top: number;
  let finalMaxH = maxMenuH;
  if (spaceBelow >= measuredH + 5 || spaceBelow >= spaceAbove) {
    finalMaxH = Math.max(120, Math.min(maxMenuH, Math.floor(spaceBelow - 5)));
    top = Math.round(rect.bottom + 5);
  } else {
    finalMaxH = Math.max(120, Math.min(maxMenuH, Math.floor(spaceAbove - 5)));
    const visualH = Math.min(measuredH, finalMaxH);
    top = Math.max(margin, Math.round(rect.top - visualH - 5));
    menu.classList.add('is-menu-up');
  }

  menu.style.setProperty('left', `${left}px`, 'important');
  menu.style.setProperty('top', `${top}px`, 'important');
  menu.style.setProperty('max-height', `${finalMaxH}px`, 'important');

  activeDropdownMenu = menu;
  activeDropdownWrap = wrap;
  activeDropdownToggle = toggle;
}

const onDocumentDropdownClick = (e: MouseEvent) => {
  if (!hasOpenCustomDropdown || !activeDropdownMenu) return;
  const target = e.target as HTMLElement | null;
  if (!target) return;
  const option = target.closest<HTMLElement>('[data-select-year-goal]');
  if (option && activeDropdownMenu.contains(option)) {
    const wrap = activeDropdownWrap;
    const value = option.dataset.selectYearGoal || '';
    const label = (option.textContent || '').trim() || (wrap?.querySelector<HTMLElement>('.custom-dropdown-val')?.textContent || '').trim();
    const fieldName = wrap?.dataset.ddName || 'parentYearPlanId';
    const scope = wrap?.closest('form, tr, .week-desk-v4-task') || wrap?.parentElement;
    const hidden = scope?.querySelector<HTMLInputElement>(`input[name="${fieldName}"], input[data-edit-field="${fieldName}"]`);
    if (hidden) hidden.value = value;
    if (fieldName === 'quadrant' && isValidQuadrantKey(value)) st.quadrantDraftTarget = value;
    if (fieldName === 'category' && scope?.matches?.('form[data-form="finance-add"]')) st.financeDraftCategory = value;
    if (fieldName === 'account' && scope?.matches?.('form[data-form="finance-add"]')) st.financeDraftAccount = value;
    activeDropdownMenu.querySelectorAll('.custom-dropdown-opt').forEach(el => el.classList.toggle('active', el === option));
    const valueEl = wrap?.querySelector<HTMLElement>('.custom-dropdown-val');
    if (valueEl) valueEl.textContent = label;
    closeCustomDropdowns();
    e.preventDefault();
    e.stopPropagation();
    return;
  }
  if (activeDropdownMenu.contains(target)) return;
  if (activeDropdownToggle && activeDropdownToggle.contains(target)) return;
  closeCustomDropdowns();
};
document.addEventListener('click', onDocumentDropdownClick, true);
let lastCustomDropdownOpenAt = 0;
const onCustomDropdownScroll = (e?: Event) => {
  // 触屏端（平板/手机）在下拉选项内滑动或触发外层回弹滚动时绝不自动收起，仅在选中或点外部时关闭
  if (document.body.classList.contains('sb-tablet-mode') || document.body.classList.contains('sb-phone-mode')) return;
  const t = e?.target as HTMLElement | null;
  if (t?.closest?.('.custom-dropdown-menu')) return;
  if (Date.now() - lastCustomDropdownOpenAt < 450) return;
  closeCustomDropdowns();
};
window.addEventListener('scroll', onCustomDropdownScroll, { capture: true, passive: true });
window.addEventListener('resize', onCustomDropdownScroll, { passive: true });
rootEl.addEventListener('click', (e: MouseEvent) => {
  const target = e.target as HTMLElement;
  if (document.body.classList.contains('sb-tablet-mode') || document.body.classList.contains('sb-phone-mode')) {
    const quickForm = target?.closest<HTMLFormElement>('form[data-form="week-tab-quick"]');
    if (quickForm) {
      e.preventDefault();
      e.stopPropagation();
      closeCustomDropdowns();
      const dueVal = quickForm.querySelector<HTMLInputElement>('input[name="due"]')?.value || day(0);
      openTouchWeekPlanCreateSheet(dueVal);
      return;
    }
    const monthSchedQuick = target?.closest<HTMLFormElement>('form[data-form="month-quick-schedule"]');
    if (monthSchedQuick) {
      e.preventDefault();
      e.stopPropagation();
      closeCustomDropdowns();
      const curMonth = st.selectedMonth || day(0).slice(0, 7);
      const defaultDue = curMonth === day(0).slice(0, 7) ? day(0) : `${curMonth}-01`;
      openTouchWeekPlanCreateSheet(defaultDue);
      return;
    }
    const monthGoalQuick = target?.closest<HTMLFormElement>('form[data-form="month-goal-quick"]');
    if (monthGoalQuick) {
      e.preventDefault();
      e.stopPropagation();
      openTouchMonthPlanSheet();
      return;
    }
  }
  const toggle = target?.closest<HTMLElement>('[data-toggle-year-goal-dd]');
  if (toggle) {
    const wrap = toggle.closest<HTMLElement>('.custom-dropdown-wrap');
    const wasSameToggle = activeDropdownToggle === toggle && hasOpenCustomDropdown;
    closeCustomDropdowns();
    const menu = wrap?.querySelector<HTMLElement>('.custom-dropdown-menu');
    if (wrap && menu && !wasSameToggle) {
      toggle.setAttribute('aria-expanded', 'true');
      placeCustomDropdown(toggle, menu, wrap);
      lastCustomDropdownOpenAt = Date.now();
      hasOpenCustomDropdown = true;
    }
    e.preventDefault();
    e.stopPropagation();
    return;
  }
  const option = target?.closest<HTMLElement>('[data-select-year-goal]');
  if (option) {
    const wrap = option.closest<HTMLElement>('.custom-dropdown-wrap');
    const value = option.dataset.selectYearGoal || '';
    const label = (option.textContent || '').trim() || (wrap?.querySelector<HTMLElement>('.custom-dropdown-val')?.textContent || '').trim();
    const fieldName = wrap?.dataset.ddName || 'parentYearPlanId';
    const scope = wrap?.closest('form, tr, .week-desk-v4-task') || wrap?.parentElement;
    const hidden = scope?.querySelector<HTMLInputElement>(`input[name="${fieldName}"], input[data-edit-field="${fieldName}"]`);
    if (hidden) hidden.value = value;
    if (fieldName === 'quadrant' && isValidQuadrantKey(value)) st.quadrantDraftTarget = value;
    if (fieldName === 'category' && scope?.matches?.('form[data-form="finance-add"]')) st.financeDraftCategory = value;
    if (fieldName === 'account' && scope?.matches?.('form[data-form="finance-add"]')) st.financeDraftAccount = value;
    wrap?.querySelectorAll('.custom-dropdown-opt').forEach(el => el.classList.toggle('active', el === option));
    const valueEl = wrap?.querySelector<HTMLElement>('.custom-dropdown-val');
    if (valueEl) valueEl.textContent = label;
    wrap?.querySelector('.custom-dropdown-menu')?.classList.add('is-hidden');
    wrap?.querySelector('[data-toggle-year-goal-dd]')?.setAttribute('aria-expanded', 'false');
    hasOpenCustomDropdown = false;
    e.preventDefault();
    e.stopPropagation();
    return;
  }
  // 点别处收起已展开的自定义下拉
  closeCustomDropdowns();
}, true);

/**
 * 把用户手打的日期文案（明天 / 11-15 / 15号 / 2026-11-12）解析成 YYYY-MM-DD
 * 解析不出来就返回空串，交给调用方保留原值。
 */
function parsePlanDateText(text: string, base?: string): string {
  const raw = String(text || '').trim();
  if (!raw) return '';
  const parsed = parseNaturalDateAndTitle(raw, base || day(0));
  return parsed.hasExplicitDate ? parsed.due : '';
}

// 工具栏按钮不抢焦点：否则点完格式按钮，稿纸里的选区被折叠，命令就"有时生效有时落空"
// 仅拦截 button 本身，避免干扰平板/手机端吸顶工具栏的横向触摸滑动
// 按住 Command(⌘) / Ctrl / Alt(Option) 键在正文里拖拽或双击选择新内容时，保留之前已选区域实现 Word 式不连续多选
rootEl.addEventListener('mousedown', (e: MouseEvent) => {
  const target = e.target as HTMLElement | null;
  if (target?.closest?.('.studio-markdown-toolbar button, .studio-color-palette, .studio-context-menu')) {
    e.preventDefault();
    return;
  }
  const editorBody = target?.closest?.('.studio-paper-body.studio-live-editor') as HTMLElement | null;
  if (editorBody && e.button === 0) {
    if (e.metaKey || e.ctrlKey || e.altKey) {
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0 && !sel.isCollapsed) {
        addRangeToStudioMulti(editorBody, sel.getRangeAt(0));
      }
    } else {
      clearStudioMultiSelection();
    }
  } else if (studioMultiRanges.length > 0) {
    // 点到标题栏或编辑器外部空白处时同步清空多选高亮，避免残留紫色选块
    clearStudioMultiSelection();
  }
}, true);
// 格式刷：选好目标文字松手即套用；若直接点中正文里的 ☐ / ☑ 勾选框则原地切换打勾状态
rootEl.addEventListener('mouseup', (e: MouseEvent) => {
  applyStudioFormatPainterToSelection();
  if (e.button !== 0 || e.altKey || e.metaKey || e.ctrlKey) return;
  const editorBody = (e.target as HTMLElement | null)?.closest?.('.studio-paper-body.studio-live-editor') as HTMLElement | null;
  if (!editorBody) return;
  const sel = window.getSelection();
  if (!sel || !sel.isCollapsed) return;
  try {
    const caretRange = (document as any).caretRangeFromPoint?.(e.clientX, e.clientY) as Range | null;
    if (!caretRange || caretRange.startContainer.nodeType !== Node.TEXT_NODE) return;
    const tn = caretRange.startContainer as Text;
    if (!editorBody.contains(tn)) return;
    const txt = tn.nodeValue || '';
    const off = caretRange.startOffset;
    const idx = (txt[off] === '☐' || txt[off] === '☑')
      ? off
      : ((off > 0 && (txt[off - 1] === '☐' || txt[off - 1] === '☑')) ? off - 1 : -1);
    if (idx < 0) return;
    studioSeedHistory(editorBody);
    const nextChar = txt[idx] === '☐' ? '☑' : '☐';
    tn.nodeValue = txt.slice(0, idx) + nextChar + txt.slice(idx + 1);
    const after = document.createRange();
    after.setStart(tn, Math.min(tn.length, idx + 1));
    after.collapse(true);
    sel.removeAllRanges();
    sel.addRange(after);
    studioPushHistory(editorBody);
    editorBody.dispatchEvent(new Event('input', { bubbles: true }));
  } catch (_) {}
});
// 日程日期输入：手打日期即时识别，失焦/回车后归一回 YYYY-MM-DD
rootEl.addEventListener('change', (e: Event) => {
  const fi = (e.target as HTMLElement)?.closest?.('[data-focus-file-input]') as HTMLInputElement | null;
  if (fi && fi.files && fi.files[0]) {
    const file = fi.files[0];
    if (file.size > 8 * 1024 * 1024) {
      toast('所选图片大于 8MB，请选择较小的图片');
      return;
    }
    const reader = new FileReader();
    reader.onload = (re) => {
      const dataUrl = re.target?.result as string;
      if (dataUrl) {
        st.customFocusImg = dataUrl;
        save();
        drawKeep();
        toast('✦ 本地图片已成功替换为插图 ✨');
      }
    };
    reader.onerror = () => {
      toast('读取本地图片失败，请重试');
    };
    reader.readAsDataURL(file);
    return;
  }
  const input = (e.target as HTMLElement)?.closest?.('.plan-date-input') as HTMLInputElement | null;
  if (!input) return;
  const parsed = parsePlanDateText(input.value, `${(st.selectedMonth || day(0)).slice(0, 7)}-01`);
  if (parsed) input.value = parsed;
});

let zhikuAiAutoSaveTimer: number | null = null;
rootEl.addEventListener('input', (e: Event) => {
  const field = e.target as HTMLElement;
  const aiForm = field?.closest?.('form[data-form="pref-zhiku-ai"]') as HTMLFormElement | null;
  if (aiForm && hostPlugin?.settings) {
    if (zhikuAiAutoSaveTimer !== null) window.clearTimeout(zhikuAiAutoSaveTimer);
    zhikuAiAutoSaveTimer = window.setTimeout(() => {
      zhikuAiAutoSaveTimer = null;
      const zs = hostPlugin.settings;
      if (!zs) return;
      const fd = new FormData(aiForm);
      zs.apiKey = String(fd.get('apiKey') || '').trim();
      zs.model = String(fd.get('model') || '').trim() || BACKEND_PRESETS[zs.backend as BackendKind]?.model || '';
      zs.baseUrl = String(fd.get('baseUrl') || '').trim() || BACKEND_PRESETS[zs.backend as BackendKind]?.baseUrl || '';
      zs.markdownExportDir = String(fd.get('markdownExportDir') || '').trim();
      zs.vaultNoteScopeDirs = String(fd.get('vaultNoteScopeDirs') || '').trim();
      zs.backendApiKeys = zs.backendApiKeys || {};
      zs.backendApiKeys[zs.backend as BackendKind] = zs.apiKey;
      void hostPlugin.saveSettings?.();
      const statusEl = rootEl.querySelector<HTMLElement>('#prefZhikuAiStatus');
      if (statusEl) {
        statusEl.textContent = '✓ 已自动保存';
        statusEl.className = 'pref-ai-test-status is-ok';
      }
    }, 350);
    return;
  }
  if (field?.hasAttribute?.('data-finance-search')) {
    const inp = field as HTMLInputElement;
    const pos = inp.selectionStart ?? inp.value.length;
    st.financeSearchQuery = inp.value;
    if (!refreshFinanceUi()) drawKeep();
    const nextInp = rootEl.querySelector<HTMLInputElement>('[data-finance-search]');
    if (nextInp) {
      nextInp.focus();
      try { nextInp.setSelectionRange(pos, pos); } catch (_) {}
    }
    return;
  }
  const noteId = field.getAttribute('data-studio-note');
  if (!noteId) return;
  e.stopImmediatePropagation();
  const note = (st.notes || []).find((item: any) => item.id === noteId);
  if (!note) return;
  if (field.hasAttribute('data-editor-title')) {
    note.title = (field as HTMLInputElement).value;
    note.titleAuto = false;
    const name = rootEl.querySelector<HTMLElement>('.capture-studio-item.is-selected .capture-studio-item-name');
    if (name) name.textContent = (field as HTMLInputElement).value || '未命名记录';
  } else {
    if (field.isContentEditable) {
      if (e.isTrusted && studioMultiRanges.length > 0) clearStudioMultiSelection();
      // 若正文已被删空但浏览器残留了带底色/高亮的空 span/div（如黄色竖条），立即彻底清干净
      const plainLeft = (field.textContent || '').replace(/[\u200B\uFEFF\u00A0]/g, '').trim();
      if (!plainLeft && !field.querySelector('img, hr, input[type="checkbox"], table')) {
        if (field.innerHTML !== '') field.replaceChildren();
      }
      scheduleStudioHistory(field);
      note.body = extractPreservedRichHtml(field);
    } else {
      note.body = (field as HTMLTextAreaElement).value;
    }
    if (note.titleAuto === true) {
      note.title = inferCaptureTitle(note.body);
      const titleField = rootEl.querySelector<HTMLInputElement>(`.studio-paper-title[data-studio-note="${noteId}"]`);
      if (titleField) titleField.value = note.title;
      const name = rootEl.querySelector<HTMLElement>('.capture-studio-item.is-selected .capture-studio-item-name');
      if (name) name.textContent = note.title;
    }
  }
  note.updated = Date.now();
  save();
  // 正文编辑时实时刷新字数统计（输入/粘贴/删除均触发 input）
  if (field.isContentEditable) {
    try { updateStudioWordCount(rootEl); } catch (_) {}
  }
}, true);
function isFullStudioEditorSelected(host: HTMLElement, sel: Selection | null): boolean {
  if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return false;
  const range = sel.getRangeAt(0);
  if (!host.contains(range.commonAncestorContainer)) return false;
  const beforeRange = document.createRange();
  beforeRange.selectNodeContents(host);
  beforeRange.setEnd(range.startContainer, range.startOffset);
  const afterRange = document.createRange();
  afterRange.selectNodeContents(host);
  afterRange.setStart(range.endContainer, range.endOffset);
  const beforeText = beforeRange.toString().replace(/[\u200B\uFEFF\s]/g, '');
  const afterText = afterRange.toString().replace(/[\u200B\uFEFF\s]/g, '');
  return beforeText.length === 0 && afterText.length === 0;
}

function clearStudioEditorCleanly(host: HTMLElement, sel: Selection): void {
  if (studioMultiRanges.length > 0) clearStudioMultiSelection();
  scheduleStudioHistory(host);
  host.replaceChildren();
  const caret = document.createRange();
  caret.setStart(host, 0);
  caret.collapse(true);
  sel.removeAllRanges();
  sel.addRange(caret);
}

// 全选后按 Backspace / Delete：O(1) 秒清并彻底去除高亮底色残留，支持 Cmd+Z 撤销
rootEl.addEventListener('keydown', (e: KeyboardEvent) => {
  if ((e.key !== 'Backspace' && e.key !== 'Delete') || e.isComposing || e.metaKey || e.ctrlKey || e.altKey) return;
  const host = (e.target as HTMLElement)?.closest?.('.studio-paper-body.studio-live-editor') as HTMLElement | null;
  if (!host) return;
  const sel = window.getSelection();
  if (!isFullStudioEditorSelected(host, sel) || !sel) return;
  e.preventDefault();
  clearStudioEditorCleanly(host, sel);
  host.dispatchEvent(new Event('input', { bubbles: true }));
});

// 全选后直接用中文输入法（IME）输入：在组合开始前先清空旧高亮节点，避免残留黄色空行
rootEl.addEventListener('compositionstart', (e: CompositionEvent) => {
  const host = (e.target as HTMLElement)?.closest?.('.studio-paper-body.studio-live-editor') as HTMLElement | null;
  if (!host) return;
  const sel = window.getSelection();
  if (!isFullStudioEditorSelected(host, sel) || !sel) return;
  clearStudioEditorCleanly(host, sel);
}, true);

// 全选后直接输入英文/数字/符号或粘贴替换：先清空旧高亮节点，再落入新文字
rootEl.addEventListener('beforeinput', (e: InputEvent) => {
  const host = (e.target as HTMLElement)?.closest?.('.studio-paper-body.studio-live-editor') as HTMLElement | null;
  if (!host) return;
  const t = e.inputType || '';
  if (t !== 'insertText' && t !== 'insertReplacementText' && t !== 'insertParagraph' && t !== 'insertLineBreak') return;
  const sel = window.getSelection();
  if (!isFullStudioEditorSelected(host, sel) || !sel) return;
  clearStudioEditorCleanly(host, sel);
}, true);
// 标题/引用段落按 Enter 时退出到普通段落（模仿 Word 的“回车接正文”，避免一路都是标题）
rootEl.addEventListener('keydown', (e: KeyboardEvent) => {
  if (e.key !== 'Enter' || e.isComposing || e.shiftKey) return;
  const host = (e.target as HTMLElement)?.closest?.('.studio-paper-body.studio-live-editor') as HTMLElement | null;
  if (!host) return;
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0 || !sel.isCollapsed) return;
  const range = sel.getRangeAt(0);
  const origin = (range.startContainer.nodeType === 1 ? range.startContainer : range.startContainer.parentElement) as HTMLElement | null;
  const block = origin?.closest('h1,h2,h3,h4,h5,h6,blockquote') as HTMLElement | null;
  if (!block || !host.contains(block)) return;
  const probe = document.createRange();
  probe.selectNodeContents(block);
  probe.setStart(range.startContainer, range.startOffset);
  if (probe.toString().trim() !== '') return; // 光标不在块尾则沿用默认换行
  e.preventDefault();
  const fresh = document.createElement('div');
  fresh.appendChild(document.createElement('br'));
  block.after(fresh);
  const caret = document.createRange();
  caret.setStart(fresh, 0);
  caret.collapse(true);
  sel.removeAllRanges();
  sel.addRange(caret);
  host.dispatchEvent(new Event('input', { bubbles: true }));
}, true);
// 稿纸键盘快捷键（对齐 Word 习惯）：⌘/Ctrl + B/I/U/Z/Y、⇧⌘ + X/H/7/8/9、⌘\ 清格式、⇧⌘V 纯文本粘贴
// 注册在 window 捕获阶段：Obsidian 自身的全局快捷键在 document 阶段就 stopPropagation，挂在 rootEl 上会被吃掉
const onStudioShortcutKey = (e: KeyboardEvent) => {
  if (e.isComposing) return;
  const host = (e.target as HTMLElement)?.closest?.('.studio-paper-body.studio-live-editor') as HTMLElement | null;
  if (!host) return;
  if (e.key === 'Escape' && studioMultiRanges.length > 0) {
    clearStudioMultiSelection();
    return;
  }
  // 多选状态下按 Backspace / Delete：一次性删除全部选中片段并记入单步撤销
  if ((e.key === 'Backspace' || e.key === 'Delete') && !e.metaKey && !e.ctrlKey && !e.altKey) {
    const multi = getStudioMultiActiveRanges(host);
    if (multi.length > 1) {
      e.preventDefault();
      e.stopPropagation();
      studioSeedHistory(host);
      const bookmarks = multi.map(r => ({
        start: nodeOffsetToCharIndex(host, r.startContainer, r.startOffset),
        end: nodeOffsetToCharIndex(host, r.endContainer, r.endOffset),
      }));
      for (let i = bookmarks.length - 1; i >= 0; i--) {
        const liveRange = charOffsetsToRange(host, bookmarks[i].start, bookmarks[i].end);
        if (liveRange) {
          try { liveRange.deleteContents(); } catch (_) {}
        }
      }
      clearStudioMultiSelection();
      restoreStudioCaretTextOffset(host, bookmarks[0]?.start ?? 0);
      studioPushHistory(host);
      host.dispatchEvent(new Event('input', { bubbles: true }));
      syncStudioToolbarState();
      return;
    }
  }
  if (!(e.metaKey || e.ctrlKey)) return;
  const key = (e.key || '').toLowerCase();
  if (!e.shiftKey && !e.altKey && key === 'a') {
    clearStudioMultiSelection();
    return;
  }
  if (!e.shiftKey && !e.altKey && (key === 'c' || key === 'x') && getStudioMultiActiveRanges(host).length > 1) {
    e.preventDefault();
    e.stopPropagation();
    void runStudioEditorCommand(key === 'c' ? 'copy' : 'cut', host);
    return;
  }
  let cmd = '';
  if (e.shiftKey && !e.altKey) {
    if (key === 'v') { e.preventDefault(); e.stopPropagation(); void runStudioEditorCommand('pastePlain', host); return; }
    if (key === 'z') { e.preventDefault(); e.stopPropagation(); clearStudioMultiSelection(); if (!studioStepHistory(host, 1)) document.execCommand('redo', false); host.dispatchEvent(new Event('input', { bubbles: true })); syncStudioToolbarState(); return; }
    if (key === 'l') { e.preventDefault(); e.stopPropagation(); cmd = 'alignLeft'; }
    else if (key === 'e') { e.preventDefault(); e.stopPropagation(); cmd = 'alignCenter'; }
    else if (key === 'r') { e.preventDefault(); e.stopPropagation(); cmd = 'alignRight'; }
    if (key === '>' || key === '.') { e.preventDefault(); e.stopPropagation(); applyStudioFontStep(host, 1); host.dispatchEvent(new Event('input', { bubbles: true })); syncStudioToolbarState(); return; }
    if (key === '<' || key === ',') { e.preventDefault(); e.stopPropagation(); applyStudioFontStep(host, -1); host.dispatchEvent(new Event('input', { bubbles: true })); syncStudioToolbarState(); return; }
    if (key === 'x') cmd = 'strike';
    else if (key === 'h') cmd = 'highlight';
    else if (key === '7') cmd = 'ordered';
    else if (key === '8') cmd = 'list';
    else if (key === '9') cmd = 'quote';
  } else if (e.altKey && !e.shiftKey) {
    if (key === '1' || key === '2' || key === '3') cmd = 'heading';
  } else if (!e.altKey) {
    if (key === 'b') cmd = 'bold';
    else if (key === 'i') cmd = 'italic';
    else if (key === 'u') cmd = 'underline';
    else if (key === '\\') cmd = 'clear';
    else if (key === 'z') { e.preventDefault(); e.stopPropagation(); clearStudioMultiSelection(); if (!studioUndo(host)) document.execCommand('undo', false); host.dispatchEvent(new Event('input', { bubbles: true })); syncStudioToolbarState(); return; }
    else if (key === 'y') { e.preventDefault(); e.stopPropagation(); clearStudioMultiSelection(); if (!studioStepHistory(host, 1)) document.execCommand('redo', false); host.dispatchEvent(new Event('input', { bubbles: true })); syncStudioToolbarState(); return; }
  }
  if (!cmd) return;
  e.preventDefault();
  e.stopPropagation();
  applyStudioFormatLocal(cmd, host);
  host.dispatchEvent(new Event('input', { bubbles: true }));
  syncStudioToolbarState();
};
window.addEventListener('keydown', onStudioShortcutKey, true);
let studioSelSyncRaf = 0;
const onStudioSelectionChange = () => {
  if (studioSelSyncRaf) return;
  studioSelSyncRaf = window.requestAnimationFrame(() => {
    studioSelSyncRaf = 0;
    syncStudioToolbarState();
    if (studioMultiRanges.length > 0) syncStudioMultiHighlight();
  });
};
document.addEventListener('selectionchange', onStudioSelectionChange);

// 第一次把光标放进稿纸时播种撤销栈，保证第一次改格式也能撤销回原文
rootEl.addEventListener('input', (e: Event) => {
  const ta = (e.target as HTMLElement | null)?.closest?.('.annual-map-v4-editor textarea[name="target"]') as HTMLTextAreaElement | null;
  if (ta) {
    applyCssProps(ta, { "height": 'auto' });
    ta.style.height = `${Math.max(34, ta.scrollHeight)}px`;
  }
});
rootEl.addEventListener('focusin', (e: Event) => {
  const t = e.target as HTMLElement | null;
  const host = t?.closest?.('.studio-paper-body.studio-live-editor') as HTMLElement | null;
  if (host) studioSeedHistory(host);
  if (t && (document.body.classList.contains('sb-tablet-mode') || document.body.classList.contains('sb-phone-mode'))) {
    const quickForm = t.closest<HTMLFormElement>('form[data-form="week-tab-quick"], form[data-form="month-quick-schedule"], form[data-form="month-goal-quick"]');
    if (quickForm) {
      try { t.blur(); } catch (_) {}
      closeCustomDropdowns();
      if (quickForm.dataset.form === 'week-tab-quick') {
        const dueVal = quickForm.querySelector<HTMLInputElement>('input[name="due"]')?.value || day(0);
        openTouchWeekPlanCreateSheet(dueVal);
      } else if (quickForm.dataset.form === 'month-quick-schedule') {
        const curMonth = st.selectedMonth || day(0).slice(0, 7);
        const defaultDue = curMonth === day(0).slice(0, 7) ? day(0) : `${curMonth}-01`;
        openTouchWeekPlanCreateSheet(defaultDue);
      } else {
        openTouchMonthPlanSheet();
      }
    }
  }
}, true);

// 手稿库统一暖纸风快捷菜单（电脑/平板：暖纸浮层菜单；手机端：底部操作抽屉 Action Sheet）
let activeStudioNoteMenuCleanup: (() => void) | null = null;
function closeStudioNoteActionMenu() {
  if (activeStudioNoteMenuCleanup) {
    const fn = activeStudioNoteMenuCleanup;
    activeStudioNoteMenuCleanup = null;
    fn();
  }
}
function openHomeTaskActionMenu(taskId: string, anchor: { x: number; y: number; anchorBtn?: HTMLElement | null }) {
  const taskItem = (st.tasks || []).find((x: any) => x.id === taskId);
  if (!taskItem) return;
  closeStudioNoteActionMenu();

  const isPhone = document.body.classList.contains('sb-phone-mode');
  const activeSkin = rootEl?.dataset.skin || st.skin || 'pixel';
  const taskTitle = String(taskItem.title || '未命名待办').trim();

  const portal = document.createElement('div');
  portal.className = `studio-note-menu-portal${isPhone ? ' is-phone-sheet' : ''}`;
  portal.dataset.skin = activeSkin;
  if (activeSkin === 'lunar' || activeSkin === 'vinyl') {
    portal.setAttribute('data-riyue-theme', activeSkin);
  }

  const runAction = (action: 'to-quadrant' | 'copy' | 'hide' | 'delete') => {
    closeStudioNoteActionMenu();
    const liveTask = (st.tasks || []).find((x: any) => x.id === taskId);
    if (!liveTask) return;
    if (action === 'to-quadrant') {
      st.quadrantItems = Array.isArray(st.quadrantItems) ? st.quadrantItems : [];
      const existing = st.quadrantItems.find((q: any) => String(q?.linkedTaskId || '') === String(liveTask.id));
      if (existing) {
        const qMeta = getQuadrantMeta(isValidQuadrantKey(existing.quadrant) ? existing.quadrant : 'q1');
        toast(`该待办已在四象限「${qMeta.code} · ${qMeta.title}」中`);
        return;
      }
      const todayStr = day(0);
      const diff = liveTask.due ? calcDiffDays(todayStr, liveTask.due) : null;
      const targetQuad: QuadrantKey = diff !== null && diff <= 1 ? 'q1' : (diff !== null && diff <= 7 ? 'q2' : 'q3');
      const nowTs = Date.now();
      st.quadrantItems.unshift({
        id: uid('qd'),
        title: liveTask.title,
        quadrant: targetQuad,
        done: !!liveTask.done,
        linkedTaskId: liveTask.id,
        createdAt: nowTs,
        updatedAt: nowTs,
      });
      save();
      refreshQuadrantUi();
      const qMeta = getQuadrantMeta(targetQuad);
      toast(`已归入四象限「${qMeta.code} · ${qMeta.title}」 ✨`);
    } else if (action === 'copy') {
      const copy = {
        ...liveTask,
        id: uid('t'),
        linkedWeekPlanId: undefined,
        hidden: false,
        title: nextCopyTitle(liveTask.title, (st.tasks || []).map((t: any) => t.title)),
        done: false,
      };
      st.tasks.unshift(copy);
      syncTaskToWeekPlan(copy);
      save();
      if (!(st.page === 'home' && refreshHomeTaskSlabUi())) drawKeep();
      toast(`已复制待办【${copy.title}】`);
    } else if (action === 'hide') {
      liveTask.hidden = true;
      liveTask.updatedAt = Date.now();
      save();
      if (!(st.page === 'home' && refreshHomeTaskSlabUi())) drawKeep();
      toast('已隐藏，点击底部封缄信封卡可恢复');
    } else if (action === 'delete') {
      promptMoveToTrash('task', taskId, undefined, true, '待办已移入回收站');
    }
  };

  if (isPhone) {
    setSafeHtml(portal, `
      <div class="studio-note-sheet-backdrop" data-close-studio-menu></div>
      <div class="studio-note-action-sheet" role="dialog" aria-modal="true" aria-label="待办快捷操作">
        <div class="studio-sheet-handle" aria-hidden="true"></div>
        <div class="studio-sheet-title">${esc(taskTitle)}</div>
        <div class="studio-sheet-group">
          <button type="button" class="studio-sheet-item clickable-icon" data-menu-action="to-quadrant"><span>归入四象限</span></button>
          <button type="button" class="studio-sheet-item clickable-icon" data-menu-action="copy"><span>复制</span></button>
          <button type="button" class="studio-sheet-item clickable-icon" data-menu-action="hide"><span>隐藏</span></button>
          <button type="button" class="studio-sheet-item clickable-icon is-danger" data-menu-action="delete"><span>删除</span></button>
        </div>
        <button type="button" class="studio-sheet-cancel clickable-icon" data-close-studio-menu>取消</button>
      </div>
    `);
  } else {
    setSafeHtml(portal, `
      <div class="studio-note-popover-menu" role="menu" aria-label="待办快捷操作">
        <button type="button" class="studio-menu-item clickable-icon" role="menuitem" data-menu-action="to-quadrant"><span>归入四象限</span></button>
        <button type="button" class="studio-menu-item clickable-icon" role="menuitem" data-menu-action="copy"><span>复制</span></button>
        <button type="button" class="studio-menu-item clickable-icon" role="menuitem" data-menu-action="hide"><span>隐藏</span></button>
        <div class="studio-menu-sep" role="separator"></div>
        <button type="button" class="studio-menu-item clickable-icon is-danger" role="menuitem" data-menu-action="delete"><span>删除</span></button>
      </div>
    `);
  }

  document.body.appendChild(portal);
  anchor.anchorBtn?.classList.add('is-menu-open');

  if (!isPhone) {
    const menuEl = portal.querySelector<HTMLElement>('.studio-note-popover-menu');
    if (menuEl) {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const mr = menuEl.getBoundingClientRect();
      const pad = 10;
      const left = Math.max(pad, Math.min(anchor.x, vw - mr.width - pad));
      const top = anchor.y + mr.height + pad > vh ? Math.max(pad, anchor.y - mr.height - 10) : Math.max(pad, anchor.y);
      menuEl.style.left = `${Math.round(left)}px`;
      menuEl.style.top = `${Math.round(top)}px`;
    }
  } else {
    requestAnimationFrame(() => portal.classList.add('is-open'));
  }

  const onPortalClick = (ev: MouseEvent) => {
    const t = ev.target as HTMLElement | null;
    const actBtn = t?.closest<HTMLElement>('[data-menu-action]');
    if (actBtn) {
      ev.preventDefault();
      ev.stopPropagation();
      runAction(actBtn.dataset.menuAction as 'to-quadrant' | 'copy' | 'hide' | 'delete');
      return;
    }
    if (t?.closest('[data-close-studio-menu]') || t === portal) {
      ev.preventDefault();
      ev.stopPropagation();
      closeStudioNoteActionMenu();
    }
  };
  const onDocPointerDown = (ev: PointerEvent) => {
    const t = ev.target as Node | null;
    if (t && portal.contains(t)) return;
    if (anchor.anchorBtn && t && anchor.anchorBtn.contains(t)) return;
    closeStudioNoteActionMenu();
  };
  const onDocKeyDown = (ev: KeyboardEvent) => {
    if (ev.key === 'Escape') closeStudioNoteActionMenu();
  };
  const onWindowScroll = () => {
    if (!isPhone) closeStudioNoteActionMenu();
  };

  portal.addEventListener('click', onPortalClick);
  document.addEventListener('pointerdown', onDocPointerDown, true);
  document.addEventListener('keydown', onDocKeyDown, true);
  window.addEventListener('scroll', onWindowScroll, { capture: true, passive: true });

  activeStudioNoteMenuCleanup = () => {
    anchor.anchorBtn?.classList.remove('is-menu-open');
    portal.removeEventListener('click', onPortalClick);
    document.removeEventListener('pointerdown', onDocPointerDown, true);
    document.removeEventListener('keydown', onDocKeyDown, true);
    window.removeEventListener('scroll', onWindowScroll, true);
    portal.remove();
  };
}
function openStudioNoteActionMenu(noteId: string, anchor: { x: number; y: number; anchorBtn?: HTMLElement | null }) {
  const note = (st.notes || []).find((x: any) => x.id === noteId);
  if (!note) return;
  closeStudioNoteActionMenu();

  const isPhone = document.body.classList.contains('sb-phone-mode');
  const isTablet = document.body.classList.contains('sb-tablet-mode');
  const activeSkin = rootEl?.dataset.skin || st.skin || 'pixel';
  const noteTitle = captureDisplayTitle(note).replace(/^(?:创作|灵感|工作)\s*·\s*/, '').trim() || '未命名记录';

  const portal = document.createElement('div');
  portal.className = `studio-note-menu-portal${isPhone ? ' is-phone-sheet' : ''}`;
  portal.dataset.skin = activeSkin;
  if (activeSkin === 'lunar' || activeSkin === 'vinyl') {
    portal.setAttribute('data-riyue-theme', activeSkin);
  }

  const runAction = (action: 'convert' | 'copy' | 'hide' | 'delete') => {
    const scroller = rootEl.querySelector<HTMLElement>('.pixel-inner-container') || rootEl.querySelector<HTMLElement>('.mainview') || (document.scrollingElement as HTMLElement | null);
    const beforeTop = scroller ? scroller.scrollTop : 0;
    closeStudioNoteActionMenu();
    const liveNote = (st.notes || []).find((x: any) => x.id === noteId);
    if (!liveNote) return;
    if (action === 'convert') {
      const firstLine = stripRichMarkup(liveNote.body || '').split('\n')[0].trim();
      const taskTitle = firstLine.length > 0 ? (firstLine.length > 50 ? firstLine.slice(0, 48) + '…' : firstLine) : (liveNote.title || '灵感行动项');
      const newTask = { id: uid('t'), title: taskTitle, done: false, due: day(0), projectId: '' };
      st.tasks.unshift(newTask);
      syncTaskToWeekPlan(newTask);
      save();
      drawKeep();
      if (isPhone && scroller) scroller.scrollTop = beforeTop;
      toast('✨ 灵感已提取为待办事项，并同步至今日日程');
    } else if (action === 'copy') {
      syncStudioEditorBeforeSwitch();
      const copy = {
        ...liveNote,
        id: uid('n'),
        title: nextCopyTitle(captureDisplayTitle(liveNote), (st.notes || []).map((it: any) => captureDisplayTitle(it))),
        titleAuto: false,
        updated: Date.now(),
      };
      st.notes.unshift(copy);
      if (!isPhone) st.selectedNote = copy.id;
      save();
      drawKeep();
      if (isPhone && scroller) scroller.scrollTop = beforeTop;
      toast(`已复制记录【${copy.title}】`);
    } else if (action === 'hide') {
      const inStudio = !!rootEl.querySelector('.capture-studio');
      if (inStudio) syncStudioEditorBeforeSwitch();
      const allNotesList: any[] = st.notes || [];
      const query = (st.captureSearchQuery || '').trim().toLowerCase();
      const visibleBefore = allNotesList.filter((n: any) => !n.hidden && matchesCaptureSearch(n.title, n.body, query));
      const orderedVisible = [...visibleBefore.filter((n: any) => n.pinned), ...visibleBefore.filter((n: any) => !n.pinned)];
      const curIdx = orderedVisible.findIndex((n: any) => n.id === noteId);
      const nextVisibleId = curIdx >= 0
        ? (orderedVisible[curIdx + 1]?.id || orderedVisible[curIdx - 1]?.id || null)
        : (orderedVisible.find((n: any) => n.id !== noteId)?.id || null);
      liveNote.hidden = true;
      if (st.selectedNote === noteId) {
        st.selectedNote = nextVisibleId;
      }
      save();
      if (inStudio) {
        if (!redrawStudioCard()) drawKeep();
        try { updateStudioWordCount(rootEl); } catch (_) {}
      } else {
        drawKeep();
      }
      if (isPhone && scroller) scroller.scrollTop = beforeTop;
      toast('已隐藏，点击底部图标卡可恢复');
    } else if (action === 'delete') {
      promptMoveToTrash('note', noteId, undefined, true, '记录已移入回收站 🗑️');
    }
  };

  if (isPhone) {
    setSafeHtml(portal, `
      <div class="studio-note-sheet-backdrop" data-close-studio-menu></div>
      <div class="studio-note-action-sheet" role="dialog" aria-modal="true" aria-label="手稿快捷操作">
        <div class="studio-sheet-handle" aria-hidden="true"></div>
        <div class="studio-sheet-title">${esc(noteTitle)}</div>
        <div class="studio-sheet-group">
          <button type="button" class="studio-sheet-item clickable-icon" data-menu-action="convert"><span>转为待办</span></button>
          <button type="button" class="studio-sheet-item clickable-icon" data-menu-action="copy"><span>复制</span></button>
          <button type="button" class="studio-sheet-item clickable-icon" data-menu-action="hide"><span>隐藏</span></button>
          <button type="button" class="studio-sheet-item clickable-icon is-danger" data-menu-action="delete"><span>删除</span></button>
        </div>
        <button type="button" class="studio-sheet-cancel clickable-icon" data-close-studio-menu>取消</button>
      </div>
    `);
  } else {
    setSafeHtml(portal, `
      <div class="studio-note-popover-menu" role="menu" aria-label="手稿快捷操作">
        <button type="button" class="studio-menu-item clickable-icon" role="menuitem" data-menu-action="convert"><span>转为待办</span></button>
        <button type="button" class="studio-menu-item clickable-icon" role="menuitem" data-menu-action="copy"><span>复制</span></button>
        <button type="button" class="studio-menu-item clickable-icon" role="menuitem" data-menu-action="hide"><span>隐藏</span></button>
        <div class="studio-menu-sep" role="separator"></div>
        <button type="button" class="studio-menu-item clickable-icon is-danger" role="menuitem" data-menu-action="delete"><span>删除</span></button>
      </div>
    `);
  }

  document.body.appendChild(portal);
  anchor.anchorBtn?.classList.add('is-menu-open');

  if (!isPhone) {
    const menuEl = portal.querySelector<HTMLElement>('.studio-note-popover-menu');
    if (menuEl) {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const mr = menuEl.getBoundingClientRect();
      const pad = 10;
      const left = Math.max(pad, Math.min(anchor.x, vw - mr.width - pad));
      const top = anchor.y + mr.height + pad > vh ? Math.max(pad, anchor.y - mr.height - 10) : Math.max(pad, anchor.y);
      menuEl.style.left = `${Math.round(left)}px`;
      menuEl.style.top = `${Math.round(top)}px`;
    }
  } else {
    requestAnimationFrame(() => portal.classList.add('is-open'));
  }

  const onPortalClick = (ev: MouseEvent) => {
    const t = ev.target as HTMLElement | null;
    const actBtn = t?.closest<HTMLElement>('[data-menu-action]');
    if (actBtn) {
      ev.preventDefault();
      ev.stopPropagation();
      const act = actBtn.dataset.menuAction as 'convert' | 'copy' | 'hide' | 'delete';
      runAction(act);
      return;
    }
    if (t?.closest('[data-close-studio-menu]') || t === portal) {
      ev.preventDefault();
      ev.stopPropagation();
      closeStudioNoteActionMenu();
    }
  };
  const onDocPointerDown = (ev: PointerEvent) => {
    const t = ev.target as Node | null;
    if (t && portal.contains(t)) return;
    if (anchor.anchorBtn && t && anchor.anchorBtn.contains(t)) return;
    closeStudioNoteActionMenu();
  };
  const onDocKeyDown = (ev: KeyboardEvent) => {
    if (ev.key === 'Escape') closeStudioNoteActionMenu();
  };
  const onWindowScroll = () => {
    if (!isPhone) closeStudioNoteActionMenu();
  };

  portal.addEventListener('click', onPortalClick);
  document.addEventListener('pointerdown', onDocPointerDown, true);
  document.addEventListener('keydown', onDocKeyDown, true);
  window.addEventListener('scroll', onWindowScroll, { capture: true, passive: true });

  activeStudioNoteMenuCleanup = () => {
    anchor.anchorBtn?.classList.remove('is-menu-open');
    portal.removeEventListener('click', onPortalClick);
    document.removeEventListener('pointerdown', onDocPointerDown, true);
    document.removeEventListener('keydown', onDocKeyDown, true);
    window.removeEventListener('scroll', onWindowScroll, true);
    portal.remove();
  };
}

// 严格拦截左下角 ⋯ 按钮的按下/触摸/双击冒泡，绝不触发手稿切换、手机端双击滚动或拖拽排序
(['pointerdown', 'mousedown', 'touchstart', 'dblclick'] as const).forEach((evtName) => {
  rootEl.addEventListener(evtName, (ev: Event) => {
    const t = ev.target as HTMLElement | null;
    if (t?.closest?.('button[data-studio-item-menu]')) {
      ev.stopPropagation();
    }
  }, true);
});

// 右键菜单：1) 稿纸编辑区格式菜单；2) 手稿库左侧卡片暖纸风快捷菜单；3) 首页待办行暖纸风快捷菜单（复制 / 删除）
rootEl.addEventListener('contextmenu', (e: MouseEvent) => {
  const taskRow = (e.target as HTMLElement)?.closest?.('.workbench-task-item[data-task-row]:not(.is-editing), .retro-task-item[data-task-id]:not(.is-hidden-card)') as HTMLElement | null;
  if (taskRow && !document.body.classList.contains('sb-phone-mode')) {
    const taskId = taskRow.dataset.taskRow || taskRow.dataset.taskId || '';
    if (taskId) {
      e.preventDefault();
      e.stopPropagation();
      openHomeTaskActionMenu(taskId, { x: e.clientX, y: e.clientY });
      return;
    }
  }
  const memoRow = (e.target as HTMLElement)?.closest?.('.recent-memo-item[data-open-capture-record]') as HTMLElement | null;
  if (memoRow && !document.body.classList.contains('sb-phone-mode')) {
    const memoId = memoRow.dataset.openCaptureRecord || '';
    if (memoId) {
      e.preventDefault();
      e.stopPropagation();
      openStudioNoteActionMenu(memoId, { x: e.clientX, y: e.clientY });
      return;
    }
  }
  const studioCard = (e.target as HTMLElement)?.closest?.('.capture-studio-item[data-select-note]') as HTMLElement | null;
  if (studioCard) {
    const noteId = studioCard.dataset.selectNote || '';
    if (!noteId) return;
    e.preventDefault();
    e.stopPropagation();
    openStudioNoteActionMenu(noteId, { x: e.clientX, y: e.clientY });
    return;
  }
  const host = (e.target as HTMLElement)?.closest?.('.studio-paper-body.studio-live-editor') as HTMLElement | null;
  if (!host) return;
  // 手机 / 平板端保留系统原生剪切/拷贝/粘贴选区黑条，不拦截 contextmenu
  if (document.body.classList.contains('sb-phone-mode') || document.body.classList.contains('sb-tablet-mode')) return;
  e.preventDefault();
  e.stopPropagation();
  const sel = window.getSelection();
  if (sel && (!sel.rangeCount || sel.isCollapsed)) {
    try {
      const caret = (document as any).caretRangeFromPoint?.(e.clientX, e.clientY) as Range | undefined;
      if (caret) {
        sel.removeAllRanges();
        sel.addRange(caret);
      }
    } catch (_) {}
  }
  openStudioContextMenu(e.clientX, e.clientY, host);
}, true);

// 粘贴统一走纯文本，避免从网页/Word 带进一堆内联样式（正文按 Markdown 存储）
// 粘贴：优先用剪贴板里的 HTML（保住加粗/高亮/颜色/字号），清洗后再插入；
// 只有纯文本时退回纯文本，避免把网页的脏 DOM 带进正文
rootEl.addEventListener('paste', (e: ClipboardEvent) => {
  const host = (e.target as HTMLElement)?.closest?.('.studio-paper-body.studio-live-editor, [data-capture-modal-body]') as HTMLElement | null;
  if (!host) return;
  const html = e.clipboardData?.getData('text/html') || '';
  const text = e.clipboardData?.getData('text/plain') || '';
  if (!html && !text) return;
  e.preventDefault();
  e.stopPropagation();
  // 撤销栈只服务创作空间稿纸；弹窗编辑区没有自己的历史栈，跳过即可。
  const isStudio = host.classList.contains('studio-live-editor');
  if (isStudio) studioSeedHistory(host);
  insertStudioClipboard({ html, text }, host);
  if (isStudio) studioPushHistory(host);
  host.dispatchEvent(new Event('input', { bubbles: true }));
}, true);
rootEl.addEventListener('focusout', (e: FocusEvent) => {
  const target = e.target as HTMLInputElement | null;
  if (!target) return;
  if (target.hasAttribute('data-att-title-input')) {
    const sheet = ensureAttendanceSheet(st);
    const val = target.value.trim();
    if (val) sheet.title = val;
    sheet.editingTitle = false;
    save();
    drawKeep();
    return;
  }
  if (target.dataset.attHeaderInput) {
    const sheet = ensureAttendanceSheet(st);
    const col = sheet.columns.find(c => c.id === target.dataset.attHeaderInput);
    const val = target.value.trim();
    if (col && val) col.label = val;
    sheet.editingHeaderId = null;
    save();
    drawKeep();
    return;
  }
  if (target.dataset.attCellInput) {
    const sheet = ensureAttendanceSheet(st);
    const [rowId, colId] = target.dataset.attCellInput.split('::');
    const row = sheet.rows.find(r => r.id === rowId);
    if (row && colId) {
      if (!row.cells) row.cells = {};
      row.cells[colId] = target.value.trim();
    }
    sheet.editingCellKey = null;
    save();
    drawKeep();
  }
}, true);
rootEl.addEventListener('keydown', (e: KeyboardEvent) => {
  const target = e.target as HTMLInputElement | null;
  if (!target || e.isComposing) return;
  if (target.hasAttribute('data-att-title-input') || target.dataset.attHeaderInput || target.dataset.attCellInput) {
    if (e.key === 'Enter') {
      // 表头 textarea：桌面端 Shift+Enter / Alt+Enter 换行，平板端 Enter 直接换行（点外面自动保存）
      if (target.dataset.attHeaderInput && (e.shiftKey || e.altKey || document.body.classList.contains('sb-tablet-mode'))) {
        return;
      }
      e.preventDefault();
      target.blur();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      const sheet = ensureAttendanceSheet(st);
      sheet.editingTitle = false;
      sheet.editingHeaderId = null;
      sheet.editingCellKey = null;
      drawKeep();
    }
  }
}, true);
rootEl.addEventListener('compositionstart',e=>{const input=(e.target as HTMLElement).closest<HTMLInputElement>('input[data-capture-search]');if(input)input.dataset.composing='true';});
rootEl.addEventListener('compositionend',e=>{const input=(e.target as HTMLElement).closest<HTMLInputElement>('input[data-capture-search]');if(!input)return;delete input.dataset.composing;window.setTimeout(()=>{if(!input.isConnected)return;st.captureSearchQuery=input.value;drawKeep('[data-capture-search]');},0);});
rootEl.addEventListener('input',e=>{let t=e.target as any;if(t.matches('textarea.capture-input, textarea.workbench-quick-textarea, textarea.capture-hub-textarea')){st.draft=t.value;save();const detected=detectCategoryFromText(t.value);st.activeDraftTag=detected;}if(t.matches('input[data-att-search]')){const sheet=ensureAttendanceSheet(st);sheet.searchQuery=t.value;drawKeep('[data-att-search]');return;}if(t.matches('input[data-att-create-title]')){const book=ensureAttendanceBook(st);book.creatingTitle=t.value;return;}if(t.matches('input[data-att-create-reuse]')){const book=ensureAttendanceBook(st);book.creatingReuseRoster=Boolean(t.checked);return;}
if(t.matches('input[data-capture-search]')){if((e as InputEvent).isComposing||t.dataset.composing==='true')return;st.captureSearchQuery=t.value;drawKeep('[data-capture-search]')}if(t.matches('input[data-trash-search]')){st.trashSearchQuery=t.value;drawKeep('[data-trash-search]')}if(t.matches('input[data-compass-search]')){st.compassSearchQuery=t.value;drawKeep('[data-compass-search]')}if(t.matches('form[data-form=task] input[name=title]')){st.taskDraft=t.value;save()}if(t.matches('form[data-form=project] input[name=title]')){st.projectDraft={...(st.projectDraft||{}),title:t.value};save()}if(t.matches('form[data-form=project] textarea[name=description]')){st.projectDraft={...(st.projectDraft||{}),description:t.value};save()}if(t.matches('[data-editor-title],[data-editor-body]')){let n=selected();if(!n)return;if(t.hasAttribute('data-editor-title')){n.title=t.value;n.titleAuto=false;const mirror=t.closest('.studio-title-sizer')?.querySelector('.studio-title-mirror');if(mirror)mirror.textContent=t.value||t.placeholder||''}else n.body=t.isContentEditable?extractPreservedRichHtml(t):t.value;n.updated=Date.now();save()}});

rootEl.addEventListener('keydown',e=>{
  if(st.monthGoalModalOpen&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing){
    e.preventDefault();
    const quickForm=rootEl.querySelector<HTMLFormElement>('form[data-form="month-goal-quick"]');
    if(quickForm){
      if(typeof quickForm.requestSubmit==='function') quickForm.requestSubmit();
      else quickForm.dispatchEvent(new Event('submit',{cancelable:true,bubbles:true}));
    }
    return;
  }
  if((e.target as HTMLElement)?.closest?.('.zhiku-embedded-host'))return;
  if(e.key==='Escape'){if(st.monthGoalModalOpen){st.monthGoalModalOpen=false;save();drawKeep();}if(st.decomposeDraft){st.decomposeDraft=null;save();drawKeep();}if(st.selectedMonthGoalId){st.selectedMonthGoalId=null;save();drawKeep();}rootEl.querySelectorAll('.scrim.show, .month-goal-modal-overlay').forEach(x=>x.classList.remove('show'))}
  if((e.metaKey||e.ctrlKey)&&e.key==='Enter'){
    const modal=(e.target as HTMLElement)?.closest<HTMLElement>('.capture-modal');
    if(modal){
      e.preventDefault();
      modal.querySelector<HTMLButtonElement>('[data-save-capture]')?.click();
      return;
    }
  }
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();navigate('notes')}
  if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){
    const target=e.target as HTMLElement;
    if(target?.matches?.('textarea.workbench-quick-textarea, textarea.capture-input, textarea.capture-hub-textarea')){
      e.preventDefault();
      const form=target.closest('form');
      if(form){
        if(typeof form.requestSubmit === 'function') form.requestSubmit();
        else form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
      }
    }
  }
});
// Interactive free canvas coordinates, persisted as percentages of board width and pixel y.
let dragging: any = null;rootEl.addEventListener('pointerdown',e=>{let handle=(e.target as HTMLElement).closest<HTMLElement>('[data-handle]');if(!handle||window.innerWidth<=760)return;const widget=handle.closest<HTMLElement>('.mem-widget'),board=$('#memBoard');if(!widget||!board)return;const r=widget.getBoundingClientRect(),b=board.getBoundingClientRect();dragging={id:widget.dataset.widget,widget,board,dx:e.clientX-r.left,dy:e.clientY-r.top};handle.setPointerCapture(e.pointerId);e.preventDefault()});rootEl.addEventListener('pointermove',e=>{if(!dragging)return;let d=dragging,b=d.board.getBoundingClientRect(),w=d.widget.getBoundingClientRect(),x=Math.max(0,Math.min(b.width-w.width,e.clientX-b.left-d.dx)),y=Math.max(0,Math.min(b.height-w.height,e.clientY-b.top-d.dy));d.widget.style.left=(x/b.width*100)+'%';d.widget.style.top=y+'px';applyCssProps(d.widget, { "z-index": '12' });st.canvas[d.id]={x:x/b.width*100,y};});rootEl.addEventListener('pointerup',e=>{if(dragging){save();applyCssProps(dragging.widget, { "z-index": '' });dragging=null}});rootEl.addEventListener('pointercancel',()=>{if(dragging){save();dragging=null}});

// 手机端手稿标题：按输入框真实字体测量文字宽度，保证左右滑动能滑到标题末尾
function syncStudioTitleWidths(){
  if(!document.body.classList.contains('sb-phone-mode') && !document.body.classList.contains('sb-tablet-mode'))return;
  rootEl.querySelectorAll<HTMLInputElement>('.studio-title-sizer input.studio-paper-title').forEach(input=>{
    const scroll=input.closest('.studio-title-scroll') as HTMLElement|null;
    if(!scroll)return;
    const cs=getComputedStyle(input);
    const probe=document.createElement('span');
    setCssTextSafe(probe, `position:absolute;visibility:hidden;white-space:pre;left:-9999px;top:0;font:${cs.font};font-family:${cs.fontFamily};font-size:${cs.fontSize};font-weight:${cs.fontWeight};letter-spacing:${cs.letterSpacing};`);
    probe.textContent=input.value||input.placeholder||'';
    document.body.appendChild(probe);
    const textW=Math.ceil(probe.getBoundingClientRect().width);
    probe.remove();
    const w=Math.max(scroll.clientWidth,textW+48);
    input.style.setProperty('width',`${w}px`,'important');
    input.style.setProperty('min-width',`${w}px`,'important');
    const sizer=input.closest('.studio-title-sizer') as HTMLElement|null;
    if(sizer)sizer.style.setProperty('width',`${w}px`,'important');
  });
}
let studioTitleSyncQueued=false;
function queueStudioTitleSync(){
  if(studioTitleSyncQueued)return;
  studioTitleSyncQueued=true;
  requestAnimationFrame(()=>{studioTitleSyncQueued=false;syncStudioTitleWidths();});
}
const studioTitleObserver = new MutationObserver(queueStudioTitleSync);
studioTitleObserver.observe(rootEl,{childList:true,subtree:true});
rootEl.addEventListener('input',e=>{if((e.target as HTMLElement)?.matches?.('[data-editor-title]'))queueStudioTitleSync()});
window.addEventListener('resize',queueStudioTitleSync);
queueStudioTitleSync();

// 创作空间：拖动两栏之间的竖线调整手稿库宽度（双击复位，方向键微调）
let annualDrag: { modal: HTMLElement; startX: number; startY: number; baseX: number; baseY: number; moved: boolean } | null = null;
rootEl.addEventListener('pointerdown', (e: PointerEvent) => {
  if (document.body.classList.contains('sb-phone-mode') || document.body.classList.contains('sb-tablet-mode')) return;
  const handle = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-annual-drag-handle]');
  if (!handle || (e.target as HTMLElement | null)?.closest('button, input, textarea, select')) return;
  const modal = handle.closest<HTMLElement>('.annual-map-v4-editor[open]');
  if (!modal || getComputedStyle(modal).position !== 'fixed') return;
  const baseX = Number(modal.dataset.dragX || 0);
  const baseY = Number(modal.dataset.dragY || 0);
  annualDrag = { modal, startX: e.clientX, startY: e.clientY, baseX, baseY, moved: false };
  try { handle.setPointerCapture(e.pointerId); } catch {}
});
rootEl.addEventListener('pointermove', (e: PointerEvent) => {
  if (!annualDrag) return;
  const dx = e.clientX - annualDrag.startX;
  const dy = e.clientY - annualDrag.startY;
  if (!annualDrag.moved && Math.hypot(dx, dy) < 4) return;
  annualDrag.moved = true;
  const nextX = annualDrag.baseX + dx;
  const nextY = annualDrag.baseY + dy;
  annualDrag.modal.dataset.dragX = String(nextX);
  annualDrag.modal.dataset.dragY = String(nextY);
  annualDrag.modal.style.transform = `translate3d(${nextX}px, ${nextY}px, 0)`;
});
rootEl.addEventListener('pointerup', () => { annualDrag = null; });
rootEl.addEventListener('pointercancel', () => { annualDrag = null; });
// 三端统一卡片拖拽排序引擎（电脑端 5px 阈值 / 平板与手机端 250ms 长按 · 动态坐标 · 边缘自动滚动）
const unifiedDragSort = installUnifiedDragSort(
  rootEl,
  [
    {
      name: 'capture-studio',
      listSelector: '.capture-studio-items',
      itemSelector: '.capture-studio-item[data-select-note]',
      getItemId: (el) => el.dataset.selectNote || '',
      onReorder: (draggedId, orderedIds) => {
        const list: any[] = st.notes || [];
        const byId = new Map<string, any>(list.map((n: any) => [String(n.id), n]));
        const draggedNote = byId.get(draggedId);
        let pinnedChanged = false;
        if (draggedNote) {
          const dropIdx = orderedIds.indexOf(draggedId);
          const hasPinnedAfter = orderedIds.slice(dropIdx + 1).some((id) => !!byId.get(id)?.pinned);
          const hasUnpinnedBefore = orderedIds.slice(0, dropIdx).some((id) => !byId.get(id)?.pinned);
          if (hasPinnedAfter && !draggedNote.pinned) {
            draggedNote.pinned = true;
            pinnedChanged = true;
          } else if (hasUnpinnedBefore && draggedNote.pinned) {
            draggedNote.pinned = false;
            pinnedChanged = true;
          }
        }
        const orderChanged = reorderItemsByOrderedIds(list, orderedIds);
        if (orderChanged || pinnedChanged) {
          save();
          if (!redrawStudioCard()) drawKeep();
        }
      },
    },
    {
      name: 'month-goals',
      listSelector: '.month-sprint-cards',
      itemSelector: '[data-month-goal-drag]',
      getItemId: (el) => el.dataset.monthGoalDrag || '',
      canDragItem: (el) => !el.classList.contains('is-editing'),
      onReorder: (_draggedId, orderedIds) => {
        if (reorderItemsByOrderedIds(st.monthPlans || [], orderedIds)) {
          save();
          drawKeep();
          toast('已调整月度目标顺序 ✨');
        }
      },
    },
    {
      name: 'month-schedules',
      listSelector: '.month-dated-list',
      itemSelector: '[data-month-schedule-drag]',
      getItemId: (el) => el.dataset.monthScheduleDrag || '',
      canDragItem: (el) => !el.classList.contains('is-editing'),
      onReorder: (_draggedId, orderedIds) => {
        if (reorderItemsByOrderedIds(st.weekPlans || [], orderedIds)) {
          save();
          drawKeep();
          toast('已调整日程排期顺序 ✨');
        }
      },
      crossTargetSelector: '[data-month-goal-drag], [data-select-month-goal]',
      getCrossTargetId: (el) => el.dataset.monthGoalDrag || el.dataset.selectMonthGoal || '',
      onCrossDrop: (draggedId, goalId) => {
        const result = linkScheduleToMonthGoal(draggedId, goalId);
        if (result === 'linked') {
          const goal = (st.monthPlans || []).find((g: any) => g.id === goalId);
          save();
          drawKeep();
          toast(`日程已关联到月度目标「${goal?.title || '目标'}」🎯`);
        } else if (result === 'outside-month') {
          toast('该日程属于其他月份，无法跨月关联目标 ⚠️');
        } else if (result === 'already') {
          toast('该日程已归属此月度目标');
        }
      },
    },
    {
      name: 'plan-quadrant',
      listSelector: '.quadrant-card-list[data-quadrant-list]',
      itemSelector: '.quadrant-card[data-quadrant-card]',
      connectedZoneSelector: '.quadrant-box[data-quadrant-zone]',
      getListFromZone: (zoneEl) => zoneEl.querySelector<HTMLElement>('.quadrant-card-list[data-quadrant-list]'),
      getItemId: (el) => el.dataset.quadrantCard || '',
      canDragItem: (el) => !el.classList.contains('is-editing'),
      onReorder: (draggedId, orderedIds, targetListEl) => {
        const targetQ = targetListEl.dataset.quadrantList;
        if (!isValidQuadrantKey(targetQ)) return;
        const list: any[] = Array.isArray(st.quadrantItems) ? st.quadrantItems : [];
        const curIdx = list.findIndex((it: any) => String(it?.id) === draggedId);
        if (curIdx === -1) return;
        const item = list[curIdx];
        const prevQ = isValidQuadrantKey(item.quadrant) ? item.quadrant : 'q1';
        const quadrantChanged = prevQ !== targetQ;

        if (!quadrantChanged) {
          if (reorderItemsByOrderedIds(list, orderedIds)) {
            item.updatedAt = Date.now();
            save();
            drawKeep();
            toast('已调整卡片顺序 ✨');
          }
          return;
        }

        // 跨象限移动并精准插入到目标象限的落位点
        item.quadrant = targetQ;
        item.updatedAt = Date.now();
        list.splice(curIdx, 1);
        const pos = orderedIds.indexOf(draggedId);
        let inserted = false;
        if (pos !== -1 && pos < orderedIds.length - 1) {
          const nextId = orderedIds[pos + 1];
          const nextIdx = list.findIndex((it: any) => String(it?.id) === nextId);
          if (nextIdx !== -1) {
            list.splice(nextIdx, 0, item);
            inserted = true;
          }
        }
        if (!inserted && pos > 0) {
          const prevId = orderedIds[pos - 1];
          const prevIdx = list.findIndex((it: any) => String(it?.id) === prevId);
          if (prevIdx !== -1) {
            list.splice(prevIdx + 1, 0, item);
            inserted = true;
          }
        }
        if (!inserted) {
          list.unshift(item);
        }
        save();
        drawKeep();
        const meta = getQuadrantMeta(targetQ);
        toast(`已移至「${meta.code} · ${meta.title}」✨`);
      },
    },
  ],
  () => rootEl?.dataset.skin || st.skin || 'pixel',
);

// 三端（电脑端 / 平板端 / 手机端）创作空间富文本格式工具栏真实滚动吸顶：
// - 电脑端 / 平板端：完整 2 行暖橙框，精确对齐正文编辑区 .studio-body-field（严格水平居中），顶边留出 10px 呼吸间距
// - 手机端：单行可横滑暖橙框，左右对称居中（left:10px; right:10px），顶边留出 8px 呼吸间距
let mobileStudioStickyRaf = 0;
function resetStudioToolbarSticky(toolbar: HTMLElement, sentinel: HTMLElement, topMask?: HTMLElement | null) {
  if (
    toolbar.classList.contains('is-mobile-stuck')
    || toolbar.classList.contains('is-tablet-stuck')
    || toolbar.classList.contains('is-desktop-stuck')
    || toolbar.classList.contains('is-sticky-pinned')
  ) {
    toolbar.classList.remove('is-mobile-stuck', 'is-tablet-stuck', 'is-desktop-stuck', 'is-sticky-pinned');
    toolbar.style.removeProperty('top');
    toolbar.style.removeProperty('left');
    toolbar.style.removeProperty('right');
    toolbar.style.removeProperty('width');
    toolbar.style.removeProperty('max-width');
    applyCssProps(sentinel, { "height": '0px' });
    delete sentinel.dataset.tbMt;
    delete sentinel.dataset.tbMb;
  }
  if (topMask) {
    topMask.classList.remove('is-active');
    topMask.style.removeProperty('top');
    topMask.style.removeProperty('left');
    topMask.style.removeProperty('width');
    topMask.style.removeProperty('height');
  }
}
/**
 * 统一计算三端顶部吸顶安全边界（DESIGN-CONTRACT S-01）：
 * 动态取 viewContent.top / viewHeader.bottom / .topbar.bottom / 顶部导航条底边 / 内层滚动容器顶边 的最大值，
 * 返回 { headerEdge, clipTop, topEdge }，彻底杜绝吸顶第一排被顶栏或内层滚动容器顶沿裁切。
 */
function getStickySafeTopEdge(isPhone: boolean, breathingGap = 8): { headerEdge: number; clipTop: number; topEdge: number } {
  const topbar = rootEl.querySelector<HTMLElement>('.topbar');
  const viewContent = rootEl.closest<HTMLElement>('.view-content');
  const viewHeader = rootEl.closest('.workspace-leaf-content')?.querySelector<HTMLElement>('.view-header');
  const viewTop = viewContent ? Math.max(0, Math.round(viewContent.getBoundingClientRect().top)) : 0;
  const headerBottom = viewHeader ? Math.max(0, Math.round(viewHeader.getBoundingClientRect().bottom)) : 0;
  let topbarBottomVisible = 0;
  if (topbar) {
    const tr = topbar.getBoundingClientRect();
    if (tr.bottom > viewTop + 4 && tr.top < window.innerHeight * 0.4) {
      topbarBottomVisible = Math.round(tr.bottom);
    }
  }
  let topRailBottom = 0;
  const sideRail = rootEl.querySelector<HTMLElement>('.pixel-side-rail');
  if (sideRail) {
    const rr = sideRail.getBoundingClientRect();
    if (rr.height > 20 && rr.height < 120 && rr.width > window.innerWidth * 0.5 && rr.bottom > viewTop + 4 && rr.top < window.innerHeight * 0.4) {
      topRailBottom = Math.round(rr.bottom);
    }
  }
  const innerContainer = !isPhone ? rootEl.querySelector<HTMLElement>('.pixel-inner-container') : null;
  const innerTop = innerContainer ? Math.max(0, Math.round(innerContainer.getBoundingClientRect().top)) : 0;
  const headerEdge = Math.max(viewTop, headerBottom, topbarBottomVisible, topRailBottom);
  const clipTop = Math.max(headerEdge, innerTop);
  return { headerEdge, clipTop, topEdge: clipTop + breathingGap };
}
function syncMobileStudioToolbarSticky() {
  mobileStudioStickyRaf = 0;
  const toolbar = rootEl.querySelector<HTMLElement>('.studio-markdown-toolbar');
  const sentinel = rootEl.querySelector<HTMLElement>('.studio-toolbar-sticky-sentinel');
  const topMask = rootEl.querySelector<HTMLElement>('.studio-toolbar-top-mask');
  if (!toolbar || !sentinel) return;
  const bodyField = toolbar.closest<HTMLElement>('.studio-body-field');
  if (!bodyField) {
    resetStudioToolbarSticky(toolbar, sentinel, topMask);
    return;
  }
  const isPhone = document.body.classList.contains('sb-phone-mode');
  const { clipTop, topEdge } = getStickySafeTopEdge(isPhone, 8);
  const sentRect = sentinel.getBoundingClientRect();
  const bodyRect = bodyField.getBoundingClientRect();

  // 电脑端 & 平板端：已切为纯 CSS 原生 position:sticky（top:8px），由浏览器合成线程原生吸顶（零顿挫/零跳动）；
  // JS 仅在滚过临界点时切换柔和阴影（.is-sticky-pinned）与顶部 8px 缝隙不透明遮罩，绝不改动工具栏自身盒模型！
  if (!isPhone) {
    toolbar.classList.remove('is-mobile-stuck', 'is-tablet-stuck', 'is-desktop-stuck');
    toolbar.style.removeProperty('top');
    toolbar.style.removeProperty('left');
    toolbar.style.removeProperty('right');
    toolbar.style.removeProperty('width');
    toolbar.style.removeProperty('max-width');
    if (sentinel.style.height !== '0px') applyCssProps(sentinel, { "height": '0px' });

    const marginTop = 8;
    const isPinned = (sentRect.top + marginTop <= topEdge + 0.5) && (bodyRect.bottom > topEdge + 56);
    if (isPinned) {
      toolbar.classList.add('is-sticky-pinned');
      if (topMask) {
        const paperEl = toolbar.closest<HTMLElement>('.studio-manuscript-paper') || bodyField;
        const pr = paperEl.getBoundingClientRect();
        const maskLeft = Math.max(8, Math.round(pr.left));
        const maskRight = Math.min(window.innerWidth - 8, Math.round(pr.right));
        topMask.classList.add('is-active');
        topMask.style.setProperty('top', `${clipTop}px`, 'important');
        topMask.style.setProperty('left', `${maskLeft}px`, 'important');
        topMask.style.setProperty('width', `${Math.max(220, maskRight - maskLeft)}px`, 'important');
        topMask.style.setProperty('height', `${Math.max(10, topEdge - clipTop + 6)}px`, 'important');
      }
    } else {
      toolbar.classList.remove('is-sticky-pinned');
      if (topMask) {
        topMask.classList.remove('is-active');
        topMask.style.removeProperty('top');
        topMask.style.removeProperty('left');
        topMask.style.removeProperty('width');
        topMask.style.removeProperty('height');
      }
    }
    return;
  }

  // 手机端：Obsidian 外层 .view-content 滚动，采用 1:1 等宽 position:fixed 吸顶，left/width 严格取自 .studio-body-field（零宽度跳变）
  const wasStuck = toolbar.classList.contains('is-mobile-stuck');
  let marginTop = 0;
  let marginBottom = 0;
  if (wasStuck) {
    marginTop = parseFloat(sentinel.dataset.tbMt || '') || 6;
    marginBottom = parseFloat(sentinel.dataset.tbMb || '') || 10;
  } else {
    const cs = window.getComputedStyle(toolbar);
    marginTop = parseFloat(cs.marginTop) || 0;
    marginBottom = parseFloat(cs.marginBottom) || 0;
  }
  const normalHeight = wasStuck
    ? (Math.max(0, (parseFloat(sentinel.style.height) || 0) - marginTop - marginBottom) || toolbar.offsetHeight || 42)
    : (toolbar.offsetHeight || 42);
  const toolbarNaturalTop = sentRect.top + marginTop;
  const shouldStick = toolbarNaturalTop <= topEdge && bodyRect.bottom > topEdge + 56;

  if (shouldStick) {
    if (!wasStuck) {
      sentinel.dataset.tbMt = String(marginTop);
      sentinel.dataset.tbMb = String(marginBottom);
      sentinel.style.height = `${Math.round(normalHeight + marginTop + marginBottom)}px`;
    }
    toolbar.classList.remove('is-tablet-stuck', 'is-desktop-stuck', 'is-sticky-pinned');
    toolbar.classList.add('is-mobile-stuck');
    const exactLeft = bodyRect.left;
    const exactWidth = bodyRect.width;
    toolbar.style.setProperty('top', `${topEdge}px`, 'important');
    toolbar.style.setProperty('left', `${exactLeft}px`, 'important');
    setCssPropImportant(toolbar, 'right', 'auto', 'important');
    toolbar.style.setProperty('width', `${exactWidth}px`, 'important');
    toolbar.style.setProperty('max-width', `${exactWidth}px`, 'important');
    if (topMask) {
      const paperEl = toolbar.closest<HTMLElement>('.studio-manuscript-paper') || bodyField;
      const pr = paperEl.getBoundingClientRect();
      topMask.classList.add('is-active');
      topMask.style.setProperty('top', `${clipTop}px`, 'important');
      topMask.style.setProperty('left', `${Math.max(0, Math.floor(pr.left))}px`, 'important');
      topMask.style.setProperty('width', `${Math.min(window.innerWidth, Math.ceil(pr.width))}px`, 'important');
      topMask.style.setProperty('height', `${Math.max(10, topEdge - clipTop + 6)}px`, 'important');
    }
  } else {
    resetStudioToolbarSticky(toolbar, sentinel, topMask);
  }
}
const scheduleMobileStudioSticky = () => {
  if (mobileStudioStickyRaf) return;
  mobileStudioStickyRaf = window.requestAnimationFrame(syncMobileStudioToolbarSticky);
};
// 滚动时同步执行，消除 1 帧 rAF 延迟造成的过冲与回弹顿挫
const onStudioStickyScroll = () => {
  if (mobileStudioStickyRaf) {
    window.cancelAnimationFrame(mobileStudioStickyRaf);
    mobileStudioStickyRaf = 0;
  }
  syncMobileStudioToolbarSticky();
};
// 平板/手机吸顶工具栏：外接鼠标滚轮垂直滚动自动映射为横向滚动，触摸横滑与触控板横滑原生直通
const onStuckToolbarWheel = (e: WheelEvent) => {
  const tb = (e.target as HTMLElement | null)?.closest?.<HTMLElement>('.studio-markdown-toolbar.is-tablet-stuck, .studio-markdown-toolbar.is-mobile-stuck');
  if (!tb || tb.scrollWidth <= tb.clientWidth + 1) return;
  if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && e.deltaY !== 0) {
    e.preventDefault();
    tb.scrollLeft += e.deltaY;
  }
};
window.addEventListener('scroll', onStudioStickyScroll, { capture: true, passive: true });
window.addEventListener('touchmove', onStudioStickyScroll, { capture: true, passive: true });
window.addEventListener('touchend', scheduleMobileStudioSticky, { capture: true, passive: true });
// 手机端横屏友好提示（用户可自主选择「继续横屏使用」或「不再提示」，旋转回竖屏自动关闭）
const PHONE_LANDSCAPE_DISMISS_KEY = 'sb-phone-landscape-dismissed';
let phoneLandscapeSessionDismissed = false;
const syncPhoneLandscapeNotice = () => {
  const existing = document.getElementById('riyue-phone-landscape-notice');
  const isPhoneLandscape = document.body.classList.contains('sb-phone-mode') && window.innerWidth > window.innerHeight;
  let permDismissed = false;
  try { permDismissed = localStorage.getItem(PHONE_LANDSCAPE_DISMISS_KEY) === '1'; } catch (_) {}
  if (!isPhoneLandscape || phoneLandscapeSessionDismissed || permDismissed) {
    existing?.remove();
    return;
  }
  if (existing) return;
  const backdrop = document.createElement('div');
  backdrop.id = 'riyue-phone-landscape-notice';
  backdrop.className = 'glow-modal-backdrop phone-landscape-notice-backdrop istarry-v5-root';
  const curSkin = rootEl.getAttribute('data-skin') || 'pixel';
  backdrop.dataset.layout = 'pixel';
  backdrop.dataset.skin = curSkin;
  if (curSkin === 'lunar' || curSkin === 'vinyl') backdrop.setAttribute('data-riyue-theme', curSkin);
  setSafeHtml(backdrop, `
    <div class="glow-modal phone-landscape-notice-card" data-size="sm" role="dialog" aria-modal="true" aria-label="横屏浏览提示">
      <div class="glow-modal-body phone-landscape-notice-body">
        <h3 class="phone-landscape-notice-title">竖屏浏览体验更佳</h3>
        <p class="phone-landscape-notice-desc">手机端界面针对竖屏做了专属适配，你也可以自主选择继续在横屏下使用。</p>
      </div>
      <div class="glow-modal-foot phone-landscape-notice-foot">
        ${glowButton({ variant: 'ghost', size: 'sm', particle: 'off', label: '不再提示', dataAttrs: { 'phone-landscape-never': '' } })}
        ${glowButton({ variant: 'primary', size: 'sm', particle: 'off', label: '继续横屏使用', dataAttrs: { 'phone-landscape-continue': '' } })}
      </div>
    </div>
  `);
  backdrop.addEventListener('click', (ev) => {
    const target = ev.target as HTMLElement;
    if (target === backdrop || target.closest('[data-phone-landscape-continue]')) {
      phoneLandscapeSessionDismissed = true;
      backdrop.remove();
      return;
    }
    if (target.closest('[data-phone-landscape-never]')) {
      phoneLandscapeSessionDismissed = true;
      try { localStorage.setItem(PHONE_LANDSCAPE_DISMISS_KEY, '1'); } catch (_) {}
      backdrop.remove();
    }
  });
  document.body.appendChild(backdrop);
};
window.addEventListener('resize', syncPhoneLandscapeNotice);
window.addEventListener('orientationchange', syncPhoneLandscapeNotice);
syncPhoneLandscapeNotice();

window.addEventListener('resize', scheduleMobileStudioSticky);
window.addEventListener('orientationchange', scheduleMobileStudioSticky);
rootEl.addEventListener('wheel', onStuckToolbarWheel, { passive: false });
const cleanupAttendanceResize = installAttendanceResizeHandlers(rootEl, () => ensureAttendanceSheet(st), () => save());
const cleanupAttendanceContextMenu = installAttendanceContextMenu({
  rootEl,
  getSheet: () => ensureAttendanceSheet(st),
  uid,
  save,
  drawKeep,
  toast,
});

rootEl.addEventListener('pointerdown', (e: PointerEvent) => {
  const handle = (e.target as HTMLElement)?.closest?.('[data-studio-resizer]') as HTMLElement | null;
  if (!handle) return;
  if (window.innerWidth <= 800) return;
  const studio = handle.closest('.capture-studio') as HTMLElement | null;
  const list = studio?.querySelector('.capture-studio-list') as HTMLElement | null;
  if (!studio || !list) return;
  e.preventDefault();
  const pointerId = e.pointerId;
  try { handle.setPointerCapture(pointerId); } catch (_) {}
  const studioWidth = studio.getBoundingClientRect().width;
  const startWidth = list.getBoundingClientRect().width;
  const startX = e.clientX;
  const minWidth = 212;
  const maxWidth = Math.max(minWidth + 40, studioWidth - 340);
  let latestClientX = startX;
  let lastAppliedWidth = Math.round(startWidth);
  let nextWidth = lastAppliedWidth;
  let resizeRaf = 0;
  let finished = false;
  studio.classList.add('is-studio-resizing');
  document.body.classList.add('sb-studio-resizing');
  applyCssProps(document.body, { "cursor": 'col-resize' });

  const applyWidth = () => {
    resizeRaf = 0;
    const computed = Math.round(Math.max(minWidth, Math.min(maxWidth, startWidth + (latestClientX - startX))));
    nextWidth = computed;
    if (computed !== lastAppliedWidth) {
      lastAppliedWidth = computed;
      studio.style.setProperty('--studio-list-w', `${computed}px`);
      syncMobileStudioToolbarSticky();
    }
  };
  const onMove = (ev: PointerEvent) => {
    latestClientX = ev.clientX;
    if (!resizeRaf) {
      resizeRaf = window.requestAnimationFrame(applyWidth);
    }
  };
  const onUp = () => {
    if (finished) return;
    finished = true;
    if (resizeRaf) {
      window.cancelAnimationFrame(resizeRaf);
      resizeRaf = 0;
    }
    applyWidth();
    try { handle.releasePointerCapture(pointerId); } catch (_) {}
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    handle.removeEventListener('lostpointercapture', onUp);
    studio.classList.remove('is-studio-resizing');
    document.body.classList.remove('sb-studio-resizing');
    applyCssProps(document.body, { "cursor": '' });
    st.studioListWidth = nextWidth;
    save();
    scheduleMobileStudioSticky();
  };
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
  handle.addEventListener('lostpointercapture', onUp);
});
rootEl.addEventListener('dblclick', (e: MouseEvent) => {
  const target = e.target as HTMLElement;

  // 1. 创作空间：手稿库宽度复位
  const handle = target.closest?.('[data-studio-resizer]') as HTMLElement | null;
  if (handle) {
    const studio = handle.closest('.capture-studio') as HTMLElement | null;
    if (!studio) return;
    e.preventDefault();
    st.studioListWidth = 300;
    setCssPropImportant(studio, '--studio-list-w', '300px');
    save();
    scheduleMobileStudioSticky();
    toast('手稿库宽度已复位');
    return;
  }

  // 全周一览：表头文字与列宽已按设计规约固化，无双击重命名或拖拽贴合干扰

  // 4. 全周一览：双击行高拖拽线复位当前行行高
  const rowResizer = target.closest<HTMLElement>('.wt-row-resizer');
  if (rowResizer) {
    e.preventDefault();
    e.stopPropagation();
    const tr = rowResizer.closest<HTMLTableRowElement>('tr.wt-row');
    const rowKey = rowResizer.dataset.resizeRowKey || tr?.dataset.weekPlanId || tr?.dataset.rowDate;
    if (rowKey && st.weekTableRowHeights && st.weekTableRowHeights[rowKey]) {
      delete st.weekTableRowHeights[rowKey];
    } else {
      st.weekTableRowHeight = 40;
    }
    save();
    drawKeep();
    toast('已复位该行默认高度 ✨');
    return;
  }

  // 4.5 单日聚焦 / 月计划卡片：双击进入弹窗编辑（平板/手机）
  const monthGoalCard = target.closest<HTMLElement>('.month-sprint-card:not(.is-editing)');
  if (monthGoalCard && (document.body.classList.contains('sb-tablet-mode') || document.body.classList.contains('sb-phone-mode'))) {
    const mid = monthGoalCard.dataset.selectMonthGoal || monthGoalCard.dataset.monthGoalDrag;
    if (mid) {
      const mp = (st.monthPlans || []).find((x: any) => x.id === mid);
      if (mp) { e.preventDefault(); openTouchMonthPlanSheet(mp); return; }
    }
  }
  const monthSchedRow = target.closest<HTMLElement>('.dated-plan-row:not(.is-editing):not(.is-multi-day-toggle)');
  if (monthSchedRow && !target.closest('button, input, textarea, select, a, .item-action-toolbar')) {
    const wid = monthSchedRow.dataset.monthScheduleDrag || monthSchedRow.querySelector<HTMLElement>('[data-copy-week-plan]')?.dataset.copyWeekPlan;
    if (wid) {
      e.preventDefault();
      if (document.body.classList.contains('sb-tablet-mode') || document.body.classList.contains('sb-phone-mode')) {
        const wp = (st.weekPlans || []).find((x: any) => x.id === wid);
        if (wp) { openTouchWeekPlanEditSheet(wp); return; }
      }
      st.editingWeekPlanId = wid;
      save();
      drawKeep();
      setTimeout(() => {
        const input = rootEl.querySelector<HTMLInputElement>(`form[data-form="week-plan-edit"][data-week-id="${CSS.escape(wid)}"] input[name="title"]`);
        if (input) {
          input.focus();
          const len = input.value.length;
          try { input.setSelectionRange(len, len); } catch (_) {}
        }
      }, 30);
      return;
    }
  }
  const focusTaskCard = target.closest<HTMLElement>('.week-desk-v4-task:not(.is-editing), .wt-dual-item:not(.is-editing)');
  if (focusTaskCard && !target.closest('button, input, textarea, select, a, .item-action-toolbar')) {
    const wid = focusTaskCard.dataset.weekPlanId
      || focusTaskCard.querySelector<HTMLElement>('[data-edit-week-plan]')?.dataset.editWeekPlan
      || focusTaskCard.querySelector<HTMLElement>('[data-copy-week-plan]')?.dataset.copyWeekPlan;
    if (wid) {
      e.preventDefault();
      if (document.body.classList.contains('sb-tablet-mode') || document.body.classList.contains('sb-phone-mode')) {
        const planItem = (st.weekPlans || []).find((x: any) => x.id === wid);
        if (planItem) { openTouchWeekPlanEditSheet(planItem); return; }
      }
      st.editingWeekPlanId = wid;
      save();
      drawKeep();
      setTimeout(() => {
        const input = rootEl.querySelector<HTMLInputElement>(`form[data-form="week-plan-edit"][data-week-id="${CSS.escape(wid)}"] input[name="title"]`);
        if (input) {
          input.focus();
          const len = input.value.length;
          try { input.setSelectionRange(len, len); } catch (_) {}
        }
      }, 30);
      return;
    }
  }

  // 5. 全周一览：双击任何一个单元格/框进入可编辑状态（平板/手机走顶部浮层编辑卡）
  const cell = target.closest<HTMLElement>('.week-excel-table td');
  if (cell) {
    if (target.closest('button, input, select, a')) return;
    const row = cell.closest<HTMLElement>('tr.wt-row');
    if (row && !row.classList.contains('is-editing')) {
      const planId = row.dataset.weekPlanId;
      if (planId) {
        e.preventDefault();
        if (document.body.classList.contains('sb-tablet-mode') || document.body.classList.contains('sb-phone-mode')) {
          const planItem = (st.weekPlans || []).find((x: any) => x.id === planId);
          if (planItem) { openTouchWeekPlanEditSheet(planItem); return; }
        }
        st.editingWeekPlanId = planId;
        save();
        drawKeep();
        setTimeout(() => {
          const editRow = rootEl.querySelector<HTMLElement>(`tr[data-editing-row="${planId}"]`);
          if (editRow) {
            if (cell.classList.contains('wt-col-time')) {
              editRow.querySelector<HTMLInputElement>('input[data-edit-field="timeStart"]')?.focus();
            } else if (cell.classList.contains('wt-col-parent')) {
              const ddBtn = editRow.querySelector<HTMLElement>('[data-toggle-year-goal-dd], select[name="parentMonthPlanId"], input[data-edit-field="title"]');
              ddBtn?.focus();
              if (ddBtn?.hasAttribute('data-toggle-year-goal-dd')) ddBtn.click();
            } else {
              const titleInput = editRow.querySelector<HTMLInputElement>('input[data-edit-field="title"]');
              if (titleInput) {
                titleInput.focus();
                const len = titleInput.value.length;
                try { titleInput.setSelectionRange(len, len); } catch (_) {}
              }
            }
          }
        }, 30);
        return;
      }
    }
    const emptyRow = cell.closest<HTMLElement>('tr.wt-row-empty');
    if (emptyRow && emptyRow.dataset.rowDate) {
      e.preventDefault();
      const addBtn = emptyRow.querySelector<HTMLElement>('[data-table-add-plan]');
      if (addBtn) addBtn.click();
      return;
    }
  }
});
rootEl.addEventListener('keydown', (e: KeyboardEvent) => {
  const handle = (e.target as HTMLElement)?.closest?.('[data-studio-resizer]') as HTMLElement | null;
  if (!handle) return;
  const dir = e.key === 'ArrowLeft' ? -16 : (e.key === 'ArrowRight' ? 16 : 0);
  if (!dir) return;
  const studio = handle.closest('.capture-studio') as HTMLElement | null;
  if (!studio) return;
  e.preventDefault();
  e.stopPropagation();
  const measured = handle.closest('.capture-studio')?.querySelector('.capture-studio-list') as HTMLElement | null;
  const current = Math.round(Number(st.studioListWidth) || measured?.getBoundingClientRect().width || 300);
  const studioWidth = studio.getBoundingClientRect().width;
  const next = Math.max(212, Math.min(Math.max(252, studioWidth - 340), current + dir));
  st.studioListWidth = next;
  studio.style.setProperty('--studio-list-w', `${next}px`);
  save();
  scheduleMobileStudioSticky();
});

rootEl.addEventListener('keydown', (e: KeyboardEvent) => {
  const card = (e.target as HTMLElement).closest<HTMLElement>('[data-select-month-goal]');
  if (!card || e.target !== card || (e.key !== 'Enter' && e.key !== ' ')) return;
  e.preventDefault();
  const id = card.dataset.selectMonthGoal;
  st.selectedMonthGoalId = st.selectedMonthGoalId === id ? null : id;
  st.prefillMonthPlan = null;
  save(); drawKeep();
});

// 仅阻止图片/悟空装饰元素触发浏览器默认拖图（卡片排序已完全由 unifiedDragSort 接管）
rootEl.addEventListener('dragstart', (e: DragEvent) => {
  const target = e.target as HTMLElement | null;
  if (target?.closest?.('.nav-dragon-goku-slab, .nav-goku-img, img')) {
    e.preventDefault();
  }
});

// Draggable 7-Star Dragon Ball (Mathematically locked to cursor, zero lag, stays wherever dropped)
let dragonDrag: any = null;
let popoverDrag: {
  startX: number;
  startY: number;
  baseTx: number;
  baseTy: number;
  minTx: number;
  maxTx: number;
  minTy: number;
  maxTy: number;
  lastTx: number;
  lastTy: number;
  moved: boolean;
  popEl: HTMLElement;
  headerEl?: HTMLElement;
} | null = null;
let justDraggedPopover = false;

const onWindowPointerDown = (e: any) => {
  const dragHeader = e.target.closest('[data-sky-station-drag-header]');
  if (dragHeader && !e.target.closest('[data-sky-station-close], input, select, button')) {
    if (document.body.classList.contains('sb-phone-mode') || document.body.classList.contains('sb-tablet-mode')) return;
    e.preventDefault();
    e.stopPropagation();
    const pop = dragHeader.closest('#skyStationPopover') as HTMLElement;
    if (pop) {
      const rect = pop.getBoundingClientRect();
      const baseTx = typeof st.skyStationPos?.tx === 'number' ? st.skyStationPos.tx : 0;
      const baseTy = typeof st.skyStationPos?.ty === 'number' ? st.skyStationPos.ty : 0;
      const pad = 12;
      const minTx = baseTx - (rect.left - pad);
      const maxTx = baseTx + (window.innerWidth - pad - rect.right);
      const minTy = baseTy - (rect.top - pad);
      const maxTy = baseTy + (window.innerHeight - pad - rect.bottom);
      popoverDrag = {
        startX: e.clientX,
        startY: e.clientY,
        baseTx,
        baseTy,
        minTx: Math.min(minTx, maxTx),
        maxTx: Math.max(minTx, maxTx),
        minTy: Math.min(minTy, maxTy),
        maxTy: Math.max(minTy, maxTy),
        lastTx: baseTx,
        lastTy: baseTy,
        moved: false,
        popEl: pop,
        headerEl: dragHeader as HTMLElement
      };
      try { dragHeader.setPointerCapture(e.pointerId); } catch(err) {}
    }
    return;
  }

  const handle = e.target.closest('[data-dragon-drag-handle], .pixel-dragon-core, .pixel-dragon-ball, .pixel-dragon-widget');
  if(!handle) return;
  if(e.target.closest('button, [data-dragon-toggle-collapse], [data-timer-toggle], [data-timer-reset], [data-timer-preset], .pixel-dragon-radar-hud')) return;
  const widget = handle.closest('.pixel-dragon-widget') as HTMLElement;
  if(!widget) return;
  const wRect = widget.getBoundingClientRect();
  const currentStyleLeft = parseFloat(widget.style.left) || wRect.left;
  const currentStyleTop = parseFloat(widget.style.top) || wRect.top;
  const offsetParentX = wRect.left - currentStyleLeft;
  const offsetParentY = wRect.top - currentStyleTop;
  const bounds = getDragonBounds(wRect.width, wRect.height);
  dragonDrag = {
    startX: e.clientX,
    startY: e.clientY,
    initScreenX: wRect.left,
    initScreenY: wRect.top,
    offsetParentX,
    offsetParentY,
    widget,
    w: wRect.width,
    h: wRect.height,
    moved: false,
    bounds,
    lastX: wRect.left,
    lastY: wRect.top
  };
  try { widget.setPointerCapture(e.pointerId); } catch(err) {}
  e.preventDefault();
};
window.addEventListener('pointerdown', onWindowPointerDown);

const onWindowPointerMove = (e: any) => {
  if (popoverDrag) {
    const dx = e.clientX - popoverDrag.startX;
    const dy = e.clientY - popoverDrag.startY;
    if (!popoverDrag.moved) {
      if (Math.abs(dx) < 4 && Math.abs(dy) < 4) return;
      popoverDrag.moved = true;
      justDraggedPopover = true;
      popoverDrag.popEl.classList.add('is-dragging', 'has-been-dragged');
    }
    const tx = Math.round(Math.max(popoverDrag.minTx, Math.min(popoverDrag.maxTx, popoverDrag.baseTx + dx)));
    const ty = Math.round(Math.max(popoverDrag.minTy, Math.min(popoverDrag.maxTy, popoverDrag.baseTy + dy)));
    popoverDrag.lastTx = tx;
    popoverDrag.lastTy = ty;
    popoverDrag.popEl.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
    return;
  }

  if(!dragonDrag) return;
  const dx = e.clientX - dragonDrag.startX;
  const dy = e.clientY - dragonDrag.startY;

  const dragThreshold = e.pointerType === 'touch' ? 6 : 2;
  if(!dragonDrag.moved && (Math.abs(dx) > dragThreshold || Math.abs(dy) > dragThreshold)) {
    dragonDrag.moved = true;
    dragonDrag.widget.classList.add('is-dragging');
  }

  const targetScreenX = dragonDrag.initScreenX + dx;
  const targetScreenY = dragonDrag.initScreenY + dy;

  const clampedX = Math.max(dragonDrag.bounds.minX, Math.min(dragonDrag.bounds.maxX, targetScreenX));
  const clampedY = Math.max(dragonDrag.bounds.minY, Math.min(dragonDrag.bounds.maxY, targetScreenY));

  // Direct synchronous assignment: Zero delay, locks onto mouse cursor with 100% precision
  dragonDrag.widget.style.left = `${Math.round(clampedX - dragonDrag.offsetParentX)}px`;
  dragonDrag.widget.style.top = `${Math.round(clampedY - dragonDrag.offsetParentY)}px`;
  applyCssProps(dragonDrag.widget, { "right": 'auto' });
  applyCssProps(dragonDrag.widget, { "bottom": 'auto' });

  dragonDrag.lastX = clampedX;
  dragonDrag.lastY = clampedY;

  const isRight = (clampedX - dragonDrag.bounds.minX) > (dragonDrag.bounds.maxX - dragonDrag.bounds.minX) / 2;
  const isBottom = (clampedY - dragonDrag.bounds.minY) > (dragonDrag.bounds.maxY - dragonDrag.bounds.minY) / 2;
  dragonDrag.widget.classList.toggle('dock-right', isRight);
  dragonDrag.widget.classList.toggle('dock-bottom', isBottom);
};
window.addEventListener('pointermove', onWindowPointerMove);

const endDragonDrag = (e?: any) => {
  if (popoverDrag) {
    if (e && popoverDrag.headerEl) {
      try { popoverDrag.headerEl.releasePointerCapture(e.pointerId); } catch(err) {}
    }
    const moved = popoverDrag.moved;
    const finalTx = popoverDrag.lastTx;
    const finalTy = popoverDrag.lastTy;
    popoverDrag.popEl.classList.remove('is-dragging');
    popoverDrag = null;
    if (moved) {
      st.skyStationPos = { tx: finalTx, ty: finalTy };
      save();
      setTimeout(() => { justDraggedPopover = false; }, 160);
    } else {
      justDraggedPopover = false;
    }
  }
  if(!dragonDrag) return;
  const wasMoved = dragonDrag.moved;
  const widget = dragonDrag.widget;
  widget.classList.remove('is-dragging');
  if (e && widget.hasPointerCapture && widget.hasPointerCapture(e.pointerId)) {
    try { widget.releasePointerCapture(e.pointerId); } catch(err) {}
  }
  if(wasMoved) {
    const { minX, maxX, minY, maxY } = dragonDrag.bounds;
    const availW = Math.max(1, maxX - minX);
    const availH = Math.max(1, maxY - minY);
    const xPct = Math.round(Math.max(0, Math.min(100, ((dragonDrag.lastX - minX) / availW) * 100)) * 10) / 10;
    const yPct = Math.round(Math.max(0, Math.min(100, ((dragonDrag.lastY - minY) / availH) * 100)) * 10) / 10;
    st.dragonPos = { x: xPct, y: yPct };
    persistDragonPos(st.dragonPos);
    syncDragonWidgetPos();
    save();
  } else {
    dragonInteract();
  }
  dragonDrag = null;
};
window.addEventListener('pointerup', endDragonDrag);
window.addEventListener('pointercancel', endDragonDrag);

// Global click-outside to close sky station popover anywhere on screen
const onGlobalSkyStationPointerDown = (e: any) => {
  if (st.skyStationOpen) {
    if (justDraggedPopover) return;
    // 点击模糊遮罩交由统一防幽灵点击拦截器（onModalBackdropBlankDown / Release）在抬起阶段关闭，不在 pointerdown 移除 DOM
    if ((e.target as HTMLElement | null)?.closest?.('.sky-station-backdrop')) return;
    const pop = document.querySelector('#skyStationPopover');
    const chip = document.querySelector('[data-toggle-sky-station]');
    if (pop && !pop.contains(e.target) && (!chip || !chip.contains(e.target))) {
      st.skyStationOpen = false;
      save();
      armModalCloseClickSwallow();
      document.querySelectorAll('#skyStationPopover, #skyStationBackdrop').forEach(el => el.remove());
      drawKeep();
    }
  }
};
window.addEventListener('pointerdown', onGlobalSkyStationPointerDown);

const onSkyStationKeyDown = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && st.skyStationOpen) {
    st.skyStationOpen = false;
    save();
    document.querySelectorAll('#skyStationPopover, #skyStationBackdrop').forEach(el => el.remove());
    drawKeep();
  }
};
function pauseTimerOnExit() {
  if (st.timer?.running) {
    st.timer.remaining = currentTimer();
    st.timer.running = false;
    st.timer.endAt = 0;
    save();
  }
}
const onExternalStateSync = (e: Event) => {
  const incoming = (e as CustomEvent)?.detail;
  if (!incoming || typeof incoming !== 'object') return;
  syncStudioEditorBeforeSwitch();
  // 外部同步必须与本机当前状态合并，绝不能直接覆盖：
  // 否则本机刚新增、对端尚未读到的内容会被一份旧快照整体顶掉。
  const safe = mergeWorkbenchStates(st, incoming) || st;
  const syncFields = [
    'yearPlans', 'monthPlans', 'weekPlans', 'quadrantItems', 'financeRecords', 'tasks', 'notes',
    'compassGoals', 'reviews', 'projects', 'trash',
    'deletedIds', 'focusHistory', 'focusStats', 'focusModeStats', 'focusSessions',
    'maxFlowDays', 'maxFlowFocus', 'maxFlowTier', 'todayStars', 'dragonDailyBalls', 'flowResetAt',
    'dragonStars', 'savedAt', 'noteVisibility', 'attendanceSheet', 'attendanceBook',
  ];
  for (const field of syncFields) {
    if (safe[field] !== undefined) st[field] = safe[field];
  }
  try { lastSavedSnapshotObj = JSON.parse(JSON.stringify(st)); } catch (_) {}
  lastBusinessHash = computeBusinessStateHash(st);
  drawKeep();
};
window.addEventListener('riyue-external-state-sync', onExternalStateSync);

window.addEventListener('beforeunload', pauseTimerOnExit);
window.addEventListener('keydown', onSkyStationKeyDown);

window.addEventListener('resize', syncDragonWidgetPos);
let resizeRaf = 0;
let orientationTimer: ReturnType<typeof setTimeout> | null = null;
const tabletPortraitMql = typeof window.matchMedia === 'function' ? window.matchMedia('(max-width: 960px)') : null;
let lastTabletPortrait = document.body.classList.contains('sb-tablet-mode') && (tabletPortraitMql ? tabletPortraitMql.matches : window.innerWidth <= 960);

const applyWorkbenchResponsiveLayout = () => {
  const isTablet = document.body.classList.contains('sb-tablet-mode');
  const isTabletPortrait = isTablet && (tabletPortraitMql ? tabletPortraitMql.matches : window.innerWidth <= 960);
  lastTabletPortrait = isTabletPortrait;
  // 导航位置优先于键盘状态：横竖屏切换后即使键盘还开着，也必须把导航栏恢复成当前方向应有的位置
  if (isTablet && rootEl.dataset.navPos !== effectiveNavPos()) {
    // 用 View Transition 做淡入淡出，转屏时导航从左侧↔顶部切换不再硬闪
    try {
      const doc: any = document as any;
      if (typeof doc.startViewTransition === 'function') {
        doc.startViewTransition(() => { drawKeep(); });
      } else {
        drawKeep();
      }
    } catch (_) {
      drawKeep();
    }
    return;
  }
  if (document.body.classList.contains('sb-kb-open')) return;
  if (st.page !== 'home') return;
  setupMobileHomeSwipe();
  setupMobileBottomTabBar();
  fitHomeTaskList(true);
  fitHomeMemoList(true);
  fitHomeCardHeights();
};

const onWorkbenchResize = () => {
  const isTablet = document.body.classList.contains('sb-tablet-mode');
  const isTabletPortrait = isTablet && (tabletPortraitMql ? tabletPortraitMql.matches : window.innerWidth <= 960);
  // 只要方向或导航位置需要变化，就立刻重排——不依赖 lastTabletPortrait 是否更新
  const navNeedsUpdate = isTablet && rootEl.dataset.navPos !== effectiveNavPos();
  if (isTablet && (isTabletPortrait !== lastTabletPortrait || navNeedsUpdate)) {
    if (resizeRaf) { cancelAnimationFrame(resizeRaf); resizeRaf = 0; }
    applyWorkbenchResponsiveLayout();
    return;
  }
  if (document.body.classList.contains('sb-kb-open')) return;
  if (resizeRaf) cancelAnimationFrame(resizeRaf);
  resizeRaf = requestAnimationFrame(() => {
    resizeRaf = 0;
    applyWorkbenchResponsiveLayout();
  });
};
const onOrientationChange = () => {
  applyWorkbenchResponsiveLayout();
  if (orientationTimer) clearTimeout(orientationTimer);
  orientationTimer = setTimeout(() => {
    orientationTimer = null;
    applyWorkbenchResponsiveLayout();
    // iPad 旋转后 innerWidth 有时滞后更新，再补一次确保导航位置恢复成当前方向应有的样式
    setTimeout(() => applyWorkbenchResponsiveLayout(), 220);
  }, 80);
};
const onTabletPortraitMqlChange = () => {
  if (document.body.classList.contains('sb-tablet-mode')) {
    applyWorkbenchResponsiveLayout();
  }
};
window.addEventListener('resize', onWorkbenchResize);
window.addEventListener('orientationchange', onOrientationChange);
tabletPortraitMql?.addEventListener?.('change', onTabletPortraitMqlChange);

// 桌面端/平板端：鼠标停留在内容区两侧点阵留白、侧栏缝隙或外层 padding 上滚轮时，转发到主内容滚动容器，彻底消除滚动死区
const onMarginWheelForward = (e: WheelEvent) => {
  if (document.body.classList.contains('sb-phone-mode')) return;
  if (!e.deltaY) return;
  const target = e.target as HTMLElement | null;
  if (!target) return;
  if (target.closest('.pixel-side-rail, .zhiku-pixel-rail, .topbar, .pixel-inner-container, .zhiku-workspace > .wp-body, .glow-modal, .studio-note-menu-portal')) return;
  const scroller = rootEl.querySelector<HTMLElement>('.pixel-flow-wrap > .pixel-inner-container, .zhiku-workspace > .wp-body');
  if (scroller && scroller.scrollHeight > scroller.clientHeight + 1) {
    scroller.scrollTop += e.deltaY;
  }
};
rootEl.addEventListener('wheel', onMarginWheelForward, { passive: true });

const unbindDialogDrag = bindUniversalDraggable(rootEl);
// 统一弹窗组件：背景模糊 / 统一居中 / 拖拽 / 打开不弹键盘（四者各有独立开关，见 modal-shell.ts）
const teardownModalShell = setupModalShell();

const onSyncSettings = (e: any) => {
  if (e?.detail) {
    if (e.detail.hiddenModules) {
      st.hiddenModules = { ...(st.hiddenModules || {}), ...e.detail.hiddenModules };
    }
    if (e.detail.fullState) {
      // 保持 st 引用不变（用 Object.assign 而非重新赋值），避免状态快照/闭包指向旧对象
      Object.assign(st, e.detail.fullState);
    }
    save();
    draw();
  }
};
const onOpenInternalSettings = (ev?: Event) => {
  const tab = (ev as CustomEvent)?.detail?.tab;
  st.page = 'settings';
  st.settingsPrefActiveTab = tab || 'all';
  save();
  draw();
};
window.addEventListener('riyue-open-internal-settings', onOpenInternalSettings);
window.addEventListener('riyue-sync-settings', onSyncSettings);

  const initialSkyHeight = [140, 170, 210, 250].includes(st.skyBannerHeight) ? st.skyBannerHeight : 140;
  rootEl.style.setProperty('--pixel-sky-height', `${initialSkyHeight}px`);
  const timerId = window.setInterval(tick, 1000);
  const weatherTimerId = window.setInterval(() => {
    if (typeof document !== 'undefined' && document.hidden) return;
    void refreshDeviceLocationAndWeather();
  }, 60_000);
  draw();
  void refreshDeviceLocationAndWeather();
  if(!storageOK)toast('本浏览器禁止本地存储，数据可能无法保留');if(pendingLoadWarning){toast(pendingLoadWarning);pendingLoadWarning='';}

let weekResizeState: { layout: HTMLElement; handle: HTMLElement; startX: number; startW: number; curW: number; pointerId: number } | null = null;
const onWeekResizerPointerMove = (ev: PointerEvent) => {
  if (!weekResizeState || ev.pointerId !== weekResizeState.pointerId) return;
  const nextW = Math.max(180, Math.min(360, Math.round(weekResizeState.startW + (ev.clientX - weekResizeState.startX))));
  weekResizeState.curW = nextW;
  weekResizeState.layout.style.setProperty('--week-side-width', `${nextW}px`);
};
const endWeekResizerDrag = (commit: boolean) => {
  if (!weekResizeState) return;
  const { curW: finalW, handle, pointerId } = weekResizeState;
  weekResizeState = null;
  try { handle.releasePointerCapture?.(pointerId); } catch (_) {}
  document.body.classList.remove('sb-week-resizing');
  window.removeEventListener('pointermove', onWeekResizerPointerMove, true);
  window.removeEventListener('pointerup', onWeekResizerPointerUp, true);
  window.removeEventListener('pointercancel', onWeekResizerPointerCancel, true);
  if (commit && finalW >= 180 && finalW <= 360) {
    (st as any).weekSideWidth = finalW;
    saveDebounced(180);
  }
};
const onWeekResizerPointerUp = (ev: PointerEvent) => {
  if (!weekResizeState || ev.pointerId !== weekResizeState.pointerId) return;
  endWeekResizerDrag(true);
};
const onWeekResizerPointerCancel = (ev: PointerEvent) => {
  if (!weekResizeState || ev.pointerId !== weekResizeState.pointerId) return;
  endWeekResizerDrag(false);
};
const onWeekResizerPointerDown = (ev: PointerEvent) => {
  if (document.body.classList.contains('sb-phone-mode')) return;
  const target = ev.target as HTMLElement | null;
  const handle = target?.closest<HTMLElement>('[data-week-side-resizer]');
  if (!handle) return;
  const layout = handle.closest<HTMLElement>('.week-desk-v4-layout');
  const side = layout?.querySelector<HTMLElement>('.week-desk-v4-side');
  if (!layout || !side) return;
  ev.preventDefault();
  ev.stopPropagation();
  const startW = Math.round(side.getBoundingClientRect().width) || Number((st as any).weekSideWidth || 224);
  weekResizeState = { layout, handle, startX: ev.clientX, startW, curW: startW, pointerId: ev.pointerId };
  try { handle.setPointerCapture?.(ev.pointerId); } catch (_) {}
  document.body.classList.add('sb-week-resizing');
  window.addEventListener('pointermove', onWeekResizerPointerMove, true);
  window.addEventListener('pointerup', onWeekResizerPointerUp, true);
  window.addEventListener('pointercancel', onWeekResizerPointerCancel, true);
};
rootEl.addEventListener('pointerdown', onWeekResizerPointerDown, true);

  return () => {
    unifiedDragSort.destroy();
    endWeekResizerDrag(false);
    rootEl.removeEventListener('pointerdown', onWeekResizerPointerDown, true);
    syncStudioEditorBeforeSwitch();
    if (navSaveTimer) {
      clearTimeout(navSaveTimer);
      navSaveTimer = null;
      save();
    }
    if (studioHistoryTimer) {
      clearTimeout(studioHistoryTimer);
      studioHistoryTimer = null;
    }
    pauseTimerOnExit();
    window.removeEventListener('beforeunload', pauseTimerOnExit);
    clearInterval(timerId);
    clearInterval(weatherTimerId);
    homeTaskListObserver?.disconnect();
    homeMemoListObserver?.disconnect();
    gokuTravelObserver?.disconnect();
    skyVisibilityObserver?.disconnect();
    studioTitleObserver.disconnect();
    teardownModalOpenState();
    cleanupCaptureCenter?.();
    cleanupCaptureCenter = null;
    mobileHomeSwipeCtrl?.destroy();
    mobileHomeSwipeCtrl = null;
    closeCustomDropdowns();
    document.removeEventListener('click', onDocumentDropdownClick, true);
    document.removeEventListener('keydown', onTrashNoticeKeyDown, true);
    document.removeEventListener('change', onDocumentChange);
    document.removeEventListener('click', onDocumentClick);
    window.removeEventListener('pointerdown', onModalBackdropBlankDown, true);
    window.removeEventListener('mousedown', onModalBackdropBlankDown, true);
    window.removeEventListener('touchstart', onModalBackdropBlankDown, true);
    window.removeEventListener('touchend', onModalBackdropBlankRelease, true);
    window.removeEventListener('pointerup', onModalBackdropBlankRelease, true);
    window.removeEventListener('click', onModalBackdropBlankRelease, true);
    document.removeEventListener('pointerdown', onYearEditorBackdropPress, true);
    document.removeEventListener('mousedown', onYearEditorBackdropPress, true);
    document.removeEventListener('click', onYearEditorBackdropClose, true);
    modalHostObserver.disconnect();
    window.removeEventListener('pointerdown', onWindowPointerDown);
    window.removeEventListener('pointermove', onWindowPointerMove);
    window.removeEventListener('pointerup', endDragonDrag);
    window.removeEventListener('pointercancel', endDragonDrag);
    window.removeEventListener('resize', syncDragonWidgetPos);
    if (resizeRaf) cancelAnimationFrame(resizeRaf);
    if (orientationTimer) clearTimeout(orientationTimer);
    window.removeEventListener('resize', onWorkbenchResize);
    window.removeEventListener('orientationchange', onOrientationChange);
    tabletPortraitMql?.removeEventListener?.('change', onTabletPortraitMqlChange);
    window.removeEventListener('pointerdown', onGlobalSkyStationPointerDown);
    window.removeEventListener('keydown', onSkyStationKeyDown);
    homeStudyDisposed = true;
    window.removeEventListener('riyue-zhiku-reading-updated', onZhikuReadingUpdated);
    window.removeEventListener('riyue-zhiku-external-sync', onZhikuReadingUpdated);
    window.removeEventListener('riyue-open-internal-settings', onOpenInternalSettings);
    window.removeEventListener('riyue-sync-settings', onSyncSettings);
    window.removeEventListener('riyue-external-state-sync', onExternalStateSync);
    window.removeEventListener('keydown', onStudioShortcutKey, true);
    document.removeEventListener('selectionchange', onStudioSelectionChange);
    window.removeEventListener('scroll', onCustomDropdownScroll, true);
    window.removeEventListener('resize', onCustomDropdownScroll);
    window.removeEventListener('resize', queueStudioTitleSync);
    window.removeEventListener('scroll', onStudioStickyScroll, true);
    window.removeEventListener('touchmove', onStudioStickyScroll, true);
    window.removeEventListener('touchend', scheduleMobileStudioSticky, true);
    window.removeEventListener('resize', syncPhoneLandscapeNotice);
    window.removeEventListener('orientationchange', syncPhoneLandscapeNotice);
    document.getElementById('riyue-phone-landscape-notice')?.remove();
    window.removeEventListener('resize', scheduleMobileStudioSticky);
    window.removeEventListener('orientationchange', scheduleMobileStudioSticky);
    rootEl.removeEventListener('wheel', onStuckToolbarWheel);
    rootEl.removeEventListener('wheel', onMarginWheelForward);
    cleanupAttendanceResize();
    cleanupAttendanceContextMenu();
    if (mobileStudioStickyRaf) window.cancelAnimationFrame(mobileStudioStickyRaf);
    if (studioSelSyncRaf) { window.cancelAnimationFrame(studioSelSyncRaf); studioSelSyncRaf = 0; }
    if (studioHistoryTimer) { window.clearTimeout(studioHistoryTimer); studioHistoryTimer = null; }
    studioHistory.clear();
    closeStudioContextMenu();
    closeStudioNoteActionMenu();
    closeStudioPalette();
    clearStudioMultiSelection();
    closeTouchEditSheet();
    closeTrashNoticeModal(true);
    closeWeekOverviewModal();
    const decomposePortal = document.getElementById('riyue-decompose-portal');
    (decomposePortal as any)?._cleanupEsc?.();
    (decomposePortal as any)?._cleanupCenter?.();
    decomposePortal?.remove();
    document.getElementById('riyue-flow-rule-portal')?.remove();
    const flowResetPortal = document.getElementById('riyue-flow-reset-portal');
    if (flowResetPortal) {
      (flowResetPortal as any)._cleanup?.();
      flowResetPortal.remove();
    }
    document.querySelectorAll('.month-date-popover').forEach((el) => el.remove());
    closeStudioContextMenu();
    unbindDialogDrag();
    teardownModalShell();
    flowStatsStripHandle?.destroy();
    flowStatsStripHandle = null;
    todoFilterBarHandle?.destroy();
    todoFilterBarHandle = null;
    memoFilterBarHandle?.destroy();
    memoFilterBarHandle = null;
    homeTaskListHandle?.destroy();
    homeTaskListHandle = null;
    homeMemoListHandle?.destroy();
    homeMemoListHandle = null;
    studioPreviewComponent?.unload();
  };
}
