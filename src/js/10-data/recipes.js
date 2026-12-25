/* 配方表：out 以 __ 开头表示可放置的物件，其余为产物物品 id */
/* ---------- 配方 ---------- */
const RECIPES = [
  { id: 'axe',      out: 'axe',      need: { wood: 1, stone: 1, vine: 1 }, d: '砍伐乔木，获得更多木材' },
  { id: 'pick',     out: 'pick',     need: { wood: 1, stone: 2, vine: 1 }, d: '开采岩石，获得石块和燧石' },
  { id: 'rope',     out: 'rope',     need: { vine: 2 },                     d: '结实的绳子' },
  { id: 'torch',    out: 'torch',    need: { twig: 1, grass: 1 },           d: '随身照明，也可充当火源' },
  { id: 'campfire', out: '__campfire', need: { wood: 2, grass: 3 },         d: '在面前建营火：照明、取暖、烹饪' },
  { id: 'shelter',  out: '__shelter',  need: { wood: 4, grass: 6, leaf: 2 }, d: 'Lv.1 窝棚：避雨、睡觉；小风就会磨损，大风容易塌' },
  { id: 'bamboohut', out: '__bamboohut', need: { bamboo: 5, leaf: 2, vine: 2 }, d: 'Lv.2 竹棚：竹竿作骨、茅草盖顶；比窝棚更抗风' },
  { id: 'plant_potato', out: '__crop_potato', need: { potato: 1 }, d: '把野土豆种在面前：约 12 小时后可收 2~3 个，能一直种下去' },
  { id: 'plant_chili',  out: '__crop_chili',  need: { chili: 1 },  d: '种下野辣椒：约 9 小时后可反复采收' },
  { id: 'plant_garlic', out: '__crop_garlic', need: { garlic: 1 }, d: '种下野蒜：约 9 小时后可反复采收' },
  { id: 'cup',     out: 'cup',     need: { bamboo: 1 },                    d: '竹杯：盛一杯干净水带走，水塘/竹槽边自动装满' },
  { id: 'spear',   out: 'spear',   need: { bamboo: 2, vine: 1 },           d: '竹矛：抓鱼必中且一次两条' },
  { id: 'spout',   out: '__spout', need: { bamboo: 2, mud: 1 },            d: '引水竹槽：建在水塘 3 格内，随时接过滤后的清水' },
  { id: 'saltpan', out: '__saltpan', need: { bamboo: 2, mud: 2 },          d: '晒盐池：建在沙滩上，晴天日晒约 7 个晴小时收 1~2 份粗盐' },
  { id: 'rack',    out: '__rack',  need: { bamboo: 3, vine: 2 },           d: '风干架：把生鱼挂上去，约 5 小时风干成耐放的口粮' },
  { id: 'trap',    out: '__trap',  need: { bamboo: 3, vine: 1 },           d: '竹鱼笼：放进浅海里，每次退潮有概率笼到鱼虾蟹' },
  { id: 'snare',   out: '__snare', need: { vine: 2, twig: 2 },             d: '套索陷阱：下在草地/丛林里，不定时能套到野兔' },
  { id: 'stove',   out: '__stove', need: { mud: 3, stone: 2 },             d: '泥灶：省柴、挡风；点着后一次能烤 2 份食物' },
  { id: 'bamhouse', out: '__bamhouse', need: { bamboo: 8, mud: 4, grass: 4, vine: 2 }, d: 'Lv.3 竹屋：竹骨泥墙草顶；小风无损，中风慢磨，睡觉恢复更多' },
  { id: 'stonehouse', out: '__stonehouse', need: { hardwood: 6, stone: 8, mud: 6, rope: 2 }, d: 'Lv.4 石木屋：硬木为梁、石块砌墙（高级材料，独立新建，不在旧棚上叠材料）；只有大风才磨得动它' },
];
