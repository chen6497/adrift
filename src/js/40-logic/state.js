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
  while (box.children.length > 5) box.removeChild(box.firstChild);
  setTimeout(() => { d.style.opacity = '0'; setTimeout(() => d.remove(), 650); }, 3600);
}

function removeObj(o) {
  const i = G.objs.indexOf(o); if (i < 0) return;
  const N = G.size;
  G.grid[o.y * N + o.x] = -1;
  G.objs.splice(i, 1);
  for (let k = i; k < G.objs.length; k++) { G.objs[k].id = k; G.grid[G.objs[k].y * N + G.objs[k].x] = k; }
}

function addObj(t, x, y, extra) {
  const N = G.size, id = G.objs.length;
  const o = Object.assign({ id, t, x, y, avail: true, regrow: 0 }, extra || {});
  G.objs.push(o); G.grid[y * N + x] = id; return o;
}
