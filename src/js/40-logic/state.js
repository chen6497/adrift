/* =========================================================
 * 游戏逻辑：时间 / 状态 / 交互 / 制作 / 天气 / 结局 / 结算
 * ========================================================= */
let G = null;
const KEYS = {};

const dayOf = g => Math.floor(g.gm / 1440) + 1;
const hourOf = g => (g.gm % 1440) / 60;
const wxName = { clear: '晴朗', cloud: '多云', rain: '下雨', storm: '暴风雨' };

function has(id, n) { return (G.inv[id] || 0) >= (n || 1); }
function give(id, n) { if (!ITEMS[id]) return; G.inv[id] = (G.inv[id] || 0) + (n || 1); }
function take(id, n) { const c = n || 1; G.inv[id] = (G.inv[id] || 0) - c; if (G.inv[id] <= 0) delete G.inv[id]; }
function invCount(id) { return G.inv[id] || 0; }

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
