import { readFileSync, appendFileSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import vm from 'node:vm';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const LOGF = join(tmpdir(), 'adrift_test_v040.log'); writeFileSync(LOGF, '');
const log = (...a) => appendFileSync(LOGF, a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' ') + '\n');
const files = [
  'js/00-core/utils.js',
  'js/10-data/terrain.js','js/10-data/items.js','js/10-data/recipes.js','js/10-data/diffs.js','js/10-data/shop.js',
  'js/10-data/endings.js','js/10-data/objdef.js','js/10-data/meteor.js','js/10-data/respawn.js','js/10-data/shelters.js','js/10-data/beasts.js','js/10-data/combat.js','js/10-data/raiders.js', 'js/10-data/challenges.js',
  'js/20-world/meta.js','js/20-world/gen.js','js/20-world/newgame.js','js/20-world/grid.js','js/20-world/save.js',
  'js/40-logic/state.js','js/40-logic/guide.js','js/40-logic/chest.js','js/40-logic/respawn.js','js/40-logic/meteor.js','js/40-logic/shelter.js','js/40-logic/combat.js',
  'js/40-logic/beasts.js','js/40-logic/wild.js','js/40-logic/raiders.js','js/40-logic/tide.js','js/40-logic/targeting.js','js/40-logic/actions.js','js/40-logic/fire.js',
  'js/40-logic/sleep.js','js/40-logic/use-item.js','js/40-logic/craft.js', 'js/40-logic/camp.js', 'js/40-logic/qin.js', 'js/40-logic/boss.js','js/40-logic/weather.js','js/40-logic/update.js','js/40-logic/ending.js',
  'js/50-ui/screens.js','js/50-ui/hud.js','js/50-ui/bag-panel.js','js/50-ui/craft-panel.js','js/50-ui/help-npc.js','js/50-ui/end-screen.js',
  'js/60-audio/audio.js',
];
function mkEl(id) {
  const classes = new Set();
  const listeners = {};
  const el = {
    id, innerHTML: '', textContent: '', value: '', style: { setProperty() {} }, children: [], dataset: {},
    disabled: false, onclick: null, oninput: null, onchange: null, onkeydown: null, offsetWidth: 0,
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
    getBoundingClientRect() { return { left: 0, top: 0, width: 1280, height: 800 }; },
    setAttribute() {}, getContext() { return null; }, scrollIntoView() {}, scrollTo() {},
  };
  return el;
}
const els = new Map();
const panelEl = mkEl('endPanel');
const documentMock = {
  documentElement: mkEl('html'),
  getElementById(id) { if (!els.has(id)) { const el = mkEl(id); if (/Panel$|Overlay$/.test(id)) el.classList.add('hidden'); els.set(id, el); } return els.get(id); },
  querySelector(sel) { if (sel.includes('.panel')) return panelEl; return mkEl(sel); },
  querySelectorAll() { return []; },
  createElement(tag) { return mkEl('new_' + tag); },
  addEventListener() {}, body: mkEl('body'),
};
const store = new Map();
const toasts = [], sfxLog = [];
const sandbox = {
  console, Math, Date, JSON, Object, Array, String, Number, Boolean, Error, Map, Set, Int32Array, Uint8Array, Float32Array, isFinite, parseInt, parseFloat, encodeURIComponent, decodeURIComponent,
  localStorage: { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) },
  btoa: s => Buffer.from(s, 'binary').toString('base64'),
  atob: s => Buffer.from(s, 'base64').toString('binary'),
  toast: (msg, kind) => toasts.push({ msg, kind }),
  __toasts: toasts,
  sfx: (n, o) => sfxLog.push({ n, o }), addFloat: () => {}, showEnding: () => {},
  document: documentMock,
  window: { addEventListener() {}, innerWidth: 1280, innerHeight: 800 },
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
ev(`toast = (msg, kind) => __toasts.push({ msg, kind }); var OBJ_HOFF = { meteorite: 56, rock: 44, raft: 66, spikes: 56, npc_camp: 98, raincatcher: 78 }; var mtime = 0; var playerFacingVec = () => [0, 1]; refreshMenu = () => {}; showScreen = () => {}; updateRunModeUI = () => {}; loadMeta();`);
function assert(cond, msg) { if (!cond) throw new Error('FAIL: ' + msg); log('PASS:', msg); }
function makeG(opts = {}) {
  const daySec = opts.daySec || 240;
  ev(`G = newGame({ size: 160, seedInt: 123160, diffKey: 'survivor', char: 'survivor', gender: 'm', days: 30, daySec: ${daySec}, carry: [] }); ensureRaidState(); ensureAttrs(); ensureStamina();`);
}

// 1) 数据 / 文案 / 数值常量实锤
const htmlSrc = readFileSync(join(ROOT, 'src/index.html'), 'utf8');
let s = ev(`(() => {
  const rcR = RECIPES.find(r => r.out === '__raincatcher');
  const gcR = RECIPES.find(r => r.out === 'gold_charm');
  const goldItem = ITEMS.gold_charm;
  return {
    help: HELP_HTML,
    rcDesc: rcR ? rcR.d : '', gcDesc: gcR ? gcR.d : '', goldItemDesc: goldItem.d,
    staminaDef: STAT_DEFS.find(x => x[0] === 'sta'),
    minorKeys: STAT_DEFS.filter(x => x[3] === 1).map(x => x[0]),
    dodgeCost: DODGE_COST, dodgeCd: DODGE_CD, dodgeDur: DODGE_DUR, guardWin: GUARD_WINDOW, counterMul: COUNTER_MUL,
    regenDelay: STAMINA_REGEN_DELAY,
    tiers: CRAFT_TIERS.map(t => t[0]),
    tierGoldAxe: recipeTier(RECIPES.find(r => r.out === 'gold_axe')),
    tierRaft: recipeTier(RECIPES.find(r => r.out === '__raft')),
    tierCampfire: recipeTier(RECIPES.find(r => r.out === '__campfire')),
    audio: { guard: typeof SFX_DEFS.guard, parry: typeof SFX_DEFS.parry, counter: typeof SFX_DEFS.counter, dodge: SFX_DEFS.dodge.toString().length },
    helpNavFn: typeof buildHelpNav,
    shelterDescs: Object.keys(SHELTERS).map(k => SHELTERS[k].d),
  };
})()`);
log('data/text', s);
assert(/35~89/.test(s.help) && !/35~90/.test(s.help), '帮助手册试炼区间改为 35~89，与实际判定一致');
assert(/最多存 <b>4 杯<\/b>/.test(s.help) && /每杯只让野性 -0\.15/.test(s.help) && !/最多存 6 杯/.test(s.help), '帮助手册雨水收集器：仅雨天蓄水、最多 4 杯、每杯 -0.15');
assert(/10%/.test(s.help) && /1\/4/.test(s.help) && /35%/.test(s.help) && /第 1 夜完全不刷夜兽/.test(s.help) && /18 秒/.test(s.help) && /180 分钟/.test(s.help) && !/8 格/.test(s.help), '帮助手册已同步金护符/金子来源/夜兽新数值（v0.43 第一夜零夜兽）');
assert(/完美招架/.test(s.help) && /<kbd>Z<\/kbd>/.test(s.help) && /0\.22 秒/.test(s.help) && /3 小时/.test(s.help), '帮助手册写明 Z 格挡 / 完美招架 0.22 秒窗口');
assert(/最多 4 杯/.test(s.rcDesc) && /-10%/.test(s.gcDesc) && /(减少 10%|-10%)/.test(s.goldItemDesc), '雨水收集器 / 金护符物品与配方描述同步新数值');
assert(s.staminaDef && s.staminaDef[3] === 0 && !s.minorKeys.includes('sta'), '精力已加入 STAT_DEFS 常显主状态（minor=0）');
assert(s.dodgeCost === 24 && s.dodgeCd === 1.05 && Math.abs(s.dodgeDur - 0.30) < 1e-9 && Math.abs(s.guardWin - 0.22) < 1e-9 && Math.abs(s.counterMul - 1.35) < 1e-9 && s.regenDelay === 1.0, '翻滚 24 精力 / 1.05s CD / 0.30s、招架 0.22s、反击 1.35×、恢复延迟 1s 常量正确');
assert(s.tiers.length === 4 && s.tierGoldAxe === 'gold' && s.tierRaft === 'gold' && s.tierCampfire === 'stone', '制作面板按四层科技树分组（起步/农作/铁器/陨金远航）');
assert(s.audio.guard === 'function' && s.audio.parry === 'function' && s.audio.counter === 'function' && s.audio.dodge > 120, '新增 guard / parry / counter 音效，翻滚音效为独立多层版本');
assert(s.helpNavFn === 'function', '帮助面板具备目录导航构建函数 buildHelpNav');
assert(s.shelterDescs.every(d => /精神 \+|防潮|最抗陨石/.test(d)), '四档庇护所描述具备差异化功能（睡觉精神 / 防潮 / 抗砸）');

// 2) 引导实锤修正：无斧不指椰子树、巨榕 -2
makeG();
s = ev(`(() => {
  const p = G.player;
  G.inv = {}; G.flags = {};
  // 先给 3 草，确保第一步走到缺木材分支
  G.inv.grass = 3;
  const step1 = findGuideStep();
  const hasAxe0 = guideHasAxe();
  // 有斧头后，木材目标允许 tree
  G.inv.axe = 1;
  const wt = guideWoodTargets();
  delete G.inv.axe;
  // 第 4 步巨榕
  G.flags = { firstFire: 1, firstShelter: 1, firstCook: 1 };
  const step4 = findGuideStep();
  const driftNear = G.objs.some(o => o.t === 'drift' && o.avail !== false && Math.hypot(o.x + 0.5 - p.x, o.y + 0.5 - p.y) <= 60);
  return { step1: { n: step1.n, t: step1.target && step1.target.t, desc: step1.desc }, hasAxe0, wt, step4: { n: step4.n, desc: step4.desc }, driftNear };
})()`);
log('guide fixes', s);
assert(s.hasAxe0 === false && s.step1.t === 'drift' && /去沙滩捡浮木/.test(s.step1.desc) && !/摇椰子树/.test(s.step1.desc), '引导第 1 步：无斧时只指向沙滩浮木，文案不再骗人摇椰子树');
assert(s.wt.includes('tree') && s.wt.includes('drift'), '有斧头后引导木材来源才加入乔木');
assert(s.step4.n === 4 && /野性 -2/.test(s.step4.desc) && !/野性 -3/.test(s.step4.desc), '引导第 4 步巨榕与 actions 实际一致：野性 -2');

// 3) 战斗：重击精力消耗、延迟、翻滚、反击、完美招架、普通格挡、破防
makeG();
s = ev(`(() => {
  const p = G.player; for (const k in KEYS) delete KEYS[k];
  p.stamina = 100; p.staminaDelay = 0; p.strike = null; p.guard = false; p.counterT = 0; ensureAttrs();
  const hit1 = tryStrike('hand');
  const st1 = p.stamina, delay1 = p.staminaDelay;
  p.strike = null; KEYS.d = true;
  const dod = tryDodge();
  const st2 = p.stamina, delay2 = p.staminaDelay, cd = p.dodgeCd, dur = p.dodge.dur;
  const cDodge = calcAnimalAttack(20, 1.6, { dodge: 0 }, { dodgeAdd: 0 });
  const counterAfterDodge = p.counterT;
  // 反击伤害：同一把武器固定 roll，比较有窗口与无窗口
  const wpn = WEAPONS.fist;
  p.counterT = 0; const baseHit = calcPlayerDamage(wpn, true, { crit: false, vary: 1 });
  p.counterT = 0.8; const ctrHit = calcPlayerDamage(wpn, true, { crit: false, vary: 1 });
  const ratio = ctrHit.dmg / baseHit.dmg;
  // 完美招架：刚按下 Z（guardT=0）挨打
  p.dodge = null; p.strike = null; p.guard = true; p.guardT = 0; p.stamina = 50; p.counterT = 0; p.hp = 100;
  G.flags = {};
  const parried = calcAnimalAttack(30, 1.6, { crit: false, vary: 1 });
  const afterParry = { guard: p.guard, counterT: p.counterT, stamina: p.stamina, parries: G.flags.parries || 0 };
  // 普通格挡：guardT 已超过窗口
  p.guard = true; p.guardT = 1.0; p.stamina = 100; p.guard = true; p.guardT = 1.0;
  const guarded = calcAnimalAttack(30, 1.6, { crit: false, vary: 1 });
  const staAfterGuard = p.stamina;
  // 破防：精力见底
  p.guard = true; p.guardT = 1.0; p.stamina = 5;
  const broken = calcAnimalAttack(30, 1.6, { crit: false, vary: 1 });
  const guardAfterBreak = p.guard;
  return { hit1, st1, delay1, dod, st2, delay2, cd, dur, cDodge, counterAfterDodge, base: baseHit.dmg, ctr: ctrHit.dmg, ratio, parried, afterParry, guarded, staAfterGuard, broken, guardAfterBreak };
})()`);
log('combat2', s);
assert(s.hit1 && Math.abs(s.st1 - 88) < 1e-6 && s.delay1 === 1.0, '手击消耗 12 精力并进入 1 秒恢复延迟');
assert(s.dod && Math.abs(s.st2 - 64) < 1e-6 && s.cd === 1.05 && Math.abs(s.dur - 0.30) < 1e-9 && s.delay2 > 1.0, '翻滚消耗 24 精力、CD 1.05s、持续 0.30s 并进入恢复延迟');
assert(s.cDodge.dodged && s.cDodge.dmg === 0 && Math.abs(s.counterAfterDodge - 0.8) < 1e-9, '翻滚无敌躲过攻击并开启 0.8 秒反击窗口');
assert(s.ctr > s.base && Math.abs(s.ratio - 1.35) < 0.09, '反击窗口内下一击伤害提升约 35%（' + s.base + ' → ' + s.ctr + '）');
assert(s.parried.parried && s.parried.dmg === 0 && !s.afterParry.guard && Math.abs(s.afterParry.counterT - 0.8) < 1e-9 && s.afterParry.parries === 1, '完美招架：0 伤害、打断格挡、开反击窗口并计数');
assert(s.guarded.guarded && !s.guarded.parried && s.guarded.dmg > 0 && s.guarded.dmg < 30 && s.staAfterGuard <= 92.01, '普通格挡只吃约 35% 伤害并额外耗精力');
assert(s.broken.guardBroken && !s.broken.guarded && !s.guardAfterBreak, '格挡时精力耗尽会破防并吃满伤害');

// 3b) updateGame：Z 举盾、精力恢复延迟与静止恢复速率
makeG();
s = ev(`(() => {
  const p = G.player; for (const k in KEYS) delete KEYS[k];
  G.meteor.nextAt = 1e9; G.raiders = []; G.raid = Object.assign(defaultRaidState(), { nextDay: 999 }); G.beast = null;
  p.stamina = 100; p.staminaDelay = 0; p.guard = false; p.guardT = 0;
  KEYS.z = true;
  updateGame(0.1);
  const guardOn = p.guard, guardT = p.guardT, stump = p.stamina;
  KEYS.z = false; updateGame(0.1);
  const guardOff = p.guard;
  // 恢复延迟：刚出手后 0.4s 内不回复
  p.stamina = 40; p.staminaDelay = 0.4; p.moving = false; p.running = false; p.action = null; p.dodge = null;
  updateGame(0.1);
  const staDuringDelay = p.stamina, dAfter1 = p.staminaDelay;
  for (let i = 0; i < 10; i++) updateGame(0.1);
  const staAfter = p.stamina;
  return { guardOn, guardT, stump, guardOff, staDuringDelay, dAfter1, staAfter };
})()`);
log('update guard/stamina', s);
assert(s.guardOn && s.guardT > 0.09 && s.stump < 100 && !s.guardOff, '按住 Z 举盾并消耗精力，松开即卸防');
assert(Math.abs(s.dAfter1 - 0.3) < 1e-6 && s.staDuringDelay < 40.2 && s.staAfter > 43 && s.staAfter < 49, '精力恢复延迟生效：延迟内不回精力，延迟结束后按每秒约 7 点恢复（40 → ' + s.staAfter.toFixed(2) + '）');

// 4) 夜兽 / 陨石 / 金子新数值
s = ev(`(() => ({
  check: BEAST_CHECK_SEC, start: BEAST_START_CHANCE, cap: BEAST_FIRST_NIGHT_CAP, maxN: BEAST_FIRST_NIGHT_MAX, respite: BEAST_RESPITE_GM,
  campR: METEOR_CAMP_R,
}))()`);
assert(s.check === 18 && s.start === 0.10 && s.cap === 0 && s.maxN === 0 && s.respite === 180, '夜兽：18 秒判定、初始 10%、v0.43 第一夜零夜兽（概率上限 0、最多 0 次）、袭击后冷静 3 小时');
assert(s.campR === 4, '陨石落点改为只轻度避开营地 4 格');
makeG();
s = ev(`(() => {
  G.gm = 19 * 60;
  const b = ensureBeastState(); b.nightId = 2; b.nightAttacks = 0; b.prob = 1; b.calmUntil = 0;
  const firstHit = beastCheckRoll(b, 0, 0); // v0.43：第一夜概率 1 也不出兽
  b.nightId = 4; b.nightAttacks = 0; b.prob = 1; b.calmUntil = 0; G.gm = 43 * 60;
  const secondHit = beastCheckRoll(b, 0, 0); // 第二夜正常判定
  return { firstHit, k1: secondHit, calm: b.calmUntil, capProb: b.prob };
})()`);
assert(s.firstHit === null && s.k1 === "wolf" && s.calm === 43 * 60 + 180, "v0.43 第一夜绝不刷夜兽（概率拉满也不刷），第二夜正常命中后冷静 180 分钟");
makeG();
s = ev(`(() => {
  // 在岛中央放一座石木屋当营地标靶；旧版会强制避开 8 格，新版只避开 4 格，4~8 格之间应能抽到
  const N = G.size, tx = 80, ty = 80;
  const gi = G.grid[ty * N + tx]; if (gi >= 0) removeObj(G.objs[gi]);
  registerObj(makeShelterObj('stonehouse', 0, tx, ty));
  // v0.42：世界里本来还有 5 个补给箱 + 老秦营地，25% 分支会在 7 个目标里随机挑，
  // 落到这间石木屋 4 格内的期望只有 ~14 次，偶尔掉到 8 次就误报成回归。
  // 这里把其余营地目标排除，让断言验证「25% 分支确实生效且真砸到营地」，不再赌随机数。
  for (const o of G.objs) if (o.t === 'cache') o.looted = true;
  const npc = G.objs.find(o => o.t === 'npc_camp'); if (npc) removeObj(npc);
  let near8 = 0, near4 = 0, campHits = 0;
  for (let i = 0; i < 400; i++) { const t = findMeteorTarget(); if (t.camp) campHits++; const d = Math.hypot(t.x - tx, t.y - ty); if (d < 8) near8++; if (d < 4) near4++; }
  // 补给箱金子比例 + 保底：多开几局统计
  let gold = 0, total = 0, hasFallback = true;
  for (let k = 0; k < 12; k++) {
    G = newGame({ size: 160, seedInt: 1000 + k * 37, diffKey: 'survivor', char: 'survivor', gender: 'm', days: 30, daySec: 240, carry: [] });
    let g0 = 0, n0 = 0;
    for (const o of G.objs) if (o.t === 'cache') { n0++; if (o.loot && o.loot.gold) g0++; }
    gold += g0; total += n0; if (!g0) hasFallback = false;
  }
  const raiderSrc = ${JSON.stringify(readFileSync(join(ROOT, 'src/js/40-logic/raiders.js'), 'utf8'))};
  const raiderData = ${JSON.stringify(readFileSync(join(ROOT, 'src/js/10-data/raiders.js'), 'utf8'))};
  // v0.41：运行时已改为读取数据表 ch.p，断言同步检查数据表 0.35 与读取逻辑（不再要求硬编码字面量）
  return { near8, near4, campHits, gold, total, hasFallback, elite35: raiderData.includes("id: 'gold', n: 1, p: 0.35") && raiderSrc.includes('rnd() < ch.p') };
})()`);
log('meteor/gold', s);
assert(s.campHits >= 60 && s.near4 > 10 && s.near8 >= s.near4, 'v0.40 陨石 25% 直冲营地：400 次采样中 ' + s.campHits + ' 次走营地分支、' + s.near4 + ' 次落在营地 4 格内（8 格内 ' + s.near8 + ' 次），不再是零命中假宣传');
assert(s.gold >= 12 && s.gold < s.total * 0.45 && s.hasFallback, '补给箱含金约 1/4 且每局保底至少 1 箱（12 局共 ' + s.gold + '/' + s.total + '）');
assert(s.elite35, '精英野人掉金概率改为 35%');

// 5) 人性试炼：无熟食硬扛代价、约一天一次
makeG();
s = ev(`(() => {
  G.flags = {}; G.wild = 50; G.gm = 3 * 1440; G.trialNext = G.gm; G._trialOpen = false; G.paused = false;
  G.inv = {}; G.player.san = 60; G.player.hp = 100;
  wildTrialTick(1);
  const open = G._trialOpen === true;
  const nextGap = G.trialNext - G.gm;
  resolveWildTrial('resist');
  const noFood = { wild: G.wild, san: G.player.san, hp: G.player.hp };
  // 有熟食
  G.wild = 50; G.player.san = 60; G.player.hp = 100; G.inv = { fish_c: 1 }; G.gm += 100; G.trialNext = G.gm; G._trialOpen = false;
  wildTrialTick(1); resolveWildTrial('resist');
  const withFood = { wild: G.wild, san: G.player.san, fish: G.inv.fish_c || 0 };
  // 边界 90 不触发、35 触发
  G.wild = 90; G.gm += 10000; G.trialNext = G.gm; G._trialOpen = false; wildTrialTick(1); const at90 = G._trialOpen;
  if (G._trialOpen) { G._trialOpen = false; G.paused = false; }
  G.wild = 35; G.gm += 10000; G.trialNext = G.gm; G._trialOpen = false; wildTrialTick(1); const at35 = G._trialOpen;
  if (G._trialOpen) { G._trialOpen = false; G.paused = false; }
  return { open, nextGap, noFood, withFood, at90, at35 };
})()`);
log('trial v039', s);
assert(s.open && s.nextGap >= 1440 && s.nextGap <= 1920, '人性试炼周期拉长到 1~1.33 天（' + Math.round(s.nextGap) + ' 分钟）');
assert(Math.abs(s.noFood.wild - 48) < 1e-6 && s.noFood.san === 46 && s.noFood.hp === 96, '无熟食硬扛：野性 -2 但精神 -14、生命 -4（不再是免费解）');
assert(Math.abs(s.withFood.wild - 40) < 1e-6 && s.withFood.san === 65 && s.withFood.fish === 0, '有熟食克制：野性 -10、精神 +5、消耗 1 份熟食');
assert(!s.at90 && s.at35, '试炼边界条件与文案一致：35 触发，90 不触发');

// 6) 老秦：交谈不再白送野性、打听每 3 天、交换要 3 石、两段托付任务线
makeG();
s = ev(`(() => {
  const npc = G.objs.find(o => o.t === 'npc_camp');
  const p = G.player;
  p.san = 40; G.wild = 20; G.inv = {}; G.gm = 2 * 1440 + 600;
  openNpc(npc);
  const met = { san: p.san, wild: G.wild };
  $('npcTalk').onclick();
  const talk = { san: p.san, wild: G.wild };
  // 交换：2 石不够、3 石才行
  G.inv = { stone: 2 }; npc.tradeDay = -1; renderNpc(); $('npcTrade').onclick();
  const trade2 = { bandage: G.inv.bandage || 0, stone: G.inv.stone };
  G.inv = { stone: 3 }; npc.tradeDay = -1; renderNpc(); $('npcTrade').onclick();
  const trade3 = { bandage: G.inv.bandage || 0, stone: G.inv.stone || 0 };
  // 打听每 3 天
  G.flags.cacheHint = null; npc.askAt = -9999; renderNpc(); $('npcAsk').onclick();
  const hint1 = !!(G.flags.cacheHint && G.flags.cacheHint.x >= 0);
  G.flags.cacheHint = null; renderNpc(); $('npcAsk').onclick();
  const hint2 = !!G.flags.cacheHint;
  G.gm += 4321; renderNpc(); $('npcAsk').onclick();
  const hint3 = !!(G.flags.cacheHint && G.flags.cacheHint.x >= 0);
  // 托付 1：修灶棚
  G.inv = { wood: 3, stone: 3 }; npc.quest = 0; p.san = 40; renderNpc(); $('npcQuest').onclick();
  const q1 = { quest: npc.quest, flint: G.inv.flint || 0, rope: G.inv.rope || 0, san: p.san, wood: G.inv.wood || 0 };
  // 托付 2：带熟食
  G.inv.fish_c = 1; p.san = 40; G.wild = 20; p.hp = 100; renderNpc(); $('npcQuest').onclick();
  const q2 = { quest: npc.quest, iron: G.inv.iron || 0, san: p.san, wild: G.wild };
  return { met, talk, trade2, trade3, hint1, hint2, hint3, q1, q2 };
})()`);
log('npc v039', s);
assert(s.met.san === 45 && Math.abs(s.met.wild - 19) < 1e-6, '初见老秦：精神 +5、野性 -1（不再 -3）');
assert(s.talk.san === 49 && Math.abs(s.talk.wild - 19) < 1e-6, '听老秦唠嗑只回精神 +4，不再白送野性回落');
assert(s.trade2.bandage === 0 && s.trade2.stone === 2 && s.trade3.bandage === 1 && s.trade3.stone === 0, '老秦交换补给需要 3 块石头（2 块不再够）');
assert(s.hint1 && !s.hint2 && s.hint3, '向老秦打听补给箱每 3 天一次');
assert(s.q1.quest === 1 && s.q1.flint === 2 && s.q1.rope === 1 && s.q1.san === 46 && s.q1.wood === 0, '老秦托付①修灶棚：交 3 木 3 石 → 回赠燧石×2、绳索×1、精神 +6');
assert(s.q2.quest === 2 && s.q2.iron === 1 && s.q2.san === 50 && Math.abs(s.q2.wild - 17) < 1e-6, '老秦托付②带熟食：回赠铁片×1、精神 +10、野性 -3');

// 7) 雨水收集器：只有雨天蓄水、上限 4 杯、每杯野性 -0.15
makeG();
s = ev(`(() => {
  const p = G.player, N = G.size;
  G.gm = 10 * 60; G.meteor.nextAt = 1e9; G.raiders = []; G.raid = Object.assign(defaultRaidState(), { nextDay: 999 }); G.beast = null;
  G.inv = { bamboo: 3, vine: 1, leaf: 2 };
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
    const tx = Math.floor(p.x) + dx, ty = Math.floor(p.y) + dy;
    if (tx < 1 || ty < 1 || tx >= N - 1 || ty >= N - 1) continue;
    const gi = G.grid[ty * N + tx]; if (gi >= 0) removeObj(G.objs[gi]);
  }
  const r = RECIPES.find(x => x.out === '__raincatcher');
  const clean = () => { G.inv = { bamboo: 3, vine: 1, leaf: 2 }; const old = G.objs.filter(o => o.t === 'raincatcher'); for (const o of old) removeObj(o); };
  // 晴天：20 秒后仍为 0
  G.weather = { type: 'clear', day: 1 };
  craft(r);
  let rc = G.objs.find(o => o.t === 'raincatcher');
  for (let i = 0; i < 20; i++) updateGame(1);
  const sunny = +rc.water.toFixed(3);
  // 雨天：蓄水并封顶 4
  G.weather = { type: 'rain', day: 1 };
  for (let i = 0; i < 40; i++) updateGame(1);
  const rainy = +rc.water.toFixed(3);
  // 收水：野性 -0.15/杯
  G.wild = 20; G.inv = {}; rc.water = 2.0;
  finishAction({ o: rc });
  const got = { cups: invCount('cup_w'), wild: +G.wild.toFixed(2), waterLeft: +rc.water.toFixed(2) };
  return { placed: !!rc, sunny, rainy, got };
})()`);
log('raincatcher v039', s);
assert(s.placed && s.sunny === 0, '雨水收集器晴天完全不蓄水（20 秒仍为 0 杯）');
assert(s.rainy >= 3.99 && s.rainy <= 4.0001, '雨天蓄水上限改为 4 杯（' + s.rainy + '）');
assert(s.got.cups === 2 && Math.abs(s.got.wild - 19.7) < 1e-6 && s.got.waterLeft === 0, '收 2 杯干净水每杯只让野性 -0.15（20 → ' + s.got.wild + '）');

// 8) 金护符 -10%
makeG();
s = ev(`(() => {
  G.wild = 20; G.inv = { gold_charm: 1 };
  addWild(10, 'test', { silent: true });
  return { wild: G.wild };
})()`);
assert(Math.abs(s.wild - 29) < 1e-6, '金护符只让野性增长 -10%（+10 → +9）');

// 9) UI：制作搜索/收藏/分层渲染、丢最重二次确认与装备保护、HUD 精力、按钮收拢
s = ev(`(() => {
  const hasMain4 = ['hbCraft','hbBag','hbAttr','hbMore'].every(id => ${JSON.stringify(htmlSrc)}.includes('id="' + id + '"'));
  const hasMore = ${JSON.stringify(htmlSrc)}.includes('id="hudMoreMenu"') && ${JSON.stringify(htmlSrc)}.includes('id="hbHelp"') && ${JSON.stringify(htmlSrc)}.includes('id="hbQuit"');
  const hasCraftSearch = ${JSON.stringify(htmlSrc)}.includes('id="craftSearch"') && ${JSON.stringify(htmlSrc)}.includes('id="craftFavOnly"');
  return { hasMain4, hasMore, hasCraftSearch };
})()`);
assert(s.hasMain4 && s.hasMore && s.hasCraftSearch, '右下角收拢为 4 主按钮 + 更多菜单（旧按钮 id 保留），制作面板加搜索与收藏筛选');
makeG();
s = ev(`(() => {
  G.inv = { grass: 5, wood: 4, bamboo: 1, leaf: 2, stone: 3, gold: 3, iron: 2, rope: 1 };
  CRAFT_FILTER = 'all'; CRAFT_ONLY_OK = false; CRAFT_FAV_ONLY = false; CRAFT_SEARCH = ''; CRAFT_FAVS = [];
  $('craftList').children = [];
  renderCraft();
  const groups = $('craftList').children.filter(c => c.className === 'craftGroup').map(c => c.textContent);
  const recipesAll = $('craftList').children.filter(c => String(c.className).includes('recipe')).length;
  // 搜索：金斧
  CRAFT_SEARCH = '金斧'; $('craftList').children = []; renderCraft();
  const searchN = $('craftList').children.filter(c => String(c.className).includes('recipe')).length;
  const searchTxt = $('craftCount').textContent;
  // 收藏：只显示收藏
  CRAFT_SEARCH = '';
  const goldAxe = RECIPES.find(r => r.out === 'gold_axe');
  toggleRecipeFav(goldAxe);
  CRAFT_FAV_ONLY = true; $('craftList').children = []; renderCraft();
  const favN = $('craftList').children.filter(c => String(c.className).includes('recipe')).length;
  const stored = localStorage.getItem('adrift_craft_favs') || '';
  CRAFT_FAV_ONLY = false; toggleRecipeFav(goldAxe);
  return { groups, recipesAll, searchN, searchTxt, favN, stored };
})()`);
log('craft ui', s);
assert(s.groups.length === 4 && /起步与石器/.test(s.groups[0]) && /陨金与远航/.test(s.groups[3]) && s.recipesAll >= 20, '制作面板默认按 4 层科技树渲染并带分组标题（' + s.groups.join(' / ') + '）');
assert(s.searchN === 1 && /搜索「金斧」/.test(s.searchTxt), '制作配方搜索按名称过滤（金斧命中 1 条）并显示搜索状态');
assert(s.favN === 1 && /gold_axe/.test(s.stored), '配方收藏可置顶过滤并写入 localStorage');
s = ev(`(() => {
  // 丢最重：装备中的金镐即使更重也不被选中；需要二次确认
  G.inv = { gold_pick: 1, wood: 1 }; G.weapon = 'gold_pick'; G.over = false;
  DROP_HEAVY_PENDING = null; if (typeof resetDropHeavyBtn === 'function') resetDropHeavyBtn();
  const wG = itemWt('gold_pick'), wW = itemWt('wood') * 1;
  dropHeaviestStack();
  const first = { goldPick: G.inv.gold_pick || 0, wood: G.inv.wood || 0, pending: DROP_HEAVY_PENDING, label: $('bagDropHeavy').textContent };
  dropHeaviestStack();
  const second = { goldPick: G.inv.gold_pick || 0, wood: G.inv.wood || 0 };
  // 只有装备武器时不自动丢
  G.inv = { gold_pick: 1 }; G.weapon = 'gold_pick'; resetDropHeavyBtn(); dropHeaviestStack();
  const onlyEq = { goldPick: G.inv.gold_pick || 0 };
  // HUD 精力
  buildStatsDom();
  G.player.stamina = 37; updateHUD(true);
  const hud = { staBarW: $('st_sta').style.width, staVal: $('sv_sta').textContent, minorTxt: $('statMinorLine').textContent, low: $('st_sta').classList.contains('low') };
  return { wG, wW, first, second, onlyEq, hud };
})()`);
log('bag/hud', s);
assert(s.first.goldPick === 1 && s.first.wood === 1 && s.first.pending === 'wood' && /确认丢/.test(s.first.label), '丢最重跳过装备中的金镐并进入待确认态（第一次不丢东西）');
assert(s.second.goldPick === 1 && s.second.wood === 0, '丢最重二次确认后只丢非装备的最重组，金镐保留');
assert(s.onlyEq.goldPick === 1, '背包只剩装备中的武器时「丢最重」拒绝自动丢弃');
assert(String(s.hud.staVal) === '37' && /%$/.test(s.hud.staBarW) && !/精力/.test(s.hud.minorTxt), 'HUD 精力条常显并更新数值，次要摘要行不再重复精力');

// 10) 庇护所防潮差异：同样暴雨中石木屋 < 竹屋 < 空地潮湿增长
makeG();
s = ev(`(() => {
  const p = G.player;
  const N = G.size; p.wet = 0; G.weather = { type: 'storm', day: 1 };
  for (const k in KEYS) delete KEYS[k];
  G.meteor.nextAt = 1e9; G.raiders = []; G.raid = Object.assign(defaultRaidState(), { nextDay: 999 }); G.beast = null;
  G.objs = G.objs.filter(o => !SHELTERS[o.t]);
  rebuildWorldIndex(G);
  // 找一片可行走空地保证不在石木屋里
  p.x = 80.5; p.y = 80.5;
  outer: for (let y = 60; y < 100; y++) for (let x = 60; x < 100; x++) { const t = G.map[y * N + x]; if (TERRAIN[t] && TERRAIN[t].walk && G.grid[y * N + x] < 0) { p.x = x + 0.5; p.y = y + 0.5; break outer; } }
  p.wet = 50; updateGame(0.1); const wetOpen = p.wet;
  // 在玩家旁放石木屋
  const px = Math.floor(p.x), py = Math.floor(p.y);
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const tx = px + dx, ty = py + dy; if (tx < 1 || ty < 1 || tx >= N - 1 || ty >= N - 1) continue; const gi = G.grid[ty * N + tx]; if (gi >= 0) removeObj(G.objs[gi]); }
  registerObj(makeShelterObj('stonehouse', 0, px + 1, py));
  p.wet = 50; updateGame(0.1); const wetStone = p.wet;
  for (const o of G.objs.filter(o => SHELTERS[o.t])) removeObj(o);
  registerObj(makeShelterObj('bamhouse', 0, px + 1, py));
  p.wet = 50; updateGame(0.1); const wetBam = p.wet;
  for (const o of G.objs.filter(o => SHELTERS[o.t])) removeObj(o);
  registerObj(makeShelterObj('shelter', 0, px + 1, py));
  p.wet = 50; updateGame(0.1); const wetHut = p.wet;
  return { wetOpen, wetBam, wetStone, wetHut };
})()`);
log('shelter wet', s);
assert(s.wetOpen > s.wetHut && s.wetHut > s.wetBam && s.wetBam > s.wetStone, '暴雨中带一身湿气进屋：石木屋干得最快、竹屋次之、窝棚只挡雨不防潮、空地继续淋湿（' + s.wetOpen.toFixed(3) + ' / ' + s.wetHut.toFixed(3) + ' / ' + s.wetBam.toFixed(3) + ' / ' + s.wetStone.toFixed(3) + '）');

// 11) 结局：分阶段演出 class / tone / 音乐和弦调用
makeG();
sfxLog.length = 0;
s = ev(`(() => {
  var __endOpts = null; SFX_DEFS.ending = (t, o) => { __endOpts = o; };
  SND.sfxOn = true; SND.unlocked = true; if (!SND.ctx) SND.ctx = { currentTime: 0, state: 'running', resume() {} };
  G.flags = { firstFire: 1, firstCook: 1, firstShelter: 1, raidWins: 2, dodges: 4, parries: 3, npcMet: 1 };
  G.wild = 20; G.gm = 8 * 1440;
  showEnding({ key: 'rafted', day: 8, daysDone: 8, mult: 1.5, base: 12, bonus: 20, firstPts: 0, pts: 32, newly: [] });
  const scr = $('scr-end');
  const panel = document.querySelector('#scr-end .panel');
  return { seqClass: scr.classList.contains('endSeqOn'), toneAttr: scr.dataset.tone, toneWin: panel.classList.contains('tone-win'), hl: $('endHighlights').innerHTML, endTone: __endOpts && __endOpts.tone, srcMagic: /chords\\[tone\\]/.test(String(SFX_DEFS.ending)) };
})()`);
log('ending seq', s);
assert(s.seqClass && s.toneAttr === 'win' && s.toneWin && /完美招架/.test(s.hl), '结局启用分阶段演出 class（data-tone=win），高光徽章包含完美招架');
assert(s.endTone === 'win' && /chords\[tone\]/.test(readFileSync(join(ROOT, 'src/js/60-audio/audio.js'), 'utf8')), '结局按基调调用 ending 和弦音效（tone=win）');
const cssOverlays = readFileSync(join(ROOT, 'src/styles/overlays.css'), 'utf8');
assert(/endSeqOn #endTitle/.test(cssOverlays) && /@keyframes endStamp/.test(cssOverlays) && /@keyframes endRain/.test(cssOverlays) && /@keyframes endEmbers/.test(cssOverlays), '结局面板具备分阶段入场、评级盖章与雨幕/余烬/光束动画 CSS');

// 12) 存档兼容：格挡 / 反击 / 延迟 / 老秦任务字段
makeG();
s = ev(`(() => {
  const npc = G.objs.find(o => o.t === 'npc_camp');
  npc.quest = 1; npc.askAt = 500; G.player.guard = true; G.player.counterT = 0.5; G.player.staminaDelay = 0.7;
  saveGame();
  const raw = JSON.parse(localStorage.getItem(SAVE_KEY));
  delete raw.player.guard; delete raw.player.guardT; delete raw.player.counterT; delete raw.player.staminaDelay;
  for (const a of raw.objs) if (Array.isArray(a) && a[0] === 'npc_camp' && a[3]) { delete a[3].quest; delete a[3].askAt; }
  localStorage.setItem(SAVE_KEY, JSON.stringify(raw));
  const loaded = loadGame();
  const ln = loaded.objs.find(o => o.t === 'npc_camp');
  return { guard: loaded.player.guard, guardT: loaded.player.guardT, counter: loaded.player.counterT, delay: loaded.player.staminaDelay, quest: ln.quest, askAt: ln.askAt };
})()`);
log('save compat', s);
assert(s.guard === false && s.guardT === 0 && s.counter === 0 && s.delay === 0 && s.quest === 0 && s.askAt === -9999, '旧存档读入后自动补全格挡 / 反击 / 精力延迟 / 老秦任务字段');

// 13) 开局 tips 文案与窄屏提示条上限（本轮实机冒烟发现）
const gsSrc = readFileSync(join(ROOT, 'src/js/50-ui/game-start.js'), 'utf8');
const stSrc = readFileSync(join(ROOT, 'src/js/40-logic/state.js'), 'utf8');
assert(!/空间操作手册/.test(gsSrc) && !/35~90/.test(gsSrc) && /35~89/.test(gsSrc), '开局 tips 修正错别字「操作与生存手册」与试炼区间 35~89');
assert(/7000\)/.test(gsSrc) && /const tips = \[/.test(gsSrc) && gsSrc.split('\n').find(l => l.includes('const tips') || l.trim().startsWith("'")).length < 2000, '开局 tips 精简为 8 条、每 7 秒一条，不再 0.9 秒一条糊满屏');
assert(/wNow < 760/.test(stSrc), '窄屏（宽 <760）同时最多保留 2 条提示，避免遮住角色');

// 14) v0.40 返工：举盾真实缓慢横移、陨石接入招架/格挡、25% 直冲营地、陨石排期、561~613px 断点、文案口径
makeG();
s = ev(`(() => {
  const p = G.player; for (const k in KEYS) delete KEYS[k];
  G.meteor.nextAt = 1e9; G.raiders = []; G.raid = Object.assign(defaultRaidState(), { nextDay: 999 }); G.beast = null;
  // 找一个周围 3 格没有阻挡的落脚点（找不到就多试几个方向）
  const testDir = (dx, dy) => {
    p.x = 80.5; p.y = 40.5; p.vx = 0; p.vy = 0; p.anim = 0; p.ampS = 0; p.stamina = 100; p.staminaDelay = 0; p.guard = false; p.guardT = 0; p.action = null; p.dodge = null; p.dodgeCd = 0;
    KEYS.z = true; if (dx > 0) KEYS.d = true; else if (dx < 0) KEYS.a = true; else if (dy > 0) KEYS.s = true; else KEYS.w = true;
    const x0 = p.x, y0 = p.y;
    for (let i = 0; i < 30; i++) updateGame(0.05);
    const dist = Math.hypot(p.x - x0, p.y - y0), guarded = !!p.guard;
    for (const k in KEYS) delete KEYS[k]; updateGame(0.05);
    return { dist, guarded };
  };
  // 清空 (80,40) 一带的遮挡物，保证横移能测到位
  const N = G.size;
  for (let y = 36; y <= 44; y++) for (let x = 74; x <= 90; x++) { const gi = G.grid[y * N + x]; if (gi >= 0) removeObj(G.objs[gi]); }
  const r = testDir(1, 0);
  return r;
})()`);
log('v040 guard strafe', s);
assert(s.guarded && s.dist > 0.3, 'v0.40：按住 Z 格挡时仍可缓慢横移（1.5 秒位移 ' + s.dist.toFixed(2) + ' 格），不再原地站桩');

// 陨石气浪：完美招架 0 伤 / 普通格挡约 35% / 翻滚 0 伤
makeG();
s = ev(`(() => {
  const p = G.player; for (const k in KEYS) delete KEYS[k];
  G.meteor.nextAt = 1e9; G.raiders = []; G.raid = Object.assign(defaultRaidState(), { nextDay: 999 }); G.beast = null; G.over = false; G.flags = {};
  // 清掉玩家附近的掩体，避免巨榕/石窟减伤干扰
  for (const o of G.objs.slice()) { if (o && o.id >= 0 && (o.t === 'cave' || o.t === 'greatbanyan')) removeObj(o); }
  const hit = (guard, guardT, dodge) => {
    p.hp = 100; p.guard = guard; p.guardT = guardT; p.stamina = 100; p.counterT = 0; p.dodge = dodge ? { t: 0.05, dur: 0.30, vx: 0, vy: 0 } : null; p.action = null; p.eat = 0;
    meteorImpact({ x: p.x, y: p.y });
    return { hp: p.hp, parries: G.flags.parries || 0, counterT: p.counterT, guard: p.guard };
  };
  const parry = hit(true, 0.05, false);
  const block = hit(true, 1.0, false);
  const dodge = hit(false, 0, true);
  const open = hit(false, 0, false);
  return { parry, block, dodge, open };
})()`);
log('v040 meteor guard', s);
assert(s.parry.hp === 100 && s.parry.parries === 1 && s.parry.counterT > 0.5, '陨石气浪接入完美招架：0 伤害、回精力并开反击窗口、计入 parries（HP ' + s.parry.hp + '）');
assert(s.block.hp < 100 && s.block.hp > s.open.hp && Math.abs((100 - s.block.hp) - (100 - s.open.hp) * 0.35) <= 1.5, '陨石气浪普通格挡只吃约 35% 伤害（格挡 -' + (100 - s.block.hp) + ' / 裸吃 -' + (100 - s.open.hp) + '）');
assert(s.dodge.hp === 100, '陨石气浪翻滚仍为 0 伤害');

// 25% 直冲营地：固定 rnd 命中营地分支 → 落点距目标 ≤2 格；自然采样 ~25% 落在营地 4 格内
makeG();
s = ev(`(() => {
  const N = G.size, tx = 80, ty = 80;
  for (const o of G.objs.slice()) { if (o && o.id >= 0 && (SHELTERS[o.t] || METEOR_STRUCTURES[o.t] || o.t === 'npc_camp' || o.t === 'raft')) removeObj(o); }
  if (G.grid[ty * N + tx] >= 0) removeObj(G.objs[G.grid[ty * N + tx]]);
  registerObj(makeShelterObj('stonehouse', 0, tx, ty));
  const oldRnd = rnd; rnd = () => 0.01;
  const direct = findMeteorTarget();
  rnd = oldRnd;
  const dDirect = Math.hypot(direct.x - tx, direct.y - ty);
  let hits = 0, campTag = 0;
  for (let i = 0; i < 400; i++) { const t = findMeteorTarget(); if (t.camp) campTag++; if (Math.hypot(t.x - tx, t.y - ty) <= 4) hits++; }
  return { dDirect, camp: !!direct.camp, hits, campTag, minGap: METEOR_MIN_GAP, maxGap: METEOR_MAX_GAP, chance: METEOR_CAMP_HIT_CHANCE };
})()`);
log('v040 meteor camp', s);
assert(s.minGap === 2160 && s.maxGap === 5760 && s.chance === 0.25, 'v0.40 陨石排期改为 1.5~4 个游戏日一颗（2160~5760 游戏分钟），25% 概率直冲营地');
assert(s.camp && s.dDirect <= 2.01, '强制营地分支时陨石落在目标 2 格内（距离 ' + s.dDirect.toFixed(2) + ' 格）');
assert(s.hits > 50 && s.campTag > 50, '400 次自然采样中 ' + s.hits + ' 次落在营地 4 格内（camp 标记 ' + s.campTag + ' 次），营地真会被砸');

// 561~613px 快捷栏溢出区间：断点提到 620px
const hudSrc = readFileSync(join(ROOT, 'src/styles/hud.css'), 'utf8');
const sceneSrc = readFileSync(join(ROOT, 'src/js/30-render/scene.js'), 'utf8');
const br = hudSrc.match(/@media\s*\(max-width:\s*620px\)\s*\{([\s\S]*?)\n\}/);
assert(!!br && /\.slot\{width:40px/.test(br[1]) && !/@media\s*\(max-width:\s*560px\)/.test(hudSrc), '快捷栏压缩断点由 560px 提到 620px：10×56+9×6=614px，561~613px 不再裁切');
assert(/W < 640/.test(sceneSrc), '小地图让位条件同步扩到 W<640，621~639px 也不压时钟');

// 游戏内手册口径：陨石招架 / 25% 直冲营地 / 1.5~4 天 / 野性 25 起增伤
s = ev(`(() => ({ help: HELP_HTML }))()`);
assert(/完美招架气浪/.test(s.help) && /25%/.test(s.help) && /1\.5~4 个游戏日/.test(s.help) && /一颗共 6 石 \+ 3 金/.test(s.help), '游戏内手册同步：陨石 1.5~4 天一颗、25% 直冲营地、可 Z 完美招架气浪、单颗产出 6 石 3 金');
assert(/野性 ≥25 起就增加近战伤害/.test(s.help) && !/≥50 起增加近战伤害/.test(s.help), '游戏内手册修正「野性 ≥50 起增伤」为 ≥25 起');

// 文档口径一致（v0.40 后 CHANGELOG / 百科均写明新机制）
const chSrc = readFileSync(join(ROOT, 'CHANGELOG.md'), 'utf8');
const wkSrc = readFileSync(join(ROOT, '荒岛求生·游戏百科.md'), 'utf8');
assert(/^## v0\.40/m.test(chSrc) && /1\.5~4 个游戏日/.test(chSrc) && /25%/.test(chSrc) && /完美招架气浪/.test(chSrc), 'CHANGELOG 顶部有 v0.40：陨石 1.5~4 天 / 25% 直冲营地 / Z 招架气浪');
assert(/v0\.40/.test(wkSrc) && /1\.5~4 个游戏日/.test(wkSrc) && /完美招架气浪/.test(wkSrc) && /≤620px/.test(wkSrc), '百科已同步 v0.40 口径（陨石节奏、招架气浪、620px 断点）');

log('ALL PASS');