/* ---------- 睡觉 ---------- */
function sleepInShelter(kind) {
  const p = G.player;
  const tod = G.gm % 1440;
  let toNext = tod < 360 ? (360 - tod) : (1440 - tod + 360);
  if (toNext < 30) { toast('还不算太晚，再撑一会儿。'); return; }
  const f = 0.55;
  const inCave = kind === 'cave', inBam = kind === 'bamhouse';
  p.hunger = clamp(p.hunger - 0.032 * f * toNext, 0, 100);
  p.thirst = clamp(p.thirst - 0.042 * f * toNext, 0, 100);
  p.san = clamp(p.san + (inCave ? 40 : inBam ? 44 : 34), 0, 100);
  p.hp = clamp(p.hp + (inCave ? 20 : inBam ? 26 : 14), 0, 100);
  p.temp = lerp(p.temp, 36.6, 0.6);
  p.wet = clamp(p.wet - (inCave ? 45 : inBam ? 55 : 20), 0, 100);
  G.gm += toNext;
  const slMsg = kind === 'cave' ? '你缩进干燥的洞穴里睡了一觉，浑身暖烘烘的，醒来时天已经亮了。'
    : kind === 'bamhouse' ? '你躺在竹屋的干草铺上，听着外面的海风睡了一觉——这是你在岛上最踏实的一夜。'
    : '你蜷在窝棚里睡了一觉，醒来时天已经亮了。';
  toast(slMsg, 'good');
}
