/* ---------- 采集动作 → 音效（v0.29） ---------- */
const ACTION_SFX = {
  palm: 'rustle', tree: 'chop', bamboo: 'chop', banyan: 'chop', ironwood: 'chop', teak: 'chop',
  fir: 'chop', birch: 'chop', willow: 'chop', oak: 'chop', betel: 'chop', fanpalm: 'chop',
  pandanus: 'chop', papaya: 'chop', banana: 'chop', mangrove: 'chop',
  rock: 'pick', cave: 'pick', meteorite: 'pick', greatbanyan: 'rustle',
  bush: 'rustle', grass: 'rustle', vine: 'rustle', fern: 'rustle', saltgrass: 'rustle',
  seagrape: 'rustle', herb: 'rustle', flower: 'rustle', seaweed: 'rustle', sargassum: 'rustle',
  mush: 'pickup', potato: 'pickup', chili: 'pickup', garlic: 'pickup', bilberry: 'pickup',
  glasswort: 'pickup', moss: 'pickup', lichen: 'pickup', hive: 'rustle', mudpit: 'pickup',
  flint: 'pickup', drift: 'pickup', shell: 'pickup', crab: 'pickup', shrimp: 'pickup', clam: 'pickup',
  sdead: 'pickup', oyster: 'pickup', barnacle: 'pickup', turtlenest: 'pickup', birdcolony: 'pickup',
  lizard: 'pickup', beetle: 'pickup', ant: 'pickup', hermit: 'pickup', starfish: 'pickup', urchin: 'pickup',
  trap: 'pickup', snare: 'pickup', rack: 'pickup', saltpan: 'pickup',
  fish: 'splash', pond: 'drink', spout: 'drink', wreck: 'rustle', cache: 'chestOpen', exercise: 'swing',
  raft: 'splash', raincatcher: 'drink',
};

/* ---------- 动作可能产出的物品（用于背包 20 格容量闸门） ---------- */
const ACTION_LOOT = {
  palm: ['coconut', 'leaf'], tree: ['wood', 'twig'], bush: ['berry'], grass: ['grass'],
  rock: ['stone', 'flint'], meteorite: ['stone', 'flint', 'gold'], flint: ['flint'], drift: ['wood'], shell: ['shell'], crab: ['crab'],
  shrimp: ['shrimp'], clam: ['shell'], sdead: ['fish_raw'], vine: ['vine'], mush: ['mushroom'],
  fern: ['grass', 'leaf'], cave: ['stone', 'flint', 'rope', 'iron'], bamboo: ['bamboo', 'grass'], potato: ['potato'],
  chili: ['chili'], garlic: ['garlic'], banana: ['banana'], papaya: ['papaya'], herb: ['herb'],
  hive: ['honey'], mudpit: ['mud'], saltpan: ['salt'], snare: ['rabbit'],
  pandanus: ['pandan', 'leaf'], seagrape: ['vine', 'leaf'], saltgrass: ['grass'], glasswort: ['glasswort'],
  mangrove: ['shell'], oyster: ['shell'], barnacle: ['barnacle'], turtlenest: ['turtle_egg'],
  birdcolony: ['guano', 'feather'], betel: ['betel'], fanpalm: ['leaf'], banyan: ['wood', 'vine'],
  ironwood: ['hardwood', 'wood'], teak: ['hardwood', 'wood'], fir: ['wood', 'pine'], oak: ['acorn'],
  birch: ['birchbark', 'twig'], willow: ['twig'], bilberry: ['bilberry'], moss: ['moss'], lichen: ['moss'],
  lizard: ['bait'], beetle: ['bait'], ant: ['bait'], hermit: ['shell'], starfish: ['bait'],
  urchin: ['urchin'], seaweed: ['seaweed'], sargassum: ['seaweed'],
  wreck: ['rope', 'cloth', 'iron', 'biscuit', 'lighter'],
};

/* 钓鱼 / 作物收获的“最大可得”辅助：闸门必须按最大可能产出算，避免消耗了鱼饵 / 肥料后 give 被静默截断 */
function fishCatchMax() {
  let n = 1;
  if (G && G.perk && G.perk.fish) n = Math.max(n, 2);
  if (typeof hasSpear === 'function' && hasSpear()) n = Math.max(n, has('gold_spear') ? 3 : 2);
  if (has('bait')) n = Math.max(1, n) + 1;
  return n;
}
function cropFertId() {
  if (has('guano')) return 'guano';
  if (has('seaweed')) return 'seaweed';
  return null;
}
function cropBaseYieldMax(t) { return t === 'crop_potato' ? 3 : 2; }
function cropItemId(t) { return t === 'crop_potato' ? 'potato' : t === 'crop_chili' ? 'chili' : 'garlic'; }

/* 背包 / 负重闸门（v0.36）：这次动作要给的物品放不下 20 格或会压过负重上限时返回 false（先不动物件，免得白采）
 * 会先消耗随身材料再产出的动作（接水 / 钓鱼 / 收菜 / 烤东西）把“消耗完会腾出的格子和重量”算进去 */
function actionBagGate(o) {
  if (!G || !G.inv || !o) return true;
  G._bagGateWhy = '';
  const t = o.t, used = bagUsed();
  const owned = id => (G.inv[id] || 0) > 0;
  const deny = why => { G._bagGateWhy = why || 'slot'; return false; };
  const fitGain = (gain, need) => {
    const f = bagFitAfter(need || null, gain);
    if (!f.slotOk) return deny('slot');
    if (!f.weightOk) return deny('weight');
    return true;
  };
  // 这些状态下动作不会产出任何新物品，直接放行；作物成熟后虽然 avail=false，但按 growAt 走下面的收获闸门
  if ('avail' in o && !o.avail && t !== 'rack' && !String(t).startsWith('crop_')) return true;
  if (t === 'saltpan' && !o.ready) return true;
  if (t === 'cave' && (!hasPick() || o.dug)) return true;
  if (t === 'raincatcher') {
    const wv = Math.floor(o.water || 0);
    if (wv < 1) return true;
    return fitGain({ cup_w: wv });
  }
  if (t === 'meteorite' && (!hasPick() || !o.avail || !(o.hits > 0))) return true;
  if (t === 'trap' && !o.catch) return true;
  if (t === 'snare' && !o.catch) return true;
  if (t === 'rack' && (!o.slot || G.gm < o.readyAt)) return true;
  if (t === 'wreck' && o.looted) return true;
  if (t === 'cache' && o.looted) return true;
  if (t === 'salt_filter') return Math.floor(o.water || 0) < 1 ? true : fitGain({ cup_w: Math.floor(o.water) });
  if (t === 'dryingrack') return dryingrackReadySlot(o) >= 0 ? fitGain({ fish_dry: 1 }) : true;
  if (t === 'boss') return o.hp <= 0 ? true : fitGain({ seacrystal: 1, iron: 2, stone: 3 });
  if (String(t).startsWith('crop_')) {
    if (G.gm < (o.growAt || 0)) return true;
    const fert = cropFertId();
    return fitGain({ [cropItemId(t)]: cropBaseYieldMax(t) + (fert ? 1 : 0) }, fert ? { [fert]: 1 } : null);
  }
  if (t === 'pond' || t === 'spout') {
    if (t === 'pond' && o.dry) return true;             // 干旱见底：不给水也不给杯
    if (!has('cup')) return true;                       // 没竹杯：只喝水不给东西
    const need = { cup: 1 }; if (t === 'pond' && has('purify')) need.purify = 1;
    return fitGain({ cup_w: 1 }, need);
  }
  if (t === 'fish') {
    return fitGain({ fish_raw: fishCatchMax() }, has('bait') ? { bait: 1 } : null);
  }
  if (t === 'campfire' || t === 'stove') {
    // v0.43：燃料低时 F 会优先添柴（不产新物品），不触发烤肉容量闸门
    if (!o.lit || (o.fuel || 0) < FIRE_LOW_FUEL || typeof findCookable !== 'function') return true;
    const raw = findCookable(); if (!raw) return true;
    const out = ITEMS[raw] && ITEMS[raw].cook;
    if (!out) return true;
    const need = {}; need[raw] = 1;
    if (raw !== 'chili' && raw !== 'garlic') {
      if (has('chili')) need.chili = 1; else if (has('garlic')) need.garlic = 1; else if (has('salt')) need.salt = 1;
    }
    return fitGain({ [out]: 1 }, need);
  }
  // 整批掉落 / 一次回收：必须能整份带走才动手，免得物件给了物品却没装下
  if (t === 'ruin') return fitGain(o.loot || {});
  if (t === 'cache') return fitGain(o.loot || { biscuit: 1, rope: 1, cloth: 1 });
  if (t === 'wreck') {
    const gain = { rope: 1, cloth: 1, iron: 1, biscuit: 1 };
    if (!has('lighter')) gain.lighter = 1;
    return fitGain(gain);
  }
  if (t === 'cave') return fitGain({ stone: 2, flint: 1, rope: 1, iron: 1 });
  if (t === 'meteorite') return fitGain(has('gold_pick') ? { stone: 3, gold: 2, flint: 1 } : { stone: 2, gold: 1, flint: 1 });
  if (t === 'rock') return fitGain(hasPick() ? { stone: has('gold_pick') ? 3 : 2, flint: 1 } : { stone: 1 });
  if (t === 'tree') return fitGain({ wood: has('gold_axe') ? 4 : 3, twig: 1 });
  let ids = null, freed = 0;
  if (t === 'rack') { ids = ['fish_dry']; }
  else if (t === 'trap') { ids = [o.catch]; }
  else if (t === 'crop_potato' || t === 'crop_chili' || t === 'crop_garlic') { ids = [cropItemId(t)]; }
  else if (t === 'birdcolony') { ids = ['guano', 'feather']; }
  else ids = ACTION_LOOT[t] || null;
  if (!ids || !ids.length) return true;
  const need = [];
  for (const id of ids) if (id && ITEMS[id] && !owned(id) && need.indexOf(id) < 0) need.push(id);
  if (used - freed + need.length > BAG_CAP) return deny('slot');
  // 负重：至少装得下主产物 1 份（部分动作一次给多份，不足部分由 give 截断并在提示里说明）
  const prim = ids[0];
  if (prim && ITEMS[prim]) {
    const gain = { [prim]: 1 };
    if (t === 'ironwood' || t === 'teak') { gain.hardwood = 1; gain.wood = 1; }
    const f = bagFitAfter(null, gain);
    if (!f.weightOk) return deny('weight');
  }
  return true;
}

function finishAction(a) {
  const o = a.o, p = G.player;
  const S = G.seedInt;
  // 背包 20 格 / 负重上限检查
  if (!actionBagGate(o)) { bagFullNotify(G._bagGateWhy || 'slot'); G.player.action = null; return; }
  const sf = ACTION_SFX[o.t];
  if (sf && typeof sfx === 'function') sfx(sf);
  switch (o.t) {
    case 'raider': {
      const r = o._r;
      if (r && !r.dead) {
        if (Math.hypot(r.x - p.x, r.y - p.y) <= 2.75) playerAttackRaider(r);
        else { addFloat(p.x, p.y, '扑空', { h: 108, color: '#e6e0c8', size: 20 }); if (typeof sfx === 'function') sfx('swing'); }
      }
      break;
    }
    case 'exercise': {
      p.hunger = clamp(p.hunger - 1.8, 0, 100);
      p.thirst = clamp(p.thirst - 1.8, 0, 100);
      trainMany({ str: 0.035, vit: 0.03, sta: 0.025, agi: 0.012 });
      toast('你做了几组俯卧撑、深蹲和挥拳——力量、体魄和耐力都在慢慢长进。', 'good');
      break;
    }
    case 'palm': {
      if (o.avail) {
        const n = ri(1, 2); give('coconut', n);
        let msg = `摇下来 ${n} 个椰子。`;
        if (rnd() < 0.4) { give('leaf', 1); msg += '还有一片棕榈叶。'; }
        toast(msg, 'good');
        o.avail = false; o.regrow = G.gm + respawnCd(o.t);
      } else toast('这棵树暂时没有椰子了，过阵子再来。');
      break;
    }
    case 'tree': {
      if (o.avail) {
        const goldAxe = has('gold_axe');
        const w = ri(2, 3) + (goldAxe ? 1 : 0);
        give('wood', w);
        let msg = `砍下 ${w} 份木材。`;
        if (goldAxe) msg += '金斧落处干脆利落，多带下一截好料。';
        if (rnd() < 0.6) { give('twig', 1); msg += '还有一根树枝。'; }
        toast(msg, 'good');
        o.avail = false; o.regrow = G.gm + respawnCd(o.t);
      } else toast('只剩树桩了。');
      break;
    }
    case 'bush': {
      if (o.avail) { const n = ri(1, 2); give('berry', n); toast(`采到 ${n} 把浆果。`, 'good'); o.avail = false; o.regrow = G.gm + respawnCd(o.t); }
      else toast('浆果还没长出来。');
      break;
    }
    case 'grass': {
      if (o.avail) { give('grass', 2); toast('割下 2 捆干草。', 'good'); o.avail = false; o.regrow = G.gm + respawnCd(o.t); }
      else toast('草还没长回来。');
      break;
    }
    // v0.35：可无限挖矿的山体矿脉已移除（旧档 quarry 读档时已迁成一次性岩石）
    case 'greatbanyan': {
      G.flags = G.flags || {};
      const wait = 360 - (G.gm - (G.flags.banyanRestAt === undefined ? -99999 : G.flags.banyanRestAt));
      if (wait > 0) {
        toast(`你刚在树荫下歇过脚，还不算累。过 ${fmtDur(wait)} 再回来坐坐吧。`);
        break;
      }
      p.san = clamp(p.san + 14, 0, 100);
      p.thirst = clamp(p.thirst - 5, 0, 100);
      G.flags.banyanRestAt = G.gm;
      addWild(-2, '巨榕静心', { float: true });
      toast('你靠在千年巨榕的气根旁歇了一会儿，听着树叶沙沙响，心慢慢静下来……（精神 +14，水分 -5，野性 -2）', 'good');
      break;
    }
    case 'rock': {
      if (!o.avail) { toast('这块岩石已经被采空了，不会再长出来。'); break; }
      if (hasPick()) {
        const gp = has('gold_pick');
        const nSt = gp ? 3 : 2;
        give('stone', nSt); let m = `敲下 ${nSt} 块石头。`;
        if (rnd() < (gp ? 0.8 : 0.65)) { give('flint', 1); m += '还有一块燧石。'; }
        toast(m + (gp ? '（金镐多敲下 1 块）' : '') + '这块岩石已被采空。', 'good');
        o.avail = false; o.regrow = 0;
      } else {
        if (rnd() < 0.5) { give('stone', 1); toast('徒手掰下 1 块石头。这块岩石已被采空。', 'good'); o.avail = false; o.regrow = 0; }
        else toast('这块石头太大了，徒手搬不动，需要石镐、铁镐或金镐。', 'warn');
      }
      break;
    }
    case 'meteorite': {
      if (!o.avail || !(o.hits > 0)) { toast('这块陨石岩已经被挖空了，只剩焦黑的空壳。'); break; }
      if (!hasPick()) { toast('陨石岩外壳又硬又烫，徒手掰不动——需要石镐、铁镐或金镐。', 'warn'); break; }
      const gp = has('gold_pick');
      const nSt = gp ? 3 : 2;
      const nGold = gp ? 2 : 1;
      give('stone', nSt); give('gold', nGold);
      let m = `从陨石岩里凿下 ${nSt} 块石料和 ${nGold} 粒金子`;
      if (rnd() < (gp ? 0.75 : 0.5)) { give('flint', 1); m += '，还有一块燧石'; }
      o.hits--;
      if (o.hits <= 0) { o.avail = false; o.regrow = 0; m += '。这块陨石岩被彻底挖空了。'; }
      else m += `。岩体里还剩 ${o.hits} 层可挖。`;
      toast(m, 'good');
      break;
    }
    case 'flint': { const n = ri(1, 2); give('flint', n); toast(`捡到 ${n} 块燧石。这块石头要过一阵子才会重新露出来。`, 'good'); scheduleRespawn(o); break; }
    case 'drift': { const n = ri(1, 2); give('wood', n); toast(`扛回浮木，得到 ${n} 份木材。潮水过后沙滩上还会冲来新的。`, 'good'); scheduleRespawn(o); break; }
    case 'shell': { give('shell', 1); toast('捡到一只贝壳。潮水会慢慢把新的贝壳推上岸。', 'good'); scheduleRespawn(o); break; }
    case 'crab': { give('crab', 1); toast('抓住一只搁浅的青蟹，举着钳子还想夹你。', 'good'); G.flags.firstTide = true; removeObj(o); break; }
    case 'shrimp': { const n = ri(1, 2); give('shrimp', n); toast(`从水洼里捡到 ${n} 只海虾。`, 'good'); G.flags.firstTide = true; removeObj(o); break; }
    case 'clam': { const n = ri(1, 2); give('shell', n); toast(`在沙里摸出 ${n} 只蛤蜊，撬开就是贝肉。`, 'good'); G.flags.firstTide = true; removeObj(o); break; }
    case 'sdead': { give('fish_raw', 1); toast('捡到一条刚搁浅的鱼，还新鲜。', 'good'); G.flags.firstTide = true; removeObj(o); break; }
    case 'vine': { const n = ri(1, 2); give('vine', n); toast(`割下 ${n} 段藤蔓。`, 'good'); o.avail = false; o.regrow = G.gm + respawnCd(o.t); break; }
    case 'mush': { give('mushroom', 1); toast('摘到一朵野蘑菇。菌丝还留在土里，过阵子会再冒一茬。', 'good'); scheduleRespawn(o); break; }
    case 'pond': {
      if (o.dry) { toast('连日干旱，这口水塘已经见底了——等下雨或改用雨水收集器 / 海水过滤器。', 'warn'); break; }
      const filled = has('cup');
      p.thirst = clamp(p.thirst + 28, 0, 100);
      if (filled) { take('cup', 1); give('cup_w', 1); }
      if (has('purify')) {
        take('purify', 1); addWild(-0.5, '净水', { float: true });
        toast(filled ? '喝了个饱，还接满了一杯清水。（用了一片净水片，野性 -0.5）' : '就着一片净水片把塘水化开喝了个饱；没带竹杯，没能接水带走。（野性 -0.5）', 'good');
      }
      else {
        const gain = filled ? 4 : 5;
        const flood = !!o.muddy;
        const sickP = (filled ? 0.12 : 0.22) + (flood ? 0.28 : 0);
        addWild(gain + (flood ? 2 : 0), '喝生水', { float: true });
        if (filled) { toast(`先接满一杯竹杯清水收好，又捧着塘边的生水喝了个饱——土腥味让你喉咙发紧（野性 +${gain + (flood ? 2 : 0)}）。`, 'warn'); maybeSick(sickP); }
        else { toast(`你捧起水塘里的生水喝了个饱——水里的泥沙和腥气让你喉咙发紧（野性 +${gain + (flood ? 2 : 0)}）。`, 'warn'); maybeSick(sickP); }
      }
      break;
    }
    case 'fish': {
      // v0.41：先按渔民 / 矛算基础产量，最后再让鱼饵 +1，鱼饵在任何配置下都真能多抓 1 条
      let ok = rnd() < 0.55, n = ok ? 1 : 0, baitUsed = false;
      if (G.perk.fish) { ok = true; if (n < 2) n = 2; }
      if (hasSpear()) { ok = true; const base = has('gold_spear') ? 3 : 2; if (n < base) n = base; }
      if (has('bait')) { take('bait', 1); baitUsed = true; ok = true; if (n < 1) n = 1; n += 1; }
      if (ok) {
        const got = give('fish_raw', n);
        const real = (typeof got === 'number' && got > 0) ? got : n;
        toast(baitUsed ? `撒下鱼饵，鱼儿抢着上钩，抓到 ${real} 条鱼！` : hasSpear() ? `长矛一扎一个准，抓到 ${real} 条鱼！` : `抓到 ${real} 条鱼！`, 'good'); o.regrow = G.gm + respawnCd(o.t);
      } else { toast('鱼溜走了……', 'warn'); o.regrow = G.gm + 120; }
      break;
    }
    case 'wreck': {
      if (!o.looted) {
        o.looted = true;
        give('rope', 1); give('cloth', 1); give('iron', 1); give('biscuit', 1);
        const hadLighter = has('lighter');
        if (!hadLighter) { give('lighter', 1); G.lighterFuel = Math.max(G.lighterFuel, 0) + 45; }
        else G.lighterFuel += 45;
        toast(hadLighter ? '翻出了：绳索、破布、铁片、压缩饼干；打火机你身上已经有了，就把残骸里的余油刮出来补了 45 点燃料。' : '翻出了：绳索、破布、铁片、压缩饼干，还有一只打火机！', 'good');
      } else toast('剩下的都被浪卷走了。');
      break;
    }
    case 'raft': {
      toast('你咬紧牙关，把木筏一寸寸推进浅浪——海水没过脚踝，木筏浮起来了……', 'good');
      ending('rafted');
      break;
    }
    case 'spikes': {
      const hp = Math.max(0, Math.ceil(o.hp || 0)), mx = o.maxHp || 60;
      toast(`尖刺拒马（耐久 ${hp}/${mx}）：削尖的竹木桩朝外，野人靠近会被刺伤击退；夜里的野兽闻到血腥也会绕道。`, 'good');
      break;
    }
    case 'raincatcher': {
      const n = Math.floor(o.water || 0);
      if (n < 1) { toast('收集器里还没蓄到一杯水——只有下雨 / 暴雨时才会自动接水，天晴就收不到。', 'good'); break; }
      give('cup_w', n);
      o.water = Math.max(0, (o.water || 0) - n);
      addWild(-0.15 * n, '干净雨水', { float: true, silent: true });
      toast(`从竹槽里接了 ${n} 杯过滤过的雨水——干净、带着一点竹子的清味，不用再喝生水了。（野性 -${(0.15 * n).toFixed(2)}）`, 'good');
      break;
    }
    case 'campfire': {
      if (!o.lit) tryLightFire(o);
      else if ((o.fuel || 0) < FIRE_LOW_FUEL) addFirewood(o);
      else if (findCookable() && !(G.challenge && G.challenge.no_cooked)) cookOne();
      else addFirewood(o);
      break;
    }
    case 'shelter': {
      if (hourOf(G) >= 18.5 || hourOf(G) < 5) sleepInShelter('shelter', o);
      else toast('天还亮着，睡不着。Lv.1 窝棚能挡雨过夜，但小风就会磨损它、也挡不住夜里饿疯的野兽；按 X 可拆除回收部分材料。');
      break;
    }
    case 'bamboohut': {
      if (hourOf(G) >= 18.5 || hourOf(G) < 5) sleepInShelter('bamboohut', o);
      else toast('天还亮着，睡不着。Lv.2 竹棚比窝棚抗风；按 X 可拆除回收部分材料。');
      break;
    }
    case 'stonehouse': {
      if (hourOf(G) >= 18.5 || hourOf(G) < 5) sleepInShelter('stonehouse', o);
      else toast('天还亮着，睡不着。Lv.4 石木屋硬木石墙，只有大风才磨得动；按 X 可拆除回收部分材料。');
      break;
    }
    case 'ruin': {
      salvageRuin(o);
      break;
    }
    case 'fern': {
      if (o.avail) {
        give('grass', 1); let msg = '割下一束蕨叶，可以当干草用。';
        if (rnd() < 0.45) { give('leaf', 1); msg += '还得到一片大叶子。'; }
        toast(msg, 'good'); o.avail = false; o.regrow = G.gm + respawnCd(o.t);
      } else toast('蕨丛只剩根了，过阵子会再长出新叶。');
      break;
    }
    case 'flower': {
      p.san = clamp(p.san + 4, 0, 100);
      toast('你摘下一朵野花，闻了闻，心里的烦躁散了些。过阵子这里还会再开。', 'good');
      scheduleRespawn(o);
      break;
    }
    case 'cache': {
      if (o.looted) { toast('补给箱已经翻空了，只剩湿透的木板和碎布。'); break; }
      const loot = o.loot || { biscuit: 1, rope: 1, cloth: 1 };
      const got = [];
      for (const id in loot) { const n = loot[id] | 0; if (n > 0 && ITEMS[id]) { give(id, n); got.push(`${ITEMS[id].n}×${n}`); } }
      o.looted = true; o.avail = false;
      G.flags = G.flags || {};
      G.flags.cachesFound = (G.flags.cachesFound || 0) + 1;
      const note = o.note || '箱子里还塞着一张被海水泡皱的纸条，字迹已经模糊了。';
      toast(`你撬开遇难者的补给箱，油布里裹着：${got.join('、')}。${note}`, 'good');
      break;
    }
    case 'cave': {
      if (!hasPick()) { toast('洞口被碎石堵住了。需要石镐或铁镐才能把它凿开。', 'warn'); break; }
      if (o.dug) { toast('石窟已经塌实了，洞里只剩碎石，不能再当庇护所。', 'warn'); break; }
      // v0.31：砍掉永久洞穴庇护所——石窟只能凿开一次，翻出石料和前人遗落的物资，随后塌实作废
      o.dug = true; o.avail = false;
      give('stone', 2); give('flint', 1); give('rope', 1);
      let extra = '';
      if (rnd() < 0.5) { give('iron', 1); extra = '，还翻出一块锈铁片'; }
      G.flags = G.flags || {};
      G.flags.cave = true; G.flags.firstCave = true;
      toast(`你凿开堵住洞口的碎石，洞顶却簌簌往下掉石块——石窟很快塌实了，不能住人。你抢出石料×2、燧石×1、绳索×1${extra}。`, 'good');
      break;
    }
    case 'bamboo': {
      if (o.avail) {
        const n = ri(2, 3); give('bamboo', n);
        let msg = `砍下 ${n} 根竹竿。`;
        if (rnd() < 0.5) { give('grass', 1); msg += '还收了一把竹叶。'; }
        toast(msg, 'good'); o.avail = false; o.regrow = G.gm + respawnCd(o.t);
      } else toast('竹丛刚被砍过，等它重新抽出新竿。');
      break;
    }
    case 'potato': {
      const n = ri(1, 2); give('potato', n);
      toast(`挖出 ${n} 个野土豆！留一两个可以当种薯种下去。土里还留着薯藤，过阵子会再结。`, 'good');
      scheduleRespawn(o);
      break;
    }
    case 'chili': {
      if (o.avail) { const n = ri(1, 2); give('chili', n); toast(`摘下 ${n} 个野辣椒。`, 'good'); o.avail = false; o.regrow = G.gm + respawnCd(o.t); }
      else toast('辣椒还没重新结果。');
      break;
    }
    case 'garlic': {
      if (o.avail) { const n = ri(1, 2); give('garlic', n); toast(`挖出 ${n} 头野蒜。`, 'good'); o.avail = false; o.regrow = G.gm + respawnCd(o.t); }
      else toast('野蒜还没长回来。');
      break;
    }
    case 'banana': {
      if (o.avail) { const n = ri(2, 3); give('banana', n); toast(`割下一串野香蕉，共 ${n} 根。`, 'good'); o.avail = false; o.regrow = G.gm + respawnCd(o.t); }
      else toast('这串割完了，香蕉丛正抽新叶。');
      break;
    }
    case 'papaya': {
      if (o.avail) { const n = ri(1, 2); give('papaya', n); toast(`敲下 ${n} 个熟透的野木瓜。`, 'good'); o.avail = false; o.regrow = G.gm + respawnCd(o.t); }
      else toast('树上的木瓜摘光了，等它再挂果。');
      break;
    }
    case 'herb': {
      if (o.avail) { const n = ri(1, 2); give('herb', n); toast(`采到 ${n} 把清热草，退烧治病用得上。`, 'good'); o.avail = false; o.regrow = G.gm + respawnCd(o.t); }
      else toast('只剩下的叶梗了，过阵子再长。');
      break;
    }
    case 'hive': {
      if (o.avail) {
        const n = ri(1, 2); give('honey', n); o.avail = false; o.regrow = G.gm + respawnCd(o.t);
        if (rnd() < 0.35) { p.hp = clamp(p.hp - 6, 0, 100); toast(`掏到 ${n} 罐野蜂蜜，但手背挨了好几下蜇……（生命 -6）`, 'warn'); }
        else toast(`掏到 ${n} 罐野蜂蜜，运气不错，没怎么被蜇。`, 'good');
      } else toast('蜂巢还是空的，蜂群正重新酿蜜。');
      break;
    }
    case 'mudpit': {
      if (o.avail) { const n = ri(1, 2); give('mud', n); toast(`挖了 ${n} 块湿泥。砌灶、抹墙、筑盐池都用得上。`, 'good'); o.avail = false; o.regrow = G.gm + respawnCd(o.t); }
      else toast('泥坑被挖空了，塘水会慢慢把它重新泡软。');
      break;
    }
    case 'spout': {
      p.thirst = clamp(p.thirst + 30, 0, 100); p.san = clamp(p.san + 2, 0, 100);
      if (has('cup')) { take('cup', 1); give('cup_w', 1); toast('竹槽里的水经过沙石过滤，清亮干净：接满一杯竹杯，又喝了个饱。', 'good'); }
      else toast('竹槽引来的水经过泥沙过滤，清亮干净，你喝了个饱。', 'good');
      break;
    }
    case 'saltpan': {
      if (!o.ready) { toast(`卤水还没晒干，大约还要 ${Math.max(1, Math.ceil((420 - (o.prog || 0)) / 60))} 个晴小时（要白天晴天）。`); break; }
      const n = ri(1, 2); give('salt', n); o.ready = false; o.prog = 0;
      G.flags.firstSalt = true;
      toast(`刮下池底一层白盐，收了 ${n} 份粗盐。重新灌满海水，接着晒。`, 'good');
      break;
    }
    case 'rack': {
      if (!o.slot) {
        if (!has('fish_raw')) { toast('风干架上空着。需要一条生鱼才能挂上去。'); break; }
        take('fish_raw', 1); o.slot = 'fish_raw'; o.readyAt = G.gm + 300;
        toast('把生鱼剖开挂上了风干架，海风会把它慢慢吹干（约 5 小时）。', 'good');
      } else if (G.gm < o.readyAt) {
        toast(`鱼还在风干，大约还要 ${Math.max(1, Math.ceil((o.readyAt - G.gm) / 60))} 小时。`);
      } else {
        o.slot = null; give('fish_dry', 1);
        toast('取下一条风干鱼，干香紧实，能放很久。', 'good');
      }
      break;
    }
    case 'trap': {
      if (!o.catch) { toast('鱼笼还是空的——等下一次退潮再来看看。'); break; }
      const c = o.catch; o.catch = null; give(c, 1);
      G.flags.firstTrap = true;
      toast(`收笼！笼里是 ${ITEMS[c].n}。`, 'good');
      break;
    }
    case 'snare': {
      if (!o.catch) { toast('套索绷得好好的，还没猎物上套。'); break; }
      o.catch = null; give('rabbit', 1); o.nextAt = G.gm + 260;
      toast('套索上挂着一只肥兔子！今晚有肉吃了。', 'good');
      break;
    }
    case 'stove': {
      if (!o.lit) tryLightFire(o);
      else if ((o.fuel || 0) < FIRE_LOW_FUEL) addFirewood(o);
      else if (findCookable() && !(G.challenge && G.challenge.no_cooked)) {
        cookOne();
        if (findCookable()) cookOne();
        else toast('泥灶火旺，一次就烤好了。');
      }
      else addFirewood(o);
      break;
    }
    case 'bamhouse': {
      if (hourOf(G) >= 18.5 || hourOf(G) < 5) sleepInShelter('bamhouse', o);
      else toast('天还亮着，睡不着。Lv.3 竹屋小风无损、中风慢磨，晚上回这里睡觉恢复更好；按 X 可拆除回收部分材料。');
      break;
    }
    case 'crop_potato': case 'crop_chili': case 'crop_garlic': {
      if (G.gm < (o.growAt || 0)) {
        const left = Math.max(0, (o.growAt || 0) - G.gm);
        toast(`还没成熟，大约还要 ${Math.max(1, Math.ceil(left / 60))} 小时。`);
        break;
      }
      // 肥料：有鸟粪先撒鸟粪，其次埋海藻，当次多收 1 份（最大收获量已由 actionBagGate 校验，不会截断）
      const fert = cropFertId();
      let fadd = 0, fmsg = '';
      if (fert === 'guano') { take('guano', 1); fadd = 1; fmsg = '（撒了一份鸟粪当肥，多收 1 份）'; }
      else if (fert === 'seaweed') { take('seaweed', 1); fadd = 1; fmsg = '（埋了一把海藻当绿肥，多收 1 份）'; }
      const yieldN = cropBaseYieldMax(o.t) + fadd;
      if (o.t === 'crop_potato') {
        const got = give('potato', yieldN);
        toast(`刨开土垄，收了 ${got} 个土豆！留一个继续种，主食不断。${fmsg}`, 'good');
        o.growAt = G.gm + 1080;
      } else if (o.t === 'crop_chili') {
        const got = give('chili', yieldN);
        toast(`又摘了 ${got} 个辣椒，这丛辣椒还能接着结果。${fmsg}`, 'good');
        o.growAt = G.gm + 720;
      } else {
        const got = give('garlic', yieldN);
        toast(`又收了 ${got} 头野蒜。${fmsg}`, 'good');
        o.growAt = G.gm + 900;
      }
      o.avail = false;
      break;
    }
    /* ===================== 生态扩展：海岸带 ===================== */
    case 'pandanus': {
      if (o.avail) {
        const n = ri(1, 2); give('pandan', n);
        let m = `从露兜树上掰下 ${n} 个露兜果。`;
        if (rnd() < 0.4) { give('leaf', 1); m += '还割了一片长叶。'; }
        toast(m, 'good'); o.avail = false; o.regrow = G.gm + respawnCd(o.t);
      } else toast('露兜果摘光了，等它再结果。');
      break;
    }
    case 'seagrape': {
      if (o.avail) {
        const n = ri(1, 2); give('vine', n);
        let m = `割下 ${n} 段马鞍藤，韧性不错。`;
        if (rnd() < 0.35) { give('leaf', 1); m += '还得到一片圆叶。'; }
        toast(m, 'good'); o.avail = false; o.regrow = G.gm + respawnCd(o.t);
      } else toast('马鞍藤刚割过，沙地上很快又会长出新藤。');
      break;
    }
    case 'saltgrass': {
      if (o.avail) { give('grass', 2); toast('割下 2 捆海滨莎草，晒干就是好干草。', 'good'); o.avail = false; o.regrow = G.gm + respawnCd(o.t); }
      else toast('莎草还没长回来。');
      break;
    }
    case 'glasswort': {
      if (o.avail) { const n = ri(1, 2); give('glasswort', n); toast(`掐了 ${n} 把盐地碱蓬，脆生生的自带咸味。`, 'good'); o.avail = false; o.regrow = G.gm + respawnCd(o.t); }
      else toast('碱蓬刚掐过，过阵子再长。');
      break;
    }
    case 'mangrove': {
      if (o.avail) {
        const n = ri(1, 2); give('shell', n);
        toast(`翻开红树林的气根，附着一串肥牡蛎——撬下 ${n} 只，得到贝肉。`, 'good');
        o.avail = false; o.regrow = G.gm + respawnCd(o.t);
      } else toast('红树根上的牡蛎刚撬过，让潮水养一养。');
      break;
    }
    case 'oyster': { const n = ri(1, 2); give('shell', n); toast(`撬开牡蛎壳，滑出 ${n} 只肥嘟嘟的牡蛎肉。`, 'good'); G.flags.firstTide = true; removeObj(o); break; }
    case 'barnacle': {
      if (o.avail) { const n = ri(1, 2); give('barnacle', n); toast(`小刀敲下 ${n} 只藤壶，壳边还紧紧吸在礁石上。`, 'good'); o.avail = false; o.regrow = G.gm + respawnCd(o.t); }
      else toast('藤壶被敲光了，等海浪带来新的幼苗。');
      break;
    }
    case 'turtlenest': {
      if (o.avail) {
        const n = ri(1, 3); give('turtle_egg', n);
        o.avail = false; o.regrow = G.gm + respawnCd(o.t);
        G.flags.firstTurtle = true;
        toast(`扒开沙窝，取出 ${n} 枚海龟蛋，又轻轻埋回去几枚，让它们孵化。`, 'good');
      } else toast(`沙窝里只剩碎壳，其他蛋正在孵化——大约还要 ${fmtDur(Math.max(0, (o.regrow || 0) - G.gm))}。`);
      break;
    }
    case 'turtle': {
      if (o.avail) {
        p.san = clamp(p.san + 6, 0, 100); o.avail = false; o.regrow = G.gm + respawnCd(o.t);
        toast('你远远看着玳瑁海龟慢悠悠地扒沙筑巢，心里莫名安静下来（精神 +6）。附近沙地说不定有海龟蛋窝。', 'good');
      } else toast('海龟还在海滩上忙活，别打扰它。');
      break;
    }
    case 'birdcolony': {
      if (o.avail) {
        const n = ri(1, 2); give('guano', n); give('feather', 1);
        o.avail = false; o.regrow = G.gm + respawnCd(o.t);
        toast(`在礁石上收了一捧鸟粪（${n} 份），还捡到一根海鸟羽毛。鸟群在上空盘旋鸣叫。`, 'good');
      } else toast('鸟粪刚收过，海鸟还在天上转圈，过阵子再来。');
      break;
    }

    /* ===================== 生态扩展：森林 / 高地 ===================== */
    case 'betel': {
      if (o.avail) { const n = ri(1, 2); give('betel', n); toast(`砍下一串 ${n} 个槟榔。嚼一颗能提神（精神 +10）。`, 'good'); o.avail = false; o.regrow = G.gm + respawnCd(o.t); }
      else toast('槟榔摘完了，等它再抽穗结果。');
      break;
    }
    case 'fanpalm': {
      if (o.avail) { const n = ri(2, 3); give('leaf', n); toast(`割下 ${n} 片蒲葵扇叶，铺屋顶、编垫子都极好。`, 'good'); o.avail = false; o.regrow = G.gm + respawnCd(o.t); }
      else toast('蒲葵叶刚割过，新叶还没完全展开。');
      break;
    }
    case 'banyan': {
      if (o.avail) {
        const w = ri(3, 4), v = ri(1, 2); give('wood', w); give('vine', v);
        toast(`榕树气根密如垂帘，砍下 ${w} 份木材，还割到 ${v} 段气根藤。`, 'good');
        o.avail = false; o.regrow = G.gm + respawnCd(o.t);
      } else toast('榕树只剩粗大的树桩。');
      break;
    }
    case 'ironwood': {
      if (o.avail) {
        const h = ri(1, 2); give('hardwood', h); give('wood', 1);
        toast(`铁木硬得震手，费了好大劲砍下 ${h} 段硬木，还搭了 1 份木材。`, 'good');
        o.avail = false; o.regrow = G.gm + respawnCd(o.t);
      } else toast('铁木被砍倒了，树桩上只留下一圈新芽。');
      break;
    }
    case 'teak': {
      if (o.avail) {
        const h = ri(1, 2); give('hardwood', h); give('wood', 1);
        toast(`柚木纹路油亮，砍下 ${h} 段硬木，还有 1 份木材。`, 'good');
        o.avail = false; o.regrow = G.gm + respawnCd(o.t);
      } else toast('柚木刚被砍过。');
      break;
    }
    case 'fir': {
      if (o.avail) {
        const w = ri(2, 3), pn = ri(1, 2); give('wood', w); give('pine', pn);
        toast(`砍下 ${w} 份冷杉木，又撸了 ${pn} 把带松脂的松针（好引火）。`, 'good');
        o.avail = false; o.regrow = G.gm + respawnCd(o.t);
      } else toast('冷杉只剩一截树桩。');
      break;
    }
    case 'oak': {
      if (o.avail) { const n = ri(2, 3); give('acorn', n); toast(`敲下 ${n} 颗橡子，烤熟了跟板栗一个味儿。`, 'good'); o.avail = false; o.regrow = G.gm + respawnCd(o.t); }
      else toast('橡子都掉光了，等下一茬。');
      break;
    }
    case 'birch': {
      if (o.avail) {
        const n = ri(1, 2); give('birchbark', n);
        let m = `剥下 ${n} 片桦树皮，含油脂，一点就着。`;
        if (rnd() < 0.4) { give('twig', 1); m += '还掰了一根枯枝。'; }
        toast(m, 'good'); o.avail = false; o.regrow = G.gm + respawnCd(o.t);
      } else toast('桦树皮刚剥过，等它重新长出来。');
      break;
    }
    case 'willow': {
      if (o.avail) { give('twig', 2); toast('割下 2 根柔韧的柳条。', 'good'); o.avail = false; o.regrow = G.gm + respawnCd(o.t); }
      else toast('柳条刚割过。');
      break;
    }
    case 'bilberry': {
      if (o.avail) { const n = ri(1, 2); give('bilberry', n); toast(`摘了 ${n} 把越橘，蓝紫色的小浆果酸甜。`, 'good'); o.avail = false; o.regrow = G.gm + respawnCd(o.t); }
      else toast('越橘还没重新结果。');
      break;
    }
    case 'moss': {
      if (o.avail) { const n = ri(1, 2); give('moss', n); toast(`刮下 ${n} 把苔藓，晒干就是极好的火绒。`, 'good'); o.avail = false; o.regrow = G.gm + respawnCd(o.t); }
      else toast('苔藓刚被刮过，石面又潮又干净。');
      break;
    }
    case 'lichen': {
      if (o.avail) { give('moss', 1); toast('刮下一把地衣，和苔藓一样能当火绒用。', 'good'); o.avail = false; o.regrow = G.gm + respawnCd(o.t); }
      else toast('地衣刚被刮过。');
      break;
    }

    /* ===================== 生态扩展：野生动物（多回合打斗，见 40-logic/combat.js） ===================== */
    case 'snake':
    case 'boar': {
      playerAttackAnimal(o);
      break;
    }
    case 'lizard': {
      if (o.avail) {
        if (rnd() < 0.6) { give('bait', 1); toast('一把按住晒太阳的草蜥，撕碎当鱼饵正好。', 'good'); o.avail = false; o.regrow = G.gm + respawnCd(o.t); }
        else { toast('草蜥哧溜一下钻进石缝里没影了。', 'warn'); o.regrow = G.gm + 40; }
      } else toast('这片石头上暂时没动静了，过会儿再来找找。');
      break;
    }
    case 'gecko': {
      if (o.avail) { p.san = clamp(p.san + 2, 0, 100); o.avail = false; o.regrow = G.gm + respawnCd(o.t); toast('壁虎趴在石头上，鼓起一对大眼睛看你，尾巴轻轻一甩（精神 +2）。', 'good'); }
      else toast('壁虎贴在石缝里一动不动。');
      break;
    }
    case 'butterfly': {
      if (o.avail) { p.san = clamp(p.san + 3, 0, 100); o.avail = false; o.regrow = G.gm + respawnCd(o.t); toast('蝴蝶绕着你翩翩飞了一圈，翅膀上的花纹真好看（精神 +3）。', 'good'); }
      else toast('眼前只剩花丛轻轻摇晃。');
      break;
    }
    case 'beetle': { give('bait', 1); toast('捉到一只独角仙，捏着角把它收起来——当鱼饵最合适。', 'good'); scheduleRespawn(o); break; }
    case 'ant': {
      if (o.avail) { give('bait', 1); o.avail = false; o.regrow = G.gm + respawnCd(o.t); toast('刨开蚁丘，捡了些蚂蚁当鱼饵（被咬了两口，不碍事）。', 'good'); }
      else toast('蚁丘被你刨了一半，工蚁正忙着搬家。');
      break;
    }
    case 'hermit': { give('shell', 1); p.san = clamp(p.san + 2, 0, 100); toast('寄居蟹缩进螺壳里，被你轻轻拎了起来（得到 1 份贝肉）。', 'good'); G.flags.firstTide = true; removeObj(o); break; }
    case 'starfish': { give('bait', 1); p.san = clamp(p.san + 2, 0, 100); toast('捡起一只海星——岛民老法子：晒干切碎就是上好的鱼饵。', 'good'); G.flags.firstTide = true; removeObj(o); break; }
    case 'urchin': {
      give('urchin', 1); G.flags.firstTide = true;
      if (rnd() < 0.3) { p.hp = clamp(p.hp - 3, 0, 100); toast('撬开海胆时被刺扎了一下（生命 -3），不过里头的海胆黄金灿灿的！', 'warn'); }
      else toast('小心撬开海胆，取出一团金黄色的海胆黄。', 'good');
      removeObj(o);
      break;
    }
    case 'seaweed': { const n = ri(1, 2); give('seaweed', n); toast(`捡起滑溜溜的石莼海藻，得到 ${n} 份。`, 'good'); G.flags.firstTide = true; removeObj(o); break; }
    case 'sargassum': { const n = ri(1, 2); give('seaweed', n); toast(`从湿沙上捞起 ${n} 份马尾藻，串串气囊像小铃铛。`, 'good'); G.flags.firstTide = true; removeObj(o); break; }

    /* ===================== v0.43 营地成长 / 老秦蓝图 / Boss ===================== */
    case 'workbench': { tryPolishWeapon(o); break; }
    case 'camp_lamp': { campLampAction(o); break; }
    case 'dryingrack': { dryingrackAction(o); break; }
    case 'salt_filter': { saltFilterAction(o); break; }
    case 'boss': {
      if (o.hp > 0) playerAttackBoss(o);
      else toast('潮脊巨兽的甲壳沉在礁石滩上，海晶滤芯已经取走了。');
      break;
    }
  }
  trainFromAction(o);
  G.player.action = null;
}
