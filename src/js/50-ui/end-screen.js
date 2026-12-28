/* 结局结算界面 */
/* =========================================================
 * 结算
 * ========================================================= */
function showEnding(info) {
  const e = ENDINGS[info.key];
  $('endTitle').textContent = e.n;
  $('endSub').textContent = e.sub;
  const multStr = '×' + info.mult;
  const extra = info.key === 'rescued' ? '在第 ' + info.day + ' 天等到了救援。' : info.key === 'rafted' ? '在第 ' + info.day + ' 天自己撑筏离开了小岛。' : '';
  $('endStats').innerHTML = `
    <div class="statLine"><span>存活到</span><b>第 ${info.day} 天</b></div>
    <div class="statLine"><span>难度</span><b>${G.diffName} · 生存点倍率 ${multStr}</b></div>
    <div class="statLine"><span>结局</span><b>${e.n} ${extra}</b></div>`;
  $('endPoints').innerHTML = `获得生存点 <b>+${info.pts}</b>`;
  let br = `存活 ${info.daysDone} 天 × ${multStr} = ${Math.round(info.base)}`;
  if (info.bonus) br += `　结局奖励 +${info.bonus}`;
  if (info.firstPts) br += `　首次成就 +${info.firstPts}`;
  if (info.newly.length) br += `<br>新成就：${info.newly.map(f => f.n + ' +' + f.pts).join('、')}`;
  br += `<br>当前共有 <b style="color:var(--gold)">${META.pts}</b> 生存点`;
  $('endBreak').innerHTML = br;
  showScreen('end');
  refreshMenu();
}
