import { readFileSync, appendFileSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import vm from 'node:vm';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const LOGF = join(tmpdir(), 'adrift_test_v041.log'); writeFileSync(LOGF, '');
const log = (...a) => appendFileSync(LOGF, a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' ') + '\n');
const files = [
  'js/00-core/utils.js',
  'js/10-data/terrain.js','js/10-data/items.js','js/10-data/recipes.js','js/10-data/diffs.js','js/10-data/shop.js',
  'js/10-data/endings.js','js/10-data/objdef.js','js/10-data/meteor.js','js/10-data/respawn.js','js/10-data/shelters.js','js/10-data/beasts.js','js/10-data/combat.js','js/10-data/raiders.js', 'js/10-data/challenges.js',
  'js/20-world/meta.js','js/20-world/gen.js','js/20-world/newgame.js','js/20-world/grid.js','js/20-world/save.js',
  'js/40-logic/state.js','js/40-logic/guide.js','js/40-logic/chest.js','js/40-logic/respawn.js','js/40-logic/meteor.js','js/40-logic/shelter.js','js/40-logic/combat.js',
  'js/40-logic/beasts.js','js/40-logic/wild.js','js/40-logic/raiders.js','js/40-logic/tide.js','js/40-logic/targeting.js','js/40-logic/actions.js','js/40-logic/fire.js',
  'js/40-logic/sleep.js','js/40-logic/use-item.js','js/40-logic/craft.js', 'js/40-logic/camp.js', 'js/40-logic/qin.js', 'js/40-logic/boss.js','js/40-logic/weather.js','js/40-logic/update.js','js/40-logic/ending.js',
  'js/50-ui/screens.js','js/50-ui/hud.js','js/50-ui/bag-panel.js','js/50-ui/craft-panel.js','js/50-ui/help-npc.js','js/50-ui/end-screen.js','js/50-ui/input.js',
  'js/60-audio/audio.js',
];
function mkEl(id) {
  const classes = new Set();
  const listeners = {};
  const el = {
    id, innerHTML: '', textContent: '', value: '', style: { setProperty() {} }, children: [], dataset: {},
    disabled: false, onclick: null, oninput: null, onchange: null, onkeydown: null, offsetWidth: 0, parentElement: null, offsetParent: null,
    classList: {
      add: (...c) => c.forEach(x => classes.add(x)),
      remove: (...c) => c.forEach(x => classes.delete(x)),
      contains: c => classes.has(c),
      toggle: (c, force) => { const on = force === undefined ? !classes.has(c) : !!force; if (on) classes.add(c); else classes.delete(c); return on; },
    },
    appendChild(c) { this.children.push(c); return c; },
    insertBefore(c) { this.children.unshift(c); return c; },
    removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); },
    remove() {}, addEventListener(t, f) { listeners[t] = f; },
    closest() { return el; }, focus() {}, blur() {}, querySelector() { return null; }, querySelectorAll() { return []; },
    getBoundingClientRect() { return { left: 0, top: 0, width: 1280, height: 800, right: 1280, bottom: 800 }; },
    setAttribute() {}, getContext() { return null; }, scrollIntoView() {}, scrollTo() {},
  };
  return el;
}
const els = new Map();
const panelEl = mkEl('endPanel');
const documentMock = {
  documentElement: mkEl('html'), hidden: false,
  getElementById(id) { if (!els.has(id)) { const el = mkEl(id); if (/Panel$|Overlay$/.test(id)) el.classList.add('hidden'); els.set(id, el); } return els.get(id); },
  querySelector(sel) { if (sel.includes('.panel')) return panelEl; return mkEl(sel); },
  querySelectorAll() { return []; },
  createElement(tag) { return mkEl('new_' + tag); },
  addEventListener() {}, body: mkEl('body'),
};
const store = new Map();
const toasts = [], sfxLog = [], floats = [], winL = {};
const sandbox = {
  console, Math, Date, JSON, Object, Array, String, Number, Boolean, Error, Map, Set, Int32Array, Uint8Array, Float32Array, isFinite, parseInt, parseFloat, encodeURIComponent, decodeURIComponent,
  localStorage: { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => { store.set(k, String(v)); }, removeItem: k => store.delete(k) },
  btoa: s => Buffer.from(s, 'binary').toString('base64'),
  atob: s => Buffer.from(s, 'base64').toString('binary'),
  toast: (msg, kind) => toasts.push({ msg, kind }),
  __toasts: toasts, __floats: floats, __winL: winL,
  sfx: (n, o) => sfxLog.push({ n, o }), addFloat: (x, y, text, o) => floats.push({ x, y, text, o }), showEnding: () => {},
  document: documentMock,
  window: { addEventListener(t, f) { winL[t] = f; }, removeEventListener() {}, innerWidth: 1280, innerHeight: 800 },
  requestAnimationFrame: () => 0, cancelAnimationFrame: () => {},
  setTimeout: (f) => 0, clearTimeout: () => {}, setInterval: () => 0, clearInterval: () => {},
  performance: { now: () => Date.now() },
};
const ctx = vm.createContext(sandbox);
for (const f of files) {
  let code = readFileSync(join(ROOT, 'src', f), 'utf8');
  if (f === 'js/00-core/utils.js') code = code.replace('const rnd = Math.random;', 'let rnd = Math.random;');
  vm.runInContext(code, ctx, { filename: f });
}
const ev = s => vm.runInContext(s, ctx);
ev(`
  toast = (msg, kind) => __toasts.push({ msg, kind });
  addFloat = (x, y, text, o) => { __floats.push({ x, y, text, o }); };
  var OBJ_HOFF = { meteorite: 56, rock: 44, raft: 66, spikes: 56, npc_camp: 98, raincatcher: 78 };
  var mtime = 0;
  var playerFacingVec = (p) => { if (p.dirv === -1) return [0, -1]; if (p.dirv === 1) return [0, 1]; return [p.face < 0 ? -1 : 1, 0]; };
  refreshMenu = () => {}; showScreen = () => {}; updateRunModeUI = () => {}; loadMeta(); curScreen = 'game';
  function __clearArena(radius) {
    const N = G.size, p = G.player;
    const px = Math.max(12, Math.min(N - 24, Math.floor(p.x))), py = Math.max(12, Math.min(N - 24, Math.floor(p.y)));
    p.x = px + 0.5; p.y = py + 0.5;
    for (let dy = -radius; dy <= radius; dy++) for (let dx = -radius; dx <= radius; dx++) {
      const x = px + dx, y = py + dy; if (x < 1 || y < 1 || x >= N - 1 || y >= N - 1) continue;
      const i = y * N + x, id = G.grid[i];
      if (id >= 0 && G.objs[id]) removeObj(G.objs[id]);
      G.map[i] = T.GRASS; G.grid[i] = -1;
    }
    return { px, py };
  }
  function __put(t, x, y, extra) {
    const N = G.size, i = y * N + x;
    if (G.grid[i] >= 0 && G.objs[G.grid[i]]) removeObj(G.objs[G.grid[i]]);
    G.grid[i] = -1;
    return registerObj(Object.assign({ t, x, y, avail: true, regrow: 0 }, extra || {}));
  }
  function __freshNight(gm, houseType) {
    G.gm = gm; G.weather = { type: 'clear', day: dayOf(G) }; G.wind = 0; G.paused = false; G.speed = 1; G.over = false;
    ensureBeastState(); ensureMeteorState();
    G.beast.prob = 0; G.beast.timer = 0; G.beast.nightId = beastNightIdOf(gm); G.beast.nightAttacks = 0; G.beast.calmUntil = 0; G.beast.attacks = 0;
    __toasts.length = 0; __floats.length = 0;
    const a = __clearArena(6);
    const house = makeShelterObj(houseType || 'bamboohut', 0, a.px, a.py);
    house.maxDur = 99999; house.dur = 99999; house.warned = 0;
    registerObj(house);
    return { a, house };
  }
`);
function assert(cond, msg) { if (!cond) throw new Error('FAIL: ' + msg); log('PASS:', msg); }
function makeG(opts = {}) {
  const daySec = opts.daySec || 240;
  ev(`G = newGame({ size: 160, seedInt: 123160, diffKey: 'survivor', char: 'survivor', gender: 'm', days: 30, daySec: ${daySec}, carry: [] }); ensureRaidState(); ensureAttrs(); ensureStamina(); curScreen = 'game'; rnd = Math.random;`);
}

// ===== 1) 静态检查：陈旧注释与帮助/文案同步 =====
{
  const all = files.map(f => readFileSync(join(ROOT, 'src', f), 'utf8')).join('\n');
  const stale = ['15 秒', '15 游戏秒', '2.6 秒', '8~22', '前 60', '前 60 次', '避开 8 格', '8 格内'].filter(k => all.includes(k));
  assert(stale.length === 0, '陈旧注释/文案无残留：' + (stale.join('、') || '0 处'));
  const help = ev('HELP_HTML');
  const req = ['4 格内', '木箱', '18 秒', '180 分钟', '前 8 次', '现实秒', '1.75', '1.9', '2.1', '0.25 秒', '泥灶', '农田', '木筏', '老秦'];
  const miss = req.filter(x => !help.includes(x));
  assert(miss.length === 0, '帮助手册已同步木箱取材/睡眠燃料/金矛手长/斧踉跄/陨石直击/防雨口径（缺：' + (miss.join('、') || '无') + '）');
  const d = ev(`({ radio: CHARS.radio.d, iron: ITEMS.iron_spear.d, bath: ITEMS.battery.d })`);
  assert(/提前一天/.test(d.radio) && /金矛/.test(d.iron) && /最强/.test(d.iron), '无线电员 / 铁矛文案不再与机制打架');
}

// ===== 2) 石木屋可达：背包 + 4 格内木箱取材 =====
makeG();
let s = ev(`(() => {
  const a = __clearArena(3);
  const chest = __put('chest', a.px + 1, a.py, { store: { hardwood: 6, stone: 8, mud: 6, rope: 2 } });
  G.inv = {}; G._giveNote = '';
  const rec = RECIPES.find(r => r.out === '__stonehouse');
  const before = canCraft(rec), near = craftNearbyChests().length, mud = craftHave('mud'), wCap = carryCap();
  craft(rec);
  const house = G.objs.find(o => o.t === 'stonehouse' && o.id >= 0);
  return { before, near, mud, wCap, built: !!house, remain: Object.assign({}, chest.store), note: G._giveNote };
})()`);
assert(s.before && s.near === 1 && s.mud === 6 && s.wCap < 61.7, '石木屋配方 61.7kg 超过负重 ' + s.wCap.toFixed(1) + 'kg，但站在木箱旁判定可制作');
assert(s.built && Object.keys(s.remain).length === 0 && /从附近木箱取用/.test(s.note), '石木屋真的造出来了，材料全部从木箱扣除并提示取材来源');
s = ev(`(() => {
  const a = __clearArena(3);
  const chest = __put('chest', a.px + 1, a.py, { store: { hardwood: 6, stone: 8, mud: 6, rope: 2 } });
  const rec = RECIPES.find(r => r.out === '__stonehouse');
  const p = G.player; p.x = a.px + 6.5; p.y = a.py + 0.5; // 5 格外
  const near = craftNearbyChests().length, can = canCraft(rec);
  return { near, can };
})()`);
assert(s.near === 0 && !s.can, '离木箱超过 4 格就不再计入取材范围');

// ===== 3) 睡眠 / 火堆 / 夜兽 =====
makeG();
s = ev(`(() => {
  const { a, house } = __freshNight(2760, 'bamboohut');
  const fire = __put('campfire', a.px + 1, a.py, { lit: true, fuel: 40 });
  G.inv = {};
  rnd = () => 0.99;
  sleepInShelter('bamboohut', house);
  rnd = Math.random;
  return { gm: G.gm, fuel: fire.fuel, lit: fire.lit, toasts: __toasts.map(t => t.msg), attacks: G.beast.attacks };
})()`);
assert(s.gm === 3240 && s.fuel === 0 && s.lit === false && s.attacks === 0, '有火但燃料只够烧半宿：睡到天亮 G.gm 推进 480 分钟，营火燃料 40 烧尽归零');
assert(s.toasts.some(m => /没撑到天亮|半夜熄/.test(m)), '睡眠结算明确提示火堆半夜熄灭');

s = ev(`(() => {
  const { a, house } = __freshNight(2760, 'bamboohut');
  const fire = __put('campfire', a.px + 1, a.py, { lit: true, fuel: 100 });
  G.inv = {};
  rnd = () => 0.99;
  sleepInShelter('bamboohut', house);
  rnd = Math.random;
  return { gm: G.gm, fuel: fire.fuel, lit: fire.lit, attacks: G.beast.attacks, toasts: __toasts.map(t => t.msg) };
})()`);
assert(Math.abs(s.fuel - 42.4) < 0.01 && s.lit === true && s.attacks === 0, '燃料 100 的营火按 v0.43 的 0.12/分钟真实扣除整夜：100 → ' + s.fuel.toFixed(1) + '，仍燃且整夜安全');
assert(s.toasts.some(m => /烧了一整夜/.test(m)), '火撑到天亮时提示整夜安全');

s = ev(`(() => {
  const { a, house } = __freshNight(2760, 'bamboohut');
  G.beast.nightId = beastNightIdOf(2760);
  const sim = simulateSleepNight(house, 2760, 3240, 0);
  return { n: sim.attacks.length, broke: sim.broke, calm: G.beast.calmUntil, attacks: sim.attacks };
})()`);
assert(s.n === 2 && !s.broke, '睡眠模拟的 3 小时冷静期按模拟时刻生效：20:00 后整夜 8 小时只被撞 2 次（旧 bug 会 18 秒连撞）');

s = ev(`(() => {
  const { a, house } = __freshNight(2760, 'bamboohut');
  G.beast.nightId = beastNightIdOf(2760);
  const spk = __put('spikes', a.px - 1, a.py, { hp: 60, maxHp: 60 });
  rnd = () => 0.1;
  const sim = simulateSleepNight(house, 2760, 3240, 0);
  rnd = Math.random;
  return { saves: sim.spikeSaves, n: sim.attacks.length, hp: spk.hp, alive: !!G.objs.find(o => o.id === spk.id) };
})()`);
assert(s.saves === 2 && s.n === 0 && s.hp === 44 && s.alive, '睡梦中营地边拒马同样生效：挡下 2 次撞击、每次耗 8 耐久（60 → 44），庇护所无损（' + JSON.stringify(s) + '）');

s = ev(`(() => {
  const { a, house } = __freshNight(2760, 'bamboohut');
  house.dur = 1; house.maxDur = 1;
  G.beast.prob = 1; G.beast.nightId = beastNightIdOf(2760); G.beast.nightAttacks = 0;
  G.player.hp = 100; G.player.san = 80; G.inv = { torch: 1 };
  rnd = () => 0.99;
  sleepInShelter('bamboohut', house);
  rnd = Math.random;
  const msgs = __toasts.map(t => t.msg).join(' | ');
  return { hp: G.player.hp, torch: G.inv.torch, msgs, broke: !G.objs.find(o => o === house && o.id >= 0) };
})()`);
assert(s.broke && /撞穿/.test(s.msgs) && /惊醒/.test(s.msgs) && !/逼退/.test(s.msgs) && s.hp < 100, '庇护所被撞穿惊醒：同一只野兽立刻扑咬，刚惊醒不认火把（火把仍在背包、被咬掉血 ' + (100 - s.hp) + '）');

// 泥灶/巨榕/庇护所防雨口径
makeG();
s = ev(`(() => {
  const a = __clearArena(8);
  G.weather = { type: 'rain', day: 2 }; G.lighterFuel = 10;
  const fire = __put('campfire', a.px, a.py, { lit: false, fuel: 0 });
  const outsideSheltered = fireRainSheltered(fire);
  tryLightFire(fire);
  const outside = { lit: fire.lit, fuel: G.lighterFuel, sheltered: outsideSheltered, msg: __toasts[__toasts.length - 1].msg };
  const stove = __put('stove', a.px + 1, a.py, { lit: false, fuel: 0 });
  tryLightFire(stove);
  const stoveR = { lit: stove.lit, sheltered: fireRainSheltered(stove), fuel: G.lighterFuel };
  __put('bamboohut', a.px - 2, a.py, {});
  const nearFire = __put('campfire', a.px - 1, a.py, { lit: true, fuel: 100 });
  const shelteredC = fireRainSheltered(nearFire);
  burnLitFire(nearFire, 10, 'rain', true);
  const f1 = nearFire.fuel;
  const outC = __put('campfire', a.px + 3, a.py, { lit: true, fuel: 100 });
  const shelteredOut = fireRainSheltered(outC);
  burnLitFire(outC, 10, 'rain', true);
  const f2 = outC.fuel;
  const clearC = __put('campfire', a.px, a.py - 3, { lit: true, fuel: 100 });
  burnLitFire(clearC, 10, 'clear', true);
  const f3 = clearC.fuel;
  const clearS = __put('stove', a.px + 1, a.py - 3, { lit: true, fuel: 100 });
  burnLitFire(clearS, 10, 'clear', true);
  return { outside, stoveR, shelteredC, f1, shelteredOut, f2, f3, f4: clearS.fuel };
})()`);
assert(!s.outside.lit && s.outside.fuel === 10 && !s.outside.sheltered && /雨水会浇灭露天/.test(s.outside.msg), '雨天露天营火点不着且不扣打火机燃料，并给出防雨改法提示');
assert(s.stoveR.lit && s.stoveR.sheltered, '有顶泥灶雨天照样能点着');
assert(s.shelteredC && Math.abs(s.f1 - 98.8) < 1e-6, '庇护所 3.2 格内的营火算有遮挡，雨天按 0.12/分钟烧（100 → ' + s.f1 + '）');
assert(!s.shelteredOut && Math.abs(s.f2 - 80) < 1e-6, '露天营火雨天按 2.0/分钟狂掉（100 → ' + s.f2 + '）');
assert(Math.abs(s.f3 - 98.8) < 1e-6 && Math.abs(s.f4 - 99.1) < 1e-6, '晴天营火 0.12 / 泥灶 0.09 每分钟，口径统一');

// ===== 4) 陨石：存档保留、现实秒预警、营地/木筏/农田直击 =====
makeG();
s = ev(`(() => {
  const p = G.player;
  G.meteors = [{ x: 8.5, y: 8.5, tx: 8, ty: 8, t: 4, dur: 7, camp: false }];
  ensureMeteorState(); G.meteor.nextAt = 0;
  saveGame();
  const loaded = loadGame();
  G = loaded; ensureMeteorState();
  const m0 = G.meteors[0];
  const nextAfterLoad = G.meteor.nextAt;
  const res = { len: G.meteors.length, t: m0 ? m0.t : -1, next: nextAfterLoad };
  return res;
})()`);
assert(s.len === 1 && Math.abs(s.t - 4) < 1e-9 && s.next === 0, '预警中的陨石随存档保留：save → load 后仍在、倒计时 4 秒不漏、nextAt 仍为 0 不重排期');
s = ev(`(() => {
  const m0 = G.meteors[0];
  const c0 = G.meteor.count;
  meteorTick(10, 0.5); // 5× 倍速跑了 10 个游戏秒但现实只过 0.5 秒
  const tAfter = G.meteors[0] ? G.meteors[0].t : -1, cAfter = G.meteor.count;
  for (let i = 0; i < 7; i++) meteorTick(0.5, 0.5);
  return { tAfter, cAfter, c0, left: G.meteors.length, cEnd: G.meteor.count, nextAt: G.meteor.nextAt, gm: G.gm };
})()`);
assert(Math.abs(s.tAfter - 3.5) < 1e-9 && s.cAfter === s.c0, '倍速下 7 秒预警按现实秒扣：gdt=10 / rdt=0.5 只扣 0.5 秒、不提前落地');
assert(s.left === 0 && s.cEnd === s.c0 + 1 && s.nextAt > s.gm, '累计 7 个现实秒后陨石落地并重新排下一颗的期');

s = ev(`(() => {
  const a = __clearArena(10);
  const p = G.player;
  const x = a.px + 20, y = a.py;
  const camp = __put('npc_camp', x, y, {});
  __toasts.length = 0;
  meteorImpact({ x: x + 0.5, y: y + 0.5 });
  const campR = { hits: camp.meteorHits || 0, msg: __toasts[__toasts.length - 1].msg };
  const rx = a.px - 20, ry = a.py;
  const raft = __put('raft', rx, ry, {});
  __toasts.length = 0;
  meteorImpact({ x: rx + 0.5, y: ry + 0.5 });
  const raftR = { gone: !G.objs.find(o => o === raft && o.id >= 0), msg: __toasts[__toasts.length - 1].msg };
  const cx = a.px, cy = a.py - 20;
  const crop = __put('crop_garlic', cx, cy, { growAt: 0 });
  __toasts.length = 0;
  meteorImpact({ x: cx + 0.5, y: cy + 0.5 });
  const cropR = { gone: !G.objs.find(o => o === crop && o.id >= 0), msg: __toasts[__toasts.length - 1].msg };
  return { campR, raftR, cropR, isCamp: meteorIsCampObj(crop) };
})()`);
assert(s.campR.hits === 1 && /老秦的营地.*砸中/.test(s.campR.msg), '陨石砸中老秦营地：npc_camp.meteorHits=1 且有受损反馈');
assert(s.raftR.gone && /木筏.*砸散/.test(s.raftR.msg), '陨石砸中木筏：木筏从世界移除并有被砸散反馈');
assert(s.cropR.gone && /作物/.test(s.cropR.msg), '陨石直击农田：作物被摧毁且有反馈（旧版只瞄准不结算）');

// ===== 5) 动作 / 战斗 / 引导修复 =====
makeG();
s = ev(`(() => {
  const a = __clearArena(4);
  G.inv = { bait: 1, gold_spear: 1 };
  rnd = () => 0.99;
  const maxN = fishCatchMax();
  finishAction({ o: { t: 'fish', avail: true, regrow: 0 } });
  rnd = Math.random;
  return { maxN, fish: G.inv.fish_raw || 0, bait: G.inv.bait || 0, msg: __toasts[__toasts.length - 1].msg };
})()`);
assert(s.maxN === 4 && s.fish === 4 && s.bait === 0, '鱼饵在任何配置下都真加 1 条：金矛 3 + 鱼饵 1 = 4 条，鱼饵消耗');
s = ev(`(() => {
  G.inv = { purify: 1 }; G.wild = 10; G.player.thirst = 20; __toasts.length = 0;
  finishAction({ o: { t: 'pond' } });
  return { purify: G.inv.purify || 0, wild: G.wild, cupw: G.inv.cup_w || 0, thirst: G.player.thirst, msg: __toasts[__toasts.length - 1].msg };
})()`);
assert(s.purify === 0 && Math.abs(s.wild - 9.5) < 1e-9 && s.cupw === 0 && /没带竹杯/.test(s.msg), '没竹杯但用净水片：真的消耗净水片、野性 -0.5、明确提示没带杯子接不走');
s = ev(`(() => {
  const a = __clearArena(3);
  const crop = __put('crop_garlic', a.px + 1, a.py, { growAt: 0, avail: false });
  G.inv = { guano: 1 }; G.gm = 100; __toasts.length = 0;
  finishAction({ o: crop });
  return { garlic: G.inv.garlic || 0, guano: G.inv.guano || 0, msg: __toasts[__toasts.length - 1].msg };
})()`);
assert(s.garlic === 3 && s.guano === 0 && /3 头野蒜/.test(s.msg), '作物收获按最大产量过闸门：蒜 2 份 + 鸟粪肥 1 份 = 3 头完整到手');
s = ev(`(() => {
  const a = __clearArena(4);
  const p = G.player;
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
    const x = a.px + dx, y = a.py + dy, i = y * G.size + x;
    if (G.grid[i] >= 0 && G.objs[G.grid[i]]) removeObj(G.objs[G.grid[i]]);
    G.map[i] = T.ROCK; G.grid[i] = -1;
  }
  G.inv = { potato: 1 }; __toasts.length = 0;
  craft(RECIPES.find(r => r.id === 'plant_potato'));
  return { potato: G.inv.potato || 0, crops: G.objs.filter(o => String(o.t).startsWith('crop_')).length, msg: __toasts[__toasts.length - 1].msg };
})()`);
assert(s.potato === 1 && s.crops === 0 && /草地或丛林|种东西/.test(s.msg), '岩石/山地不能种作物：不扣种薯、不刷作物、提示去草地或丛林');
s = ev(`(() => {
  const p = G.player;
  G.perk.battery = true; G.rescueDay = 10; G.cognition = 'exact'; G.gm = 8 * 1440 + 60;
  __toasts.length = 0;
  onNewDay();
  return { day: dayOf(G), msg: __toasts.map(t => t.msg).join(' | ') };
})()`);
assert(s.day === 9 && /收音机.*明天上午/.test(s.msg), '无线电员用了电池已知确切日期，救援前一天仍会收到电台预警');
s = ev(`(() => {
  G.inv = { lighter: 1 }; G.lighterFuel = 10; __toasts.length = 0;
  const o = { t: 'wreck', looted: false };
  finishAction({ o });
  return { lighter: G.inv.lighter || 0, fuel: G.lighterFuel, msg: __toasts[__toasts.length - 1].msg };
})()`);
assert(s.lighter === 1 && s.fuel === 55 && /余油.*45/.test(s.msg), '重复搜沉船不复制打火机：已有打火机时只补 45 点燃料');
s = ev(`(() => {
  const a = __clearArena(4);
  const p = G.player; p.dirv = 0; p.face = 1;
  G.raiders = [{ dead: false, x: p.x + 2.15, y: p.y, maxHp: 100, hp: 100 }];
  G.inv = { gold_spear: 1, iron_spear: 1, spear: 1 };
  const find = (wid) => { G.weapon = wid; return !!findStrikeTarget('hand'); };
  const goldAt215 = find('gold_spear'), ironAt215 = find('iron_spear');
  G.raiders[0].x = p.x + 1.98;
  const ironAt198 = find('iron_spear'), bambooAt198 = find('spear');
  return { goldAt215, ironAt215, ironAt198, bambooAt198 };
})()`);
assert(s.goldAt215 && !s.ironAt215 && s.ironAt198 && !s.bambooAt198, '长矛手长真正递进：金矛 2.1 > 铁矛 1.9 > 竹矛 1.75（2.15 格仅金矛够到，1.98 格铁矛够到、竹矛够不到）');
s = ev(`(() => {
  G.inv = { axe: 1 }; G.weapon = 'axe'; G.flags = {};
  const r = { dead: false, hp: 1000, maxHp: 1000, stagger: 0, windup: 0.3, elite: false, role: 'normal', name: '野人', x: 0, y: 0 };
  playerAttackRaider(r, { hit: { crit: false, vary: 1 } });
  const s1 = r.stagger;
  playerAttackRaider(r, { hit: { crit: false, vary: 1 } });
  const s2 = r.stagger;
  return { s1, s2, critStaggers: G.flags.critStaggers || 0 };
})()`);
assert(s.s1 > 0.5 && Math.abs((s.s2 - s.s1) - 0.25) < 1e-9 && s.critStaggers === 0, '斧头非暴击也触发踉跄（0.54s），追打已踉跄目标再延长 0.25s（→ ' + s.s2.toFixed(2) + '）');
s = ev(`(() => {
  G.inv = {}; G.flags = {}; G.raid = defaultRaidState();
  const r = { elite: true, dead: false, name: '精英野人', role: 'elite', x: 0, y: 0, windup: 0, stagger: 0 };
  rnd = () => 0.4; raiderDefeated(r, WEAPONS.fist);
  const noGold = G.inv.gold || 0;
  G.inv = {};
  const r2 = { elite: true, dead: false, name: '精英野人', role: 'elite', x: 0, y: 0, windup: 0, stagger: 0 };
  rnd = () => 0.1; raiderDefeated(r2, WEAPONS.fist);
  const gold = G.inv.gold || 0;
  rnd = Math.random;
  return { noGold, gold, p: RAID_LOOT_ELITE.chance.find(c => c.id === 'gold').p };
})()`);
assert(s.p === 0.35 && s.noGold === 0 && s.gold === 1, '精英掉金运行时读数据表 p=0.35：roll 0.4 不掉、0.1 稳掉，不再硬编码 35% 与数据漂移');

// 引导第 3 步：只认真正 cook 的食物，不指 pond/草/椰子树
makeG();
s = ev(`(() => {
  const ar = __clearArena(4);
  __put('pond', ar.px + 1, ar.py, {});
  __put('grass', ar.px + 2, ar.py, { avail: true });
  __put('bush', ar.px + 3, ar.py, { avail: true });
  G.flags = { firstFire: true, firstShelter: true, firstCook: false };
  G.inv = {};
  const a = findGuideStep();
  const allowed = ['bush', 'palm', 'banana', 'fish', 'potato', 'crab', 'shrimp', 'shell'];
  const noRaw = { n: a.n, t: a.target ? a.target.t : null, desc: a.desc, okT: !!a.target && allowed.includes(a.target.t) };
  G.inv = { papaya: 1 };
  const b = findGuideStep();
  const papayaIgnored = !/你身上有/.test(b.desc) && b.target && b.target.t === 'bush';
  const a2 = __clearArena(4);
  G.inv = { fish_raw: 1 };
  const fire = __put('campfire', a2.px + 2, a2.py, { lit: true, fuel: 50 });
  const c = findGuideStep();
  return { noRaw, papayaIgnored, litT: c.target ? c.target.t : null, litDesc: c.desc, hasFishName: /生鱼/.test(c.desc) };
})()`);
assert(s.noRaw.n === 3 && s.noRaw.okT && !/pond|coconut|grass/.test(String(s.noRaw.t)), '引导第 3 步无食材时只指向真能出可烤食材的物件（当前：' + s.noRaw.t + '）');
assert(s.papayaIgnored, '不可烤的野木瓜不会被当成“能烤的食材”');
assert(s.litT === 'campfire' && s.hasFishName && /烤熟/.test(s.litDesc), '有可烤食材 + 燃着的火堆时，引导明确指向火堆并点名生鱼');

// ===== 6) UI 暂停态 / HUD 目标 / 静默浮字 =====
makeG();
s = ev(`(() => {
  G._trialOpen = true; G.paused = false; G.speed = 4; G.over = false;
  syncPanelPause();
  const p1 = G.paused;
  __winL.keydown({ key: ' ', preventDefault() {}, repeat: false });
  const sp1 = G.speed, p2 = G.paused;
  __winL.keydown({ key: 'b', preventDefault() {}, repeat: false });
  const bagHidden = document.getElementById('bagPanel').classList.contains('hidden');
  G._trialOpen = false; syncPanelPause();
  const p3 = G.paused;
  __winL.keydown({ key: ' ', preventDefault() {}, repeat: false });
  const sp2 = G.speed, saved = G._pauseSpeed;
  __winL.keydown({ key: ' ', preventDefault() {}, repeat: false });
  const sp3 = G.speed;
  return { p1, sp1, p2, bagHidden, p3, sp2, saved, sp3 };
})()`);
assert(s.p1 && s.p2 && s.bagHidden, '试炼弹层打开时忽略 B/空格 等按键：不能关暂停态、不能开背包');
assert(!s.p3 && s.sp2 === 0 && s.saved === 4 && s.sp3 === 4, '关闭面板后恢复暂停口径；空格暂停记住 4× 倍速，再按恢复 4×');

s = ev(`(() => {
  const f = G.flags = {}; const out = [];
  const total = G.cacheTotal = 5; G.over = false;
  out.push(currentExploreGoal());
  f.firstFire = true; out.push(currentExploreGoal());
  f.firstShelter = true; out.push(currentExploreGoal());
  f.firstCook = true; out.push(currentExploreGoal());
  f.foundBanyan = true; out.push(currentExploreGoal());
  f.foundMountain = true; out.push(currentExploreGoal());
  f.cachesFound = 1; out.push(currentExploreGoal());
  f.cachesFound = 2; out.push(currentExploreGoal());
  f.npcMet = true; out.push(currentExploreGoal());
  f.raidWins = 1; out.push(currentExploreGoal());
  return out;
})()`);
log('hud goals', s);
const exp = ['生起第一堆火', '搭一座庇护所', '吃一口热食', '去岛心看千年巨榕', '去岩山探石窟', '搜遇难者补给箱 0/5', '搜遇难者补给箱 1/5', '找到漂流者老秦', '守住第一波野人（第 6 天黄昏）', '第 6~15 天 · 稳住营地与铁器'];
assert(s.length === exp.length && s.every((x, i) => x === exp[i]), 'HUD 探索目标与 v0.43 指引卡标题一致：' + s.join(' → '));

s = ev(`(() => {
  G.wild = 24; G.flags = {}; __floats.length = 0; __toasts.length = 0;
  addWild(2, '测试', { float: true, silent: true });
  const silent = { wild: G.wild, floats: __floats.length, toasts: __toasts.length, warn: !!G.flags.wildWarn25 };
  G.wild = 24; G.flags = {}; __floats.length = 0; __toasts.length = 0;
  addWild(2, '测试', { float: true });
  const loud = { wild: G.wild, floats: __floats.length, toasts: __toasts.length, warn: !!G.flags.wildWarn25 };
  return { silent, loud };
})()`);
assert(s.silent.wild === 26 && s.silent.floats === 0 && s.silent.toasts === 0 && !s.silent.warn, 'addWild silent:true 真正全静默：不弹浮字、不弹 25 阈值提示');
log('addWild dbg', s); assert(s.loud.floats === 1 && s.loud.toasts === 1 && s.loud.warn, '非静默 addWild 仍正常弹浮字与阈值提示 ' + JSON.stringify(s));

log('ALL PASS');
console.log('ALL PASS');