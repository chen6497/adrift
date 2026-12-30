/* =========================================================
 * v0.43 随机挑战词条与 7 天速通独立记分
 *   - 词条不锁内容，只改写生存压力与得分倍率
 *   - 7 天速通：救援日固定第 7 天，按得分单独记榜
 * ========================================================= */
const CHALLENGES = {
  none: { n: '标准', d: '不额外加码，按自己的节奏活下去。', scoreMul: 1, flags: {} },
  nofire_night: { n: '无火夜', d: '入夜（18:30~05:00）点不着营火与泥灶；白天要备好熟食和结实的屋顶。', scoreMul: 1.25, flags: { noNightFire: true } },
  meteor_rain: { n: '陨石雨', d: '陨石坠落间隔减半，警报仍是 7 秒；盯紧红圈翻滚或招架。', scoreMul: 1.20, flags: { meteorRain: true } },
  beast_tide: { n: '猛兽潮', d: '夜里野兽更凶、次数更多；第一夜保护仍然有效。', scoreMul: 1.20, flags: { beastTide: true } },
  no_cooked: { n: '禁熟食', d: '营火与泥灶不再烤食物；只能靠生食、风干鱼、饼干和水果撑过去。', scoreMul: 1.30, flags: { no_cooked: true } },
};
const CHALLENGE_ORDER = ['none', 'nofire_night', 'meteor_rain', 'beast_tide', 'no_cooked'];
function challengeObj(id) {
  const def = CHALLENGES[id] || CHALLENGES.none;
  return Object.assign({ id, n: def.n, scoreMul: def.scoreMul }, def.flags);
}
function challengeName(g) {
  return (g && g.challenge && g.challenge.n) || '标准';
}
