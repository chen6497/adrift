/* =========================================================
 * v0.43 岩山北面的礁岩巨兽「潮脊巨兽」与海水过滤器产出
 *   - 三招可读前摇：钳击 / 甩尾 / 蓄力破防（前摇浮字 + 蓄力光纹）
 *   - 击败必掉「海晶滤芯」seacrystal（造海水过滤器的关键材料）
 *   - 背包满时滤芯会就地化作可拾取的补给箱，不会把关键材料吞掉
 * ========================================================= */
const BOSS_DEF = {
  key: 'boss', n: '潮脊巨兽', emoji: '🦖', maxHp: 165, dmg: 15, critMul: 1.55,
  aggroR: 11, loseR: 16,
  moves: [
    { id: 'claw',  n: '钳击！',     windup: 0.68, mul: 1.00, reach: 2.0, cd: 1.55, break: false },
    { id: 'tail',  n: '甩尾横扫！', windup: 0.90, mul: 1.15, reach: 2.8, cd: 1.95, break: false },
    { id: 'charge',n: '蓄力破防！', windup: 1.18, mul: 1.45, reach: 2.4, cd: 2.40, break: true },
  ],
};
function findBossObj() {
  if (!G) return null;
  if (G._boss && G._boss.id >= 0 && G._boss.t === 'boss') return G._boss;
  for (const o of (G.objs || [])) if (o.t === 'boss') { G._boss = o; return o; }
  return null;
}
function bossSubLabel(o) {
  if (!o) return '';
  ensureBossState(o);
  const wpn = currentWeapon();
  const dmg = Math.round((wpn.dmg + weaponPolishBonus(wpn === currentWeapon() ? currentWeaponId() : '')) * attrDamageMul() * (typeof wildCombatMul === 'function' ? wildCombatMul() : 1));
  return `🦖 潮脊巨兽 生命 ${Math.ceil(o.hp)}/${o.maxHp} · 你的武器：${wpn.ic} ${wpn.n}（伤害约 ${dmg}）· 看前摇：钳击 / 甩尾 / 蓄力破防`;
}
function ensureBossState(o) {
  if (!o || o.t !== 'boss') return null;
  const def = BOSS_DEF;
  if (!(o.maxHp > 0)) o.maxHp = def.maxHp;
  if (!(o.hp > 0) && o.hp !== 0) o.hp = o.maxHp;
  if (o.hp > o.maxHp) o.hp = o.maxHp;
  if (typeof o.attackCd !== 'number') o.attackCd = 1.1;
  if (typeof o.windup !== 'number') o.windup = 0;
  if (typeof o.windupTotal !== 'number') o.windupTotal = 0;
  if (typeof o.moveIdx !== 'number') o.moveIdx = -1;
  if (typeof o.aggro !== 'boolean') o.aggro = false;
  if (typeof o.hurtFlash !== 'number') o.hurtFlash = 0;
  return o;
}
function bossMove(o) {
  const i = clamp(o.moveIdx | 0, 0, BOSS_DEF.moves.length - 1);
  return BOSS_DEF.moves[i];
}
/* 按整数格移动 Boss：同步清理旧格 G.grid、迁移空间桶，绝不留下隐形墙 */
function bossCanStep(o, nx, ny) {
  const N = G.size;
  if (nx < 1 || ny < 1 || nx >= N - 1 || ny >= N - 1) return false;
  const t = walkTileAt(G, nx + 0.5, ny + 0.5);
  if (t < 0 || !TERRAIN[t] || !TERRAIN[t].walk) return false;
  const gi = ny * N + nx, cur = G.grid[gi];
  if (cur >= 0 && cur !== o.id) return false;
  return true;
}
function moveBossTile(o, nx, ny) {
  const N = G.size, ox = Math.round(o.x), oy = Math.round(o.y);
  if (nx === ox && ny === oy) return false;
  if (!bossCanStep(o, nx, ny)) return false;
  const oldK = objBktKey(ox, oy), newK = objBktKey(nx, ny);
  if (G._objBuckets && oldK !== newK) {
    const arr = G._objBuckets.get(oldK);
    if (arr) {
      const i = arr.indexOf(o);
      if (i >= 0) { arr[i] = arr[arr.length - 1]; arr.pop(); }
      if (!arr.length) G._objBuckets.delete(oldK);
    }
    let narr = G._objBuckets.get(newK);
    if (!narr) { narr = []; G._objBuckets.set(newK, narr); }
    narr.push(o);
  }
  const oi = oy * N + ox;
  if (G.grid[oi] === o.id) G.grid[oi] = -1;
  o.x = nx; o.y = ny;
  G.grid[ny * N + nx] = o.id;
  G._miniAt = 0;
  return true;
}
function bossStepToward(o, tx, ty) {
  const dx = tx - (o.x + 0.5), dy = ty - (o.y + 0.5);
  const sx = dx > 0.25 ? 1 : dx < -0.25 ? -1 : 0, sy = dy > 0.25 ? 1 : dy < -0.25 ? -1 : 0;
  const cands = Math.abs(dx) > Math.abs(dy)
    ? [[sx, 0], [0, sy], [sx, sy], [-sx, sy], [sx, -sy]]
    : [[0, sy], [sx, 0], [sx, sy], [sx, -sy], [-sx, sy]];
  for (const [mx, my] of cands) {
    if (!mx && !my) continue;
    if (moveBossTile(o, Math.round(o.x) + mx, Math.round(o.y) + my)) return true;
  }
  return false;
}
function bossTick(gdt) {
  const o = findBossObj();
  if (!o || !G || G.over || G.paused) return;
  ensureBossState(o);
  if (!(o.hp > 0)) { o.windup = 0; return; }
  o.x = Math.round(o.x); o.y = Math.round(o.y);
  if (typeof o.homeX !== 'number') { o.homeX = o.x; o.homeY = o.y; }
  if (typeof o.stepCd !== 'number') o.stepCd = 0;
  o.hurtFlash = Math.max(0, (o.hurtFlash || 0) - gdt * 3.2);
  const p = G.player;
  const dx = p.x - (o.x + 0.5), dy = p.y - (o.y + 0.5);
  const dist = Math.hypot(dx, dy) || 0.0001;
  o.attackCd = Math.max(0, (o.attackCd || 0) - gdt);
  o.stepCd = Math.max(0, o.stepCd - gdt);
  if (dist > BOSS_DEF.loseR) {
    o.aggro = false; o.windup = 0; o.moveIdx = -1;
    // 脱战后慢慢退回自己的礁石滩领地
    if (Math.hypot(o.homeX - o.x, o.homeY - o.y) > 1.5 && o.stepCd <= 0) {
      if (bossStepToward(o, o.homeX + 0.5, o.homeY + 0.5)) o.stepCd = 0.65;
    }
    return;
  }
  if (dist <= BOSS_DEF.aggroR) o.aggro = true;
  if (!o.aggro) return;
  if (o.windup > 0) {
    o.windup -= gdt;
    if (o.windup <= 0) {
      const mv = bossMove(o);
      o.windup = 0; o.moveIdx = -1;
      o.attackCd = mv.cd;
      if (dist <= mv.reach + 0.45) bossHitPlayer(o, mv);
      else addFloat(o.x + 0.5, o.y + 0.5, '落空', { h: 110, color: '#e6e0c8', size: 20 });
    }
    return;
  }
  if (dist <= 2.45 && o.attackCd <= 0) {
    const idx = Math.floor(rnd() * BOSS_DEF.moves.length);
    o.moveIdx = idx;
    const mv = BOSS_DEF.moves[idx];
    o.windup = o.windupTotal = mv.windup;
    addFloat(o.x + 0.5, o.y + 0.5, '⚠ ' + mv.n, { h: 126, color: mv.break ? '#ff6b5a' : '#ffd166', size: 24, dur: Math.max(0.7, mv.windup) });
    if (typeof sfx === 'function') sfx('warn');
    return;
  }
  // 一格一格逼近玩家（重甲巨兽踏步前进，不穿水、不穿树、不越领地）
  if (dist > 1.65 && o.stepCd <= 0) {
    const hx = o.x + 0.5 - (o.homeX + 0.5), hy = o.y + 0.5 - (o.homeY + 0.5);
    if (Math.hypot(hx, hy) < 24 || (hx * dx + hy * dy) < 0) {
      if (bossStepToward(o, p.x, p.y)) o.stepCd = 0.42;
      else o.stepCd = 0.25;
    }
  }
}
function bossHitPlayer(o, mv) {
  const p = G.player;
  if (G.over) return;
  if (mv.break && isGuarding() && !isParrying()) {
    p.guard = false; p.guardT = 0; p.stamina = 0;
    addFloat(p.x, p.y, '破防！', { h: 118, color: '#ff9a6b', size: 25 });
  }
  const c = calcAnimalAttack(Math.round(BOSS_DEF.dmg * mv.mul), BOSS_DEF.critMul, null, { dodgeAdd: -0.02 });
  if (c.parried) {
    o.windup = 0; o.attackCd = mv.cd + 0.9;
    p.counterT = COUNTER_T;
    trainAttr('agi', 0.08);
    addFloat(p.x, p.y, '完美招架！反击！', { h: 120, color: '#ffe066', size: 26 });
    addFloat(o.x + 0.5, o.y + 0.5, '踉跄！', { h: 116, color: '#ffe066', size: 22 });
    if (typeof sfx === 'function') sfx('parry');
    return;
  }
  if (c.dodged) {
    p.counterT = COUNTER_T;
    addFloat(p.x, p.y, '闪避', { h: 114, color: '#8fe3ff', size: 24 });
    if (typeof sfx === 'function') sfx('dodge');
    return;
  }
  if (c.guarded) {
    p.hp = clamp(p.hp - c.dmg, 0, 100); p.hurtBy = 'beast';
    addFloat(p.x, p.y, '格挡 -' + c.dmg, { h: 112, color: '#9fd8ff', size: 23 });
    if (typeof sfx === 'function') sfx('guard');
    if (p.hp <= 0) { p.hp = 0; ending('beast'); }
    return;
  }
  p.hp = clamp(p.hp - c.dmg, 0, 100);
  p.san = clamp(p.san - 4, 0, 100);
  p.hurtBy = 'beast';
  addWild(2.5, '巨兽重击', { float: true, silent: true });
  addFloat(p.x, p.y, '-' + c.dmg, { h: 112, color: c.crit ? '#ff4d4d' : '#ff8a7a', size: c.crit ? 34 : 26, crit: c.crit, sub: c.crit ? '效果拔群！' : '' });
  if (typeof sfx === 'function') sfx(c.crit ? 'critHurt' : 'hurt');
  if (p.hp <= 0) { p.hp = 0; ending('beast'); }
}
function playerAttackBoss(o, rolls, wpnOverride) {
  const p = G.player;
  if (!o || o.t !== 'boss' || !(o.hp > 0) || G.over) return;
  ensureBossState(o);
  const wpn = wpnOverride || currentWeapon();
  const hit = calcPlayerDamage(wpn, true, rolls && rolls.hit);
  const wid = (wpnOverride === KICK_WEAPON) ? 'kick' : currentWeaponId();
  let trait = '';
  if (isPickId(wid)) { hit.dmg = Math.round(hit.dmg * 1.2); trait = '破甲'; }
  else if (isSpearId(wid) && o.windup > 0) { hit.dmg = Math.round(hit.dmg * 1.25); trait = '穿刺'; }
  o.hp = Math.max(0, o.hp - hit.dmg);
  o.hurtFlash = 1;
  o.aggro = true;
  trainMany({ str: 0.08, vit: 0.05, agi: 0.04, sta: 0.03 });
  addFloat(o.x + 0.5, o.y + 0.5, '-' + hit.dmg, {
    h: 122, color: hit.crit ? '#ffb347' : '#fff3c4', size: hit.crit ? 36 : 27,
    crit: hit.crit, sub: hit.counter ? '反击！' : (hit.crit ? '效果拔群！' : trait),
  });
  if (typeof sfx === 'function') sfx(hit.crit ? 'crit' : 'hit');
  if (hit.crit || isAxeId(wid)) {
    o.windup = 0; o.moveIdx = -1;
    o.attackCd = Math.max(o.attackCd, hit.crit ? 1.15 : 0.65);
    addFloat(o.x + 0.5, o.y + 0.5, hit.crit ? '踉跄！' : '破防！', { h: 142, color: '#ffe066', size: 23 });
  }
  if (o.hp <= 0) bossVictory(o, wpn);
}
function bossVictory(o, wpn) {
  o.windup = 0; o.aggro = false;
  G.flags = G.flags || {};
  G.flags.bossDefeated = true;
  trainMany({ str: 0.35, vit: 0.25, agi: 0.2, sta: 0.15 });
  if (typeof sfx === 'function') sfx('victory');
  addFloat(o.x + 0.5, o.y + 0.5, '巨兽倒下！', { h: 140, color: '#ffe066', size: 30, dur: 1.5 });
  const loot = { seacrystal: 1, iron: 2, stone: 3 };
  if (!bagFitAfter(null, loot).ok) {
    // 关键滤芯不能丢：就地留一只可撬开的残骸补给箱
    addObj('cache', o.x, o.y, {
      loot: { seacrystal: 1, iron: 2 },
      note: '潮脊巨兽的甲壳缝里凝着一枚泛青光的海晶滤芯——这正是老秦蓝图上要的东西。',
      looted: false, avail: true, regrow: 0,
    });
    G._giveNote = '';
    toast(`你用${wpn.n}放倒了潮脊巨兽！背包装不下战利品，甲壳里的「海晶滤芯」连同铁片已经留在原地，按 F 收起。`, 'warn');
    return;
  }
  give('seacrystal', 1); give('iron', 2); give('stone', 3);
  G._giveNote = '';
  toast(`你用${wpn.n}放倒了潮脊巨兽！从它背脊甲缝里剖出一枚泛青光的「海晶滤芯」，还有铁片×2、石料×3——现在可以按老秦的蓝图造海水过滤器了。`, 'good');
}

/* 海水过滤器：靠海沙滩建造，海水慢慢滤成干净竹杯水（最多 4 杯） */
function saltFilterTick(o, dg) {
  if (!o || o.t !== 'salt_filter') return;
  if (!(o.water >= 0)) o.water = 0;
  if (o.water < 4) {
    o.water = Math.min(4, o.water + dg * 0.018);
    if (o.water >= 4 && !o._fullNoted) { o._fullNoted = true; toast('海水过滤器接满了 4 杯淡水——按 F 收成竹杯清水。', 'good'); }
  } else o._fullNoted = true;
}
function saltFilterAction(o) {
  const n = Math.floor(o.water || 0);
  if (n < 1) { toast('滤芯还在慢慢渗水，大约要等一阵子（每杯约 1 小时）；滤出来的是干净淡水，不涨野性。'); return; }
  if (!bagCanFitGain({ cup_w: n })) { bagFullNotify(); return; }
  give('cup_w', n);
  o.water = Math.max(0, (o.water || 0) - n);
  o._fullNoted = false;
  addWild(-0.12 * n, '滤出的淡水', { float: true, silent: true });
  toast(`从海水过滤器接了 ${n} 杯清甜的淡水（竹杯水）——海晶滤芯把盐分和杂质都滤掉了。`, 'good');
  if (typeof sfx === 'function') sfx('drink');
}
