/* ---------- 制作 ---------- */
function recipeNeed(r) {
  const need = Object.assign({}, r.need);
  if (G.perk.build && (r.out === '__campfire' || r.out === '__shelter')) need.wood = Math.max(1, (need.wood || 0) + G.perk.build);
  return need;
}
function canCraft(r) { const need = recipeNeed(r); for (const k in need) if (!has(k, need[k])) return false; return true; }
function craft(r) {
  if (!G || G.over) return;
  if (!canCraft(r)) { toast('材料不够。', 'warn'); return; }
  const need = recipeNeed(r);
  const p = G.player;
  const isPlace = String(r.out).startsWith('__');
  // 产物是物品时先检查背包格子（材料正好用完腾出的格子算在内）；可放置设施不占背包
  if (!isPlace && !((G.inv[r.out] || 0) > 0)) {
    let freed = 0;
    for (const k in need) if (k !== r.out && (G.inv[k] || 0) > 0 && (G.inv[k] || 0) <= need[k]) freed++;
    if (bagUsed() - freed >= BAG_CAP) { bagFullNotify(); return; }
  }
  if (String(r.out).startsWith('__')) {
    // 在面前找一块能放的格子
    const px = Math.floor(p.x), py = Math.floor(p.y);
    const offs = [[1, 1], [-1, 1], [1, -1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 2], [-2, 2]];
    const isCrop = r.out.indexOf('__crop_') === 0;
    // 特殊选址：竹槽靠水塘、盐池在沙滩靠海、鱼笼下浅海、套索下草地/丛林
    const nearPond = (tx, ty) => G.objs.some(q => q.t === 'pond' && Math.abs(q.x - tx) + Math.abs(q.y - ty) <= 3);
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
        const id = G.objs.length, o = { id, t: 'trap', x: tx, y: ty, catch: null, avail: true, regrow: 0 };
        G.objs.push(o); G.grid[ti] = id; placed = o; break;
      }
      if (tt < T.SAND || !TERRAIN[tt].walk) continue;
      if (isCrop && tt < T.GRASS) continue;
      if (r.out === '__saltpan' && (tt !== T.SAND || !nearSea(tx, ty))) { why = 'sea'; continue; }
      if (r.out === '__snare' && tt < T.GRASS) { why = 'grass'; continue; }
      if (r.out === '__spout' && !nearPond(tx, ty)) { why = 'pond'; continue; }
      if (G.grid[ti] >= 0) {
        if (!isCrop) continue;
        // 种东西时可以先拔掉这格上的杂草/野花/蕨丛
        const ex0 = G.objs[G.grid[ti]];
        if (!(ex0 && (ex0.t === 'grass' || ex0.t === 'flower' || ex0.t === 'fern'))) continue;
        removeObj(ex0);
      }
      const id = G.objs.length; let o;
      if (r.out === '__campfire') o = { id, t: 'campfire', x: tx, y: ty, lit: false, fuel: 0, avail: true, regrow: 0 };
      else if (r.out === '__chest') o = { id, t: 'chest', x: tx, y: ty, store: {}, avail: true, regrow: 0 };
      else if (r.out === '__shelter') o = makeShelterObj('shelter', id, tx, ty);
      else if (r.out === '__bamboohut') o = makeShelterObj('bamboohut', id, tx, ty);
      else if (r.out === '__bamhouse') o = makeShelterObj('bamhouse', id, tx, ty);
      else if (r.out === '__stonehouse') o = makeShelterObj('stonehouse', id, tx, ty);
      else if (r.out === '__spout') o = { id, t: 'spout', x: tx, y: ty, avail: true, regrow: 0 };
      else if (r.out === '__saltpan') o = { id, t: 'saltpan', x: tx, y: ty, prog: 0, ready: false, avail: true, regrow: 0 };
      else if (r.out === '__rack') o = { id, t: 'rack', x: tx, y: ty, slot: null, readyAt: 0, avail: true, regrow: 0 };
      else if (r.out === '__snare') o = { id, t: 'snare', x: tx, y: ty, catch: null, nextAt: G.gm + 180, avail: true, regrow: 0 };
      else if (r.out === '__stove') o = { id, t: 'stove', x: tx, y: ty, lit: false, fuel: 0, avail: true, regrow: 0 };
      else o = { id, t: r.out.slice(2), x: tx, y: ty, avail: false, growAt: G.gm + (r.out === '__crop_potato' ? 720 : 540), regrow: 0, planted: true };
      G.objs.push(o); G.grid[ti] = id; placed = o; break;
    }
    if (!placed) {
      const wm = { sea: '晒盐池要建在沙滩上、并且离海不超过 3 格。', grass: '套索陷阱要下在草地或丛林里。', pond: '引水竹槽要建在水塘 3 格以内。' }[why];
      toast(wm || (isCrop ? '附近没有能种东西的草地，往草地上站站。' : '周围没有空地可以放置，换个位置试试。'), 'warn'); return;
    }
    for (const k in need) take(k, need[k]);
    trainMany({ dex: 0.025, str: 0.008 });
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
    else { toast('窝棚搭好了。它能挡雨、过夜，但只算 Lv.1——刮风会掉耐久；按 X 可拆除并回收部分材料。', 'good'); G.flags.firstShelter = true; }
    return;
  }
  for (const k in need) take(k, need[k]);
  give(r.out, 1);
  trainMany({ dex: 0.03, str: 0.01 });
  if (typeof sfx === 'function') sfx('craft');
  if (WEAPONS[r.out]) { G.weapon = r.out; ensureWeapon(); }
  toast(`做好了：${ITEMS[r.out].n}${WEAPONS[r.out] ? '（已自动装备，按 Q 可切换武器）' : ''}`, 'good');
}
