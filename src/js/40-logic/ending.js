
/* ---------- 结局与结算 ---------- */
function ending(key) {
  if (!G || G.over) return;
  G.over = true; G.endKey = key;
  const e = ENDINGS[key];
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
  saveMeta(); clearSave();
  G.endInfo = { key, day, daysDone, mult, base, bonus, firstPts, pts, newly };
  showEnding(G.endInfo);
}
