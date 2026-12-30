/* =========================================================
 * 陨石事件逻辑（v0.35）
 *   - 间隔随机：G.meteor.nextAt 到点后开始 7 秒实时预警（不受倍速缩放），落点在全岛陆地随机抽取
 *   - 落地结算：摧毁范围内植被 / 普通岩石 / 设施 / 木筏；砸中老秦营地会记受损；庇护所掉 82% 最大耐久，
 *     耐久归零则倒塌成废墟；巨榕 / 水塘 / 石窟 / 沉船作为地标不受影响
 *   - 陨石预警状态随存档保存：读档 / 切后台 / 手动保存不能把正在落下的陨石消掉
 *   - 落点生成「陨石岩」（meteorite），可开采 METEOR_ROCK_HITS 次，每次产出石料 / 燧石 / 金子
 *   - 玩家在冲击波 3.2 格内会按距离受到最多 36 点伤害并受惊（野性 +4）
 * ========================================================= */
let meteorLastSfxAt = -999;

function defaultMeteorState() {
  return { nextAt: 0, count: 0, lastAt: 0, lastX: -1, lastY: -1 };
}
function meteorRandGap() {
  const gap = METEOR_MIN_GAP + rnd() * (METEOR_MAX_GAP - METEOR_MIN_GAP);
  return (G && G.challenge && G.challenge.meteorRain) ? gap * 0.5 : gap;
}
function ensureMeteorState() {
  if (!G) return null;
  const st = (G.meteor && typeof G.meteor === 'object') ? G.meteor : (G.meteor = defaultMeteorState());
  for (const k of ['count', 'lastAt', 'lastX', 'lastY']) if (typeof st[k] !== 'number' || !isFinite(st[k])) st[k] = 0;
  if (!Array.isArray(G.meteors)) G.meteors = [];
  if (!Array.isArray(G.meteorFx)) G.meteorFx = [];
  const pending = G.meteors.length > 0;
  if (!(st.nextAt > 0) && !pending) {
    // 开局 / 旧档补排期：首颗略快，之后进入 1.5~4 个游戏日的随机区间
    st.nextAt = G.gm + (st.count ? meteorRandGap() : (METEOR_FIRST_MIN + rnd() * (METEOR_FIRST_MAX - METEOR_FIRST_MIN)));
  }
  return st;
}

/* 落点是否贴着营地（庇护所 / 设施 / 农田 / 老秦营地 / 拒马 / 收集器） */
function meteorIsCampObj(o) {
  if (!o) return false;
  const t = String(o.t || '');
  return !!(SHELTERS[o.t] || METEOR_STRUCTURES[o.t] || t === 'npc_camp' || t === 'raft' || t.indexOf('crop_') === 0);
}
function meteorNearCamp(tx, ty, rad) {
  if (!G || !Array.isArray(G.objs)) return false;
  const cx = tx + 0.5, cy = ty + 0.5;
  for (const o of G.objs) {
    if (!o || o.id < 0) continue;
    if (!meteorIsCampObj(o)) continue;
    if (o.t === 'cache' && o.looted) continue;
    if (Math.hypot(o.x + 0.5 - cx, o.y + 0.5 - cy) <= rad) return true;
  }
  return false;
}

/* 营地目标列表：庇护所 / 设施 / 农田 / 老秦营地 / 木筏（未翻空的补给箱也算） */
function meteorCampTargets() {
  if (!G || !Array.isArray(G.objs)) return [];
  return G.objs.filter(o => o && o.id >= 0 && meteorIsCampObj(o)
    && !(o.t === 'cache' && o.looted));
}

/* v0.40：直冲营地分支——挑一栋营地建筑，落点在它 0~2 格内，保证真能砸中 / 重创 */
function findCampMeteorTarget() {
  const N = G.size;
  const list = meteorCampTargets();
  if (!list.length) return null;
  const skip = { greatbanyan: 1, pond: 1, cave: 1, wreck: 1, meteorite: 1, quarry: 1 };
  const base = list[Math.floor(rnd() * list.length)];
  const bx = Math.floor(base.x), by = Math.floor(base.y);
  for (let r = 0; r <= 2; r++) {
    const cells = [];
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const x = bx + dx, y = by + dy;
      if (x < 2 || y < 2 || x >= N - 2 || y >= N - 2) continue;
      const i = y * N + x;
      if (!TERRAIN[G.map[i]] || !TERRAIN[G.map[i]].walk) continue;
      const id = G.grid[i];
      if (id >= 0) {
        const ot = G.objs[id] && G.objs[id].t;
        if (skip[ot]) continue;
        // 偏移格不再叠到另一座营地上（目标本身的那格 r===0 除外）
        if (r > 0 && meteorIsCampObj(G.objs[id])) continue;
      }
      cells.push({ x, y });
    }
    if (cells.length) { const c = cells[Math.floor(rnd() * cells.length)]; return { x: c.x, y: c.y, camp: true }; }
  }
  return null;
}

/* 在整座岛的可行走陆地里随机抽一个落点：
 * 25% 直接瞄准营地（落在目标 0~2 格内，真会砸家）；
 * 其余 75% 轻度避开营地 4 格（8 次尝试，兜底不再死磕营地，允许命中 4 格外/边缘） */
function findMeteorTarget() {
  const N = G.size;
  if (typeof METEOR_CAMP_HIT_CHANCE === 'number' && rnd() < METEOR_CAMP_HIT_CHANCE) {
    const ct = findCampMeteorTarget();
    if (ct) return ct;
  }
  const skip = { greatbanyan: 1, pond: 1, cave: 1, wreck: 1, meteorite: 1, quarry: 1 };
  for (let tries = 0; tries < 300; tries++) {
    const x = 2 + Math.floor(rnd() * Math.max(1, N - 4));
    const y = 2 + Math.floor(rnd() * Math.max(1, N - 4));
    const i = y * N + x;
    const t = G.map[i];
    if (!TERRAIN[t] || !TERRAIN[t].walk) continue;
    const id = G.grid[i];
    if (id >= 0 && skip[G.objs[id].t]) continue;
    if (tries < 8 && meteorNearCamp(x, y, METEOR_CAMP_R)) continue;
    return { x: x, y: y };
  }
  // 兜底：从玩家附近一格一格往外扫一块可行走陆地（不再强制避开营地）
  const p = G.player, px = Math.floor(p.x), py = Math.floor(p.y);
  for (let r = 2; r < 40; r++) {
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const x = px + dx, y = py + dy;
      if (x < 1 || y < 1 || x >= N - 1 || y >= N - 1) continue;
      const i = y * N + x;
      if (!TERRAIN[G.map[i]] || !TERRAIN[G.map[i]].walk) continue;
      const id = G.grid[i];
      if (id >= 0 && skip[G.objs[id].t]) continue;
      return { x: x, y: y };
    }
  }
  return { x: Math.max(1, Math.min(N - 2, px)), y: Math.max(1, Math.min(N - 2, py)) };
}

function meteorTick(gdt, rdt) {
  if (!G || G.over || !(gdt > 0)) return;
  // v0.41：fx 与 7 秒预警按现实秒 rdt 走；不传 rdt（老测试/单测）时退回 gdt
  const step = (typeof rdt === 'number' && isFinite(rdt) && rdt >= 0) ? rdt : gdt;
  const fxStep = step;
  const st = ensureMeteorState();
  /* 冲击波 / 火光的淡出 */
  if (G.meteorFx.length) {
    for (let i = G.meteorFx.length - 1; i >= 0; i--) {
      const fx = G.meteorFx[i];
      fx.t += fxStep;
      if (fx.t >= fx.dur) G.meteorFx.splice(i, 1);
    }
  }
  /* 已预警的陨石倒计时落地（按现实秒扣，2×/4× 不会吞预警） */
  if (G.meteors.length) {
    for (let i = G.meteors.length - 1; i >= 0; i--) {
      const m = G.meteors[i];
      m.t -= step;
      if (m.t <= 0) {
        G.meteors.splice(i, 1);
        meteorImpact(m);
        if (G.over) return;
        st.nextAt = G.gm + meteorRandGap();
      }
    }
    return; // 同一时间只落一颗
  }
  /* 到点触发：先拉响 7 秒预警，再落地 */
  if (st.nextAt > 0 && G.gm >= st.nextAt) {
    const tgt = findMeteorTarget();
    G.meteors.push({ x: tgt.x + 0.5, y: tgt.y + 0.5, tx: tgt.x, ty: tgt.y, t: METEOR_WARN_SEC, dur: METEOR_WARN_SEC, camp: !!tgt.camp });
    st.nextAt = 0; // 落地后再排下一颗
    const pp = G.player; let dirTip = '';
    if (pp) {
      const ddx = tgt.x - pp.x, ddy = tgt.y - pp.y;
      const ns = ddy < -Math.abs(ddx) * 0.5 ? '北' : ddy > Math.abs(ddx) * 0.5 ? '南' : '';
      const ew = ddx > Math.abs(ddy) * 0.5 ? '东' : ddx < -Math.abs(ddy) * 0.5 ? '西' : '';
      dirTip = `（落点在你${(ew + ns) || '近旁'}方向，约 ${Math.round(Math.hypot(ddx, ddy))} 格）`;
    }
    const campTip = tgt.camp ? '⚠️ 它正直冲你的营地，快去救火或撤离！' : '';
    toast(`☄️ 天空骤暗，一道赤红尾迹正朝岛上砸来${dirTip}——7 秒后落地！${campTip}跑出 5 格外、按 E 翻滚、按 Z 迎击招架，或躲到巨榕 / 石窟旁。`, 'warn');
    if (typeof sfx === 'function') { sfx('thunder'); sfx('warn'); }
  }
}

/* 落地结算：毁植被 / 毁建筑 / 重创庇护所 / 放陨石岩 / 冲击玩家 */
function meteorImpact(m) {
  if (!G || G.over) return;
  const N = G.size, st = ensureMeteorState();
  const tx = clamp(Math.floor(m.x), 0, N - 1), ty = clamp(Math.floor(m.y), 0, N - 1);
  const cx = tx + 0.5, cy = ty + 0.5;
  const p = G.player;
  const near = p && Math.hypot(p.x - cx, p.y - cy) < 14;
  const touched = getNearbyObjs(G, cx, cy, METEOR_BLAST_R + 0.8, []).slice();
  let plants = 0, structures = 0, rocks = 0, sheltersHurt = 0, sheltersLost = 0, cacheLost = 0;
  let npcsHit = 0, raftsLost = 0, cropsLost = 0;
  const hurtNames = [];

  for (const o of touched) {
    if (!o || o.id < 0) continue;
    const d = Math.hypot(o.x + 0.5 - cx, o.y + 0.5 - cy);
    // 千年巨榕是岛心地标，冲击波只震落几片叶子
    if (o.t === 'greatbanyan') continue;
    // v0.41：直冲目标里的老秦营地 / 木筏不再空砸——营地记灶棚受损，木筏直接被砸散
    if (o.t === 'npc_camp') {
      if (d <= METEOR_STRUCT_R) {
        o.meteorHits = (o.meteorHits || 0) + 1;
        o.meteorHurtAt = G.gm;
        npcsHit++;
      }
      continue;
    }
    if (o.t === 'raft') {
      if (d <= METEOR_STRUCT_R) {
        removeObj(o);
        raftsLost++;
      }
      continue;
    }
    if (SHELTERS[o.t]) {
      if (d > METEOR_SHELTER_R) continue;
      ensureShelterFields(o);
      const frac = (d <= 1.25)
        ? (METEOR_SHELTER_DIRECT[o.t] !== undefined ? METEOR_SHELTER_DIRECT[o.t] : 1)
        : (METEOR_SHELTER_FRAC[o.t] !== undefined ? METEOR_SHELTER_FRAC[o.t] : METEOR_SHELTER_DMG);
      const dmg = Math.max(1, Math.ceil(o.maxDur * frac));
      o.dur = Math.max(0, o.dur - dmg);
      if (d <= 1.25 && frac >= 1) {
        // 正中落点：直接砸塌；把废墟挪到旁边空地，保留按 F 回收材料的机会
        const sx0 = o.x, sy0 = o.y;
        destroyShelter(o, 'meteor');
        sheltersLost++;
        const ri = sy0 * N + sx0;
        if (G.grid[ri] >= 0 && G.objs[G.grid[ri]] && G.objs[G.grid[ri]].t === 'ruin') {
          const ruin0 = G.objs[G.grid[ri]];
          const loot0 = ruin0.loot, fromT0 = ruin0.fromT;
          let moved = false;
          for (let r = 1; r <= 3 && !moved; r++) {
            for (let dy = -r; dy <= r && !moved; dy++) for (let dx = -r; dx <= r && !moved; dx++) {
              if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
              const nx = sx0 + dx, ny = sy0 + dy;
              if (nx < 1 || ny < 1 || nx >= N - 1 || ny >= N - 1) continue;
              const ni = ny * N + nx;
              if (!TERRAIN[G.map[ni]] || !TERRAIN[G.map[ni]].walk || G.grid[ni] >= 0) continue;
              removeObj(ruin0);
              addObj('ruin', nx, ny, { loot: loot0, fromT: fromT0, avail: true, regrow: 0 });
              moved = true;
            }
          }
        }
      } else {
        sheltersHurt++;
        if (o.dur <= 0.0001) { destroyShelter(o, 'meteor'); sheltersLost++; }
        else hurtNames.push(`${SHELTERS[o.t].n}（剩 ${Math.ceil(o.dur)}/${o.maxDur} 耐久）`);
      }
      continue;
    }
    // v0.41：农田也会被陨石直击 / 冲击波摧毁，不再出现“瞄准了庄稼却毫发无损”
    if (String(o.t).startsWith('crop_')) {
      if (d <= METEOR_BLAST_R) { removeObj(o); cropsLost++; }
      continue;
    }
    if (METEOR_STRUCTURES[o.t]) {
      if (d > METEOR_STRUCT_R) continue;
      if (o.t === 'cache') { if (!o.looted) cacheLost++; else continue; }
      else structures++;
      removeObj(o);
      continue;
    }
    if (o.t === 'ruin') {
      if (d <= METEOR_STRUCT_R) removeObj(o);
      continue;
    }
    if (METEOR_PLANTS[o.t]) {
      if (d > METEOR_BLAST_R) continue;
      // 被野兽 / 野人占用的动物类不在这里；纯植被整株拔除
      removeObj(o);
      plants++;
      continue;
    }
    if (o.t === 'rock') {
      if (d <= METEOR_BLAST_R * 0.82) { removeObj(o); rocks++; }
    }
  }

  let mx = tx, my = ty;
  // 落点格必须空出来才能生成陨石岩（极端情况：落点被不可摧毁物体占据，就近挪一格）
  // 若正中庇护所砸出的废墟没挪开、正压在落点上，陨石直接将其吞没
  const placeable = (x, y) => {
    if (x < 1 || y < 1 || x >= N - 1 || y >= N - 1) return false;
    const i = y * N + x;
    if (!TERRAIN[G.map[i]] || !TERRAIN[G.map[i]].walk) return false;
    return G.grid[i] < 0;
  };
  if (!placeable(mx, my)) {
    let found = false;
    for (let r = 1; r <= 3 && !found; r++) {
      for (let dy = -r; dy <= r && !found; dy++) for (let dx = -r; dx <= r && !found; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        if (placeable(mx + dx, my + dy)) { mx += dx; my += dy; found = true; }
      }
    }
  }
  let rockObj = null;
  if (placeable(mx, my)) {
    rockObj = addObj('meteorite', mx, my, { hits: METEOR_ROCK_HITS, maxHits: METEOR_ROCK_HITS });
  }

  // 冲击玩家（越靠近越疼，最多 36）；翻滚无敌 / 完美招架 0 伤 / 普通格挡吃 35% / 巨榕石窟旁可挡气浪
  let hurtPlayer = 0, hidBy = '', parriedBlast = false, guardedBlast = false, guardBrokenBlast = false;
  if (p) {
    const pd = Math.hypot(p.x - cx, p.y - cy);
    if (pd < METEOR_HURT_R) {
      if (typeof isDodging === 'function' && isDodging()) {
        addFloat(p.x, p.y, '翻滚躲开！', { h: 118, color: '#8fe3ff', size: 24 });
        G.flags = G.flags || {}; G.flags.meteorDodges = (G.flags.meteorDodges || 0) + 1;
      } else {
        let base = 36;
        if (typeof getNearbyObjs === 'function') {
          for (const q of getNearbyObjs(G, p.x, p.y, METEOR_HIDE_R + 0.5, [])) {
            if (!q || q.id < 0) continue;
            if (q.t === 'cave' || q.t === 'greatbanyan') {
              if (Math.hypot(q.x + 0.5 - p.x, q.y + 0.5 - p.y) <= METEOR_HIDE_R) {
                base *= 0.30; hidBy = q.t === 'greatbanyan' ? '巨榕的树干挡住了气浪' : '石窟的岩壁挡住了气浪';
                break;
              }
            }
          }
        }
        let raw = Math.max(1, Math.round(base * (1 - pd / METEOR_HURT_R)));
        // v0.40：Z 格挡 / 完美招架接入陨石气浪（此前只认翻滚）
        if (typeof isGuarding === 'function' && isGuarding() && typeof applyGuard === 'function') {
          const g = applyGuard(raw);
          if (g.parried) {
            parriedBlast = true; hurtPlayer = 0;
            addFloat(p.x, p.y, '完美招架气浪！', { h: 118, color: '#ffe066', size: 24 });
            if (typeof sfx === 'function') sfx('parry');
          } else if (g.guarded) {
            guardedBlast = true; hurtPlayer = g.dmg;
            p.hp = clamp(p.hp - hurtPlayer, 0, 100); p.hurtBy = 'meteor';
            addFloat(p.x, p.y, `格挡 -${hurtPlayer}`, { h: 118, color: '#ffd166', size: 23 });
            if (typeof sfx === 'function') sfx('guard');
          } else {
            guardBrokenBlast = true; hurtPlayer = g.dmg;
            p.hp = clamp(p.hp - hurtPlayer, 0, 100); p.hurtBy = 'meteor';
            addFloat(p.x, p.y, `破防 -${hurtPlayer}`, { h: 118, color: '#ff7a52', size: 24 });
          }
        } else {
          hurtPlayer = raw;
          p.hp = clamp(p.hp - hurtPlayer, 0, 100);
          p.hurtBy = 'meteor';
          if (typeof addFloat === 'function') addFloat(p.x, p.y, hidBy ? `-${hurtPlayer} 掩体` : `-${hurtPlayer}`, { color: hidBy ? '#ffe066' : '#ff7a52', h: 118, size: 24 });
        }
        if (hurtPlayer && p.hp <= 0) { /* 生命归零由末尾统一判定结局 */ }
        addWild(parriedBlast ? 0 : (hidBy || guardedBlast ? 1 : 4), '陨石冲击', { float: true, silent: true });
      }
    }
  }

  const fxX = rockObj ? mx + 0.5 : cx, fxY = rockObj ? my + 0.5 : cy;
  G.meteorFx.push({ x: fxX, y: fxY, t: 0, dur: 1.9, r: METEOR_BLAST_R });
  st.count++;
  st.lastAt = G.gm; st.lastX = fxX; st.lastY = fxY;

  if (typeof sfx === 'function') sfx('thunder');

  // 反馈文案：近处详细，远处只报巨响；营地受损无论多远都要明确提醒
  const parts = [];
  if (rockObj) parts.push('落点砸出一块陨石岩');
  if (plants) parts.push(`摧毁了 ${plants} 株植被`);
  if (rocks) parts.push(`震碎了 ${rocks} 块岩石`);
  if (structures) parts.push(`摧毁了 ${structures} 座设施`);
  if (cacheLost) parts.push('砸毁了一个遇难者补给箱');
  if (sheltersLost) parts.push(`砸塌了 ${sheltersLost} 座庇护所`);
  if (npcsHit) parts.push('老秦的营地被砸中了（灶棚受损，他骂骂咧咧地抄起木棍去修）');
  if (cropsLost) parts.push(`砸毁了 ${cropsLost} 丛作物`);
  if (raftsLost) parts.push('你扎好的木筏被砸散了，得重新备料再造一艘');
  if (near) {
    let msg = '陨石轰然落地！' + (parts.length ? parts.join('，') + '。' : '地面被砸出一个焦黑的坑。');
    if (hurtNames.length) msg += '冲击波重创了：' + hurtNames.join('、') + '。';
    if (parriedBlast) msg += '你举臂完美招架了气浪，毫发无伤！';
    else if (hidBy) msg += hidBy + '，你只受了点擦伤。';
    if (hurtPlayer) {
      if (guardedBlast) msg += `你横臂格挡，只被气浪震伤 ${hurtPlayer} 点。`;
      else if (guardBrokenBlast) msg += `格挡被气浪破防，你被掀翻受了 ${hurtPlayer} 点伤！`;
      else msg += `你被气浪掀翻，受了 ${hurtPlayer} 点伤！`;
    }
    if (!hurtPlayer && !hidBy && !guardedBlast && !parriedBlast && p && Math.hypot(p.x - cx, p.y - cy) < METEOR_HURT_R) msg += '你及时滚出了气浪！';
    msg += '陨石岩里嵌着金子，带镐去挖。';
    toast(msg, hurtPlayer ? 'warn' : 'good');
  } else if (sheltersLost || sheltersHurt || structures || npcsHit || raftsLost || cropsLost) {
    let msg = '远处一声闷雷般的巨响——有陨石落在岛上了。';
    if (sheltersLost) msg += `你的 ${sheltersLost} 座庇护所被砸塌了！`;
    if (hurtNames.length) msg += '冲击波重创了：' + hurtNames.join('、') + '。';
    if (structures) msg += `另有 ${structures} 座设施被毁。`;
    if (npcsHit) msg += '老秦的营地也被砸中了，灶棚受损。';
    if (raftsLost) msg += '你停在岸边的木筏被气浪砸散了！';
    if (cropsLost) msg += `冲击波还掀毁了 ${cropsLost} 丛作物。`;
    toast(msg, 'warn');
  } else {
    let dir = '';
    if (p) {
      const dx = fxX - p.x, dy = fxY - p.y;
      const ns = dy < -Math.abs(dx) * 0.5 ? '北' : dy > Math.abs(dx) * 0.5 ? '南' : '';
      const ew = dx > Math.abs(dy) * 0.5 ? '东' : dx < -Math.abs(dy) * 0.5 ? '西' : '';
      dir = (ew + ns) || '近旁';
    }
    toast(`远处传来一声闷雷般的巨响，地面都震了一下——有陨石落在你的${dir}方向！落点会留下含金子的陨石岩，小地图上的金点就是它。`, 'warn');
  }
  if (p && p.hp <= 0) { if (typeof ending === 'function') ending('meteor'); }
}