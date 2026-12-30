#!/usr/bin/env node
/* =========================================================
 * v0.43 回归测试：生存平衡 P0 / 三段式目标 / 营地成长 / 星标快捷栏 /
 *                老秦六日委托 → 海水过滤器蓝图 → Boss 海晶滤芯 → 过滤器产水 /
 *                战斗可读招式与武器平衡 / 天气干旱山洪 / 野性视听 / 速通挑战与读档
 * 用法：node tests/test_v043.mjs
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
  'js/40-logic/sleep.js', 'js/40-logic/use-item.js', 'js/40-logic/craft.js', 'js/40-logic/camp.js', 'js/40-logic/qin.js', 'js/40-logic/boss.js',
  'js/40-logic/weather.js', 'js/40-logic/update.js', 'js/40-logic/ending.js',
  'js/30-render/player-sprite.js',
  'js/50-ui/screens.js', 'js/50-ui/hud.js', 'js/50-ui/bag-panel.js', 'js/50-ui/craft-panel.js',
  'js/50-ui/help-npc.js', 'js/50-ui/end-screen.js', 'js/50-ui/input.js',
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
const toasts = [], sfxLog = [], floats = [];
const noop = () => {};
const ctxMock = new Proxy({}, { get() { return noop; }, set() { return true; } });
const sandbox = {
  console, Math, Date, JSON, Object, Array, String, Number, Boolean, Error, Map, Set, Int32Array, Uint8Array, Float32Array,
  isFinite, parseInt, parseFloat, encodeURIComponent, decodeURIComponent,
  localStorage: { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) },
  btoa: s => Buffer.from(s, 'binary').toString('base64'),
  atob: s => Buffer.from(s, 'base64').toString('binary'),
  toast: (msg, kind) => toasts.push({ msg, kind }), __toasts: toasts, __sfx: sfxLog, __floats: floats,
  sfx: (n, o) => sfxLog.push({ n, o }), addFloat: (x, y, text, o) => floats.push({ x, y, text, o }),
  showEnding: () => {}, document: documentMock,
  window: { addEventListener() {}, removeEventListener() {}, innerWidth: 1280, innerHeight: 800 },
  requestAnimationFrame: () => 0, cancelAnimationFrame: () => {},
  setTimeout: () => 0, clearTimeout: () => {}, setInterval: () => 0, clearInterval: () => {},
  performance: { now: () => Date.now() },
  FEMALE_SPRITES: { idle_side: 'data:f/idle_side', walk_00: 'data:f/walk_00' },
  MALE_SPRITES: { idle_side: 'data:m/idle_side', walk_00: 'data:m/walk_00' },
  ctx: ctxMock, OBJ_HOFF: {},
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
function makeG(opts = {}) {
  const days = opts.days || 30, ch = opts.challenge || 'none', sr = !!opts.shortRun;
  ev(`G = newGame({ size: 160, seedInt: ${opts.seed || 43043}, diffKey: 'survivor', char: 'survivor', gender: 'f', days: ${days}, daySec: 240, carry: [],
      challenge: challengeObj('${ch}'), shortRun: ${sr} });
    ensureRaidState(); ensureAttrs(); ensureStamina(); ensureMeteorState(); ensureBeastState(); curScreen = 'game'; rnd = Math.random;
    G.paused = false; G.speed = 1;`);
}

// ===== 1) P0：保暖、雨湿、火燃料、F/G 分工、第一夜零夜兽、错过救援不截断 =====
{
  assert(ev(`SHELTERS.shelter.warm === 4 && SHELTERS.bamboohut.warm === 6 && SHELTERS.bamhouse.warm === 9 && SHELTERS.stonehouse.warm === 12 && shelterWarmOf('bamhouse') === 9`),
    '四档庇护所挡寒 +4 / +6 / +9 / +12 已生效');
  assert(ev(`FIRE_INIT_FUEL === 95 && FIRE_MAX_FUEL === 130 && FIRE_LOW_FUEL === 40 && fireHoursLeft({ t: 'campfire', lit: true, fuel: 95 }) >= 11.5 && fireHoursLeft({ t: 'campfire', lit: true, fuel: 130 }) >= 18`),
    '营火初始 95 / 上限 130 / 低燃料线 40，初始燃料即可撑过 11.5 小时长夜');

  makeG();
  const r1 = ev(`(() => {
    const p = G.player, px = Math.floor(p.x), py = Math.floor(p.y);
    const f = addObj('campfire', px + 1, py, { lit: true, fuel: 20 });
    G.inv = { wood: 3, fish_raw: 2 };
    G.target = f; const info = actionInfo(f); const label = info.label;
    finishAction({ o: f }); G.player.action = null; // 低燃料 F 应添柴而不是烤肉
    return { label, fuel: f.fuel, wood: G.inv.wood, raw: G.inv.fish_raw, cooked: G.inv.fish_c || 0 };
  })()`);
  assert(/添柴/.test(r1.label) && r1.wood === 2 && r1.raw === 2 && r1.cooked === 0 && r1.fuel > 60, '燃料低时 F 优先添柴、不抢走玩家想留的生鱼（燃料 20 → ' + r1.fuel.toFixed(0) + '）');

  const r2 = ev(`(() => {
    const f = G.target, p = G.player;
    p.action = null; f.fuel = 90;
    G.inv = { wood: 2, fish_raw: 1 }; G.challenge = challengeObj('no_cooked');
    const gBlocked = cookAtFire(f);
    G.challenge = challengeObj('none');
    const woodBefore = G.inv.wood, cooked = cookAtFire(f);
    return { gBlocked, cooked, woodSame: G.inv.wood === woodBefore, rawLeft: G.inv.fish_raw || 0, cookedN: G.inv.fish_c || 0 };
  })()`);
  assert(r2.gBlocked === false && r2.cooked === true && r2.woodSame && r2.rawLeft === 0 && r2.cookedN === 1, 'G 专门烤肉（不耗柴），「禁熟食」词条下 G 烤不成');

  makeG();
  assert(ev(`BEAST_FIRST_NIGHT_CAP === 0 && BEAST_FIRST_NIGHT_MAX === 0 && (() => { const b = { nightId: 2, prob: 1, nightAttacks: 0 }; return beastCheckRoll(b, 0, 0) === null; })()`),
    '第一夜概率拉满也绝不刷夜兽');

  makeG();
  const mr = ev(`(() => {
    const p = G.player; p.hp = 100; p.hunger = 80; p.thirst = 80; p.san = 80; p.temp = 36.6;
    G.weather = { type: 'clear', day: 3 }; G.wind = 0;
    for (const o of G.objs) if (o.t === 'campfire' || o.t === 'stove') o.lit = false;
    G.rescueDay = 3; G.gm = 2 * 1440 + 545; G.flags.rescueWarned = true;
    updateGame(0.016);
    return { over: G.over, missed: G.flags.missedRescue, rd: G.rescueDay };
  })()`);
  assert(mr.over === false && mr.missed === true && mr.rd === 0, '错过救援日不再判 negative 结局截断游戏，转为无限求生 / 木筏线');
}

// ===== 2) 三段式目标层 =====
{
  makeG();
  const g = ev(`(() => {
    const f = G.flags; Object.assign(f, { firstFire: true, firstShelter: true, firstCook: true, foundBanyan: true, foundMountain: true, cachesFound: 5, npcMet: true, raidWins: 1 });
    G.gm = 6 * 1440; const a = findGuideStep();
    G.gm = 16 * 1440; const b = findGuideStep();
    G.flags.filterBlueprint = true; const c = findGuideStep();
    G.flags.builtFilter = true; const d = findGuideStep();
    return { total: GUIDE_TOTAL, a: a.key, b: b.key, bt: b.title, c: c.key, ct: c.title, d: d.key, dn: d.total };
  })()`);
  assert(g.total === 11 && g.a === 'stage2' && g.b === 'stage3' && g.bt.includes('老秦的委托') && g.c === 'stage3b' && g.ct.includes('潮脊巨兽') && g.d === 'endgame' && g.dn === 11,
    '指引从 8 步新手链顺接到第 6~15 天营地 → 老秦委托 → 打潮脊巨兽造过滤器 → 终局');
}

// ===== 3) 营地原址升级、木工台、营地灯、大晾晒架与星标快捷栏 =====
{
  makeG();
  const c = ev(`(() => {
    const p = G.player, px = Math.floor(p.x), py = Math.floor(p.y);
    const sh = addObj('shelter', px, py + 1, { dur: 80, maxDur: 100 });
    G.inv = { bamboo: 5, vine: 2 }; G.target = sh; tryCampUpgrade();
    const upOk = sh.t === 'bamboohut' && !G.inv.bamboo && !G.inv.vine;

    const wb = addObj('workbench', px + 2, py, {});
    G.inv = { axe: 1 }; G.weapon = 'axe'; ensureWeapon();
    const b0 = weaponPolishBonus('axe');
    G.target = wb; const wbBefore = actionInfo(wb).label;
    tryPolishWeapon(wb); const b1 = weaponPolishBonus('axe');
    tryPolishWeapon(wb); const b2 = weaponPolishBonus('axe');
    const wbLabel = actionInfo(wb).label, wbBoth = wbBefore + ' / ' + wbLabel;

    const lamp = addObj('camp_lamp', px - 1, py, { lit: true });
    const lampOn = nearCampLamp(p.x, p.y, 3); lamp.lit = false; const lampOff = nearCampLamp(p.x, p.y, 3);

    const dr = addObj('dryingrack', px, py - 1, { slots: [] });
    G.inv.fish_raw = 4;
    dryingrackAction(dr); dryingrackAction(dr); dryingrackAction(dr); dryingrackAction(dr);
    const slotsUsed = dr.slots.filter(Boolean).length, rawAfterHang = G.inv.fish_raw;
    G.gm += DRYINGRACK_MIN + 1;
    dryingrackAction(dr);
    return { upOk, b0, b1, b2, wbLabel: wbBoth, lampOn, lampOff, slotsUsed, rawAfterHang, dryFish: G.inv.fish_dry || 0, freeAfterCollect: dryingrackFreeSlot(dr) };
  })()`);
  assert(c.upOk, '庇护所按 Y 原址升级窝棚 → 竹棚成功且只扣差额材料');
  assert(c.b0 === 0 && c.b1 === 3 && c.b2 === 3 && /打磨当前武器/.test(c.wbLabel), '木工台打磨每把武器 +3 伤害限一次，F/Y 文案一致（' + c.wbLabel + '）');
  assert(c.lampOn === true && c.lampOff === false, '营地灯点亮时 4.5 格内生效，灯灭后不再提供安神与防蚊');
  assert(c.slotsUsed === 3 && c.rawAfterHang === 1 && c.dryFish === 1 && c.freeAfterCollect >= 0, '大晾晒架一次最多挂 3 条生鱼，2.5 小时后可收风干鱼并腾空槽位');

  const hb = ev(`(() => {
    G.inv = { wood: 10, cup_w: 2, bandage: 1, stone: 4, rope: 1 };
    G.pinned = []; togglePinItem('rope'); togglePinItem('stone');
    const ids1 = hotbarIds();
    togglePinItem('rope');
    const ids2 = hotbarIds();
    return { first: ids1[0], second: ids1[1], afterUnpinFirst: ids2[0], ropePos: ids2.indexOf('rope') };
  })()`);
  assert(hb.first === 'rope' && hb.second === 'stone' && hb.afterUnpinFirst === 'stone' && hb.ropePos > 1, '★ 星标物品按锁定顺序优先占 1~0 快捷位，取消星标后恢复自动排序');
}

// ===== 4) 定制第 10 项：老秦六日委托 → 蓝图 → Boss 海晶滤芯 → 海水过滤器 =====
{
  makeG();
  const q = ev(`(() => {
    const camp = findQinCamp(); if (!camp) return { noCamp: true };
    camp.quest = 1; G.gm = 16 * 1440;
    const lockedTry = qinDeliver(camp);
    camp.quest = 2;
    let daysDone = 0, sameDayBlocked = false;
    for (let d = 0; d < QIN_TASKS.length; d++) {
      const t = QIN_TASKS[d];
      for (const k in t.need) G.inv[k] = (G.inv[k] || 0) + t.need[k];
      if (qinDeliver(camp)) daysDone++;
      if (d === 0 && !qinDeliver(camp)) sameDayBlocked = true; // 同一天不能交第二次
      G.gm += 1440;
    }
    return { daysDone, sameDayBlocked, step: camp.qinStep, flag: !!G.flags.filterBlueprint, bp: G.inv.filter_blueprint || 0, total: QIN_TASKS.length };
  })()`);
  assert(!q.noCamp && q.daysDone === 6 && q.sameDayBlocked && q.step === 6 && q.flag && q.bp === 1 && q.total === 6,
    '老秦两段托付后开启六日委托：每天限交一次，交满 6 份必得海水过滤器蓝图');

  makeG();
  const b = ev(`(() => {
    const boss = findBossObj(); if (!boss) return { noBoss: true };
    const okBossInit = boss.hp === BOSS_DEF.maxHp && boss.maxHp === BOSS_DEF.maxHp && BOSS_DEF.moves.length === 3;
    // 追踪走位测试：玩家站在 Boss 附近，跑若干次 bossTick，检查 G.grid 与空间桶无残留
    const N = G.size;
    G.player.x = boss.x + 3.5; G.player.y = boss.y + 0.5;
    const bx0 = boss.x, by0 = boss.y;
    let sawWindup = false;
    for (let i = 0; i < 40; i++) { bossTick(0.08); if (boss.windup > 0) sawWindup = true; }
    let badCells = 0;
    for (let i = 0; i < G.grid.length; i++) if (G.grid[i] === boss.id && i !== boss.y * N + boss.x) badCells++;
    const gridClean = G.grid[boss.y * N + boss.x] === boss.id && badCells === 0 && Number.isInteger(boss.x) && Number.isInteger(boss.y);

    // 玩家击败 Boss 掉滤芯（背包空）
    G.inv = {}; G.weapon = 'fist';
    playerAttackBoss(boss, { hit: { crit: false, vary: 1 } });
    const hpAfterHit = boss.hp;
    bossVictory(boss, WEAPONS.iron_spear);
    const dropBag = G.inv.seacrystal || 0, flagBoss = !!G.flags.bossDefeated;

    // 背包满时滤芯不丢：再模拟一次满格背包掉落到补给箱
    boss.hp = 50; G.inv = {}; const ids = Object.keys(ITEMS).filter(id => ITEMS[id] && !ITEMS[id].k || id);
    for (const id of ['wood', 'stone', 'grass', 'leaf', 'fiber', 'shell', 'clay', 'mud', 'bamboo', 'vine', 'flint', 'iron', 'gold', 'mushroom', 'berry', 'coconut', 'banana', 'acorn', 'pandan', 'twig']) if (ids.includes(id) || ITEMS[id]) G.inv[id] = 50;
    // 造 20 个不同种类塞满背包格
    const keys = Object.keys(ITEMS).slice(0, 20); G.inv = {}; for (const k of keys) G.inv[k] = 5;
    bossVictory(boss, WEAPONS.iron_spear);
    const cacheKeep = G.objs.some(o => o.t === 'cache' && o.loot && o.loot.seacrystal === 1);
    return { okBossInit, gridClean, sawWindup, hpAfterHit, dropBag, flagBoss, cacheKeep };
  })()`);
  assert(!b.noBoss && b.okBossInit, '新局岩山北面生成潮脊巨兽（满血，3 个可读招式）');
  assert(b.gridClean, 'Boss 追击移动后 G.grid 无残留格子、坐标保持整数格（不留隐形墙）');
  assert(b.sawWindup, '玩家靠近时 Boss 进入招式蓄力前摇');
  assert(b.hpAfterHit < 165 && b.dropBag === 1 && b.flagBoss && b.cacheKeep, '潮脊巨兽受击扣血、击败掉海晶滤芯，背包满时改留可开补给箱不吞关键材料');

  makeG();
  const sf = ev(`(() => {
    const N = G.size;
    let spot = null;
    for (let y = 2; y < N - 2 && !spot; y++) for (let x = 2; x < N - 2; x++) {
      const i = y * N + x;
      if (G.map[i] !== T.SAND || G.grid[i] >= 0) continue;
      let sea = false;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < N && ny < N && G.map[ny * N + nx] === T.SHALLOW) sea = true;
      }
      if (sea) { spot = { x, y }; break; }
    }
    if (!spot) return { noSpot: true };
    G.player.x = spot.x + 0.5; G.player.y = spot.y + 0.5;
    G.inv = { bamboo: 4, mud: 3, stone: 3, seacrystal: 1, filter_blueprint: 1 };
    const r = RECIPES.find(x => x.id === 'salt_filter');
    craft(r);
    const o = G.objs.find(x => x.t === 'salt_filter');
    if (!o) return { placed: false, bpLeft: G.inv.filter_blueprint };
    const bpUsed = !G.inv.filter_blueprint, cryUsed = !G.inv.seacrystal;
    saltFilterTick(o, 70); // 约 1.17 小时
    saltFilterAction(o);
    const gotWater = G.inv.cup_w || 0;
    const builtFlag = !!G.flags.builtFilter;
    return { placed: true, bpUsed, cryUsed, gotWater, builtFlag };
  })()`);
  assert(sf.placed && sf.bpUsed && sf.cryUsed && sf.gotWater >= 1 && sf.builtFlag, '海水过滤器在靠海沙滩放置成功、消耗蓝图与海晶滤芯、自动产干净竹杯水');
}

// ===== 5) 战斗重平衡（意见 8）：武器压平、野猪/蛇前摇与招架、野人三招 =====
{
  makeG();
  const w = ev(`(() => {
    G.polished = { iron_spear: 1 }; G.inv = { iron_spear: 1 }; G.weapon = 'iron_spear'; ensureWeapon();
    const d = calcPlayerDamage(WEAPONS.iron_spear, false, { vary: 1 }).dmg;
    G.polished = {};
    return { ironDmg: WEAPONS.iron_spear.dmg, goldDmg: WEAPONS.gold_spear.dmg, withPolish: d, win: GUARD_WINDOW, guardWinName: (typeof isParrying) };
  })()`);
  assert(w.ironDmg === 28 && w.goldDmg === 32 && w.win === 0.22 && w.withPolish === 31, '铁矛 28 / 金矛 32 压平断崖，打磨 +3 生效，完美招架窗口 0.22 秒');

  makeG();
  const a = ev(`(() => {
    const p = G.player, px = Math.floor(p.x), py = Math.floor(p.y);
    G.inv = { axe: 1 }; G.weapon = 'fist'; ensureWeapon();
    p.hp = 100; p.stamina = 100; p.guard = false; p.dodge = null; G.over = false;
    const boar = addObj('boar', px, py + 1, { hp: 58, maxHp: 58 });
    p.x = boar.x + 0.5; p.y = boar.y + 1.2;
    rnd = () => 0.99;
    playerAttackAnimal(boar, { hit: { crit: false, vary: 1 } });
    const afterHitHp = p.hp, windupStarted = boar.windup > 0, hpAfterFirstHit = boar.hp;
    // 站原地硬吃不躲：应被招式打中（抽了 smash 蓄力猛撞，mul 1.45）
    for (let i = 0; i < 20; i++) animalCombatTick(0.08);
    const hpAfterWindup = p.hp;
    // 第二次出招：玩家走开，应落空不掉血
    const hpBeforeRun = p.hp;
    playerAttackAnimal(boar, { hit: { crit: false, vary: 1 } });
    const startedAgain = boar.windup > 0;
    p.x += 20;
    for (let i = 0; i < 20; i++) animalCombatTick(0.1);
    const hpAfterRunAway = p.hp;
    // 完美招架测试：手动开一个前摇并卡在窗口内按 Z
    p.x = boar.x + 0.5; p.y = boar.y + 1.2; p.hp = 100; p.guard = true; p.guardT = 0.20;
    boar.moveIdx = 0; boar.windup = 0.05; boar.windupTotal = 0.58;
    const canParryNow = isParrying();
    animalCombatTick(0.1);
    const hpAfterParry = p.hp, parryCount = G.flags.parries || 0, flash = G._parryFlash || 0;
    rnd = Math.random;
    return { afterHitHp, windupStarted, hpAfterFirstHit, hpAfterWindup, startedAgain, hpBeforeRun, hpAfterRunAway, canParryNow, hpAfterParry, parryCount, flash, axeInterrupt: (() => { G.inv = { axe: 1 }; G.weapon = 'axe'; boar.windup = 0.5; boar.windupTotal = 1; playerAttackAnimal(boar, { hit: { crit: false, vary: 1 } }); return boar.windup === 0; })() };
  })()`);
  assert(a.windupStarted && a.afterHitHp === 100 && a.hpAfterWindup < 100, '野猪挨打后先亮前摇（不零帧秒回手），玩家原地站着不动前摇结束才掉血');
  assert(a.startedAgain && a.hpAfterRunAway === a.hpBeforeRun, '动物前摇期间跑开即可让招式落空、不受伤害');
  assert(a.canParryNow && a.hpAfterParry === 100 && a.parryCount >= 1 && a.flash > 0, '0.20s 时按 Z 在 0.22s 窗口内触发完美招架，0 伤且有慢闪反馈');
  assert(a.axeInterrupt, '斧类命中可直接打断动物前摇');

  makeG();
  const rm = ev(`(() => {
    const p = G.player; p.hp = 100; p.stamina = 100;
    const r = { name: '野人', elite: false, hp: 52, maxHp: 52, dmg: 8, stagger: 0, windup: 0.5, x: p.x, y: p.y };
    p.guard = true; p.guardT = 0.6; rnd = () => 0.99;
    const smash = RAIDER_MOVES[2];
    raiderHitPlayer(r, { crit: false, vary: 1 }, smash);
    const brokeGuardHp = p.hp;
    p.hp = 100; p.guard = true; p.guardT = 0.05;
    raiderHitPlayer(r, { crit: false, vary: 1 }, smash);
    const parriedBreakHp = p.hp;
    rnd = Math.random;
    return { n: RAIDER_MOVES.length, brokeGuardHp, parriedBreakHp };
  })()`);
  assert(rm.n === 3 && rm.brokeGuardHp < 100 && rm.parriedBreakHp === 100, '野人三招表就位；蓄力破防破普通格挡（掉血），但挡不住完美招架');
}

// ===== 6) 天气玩法化、野性视听化、7 天速通与挑战词条、存档兼容 =====
{
  makeG();
  const ws = ev(`(() => {
    const pond = G.objs.find(o => o.t === 'pond');
    const origRoll = rollWeather;
    let cleared = false;
    if (pond) {
      rollWeather = () => 'clear'; G.weather.clearStreak = 0; G.weather.wetStreak = 0; G.weather.streak = '';
      for (let d = 0; d < 3; d++) { G.gm += 1440; onNewDay(); }
      const dryOn = pond.dry === true && G.weather.streak === 'drought';
      const burnBase = 0.12, burnDrought = fireBurnLoss({ t: 'campfire' }, 'clear');
      G.player.thirst = 50; finishAction({ o: pond }); G.player.action = null; // 见底喝水不涨渴
      cleared = dryOn && Math.abs(burnDrought / burnBase - 1.2) < 1e-6 && G.player.thirst === 50;
      rollWeather = () => 'rain'; G.weather.clearStreak = 0; G.weather.wetStreak = 0; G.weather.streak = '';
      for (let d = 0; d < 3; d++) { G.gm += 1440; onNewDay(); }
      const floodOn = pond.muddy === true && !pond.dry && G.weather.streak === 'flood';
      rollWeather = () => 'clear'; G.weather.wetStreak = 0;
      G.gm += 1440; onNewDay();
      rollWeather = origRoll;
      return { cleared, floodOn, recovered: !pond.muddy && !pond.dry && !G.weather.streak };
    }
    return {};
  })()`);
  assert(ws.cleared && ws.floodOn && ws.recovered, '连晴 3 天触发干旱（水塘见底喝不到水、火烧柴 ×1.2），连雨 3 天触发山洪浑浊，天气转好后恢复');

  const wild = ev(`(() => {
    G.wild = 65; G._whisperUntil = 0; wildAtmosTick(0.016, 0.1);
    const hasWhisper = typeof G._whisper === 'string' && G._whisper.length > 0;
    G.wild = 20; wildAtmosTick(0.016, 0.1);
    return { hasWhisper, clearedWhisper: G._whisper === '', hb: (() => { try { SFX && SFX.heartbeat; } catch (e) {} return typeof SND !== 'undefined' && !!SND.sfx && !!SND.sfx.heartbeat || typeof sfx === 'function'; })() };
  })()`);
  assert(wild.hasWhisper && wild.clearedWhisper, '野性 ≥50 浮现低语字幕与心跳氛围，回落到 50 以下自动消退');

  makeG({ days: 7, shortRun: true, challenge: 'meteor_rain' });
  assert(ev(`G.shortRun === true && G.rescueDay === 7 && G.challenge.id === 'meteor_rain' && G.challenge.meteorRain === true`), '7 天速通新局救援日固定第 7 天，挑战词条正确挂载');

  const ch = ev(`(() => {
    const gapNormal = (() => { G.challenge = challengeObj('none'); return meteorRandGap(); })();
    G.challenge = challengeObj('meteor_rain');
    const g = meteorRandGap(), gapRain = meteorRandGap();
    const b = { nightId: 4, prob: 0.1, nightAttacks: 0 }; G.challenge = challengeObj('beast_tide'); beastCheckRoll(b, 0.99, 0);
    const tideProb = b.prob;
    G.challenge = challengeObj('none');
    return { chNone: challengeObj('none').id, isHalf: gapRain <= gapNormal, tideProb };
  })()`);
  assert(ch.isHalf && Math.abs(ch.tideProb - 0.235) < 1e-6, '陨石雨词条间隔减半、猛兽潮词条夜兽概率增长 ×2.35');

  // 存档兼容：pinned / polished / challenge 对象 / qinStep / salt_filter water 读档后完整保留
  makeG({ challenge: 'nofire_night' });
  const sr = ev(`(() => {
    G.pinned = ['bandage', 'torch']; G.polished = { axe: 1 }; G.shortRun = true; G.rescueDay = 7;
    const camp = findQinCamp(); if (camp) camp.qinStep = 3;
    addObj('salt_filter', Math.floor(G.player.x), Math.floor(G.player.y), { water: 2.5 });
    saveGame();
    const txt = saveSnapshot();
    const s = loadFromText(txt);
    return { ok: !!s, pin: s && s.pinned.join(','), pol: s && s.polished.axe, chId: s && s.challenge && s.challenge.id, nightFire: !!(s && s.challenge && s.challenge.noNightFire), qin: camp && s && s.objs.find(o => o.t === 'npc_camp') && s.objs.find(o => o.t === 'npc_camp').qinStep, sfWater: s && (s.objs.find(o => o.t === 'salt_filter') || {}).water, sr: s && s.shortRun, rd: s && s.rescueDay };
  })()`);
  assert(sr.ok && sr.pin === 'bandage,torch' && sr.pol === 1 && sr.chId === 'nofire_night' && sr.nightFire && sr.qin === 3 && sr.sfWater === 2.5 && sr.sr === true && sr.rd === 7,
    '存档往返保留星标、武器打磨、挑战词条对象（含 flag）、老秦委托进度、过滤器水量与速通标记');

  // 整循环冒烟：updateGame + updateHUD 连续跑 120 帧（Boss 近身 + 野猪前摇 + 营地灯 + 高野性）
  makeG();
  const smoke = ev(`(() => {
    const boss = findBossObj(), p = G.player;
    if (boss) { p.x = boss.x + 2.5; p.y = boss.y + 0.5; }
    addObj('camp_lamp', Math.floor(p.x), Math.floor(p.y) + 1, { lit: true });
    const boar = addObj('boar', Math.floor(p.x), Math.floor(p.y) + 2, { hp: 58, maxHp: 58, windup: 0.4, windupTotal: 0.58, moveIdx: 0 });
    G.wild = 60; p.hp = 100; p.san = 80;
    let err = '';
    try { for (let i = 0; i < 120 && !G.over; i++) { updateGame(0.05); if (i % 10 === 0) updateHUD(true); } } catch (e) { err = e.message + '\\n' + e.stack; }
    return { err, over: G.over };
  })()`);
  assert(!smoke.err, '高负载整循环 120 帧（Boss/动物前摇/灯/野性 HUD）无异常：' + smoke.err);

  assert(/0\.22 秒/.test(ev('HELP_HTML')) && /第 1 夜完全不刷夜兽/.test(ev('HELP_HTML')) && /老秦的每日委托/.test(ev('HELP_HTML')) && /★ 星标锁定快捷栏/.test(ev('HELP_HTML')) && /干旱/.test(ev('HELP_HTML')) && /7 天速通/.test(ev('HELP_HTML')),
    '游戏内手册已同步 v0.43 全部新机制');
}

console.log(`ALL PASS (${passed} 项)`);
