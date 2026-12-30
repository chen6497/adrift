/* ---------- 主更新 ---------- */
let targetTimer = 0;
let stepAcc = 0, stepAlt = 0;
function updateGame(dt) {
  if (!G || G.over) return;
  updateFloats(dt);           // v0.29：伤害数字等浮动文字按真实时间淡出（暂停时冻结）
  if (G.paused) return;
  const sp = G.speed; if (!sp) return;
  const gdt = dt * sp;            // 受倍速影响的“实时秒”
  const dg = gdt * gameMinPerSec(G); // 游戏分钟：240 秒/天 → 6 分/秒；720 秒/天 → 2 分/秒（天气/昼夜/火堆等按游戏时间走）
  const bdg = gdt * BODY_MIN_PER_SEC; // v0.37：饥饿/口渴/精神/伤病等身体代谢固定按现实秒结算（240 秒/天 = 6 分/秒）
  const p = G.player;
  // 先记下本帧开始时的日期：睡觉会直接跳 G.gm 到次日清晨，若在动作结算后再取会漏掉 0 点的换日（天气/风就永远不刷新）
  const prevDay = dayOf(G);
  if (G.beastFx && G.beastFx.t > 0) { G.beastFx.t -= dt; if (G.beastFx.t <= 0) G.beastFx = null; }
  if (p.eat > 0) p.eat = Math.max(0, p.eat - gdt);
  if (p.strike) { p.strike.t += gdt; if (p.strike.t >= p.strike.dur) p.strike = null; }

  /* 视野与探索 */
  const vr = 6.2 * (has('binoc') ? 1.3 : 1);
  const N = G.size, pcx = Math.floor(p.x), pcy = Math.floor(p.y), rv = Math.ceil(vr);
  if (G.seenCount === undefined || G.seenCount === 0) { let c = 0; for (let i = 0; i < N * N; i++) if (G.seen[i]) c++; G.seenCount = c; }
  for (let dy = -rv; dy <= rv; dy++) for (let dx = -rv; dx <= rv; dx++) {
    if (dx * dx + dy * dy > vr * vr) continue;
    const tx = pcx + dx, ty = pcy + dy;
    if (tx < 0 || ty < 0 || tx >= N || ty >= N) continue;
    const ti = ty * N + tx;
    if (!G.seen[ti]) { G.seen[ti] = 1; G.seenCount++; if (!G.fogT) G.fogT = {}; G.fogT[ti] = (typeof mtime === 'number' ? mtime : 0); }
  }

  /* 移动（v0.39：翻滚无敌、Z 格挡/招架；精力恢复有延迟，跑步与格挡持续消耗） */
  if (p.dodgeCd > 0) p.dodgeCd = Math.max(0, p.dodgeCd - gdt);
  if (p.dodge) {
    p.dodge.t += gdt;
    if (p.dodge.t >= p.dodge.dur) p.dodge = null;
  }
  if (typeof p.counterT !== 'number') p.counterT = 0;
  // v0.41：弹反反击窗口按现实秒走，4 倍速下也还有完整的 0.8 秒出手时间
  if (p.counterT > 0) p.counterT = Math.max(0, p.counterT - dt);
  if (typeof p.staminaDelay !== 'number') p.staminaDelay = 0;
  if (p.staminaDelay > 0) p.staminaDelay = Math.max(0, p.staminaDelay - gdt);
  let mx = 0, my = 0;
  if (!p.action && !p.dodge) {
    if (KEYS.w || KEYS.arrowup) { mx -= 1; my -= 1; }
    if (KEYS.s || KEYS.arrowdown) { mx += 1; my += 1; }
    if (KEYS.a || KEYS.arrowleft) { mx -= 1; my += 1; }
    if (KEYS.d || KEYS.arrowright) { mx += 1; my -= 1; }
  }
  ensureStamina();
  const CARRY_MUL = (typeof carrySpeedMul === 'function') ? carrySpeedMul() : 1; // v0.36：负重减速 / 满重定身
  const IMMOBILE = CARRY_MUL <= 0;
  // v0.39 / v0.43：按住 Z 格挡——不能跑、不能翻滚，缓慢横移，持续耗精力；按下瞬间 0.22s 内挨打触发完美招架
  const wantGuard = !!KEYS.z && !p.action && !p.dodge && !(p.eat > 0) && !IMMOBILE && p.stamina > 1;
  if (wantGuard) {
    if (!p.guard) { p.guardT = 0; if (typeof sfx === 'function') sfx('guard'); }
    // v0.41：完美招架窗口按现实秒计，倍速不再压缩玩家反应时间
    p.guard = true; p.guardT = (p.guardT || 0) + dt;
    p.stamina = Math.max(0, p.stamina - GUARD_DRAIN * gdt);
    p.staminaDelay = Math.max(p.staminaDelay, 0.6);
    if (p.stamina <= 0) { p.guard = false; p.guardT = 0; p.staminaDelay = 0.8; }
  } else { p.guard = false; p.guardT = 0; }
  const len = Math.hypot(mx, my);
  const RUN = !!p.runMode && len > 0 && !p.dodge && !p.guard && p.stamina > 3;   // v0.24：Shift 切换；v0.39：格挡 / 没精力只能走
  const SPD = IMMOBILE ? 0 : (RUN ? 4.25 : 2.55) * CARRY_MUL * (p.guard ? 0.5 : 1);
  if (p.vx === undefined) { p.vx = 0; p.vy = 0; p.ampS = 0; }
  let spd = 0;
  if (p.dodge && !IMMOBILE) {
    // 翻滚：沿锁定方向高速位移一小段，碰撞仍用圆形滑墙，不会滚进海里 / 树里
    const mv = movePlayerSmooth(p, p.dodge.vx * gdt, p.dodge.vy * gdt);
    p.vx = mv.dx / Math.max(gdt, 1e-4); p.vy = mv.dy / Math.max(gdt, 1e-4);
    spd = Math.hypot(p.vx, p.vy);
    p.running = false; p.moving = true;
    p.anim += gdt * 11.0;
    const dvx = p.dodge.vx, dvy = p.dodge.vy;
    const dxs = dvx - dvy, dys = dvx + dvy;
    if (Math.abs(dys) > 0.9 * Math.abs(dxs)) p.dirv = dys < 0 ? -1 : 1;
    else { p.dirv = 0; p.face = dxs > 0 ? 1 : -1; }
  } else {
    // 速度平滑：起步轻快、刹车柔和；碰撞后由实际位移反推速度，切向保留、法向不反弹
    const tvx = (len > 0 && !IMMOBILE) ? mx / len * SPD : 0, tvy = (len > 0 && !IMMOBILE) ? my / len * SPD : 0;
    if (IMMOBILE) { p.vx = 0; p.vy = 0; }
    else {
      const ka = 1 - Math.exp(-gdt * (len > 0 ? 12 : 9.5));
      p.vx += (tvx - p.vx) * ka; p.vy += (tvy - p.vy) * ka;
    }
    if (!IMMOBILE && Math.hypot(p.vx, p.vy) > 0.02 && gdt > 1e-6) {
      const mv = movePlayerSmooth(p, p.vx * gdt, p.vy * gdt);
      p.vx = mv.dx / gdt; p.vy = mv.dy / gdt;
      spd = Math.hypot(p.vx, p.vy);
      if (spd > 0.04) {
        p.running = RUN && spd > 2.9;
        p.anim += gdt * (spd / 2.55) * 1.12;           // 步频跟着实际速度走（顶墙原地停步、不空蹬）
      } else p.running = false;
    } else { p.vx = 0; p.vy = 0; p.running = false; }
    if (len > 0 && !IMMOBILE) {
      // 朝向跟输入走：贴着障碍转身也立刻回头，不用等位移恢复
      // 屏幕方向：dxs 向右为正，dys 向下为正 → 上=背面 / 下=正面 / 左右=侧面侧影
      const ux = mx / len, uy = my / len, dxs = ux - uy, dys = ux + uy;
      if (Math.abs(dys) > 0.9 * Math.abs(dxs)) p.dirv = dys < 0 ? -1 : 1;
      else { p.dirv = 0; p.face = dxs > 0 ? 1 : -1; }
    }
  }
  // 精力恢复 / 奔跑消耗（v0.39：出手 / 翻滚 / 格挡后有恢复延迟，静止约 7/s，不再 1 秒回满）
  if (p.running) {
    p.stamina = Math.max(0, p.stamina - 4.5 * gdt);
    p.staminaDelay = Math.max(p.staminaDelay || 0, 0.35);
  } else if (!p.guard && p.staminaDelay <= 0) {
    p.stamina = Math.min(STAMINA_MAX, p.stamina + (p.action ? 3.5 : 7.0) * gdt);
  }
  // 步幅平滑：起跑时迈开、停步时双腿自然收拢（不会从半步硬切回站姿）
  const ampT = (spd > 0.04 && !IMMOBILE) ? (p.running ? 1.56 : 1) : 0;
  p.ampS += (ampT - p.ampS) * (1 - Math.exp(-gdt * 9));
  p.moving = spd > 0.04 || p.ampS > 0.04;
  if (!p.moving || IMMOBILE) { p.running = false; if (IMMOBILE) { p.ampS = 0; p.moving = false; } stepAcc = 0; }
  // 脚步声（v0.29）：按实际位移速度累积步点，沙滩 / 泥地更闷一点
  if (p.moving && spd > 0.04 && typeof sfx === 'function') {
    stepAcc += gdt * (p.running ? 3.0 : 2.1);
    if (stepAcc >= 1) {
      stepAcc -= 1; stepAlt ^= 1;
      const ctStep = tileAt(G, p.x, p.y);
      sfx('step', { terrain: ctStep === T.SAND ? 'sand' : 'land', alt: stepAlt });
    }
  }

  /* 地形高度平滑（走上/走下悬崖山体） */
  const ctt = tileAt(G, p.x, p.y);
  const tEl = ctt >= 0 ? ELEV[ctt] : 0;
  if (p.elevS === undefined) p.elevS = tEl;
  else p.elevS += (tEl - p.elevS) * Math.min(1, gdt * 9);

  /* 动作完成 */
  if (p.action && G.gm >= p.action.end) finishAction(p.action);
  if (G.over) return; // 睡觉时被野兽咬死 / 结局已触发
  ensureAttrs();

  /* 属性成长：奔跑练敏捷 / 耐力，走路也缓慢练耐力（受倍速影响） */
  if (p.moving && spd > 0.04) trainFromMovement(gdt, p.running, true);

  /* 目标选择（限频） */
  targetTimer -= dt;
  if (targetTimer <= 0) { targetTimer = 0.08; G.target = p.action ? null : findTarget(); }

  /* 时间推进 */
  G.gm += dg;
  const day = dayOf(G);
  if (day !== prevDay) onNewDay();
  updateTide();

  /* 物件再生 / 营火燃烧 */
  const wx = G.weather.type;
  const rain = wx === 'rain' || wx === 'storm';
  if (rain && wx === 'storm' && rnd() < gdt * 0.12) { G.lightning = 1; if (typeof sfx === 'function') sfx('thunder'); }
  if (G.lightning > 0) G.lightning = Math.max(0, G.lightning - gdt * 2.4);
  for (const o of (G._tickObjs || G.objs)) {
    if ((o.t === 'campfire' || o.t === 'stove') && o.lit) {
      // v0.41：统一走 fire.js 的 burnLitFire，点火 / 燃料消耗 / 睡眠结算共用同一套防雨口径
      burnLitFire(o, dg, wx, false);
    }
    if (o.t === 'salt_filter') saltFilterTick(o, dg);
    if (o.t === 'saltpan' && !o.ready) {
      const hr = hourOf(G);
      if (hr >= 8 && hr <= 16.5) {
        o.prog = (o.prog || 0) + dg * (wx === 'clear' ? 1 : wx === 'cloud' ? 0.45 : 0);
        if (o.prog >= 420) { o.ready = true; toast('晒盐池里的卤水见底了，池底结出一层白花花的盐——可以去收盐了！', 'good'); }
      }
    }
    if (o.t === 'snare' && !o.catch && G.gm >= (o.nextAt || 0)) {
      o.nextAt = G.gm + 220 + hash2(o.x, o.y, G.seedInt + 9) * 160;
      if (rnd() < 0.46) { o.catch = 'rabbit'; toast('套索陷阱那边有动静——去看看！', 'good'); }
    }
    if (o.t === 'raincatcher') {
      // v0.39 雨水收集器：只在雨天 / 暴雨自动蓄水，晴天不再凭空凝水；最多 4 杯
      const cap = 4;
      if (!(o.water >= 0)) o.water = 0;
      if (o.water < cap && rain) {
        const rate = wx === 'storm' ? 0.028 : 0.018;
        o.water = Math.min(cap, o.water + dg * rate);
        if (o.water >= cap && !o._fullNoted) {
          o._fullNoted = true;
          toast('雨水收集器满了（4 杯）——按 F 收成干净的竹杯水。', 'good');
        } else if (o.water < cap) o._fullNoted = false;
      } else if (o.water >= cap && !o._fullNoted) o._fullNoted = true;
      else if (o.water < cap) o._fullNoted = false;
    }
  }
  /* 可再生资源刷新：按各自内置 CD 全局推进（不依赖玩家位置，见 40-logic/respawn.js）
   v0.30：大岛物件多，改为每 0.2 现实秒全局检查一次（到点即刷新，精度足够且省掉每帧全量扫描） */
  G._respawnAcc = (G._respawnAcc || 0) + gdt;
  if (G._respawnAcc >= 0.2) { G._respawnAcc = 0; respawnTick(); }
  /* v0.31：地标发现提示（限频检查，不增加每帧对象扫描） */
  G._lmAcc = (G._lmAcc || 0) + gdt;
  if (G._lmAcc >= 0.45) { G._lmAcc = 0; landmarkTick(); }
  /* 风损：按游戏分钟全局结算，风越大、庇护所等级越低掉耐久越快，归零即坍塌留废墟 */
  tickShelterWeather(dg);
  /* 夜间野兽：醒着在屋外 / 附近无火时，每 18 秒判定一次（暂停不走、倍速同步加快） */
  beastTick(gdt);
  if (G.over) return;
  /* v0.33：野人每 6 天黄昏来袭（实时追击 / 战斗 / 追丢退场） */
  raidTick(gdt, dg);
  if (G.over) return;
  /* v0.43：岩山北面潮脊巨兽与野猪 / 花斑蛇的可读招式与前摇 */
  bossTick(gdt);
  if (G.over) return;
  if (typeof animalCombatTick === 'function') animalCombatTick(gdt);
  if (G.over) return;
  /* v0.35：无规律陨石事件——预警后落地，砸毁植被 / 建筑并留下含金子的陨石岩
   * v0.41：游戏时间 gdt 照常受倍速影响，7 秒预警倒计时改用现实秒 dt（2×/4× 不再偷走预警时间） */
  meteorTick(gdt, dt);
  if (G.over) return;

  /* 状态结算 */
  const nearFire = nearLitFire(p.x, p.y, 3.4);
  const shel = nearShelter(p.x, p.y, 3.2);
  // v0.39：庇护所不再只是耐久换皮——竹屋/石木屋有实际防潮与安神差异
  let shelKind = '';
  if (shel) {
    for (const o of (G._shelterObjs || G.objs || [])) {
      if (!o || !SHELTERS[o.t]) continue;
      if (Math.hypot(o.x + 0.5 - p.x, o.y + 0.5 - p.y) <= 3.2) { shelKind = o.t; break; }
    }
  }
  const banyanShel = nearGreatBanyan(p.x, p.y, GREAT_BANYAN_RAIN_R);
  const hour = hourOf(G);
  const sickF = p.sick ? 1.3 : 1;

  /* 耐力属性：每点减少 1% 饱食 / 水分消耗（最高 -10%） */
  const staMul = attrStaminaMul();
  p.hunger = clamp(p.hunger - (p.running ? 0.086 : p.moving ? 0.050 : 0.032) * bdg * sickF * staMul, 0, 100);
  p.thirst = clamp(p.thirst - (p.running ? 0.098 : p.moving ? 0.062 : 0.042) * bdg * sickF * staMul * (hour >= 11 && hour < 16 ? 1.2 : 1), 0, 100);

  // 潮湿（v0.43：屋檐把淋雨增湿压到 35%，不再「躲进窝棚却照样湿透冻死」）
  let wetRate = 0;
  const floodMul = (G.weather && G.weather.streak === 'flood') ? 1.15 : 1;
  const rainBase = (wx === 'storm' ? 0.55 : 0.38) * (has('raincoat') ? 0.25 : (has('tarp') ? 0.5 : 1)) * floodMul;
  if (rain && !shel && !banyanShel) wetRate += rainBase;
  else if (rain && shel) wetRate += rainBase * 0.35;
  else if (rain && banyanShel) wetRate += rainBase * 0.6;
  if (nearFire) wetRate -= 0.9;
  if (shelKind === 'stonehouse') wetRate -= 0.35;
  else if (shelKind === 'bamhouse') wetRate -= 0.20;
  if (!rain) wetRate -= 0.09;
  p.wet = clamp(p.wet + wetRate * dg, 0, 100);

  // 精神
  let dS = 0;
  if (hour >= 20 || hour < 5) dS += nearFire ? 0.045 : (shel ? -0.03 : -0.062);
  else dS += 0.012;
  if (G.cognition === 'blind') dS -= 0.007;
  if (rain && !shel) dS -= 0.006;
  if (p.sick) dS -= 0.02;
  if (shel) dS += 0.015;
  if (shelKind === 'stonehouse') dS += 0.030;
  else if (shelKind === 'bamhouse') dS += 0.015;
  else if (shelKind === 'bamboohut') dS += 0.006;
  if (banyanShel) dS += (hour >= 8 && hour < 17 ? 0.045 : 0.018);   // v0.31：巨榕树荫安神
  if (p.hunger <= 0 || p.thirst <= 0) dS -= 0.035;
  // v0.43 营地灯：夜里 4.5 格内精神不再下降，还慢慢回一点
  if (hour >= 18.5 || hour < 5) {
    if (nearCampLamp(p.x, p.y, CAMP_LAMP_RANGE)) dS += 0.05;
    else if (dS < 0 && nearCampLamp(p.x, p.y, CAMP_LAMP_RANGE + 1.5)) dS = 0;
  }
  p.san = clamp(p.san + dS * bdg, 0, 100);
  /* v0.33：人性 / 野性——低精神、饥渴、重伤持续推高野性；安稳有火有屋檐的日常缓慢回落（v0.37 随实时代谢结算） */
  wildTick(bdg, p, nearFire, shel);
  if (G.over) return;
  /* v0.38：人性试炼定时检查（暂停中不触发；弹层期间 G.paused 为 true） */
  if (typeof wildTrialTick === 'function') { wildTrialTick(dg); if (G.over) return; }

  // 体温（v0.43：各级庇护所提供 +4/+6/+9/+12 挡寒；失温将死时给明确倒计时）
  const felt = feltTemperature(p, hour, wx, nearFire, shel, shelKind, banyanShel);
  G._felt = felt;
  G._coldSec = coldSecondsLeft(p, felt);
  if (felt < 17) p.temp -= (17 - felt) * 0.0028 * dg;
  else if (felt > 35) p.temp += (felt - 35) * 0.004 * dg;
  else p.temp += (36.6 - p.temp) * 0.02 * dg;
  p.temp = clamp(p.temp, 32, 42);
  if (G._coldSec > 0 && G._coldSec <= 35 && (!G.flags.coldWarnAt || G.gm - G.flags.coldWarnAt > 90)) {
    G.flags.coldWarnAt = G.gm;
    toast(`⚠ 失温倒计时约 ${Math.ceil(G._coldSec)} 秒！立刻靠近燃着的营火或进更高等级的庇护所（${shelKind ? SHELTERS[shelKind].n + '挡寒 +' + SHELTERS[shelKind].warm + '°' : '露天没有挡寒'}）。`, 'warn');
  }

  // 生病自愈
  if (p.sick && G.gm >= p.sickUntil) { p.sick = false; toast('病终于好了，你虚弱但清醒。', 'good'); }

  // 蚊虫：傍晚至夜里在丛林/草地逗留、附近没有燃火时，蚊虫成群叮咬（掉精神、可能生病）
  {
    const ctNow = tileAt(G, p.x, p.y);
    const brush = ctNow === T.JUNGLE || ctNow === T.GRASS;
    if (brush && !nearFire && !nearCampLamp(p.x, p.y, CAMP_LAMP_RANGE) && (hour >= 17.5 || hour < 6)) {
      p.san = clamp(p.san - 0.022 * bdg, 0, 100);
      if (rnd() < gdt * 0.0035) maybeSick(0.35);
      if (!G.flags.mosquitoWarn || G.gm - G.flags.mosquitoWarn > 240) {
        G.flags.mosquitoWarn = G.gm;
        toast('天一黑，丛林里的蚊虫成群扑过来，叮得人心烦意乱——在附近点堆火熏一熏会好很多。', 'warn');
      }
    }
  }

  // 蛇毒：被花斑蛇咬伤后持续掉血，嚼清热草可解
  if (p.poison) {
    p.hp -= (G.char === 'doctor' ? 0.055 : 0.085) * bdg;
    p.hurtBy = 'poison';
    if (!p.warnPoison || G.gm - p.warnPoison > 120) {
      p.warnPoison = G.gm;
      toast('蛇毒在身体里蔓延，伤口一阵阵发麻……嚼一把清热草能解毒！', 'warn');
    }
  }

  // 生命
  let cause = '';
  if (p.temp < 34.5) cause = 'cold';
  else if (p.temp > 39.8) cause = 'heat';
  else if (p.thirst <= 0) cause = 'thirst';
  else if (p.hunger <= 0) cause = 'starve';
  else if (p.sick) cause = 'sick';
  if (cause) {
    const rate = { cold: 0.22, heat: 0.22, thirst: 0.26, starve: 0.20, sick: 0.06 }[cause];
    p.hp -= rate * bdg; p.hurtBy = cause;
    if (!p.warn_ || G.gm - p.warn_ > 90) {
      p.warn_ = G.gm;
      toast({ cold: '你冻得发抖，身体正在失去温度！', heat: '你头晕目眩，快中暑了！', thirst: '喉咙干得冒火，快脱水了！', starve: '饿得眼前发黑！', sick: '病让你越来越虚弱…' }[cause], 'warn');
    }
  } else if (p.hunger > 60 && p.thirst > 60 && !p.sick && !p.poison && p.hp < 100) {
    p.hp = Math.min(100, p.hp + 0.02 * bdg);
  }
  if (p.hp <= 0) { p.hp = 0; ending(p.poison && p.hurtBy === 'poison' ? 'poison' : (p.hurtBy || 'starve')); return; }
  if (p.san <= 0) { ending('insane'); return; }

  /* 救援日提醒（v0.43：明确两条路，也不再拿「错过救援」强行截断木筏线） */
  if (G.rescueDay > 0 && G.rescueDay === day && !G.flags.rescueWarned && G.gm >= (day - 1) * 1440 + 300) {
    G.flags.rescueWarned = true;
    if (G.cognition !== 'blind') toast('今天就是救援日！上午 9 点在燃着的营火/泥灶旁等船；就算错过，也还能继续造木筏离岛或无限求生。', 'good');
  }
  if (G.rescueDay > 0 && !G.flags.rescueDone) {
    const rescueAt = (G.rescueDay - 1) * 1440 + 540;
    if (G.gm >= rescueAt) {
      G.flags.rescueDone = true;
      const fireNear = G.objs.some(o => (o.t === 'campfire' || o.t === 'stove') && o.lit && Math.hypot(o.x + 0.5 - p.x, o.y + 0.5 - p.y) < 14);
      if (fireNear) { ending('rescued'); return; }
      G.flags.missedRescue = true; G.rescueDay = 0;
      toast('飞机盘旋了一圈没看见你，往海平线飞走了。但游戏没有结束：你仍可以扎木筏自己走、完成老秦的委托，或一直活下去成为岛之主人。', 'warn');
      if (typeof sfx === 'function') sfx('warn');
    }
  }
  if (G.rescueDay === 0 && day >= 60) { ending('islander'); return; }
  /* v0.43：入夜前 30 分钟提醒添柴，首次「营火快灭」也给一次明确提醒 */
  if (typeof fireNightReminder === 'function') fireNightReminder(hour, dg);
  wildAtmosTick(dt, dg);
  p.hasTorch = has('torch');

  /* 自动存档 */
  saveTimer += dt;
  if (saveTimer > (G.size > 300 ? 45 : 20)) { saveTimer = 0; saveGame(); }
  G.dirtyHud = true;
}
let saveTimer = 0;

/* v0.31：探索地标发现——走到巨榕 / 岩山 / 大型竹林附近时提示一次，给跑图一个明确目标 */
function landmarkTick() {
  if (!G || G.over) return;
  const p = G.player;
  if (!G.flags || typeof G.flags !== 'object') G.flags = {};
  if (G.greatBanyan && !G.flags.foundBanyan &&
      Math.hypot(G.greatBanyan.x + 0.5 - p.x, G.greatBanyan.y + 0.5 - p.y) < 7.5) {
    G.flags.foundBanyan = true;
    toast('地标发现：千年巨榕。树冠可挡雨遮阴；按 F 在树下歇脚能恢复精神（约 6 小时一次）。', 'good');
  }
  if (!G.flags.foundMountain) {
    const tt = tileAt(G, p.x, p.y);
    if (tt === T.MOUNTAIN || tt === T.ROCK) {
      G.flags.foundMountain = true;
      toast('地标发现：中央岩山。山体上有 2~3 处可凿的一次性石窟，会塌不能住人；山体不再有无限矿脉，石材靠一次性岩石和陨石岩补充——记得带镐。', 'good');
    }
  }
  if (!G.flags.foundGroves || typeof G.flags.foundGroves !== 'object') G.flags.foundGroves = {};
  const grs = G.groves || [];
  for (let i = 0; i < grs.length; i++) {
    const gr = grs[i];
    if (gr.t !== 'bamboo' || G.flags.foundGroves[i]) continue;
    const dx = (p.x - (gr.x + 0.5)) / Math.max(3, gr.rx + 1.6);
    const dy = (p.y - (gr.y + 0.5)) / Math.max(3, gr.ry + 1.6);
    if (dx * dx + dy * dy <= 1) {
      G.flags.foundGroves[i] = true;
      toast(`地标发现：大型竹林（约 ${gr.n || 0} 株）。带上石斧来砍竹子，砍过的竹丛会按各自 CD 重新抽竿。`, 'good');
      break;
    }
  }
}

/* v0.43：体感温度与失温倒计时（HUD 与 danger 判定共用同一公式） */
function shelterWarmOf(shelKind) {
  return shelKind && SHELTERS[shelKind] ? (SHELTERS[shelKind].warm || 0) : 0;
}
function feltTemperature(p, hour, wx, nearFire, shel, shelKind, banyanShel) {
  let env = 26 + 6 * Math.cos((hour - 14) / 24 * 6.2832);
  if (hour >= 19 || hour < 6) env -= 5;
  if (wx === 'rain') env -= 6;
  if (wx === 'storm') env -= 8;
  if (G && G.weather && G.weather.streak === 'drought' && (wx === 'clear' || wx === 'cloud')) env += 2;
  return env - p.wet * 0.08 + (nearFire ? (env < 24 ? 14 : 0) : 0)
    + shelterWarmOf(shelKind)
    - (banyanShel && !(wx === 'rain' || wx === 'storm') && hour >= 8 && hour < 16 ? 2 : 0)
    + (typeof nearCampLamp === 'function' && nearCampLamp(p.x, p.y) ? 1 : 0);
}
function coldSecondsLeft(p, felt) {
  if (!G || !p || felt >= 17 || p.temp <= 34.5) return 0;
  const perSec = (17 - felt) * 0.0028 * gameMinPerSec(G);
  return perSec > 0 ? (p.temp - 34.5) / perSec : 0;
}
/* v0.43 野性视听化：野性 ≥50 时画面暗角 / 心跳 / 低语字幕，把数字条变成「人正在变」 */
const WILD_WHISPERS = [
  '「……火光里怎么像有谁在看着你。」',
  '「手指上的泥，好像比昨天更熟悉了。」',
  '「老秦说话时，你盯着他的喉咙多看了两秒。」',
  '「海浪一齐一伏，像谁在慢慢呼吸。」',
  '「你已经很久没有想起自己的名字了。」',
  '「生肉的气味……没那么难闻了。」',
];
let wildHeartbeatAt = -1e9;
function wildAtmosTick(dt, dg) {
  if (!G || G.over || G.paused) return;
  const w = G.wild || 0;
  if (w < 50) { G._whisper = ''; G._whisperUntil = 0; return; }
  const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
  const rate = w >= 75 ? 3.2 : 5.4;
  if (now - wildHeartbeatAt > rate * 1000) {
    wildHeartbeatAt = now;
    if (typeof sfx === 'function') sfx('heartbeat');
  }
  if (!G._whisperUntil || G.gm >= G._whisperUntil) {
    const idx = Math.floor(rnd() * WILD_WHISPERS.length);
    G._whisper = WILD_WHISPERS[idx];
    G._whisperUntil = G.gm + 210 + rnd() * 180;
  }
}
/* 入夜前提醒添柴 + 首次营火快灭提示 */
function fireNightReminder(hour, dg) {
  if (!G || G.over) return;
  G.flags = G.flags || {};
  const wx = G.weather ? G.weather.type : 'clear';
  if (hour >= 17.5 && hour < 18.5) {
    // 每天只提醒一次
    if (G.flags.fireNightWarnDay !== dayOf(G)) {
      G.flags.fireNightWarnDay = dayOf(G);
      const weak = (G._tickObjs || G.objs || []).filter(o => (o.t === 'campfire' || o.t === 'stove') && o.lit && fireHoursLeft(o, wx) < 11.5);
      if (weak.length) {
        toast(`天快黑了：有火堆撑不到天亮（只剩约 ${fireHoursLeft(weak[0], wx).toFixed(1)} 小时）。按 F 添柴，或按 G 先烤肉再添柴；营火加满能烧一整夜。`, 'warn');
      }
    }
  }
  if (!G.flags.fireLowWarn) {
    for (const o of (G._tickObjs || G.objs || [])) {
      if ((o.t === 'campfire' || o.t === 'stove') && o.lit && fireHoursLeft(o, wx) < 2) {
        G.flags.fireLowWarn = true;
        toast('营火快灭了：拿着木材靠近按 F 添柴（燃料低于 40 时 F 会优先添柴，不会被烤肉抢走；想烤肉按 G）。', 'warn');
        break;
      }
    }
  }
}
