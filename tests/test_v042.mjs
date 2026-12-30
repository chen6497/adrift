#!/usr/bin/env node
/* =========================================================
 * v0.42 回归测试：结局兜底 / 金器动画 / 精灵懒加载 / 存档导出导入 /
 *                指引卡缓存 / 触屏输入映射
 * 用法：node tests/test_v042.mjs
 * ========================================================= */
import { readFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = f => readFileSync(join(ROOT, 'src', f), 'utf8');

const files = [
  'js/00-core/utils.js',
  'js/10-data/terrain.js', 'js/10-data/items.js', 'js/10-data/recipes.js', 'js/10-data/diffs.js', 'js/10-data/shop.js',
  'js/10-data/endings.js', 'js/10-data/objdef.js', 'js/10-data/meteor.js', 'js/10-data/respawn.js', 'js/10-data/shelters.js',
  'js/10-data/beasts.js', 'js/10-data/combat.js', 'js/10-data/raiders.js', 'js/10-data/challenges.js',
  'js/20-world/meta.js', 'js/20-world/gen.js', 'js/20-world/newgame.js', 'js/20-world/grid.js', 'js/20-world/save.js',
  'js/40-logic/state.js', 'js/40-logic/guide.js', 'js/40-logic/chest.js', 'js/40-logic/respawn.js', 'js/40-logic/meteor.js',
  'js/40-logic/shelter.js', 'js/40-logic/combat.js', 'js/40-logic/beasts.js', 'js/40-logic/wild.js', 'js/40-logic/raiders.js',
  'js/40-logic/tide.js', 'js/40-logic/targeting.js', 'js/40-logic/actions.js', 'js/40-logic/fire.js',
  'js/40-logic/sleep.js', 'js/40-logic/use-item.js', 'js/40-logic/craft.js', 'js/40-logic/camp.js', 'js/40-logic/qin.js', 'js/40-logic/boss.js', 'js/40-logic/weather.js',
  'js/40-logic/update.js', 'js/40-logic/ending.js',
  'js/30-render/player-sprite.js',
  'js/50-ui/screens.js', 'js/50-ui/hud.js', 'js/50-ui/bag-panel.js', 'js/50-ui/craft-panel.js',
  'js/50-ui/help-npc.js', 'js/50-ui/end-screen.js', 'js/50-ui/input.js', 'js/50-ui/touch.js',
  'js/60-audio/audio.js',
];

function mkEl(id) {
  const classes = new Set(), listeners = {};
  const el = {
    id, innerHTML: '', textContent: '', value: '', style: { setProperty() {} }, children: [], dataset: {},
    disabled: false, onclick: null, oninput: null, onchange: null, offsetWidth: 0, parentElement: null, offsetParent: null,
    classList: {
      add: (...c) => c.forEach(x => classes.add(x)),
      remove: (...c) => c.forEach(x => classes.delete(x)),
      contains: c => classes.has(c),
      toggle: (c, force) => { const on = force === undefined ? !classes.has(c) : !!force; if (on) classes.add(c); else classes.delete(c); return on; },
    },
    appendChild(c) { this.children.push(c); return c; },
    insertBefore(c) { this.children.unshift(c); return c; },
    removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); },
    remove() {}, addEventListener(t, f) { listeners[t] = f; }, setPointerCapture() {},
    closest() { return el; }, focus() {}, blur() {}, querySelector() { return null; }, querySelectorAll() { return []; },
    getBoundingClientRect() { return { left: 0, top: 0, width: 118, height: 118, right: 118, bottom: 118 }; },
    setAttribute() {}, getContext() { return null; }, scrollIntoView() {}, scrollTo() {},
  };
  return el;
}
const els = new Map();
const documentMock = {
  documentElement: mkEl('html'), hidden: false,
  getElementById(id) { if (!els.has(id)) els.set(id, mkEl(id)); return els.get(id); },
  querySelector() { return mkEl('sel'); },
  querySelectorAll() { return []; },
  createElement(tag) { return mkEl('new_' + tag); },
  addEventListener() {}, body: mkEl('body'),
};
const store = new Map();
const toasts = [], sfxLog = [], floats = [], winL = {};
const IMG_MADE = [];
const ctxSets = [];
class ImageMock {
  constructor() { this._s = ''; this.complete = true; this.naturalWidth = 130; this.naturalHeight = 210; IMG_MADE.push(this); }
  set src(v) { this._s = v; } get src() { return this._s; }
}
const noop = () => {};
const ctxMock = new Proxy({}, {
  get(t, k) { if (k === 'drawImage') return noop; return noop; },
  set(t, k, v) { ctxSets.push([k, v]); return true; },
});
const sandbox = {
  console, Math, Date, JSON, Object, Array, String, Number, Boolean, Error, Map, Set, Int32Array, Uint8Array, Float32Array,
  isFinite, parseInt, parseFloat, encodeURIComponent, decodeURIComponent,
  localStorage: { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) },
  btoa: s => Buffer.from(s, 'binary').toString('base64'),
  atob: s => Buffer.from(s, 'base64').toString('binary'),
  toast: (msg, kind) => toasts.push({ msg, kind }), __toasts: toasts, __floats: floats, __winL: winL,
  sfx: (n, o) => sfxLog.push({ n, o }), addFloat: (x, y, text, o) => floats.push({ x, y, text, o }),
  showEnding: () => {}, document: documentMock,
  window: { addEventListener(t, f) { winL[t] = f; }, removeEventListener() {}, innerWidth: 1280, innerHeight: 800 },
  requestAnimationFrame: () => 0, cancelAnimationFrame: () => {},
  setTimeout: () => 0, clearTimeout: () => {}, setInterval: () => 0, clearInterval: () => {},
  performance: { now: () => Date.now() },
  Image: ImageMock, __imgs: IMG_MADE, __ctxSets: ctxSets,
  Blob: class { constructor(a) { this.parts = a; } }, URL: { createObjectURL: () => 'blob:x', revokeObjectURL() {} },
  FEMALE_SPRITES: { idle_side: 'data:f/idle_side', idle_front: 'data:f/idle_front', idle_back: 'data:f/idle_back', walk_00: 'data:f/walk_00', walk_01: 'data:f/walk_01' },
  MALE_SPRITES: { idle_side: 'data:m/idle_side', idle_front: 'data:m/idle_front', walk_00: 'data:m/walk_00' },
  ctx: ctxMock,
};
const ctx = vm.createContext(sandbox);
for (const f of files) {
  let code = read(f);
  if (f === 'js/00-core/utils.js') code = code.replace('const rnd = Math.random;', 'let rnd = Math.random;');
  vm.runInContext(code, ctx, { filename: f });
}
const ev = s => vm.runInContext(s, ctx);
ev(`toast = (msg, kind) => __toasts.push({ msg, kind });
     addFloat = (x, y, text, o) => __floats.push({ x, y, text, o });
     refreshMenu = () => {}; showScreen = () => {}; updateRunModeUI = () => {};
     loadMeta(); curScreen = 'game';`);
let passed = 0;
function assert(cond, msg) { if (!cond) throw new Error('FAIL: ' + msg); passed++; }
function makeG() {
  ev(`G = newGame({ size: 160, seedInt: 42042, diffKey: 'survivor', char: 'survivor', gender: 'f', days: 30, daySec: 240, carry: [] });
       ensureRaidState(); ensureAttrs(); ensureStamina(); ensureMeteorState(); curScreen = 'game'; rnd = Math.random;`);
}

// ===== 1) P0：wound 结局不再让结算崩溃 =====
{
  assert(ev(`!!ENDINGS.wound && ENDING_ORDER.includes('wound')`), "'伤重不治' 结局已登记且能在图鉴里看到");
  makeG();
  let threw = false;
  try { ev(`ending('wound')`); } catch (e) { threw = true; }
  assert(!threw && ev(`G.over === true && G.endKey === 'wound'`), "ending('wound') 正常结算，不再抛 TypeError");
  const pts = ev('META.pts');
  assert(typeof pts === 'number' && isFinite(pts), '结算后生存点是有效数字');
  makeG();
  threw = false;
  try { ev(`ending('__never_registered__')`); } catch (e) { threw = true; }
  assert(!threw && ev(`G.endKey === 'unknown' && G.over`), '未知结局 key 回退成通用结局，不崩溃');
  assert(ev(`typeof ENDINGS.unknown === 'undefined'`), '兜底不会偷偷污染结局图鉴');
}

// ===== 2) 金器挥击动画 =====
{
  const styles = ev(`({ gold: toolStyleOf('gold_axe') === TOOL_STYLE.gold,
                         goldSpear: toolStyleOf('gold_spear') === TOOL_STYLE.gold,
                         iron: toolStyleOf('iron_pick') === TOOL_STYLE.iron,
                         stone: toolStyleOf('axe') === TOOL_STYLE.stone })`);
  assert(styles.gold && styles.goldSpear && styles.iron && styles.stone, '石 / 铁 / 金三级材质正确分流');
  ctxSets.length = 0;
  ev(`drawSpriteTool(0, -50, 0.3, 'gold_spear'); drawSpriteTool(0, -50, 0.3, 'gold_axe'); drawSpriteTool(0, -50, 0.3, 'gold_pick');`);
  const colors = ctxSets.filter(([k]) => k === 'fillStyle' || k === 'strokeStyle').map(([, v]) => v);
  assert(colors.includes('#f4dd8e') && colors.includes('#f0d078') && colors.includes('#e8c766'),
    '金矛 / 金斧 / 金镐各自画出金色部件，而不是石斧配色');
  assert(ev(`typeof drawFemaleTool === 'function'`), '旧调用名别名保留，不破坏其它调用点');
}

// ===== 3) 精灵懒加载：启动不解码 146 张图 =====
{
  assert(IMG_MADE.length === 0, '模块加载阶段一张图都不解码（旧版会一次性 new Image() 146 次）');
  const ok = ev(`drawPlayerSprite(100, 150, { gender: 'f', dirv: 0, moving: false, anim: 0 }, 1)`);
  assert(ok === true && IMG_MADE.length > 0 && IMG_MADE.length < 10, '首次绘制只按需解码用到的几张待机帧');
  const n = IMG_MADE.length;
  ev(`drawPlayerSprite(100, 150, { gender: 'f', dirv: 0, moving: false, anim: 0 }, 1.1)`);
  assert(IMG_MADE.length === n, '第二帧复用缓存，不重复创建 Image');
  const m = ev(`drawPlayerSprite(100, 150, { gender: 'm', dirv: 0, moving: false, anim: 0 }, 1.2)`);
  assert(m === true, '男主同样走精灵分支');
  assert(ev(`spriteImage('f', 'idle_side') !== null && spriteImage('f', '__none__') === null`), '缺帧安全返回 null，不抛异常');
}

// ===== 4) 存档：区分损坏、可导出、可导入且失败自动回滚 =====
{
  makeG();
  ev(`saveGame()`);
  const txt = ev(`exportSaveText()`);
  assert(typeof txt === 'string' && JSON.parse(txt).size === 160 && JSON.parse(txt).player, '导出得到完整存档 JSON');
  const r = ev(`(() => { const r = importSaveText(${JSON.stringify(txt)}); return { ok: r.ok, size: r.state && r.state.size, over: r.state && r.state.over }; })()`);
  assert(r.ok && r.size === 160 && !r.over, '导入后能完整还原为可读的游戏状态');
  const before = ev(`saveSnapshot()`);
  const bad = ev(`(() => { const r = importSaveText('{"hello":1}'); return { ok: r.ok, reason: r.reason }; })()`);
  assert(!bad.ok && ev(`saveSnapshot()`) === before, '导入垃圾文件不会覆盖原存档');
  const broken = ev(`(() => { const r = importSaveText('{[not json'); return r.ok; })()`);
  assert(!broken && ev(`saveSnapshot()`) === before, '损坏 JSON 被拒绝且原存档保留');
  ev(`localStorage.setItem(SAVE_KEY, '{oops')`);
  const corrupt = ev(`(() => { const s = loadGame(); return { s: s === null, err: LAST_LOAD_ERROR }; })()`);
  assert(corrupt.s && corrupt.err === 'corrupt', 'loadGame 能区分「没有存档」与「存档损坏」');
  ev(`localStorage.setItem(SAVE_KEY, ${JSON.stringify(txt)})`);
  assert(ev(`!!loadGame() && LAST_LOAD_ERROR === ''`), '恢复有效存档后错误标记自动清空');
}

// ===== 5) 指引卡：重搜索按时间/位移缓存 =====
{
  makeG();
  const g = ev(`(() => {
    GUIDE_CACHE.world = null; GUIDE_CACHE.vals = Object.create(null);
    const a = guideFindRaftSpot(), b = guideFindRaftSpot();
    return { same: a === b, cached: 'raftSpot' in GUIDE_CACHE.vals, n: Object.keys(GUIDE_CACHE.vals).length };
  })()`);
  assert(g.same && g.cached && g.n === 1, '同一位置 1.4 秒内只搜一次全图');
  const g2 = ev(`(() => { G.player.x += 10; const c = guideFindRaftSpot(); return { cached: Object.keys(GUIDE_CACHE.vals).length, at: GUIDE_CACHE.at }; })()`);
  assert(g2.cached === 1 && ev(`Math.abs(GUIDE_CACHE.x - G.player.x) < 1e-6`), '玩家走远 6 格以上才重算目标');
  assert(ev(`typeof guideCached === 'function' && typeof GUIDE_RAW_FOOD.find === 'function'`), '常亮食材清单已提升为常量，不再每次刷 HUD 重拼数组');
}

// ===== 6) 触屏：摇杆映射 KEYS、动作键、无触摸设备不显示 =====
{
  const noTouch = ev(`touchAvailable()`);
  assert(noTouch === false, '桌面无触摸能力时不启用触屏 UI');
  ev(`touchSetEnabled(true)`);
  assert(!documentMock.body.classList.contains('touchOn'), '桌面强制开启也不显示触屏控件');
  ev(`touchAvailable = () => true; touchSetEnabled(true)`);
  assert(documentMock.body.classList.contains('touchOn'), '触屏设备开启后 body 挂上 touchOn');
  ev(`touchJoyMove(0, -30)`);
  assert(ev(`KEYS.w === true && KEYS.s === false && KEYS.a === false && KEYS.d === false`), '摇杆上推 = W，与键盘一致');
  ev(`touchJoyMove(30, 0)`);
  assert(ev(`KEYS.d === true && KEYS.w === false`), '摇杆右推 = D');
  ev(`KEYS.z = true; touchReleaseAll()`);
  assert(ev(`!KEYS.w && !KEYS.a && !KEYS.s && !KEYS.d && !KEYS.z`), '松手 / 切后台清空所有触屏按键，不会自己一直走');
  const acts = ev(`Object.keys(TOUCH_ACTIONS).sort().join(',')`);
  assert(acts === 'attack,dodge,interact,kick,run,weapon', '六个动作键映射到既有动作函数，不改判定逻辑');
  ev(`touchSetEnabled(false)`);
  assert(!documentMock.body.classList.contains('touchOn'), '可随时关闭触屏控件');
}

console.log(`ALL PASS (${passed} 项)`);
