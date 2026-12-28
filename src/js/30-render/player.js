/* =========================================================
 * 主角实机模型 v0.25 —— 按用户多视图设定稿重做（旧模型整只删除）
 *   男：黑色凌乱碎发 / 灰紫旧衬衫敞开（卷袖、胸袋、污渍）+ 米白背心 + 狗牌 /
 *       脏旧橄榄棕多口袋工装裤 / 棕色系带旧军靴 / 黑色腕带
 *   女：暖棕齐肩微卷短发（中分八字刘海）/ 黑色圆领无袖短背心露腰 /
 *       腰间系黑色皮夹克（皮带扣 + 两侧垂袖）/ 黑色多口袋工装裤 /
 *       黑色厚底系带军靴 / 手腕黑色皮护腕 + 半指手套
 *   骨架约 7 头身成人比例，正 / 侧 / 背三视图 + 两段 IK
 *   接口：drawPlayerAt(sx, sy, p, time) 与 drawStrikeFx(p, sx, sy)
 * ========================================================= */
function drawPlayerAt(sx, sy, p, time) {
  // 男女主统一使用角色设定稿抠图精灵帧（各 73 帧，走 / 跑 / 出拳 / 踢腿 /
  // 受伤 / 跳跃 / 砍树 / 采集 / 烹饪 / 吃东西 / 生病 / 待机五视图）
  if (typeof drawPlayerSprite === 'function' && drawPlayerSprite(sx, sy, p, time)) {
    return;
  }
  const FEM = p.gender === 'f';
  const dir = p.dirv === undefined ? 0 : p.dirv;   // 0 侧面 / 1 正面 / -1 背面
  const moving = !!p.moving;
  const ph = p.anim * 11;
  const amp = p.ampS === undefined ? (moving ? 1 : 0) : p.ampS;
  const amp1 = Math.min(1.25, amp);
  const sw = moving ? Math.sin(ph) * Math.min(1, amp) : 0;
  const at = p.action && p.action.o ? p.action.o.t : '';
  let kind = '';
  if (at) {
    if (at === 'tree' || at === 'bamboo' || at === 'rock' || at === 'cave' || at === 'meteorite') kind = 'chop';
    else if (at === 'palm') kind = 'shake';
    else if (at === 'campfire' || at === 'stove') kind = 'cook';
    else kind = 'crouch';
  }
  // 空击动作：J 手击（出拳 / 持械挥击）、K 踢腿；持续采集动作优先
  const st = (!kind && p.strike && p.strike.t < p.strike.dur) ? p.strike : null;
  const stKind = st ? st.type : '';
  const stU = st ? clamp(st.t / st.dur, 0, 1) : 0;
  const running = moving && !!p.running && stKind !== 'kick';
  const eating = p.eat > 0;
  const sinT = Math.sin(time * 10);
  const easeOut3 = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const easeInOut2 = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const handExt = stKind === 'hand'
    ? (stU < 0.24 ? 0 : stU < 0.68 ? easeOut3((stU - 0.24) / 0.28) : 1 - easeInOut2((stU - 0.68) / 0.32))
    : 0;
  const kickCh = stKind === 'kick'
    ? (stU < 0.26 ? easeOut3(stU / 0.26) : stU < 0.68 ? 1 : 1 - easeOut3((stU - 0.68) / 0.32))
    : 0;
  const kickExt = stKind === 'kick'
    ? (stU < 0.26 ? 0 : stU < 0.68 ? easeOut3((stU - 0.26) / 0.26) : 1 - easeInOut2((stU - 0.68) / 0.32))
    : 0;

  // ---------- 姿态 ----------
  let lean = 0, crouch = 0, toolA = null, modeF = 'rest', modeB = 'rest';
  if (kind === 'chop') { crouch = 3; lean = 0.075 + sinT * 0.032; toolA = -2.4 + (sinT * 0.5 + 0.5) * 2.8; modeF = 'up'; }
  else if (kind === 'shake') { lean = 0.03 + sinT * 0.018; modeF = 'shake'; modeB = 'shake'; }
  else if (kind === 'crouch') { crouch = 17 + sinT * 1.6; lean = 0.27; modeF = 'reach'; modeB = dir === 0 ? 'rest' : 'reach'; }
  else if (kind === 'cook') { lean = 0.10; modeF = sinT > 0.1 ? 'reach' : 'fwd'; modeB = dir === 0 ? 'rest' : 'fwd'; }
  else if (moving) lean = (running ? 0.17 : 0.045) * amp1;
  else lean = Math.sin(time * 1.5) * 0.012;
  if (eating) modeF = 'mouth';
  if (p.sick) lean += 0.05;
  if (stKind === 'hand') { modeF = 'punch'; modeB = 'guard'; lean += 0.09 * handExt; }
  else if (stKind === 'kick') { modeF = 'guard'; modeB = 'guard'; lean -= 0.11 * kickExt; }
  if (moving && modeF === 'rest') { modeF = 'swing'; modeB = 'swing'; }

  // ---------- 配色（按多视图设定稿取色） ----------
  const OUTC = FEM ? '#211817' : '#221a17';
  const SKIN = FEM ? '#f0c3a2' : '#dca47b';
  const SKIN_S = FEM ? '#cf987b' : '#b57c54';
  const SKIN_D = FEM ? '#ad775d' : '#8f5c3a';
  const SKIN_H = FEM ? '#ffe2cb' : '#f4cea6';
  const SKIN_FAR = FEM ? '#d9aa8b' : '#c48f66';
  const HAIR = FEM ? '#3d2218' : '#15151a';
  const HAIR_M = FEM ? '#6c3d23' : '#2b2a33';
  const HAIR_H = FEM ? '#a96c3c' : '#51506a';
  const HAIR_D = FEM ? '#24130d' : '#0b0b0f';
  const BROW = FEM ? '#4a2a1c' : '#1b1411';
  const IRIS = FEM ? '#6a4226' : '#5a3d24';
  const IRIS_L = FEM ? '#bd8650' : '#a07440';
  const LIP = FEM ? '#c17a70' : '#9d6453';
  const LIP_D = FEM ? '#8b4d47' : '#744638';
  const LIP_H = FEM ? '#edb4aa' : '#d09c8a';
  // 男装
  const SHIRT = '#9787a7', SHIRT_S = '#6f607f', SHIRT_D = '#4d425c', SHIRT_H = '#bcafc8', SHIRT_M = '#857595';
  const TANK = '#e7dac1', TANK_S = '#bfae92', TANK_D = '#96856a';
  const PANT = '#6c5e41', PANT_S = '#463c29', PANT_D = '#2d2618', PANT_H = '#8a7954', PANT_FAR = '#57492f', PANT_FAR_S = '#382f1f', PANT_FAR_H = '#766745';
  const BOOT = '#735136', BOOT_S = '#4a2f1e', BOOT_D = '#2a1a11', BOOT_H = '#a37c58', LACE = '#cfb086';
  // 女装
  const TOP = '#26262d', TOP_S = '#121217', TOP_M = '#343544', TOP_H = '#4b4e63';
  const JKT = '#1b1b22', JKT_S = '#0b0b0f', JKT_M = '#2e2e3b', JKT_H = '#5b6078', ZIP = '#b8b2a1', BUCKLE = '#aaacb8';
  const FPANT = '#202128', FPANT_S = '#101116', FPANT_D = '#09090d', FPANT_H = '#3c3f51', FPANT_FAR = '#15161b', FPANT_FAR_S = '#0b0b0f', FPANT_FAR_H = '#272935';
  const FBOOT = '#181920', FBOOT_S = '#0c0c11', FBOOT_D = '#050508', FBOOT_H = '#4e5369', FLACE = '#72778e';

  // ---------- 骨架（约 7 头身） ----------
  const L_TH = 28.4, L_SH = 27.2;              // 大腿 / 小腿
  const L_UA = 14.4, L_FA = 14.8;              // 上臂 / 前臂
  const ANK_Y = -4.75;                          // 脚踝离地（厚鞋底）
  const HIP0 = -59.2;                           // 站立髋高
  const SH_Y = -27.6;                           // 肩（躯干局部）
  const RXH = FEM ? 5.15 : 5.35, RYH = FEM ? 6.05 : 6.3;
  const KS = FEM ? 0.88 : 0.86;
  const HCY = SH_Y - 2.1 - RYH * 0.9;           // 头心
  const TW = FEM ? 8.3 : 10.2;                  // 肩 / 胸半宽
  const HW = FEM ? 6.0 : 7.8;                   // 腰半宽
  const HPW = FEM ? 8.7 : 8.5;                  // 胯半宽
  const SHX = FEM ? 8.9 : 11.2;                 // 正 / 背面肩关节 X
  const SHX_N = FEM ? 0.2 : 0.3;                // 侧面近侧肩 X
  const SHX_F = FEM ? -1.9 : -2.3;              // 侧面远侧肩 X
  const HIP_X = FEM ? 4.8 : 4.9;
  const ANK_X = FEM ? 5.2 : 5.4;
  const FS = 0.78;                              // 鞋大小
  const bobAmp = FEM ? 0.9 : 1;
  const headXform = () => { ctx.translate(0, SH_Y - 1.2); ctx.scale(KS, KS); ctx.translate(0, -(SH_Y - 1.2)); };
  let gr = null, lg = null;

  const bob = moving ? Math.abs(Math.sin(ph - 0.35)) * (running ? 3.2 : 1.7) * amp1 * bobAmp : Math.sin(time * 1.6) * 0.45 * bobAmp;
  const hipY = HIP0 + crouch * 0.62 + bob * 0.55;
  const hipSway = (dir !== 0 && moving) ? Math.sin(ph) * (FEM ? 1.2 : 0.85) : 0;
  const hipX = dir === 0 ? 0 : hipSway;
  const swayH = moving ? Math.sin(ph * 0.9 + 0.6) * (running ? 2.6 : 1.3) * amp1 : Math.sin(time * 1.3) * 0.55;
  const swayCloth = moving ? Math.sin(ph * 2 + 0.4) * (running ? 2.0 : 0.85) * amp1 : Math.sin(time * 1.7) * 0.32;

  // ---------- 通用绘制工具 ----------
  const IK = (hx, hy, ax, ay, l1, l2, sign) => {
    let dx = ax - hx, dy = ay - hy, d = Math.hypot(dx, dy) || 0.001;
    const maxD = l1 + l2 - 0.4, minD = Math.abs(l1 - l2) + 1.4;
    if (d > maxD) { ax = hx + dx / d * maxD; ay = hy + dy / d * maxD; d = maxD; }
    else if (d < minD) { ax = hx + dx / d * minD; ay = hy + dy / d * minD; d = minD; }
    const a = Math.atan2(ay - hy, ax - hx);
    const bend = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
    const ka = a + sign * bend;
    return { ax, ay, kx: hx + Math.cos(ka) * l1, ky: hy + Math.sin(ka) * l1 };
  };
  const perp = (x1, y1, x2, y2) => { const dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; };
  const seg = (x1, y1, x2, y2, col, w) => {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
    ctx.strokeStyle = col; ctx.lineWidth = w || 1; ctx.lineCap = 'round'; ctx.stroke();
  };
  const ell = (x, y, rx, ry, col, rot) => { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot || 0, 0, 6.2832); ctx.fillStyle = col; ctx.fill(); };
  const circ = (x, y, r, col, lw, lc) => {
    ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832);
    if (col) { ctx.fillStyle = col; ctx.fill(); }
    if (lw) { ctx.strokeStyle = lc || OUTC; ctx.lineWidth = lw; ctx.stroke(); }
  };
  const dab = (x, y, rx, ry, col, rot) => { ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, 6.2832); ctx.fill(); ctx.restore(); };
  const fold = (x1, y1, cx, cy, x2, y2, col, w, a) => {
    ctx.save(); ctx.globalAlpha = a === undefined ? 0.8 : a;
    ctx.strokeStyle = col; ctx.lineWidth = w || 1.0; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(cx, cy, x2, y2); ctx.stroke(); ctx.restore();
  };
  const stitch = (x1, y1, x2, y2, col, w, dash) => {
    ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = w || 0.8; ctx.setLineDash(dash || [1.2, 1.4]); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.restore();
  };
  const limbPath = (pts, ws, open) => {
    const n = pts.length, L = [], R = [];
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
      const [nx, ny] = perp(a[0], a[1], b[0], b[1]), w = ws[i] / 2;
      L.push([pts[i][0] + nx * w, pts[i][1] + ny * w]);
      R.push([pts[i][0] - nx * w, pts[i][1] - ny * w]);
    }
    ctx.beginPath();
    ctx.moveTo(L[0][0], L[0][1]);
    for (let i = 1; i < n; i++) ctx.lineTo(L[i][0], L[i][1]);
    for (let i = n - 1; i >= 0; i--) ctx.lineTo(R[i][0], R[i][1]);
    ctx.closePath();
    for (const i of (open ? [n - 1] : [0, n - 1])) { ctx.moveTo(pts[i][0] + ws[i] / 2, pts[i][1]); ctx.arc(pts[i][0], pts[i][1], ws[i] / 2, 0, 6.2832); }
  };
  const limb = (pts, ws, fill, shade, lw, open) => {
    limbPath(pts, ws, open);
    ctx.strokeStyle = OUTC; ctx.lineWidth = (lw || 1.08) * 2; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.fillStyle = fill; ctx.fill();
    if (open) { ctx.beginPath(); ctx.arc(pts[0][0], pts[0][1], ws[0] / 2, 0, 6.2832); ctx.fill(); }
    if (shade) {
      ctx.save(); ctx.clip();
      ctx.beginPath();
      for (let i = 0; i < pts.length; i++) {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
        let [nx, ny] = perp(a[0], a[1], b[0], b[1]);
        if (nx < 0) { nx = -nx; ny = -ny; }
        const w = ws[i] * 0.68;
        const x = pts[i][0] + nx * w, y = pts[i][1] + ny * w;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = shade; ctx.lineWidth = 2.8; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
      ctx.restore();
    }
  };
  const ink = (fill, lw) => {
    ctx.strokeStyle = OUTC; ctx.lineWidth = (lw || 1.08) * 2; ctx.lineJoin = 'round'; ctx.stroke();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  };
  const hairWisp = (pts, col, w, a) => {  // 一条发丝高光折线
    ctx.save(); ctx.globalAlpha = a === undefined ? 0.8 : a; ctx.strokeStyle = col; ctx.lineWidth = w || 0.9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length - 1; i += 1) ctx.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
    ctx.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
    ctx.stroke(); ctx.restore();
  };

  // ---------- 地面软阴影 ----------
  ell(sx, sy + 1.6, 17 - crouch * 0.18 + (running ? 2 : 0), 5.8 - crouch * 0.1, 'rgba(0,0,0,.11)');
  ell(sx, sy + 1.3, 11.6 - crouch * 0.14, 4.0 - crouch * 0.07, 'rgba(0,0,0,.16)');
  ell(sx, sy + 1.0, 6.6, 2.4, 'rgba(0,0,0,.2)');

  ctx.save();
  ctx.translate(sx, sy);
  if (dir === 0 && p.face < 0) ctx.scale(-1, 1);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';

  // ================= 腿 =================
  const legs = [];
  if (dir === 0) {
    if (stKind === 'kick') {
      legs.push({ R: IK(0, hipY, -2.8, ANK_Y, L_TH, L_SH, -1), dx: -1, far: true, rot: 0 });
      const kax = 2.2 + (12.8 - 2.2) * kickCh + (32.0 - 12.8) * kickExt;
      const kay = ANK_Y - 26.5 * kickCh + 7.8 * kickExt;
      legs.push({ R: IK(0, hipY, kax, kay, L_TH, L_SH, -1), dx: 1, far: false, rot: -0.12 - 0.5 * kickExt });
    } else {
      const A = 12.2 * amp, LH = 6.8 * amp;
      const mk = (phi, dx, far) => {
        let fx = Math.sin(phi) * A + (running ? 1.8 * amp1 : 0);
        if (!moving) fx = dx > 0 ? 2.2 : -2.8;
        const lift = moving ? LH * Math.pow(Math.max(0, Math.cos(phi)), 1.12) : 0;
        const R = IK(0, hipY, fx, ANK_Y - lift, L_TH, L_SH, -1);
        legs.push({ R, dx, far, rot: moving ? (running ? -0.52 : -0.36) * Math.sin(phi + (running ? 0.5 : 0.55)) * Math.min(1, amp) : 0 });
      };
      mk(ph + Math.PI, -1, true);
      mk(ph, 1, false);
    }
  } else {
    const LH2 = 6.0 * amp;
    for (const dx of [-1, 1]) {
      if (stKind === 'kick' && dx === 1) {
        const hx = hipX + dx * HIP_X;
        const ax = hipX + dx * (ANK_X + 1.3 * kickCh + 2.6 * kickExt);
        const ay = ANK_Y - 16.5 * kickCh - 3.0 * kickExt;
        const kx = (hx + ax) / 2 + dx * (2.8 + 2.6 * kickExt);
        const ky = (hipY + ay) / 2 - 3.8 * kickCh - 2.4 * kickExt;
        legs.push({ R: { kx, ky, ax, ay }, dx, far: false, rot: dx * (0.18 + 0.25 * kickExt) });
      } else if (stKind === 'kick') {
        const hx = hipX + dx * HIP_X, ax = hipX + dx * ANK_X, ay = ANK_Y;
        legs.push({ R: { kx: (hx + ax) / 2 + dx * 0.5, ky: (hipY + ay) / 2, ax, ay }, dx, far: false, rot: 0 });
      } else {
        const phi = dx > 0 ? ph : ph + Math.PI;
        const lift = moving ? LH2 * Math.pow(Math.max(0, Math.sin(phi)), 1.05) : 0;
        const hx = hipX + dx * HIP_X, ax = hipX + dx * ANK_X + (moving ? Math.sin(phi) * 0.5 : 0), ay = ANK_Y - lift;
        const kx = (hx + ax) / 2 + dx * (running ? 1.5 : 0.5), ky = (hipY + ay) / 2 - lift * 0.24;
        legs.push({ R: { kx, ky, ax, ay }, dx, far: false, rot: 0 });
      }
    }
  }

  // ---------- 厚底军靴（侧面：鞋帮 / 鞋头接缝 / 交叉鞋带 / 厚鞋底 + 防滑齿；正背面：圆头 + 厚底沿） ----------
  const drawFoot = (ax, ay, L, far) => {
    const c = FEM ? (far ? '#101016' : FBOOT) : (far ? '#573b25' : BOOT);
    const cd = FEM ? FBOOT_D : (far ? '#2c1a10' : BOOT_D);
    const ch = FEM ? (far ? '#2f3245' : FBOOT_H) : (far ? '#7b5b3d' : BOOT_H);
    const lc = FEM ? (far ? '#4a4e62' : FLACE) : (far ? '#9d8564' : LACE);
    ctx.save(); ctx.translate(ax, ay + 1.3); ctx.rotate(L.rot); ctx.scale(FS, FS);
    if (dir === 0) {
      ctx.beginPath();
      ctx.moveTo(-4.8, -3.4);
      ctx.quadraticCurveTo(-5.2, -5.8, -2.0, -5.5);
      ctx.quadraticCurveTo(2.8, -5.2, 6.8, -2.6);
      ctx.quadraticCurveTo(10.0, -0.8, 11.2, 0.6);
      ctx.quadraticCurveTo(11.6, 1.9, 10.4, 2.5);
      ctx.lineTo(-4.9, 2.5);
      ctx.quadraticCurveTo(-5.4, -0.4, -4.8, -3.4);
      ctx.closePath(); ink(c, 1.0);
      ctx.save(); ctx.clip();
      ctx.fillStyle = 'rgba(0,0,0,.24)';
      ctx.beginPath(); ctx.moveTo(-6, 3); ctx.lineTo(12, 3); ctx.lineTo(12, 0.4); ctx.quadraticCurveTo(2, -1.4, -6, -0.8); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = far ? 'rgba(160,132,104,.3)' : ch; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(3.2, -3.0); ctx.quadraticCurveTo(7.6, -2.2, 9.6, 0.3); ctx.stroke();
      ctx.strokeStyle = 'rgba(0,0,0,.28)'; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.moveTo(4.8, -1.2); ctx.quadraticCurveTo(6.0, 1.0, 8.4, 1.6); ctx.stroke();
      ctx.restore();
      if (!far) {
        ctx.strokeStyle = lc; ctx.lineWidth = 0.95;
        for (let k = 0; k < 4; k++) {
          const lx = -0.2 + k * 1.45, ly = -4.2 + k * 1.05;
          ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + 2.5, ly + 0.55); ctx.moveTo(lx + 2.5, ly); ctx.lineTo(lx, ly + 0.55); ctx.stroke();
        }
        ctx.beginPath(); ctx.moveTo(-0.4, -4.4); ctx.lineTo(-1.8, -6.0); ctx.moveTo(0.2, -4.5); ctx.lineTo(-0.8, -6.4); ctx.stroke();
      }
      // 厚鞋底 + 鞋跟 + 防滑齿
      ctx.beginPath();
      ctx.moveTo(-5.2, 2.0); ctx.lineTo(10.6, 2.0);
      ctx.quadraticCurveTo(11.6, 2.6, 11.2, 3.5);
      ctx.lineTo(10.2, 4.4); ctx.lineTo(2.8, 4.4); ctx.lineTo(2.0, 3.6); ctx.lineTo(-5.2, 3.6);
      ctx.closePath(); ink(cd, 0.9);
      ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.lineWidth = 0.75;
      ctx.beginPath(); ctx.moveTo(-4.4, 2.5); ctx.lineTo(10.4, 2.5); ctx.stroke();
      ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 0.8;
      for (const tx of [-3, 0, 3, 6, 9]) { ctx.beginPath(); ctx.moveTo(tx, 3.4); ctx.lineTo(tx, 4.3); ctx.stroke(); }
    } else {
      ctx.beginPath(); ctx.ellipse(L.dx * 0.55, 0.4, 4.5, 3.0, 0, 0, 6.2832); ink(c, 0.98);
      if (!far) {
        ctx.beginPath(); ctx.ellipse(L.dx * 0.55 - 0.9, -0.4, 2.2, 1.2, 0, Math.PI * 0.98, Math.PI * 1.82); ctx.strokeStyle = ch; ctx.lineWidth = 1.0; ctx.stroke();
        ctx.strokeStyle = lc; ctx.lineWidth = 0.85;
        ctx.beginPath(); ctx.moveTo(L.dx * 0.55 - 1.4, -1.2); ctx.lineTo(L.dx * 0.55, -0.2); ctx.moveTo(L.dx * 0.55 + 1.4, -1.2); ctx.lineTo(L.dx * 0.55, -0.2); ctx.stroke();
      }
      ctx.beginPath(); ctx.ellipse(L.dx * 0.55, 2.6, 4.7, 1.7, 0, 0, 6.2832); ink(cd, 0.85);
      ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.ellipse(L.dx * 0.55, 2.2, 3.8, 1.0, 0, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    }
    ctx.restore();
  };

  // ---------- 工装裤 + 靴筒 + 靴 ----------
  const drawLeg = (L) => {
    const { kx, ky, ax, ay } = L.R;
    const hx = dir === 0 ? 0 : hipX + L.dx * HIP_X, hy = hipY + 1.0;
    const far = dir === 0 && L.far;
    const base = FEM ? (far ? FPANT_FAR : FPANT) : (far ? PANT_FAR : PANT);
    const sh = FEM ? (far ? FPANT_FAR_S : FPANT_S) : (far ? PANT_FAR_S : PANT_S);
    const hi = FEM ? (far ? FPANT_FAR_H : FPANT_H) : (far ? PANT_FAR_H : PANT_H);
    const bootC = FEM ? (far ? '#101016' : FBOOT) : (far ? '#573b25' : BOOT);
    const bootS = FEM ? FBOOT_S : (far ? '#2c1a10' : BOOT_S);
    const bootH = FEM ? (far ? '#2f3245' : FBOOT_H) : (far ? '#7b5b3d' : BOOT_H);
    const laceC = FEM ? (far ? '#4a4e62' : FLACE) : (far ? '#9d8564' : LACE);
    const cx = kx + (ax - kx) * 0.72, cy = ky + (ay - ky) * 0.72;
    // 宽松直筒工装裤（膝下收进靴筒）
    const lw0 = FEM ? [9.6, 8.2, 7.8] : [10.3, 8.8, 8.4];
    limb([[hx, hy], [kx, ky], [cx, cy]], lw0, base, sh, 1.1);
    if (!far) {
      // 大腿外侧工装口袋（带袋盖 + 缝线）
      if (dir === 0) {
        const [nx2, ny2] = perp(hx, hy, kx, ky);
        const px = hx + (kx - hx) * 0.40 - nx2 * 3.6, py = hy + (ky - hy) * 0.40 - ny2 * 3.6;
        ctx.save(); ctx.translate(px, py); ctx.rotate(Math.atan2(ky - hy, kx - hx) - 0.04);
        ctx.fillStyle = hi; ctx.strokeStyle = OUTC; ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.roundRect(-2.6, -3.4, 5.2, 6.8, 0.9); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-2.6, -1.7); ctx.lineTo(2.6, -1.7); ctx.stroke();
        ctx.strokeStyle = sh; ctx.lineWidth = 0.9; ctx.setLineDash([1.0, 1.0]);
        ctx.beginPath(); ctx.moveTo(-1.9, -1.0); ctx.lineTo(-1.9, 2.9); ctx.stroke(); ctx.setLineDash([]);
        ctx.restore();
      } else {
        const px = L.dx * (HIP_X + 3.6), py = hy + (ky - hy) * 0.40;
        ctx.fillStyle = hi; ctx.strokeStyle = OUTC; ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.roundRect(px - 2.6, py - 3.4, 5.2, 6.8, 0.9); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(px - 2.6, py - 1.7); ctx.lineTo(px + 2.6, py - 1.7); ctx.stroke();
        ctx.strokeStyle = sh; ctx.lineWidth = 0.9; ctx.setLineDash([1.0, 1.0]);
        ctx.beginPath(); ctx.moveTo(px - 1.9, py - 1.0); ctx.lineTo(px - 1.9, py + 2.9); ctx.stroke(); ctx.setLineDash([]);
      }
      if (!FEM) {
        // 男裤泥渍 / 磨旧 / 洗水
        dab(hx + (kx - hx) * 0.30 + 0.8, hy + (ky - hy) * 0.30, 3.0, 1.5, 'rgba(160,130,84,.38)', 0.3);
        dab(hx + (kx - hx) * 0.64 - 0.6, hy + (ky - hy) * 0.64, 2.4, 1.2, 'rgba(38,32,20,.34)', -0.3);
        dab(kx + 0.6, ky + 3.2, 2.3, 1.2, 'rgba(172,148,102,.32)', 0.2);
        dab(cx + 1.4, cy - 2.0, 2.0, 1.0, 'rgba(60,48,30,.32)', 0.5);
        dab(hx + (kx - hx) * 0.52 + 1.6, hy + (ky - hy) * 0.52, 1.8, 1.0, 'rgba(36,30,18,.26)', -0.5);
      } else {
        // 女裤：洗水高光 + 膝部拼接缝
        fold(hx + (kx - hx) * 0.22, hy + (ky - hy) * 0.22, hx + (kx - hx) * 0.42 + 1.2, hy + (ky - hy) * 0.42, hx + (kx - hx) * 0.62, hy + (ky - hy) * 0.62, 'rgba(124,130,165,.32)', 1.0, 0.7);
        seg(kx - 2.9, ky - 0.6, kx + 2.9, ky - 1.0, 'rgba(8,8,12,.6)', 1.05);
        seg(kx - 2.2, ky - 0.2, kx + 2.2, ky - 0.6, 'rgba(70,74,96,.55)', 0.7);
      }
      // 膝褶 / 裤脚堆叠
      fold(kx - 2.0, ky + 0.9, kx, ky + 1.9, kx + 1.8, ky + 0.5, sh, 1.1, 0.9);
      fold(kx - 1.8, ky + 2.7, kx, ky + 3.5, kx + 1.8, ky + 2.3, hi, 0.95, 0.55);
      fold(cx - 2.2, cy - 1.2, cx, cy - 0.2, cx + 2.2, cy - 1.4, hi, 1.0, 0.65);
      fold(cx - 2.0, cy + 0.6, cx, cy + 1.5, cx + 2.0, cy + 0.4, sh, 1.0, 0.75);
    }
    // 裤脚收口 + 靴筒
    const [nx, ny] = perp(kx, ky, cx, cy);
    seg(cx - nx * 3.7, cy - ny * 3.7, cx + nx * 3.7, cy + ny * 3.7, far ? sh : hi, 2.0);
    const shaftW0 = FEM ? 6.5 : 7.2, shaftW1 = FEM ? 6.0 : 6.7;
    const scx = cx + (ax - cx) * 0.06, scy = cy + (ay - cy) * 0.06;
    limb([[scx, scy], [ax, ay + 0.8]], [shaftW0, shaftW1], bootC, bootS, 1.08);
    if (!far) {
      seg(scx + (ax - scx) * 0.16 + 2.2, scy + (ay - scy) * 0.16, ax + 1.9, ay - 0.8, bootH, 1.15);
      for (let k = 0; k < 3; k++) {
        const t = 0.26 + k * 0.22;
        seg(scx + (ax - scx) * t - 1.8, scy + (ay - scy) * t, scx + (ax - scx) * t + 1.8, scy + (ay - scy) * t - 0.4, laceC, 0.9);
      }
      fold(scx - 2.0, scy + 0.2, scx, scy + 1.5, scx + 2.0, scy + 0.3, bootH, 1.0, 0.55);
    }
    drawFoot(ax, ay, L, far);
  };
  legs.forEach(drawLeg);

  // ================= 手臂目标点 / 手 / 手臂绘制 =================
  const restArmX = (dx, side) => {
    if (side) return FEM ? dx * 1.2 : 2.2;
    if (FEM) return dx * (TW - 0.3);
    return dx * (HW + 0.4);   // 男生站着时双手插兜
  };
  const armTarget = (dx, mode, side) => {
    const restY = side ? (FEM ? 6.0 : 1.8) : (FEM ? 5.7 : 3.4);
    if (mode === 'punch') {
      const windP = side ? [-3.2, -13.8] : [dx * (TW - 3.2), -9.6];
      const restP = [restArmX(dx, side), restY];
      const extP = side ? [28.4, -24.2] : (dir === 1 ? [dx * (TW - 3.4), -17.0] : [dx * (TW - 2.2), -37.5]);
      let tx, ty;
      if (stU < 0.24) {
        const k = easeOut3(stU / 0.24);
        tx = restP[0] + (windP[0] - restP[0]) * k; ty = restP[1] + (windP[1] - restP[1]) * k;
      } else if (stU < 0.68) {
        const k = easeOut3((stU - 0.24) / 0.28);
        tx = windP[0] + (extP[0] - windP[0]) * k; ty = windP[1] + (extP[1] - windP[1]) * k;
      } else {
        const k = easeInOut2((stU - 0.68) / 0.32);
        tx = extP[0] + (restP[0] - extP[0]) * k; ty = extP[1] + (restP[1] - extP[1]) * k;
      }
      return [tx, ty];
    }
    if (mode === 'guard') {
      if (side) return [dx > 0 ? 6.6 : 0.6, dx > 0 ? -15.4 : -11.6];
      return [dx * (TW - 2.9), -12.4];
    }
    if (mode === 'swing' && !side) {
      // 正 / 背面走路摆臂：用接近直臂的长度变化模拟前后摆动，避免肘部向外撑成三角
      const ar = dx > 0 ? -sw : sw;
      const shxF = dx * (TW - (FEM ? 1.1 : 1.5)), shyF = SH_Y + 4.7;
      return [shxF + dx * (FEM ? 1.5 : 1.7) + dx * ar * 1.15, shyF + (FEM ? 28.1 : 27.8)];
    }
    const ar = dx > 0 ? -sw : sw;
    if (side) {
      if (dx > 0) {
        if (running) return [2.0 + ar * 13.8, 3.0 - Math.abs(ar) * 6.6 - 2.0];
        return [1.9 + ar * 8.8, 3.1 - Math.abs(ar) * 2.8];
      }
      if (running) return [-2.2 + ar * 12.4, 2.4 - Math.abs(ar) * 5.8 - 1.6];
      return [-2.2 + ar * 8.0, 2.6 - Math.abs(ar) * 2.4];
    }
    if (side) {
      if (mode === 'up') return [dx * 1.2 + 2.8 + sinT * 1.0, -50.2 + sinT * 2.6];
      if (mode === 'shake') return [9.4 + sinT * 0.6, -20.6 + sinT * 3.0];
      if (mode === 'mouth') return [5.8, HCY + 7.8 + Math.sin(time * 24) * 1.0];
      if (mode === 'reach') return [14.8, 6.2 - sinT * 2.2];
      if (mode === 'fwd') return [14.8, -12.0 + sinT * 1.8];
      return [restArmX(dx, true), restY];
    }
    if (mode === 'up') return [dx * (SHX + 0.4), -50.4 + sinT * 2.8];
    if (mode === 'shake') return [dx * 5.8, -20.6 + dx * sinT * 3.0];
    if (mode === 'mouth') return [dx * 1.2, HCY + 8.2 + Math.sin(time * 24) * 1.0];
    if (mode === 'reach') return [dx * 8.0, 6.4 - sinT * 2.0];
    if (mode === 'fwd') return [dx * 7.6, -11.0 + sinT * 1.8];
    return [restArmX(dx, false), restY];
  };
  // 手型：掌 + 指缝 + 拇指
  const handShape = (x, y, rx, ry, cS, rot, far) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, 6.2832); ctx.fillStyle = cS; ctx.fill();
    ctx.strokeStyle = OUTC; ctx.lineWidth = 0.95; ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0.08, Math.PI - 0.08); ctx.stroke();
    if (!far) {
      ctx.strokeStyle = 'rgba(74,46,32,.5)'; ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(-rx * 0.28, ry * 0.5); ctx.lineTo(-rx * 0.26, ry * 1.04);
      ctx.moveTo(rx * 0.26, ry * 0.46); ctx.lineTo(rx * 0.28, ry * 1.02);
      ctx.moveTo(rx * 0.66, ry * 0.3); ctx.lineTo(rx * 0.72, ry * 0.86);
      ctx.stroke();
      ctx.fillStyle = cS; ctx.strokeStyle = OUTC; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.ellipse(-rx * 0.84, ry * 0.12, rx * 0.4, ry * 0.42, -0.3, 0, 6.2832); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  };

  const armDraw = (dx, mode, front) => {
    const side = dir === 0;
    const hand = armTarget(dx, mode, side);
    const shx = side ? (dx > 0 ? (FEM ? -0.4 : SHX_N) : SHX_F) : dx * (TW - (FEM ? 1.1 : 1.5)), shy = SH_Y + (side ? 4.0 : 4.7);
    const R = IK(shx, shy, hand[0], hand[1], L_UA, L_FA, side ? 1 : -dx);
    const cS = front ? SKIN : SKIN_FAR;
    const fl = Math.hypot(R.ax - R.kx, R.ay - R.ky) || 1, ux = (R.ax - R.kx) / fl, uy = (R.ay - R.ky) / fl;
    const wx = R.kx + (R.ax - R.kx) * 0.80, wy = R.ky + (R.ay - R.ky) * 0.80;
    const fa = Math.atan2(uy, ux) - 1.5708;
    const handScale = (mode === 'punch') ? (dir === 1 ? 1 + 0.7 * handExt : dir === -1 ? 1 + 0.28 * handExt : 1.0) : 1;
    const [pnx, pny] = perp(R.kx, R.ky, R.ax, R.ay);
    if (FEM) {
      // 女主：裸臂（细长、肩头圆润）
      limb([[shx, shy], [R.kx, R.ky], [wx, wy]], [4.5, 3.9, 3.1], cS, front ? SKIN_S : SKIN_D, 1.0, true);
      // 三角肌受光
      if (front) { ell(R.kx + (shx - R.kx) * 0.22 - 1.0, R.ky + (shy - R.ky) * 0.22, 1.25, 2.0, 'rgba(255,225,205,.28)', Math.atan2(R.ky - shy, R.kx - shx)); }
      // 手腕黑色皮护腕（前臂 62% ~ 92%）
      const t0 = 0.60, t1 = 0.92;
      const b0 = [R.kx + (R.ax - R.kx) * t0, R.ky + (R.ay - R.ky) * t0], b1 = [R.kx + (R.ax - R.kx) * t1, R.ky + (R.ay - R.ky) * t1];
      limb([b0, b1], [4.9, 4.6], front ? JKT_M : JKT, JKT_S, 0.85);
      // 护腕搭扣 / 铆钉 / 高光
      const mx = R.kx + (R.ax - R.kx) * 0.74, my = R.ky + (R.ay - R.ky) * 0.74;
      seg(mx - pnx * 2.0, my - pny * 2.0, mx + pnx * 2.0, my + pny * 2.0, front ? '#6a6f8a' : '#34364a', 0.85);
      circ(mx + ux * 0.8, my + uy * 0.8, 0.55, front ? BUCKLE : '#565a70');
      seg(b0[0] - ux * 2.2 + pnx * 1.3, b0[1] - uy * 2.2 + pny * 1.3, b0[0] + ux * 0.4 + pnx * 1.3, b0[1] + uy * 0.4 + pny * 1.3, 'rgba(122,128,160,.55)', 0.7);
      // 手（肤色）+ 半指手套掌缘
      handShape(R.ax + ux * 0.9, R.ay + uy * 0.9, 1.72 * handScale, 2.7 * handScale, cS, fa, !front);
      ctx.save(); ctx.translate(R.ax - ux * 0.2, R.ay - uy * 0.2); ctx.rotate(fa);
      ctx.fillStyle = front ? '#1b1b23' : '#0c0c11';
      ctx.beginPath(); ctx.ellipse(0, -0.5, 1.95 * handScale, 1.35 * handScale, 0, Math.PI, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(124,130,160,.5)'; ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.ellipse(0, -0.5, 1.65 * handScale, 1.05 * handScale, 0, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
      ctx.restore();
    } else {
      // 男主：裸前臂 + 卷袖
      limb([[shx, shy], [R.kx, R.ky], [wx, wy]], [5.6, 5.0, 4.1], cS, front ? SKIN_S : SKIN_D, 1.0, true);
      // 黑色腕带（前臂 84%~97%）
      const w0 = [R.kx + (R.ax - R.kx) * 0.89, R.ky + (R.ay - R.ky) * 0.89], w1 = [R.kx + (R.ax - R.kx) * 0.985, R.ky + (R.ay - R.ky) * 0.985];
      limb([w0, w1], [4.2, 4.0], front ? '#231f1f' : '#131112', '#0a0808', 0.8);
      // 手
      handShape(R.ax + ux * 1.0, R.ay + uy * 1.0, 2.05 * handScale, 3.1 * handScale, cS, fa, !front);
      // 旧衬衫袖子（卷到肘上）
      const cSh = front ? SHIRT : SHIRT_S, cShS = front ? SHIRT_S : 'rgba(34,28,44,.5)';
      const mx = shx + (R.kx - shx) * 0.84, my = shy + (R.ky - shy) * 0.84;
      limb([[shx, shy], [mx, my]], [5.8, 5.2], cSh, cShS, 1.08, true);
      const cx2 = shx + (R.kx - shx) * 0.84, cy2 = shy + (R.ky - shy) * 0.84;
      ctx.save(); ctx.translate(cx2, cy2); ctx.rotate(Math.atan2(R.ky - shy, R.kx - shx));
      ctx.beginPath(); ctx.roundRect(-1.5, -3.1, 3.0, 6.2, 1.0); ink(front ? SHIRT_H : SHIRT_M, 1.0);
      ctx.strokeStyle = front ? SHIRT_S : SHIRT_D; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(-0.2, -2.4); ctx.lineTo(-0.9, 0); ctx.lineTo(-0.2, 2.4); ctx.stroke();
      ctx.restore();
      // 袖褶 / 肩部污渍
      fold(shx + (R.kx - shx) * 0.22, shy + (R.ky - shy) * 0.22 + 1.4, shx + (R.kx - shx) * 0.42, shy + (R.ky - shy) * 0.42, shx + (R.kx - shx) * 0.62, shy + (R.ky - shy) * 0.62, front ? SHIRT_D : '#2c2437', 0.9, 0.62);
      fold(shx - pnx * 2.4 + (R.kx - shx) * 0.14, shy - pny * 2.4 + (R.ky - shy) * 0.14, shx - pnx * 1.2 + (R.kx - shx) * 0.32, shy - pny * 1.2 + (R.ky - shy) * 0.32, shx + (R.kx - shx) * 0.46 - pnx * 2.6, shy + (R.ky - shy) * 0.46 - pny * 2.6, front ? SHIRT_H : SHIRT_M, 0.95, 0.55);
      if (front) {
        dab(shx + (R.kx - shx) * 0.30 + 1.4, shy + (R.ky - shy) * 0.30, 1.9, 1.0, 'rgba(96,72,46,.34)', 0.4);
        dab(cx2 + pnx * 1.8, cy2 + pny * 1.8, 1.5, 0.8, 'rgba(96,72,46,.36)', 0.4);
      }
    }
    return [R.ax, R.ay];
  };

  // ================= 躯干组 =================
  const rot = lean * (dir === 0 ? 1 : 0.55);
  ctx.save();
  ctx.translate(hipX, hipY);
  ctx.rotate(rot);
  if (dir === 0) armDraw(-1, modeB, false);   // 侧面远侧手臂先画在躯干后

  // ---------------- 骨盆 / 裤腰（男女共用底型） ----------------
  const hipPath = () => {
    ctx.beginPath();
    ctx.moveTo(-(HW + 0.4), -1.6);
    ctx.quadraticCurveTo(-(HPW + 1.0), 0.8, -(HPW + 0.9), 6.4);
    ctx.quadraticCurveTo(-(HIP_X + 2.4), 10.8, -1.2, 10.0);
    ctx.quadraticCurveTo(0, 9.4, 1.2, 10.0);
    ctx.quadraticCurveTo(HIP_X + 2.4, 10.8, HPW + 0.9, 6.4);
    ctx.quadraticCurveTo(HPW + 1.0, 0.8, HW + 0.4, -1.6);
    ctx.closePath();
  };

  // ============================================================
  // 男主躯干（正 / 背 / 侧）
  // ============================================================
  if (!FEM) {
    if (dir !== 0) {
      // ---- 骨盆（裤腰被衬衫下摆盖住大半）----
      if (dir === 1) {
        hipPath(); ink(PANT, 1.05);
        ctx.save(); hipPath(); ctx.clip();
        ctx.fillStyle = 'rgba(30,24,14,.34)'; ctx.fillRect(-HPW - 2, 2, HPW * 2 + 4, 10);
        ctx.restore();
        fold(-4.6, 2.0, -5.0, 5.4, -3.8, 8.6, PANT_S, 1.0, 0.8);
        fold(4.4, 2.2, 4.6, 5.8, 3.4, 8.8, PANT_S, 1.0, 0.8);
        seg(0, 1.6, 0, 7.4, PANT_D, 1.0);
      } else {
        hipPath(); ink(PANT, 1.05);
        ctx.save(); hipPath(); ctx.clip();
        ctx.fillStyle = 'rgba(30,24,14,.26)'; ctx.fillRect(-HPW - 2, 2, HPW * 2 + 4, 10);
        ctx.restore();
      }

      // ---- 衬衫整体轮廓（下摆散开、破边） ----
      const shirtPath = () => {
        ctx.beginPath();
        ctx.moveTo(-3.9, SH_Y - 1.2);
        ctx.quadraticCurveTo(-7.8, SH_Y + 0.4, -TW, SH_Y + 2.6);
        ctx.quadraticCurveTo(-TW - 0.3, SH_Y + 6.2, -(TW - 1.7), SH_Y + 9.8);
        ctx.quadraticCurveTo(-(HW + 1.7), -8.0, -(HW + 2.4), 4.4);
        ctx.lineTo(-(HW + 2.4) + 1.2, 5.9); ctx.lineTo(-(HW + 2.4) + 3.4, 5.0); ctx.lineTo(-2.4, 6.1);
        ctx.lineTo(-0.6, 5.2); ctx.lineTo(1.4, 6.2); ctx.lineTo(3.6, 5.2); ctx.lineTo((HW + 2.4) - 1.2, 6.0); ctx.lineTo(HW + 2.4, 4.4);
        ctx.quadraticCurveTo(HW + 1.7, -8.0, TW - 1.7, SH_Y + 9.8);
        ctx.quadraticCurveTo(TW + 0.3, SH_Y + 6.2, TW, SH_Y + 2.6);
        ctx.quadraticCurveTo(7.8, SH_Y + 0.4, 3.9, SH_Y - 1.2);
        ctx.quadraticCurveTo(0, SH_Y + 0.4, -3.9, SH_Y - 1.2);
        ctx.closePath();
      };
      shirtPath(); ink(SHIRT, 1.1);
      // 底色明暗 + 大块洗水
      ctx.save(); shirtPath(); ctx.clip();
      let gr = ctx.createLinearGradient(-TW, 0, TW, 0);
      gr.addColorStop(0, 'rgba(36,28,50,.46)'); gr.addColorStop(0.24, 'rgba(36,28,50,0)');
      gr.addColorStop(0.72, 'rgba(255,248,255,.06)'); gr.addColorStop(1, 'rgba(36,28,50,.34)');
      ctx.fillStyle = gr; ctx.fillRect(-TW - 2, SH_Y - 4, TW * 2 + 4, 40);
      // 竖向垂坠褶皱
      fold(-(TW - 2.2), SH_Y + 6.0, -(TW - 2.8), -8.0, -(HW + 0.8), 4.2, SHIRT_D, 1.0, 0.55);
      fold(TW - 2.2, SH_Y + 6.0, TW - 3.0, -8.0, HW + 0.6, 4.2, SHIRT_S, 1.0, 0.6);
      fold(-7.0, -2.0, -7.8, 1.6, -8.4, 4.8, SHIRT_D, 1.0, 0.5);
      fold(7.2, -3.0, 8.2, 1.0, 9.2, 4.4, SHIRT_S, 1.0, 0.55);
      // 污渍（肩头 / 下摆）
      dab(-TW + 2.6, SH_Y + 4.2, 3.0, 1.5, 'rgba(96,72,46,.36)', 0.25);
      dab(-TW + 4.4, SH_Y + 6.8, 1.8, 1.0, 'rgba(96,72,46,.30)', -0.3);
      dab(-HW - 0.4, 3.2, 2.4, 1.2, 'rgba(80,58,38,.34)', 0.4);
      dab(HW + 1.0, 1.6, 1.9, 1.0, 'rgba(96,72,46,.28)', -0.3);
      if (dir === 1) {
        // 敞开的前襟：米白背心面板
        const tkPath = () => {
          ctx.beginPath();
          ctx.moveTo(-4.1, SH_Y - 0.4);
          ctx.quadraticCurveTo(-5.2, -17, -4.9, -8);
          ctx.quadraticCurveTo(-4.8, -1, -5.4, 4.7);
          ctx.lineTo(-3.6, 5.5); ctx.lineTo(-1.6, 4.9); ctx.lineTo(0, 5.7); ctx.lineTo(1.8, 4.9); ctx.lineTo(3.7, 5.5); ctx.lineTo(5.4, 4.7);
          ctx.quadraticCurveTo(4.8, -1, 4.9, -8);
          ctx.quadraticCurveTo(5.2, -17, 4.1, SH_Y - 0.4);
          ctx.quadraticCurveTo(0, SH_Y + 1.0, -4.1, SH_Y - 0.4);
          ctx.closePath();
        };
        tkPath(); ink(TANK, 0.95);
        ctx.save(); tkPath(); ctx.clip();
        // 背心明暗 / 汗渍
        gr = ctx.createLinearGradient(-5.4, 0, 5.4, 0);
        gr.addColorStop(0, 'rgba(92,76,54,.36)'); gr.addColorStop(0.25, 'rgba(92,76,54,0)'); gr.addColorStop(0.72, 'rgba(255,250,232,.16)'); gr.addColorStop(1, 'rgba(92,76,54,.34)');
        ctx.fillStyle = gr; ctx.fillRect(-6, SH_Y - 2, 12, 36);
        dab(0.8, -12.6, 2.2, 1.5, 'rgba(128,108,78,.26)', 0.3);
        dab(1.6, -4.8, 2.6, 1.3, 'rgba(96,84,62,.26)', -0.2);
        dab(-2.8, 1.6, 2.0, 1.0, 'rgba(96,84,62,.22)', 0.4);
        fold(-1.6, -20.5, -2.4, -12.0, -1.4, -7.2, TANK_S, 1.0, 0.75);
        fold(1.8, -9.0, 2.6, -1.0, 1.9, 5.0, TANK_S, 1.0, 0.65);
        fold(-3.4, 3.4, -2.2, 4.6, -1.2, 4.2, TANK_S, 0.95, 0.7);
        ctx.restore();
        // 锁骨 / 胸口露肤（背心圆领以上）
        ctx.beginPath();
        ctx.moveTo(-3.7, SH_Y - 1.0);
        ctx.lineTo(-4.2, SH_Y - 0.2);
        ctx.quadraticCurveTo(-3.8, SH_Y + 4.4, -2.3, SH_Y + 6.1);
        ctx.quadraticCurveTo(0, SH_Y + 8.6, 2.3, SH_Y + 6.1);
        ctx.quadraticCurveTo(3.8, SH_Y + 4.4, 4.2, SH_Y - 0.2);
        ctx.lineTo(3.7, SH_Y - 1.0);
        ctx.closePath(); ink(SKIN, 0.85);
        ctx.save(); ctx.clip();
        ctx.fillStyle = 'rgba(150,98,62,.26)'; ctx.fillRect(1.2, SH_Y, 4, 10);
        ctx.restore();
        // 锁骨阴影
        fold(-3.0, SH_Y + 2.4, -2.0, SH_Y + 3.2, -0.9, SH_Y + 3.0, 'rgba(130,82,52,.55)', 0.9, 0.8);
        fold(3.0, SH_Y + 2.4, 2.0, SH_Y + 3.2, 0.9, SH_Y + 3.0, 'rgba(130,82,52,.55)', 0.9, 0.8);
        // 狗牌项链
        seg(-2.5, SH_Y + 1.2, -0.5, SH_Y + 5.9, 'rgba(96,88,78,.85)', 0.6);
        seg(2.5, SH_Y + 1.2, 0.5, SH_Y + 5.9, 'rgba(96,88,78,.85)', 0.6);
        ctx.save(); ctx.translate(0, SH_Y + 6.9); ctx.rotate(0.08);
        ctx.beginPath(); ctx.roundRect(-0.95, -1.5, 1.9, 3.0, 0.5); ctx.fillStyle = '#d4cbb9'; ctx.fill();
        ctx.strokeStyle = OUTC; ctx.lineWidth = 0.55; ctx.stroke();
        ctx.restore();

        // 衬衫左右前襟（压在背心边缘上）
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(s * 3.8, SH_Y - 1.2);
          ctx.quadraticCurveTo(s * 5.2, SH_Y + 4.8, s * 5.2, -13.0);
          ctx.quadraticCurveTo(s * 5.2, -4.5, s * 6.0, 5.4);
          ctx.lineTo(s * 8.2, 4.8);
          ctx.quadraticCurveTo(s * 7.3, -4.5, s * 7.4, -13.0);
          ctx.quadraticCurveTo(s * 7.8, -20.4, s * 5.8, SH_Y - 0.6);
          ctx.closePath(); ink(s > 0 ? SHIRT : SHIRT_M, 0.95);
          ctx.save(); ctx.clip();
          ctx.fillStyle = s > 0 ? 'rgba(255,248,255,.10)' : 'rgba(30,24,44,.20)';
          ctx.fillRect(s > 0 ? 4.6 : -8.4, SH_Y, 4.0, 36);
          ctx.restore();
          fold(s * 6.4, SH_Y + 8.0, s * 6.0, -6.0, s * 6.8, 4.4, s > 0 ? SHIRT_S : SHIRT_D, 0.9, 0.55);
        }
        // 纽扣（右前襟）与扣眼（左前襟）
        for (const by of [SH_Y + 8.2, -14.2, -8.4, -2.6, 3.2]) {
          circ(6.55, by, 0.62, '#3a3344', 0.55, '#251e29');
          circ(6.4, by - 0.2, 0.22, 'rgba(190,178,200,.5)');
          seg(-6.55, by, -5.55, by, SHIRT_D, 1.0);
        }
        // 胸袋 ×2（带袋盖与扣子）
        for (const s of [-1, 1]) {
          const px = s * 8.55, py = SH_Y + 8.6;
          ctx.fillStyle = SHIRT_S;
          ctx.strokeStyle = OUTC; ctx.lineWidth = 0.85;
          ctx.beginPath(); ctx.roundRect(px - 2.2, py, 4.4, 5.6, 0.7); ctx.fill(); ctx.stroke();
          ctx.strokeStyle = 'rgba(255,248,255,.16)'; ctx.lineWidth = 0.7;
          ctx.beginPath(); ctx.moveTo(px - 1.8, py + 2.6); ctx.lineTo(px - 1.8, py + 5.0); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(px - 2.35, py); ctx.lineTo(px + 2.35, py); ctx.lineTo(px + 2.1, py + 2.0); ctx.lineTo(px, py + 2.9); ctx.lineTo(px - 2.1, py + 2.0); ctx.closePath();
          ctx.fillStyle = SHIRT_H; ctx.fill(); ctx.strokeStyle = OUTC; ctx.lineWidth = 0.8; ctx.stroke();
          circ(px, py + 1.85, 0.5, '#3b3447');
          dab(px + s * 0.6, py + 3.6, 1.3, 0.8, 'rgba(96,72,46,.32)', 0.3);
        }
        // 衬衫翻领
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(s * 3.8, SH_Y - 1.3);
          ctx.lineTo(s * 1.5, SH_Y + 1.4);
          ctx.lineTo(s * 2.3, SH_Y + 6.8);
          ctx.lineTo(s * 6.4, SH_Y + 3.4);
          ctx.lineTo(s * 5.0, SH_Y - 0.2);
          ctx.closePath(); ink(SHIRT_H, 0.95);
          fold(s * 4.5, SH_Y + 0.4, s * 4.0, SH_Y + 2.6, s * 3.4, SH_Y + 4.8, SHIRT_S, 0.9, 0.6);
          dab(s * 4.9, SH_Y + 2.8, 1.4, 0.8, 'rgba(96,72,46,.26)', s * 0.3);
        }
      } else {
        // 背面：后过肩 + 箱褶 + 后领
        ctx.save(); shirtPath(); ctx.clip();
        // 后过肩缝线
        fold(-TW + 2.2, SH_Y + 8.0, 0, SH_Y + 9.4, TW - 2.2, SH_Y + 8.0, SHIRT_S, 1.15, 0.85);
        fold(-TW + 2.2, SH_Y + 8.8, 0, SH_Y + 10.2, TW - 2.2, SH_Y + 8.8, SHIRT_H, 0.8, 0.45);
        // 箱褶
        seg(-0.9, SH_Y + 10.0, -1.0, 5.6, SHIRT_D, 1.05);
        seg(0.9, SH_Y + 10.0, 1.0, 5.6, SHIRT_D, 1.05);
        seg(0, SH_Y + 10.4, 0, 5.8, SHIRT_S, 0.8);
        fold(-0.9, SH_Y + 12.0, -3.0, -8.0, -2.8, 5.0, SHIRT_H, 0.85, 0.4);
        fold(1.0, SH_Y + 12.0, 3.0, -8.0, 2.8, 5.0, SHIRT_H, 0.85, 0.35);
        // 肩胛污渍
        dab(-TW + 4.2, SH_Y + 10.6, 3.4, 1.8, 'rgba(96,72,46,.36)', 0.4);
        dab(TW - 4.6, SH_Y + 11.2, 2.6, 1.5, 'rgba(96,72,46,.28)', -0.3);
        dab(3.6, -10.0, 2.6, 1.4, 'rgba(80,58,38,.28)', 0.3);
        dab(-4.6, 2.4, 2.2, 1.2, 'rgba(80,58,38,.30)', -0.2);
        ctx.restore();
        // 后领
        ctx.beginPath();
        ctx.moveTo(-3.9, SH_Y - 1.2); ctx.quadraticCurveTo(0, SH_Y + 0.8, 3.9, SH_Y - 1.2);
        ctx.lineTo(3.6, SH_Y + 2.0); ctx.quadraticCurveTo(0, SH_Y + 4.0, -3.6, SH_Y + 2.0); ctx.closePath();
        ink(SHIRT_S, 0.9);
      }
      ctx.restore();   // 结束衬衫底裁剪
    } else {
      // ======== 男主侧面 ========
      // 骨盆（裤）
      ctx.beginPath();
      ctx.moveTo(-7.4, -1.4);
      ctx.quadraticCurveTo(-8.6, 2.6, -8.2, 6.6);
      ctx.quadraticCurveTo(-7.2, 9.4, -3.6, 10.4);
      ctx.lineTo(3.6, 10.4);
      ctx.quadraticCurveTo(6.2, 8.8, 6.2, 5.2);
      ctx.quadraticCurveTo(6.2, 1.4, 5.2, -1.6);
      ctx.closePath(); ink(PANT, 1.05);
      ctx.save(); ctx.clip();
      ctx.fillStyle = 'rgba(30,24,14,.32)'; ctx.fillRect(-9, 1, 16, 10);
      ctx.restore();
      // 衬衫侧面
      const sideShirt = () => {
        ctx.beginPath();
        ctx.moveTo(-3.0, SH_Y - 1.6);
        ctx.quadraticCurveTo(-6.6, SH_Y - 0.6, -7.4, SH_Y + 4.2);
        ctx.quadraticCurveTo(-7.9, -12.0, -7.5, 0.5);
        ctx.quadraticCurveTo(-7.6, 3.4, -8.6, 5.0);
        ctx.lineTo(-4.6, 5.9); ctx.lineTo(-1.4, 5.2); ctx.lineTo(2.2, 6.0); ctx.lineTo(5.2, 5.2); ctx.lineTo(8.6, 5.6);
        ctx.quadraticCurveTo(8.8, 0.5, 8.2, -5.5);
        ctx.quadraticCurveTo(8.8, -13.0, 8.5, -18.2);
        ctx.quadraticCurveTo(7.8, -22.8, 4.8, SH_Y - 1.2);
        ctx.quadraticCurveTo(1.8, SH_Y + 1.0, -3.0, SH_Y - 1.6);
        ctx.closePath();
      };
      sideShirt(); ink(SHIRT, 1.08);
      ctx.save(); sideShirt(); ctx.clip();
      gr = ctx.createLinearGradient(0, SH_Y, 0, 6);
      gr.addColorStop(0, 'rgba(36,28,50,.10)'); gr.addColorStop(0.55, 'rgba(36,28,50,0)'); gr.addColorStop(1, 'rgba(36,28,50,.30)');
      ctx.fillStyle = gr; ctx.fillRect(-10, SH_Y - 2, 20, 36);
      ctx.fillStyle = 'rgba(36,28,50,.26)'; ctx.fillRect(-9.4, SH_Y, 5.0, 34);
      // 背侧褶皱与污渍
      fold(-2.4, -14.0, -4.6, -4.0, -4.2, 4.6, SHIRT_D, 1.0, 0.6);
      fold(-5.2, SH_Y + 9.0, -6.4, -10.0, -5.6, 1.0, SHIRT_S, 0.95, 0.55);
      dab(-1.6, SH_Y + 4.4, 2.6, 1.3, 'rgba(96,72,46,.36)', 0.35);
      dab(-5.8, -4.0, 2.0, 1.1, 'rgba(80,58,38,.30)', -0.3);
      ctx.restore();
      // 前襟内露出的米白背心（窄条）
      const tkSide = () => {
        ctx.beginPath();
        ctx.moveTo(2.6, SH_Y - 0.6);
        ctx.quadraticCurveTo(7.2, SH_Y + 3.0, 8.2, -18.4);
        ctx.quadraticCurveTo(8.7, -12.4, 8.0, -5.4);
        ctx.quadraticCurveTo(8.2, 0.2, 8.6, 4.8);
        ctx.lineTo(5.0, 5.5);
        ctx.quadraticCurveTo(5.2, -1.0, 4.8, -8.0);
        ctx.quadraticCurveTo(4.6, -15.0, 2.0, SH_Y + 2.2);
        ctx.closePath();
      };
      tkSide(); ink(TANK, 0.88);
      ctx.save(); tkSide(); ctx.clip();
      ctx.fillStyle = 'rgba(96,80,58,.24)'; ctx.fillRect(5.4, -14, 4, 20);
      ctx.restore();
      // 胸口露肤 V 区
      ctx.beginPath();
      ctx.moveTo(2.4, SH_Y - 0.8); ctx.lineTo(4.8, SH_Y - 1.0);
      ctx.quadraticCurveTo(6.4, SH_Y + 2.4, 7.4, SH_Y + 5.0);
      ctx.quadraticCurveTo(5.4, SH_Y + 6.4, 4.2, SH_Y + 5.6);
      ctx.quadraticCurveTo(3.4, SH_Y + 2.4, 2.4, SH_Y - 0.8); ctx.closePath();
      ink(SKIN, 0.8);
      // 项链 + 狗牌
      seg(3.0, SH_Y + 0.6, 6.5, SH_Y + 6.6, 'rgba(96,88,78,.85)', 0.6);
      ctx.save(); ctx.translate(6.9, SH_Y + 7.6); ctx.rotate(1.15);
      ctx.beginPath(); ctx.roundRect(-0.9, -1.4, 1.8, 2.8, 0.5); ctx.fillStyle = '#d4cbb9'; ctx.fill(); ctx.strokeStyle = OUTC; ctx.lineWidth = 0.55; ctx.stroke();
      ctx.restore();
      // 前襟条 + 纽扣
      ctx.beginPath();
      ctx.moveTo(3.4, SH_Y - 1.2);
      ctx.quadraticCurveTo(5.0, SH_Y + 3.6, 5.0, -13.0);
      ctx.quadraticCurveTo(5.0, -4.0, 5.6, 5.4);
      ctx.lineTo(7.3, 4.9);
      ctx.quadraticCurveTo(6.8, -4.0, 6.9, -13.0);
      ctx.quadraticCurveTo(6.9, -19.0, 5.2, SH_Y - 0.6);
      ctx.closePath(); ink(SHIRT_H, 0.9);
      for (const by of [SH_Y + 8.0, -14.0, -8.2, -2.4, 3.2]) circ(6.15, by, 0.58, '#3a3344', 0.5, '#251e29');
      // 翻领
      ctx.beginPath();
      ctx.moveTo(2.4, SH_Y - 1.6); ctx.lineTo(5.4, SH_Y - 0.2); ctx.lineTo(6.6, SH_Y + 3.4);
      ctx.lineTo(3.8, SH_Y + 6.4); ctx.lineTo(2.4, SH_Y + 2.6); ctx.closePath(); ink(SHIRT_H, 0.9);
      // 胸袋（近侧）
      ctx.fillStyle = SHIRT_S; ctx.strokeStyle = OUTC; ctx.lineWidth = 0.85;
      ctx.beginPath(); ctx.roundRect(0.2, SH_Y + 8.8, 4.4, 5.8, 0.7); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-0.1, SH_Y + 8.8); ctx.lineTo(4.9, SH_Y + 8.8); ctx.lineTo(4.6, SH_Y + 10.9); ctx.lineTo(2.4, SH_Y + 11.8); ctx.lineTo(0.2, SH_Y + 10.8); ctx.closePath();
      ctx.fillStyle = SHIRT_H; ctx.fill(); ctx.strokeStyle = OUTC; ctx.lineWidth = 0.8; ctx.stroke();
      circ(2.4, SH_Y + 10.7, 0.5, '#3b3447');
      dab(2.2, SH_Y + 12.8, 1.3, 0.8, 'rgba(96,72,46,.32)', 0.3);
    }
  }

  // ============================================================
  // 女主躯干（正 / 背 / 侧）
  // ============================================================
  if (FEM) {
    if (dir !== 0) {
      // ---- 骨盆（黑工装裤） ----
      hipPath(); ink(FPANT, 1.05);
      ctx.save(); hipPath(); ctx.clip();
      gr = ctx.createLinearGradient(-HPW, 0, HPW, 0);
      gr.addColorStop(0, 'rgba(0,0,0,.40)'); gr.addColorStop(0.28, 'rgba(0,0,0,0)'); gr.addColorStop(0.74, 'rgba(90,96,124,.10)'); gr.addColorStop(1, 'rgba(0,0,0,.34)');
      ctx.fillStyle = gr; ctx.fillRect(-HPW - 2, -2, HPW * 2 + 4, 14);
      ctx.restore();
      if (dir === 1) {
        seg(0, 1.8, 0, 8.6, FPANT_S, 1.05);
        fold(-5.2, 2.6, -5.8, 5.6, -4.6, 9.2, FPANT_S, 1.0, 0.8);
        fold(5.2, 2.6, 5.8, 5.6, 4.6, 9.2, FPANT_S, 1.0, 0.8);
      } else {
        fold(-5.2, 3.2, -5.4, 6.4, -4.2, 9.6, FPANT_S, 1.0, 0.8);
        fold(5.2, 3.2, 5.4, 6.4, 4.2, 9.6, FPANT_S, 1.0, 0.8);
      }

      // ---- 露出的腰腹 ----
      ctx.beginPath();
      ctx.moveTo(-(HW - 0.7), -8.8);
      ctx.quadraticCurveTo(-(HW - 0.2), -4.6, -(HW - 0.4), -0.4);
      ctx.quadraticCurveTo(0, 1.2, HW - 0.4, -0.4);
      ctx.quadraticCurveTo(HW - 0.2, -4.6, HW - 0.7, -8.8);
      ctx.closePath(); ink(SKIN, 0.85);
      ctx.save(); ctx.clip();
      gr = ctx.createLinearGradient(-HW, 0, HW, 0);
      gr.addColorStop(0, 'rgba(150,96,66,.34)'); gr.addColorStop(0.28, 'rgba(150,96,66,0)'); gr.addColorStop(0.72, 'rgba(255,236,220,.18)'); gr.addColorStop(1, 'rgba(150,96,66,.34)');
      ctx.fillStyle = gr; ctx.fillRect(-HW - 1, -10, HW * 2 + 2, 12);
      if (dir === 1) {
        // 腹中线 / 马甲线 / 肚脐
        seg(0.2, -6.2, 0.2, -2.4, 'rgba(150,96,72,.42)', 0.85);
        seg(-2.6, -5.6, -1.2, -1.2, 'rgba(160,106,80,.30)', 0.8);
        seg(2.6, -5.6, 1.2, -1.2, 'rgba(160,106,80,.30)', 0.8);
        ctx.beginPath(); ctx.ellipse(0.2, -3.4, 0.62, 0.95, 0, 0, 6.2832); ctx.fillStyle = 'rgba(130,82,60,.62)'; ctx.fill();
        ell(-0.3, -3.8, 0.3, 0.5, 'rgba(255,230,210,.30)', 0.4);
      } else {
        // 背面后腰脊柱沟
        seg(0, -7.4, 0, -1.2, 'rgba(150,96,72,.40)', 0.9);
      }
      ctx.restore();

      // ---- 裤腰头（低腰，带扣与腰带环） ----
      ctx.beginPath();
      ctx.moveTo(-(HW - 0.2), -1.6);
      ctx.quadraticCurveTo(0, -0.2, HW - 0.2, -1.6);
      ctx.lineTo(HW + 0.1, 1.4);
      ctx.quadraticCurveTo(0, 2.8, -(HW + 0.1), 1.4);
      ctx.closePath(); ink(FPANT, 0.95);
      seg(-(HW - 0.1), -1.0, (HW - 0.1), -1.0, 'rgba(96,100,128,.5)', 0.7);
      if (dir === 1) circ(0, 0.4, 0.75, '#3d4052', 0.55, '#14151c');
      for (const s of [-1, 1]) { seg(s * 4.4, -1.8, s * 4.4, 2.2, FPANT_S, 1.2); }

      // ---- 黑色圆领无袖短背心（露腰） ----
      const topPath = () => {
        ctx.beginPath();
        ctx.moveTo(-3.2, SH_Y - 1.0);
        ctx.quadraticCurveTo(-4.8, SH_Y - 0.8, -5.3, SH_Y + 1.4);
        ctx.quadraticCurveTo(-TW - 0.1, SH_Y + 4.6, -(TW + 0.2), -16.6);
        ctx.quadraticCurveTo(-(TW - 0.4), -11.6, -(HW - 0.9), -8.0);
        ctx.quadraticCurveTo(0, -7.0, HW - 0.9, -8.0);
        ctx.quadraticCurveTo(TW - 0.4, -11.6, TW + 0.2, -16.6);
        ctx.quadraticCurveTo(TW + 0.1, SH_Y + 4.6, 5.3, SH_Y + 1.4);
        ctx.quadraticCurveTo(4.8, SH_Y - 0.8, 3.2, SH_Y - 1.0);
        ctx.quadraticCurveTo(0, dir === 1 ? SH_Y + 1.7 : SH_Y + 1.0, -3.2, SH_Y - 1.0);
        ctx.closePath();
      };
      topPath(); ink(TOP, 1.05);
      ctx.save(); topPath(); ctx.clip();
      // 侧边暗部
      gr = ctx.createLinearGradient(-TW, 0, TW, 0);
      gr.addColorStop(0, 'rgba(0,0,0,.42)'); gr.addColorStop(0.24, 'rgba(0,0,0,0)'); gr.addColorStop(0.74, 'rgba(92,96,128,.16)'); gr.addColorStop(1, 'rgba(0,0,0,.36)');
      ctx.fillStyle = gr; ctx.fillRect(-TW - 2, SH_Y - 2, TW * 2 + 4, 24);
      // 罗纹竖条
      ctx.strokeStyle = 'rgba(70,72,96,.42)'; ctx.lineWidth = 0.55;
      for (let rx = -4.4; rx <= 4.41; rx += 1.1) {
        ctx.beginPath(); ctx.moveTo(rx * 0.88, SH_Y + 0.5);
        ctx.quadraticCurveTo(rx * 1.15, -15.0, rx * 0.92, -7.8); ctx.stroke();
      }
      if (dir === 1) {
        // 胸部明暗（下缘阴影 + 上缘受光）
        ell(-3.5, -13.7, 3.4, 1.35, 'rgba(4,4,8,.50)', 0.10);
        ell(3.5, -13.7, 3.4, 1.35, 'rgba(4,4,8,.50)', -0.10);
        ctx.strokeStyle = 'rgba(96,102,136,.60)'; ctx.lineWidth = 1.0;
        ctx.beginPath(); ctx.ellipse(-3.4, -18.4, 3.3, 2.4, 0.18, Math.PI * 1.05, Math.PI * 1.72); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(3.4, -18.4, 3.3, 2.4, -0.18, Math.PI * 1.28, Math.PI * 1.95); ctx.stroke();
        fold(-1.0, -17.2, 0, -15.2, 1.0, -17.2, 'rgba(6,6,10,.50)', 1.0, 0.8);
        fold(-4.4, -9.4, -2.6, -8.4, -0.8, -8.4, 'rgba(86,90,120,.50)', 0.85, 0.6);
        fold(1.2, -8.5, 3.0, -8.4, 4.6, -9.3, 'rgba(86,90,120,.50)', 0.85, 0.6);
      } else {
        // 背面中缝 / 肩胛褶皱
        seg(0, SH_Y + 1.4, 0, -8.4, 'rgba(4,4,8,.55)', 0.9);
        fold(-4.6, -16.6, -3.4, -12.0, -3.8, -8.6, 'rgba(86,90,120,.45)', 0.9, 0.55);
        fold(4.6, -16.6, 3.4, -12.0, 3.8, -8.6, 'rgba(86,90,120,.45)', 0.9, 0.55);
      }
      // 下摆罗纹收边
      ctx.strokeStyle = 'rgba(86,90,120,.55)'; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(-(HW - 0.8), -8.6); ctx.quadraticCurveTo(0, -7.6, HW - 0.8, -8.6); ctx.stroke();
      ctx.restore();
      // 领口滚边
      ctx.strokeStyle = 'rgba(92,96,124,.65)'; ctx.lineWidth = 1.15;
      ctx.beginPath(); ctx.moveTo(-3.2, SH_Y - 0.1); ctx.quadraticCurveTo(0, dir === 1 ? SH_Y + 2.6 : SH_Y + 1.9, 3.2, SH_Y - 0.1); ctx.stroke();

      // ---- 系腰黑皮夹克：两侧垂袖 / 大摆（先画，压在裤子外） ----
      for (const s of [-1, 1]) {
        if (dir === 1) {
          // 正面：两侧皮夹克衣片从腰间垂下，到大腿中上部收尖
          ctx.beginPath();
          ctx.moveTo(s * (HPW - 2.4), -0.6);
          ctx.quadraticCurveTo(s * (HPW + 1.8), 2.0, s * (HPW + 3.4), 8.6 + swayCloth * 0.4);
          ctx.quadraticCurveTo(s * (HPW + 3.8), 14.4 + swayCloth, s * (HPW + 2.0 + swayCloth * 0.4), 19.6 + swayCloth * 0.6);
          ctx.quadraticCurveTo(s * (HPW - 0.2), 15.4, s * (HPW - 2.6), 9.0);
          ctx.quadraticCurveTo(s * (HPW - 3.4), 4.0, s * (HPW - 3.0), -0.2);
          ctx.closePath(); ink(s > 0 ? JKT : JKT, 1.05);
          ctx.save(); ctx.clip();
          // 皮面高光 / 折痕
          ctx.fillStyle = 'rgba(110,116,150,.11)';
          ctx.beginPath(); ctx.moveTo(s * (HPW + 0.2), 1.0); ctx.quadraticCurveTo(s * (HPW + 2.0), 7.0, s * (HPW + 2.6), 14.0); ctx.lineTo(s * (HPW + 0.4), 15.0); ctx.quadraticCurveTo(s * (HPW - 0.4), 7.0, s * (HPW - 1.6), 2.0); ctx.closePath(); ctx.fill();
          fold(s * (HPW - 1.2), 3.0, s * (HPW + 0.2), 8.2, s * (HPW + 0.8), 13.6, JKT_S, 1.0, 0.75);
          fold(s * (HPW + 1.6), 4.0, s * (HPW + 2.4), 8.0, s * (HPW + 2.2), 12.2, 'rgba(120,126,160,.45)', 0.85, 0.65);
          // 拉链（外侧边缘）
          for (let t = 0; t < 9; t++) { const zy = 4.4 + t * 1.5; seg(s * (HPW + 2.9 - t * 0.1), zy, s * (HPW + 2.75 - t * 0.1), zy + 0.8, ZIP, 0.85); }
          // 内衬翻边
          seg(s * (HPW - 2.6), 3.0, s * (HPW - 0.4), 15.0, 'rgba(112,108,120,.65)', 1.15);
          ctx.restore();
        } else {
          // 背面：两侧皮衣后摆
          ctx.beginPath();
          ctx.moveTo(s * (HPW - 2.8), -0.6);
          ctx.quadraticCurveTo(s * (HPW + 1.6), 2.2, s * (HPW + 3.2), 9.0 + swayCloth * 0.4);
          ctx.quadraticCurveTo(s * (HPW + 3.6), 15.0 + swayCloth, s * (HPW + 2.2 + swayCloth * 0.3), 19.2 + swayCloth * 0.5);
          ctx.lineTo(s * (HPW + 0.8), 17.0); ctx.lineTo(s * (HPW - 0.8), 12.0);
          ctx.quadraticCurveTo(s * (HPW - 2.8), 6.0, s * (HPW - 3.0), -0.2);
          ctx.closePath(); ink(JKT, 1.05);
          ctx.save(); ctx.clip();
          fold(s * (HPW - 1.2), 3.2, s * (HPW + 0.6), 9.0, s * (HPW + 0.4), 15.0, JKT_S, 1.0, 0.75);
          fold(s * (HPW + 1.6), 4.6, s * (HPW + 2.2), 9.6, s * (HPW + 2.0), 14.6, 'rgba(120,126,160,.42)', 0.85, 0.65);
          for (let t = 0; t < 8; t++) { const zy = 5.6 + t * 1.45; seg(s * (HPW + 2.5 - t * 0.12), zy, s * (HPW + 2.35 - t * 0.12), zy + 0.75, ZIP, 0.8); }
          seg(s * (HPW + 0.9), 5.0, s * (HPW + 0.6), 15.6, 'rgba(112,108,120,.55)', 1.05);
          ctx.restore();
        }
      }
      // ---- 腰间皮夹克束带 + 皮带扣 ----
      const bandPath = () => {
        ctx.beginPath();
        ctx.moveTo(-(HPW + 0.2), -3.2);
        ctx.quadraticCurveTo((-HPW - 0.8), -0.4, -(HPW + 0.5), 2.4);
        ctx.quadraticCurveTo(0, 4.0, HPW + 0.5, 2.4);
        ctx.quadraticCurveTo((HPW + 0.8), -0.4, HPW + 0.2, -3.2);
        ctx.quadraticCurveTo(0, -4.0, -(HPW + 0.2), -3.2);
        ctx.closePath();
      };
      bandPath(); ink(JKT, 1.1);
      ctx.save(); bandPath(); ctx.clip();
      // 皮革束带的褶皱高光
      fold(-(HPW - 0.6), -2.5, -(HPW - 2.4), -0.6, -(HPW - 3.2), 2.0, JKT_H, 1.0, 0.45);
      fold(HPW - 0.6, -2.5, HPW - 2.4, -0.6, HPW - 3.2, 2.0, JKT_H, 1.0, 0.42);
      fold(-HPW + 2.4, -3.0, -HPW + 1.4, 0.0, -HPW + 2.8, 3.2, JKT_S, 1.1, 0.8);
      fold(HPW - 2.4, -3.0, HPW - 1.4, 0.0, HPW - 2.8, 3.2, JKT_S, 1.1, 0.8);
      fold(-2.6, 2.2, 0, 2.9, 2.6, 2.2, JKT_S, 1.0, 0.75);
      ctx.restore();
      // 中间的皮带 + 金属扣
      ctx.beginPath(); ctx.roundRect(-1.5, -3.0, 3.0, 5.8, 0.7); ink('#23232b', 0.85);
      ctx.save(); ctx.beginPath(); ctx.roundRect(-1.5, -3.0, 3.0, 5.8, 0.7); ctx.clip();
      ctx.fillStyle = 'rgba(108,112,140,.26)'; ctx.fillRect(-1.5, -3.0, 1.2, 5.8);
      ctx.restore();
      // 金属日字扣
      ctx.strokeStyle = OUTC; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.roundRect(-1.55, -1.9, 3.1, 2.6, 0.55); ctx.stroke();
      ctx.strokeStyle = BUCKLE; ctx.lineWidth = 1.25; ctx.beginPath(); ctx.roundRect(-1.55, -1.9, 3.1, 2.6, 0.55); ctx.stroke();
      seg(0, -1.7, 0, 0.5, BUCKLE, 1.05);
      seg(-1.5, -0.6, 1.5, -0.6, 'rgba(150,152,168,.8)', 0.7);
      // 扣眼
      for (const bx of [2.1, 2.7]) circ(bx, -0.4, 0.28, '#0a0a0e');
    } else {
      // ======== 女主侧面 ========
      // 骨盆（黑工装裤，侧面臀部曲线）
      ctx.beginPath();
      ctx.moveTo(-5.8, -1.6);
      ctx.quadraticCurveTo(-8.4, 0.6, -8.8, 4.6);
      ctx.quadraticCurveTo(-8.6, 8.6, -4.4, 10.6);
      ctx.lineTo(3.2, 10.6);
      ctx.quadraticCurveTo(6.0, 9.0, 6.4, 5.4);
      ctx.quadraticCurveTo(6.4, 1.4, 5.4, -1.6);
      ctx.closePath(); ink(FPANT, 1.05);
      ctx.save(); ctx.clip();
      ctx.fillStyle = 'rgba(0,0,0,.32)'; ctx.fillRect(-9, 2, 16, 9);
      ctx.fillStyle = 'rgba(96,100,130,.16)'; ctx.fillRect(2.4, -1, 4.4, 12);
      // 后袋
      ctx.strokeStyle = FPANT_H; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.roundRect(-6.2, 1.6, 3.6, 4.4, 0.6); ctx.stroke();
      fold(-0.4, 2.4, -1.4, 6.0, -0.2, 9.4, FPANT_S, 1.0, 0.75);
      ctx.restore();
      // ---- 露出的腰腹（侧面） ----
      ctx.beginPath();
      ctx.moveTo(-5.6, -8.8);
      ctx.quadraticCurveTo(1.4, -7.6, 6.5, -8.8);
      ctx.quadraticCurveTo(6.2, -4.6, 5.8, -0.4);
      ctx.quadraticCurveTo(0, 0.8, -5.6, -0.4);
      ctx.closePath(); ink(SKIN, 0.85);
      ctx.save(); ctx.clip();
      ctx.fillStyle = 'rgba(150,96,66,.30)'; ctx.fillRect(-6.4, -10, 5.0, 12);
      seg(5.0, -4.4, 5.4, -2.2, 'rgba(132,84,62,.62)', 0.9);   // 肚脐侧影
      fold(1.4, -7.2, 2.6, -4.0, 2.2, -1.6, 'rgba(160,106,80,.32)', 0.9, 0.8);
      ctx.restore();
      // 裤腰头（侧面）
      ctx.beginPath();
      ctx.moveTo(-5.8, -1.6); ctx.quadraticCurveTo(0, 0.0, 5.8, -1.6);
      ctx.lineTo(6.2, 1.4); ctx.quadraticCurveTo(0, 3.0, -6.0, 1.4); ctx.closePath(); ink(FPANT, 0.95);
      seg(-5.4, -1.0, 5.4, -1.0, 'rgba(96,100,128,.5)', 0.7);
      seg(3.4, -1.6, 3.4, 2.2, FPANT_S, 1.2);

      // ---- 黑色圆领短背心（侧面：胸部前凸曲线） ----
      const topSide = () => {
        ctx.beginPath();
        ctx.moveTo(1.4, SH_Y - 1.6);
        ctx.quadraticCurveTo(5.2, SH_Y - 0.2, 8.2, -22.0);
        ctx.quadraticCurveTo(9.9, -18.6, 9.7, -15.8);
        ctx.quadraticCurveTo(9.2, -12.0, 7.0, -9.6);
        ctx.quadraticCurveTo(6.3, -8.6, 6.2, -7.8);
        ctx.quadraticCurveTo(0, -7.0, -4.8, -8.0);
        ctx.quadraticCurveTo(-4.2, -14.0, -3.0, -19.6);
        ctx.quadraticCurveTo(-2.6, SH_Y - 1.0, -1.0, SH_Y - 1.6);
        ctx.quadraticCurveTo(0.2, SH_Y - 2.0, 1.4, SH_Y - 1.6);
        ctx.closePath();
      };
      topSide(); ink(TOP, 1.05);
      ctx.save(); topSide(); ctx.clip();
      // 胸部受光 / 下缘阴影
      ctx.fillStyle = 'rgba(5,5,10,.46)';
      ctx.beginPath(); ctx.moveTo(4.2, -12.2); ctx.quadraticCurveTo(7.6, -11.4, 9.6, -14.8); ctx.quadraticCurveTo(8.8, -10.6, 6.4, -9.2); ctx.quadraticCurveTo(5.0, -10.6, 4.2, -12.2); ctx.fill();
      ctx.strokeStyle = 'rgba(98,104,138,.62)'; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(9.1, -17.6); ctx.quadraticCurveTo(9.8, -15.0, 8.6, -12.8); ctx.stroke();
      // 罗纹
      ctx.strokeStyle = 'rgba(70,72,96,.4)'; ctx.lineWidth = 0.55;
      for (let rx = -3.6; rx <= 6.2; rx += 1.25) {
        ctx.beginPath(); ctx.moveTo(rx * 0.78, SH_Y + 0.2);
        ctx.quadraticCurveTo(rx * 1.06 + 0.8, -16.0, rx * 0.95, -7.8); ctx.stroke();
      }
      fold(-1.6, -19.6, -2.8, -13.4, -2.2, -8.6, 'rgba(6,6,10,.5)', 1.0, 0.7);
      ctx.strokeStyle = 'rgba(92,96,124,.6)'; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(6.3, -8.5); ctx.quadraticCurveTo(0.4, -7.7, -4.8, -8.6); ctx.stroke();
      ctx.restore();
      // 肩带 / 领口
      ctx.strokeStyle = 'rgba(96,100,130,.6)'; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(1.2, SH_Y - 0.9); ctx.quadraticCurveTo(2.6, SH_Y + 0.4, 2.2, SH_Y + 2.4); ctx.stroke();

      // ---- 系腰皮夹克（侧面）：束带 + 前侧垂袖大摆 ----
      // 后侧露出的一小片
      ctx.beginPath();
      ctx.moveTo(-5.6, -1.0); ctx.quadraticCurveTo(-8.8, 2.6, -8.4, 8.8 + swayCloth * 0.3);
      ctx.quadraticCurveTo(-8.0, 13.4 + swayCloth, -6.2 + swayCloth * 0.3, 16.8 + swayCloth * 0.4);
      ctx.quadraticCurveTo(-4.6, 12.2, -4.8, 6.2); ctx.closePath(); ink(JKT, 1.0);
      ctx.save(); ctx.clip();
      fold(-6.0, 2.4, -7.0, 8.0, -6.6, 13.6, JKT_S, 1.0, 0.75);
      seg(-7.0, 5.0, -6.4, 14.2, 'rgba(120,126,160,.4)', 0.9);
      ctx.restore();
      // 前侧主垂袖（从腰间垂到大腿中上部，最显眼）
      ctx.beginPath();
      ctx.moveTo(-0.6, -0.8);
      ctx.quadraticCurveTo(4.8, 0.6, 8.0, 3.6);
      ctx.quadraticCurveTo(9.0, 9.0 + swayCloth * 0.4, 7.6 + swayCloth * 0.5, 16.2 + swayCloth * 0.6);
      ctx.quadraticCurveTo(6.0, 19.2 + swayCloth * 0.6, 4.0 + swayCloth * 0.3, 20.2 + swayCloth * 0.5);
      ctx.quadraticCurveTo(1.8, 15.0, 0.6, 9.6);
      ctx.quadraticCurveTo(-0.8, 4.4, -0.6, -0.8);
      ctx.closePath(); ink(JKT, 1.08);
      ctx.save(); ctx.clip();
      // 皮面高光 + 翻折
      ctx.fillStyle = 'rgba(112,118,152,.12)';
      ctx.beginPath(); ctx.moveTo(2.2, 1.4); ctx.quadraticCurveTo(6.4, 2.8, 7.6, 5.2); ctx.quadraticCurveTo(8.0, 10.0, 6.8, 15.0); ctx.quadraticCurveTo(5.2, 10.0, 4.2, 5.0); ctx.closePath(); ctx.fill();
      fold(2.6, 2.0, 5.0, 9.0, 4.8, 16.8, JKT_S, 1.05, 0.8);
      fold(4.4, 1.4, 7.4, 7.0, 6.6, 14.2, 'rgba(124,130,164,.48)', 0.9, 0.65);
      // 拉链（前缘）
      for (let t = 0; t < 9; t++) { const zy = 5.0 + t * 1.5; seg(8.15 - t * 0.05, zy, 8.05 - t * 0.05, zy + 0.8, ZIP, 0.9); }
      // 内衬翻边
      seg(1.2, 4.0, 3.6, 18.6, 'rgba(120,116,130,.72)', 1.2);
      ctx.restore();
      // 腰间束带（侧面环绕）
      const bandSide = () => {
        ctx.beginPath();
        ctx.moveTo(-6.4, -3.0);
        ctx.quadraticCurveTo(0, -4.2, 6.8, -3.0);
        ctx.quadraticCurveTo(7.6, -0.6, 6.6, 2.2);
        ctx.quadraticCurveTo(0, 3.6, -6.4, 2.2);
        ctx.quadraticCurveTo(-7.4, -0.6, -6.4, -3.0);
        ctx.closePath();
      };
      bandSide(); ink(JKT, 1.1);
      ctx.save(); bandSide(); ctx.clip();
      fold(-4.0, -2.6, -4.6, -0.4, -3.6, 2.4, JKT_H, 1.0, 0.45);
      fold(1.8, -3.4, 2.8, -0.4, 1.8, 3.0, JKT_S, 1.1, 0.8);
      fold(4.2, -3.0, 5.2, -0.4, 4.4, 2.4, 'rgba(120,126,160,.48)', 0.95, 0.6);
      ctx.restore();
      // 皮带与金属扣（侧面位于前胯）
      ctx.beginPath(); ctx.roundRect(1.4, -3.2, 2.8, 5.8, 0.7); ink('#23232b', 0.85);
      ctx.strokeStyle = OUTC; ctx.lineWidth = 2.3; ctx.beginPath(); ctx.roundRect(1.5, -1.9, 2.8, 2.5, 0.55); ctx.stroke();
      ctx.strokeStyle = BUCKLE; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.roundRect(1.5, -1.9, 2.8, 2.5, 0.55); ctx.stroke();
      seg(2.9, -1.7, 2.9, 0.4, BUCKLE, 1.05);
    }
  }

  // ================= 脖子 =================
  (() => {
    const nw = FEM ? 2.2 : 2.9, nwb = FEM ? 2.9 : 3.6;
    ctx.beginPath();
    ctx.moveTo(-nw, SH_Y - 3.4); ctx.lineTo(nw, SH_Y - 3.4);
    ctx.lineTo(nwb, SH_Y + 2.6); ctx.quadraticCurveTo(0, SH_Y + 3.8, -nwb, SH_Y + 2.6);
    ctx.closePath(); ink(SKIN, 0.85);
    ctx.save(); ctx.clip();
    ctx.fillStyle = FEM ? 'rgba(206,150,118,.6)' : 'rgba(150,98,64,.62)';
    ctx.beginPath(); ctx.moveTo(nw * 0.2, SH_Y - 3.6); ctx.lineTo(nwb + 1, SH_Y - 3.6); ctx.lineTo(nwb + 1, SH_Y + 4.2); ctx.lineTo(nwb * 0.1, SH_Y + 4.2); ctx.closePath(); ctx.fill();
    // 下巴投下的阴影
    ctx.fillStyle = 'rgba(110,66,42,.34)'; ctx.fillRect(-nw - 1, SH_Y - 3.4, nw * 2 + 2, 1.5);
    ctx.restore();
  })();

  // ================= 头部（三向视图，发丝随摆动） =================
  const swayHead = swayH * 0.45;
  ctx.save();
  headXform();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const blink = (time + 0.4) % 3.7 < 0.12;
  const eyeCol = '#f3e9df';

  // 通用：一只正面眼睛（杏眼 / 细长）；ex, ey 眼心；w,h 半宽 / 半高；s 内外眼角方向
  const eyeFront = (ex, ey, w, h, s) => {
    ctx.save(); ctx.translate(ex + s * 0, ey);
    // 眼白
    ctx.beginPath(); ctx.ellipse(0, 0, w, h, 0, 0, 6.2832); ctx.fillStyle = eyeCol; ctx.fill();
    ctx.save(); ctx.clip();
    // 虹膜 + 瞳孔 + 高光
    const ir = FEM ? h * 1.02 : h * 0.95;
    const ig = ctx.createLinearGradient(0, -ir, 0, ir);
    ig.addColorStop(0, '#3a2414'); ig.addColorStop(0.55, IRIS); ig.addColorStop(1, IRIS_L);
    ctx.beginPath(); ctx.arc(0.1, 0.1, ir, 0, 6.2832); ctx.fillStyle = ig; ctx.fill();
    ctx.beginPath(); ctx.arc(0.1, 0.1, ir * 0.46, 0, 6.2832); ctx.fillStyle = '#1a0f09'; ctx.fill();
    ctx.beginPath(); ctx.arc(-ir * 0.36, -ir * 0.34, ir * 0.34, 0, 6.2832); ctx.fillStyle = 'rgba(255,252,244,.92)'; ctx.fill();
    ctx.beginPath(); ctx.arc(ir * 0.34, ir * 0.42, ir * 0.17, 0, 6.2832); ctx.fillStyle = 'rgba(255,238,214,.6)'; ctx.fill();
    // 上眼睑投影
    ctx.fillStyle = 'rgba(60,34,22,.30)'; ctx.fillRect(-w, -h, w * 2, h * 0.55);
    ctx.restore();
    // 上眼线 / 睫毛
    ctx.strokeStyle = BROW; ctx.lineWidth = FEM ? 1.05 : 1.15;
    ctx.beginPath(); ctx.moveTo(-w * 1.06, h * 0.12); ctx.quadraticCurveTo(-w * 0.2, -h * 1.18, w * 1.05, -h * 0.16); ctx.stroke();
    if (FEM) {
      ctx.lineWidth = 0.75;
      ctx.beginPath(); ctx.moveTo(w * 0.92, -h * 0.34); ctx.lineTo(w * 1.36, -h * 0.72); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(w * 0.74, -h * 0.52); ctx.lineTo(w * 1.08, -h * 0.98); ctx.stroke();
    }
    // 下眼睑
    ctx.strokeStyle = FEM ? 'rgba(120,74,54,.55)' : 'rgba(96,60,42,.5)'; ctx.lineWidth = 0.65;
    ctx.beginPath(); ctx.moveTo(-w * 0.82, h * 0.55); ctx.quadraticCurveTo(0, h * 1.12, w * 0.86, h * 0.5); ctx.stroke();
    // 双眼皮褶皱
    ctx.strokeStyle = FEM ? 'rgba(120,74,54,.5)' : 'rgba(96,60,42,.42)'; ctx.lineWidth = 0.6;
    ctx.beginPath(); ctx.moveTo(-w * 0.8, -h * 1.05); ctx.quadraticCurveTo(0, -h * 1.72, w * 0.9, -h * 1.12); ctx.stroke();
    ctx.restore();
  };

  // 通用：一条正面眉毛
  const browFront = (s) => {
    if (FEM) {
      ctx.strokeStyle = BROW; ctx.lineWidth = 1.0;
      ctx.beginPath(); ctx.moveTo(s * RXH * 0.26, HCY - 1.5); ctx.quadraticCurveTo(s * RXH * 0.50, HCY - 2.75, s * RXH * 0.82, HCY - 1.55); ctx.stroke();
    } else {
      ctx.strokeStyle = BROW; ctx.lineWidth = 1.55;
      ctx.beginPath(); ctx.moveTo(s * RXH * 0.22, HCY - 1.25); ctx.quadraticCurveTo(s * RXH * 0.52, HCY - 2.45, s * RXH * 0.88, HCY - 1.65); ctx.stroke();
      ctx.strokeStyle = 'rgba(72,50,38,.5)'; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.moveTo(s * RXH * 0.30, HCY - 1.55); ctx.lineTo(s * RXH * 0.74, HCY - 1.95); ctx.stroke();
    }
  };

  // 通用：正面鼻子
  const noseFront = () => {
    ctx.strokeStyle = 'rgba(120,76,52,.55)'; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(-0.15, HCY - 0.1); ctx.quadraticCurveTo(-0.35, HCY + 1.5, -0.5, HCY + 2.4); ctx.stroke();
    ctx.fillStyle = SKIN_H; ell(-0.1, HCY + 1.9, 0.75, 0.5, 'rgba(255,232,210,.55)');
    ctx.strokeStyle = 'rgba(110,66,44,.62)'; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(-1.05, HCY + 2.95); ctx.quadraticCurveTo(-0.5, HCY + 3.4, -0.1, HCY + 3.05); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(1.05, HCY + 2.95); ctx.quadraticCurveTo(0.5, HCY + 3.4, 0.1, HCY + 3.05); ctx.stroke();
  };

  // 通用：正面嘴
  const mouthFront = (open) => {
    if (open) {
      ctx.beginPath(); ctx.ellipse(0, HCY + 4.65, FEM ? 1.55 : 1.4, FEM ? 1.25 : 1.1, 0, 0, 6.2832);
      ctx.fillStyle = '#4a2620'; ctx.fill(); ctx.strokeStyle = OUTC; ctx.lineWidth = 0.75; ctx.stroke();
      ell(0, HCY + 5.15, 0.85, 0.5, '#b45c56');
      return;
    }
    if (FEM) {
      // 上唇（唇峰） + 下唇 + 唇线高光（小巧）
      ctx.beginPath();
      ctx.moveTo(-1.62, HCY + 4.55);
      ctx.quadraticCurveTo(-0.8, HCY + 4.02, -0.24, HCY + 4.26);
      ctx.quadraticCurveTo(0, HCY + 4.44, 0.24, HCY + 4.26);
      ctx.quadraticCurveTo(0.8, HCY + 4.02, 1.62, HCY + 4.55);
      ctx.quadraticCurveTo(0, HCY + 5.02, -1.62, HCY + 4.55);
      ctx.closePath(); ctx.fillStyle = '#c98a82'; ctx.fill(); ctx.strokeStyle = LIP_D; ctx.lineWidth = 0.65; ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-1.48, HCY + 4.74);
      ctx.quadraticCurveTo(0, HCY + 4.56, 1.48, HCY + 4.74);
      ctx.quadraticCurveTo(0.95, HCY + 5.62, 0, HCY + 5.66);
      ctx.quadraticCurveTo(-0.95, HCY + 5.62, -1.48, HCY + 4.74);
      ctx.closePath(); ctx.fillStyle = '#d39990'; ctx.fill(); ctx.strokeStyle = LIP_D; ctx.lineWidth = 0.6; ctx.stroke();
      ctx.strokeStyle = LIP_D; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(-1.62, HCY + 4.6); ctx.quadraticCurveTo(0, HCY + 4.78, 1.62, HCY + 4.6); ctx.stroke();
      ell(0.1, HCY + 5.2, 0.62, 0.24, 'rgba(255,224,216,.6)', 0.1);
    } else {
      ctx.strokeStyle = '#6a3d30'; ctx.lineWidth = 1.0;
      ctx.beginPath(); ctx.moveTo(-1.95, HCY + 4.65); ctx.quadraticCurveTo(-0.6, HCY + 4.42, 0, HCY + 4.5); ctx.quadraticCurveTo(0.6, HCY + 4.42, 1.95, HCY + 4.65); ctx.stroke();
      ctx.strokeStyle = 'rgba(196,130,112,.55)'; ctx.lineWidth = 0.85;
      ctx.beginPath(); ctx.moveTo(-1.25, HCY + 5.15); ctx.quadraticCurveTo(0, HCY + 5.45, 1.25, HCY + 5.15); ctx.stroke();
      // 嘴角 / 下唇阴影
      ctx.strokeStyle = 'rgba(110,64,44,.45)'; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.moveTo(-0.95, HCY + 5.85); ctx.quadraticCurveTo(0, HCY + 6.2, 0.95, HCY + 5.85); ctx.stroke();
    }
  };

  // 通用：腮红 / 眼窝 / 面颊明暗（正面）
  const faceShadeFront = () => {
    ctx.save();
    // 两侧轮廓暗部
    let fg = ctx.createLinearGradient(-RXH, 0, RXH, 0);
    fg.addColorStop(0, 'rgba(150,92,60,.30)'); fg.addColorStop(0.22, 'rgba(150,92,60,0)');
    fg.addColorStop(0.78, 'rgba(255,236,216,.14)'); fg.addColorStop(1, 'rgba(150,92,60,.26)');
    ctx.fillStyle = fg; ctx.fillRect(-RXH - 2, HCY - 5, RXH * 2 + 4, RYH * 2 + 8);
    // 额头 / 鼻梁 / 下巴受光
    ell(-0.2, HCY - 3.0, 2.2, 0.9, 'rgba(255,240,224,.16)');
    ell(-0.1, HCY + 1.4, 0.55, 1.5, 'rgba(255,240,224,.20)');
    ell(0.0, HCY + 6.6, 1.2, 0.6, 'rgba(255,236,220,.16)');
    // 腮红
    ell(-RXH * 0.62, HCY + 2.1, 1.55, 0.95, FEM ? 'rgba(220,118,104,.22)' : 'rgba(180,104,76,.14)');
    ell(RXH * 0.62, HCY + 2.1, 1.55, 0.95, FEM ? 'rgba(220,118,104,.20)' : 'rgba(180,104,76,.12)');
    // 眼窝
    ell(-RXH * 0.45, HCY - 0.25, 1.6, 0.75, 'rgba(140,88,62,.11)');
    ell(RXH * 0.45, HCY - 0.25, 1.6, 0.75, 'rgba(140,88,62,.10)');
    // 下颌线阴影
    ctx.strokeStyle = 'rgba(120,72,48,.34)'; ctx.lineWidth = 0.7;
    ctx.beginPath(); ctx.moveTo(-RXH * 0.7, HCY + 4.4); ctx.quadraticCurveTo(-RXH * 0.44, HCY + RYH + 0.3, -0.4, HCY + RYH + 0.55); ctx.stroke();
    ctx.restore();
  };

  // 通用：正面脸型
  const faceFrontPath = () => {
    ctx.beginPath();
    if (FEM) {
      ctx.moveTo(-RXH, HCY - 2.6);
      ctx.bezierCurveTo(-RXH - 0.3, HCY + 0.6, -RXH + 0.4, HCY + 2.8, -RXH + 1.45, HCY + 4.4);
      ctx.quadraticCurveTo(-RXH + 2.2, HCY + RYH + 0.55, 0, HCY + RYH + 0.95);
      ctx.quadraticCurveTo(RXH - 2.2, HCY + RYH + 0.55, RXH - 1.45, HCY + 4.4);
      ctx.bezierCurveTo(RXH - 0.4, HCY + 2.8, RXH + 0.3, HCY + 0.6, RXH, HCY - 2.6);
      ctx.quadraticCurveTo(0, HCY - 5.0, -RXH, HCY - 2.6);
    } else {
      ctx.moveTo(-RXH, HCY - 2.6);
      ctx.quadraticCurveTo(-RXH - 0.25, HCY + 1.0, -RXH + 0.85, HCY + 3.8);
      ctx.quadraticCurveTo(-RXH + 1.95, HCY + RYH + 0.5, 0, HCY + RYH + 1.0);
      ctx.quadraticCurveTo(RXH - 1.95, HCY + RYH + 0.5, RXH - 0.85, HCY + 3.8);
      ctx.quadraticCurveTo(RXH + 0.25, HCY + 1.0, RXH, HCY - 2.6);
      ctx.quadraticCurveTo(0, HCY - 5.0, -RXH, HCY - 2.6);
    }
    ctx.closePath();
  };

  // ===================== 男 · 头部 =====================
  if (!FEM) {
    if (dir === 1) {
      // ---- 正面 ----
      // 耳朵
      for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.ellipse(s * (RXH + 0.35), HCY + 1.5, 1.15, 1.95, s * 0.12, 0, 6.2832); ink(SKIN_S, 0.9);
        ctx.strokeStyle = 'rgba(130,80,52,.6)'; ctx.lineWidth = 0.65;
        ctx.beginPath(); ctx.arc(s * (RXH + 0.3), HCY + 1.4, 0.62, s > 0 ? -1.2 : Math.PI - 0.5, s > 0 ? 1.2 : Math.PI + 0.5); ctx.stroke();
      }
      // 脸
      faceFrontPath(); ink(SKIN, 1.05);
      ctx.save(); faceFrontPath(); ctx.clip(); faceShadeFront(); ctx.restore();
      // 眼睛
      if (!blink) {
        eyeFront(-RXH * 0.45, HCY + 0.25, 1.75, 0.88, -1);
        eyeFront(RXH * 0.45, HCY + 0.25, 1.75, 0.88, 1);
      } else {
        ctx.strokeStyle = BROW; ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.moveTo(-RXH * 0.45 - 1.6, HCY + 0.3); ctx.quadraticCurveTo(-RXH * 0.45, HCY + 0.95, -RXH * 0.45 + 1.6, HCY + 0.3); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(RXH * 0.45 - 1.6, HCY + 0.3); ctx.quadraticCurveTo(RXH * 0.45, HCY + 0.95, RXH * 0.45 + 1.6, HCY + 0.3); ctx.stroke();
      }
      noseFront();
      mouthFront(eating);
      // 头发：凌乱黑色碎发（顶部蓬松外翘 + 短碎刘海，露出剑眉与眼睛）
      const hairBase = () => {
        ctx.beginPath();
        ctx.moveTo(-RXH - 0.9, HCY + 1.6);
        ctx.quadraticCurveTo(-RXH - 2.6, HCY - 1.4, -RXH - 2.2, HCY - 4.8);
        ctx.lineTo(-RXH - 3.1, HCY - 5.9); ctx.lineTo(-RXH - 1.8, HCY - 5.9);
        ctx.lineTo(-RXH - 1.7, HCY - 8.4);
        ctx.quadraticCurveTo(-3.8, HCY - RYH - 8.2, -0.6, HCY - RYH - 5.4);
        ctx.lineTo(1.0, HCY - RYH - 7.0); ctx.lineTo(2.2, HCY - RYH - 5.0);
        ctx.lineTo(4.8, HCY - RYH - 5.8); ctx.lineTo(4.4, HCY - RYH - 3.6);
        ctx.quadraticCurveTo(RXH + 2.4, HCY - 8.2, RXH + 1.9, HCY - 5.2);
        ctx.lineTo(RXH + 3.0, HCY - 4.5); ctx.lineTo(RXH + 2.2, HCY - 2.6);
        ctx.quadraticCurveTo(RXH + 2.4, HCY - 0.2, RXH + 0.9, HCY + 1.8);
        ctx.lineTo(RXH + 0.2, HCY - 2.2);
        ctx.quadraticCurveTo(RXH * 0.55, HCY - 4.6, 2.6, HCY - 4.9);
        ctx.quadraticCurveTo(0, HCY - 5.3, -2.6, HCY - 4.9);
        ctx.quadraticCurveTo(-RXH * 0.55, HCY - 4.5, -RXH - 0.2, HCY - 2.2);
        ctx.closePath();
      };
      hairBase(); ink(HAIR, 1.1);
      ctx.save(); hairBase(); ctx.clip();
      // 发丝亮部 / 暗纹
      hairWisp([[-5.6, HCY - 4.4], [-4.8, HCY - 7.6], [-1.6, HCY - 11.2], [1.6, HCY - 10.8]], HAIR_M, 1.25, 0.9);
      hairWisp([[-3.6, HCY - 8.2], [-1.6, HCY - 11.0], [1.4, HCY - 12.0], [4.2, HCY - 10.0]], HAIR_H, 0.95, 0.6);
      hairWisp([[2.6, HCY - 9.6], [4.6, HCY - 6.8], [5.6, HCY - 3.6]], HAIR_M, 1.15, 0.85);
      hairWisp([[-5.4, HCY - 3.2], [-5.8, HCY - 6.0], [-4.6, HCY - 8.4]], HAIR_M, 1.0, 0.8);
      ctx.restore();
      // 短碎刘海（发梢参差，止于眉毛上方）
      const spikes = [
        [[-4.9, HCY - 5.4], [-4.9, HCY - 3.4], [-4.1, HCY - 2.2], [-3.4, HCY - 3.6], [-3.0, HCY - 5.2]],
        [[-3.6, HCY - 5.6], [-3.2, HCY - 3.2], [-2.2, HCY - 1.5], [-1.5, HCY - 3.4], [-1.4, HCY - 5.3]],
        [[-1.8, HCY - 5.6], [-1.0, HCY - 3.6], [0.1, HCY - 2.5], [0.5, HCY - 4.0], [0.2, HCY - 5.4]],
        [[0.2, HCY - 5.6], [1.2, HCY - 3.4], [2.4, HCY - 1.3], [2.8, HCY - 3.6], [2.6, HCY - 5.3]],
        [[2.7, HCY - 5.4], [3.7, HCY - 3.6], [4.8, HCY - 1.9], [5.0, HCY - 3.8], [4.7, HCY - 5.2]],
      ];
      for (const sp of spikes) {
        ctx.beginPath(); ctx.moveTo(sp[0][0], sp[0][1]);
        ctx.quadraticCurveTo(sp[1][0], sp[1][1], sp[2][0], sp[2][1]);
        ctx.quadraticCurveTo(sp[3][0], sp[3][1], sp[4][0], sp[4][1]);
        ctx.closePath(); ink(HAIR, 0.85);
      }
      // 鬓角
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(s * (RXH + 0.55), HCY - 2.4); ctx.lineTo(s * (RXH - 0.05), HCY - 1.8);
        ctx.lineTo(s * (RXH - 0.05), HCY + 1.4); ctx.lineTo(s * (RXH + 0.5), HCY + 2.1);
        ctx.closePath(); ink(HAIR, 0.8);
      }
      // 刘海发丝高光
      hairWisp([[-4.2, HCY - 4.6], [-4.3, HCY - 3.4], [-4.1, HCY - 2.5]], HAIR_M, 0.85, 0.95);
      hairWisp([[-2.6, HCY - 4.8], [-2.4, HCY - 3.2], [-2.2, HCY - 1.9]], HAIR_M, 0.85, 0.9);
      hairWisp([[1.2, HCY - 4.8], [1.6, HCY - 3.2], [2.2, HCY - 1.7]], HAIR_M, 0.85, 0.9);
      hairWisp([[3.4, HCY - 4.6], [4.0, HCY - 3.4], [4.5, HCY - 2.3]], HAIR_M, 0.85, 0.9);
      hairWisp([[0.6, HCY - 8.6], [0.4, HCY - 6.4], [0.6, HCY - 5.0]], HAIR_H, 0.8, 0.45);
      browFront(-1); browFront(1);
    } else if (dir === 0) {
      // ---- 侧面（面朝 +x）----
      // 脸 / 侧脸轮廓
      ctx.beginPath();
      ctx.moveTo(RXH * 0.55, HCY - 3.6);
      ctx.quadraticCurveTo(RXH + 0.4, HCY - 3.0, RXH + 0.55, HCY - 1.6);      // 眉骨
      ctx.quadraticCurveTo(RXH + 0.55, HCY - 0.5, RXH + 1.1, HCY + 0.6);      // 鼻梁
      ctx.lineTo(RXH + 2.75, HCY + 2.0);                                      // 鼻尖
      ctx.quadraticCurveTo(RXH + 2.4, HCY + 2.6, RXH + 1.05, HCY + 2.65);     // 鼻底
      ctx.quadraticCurveTo(RXH + 1.5, HCY + 3.2, RXH + 1.45, HCY + 3.7);      // 上唇
      ctx.quadraticCurveTo(RXH + 1.1, HCY + 4.1, RXH + 1.35, HCY + 4.55);     // 唇缝
      ctx.quadraticCurveTo(RXH + 1.25, HCY + 5.3, RXH + 0.55, HCY + 5.9);     // 下唇 / 下巴沟
      ctx.quadraticCurveTo(RXH + 0.75, HCY + RYH + 0.2, 0.8, HCY + RYH + 0.55); // 下巴
      ctx.quadraticCurveTo(-1.2, HCY + RYH + 0.1, -2.6, HCY + 3.2);           // 下颌角
      ctx.quadraticCurveTo(-RXH * 0.9, HCY + 0.2, -RXH * 0.55, HCY - 2.8);
      ctx.closePath(); ink(SKIN, 1.0);
      ctx.save(); ctx.clip();
      // 侧脸暗部 / 受光
      let lg = ctx.createLinearGradient(-RXH, 0, RXH + 2.5, 0);
      lg.addColorStop(0, 'rgba(150,92,60,.34)'); lg.addColorStop(0.45, 'rgba(150,92,60,0)'); lg.addColorStop(1, 'rgba(255,236,216,.18)');
      ctx.fillStyle = lg; ctx.fillRect(-RXH - 2, HCY - 5, RXH * 2 + 8, RYH * 2 + 8);
      ell(RXH * 0.5, HCY + 2.2, 1.6, 0.9, 'rgba(180,104,76,.18)');
      // 下颌线阴影
      ctx.strokeStyle = 'rgba(120,72,48,.4)'; ctx.lineWidth = 0.75;
      ctx.beginPath(); ctx.moveTo(-1.2, HCY + 4.2); ctx.quadraticCurveTo(RXH * 0.2, HCY + 6.4, RXH * 0.6, HCY + 5.6); ctx.stroke();
      ctx.restore();
      // 耳朵
      ctx.beginPath(); ctx.ellipse(-1.5, HCY + 1.55, 1.2, 1.95, -0.14, 0, 6.2832); ink(SKIN_S, 0.9);
      ctx.strokeStyle = 'rgba(126,78,50,.65)'; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.moveTo(-1.2, HCY + 0.2); ctx.quadraticCurveTo(-2.2, HCY + 1.5, -1.3, HCY + 2.7); ctx.stroke();
      ctx.beginPath(); ctx.arc(-1.5, HCY + 1.6, 0.55, -1.2, 1.5); ctx.stroke();
      // 眼睛（侧面）
      if (!blink) {
        ctx.save(); ctx.translate(RXH * 0.62, HCY + 0.1);
        ctx.beginPath(); ctx.ellipse(0, 0, 1.15, 0.78, 0, 0, 6.2832); ctx.fillStyle = eyeCol; ctx.fill();
        ctx.save(); ctx.clip();
        ctx.beginPath(); ctx.arc(0.28, 0.05, 0.78, 0, 6.2832); ctx.fillStyle = IRIS; ctx.fill();
        ctx.beginPath(); ctx.arc(0.32, 0.05, 0.36, 0, 6.2832); ctx.fillStyle = '#1a0f09'; ctx.fill();
        ctx.beginPath(); ctx.arc(0.05, -0.22, 0.24, 0, 6.2832); ctx.fillStyle = 'rgba(255,252,244,.9)'; ctx.fill();
        ctx.fillStyle = 'rgba(60,34,22,.3)'; ctx.fillRect(-1.4, -1, 2.8, 0.45);
        ctx.restore();
        ctx.strokeStyle = BROW; ctx.lineWidth = 1.15;
        ctx.beginPath(); ctx.moveTo(-1.15, 0.25); ctx.quadraticCurveTo(0.1, -1.05, 1.25, -0.25); ctx.stroke();
        ctx.strokeStyle = 'rgba(96,60,42,.5)'; ctx.lineWidth = 0.65;
        ctx.beginPath(); ctx.moveTo(-0.8, 0.7); ctx.quadraticCurveTo(0.2, 1.02, 1.0, 0.62); ctx.stroke();
        ctx.restore();
      } else {
        ctx.strokeStyle = BROW; ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.moveTo(RXH * 0.62 - 1.2, HCY + 0.15); ctx.quadraticCurveTo(RXH * 0.62, HCY + 0.7, RXH * 0.62 + 1.2, HCY + 0.15); ctx.stroke();
      }
      // 眉毛（侧）
      ctx.strokeStyle = BROW; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(RXH * 0.2, HCY - 1.35); ctx.quadraticCurveTo(RXH * 0.62, HCY - 2.35, RXH + 0.15, HCY - 1.45); ctx.stroke();
      // 鼻孔 & 嘴
      ctx.strokeStyle = 'rgba(110,66,44,.68)'; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(RXH + 1.35, HCY + 2.6); ctx.quadraticCurveTo(RXH + 1.75, HCY + 2.3, RXH + 2.05, HCY + 2.3); ctx.stroke();
      ctx.strokeStyle = '#6a3d30'; ctx.lineWidth = 1.0;
      ctx.beginPath(); ctx.moveTo(RXH + 1.42, HCY + 4.15); ctx.quadraticCurveTo(RXH + 0.8, HCY + 4.25, RXH + 0.45, HCY + 4.1); ctx.stroke();
      ctx.strokeStyle = 'rgba(196,130,112,.55)'; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(RXH + 1.15, HCY + 4.62); ctx.quadraticCurveTo(RXH + 0.9, HCY + 4.85, RXH + 0.6, HCY + 4.75); ctx.stroke();
      // 头发：凌乱短发（顶部蓬松、后脑碎发、额前碎刘海）
      const hairSide = () => {
        ctx.beginPath();
        ctx.moveTo(RXH * 0.85, HCY - 2.4);
        ctx.quadraticCurveTo(RXH * 1.0, HCY - 4.8, RXH * 0.4, HCY - RYH - 1.6);
        ctx.lineTo(2.6, HCY - RYH - 3.8); ctx.lineTo(2.2, HCY - RYH - 2.4);
        ctx.lineTo(0.6, HCY - RYH - 4.6); ctx.lineTo(-0.8, HCY - RYH - 2.6);
        ctx.quadraticCurveTo(-RXH - 1.2, HCY - RYH - 1.0, -RXH - 2.2, HCY - 4.8);
        ctx.lineTo(-RXH - 3.2, HCY - 3.4); ctx.lineTo(-RXH - 2.2, HCY - 2.4);
        ctx.lineTo(-RXH - 3.0, HCY - 0.6); ctx.lineTo(-RXH - 1.6, HCY + 0.2);
        ctx.quadraticCurveTo(-RXH - 1.8, HCY + 2.2, -RXH - 0.4, HCY + 3.6);
        ctx.lineTo(-RXH + 0.4, HCY + 2.6); ctx.lineTo(-RXH + 0.2, HCY + 4.0);
        ctx.lineTo(-0.2, HCY + 2.0); ctx.lineTo(-1.2, HCY + 0.3); ctx.lineTo(-2.2, HCY - 1.8);
        ctx.quadraticCurveTo(-0.6, HCY - 3.8, RXH * 0.85, HCY - 2.4);
        ctx.closePath();
      };
      hairSide(); ink(HAIR, 1.1);
      ctx.save(); hairSide(); ctx.clip();
      hairWisp([[RXH * 0.6, HCY - 4.4], [0.8, HCY - 9.6], [-2.6, HCY - 9.8], [-RXH - 1.4, HCY - 5.4]], HAIR_M, 1.2, 0.9);
      hairWisp([[1.6, HCY - 8.4], [-1.0, HCY - 10.8], [-4.0, HCY - 8.0]], HAIR_H, 0.95, 0.6);
      hairWisp([[-3.4, HCY - 1.2], [-4.8, HCY + 0.6], [-4.8, HCY + 2.4]], HAIR_M, 1.0, 0.8);
      ctx.restore();
      // 额前碎刘海 + 鬓角
      const fsp = [
        [[RXH * 0.95, HCY - 4.6], [RXH + 0.9, HCY - 2.2], [RXH + 0.7, HCY - 0.2], [RXH * 0.45, HCY - 1.6], [RXH * 0.35, HCY - 4.4]],
        [[RXH * 0.5, HCY - 5.4], [RXH + 0.1, HCY - 3.0], [RXH + 0.25, HCY - 1.4], [RXH * 0.05, HCY - 3.2], [-0.2, HCY - 5.4]],
        [[0.4, HCY - 5.8], [0.4, HCY - 3.0], [0.8, HCY - 1.8], [0.0, HCY - 3.4], [-0.8, HCY - 5.2]],
      ];
      for (const sp of fsp) {
        ctx.beginPath(); ctx.moveTo(sp[0][0], sp[0][1]);
        ctx.quadraticCurveTo(sp[1][0], sp[1][1], sp[2][0], sp[2][1]);
        ctx.quadraticCurveTo(sp[3][0], sp[3][1], sp[4][0], sp[4][1]);
        ctx.closePath(); ink(HAIR, 0.85);
      }
      ctx.beginPath();
      ctx.moveTo(0.4, HCY - 2.2); ctx.lineTo(1.4, HCY - 2.6); ctx.lineTo(1.1, HCY + 0.9); ctx.lineTo(0.5, HCY + 1.8); ctx.closePath(); ink(HAIR, 0.8);
    } else {
      // ---- 背面 ----
      // 后颈
      ctx.beginPath(); ctx.moveTo(-2.6, HCY + RYH - 0.6); ctx.lineTo(2.6, HCY + RYH - 0.6);
      ctx.lineTo(3.4, SH_Y + 2.4); ctx.lineTo(-3.4, SH_Y + 2.4); ctx.closePath(); ink(SKIN_S, 0.85);
      // 耳朵
      for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.ellipse(s * (RXH + 0.4), HCY + 1.4, 1.1, 1.9, s * 0.1, 0, 6.2832); ink(SKIN_S, 0.9);
      }
      // 后脑短发（顶部蓬松 + 颈后碎发）
      const hairBack = () => {
        ctx.beginPath();
        ctx.moveTo(-RXH - 2.4, HCY - 0.8);
        ctx.lineTo(-RXH - 2.8, HCY - 2.8); ctx.lineTo(-RXH - 1.6, HCY - 2.8);
        ctx.quadraticCurveTo(-RXH - 1.8, HCY - 8.2, -1.4, HCY - RYH - 3.4);
        ctx.lineTo(0.2, HCY - RYH - 4.4); ctx.lineTo(1.0, HCY - RYH - 3.0);
        ctx.lineTo(3.2, HCY - RYH - 3.2); ctx.lineTo(3.4, HCY - RYH - 2.0);
        ctx.quadraticCurveTo(RXH + 1.8, HCY - 8.0, RXH + 1.8, HCY - 2.6);
        ctx.lineTo(RXH + 2.8, HCY - 2.0); ctx.lineTo(RXH + 2.2, HCY - 0.2);
        ctx.quadraticCurveTo(RXH + 2.2, HCY + 3.8, RXH + 0.8, HCY + 5.6);
        ctx.lineTo(RXH - 0.4, HCY + 4.4); ctx.lineTo(RXH - 0.2, HCY + 6.6);
        ctx.lineTo(1.4, HCY + 5.2); ctx.lineTo(0.4, HCY + 7.2); ctx.lineTo(-0.8, HCY + 5.4);
        ctx.lineTo(-2.2, HCY + 6.4); ctx.lineTo(-2.4, HCY + 4.6); ctx.lineTo(-RXH + 0.2, HCY + 5.4);
        ctx.quadraticCurveTo(-RXH - 2.2, HCY + 3.6, -RXH - 2.4, HCY - 0.8);
        ctx.closePath();
      };
      hairBack(); ink(HAIR, 1.1);
      ctx.save(); hairBack(); ctx.clip();
      hairWisp([[-4.8, HCY - 6.4], [-1.8, HCY - 10.4], [1.8, HCY - 10.6], [4.8, HCY - 6.6]], HAIR_M, 1.15, 0.9);
      hairWisp([[-3.4, HCY - 9.0], [-0.6, HCY - 11.2], [2.6, HCY - 9.4]], HAIR_H, 0.9, 0.55);
      hairWisp([[-4.6, HCY - 2.0], [-4.8, HCY + 2.0], [-3.8, HCY + 5.0]], HAIR_M, 1.0, 0.8);
      hairWisp([[4.4, HCY - 2.2], [4.8, HCY + 1.8], [3.6, HCY + 5.0]], HAIR_M, 1.0, 0.8);
      hairWisp([[-1.4, HCY - 5.0], [-0.8, HCY + 0.0], [-1.4, HCY + 5.2]], HAIR_M, 1.0, 0.7);
      ctx.restore();
    }
  }

  // ===================== 女 · 头部 =====================
  if (FEM) {
    if (dir === 1) {
      // ---- 正面 ----
      // 后层头发（在脸后面：微卷蓬松，垂到肩线）
      const backHair = () => {
        ctx.beginPath();
        ctx.moveTo(0.2, HCY - RYH - 3.6);
        ctx.bezierCurveTo(-RXH - 1.2, HCY - RYH - 3.2, -RXH - 3.4, HCY - 4.2, -RXH - 3.1, HCY + 0.8 + swayHead * 0.15);
        ctx.bezierCurveTo(-RXH - 3.9, HCY + 3.4, -RXH - 2.4, HCY + 4.8, -RXH - 3.0 + swayHead * 0.3, HCY + 7.2);
        ctx.bezierCurveTo(-RXH - 3.6 + swayHead * 0.45, HCY + 9.8, -RXH - 1.8 + swayHead * 0.45, HCY + 12.0, -RXH + 0.2 + swayHead * 0.35, HCY + 11.2);
        ctx.quadraticCurveTo(-1.8 + swayHead * 0.25, HCY + 13.2, -0.2 + swayHead * 0.25, HCY + 11.4);
        ctx.quadraticCurveTo(1.6 + swayHead * 0.25, HCY + 13.4, RXH - 0.4 + swayHead * 0.35, HCY + 11.2);
        ctx.bezierCurveTo(RXH + 1.8 + swayHead * 0.45, HCY + 12.0, RXH + 3.6 + swayHead * 0.45, HCY + 9.8, RXH + 3.0 + swayHead * 0.3, HCY + 7.2);
        ctx.bezierCurveTo(RXH + 2.4, HCY + 4.8, RXH + 3.9, HCY + 3.4, RXH + 3.1, HCY + 0.8 + swayHead * 0.15);
        ctx.bezierCurveTo(RXH + 3.4, HCY - 4.2, RXH + 1.2, HCY - RYH - 3.2, 0.2, HCY - RYH - 3.6);
        ctx.closePath();
      };
      backHair(); ink(HAIR, 1.1);
      ctx.save(); backHair(); ctx.clip();
      // 发量明暗：两侧波浪 & 发尾高光
      let hg = ctx.createLinearGradient(-RXH - 3.9, 0, RXH + 3.9, 0);
      hg.addColorStop(0, 'rgba(20,9,5,.55)'); hg.addColorStop(0.25, 'rgba(20,9,5,0)'); hg.addColorStop(0.75, 'rgba(255,190,120,.14)'); hg.addColorStop(1, 'rgba(20,9,5,.42)');
      ctx.fillStyle = hg; ctx.fillRect(-RXH - 5, HCY - 11, RXH * 2 + 10, 28);
      // 波浪发束
      hairWisp([[-RXH - 2.2, HCY - 2.0], [-RXH - 3.4, HCY + 2.6], [-RXH - 1.8, HCY + 6.2], [-RXH - 2.4 + swayHead * 0.4, HCY + 10.6]], HAIR_M, 1.5, 0.9);
      hairWisp([[-RXH - 0.8, HCY + 1.0], [-RXH - 2.0, HCY + 4.8], [-RXH - 0.4, HCY + 8.4], [-RXH + 0.6 + swayHead * 0.3, HCY + 11.4]], HAIR_H, 1.0, 0.55);
      hairWisp([[RXH + 2.2, HCY - 2.0], [RXH + 3.4, HCY + 2.6], [RXH + 1.8, HCY + 6.2], [RXH + 2.4 + swayHead * 0.4, HCY + 10.6]], HAIR_M, 1.5, 0.9);
      hairWisp([[RXH + 0.8, HCY + 1.0], [RXH + 2.0, HCY + 4.8], [RXH + 0.4, HCY + 8.4], [RXH - 0.6 + swayHead * 0.3, HCY + 11.4]], HAIR_H, 1.0, 0.55);
      hairWisp([[-2.6, HCY + 6.2], [-2.0, HCY + 9.0], [-2.8 + swayHead * 0.3, HCY + 11.8]], HAIR_M, 1.2, 0.8);
      hairWisp([[2.6, HCY + 6.2], [2.0, HCY + 9.0], [2.8 + swayHead * 0.3, HCY + 11.8]], HAIR_M, 1.2, 0.8);
      ctx.restore();
      // 耳朵（被头发遮住大半，只露耳垂 + 小耳环）
      for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.ellipse(s * (RXH + 0.15), HCY + 2.9, 0.7, 1.2, 0, 0, 6.2832); ink(SKIN_S, 0.8);
        ctx.beginPath(); ctx.arc(s * (RXH + 0.2), HCY + 4.0, 0.5, 0, 6.2832); ctx.strokeStyle = '#d6d2c8'; ctx.lineWidth = 0.75; ctx.stroke();
      }
      // 脸
      faceFrontPath(); ink(SKIN, 1.0);
      ctx.save(); faceFrontPath(); ctx.clip(); faceShadeFront(); ctx.restore();
      // 眼睛大而柔和
      if (!blink) {
        eyeFront(-RXH * 0.46, HCY + 0.35, 2.12, 1.18, -1);
        eyeFront(RXH * 0.46, HCY + 0.35, 2.12, 1.18, 1);
      } else {
        ctx.strokeStyle = BROW; ctx.lineWidth = 1.0;
        ctx.beginPath(); ctx.moveTo(-RXH * 0.46 - 1.7, HCY + 0.4); ctx.quadraticCurveTo(-RXH * 0.46, HCY + 1.1, -RXH * 0.46 + 1.7, HCY + 0.4); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(RXH * 0.46 - 1.7, HCY + 0.4); ctx.quadraticCurveTo(RXH * 0.46, HCY + 1.1, RXH * 0.46 + 1.7, HCY + 0.4); ctx.stroke();
      }
      noseFront();
      mouthFront(eating);
      // 前层头发：中分 + 八字刘海（只压额头两侧与太阳穴，露出整张脸）
      for (const s of [-1, 1]) {
        // 帘状刘海：从发缝扫向太阳穴外侧
        ctx.beginPath();
        ctx.moveTo(0.3, HCY - RYH - 3.0);
        ctx.quadraticCurveTo(s * 2.0, HCY - RYH - 2.4, s * (RXH + 1.2), HCY - 3.8);
        ctx.quadraticCurveTo(s * (RXH + 2.6), HCY - 1.2, s * (RXH + 2.7), HCY + 2.0 + swayHead * 0.15);
        ctx.quadraticCurveTo(s * (RXH + 2.7), HCY + 5.2, s * (RXH + 1.7) + swayHead * 0.3, HCY + 7.4);
        ctx.quadraticCurveTo(s * (RXH + 1.2), HCY + 4.6, s * (RXH + 1.4), HCY + 1.2);
        ctx.quadraticCurveTo(s * (RXH + 1.6), HCY - 1.6, s * 3.15, HCY - 4.15);
        ctx.quadraticCurveTo(s * 1.7, HCY - 5.0, 0.3, HCY - RYH - 3.0);
        ctx.closePath(); ink(HAIR, 1.0);
        // 发束高光 / 暗纹
        hairWisp([[s * 1.2, HCY - RYH - 1.4], [s * 3.4, HCY - 4.6], [s * 4.9, HCY - 1.2], [s * 4.4, HCY + 4.4]], HAIR_M, 1.25, 0.95);
        hairWisp([[s * 2.6, HCY - 6.2], [s * 4.6, HCY - 3.2], [s * 5.5, HCY + 1.2], [s * 4.9, HCY + 5.6]], HAIR_H, 0.9, 0.55);
        hairWisp([[s * 3.6, HCY - 2.0], [s * 4.8, HCY + 2.4], [s * 4.2 + swayHead * 0.2, HCY + 6.2]], HAIR_D, 0.9, 0.65);
        // 脸颊外侧垂下的微卷长发束（贴着脸颊外缘，不遮挡五官）
        ctx.beginPath();
        ctx.moveTo(s * (RXH + 1.2), HCY - 1.2);
        ctx.quadraticCurveTo(s * (RXH + 2.2), HCY + 1.8, s * (RXH + 0.6), HCY + 4.6);
        ctx.quadraticCurveTo(s * (RXH + 1.4), HCY + 7.6 + swayHead * 0.2, s * (RXH + 0.2) + swayHead * 0.3, HCY + 10.2);
        ctx.quadraticCurveTo(s * (RXH - 0.2), HCY + 6.8, s * (RXH + 0.2), HCY + 3.8);
        ctx.quadraticCurveTo(s * (RXH + 0.4), HCY + 1.4, s * (RXH + 0.5), HCY - 1.4);
        ctx.closePath(); ink(HAIR, 0.9);
        hairWisp([[s * (RXH + 0.9), HCY + 0.2], [s * (RXH + 1.2), HCY + 3.4], [s * (RXH + 0.5) + swayHead * 0.2, HCY + 7.4]], HAIR_M, 0.95, 0.9);
      }
      // 额头碎发丝（从发缝垂下的两缕）
      ctx.strokeStyle = HAIR; ctx.lineWidth = 0.85;
      ctx.beginPath(); ctx.moveTo(0.6, HCY - RYH - 1.6); ctx.quadraticCurveTo(-0.6, HCY - 2.8, -1.6, HCY - 0.8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0.9, HCY - RYH - 1.4); ctx.quadraticCurveTo(1.8, HCY - 2.6, 2.8, HCY - 0.5); ctx.stroke();
      // 发缝 & 头顶高光
      seg(0.3, HCY - RYH - 3.0, 0.6, HCY - RYH + 0.4, HAIR_D, 1.15);
      hairWisp([[-3.0, HCY - RYH + 0.6], [-1.6, HCY - RYH - 1.4], [0.2, HCY - RYH - 2.6]], HAIR_H, 1.0, 0.62);
      hairWisp([[1.0, HCY - RYH - 2.4], [2.8, HCY - RYH - 1.2], [4.2, HCY - RYH + 1.0]], HAIR_M, 1.1, 0.8);
      browFront(-1); browFront(1);
    } else if (dir === 0) {
      // ---- 侧面（面朝 +x）----
      // 后层大波浪头发（在脸后面）
      const hairSideBack = () => {
        ctx.beginPath();
        ctx.moveTo(0.6, HCY - RYH - 3.8);
        ctx.bezierCurveTo(-RXH - 2.2, HCY - RYH - 3.0, -RXH - 4.6, HCY - 3.0, -RXH - 4.2, HCY + 2.0);
        ctx.bezierCurveTo(-RXH - 5.0, HCY + 5.2, -RXH - 2.4, HCY + 6.2, -RXH - 3.4 + swayHead * 0.35, HCY + 9.2);
        ctx.bezierCurveTo(-RXH - 4.2 + swayHead * 0.5, HCY + 12.0, -RXH - 0.6 + swayHead * 0.5, HCY + 13.8, RXH * 0.4 + swayHead * 0.3, HCY + 11.8);
        ctx.quadraticCurveTo(RXH * 0.9 + swayHead * 0.3, HCY + 10.2, RXH * 0.7, HCY + 7.0);
        ctx.quadraticCurveTo(1.0, HCY + 2.0, 1.8, HCY - RYH + 0.6);
        ctx.quadraticCurveTo(1.6, HCY - RYH - 2.6, 0.6, HCY - RYH - 3.8);
        ctx.closePath();
      };
      hairSideBack(); ink(HAIR, 1.1);
      ctx.save(); hairSideBack(); ctx.clip();
      let hgs = ctx.createLinearGradient(-RXH - 4.5, 0, 6, 0);
      hgs.addColorStop(0, 'rgba(20,9,5,.5)'); hgs.addColorStop(0.4, 'rgba(20,9,5,0)'); hgs.addColorStop(1, 'rgba(255,190,120,.14)');
      ctx.fillStyle = hgs; ctx.fillRect(-RXH - 6, HCY - 12, 20, 30);
      hairWisp([[-1.6, HCY - 4.4], [-RXH - 2.0, HCY + 0.6], [-RXH - 0.6, HCY + 5.4], [-RXH - 1.8 + swayHead * 0.4, HCY + 10.4]], HAIR_M, 1.5, 0.9);
      hairWisp([[-3.0, HCY - 1.0], [-RXH - 3.4, HCY + 3.4], [-RXH - 2.0, HCY + 8.2]], HAIR_H, 1.0, 0.5);
      hairWisp([[-2.8, HCY + 1.2], [-3.6, HCY + 4.8], [-2.4 + swayHead * 0.4, HCY + 9.4]], HAIR_D, 1.0, 0.65);
      hairWisp([[-0.6, HCY + 2.4], [-1.2, HCY + 6.2], [0.2 + swayHead * 0.3, HCY + 10.0]], HAIR_H, 0.9, 0.5);
      ctx.restore();
      // 脸 / 侧脸轮廓
      ctx.beginPath();
      ctx.moveTo(RXH * 0.6, HCY - 3.2);
      ctx.quadraticCurveTo(RXH + 0.35, HCY - 2.9, RXH + 0.5, HCY - 1.5);
      ctx.quadraticCurveTo(RXH + 0.45, HCY - 0.4, RXH + 0.85, HCY + 0.7);
      ctx.quadraticCurveTo(RXH + 1.45, HCY + 1.5, RXH + 2.25, HCY + 2.05);
      ctx.quadraticCurveTo(RXH + 2.05, HCY + 2.55, RXH + 0.9, HCY + 2.6);
      ctx.quadraticCurveTo(RXH + 1.35, HCY + 3.15, RXH + 1.28, HCY + 3.65);
      ctx.quadraticCurveTo(RXH + 0.95, HCY + 4.0, RXH + 1.18, HCY + 4.5);
      ctx.quadraticCurveTo(RXH + 1.05, HCY + 5.25, RXH + 0.45, HCY + 5.75);
      ctx.quadraticCurveTo(RXH + 0.6, HCY + RYH + 0.1, 0.55, HCY + RYH + 0.45);
      ctx.quadraticCurveTo(-1.4, HCY + RYH + 0.05, -2.5, HCY + 3.0);
      ctx.quadraticCurveTo(-RXH * 0.85, HCY + 0.2, -RXH * 0.5, HCY - 2.6);
      ctx.closePath(); ink(SKIN, 1.0);
      ctx.save(); ctx.clip();
      lg = ctx.createLinearGradient(-RXH, 0, RXH + 2.3, 0);
      lg.addColorStop(0, 'rgba(150,92,60,.32)'); lg.addColorStop(0.5, 'rgba(150,92,60,0)'); lg.addColorStop(1, 'rgba(255,236,216,.18)');
      ctx.fillStyle = lg; ctx.fillRect(-RXH - 2, HCY - 5, RXH * 2 + 8, RYH * 2 + 8);
      ell(RXH * 0.48, HCY + 2.3, 1.5, 0.85, 'rgba(220,118,104,.24)');
      ctx.restore();
      // 耳朵 + 耳环（部分被头发盖住）
      ctx.beginPath(); ctx.ellipse(-1.35, HCY + 1.5, 0.85, 1.5, -0.12, 0, 6.2832); ink(SKIN_S, 0.8);
      ctx.beginPath(); ctx.arc(-1.3, HCY + 3.05, 0.45, 0, 6.2832); ctx.strokeStyle = '#d6d2c8'; ctx.lineWidth = 0.75; ctx.stroke();
      // 眼睛（侧面）
      if (!blink) {
        ctx.save(); ctx.translate(RXH * 0.56, HCY + 0.2);
        ctx.beginPath(); ctx.ellipse(0, 0, 1.28, 0.92, 0, 0, 6.2832); ctx.fillStyle = eyeCol; ctx.fill();
        ctx.save(); ctx.clip();
        ctx.beginPath(); ctx.arc(0.28, 0.05, 0.9, 0, 6.2832); ctx.fillStyle = IRIS; ctx.fill();
        ctx.beginPath(); ctx.arc(0.32, 0.05, 0.42, 0, 6.2832); ctx.fillStyle = '#1a0f09'; ctx.fill();
        ctx.beginPath(); ctx.arc(0.0, -0.26, 0.3, 0, 6.2832); ctx.fillStyle = 'rgba(255,252,244,.92)'; ctx.fill();
        ctx.fillStyle = 'rgba(60,34,22,.3)'; ctx.fillRect(-1.5, -1.1, 3.0, 0.5);
        ctx.restore();
        ctx.strokeStyle = BROW; ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.moveTo(-1.3, 0.3); ctx.quadraticCurveTo(0.1, -1.2, 1.42, -0.35); ctx.stroke();
        ctx.lineWidth = 0.75;
        ctx.beginPath(); ctx.moveTo(1.25, -0.42); ctx.lineTo(1.8, -0.82); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(1.05, -0.68); ctx.lineTo(1.5, -1.15); ctx.stroke();
        ctx.strokeStyle = 'rgba(120,74,54,.55)'; ctx.lineWidth = 0.65;
        ctx.beginPath(); ctx.moveTo(-0.9, 0.8); ctx.quadraticCurveTo(0.2, 1.16, 1.1, 0.72); ctx.stroke();
        ctx.restore();
      } else {
        ctx.strokeStyle = BROW; ctx.lineWidth = 1.0;
        ctx.beginPath(); ctx.moveTo(RXH * 0.56 - 1.3, HCY + 0.25); ctx.quadraticCurveTo(RXH * 0.56, HCY + 0.85, RXH * 0.56 + 1.3, HCY + 0.25); ctx.stroke();
      }
      // 眉毛（细弯）
      ctx.strokeStyle = BROW; ctx.lineWidth = 1.05;
      ctx.beginPath(); ctx.moveTo(RXH * 0.18, HCY - 1.35); ctx.quadraticCurveTo(RXH * 0.58, HCY - 2.35, RXH + 0.1, HCY - 1.45); ctx.stroke();
      // 鼻孔 & 唇
      ctx.strokeStyle = 'rgba(110,66,44,.65)'; ctx.lineWidth = 0.75;
      ctx.beginPath(); ctx.moveTo(RXH + 1.2, HCY + 2.55); ctx.quadraticCurveTo(RXH + 1.55, HCY + 2.3, RXH + 1.8, HCY + 2.3); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(RXH + 1.24, HCY + 4.15); ctx.quadraticCurveTo(RXH + 0.7, HCY + 4.0, RXH + 0.35, HCY + 4.2);
      ctx.quadraticCurveTo(RXH + 0.95, HCY + 4.5, RXH + 1.24, HCY + 4.15); ctx.closePath();
      ctx.fillStyle = '#c17a70'; ctx.fill(); ctx.strokeStyle = '#8b4d47'; ctx.lineWidth = 0.6; ctx.stroke();
      ctx.strokeStyle = '#8b4d47'; ctx.lineWidth = 0.75;
      ctx.beginPath(); ctx.moveTo(RXH + 1.25, HCY + 4.18); ctx.quadraticCurveTo(RXH + 0.75, HCY + 4.3, RXH + 0.35, HCY + 4.2); ctx.stroke();
      // 前层头发：中分刘海 + 侧边微卷发束
      const bangSide = () => {
        ctx.beginPath();
        ctx.moveTo(0.6, HCY - RYH - 3.8);
        ctx.quadraticCurveTo(3.2, HCY - RYH - 2.6, RXH + 0.8, HCY - 3.8);
        ctx.quadraticCurveTo(RXH + 1.5, HCY - 1.8, RXH + 0.75, HCY + 0.2);
        ctx.quadraticCurveTo(RXH + 0.25, HCY + 1.4, RXH - 0.15, HCY + 1.9);
        ctx.quadraticCurveTo(RXH * 0.72, HCY - 0.4, RXH * 0.86, HCY - 2.2);
        ctx.quadraticCurveTo(1.0, HCY - 4.6, 0.6, HCY - RYH - 3.8);
        ctx.closePath(); ink(HAIR, 1.0);
      };
      bangSide();
      hairWisp([[1.4, HCY - RYH - 1.8], [RXH * 0.9, HCY - 3.4], [RXH + 0.9, HCY - 0.6], [RXH + 0.7, HCY + 1.6]], HAIR_M, 1.2, 0.9);
      hairWisp([[2.4, HCY - RYH + 0.2], [RXH + 0.9, HCY - 2.0], [RXH + 1.1, HCY + 0.2]], HAIR_H, 0.9, 0.55);
      // 脸侧垂下的微卷长发束（在肩前）
      const lockSide = () => {
        ctx.beginPath();
        ctx.moveTo(0.2, HCY - 0.2);
        ctx.quadraticCurveTo(1.0, HCY + 3.4, 0.0, HCY + 6.0);
        ctx.quadraticCurveTo(-1.2, HCY + 8.4 + swayHead * 0.2, -0.4 + swayHead * 0.3, HCY + 10.8);
        ctx.quadraticCurveTo(0.6 + swayHead * 0.3, HCY + 9.2, 0.6, HCY + 7.0);
        ctx.quadraticCurveTo(1.4, HCY + 4.0, 1.0, HCY + 1.0);
        ctx.closePath(); ink(HAIR, 0.85);
      };
      lockSide();
      hairWisp([[0.6, HCY + 1.2], [0.8, HCY + 4.4], [0.0, HCY + 7.2], [0.0 + swayHead * 0.2, HCY + 9.6]], HAIR_M, 0.95, 0.85);
      // 发缝
      seg(0.6, HCY - RYH - 3.8, 1.6, HCY - RYH - 0.2, HAIR_D, 1.05);
      // 耳侧 / 后脑高光
      hairWisp([[-1.6, HCY - 7.4], [-3.0, HCY - 4.6], [-4.0, HCY - 0.8]], HAIR_H, 0.95, 0.55);
    } else {
      // ---- 背面 ----
      // 后颈 + 肩头皮肤
      ctx.beginPath(); ctx.moveTo(-2.2, HCY + RYH - 0.4); ctx.lineTo(2.2, HCY + RYH - 0.4);
      ctx.lineTo(3.2, SH_Y + 2.6); ctx.quadraticCurveTo(0, SH_Y + 3.6, -3.2, SH_Y + 2.6); ctx.closePath(); ink(SKIN, 0.85);
      ctx.save(); ctx.clip(); ctx.fillStyle = 'rgba(150,92,60,.28)'; ctx.fillRect(-4, HCY + RYH - 0.4, 8, 2.4); ctx.restore();
      // 后脑大波浪（覆盖后颈与肩头）
      const hairBack = () => {
        ctx.beginPath();
        ctx.moveTo(0.2, HCY - RYH - 4.0);
        ctx.bezierCurveTo(-RXH - 1.8, HCY - RYH - 3.6, -RXH - 4.4, HCY - 4.0, -RXH - 4.0, HCY + 1.2 + swayHead * 0.2);
        ctx.bezierCurveTo(-RXH - 4.8, HCY + 4.4, -RXH - 2.8, HCY + 5.4, -RXH - 3.6 + swayHead * 0.35, HCY + 8.4);
        ctx.bezierCurveTo(-RXH - 4.2 + swayHead * 0.5, HCY + 11.2, -RXH - 1.8 + swayHead * 0.5, HCY + 13.4, -RXH + 0.4 + swayHead * 0.4, HCY + 12.0);
        ctx.quadraticCurveTo(-2.2 + swayHead * 0.3, HCY + 14.8, -0.8 + swayHead * 0.3, HCY + 12.4);
        ctx.quadraticCurveTo(0.6 + swayHead * 0.3, HCY + 14.6, 1.8 + swayHead * 0.3, HCY + 12.2);
        ctx.quadraticCurveTo(3.4 + swayHead * 0.3, HCY + 14.4, RXH - 0.4 + swayHead * 0.4, HCY + 12.0);
        ctx.bezierCurveTo(RXH + 1.8 + swayHead * 0.5, HCY + 13.4, RXH + 4.2 + swayHead * 0.5, HCY + 11.2, RXH + 3.6 + swayHead * 0.35, HCY + 8.4);
        ctx.bezierCurveTo(RXH + 2.8, HCY + 5.6, RXH + 4.8, HCY + 4.4, RXH + 4.0, HCY + 1.2 + swayHead * 0.2);
        ctx.bezierCurveTo(RXH + 4.4, HCY - 4.0, RXH + 1.8, HCY - RYH - 3.6, 0.2, HCY - RYH - 4.0);
        ctx.closePath();
      };
      hairBack(); ink(HAIR, 1.1);
      ctx.save(); hairBack(); ctx.clip();
      let hgb = ctx.createLinearGradient(-RXH - 4.5, 0, RXH + 4.5, 0);
      hgb.addColorStop(0, 'rgba(20,9,5,.5)'); hgb.addColorStop(0.25, 'rgba(20,9,5,0)'); hgb.addColorStop(0.75, 'rgba(255,190,120,.14)'); hgb.addColorStop(1, 'rgba(20,9,5,.42)');
      ctx.fillStyle = hgb; ctx.fillRect(-RXH - 5, HCY - 12, RXH * 2 + 10, 30);
      // 发缝
      seg(0.3, HCY - RYH - 3.4, 0.3, HCY - 1.6, HAIR_D, 1.25);
      // 波浪发束
      hairWisp([[-3.4, HCY - 6.6], [-3.0, HCY - 2.0], [-3.8, HCY + 2.8], [-2.8, HCY + 8.0], [-3.2 + swayHead * 0.4, HCY + 11.8]], HAIR_M, 1.5, 0.9);
      hairWisp([[-1.6, HCY - 1.4], [-2.4, HCY + 3.0], [-1.2, HCY + 7.6], [-1.4 + swayHead * 0.3, HCY + 12.0]], HAIR_H, 1.05, 0.55);
      hairWisp([[3.4, HCY - 6.6], [3.0, HCY - 2.0], [3.8, HCY + 2.8], [2.8, HCY + 8.0], [3.2 + swayHead * 0.4, HCY + 11.8]], HAIR_M, 1.5, 0.9);
      hairWisp([[1.6, HCY - 1.4], [2.4, HCY + 3.0], [1.2, HCY + 7.6], [1.4 + swayHead * 0.3, HCY + 12.0]], HAIR_H, 1.05, 0.55);
      hairWisp([[-0.2, HCY + 1.0], [0.6, HCY + 5.2], [-0.2 + swayHead * 0.3, HCY + 10.8]], HAIR_M, 1.2, 0.8);
      hairWisp([[-3.8, HCY - 5.8], [-1.8, HCY - 9.4], [1.8, HCY - 9.8], [4.2, HCY - 6.0]], HAIR_H, 1.0, 0.5);
      ctx.restore();
    }
  }

  ctx.restore();   // 结束头部缩放

  // 手臂：正面 / 背面两只都画在最上层；侧面只画近侧（远侧手臂已提前画在躯干后）
  const armF = armDraw(1, modeF, true);
  if (dir !== 0) armDraw(-1, modeB, true);
  ctx.restore();   // 结束躯干组

  // ---- 手部局部坐标 → 世界坐标 ----
  const toW = (h) => [hipX + h[0] * Math.cos(rot) - h[1] * Math.sin(rot), hipY + h[0] * Math.sin(rot) + h[1] * Math.cos(rot)];

  // ---- 手里拿的工具 / 食物 ----
  const drawHeldTool = (hw, ang, wid) => {
    ctx.save(); ctx.translate(hw[0], hw[1]); ctx.rotate(ang);
    if (wid === 'spear' || wid === 'iron_spear' || wid === 'gold_spear') {
      const tipGold = wid === 'gold_spear';
      ctx.strokeStyle = OUTC; ctx.lineWidth = 3.8; ctx.beginPath(); ctx.moveTo(0, 11); ctx.lineTo(0, -43); ctx.stroke();
      ctx.strokeStyle = tipGold ? '#c79a3c' : wid === 'iron_spear' ? '#87939c' : '#b9a56a'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(0, 11); ctx.lineTo(0, -43); ctx.stroke();
      ctx.strokeStyle = 'rgba(80,62,32,.65)'; ctx.lineWidth = 1.1;
      for (const ly of [-28, -15, -2]) { ctx.beginPath(); ctx.moveTo(-2, ly); ctx.lineTo(2, ly); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(-4.2, -41); ctx.lineTo(0, -55); ctx.lineTo(4.2, -41); ctx.closePath();
      ctx.fillStyle = tipGold ? '#ffd45a' : wid === 'iron_spear' ? '#cfd8df' : '#d9d8ca'; ctx.fill(); ctx.strokeStyle = OUTC; ctx.lineWidth = 1.8; ctx.stroke();
      if (tipGold) { ctx.beginPath(); ctx.moveTo(-1.2, -43); ctx.lineTo(0, -52); ctx.strokeStyle = 'rgba(255,250,210,.9)'; ctx.lineWidth = 1.2; ctx.stroke(); }
    } else if (wid === 'knife') {
      ctx.strokeStyle = OUTC; ctx.lineWidth = 4.2; ctx.beginPath(); ctx.moveTo(0, 5); ctx.lineTo(0, -7); ctx.stroke();
      ctx.strokeStyle = '#7a4a28'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(0, 5); ctx.lineTo(0, -7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-2.4, -7); ctx.quadraticCurveTo(-2.6, -16, 0, -25); ctx.quadraticCurveTo(3.0, -15, 2.4, -7); ctx.closePath();
      ctx.fillStyle = '#d5dae0'; ctx.fill(); ctx.strokeStyle = OUTC; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.0; ctx.beginPath(); ctx.moveTo(-0.8, -9); ctx.lineTo(-0.4, -19); ctx.stroke();
    } else if (wid === 'torch') {
      ctx.strokeStyle = OUTC; ctx.lineWidth = 4.4; ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(0, -17); ctx.stroke();
      ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(0, -17); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, -21, 3.0, 4.8, 0, 0, 6.2832); ctx.fillStyle = '#f0a23c'; ctx.fill();
      ctx.beginPath(); ctx.ellipse(0, -23, 1.5, 2.6, 0, 0, 6.2832); ctx.fillStyle = '#ffe58a'; ctx.fill();
    } else if (wid === 'pick' || wid === 'iron_pick' || wid === 'gold_pick') {
      ctx.strokeStyle = OUTC; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, 7); ctx.lineTo(0, -22); ctx.stroke();
      ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 3.0; ctx.beginPath(); ctx.moveTo(0, 7); ctx.lineTo(0, -22); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-9, -20); ctx.quadraticCurveTo(0, -27, 9, -20); ctx.strokeStyle = OUTC; ctx.lineWidth = 5; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-9, -20); ctx.quadraticCurveTo(0, -27, 9, -20); ctx.strokeStyle = wid === 'gold_pick' ? '#ffd45a' : wid === 'iron_pick' ? '#8fa0ab' : '#c2c4ba'; ctx.lineWidth = 3.0; ctx.stroke();
    } else {
      ctx.strokeStyle = OUTC; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, 7); ctx.lineTo(0, -22); ctx.stroke();
      ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 3.0; ctx.beginPath(); ctx.moveTo(0, 7); ctx.lineTo(0, -22); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-2, -22); ctx.quadraticCurveTo(12, -24, 13, -13); ctx.quadraticCurveTo(6, -14, -2, -12); ctx.closePath();
      ctx.fillStyle = wid === 'gold_axe' ? '#ffd45a' : wid === 'iron_axe' ? '#aeb9c2' : '#cdd2d8'; ctx.fill(); ctx.strokeStyle = OUTC; ctx.lineWidth = 2.0; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(4, -20); ctx.quadraticCurveTo(10, -20, 10.6, -15); ctx.strokeStyle = wid === 'gold_axe' ? 'rgba(255,252,220,.95)' : 'rgba(255,255,255,.65)'; ctx.lineWidth = 1.3; ctx.stroke();
    }
    ctx.restore();
  };
  if (kind === 'chop' && toolA !== null) {
    const hw = toW([armF[0], armF[1]]);
    const axeReady = hasAxe(), pickReady = !axeReady && hasPick();
    const toolId = pickReady
      ? (has('gold_pick') ? 'gold_pick' : has('iron_pick') ? 'iron_pick' : 'pick')
      : (has('gold_axe') ? 'gold_axe' : has('iron_axe') ? 'iron_axe' : 'axe');
    drawHeldTool(hw, toolA + lean, toolId);
  }
  if (stKind === 'hand' && handExt > 0.04) {
    const wid = currentWeaponId();
    if (wid !== 'fist') {
      const hw = toW([armF[0], armF[1]]);
      drawHeldTool(hw, -0.55 + handExt * 1.95 + lean, wid);
    }
  }
  if (eating) {
    const hw = toW([armF[0], armF[1]]);
    ctx.save(); ctx.translate(hw[0] + (dir === 0 ? 1.5 : 1), hw[1] - 2.4); ctx.rotate(0.3);
    ctx.beginPath(); ctx.ellipse(0, 0, 4.2, 3.4, 0, 0, 6.2832); ink('#d9a05a', 0.9);
    ell(-1.2, -1.2, 1.5, 0.9, 'rgba(255,232,190,.65)');
    circ(2.1, -1.1, 1.3, '#c07f3e');
    ctx.restore();
  }
  ctx.restore();

  // ---- 奔跑时脚后扬尘 ----
  if (running) {
    for (let i = 0; i < 3; i++) {
      const t = ((p.anim * 2.6 + i * 0.37) % 1);
      for (const s of (dir === 0 ? [-1] : [-1, 1])) {
        const dx0 = dir === 0 ? -p.face * (8 + t * 18) : s * (7 + t * 12);
        circ(sx + dx0 + Math.sin(i * 2.1) * 2.4, sy - 1.4 - t * 4.2, 2.0 + t * 3.2, `rgba(226,210,176,${0.3 * (1 - t)})`);
      }
    }
  }
}

/* =========================================================
 * 空击拖影 / 扬尘（屏幕坐标，画在角色之后）
 *   J 手击：面前一道弧形拳风；K 踢腿：腿高的弧光 + 脚边尘土；命中动物时偏金色
 * ========================================================= */
function drawStrikeFx(p, sx, sy) {
  const st = p.strike;
  if (!st || st.t >= st.dur) return;
  const u = clamp(st.t / st.dur, 0, 1);
  const k = Math.sin(clamp((u - 0.22) / 0.54, 0, 1) * Math.PI);
  if (k <= 0.025) return;
  const kick = st.type === 'kick';
  let fx = 0, fy = 1;
  if (p.dirv === -1) { fx = 0; fy = -1; }
  else if (p.dirv === 1) { fx = 0; fy = 1; }
  else { fx = p.face < 0 ? -1 : 1; fy = 0; }
  const reach = kick ? 36 : 30;
  const cyBase = sy - (kick ? 26 : 38) + fy * 14;
  const cx = sx + fx * reach * 0.66 - fx * 8;
  const cy = cyBase - fy * 8;
  const ang = Math.atan2(fy, fx);
  ctx.save();
  ctx.lineCap = 'round';
  // 先画一层淡墨色底，浅色沙滩 / 亮天空上也能看清拳风
  ctx.strokeStyle = `rgba(38,32,24,${0.2 * k})`;
  ctx.lineWidth = 6.0;
  ctx.beginPath();
  ctx.arc(cx, cy, 21 + 6 * k, ang - 1.0, ang + 1.0);
  ctx.stroke();
  ctx.strokeStyle = st.hit ? `rgba(255,224,140,${0.88 * k})` : `rgba(255,248,228,${0.72 * k})`;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(cx, cy, 21 + 6 * k, ang - 1.0, ang + 1.0);
  ctx.stroke();
  ctx.strokeStyle = st.hit ? `rgba(255,238,185,${0.46 * k})` : `rgba(255,250,235,${0.38 * k})`;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy, 28 + 5 * k, ang - 0.78, ang + 0.78);
  ctx.stroke();
  // 两道短速度线，强调“打空”也有风压
  ctx.strokeStyle = `rgba(255,250,235,${0.55 * k})`;
  ctx.lineWidth = 1.8;
  for (const s of [-0.42, 0.42]) {
    const a2 = ang + s;
    const r0 = 15 + 5 * k, r1 = 25 + 8 * k;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a2) * r0, cy + Math.sin(a2) * r0);
    ctx.lineTo(cx + Math.cos(a2) * r1, cy + Math.sin(a2) * r1);
    ctx.stroke();
  }
  if (kick) {
    // 脚边尘土
    for (let i = 0; i < 3; i++) {
      const tt = (u * 3 + i * 0.33) % 1;
      const dx0 = fx * (14 + tt * 20) + (fy === 0 ? 0 : (i - 1) * 6);
      const dy0 = fy * (8 + tt * 10) + (fx === 0 ? 0 : (i - 1) * 3);
      ctx.fillStyle = `rgba(232,216,180,${0.36 * (1 - tt) * k})`;
      ctx.beginPath(); ctx.arc(sx + dx0, sy - 1 + dy0 * 0.35, 2.0 + tt * 3.2, 0, 6.2832); ctx.fill();
    }
  }
  ctx.restore();
}