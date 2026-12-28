/* 难度（五轴） / 轴文案 / 角色 */
/* ---------- 难度（五轴） ---------- */
const DIFFS = {
  tourist: {
    n: '游客', mult: 0.5, slots: 3, cognition: 'exact', fire: 'lighter', env: 0.6, sick: 0.6,
    kit: ['watch', 'lighter', 'firestarter', 'knife', 'water_bottle', 'biscuit'], lighterFuel: 100,
    d: '带表、带打火机和镁棒、带军刀，知道救援准确日期。适合先熟悉这座岛。',
  },
  survivor: {
    n: '幸存者', mult: 1, slots: 2, cognition: 'coarse', fire: 'lighter', env: 1, sick: 1,
    kit: ['lighter', 'firestarter', 'water_bottle', 'tarp', 'biscuit'], lighterFuel: 35,
    d: '一只快没油的打火机、一根镁棒、几件湿透的随身物品。知道大概日子，时间要自己记。',
  },
  wild: {
    n: '荒野', mult: 1.5, slots: 1, cognition: 'coarse', fire: 'manual', env: 1, sick: 1.15,
    kit: ['coin', 'firestarter'], lighterFuel: 0,
    d: '没有表、没有打火机，只有一根镁棒和一枚硬币：看太阳判断时段，天数自己刻棍子记，生火得自己找引火物。',
  },
  hell: {
    n: '绝境', mult: 2.2, slots: 0, cognition: 'blind', fire: 'manual', env: 1.5, sick: 1.5,
    kit: ['firestarter'], lighterFuel: 0,
    d: '除了口袋里一根镁棒一无所有。连现在是几点都判断不了，救援日完全未知。风暴更凶，野兽更多，精神也掉得更快。',
  },
};
const AXIS_LABEL = {
  exact: '精确（有手表，分秒不差）', coarse: '粗略（靠天光，天数要自己刻）', blind: '完全未知（连白天黑夜都要猜）',
  lighter: '一键点火（打火机）', manual: '镁棒擦火（需干草/落叶/树枝引火）',
};

/* ---------- 角色 ---------- */
const CHARS = {
  survivor:  { n: '幸存者', price: 0,  d: '各方面均衡的普通人。', perk: {} },
  fisherman: { n: '渔民',   price: 40, d: '抓鱼必成功且双倍收获，抓鱼和采集食物更快。', perk: { fish: 2, fishDur: 0.5 } },
  doctor:    { n: '医生',   price: 50, d: '生病的概率减半，急救包效果翻倍，病好得更快。', perk: { sick: 0.5, med: 2 } },
  engineer:  { n: '工程师', price: 50, d: '搭建营火、窝棚少用 1 份木材，生火成功率更高。', perk: { build: -1, fire: 0.25 } },
  radio:     { n: '无线电员', price: 60, d: '开局兜里有一块旧电池：在背包里使用后立刻弄清救援日期，即使已知道日期也会提前一天收到电台预警。', perk: { battery: true } },
};
