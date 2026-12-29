/* =========================================================
 * 男女主精灵帧渲染 —— 使用角色设定稿抠图素材（src/assets/char-f/、char-m/）
 *   每人 73 帧：待机五视图 / 侧走 8 / 正走 8 / 背走 8 / 跑 8 /
 *              冲刺 4 / 出拳 4 / 受伤 4 / 跳跃 4 / 砍树 4 /
 *              采集 4 / 烹饪 4 / 吃东西 4 / 生病 4
 *   帧图统一 210px 高、脚底贴底、同组统一比例，下蹲自然矮下来
 *   v0.28 起侧视 walk/run 8 帧按真实步态重制，改用 170x210 宽画布（躯干居中，大步幅不截脚）
 *   接口：drawPlayerSprite(sx, sy, p, time)，由 drawPlayerAt 分流调用
 * ========================================================= */

/* v0.42：精灵帧改为懒加载 + 后台分批预热。
 * 旧版在脚本加载时一次性 new Image() 全部 146 张 base64 图，首屏要同步解码掉 4MB 以上的 PNG，
 * 主菜单还没出来就先卡一下；现在只解码真正用到的帧，进游戏后再分批复位剩下的。 */
const SPRITE_SRC = { f: (typeof FEMALE_SPRITES !== 'undefined' ? FEMALE_SPRITES : null), m: (typeof MALE_SPRITES !== 'undefined' ? MALE_SPRITES : null) };
const SPRITE_IMG = { f: {}, m: {} };
let SPRITE_WARM = null;
function spriteImage(g, k) {
  const cache = SPRITE_IMG[g];
  let im = cache[k];
  if (im === undefined) {
    const src = SPRITE_SRC[g] && SPRITE_SRC[g][k];
    if (!src) { cache[k] = null; return null; }
    im = new Image(); im.src = src; cache[k] = im;
  }
  return (im && im.complete && im.naturalWidth) ? im : null;
}
/* 空闲时每次补 6 张，避免玩到一半才现场解码某个动作帧 */
function spriteWarmup() {
  if (SPRITE_WARM || typeof setTimeout !== 'function') return;
  const queue = [];
  for (const g of ['f', 'm']) for (const k in (SPRITE_SRC[g] || {})) if (!SPRITE_IMG[g][k]) queue.push([g, k]);
  if (!queue.length) return;
  SPRITE_WARM = queue;
  const tick = () => {
    if (!SPRITE_WARM) return;
    for (let i = 0; i < 6 && SPRITE_WARM.length; i++) { const [g, k] = SPRITE_WARM.shift(); spriteImage(g, k); }
    if (SPRITE_WARM.length) setTimeout(tick, 24); else SPRITE_WARM = null;
  };
  setTimeout(tick, 80);
}

const F_SEQ = {
  walk: ['walk_00', 'walk_01', 'walk_02', 'walk_03', 'walk_04', 'walk_05', 'walk_06', 'walk_07'],
  frontwalk: ['frontwalk_00', 'frontwalk_01', 'frontwalk_02', 'frontwalk_03', 'frontwalk_04', 'frontwalk_05', 'frontwalk_06', 'frontwalk_07'],
  backwalk: ['backwalk_00', 'backwalk_01', 'backwalk_02', 'backwalk_03', 'backwalk_04', 'backwalk_05', 'backwalk_06', 'backwalk_07'],
  run: ['run_00', 'run_01', 'run_02', 'run_03', 'run_04', 'run_05', 'run_06', 'run_07'],
  sprint: ['sprint_00', 'sprint_01', 'sprint_02', 'sprint_03'],
  punch: ['punch_00', 'punch_01', 'punch_02', 'punch_03'],
  kick: ['punch_02', 'punch_03', 'punch_03', 'punch_02'],
  hurt: ['hurt_00', 'hurt_01', 'hurt_02', 'hurt_03'],
  jump: ['jump_00', 'jump_01', 'jump_02', 'jump_03'],
  chop: ['chop_00', 'chop_01', 'chop_02', 'chop_03'],
  gather: ['gather_00', 'gather_01', 'gather_02', 'gather_03'],
  cook: ['cook_00', 'cook_01', 'cook_02', 'cook_03'],
  eat: ['eat_00', 'eat_01', 'eat_02', 'eat_03'],
  sick: ['sick_00', 'sick_01', 'sick_02', 'sick_03'],
};
const fSeq = (name, u) => {
  const a = F_SEQ[name];
  return a[((Math.floor(u) % a.length) + a.length) % a.length];
};
const F_IDLE = { 0: 'idle_side', 1: 'idle_front', '-1': 'idle_back' };

/* ---------- 道具叠加（持械挥击，与角色同比例） ----------
 * v0.42：补齐陨金器。旧版只认 spear / iron_spear / pick / iron_pick / iron_axe，
 * 金矛、金镐、金斧统统落进默认石斧分支——拿着全岛最强的金矛，挥出来的却是一柄石斧。 */
const TOOL_STYLE = {
  stone: { shaft: '#b9a56a', head: '#d9d8ca', axe: '#cdd2d8', pick: '#c2c4ba', edge: '#8f8672' },
  iron:  { shaft: '#7f8b95', head: '#cfd8df', axe: '#aeb9c2', pick: '#8fa0ab', edge: '#7c8894' },
  gold:  { shaft: '#c9a44a', head: '#f4dd8e', axe: '#f0d078', pick: '#e8c766', edge: '#a8801f' },
};
function toolStyleOf(wid) {
  return TOOL_STYLE[wid && wid.indexOf('gold_') === 0 ? 'gold' : (wid && wid.indexOf('iron_') === 0 ? 'iron' : 'stone')];
}
function drawSpriteTool(x, y, ang, wid) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  const OUTC = '#211817';
  const C = toolStyleOf(wid);
  const kind = /spear$/.test(wid) ? 'spear' : /pick$/.test(wid) ? 'pick' : /axe$/.test(wid) ? 'axe' : wid;
  if (kind === 'spear') {
    ctx.strokeStyle = OUTC; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(0, -38); ctx.stroke();
    ctx.strokeStyle = C.shaft; ctx.lineWidth = 2.0;
    ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(0, -38); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-3.8, -36); ctx.lineTo(0, -48); ctx.lineTo(3.8, -36); ctx.closePath();
    ctx.fillStyle = C.head; ctx.fill();
    ctx.strokeStyle = OUTC; ctx.lineWidth = 1.5; ctx.stroke();
    if (C === TOOL_STYLE.gold) {   // 金矛多一道刃口高光，读得出是最高级
      ctx.strokeStyle = '#fff6cf'; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(-0.6, -44); ctx.lineTo(-1.6, -36.5); ctx.stroke();
    }
  } else if (kind === 'knife') {
    ctx.strokeStyle = OUTC; ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.moveTo(0, 5); ctx.lineTo(0, -6); ctx.stroke();
    ctx.strokeStyle = '#7a4a28'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(0, 5); ctx.lineTo(0, -6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-2.2, -6); ctx.quadraticCurveTo(-2.4, -14, 0, -22);
    ctx.quadraticCurveTo(2.6, -13, 2.2, -6); ctx.closePath();
    ctx.fillStyle = '#d5dae0'; ctx.fill();
    ctx.strokeStyle = OUTC; ctx.lineWidth = 1.4; ctx.stroke();
  } else if (kind === 'torch') {
    ctx.strokeStyle = OUTC; ctx.lineWidth = 3.8;
    ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(0, -15); ctx.stroke();
    ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 2.3;
    ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(0, -15); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -19, 2.8, 4.4, 0, 0, 6.2832); ctx.fillStyle = '#f0a23c'; ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, -21, 1.4, 2.4, 0, 0, 6.2832); ctx.fillStyle = '#ffe58a'; ctx.fill();
  } else if (kind === 'pick') {
    ctx.strokeStyle = OUTC; ctx.lineWidth = 4.2;
    ctx.beginPath(); ctx.moveTo(0, 7); ctx.lineTo(0, -20); ctx.stroke();
    ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(0, 7); ctx.lineTo(0, -20); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-8, -18); ctx.quadraticCurveTo(0, -25, 8, -18);
    ctx.strokeStyle = OUTC; ctx.lineWidth = 4.2; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-8, -18); ctx.quadraticCurveTo(0, -25, 8, -18);
    ctx.strokeStyle = C.pick; ctx.lineWidth = 2.5; ctx.stroke();
  } else {
    // 斧（石 / 铁 / 金）
    ctx.strokeStyle = OUTC; ctx.lineWidth = 4.2;
    ctx.beginPath(); ctx.moveTo(0, 7); ctx.lineTo(0, -20); ctx.stroke();
    ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(0, 7); ctx.lineTo(0, -20); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-2, -20); ctx.quadraticCurveTo(10, -22, 11, -11);
    ctx.quadraticCurveTo(5, -12, -2, -10); ctx.closePath();
    ctx.fillStyle = C.axe; ctx.fill();
    ctx.strokeStyle = OUTC; ctx.lineWidth = 1.7; ctx.stroke();
    ctx.strokeStyle = C.edge; ctx.lineWidth = 1.0;
    ctx.beginPath(); ctx.moveTo(1, -19); ctx.quadraticCurveTo(9, -20, 10, -12); ctx.stroke();
  }
  ctx.restore();
}
/* 兼容旧调用名（女主时代的命名，现在男女共用） */
function drawFemaleTool(x, y, ang, wid) { return drawSpriteTool(x, y, ang, wid); }

function drawPlayerSprite(sx, sy, p, time) {
  const gender = p.gender === 'f' ? 'f' : 'm';
  const sImg = k => spriteImage(gender, k);
  const hasSrc = k => !!(SPRITE_SRC[gender] && SPRITE_SRC[gender][k]);
  // 素材不存在才回退手绘模型；只是“还没解码完”时绝不能闪回手绘小人
  if (!hasSrc(F_IDLE[0]) && !hasSrc(F_IDLE[1]) && !hasSrc('walk_00')) return false;
  spriteWarmup();

  const dir = p.dirv === undefined ? 0 : p.dirv;   // 0 侧面 / 1 正面 / -1 背面
  const moving = !!p.moving;
  const running = moving && !!p.running;
  const at = p.action && p.action.o ? p.action.o.t : '';
  const st = (!at && p.strike && p.strike.t < p.strike.dur) ? p.strike : null;
  const stU = st ? clamp(st.t / st.dur, 0, 1) : 0;
  // v0.39：翻滚是真正的团身前滚翻（不是平移鬼步）；按下 Z 格挡有护体弧光
  const dodging = !!p.dodge;
  const dgU = dodging ? clamp(p.dodge.t / p.dodge.dur, 0, 1) : 0;
  const guarding = !!p.guard && !dodging;

  let key = null, seq = null, idx = 0;
  let lean = 0, bob = 0, tilt = 0, squash = 1, yOff = 0, rollAng = 0;
  let tool = null, toolAng = 0, toolX = 11, toolY = -52;
  // ---------- 0) 翻滚：压低重心 → 团身前滚翻 → 起身 ----------
  if (dodging) {
    key = null;
    seq = dir === 0 ? F_SEQ.walk : (dir === 1 ? F_SEQ.frontwalk : F_SEQ.backwalk);
    idx = ((Math.floor(dgU * seq.length) % seq.length) + seq.length) % seq.length;
    const s = Math.sin(dgU * Math.PI);
    const flip = (dir === 0 && p.face < 0) ? -1 : 1;
    yOff = -7 * s;
    squash = 1 - 0.26 * s;
    lean = 0.18 * s;
    rollAng = flip * dgU * Math.PI * 2;         // 一整圈前滚翻（脚 → 头 → 脚）
  }

  // ---------- 1) 持续采集 / 制作动作（专用 4 式帧） ----------
  if (at === 'tree' || at === 'bamboo' || at === 'rock' || at === 'cave' || at === 'meteorite') {
    // 砍树 / 砍竹 / 敲石 / 挖洞：专用举斧挥砍 4 式（帧内自带石斧）
    key = fSeq('chop', time * 2.6);
    lean = 0.04 + Math.sin(time * 5) * 0.015;
    yOff = -Math.abs(Math.sin(time * 5)) * 1.2;
  } else if (at === 'palm') {
    // 摇椰子树：伸臂 + 身体左右轻晃
    seq = F_SEQ.punch;
    idx = Math.sin(time * 6) > 0 ? 2 : 0;
    lean = 0.04;
    tilt = Math.sin(time * 6) * 0.05;
  } else if (at === 'campfire' || at === 'stove') {
    // 生火 / 烹饪：专用蹲姿 4 式
    key = fSeq('cook', time * 2.4);
    lean = 0.05;
    bob = Math.sin(time * 3) * 0.7;
  } else if (at) {
    // 下蹲采集（捡拾 / 挖土豆 / 采草 / 捕鱼…）：专用采集 4 式
    key = fSeq('gather', time * 2.2);
    lean = 0.03;
    bob = Math.sin(time * 3.6) * 0.9;
  }

  // ---------- 2) J 出拳 / K 踢腿（空击，含持械） ----------
  if (!seq && !key && st) {
    if (st.type === 'kick') {
      seq = F_SEQ.kick;
      idx = clamp(Math.floor(stU * 4), 0, 3);
      lean = -0.06 * Math.sin(stU * Math.PI);
      yOff = -Math.sin(stU * Math.PI) * 2;
    } else {
      seq = F_SEQ.punch;
      idx = clamp(Math.floor(stU * 4), 0, 3);
      lean = 0.06 * Math.sin(stU * Math.PI);
      const wid = typeof currentWeaponId === 'function' ? currentWeaponId() : 'fist';
      if (wid && wid !== 'fist') {
        tool = wid;
        toolAng = -0.55 + Math.sin(stU * Math.PI) * 1.95;
        toolX = 6 + Math.sin(stU * Math.PI) * 8;
        toolY = -60 - Math.sin(stU * Math.PI) * 16;
      }
    }
  }

  // ---------- 3) 吃东西 / 生病（专用 4 式帧） ----------
  if (!seq && !key) {
    if (p.eat > 0) {
      key = fSeq('eat', time * 3.2);
      bob = Math.sin(time * 12) * 0.7;
    } else if (p.sick) {
      key = fSeq('sick', time * 1.8);
      lean = 0.04 + Math.sin(time * 5) * 0.012;
    }
  }

  // ---------- 4) 走 / 跑 / 待机 ----------
  // v0.28 步态节奏：8 帧 = 一个完整步态周期（左右脚各迈一步）。
  //   p.anim 每秒增量 = (移速/2.55)*1.12，直接用它驱动帧号：
  //   走路 1.12×8.4 ≈ 9.4 帧/秒（周期 0.85s，约 140 步/分）；
  //   跑步 1.89×7.4 ≈ 14 帧/秒（周期 0.57s，约 210 步/分）。
  //   帧率随移速自动变化（加减速 / 顶墙时同步变慢），脚底与地面基本不打滑；
  //   帧图本身已包含步态带来的头肩起伏与跑步腾空相，不再整人上下 bob（会连支撑脚一起离地），
  //   也不再整人前倾旋转（会把落地脚转斜）、不再切 4 帧冲刺图（原先 25 帧/秒闪成残影）。
  if (!seq && !key) {
    if (moving) {
      if (dir === 0) seq = running ? F_SEQ.run : F_SEQ.walk;
      else seq = dir === 1 ? F_SEQ.frontwalk : F_SEQ.backwalk;
      const strideK = running ? 7.4 : 8.4;
      idx = ((Math.floor(p.anim * strideK) % seq.length) + seq.length) % seq.length;
    } else {
      key = F_IDLE[dir];
      bob = Math.sin(time * 1.8) * 0.45;
      squash = 1 + Math.sin(time * 1.8) * 0.004;
    }
  }

  const frameName = seq ? seq[idx] : key;
  const img = sImg(frameName) || sImg(F_IDLE[dir]) || sImg(F_IDLE[0]);

  // ---------- 地面软阴影 ----------
  const fEll = (x, y, rx, ry, col) => {
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 6.2832); ctx.fillStyle = col; ctx.fill();
  };
  const shW = 16 + (running ? 2 : 0);
  fEll(sx, sy + 1.6, shW, 5.6, 'rgba(0,0,0,.11)');
  fEll(sx, sy + 1.3, shW * 0.72, 4.0, 'rgba(0,0,0,.16)');
  fEll(sx, sy + 1.0, shW * 0.42, 2.4, 'rgba(0,0,0,.2)');

  if (!img) return true;

  const H = 100;                       // 与手绘模型（约 98px）同高
  const W = img.naturalWidth * (H / img.naturalHeight);
  // v0.39 翻滚残影：沿翻滚方向拖出两枚半透明身影
  if (dodging) {
    const dxs = p.dodge.vx - p.dodge.vy, dys = p.dodge.vx + p.dodge.vy;
    const dl = Math.hypot(dxs, dys) || 1;
    for (let i = 1; i <= 2; i++) {
      ctx.save();
      ctx.globalAlpha = 0.24 / i;
      ctx.translate(sx - dxs / dl * 11 * i, sy - dys / dl * 7 * i - 3 * i);
      if (dir === 0 && p.face < 0) ctx.scale(-1, 1);
      ctx.drawImage(img, -W / 2, -H, W, H);
      ctx.restore();
    }
  }
  ctx.save();
  ctx.translate(sx, sy);
  if (dir === 0 && p.face < 0) ctx.scale(-1, 1);
  ctx.rotate(lean);
  ctx.translate(0, bob + yOff);
  if (rollAng) { ctx.translate(0, -44); ctx.rotate(rollAng); ctx.translate(0, 44); }
  if (tilt) ctx.rotate(tilt);
  if (squash !== 1) ctx.scale(1 / Math.sqrt(squash), squash);
  ctx.drawImage(img, -W / 2, -H, W, H);

  // 持械挥击时叠加道具（随人物一起翻转 / 前倾）；砍树帧自带石斧、吃东西帧自带食物
  if (tool) drawFemaleTool(toolX, toolY, toolAng, tool);
  ctx.restore();

  // ---------- v0.39 格挡 / 完美招架护体弧光 ----------
  if (guarding) {
    let fx = 1, fy = 0;
    if (dir === -1) { fx = 0; fy = -1; } else if (dir === 1) { fx = 0; fy = 1; } else { fx = p.face < 0 ? -1 : 1; fy = 0; }
    const ang = Math.atan2((fx + fy) * 16, (fx - fy) * 32);
    const parry = ((p.guardT || 0) <= (typeof GUARD_WINDOW === 'number' ? GUARD_WINDOW : 0.16));
    ctx.save();
    ctx.translate(sx, sy - 44);
    ctx.strokeStyle = parry ? 'rgba(255,238,170,.95)' : 'rgba(143,216,255,.62)';
    ctx.lineWidth = parry ? 4.2 : 3.0;
    ctx.shadowColor = parry ? 'rgba(255,224,102,.9)' : 'rgba(120,200,255,.65)';
    ctx.shadowBlur = parry ? 14 : 8;
    ctx.beginPath(); ctx.arc(0, 0, 33, ang - 0.92, ang + 0.92); ctx.stroke();
    if (parry) { ctx.globalAlpha = 0.22; ctx.fillStyle = '#ffe066'; ctx.beginPath(); ctx.arc(0, 0, 34, ang - 0.92, ang + 0.92); ctx.lineTo(0, 0); ctx.fill(); }
    ctx.restore();
  }

  // ---------- 翻滚尘土 + 速度线 ----------
  if (dodging) {
    const dxs = p.dodge.vx - p.dodge.vy, dys = p.dodge.vx + p.dodge.vy;
    const dl = Math.hypot(dxs, dys) || 1;
    for (let i = 0; i < 5; i++) {
      const t = clamp(dgU - i * 0.08, 0, 1);
      const px = sx - dxs / dl * (6 + t * 26) + (i - 2) * 4.2, py = sy - 2 - Math.abs(i - 2) * 1.3;
      ctx.beginPath();
      ctx.arc(px, py, 3.2 + t * 4.4, 0, 6.2832);
      ctx.fillStyle = `rgba(226,210,176,${0.30 * (1 - dgU * 0.75)})`;
      ctx.fill();
    }
    ctx.save();
    ctx.strokeStyle = `rgba(190,228,255,${0.55 * (1 - dgU)})`;
    ctx.lineWidth = 2;
    for (let i = 0; i < 2; i++) {
      const ox = -dxs / dl * (16 + i * 8) + (i ? 7 : -7), oy = -dys / dl * (10 + i * 5) - 34 - i * 10;
      ctx.beginPath(); ctx.moveTo(sx + ox, sy + oy); ctx.lineTo(sx + ox - dxs / dl * 15, sy + oy - dys / dl * 9); ctx.stroke();
    }
    ctx.restore();
  }

  // ---------- 奔跑时脚后扬尘 ----------
  if (running) {
    for (let i = 0; i < 3; i++) {
      const t = ((p.anim * 2.6 + i * 0.37) % 1);
      const dx0 = dir === 0 ? -p.face * (8 + t * 18) : (i - 1) * (7 + t * 12);
      ctx.beginPath();
      ctx.arc(sx + dx0 + Math.sin(i * 2.1) * 2.4, sy - 1.4 - t * 4.2, 2.0 + t * 3.2, 0, 6.2832);
      ctx.fillStyle = `rgba(226,210,176,${0.3 * (1 - t)})`;
      ctx.fill();
    }
  }
  return true;
}

/* 兼容旧调用名 */
function drawFemaleSprite(sx, sy, p, time) {
  return drawPlayerSprite(sx, sy, Object.assign({}, p, { gender: 'f' }), time);
}
