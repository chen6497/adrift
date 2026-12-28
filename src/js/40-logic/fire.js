function findCookable() {
  for (const id in G.inv) { if (G.inv[id] > 0 && ITEMS[id] && ITEMS[id].cook) return id; }
  return null;
}
function cookOne() {
  const raw = findCookable(); if (!raw) { toast('身上没有可以烤的东西。'); return false; }
  const out = ITEMS[raw].cook;
  // 背包 20 格 + 负重上限：烤熟的成品放不下 / 背不动时先不烤，避免成品凭空消失
  const fit = bagFitAfter({ [raw]: 1 }, { [out]: 1 });
  if (!fit.ok) { bagFullNotify(fit.slotOk ? 'weight' : 'slot'); return false; }
  take(raw, 1); give(out, 1);
  if (typeof sfx === 'function') sfx('cook');
  const p = G.player; p.san = clamp(p.san + 2, 0, 100);
  let msg = `烤好了：${ITEMS[ITEMS[raw].cook].n}`;
  if (raw !== 'chili' && raw !== 'garlic') {
    if (has('chili')) { take('chili', 1); p.san = clamp(p.san + 5, 0, 100); msg += '，撒了点野辣椒：香辣开胃（精神 +5）'; }
    else if (has('garlic')) { take('garlic', 1); p.hp = clamp(p.hp + 4, 0, 100); p.hunger = clamp(p.hunger + 4, 0, 100); msg += '，加了野蒜：蒜香四溢（生命 +4 / 饱食 +4）'; }
    else if (has('salt')) { take('salt', 1); p.hunger = clamp(p.hunger + 6, 0, 100); p.thirst = clamp(p.thirst + 5, 0, 100); msg += '，撒了点粗盐：咸鲜提味，还补了把力气（饱食 +6 / 水分 +5）'; }
  }
  toast(msg, 'good');
  if (!G.flags.firstCook) { G.flags.firstCook = true; }
  return true;
}

function lightFire(o) {
  o.lit = true; if (!o.fuel) o.fuel = 70;
  if (!G.flags.firstFire) G.flags.firstFire = true;
  if (typeof sfx === 'function') sfx('ignite');
}
/* v0.41：防雨口径统一——泥灶自带顶；营火/泥灶在任意庇护所 3.2 格内、或千年巨榕树冠下都算有遮挡。
 * 点火判定和燃料消耗共用这一套，不再出现“泥灶/巨榕下点不着、点着后却淋不灭”的矛盾。 */
function fireRainSheltered(o) {
  if (!o) return false;
  if (o.t === 'stove') return true;
  const x = o.x + 0.5, y = o.y + 0.5;
  return nearShelter(x, y, 3.2) || nearGreatBanyan(x, y, GREAT_BANYAN_RAIN_R);
}
function fireBurnLoss(o, wx) {
  let loss = o.t === 'stove' ? 0.10 : 0.16;
  const rain = wx === 'rain' || wx === 'storm';
  if (rain && !fireRainSheltered(o)) loss = wx === 'storm' ? 3.0 : 2.0;
  return loss;
}
function fireWetOut(o, wx) {
  return (wx === 'rain' || wx === 'storm') && !fireRainSheltered(o);
}
function burnLitFire(o, dg, wx, quiet) {
  if (!o || !o.lit || !(dg > 0)) return false;
  const wet = fireWetOut(o, wx);
  o.fuel -= fireBurnLoss(o, wx) * dg;
  if (o.fuel > 0) return false;
  const nm = o.t === 'stove' ? '泥灶' : '营火';
  o.lit = false; o.fuel = 0;
  if (!quiet) toast(wet ? `雨水把${nm}浇灭了。` : `${nm}烧完了。`, 'warn');
  return true;
}
function tryLightFire(o) {
  const wx = G.weather.type;
  const raining = (wx === 'rain' || wx === 'storm') && !fireRainSheltered(o);
  if (raining) { toast('雨水会浇灭露天的火：把营火搭在窝棚/竹棚/房屋旁或巨榕树冠下，或者改用有顶的泥灶。', 'warn'); return; }
  if (G.lighterFuel > 0) {
    G.lighterFuel = Math.max(0, G.lighterFuel - 4);
    lightFire(o); toast('咔哒——营火点着了。', 'good'); return;
  }
  if (has('torch')) { lightFire(o); toast('用火把引燃了营火。', 'good'); return; }
  if (has('firestarter')) {
    const tinder = ['grass', 'leaf', 'twig', 'moss', 'birchbark', 'pine', 'feather'].find(id => has(id)) || null;
    if (tinder) {
      take(tinder, 1);
      const c = 0.85 + (G.perk.fire || 0);
      if (rnd() < c) { lightFire(o); toast(`镁棒在引火物上一刮——火星四溅，${ITEMS[tinder].n}呼地着了！`, 'good'); }
      else toast(`镁棒刮出了火星，可惜引火物不够干，浪费了一把${ITEMS[tinder].n}。`, 'warn');
      return;
    }
  }
  if (has('flint') && has('grass')) {
    take('grass', 1);
    const c = 0.62 + (G.perk.fire || 0);
    if (rnd() < c) { lightFire(o); toast('燧石迸出火星，干草着了！', 'good'); }
    else toast('火星没留住，干草浪费了一把。', 'warn');
    return;
  }
  if (has('wood') && has('twig')) {
    take('twig', 1);
    const c = 0.4 + (G.perk.fire || 0);
    if (rnd() < c) { lightFire(o); toast('搓了老半天，终于钻出火来了！', 'good'); }
    else toast('手都搓红了，还是没点着。', 'warn');
    return;
  }
  if (has('firestarter')) { toast('有镁棒，但缺引火物：去割点干草 / 捡片棕榈叶 / 折根树枝。', 'warn'); return; }
  toast('没有火源。需要：打火机 / 火把 / 燧石+干草 / 木材+树枝。', 'warn');
}
