/* 元存档：生存点 / 解锁 / 图鉴 / 首次成就 */
/* ---------- 元存档（生存点 / 解锁 / 图鉴） ---------- */
const META_KEY = 'hdsq_meta_v1', SAVE_KEY = 'hdsq_save_v1';
let META = null;
function loadMeta() {
  try { META = JSON.parse(localStorage.getItem(META_KEY) || 'null'); } catch (e) { META = null; }
  if (!META || typeof META !== 'object') META = {};
  META.pts = META.pts || 0;
  META.items = META.items || [];
  META.chars = META.chars || ['survivor'];
  META.endings = META.endings || {};
  META.stats = META.stats || { games: 0, bestDay: 0, totalDays: 0 };
  META.firsts = META.firsts || {};
  META.scores = META.scores || { sprint7: [] };
  if (!Array.isArray(META.scores.sprint7)) META.scores.sprint7 = [];
}
function saveMeta() { try { localStorage.setItem(META_KEY, JSON.stringify(META)); } catch (e) { } }

/* 首次成就 */
const FIRSTS = {
  survive3: { n: '活过第 3 天', pts: 5 },
  survive7: { n: '活过第 7 天', pts: 8 },
  firstFire: { n: '第一次点燃营火', pts: 4 },
  firstCook: { n: '第一次烤熟食物', pts: 3 },
  firstShelter: { n: '第一次搭起窝棚', pts: 5 },
  firstCave: { n: '第一次凿开山体石窟', pts: 6 },
  firstCrop: { n: '第一次种下作物', pts: 4 },
  firstTide: { n: '第一次赶海（退潮捡海鲜）', pts: 4 },
  firstSalt: { n: '第一次晒出海盐', pts: 5 },
  firstTrap: { n: '竹鱼笼第一次有收获', pts: 4 },
  firstRescue: { n: '第一次获救回家', pts: 10 },
  firstRaft: { n: '第一次造木筏离岛', pts: 10 },
};
