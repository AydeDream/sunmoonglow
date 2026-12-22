export interface FlowLevelTier {
  tierLevel: number;
  minDays: number;
  minFocus: number;
  badge: string;
  name: string;
  desc: string;
  title: string;
  realm: string;
  icon: string;
}

export const FLOW_LEVEL_TIERS: FlowLevelTier[] = [
  { tierLevel: 1, minDays: 0, minFocus: 0, badge: 'Lv.1', name: '龟仙流', title: '龟仙门徒 · 萌新武者', desc: '身负重壳，挑水耕作，武道初心由细碎专注生根', realm: '武道启蒙', icon: '🐢' },
  { tierLevel: 2, minDays: 1, minFocus: 1, badge: 'Lv.2', name: '筋斗云', title: '筋斗云 · 纯粹心境', desc: '心无杂念，乘风破雾，唯有澄澈专注方能驾驭', realm: '心如止水', icon: '☁️' },
  { tierLevel: 3, minDays: 7, minFocus: 10, badge: 'Lv.3', name: '卡林塔', title: '卡林神塔 · 仙豆悟道', desc: '攀登千仞神塔，超圣水磨砺，气沉丹田步入佳境', realm: '聚气破壁', icon: '🫘' },
  { tierLevel: 4, minDays: 21, minFocus: 30, badge: 'Lv.4', name: '界王拳', title: '界王重力 · 战力爆发', desc: '倍率界王拳，心体合一，红芒涌动，心流势不可挡', realm: '战力破境', icon: '🔥' },
  { tierLevel: 5, minDays: 45, minFocus: 70, badge: 'Lv.5', name: '超赛', title: '超级赛亚人 · 金芒觉醒', desc: '金芒璀璨，神思入静，专注之光照彻寰宇万法归定', realm: '赛亚极境', icon: '⚡' },
  { tierLevel: 6, minDays: 90, minFocus: 150, badge: 'Lv.6', name: '自在神龙', title: '自在极意 · 神龙降世', desc: '身随意动，物我两忘，七星聚齐，神龙唤醒万物圆满', realm: '自在至境', icon: '🐉' },
];

export function computeDualTrackFlowLevel(state: any, activeDays: number, focusSum: number) {
  if (!activeDays && !focusSum) {
    state.maxFlowDays = 0;
    state.maxFlowFocus = 0;
    state.maxFlowTier = 0;
    delete state.customFlowLevel;
    return {
      autoLevel: FLOW_LEVEL_TIERS[0],
      autoIdx: 0,
      curIdx: 0,
      isCustom: false,
      level: FLOW_LEVEL_TIERS[0],
      nextLevel: FLOW_LEVEL_TIERS[1],
      levelPct: 0,
      levelHint: '武道初启 · 待完成第 1 轮专注踏上修行之路',
      remainDays: FLOW_LEVEL_TIERS[1].minDays,
      remainFocus: FLOW_LEVEL_TIERS[1].minFocus,
      tierUnlocked: [true, false, false, false, false, false],
      activeDays: 0,
      focusSum: 0,
    };
  }

  const maxDays = Math.max(Number(activeDays || 0), Number(state.maxFlowDays || 0));
  const maxFocus = Math.max(Number(focusSum || 0), Number(state.maxFlowFocus || 0));
  state.maxFlowDays = maxDays;
  state.maxFlowFocus = maxFocus;

  let autoIdx = 0;
  for (let i = 0; i < FLOW_LEVEL_TIERS.length; i++) {
    const tier = FLOW_LEVEL_TIERS[i];
    if (maxDays >= tier.minDays || maxFocus >= tier.minFocus) {
      autoIdx = i;
    }
  }

  const historicMaxTier = typeof state.maxFlowTier === 'number' ? state.maxFlowTier : 0;
  if (autoIdx > historicMaxTier) {
    state.maxFlowTier = autoIdx;
    // 只有晋升到比历史更高的新境界时，才自动切换到新境界；平时手动选择的已解锁境界必须保留
    delete state.customFlowLevel;
  } else {
    autoIdx = Math.max(autoIdx, historicMaxTier);
  }
  const hasCustom =
    typeof state.customFlowLevel === 'number' &&
    state.customFlowLevel >= 0 &&
    state.customFlowLevel <= autoIdx &&
    state.customFlowLevel < FLOW_LEVEL_TIERS.length;
  const curIdx = hasCustom ? Number(state.customFlowLevel) : autoIdx;
  const level = FLOW_LEVEL_TIERS[curIdx];
  const nextLevel = FLOW_LEVEL_TIERS[curIdx + 1] || null;

  let levelPct = 100;
  let levelHint = '';
  let remainDays = 0;
  let remainFocus = 0;

  if (nextLevel) {
    remainDays = Math.max(0, nextLevel.minDays - maxDays);
    remainFocus = Math.max(0, nextLevel.minFocus - maxFocus);

    const daysSpan = Math.max(1, nextLevel.minDays - level.minDays);
    const focusSpan = Math.max(1, nextLevel.minFocus - level.minFocus);
    const daysPct = Math.max(0, (maxDays - level.minDays) / daysSpan);
    const focusPct = Math.max(0, (maxFocus - level.minFocus) / focusSpan);

    levelPct = Math.min(
      100,
      Math.max(maxDays > 0 || maxFocus > 0 ? 6 : 0, Math.round(Math.max(daysPct, focusPct) * 100))
    );

    if (remainFocus <= remainDays * 2) {
      levelHint = `距离「${nextLevel.title}」还需专注 ${remainFocus} 轮（或点亮 ${remainDays} 天）`;
    } else {
      levelHint = `距离「${nextLevel.title}」还需点亮 ${remainDays} 天（或专注 ${remainFocus} 轮）`;
    }
  } else {
    levelHint = '已抵达至高心流境界 · 日月同辉';
  }

  return {
    curIdx,
    autoIdx,
    isCustom: hasCustom,
    level,
    nextLevel,
    levelPct,
    levelHint,
    remainDays,
    remainFocus,
    activeDays: maxDays,
    focusSum: maxFocus,
  };
}

export function buildFlowRuleModalHtml(params: {
  flowLevel: ReturnType<typeof computeDualTrackFlowLevel>;
  activeDays: number;
  totalFocusCount: number;
  renderBadge: (tierIdx: number, size: number) => string;
}): string {
  const { flowLevel, activeDays, totalFocusCount, renderBadge } = params;
  const { level, nextLevel, levelHint, curIdx } = flowLevel;

  return `
    <div class="glow-modal flow-rule-modal" data-size="md" role="dialog" aria-modal="true" data-draggable-panel style="width:100%;max-width:580px;overflow:hidden;display:flex;flex-direction:column;max-height:88vh;">
      <div class="glow-modal-head flow-rule-head" data-drag-handle style="padding:13px 18px;">
        <div style="display:flex;align-items:center;gap:10px;">
          <span style="font-size:18px;line-height:1;">✦</span>
          <div>
            <b style="font-size:14px;color:var(--glow-modal-ink, #2a233c);font-weight:900;letter-spacing:0.02em;">七龙珠武道谱系 · 心流境界与成长法则</b>
          </div>
        </div>
        <button type="button" class="glow-modal-close flow-rule-close-btn" data-close-rule-modal aria-label="关闭">×</button>
      </div>

      <div class="glow-modal-body flow-rule-body" style="padding:16px 18px;display:flex;flex-direction:column;gap:14px;">
        <div style="background:linear-gradient(135deg, #fffdfa 0%, #fef7ed 60%, #fed7aa 100%);border:1px solid #e8d8c9;border-radius:12px;padding:14px 16px;box-shadow:none;display:flex;flex-direction:column;gap:10px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:nowrap;">
            <div style="display:flex;align-items:center;gap:12px;min-width:0;">
              <div style="width:48px;height:48px;border-radius:50%;background:#ffffff;border:1px solid #e8d8c9;box-shadow:0 2px 6px rgba(120,90,50,0.06);display:flex;align-items:center;justify-content:center;position:relative;flex-shrink:0;">
                ${renderBadge(curIdx, 42)}
                <div style="position:absolute;bottom:-4px;right:-4px;background:#ea580c;color:#fff;border:none;border-radius:4px;font-size:9px;font-weight:900;padding:0 4px;line-height:1.3;">${level.badge}</div>
              </div>
              <div style="min-width:0;">
                <div style="display:flex;align-items:center;gap:6px;">
                  <b style="font-size:15.5px;color:#2a233c;font-weight:900;white-space:nowrap;">当前境界：${level.title}</b>
                </div>
                <div style="color:#78350f;font-size:11.5px;font-weight:600;margin-top:2px;">“${level.desc}”</div>
              </div>
            </div>
            <div style="font-size:11.5px;font-weight:800;color:#2a233c;display:flex;align-items:center;gap:6px;flex-shrink:0;white-space:nowrap;">
              <span class="glow-tag" data-variant="neutral" data-size="sm" style="display:inline-flex;align-items:center;"><svg viewBox="0 0 16 16" width="13" height="13" style="display:inline-block;vertical-align:-1.8px;margin-right:3px;flex-shrink:0;"><rect x="2" y="3" width="12" height="11" rx="1.8" fill="#FFFDF9" stroke="#b9a68f" stroke-width="1.3"/><path d="M 2 6.5 L 14 6.5" stroke="#b9a68f" stroke-width="1.2"/><line x1="5" y1="1.5" x2="5" y2="4" stroke="#ea580c" stroke-width="1.4" stroke-linecap="round"/><line x1="11" y1="1.5" x2="11" y2="4" stroke="#ea580c" stroke-width="1.4" stroke-linecap="round"/><circle cx="5.5" cy="9.5" r="1" fill="#ea580c"/><circle cx="8" cy="9.5" r="1" fill="#2a233c"/><circle cx="10.5" cy="9.5" r="1" fill="#2a233c"/></svg>活跃 <b>${activeDays}</b> 天</span>
              <span class="glow-tag" data-variant="neutral" data-size="sm" style="display:inline-flex;align-items:center;"><svg viewBox="0 0 16 16" width="13" height="13" style="display:inline-block;vertical-align:-1.8px;margin-right:3px;flex-shrink:0;"><circle cx="8" cy="9" r="6" fill="#FFFDF9" stroke="#b9a68f" stroke-width="1.3"/><path d="M 8 3 L 8 1.8 M 6.5 1.8 L 9.5 1.8" stroke="#b9a68f" stroke-width="1.3" stroke-linecap="round"/><line x1="12.5" y1="4.5" x2="13.5" y2="3.5" stroke="#b9a68f" stroke-width="1.2" stroke-linecap="round"/><polyline points="8,6 8,9 10.5,10.5" fill="none" stroke="#f59e0b" stroke-width="1.3" stroke-linecap="round"/></svg>专注 <b>${totalFocusCount}</b> 轮</span>
            </div>
          </div>
          <div style="background:#ffffff;border:1px solid #e8d8c9;border-radius:8px;padding:7px 10px;box-shadow:none;display:flex;flex-direction:column;gap:4px;">
            <div style="display:flex;align-items:center;justify-content:space-between;font-size:11px;font-weight:750;color:#2a233c;">
              <span>✦ 境界晋阶进度</span>
              <span style="color:#ea580c;font-weight:900;">${flowLevel.levelPct}%</span>
            </div>
            <div style="width:100%;height:8px;background:#f5efe6;border:1px solid #e8d8c9;border-radius:4px;overflow:hidden;">
              <div style="height:100%;width:${Math.max(4, Math.min(100, flowLevel.levelPct))}%;background:linear-gradient(90deg, #f59e0b, #ea580c);border-right:none;"></div>
            </div>
            <div class="flow-rule-progress-meta" style="display:flex;align-items:center;justify-content:space-between;font-size:10.5px;color:#796c5e;">
              <span>${levelHint}</span>
              ${nextLevel ? `<span style="display:inline-flex;align-items:center;gap:4px;">下一阶：${renderBadge(curIdx + 1, 16)} <b>${nextLevel.title}</b></span>` : '<span>七星大圆满 · 神龙降临</span>'}
            </div>
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:8px;">
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <b style="font-size:12px;color:#2a233c;">✦ 六阶武道修行境界里程碑</b>
          </div>

          <div style="display:flex;flex-direction:column;gap:6px;">
            ${FLOW_LEVEL_TIERS.map((t, idx) => {
              const isCur = idx === curIdx;
              const isAchieved = idx <= flowLevel.autoIdx;
              return `
                <div class="flow-rule-tier-row" style="display:grid;grid-template-columns: 210px 175px 1fr;align-items:center;padding:8px 12px;background:${isCur ? '#FFF9E6' : (isAchieved ? '#FBFDF8' : '#FAF9F6')};border:1px solid ${isCur ? '#f0c986' : (isAchieved ? '#c9e6c0' : '#e5e7eb')};border-radius:8px;box-shadow:none;gap:10px;opacity:${isAchieved ? '1' : '0.62'};">
                  <div class="flow-rule-tier-info" style="display:flex;align-items:center;gap:10px;">
                    ${renderBadge(idx, 28)}
                    <div>
                      <div style="display:flex;align-items:center;gap:5px;">
                        <b style="font-size:12.5px;color:${isCur ? '#b45309' : (isAchieved ? '#166534' : '#6b7280')};">${t.title}</b>
                        <small class="glow-tag" data-variant="${isAchieved ? 'gold' : 'neutral'}" data-size="sm" style="font-weight:900;opacity:${isAchieved ? '1' : '0.55'};">${t.badge}</small>
                      </div>
                      <span style="font-size:10px;color:${isAchieved ? '#78350f' : '#9ca3af'};opacity:0.85;">“${t.realm}”</span>
                    </div>
                  </div>
                  <div class="flow-rule-tier-req" style="font-size:11px;color:${isAchieved ? '#4b5563' : '#9ca3af'};white-space:nowrap;text-align:left;">
                    累计 <b>${t.minDays}</b> 天 <span style="color:${isAchieved ? '#d97706' : '#9ca3af'};font-weight:700;">或</span> <b>${t.minFocus}</b> 轮专注
                  </div>
                  <div class="flow-rule-tier-status" style="text-align:right;">
                    ${isCur
                      ? '<span class="glow-tag" data-variant="warm" data-size="sm" style="font-weight:900;">★ 当前境界</span>'
                      : (isAchieved
                        ? `<button type="button" class="gradient-glow-btn" data-variant="secondary" data-size="sm" data-particle="off" data-select-tier="${idx}" style="font-size:10.5px;font-weight:800;color:#3a2a16;background:#fffdf9;border:1px solid #d8c9b4;border-radius:6px;padding:2px 8px;cursor:pointer;box-shadow:none;transition:all 0.1s ease;" title="切换为该心流境界">选择此境界</button>`
                        : `<span style="display:inline-flex;align-items:center;gap:4px;font-size:10px;font-weight:750;color:#9ca3af;background:#f3f4f6;border:1px dashed #d1d5db;border-radius:4px;padding:2px 6px;"><svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg><span>战力未解锁</span></span>`
                      )}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>

      <div class="flow-rule-foot" style="padding:10px 18px;background:#FAF6F0;border-top:1px dashed #e4d7c5;display:flex;align-items:center;justify-content:flex-end;">
        <button type="button" class="gradient-glow-btn nav-btn is-primary" data-variant="primary" data-size="sm" data-particle="auto" data-close-rule-modal style="border:0;background:var(--nav-grad);color:var(--nav-grad-ink);padding:5px 22px;font-size:12.5px;font-weight:900;border-radius:8px;cursor:pointer;box-shadow:none;">保存</button>
      </div>
    </div>
  `;
}
