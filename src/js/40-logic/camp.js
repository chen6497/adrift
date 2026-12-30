/* =========================================================
 * v0.43 营地可视化成长
 *   - 庇护所原址升级（Y）：窝棚 → 竹棚 → 竹屋 → 石木屋，不必拆了重造
 *   - 木工台（Y）：打磨当前武器（每把 +3 伤害，限一次）；在旁边制作多涨巧手
 *   - 营地灯：夜里 4.5 格内精神不再下降、蚊虫不近身、体感 +1
 *   - 大晾晒架：一次挂 3 条生鱼，2.5 小时风干成风干鱼
 * ========================================================= */
const CAMP_LAMP_RANGE = 4.5;
const WORKBENCH_POLISH_DMG = 3;
const DRYINGRACK_SLOTS = 3;
const DRYINGRACK_MIN = 150;   // 2.5 游戏小时

function nearObjOf(t, x, y, r) {
  if (!G || !G._objBuckets) return null;
  let best = null, bd = r;
  for (const o of getNearbyObjs(G, x, y, r + 0.8)) {
    if (o.t !== t || o.id < 0) continue;
    const d = Math.hypot(o.x + 0.5 - x, o.y + 0.5 - y);
    if (d <= r && d < bd) { bd = d; best = o; }
  }
  return best;
}
function nearCampLamp(x, y, r) {
  const o = nearObjOf('camp_lamp', x, y, r || CAMP_LAMP_RANGE);
  return !!(o && o.lit !== false);
}
function nearWorkbench(x, y, r) {
  return !!nearObjOf('workbench', x, y, r || 3.5);
}

/* 庇护所原址升级：按 SHELTER_UPGRADES 逐级加料，不用拆掉重造 */
function tryCampUpgrade() {
  if (!G || G.over || G.paused) return;
  const o = G.target;
  if (!o || !SHELTERS[o.t]) { toast('先面向自己的窝棚 / 竹棚 / 竹屋，再按 Y 原址升级。'); return; }
  const up = SHELTER_UPGRADES[o.t];
  if (!up) { toast('这已经是岛上最结实的石木屋，没法再升了。', 'good'); return; }
  const info = SHELTERS[up.to];
  const need = up.need;
  const missing = [];
  for (const k in need) { const lack = need[k] - craftHave(k); if (lack > 0) missing.push(`${ITEMS[k].n}×${lack}`); }
  if (missing.length) {
    toast(`原址升级成${info.n}还差 ${missing.join('、')}（背包和附近木箱里的材料都能用）。`, 'warn');
    return;
  }
  const fromInv = craftFromInvPlan(need);
  craftConsume(need, fromInv);
  const oldName = SHELTERS[o.t].n, oldMax = o.maxDur || SHELTERS[o.t].dur, oldDur = o.dur;
  o.t = up.to;
  o.dur = clamp(oldMax > 0 ? (oldDur / oldMax) * info.dur + info.dur * 0.35 : info.dur, 1, info.dur);
  o.maxDur = info.dur;
  o.warned = 0;
  G._guideSig = '';
  G.dirtyHud = true;
  if (typeof sfx === 'function') sfx('build');
  trainMany({ dex: 0.04, str: 0.02 });
  toast(`原址升级完成：${oldName} → ${info.n}（挡寒 +${info.warm}°、更抗风雨，耐久保留并补强到 ${Math.ceil(o.dur)}/${o.maxDur}）。`, 'good');
}

/* 木工台打磨：按武器 id 记录，每把只打磨一次 */
function weaponPolishBonus(id) {
  const p = (G && G.polished && G.polished[id || 'fist']) || 0;
  return Math.min(1, p) * WORKBENCH_POLISH_DMG;
}
function tryPolishWeapon(o) {
  if (!G || G.over) return;
  const bench = (o && o.t === 'workbench') ? o : nearObjOf('workbench', G.player.x, G.player.y, 3.2);
  if (!bench) { toast('先靠近木工台，再按 F 或 Y 打磨武器。'); return; }
  ensureAttrs();
  const wid = currentWeaponId();
  G.polished = G.polished || {};
  if (G.polished[wid]) { toast(`${WEAPONS[wid].n}已经磨到最利了，不用再磨。`, 'good'); return; }
  if (wid === 'fist') { toast('赤手空拳没什么好打磨的——先做把石斧或竹矛。'); return; }
  G.polished[wid] = 1;
  if (typeof sfx === 'function') sfx('craft');
  trainAttr('dex', 0.05);
  toast(`在木工台的磨石上把${WEAPONS[wid].n}细细开刃：此后这把武器伤害 +${WORKBENCH_POLISH_DMG}（每把武器限一次）。`, 'good');
  G.dirtyHud = true;
}

/* 大晾晒架：3 个挂鱼槽，2.5 小时风干 */
function dryingrackReadySlot(o) {
  const slots = (o && Array.isArray(o.slots)) ? o.slots : [];
  for (let i = 0; i < slots.length; i++) if (slots[i] && G.gm >= slots[i].readyAt) return i;
  return -1;
}
function dryingrackFreeSlot(o) {
  const slots = (o && Array.isArray(o.slots)) ? o.slots : [];
  for (let i = 0; i < DRYINGRACK_SLOTS; i++) if (!slots[i]) return i;
  return -1;
}
function dryingrackAction(o) {
  if (!o || o.t !== 'dryingrack') return;
  if (!Array.isArray(o.slots)) o.slots = [];
  const ready = dryingrackReadySlot(o);
  if (ready >= 0) {
    const st = o.slots[ready];
    o.slots[ready] = null;
    if (!bagCanFitGain({ fish_dry: 1 })) { o.slots[ready] = st; bagFullNotify(); return; }
    give('fish_dry', 1);
    addWild(-0.15, '风干鱼', { float: true, silent: true });
    toast('取下一条风干好的鱼，干香紧实，能放很久。', 'good');
    if (typeof sfx === 'function') sfx('pickup');
    return;
  }
  const free = dryingrackFreeSlot(o);
  if (free < 0) {
    toast(`三条横梁都挂满了，大约还要 ${Math.max(1, Math.ceil((Math.min.apply(null, o.slots.filter(Boolean).map(s => s.readyAt)) - G.gm) / 60))} 小时风干好。`);
    return;
  }
  if (!has('fish_raw')) { toast('大晾晒架空着，带生鱼来按 F 挂上去（一次最多 3 条，2.5 小时风干）。'); return; }
  take('fish_raw', 1);
  o.slots[free] = { id: 'fish_raw', readyAt: G.gm + DRYINGRACK_MIN };
  toast(`把生鱼剖开挂上大晾晒架（${o.slots.filter(Boolean).length}/3），约 2.5 小时后风干。`, 'good');
  if (typeof sfx === 'function') sfx('pickup');
}

/* 营地灯：拨亮灯芯、压一压心里的慌 */
function campLampAction(o) {
  if (!o || o.t !== 'camp_lamp') return;
  if (o.lit === false) {
    if (!has('moss') && !has('birchbark')) { toast('灯芯灭了，需要 1 份火绒或桦树皮重新点亮。', 'warn'); return; }
    take(has('moss') ? 'moss' : 'birchbark', 1);
    o.lit = true;
    toast('用火绒重新点着了贝壳灯盏，暖黄的光又亮起来。', 'good');
  } else {
    G.player.san = clamp(G.player.san + 2, 0, 100);
    toast('你拨亮了贝壳灯里的灯芯，火光把营地照得暖融融的（精神 +2）。', 'good');
  }
  if (typeof sfx === 'function') sfx('click');
}
