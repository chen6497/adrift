/* =========================================================
 * 游戏逻辑：时间 / 状态 / 交互 / 制作 / 天气 / 结局 / 结算
 * ========================================================= */
let G = null;
const KEYS = {};

const dayOf = g => Math.floor(g.gm / 1440) + 1;
const hourOf = g => (g.gm % 1440) / 60;
const DEFAULT_DAY_SEC = 240;
/* 该存档「一天」对应的现实秒数：开局可选 240–720 秒（4~12 分钟）；老存档 / 未设置默认 240 */
function daySecOf(g) { const v = +(g && g.daySec); return (v > 0) ? v : DEFAULT_DAY_SEC; }
/* 1 现实秒推进的游戏分钟数：240 秒/天 = 6 分/秒，720 秒/天 = 2 分/秒 */
function gameMinPerSec(g) { return 1440 / daySecOf(g); }
const wxName = { clear: '晴朗', cloud: '多云', rain: '下雨', storm: '暴风雨' };

function has(id, n) { return (G.inv[id] || 0) >= (n || 1); }
/* v0.34：铁器工具视作同类的升级版（铁斧=斧、铁镐=镐、铁矛=矛）；v0.35 陨金器为最高级 */
function hasAxe() { return has('gold_axe') || has('iron_axe') || has('axe'); }
function hasPick() { return has('gold_pick') || has('iron_pick') || has('pick'); }
function hasSpear() { return has('gold_spear') || has('iron_spear') || has('spear'); }
function take(id, n) { const c = n || 1; G.inv[id] = (G.inv[id] || 0) - c; if (G.inv[id] <= 0) delete G.inv[id]; }
function invCount(id) { return G.inv[id] || 0; }

/* ---------- 背包容量（v0.29）：最多 20 格，每种物品占 1 格、同种叠加 ---------- */
const BAG_CAP = 20;
const CHEST_CAP = 30;
function bagUsed() { let n = 0; for (const k in G.inv) if (G.inv[k] > 0) n++; return n; }
function bagHasRoomFor(id) { return !!(G && ITEMS[id]) && ((G.inv[id] || 0) > 0 || bagUsed() < BAG_CAP); }
/* 一批物品（可能同时掉落多种）能否全部放进背包：已持有的种类不占新格 */
function bagCanFit(ids) {
  if (!G) return false;
  const seen = {}; let need = 0;
  for (const id of (ids || [])) {
    if (!id || !ITEMS[id] || seen[id]) continue; seen[id] = 1;
    if (!((G.inv[id] || 0) > 0)) need++;
  }
  return bagUsed() + need <= BAG_CAP;
}
let bagWarnAt = 0;
function bagFullNotify() {
  const now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
  if (now - bagWarnAt < 1800) return;
  bagWarnAt = now;
  if (typeof sfx === 'function') sfx('deny');
  toast(`背包满了（${bagUsed()}/${BAG_CAP} 格）——用 5 份木材做个木箱存东西，或者吃掉 / 用掉一些。`, 'warn');
}
/* 给物品：背包没有这一格且已满 20 格时不入包，返回实际放入数量（0 = 没放进去） */
function give(id, n) {
  if (!ITEMS[id]) return 0;
  n = n || 1;
  if (!((G.inv[id] || 0) > 0) && bagUsed() >= BAG_CAP) { bagFullNotify(); return 0; }
  G.inv[id] = (G.inv[id] || 0) + n;
  return n;
}

/* ---------- 世界坐标浮动文字（v0.29：伤害数字 / 暴击 / 闪避 / 回复） ---------- */
function addFloat(x, y, text, opt) {
  if (!G) return;
  opt = opt || {};
  if (!G.floats) G.floats = [];
  G.floats.push({
    x: x, y: y, text: String(text), sub: opt.sub || '', color: opt.color || '#fff6d8',
    size: opt.size || 22, h: opt.h || 70, t: 0, dur: opt.dur || 1.05,
    dx: (Math.random() - 0.5) * 26, crit: !!opt.crit,
  });
  if (G.floats.length > 28) G.floats.shift();
}
function updateFloats(dt) {
  if (!G || !G.floats || !G.floats.length) return;
  for (const f of G.floats) f.t += dt;
  G.floats = G.floats.filter(f => f.t < f.dur);
}

function toast(msg, cls) {
  const box = $('toasts');
  const d = document.createElement('div');
  d.className = 'toast' + (cls ? ' ' + cls : '');
  d.textContent = msg;
  box.appendChild(d);
  // v0.34：窄屏不再堆 5 条把角色盖住（高度越小同时保留的越少）
  const hNow = (typeof window !== 'undefined' && window.innerHeight) || 900;
  const maxT = hNow < 760 ? 2 : hNow < 900 ? 3 : 5;
  while (box.children.length > maxT) box.removeChild(box.firstChild);
  setTimeout(() => { d.style.opacity = '0'; setTimeout(() => d.remove(), 650); }, 3600);
}

/* =========================================================
 * 世界物件空间索引（v0.30 大岛优化）
 *   - 880×880 / 1400×1400 的岛上物件数万，旧版每帧 / 每次悬停 / 每次找目标都扫全量 G.objs，
 *     探索越远越卡；现在统一放进 16×16 格的空间桶，渲染 / 碰撞目标 / 近邻判定只查附近桶。
 *   - 物件数组采用「尾元素换位删除」，拾取一个小物件不再 O(n) 重排几万个 id。
 * ========================================================= */
const OBJ_BKT = 16, OBJ_BKT_SHIFT = 4;
const TICK_TYPES = { campfire: 1, stove: 1, saltpan: 1, snare: 1 };
function objBktKey(x, y) { return (((y >> OBJ_BKT_SHIFT) << 8) | (x >> OBJ_BKT_SHIFT)); }
function indexAddObj(G, o) {
  if (!G._objBuckets) G._objBuckets = new Map();
  const k = objBktKey(o.x, o.y);
  let arr = G._objBuckets.get(k);
  if (!arr) { arr = []; G._objBuckets.set(k, arr); }
  arr.push(o);
  if (TICK_TYPES[o.t]) { if (!G._tickObjs) G._tickObjs = []; G._tickObjs.push(o); }
  if (SHELTERS[o.t]) { if (!G._shelterObjs) G._shelterObjs = []; G._shelterObjs.push(o); }
}
function indexRemoveObj(G, o) {
  if (G._objBuckets) {
    const arr = G._objBuckets.get(objBktKey(o.x, o.y));
    if (arr) {
      const i = arr.indexOf(o);
      if (i >= 0) { arr[i] = arr[arr.length - 1]; arr.pop(); }
      if (!arr.length) G._objBuckets.delete(objBktKey(o.x, o.y));
    }
  }
  for (const key of ['_tickObjs', '_shelterObjs']) {
    const list = G[key];
    if (!list) continue;
    const i = list.indexOf(o);
    if (i >= 0) { list[i] = list[list.length - 1]; list.pop(); }
  }
}
function rebuildWorldIndex(g) {
  if (!g) return;
  g._objBuckets = new Map(); g._tickObjs = []; g._shelterObjs = [];
  const N = g.size;
  for (let i = 0; i < g.objs.length; i++) {
    const o = g.objs[i];
    o.id = i;
    if (o.avail === undefined) o.avail = true;
    if (o.regrow === undefined) o.regrow = 0;
    if (o.x >= 0 && o.y >= 0 && o.x < N && o.y < N) g.grid[o.y * N + o.x] = i;
    indexAddObj(g, o);
  }
  g.greatBanyan = null;
  for (const o of g.objs) if (o.t === 'greatbanyan') { g.greatBanyan = o; break; }
  g._respawnAcc = 0;
  g._miniAt = 0; g._miniSeen = -1; g._miniCv = null; g._miniMap = null;
}
/* 取矩形图块范围内的物件（渲染 / 悬停用；少量桶遍历，不再每帧扫全量 G.objs） */
function getObjsInRect(G, gx0, gx1, gy0, gy1, out) {
  out = out || [];
  if (!G._objBuckets) rebuildWorldIndex(G);
  const S = OBJ_BKT_SHIFT;
  const bx0 = Math.max(0, Math.floor(gx0 / OBJ_BKT)), bx1 = Math.floor(gx1 / OBJ_BKT);
  const by0 = Math.max(0, Math.floor(gy0 / OBJ_BKT)), by1 = Math.floor(gy1 / OBJ_BKT);
  for (let by = by0; by <= by1; by++) for (let bx = bx0; bx <= bx1; bx++) {
    const arr = G._objBuckets.get((by << 8) | bx);
    if (!arr) continue;
    for (let i = 0; i < arr.length; i++) out.push(arr[i]);
  }
  return out;
}
/* 取 (x,y) 半径 r 格内的物件（等价于旧版遍历全图筛距离，结果更少更快） */
function getNearbyObjs(G, x, y, r, out) {
  out = out || [];
  if (!G._objBuckets) rebuildWorldIndex(G);
  const bx0 = Math.max(0, Math.floor((x - r) / OBJ_BKT)), bx1 = Math.floor((x + r) / OBJ_BKT);
  const by0 = Math.max(0, Math.floor((y - r) / OBJ_BKT)), by1 = Math.floor((y + r) / OBJ_BKT);
  for (let by = by0; by <= by1; by++) for (let bx = bx0; bx <= bx1; bx++) {
    const arr = G._objBuckets.get((by << 8) | bx);
    if (!arr) continue;
    for (let i = 0; i < arr.length; i++) out.push(arr[i]);
  }
  return out;
}

function removeObj(o) {
  if (!G || !o) return;
  const i = (o.id >= 0 && o.id !== undefined && G.objs[o.id] === o) ? o.id : G.objs.indexOf(o);
  if (i < 0) return;
  const N = G.size, gi = o.y * N + o.x;
  if (gi >= 0 && gi < N * N && G.grid[gi] === i) G.grid[gi] = -1;
  const last = G.objs.pop();
  if (i < G.objs.length) {
    G.objs[i] = last; last.id = i;
    const lgi = last.y * N + last.x;
    if (lgi >= 0 && lgi < N * N) G.grid[lgi] = i;
  }
  o.id = -1;
  indexRemoveObj(G, o);
  if (G.greatBanyan === o) G.greatBanyan = null;
}

function registerObj(o) {
  const N = G.size;
  o.id = G.objs.length;
  if (o.avail === undefined) o.avail = true;
  if (o.regrow === undefined) o.regrow = 0;
  G.objs.push(o);
  G.grid[o.y * N + o.x] = o.id;
  indexAddObj(G, o);
  return o;
}
function addObj(t, x, y, extra) {
  const o = Object.assign({ t, x, y, avail: true, regrow: 0 }, extra || {});
  return registerObj(o);
}
