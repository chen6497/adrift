/* =========================================================
 * 陨石事件 / 陨石岩 / 金子（v0.35，v0.38 反制改版）
 *   - 不定期、无规律随机触发（间隔在 MIN_GAP ~ MAX_GAP 之间重新随机）
 *   - 落点随机抽在可行走陆地上，仅轻度避开营地（前 8 次尝试避开 4 格），
 *     且 25% 的陨石直接瞄准营地（含庇护所、设施、农田、老秦营地与木筏），
 *     因此陨石仍可能砸到营地 / 庇护所，真正构成威胁
 *   - 7 秒实时预警：HUD 倒计时 + 落点危险圈 + 屏幕边缘箭头（屏幕外也能看见）；
 *     圈内玩家可以用 E 翻滚 / 跑出 5 格外；巨榕、石窟旁能挡住大部分气浪
 *   - 落地瞬间：半径内植被与岩石直接摧毁；普通设施/窝棚 82% 重创；竹棚 62%、
 *     竹屋 45%、石木屋 25%（正中命中石木屋只掉 65%）；落点生成可开采 3 层的陨石岩
 * ========================================================= */
const METEOR_MIN_GAP = 2160;           // v0.40：两次陨石最少间隔 1.5 个游戏日（2160 游戏分钟），不再平均 2.5 分钟一颗
const METEOR_MAX_GAP = 5760;           // 最多间隔 4 个游戏日（5760 游戏分钟）；每次在区间内重新随机
const METEOR_FIRST_MIN = 300;          // 开局第一颗最早 5h
const METEOR_FIRST_MAX = 960;          // 最晚 16h
const METEOR_WARN_SEC = 7.0;           // v0.38：落地前的呼啸预警（7 秒实时秒，够跑出危险圈）
const METEOR_BLAST_R = 4.6;            // 冲击波摧毁植被 / 岩石的半径（格）
const METEOR_STRUCT_R = 2.4;           // 非庇护所建筑直接摧毁半径
const METEOR_SHELTER_R = 3.8;          // 庇护所受创半径
const METEOR_SHELTER_DMG = 0.82;       // 窝棚被命中一次打掉最大耐久的 82%
const METEOR_CAMP_R = 4;               // 普通落点轻度避开营地 4 格（直冲营地分支不受此限）
const METEOR_CAMP_HIT_CHANCE = 0.25;   // v0.40：25% 的陨石直接瞄准营地（真的会砸庇护所 / 设施 / 农田）
const METEOR_HIDE_R = 3.0;             // v0.38：巨榕 / 石窟旁躲气浪的有效半径
const METEOR_ROCK_HITS = 3;            // 陨石岩可开采次数
const METEOR_HURT_R = 3.2;             // 冲击波里玩家最多掉血 36（随距离衰减）
const METEOR_SHELTER_FRAC = { shelter: 0.82, bamboohut: 0.62, bamhouse: 0.45, stonehouse: 0.25 };
const METEOR_SHELTER_DIRECT = { stonehouse: 0.65 }; // 正中落点只有石木屋能扛住一次

const METEOR_PLANTS = {
  palm: 1, tree: 1, bush: 1, grass: 1, vine: 1, mush: 1, fern: 1, flower: 1, bamboo: 1,
  potato: 1, chili: 1, garlic: 1, crop_potato: 1, crop_chili: 1, crop_garlic: 1,
  banana: 1, papaya: 1, herb: 1, hive: 1, pandanus: 1, seagrape: 1, saltgrass: 1,
  glasswort: 1, mangrove: 1, betel: 1, fanpalm: 1, banyan: 1, ironwood: 1, teak: 1,
  fir: 1, oak: 1, birch: 1, willow: 1, bilberry: 1, moss: 1, lichen: 1,
};
const METEOR_STRUCTURES = { campfire: 1, stove: 1, chest: 1, spout: 1, saltpan: 1, rack: 1, trap: 1, snare: 1, cache: 1, raincatcher: 1, spikes: 1 };