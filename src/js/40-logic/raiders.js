/* =========================================================
 * 野人袭击事件逻辑（v0.33 / v0.34 平衡）
 *   - 每 6 天一波：第 6、12、18… 天 16:00 预警、17:00 来袭；第 N 波 min(N, 6) 人
 *   - 每个野人 30% 概率精英，但每波最多只有 1 个精英；精英用主角未选性别的角色精灵（野人化涂装）
 *   - 野人是实时敌怪：从四周逼近、蓄力挥棒、可被 J/K/F 与当前武器击退
 *   - 打不过可以跑：野人追丢 14 秒后撤退，但撤退前会洗劫最近的庇护所（耐久 -25%，砸光则倒塌留废墟）
 *   - 全部击退：野性 -2（守住营地也守住人性），掉落破布 / 铁片 / 饼干 / 急救包
 *   - 精英属性约为普通 1.8 倍生命、1.5 倍伤害、更快出手
 * ========================================================= */
function defaultRaidState() {
  return { doneDay: 0, warnedDay: 0, wave: 0, active: false, killed: 0, lost: 0, cleared: 0, lastResult: null, nextDay: RAID_FIRST_DAY };
}
function ensureRaidState() {
  if (!G) return null;
  if (!G.raid || typeof G.raid !== 'object') G.raid = defaultRaidState();
  const st = G.raid;
  if (!Array.isArray(G.raiders)) G.raiders = [];
  for (const k of ['doneDay', 'warnedDay', 'wave', 'killed', 'lost', 'cleared']) {
    if (typeof st[k] !== 'number' || !isFinite(st[k])) st[k] = 0;
  }
  st.active = !!st.active;
  for (const r of G.raiders) {
    if (!r || typeof r !== 'object') continue;
    if (!(r.maxHp > 0)) r.maxHp = r.elite ? RAIDER_ELITE.hp : RAIDER_BASE.hp;
    if (!(r.hp >= 0)) r.hp = r.maxHp;
    if (typeof r.attackCd !== 'number') r.attackCd = 0.5;
    if (typeof r.windup !== 'number') r.windup = 0;
    if (typeof r.stagger !== 'number') r.stagger = 0;
    if (typeof r.anim !== 'number') r.anim = 0;
    if (typeof r.x !== 'number' || typeof r.y !== 'number') { r.x = G.player ? G.player.x + 2 : 1; r.y = G.player ? G.player.y : 1; }
    if (!r.gender) r.gender = r.elite ? (G.player && G.player.gender === 'f' ? 'm' : 'f') : 'm';
    if (!r.dirv && r.dirv !== 0) r.dirv = 1;
    if (!r.face) r.face = 1;
    if (!r.role) r.role = r.elite ? 'elite' : 'normal';
    if (!(r.atkCdBase > 0)) r.atkCdBase = r.elite ? RAIDER_ELITE.attackCd : RAIDER_BASE.attackCd;
    if (!(r.windupBase > 0)) r.windupBase = r.elite ? RAIDER_ELITE.windup : RAIDER_BASE.windup;
  }
  return st;
}
function raidWaveForDay(day) {
  return (day >= RAID_FIRST_DAY && day % RAID_INTERVAL_DAYS === 0) ? Math.floor(day / RAID_INTERVAL_DAYS) : 0;
}
function nextRaidDay() {
  if (!G) return RAID_FIRST_DAY;
  const st = ensureRaidState();
  const day = dayOf(G);
  let next = Math.max(RAID_FIRST_DAY, (Math.floor(st.doneDay / RAID_INTERVAL_DAYS) + 1) * RAID_INTERVAL_DAYS);
  while (next < day) next += RAID_INTERVAL_DAYS;
  return next;
}
function aliveRaiders() {
  if (!G || !Array.isArray(G.raiders)) return [];
  return G.raiders.filter(r => r && !r.dead);
}
function hasActiveRaid() {
  if (!G || !G.raid || !G.raid.active) return false;
  return aliveRaiders().length > 0;
}
function raidEnemyGender(role) {
  // 主角男 → 未选女角色（f）；主角女 → 未选男角色（m）；普通野人随机
  const hero = G && G.player && G.player.gender === 'f' ? 'f' : 'm';
  if (role === 'elite') return hero === 'f' ? 'm' : 'f';
  return rnd() < 0.5 ? 'f' : 'm';
}
function raiderRoleDef(r) {
  if (r && r.elite) return RAIDER_ELITE;
  return (r && RAIDER_ROLES && RAIDER_ROLES[r.role]) ? RAIDER_ROLES[r.role] : RAIDER_ROLES.normal;
}
function raiderAtkBase(r) {
  if (r && r.elite) return RAIDER_ELITE;
  return (r && r.atkCdBase > 0) ? { attackCd: r.atkCdBase, windup: r.windupBase || RAIDER_BASE.windup } : RAIDER_BASE;
}

/* 在玩家周围 9~14 格的可行走陆地上找一个野人落脚点 */
function findRaiderSpawn(idx, count) {
  const p = G.player, N = G.size;
  const ok = (x, y) => {
    if (x < 1 || y < 1 || x >= N - 1 || y >= N - 1) return false;
    if (tileBlockedForCircle(G, Math.floor(x), Math.floor(y))) return false;
    if (blockedAt(G, x, y)) return false;
    return true;
  };
  for (let attempt = 0; attempt < 72; attempt++) {
    const base = count > 1 ? (idx / count) * Math.PI * 2 : 0;
    const ang = base + 0.35 + (attempt % 6) * 0.35 + rnd() * 0.5;
    const rad = 9 + rnd() * 5;
    let x = p.x + Math.cos(ang) * rad, y = p.y + Math.sin(ang) * rad;
    if (!ok(x, y)) continue;
    const res = resolveCircleWorld(G, x, y, 0.31);
    if (Math.hypot(res.x - p.x, res.y - p.y) < 5.5) continue;
    return { x: res.x, y: res.y };
  }
  // 兜底：由近到远找第一块可行走陆地
  for (let rad = 3; rad <= 15; rad++) {
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      const x = p.x + Math.cos(a) * rad, y = p.y + Math.sin(a) * rad;
      if (!ok(x, y)) continue;
      const res = resolveCircleWorld(G, x, y, 0.31);
      return { x: res.x, y: res.y };
    }
  }
  return { x: p.x + 1.5, y: p.y + 0.5 };
}

/* 生成第 day 天的一波野人；测试可通过 opts.eliteFlags 指定每个野人是否精英（仍受每波最多 1 精英限制） */
function spawnRaid(day, opts) {
  if (!G || G.over) return [];
  const st = ensureRaidState();
  opts = opts || {};
  const wave = Math.max(1, Math.floor(day / RAID_INTERVAL_DAYS));
  const count = opts.count === undefined ? Math.min(wave, RAID_MAX_COUNT) : Math.max(1, opts.count | 0);
  const p = G.player;
  const spawned = [];
  let eliteUsed = 0;
  for (let i = 0; i < count; i++) {
    const wantElite = opts.eliteFlags ? !!opts.eliteFlags[i] : rnd() < RAID_ELITE_CHANCE;
    const elite = wantElite && eliteUsed < RAID_MAX_ELITE;
    if (elite) eliteUsed++;
    const gender = elite ? raidEnemyGender('elite') : raidEnemyGender('normal');
    const def = elite ? RAIDER_ELITE : RAIDER_BASE;
    // v0.38：第 2 波起普通野人分化为斥候/壮汉/普通，行动节奏不一样
    let role = 'normal';
    if (!elite && wave >= 2 && !opts.noRoles) {
      const rr = (i * 2 + wave) % 3;
      role = rr === 1 ? 'scout' : rr === 2 ? 'brute' : 'normal';
    }
    const rm = elite ? { n: '', hpMul: 1, dmgMul: 1, speedMul: 1, windupMul: 1, cdMul: 1, radius: RAIDER_ELITE.radius } : (RAIDER_ROLES[role] || RAIDER_ROLES.normal);
    const pos = opts.positions && opts.positions[i] ? opts.positions[i] : findRaiderSpawn(i, count);
    const hp = Math.round(def.hp * rm.hpMul);
    const r = {
      id: 'r' + day + '_' + i + '_' + (G.seedInt || 0),
      x: pos.x, y: pos.y,
      gender, elite, role,
      name: elite ? (gender === 'f' ? '精英女野人' : '精英男野人') : (rm.n || '野人'),
      hp, maxHp: hp,
      dmg: Math.round(def.dmg * rm.dmgMul), speed: def.speed * rm.speedMul,
      atkCdBase: def.attackCd * rm.cdMul, windupBase: def.windup * rm.windupMul,
      attackCd: 0.55 + i * 0.22, windup: 0, windupTotal: 0, attackAnim: 0,
      reach: def.reach, radius: rm.radius || def.radius,
      face: p.x >= pos.x ? 1 : -1, dirv: 0, anim: rnd() * 2, moving: false,
      stagger: 0, hurtFlash: 0, lostT: 0, side: i % 2 ? 1 : -1,
      dead: false, deadT: 0, cause: null,
    };
    G.raiders.push(r);
    spawned.push(r);
  }
  st.doneDay = day; st.wave = wave; st.active = true; st.killed = 0; st.lost = 0; st.lastResult = null;
  const eliteNames = spawned.filter(r => r.elite).map(r => r.name);
  const eliteTxt = eliteNames.length ? `其中 ${eliteNames.length} 个是精英（${eliteNames.join('、')}）！` : '';
  toast(`🔥 黄昏的丛林里响起嚎叫——第 ${wave} 波野人杀过来了：${count} 个野人！${eliteTxt}按 J / K 迎战，或趁现在跑远甩开他们。`, 'warn');
  if (typeof sfx === 'function') sfx('warn');
  G.flags = G.flags || {};
  G.flags.raidWaves = (G.flags.raidWaves || 0) + 1;
  G.dirtyHud = true;
  return spawned;
}

/* 每帧更新：日期预警 / 生成 / 追击 / 攻击 / 脱离 */
function raidTick(gdt, dg) {
  if (!G || G.over) return;
  const st = ensureRaidState();
  const p = G.player;
  const day = dayOf(G), hour = hourOf(G);
  const wave = raidWaveForDay(day);
  if (wave > 0) {
    if (hour >= RAID_WARN_HOUR && st.warnedDay < day && st.doneDay < day) {
      st.warnedDay = day;
      const expectN = Math.min(wave, RAID_MAX_COUNT);
      toast(`⚠️ 远处传来断断续续的骨哨声——今天 ${RAID_SPAWN_HOUR}:00 黄昏，大约 ${expectN} 个野人会来袭（最多 1 个精英野人）。趁现在备好武器、火把和体力，或者提前远离营地。`, 'warn');
      if (typeof sfx === 'function') sfx('warn');
    }
    if (hour >= RAID_SPAWN_HOUR && st.doneDay < day && !st.active) {
      spawnRaid(day);
    }
  }
  if (!G.raiders.length) return;

  /* 野人之间的简单分离，避免叠成一个人 */
  const alive = G.raiders.filter(r => !r.dead);
  for (let i = 0; i < alive.length; i++) {
    for (let j = i + 1; j < alive.length; j++) {
      const a = alive[i], b = alive[j];
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (d > 1e-4 && d < 0.78) {
        const push = (0.78 - d) * 0.5;
        const ux = dx / d, uy = dy / d;
        a.x -= ux * push; a.y -= uy * push;
        b.x += ux * push; b.y += uy * push;
      }
    }
  }

  for (const r of G.raiders) {
    if (r.dead) { r.deadT = (r.deadT || 0) + gdt; continue; }
    r.hurtFlash = Math.max(0, r.hurtFlash - gdt * 3.2);
    r.stagger = Math.max(0, r.stagger - gdt);
    r.attackCd = Math.max(0, r.attackCd - gdt);
    r.attackAnim = Math.max(0, r.attackAnim - gdt);
    /* v0.37：尖刺拒马——野人闯进桩阵会被刺伤、踉跄，并磨掉拒马耐久 */
    if (typeof getNearbyObjs === 'function') {
      const nearSpk = getNearbyObjs(G, r.x, r.y, 1.9);
      for (const o of nearSpk) {
        if (!o || o.t !== 'spikes' || o.id < 0 || !(o.hp > 0)) continue;
        if ((o.cdUntil || 0) > G.gm) continue;
        const sd = Math.hypot(o.x + 0.5 - r.x, o.y + 0.5 - r.y);
        if (sd > 0.98 + (r.radius || 0.3)) continue;
        o.cdUntil = G.gm + 1.15 * gameMinPerSec(G);
        o.hp = Math.max(0, o.hp - (r.elite ? 5 : 3));
        const spDmg = r.elite ? 8 : 12;
        r.hp = Math.max(0, r.hp - spDmg);
        r.hurtFlash = 1; r.windup = 0;
        r.stagger = Math.max(r.stagger || 0, 0.5);
        addFloat(r.x, r.y, '-' + spDmg, { h: r.elite ? 94 : 80, color: '#ffb86b', size: 23 });
        addFloat(r.x, r.y, '拒马！', { h: r.elite ? 116 : 102, color: '#ffe066', size: 20 });
        if (typeof sfx === 'function') sfx('hit');
        if (r.hp <= 0) raiderDefeated(r, { n: '尖刺拒马' });
        if (o.hp <= 0) {
          removeObj(o);
          toast('尖刺拒马被野人撞散了——营地的防线少了一道。', 'warn');
        }
        break;
      }
      if (r.dead) continue;
    }
    const dx = p.x - r.x, dy = p.y - r.y;
    const dist = Math.hypot(dx, dy) || 0.0001;
    const ux = dx / dist, uy = dy / dist;
    /* 蓄力挥棒：玩家可在 windup 期间走开躲掉 */
    if (r.windup > 0) {
      r.windup -= gdt;
      // 蓄力时面向玩家
      faceRaiderToward(r, ux, uy);
      if (r.windup <= 0) {
        r.windup = 0;
        const mv = (typeof RAIDER_MOVES !== 'undefined' && RAIDER_MOVES[r.moveIdx]) || RAIDER_MOVES[0];
        r.attackCd = (r.atkCdBase || (r.elite ? RAIDER_ELITE.attackCd : RAIDER_BASE.attackCd)) * (mv.cdMul || 1);
        if (dist <= r.reach + 0.5 + (mv.reachAdd || 0)) {
          if (typeof isDodging === 'function' && isDodging()) {
            if (G.player) G.player.counterT = COUNTER_T;   // v0.39：滚过野人横扫也可接反击
            addFloat(r.x, r.y, '闪空了！', { h: 98, color: '#8fe3ff', size: 19 });
            if (typeof sfx === 'function') sfx('swing');
          } else {
            const dead = raiderHitPlayer(r, null, mv);
            if (dead || G.over) return;
          }
        } else {
          addFloat(r.x, r.y, '落空', { h: 96, color: '#e6e0c8', size: 18 });
          if (typeof sfx === 'function') sfx('swing');
        }
      }
      r.moving = false;
      continue;
    }
    /* 追丢：跑得够远、足够久，野人骂骂咧咧退回丛林 */
    if (dist > 24) {
      r.lostT += gdt;
      if (r.lostT > 14) {
        r.dead = true; r.cause = 'retreated'; r.deadT = 1.2;
        st.lost++;
        continue;
      }
    } else r.lostT = 0;

    if (r.stagger > 0) { r.moving = false; faceRaiderToward(r, ux, uy); continue; }

    /* 近身：开始蓄力（三招之一：挥棒横扫 / 快速突刺 / 蓄力破防，头顶浮字与颜色提示） */
    if (dist <= r.reach && r.attackCd <= 0) {
      r.moveIdx = Math.floor(rnd() * ((typeof RAIDER_MOVES !== 'undefined' ? RAIDER_MOVES.length : 1) || 1));
      const mv = (typeof RAIDER_MOVES !== 'undefined' && RAIDER_MOVES[r.moveIdx]) || { n: '挥棒！', windupMul: 1, color: '#ffd166' };
      r.windupTotal = (r.windupBase || (r.elite ? RAIDER_ELITE.windup : RAIDER_BASE.windup)) * (mv.windupMul || 1);
      r.windup = r.windupTotal;
      r.attackAnim = r.windupTotal;
      r.moving = false;
      faceRaiderToward(r, ux, uy);
      addFloat(r.x, r.y, '⚠ ' + mv.n, { h: r.elite ? 118 : 104, color: mv.color, size: mv.break ? 23 : 20, dur: Math.max(0.6, r.windupTotal) });
      continue;
    }
    /* 斥候：出手后不站桩，绕着你侧移拉开半步再找机会 */
    if (r.role === 'scout' && r.attackCd > 0.15 && dist < 2.2) {
      const away = dist < 1.35 ? -1 : 0.35, side = (r.side || 1) * (dist < 1.35 ? 1 : 0.8);
      const sx = -uy * side, sy = ux * side;
      const ax = ux * away + sx, ay = uy * away + sy;
      const al = Math.hypot(ax, ay) || 1;
      const step = r.speed * 0.8 * gdt;
      const res = resolveCircleWorld(G, r.x + ax / al * step, r.y + ay / al * step, r.radius || 0.27);
      const mvx = res.x - r.x, mvy = res.y - r.y;
      r.x = res.x; r.y = res.y;
      if (Math.hypot(mvx, mvy) > 1e-4) {
        const dxs = mvx - mvy, dys = mvx + mvy;
        if (Math.abs(dys) > 0.9 * Math.abs(dxs)) { r.dirv = dys < 0 ? -1 : 1; r.face = ux > 0 ? 1 : -1; }
        else { r.dirv = 0; r.face = dxs > 0 ? 1 : -1; }
        r.moving = true; r.anim += gdt * 3.2;
      } else r.moving = false;
      continue;
    }
    /* 否则向玩家逼近 */
    if (dist > r.reach * 0.86) {
      const step = r.speed * gdt;
      let nx = r.x + ux * step, ny = r.y + uy * step;
      let res = resolveCircleWorld(G, nx, ny, r.radius || 0.3);
      let moved = Math.hypot(res.x - r.x, res.y - r.y);
      if (moved < step * 0.32) {
        // 被树 / 石头卡住：沿切线方向绕一步
        const s = r.side || 1, c = 0.7071;
        const ax = ux * c + uy * c * s, ay = -ux * c * s + uy * c;
        const res2 = resolveCircleWorld(G, r.x + ax * step, r.y + ay * step, r.radius || 0.3);
        const moved2 = Math.hypot(res2.x - r.x, res2.y - r.y);
        if (moved2 > moved) { res = res2; moved = moved2; }
      }
      const mvx = res.x - r.x, mvy = res.y - r.y;
      r.x = res.x; r.y = res.y;
      if (moved > 1e-4) {
        const dxs = mvx - mvy, dys = mvx + mvy;
        if (Math.abs(dys) > 0.9 * Math.abs(dxs)) { r.dirv = dys < 0 ? -1 : 1; }
        else { r.dirv = 0; r.face = dxs > 0 ? 1 : -1; }
        r.moving = true;
        r.anim += gdt * (r.speed / 2.55) * 1.12;
      } else r.moving = false;
    } else {
      r.moving = false;
      faceRaiderToward(r, ux, uy);
    }
  }

  /* 清理退场 / 尸体，并检查这一波是否结束 */
  G.raiders = G.raiders.filter(r => !(r.dead && (r.deadT || 0) > 2.6));
  if (st.active && aliveRaiders().length === 0) endRaid(st.killed > 0 && st.lost === 0);
}

function faceRaiderToward(r, ux, uy) {
  const dxs = ux - uy, dys = ux + uy;
  if (Math.abs(dys) > 0.9 * Math.abs(dxs)) r.dirv = dys < 0 ? -1 : 1;
  else { r.dirv = 0; r.face = dxs > 0 ? 1 : -1; }
}

function endRaid(beaten) {
  if (!G || !G.raid) return;
  const st = G.raid;
  if (!st.active && st.lastResult) return;
  st.active = false;
  st.lastResult = beaten ? 'cleared' : 'escaped';
  if (beaten) {
    st.cleared++;
    G.flags = G.flags || {};
    G.flags.raidWins = (G.flags.raidWins || 0) + 1;
    addWild(-2, '守住营地', { float: true });
    toast(`⚔️ 第 ${st.wave} 波野人被全部击退！你守住了营地，也守住了自己的人性（野性 -2）。`, 'good');
    if (typeof sfx === 'function') sfx('victory');
  } else if (st.lost > 0) {
    // v0.34：跑远甩开不再是免费脱身——野人会把气撒在最近的庇护所上
    raidPillage();
  } else {
    toast('野人的嚎叫声渐渐远去——他们退回了丛林。', 'good');
  }
  G.dirtyHud = true;
}

/* 野人追丢玩家后洗劫最近的庇护所（耐久 -25%；归零直接砸塌留废墟） */
function raidPillage() {
  if (!G || !G.player) return;
  const p = G.player;
  const list = (G._shelterObjs || G.objs || []).filter(o => o && SHELTERS[o.t]);
  if (!list.length) {
    toast('野人的嚎叫声渐渐远去——他们追丢了你的踪迹，骂骂咧咧退回了丛林。', 'good');
    return;
  }
  let best = null, bd = Infinity;
  for (const o of list) {
    const d = Math.hypot(o.x + 0.5 - p.x, o.y + 0.5 - p.y);
    if (d < bd) { bd = d; best = o; }
  }
  ensureShelterFields(best);
  const info = SHELTERS[best.t];
  const dmg = Math.max(1, Math.round(best.maxDur * 0.25));
  best.dur = Math.max(0, best.dur - dmg);
  if (best.dur <= 0.0001) {
    destroyShelter(best, 'raider', '野人');
    toast(`野人找不到你，转头把营地砸了个稀烂——你的${info.n}被砸塌了！`, 'warn');
  } else {
    toast(`野人找不到你，转头拿你的${info.n}撒气：耐久 -${dmg}（还剩 ${Math.ceil(best.dur)}/${best.maxDur}）。下次别只想着跑。`, 'warn');
  }
}

/* 野人一棒砸在玩家身上：走敏捷闪避 / 20% 效果拔群 / 体魄减伤 */
function raiderHitPlayer(r, rolls, mv) {
  const p = G.player;
  if (G.over) return true;
  ensureAttrs();
  // v0.43 蓄力破防：破掉「一直按住」的普通格挡，但挡不住时机刚好的完美招架
  if (mv && mv.break && isGuarding() && !isParrying()) {
    p.guard = false; p.guardT = 0; p.stamina = Math.max(0, (p.stamina || 0) - 18);
    addFloat(p.x, p.y, '破防！', { h: 120, color: '#ff7a5c', size: 25 });
  }
  const c = calcAnimalAttack(Math.round(r.dmg * (mv ? mv.mul : 1)), 1.65, rolls);
  if (c.parried) {
    // v0.39：完美招架——0 伤、野人踉跄、开反击窗口
    r.stagger = Math.max(r.stagger || 0, r.elite ? 0.55 : 0.95); r.windup = 0;
    trainAttr('agi', 0.05);
    addFloat(p.x, p.y, '完美招架！', { h: 118, color: '#ffe066', size: 25 });
    addFloat(r.x, r.y, '破绽！', { h: 104, color: '#ffb347', size: 22 });
    if (typeof sfx === 'function') sfx('parry');
    G.flags = G.flags || {};
    G.flags.parries = (G.flags.parries || 0) + 1;
    toast(`你${hasSpear() ? '横矛' : '架臂'}迎上${r.name}的棍棒，精准卸开力道——他收不住势，踉跄着露出破绽！`, 'good');
    return false;
  }
  if (c.dodged) {
    trainAttr('agi', 0.06);
    addFloat(p.x, p.y, '闪避', { h: 114, color: '#8fe3ff', size: 24 });
    if (typeof sfx === 'function') sfx('dodge');
    return false;
  }
  let dmg = c.dmg;
  if (c.guarded) {
    p.hp = clamp(p.hp - dmg, 0, 100);
    p.hurtBy = 'raider';
    trainAttr('vit', 0.04);
    addFloat(p.x, p.y, '格挡 -' + dmg, { h: 112, color: '#9fd8ff', size: 22 });
    if (typeof sfx === 'function') sfx('guard');
    if (p.hp <= 0) { p.hp = 0; ending('raider'); return true; }
    return false;
  }
  if (c.guardBroken) addFloat(p.x, p.y, '破防！', { h: 118, color: '#ff9a6b', size: 24 });
  if (hasSpear()) dmg = Math.max(1, Math.ceil(dmg * (has('gold_spear') ? 0.52 : has('iron_spear') ? 0.62 : 0.75))); // 横起长矛挡掉一部分力道
  p.hp = clamp(p.hp - dmg, 0, 100);
  p.san = clamp(p.san - (r.elite ? 5 : 3), 0, 100);
  p.hurtBy = 'raider';
  trainAttr('vit', 0.06);
  addWild(r.elite ? 3 : 2, '受伤', { float: true, silent: true });
  addFloat(p.x, p.y, '-' + dmg, {
    h: 112, color: c.crit ? '#ff4d4d' : '#ff8a7a', size: c.crit ? 33 : 25,
    crit: c.crit, sub: c.crit ? '效果拔群！' : '',
  });
  if (typeof sfx === 'function') sfx(c.crit ? 'critHurt' : 'hurt');
  if (c.crit) toast(`${r.name}一棒砸在你身上——效果拔群！`, 'warn');
  if (p.hp <= 0) { p.hp = 0; ending('raider'); return true; }
  return false;
}

/* 玩家一次攻击命中野人（J/K 即时挥击与 F 蓄力攻击共用） */
function playerAttackRaider(r, rolls, wpnOverride) {
  const p = G.player;
  if (!r || r.dead || G.over) return null;
  ensureAttrs();
  const wpn = wpnOverride || currentWeapon();
  const hit = calcPlayerDamage(wpn, true, rolls && rolls.hit);
  // v0.39 武器特色：镐破甲 +20%；矛在野人蓄力时穿刺 +25%；斧头重击延长踉跄 / 破防
  const wid = (wpnOverride === KICK_WEAPON) ? 'kick' : (wpnOverride ? (currentWeapon().n === wpn.n ? currentWeaponId() : '') : currentWeaponId());
  let traitSub = '';
  if (isPickId(wid)) { hit.dmg = Math.round(hit.dmg * 1.2); traitSub = '破甲'; }
  else if (isSpearId(wid) && r.windup > 0) { hit.dmg = Math.round(hit.dmg * 1.25); traitSub = '穿刺'; }
  const axeStag = isAxeId(wid);
  r.hp = Math.max(0, r.hp - hit.dmg);
  r.hurtFlash = 1;
  trainMany({ str: 0.06, vit: 0.04, agi: 0.03, sta: 0.02, dex: 0.015 });
  addFloat(r.x, r.y, '-' + hit.dmg, {
    h: r.elite ? 92 : 78, color: hit.crit ? '#ffb347' : '#fff3c4', size: hit.crit ? 34 : 25,
    crit: hit.crit, sub: hit.counter ? '反击！' : (hit.crit ? '效果拔群！' : traitSub),
  });
  if (typeof sfx === 'function') sfx(hit.crit ? 'crit' : 'hit');
  if (r.hp <= 0) { raiderDefeated(r, wpn); return { dmg: hit.dmg, crit: hit.crit, killed: true }; }
  if (hit.crit || axeStag) {
    const baseStag = hit.crit ? (r.elite ? 0.85 : (r.role === 'brute' ? 0.55 : 1.15)) : 0.4;
    const stag = baseStag * (axeStag ? 1.35 : 1);
    // v0.41：斧类被动真正生效——非暴击也造成踉跄；目标本来就踉跄时再额外延长 0.25 秒
    const wasStaggered = (r.stagger || 0) > 0.05;
    r.stagger = Math.max(r.stagger || 0, stag) + (axeStag && wasStaggered ? 0.25 : 0);
    r.windup = 0;
    addFloat(r.x, r.y, hit.crit ? (r.role === 'brute' ? '壮汉闷哼！' : '踉跄！') : '破防！', { h: r.elite ? 114 : 100, color: '#ffe066', size: 22 });
    if (hit.crit) { G.flags = G.flags || {}; G.flags.critStaggers = (G.flags.critStaggers || 0) + 1; }
  }
  return { dmg: hit.dmg, crit: hit.crit, killed: false, counter: !!hit.counter };
}

function raiderDefeated(r, wpn) {
  r.dead = true; r.deadT = 0; r.cause = 'killed';
  const st = ensureRaidState();
  st.killed++;
  G.flags = G.flags || {};
  G.flags.raidersKilled = (G.flags.raidersKilled || 0) + 1;
  trainMany({ str: 0.08, vit: 0.05, agi: 0.04 });
  addFloat(r.x, r.y, '击倒！', { h: r.elite ? 122 : 108, color: '#ffe066', size: 26, dur: 1.25 });
  if (typeof sfx === 'function') sfx('victory');
  // 战利品：普通野人掉破布（45% 饼干）；精英必掉铁片 + 破布（55% 急救包 / 70% 饼干）
  const loot = {};
  const addLoot = (id, n) => { if (id && n > 0) loot[id] = (loot[id] || 0) + n; };
  if (r.elite) {
    addLoot('iron', 1); addLoot('cloth', 1);
    for (const ch of RAID_LOOT_ELITE.chance) {
      // v0.41：统一读取数据表概率（RAID_LOOT_ELITE.gold.p = 0.35），不再运行时硬编码与数据表漂移
      if (rnd() < ch.p) addLoot(ch.id, ch.n);
    }
  } else {
    addLoot('cloth', 1);
    for (const ch of RAID_LOOT_BASE.chance) if (rnd() < ch.p) addLoot(ch.id, ch.n);
  }
  const got = [], missed = [];
  for (const id in loot) {
    const want = loot[id] | 0;
    if (want <= 0) continue;
    const gotN = bagHasRoomFor(id) ? give(id, want) : 0;
    if (gotN > 0) got.push(`${ITEMS[id].n}×${gotN}`);
    if (gotN < want) missed.push(`${ITEMS[id].n}×${want - gotN}`);
  }
  G._giveNote = '';
  let msg = `你用${wpn.n}击倒了${r.name}！`;
  if (got.length) msg += `从他身上找到 ${got.join('、')}。`;
  if (missed.length) msg += `（背包满了或背不动——${bagWeight().toFixed(1)}/${carryCap().toFixed(1)} kg，${missed.join('、')}带不走）`;
  if (r.elite) { G.flags.elitesKilled = (G.flags.elitesKilled || 0) + 1; msg += ' 精英野人的涂面纹身让你心里发寒——他们曾经也是落难的人。'; }
  toast(msg, 'good');
  // 如果这是最后一个活着的野人，当场结算这一波（也让 HUD 的袭击标签立即消失）
  if (G.raid && G.raid.active && aliveRaiders().length === 0) endRaid(G.raid.killed > 0 && G.raid.lost === 0);
}