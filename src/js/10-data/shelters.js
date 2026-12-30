/* =========================================================
 * 庇护所等级表 + 风力/风灾配置（v0.19）
 *
 * 庇护所不再“往旧棚子上堆材料升级”，而是每一级都有完整独立的建造配方：
 * 材料凑齐、选一块空地，直接盖出对应等级的新庇护所（等级越高、材料越难得）。
 *   人为拆除：站在旁边按 X，返还约 60% 材料（留在原地成废墟，按 F 回收）
 *   自然摧毁：大风 / 暴风雨把耐久磨到 0，返还约 45% 材料（同样留废墟，按 F 回收）
 *
 * 字段说明：
 *   lv       等级（1 最低）
 *   dur      耐久上限
 *   resist   抗风系数：实际风损 = 风力基础伤害 × resist
 *   minWind  会被这种天气伤到的最低风力档位：1 小风 / 2 中风 / 3 大风（9 = 不吃风损）
 *   mats     完整建造材料（与 recipes.js 中一致，用于计算摧毁返还）
 * ========================================================= */
const SHELTERS = {
  shelter: {
    lv: 1, n: '窝棚', dur: 100, resist: 1.00, minWind: 1, warm: 4,
    mats: { wood: 4, grass: 6, leaf: 2 },
    d: '树枝茅草搭的简易窝棚。能遮雨、挡一点寒（体感 +4）、能睡觉（精神 +34）；小风就开始掉渣，大风一天都扛不住。',
  },
  bamboohut: {
    lv: 2, n: '竹棚', dur: 170, resist: 0.60, minWind: 1, warm: 6,
    mats: { bamboo: 5, leaf: 2, vine: 2 },
    d: '竹竿作骨、茅草盖顶。体感 +6，睡觉精神 +38，小屋轻微安神；比窝棚结实一截，小风只掉一点耐久。',
  },
  bamhouse: {
    lv: 3, n: '竹屋', dur: 280, resist: 0.32, minWind: 2, warm: 9,
    mats: { bamboo: 8, mud: 4, grass: 4, vine: 2 },
    d: '竹骨泥墙草顶。体感 +9；睡觉精神 +44；屋内防潮，潮湿消退更快、安神效果更好；小风纹丝不动。',
  },
  stonehouse: {
    lv: 4, n: '石木屋', dur: 460, resist: 0.12, minWind: 3, warm: 12,
    mats: { hardwood: 6, stone: 8, mud: 6, rope: 2 },
    d: '硬木为梁、石块砌墙、湿泥勾缝。体感 +12；睡觉精神 +48；屋内最干燥、安神最强；只在大风天里轻微受损，最抗陨石。',
  },
};
/* v0.43：原址升级的差额材料（不必拆掉重造，旧屋的木竹骨架继续用） */
const SHELTER_UPGRADES = {
  shelter: { to: 'bamboohut', need: { bamboo: 5, vine: 2 } },
  bamboohut: { to: 'bamhouse', need: { bamboo: 3, mud: 4, grass: 4 } },
  bamhouse: { to: 'stonehouse', need: { hardwood: 6, stone: 8, mud: 2, rope: 2 } },
};

/* 风力档位：0 无风 / 1 小风 / 2 中风 / 3 大风 */
const WIND_NAMES = ['无风', '小风', '中风', '大风'];
/* 每一现实「游戏小时」对 resist=1.0 庇护所造成的基础风损（耐久点） */
const WIND_DMG_PER_HR = [0, 0.35, 1.6, 5.2];
/* 植物摆动速率 / 幅度：无风完全静止并回正，小 / 中 / 大风的摆动幅度和快慢逐档拉开 */
const WIND_ANIM_RATE = [0, 0.62, 1.0, 1.5];
const WIND_ANIM_AMP = [0, 0.42, 0.88, 1.75];
/* 每档风力下飘叶 / 风线的数量（纯氛围） */
const WIND_PARTICLE_CNT = [0, 10, 24, 46];