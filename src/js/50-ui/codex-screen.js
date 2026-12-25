/* 图鉴与记录界面 */
/* =========================================================
 * 图鉴
 * ========================================================= */
function renderCodex() {
  const eb = $('endCodex'); eb.innerHTML = '';
  for (const k of ENDING_ORDER) {
    const e = ENDINGS[k], got = META.endings[k] || 0;
    const d = document.createElement('div');
    d.className = 'codexItem' + (got ? '' : ' locked');
    d.innerHTML = `<div class="t"><b>${got ? e.n : '？？？'}</b><small>${got ? '达成 ' + got + ' 次' : '未达成'}</small></div>
      <small>${got ? e.sub : '提示：' + e.hint}</small>`;
    eb.appendChild(d);
  }
  const s = META.stats;
  let firstsHtml = '';
  for (const f in FIRSTS) firstsHtml += `<span class="chip" style="margin:3px 4px 0 0;${META.firsts[f] ? 'border-color:#e9c46a;color:#e9c46a' : ''}">${FIRSTS[f].n} +${FIRSTS[f].pts}</span>`;
  $('statCodex').innerHTML = `
    <div class="statLine"><span>挑战次数</span><b>${s.games}</b></div>
    <div class="statLine"><span>最高存活</span><b>第 ${s.bestDay} 天</b></div>
    <div class="statLine"><span>累计存活</span><b>${s.totalDays} 天</b></div>
    <div class="statLine"><span>当前生存点</span><b style="color:var(--gold)">${META.pts}</b></div>
    <div style="margin-top:10px;font-size:12.5px;color:var(--sub)">首次成就</div>
    <div style="margin-top:4px">${firstsHtml}</div>`;
}
