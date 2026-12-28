/* =========================================================
 * 夜间野兽袭击（v0.20 机制 / v0.38 节奏微调）
 *   入夜（19:00–次日 05:00）后，若玩家附近 / 屋内没有燃着的火堆：
 *     - 每 18 游戏秒判定一次；
 *     - 初始概率 10%，没袭击则下次翻倍（10→20→40→80→100%）；
 *     - 袭击发生后概率重置回 10%，并冷静 3 游戏小时（180 分钟）不再判定；
 *     - 新的一夜也重置回 10%。
 *   v0.39 第一夜保护：第 1 天夜里概率封顶 50%，且整夜最多只来 1 只野兽，
 *   避免新手第一晚没火就被直接咬死；从第 2 夜起恢复正常递增与多次袭击可能。
 *   野兽从 狼 / 野猪 / 豹 / 熊 / 虎 中按权重随机挑选。
 *   人在庇护所里关门睡觉时：野兽先攻击庇护所（扣耐久），耐久归零被撞塌后，
 *   同一只野兽立刻扑向玩家并把玩家惊醒；若屋里有火（3.4 格内燃着的营火/泥灶），
 *   整夜安全、不做判定。玩家醒着在屋外：野兽直接咬人。
 * ========================================================= */
const BEASTS = {
  wolf:    { n: '狼',   emoji: '🐺', weight: 30, dmg: 12, shelterDmg: 28, san: 6,  verb: '扑咬' },
  boar:    { n: '野猪', emoji: '🐗', weight: 26, dmg: 16, shelterDmg: 38, san: 5,  verb: '用獠牙猛撞' },
  leopard: { n: '豹',   emoji: '🐆', weight: 18, dmg: 18, shelterDmg: 30, san: 8,  verb: '从暗处扑抓' },
  bear:    { n: '熊',   emoji: '🐻', weight: 16, dmg: 26, shelterDmg: 55, san: 10, verb: '一掌拍上' },
  tiger:   { n: '虎',   emoji: '🐅', weight: 10, dmg: 32, shelterDmg: 65, san: 12, verb: '低吼着猛扑' },
};
const BEAST_ORDER = ['wolf', 'boar', 'leopard', 'bear', 'tiger'];
const BEAST_CHECK_SEC = 18;          // 每 18 秒（游戏模拟时间，暂停不计）判定一次
const BEAST_START_CHANCE = 0.10;     // 初始 10%，未袭击则翻倍
const BEAST_NIGHT_START = 19;        // 19:00 入夜
const BEAST_NIGHT_END = 5;           // 次日 05:00 天亮
const BEAST_FIRE_RADIUS = 3.4;       // 营火 / 泥灶驱兽半径
const BEAST_FIRST_NIGHT_CAP = 0.50;  // v0.39：第 1 夜概率封顶 50%（保护但保留压迫感）
const BEAST_FIRST_NIGHT_MAX = 1;     // v0.39：第 1 夜最多袭击 1 次
const BEAST_RESPITE_GM = 180;        // v0.39：每次袭击后 3 游戏小时内不再判定