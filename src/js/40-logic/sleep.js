/* ---------- 睡觉 ---------- */
function sleepInShelter(kind) {
  const p = G.player;
  const tod = G.gm % 1440;
  let toNext = tod < 360 ? (360 - tod) : (1440 - tod + 360);
  if (toNext < 30) { toast('还不算太晚，再撑一会儿。'); return; }
  const f = 0.55;
  const inCave = kind === 'cave', inBam = kind === 'bamhouse', inHut = kind === 'bamboohut', inStone = kind === 'stonehouse';
  p.hunger = clamp(p.hunger - 0.032 * f * toNext, 0, 100);
  p.thirst = clamp(p.thirst - 0.042 * f * toNext, 0, 100);
  p.san = clamp(p.san + (inCave ? 40 : inStone ? 48 : inBam ? 44 : inHut ? 38 : 34), 0, 100);
  p.hp = clamp(p.hp + (inCave ? 20 : inStone ? 30 : inBam ? 26 : inHut ? 20 : 14), 0, 100);
  p.temp = lerp(p.temp, 36.6, 0.6);
  p.wet = clamp(p.wet - (inCave ? 45 : inStone ? 65 : inBam ? 55 : inHut ? 40 : 20), 0, 100);
  G.gm += toNext;
  // 睡觉跨过的时间同样结算风损（否则一觉醒来棚子还满耐久）
  tickShelterWeather(toNext);
  const slMsg = kind === 'cave' ? '你缩进干燥的洞穴里睡了一觉，浑身暖烘烘的，醒来时天已经亮了。'
    : kind === 'stonehouse' ? '你躺在石木屋厚实的墙里睡了一觉，外面的风再大也像隔了一层，醒来精神饱满。'
    : kind === 'bamhouse' ? '你躺在竹屋的干草铺上，听着外面的海风睡了一觉——这是你在岛上最踏实的一夜。'
    : kind === 'bamboohut' ? '你蜷在竹棚里睡了一觉，竹竿捆得紧实，风没怎么漏进来。'
    : '你蜷在窝棚里睡了一觉，醒来时天已经亮了。';
  toast(slMsg, 'good');
}
