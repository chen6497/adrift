/* =========================================================
 * 男女主精灵帧渲染 —— 使用角色设定稿抠图素材（src/assets/char-f/、char-m/）
 *   每人 73 帧：待机五视图 / 侧走 8 / 正走 8 / 背走 8 / 跑 8 /
 *              冲刺 4 / 出拳 4 / 受伤 4 / 跳跃 4 / 砍树 4 /
 *              采集 4 / 烹饪 4 / 吃东西 4 / 生病 4
 *   帧图统一 130x210、脚底贴底、同组统一比例，下蹲自然矮下来
 *   接口：drawPlayerSprite(sx, sy, p, time)，由 drawPlayerAt 分流调用
 * ========================================================= */

const SPRITE_IMG = { f: {}, m: {} };
for (const g of ['f', 'm']) {
  const src = g === 'f' ? FEMALE_SPRITES : MALE_SPRITES;
  if (!src) continue;
  for (const k in src) {
    if (!src[k]) continue;
    const im = new Image();
    im.src = src[k];
    SPRITE_IMG[g][k] = im;
  }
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

/* ---------- 道具叠加（持械挥击，与角色同比例） ---------- */
function drawFemaleTool(x, y, ang, wid) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  const OUTC = '#211817';
  if (wid === 'spear') {
    ctx.strokeStyle = OUTC; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(0, -38); ctx.stroke();
    ctx.strokeStyle = '#b9a56a'; ctx.lineWidth = 2.0;
    ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(0, -38); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-3.8, -36); ctx.lineTo(0, -48); ctx.lineTo(3.8, -36); ctx.closePath();
    ctx.fillStyle = '#d9d8ca'; ctx.fill();
    ctx.strokeStyle = OUTC; ctx.lineWidth = 1.5; ctx.stroke();
  } else if (wid === 'knife') {
    ctx.strokeStyle = OUTC; ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.moveTo(0, 5); ctx.lineTo(0, -6); ctx.stroke();
    ctx.strokeStyle = '#7a4a28'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(0, 5); ctx.lineTo(0, -6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-2.2, -6); ctx.quadraticCurveTo(-2.4, -14, 0, -22);
    ctx.quadraticCurveTo(2.6, -13, 2.2, -6); ctx.closePath();
    ctx.fillStyle = '#d5dae0'; ctx.fill();
    ctx.strokeStyle = OUTC; ctx.lineWidth = 1.4; ctx.stroke();
  } else if (wid === 'torch') {
    ctx.strokeStyle = OUTC; ctx.lineWidth = 3.8;
    ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(0, -15); ctx.stroke();
    ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 2.3;
    ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(0, -15); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -19, 2.8, 4.4, 0, 0, 6.2832); ctx.fillStyle = '#f0a23c'; ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, -21, 1.4, 2.4, 0, 0, 6.2832); ctx.fillStyle = '#ffe58a'; ctx.fill();
  } else if (wid === 'pick') {
    ctx.strokeStyle = OUTC; ctx.lineWidth = 4.2;
    ctx.beginPath(); ctx.moveTo(0, 7); ctx.lineTo(0, -20); ctx.stroke();
    ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(0, 7); ctx.lineTo(0, -20); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-8, -18); ctx.quadraticCurveTo(0, -25, 8, -18);
    ctx.strokeStyle = OUTC; ctx.lineWidth = 4.2; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-8, -18); ctx.quadraticCurveTo(0, -25, 8, -18);
    ctx.strokeStyle = '#c2c4ba'; ctx.lineWidth = 2.5; ctx.stroke();
  } else {
    // 石斧（默认）
    ctx.strokeStyle = OUTC; ctx.lineWidth = 4.2;
    ctx.beginPath(); ctx.moveTo(0, 7); ctx.lineTo(0, -20); ctx.stroke();
    ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(0, 7); ctx.lineTo(0, -20); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-2, -20); ctx.quadraticCurveTo(10, -22, 11, -11);
    ctx.quadraticCurveTo(5, -12, -2, -10); ctx.closePath();
    ctx.fillStyle = '#cdd2d8'; ctx.fill();
    ctx.strokeStyle = OUTC; ctx.lineWidth = 1.7; ctx.stroke();
  }
  ctx.restore();
}

function drawPlayerSprite(sx, sy, p, time) {
  const gender = p.gender === 'f' ? 'f' : 'm';
  const imgs = SPRITE_IMG[gender];
  const sImg = k => {
    const im = imgs[k];
    return im && im.complete && im.naturalWidth ? im : null;
  };
  if (!sImg(F_IDLE[0]) && !sImg(F_IDLE[1]) && !sImg('walk_00')) return false;

  const dir = p.dirv === undefined ? 0 : p.dirv;   // 0 侧面 / 1 正面 / -1 背面
  const moving = !!p.moving;
  const running = moving && !!p.running;
  const ph = p.anim * 11;
  const amp = p.ampS === undefined ? (moving ? 1 : 0) : p.ampS;
  const amp1 = Math.min(1.25, amp);
  const at = p.action && p.action.o ? p.action.o.t : '';
  const st = (!at && p.strike && p.strike.t < p.strike.dur) ? p.strike : null;
  const stU = st ? clamp(st.t / st.dur, 0, 1) : 0;

  let key = null, seq = null, idx = 0;
  let lean = 0, bob = 0, tilt = 0, squash = 1, yOff = 0;
  let tool = null, toolAng = 0, toolX = 11, toolY = -52;

  // ---------- 1) 持续采集 / 制作动作（专用 4 式帧） ----------
  if (at === 'tree' || at === 'bamboo' || at === 'rock' || at === 'cave') {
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

  // ---------- 4) 走 / 跑 / 冲刺 / 待机 ----------
  if (!seq && !key) {
    if (dir === 0 && moving) {
      // 侧面：走路 8 帧 / 跑步 8 帧（冲刺更快时切 4 式）
      seq = running ? (amp1 > 1.12 ? F_SEQ.sprint : F_SEQ.run) : F_SEQ.walk;
      const rate = running ? 13.5 : 11;
      const f = ((Math.floor(ph * (rate / 11)) % seq.length) + seq.length) % seq.length;
      idx = f;
      lean = (running ? 0.10 : 0.03) * amp1;
      bob = -Math.abs(Math.sin(ph * (rate / 11))) * (running ? 2.6 : 1.4) * amp1;
    } else if (moving) {
      // 正面 / 背面走路：专用 8 帧步态（跑步时加快播放）
      seq = dir === 1 ? F_SEQ.frontwalk : F_SEQ.backwalk;
      const rate = running ? 14 : 11;
      idx = ((Math.floor(ph * (rate / 11)) % seq.length) + seq.length) % seq.length;
      lean = (running ? 0.05 : 0.02) * amp1;
      bob = -Math.abs(Math.sin(ph * (rate / 11))) * (running ? 2.2 : 1.2) * amp1;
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
  ctx.save();
  ctx.translate(sx, sy);
  if (dir === 0 && p.face < 0) ctx.scale(-1, 1);
  ctx.rotate(lean);
  ctx.translate(0, bob + yOff);
  if (tilt) ctx.rotate(tilt);
  if (squash !== 1) ctx.scale(1 / Math.sqrt(squash), squash);
  ctx.drawImage(img, -W / 2, -H, W, H);

  // 持械挥击时叠加道具（随人物一起翻转 / 前倾）；砍树帧自带石斧、吃东西帧自带食物
  if (tool) drawFemaleTool(toolX, toolY, toolAng, tool);
  ctx.restore();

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
