
/* ---------- 结局与结算 ---------- */
function ending(key) {
  if (!G || G.over) return;
  G.over = true; G.endKey = key;
  // v0.42：结局 key 写错不再让结算整个崩掉（v0.41 及以前 ending('wound') 会在这里抛 TypeError，
  // 玩家拿不到生存点、也看不到结局画面）。未知 key 回退成一条通用结局，并在控制台留痕。
  let e = ENDINGS[key];
  if (!e) {
    if (typeof console !== 'undefined' && console.warn) console.warn('[ending] 未注册的结局 key：', key);
    e = { n: '挑战结束', sub: '这一局走到了尽头。', bonus: 0, hint: '', tone: 'neutral', ep: '' };
    G.endKey = key = 'unknown';
  }
  const day = dayOf(G), daysDone = Math.floor(G.gm / 1440);
  const mult = G.diff.mult || 1;
  const base = daysDone * mult;
  const bonus = e.bonus || 0;
  let pts = Math.round(base + bonus);
  if (pts < 1) pts = 1;

  // 统计
  META.stats.games++;
  META.stats.bestDay = Math.max(META.stats.bestDay, day);
  META.stats.totalDays += day;
  META.endings[key] = (META.endings[key] || 0) + 1;

  // 首次成就
  const newly = [];
  const unlock = (fid) => { if (!META.firsts[fid]) { META.firsts[fid] = 1; newly.push(FIRSTS[fid]); } };
  if (daysDone >= 3) unlock('survive3');
  if (daysDone >= 7) unlock('survive7');
  if (G.flags.firstFire) unlock('firstFire');
  if (G.flags.firstCook) unlock('firstCook');
  if (G.flags.firstShelter) unlock('firstShelter');
  if (G.flags.firstCave) unlock('firstCave');
  if (G.flags.firstCrop) unlock('firstCrop');
  if (G.flags.firstTide) unlock('firstTide');
  if (G.flags.firstSalt) unlock('firstSalt');
  if (G.flags.firstTrap) unlock('firstTrap');
  if (key === 'rescued') unlock('firstRescue');
  if (key === 'rafted') unlock('firstRaft');
  let firstPts = 0; newly.forEach(f => firstPts += f.pts);
  pts += firstPts;
  META.pts += pts;
  const ch = G.challenge || challengeObj('none');
  const winScore = key === 'rescued' || key === 'rafted' || key === 'islander';
  const flags = G.flags || {};
  let score = daysDone * 120 + (winScore ? 600 : 0)
    + (flags.firstFire ? 60 : 0) + (flags.firstShelter ? 60 : 0) + (flags.firstCook ? 60 : 0)
    + (flags.cachesFound || 0) * 35 + (flags.raidWins || 0) * 120
    + (flags.filterBlueprint ? 120 : 0) + (flags.bossDefeated ? 220 : 0) + (flags.builtFilter ? 180 : 0);
  score = Math.max(0, Math.round(score * (G.diff.mult || 1) * (ch.scoreMul || 1)));
  G.endScore = score;
  if (G.shortRun) {
    META.scores = META.scores || { sprint7: [] };
    META.scores.sprint7.push({ score, day, key, diffKey: G.diffKey, challenge: ch.id || 'none', at: Date.now() });
    META.scores.sprint7.sort((a, b) => b.score - a.score);
    META.scores.sprint7 = META.scores.sprint7.slice(0, 5);
  }
  saveMeta(); clearSave();
  G.endInfo = { key, day, daysDone, mult, base, bonus, firstPts, pts, newly, score, challenge: ch.n, shortRun: !!G.shortRun };
  showEnding(G.endInfo);
}
