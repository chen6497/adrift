/* ---------- 距离 / 邻近判定（v0.30：空间桶近邻查询，大岛不再全量扫 G.objs） ---------- */
function nearLitFire(x, y, r) {
  const rr = r || 3.4;
  for (const o of getNearbyObjs(G, x, y, rr + 0.6)) {
    if ((o.t === 'campfire' || o.t === 'stove') && o.lit) {
      if (Math.hypot(o.x + 0.5 - x, o.y + 0.5 - y) <= rr) return true;
    }
  }
  return false;
}
function nearShelter(x, y, r) {
  const rr = r || 3.2;
  for (const o of getNearbyObjs(G, x, y, rr + 0.6)) {
    if (SHELTERS[o.t] && Math.hypot(o.x + 0.5 - x, o.y + 0.5 - y) <= rr) return true;
  }
  return false;
}
/* 岛中央千年巨榕：v0.30 只在雨天提供树冠挡雨，不算庇护所、不能睡觉、不挡野兽 / 风 */
const GREAT_BANYAN_RAIN_R = 5.2;
function nearGreatBanyan(x, y, r) {
  const o = G && G.greatBanyan;
  if (!o) return false;
  return Math.hypot(o.x + 0.5 - x, o.y + 0.5 - y) <= (r || GREAT_BANYAN_RAIN_R);
}

/* ---------- 生病 ---------- */
function maybeSick(chance) {
  const p = G.player; if (p.sick) return;
  const c = chance * (G.sickMul || 1) * (G.perk.sick || 1);
  if (rnd() < c) {
    p.sick = true;
    p.sickUntil = G.gm + 1440 * (G.char === 'doctor' ? 0.65 : 1);
    p.san = clamp(p.san - 8, 0, 100);
    toast('你感到一阵绞痛……你生病了。', 'warn');
  }
}

/* ---------- 交互目标 ---------- */
function findTarget() {
  const p = G.player; let best = null, bestScore = 1.8, bestDist = 1e9;
  for (const o of getNearbyObjs(G, p.x, p.y, 2.8)) {
    const dx = o.x + 0.5 - p.x, dy = o.y + 0.5 - p.y;
    let d = Math.hypot(dx, dy);
    if (o.t === 'fish') d -= 0.55;
    if (o.t === 'pond') d -= 0.25;
    if (o.t === 'wreck') d -= 0.25;
    if (o.t === 'campfire' || o.t === 'chest' || SHELTERS[o.t] || o.t === 'cave' || o.t === 'cache' || o.t === 'stove' || o.t === 'ruin' || o.t === 'greatbanyan' || o.t === 'raft' || o.t === 'spikes' || o.t === 'npc_camp' || o.t === 'raincatcher' || o.t === 'workbench' || o.t === 'camp_lamp' || o.t === 'dryingrack' || o.t === 'salt_filter') d -= 0.3;
    if (d < bestScore) { bestScore = d; bestDist = Math.hypot(dx, dy); best = o; }
  }
  // v0.33：附近的野人优先成为 F 交互目标（伪物件坐标对齐 obj 的格心约定）
  let rb = null, rd = 2.45;
  if (Array.isArray(G.raiders)) {
    for (const r of G.raiders) {
      if (!r || r.dead) continue;
      const d = Math.hypot(r.x - p.x, r.y - p.y);
      if (d < rd) { rd = d; rb = r; }
    }
  }
  if (rb && (!best || rd <= bestDist + 0.35)) return { t: 'raider', x: rb.x - 0.5, y: rb.y - 0.5, _r: rb };
  return best;
}

function actionInfo(o) {
  if (o && o.t === 'raider' && o._r) {
    const wpn = currentWeapon();
    return { label: `攻击${o._r.name}（${wpn.n}）`, dur: wpn.dur / attrAgiSpeed() };
  }
  const def = OBJ_DEF[o.t]; let dur = def.dur, label = def.verb;
  if (o.t === 'chest') return { label: '打开木箱', dur: 0.3 };
  if (o.t === 'npc_camp') return { label: '和老秦说话（交谈 / 交换 / 打听）', dur: 0.4 };
  if (o.t === 'raincatcher') {
    const wv = Math.floor(o.water || 0);
    return { label: wv >= 1 ? `收雨水（${wv} 杯干净水）` : '看看收集器', dur: wv >= 1 ? 0.6 : 0.4 };
  }
  if (o.t === 'raft') return { label: '推筏出海（离开小岛）', dur: 1.4 };
  if (o.t === 'spikes') return { label: `查看尖刺拒马（${Math.max(0, Math.ceil(o.hp || 0))}/${o.maxHp || 60}）`, dur: 0.4 };
  if (o.t === 'boss') {
    if (o.hp <= 0) return { label: '查看巨兽残骸', dur: 0.4 };
    const wpn = currentWeapon();
    return { label: `攻击潮脊巨兽（${wpn.n} · 生命 ${Math.ceil(o.hp)}/${o.maxHp}）`, dur: wpn.dur / attrAgiSpeed() };
  }
  if (o.t === 'salt_filter') {
    const n = Math.floor(o.water || 0);
    return { label: n >= 1 ? `接淡水（${n} 杯竹杯水）` : '看看海水过滤器', dur: n >= 1 ? 0.6 : 0.4 };
  }
  if (o.t === 'dryingrack') {
    const sl = (o.slots || []).filter(Boolean).length, rd = dryingrackReadySlot(o);
    return { label: rd >= 0 ? '收取风干鱼' : sl >= DRYINGRACK_SLOTS ? '看看大晾晒架（已满）' : has('fish_raw') ? `挂上生鱼风干（${sl}/3）` : '看看大晾晒架', dur: (rd >= 0 || has('fish_raw')) && sl < DRYINGRACK_SLOTS ? 0.6 : 0.4 };
  }
  if (o.t === 'workbench') return { label: weaponPolishBonus(currentWeaponId()) > 0 ? '查看木工台（当前武器已磨利）' : '打磨当前武器（按 F 或 Y）', dur: weaponPolishBonus(currentWeaponId()) > 0 ? 0.4 : 0.6 };
  if (o.t === 'camp_lamp') return { label: o.lit === false ? '点亮营地灯' : '拨亮灯芯', dur: 0.35 };
  if (o.t === 'campfire') {
    if (!o.lit) { label = '生火'; dur = 0.8; }
    else if ((o.fuel || 0) < FIRE_LOW_FUEL) { label = `添柴（还能烧 ${fireHoursLeft(o).toFixed(1)}h · 烤肉按 G）`; dur = 0.4; }
    else if (findCookable() && !(G.challenge && G.challenge.no_cooked)) { label = '烤肉（按 G 也一样 · 火小后 F 优先添柴）'; dur = 0.4; }
    else { label = '添柴'; dur = 0.4; }
  }
  if (o.t === 'shelter' || o.t === 'bamboohut' || o.t === 'bamhouse' || o.t === 'stonehouse') {
    const nm = SHELTERS[o.t].n;
    label = (hourOf(G) >= 18.5 || hourOf(G) < 5) ? '回' + nm + '睡觉' : '看看' + nm; dur = 0.4;
  }
  if (o.t === 'crop_potato' || o.t === 'crop_chili' || o.t === 'crop_garlic') {
    const ready = G.gm >= (o.growAt || 0);
    label = ready ? '收获' : '查看作物'; dur = ready ? 0.7 : 0.4;
  }
  if (o.t === 'cache') {
    if (o.looted) { label = '看看空补给箱'; dur = 0.4; }
    else { label = '撬开补给箱'; dur = 1.2; }
  }
  if (o.t === 'cave') {
    if (o.dug) { label = '看看塌实的石窟'; dur = 0.4; }
    else if (hasPick()) { label = '凿开石窟'; dur = 2.6; } else { label = '查看石窟'; dur = 0.5; }
  }
  if (o.t === 'fish') { label = '抓鱼'; if (G.perk.fishDur) dur *= G.perk.fishDur; }
  if (o.t === 'meteorite') {
    if (!o.avail || !(o.hits > 0)) { label = '看看挖空的陨石壳'; dur = 0.4; }
    else if (!hasPick()) { label = '查看陨石岩（需要镐）'; dur = 0.5; }
    else { label = `开采陨石岩（剩 ${o.hits} 层）`; dur = has('gold_pick') ? 1.25 : has('iron_pick') ? 1.55 : 1.8; }
  }
  if (o.t === 'palm' && !o.avail) { label = '看看椰子树'; dur = 0.3; }
  if (o.t === 'palm' && o.avail) dur = 0.7;
  if (o.t === 'stove') {
    if (!o.lit) { label = '生火'; dur = 0.8; }
    else if ((o.fuel || 0) < FIRE_LOW_FUEL) { label = `添柴（还能烧 ${fireHoursLeft(o).toFixed(1)}h · 烤肉按 G）`; dur = 0.4; }
    else if (findCookable() && !(G.challenge && G.challenge.no_cooked)) { label = '烤肉×2（按 G 也一样 · 火小后 F 优先添柴）'; dur = 0.4; }
    else { label = '添柴'; dur = 0.4; }
  }
  if (o.t === 'spout') { label = has('cup') ? '接水 + 装满竹杯' : '接水喝'; dur = 0.6; }
  if (o.t === 'saltpan') { label = o.ready ? '收盐' : '看看盐池'; dur = o.ready ? 0.7 : 0.4; }
  if (o.t === 'rack') {
    if (!o.slot) { label = has('fish_raw') ? '挂上生鱼风干' : '看看风干架'; dur = 0.6; }
    else if (G.gm < o.readyAt) { label = '看看风干架'; dur = 0.4; }
    else { label = '收取风干鱼'; dur = 0.6; }
  }
  if (o.t === 'trap') { label = o.catch ? '收笼（有货）' : '看看鱼笼'; dur = o.catch ? 0.6 : 0.4; }
  if (o.t === 'snare') { label = o.catch ? '收获猎物' : '查看套索'; dur = o.catch ? 0.6 : 0.4; }
  if (o.t === 'fish' && hasSpear()) dur *= (has('gold_spear') ? 0.48 : has('iron_spear') ? 0.6 : 0.7);
  if (['banyan', 'ironwood', 'teak', 'fir'].includes(o.t)) { if (has('knife')) dur *= 0.6; }
  if (has('gold_pick') && ['rock', 'cave', 'meteorite'].includes(o.t)) dur *= 0.72;
  else if (has('iron_pick') && ['rock', 'cave', 'meteorite'].includes(o.t)) dur *= 0.86;
  if (has('gold_axe') && ['tree', 'bamboo', 'palm', 'banyan', 'ironwood', 'teak', 'fir'].includes(o.t)) dur *= 0.68;
  else if (has('iron_axe') && ['tree', 'bamboo', 'palm', 'banyan', 'ironwood', 'teak', 'fir'].includes(o.t)) dur *= 0.8;
  if (o.t === 'turtlenest' && !o.avail) { label = '看看蛋窝'; dur = 0.4; }
  if (o.t === 'turtle' && !o.avail) { label = '看看海龟'; dur = 0.4; }
  if (o.t === 'birdcolony' && !o.avail) { label = '看看海鸟'; dur = 0.4; }
  if (has('knife') && ['tree', 'palm', 'rock', 'grass', 'bush', 'vine', 'wreck', 'fern', 'pandanus', 'seagrape', 'saltgrass', 'fanpalm', 'willow', 'birch', 'betel', 'moss', 'lichen'].includes(o.t)) dur *= 0.55;
  /* 可战斗动物：按当前武器决定文案与出手速度（敏捷加快出手，巧手不再重复加速） */
  if (WILD_ANIMALS[o.t]) {
    const ad = WILD_ANIMALS[o.t], wpn = currentWeapon();
    ensureAnimalState(o);
    return { label: `攻击${ad.n}（${wpn.n}）`, dur: wpn.dur / attrAgiSpeed() };
  }
  /* 巧手：所有采集 / 制作 / 行动都略快一些 */
  dur /= attrWorkSpeed();
  return { label, dur };
}

function tryInteract() {
  if (!G || G.over || G.paused) return;
  if (G.player.action) return;
  const o = G.target; if (!o) return;
  // 木箱：直接打开存取面板（暂停游戏，不播采集动作）
  if (o.t === 'chest') { if (typeof openChest === 'function') openChest(o); return; }
  // 漂流者营地：直接打开老秦的对话面板
  if (o.t === 'npc_camp') { if (typeof openNpc === 'function') openNpc(o); return; }
  // 前置检查
  if (o.t === 'tree' && !hasAxe()) { toast('需要石斧（或铁斧、金斧）才能砍伐乔木。', 'warn'); return; }
  if (o.t === 'bamboo' && !hasAxe()) { toast('竹子太韧了，需要石斧（或铁斧、金斧）才能砍断。', 'warn'); return; }
  if (['banyan', 'ironwood', 'teak', 'fir'].includes(o.t) && !hasAxe()) { toast(`${OBJ_DEF[o.t].n}太粗太硬，需要石斧（或铁斧、金斧）才能砍伐。`, 'warn'); return; }
  if (o.t === 'meteorite' && o.avail && o.hits > 0 && !hasPick()) { toast('陨石岩外壳又硬又烫，需要石镐、铁镐或金镐才能开采。', 'warn'); return; }
  if (o.t === 'fish' && o.regrow > G.gm) { toast('鱼群受惊散开了，过一会儿再来。'); return; }
  if (o.t === 'palm' && !o.avail && o.regrow > G.gm) { toast(`这棵椰子树暂时没椰子了，大约还要 ${fmtDur(o.regrow - G.gm)}。`); return; }
  const info = actionInfo(o);
  G.player.action = { o, label: info.label, start: G.gm, dur: info.dur * gameMinPerSec(G) }; // 现实秒 → 游戏分钟（随一天时长换算）
  G.player.action.end = G.gm + G.player.action.dur;
}
