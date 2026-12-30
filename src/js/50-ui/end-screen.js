/* 结局结算界面 */
/* =========================================================
 * 结算
 * ========================================================= */
function showEnding(info) {
  // v0.42：与 ending() 的未知 key 兜底配套，结算页也不能假设 ENDINGS 一定有这个 key
  const e = ENDINGS[info.key] || { n: '挑战结束', sub: '这一局走到了尽头。', bonus: 0, hint: '', tone: 'neutral', ep: '' };
  const tone = e.tone || 'neutral';
  const panel = document.querySelector('#scr-end .panel');
  if (panel) { panel.classList.remove('tone-win', 'tone-tragic', 'tone-wild', 'tone-neutral'); panel.classList.add('tone-' + tone); }
  const bannerTxt = tone === 'win' ? '归 途 已 至' : tone === 'wild' ? '野 性 的 胜 利' : tone === 'neutral' ? '潮 水 带 走 了 脚 印' : '归 于 尘 土';
  // 评级：按存活天数与结局性质综合给一个带仪式感的等级
  const dd = info.daysDone || 0;
  const win = tone === 'win';
  const rank = (win && dd >= 14) || dd >= 30 ? 'S · 岛上传奇'
    : (win && dd >= 7) || dd >= 14 ? 'A · 坚韧的幸存者'
    : dd >= 7 ? 'B · 与孤岛角力的人'
    : dd >= 3 ? 'C · 挣扎求生的漂流者'
    : dd >= 1 ? 'D · 短暂停留的旅人' : 'E · 来去匆匆';
  $('endBanner').innerHTML = `${bannerTxt}<br><span id="endRank">评级 ${rank}</span>`;
  $('endTitle').textContent = e.n;
  $('endSub').textContent = e.sub;
  // 尾声：结局专属墓志铭 + 根据本局选择追加一句
  let epi = e.ep || e.sub;
  if (typeof G.wild === 'number' && G.wild >= 75 && tone !== 'wild') epi += '<br>你走的时候，岛上还留着那个差点取代你的、野兽一样的影子。';
  if (info.key === 'rafted') epi += '<br>（你用自己的双手离开了这里，没等任何人来救。）';
  $('endEpitaph').innerHTML = epi;
  // 本局高光：把这一局真正做过的事串成徽章
  const f = G.flags || {};
  const badges = [];
  const addB = (txt, cls) => { if (txt) badges.push(`<span class="eh ${cls || ''}">${txt}</span>`); };
  addB(`存活 ${info.day} 天`, 'good');
  if (f.firstFire) addB('生起第一堆火', 'good');
  if (f.firstCook) addB('吃上第一顿热食', 'good');
  if (f.firstShelter) addB('亲手搭起庇护所', 'good');
  if (f.cachesFound) addB(`撬开补给箱 ×${f.cachesFound}`, 'good');
  if (f.raidWins) addB(`守住营地 ×${f.raidWins}`, 'good');
  if (f.raidersKilled) addB(`击倒野人 ×${f.raidersKilled}`);
  if (f.elitesKilled) addB(`击败精英野人 ×${f.elitesKilled}`, 'good');
  if (f.trialsResisted) addB(`守住人性 ×${f.trialsResisted}`, 'good');
  if (f.trialsYielded) addB(`顺从野性 ×${f.trialsYielded}`, 'bad');
  if (f.meteorDodges) addB(`翻滚躲开陨石 ×${f.meteorDodges}`, 'good');
  if (f.foundBanyan) addB('找到千年巨榕', 'good');
  if (f.npcMet) addB('遇见老秦');
  if (f.dodges) addB(`翻滚闪避 ×${f.dodges}`);
  if (G.wild >= 50) addB(`野性值 ${Math.round(G.wild)}`, 'bad');
  else if (G.wild <= 25 && typeof G.wild === 'number') addB(`人性 ${Math.round(100 - G.wild)}`, 'good');
  if (f.firstRaft || f.builtRaft) addB('亲手扎好木筏', 'good');
  if (f.parries) addB(`完美招架 ×${f.parries}`, 'good');
  if (f.filterBlueprint) addB('完成老秦六日委托 · 得海水过滤器蓝图', 'good');
  if (f.bossDefeated) addB('击败潮脊巨兽', 'good');
  if (f.builtFilter) addB('造出海水过滤器', 'good');
  if (G.challenge && G.challenge.id && G.challenge.id !== 'none') addB(`挑战词条：${G.challenge.n}`, 'bad');
  $('endHighlights').innerHTML = badges.join('');
  const multStr = '×' + info.mult;
  const extra = info.key === 'rescued' ? '在第 ' + info.day + ' 天等到了救援。' : info.key === 'rafted' ? '在第 ' + info.day + ' 天自己撑筏离开了小岛。' : '';
  $('endStats').innerHTML = `
    <div class="statLine"><span>存活到</span><b>第 ${info.day} 天</b></div>
    <div class="statLine"><span>难度</span><b>${G.diffName} · 生存点倍率 ${multStr}</b></div>
    <div class="statLine"><span>结局</span><b>${e.n} ${extra}</b></div>`;
  $('endPoints').innerHTML = `获得生存点 <b>+${info.pts}</b>` + (info.shortRun
    ? `　·　7 天速通得分 <b style="color:var(--gold)">${info.score}</b>（词条：${info.challenge}）`
    : (G.challenge && G.challenge.id !== 'none' ? `　·　挑战得分 <b>${info.score}</b>（${info.challenge}）` : ''));
  let br = `存活 ${info.daysDone} 天 × ${multStr} = ${Math.round(info.base)}`;
  if (info.bonus) br += `　结局奖励 +${info.bonus}`;
  if (info.firstPts) br += `　首次成就 +${info.firstPts}`;
  if (info.newly.length) br += `<br>新成就：${info.newly.map(f => f.n + ' +' + f.pts).join('、')}`;
  if (info.shortRun && META.scores && META.scores.sprint7 && META.scores.sprint7.length) {
    br += `<br>7 天速通榜：${META.scores.sprint7.map((s, i) => `${i + 1}. ${s.score} 分（${s.challenge === 'none' ? '标准' : CHALLENGES[s.challenge] ? CHALLENGES[s.challenge].n : s.challenge}）`).join('　')}`;
  }
  br += `<br>当前共有 <b style="color:var(--gold)">${META.pts}</b> 生存点`;
  $('endBreak').innerHTML = br;
  // v0.39 结局分阶段演出：背景光效 / 雾气 / 雨或余烬由 CSS 驱动，内容按顺序淡入
  const scr = $('scr-end');
  if (scr) {
    scr.dataset.tone = tone;
    scr.querySelectorAll('.endSeqOn').forEach(n => n.classList.remove('endSeqOn'));
    void scr.offsetWidth;
    scr.classList.add('endSeqOn');
  }
  if (typeof sfx === 'function') { sfx(tone === 'win' ? 'victory' : 'warn'); sfx('ending', { tone }); }
  showScreen('end');
  refreshMenu();
}
