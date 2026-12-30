/* =========================================================
 * 战斗与属性成长逻辑（v0.21）
 *   - 属性：五维浮点存储，初始 10，上限 20（初始 2 倍）；trainAttr 统一封顶
 *   - 武器：当前武器自动选背包里最好的一把，Q 可循环切换
 *   - 打斗：野猪 / 花斑蛇有生命值，按 F 用当前武器攻击 → 没死会反击
 *     每次攻击（人物与动物）独立 20% 概率「效果拔群」暴击
 *   - 成长：锻炼（T）、打斗、奔跑 / 行走、采集 / 钓鱼 / 建造 / 制作都会缓慢提升
 * ========================================================= */

/* ---------- 属性 ---------- */
function normalizeAttrs(a) {
  const out = {};
  for (const k of ATTR_ORDER) {
    const def = ATTR_DEFS[k];
    let v = a && typeof a[k] === 'number' && isFinite(a[k]) ? a[k] : def.base;
    v = clamp(v, 0, def.cap);
    out[k] = v;
  }
  return out;
}
function ensureAttrs() {
  if (!G) return;
  G.attrs = normalizeAttrs(G.attrs);
  ensureWeapon();
}
function attrVal(k) {
  if (!G) return ATTR_DEFS[k] ? ATTR_DEFS[k].base : 10;
  if (!G.attrs || typeof G.attrs[k] !== 'number') return ATTR_DEFS[k] ? ATTR_DEFS[k].base : 10;
  return clamp(G.attrs[k], 0, ATTR_DEFS[k].cap);
}
function attrCap(k) { return ATTR_DEFS[k].cap; }
/* 相对初始 10 点的成长点数（0 ~ 10），用于计算各项加成 */
function attrBonus(k) {
  const def = ATTR_DEFS[k]; if (!def) return 0;
  return clamp(attrVal(k) - def.base, 0, def.cap - def.base);
}
function attrDamageMul() { return 1 + attrBonus('str') * 0.03; }     // 力量：每点 +3% 伤害（最高 +30%）
function attrDefenseMul() { return 1 - attrBonus('vit') * 0.02; }    // 体魄：每点 -2% 受伤（最高 -20%）
function attrAgiSpeed() { return 1 + attrBonus('agi') * 0.02; }      // 敏捷：每点 +2% 出手速度
function attrWorkSpeed() { return 1 + attrBonus('dex') * 0.02; }     // 巧手：每点 +2% 行动 / 采集 / 制作速度
function attrStaminaMul() { return 1 - attrBonus('sta') * 0.01; }    // 耐力：每点 -1% 饱食 / 水分消耗
function attrDodgeChance() { return Math.min(0.30, attrBonus('agi') * 0.01); } // 敏捷：每点 +1% 闪避

/* 增加一项属性：所有成长入口都必须经过这里，因此永远不会突破初始值 2 倍的上限 */
function trainAttr(k, amt) {
  if (!G || !(amt > 0) || !ATTR_DEFS[k]) return 0;
  ensureAttrs();
  const def = ATTR_DEFS[k];
  const cur = attrVal(k);
  if (cur >= def.cap) return 0;
  const nv = Math.min(def.cap, cur + amt);
  G.attrs[k] = nv;
  if (!G.attrMilestone) G.attrMilestone = {};
  const m0 = G.attrMilestone[k] === undefined ? Math.floor(cur) : G.attrMilestone[k];
  G.attrMilestone[k] = m0;
  const m1 = Math.floor(nv + 1e-9);
  if (m1 > m0) {
    G.attrMilestone[k] = m1;
    if (typeof sfx === 'function') sfx('levelup');
    if (m1 >= def.cap) toast(`💪 ${def.n}磨炼到了上限 ${def.cap}！`, 'good');
    else toast(`💪 ${def.n}提升到 ${m1}（上限 ${def.cap}）：${def.per}`, 'good');
  }
  G.dirtyHud = true;
  return nv - cur;
}
function trainMany(obj) { if (obj) for (const k in obj) trainAttr(k, obj[k]); }

/* 从一次行动完成里获得微量成长（打斗走 playerAttackAnimal，这里跳过动物和锻炼） */
function trainFromAction(o) {
  if (!o || !o.t || WILD_ANIMALS[o.t] || o.t === 'exercise') return;
  const kind = ACTION_TRAIN_KIND[o.t] || 'gather';
  trainMany(ACTION_TRAIN[kind]);
}
/* 跑 / 走带来的耐力与敏捷成长（由 updateGame 每帧按受倍速影响的 gdt 调用） */
function trainFromMovement(gdt, running, moving) {
  if (!G || !(gdt > 0) || !moving) return;
  if (running) { trainAttr('agi', 0.0015 * gdt); trainAttr('sta', 0.0012 * gdt); }
  else { trainAttr('sta', 0.0004 * gdt); }
}

/* ---------- 武器 ---------- */
function ownedWeapons() {
  const list = [];
  for (const id of WEAPON_CYCLE) if (id === 'fist' || has(id)) list.push(id);
  return list;
}
function ensureWeapon() {
  if (!G) return 'fist';
  if (G.weapon && WEAPONS[G.weapon] && (G.weapon === 'fist' || has(G.weapon))) return G.weapon;
  const owned = ownedWeapons();
  G.weapon = owned[owned.length - 1] || 'fist';
  return G.weapon;
}
function currentWeaponId() { return ensureWeapon(); }
function currentWeapon() { return WEAPONS[ensureWeapon()] || WEAPONS.fist; }
function cycleWeapon() {
  if (!G || G.over) return;
  ensureAttrs();
  const owned = ownedWeapons();
  if (owned.length <= 1) { toast('你手里没有别的武器——先做一把石斧 / 竹矛，或带上小刀，再按 Q 切换。'); return; }
  let i = owned.indexOf(G.weapon); if (i < 0) i = 0;
  G.weapon = owned[(i + 1) % owned.length];
  const w = WEAPONS[G.weapon];
  toast(`${w.ic} 换上 ${w.n}（基础伤害 ${w.dmg}，20% 概率效果拔群）`, 'good');
  G.dirtyHud = true;
}

/* 人物一次攻击的伤害：str 加成 + ±10% 浮动 + 20% 效果拔群；rolls 仅用于测试时确定性注入 */
function calcPlayerDamage(wpn, allowCrit, rolls) {
  wpn = wpn || currentWeapon();
  const vary = rolls && typeof rolls.vary === 'number' ? rolls.vary : 0.9 + rnd() * 0.2;
  const crit = allowCrit ? ((rolls && typeof rolls.crit === 'boolean') ? rolls.crit : rnd() < CRIT_CHANCE) : false;
  const wildMul = (typeof wildCombatMul === 'function') ? wildCombatMul() : 1;
  const p = G && G.player;
  const counter = !!(p && p.counterT > 0);           // v0.39：招架 / 翻滚成功后的反击窗口
  if (counter) p.counterT = 0;
  let polishId = '';
  for (const id in WEAPONS) if (WEAPONS[id] === wpn) { polishId = id; break; }
  const polish = (typeof weaponPolishBonus === 'function') ? weaponPolishBonus(polishId) : 0;
  const dmg = Math.max(1, Math.round((wpn.dmg + polish) * attrDamageMul() * wildMul * vary * (crit ? wpn.critMul : 1) * (counter ? COUNTER_MUL : 1)));
  return { dmg, crit, weapon: wpn, counter };
}
/* 动物一次攻击：翻滚无敌帧 → 格挡 / 完美招架 → 敏捷闪避 → 20% 效果拔群 → 体魄减伤 */
function calcAnimalAttack(baseDmg, critMul, rolls, extra) {
  if (typeof isDodging === 'function' && isDodging()) {
    if (G && G.player) G.player.counterT = COUNTER_T;  // 滚过攻击也进入反击窗口
    return { dodged: true, dmg: 0, crit: false, dodgeRoll: true };
  }
  const crit = (rolls && typeof rolls.crit === 'boolean') ? rolls.crit : rnd() < CRIT_CHANCE;
  const vary = rolls && typeof rolls.vary === 'number' ? rolls.vary : 0.9 + rnd() * 0.2;
  const raw = Math.max(1, Math.round(baseDmg * attrDefenseMul() * vary * (crit ? (critMul || 1.6) : 1)));
  if (isGuarding()) {
    const g = applyGuard(raw);
    if (g.parried) return { dodged: true, parried: true, guarded: true, dmg: 0, crit: false };
    if (g.guarded) return { dodged: false, guarded: true, dmg: g.dmg, crit: false };
    if (g.guardBroken) return { dodged: false, guarded: false, guardBroken: true, dmg: raw, crit: false };
  }
  const dodgeCh = Math.min(0.30, attrDodgeChance() + ((extra && extra.dodgeAdd) || 0));
  const dodgeRoll = rolls && typeof rolls.dodge === 'number' ? rolls.dodge : rnd();
  if (dodgeRoll < dodgeCh) return { dodged: true, dmg: 0, crit: false };
  return { dodged: false, dmg: raw, crit };
}

/* ---------- 野生动物生命值 / 战斗 ---------- */
function ensureAnimalState(o) {
  if (!o) return null;
  const def = WILD_ANIMALS[o.t];
  if (!def) return null;
  if (!(o.maxHp > 0)) o.maxHp = def.maxHp;
  if (!(o.hp > 0)) o.hp = o.maxHp;
  if (o.hp > o.maxHp) o.hp = o.maxHp;
  if (typeof o.windup !== 'number') o.windup = 0;
  if (typeof o.windupTotal !== 'number') o.windupTotal = 0;
  if (typeof o.moveIdx !== 'number') o.moveIdx = -1;
  return o;
}
function animalMove(o) {
  const def = WILD_ANIMALS[o.t];
  const list = (def && def.moves && def.moves.length) ? def.moves : null;
  if (!list) return { id: 'bite', n: '反击！', windup: 0.5, mul: 1, reach: 1.9, break: false, poison: 0 };
  return list[clamp(o.moveIdx | 0, 0, list.length - 1)];
}
function animalSubLabel(o) {
  const def = WILD_ANIMALS[o.t]; if (!def) return '';
  ensureAnimalState(o);
  const wpn = currentWeapon();
  const wildMul = (typeof wildCombatMul === 'function') ? wildCombatMul() : 1;
  const dmg = Math.round((wpn.dmg + weaponPolishBonus(currentWeaponId())) * attrDamageMul() * wildMul);
  return `${def.emoji} 生命 ${Math.ceil(o.hp)}/${o.maxHp} · 你的武器：${wpn.ic} ${wpn.n}（伤害约 ${dmg}）· 看它头顶招式名：走开 / E 翻滚 / 瞬间按 Z 招架`;
}
function drawAnimalHpBar(o, sx, sy) {
  const def = WILD_ANIMALS[o.t]; if (!def) return;
  ensureAnimalState(o);
  // v0.43：动物出招前摇警示圈 + 招式进度条（满血也要显示，方便玩家看招拆招）
  if (o.windup > 0 && o.windupTotal > 0) {
    const mv = animalMove(o);
    const prog = clamp(1 - o.windup / o.windupTotal, 0, 1);
    ctx.save();
    ctx.strokeStyle = mv.break ? 'rgba(255,92,72,0.92)' : 'rgba(255,209,102,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(sx, sy + 2, 26 + prog * 8, 13 + prog * 4, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    const bw = 66, bx = sx - bw / 2, by = sy - (OBJ_HOFF[o.t] || 40) - 27;
    ctx.fillStyle = 'rgba(12,16,24,.88)'; ctx.fillRect(bx - 1, by - 1, bw + 2, 7);
    ctx.fillStyle = mv.break ? '#ff5c48' : '#ffd166'; ctx.fillRect(bx, by, bw * prog, 5);
    ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = mv.break ? '#ff8a76' : '#ffe8a3';
    ctx.fillText((mv.break ? '禁硬格·' : '') + mv.n, sx, by - 5);
    ctx.textAlign = 'start';
  }
  if (o.hp >= o.maxHp) return; // 满血且未出招不画血条，受伤后才显示血条
  const w = Math.max(30, Math.min(54, o.maxHp * 0.6)), h = 4.5;
  const x = sx - w / 2, y = sy - (OBJ_HOFF[o.t] || 40) - 9;
  ctx.fillStyle = 'rgba(12,16,24,.8)'; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  const pct = clamp(o.hp / o.maxHp, 0, 1);
  ctx.fillStyle = pct > 0.5 ? '#7fb069' : pct > 0.25 ? '#e9a84c' : '#d9534f';
  ctx.fillRect(x, y, w * pct, h);
}

function startAnimalMove(o) {
  const def = WILD_ANIMALS[o.t];
  const list = (def && def.moves) || [];
  const idx = list.length ? Math.floor(rnd() * list.length) % list.length : 0;
  o.moveIdx = idx;
  const mv = animalMove(o);
  o.windup = o.windupTotal = mv.windup;
  addFloat(o.x + 0.5, o.y + 0.5, '⚠ ' + mv.n, { h: (OBJ_HOFF[o.t] || 42) + 64, color: mv.break ? '#ff6b5a' : '#ffd166', size: 23, dur: Math.max(0.65, mv.windup) });
  if (typeof sfx === 'function') sfx('warn');
}

/* 结算一次「玩家打动物」：命中 → 动物没死则亮出可读前摇招式（由 animalCombatTick 结算落点），不再零帧瞬间咬回
 * wpnOverride 用于 K 踢击这种临时武器（不切换当前装备的武器） */
function playerAttackAnimal(o, rolls, wpnOverride) {
  const p = G.player, def = WILD_ANIMALS[o.t];
  if (!def || G.over) return;
  ensureAttrs();
  ensureAnimalState(o);
  const wasWinding = o.windup > 0;
  const wpn = wpnOverride || currentWeapon();
  const hit = calcPlayerDamage(wpn, true, rolls && rolls.hit);
  // 武器特色：镐破甲 +20%；矛对大型动物 +25%（若它正在蓄力再穿刺 +25%）
  const wid = (wpnOverride === KICK_WEAPON) ? 'kick' : (wpnOverride ? (currentWeapon().n === wpn.n ? currentWeaponId() : '') : currentWeaponId());
  let traitSub = '';
  if (isPickId(wid)) { hit.dmg = Math.round(hit.dmg * 1.2); traitSub = '破甲'; }
  else if (isSpearId(wid)) {
    if (def.maxHp >= 50) { hit.dmg = Math.round(hit.dmg * 1.25); traitSub = '穿刺'; }
    if (wasWinding) { hit.dmg = Math.round(hit.dmg * 1.25); traitSub = '破招穿刺'; }
  }
  o.hp = Math.max(0, o.hp - hit.dmg);
  trainMany(def.onHit);
  const fp = { x: o.x + 0.5, y: o.y + 0.5, h: (OBJ_HOFF[o.t] || 42) + 18 };
  addFloat(fp.x, fp.y, '-' + hit.dmg, {
    h: fp.h, color: hit.crit ? '#ffb347' : '#fff3c4', size: hit.crit ? 34 : 25,
    crit: hit.crit, sub: hit.counter ? '反击！' : (hit.crit ? '效果拔群！' : traitSub),
  });
  if (typeof sfx === 'function') sfx(hit.crit ? 'crit' : 'hit');
  // 斧类每次命中都能打断动物前摇（本回合被破招后不再立刻起新招）
  let brokeWindup = false;
  if (isAxeId(wid) && wasWinding && o.hp > 0) {
    brokeWindup = true;
    o.windup = 0; o.windupTotal = 0; o.moveIdx = -1;
    addFloat(fp.x, fp.y, '破招！', { h: fp.h + 24, color: '#ffe066', size: 22 });
  }
  if (o.hp <= 0) { o.windup = 0; animalVictory(o, def, wpn); return; }
  // 暴击把动物打得踉跄，直接打断这一回合反击
  if (hit.crit) {
    o.windup = 0; o.windupTotal = 0; o.moveIdx = -1;
    addFloat(fp.x, fp.y, '踉跄！', { h: fp.h + 22, color: '#ffe066', size: 22 });
    G.flags = G.flags || {};
    G.flags.critStaggers = (G.flags.critStaggers || 0) + 1;
    return;
  }
  if (!brokeWindup && !(o.windup > 0)) startAnimalMove(o);
}

/* 动物招式前摇推进：玩家跑远取消；前摇结束仍在攻击距离内才结算伤害（可 Z 招架 / E 滚 / 走位躲） */
function animalCombatTick(gdt) {
  if (!G || G.over || G.paused || !(gdt > 0)) return;
  const p = G.player;
  const near = getNearbyObjs(G, p.x, p.y, 11);
  for (const o of near) {
    if (!WILD_ANIMALS[o.t] || !(o.hp > 0) || !(o.windup > 0)) continue;
    ensureAnimalState(o);
    const ox = o.x + 0.5, oy = o.y + 0.5;
    const dist = Math.hypot(p.x - ox, p.y - oy);
    if (dist > 7.5) { o.windup = 0; o.windupTotal = 0; o.moveIdx = -1; continue; }
    o.windup -= gdt;
    if (o.windup <= 0) {
      const mv = animalMove(o);
      o.windup = 0; o.windupTotal = 0; o.moveIdx = -1;
      if (dist <= mv.reach) animalHitPlayer(o, mv);
      else {
        addFloat(ox, oy, '落空', { h: (OBJ_HOFF[o.t] || 42) + 40, color: '#e6e0c8', size: 20 });
        if (typeof sfx === 'function') sfx('swing');
      }
    }
  }
}

function animalHitPlayer(o, mv, rolls) {
  const p = G.player, def = WILD_ANIMALS[o.t];
  if (!def || G.over) return;
  // 蓄力破防招只破「一直按住」的普通格挡；按下瞬间的完美招架依然能破它
  if (mv && mv.break && isGuarding() && !isParrying()) {
    p.guard = false; p.guardT = 0; p.stamina = Math.max(0, (p.stamina || 0) - 20);
  }
  const c = calcAnimalAttack(def.dmg * (mv ? mv.mul : 1), def.critMul, rolls, { dodgeAdd: mv && mv.break ? -0.03 : 0 });
  if (c.parried) {
    trainMany(def.onDodge);
    p.counterT = COUNTER_T;
    o.windup = 0; o.windupTotal = 0; o.moveIdx = -1;
    addFloat(p.x, p.y, '完美招架！反击！', { h: 118, color: '#ffe066', size: 25 });
    if (typeof sfx === 'function') sfx('parry');
    return;
  }
  if (c.dodged) {
    trainMany(def.onDodge);
    p.counterT = COUNTER_T;
    addFloat(p.x, p.y, '闪避', { h: 112, color: '#8fe3ff', size: 23 });
    if (typeof sfx === 'function') sfx('dodge');
    return;
  }
  if (c.guarded) {
    p.hp = clamp(p.hp - c.dmg, 0, 100); p.hurtBy = 'beast';
    trainMany(def.onHurt);
    addFloat(p.x, p.y, '格挡 -' + c.dmg, { h: 112, color: '#9fd8ff', size: 22 });
    if (typeof sfx === 'function') sfx('guard');
    if (p.hp <= 0) { p.hp = 0; ending('beast'); }
    return;
  }
  if (c.guardBroken) addFloat(p.x, p.y, '破防！', { h: 118, color: '#ff9a6b', size: 24 });
  p.hp = clamp(p.hp - c.dmg, 0, 100);
  p.hurtBy = 'beast';
  addWild(2, '受伤', { float: true, silent: true });
  trainMany(def.onHurt);
  addFloat(p.x, p.y, '-' + c.dmg, {
    h: 112, color: c.crit ? '#ff4d4d' : '#ff8a7a', size: c.crit ? 32 : 24,
    crit: c.crit, sub: c.crit ? '效果拔群！' : '',
  });
  if (typeof sfx === 'function') sfx(c.crit ? 'critHurt' : 'hurt');
  if (def.poison && p.hp > 0 && (!mv || mv.poison !== false)) {
    const poisoned = (rolls && typeof rolls.poison === 'boolean') ? rolls.poison : rnd() < 0.45;
    if (poisoned) { p.poison = true; addWild(1.5, '中毒', { float: true, silent: true }); toast('伤口一阵发麻——蛇毒在身体里蔓延，嚼清热草能解！', 'warn'); }
  }
  if (p.hp <= 0) { p.hp = 0; ending('beast'); }
}
function animalVictory(o, def, wpn) {
  trainMany(def.onWin);
  const isBoar = o.t === 'boar';
  const lootId = isBoar ? 'boar_raw' : 'snake_raw';
  const n = isBoar ? (2 + (rnd() < 0.35 ? 1 : 0)) : (rnd() < (hasSpear() ? 0.9 : 0.85) ? 2 : 1);
  // 格满或背不动：击杀仍然成功，但肉只能带走装得下的部分
  const room = bagHasRoomFor(lootId);
  const gotN = room ? give(lootId, n) : 0;
  if (typeof sfx === 'function') sfx('victory');
  const fp = { x: o.x + 0.5, y: o.y + 0.5, h: (OBJ_HOFF[o.t] || 42) + 52 };
  addFloat(fp.x, fp.y, '击倒！', { h: fp.h, color: '#ffe066', size: 26, dur: 1.25 });
  if (gotN > 0) {
    G._giveNote = '';
    const short = gotN < n ? `（背不动，剩下 ${n - gotN} 份留在原地）` : '';
    toast((isBoar ? `你用${wpn.n}击倒了野猪！得到 ${gotN} 份野猪肉，力量和体魄都长进了一截。` : `你打死了花斑蛇，剥下 ${gotN} 份蛇肉；身手又灵活了一点。`) + short, short ? 'warn' : 'good');
  } else {
    bagFullNotify('auto');
    const meat = isBoar ? '野猪肉' : '蛇肉';
    toast(isBoar ? `你用${wpn.n}击倒了野猪！但背包满了或背不动（${bagWeight().toFixed(1)}/${carryCap().toFixed(1)} kg），${n} 份${meat}只好留在原地。` : `你打死了花斑蛇！但背包满了或背不动（${bagWeight().toFixed(1)}/${carryCap().toFixed(1)} kg），${n} 份${meat}带不走。`, 'warn');
    G._giveNote = '';
  }
  const x = o.x, y = o.y, t = o.t;
  scheduleRespawn(o);
  G.flags.lastHunt = { t, x, y, gm: G.gm };
}

/* ---------- 空击动作（v0.23）：J 手击（手持当前武器）/ K 踢击（徒手） ----------
 * 不要求附近有目标：对着空气也能出拳 / 踢腿；若面朝方向近处有可战斗动物则直接接入现有伤害、20% 效果拔群与反击结算。 */
const KICK_WEAPON = { n: '踢击', ic: '🦵', dmg: 8, dur: 0.50, critMul: 1.7 };
function playerFacingVec(p) {
  if (p.dirv === -1) return [0, -1];
  if (p.dirv === 1) return [0, 1];
  return [p.face < 0 ? -1 : 1, 0];
}
function findStrikeTarget(kind) {
  const p = G.player;
  // v0.41：长矛手长按等级递进（竹 1.75 / 铁 1.9 / 金 2.1），金矛不再比铁矛短
  const wid = kind === 'kick' ? 'kick' : (typeof currentWeaponId === 'function' ? currentWeaponId() : 'fist');
  const reach = kind === 'kick' ? 1.85 : (wid === 'gold_spear' ? 2.1 : wid === 'iron_spear' ? 1.9 : wid === 'spear' ? 1.75 : 1.55);
  const f = playerFacingVec(p);
  let best = null, bestScore = 1e9;
  for (const o of getNearbyObjs(G, p.x, p.y, reach + 1.2)) {
    if (!WILD_ANIMALS[o.t]) continue;
    const dx = o.x + 0.5 - p.x, dy = o.y + 0.5 - p.y;
    const d = Math.hypot(dx, dy);
    if (d > reach) continue;
    // 屏幕方向锥形判定（和角色的侧面 / 正面视图一致）
    const sdx = (dx - dy) * 32, sdy = (dx + dy) * 16;
    const sl = Math.hypot(sdx, sdy) || 1;
    const dot = (sdx * f[0] + sdy * f[1]) / sl;
    if (dot < 0.05) continue;
    const score = d - dot * 0.35;
    if (score < bestScore) { bestScore = score; best = o; }
  }
  // v0.33：野人也可以被 J 手击 / K 脚踢直接打到（伪物件携带 _r 引用）
  if (Array.isArray(G.raiders)) {
    for (const r of G.raiders) {
      if (!r || r.dead) continue;
      const dx = r.x - p.x, dy = r.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d > reach + 0.2) continue;
      const sdx = (dx - dy) * 32, sdy = (dx + dy) * 16;
      const sl = Math.hypot(sdx, sdy) || 1;
      const dot = (sdx * f[0] + sdy * f[1]) / sl;
      if (dot < 0.05) continue;
      const score = d - dot * 0.35;
      if (score < bestScore) { bestScore = score; best = { t: 'raider', x: r.x - 0.5, y: r.y - 0.5, _r: r }; }
    }
  }
  // v0.43：潮脊巨兽也可以被 J / K / F 直接打到
  const boss = (typeof findBossObj === 'function') ? findBossObj() : null;
  if (boss && boss.hp > 0) {
    const dx = boss.x + 0.5 - p.x, dy = boss.y + 0.5 - p.y;
    const d = Math.hypot(dx, dy);
    if (d <= reach + 1.25) {
      const sdx = (dx - dy) * 32, sdy = (dx + dy) * 16;
      const sl = Math.hypot(sdx, sdy) || 1;
      const dot = (sdx * f[0] + sdy * f[1]) / sl;
      if (dot > 0.05) {
        const score = d - dot * 0.35;
        if (score < bestScore) { bestScore = score; best = boss; }
      }
    }
  }
  return best;
}
function tryStrike(kind, rolls) {
  if (!G || G.over || G.paused || G.speed === 0) return false;
  const p = G.player;
  if (p.action || p.eat > 0 || p.dodge) return false;
  // 同一套动作未挥到后段不允许连按，避免鬼畜；挥到 66% 后可以接下一击
  if (p.strike && p.strike.t < p.strike.dur * 0.66) return false;
  ensureAttrs();
  // v0.39：出手消耗精力（徒手 12 / 脚踢 10 / 刀 9），且消耗后进入恢复延迟
  ensureStamina();
  p.guard = false; p.guardT = 0;
  const wid0 = kind === 'kick' ? 'kick' : currentWeaponId();
  const staCost = kind === 'kick' ? 10 : (wid0 === 'knife' ? 9 : 12);
  if (p.stamina < staCost) {
    addFloat(p.x, p.y, '精力不足', { h: 112, color: '#ffcf7a', size: 21 });
    if (typeof sfx === 'function') sfx('deny');
    return false;
  }
  p.stamina = Math.max(0, p.stamina - staCost);
  p.staminaDelay = 1.0;
  const dur = kind === 'kick' ? 0.46 : 0.30;
  const o = findStrikeTarget(kind);
  p.strike = { type: kind === 'kick' ? 'kick' : 'hand', t: 0, dur, hit: !!o };
  if (o && o.t === 'raider') {
    const wpn = kind === 'kick' ? KICK_WEAPON : currentWeapon();
    playerAttackRaider(o._r, rolls, wpn);
  } else if (o && o.t === 'boss') {
    const wpn = kind === 'kick' ? KICK_WEAPON : currentWeapon();
    playerAttackBoss(o, rolls, wpn);
  } else if (o) {
    const wpn = kind === 'kick' ? KICK_WEAPON : currentWeapon();
    playerAttackAnimal(o, rolls, wpn);
  } else if (typeof sfx === 'function') {
    sfx('swing');        // 空击：只出拳风
  }
  G.dirtyHud = true;
  return true;
}

/* ---------- v0.39 精力、翻滚与格挡 / 完美招架 ---------- */
const STAMINA_MAX = 100;
const DODGE_COST = 24, DODGE_CD = 1.05, DODGE_DUR = 0.30, DODGE_SPEED = 7.6;
const STAMINA_REGEN_DELAY = 1.0;      // 出手 / 翻滚 / 格挡后恢复延迟（秒）
const GUARD_DRAIN = 6;                // 举盾 / 格挡时每秒消耗精力
const GUARD_WINDOW = 0.22;            // v0.43：按下 Z 后 0.22 秒内挨打 = 完美招架（原 0.16 太苛刻）
const GUARD_REDUCE = 0.35;            // 普通格挡只吃 35% 伤害
const COUNTER_T = 0.8;                // 招架 / 滚过攻击后的反击窗口（秒）
const COUNTER_MUL = 1.35;             // 反击伤害倍率
function isPickId(id) { return id === 'pick' || id === 'iron_pick' || id === 'gold_pick'; }
function isSpearId(id) { return id === 'spear' || id === 'iron_spear' || id === 'gold_spear'; }
function isAxeId(id) { return id === 'axe' || id === 'iron_axe' || id === 'gold_axe'; }
function ensureStamina() {
  if (!G || !G.player) return 100;
  const p = G.player;
  if (typeof p.stamina !== 'number' || !isFinite(p.stamina)) p.stamina = STAMINA_MAX;
  if (typeof p.staminaDelay !== 'number' || !isFinite(p.staminaDelay)) p.staminaDelay = 0;
  if (typeof p.guardT !== 'number' || !isFinite(p.guardT)) p.guardT = 0;
  if (typeof p.counterT !== 'number' || !isFinite(p.counterT)) p.counterT = 0;
  if (typeof p.guard !== 'boolean') p.guard = false;
  p.stamina = clamp(p.stamina, 0, STAMINA_MAX);
  return p.stamina;
}
function isDodging() {
  return !!(G && G.player && G.player.dodge);
}
function isGuarding() {
  return !!(G && G.player && G.player.guard && !G.player.dodge);
}
function isParrying() {
  const p = G && G.player;
  return !!(p && p.guard && (p.guardT || 0) <= GUARD_WINDOW);
}
/* 把一次原始伤害交给格挡结算：完美招架 0 伤并开反击窗口；普通格挡只吃 35%；精力见底则破防 */
function applyGuard(raw) {
  const p = G && G.player;
  if (!p || !p.guard) return { guarded: false, dmg: raw };
  if ((p.guardT || 0) <= GUARD_WINDOW) {
    p.counterT = COUNTER_T;
    p.stamina = Math.min(STAMINA_MAX, (p.stamina || 0) + 10);
    p.staminaDelay = Math.min(p.staminaDelay || 0, 0.3);
    p.guard = false;
    G.flags = G.flags || {};
    G.flags.parries = (G.flags.parries || 0) + 1;
    G._parryFlash = 0.42;     // v0.43：完美招架画面慢闪反馈
    G._parrySlow = 0.24;
    return { parried: true, guarded: true, dmg: 0 };
  }
  p.stamina = Math.max(0, (p.stamina || 0) - 8);
  p.staminaDelay = 0.9;
  if (p.stamina <= 0) { p.guard = false; return { guardBroken: true, guarded: false, dmg: raw }; }
  return { guarded: true, dmg: Math.max(1, Math.round(raw * GUARD_REDUCE)) };
}
/* E 键：朝移动方向（站定时朝面朝方向）翻滚一小段，期间无敌，消耗精力 */
function tryDodge() {
  if (!G || G.over || G.paused || G.speed === 0) return false;
  const p = G.player;
  if (p.action || p.eat > 0 || p.dodge || p.dodgeCd > 0) return false;
  if (typeof carrySpeedMul === 'function' && carrySpeedMul() <= 0) { toast('背得太重，滚不动了。', 'warn'); return false; }
  ensureStamina();
  if (p.stamina < DODGE_COST) {
    addFloat(p.x, p.y, '精力不足', { h: 112, color: '#ffcf7a', size: 21 });
    if (typeof sfx === 'function') sfx('deny');
    return false;
  }
  let mx = 0, my = 0;
  if (KEYS.w || KEYS.arrowup) { mx -= 1; my -= 1; }
  if (KEYS.s || KEYS.arrowdown) { mx += 1; my += 1; }
  if (KEYS.a || KEYS.arrowleft) { mx -= 1; my += 1; }
  if (KEYS.d || KEYS.arrowright) { mx += 1; my -= 1; }
  let len = Math.hypot(mx, my);
  if (len < 0.01) { const f = playerFacingVec(p); mx = f[0]; my = f[1]; len = 1; }
  p.stamina = Math.max(0, p.stamina - DODGE_COST);
  p.staminaDelay = 1.1;
  p.guard = false; p.guardT = 0;
  p.dodge = { t: 0, dur: DODGE_DUR, vx: mx / len * DODGE_SPEED, vy: my / len * DODGE_SPEED };
  p.dodgeCd = DODGE_CD;
  p.strike = null;
  addFloat(p.x, p.y, '闪避！', { h: 112, color: '#8fe3ff', size: 22 });
  if (typeof sfx === 'function') sfx('dodge');
  G.flags = G.flags || {};
  G.flags.dodges = (G.flags.dodges || 0) + 1;
  return true;
}

/* ---------- 锻炼（T 键） ---------- */
function doExercise() {
  if (!G || G.over) return;
  const p = G.player;
  if (p.action) { toast('先把手里的事做完。'); return; }
  if (p.hunger < 22 || p.thirst < 22) {
    toast(`${p.hunger < 22 ? '饿' : '渴'}得没力气，先吃点东西 / 喝水再来锻炼。`, 'warn');
    return;
  }
  const dur = 1.35;
  const o = { t: 'exercise', fake: true };
  p.action = { o, label: '锻炼', start: G.gm, dur: dur * gameMinPerSec(G), end: G.gm + dur * gameMinPerSec(G) };
}