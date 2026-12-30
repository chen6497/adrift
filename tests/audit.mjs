#!/usr/bin/env node
/* =========================================================
 * 静态一致性审查（零依赖，node tests/audit.mjs）
 *   目的：把“定义了没人用 / 用了没定义 / 文案承诺了没功能”这类
 *         靠肉眼很难看全的不一致一次扫出来，作为每轮迭代的开胃菜。
 *   只读源码，不改任何文件；发现问题以非 0 退出码结束。
 * ========================================================= */
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'src');
const read = rel => readFileSync(join(SRC, rel), 'utf8');

const problems = [], notes = [];
const bad = (kind, msg) => problems.push(`[${kind}] ${msg}`);
const note = msg => notes.push(msg);

/* ---------- 1) 加载数据表与音频表（不碰 DOM） ---------- */
const store = new Map();
const sandbox = {
  console, Math, Date, JSON, Object, Array, String, Number, Boolean, Map, Set,
  Uint8Array, Int32Array, Float32Array, isFinite, parseInt, parseFloat,
  localStorage: { getItem: k => store.get(k) || null, setItem: () => {}, removeItem: () => {} },
  window: { addEventListener() {} },
  document: { getElementById: () => null, addEventListener() {}, createElement: () => ({ style: {} }) },
};
const ctx = vm.createContext(sandbox);
const DATA = [
  'js/00-core/utils.js',
  'js/10-data/terrain.js', 'js/10-data/items.js', 'js/10-data/recipes.js', 'js/10-data/diffs.js',
  'js/10-data/shop.js', 'js/10-data/endings.js', 'js/10-data/objdef.js', 'js/10-data/meteor.js',
  'js/10-data/respawn.js', 'js/10-data/shelters.js',   'js/10-data/beasts.js', 'js/10-data/combat.js',
  'js/10-data/raiders.js', 'js/10-data/challenges.js',
  'js/60-audio/audio.js', 'js/60-audio/music.js',
];
for (const f of DATA) vm.runInContext(read(f), ctx, { filename: f });
const ev = s => vm.runInContext(s, ctx);
const ITEMS = ev('ITEMS'), RECIPES = ev('RECIPES'), OBJ_DEF = ev('OBJ_DEF'), ENDINGS = ev('ENDINGS');
const SFX = ev('Object.keys(SFX_DEFS)');
const RESPAWN = ev('RESPAWN_CD');
const WEAPONS = ev('WEAPONS'), WEAPON_CYCLE = ev('WEAPON_CYCLE');
const itemIds = new Set(Object.keys(ITEMS));
const objTypes = new Set(Object.keys(OBJ_DEF));
const endingIds = new Set(Object.keys(ENDINGS));

/* ---------- 2) 收集全部源码 ---------- */
const allFiles = [];
(function walk(dir) {
  for (const n of readdirSync(join(SRC, dir), { withFileTypes: true })) {
    const rel = dir + '/' + n.name;
    if (n.isDirectory()) walk(rel);
    else if (n.name.endsWith('.js')) allFiles.push(rel);
  }
})('js');
const sources = allFiles.map(f => ({ f, code: read(f) }));
const allCode = sources.map(s => s.code).join('\n');
const calls = re => {
  const out = new Map();
  for (const { f, code } of sources) {
    for (const m of code.matchAll(re)) {
      if (!out.has(m[1])) out.set(m[1], []);
      out.get(m[1]).push(f);
    }
  }
  return out;
};

/* ---------- 3) 音效：调用了没定义 = 静默无声；定义了没调用 = 死代码 ---------- */
/* v0.42：支持 sfx(cond ? 'a' : 'b') 三元写法，并排除 sfx('step', { terrain: ... })
 * 这种第二参数 options 对象里的字符串，避免把 'sand'/'land' 误报成音效名。 */
const sfxCalls = new Map();
const addSfx = (n, f) => { if (!sfxCalls.has(n)) sfxCalls.set(n, []); sfxCalls.get(n).push(f); };
for (const { f, code } of sources) {
  for (const m of code.matchAll(/\bsfx\(([^;]*)\)/g)) {
    const a = m[1];
    const direct = a.match(/^\s*['"]([A-Za-z0-9_]+)['"]/);
    if (direct) { addSfx(direct[1], f); continue; }
    if (a.includes('{')) continue;
    for (const t of a.matchAll(/[?:]\s*['"]([A-Za-z0-9_]+)['"]/g)) addSfx(t[1], f);
  }
}
for (const [n, fs] of sfxCalls) if (!SFX.includes(n)) bad('音效', `sfx('${n}') 在 ${fs.join(', ')} 被调用，但 SFX_DEFS 里没有定义（玩家什么也听不到）`);
const unusedSfx = SFX.filter(n => !sfxCalls.has(n));
if (unusedSfx.length) note(`定义了但没人调用的音效：${unusedSfx.join(', ')}`);

/* ---------- 4) 物品 id 引用 ---------- */
const itemRefs = new Map();
for (const re of [/\bgive\(\s*['"]([\w]+)['"]/g, /\bhas\(\s*['"]([\w]+)['"]/g, /\buseItem\(\s*['"]([\w]+)['"]/g, /\btake\(\s*['"]([\w]+)['"]/g]) {
  for (const [id, fs] of calls(re)) {
    if (!itemRefs.has(id)) itemRefs.set(id, new Set());
    fs.forEach(f => itemRefs.get(id).add(f));
  }
}
for (const [id, fs] of itemRefs) if (!itemIds.has(id)) bad('物品', `引用了不存在的物品 '${id}'（${[...fs].join(', ')}）`);

/* ---------- 5) 配方：材料与产物必须都存在 ---------- */
for (const r of (Array.isArray(RECIPES) ? RECIPES : Object.values(RECIPES))) {
  const key = r.id || r.out;
  for (const id of Object.keys(r.need || {})) if (!itemIds.has(id)) bad('配方', `${key} 需要不存在的材料 '${id}'`);
  const id = r.out;
  if (typeof id === 'string' && id.startsWith('__')) {
    const t = id.slice(2);
    if (!objTypes.has(t)) bad('配方', `${key} 要放置的设施 '${t}' 在 OBJ_DEF 里没有定义`);
  } else if (id && !itemIds.has(id)) bad('配方', `${key} 产出不存在的物品 '${id}'`);
}

/* ---------- 6) 场景物件：有定义必须有画法，有画法必须有定义 ---------- */
const painted = new Set();
for (const { code } of sources) {
  for (const m of code.matchAll(/OBJ_PAINTERS\[['"]([\w]+)['"]\]\s*=/g)) painted.add(m[1]);
  for (const m of code.matchAll(/OBJ_PAINTERS\.(\w+)\s*=/g)) painted.add(m[1]);
}
/* raider 是活体敌人，由 30-render/raiders.js 的 drawRaider() 单独绘制，不走 OBJ_PAINTERS */
const NO_PAINTER_OK = new Set(['exercise', 'raider']);
const noPainter = [...objTypes].filter(t => !painted.has(t) && !NO_PAINTER_OK.has(t));
if (noPainter.length) bad('渲染', `这些物件在 OBJ_DEF 有定义、却没有 OBJ_PAINTERS 画法（游戏里会是透明的）：${noPainter.join(', ')}`);
const noDef = [...painted].filter(t => !objTypes.has(t));
if (noDef.length) note(`有画法但 OBJ_DEF 没定义（可能是纯装饰 / 伪物件）：${noDef.join(', ')}`);

/* ---------- 7) 生成的物件类型必须在 OBJ_DEF 里 ---------- */
const spawned = calls(/\baddObj\(\s*['"]([\w]+)['"]/g);
for (const [t, fs] of spawned) if (!objTypes.has(t)) bad('生成', `addObj('${t}') 没有 OBJ_DEF 定义（${fs.join(', ')}）`);

/* ---------- 8) 结局 ---------- */
const endCalls = calls(/\bending\(\s*['"]([\w]+)['"]/g);
for (const [e, fs] of endCalls) if (!endingIds.has(e)) bad('结局', `ending('${e}') 在 ENDINGS 没有条目（${fs.join(', ')}）`);
for (const [k, e] of Object.entries(ENDINGS)) {
  for (const f of ['n', 'sub', 'bonus', 'hint', 'tone', 'ep']) {
    if (e[f] === undefined) bad('结局', `ENDINGS['${k}'] 缺少字段 ${f}（结算页会显示 undefined）`);
  }
}
const ENDING_ORDER = ev('ENDING_ORDER');
for (const k of endingIds) if (!ENDING_ORDER.includes(k)) bad('结局', `ENDINGS 里的 '${k}' 没登记在 ENDING_ORDER（图鉴里看不到）`);
for (const k of ENDING_ORDER) if (!endingIds.has(k)) bad('结局', `ENDING_ORDER 里的 '${k}' 没有 ENDINGS 条目`);
if (!/if \(!e\)/.test(read('js/40-logic/ending.js'))) bad('结局', 'ending() 缺少未知 key 兜底（v0.41 的 wound 曾让结算整段崩溃）');

/* ---------- 9) 资源刷新表 ---------- */
for (const t of Object.keys(RESPAWN)) if (!objTypes.has(t)) bad('刷新', `RESPAWN_CD 里的 '${t}' 没有 OBJ_DEF 定义`);

/* ---------- 10) 武器循环 ---------- */
for (const id of WEAPON_CYCLE) if (id !== 'fist' && !itemIds.has(id)) bad('武器', `WEAPON_CYCLE 里的 '${id}' 不是有效物品`);
for (const id of Object.keys(WEAPONS)) if (id !== 'fist' && id !== 'kick' && !WEAPON_CYCLE.includes(id)) note(`武器 '${id}' 不在 Q 切换循环里`);

/* ---------- 11) 食物属性 ---------- */
const noNutrition = Object.entries(ITEMS).filter(([, it]) => it.k === 'food' && !(it.hun > 0) && !(it.thi > 0) && !(it.heal > 0)).map(([id]) => id);
if (noNutrition.length) note(`标为食物但没有饱食 / 水分 / 回复的物品：${noNutrition.join(', ')}`);

/* ---------- 12) 精灵帧：代码引用的帧名必须真的存在 ---------- */
const spriteDir = { f: 'assets/char-f', m: 'assets/char-m' };
for (const [g, d] of Object.entries(spriteDir)) {
  let files = [];
  try { files = readdirSync(join(SRC, d)).filter(n => n.endsWith('.png')).map(n => n.slice(0, -4)); } catch (e) { bad('素材', `${d} 目录读不到`); continue; }
  const have = new Set(files);
  const code = read('js/30-render/player-sprite.js');
  const names = new Set();
  for (const m of code.matchAll(/['"]((?:idle|walk|run|sprint|punch|hurt|jump|chop|gather|cook|eat|sick|frontwalk|backwalk)(?:_[a-z0-9]+)?)['"]/g)) names.add(m[1]);
  for (const m of code.matchAll(/fSeq\(\s*['"](\w+)['"]/g)) names.add(m[1]);
  const missing = [...names].filter(n => n.includes('_') && !have.has(n));
  if (missing.length) bad('素材', `player-sprite.js 引用但 ${d} 缺失的帧：${missing.join(', ')}`);
  const unused = files.filter(n => !names.has(n) && !/^(idle|walk|run|sprint|punch|hurt|jump|chop|gather|cook|eat|sick|frontwalk|backwalk)_\d+$/.test(n));
  if (unused.length) note(`${d} 里未被引用的图：${unused.join(', ')}`);
  note(`${d} 共 ${files.length} 帧`);
}

/* ---------- 13) DOM id：代码里 $('x') 的元素必须真的存在 ----------
 * 除了 index.html 的静态 id，还有大量 UI 是 JS 运行时用 innerHTML 模板 /
 * createElement + .id = 现造的（老秦面板、HUD 状态条等）。这些属于合法来源，
 * 不认就会刷出 10 条误报，把真问题淹掉。 */
const html = readFileSync(join(SRC, 'index.html'), 'utf8');
const knownIds = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]));
for (const { code } of sources) {
  for (const m of code.matchAll(/\bid=["']([\w-]+)["']/g)) knownIds.add(m[1]);          // <button id="x"> 模板
  for (const m of code.matchAll(/\.id\s*=\s*['"]([\w-]+)['"]/g)) knownIds.add(m[1]);   // el.id = 'x'
}
/* id="st_${k}" 这类拼接 id：记录前缀，字面上拼好的全名不会出现在源码里 */
const dynPrefixes = new Set();
for (const { code } of sources) {
  for (const m of code.matchAll(/\bid=["']([\w-]+)\$\{/g)) dynPrefixes.add(m[1]);
  for (const m of code.matchAll(/\.id\s*=\s*['"]([\w-]+)['"]\s*\+/g)) dynPrefixes.add(m[1]);
}
const usedIds = new Set();
for (const { code } of sources) for (const m of code.matchAll(/\$\(\s*['"]([\w-]+)['"]\s*\)/g)) usedIds.add(m[1]);
for (const id of usedIds) {
  if (knownIds.has(id)) continue;
  if ([...dynPrefixes].some(p => id.startsWith(p))) continue;
  bad('DOM', `$('${id}') 在代码里被访问，但静态 HTML 与 JS 动态模板里都没有这个 id（运行时 null 报错）`);
}

/* ---------- 输出 ---------- */
console.log('===== 静态一致性审查 =====');
for (const n of notes) console.log('  提示：' + n);
if (!problems.length) console.log('  未发现不一致。');
for (const p of problems) console.log('  ' + p);
console.log(`===== ${problems.length} 个问题 / ${notes.length} 条提示 =====`);
process.exit(problems.length ? 1 : 0);
