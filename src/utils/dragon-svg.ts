/**
 * 龙珠与星星的 SVG 渲染纯函数（从 v5-app.ts 外提，零模块状态依赖）。
 */

export function makeStarPolygon(cx:number,cy:number,r:number=3.6):string{const points=[];for(let i=0;i<10;i++){const angle=-Math.PI/2+(i*Math.PI)/5;const rad=i%2===0?r:r*0.42;const x=(cx+rad*Math.cos(angle)).toFixed(1);const y=(cy+rad*Math.sin(angle)).toFixed(1);points.push(`${x},${y}`)}return `<polygon points="${points.join(' ')}"/>`}

export function renderDragonStars(stars:number,cx=34,cy=34):string{
  if(stars<=0)return '';
  const list:Array<{x:number;y:number;r:number}>=[];
  if(stars===1){
    list.push({x:cx,y:cy,r:4.2});
  }else if(stars===2){
    list.push({x:cx-7.5,y:cy,r:3.8},{x:cx+7.5,y:cy,r:3.8});
  }else if(stars===3){
    list.push({x:cx,y:cy-7,r:3.6},{x:cx-7,y:cy+6.5,r:3.6},{x:cx+7,y:cy+6.5,r:3.6});
  }else if(stars===4){
    list.push({x:cx,y:cy-9.5,r:3.5},{x:cx+9.5,y:cy,r:3.5},{x:cx,y:cy+9.5,r:3.5},{x:cx-9.5,y:cy,r:3.5});
  }else if(stars===5){
    list.push({x:cx,y:cy,r:3.6},{x:cx-8.5,y:cy-8.5,r:3.3},{x:cx+8.5,y:cy-8.5,r:3.3},{x:cx-8.5,y:cy+8.5,r:3.3},{x:cx+8.5,y:cy+8.5,r:3.3});
  }else if(stars===6){
    list.push({x:cx,y:cy-10.5,r:3.2},{x:cx+9,y:cy-5,r:3.2},{x:cx+9,y:cy+5,r:3.2},{x:cx,y:cy+10.5,r:3.2},{x:cx-9,y:cy+5,r:3.2},{x:cx-9,y:cy-5,r:3.2});
  }else{
    list.push({x:cx,y:cy,r:3.4});
    const rad=11.5;
    for(let k=0;k<6;k++){
      const a=-Math.PI/2+(k*Math.PI)/3;
      list.push({x:Number((cx+rad*Math.cos(a)).toFixed(1)),y:Number((cy+rad*Math.sin(a)).toFixed(1)),r:3.2});
    }
  }
  return `<g fill="#dc2626" stroke="#991b1b" stroke-width="0.35" stroke-linejoin="round">${list.map(s=>makeStarPolygon(s.x,s.y,s.r)).join('')}</g>`;
}

export function renderMiniStars(stars: number, cx = 19, cy = 19, isLit = true): string {
  if (stars <= 0) return '';
  const list: Array<{ x: number; y: number; r: number }> = [];
  if (stars === 1) {
    list.push({ x: cx, y: cy, r: 3.2 });
  } else if (stars === 2) {
    list.push({ x: cx - 5.5, y: cy, r: 2.6 }, { x: cx + 5.5, y: cy, r: 2.6 });
  } else if (stars === 3) {
    list.push({ x: cx, y: cy - 5.5, r: 2.5 }, { x: cx - 5.2, y: cy + 4.6, r: 2.5 }, { x: cx + 5.2, y: cy + 4.6, r: 2.5 });
  } else if (stars === 4) {
    list.push({ x: cx, y: cy - 6.6, r: 2.4 }, { x: cx + 6.6, y: cy, r: 2.4 }, { x: cx, y: cy + 6.6, r: 2.4 }, { x: cx - 6.6, y: cy, r: 2.4 });
  } else if (stars === 5) {
    list.push({ x: cx, y: cy, r: 2.5 }, { x: cx - 5.6, y: cy - 5.6, r: 2.3 }, { x: cx + 5.6, y: cy - 5.6, r: 2.3 }, { x: cx - 5.6, y: cy + 5.6, r: 2.3 }, { x: cx + 5.6, y: cy + 5.6, r: 2.3 });
  } else if (stars === 6) {
    list.push({ x: cx, y: cy - 7.0, r: 2.3 }, { x: cx + 6.0, y: cy - 3.5, r: 2.3 }, { x: cx + 6.0, y: cy + 3.5, r: 2.3 }, { x: cx, y: cy + 7.0, r: 2.3 }, { x: cx - 6.0, y: cy + 3.5, r: 2.3 }, { x: cx - 6.0, y: cy - 3.5, r: 2.3 });
  } else {
    list.push({ x: cx, y: cy, r: 2.3 });
    const rad = 7.6;
    for (let k = 0; k < 6; k++) {
      const a = -Math.PI / 2 + (k * Math.PI) / 3;
      list.push({ x: Number((cx + rad * Math.cos(a)).toFixed(1)), y: Number((cy + rad * Math.sin(a)).toFixed(1)), r: 2.2 });
    }
  }
  const fillCol = isLit ? '#dc2626' : '#9ca3af';
  const strokeCol = isLit ? '#991b1b' : '#6b7280';
  return `<g fill="${fillCol}" stroke="${strokeCol}" stroke-width="0.35" stroke-linejoin="round">${list.map(s => makeStarPolygon(s.x, s.y, s.r)).join('')}</g>`;
}

/** 迷你龙珠按钮（含渐变球体 + 内部星星 + 高光） */
export function renderMiniDragonBall(num: number, isLit: boolean, isSelected = false): string {
  return `
    <button type="button" class="dragon-pip-ball ${isLit ? 'is-lit' : 'is-unlit'} ${isSelected ? 'is-selected' : ''}" data-select-dragon-view="${num}" title="第 ${num} 颗龙珠：${isLit ? '已集齐 (点击展示此形态)' : '未达成'}">
      <svg viewBox="0 0 38 38" width="38" height="38" class="mini-dragon-svg">
        <defs>
          <radialGradient id="miniBallGrad_${num}" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stop-color="${isLit ? '#fffbeb' : '#f9f6f0'}"/>
            <stop offset="26%" stop-color="${isLit ? '#fbbf24' : '#e5ded1'}"/>
            <stop offset="68%" stop-color="${isLit ? '#f59e0b' : '#c3b8a4'}"/>
            <stop offset="100%" stop-color="${isLit ? '#92400e' : '#857a66'}"/>
          </radialGradient>
        </defs>
        <circle cx="19" cy="19" r="16.5" fill="url(#miniBallGrad_${num})" stroke="${isLit ? '#92400e' : '#857a66'}" stroke-width="1.2"/>
        ${renderMiniStars(num, 19, 19, isLit)}
        <ellipse cx="13.5" cy="11" rx="5" ry="2.6" transform="rotate(-30 13.5 11)" fill="#ffffff" fill-opacity="${isLit ? '0.75' : '0.4'}"/>
      </svg>
    </button>
  `;
}
