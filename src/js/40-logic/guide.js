/* =========================================================
 * v0.38 生存指引任务链（HUD 左侧引导卡 + 方向箭头）
 *   不强制、不锁进度，只告诉新手「下一步最值得做什么」。
 * ========================================================= */
function guideNearestObj(tList, maxR) {
  if (!G || !G.player) return null;
  const p = G.player, lim = maxR || 60;
  let best = null, bd = 1e9;
  const arr = (maxR && typeof getNearbyObjs === 'function') ? getNearbyObjs(G, p.x, p.y, maxR) : G.objs;
  for (const o of arr) {
    if (tList.indexOf(o.t) < 0) continue;
    if (o.avail === false) continue;
    const d = Math.hypot(o.x + 0.5 - p.x, o.y + 0.5 - p.y);
    if (d > lim) continue;
    if (d < bd) { bd = d; best = o; }
  }
  return best;
}
/* v0.42：指引卡由 HUD 每 0.1 秒调用一次，而终局的「木筏落点」要扫整张地图
 * （巨型岛 1400×1400 → 约 49 万格），补给箱 / 老秦营地还要各扫一遍全部物件。
 * 这些目标位置不会在 1 秒内变化，按「世界实例 + 时间 + 玩家位移」做只读结果缓存：
 * 最坏每秒算一次，常规路径只算字符串，玩法与箭头指向完全不变。 */
const GUIDE_CACHE = { world: null, at: -1e9, x: -1e9, y: -1e9, vals: Object.create(null) };
function guideCached(key, fn) {
  const c = GUIDE_CACHE;
  const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
  const p = G && G.player;
  const moved = p ? Math.abs(p.x - c.x) + Math.abs(p.y - c.y) : 1e9;
  if (c.world !== G || now - c.at > 1400 || moved > 6) {
    c.world = G; c.at = now; c.x = p ? p.x : 0; c.y = p ? p.y : 0;
    c.vals = Object.create(null);
  }
  if (!(key in c.vals)) c.vals[key] = fn();
  return c.vals[key];
}
/* 可烤食材清单是常量，原来每次刷 HUD 都重新拼一次数组 */
const GUIDE_RAW_FOOD = ['fish_raw', 'crab', 'shrimp', 'shell', 'mushroom', 'coconut', 'potato', 'banana', 'rabbit', 'berry', 'pandan', 'glasswort', 'seaweed', 'acorn', 'turtle_egg', 'barnacle']
  .concat(Object.keys(ITEMS)).filter((id, i, arr) => arr.indexOf(id) === i && ITEMS[id] && ITEMS[id].k === 'food' && ITEMS[id].cook);

function guideArrow(tx, ty) {
  const p = G.player;
  const dx = tx - p.x, dy = ty - p.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 1.6) return { arrow: '●', dist: 0, text: '就在附近' };
  const sx = dx - dy, sy = (dx + dy) * 0.5;
  const ang = Math.atan2(sy, sx);
  const arrows = ['→', '↘', '↓', '↙', '←', '↖', '↑', '↗'];
  const idx = ((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8;
  return { arrow: arrows[idx], dist: Math.round(dist), text: `约 ${Math.round(dist)} 格` };
}
function guideHasAxe() {
  return typeof has === 'function' && (has('axe') || has('iron_axe') || has('gold_axe'));
}
function guideWoodTargets() {
  // 没有斧头时只有沙滩浮木（drift）能给木材；摇椰子树只掉椰子和棕榈叶，不能误导新手
  return guideHasAxe() ? ['drift', 'tree'] : ['drift'];
}
const GUIDE_TOTAL = 11;
function findGuideStep() {
  const f = G.flags || {};
  // 1. 第一堆火
  if (!f.firstFire) {
    let target = null, desc = '割草、捡浮木，按 C 做营火，靠近按 F 用镁棒点燃。';
    if (invCount('grass') < 3) { target = guideNearestObj(['grass'], 45); if (target) desc = `还差 ${3 - invCount('grass')} 把干草：去割草丛（按 F）。`; }
    else if (invCount('wood') < 2) {
      target = guideNearestObj(guideWoodTargets(), 60);
      if (target) desc = target.t === 'drift'
        ? `还差 ${2 - invCount('wood')} 份木材：去沙滩捡浮木（每块 1~2 份木材，按 F）。`
        : `还差 ${2 - invCount('wood')} 份木材：用斧头砍乔木（按 F）。`;
    }
    else desc = '材料齐了：按 C 打开制作，做「营火」放在面前，再按 F 点燃。';
    return { n: 1, total: GUIDE_TOTAL, key: 'firstFire', title: '生起第一堆火', desc, target, done: false };
  }
  // 2. 第一座庇护所
  if (!f.firstShelter) {
    const need = { wood: 4, grass: 6, leaf: 2 };
    const missing = [];
    for (const k in need) { const lack = need[k] - invCount(k); if (lack > 0) missing.push(`${ITEMS[k].n}×${lack}`); }
    let target = null;
    if (missing.length) {
      const woodT = invCount('wood') < 4 ? guideWoodTargets() : [];
      target = guideNearestObj(woodT.concat(['grass', 'pandanus', 'palm']), 50);
    }
    const desc = missing.length
      ? `天黑前要有屋顶：窝棚还差 ${missing.slice(0, 3).join('、')}${missing.length > 3 ? ' 等' : ''}。`
      : '材料齐了：按 C 做「窝棚」放在营火旁，按 F 查看，入夜后可睡觉。';
    return { n: 2, total: GUIDE_TOTAL, key: 'firstShelter', title: '搭一座庇护所', desc, target, done: false };
  }
  // 3. 吃第一顿熟食
  if (!f.firstCook) {
    let fire = guideNearestObj(['campfire', 'stove'], 36);
    const litFire = (fire && fire.lit) ? fire : guideCached('litFire', () => G.objs.find(o => (o.t === 'campfire' || o.t === 'stove') && o.lit) || null);
    let rawOwned = GUIDE_RAW_FOOD.find(id => invCount(id) > 0);
    let target = litFire || fire;
    let desc = '带着一份能烤的食物到燃着的营火/泥灶旁按 F 烤熟（生食涨野性还容易生病）。';
    if (!rawOwned) {
      // 只挑真的会掉可烤食材的物件；去掉不存在/不能烤的 coconut、pond、grass，补上 fish
      target = guideNearestObj(['bush', 'palm', 'banana', 'fish', 'potato', 'crab', 'shrimp', 'shell'], 36);
      desc = '先找点能烤的东西：浆果丛、椰子树、香蕉丛、鱼群、野土豆或退潮的滩涂都行。';
    } else if (litFire) {
      target = litFire;
      desc = `你身上有${ITEMS[rawOwned].n}：走到营火旁按 F 烤熟它，熟食更顶饿、还能压野性。`;
    } else if (fire) {
      desc = `营火现在没点着：先走到营火旁按 F 生火/添柴，点着后再按 F 烤熟身上的${ITEMS[rawOwned].n}。`;
    } else {
      desc = `身上有${ITEMS[rawOwned].n}，但附近没有营火：按 C 做一堆营火，点着后再烤。`;
    }
    return { n: 3, total: GUIDE_TOTAL, key: 'firstCook', title: '吃一口热食', desc, target, done: false };
  }
  // 4. 千年巨榕
  if (!f.foundBanyan) {
    return { n: 4, total: GUIDE_TOTAL, key: 'foundBanyan', title: '去岛心看千年巨榕', desc: '岛中央有一棵巨榕：白天遮阴、雨天挡雨，按 F 可在树下歇脚静心（精神 +14，野性 -2）。', target: G.greatBanyan || null, done: false };
  }
  // 5. 岩山石窟
  if (!f.foundMountain) {
    const cave = guideCached('cave', () => guideNearestObj(['cave'], 9999));
    return { n: 5, total: GUIDE_TOTAL, key: 'foundMountain', title: '去岩山探石窟', desc: '岛中央岩山藏着 2~3 处可凿的石窟，带上石镐去凿开能翻出石料、绳索与铁片。', target: cave, done: false };
  }
  // 6. 遇难者补给箱（先找到 2 个，剩下靠老秦指路或自己探索）
  const total = G.cacheTotal || 0, got = f.cachesFound || 0;
  if (total && got < Math.min(total, 2)) {
    const best = guideCached('cache', () => {
      let b = null, bd = 1e9;
      for (const o of G.objs) {
        if (o.t !== 'cache' || o.looted) continue;
        const d = Math.hypot(o.x - G.player.x, o.y - G.player.y);
        if (d < bd) { bd = d; b = o; }
      }
      return b;
    });
    return { n: 6, total: GUIDE_TOTAL, key: 'caches', title: `搜遇难者补给箱 ${got}/${total}`, desc: '岛上散落着前人留下的铁皮补给箱：按 F 撬开，能拿到干粮、破布、铁片与手写线索。', target: best, done: false };
  }
  // 7. 认识漂流者老秦
  if (!f.npcMet) {
    const npc = guideCached('npc', () => G.objs.find(o => o.t === 'npc_camp') || null);
    return { n: 7, total: GUIDE_TOTAL, key: 'npc', title: '找到漂流者老秦', desc: '岛的另一头住着老秦。找到他的营地按 F 交谈：能听故事、交换补给、打听补给箱位置，还能分他熟食守住人性。', target: npc, done: false };
  }
  // 8. 迎战第一波野人或主动离岛
  if (!(f.raidWins > 0 || dayOf(G) > 6 || f.rafted || G.over)) {
    return { n: 8, total: GUIDE_TOTAL, key: 'firstRaid', title: '守住第一波野人（第 6 天黄昏）', desc: '6 天后黄昏 17:00 会有野人来袭：16:00 预警。提前备好武器、营火和尖刺拒马，别让他们砸了庇护所。', target: null, done: false };
  }
  /* v0.43 三段式目标层：8 步新手引导之后，第 6~15 天 / 16~30 天各有奔头 */
  const day = dayOf(G);
  if (day < 16) {
    const hasIron = has('iron_axe') || has('iron_spear') || has('iron_pick');
    const hasSpikes = (G.objs || []).some(o => o.t === 'spikes' && o.id >= 0);
    const lowShelter = (G._shelterObjs || G.objs || []).some(o => SHELTERS[o.t] && SHELTERS[o.t].lv <= 1);
    let target = null, desc = '';
    if (!hasIron) {
      target = guideCached('ironSrc', () => guideNearestObj(['cave', 'cache', 'wreck'], 9999));
      desc = '凿石窟、翻补给箱、打精英野人拿铁片×2 + 绳索×1，按 C 做出第一件铁器；铁器之后战斗才有来有回。';
    } else if (!hasSpikes) {
      desc = '按 C 在营地外立一座尖刺拒马（木材×3 竹竿×3 绳索×1）：野人靠近会被刺伤击退，夜兽也会绕道。';
    } else if (lowShelter) {
      target = guideCached('lowShelter', () => (G._shelterObjs || G.objs || []).find(o => SHELTERS[o.t] && SHELTERS[o.t].lv <= 1) || null);
      desc = '站在窝棚旁按 Y，可原址升级成竹棚（不必拆掉重造），挡寒 +6、更抗风；再攒料升竹屋、石木屋。';
    } else {
      desc = '营地已有铁器、拒马和结实屋顶。准备迎接第 12 天黄昏的野人，并去认识老秦接每日委托。';
      target = guideCached('npc', () => G.objs.find(o => o.t === 'npc_camp') || null);
    }
    return { n: 9, total: GUIDE_TOTAL, key: 'stage2', title: '第 6~15 天 · 稳住营地与铁器', desc, target, done: false };
  }
  const qinDone = (typeof qinTaskProgress === 'function') ? qinTaskProgress() : { step: f.qinStep || 0, total: 6 };
  if (qinDone.step < qinDone.total && !f.filterBlueprint) {
    const npc = guideCached('npc', () => G.objs.find(o => o.t === 'npc_camp') || null);
    return { n: 10, total: GUIDE_TOTAL, key: 'stage3', title: `第 16~30 天 · 老秦的委托 ${qinDone.step}/${qinDone.total}`, desc: '每天给老秦带一份他点名的物资。做完一整系列，他会交给你「海水过滤器蓝图」——海晶滤芯要去打岩山北面的潮脊巨兽。', target: npc, done: false };
  }
  if (f.filterBlueprint && !f.builtFilter) {
    const boss = guideCached('boss', () => G.objs.find(o => o.t === 'boss') || null);
    return { n: 10, total: GUIDE_TOTAL, key: 'stage3b', title: '打潮脊巨兽 · 造海水过滤器', desc: '带着好武器去岩山北面的礁石滩击败「潮脊巨兽」，拿到海晶滤芯；再在靠海沙滩按 C 建造海水过滤器，以后不愁干净水。', target: boss, done: false };
  }
  // 终局目标
  if (G.rescueDay > 0) {
    const raftSpot = guideFindRaftSpot();
    return { n: 11, total: GUIDE_TOTAL, key: 'endgame', title: '撑到救援日，或造木筏离岛', desc: '两条路：救援日当天 09:00 在燃着的火堆旁等船；错过也没关系，还能按 C 造木筏推筏出海，或继续无限求生。', target: raftSpot, done: false };
  }
  return { n: 11, total: GUIDE_TOTAL, key: 'endgame', title: f.missedRescue ? '错过救援 · 自己找出路' : '自由求生', desc: '救援船已经走了，但你还能造木筏离岛、完成老秦的委托，或一直活到第 60 天成为岛之主人。', target: guideFindRaftSpot(), done: true };
}
function guideFindRaftSpot() {
  return guideCached('raftSpot', () => {
    if (!G || !G.player) return null;
    const p = G.player;
    for (const o of G.objs) if (o.t === 'raft') return o;   // 木筏已造好就直接指过去（原来 some + find 扫两遍）
    let best = null, bd = 1e9;
    for (let y = 1; y < G.size - 1; y += 2) for (let x = 1; x < G.size - 1; x += 2) {
      if (G.map[y * G.size + x] !== T.SAND) continue;
      let nearSea = false;
      for (let dy = -2; dy <= 2 && !nearSea; dy++) for (let dx = -2; dx <= 2; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= G.size || ny >= G.size) continue;
        if (G.map[ny * G.size + nx] === T.SHALLOW) { nearSea = true; break; }
      }
      if (!nearSea) continue;
      const d = Math.hypot(x - p.x, y - p.y);
      if (d < bd) { bd = d; best = { x, y }; }
    }
    return best;
  });
}
let GUIDE_LAYOUT_AT = -1e9;
function updateGuideCard() {
  if (!G) return;
  const card = $('guideCard'); if (!card) return;
  // v0.40：窄屏下提示条会盖住指引卡——按提示条实际底边动态下移。
  // v0.42：getBoundingClientRect 会强制回流，原来每 0.1 秒测两次；节流到 0.25 秒一次。
  const nowL = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
  if (nowL - GUIDE_LAYOUT_AT > 250) {
    GUIDE_LAYOUT_AT = nowL;
    card.style.top = '';
    const toasts = $('toasts');
    if (toasts) {
      const tb = toasts.getBoundingClientRect(), cb = card.getBoundingClientRect();
      if (tb.height > 0 && tb.bottom + 6 > cb.top && tb.left < cb.right + 8) {
        const host = card.offsetParent || card.parentElement;
        const hb = host ? host.getBoundingClientRect() : { top: 0 };
        card.style.top = Math.round(tb.bottom + 8 - hb.top) + 'px';
      }
    }
  }
  const step = findGuideStep();
  let arrowHtml = '';
  if (step.target) {
    const tx = step.target.x + (step.target.t ? 0.5 : 0), ty = step.target.y + (step.target.t ? 0.5 : 0);
    const a = guideArrow(tx, ty);
    arrowHtml = `<div class="gArrow"><i>${a.arrow}</i>${a.text}</div>`;
  }
  const sig = step.n + '|' + step.title + '|' + step.desc + '|' + arrowHtml;
  if (G._guideSig === sig) return;
  G._guideSig = sig;
  card.classList.toggle('done', !!step.done);
  card.innerHTML = `<div class="gStep">生存指引 ${step.n}/${step.total}</div><div class="gTitle">${step.title}</div><div class="gDesc">${step.desc}</div>${arrowHtml}`;
}