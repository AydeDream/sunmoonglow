/**
 * 日月同辉 (SunMoonGlow) - 「财务管理」专业个人账本（仅个人版 / SunMoonMobile 开放）
 *
 * 严格调用已封版 UI 组件（UI_COMPONENTS.md）：
 *   - glowButton / .gradient-glow-btn
 *   - .glow-card (data-variant="section" / "item", data-hover="none")
 *   - glowTag / .glow-tag
 *   - .glow-input + .glow-input-wrap
 *   - renderGlowSegment (.glow-segment)
 */

import { esc, glowButton, renderGlowSegment } from '../ui-components';

export type FinanceType = 'expense' | 'income' | 'transfer';

export interface FinanceRecord {
  id: string;
  type: FinanceType;
  amount: number;
  category: string;
  date: string; // YYYY-MM-DD
  note?: string;
  account?: string;
  toAccount?: string; // 仅转账时使用
  createdAt?: number;
  updatedAt?: number;
}

export const EXPENSE_CATEGORIES = ['餐饮', '交通', '日用', '居住', '学习', '娱乐', '医疗', '人情', '其他'] as const;
export const INCOME_CATEGORIES = ['工资', '副业', '理财', '礼金', '退款', '其他'] as const;
export const FINANCE_ACCOUNTS = ['微信', '支付宝', '银行卡', '现金'] as const;

const WEEKDAY_CN = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

const CHART_PALETTE = [
  '#d93848', // 珊瑚红
  '#e87622', // 灵感暖橙
  '#d4a517', // 暖金黄
  '#3b82b8', // 静谧蓝
  '#2e9e6b', // 青绿
  '#8b5cf6', // 柔紫
  '#9a8f7f', // 暖灰
];

const SMART_CATEGORY_RULES: Array<{ type: 'expense' | 'income'; category: string; keywords: string[] }> = [
  { type: 'income', category: '工资', keywords: ['工资', '发薪', '薪资', '底薪', '奖金', '年终'] },
  { type: 'income', category: '副业', keywords: ['副业', '稿费', '兼职', '接单', '分成', '佣金', '提成'] },
  { type: 'income', category: '理财', keywords: ['理财', '分红', '利息', '基金', '股票', '收益'] },
  { type: 'income', category: '退款', keywords: ['退款', '退货', '返现', '报销'] },
  { type: 'income', category: '礼金', keywords: ['红包', '礼金', '压岁'] },
  { type: 'expense', category: '餐饮', keywords: ['早饭', '早餐', '午饭', '午餐', '晚饭', '晚餐', '夜宵', '外卖', '奶茶', '咖啡', '吃饭', '火锅', '烧烤', '水果', '零食', '买菜', '餐饮', '面包', '瑞幸', '星巴克'] },
  { type: 'expense', category: '交通', keywords: ['打车', '滴滴', '地铁', '公交', '高铁', '火车', '机票', '加油', '停车', '高速', '共享单车', '骑车', '交通', '过路费'] },
  { type: 'expense', category: '居住', keywords: ['房租', '水费', '电费', '燃气', '物业', '宽带', '网费', '话费', '房贷', '居住'] },
  { type: 'expense', category: '学习', keywords: ['买书', '书本', '课程', '学费', '资料', '会员', '软件', '学习', '培训', '文具'] },
  { type: 'expense', category: '医疗', keywords: ['看病', '买药', '药店', '医院', '体检', '挂号', '牙科', '洗牙', '医疗'] },
  { type: 'expense', category: '娱乐', keywords: ['电影', '游戏', '旅游', '门票', '唱歌', '演出', '音乐', '娱乐', '景点', '民宿', '酒店'] },
  { type: 'expense', category: '人情', keywords: ['礼物', '礼品', '请客', '随礼', '份子', '孝敬', '人情', '红包'] },
  { type: 'expense', category: '日用', keywords: ['超市', '日用', '纸巾', '湿巾', '洗发', '快递', '衣服', '鞋', '理发', '理容', '百货', '电池', '夹子'] },
];

export interface SmartFinanceOptions {
  defaultType?: FinanceType;
  defaultCategory?: string;
  defaultToAccount?: string;
}

/**
 * 一句话智能记账解析：
 * 例：「打车 18 微信」「午餐 32.5 支付宝」「工资 +8000 银行卡」「银行卡转微信 500」
 * 若未显式写 +/- 号且未命中强制规则，优先遵循用户当前选中的收支类型（defaultType）
 */
export function parseSmartFinanceText(
  raw: string,
  defaultDate: string,
  defaultAccount = '微信',
  options?: SmartFinanceOptions,
): Omit<FinanceRecord, 'id' | 'createdAt' | 'updatedAt'> | null {
  const text = String(raw || '').trim();
  if (!text) return null;

  // 提取金额（优先匹配带小数或紧跟 + / - / ¥ 的数字，避免误匹配日期）
  const amtMatch = text.match(/([+-])?\s*[¥￥]?\s*(\d+(?:\.\d{1,2})?)\s*元?/);
  if (!amtMatch) return null;
  const sign = amtMatch[1] || '';
  const amount = Math.round(Number(amtMatch[2]) * 100) / 100;
  if (!Number.isFinite(amount) || amount <= 0) return null;

  // 识别转账：「银行卡转微信 500」
  const transferMatch = text.match(/(微信|支付宝|银行卡|现金)\s*(?:转|转到|转入|->|→)\s*(微信|支付宝|银行卡|现金)/);
  if (transferMatch && transferMatch[1] !== transferMatch[2]) {
    const cleanedNote = text
      .replace(transferMatch[0], '')
      .replace(amtMatch[0], '')
      .replace(/^[\s,，、。:：;；]+|[\s,，、。:：;；]+$/g, '')
      .trim();
    return {
      type: 'transfer',
      amount,
      category: '账户转账',
      account: transferMatch[1],
      toAccount: transferMatch[2],
      date: defaultDate,
      note: cleanedNote || `${transferMatch[1]} → ${transferMatch[2]}`,
    };
  }

  // 识别账户
  let account = defaultAccount;
  for (const acc of FINANCE_ACCOUNTS) {
    if (text.includes(acc)) {
      account = acc;
      break;
    }
  }

  const defaultType: FinanceType = options?.defaultType || 'expense';
  const defaultCategory = String(options?.defaultCategory || '').trim();

  // 若用户在「转账」模式下直接输入金额（未写 +/- 且未命中收支关键词），沿用当前转出/转入账户
  if (!sign && defaultType === 'transfer') {
    const matchedAnyRule = SMART_CATEGORY_RULES.some((rule) => rule.keywords.some((kw) => text.includes(kw)));
    const targetToAcc = String(options?.defaultToAccount || '').trim();
    if (!matchedAnyRule && targetToAcc && targetToAcc !== account) {
      const cleanedNote = text
        .replace(amtMatch[0], ' ')
        .replace(new RegExp(account, 'g'), ' ')
        .replace(/\s+/g, ' ')
        .replace(/^[\s,，、。:：;；]+|[\s,，、。:：;；]+$/g, '')
        .trim();
      return {
        type: 'transfer',
        amount,
        category: '账户转账',
        account,
        toAccount: targetToAcc,
        date: defaultDate,
        note: cleanedNote || `${account} → ${targetToAcc}`,
      };
    }
  }

  // 识别类型与分类：
  // 1) 显式 + / - 符号具有最高优先级
  // 2) 未写符号时，若当前已选中「收入」，优先按收入解析且绝不偷偷降级为支出
  // 3) 默认「支出」模式下，支持通过收入关键词（如「工资 8000」）智能识别为收入
  let type: 'expense' | 'income' = sign === '+'
    ? 'income'
    : (sign === '-' ? 'expense' : (defaultType === 'income' ? 'income' : 'expense'));
  let category = '';

  const candidateRules = (sign === '+' || (!sign && defaultType === 'income'))
    ? SMART_CATEGORY_RULES.filter((r) => r.type === 'income')
    : (sign === '-' ? SMART_CATEGORY_RULES.filter((r) => r.type === 'expense') : SMART_CATEGORY_RULES);

  for (const rule of candidateRules) {
    if (rule.keywords.some((kw) => text.includes(kw))) {
      category = rule.category;
      if (sign !== '+' && sign !== '-') {
        type = rule.type;
      }
      break;
    }
  }

  // 售卖/闲置变现类语义（如「卖琴 380」「卖旧书 50」），排除「外卖」
  if (!category && sign !== '-' && /卖|出售|转手|闲鱼|收款|入账|进账|回款/.test(text) && !text.includes('外卖')) {
    type = 'income';
    category = (defaultType === 'income' && (INCOME_CATEGORIES as readonly string[]).includes(defaultCategory) && defaultCategory !== INCOME_CATEGORIES[0])
      ? defaultCategory
      : '其他';
  }

  if (!category) {
    if (type === 'income') {
      category = (defaultType === 'income' && (INCOME_CATEGORIES as readonly string[]).includes(defaultCategory) && defaultCategory !== INCOME_CATEGORIES[0])
        ? defaultCategory
        : '其他';
    } else {
      category = '其他';
    }
  }

  // 清理备注（去掉金额、账户名与首尾残留标点）
  let note = text
    .replace(amtMatch[0], ' ')
    .replace(new RegExp(account, 'g'), ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[\s,，、。:：;；]+|[\s,，、。:：;；]+$/g, '')
    .trim();
  if (!note) note = category;

  return {
    type,
    amount,
    category,
    account,
    date: defaultDate,
    note,
  };
}

export function formatMoney(val: number): string {
  const n = Number(val);
  if (!Number.isFinite(n)) return '0.00';
  return n.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function buildFinanceCsv(records: FinanceRecord[]): string {
  const header = ['日期', '类型', '分类', '金额', '账户', '转入账户', '备注'];
  const escCsv = (s: any) => {
    const str = String(s ?? '');
    return /[",\n\r]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  };
  const rows = (records || []).map((r) => [
    r.date || '',
    r.type === 'income' ? '收入' : (r.type === 'transfer' ? '转账' : '支出'),
    r.category || '',
    Number(r.amount || 0).toFixed(2),
    r.account || '',
    r.toAccount || '',
    r.note || '',
  ].map(escCsv).join(','));
  return '\uFEFF' + [header.join(','), ...rows].join('\r\n');
}

export interface FinanceViewParams {
  records: FinanceRecord[];
  month: string; // YYYY-MM
  todayStr: string;
  filter: 'all' | 'expense' | 'income' | 'transfer';
  searchQuery: string;
  draftType: FinanceType;
  draftCategory: string;
  draftAccount: string;
  draftToAccount: string;
  monthlyBudget: number;
  editingBudget: boolean;
  accountInitBalances: Record<string, number>;
  editingAccountName: string | null;
  editingId: string | null;
  compact?: boolean;
  glowTag: (o: {
    label: string;
    variant?: 'neutral' | 'warm' | 'gold' | 'coral' | 'success' | 'danger' | 'info';
    size?: 'sm' | 'md';
    extraClass?: string;
  }) => string;
}

const EDIT_SVG = `<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11.4 2.4a1.6 1.6 0 0 1 2.2 2.2L6.1 12.1l-3 .8.8-3 7.5-7.5Z"/></svg>`;
const TRASH_SVG = `<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.8 4.4h10.4M6 4.4V3.1a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v1.3M4.4 4.4l.6 8.2a1.2 1.2 0 0 0 1.2 1.1h3.6a1.2 1.2 0 0 0 1.2-1.1l.6-8.2"/></svg>`;
const EXPORT_SVG = `<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2.5v7.5"/><path d="M5.2 7.2 8 10l2.8-2.8"/><path d="M2.8 11.2v1.3a1 1 0 0 0 1 1h8.4a1 1 0 0 0 1-1v-1.3"/></svg>`;
const PLUS_SVG = `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M8 3.2v9.6M3.2 8h9.6"/></svg>`;

function formatDayHeading(dateStr: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr || '未指定日期';
  const dt = new Date(`${dateStr}T12:00:00`);
  const wk = Number.isNaN(dt.getTime()) ? '' : ` · ${WEEKDAY_CN[dt.getDay()]}`;
  return `${Number(dateStr.slice(5, 7))}月${Number(dateStr.slice(8, 10))}日${wk}`;
}

function renderDonutChartSvg(entries: Array<[string, number]>, total: number): string {
  if (!entries.length || total <= 0) {
    return `<div class="finance-chart-empty">本月暂无支出数据</div>`;
  }
  const r = 46;
  const cx = 60;
  const cy = 60;
  const circ = 2 * Math.PI * r;
  let offset = 0;

  const segments = entries.map(([, amt], idx) => {
    const frac = amt / total;
    const dash = Math.max(2, frac * circ);
    const seg = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${CHART_PALETTE[idx % CHART_PALETTE.length]}" stroke-width="14" stroke-dasharray="${dash.toFixed(2)} ${(circ - dash).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 ${cx} ${cy})" />`;
    offset += frac * circ;
    return seg;
  }).join('');

  return `
    <div class="finance-donut-wrap">
      <svg class="finance-donut-svg" viewBox="0 0 120 120" width="124" height="124" aria-hidden="true">
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--fin-bar-track)" stroke-width="14" />
        ${segments}
        <text x="${cx}" y="${cy - 4}" text-anchor="middle" class="finance-donut-center-label">本月支出</text>
        <text x="${cx}" y="${cy + 14}" text-anchor="middle" class="finance-donut-center-val">¥${Math.round(total)}</text>
      </svg>
      <div class="finance-donut-legend">
        ${entries.map(([cat, amt], idx) => {
          const pct = Math.max(1, Math.round((amt / total) * 100));
          return `
            <div class="finance-legend-row">
              <span class="finance-legend-dot" style="background:${CHART_PALETTE[idx % CHART_PALETTE.length]}"></span>
              <span class="finance-legend-cat">${esc(cat)}</span>
              <span class="finance-legend-pct">${pct}%</span>
              <span class="finance-legend-amt">¥ ${formatMoney(amt)}</span>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function renderDailyTrendBars(curMonth: string, todayStr: string, dailyExpense: Map<number, number>): string {
  const year = Number(curMonth.slice(0, 4));
  const mon = Number(curMonth.slice(5, 7));
  const daysInMonth = new Date(year, mon, 0).getDate();
  let maxVal = 0;
  let peakDay = 0;
  for (let d = 1; d <= daysInMonth; d++) {
    const v = dailyExpense.get(d) || 0;
    if (v > maxVal) {
      maxVal = v;
      peakDay = d;
    }
  }
  const todayDay = curMonth === todayStr.slice(0, 7) ? Number(todayStr.slice(8, 10)) : -1;

  if (maxVal <= 0) {
    return `<div class="finance-chart-empty">记录支出后，这里会按天展示本月消费走势</div>`;
  }

  const barsHtml = Array.from({ length: daysInMonth }, (_, i) => {
    const d = i + 1;
    const v = dailyExpense.get(d) || 0;
    const h = v > 0 ? Math.max(10, Math.round((v / maxVal) * 100)) : 4;
    const isToday = d === todayDay;
    const isPeak = d === peakDay && v > 0;
    const showTick = d === 1 || d === 5 || d === 10 || d === 15 || d === 20 || d === 25 || d === daysInMonth;
    return `
      <div class="finance-day-col ${v > 0 ? 'has-val' : ''} ${isToday ? 'is-today' : ''} ${isPeak ? 'is-peak' : ''}" title="${curMonth}-${String(d).padStart(2, '0')} · 支出 ¥${formatMoney(v)}">
        <span class="finance-day-bar-track"><i style="height:${h}%"></i></span>
        <span class="finance-day-tick">${showTick ? d : ''}</span>
      </div>
    `;
  }).join('');

  return `
    <div class="finance-daily-bars-wrap">
      <div class="finance-daily-bars">${barsHtml}</div>
      <div class="finance-daily-foot">
        <span>最高消费：${mon}月${peakDay}日（¥ ${formatMoney(maxVal)}）</span>
        <span>日均支出：¥ ${formatMoney(Array.from(dailyExpense.values()).reduce((a, b) => a + b, 0) / Math.max(1, todayDay > 0 ? todayDay : daysInMonth))}</span>
      </div>
    </div>
  `;
}

export function renderFinancePageModular(params: FinanceViewParams): string {
  const {
    records,
    month,
    todayStr,
    filter,
    searchQuery,
    draftType,
    draftCategory,
    draftAccount,
    draftToAccount,
    monthlyBudget,
    editingBudget,
    accountInitBalances,
    editingAccountName,
    editingId,
    compact = false,
    glowTag,
  } = params;

  const allRecords = Array.isArray(records) ? records : [];
  const curMonth = /^\d{4}-\d{2}$/.test(month) ? month : todayStr.slice(0, 7);
  const monthLabel = `${curMonth.slice(0, 4)}年${Number(curMonth.slice(5, 7))}月`;
  const isCurrentMonth = curMonth === todayStr.slice(0, 7);
  const defaultDate = isCurrentMonth ? todayStr : `${curMonth}-01`;

  // 1. 计算各账户真实实时余额（初始余额 + 全部历史收入 - 全部历史支出 + 转入 - 转出）
  const accBalances: Record<string, number> = {};
  for (const acc of FINANCE_ACCOUNTS) {
    accBalances[acc] = Number(accountInitBalances?.[acc]) || 0;
  }
  for (const r of allRecords) {
    if (!r) continue;
    const amt = Math.max(0, Number(r.amount) || 0);
    const acc = r.account || '微信';
    if (accBalances[acc] === undefined) accBalances[acc] = 0;
    if (r.type === 'income') {
      accBalances[acc] += amt;
    } else if (r.type === 'transfer') {
      accBalances[acc] -= amt;
      const toAcc = r.toAccount || '支付宝';
      if (accBalances[toAcc] === undefined) accBalances[toAcc] = 0;
      accBalances[toAcc] += amt;
    } else {
      accBalances[acc] -= amt;
    }
  }
  const totalAssets = Object.values(accBalances).reduce((a, b) => a + b, 0);

  // 2. 本月收支统计与每日分布
  const monthRecords = allRecords
    .filter((r) => r && String(r.date || '').slice(0, 7) === curMonth)
    .sort((a, b) => {
      const dc = String(b.date || '').localeCompare(String(a.date || ''));
      if (dc !== 0) return dc;
      return Number(b.createdAt || 0) - Number(a.createdAt || 0);
    });

  let totalIncome = 0;
  let totalExpense = 0;
  let incomeCount = 0;
  let expenseCount = 0;
  let transferCount = 0;
  const expenseByCat = new Map<string, number>();
  const dailyExpense = new Map<number, number>();

  for (const r of monthRecords) {
    const amt = Math.max(0, Number(r.amount) || 0);
    if (r.type === 'income') {
      totalIncome += amt;
      incomeCount++;
    } else if (r.type === 'transfer') {
      transferCount++;
    } else {
      totalExpense += amt;
      expenseCount++;
      const cat = r.category || '其他';
      expenseByCat.set(cat, (expenseByCat.get(cat) || 0) + amt);
      const dayNum = Number(String(r.date || '').slice(8, 10));
      if (dayNum >= 1 && dayNum <= 31) {
        dailyExpense.set(dayNum, (dailyExpense.get(dayNum) || 0) + amt);
      }
    }
  }
  const netBalance = totalIncome - totalExpense;
  const saveRate = totalIncome > 0 ? Math.round((netBalance / totalIncome) * 100) : null;

  // 预算计算
  const budgetVal = Math.max(0, Number(monthlyBudget) || 0);
  const budgetRemain = budgetVal - totalExpense;
  const budgetUsedPct = budgetVal > 0 ? Math.min(100, Math.round((totalExpense / budgetVal) * 100)) : 0;
  const budgetState = budgetVal <= 0 ? 'unset' : (budgetRemain < 0 ? 'over' : (budgetUsedPct >= 80 ? 'warn' : 'ok'));
  const yearNum = Number(curMonth.slice(0, 4));
  const monNum = Number(curMonth.slice(5, 7));
  const totalDaysInMonth = new Date(yearNum, monNum, 0).getDate();
  const todayDayNum = isCurrentMonth ? Number(todayStr.slice(8, 10)) : 1;
  const remainDays = Math.max(1, totalDaysInMonth - todayDayNum + 1);
  const dailyAllowance = budgetRemain > 0 ? budgetRemain / remainDays : 0;

  // 筛选与搜索
  const q = (searchQuery || '').trim().toLowerCase();
  const visibleRecords = monthRecords.filter((r) => {
    if (filter === 'expense' && r.type !== 'expense') return false;
    if (filter === 'income' && r.type !== 'income') return false;
    if (filter === 'transfer' && r.type !== 'transfer') return false;
    if (q) {
      const hay = `${r.category || ''} ${r.note || ''} ${r.account || ''} ${r.toAccount || ''} ${r.date || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  // 按天分组
  const dayGroups = new Map<string, FinanceRecord[]>();
  for (const r of visibleRecords) {
    const dk = String(r.date || '').slice(0, 10) || '未指定日期';
    const arr = dayGroups.get(dk);
    if (arr) arr.push(r);
    else dayGroups.set(dk, [r]);
  }

  const cats = draftType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const activeCat = (cats as readonly string[]).includes(draftCategory) ? draftCategory : cats[0];
  const activeAcc = (FINANCE_ACCOUNTS as readonly string[]).includes(draftAccount) ? draftAccount : FINANCE_ACCOUNTS[0];
  const fallbackToAcc = FINANCE_ACCOUNTS.find((a) => a !== activeAcc) || FINANCE_ACCOUNTS[1];
  const activeToAcc = ((FINANCE_ACCOUNTS as readonly string[]).includes(draftToAccount) && draftToAccount !== activeAcc)
    ? draftToAccount
    : fallbackToAcc;

  const typeSegHtml = renderGlowSegment({
    items: [
      { id: 'expense', label: '支出' },
      { id: 'income', label: '收入' },
      { id: 'transfer', label: '转账' },
    ],
    activeId: draftType,
    dataAttr: 'data-finance-draft-type',
    size: 'sm',
    extraClass: 'finance-type-seg',
    ariaLabel: '记账类型',
  });

  const filterSegHtml = renderGlowSegment({
    items: [
      { id: 'all', label: '全部', count: monthRecords.length },
      { id: 'expense', label: '支出', count: expenseCount },
      { id: 'income', label: '收入', count: incomeCount },
      { id: 'transfer', label: '转账', count: transferCount },
    ],
    activeId: filter,
    dataAttr: 'data-finance-filter',
    size: 'sm',
    extraClass: 'finance-filter-seg',
    ariaLabel: '收支筛选',
  });

  const catBreakdown = Array.from(expenseByCat.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 7);

  // 预算卡内容
  const budgetCardBody = editingBudget ? `
    <form class="finance-budget-form" data-form="finance-budget-set">
      <input name="budget" type="number" inputmode="decimal" step="100" min="0" class="glow-input finance-budget-input" data-size="sm" value="${budgetVal || ''}" placeholder="输入月预算" autofocus />
      ${glowButton({ variant: 'primary', size: 'icon', type: 'submit', particle: 'off', icon: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>', title: '保存预算', ariaLabel: '保存预算' })}
      ${glowButton({ variant: 'secondary', size: 'icon', particle: 'off', icon: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>', title: '取消', ariaLabel: '取消', dataAttrs: { 'finance-budget-cancel': '' } })}
    </form>
  ` : (budgetVal > 0 ? `
    <div class="finance-kpi-value ${budgetState === 'over' ? 'is-expense' : 'is-balance'}">
      ${budgetRemain < 0 ? '超支 ¥ ' : '余 ¥ '}${formatMoney(Math.abs(budgetRemain))}
    </div>
    <div class="finance-budget-bar-track"><i class="is-${budgetState}" style="width:${budgetUsedPct}%"></i></div>
    <div class="finance-budget-sub">
      <span>预算 ¥${formatMoney(budgetVal)} · 已用 ${budgetUsedPct}%</span>
      <span>${budgetRemain >= 0 ? `日均可花 ¥${formatMoney(dailyAllowance)}` : '本月已超出预算'}</span>
    </div>
  ` : `
    <div class="finance-budget-empty">
      <span>尚未设定月度预算</span>
      ${glowButton({ variant: 'secondary', size: 'sm', particle: 'off', label: '设定预算', dataAttrs: { 'finance-budget-edit': '' } })}
    </div>
  `);

  // 按天分组明细 HTML
  const groupedListHtml = dayGroups.size > 0
    ? Array.from(dayGroups.entries()).map(([dk, items]) => {
        let dIn = 0;
        let dOut = 0;
        for (const it of items) {
          if (it.type === 'income') dIn += Number(it.amount) || 0;
          else if (it.type === 'expense') dOut += Number(it.amount) || 0;
        }
        const summaryParts: string[] = [];
        if (dOut > 0) summaryParts.push(`<span class="is-expense">支 ¥${formatMoney(dOut)}</span>`);
        if (dIn > 0) summaryParts.push(`<span class="is-income">收 ¥${formatMoney(dIn)}</span>`);

        const itemsHtml = items.map((r) => {
          const isIncome = r.type === 'income';
          const isTransfer = r.type === 'transfer';
          const isEditing = editingId === r.id;
          if (isEditing) {
            const editDateId = `fin-edit-date-${esc(r.id)}`;
            return `
              <article class="glow-card finance-record-row is-editing" data-variant="item" data-hover="none">
                <form class="finance-edit-form" data-form="finance-edit" data-finance-id="${esc(r.id)}">
                  ${!isTransfer ? `
                    <input type="hidden" name="type" value="${isIncome ? 'income' : 'expense'}" />
                    <input type="hidden" name="account" value="${esc(r.account || FINANCE_ACCOUNTS[0])}" />
                    <div class="finance-edit-pills-bar">
                      <div class="finance-edit-pill-set">
                        <span class="finance-edit-lbl">类型</span>
                        ${glowButton({ variant: 'filter', size: 'sm', particle: 'off', active: !isIncome, extraClass: 'finance-mini-pill', label: '支出', dataAttrs: { 'mobile-edit-field': 'type', 'mobile-edit-val': 'expense' } })}
                        ${glowButton({ variant: 'filter', size: 'sm', particle: 'off', active: isIncome, extraClass: 'finance-mini-pill', label: '收入', dataAttrs: { 'mobile-edit-field': 'type', 'mobile-edit-val': 'income' } })}
                      </div>
                      <div class="finance-edit-pill-set">
                        <span class="finance-edit-lbl">账户</span>
                        ${FINANCE_ACCOUNTS.map((a) => glowButton({ variant: 'filter', size: 'sm', particle: 'off', active: a === (r.account || FINANCE_ACCOUNTS[0]), extraClass: 'finance-mini-pill', label: a, dataAttrs: { 'mobile-edit-field': 'account', 'mobile-edit-val': a } })).join('')}
                      </div>
                    </div>
                  ` : `
                    <input type="hidden" name="category" value="账户转账" />
                    <input type="hidden" name="account" value="${esc(r.account || FINANCE_ACCOUNTS[0])}" />
                    <input type="hidden" name="toAccount" value="${esc(r.toAccount || FINANCE_ACCOUNTS[1])}" />
                    <div class="finance-edit-pills-bar">
                      <div class="finance-edit-pill-set">
                        <span class="finance-edit-lbl">转出</span>
                        ${FINANCE_ACCOUNTS.map((a) => glowButton({ variant: 'filter', size: 'sm', particle: 'off', active: a === (r.account || FINANCE_ACCOUNTS[0]), extraClass: 'finance-mini-pill', label: a, dataAttrs: { 'mobile-edit-field': 'account', 'mobile-edit-val': a } })).join('')}
                      </div>
                      <div class="finance-edit-pill-set">
                        <span class="finance-edit-lbl">转入</span>
                        ${FINANCE_ACCOUNTS.map((a) => glowButton({ variant: 'filter', size: 'sm', particle: 'off', active: a === (r.toAccount || FINANCE_ACCOUNTS[1]), extraClass: 'finance-mini-pill', label: a, dataAttrs: { 'mobile-edit-field': 'toAccount', 'mobile-edit-val': a } })).join('')}
                      </div>
                    </div>
                  `}
                  <div class="finance-edit-inputs-row">
                    <div class="glow-input-wrap finance-edit-date-wrap">
                      <input id="${editDateId}" name="date" class="plan-date-input glow-input finance-edit-date" data-variant="ghost" data-size="sm" value="${esc(r.date || defaultDate)}" placeholder="YYYY-MM-DD" required />
                      <button type="button" class="plan-date-trigger" data-open-plan-date-picker aria-label="选择日期" title="选择日期"><svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="3.2" width="12" height="10.8" rx="2"/><path d="M5.2 1.8v2.4M10.8 1.8v2.4M2 6.6h12"/></svg></button>
                    </div>
                    ${!isTransfer ? `<input name="category" class="glow-input finance-edit-cat" data-size="sm" value="${esc(r.category || '')}" placeholder="分类" maxlength="20" required />` : ''}
                    <input name="amount" type="number" step="0.01" min="0.01" class="glow-input finance-edit-amt" data-size="sm" value="${Number(r.amount || 0)}" placeholder="金额" required />
                    <input name="note" class="glow-input finance-edit-note" data-size="sm" value="${esc(r.note || '')}" placeholder="备注（选填）" maxlength="120" />
                    <div class="finance-edit-actions">
                      ${glowButton({ variant: 'danger', size: 'sm', particle: 'off', label: '删除', dataAttrs: { 'finance-del': r.id } })}
                      ${glowButton({ variant: 'secondary', size: 'sm', particle: 'off', label: '取消', dataAttrs: { 'finance-cancel-edit': '' } })}
                      ${glowButton({ variant: 'primary', size: 'sm', type: 'submit', label: '保存' })}
                    </div>
                  </div>
                </form>
              </article>
            `;
          }

          const tagVariant = isIncome ? 'success' : (isTransfer ? 'info' : 'coral');
          const accBadge = isTransfer
            ? `${r.account || '微信'} → ${r.toAccount || '支付宝'}`
            : (r.account || '');

          return `
            <article class="glow-card finance-record-row ${isIncome ? 'is-income' : (isTransfer ? 'is-transfer' : 'is-expense')}" data-variant="item" data-hover="none" data-finance-edit="${esc(r.id)}" title="点击修改记录">
              <div class="finance-row-left">
                ${glowTag({ variant: tagVariant, size: 'sm', extraClass: 'finance-row-cat-tag', label: esc(r.category || (isTransfer ? '转账' : (isIncome ? '收入' : '支出'))) })}
                ${accBadge ? glowTag({ variant: 'neutral', size: 'sm', extraClass: 'finance-row-acc-tag', label: esc(accBadge) }) : ''}
              </div>
              <div class="finance-row-main">
                <span class="finance-row-note">${(() => { const t = String(r.note || r.category || ''); return /^(?:（演示）|\(演示\)|演示\s+)/.test(t) ? `<span class="demo-prefix-red">（演示）</span>${esc(t.replace(/^(?:（演示）|\(演示\)|演示\s+)/, ''))}` : esc(t); })()}</span>
              </div>
              <div class="finance-row-right">
                <span class="finance-row-amount ${isIncome ? 'is-income' : (isTransfer ? 'is-transfer' : 'is-expense')}">${isTransfer ? '' : (isIncome ? '+' : '-')}¥ ${formatMoney(r.amount)}</span>
                <div class="finance-row-actions">
                  ${glowButton({ variant: 'ghost', size: 'sm', particle: 'off', extraClass: 'finance-row-btn', icon: EDIT_SVG, title: '编辑', ariaLabel: '编辑记录', dataAttrs: { 'finance-edit': r.id } })}
                  ${glowButton({ variant: 'ghost', size: 'sm', particle: 'off', extraClass: 'finance-row-btn is-del', icon: TRASH_SVG, title: '移入回收站', ariaLabel: '移入回收站', dataAttrs: { 'finance-del': r.id } })}
                </div>
              </div>
            </article>
          `;
        }).join('');

        return `
          <div class="finance-day-group">
            <div class="finance-day-group-head">
              <span class="finance-day-group-title">${esc(formatDayHeading(dk))}</span>
              <span class="finance-day-group-sum">${summaryParts.join(' · ') || '转账记录'}</span>
            </div>
            <div class="finance-day-group-items">
              ${itemsHtml}
            </div>
          </div>
        `;
      }).join('')
    : `
      <div class="finance-empty-hint">
        ${monthRecords.length === 0 ? `${monthLabel} 还没有收支记录，试试上方「一句话速记」或点选分类记下第一笔吧` : '当前筛选条件下暂无记录'}
      </div>
    `;

  const dateInputId = compact ? 'home-finance-add-date-input' : 'finance-add-date-input';

  if (compact) {
    return `
      <div class="finance-view-wrap is-home-compact">
        <header class="missions-head home-finance-head">
          <button type="button" class="home-finance-title-link" data-panel="finance" title="点击进入完整财务管理页面" aria-label="点击进入完整财务管理页面">
            <span class="slab-tab-dot" aria-hidden="true"></span>
            <span>财务管理</span>
          </button>
          <div class="finance-month-capsule is-compact">
            ${glowButton({ variant: 'ghost', size: 'sm', particle: 'off', extraClass: 'finance-month-arrow', label: '‹', title: '上个月', ariaLabel: '上个月', dataAttrs: { 'finance-month-step': '-1' } })}
            <span class="finance-month-label">${esc(monthLabel)}</span>
            ${glowButton({ variant: 'ghost', size: 'sm', particle: 'off', extraClass: 'finance-month-arrow', label: '›', title: '下个月', ariaLabel: '下个月', dataAttrs: { 'finance-month-step': '1' } })}
            ${!isCurrentMonth ? glowButton({ variant: 'secondary', size: 'sm', particle: 'off', extraClass: 'finance-month-today', label: '本月', dataAttrs: { 'finance-month-today': '' } }) : ''}
          </div>
        </header>

        <div class="finance-add-card is-home-compact">
          <form class="finance-add-form" data-form="finance-add">
            <input type="hidden" name="type" value="${draftType}" />
            <input type="hidden" name="category" value="${esc(draftType === 'transfer' ? '账户转账' : activeCat)}" />
            <input type="hidden" name="account" value="${esc(activeAcc)}" />
            <input type="hidden" name="toAccount" value="${esc(activeToAcc)}" />

            <div class="finance-add-line finance-add-line-type">
              <span class="finance-line-label">类型</span>
              <div class="finance-line-content finance-line-type-content">
                ${typeSegHtml}
                <div class="glow-input-wrap finance-date-wrap">
                  <input id="${dateInputId}" name="date" class="plan-date-input glow-input finance-date-input" data-variant="ghost" data-size="sm" value="${esc(defaultDate)}" placeholder="YYYY-MM-DD" title="记账日期" required />
                  <button type="button" class="plan-date-trigger" data-open-plan-date-picker aria-label="选择日期" title="选择日期"><svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="3.2" width="12" height="10.8" rx="2"/><path d="M5.2 1.8v2.4M10.8 1.8v2.4M2 6.6h12"/></svg></button>
                </div>
              </div>
            </div>

            <div class="finance-add-line finance-add-line-cats">
              <span class="finance-line-label">${draftType === 'transfer' ? '转出' : '分类'}</span>
              <div class="finance-line-content">
                <div class="finance-pill-group" role="group" aria-label="${draftType === 'transfer' ? '选择转出与转入账户' : '选择分类'}">
                  ${draftType === 'transfer'
                    ? `
                      ${FINANCE_ACCOUNTS.map((a) => glowButton({ variant: 'filter', size: 'sm', particle: 'off', active: a === activeAcc, extraClass: 'finance-mini-pill', label: a, dataAttrs: { 'finance-draft-acc': a } })).join('')}
                      <span class="finance-pill-prefix">→ 转入</span>
                      ${FINANCE_ACCOUNTS.filter((a) => a !== activeAcc).map((a) => glowButton({ variant: 'filter', size: 'sm', particle: 'off', active: a === activeToAcc, extraClass: 'finance-mini-pill', label: a, dataAttrs: { 'finance-draft-to-acc': a } })).join('')}
                    `
                    : cats.map((c) => glowButton({ variant: 'filter', size: 'sm', particle: 'off', active: c === activeCat, extraClass: 'finance-mini-pill', label: c, dataAttrs: { 'finance-draft-cat': c } })).join('')
                  }
                </div>
              </div>
            </div>

            ${draftType !== 'transfer' ? `
              <div class="finance-add-line finance-add-line-acc">
                <span class="finance-line-label">账户</span>
                <div class="finance-line-content">
                  <div class="finance-pill-group finance-acc-pills" role="group" aria-label="选择账户">
                    ${FINANCE_ACCOUNTS.map((a) => glowButton({ variant: 'filter', size: 'sm', particle: 'off', active: a === activeAcc, extraClass: 'finance-mini-pill', label: a, dataAttrs: { 'finance-draft-acc': a } })).join('')}
                  </div>
                </div>
              </div>
            ` : ''}

            <div class="glow-input-wrap finance-unified-input-wrap">
              <span class="finance-yen" aria-hidden="true">¥</span>
              <input name="amount" type="number" inputmode="decimal" step="0.01" min="0.01" class="glow-input finance-unified-amt" data-variant="ghost" data-size="sm" placeholder="金额" />
              <span class="finance-unified-sep" aria-hidden="true"></span>
              <input name="note" class="glow-input finance-unified-note" data-variant="ghost" data-size="sm" placeholder="备注（如 打车 18 微信）" maxlength="120" autocomplete="off" />
              ${glowButton({ variant: 'primary', size: 'icon', type: 'submit', particle: 'off', extraClass: 'finance-submit-icon-btn', icon: PLUS_SVG, title: draftType === 'transfer' ? '确认转账' : '记一笔', ariaLabel: draftType === 'transfer' ? '确认转账' : '记一笔' })}
            </div>
          </form>
        </div>

        <div class="finance-chart-card home-finance-chart-section is-home-compact">
          <div class="finance-section-head">
            <h3 class="finance-section-title">支出分类构成</h3>
            ${glowTag({ variant: 'coral', size: 'sm', label: `共 ¥ ${formatMoney(totalExpense)}` })}
          </div>
          ${renderDonutChartSvg(catBreakdown, totalExpense)}
        </div>
      </div>
    `;
  }

  return `
    <div class="finance-view-wrap">
      <header class="finance-top-header">
        <div class="finance-top-titles">
          <span class="finance-kicker">FINANCE / LEDGER</span>
          <h2 class="finance-heading">财务管理</h2>
          <p class="finance-desc">一句话速记 · 预算日均监控 · 账户资产与消费趋势一目了然。</p>
        </div>
        <div class="finance-top-controls">
          <div class="finance-month-capsule">
            ${glowButton({ variant: 'ghost', size: 'sm', particle: 'off', extraClass: 'finance-month-arrow', label: '‹', title: '上个月', ariaLabel: '上个月', dataAttrs: { 'finance-month-step': '-1' } })}
            <span class="finance-month-label">${esc(monthLabel)}</span>
            ${glowButton({ variant: 'ghost', size: 'sm', particle: 'off', extraClass: 'finance-month-arrow', label: '›', title: '下个月', ariaLabel: '下个月', dataAttrs: { 'finance-month-step': '1' } })}
            ${glowButton({ variant: isCurrentMonth ? 'primary' : 'secondary', size: 'sm', particle: 'off', extraClass: 'finance-month-today', label: '本月', dataAttrs: { 'finance-month-today': '' } })}
          </div>
          ${glowButton({ variant: 'secondary', size: 'sm', particle: 'off', extraClass: 'finance-export-btn', icon: EXPORT_SVG, label: '导出 CSV', title: '导出本月账单为 CSV', dataAttrs: { 'finance-export-csv': '' } })}
        </div>
      </header>

      <!-- 4 核心指标卡：收入 / 支出 / 结余 / 月度预算 -->
      <div class="finance-kpi-grid">
        <section class="glow-card finance-kpi-card is-income" data-variant="section" data-hover="none">
          <div class="finance-kpi-top">
            <span class="finance-kpi-label">本月收入</span>
            ${glowTag({ variant: 'success', size: 'sm', label: `${incomeCount} 笔` })}
          </div>
          <div class="finance-kpi-value is-income">¥ ${formatMoney(totalIncome)}</div>
        </section>

        <section class="glow-card finance-kpi-card is-expense" data-variant="section" data-hover="none">
          <div class="finance-kpi-top">
            <span class="finance-kpi-label">本月支出</span>
            ${glowTag({ variant: 'coral', size: 'sm', label: `${expenseCount} 笔` })}
          </div>
          <div class="finance-kpi-value is-expense">¥ ${formatMoney(totalExpense)}</div>
        </section>

        <section class="glow-card finance-kpi-card is-balance" data-variant="section" data-hover="none">
          <div class="finance-kpi-top">
            <span class="finance-kpi-label">本月结余</span>
            ${glowTag({ variant: netBalance >= 0 ? 'warm' : 'danger', size: 'sm', label: saveRate !== null ? `结余率 ${saveRate}%` : (netBalance >= 0 ? '收支平衡' : '超支') })}
          </div>
          <div class="finance-kpi-value ${netBalance >= 0 ? 'is-balance' : 'is-expense'}">${netBalance < 0 ? '-' : ''}¥ ${formatMoney(Math.abs(netBalance))}</div>
        </section>

        <section class="glow-card finance-kpi-card is-budget" data-variant="section" data-hover="none">
          <div class="finance-kpi-top">
            <span class="finance-kpi-label">月度预算</span>
            ${budgetVal > 0 && !editingBudget ? glowButton({ variant: 'ghost', size: 'sm', particle: 'off', extraClass: 'finance-budget-edit-btn', label: '修改', dataAttrs: { 'finance-budget-edit': '' } }) : glowTag({ variant: 'neutral', size: 'sm', label: '控费目标' })}
          </div>
          ${budgetCardBody}
        </section>
      </div>

      <!-- ② 极速记账区（高频操作首屏直达：点选 + 速记合一 + 小加号提交） -->
      <section class="glow-card finance-add-card" data-variant="section" data-hover="none">
        <form class="finance-add-form" data-form="finance-add">
          <input type="hidden" name="type" value="${draftType}" />
          <input type="hidden" name="category" value="${esc(draftType === 'transfer' ? '账户转账' : activeCat)}" />
          <input type="hidden" name="account" value="${esc(activeAcc)}" />
          <input type="hidden" name="toAccount" value="${esc(activeToAcc)}" />

          <div class="finance-add-line finance-add-line-type">
            <span class="finance-line-label">类型</span>
            <div class="finance-line-content finance-line-type-content">
              ${typeSegHtml}
              <div class="glow-input-wrap finance-date-wrap">
                <input id="finance-add-date-input" name="date" class="plan-date-input glow-input finance-date-input" data-variant="ghost" data-size="sm" value="${esc(defaultDate)}" placeholder="YYYY-MM-DD" title="记账日期" required />
                <button type="button" class="plan-date-trigger" data-open-plan-date-picker aria-label="选择日期" title="选择日期"><svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="3.2" width="12" height="10.8" rx="2"/><path d="M5.2 1.8v2.4M10.8 1.8v2.4M2 6.6h12"/></svg></button>
              </div>
            </div>
          </div>

          <div class="finance-add-line finance-add-line-cats">
            <span class="finance-line-label">${draftType === 'transfer' ? '转出' : '分类'}</span>
            <div class="finance-line-content">
              <div class="finance-pill-group" role="group" aria-label="${draftType === 'transfer' ? '选择转出与转入账户' : '选择分类'}">
                ${draftType === 'transfer'
                  ? `
                    ${FINANCE_ACCOUNTS.map((a) => glowButton({ variant: 'filter', size: 'sm', particle: 'off', active: a === activeAcc, extraClass: 'finance-mini-pill', label: a, dataAttrs: { 'finance-draft-acc': a } })).join('')}
                    <span class="finance-pill-prefix">→ 转入</span>
                    ${FINANCE_ACCOUNTS.filter((a) => a !== activeAcc).map((a) => glowButton({ variant: 'filter', size: 'sm', particle: 'off', active: a === activeToAcc, extraClass: 'finance-mini-pill', label: a, dataAttrs: { 'finance-draft-to-acc': a } })).join('')}
                  `
                  : cats.map((c) => glowButton({ variant: 'filter', size: 'sm', particle: 'off', active: c === activeCat, extraClass: 'finance-mini-pill', label: c, dataAttrs: { 'finance-draft-cat': c } })).join('')
                }
              </div>
            </div>
          </div>

          ${draftType !== 'transfer' ? `
            <div class="finance-add-line finance-add-line-acc">
              <span class="finance-line-label">账户</span>
              <div class="finance-line-content">
                <div class="finance-pill-group finance-acc-pills" role="group" aria-label="选择账户">
                  ${FINANCE_ACCOUNTS.map((a) => glowButton({ variant: 'filter', size: 'sm', particle: 'off', active: a === activeAcc, extraClass: 'finance-mini-pill', label: a, dataAttrs: { 'finance-draft-acc': a } })).join('')}
                </div>
              </div>
            </div>
          ` : ''}

          <div class="glow-input-wrap finance-unified-input-wrap">
            <span class="finance-yen" aria-hidden="true">¥</span>
            <input name="amount" type="number" inputmode="decimal" step="0.01" min="0.01" class="glow-input finance-unified-amt" data-variant="ghost" data-size="sm" placeholder="金额" />
            <span class="finance-unified-sep" aria-hidden="true"></span>
            <input name="note" class="glow-input finance-unified-note" data-variant="ghost" data-size="sm" placeholder="备注（也可直接写 打车 18 微信）" maxlength="120" autocomplete="off" />
            ${glowButton({ variant: 'primary', size: 'icon', type: 'submit', particle: 'off', extraClass: 'finance-submit-icon-btn', icon: PLUS_SVG, title: draftType === 'transfer' ? '确认转账' : '记一笔', ariaLabel: draftType === 'transfer' ? '确认转账' : '记一笔' })}
          </div>
        </form>
      </section>

      <!-- ③ 按天分组收支明细（紧跟记账区，记完即看即改） -->
      <section class="glow-card finance-list-card" data-variant="section" data-hover="none">
        <div class="finance-list-head">
          <div class="finance-list-head-left">
            <h3 class="finance-section-title">收支明细</h3>
            ${filterSegHtml}
          </div>
          <input type="search" class="glow-input finance-search-input" data-variant="search" data-size="sm" data-finance-search value="${esc(searchQuery)}" placeholder="搜索分类 / 备注 / 账户…" />
        </div>
        <div class="finance-records-list">
          ${groupedListHtml}
        </div>
      </section>

      <!-- ④ 账户资产条（实时余额 + 点击校准初始余额） -->
      <section class="glow-card finance-accounts-card" data-variant="section" data-hover="none">
        <div class="finance-accounts-head">
          <div class="finance-accounts-title-wrap">
            <h3 class="finance-section-title">账户资产</h3>
            <span class="finance-assets-total">净资产 <b>¥ ${formatMoney(totalAssets)}</b></span>
          </div>
          <span class="finance-accounts-tip">点击账户可校准当前余额 · 转账自动同步两边余额</span>
        </div>
        <div class="finance-accounts-grid">
          ${FINANCE_ACCOUNTS.map((acc) => {
            const bal = accBalances[acc] || 0;
            const curInit = Number(accountInitBalances?.[acc]) || 0;
            const flowDelta = Math.round((bal - curInit) * 100) / 100;
            const displayBalNum = Math.round(bal * 100) / 100;
            const isEditAcc = editingAccountName === acc;
            if (isEditAcc) {
              return `
                <form class="glow-card finance-acc-tile is-editing" data-variant="item" data-hover="none" data-form="finance-acc-init" data-acc-name="${esc(acc)}" data-flow-delta="${flowDelta}">
                  <span class="finance-acc-name">${esc(acc)} · 校准当前余额</span>
                  <div class="finance-acc-edit-row">
                    <input name="initBalance" type="number" step="0.01" class="glow-input finance-acc-input" data-size="sm" value="${displayBalNum}" autofocus />
                    ${glowButton({ variant: 'primary', size: 'icon', type: 'submit', particle: 'off', icon: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>', title: '保存校准', ariaLabel: '保存校准' })}
                    ${glowButton({ variant: 'secondary', size: 'icon', particle: 'off', icon: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>', title: '取消', ariaLabel: '取消', dataAttrs: { 'finance-acc-cancel': '' } })}
                  </div>
                </form>
              `;
            }
            return `
              <button type="button" class="glow-card finance-acc-tile" data-variant="item" data-hover="none" data-finance-acc-edit="${esc(acc)}" title="点击校准「${esc(acc)}」当前余额">
                <span class="finance-acc-name">${esc(acc)}</span>
                <span class="finance-acc-bal ${bal < 0 ? 'is-neg' : ''}">¥ ${formatMoney(bal)}</span>
              </button>
            `;
          }).join('')}
        </div>
      </section>

      <!-- ⑤ 双栏可视化报表：左·支出分类环形图 / 右·本月每日消费走势 -->
      <div class="finance-charts-grid">
        <section class="glow-card finance-chart-card" data-variant="section" data-hover="none">
          <div class="finance-section-head">
            <h3 class="finance-section-title">支出分类构成</h3>
            ${glowTag({ variant: 'coral', size: 'sm', label: `共 ¥ ${formatMoney(totalExpense)}` })}
          </div>
          ${renderDonutChartSvg(catBreakdown, totalExpense)}
        </section>

        <section class="glow-card finance-chart-card" data-variant="section" data-hover="none">
          <div class="finance-section-head">
            <h3 class="finance-section-title">本月每日支出走势</h3>
            ${glowTag({ variant: 'warm', size: 'sm', label: `${Number(curMonth.slice(5, 7))}月` })}
          </div>
          ${renderDailyTrendBars(curMonth, todayStr, dailyExpense)}
        </section>
      </div>
    </div>
  `;
}
