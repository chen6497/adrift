/* ---------- 睡觉 ----------
 * v0.20：回庇护所睡觉 = 进屋把门关好过夜。
 *   - 屋里 / 3.4 格内有燃着的营火或泥灶：野兽整夜不敢靠近，直接睡到天亮；
 *   - 屋里没火：按 15 游戏秒一次模拟夜间野兽判定，野兽先撞庇护所扣耐久；
 *     庇护所被撞塌的那一刻玩家惊醒，按已睡时长打折结算恢复，并立刻被同一只野兽扑咬；
 *   - 每夜未中则概率翻倍（10%→20%→40%→80%→100%），命中后重置回 10%。
 */
function sleepInShelter(kind, o) {
  const p = G.player;
  // v0.33：野人正在附近嚎叫，没法合眼
  if (typeof hasActiveRaid === 'function' && hasActiveRaid()) {
    toast('野人还在附近嚎叫，现在根本不可能合眼——先击退他们，或跑远甩开再回来睡。', 'warn');
    return;
  }
  const tod = G.gm % 1440;
  let toNext = tod < 360 ? (360 - tod) : (1440 - tod + 360);
  if (toNext < 30) { toast('还不算太晚，再撑一会儿。'); return; }
  const startGm = G.gm, endGm = startGm + toNext;
  ensureBeastState();
  // 在庇护所里关好门：先按整夜时间轴模拟野兽判定
  const sim = (o && SHELTERS[o.t]) ? simulateSleepNight(o, startGm, endGm) : { attacks: [], broke: false };
  const woke = !!sim.broke;
  const actualToNext = woke ? Math.max(1, Math.min(toNext, sim.wakeGm - startGm)) : toNext;
  const rec = actualToNext / toNext;   // 被提前惊醒时，恢复 / 消耗都按睡着的比例算
  const f = 0.55;
  const inBam = kind === 'bamhouse', inHut = kind === 'bamboohut', inStone = kind === 'stonehouse';
  p.hunger = clamp(p.hunger - 0.032 * f * actualToNext, 0, 100);
  p.thirst = clamp(p.thirst - 0.042 * f * actualToNext, 0, 100);
  p.san = clamp(p.san + (inStone ? 48 : inBam ? 44 : inHut ? 38 : 34) * rec, 0, 100);
  p.hp = clamp(p.hp + (inStone ? 30 : inBam ? 26 : inHut ? 20 : 14) * rec, 0, 100);
  p.temp = lerp(p.temp, 36.6, 0.6 * Math.min(1, rec + 0.15));
  p.wet = clamp(p.wet - (inStone ? 65 : inBam ? 55 : inHut ? 40 : 20) * rec, 0, 100);
  addWild(-1.5 * rec, '庇护所安眠', { float: true });
  const nm = (o && SHELTERS[o.t]) ? SHELTERS[o.t].n : '窝棚';
  const hadFire = !!(o && shelterHasFire(o));
  G.gm += actualToNext;
  if (woke) {
    const beast = BEASTS[sim.breakBeast] || BEASTS.wolf;
    // 先移走被撞塌的庇护所并留废墟，再结算这段时间的风损，避免同一座建筑被风再摧毁一次
    destroyShelter(o, 'beast', beast.n);
    tickShelterWeather(actualToNext);
    toast(`${beast.emoji} ${beast.n}撞穿了${nm}！你在夜里被惊醒，门已经被撞开，连滚带爬钻了出来。`, 'warn');
    beastBitePlayer(sim.breakBeast, { wake: true });
    return;
  }
  // 没被撞塌：正常睡到天亮，结算这一觉跨过的风损
  tickShelterWeather(toNext);
  if (sim.attacks.length) {
    toast(`夜里 ${beastsSummary(sim.attacks)} 摸到${nm}外使劲撞门，${nm}硬撑到了天亮——${hadFire ? '' : '屋里没生火，野兽才敢靠这么近。'}`, 'warn');
  }
  const fireTail = hadFire ? '屋里（附近）的火堆一直亮着，野兽没敢靠近。' : '';
  const slMsg = (kind === 'stonehouse' ? '你躺在石木屋厚实的墙里睡了一觉，外面的风再大也像隔了一层，醒来精神饱满。'
    : kind === 'bamhouse' ? '你躺在竹屋的干草铺上，把门闩好，听着外面的海风睡了一觉——这是你在岛上最踏实的一夜。'
    : kind === 'bamboohut' ? '你钻进竹棚、把门关好，在竹竿吱呀声里睡了一觉，风没怎么漏进来。'
    : '你钻进窝棚、把门关好，蜷着睡了一觉，醒来时天已经亮了。') + fireTail;
  toast(slMsg, 'good');
}