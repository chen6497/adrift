/* =========================================================
 * 野人袭击事件数据（v0.33 / v0.34 平衡）
 *   - 每 6 天（第 6、12、18… 天）17:00 来一波野人，16:00 提前预警
 *   - 第 N 波人数 = min(N, 6)：前 5 波逐波 +1，之后封顶 6 人，避免无限模式后期数学必死
 *   - 每波最多只有 1 个「精英野人」（每个野人先独立掷 30%，但整波封顶 1 个）：
 *       主角选男 → 精英是未选女性角色的野人版（女野人）；
 *       主角选女 → 精英是未选男性角色的野人版（男野人）
 * ========================================================= */
const RAID_FIRST_DAY = 6;
const RAID_INTERVAL_DAYS = 6;
const RAID_WARN_HOUR = 16;        // 提前一小时预警
const RAID_SPAWN_HOUR = 17;       // 黄昏来袭（入睡 18:30 之前，必须应对或甩开）
const RAID_ELITE_CHANCE = 0.30;
const RAID_MAX_ELITE = 1;         // v0.34：每波最多 1 个精英
const RAID_MAX_COUNT = 6;         // v0.34：单波人数封顶 6

const RAIDER_BASE = {
  hp: 52, dmg: 8, speed: 2.05, attackCd: 1.65, windup: 0.46, reach: 1.15, radius: 0.30,
};
const RAIDER_ELITE = {
  hp: 92, dmg: 12, speed: 2.38, attackCd: 1.30, windup: 0.38, reach: 1.22, radius: 0.33,
};
/* v0.43：野人三招可读前摇（挥棒横扫 / 快速突刺 / 蓄力破防）；红字「蓄力破防」别硬举盾，用 Z 完美招架或 E 翻滚 */
const RAIDER_MOVES = [
  { id: 'swing', n: '挥棒横扫！', windupMul: 1.00, mul: 1.00, cdMul: 1.00, reachAdd: 0,    break: false, color: '#ffd166' },
  { id: 'jab',   n: '快速突刺！', windupMul: 0.76, mul: 0.78, cdMul: 0.86, reachAdd: 0.3,  break: false, color: '#8fe3ff' },
  { id: 'smash', n: '蓄力破防！', windupMul: 1.45, mul: 1.35, cdMul: 1.25, reachAdd: 0.1,  break: true,  color: '#ff6b5a' },
];
const RAIDER_NAMES = ['野人斥候', '野人猎手', '野人战士', '野人狂徒', '野人头目'];
/* v0.38：普通野人分工——斥候快而脆、壮汉慢而重、普通均衡（第 2 波起混编） */
const RAIDER_ROLES = {
  normal: { n: '野人', hpMul: 1.00, dmgMul: 1.00, speedMul: 1.00, windupMul: 1.00, cdMul: 1.00, radius: 0.30 },
  scout:  { n: '野人斥候', hpMul: 0.74, dmgMul: 0.82, speedMul: 1.26, windupMul: 0.82, cdMul: 0.86, radius: 0.27 },
  brute:  { n: '野人壮汉', hpMul: 1.42, dmgMul: 1.32, speedMul: 0.80, windupMul: 1.25, cdMul: 1.22, radius: 0.35 },
};
const RAID_LOOT_BASE = { cloth: 1, chance: [{ id: 'biscuit', n: 1, p: 0.45 }] };
const RAID_LOOT_ELITE = { iron: 1, cloth: 1, chance: [{ id: 'bandage', n: 1, p: 0.55 }, { id: 'biscuit', n: 1, p: 0.7 }, { id: 'gold', n: 1, p: 0.35 }] };