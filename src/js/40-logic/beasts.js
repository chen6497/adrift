/* =========================================================
 * 夜间野兽袭击逻辑（v0.20）
 *   - 概率状态存在 G.beast：{ prob, timer, nightId, attacks, misses, last }
 *   - 醒着在屋外：update.js 每帧调用 beastTick(gdt)，累计到 18 秒就判定一次
 *   - 在庇护所里关门睡觉：sleep.js 调 simulateSleepNight()，按整夜时间轴逐次判定；
 *     夜里火堆照常耗燃料，烧完就失去保护；袭击后 3 小时冷静期在睡眠模拟里同样生效
 *     庇护所被打塌的瞬间把玩家惊醒，再结算同一只野兽对玩家的扑咬
 * ========================================================= */
function defaultBeastState() {
  return { prob: BEAST_START_CHANCE, timer: 0, nightId: 0, attacks: 0, misses: 0, last: null, warnedNight: false, nightAttacks: 0, calmUntil: 0 };
}
function ensureBeastState() {
  if (!G.beast || typeof G.beast !== 'object') G.beast = defaultBeastState();
  const b = G.beast;
  if (!(b.prob > 0 && b.prob <= 1)) b.prob = BEAST_START_CHANCE;
  if (!(b.timer >= 0)) b.timer = 0;
  if (b.nightId === undefined) b.nightId = 0;
  if (b.attacks === undefined) b.attacks = 0;
  if (b.misses === undefined) b.misses = 0;
  if (b.last === undefined) b.last = null;
  if (b.warnedNight === undefined) b.warnedNight = false;
  if (b.nightAttacks === undefined) b.nightAttacks = 0;
  if (b.calmUntil === undefined || !isFinite(b.calmUntil)) b.calmUntil = 0;
  return b;
}

/* 当前时刻属于哪一夜：19:00–24:00 属于当天，00:00–05:00 属于前一天开始的那一夜；白天为 0 */
function beastNightIdOf(gm) {
  const day = Math.floor(gm / 1440) + 1, hour = (gm % 1440) / 60;
  if (hour >= BEAST_NIGHT_START) return day * 2;
  if (hour < BEAST_NIGHT_END) return (day - 1) * 2;
  return 0;
}
function isBeastNightNow() {
  const hour = hourOf(G);
  return hour >= BEAST_NIGHT_START || hour < BEAST_NIGHT_END;
}

/* 按权重随机挑一只野兽（roll ∈ [0,1)，测试可传确定值） */
function pickBeast(roll) {
  const r = (roll === undefined ? rnd() : roll) * 100;
  let acc = 0;
  for (const k of BEAST_ORDER) { acc += BEASTS[k].weight; if (r < acc) return k; }
  return BEAST_ORDER[BEAST_ORDER.length - 1];
}
/* 单次概率判定：命中返回野兽 id 并把概率重置为初始值；未命中则概率翻倍（封顶 100%）
 * v0.43：第 1 夜完全不刷夜兽（BEAST_FIRST_NIGHT_CAP=0、BEAST_FIRST_NIGHT_MAX=0），给新手安心点火搭屋的第一晚 */
function beastCheckRoll(b, roll, pickRoll, gmOverride) {
  const firstNight = !!(b && b.nightId === 2);
  if (firstNight && (b.nightAttacks || 0) >= BEAST_FIRST_NIGHT_MAX) { b.prob = BEAST_START_CHANCE; return null; }
  const r = (roll === undefined ? rnd() : roll);
  if (r < b.prob) {
    const key = pickBeast(pickRoll);
    b.prob = BEAST_START_CHANCE; b.attacks++; b.nightAttacks = (b.nightAttacks || 0) + 1; b.last = key;
    // v0.41：睡眠模拟传入逐次推进的游戏时间，冷静期不能再拿入睡前的旧 G.gm 计算
    const atGm = (typeof gmOverride === 'number' && isFinite(gmOverride)) ? gmOverride : ((G && G.gm) || 0);
    b.calmUntil = atGm + BEAST_RESPITE_GM;
    return key;
  }
  const cap = firstNight ? BEAST_FIRST_NIGHT_CAP : 1;
  const surging = !!(G && G.challenge && G.challenge.beastTide);
  b.prob = Math.min(cap, b.prob * (surging ? 2.35 : 2)); b.misses++;
  return null;
}

function beastHasFireNear(x, y) { return nearLitFire(x, y, BEAST_FIRE_RADIUS); }
function playerProtectedByFire() { return beastHasFireNear(G.player.x, G.player.y); }
function shelterHasFire(o) { return !!o && beastHasFireNear(o.x + 0.5, o.y + 0.5); }
/* v0.37：附近的尖刺拒马（按耐久存活）能替营地挡一下夜里的野兽 */
function nearSpikes(x, y, r) {
  if (!G || typeof getNearbyObjs !== 'function') return null;
  const rr = r || 4.5;
  for (const o of getNearbyObjs(G, x, y, rr + 0.6)) {
    if (o && o.t === 'spikes' && o.id >= 0 && o.hp > 0 && Math.hypot(o.x + 0.5 - x, o.y + 0.5 - y) <= rr) return o;
  }
  return null;
}

function showBeastFx(key) { G.beastFx = { key, t: 1.25 }; }
function beastsSummary(list) {
  const cnt = {};
  for (const k of list) cnt[k] = (cnt[k] || 0) + 1;
  return Object.keys(cnt).map(k => `${BEASTS[k].n}×${cnt[k]}`).join('、');
}

/* 野兽咬人（醒着被袭 / 撞塌庇护所后被咬）：
 *   v0.21 起同样走战斗结算——20% 效果拔群暴击、敏捷可闪避、体魄减伤；
 *   有竹矛横起来还能挡掉近半伤害；每次挨咬 / 闪避都会让体魄或敏捷微涨。 */
function beastBitePlayer(key, opts) {
  const beast = BEASTS[key] || BEASTS.wolf;
  const p = G.player;
  ensureAttrs();
  const lead = opts && opts.wake
    ? `你被撞门声惊醒——${beast.emoji} ${beast.n}${beast.verb}过来！`
    : `${beast.emoji} ${beast.n}从黑暗里扑出来，${beast.verb}你！`;
  // v0.37：营地外的尖刺拒马会替人挡下夜兽（55% 概率，消耗 8 点耐久）
  const spk = nearSpikes(p.x, p.y, 4.5);
  if (spk && !(opts && opts.noSpikes)) {
    const sr = opts && typeof opts.spikeRoll === 'number' ? opts.spikeRoll : rnd();
    if (sr < 0.55) {
      spk.hp = Math.max(0, spk.hp - 8);
      p.san = clamp(p.san - 1, 0, 100);
      addFloat(p.x, p.y, '拒马挡兽', { h: 114, color: '#ffe066', size: 23 });
      if (G.beast) G.beast.prob = BEAST_START_CHANCE;
      let tail = '';
      if (spk.hp <= 0) { removeObj(spk); tail = '（拒马被撞散了）'; }
      if (typeof sfx === 'function') sfx('swing');
      toast(`${lead}营地边的尖刺拒马猛地扎进${beast.n}的腿，它痛嚎一声缩回黑暗。${tail}`, 'good');
      return { dead: false, dmg: 0, repelled: true };
    }
  }
  // v0.32：醒着时手里有火把，可以在野兽扑上来前抡火逼退它（约 42% 概率；熄灭的炭火 / 睡着时无效）
  if (has('torch') && !(opts && opts.noTorch)) {
    const tr = opts && typeof opts.torchRoll === 'number' ? opts.torchRoll : rnd();
    if (tr < 0.42) {
      p.san = clamp(p.san - 2, 0, 100);
      addFloat(p.x, p.y, '逼退', { h: 114, color: '#ffd166', size: 25 });
      if (typeof sfx === 'function') sfx('swing');
      if (G.beast) G.beast.prob = BEAST_START_CHANCE;
      toast(`${lead}你猛地抡起燃烧的火把，${beast.n}被火光逼得后退，低吼着退回黑暗。（精神 -2）`, 'good');
      return { dead: false, dmg: 0, repelled: true };
    }
  }
  const c = calcAnimalAttack(beast.dmg, 1.6, opts && opts.attackRoll);
  if (c.parried) {
    trainAttr('agi', 0.05);
    addFloat(p.x, p.y, '完美招架！', { h: 118, color: '#ffe066', size: 25 });
    if (typeof sfx === 'function') sfx('parry');
    toast(`${lead}你算准时机迎上去，硬生生架开${beast.n}的扑咬——它被顶得往后一翻，露出空门！（按 F / J 反击）`, 'good');
    return { dead: false, dmg: 0, parried: true };
  }
  if (c.dodged) {
    trainAttr('agi', 0.05);
    addFloat(p.x, p.y, '闪避', { h: 114, color: '#8fe3ff', size: 24 });
    if (typeof sfx === 'function') sfx('dodge');
    toast(`${lead}你猛地侧身一闪，${beast.n}扑了个空！`, 'good');
    return { dead: false, dmg: 0, dodged: true };
  }
  if (c.guarded) {
    const gd = c.dmg;
    p.hp = clamp(p.hp - gd, 0, 100);
    p.san = clamp(p.san - Math.ceil((beast.san || 6) * 0.5), 0, 100);
    p.hurtBy = 'beast';
    trainAttr('vit', 0.04);
    addFloat(p.x, p.y, '格挡 -' + gd, { h: 112, color: '#9fd8ff', size: 22 });
    if (typeof sfx === 'function') sfx('guard');
    toast(`${lead}你举起手臂硬架住${beast.n}的扑咬，震得半边身子发麻（生命 -${gd}）。`, 'warn');
    if (p.hp <= 0) { ending('beast'); return { dead: true, dmg: gd, guarded: true }; }
    return { dead: false, dmg: gd, guarded: true };
  }
  let dmg = c.dmg;
  let how;
  if (hasSpear()) {
    const gs = has('gold_spear'), is = has('iron_spear');
    dmg = Math.max(1, Math.ceil(dmg * (gs ? 0.30 : is ? 0.36 : 0.45)));
    how = gs ? '你横起金矛稳稳顶住它，只被撕开一道口子' : is ? '你横起铁矛顶住它，被撕开一道口子' : '你横起竹矛顶住它，被撕开一道口子';
  }
  else how = '你手里没有长兵器，只能硬挨这一下';
  p.hp = clamp(p.hp - dmg, 0, 100);
  p.san = clamp(p.san - (beast.san || 6), 0, 100);
  p.hurtBy = 'beast';
  addWild(3, '受伤', { float: true, silent: true });
  trainAttr('vit', 0.05);
  showBeastFx(key);
  addFloat(p.x, p.y, '-' + Math.round(dmg), {
    h: 114, color: c.crit ? '#ff4d4d' : '#ff8a7a', size: c.crit ? 34 : 25,
    crit: c.crit, sub: c.crit ? '效果拔群！' : '',
  });
  if (typeof sfx === 'function') sfx(c.crit ? 'critHurt' : 'hurt');
  const critTxt = c.crit ? '💥 效果拔群！' : '';
  // 伤害数字由浮动文字承担，字幕只说清楚发生了什么
  toast(`${lead}${critTxt}${how}！（精神 -${beast.san || 6}）`, 'warn');
  if (p.hp <= 0) { ending('beast'); return { dead: true, dmg }; }
  return { dead: false, dmg };
}

/* 醒着在屋外时每帧调用（gdt = 扣掉暂停的模拟秒数，倍速会同步加快） */
function beastTick(gdt) {
  if (!G || G.over) return false;
  // v0.33：野人正在袭击时，普通夜兽不敢靠近 / 先不叠加双份夜袭
  if (typeof hasActiveRaid === 'function' && hasActiveRaid()) return false;
  const b = ensureBeastState();
  if (!isBeastNightNow()) {
    b.nightId = 0; b.timer = 0; b.prob = BEAST_START_CHANCE;
    return false;
  }
  const nid = beastNightIdOf(G.gm);
  const fresh = b.nightId !== nid;
  if (fresh) {
    b.nightId = nid; b.timer = 0; b.prob = BEAST_START_CHANCE; b.warnedNight = false; b.nightAttacks = 0;
    if (nid === 2) {
      toast('第一夜很安静：今晚不会有野兽来。趁天没黑透，捡浮木割干草，按 C 生一堆火、搭个窝棚，明天起夜里就要防着它们了。', 'info');
    }
  }
  // 附近有燃着的火堆 → 野兽不敢靠近：不累计判定并重置概率
  if (playerProtectedByFire()) {
    b.timer = 0; b.prob = BEAST_START_CHANCE; b.warnedNight = false;
    return false;
  }
  // v0.38：袭击后有一段安静期，避免一夜之间被连续咬死
  if (b.calmUntil > G.gm) { b.timer = 0; return false; }
  const hour = hourOf(G);
  if (fresh && hour >= BEAST_NIGHT_START && hour < BEAST_NIGHT_START + 0.5) {
    toast('天黑了，四周传来野兽的低吼——生一堆火，或者回庇护所关好门。', 'warn');
  }
  b.timer += gdt;
  // v0.31：袭击前兆——概率已经翻到 40% 以上、本次判定即将到来时提醒一次，给玩家点火 / 回庇护所的反应窗口
  if (!b.warnedNight && b.prob >= 0.4 && b.timer >= BEAST_CHECK_SEC * 0.55 && b.timer < BEAST_CHECK_SEC) {
    b.warnedNight = true;
    toast('树影里传来沉重的喘息和踩断枯枝的声音——有什么东西在靠近。快生火，或退回有火的庇护所！', 'warn');
  }
  let any = false;
  while (b.timer >= BEAST_CHECK_SEC) {
    b.timer -= BEAST_CHECK_SEC;
    const key = beastCheckRoll(b);
    if (key) {
      any = true;
      b.warnedNight = false;
      const r = beastBitePlayer(key, { wake: false });
      if (r.dead || G.over) return true;
    }
  }
  return any;
}

/* =========================================================
 * 夜晚在庇护所内关门睡觉：按整夜时间轴模拟 18 秒判定一次。
 *   v0.41 重做：
 *   - 屋里（3.4 格内）的燃火不再“整夜免费安全”：按当前燃料 / 防雨口径计算能烧到几点，
 *     烧到一半会灭，之后照常判定；燃料本身由 sleep.js 按睡着时长真实扣除；
 *   - 每次袭击后 3 小时冷静期按模拟时刻计算，睡眠中同样生效，不能再 18 秒连撞；
 *   - 营地边的尖刺拒马 55% 替庇护所挡下撞击（耗 8 耐久），和醒着时口径一致；
 *   - 每命中一次：按野兽的 shelterDmg 扣庇护所耐久；耐久归零 → 记录破门时刻并停止模拟；
 *   - 返回 { attacks, broke, wakeGm, breakBeast, fireEndGm, hadFire, spikeSaves }
 *   forcedRoll 仅用于测试；正式调用不传。
 * ========================================================= */
/* 睡前判定：附近燃着的营火 / 泥灶最多能保护到哪个游戏时刻（没有则返回 startGm） */
function sleepProtectFireEnd(o, startGm) {
  if (!G || !o) return startGm;
  const cx = o.x + 0.5, cy = o.y + 0.5;
  const wx = (G.weather && G.weather.type) || 'clear';
  let end = startGm;
  const arr = (typeof getNearbyObjs === 'function') ? getNearbyObjs(G, cx, cy, BEAST_FIRE_RADIUS + 0.8) : [];
  for (const f of arr) {
    if (!f || (f.t !== 'campfire' && f.t !== 'stove') || !f.lit || !(f.fuel > 0)) continue;
    if (Math.hypot(f.x + 0.5 - cx, f.y + 0.5 - cy) > BEAST_FIRE_RADIUS) continue;
    const rate = (typeof fireBurnLoss === 'function') ? fireBurnLoss(f, wx) : (f.t === 'stove' ? 0.10 : 0.16);
    if (rate > 0) end = Math.max(end, startGm + f.fuel / rate);
  }
  return end;
}
function simulateSleepNight(o, startGm, endGm, forcedRoll) {
  const b = ensureBeastState();
  const res = { attacks: [], broke: false, wakeGm: 0, breakBeast: null, fireEndGm: startGm, hadFire: false, spikeSaves: 0 };
  if (!o || !SHELTERS[o.t]) return res;
  const secPerGameMin = daySecOf(G) / 1440; // 1 游戏分钟 = 多少现实秒（按 1× 一天时长）
  const intervals = [];
  const d0 = Math.floor(startGm / 1440) * 1440;
  for (let d = d0 - 1440; d <= endGm + 1440; d += 1440) {
    const a = Math.max(startGm, d + BEAST_NIGHT_START * 60);
    const e = Math.min(endGm, d + 1440 + BEAST_NIGHT_END * 60);
    if (e > a) intervals.push([a, e]);
  }
  const protectUntil = sleepProtectFireEnd(o, startGm);
  res.fireEndGm = protectUntil;
  res.hadFire = protectUntil > startGm + 1e-9;
  if (!intervals.length) return res;
  const nid = beastNightIdOf(intervals[0][0]);
  if (b.nightId !== nid) { b.nightId = nid; b.prob = BEAST_START_CHANCE; b.timer = 0; b.nightAttacks = 0; b.calmUntil = 0; }
  // 火能烧到天亮：整夜安全；烧到一半：下面只保护到 fireEndGm，之后照常判定
  if (protectUntil >= endGm - 1e-9) { b.prob = BEAST_START_CHANCE; b.timer = 0; b.warnedNight = false; return res; }
  outer:
  for (const [a, e] of intervals) {
    let cur = a;
    while (cur < e - 1e-9) {
      if (G && G.over) break outer;
      // 1) 燃火保护中：不累计判定，并保持低概率
      if (cur < protectUntil - 1e-9) {
        b.timer = 0; b.prob = BEAST_START_CHANCE; b.warnedNight = false;
        cur = Math.min(e, protectUntil);
        continue;
      }
      // 2) 袭击后的 3 小时冷静期：跳过，不累计 timer
      if (b.calmUntil > cur + 1e-9) {
        b.timer = 0;
        cur = Math.min(e, b.calmUntil);
        continue;
      }
      // 3) 既无火保护也不在冷静期：按现实秒累计到下一次 18 秒判定
      const availReal = (e - cur) * secPerGameMin;
      const need = Math.max(0, BEAST_CHECK_SEC - b.timer);
      if (availReal < need - 1e-9) { b.timer += availReal; cur = e; break; }
      const checkGm = cur + need / secPerGameMin;
      b.timer = 0; cur = checkGm;
      const key = beastCheckRoll(b, forcedRoll, undefined, checkGm);
      if (!key) continue;
      // 营地边的尖刺拒马替庇护所挡一下（55%）
      const spk = (typeof nearSpikes === 'function') ? nearSpikes(o.x + 0.5, o.y + 0.5, 4.5) : null;
      if (spk && rnd() < 0.55) {
        spk.hp = Math.max(0, spk.hp - 8);
        if (spk.hp <= 0) removeObj(spk);
        res.spikeSaves++;
        continue;
      }
      res.attacks.push(key);
      const beast = BEASTS[key];
      if (isFinite(o.maxDur)) {
        ensureShelterFields(o);
        o.dur = Math.max(0, o.dur - beast.shelterDmg);
        const frac = o.dur / o.maxDur;
        if (frac <= 0.25) o.warned = Math.max(o.warned, 2); else if (frac <= 0.5) o.warned = Math.max(o.warned, 1);
        if (o.dur <= 0.0001) {
          res.broke = true;
          res.breakBeast = key;
          res.wakeGm = checkGm;
          break outer;
        }
      }
    }
  }
  return res;
}