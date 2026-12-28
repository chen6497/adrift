/* =========================================================
 * 陨石事件 / 陨石岩 / 金子（v0.35）
 *   - 不定期、无规律随机触发（间隔在 MIN_GAP ~ MAX_GAP 之间重新随机）
 *   - 落点在全岛可行走陆地中随机抽取（不挑玩家附近，也不避开营地）
 *   - 落地瞬间：半径内的植被与岩石直接摧毁、玩家自建的设施/庇护所重创或摧毁
 *   - 落点生成一块可开采 3 层的「陨石岩」，每层产出石料 + 燧石 + 新素材「金子」
 * ========================================================= */
const METEOR_MIN_GAP = 480;            // 两次陨石最少间隔（游戏分钟，8h）
const METEOR_MAX_GAP = 1320;           // 最多间隔（22h）；每次在区间内重新随机
const METEOR_FIRST_MIN = 300;          // 开局第一颗最早 5h
const METEOR_FIRST_MAX = 960;          // 最晚 16h
const METEOR_WARN_SEC = 2.6;           // 落地前的呼啸预警（受倍速影响的实时秒）
const METEOR_BLAST_R = 4.6;            // 冲击波摧毁植被 / 岩石的半径（格）
const METEOR_STRUCT_R = 2.4;           // 非庇护所建筑直接摧毁半径
const METEOR_SHELTER_R = 3.8;          // 庇护所受创半径
const METEOR_SHELTER_DMG = 0.82;       // 命中庇护所一次打掉最大耐久的 82%（>=82% 即大概率坍塌）
const METEOR_ROCK_HITS = 3;            // 陨石岩可开采次数
const METEOR_HURT_R = 3.2;             // 冲击波里玩家最多掉血 36（随距离衰减）

const METEOR_PLANTS = {
  palm: 1, tree: 1, bush: 1, grass: 1, vine: 1, mush: 1, fern: 1, flower: 1, bamboo: 1,
  potato: 1, chili: 1, garlic: 1, crop_potato: 1, crop_chili: 1, crop_garlic: 1,
  banana: 1, papaya: 1, herb: 1, hive: 1, pandanus: 1, seagrape: 1, saltgrass: 1,
  glasswort: 1, mangrove: 1, betel: 1, fanpalm: 1, banyan: 1, ironwood: 1, teak: 1,
  fir: 1, oak: 1, birch: 1, willow: 1, bilberry: 1, moss: 1, lichen: 1,
};
const METEOR_STRUCTURES = { campfire: 1, stove: 1, chest: 1, spout: 1, saltpan: 1, rack: 1, trap: 1, snare: 1, cache: 1 };