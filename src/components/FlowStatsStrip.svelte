<script lang="ts">
  export let todayFocus = 0;
  export let currentGoal = 8;
  export let todaySub = "";
  export let streak = 0;
  export let longest = 0;
  export let focusSum = 0;
  export let focusHours = 0;
  export let notesSum = 0;
  export let weekActive = 0;
</script>

<div class="heatmap-stats-strip">
  <div class="heatmap-stat-item is-today">
    <small class="heatmap-stat-label">
      <svg viewBox="0 0 16 16" width="13" height="13" style="display:inline-block;vertical-align:middle;flex-shrink:0;">
        <circle cx="8" cy="8" r="7" fill="#f59e0b" stroke="#2a233c" stroke-width="1.2" />
        <polygon points="8,3.5 9.3,6.2 12.3,6.6 10.1,8.7 10.6,11.7 8,10.3 5.4,11.7 5.9,8.7 3.7,6.6 6.7,6.2" fill="#dc2626" />
      </svg>
      今日专注
    </small>
    <b class="heatmap-stat-value">{todayFocus}<span class="heatmap-stat-unit">/ {currentGoal} 轮</span></b>
    <span class="heatmap-stat-sub">{todaySub}</span>
  </div>

  <div class="heatmap-stat-item">
    <small class="heatmap-stat-label">
      <svg viewBox="0 0 16 16" width="13" height="13" style="display:inline-block;vertical-align:middle;flex-shrink:0;">
        <polygon points="9,1 3,9 8,9 7,15 13,7 8,7" fill="#f59e0b" stroke="#2a233c" stroke-width="1.2" stroke-linejoin="round" />
      </svg>
      连续打卡
    </small>
    <b class="heatmap-stat-value">{streak}<span class="heatmap-stat-unit">天</span></b>
    <span class="heatmap-stat-sub">历史最长 {longest} 天</span>
  </div>

  <div class="heatmap-stat-item">
    <small class="heatmap-stat-label">
      <svg viewBox="0 0 16 16" width="13" height="13" style="display:inline-block;vertical-align:middle;flex-shrink:0;">
        <circle cx="8" cy="8" r="6.5" fill="#fef3c7" stroke="#2a233c" stroke-width="1.2" />
        <polyline points="8,4.5 8,8 10.5,10" fill="none" stroke="#ea580c" stroke-width="1.3" stroke-linecap="round" />
      </svg>
      累计专注
    </small>
    <b class="heatmap-stat-value">{focusSum}<span class="heatmap-stat-unit">轮</span></b>
    <span class="heatmap-stat-sub">约 {focusHours} 小时</span>
  </div>

  <div class="heatmap-stat-item">
    <small class="heatmap-stat-label">
      <svg viewBox="0 0 16 16" width="13" height="13" style="display:inline-block;vertical-align:middle;flex-shrink:0;">
        <path d="M 4 2 L 10 2 L 13 5 L 13 14 L 4 14 Z" fill="#fff" stroke="#2a233c" stroke-width="1.2" />
        <polyline points="10,2 10,5 13,5" fill="none" stroke="#2a233c" stroke-width="1.1" />
        <line x1="6" y1="7" x2="11" y2="7" stroke="#b45309" stroke-width="1.1" />
        <line x1="6" y1="10" x2="11" y2="10" stroke="#b45309" stroke-width="1.1" />
      </svg>
      创作手稿
    </small>
    <b class="heatmap-stat-value">{notesSum}<span class="heatmap-stat-unit">篇</span></b>
    <span class="heatmap-stat-sub">本周点亮 {weekActive}/7 天</span>
  </div>
</div>
