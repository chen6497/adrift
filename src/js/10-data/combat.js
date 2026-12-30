/* =========================================================
 * 战斗与人物属性数据（v0.21）
 *   - 武器：徒手 / 火把 / 小刀 / 石镐 / 石斧 / 竹矛，伤害、出手速度、暴击倍率各不相同
 *   - 野生可战斗动物：野猪、花斑蛇（有生命值，会反击）
 *   - 人物五维属性：初始均为 10，上限为初始的 2 倍（20），通过锻炼 / 打斗 / 奔跑 / 采集 / 制作缓慢成长
 * ========================================================= */

/* 每次攻击（人物打动物、动物反击、夜间野兽咬人）都有 20% 概率触发「效果拔群」暴击 */
const CRIT_CHANCE = 0.20;

/* 武器表：dmg 基础伤害；dur 出手基础耗时（秒）；critMul 效果拔群倍率 */
const WEAPONS = {
  fist:  { n: '徒手',   ic: '✊',  dmg: 5,  dur: 0.80, critMul: 2.0, d: '赤手空拳，伤害最低，但永远不会丢。' },
  torch: { n: '火把',   ic: '🕯️', dmg: 8,  dur: 0.80, critMul: 2.0, d: '木棍缠草，能照明也能抡人；别指望它有多锋利。' },
  knife: { n: '瑞士军刀', ic: '🔪', dmg: 11, dur: 0.65, critMul: 2.0, d: '小巧锋利，出手快，适合贴身补刀。' },
  pick:  { n: '石镐',   ic: '⛏️', dmg: 14, dur: 0.95, critMul: 2.0, d: '镐头沉重，抡起来慢，但砸一下很扎实。' },
  axe:   { n: '石斧',   ic: '🪓', dmg: 18, dur: 0.90, critMul: 2.0, d: '厚背石斧，砍树顺手，砍野兽同样凶狠。' },
  iron_pick: { n: '铁镐', ic: '⛏️', dmg: 20, dur: 0.88, critMul: 2.0, d: '硬铁镐头，比石镐快也更扎实。' },
  spear: { n: '竹矛',   ic: '🔱', dmg: 24, dur: 0.85, critMul: 2.0, d: '削尖的竹矛，伤害高；夜里被野兽扑咬时横矛还能减免近半伤害。' },
  iron_axe:  { n: '铁斧', ic: '🪓', dmg: 28, dur: 0.84, critMul: 2.0, d: '沉甸甸的铁斧，砍树和砍兽都比石斧狠。' },
  iron_spear:{ n: '铁矛', ic: '🔱', dmg: 28, dur: 0.72, critMul: 2.05, d: '铁矛头，出手快、够锋利；抓鱼更快、也能挡野兽。' },
  gold_pick: { n: '金镐', ic: '⛏️', dmg: 24, dur: 0.78, critMul: 2.1, d: '陨金镐头，又沉又快；开采岩石与陨石岩时出料更多。' },
  gold_axe:  { n: '金斧', ic: '🪓', dmg: 32, dur: 0.76, critMul: 2.15, d: '陨金斧刃，砍兽和野人又狠又快。' },
  gold_spear:{ n: '金矛', ic: '🔱', dmg: 32, dur: 0.62, critMul: 2.25, d: '陨金矛头，出手最快、暴击更狠、穿刺距离最远；强在攻速与手感而非一击秒。' },
};
const WEAPON_CYCLE = ['fist', 'torch', 'knife', 'pick', 'axe', 'iron_pick', 'spear', 'iron_axe', 'iron_spear', 'gold_pick', 'gold_axe', 'gold_spear'];

/* 可主动战斗的野生动物：原本一次性随机结算，现在改为有血量的多回合打斗 */
const WILD_ANIMALS = {
  boar: {
    key: 'boar', n: '野猪', emoji: '🐗', hp: 58, maxHp: 58, dmg: 9, vary: 0.15, critMul: 1.6, dur: 1.0,
    dodge: 0.04, poison: 0, desc: '皮糙肉厚，冲撞起来很疼；挨打后会低头亮出三招之一：獠牙挑、冲撞、蓄力猛撞（红字破防别硬格挡，走开或 E 翻滚）。',
    moves: [
      { id: 'tusk',  n: '獠牙挑！',   windup: 0.58, mul: 1.00, reach: 1.95, break: false, poison: false },
      { id: 'rush',  n: '冲撞！',     windup: 0.78, mul: 1.15, reach: 2.35, break: false, poison: false },
      { id: 'smash', n: '蓄力猛撞！', windup: 1.05, mul: 1.45, reach: 2.10, break: true,  poison: false },
    ],
    onWin: { str: 0.28, vit: 0.14, agi: 0.10, dex: 0.06, sta: 0.06 },
    onHit: { str: 0.06, agi: 0.025 }, onHurt: { vit: 0.05 }, onDodge: { agi: 0.06 },
  },
  snake: {
    key: 'snake', n: '花斑蛇', emoji: '🐍', hp: 24, maxHp: 24, dmg: 6, vary: 0.15, critMul: 1.6, dur: 0.6,
    dodge: 0.10, poison: 1, desc: '血薄、动作快；咬人前会先盘身吐信（前摇浮字），看到警告再按 Z 招架或走开，被咬中可能中毒。',
    moves: [
      { id: 'bite',  n: '毒牙快咬！', windup: 0.42, mul: 1.00, reach: 1.85, break: false, poison: true },
      { id: 'lash',  n: '甩尾抽击！', windup: 0.34, mul: 0.72, reach: 1.95, break: false, poison: false },
      { id: 'coil',  n: '盘身扑咬！', windup: 0.70, mul: 1.30, reach: 2.15, break: false, poison: true },
    ],
    onWin: { str: 0.14, vit: 0.08, agi: 0.16, dex: 0.08, sta: 0.04 },
    onHit: { str: 0.035, agi: 0.03 }, onHurt: { vit: 0.035 }, onDodge: { agi: 0.045 },
  },
};

/* 五维属性：初始 base=10，上限 cap=20（初始的 2 倍） */
const ATTR_ORDER = ['str', 'vit', 'agi', 'sta', 'dex'];
const ATTR_DEFS = {
  str: { n: '力量', ic: '💪', base: 10, cap: 20, color: '#e07a5f', per: '每点 +3% 武器伤害' },
  vit: { n: '体魄', ic: '🛡️', base: 10, cap: 20, color: '#6fb1e0', per: '每点 -2% 野兽/动物伤害、+1.2 kg 负重上限' },
  agi: { n: '敏捷', ic: '⚡', base: 10, cap: 20, color: '#e9c46a', per: '每点 +2% 出手速度、+1% 闪避' },
  sta: { n: '耐力', ic: '🏃', base: 10, cap: 20, color: '#7fb069', per: '每点 -1% 饱食 / 水分消耗' },
  dex: { n: '巧手', ic: '🖐️', base: 10, cap: 20, color: '#c792ea', per: '每点 +2% 采集 / 制作 / 行动速度' },
};

/* 一次行动完成时（按对象类型）获得的微量成长：属于“做中学”，比专门锻炼慢 */
const ACTION_TRAIN = {
  wood: { str: 0.020, dex: 0.012, sta: 0.006 },
  rock: { str: 0.022, dex: 0.010, sta: 0.008 },
  fish: { agi: 0.022, dex: 0.020, sta: 0.008 },
  tide: { agi: 0.012, dex: 0.014 },
  build: { dex: 0.012, str: 0.006 },
  gather: { dex: 0.014, agi: 0.006 },
};
const ACTION_TRAIN_KIND = {
  tree: 'wood', bamboo: 'wood', palm: 'wood', banyan: 'wood', ironwood: 'wood', teak: 'wood',
  fir: 'wood', banana: 'wood', papaya: 'wood', betel: 'wood', fanpalm: 'wood', willow: 'wood',
  oak: 'wood', birch: 'wood', pandanus: 'wood', mangrove: 'wood',
  rock: 'rock', cave: 'rock', wreck: 'rock', cache: 'rock', meteorite: 'rock',
  fish: 'fish',
  crab: 'tide', shrimp: 'tide', clam: 'tide', sdead: 'tide', shell: 'tide', hermit: 'tide', starfish: 'tide',
  urchin: 'tide', seaweed: 'tide', sargassum: 'tide', oyster: 'tide', barnacle: 'tide', turtlenest: 'tide',
  campfire: 'build', stove: 'build', shelter: 'build', bamboohut: 'build', bamhouse: 'build', stonehouse: 'build',
  spout: 'build', saltpan: 'build', rack: 'build', trap: 'build', snare: 'build',
};