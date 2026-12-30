/* ---------- 制作 ---------- */
/* v0.41：制作材料可以来自背包 + 4 格内的木箱。
 * 石木屋整包材料 61.7kg、高于体魄满级 42kg 的负重上限，之前数学上永远造不出来；
 * 现在把材料分批搬进附近木箱，站在箱边打开制作面板即可取材。 */
const CRAFT_CHEST_RANGE = 4;
function craftNearbyChests() {
  if (!G || !G.player || typeof getNearbyObjs !== 'function') return [];
  const p = G.player, out = [];
  for (const o of getNearbyObjs(G, p.x, p.y, CRAFT_CHEST_RANGE + 0.8)) {
    if (o && o.t === 'chest' && o.id >= 0 && o.store &&
        Math.hypot(o.x + 0.5 - p.x, o.y + 0.5 - p.y) <= CRAFT_CHEST_RANGE) out.push(o);
  }
  return out;
}
function craftHave(k) {
  let n = (G && G.inv && G.inv[k]) || 0;
  for (const c of craftNearbyChests()) n += (c.store && c.store[k]) || 0;
  return n;
}
function recipeNeed(r) {
  const need = Object.assign({}, r.need);
  if (G.perk.build && (r.out === '__campfire' || r.out === '__shelter')) need.wood = Math.max(1, (need.wood || 0) + G.perk.build);
  return need;
}
function canCraft(r) { const need = recipeNeed(r); for (const k in need) if (craftHave(k) < need[k]) return false; return true; }
function craftFromInvPlan(need) {
  const fromInv = {};
  for (const k in need) fromInv[k] = Math.min((G.inv && G.inv[k]) || 0, need[k]);
  return fromInv;
}
function craftConsume(need, fromInv) {
  let fromChests = 0;
  const chests = craftNearbyChests();
  for (const k in need) {
    const a = fromInv[k] || 0;
    if (a > 0) take(k, a);
    let rem = need[k] - a;
    if (rem <= 0) continue;
    for (const c of chests) {
      const use = Math.min(rem, (c.store && c.store[k]) || 0);
      if (use <= 0) continue;
      c.store[k] = (c.store[k] || 0) - use;
      if (c.store[k] <= 0) delete c.store[k];
      rem -= use; fromChests += use;
      if (rem <= 0) break;
    }
  }
  if (fromChests > 0) G._giveNote = `（从附近木箱取用了 ${fromChests} 份材料）`;
  return fromChests;
}
function craft(r) {
  if (!G || G.over) return;
  if (!canCraft(r)) { toast('材料不够（需要背包或 4 格内木箱里备齐）。', 'warn'); return; }
  const need = recipeNeed(r);
  const fromInv = craftFromInvPlan(need);
  const p = G.player;
  const isPlace = String(r.out).startsWith('__');
  // 产物是物品时先按“只扣背包里实际拿得出的材料”检查格数和负重；箱里的材料不占背包，成品空间按现状算
  if (!isPlace) {
    const fit = bagFitAfter(fromInv, { [r.out]: 1 });
    if (!fit.slotOk) { bagFullNotify('slot'); return; }
    if (!fit.weightOk) { bagFullNotify('weight'); toast('负重不够：做好这件东西也背不动，先丢掉或存起一些东西。', 'warn'); return; }
  }
  if (String(r.out).startsWith('__')) {
    // 在面前找一块能放的格子
    const px = Math.floor(p.x), py = Math.floor(p.y);
    const offs = [[1, 1], [-1, 1], [1, -1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 2], [-2, 2]];
    const isCrop = r.out.indexOf('__crop_') === 0;
    // 特殊选址：竹槽靠水塘、盐池在沙滩靠海、鱼笼下浅海、套索下草地/丛林
    const nearPond = (tx, ty) => {
      const arr = getNearbyObjs(G, tx + 0.5, ty + 0.5, 4);
      return arr.some(q => q.t === 'pond' && Math.abs(q.x - tx) + Math.abs(q.y - ty) <= 3);
    };
    const nearSea = (tx, ty) => {
      for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
        const nx = tx + dx, ny = ty + dy; if (nx < 0 || ny < 0 || nx >= G.size || ny >= G.size) continue;
        if (G.map[ny * G.size + nx] === T.SHALLOW) return true;
      }
      return false;
    };
    let placed = null, why = '';
    for (const [dx, dy] of offs) {
      const tx = px + dx, ty = py + dy;
      if (tx < 1 || ty < 1 || tx >= G.size - 1 || ty >= G.size - 1) continue;
      const ti = ty * G.size + tx, tt = G.map[ti];
      if (r.out === '__trap') {
        // 竹鱼笼：下在浅海里（浅滩格，别挡住自己走的潮间带也无妨）
        if (tt !== T.SHALLOW || G.grid[ti] >= 0) continue;
        placed = registerObj({ t: 'trap', x: tx, y: ty, catch: null, avail: true, regrow: 0 });
        break;
      }
      if (tt < T.SAND || !TERRAIN[tt].walk) continue;
      const farmTile = (tt === T.GRASS || tt === T.JUNGLE);
      if (isCrop && !farmTile) { why = 'crop'; continue; }
      if ((r.out === '__saltpan' || r.out === '__salt_filter') && (tt !== T.SAND || !nearSea(tx, ty))) { why = 'sea'; continue; }
      if (r.out === '__raft' && (tt !== T.SAND || !nearSea(tx, ty))) { why = 'raft'; continue; }
      if (r.out === '__snare' && !farmTile) { why = 'grass'; continue; }
      if (r.out === '__spout' && !nearPond(tx, ty)) { why = 'pond'; continue; }
      if (G.grid[ti] >= 0) {
        if (!isCrop) continue;
        // 种东西时可以先拔掉这格上的杂草/野花/蕨丛
        const ex0 = G.objs[G.grid[ti]];
        if (!(ex0 && (ex0.t === 'grass' || ex0.t === 'flower' || ex0.t === 'fern'))) continue;
        removeObj(ex0);
      }
      let o;
      if (r.out === '__campfire') o = { t: 'campfire', x: tx, y: ty, lit: false, fuel: 0, avail: true, regrow: 0 };
      else if (r.out === '__chest') o = { t: 'chest', x: tx, y: ty, store: {}, avail: true, regrow: 0 };
      else if (r.out === '__shelter') o = makeShelterObj('shelter', 0, tx, ty);
      else if (r.out === '__bamboohut') o = makeShelterObj('bamboohut', 0, tx, ty);
      else if (r.out === '__bamhouse') o = makeShelterObj('bamhouse', 0, tx, ty);
      else if (r.out === '__stonehouse') o = makeShelterObj('stonehouse', 0, tx, ty);
      else if (r.out === '__spout') o = { t: 'spout', x: tx, y: ty, avail: true, regrow: 0 };
      else if (r.out === '__saltpan') o = { t: 'saltpan', x: tx, y: ty, prog: 0, ready: false, avail: true, regrow: 0 };
      else if (r.out === '__rack') o = { t: 'rack', x: tx, y: ty, slot: null, readyAt: 0, avail: true, regrow: 0 };
      else if (r.out === '__snare') o = { t: 'snare', x: tx, y: ty, catch: null, nextAt: G.gm + 180, avail: true, regrow: 0 };
      else if (r.out === '__stove') o = { t: 'stove', x: tx, y: ty, lit: false, fuel: 0, avail: true, regrow: 0 };
      else if (r.out === '__spikes') o = { t: 'spikes', x: tx, y: ty, hp: 60, maxHp: 60, cdUntil: 0, avail: true, regrow: 0 };
      else if (r.out === '__raincatcher') o = { t: 'raincatcher', x: tx, y: ty, water: 0, avail: true, regrow: 0 };
      else if (r.out === '__raft') o = { t: 'raft', x: tx, y: ty, avail: true, regrow: 0 };
      else if (r.out === '__workbench') o = { t: 'workbench', x: tx, y: ty, avail: true, regrow: 0 };
      else if (r.out === '__camp_lamp') o = { t: 'camp_lamp', x: tx, y: ty, lit: true, avail: true, regrow: 0 };
      else if (r.out === '__dryingrack') o = { t: 'dryingrack', x: tx, y: ty, slots: [], avail: true, regrow: 0 };
      else if (r.out === '__salt_filter') o = { t: 'salt_filter', x: tx, y: ty, water: 0, avail: true, regrow: 0 };
      else o = { t: r.out.slice(2), x: tx, y: ty, avail: false, growAt: G.gm + (r.out === '__crop_potato' ? 720 : 540), regrow: 0, planted: true };
      placed = registerObj(o); break;
    }
    if (!placed) {
      const wm = { sea: (r.out === '__salt_filter' ? '海水过滤器要建在靠海的沙滩上（3 格内有浅水）。' : '晒盐池要建在沙滩上、并且离海不超过 3 格。'), raft: '木筏要扎在沙滩上、并且紧靠浅海（3 格内有浅水）。', grass: '套索陷阱要下在草地或丛林里。', pond: '引水竹槽要建在水塘 3 格以内。', crop: '作物只能种在草地或丛林里，岩石和山地长不出来。' }[why];
      toast(wm || (isCrop ? '附近没有能种东西的草地或丛林，往绿地站站。' : '周围没有空地可以放置，换个位置试试。'), 'warn'); return;
    }
    craftConsume(need, fromInv);
    trainMany({ dex: 0.025 + (typeof nearWorkbench === 'function' && nearWorkbench(p.x, p.y, 4) ? 0.03 : 0), str: 0.008 });
    if (typeof sfx === 'function') sfx('build');
    if (r.out === '__campfire') toast('营火搭好了，靠近按 F 把它点着。', 'good');
    else if (r.out === '__chest') toast('木箱做好了，放在面前。靠近按 F 打开，可存 30 格物品。', 'good');
    else if (isCrop) {
      toast('种下去了。过几个小时回来看，成熟了按 F 收获。', 'good');
      G.flags.firstCrop = true;
    } else if (r.out === '__bamboohut') { toast('竹棚搭好了！Lv.2，比窝棚更抗风；小风只掉一点耐久。', 'good'); G.flags.firstShelter = true; }
    else if (r.out === '__bamhouse') { toast('竹屋搭好了！Lv.3，小风纹丝不动、中风才慢慢磨损，晚上睡觉恢复更好。', 'good'); G.flags.firstShelter = true; }
    else if (r.out === '__stonehouse') { toast('石木屋建成了！Lv.4，硬木石墙，只有大风才磨得动它。', 'good'); G.flags.firstShelter = true; }
    else if (r.out === '__spout') toast('引水竹槽架好了，一头搭在水塘边，按 F 就能接水喝。', 'good');
    else if (r.out === '__saltpan') toast('晒盐池砌好了，灌进了海水。晴天白天日头会慢慢把它晒成盐。', 'good');
    else if (r.out === '__rack') toast('风干架立好了。带着生鱼来按 F 挂上去。', 'good');
    else if (r.out === '__trap') toast('竹鱼笼下进海里了。每次退潮后来看看有没有收获。', 'good');
    else if (r.out === '__snare') toast('套索陷阱下好了。过一阵子回来看有没有套到野兔。', 'good');
    else if (r.out === '__stove') toast('泥灶砌好了，靠近按 F 生火，一次能烤两份。', 'good');
    else if (r.out === '__spikes') toast('尖刺拒马立好了！野人靠近会被刺伤击退，夜里的野兽也会忌惮它（耐久 60，别让野人反复撞）。', 'good');
    else if (r.out === '__raincatcher') toast('雨水收集器架好了！只有下雨 / 暴雨时才会自动蓄水，最多存 4 杯；天晴后按 F 收干净水。', 'good');
    else if (r.out === '__raft') toast('木筏扎好了，就停在浅水边——面朝它按 F 就能推筏出海、离开这座岛！', 'good');
    else if (r.out === '__workbench') { toast('木工台支好了：面向它按 F 或 Y 可打磨当前武器（每把 +3 伤害，限一次）；在旁边制作还多涨巧手。', 'good'); G.flags.firstWorkbench = true; }
    else if (r.out === '__camp_lamp') toast('营地灯挂起来了：夜里 4.5 格内精神不再下降、蚊虫不近身，还带来一点温暖光晕。', 'good');
    else if (r.out === '__dryingrack') toast('大晾晒架立起来了：一次挂 3 条生鱼，约 2.5 小时风干好。', 'good');
    else if (r.out === '__salt_filter') { toast('海水过滤器装好了：海晶滤芯慢慢把海水滤成干净竹杯水（最多 4 杯），再不用冒风险喝生水。', 'good'); G.flags.builtFilter = true; }
    else { toast('窝棚搭好了。它能挡雨、过夜，但只算 Lv.1——刮风会掉耐久；按 X 可拆除并回收部分材料。', 'good'); G.flags.firstShelter = true; }
    return;
  }
  craftConsume(need, fromInv);
  give(r.out, 1);
  trainMany({ dex: 0.03, str: 0.01 });
  if (typeof sfx === 'function') sfx('craft');
  if (WEAPONS[r.out]) { G.weapon = r.out; ensureWeapon(); }
  toast(`做好了：${ITEMS[r.out].n}${WEAPONS[r.out] ? '（已自动装备，按 Q 可切换武器）' : ''}`, 'good');
}
