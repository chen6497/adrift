/* ---------- 主角 v0.24：漫画厚涂风 · 成年修长比例 · 三向视图 · 两段 IK 步态 · 走 / 跑 · 男 / 女两套形象 ----------
 * 美术参考：用户提供的男女主角图 + AI 三视图设定稿（同一套造型的正面 / 侧面 / 背面细节）。
 * 建模要点：
 *   1) 比例：约 6 头身，肩窄腰细腿长，头小肩线自然，不再是 Q 版大头短腿；
 *   2) 服装分层建模：男「旧衬衫敞开 + 背心 + 工装裤 + 军靴」；女「高领无袖背心 + 系腰皮夹克 + 工装裤 + 军靴」；
 *   3) 布料：主色块 + 受光面 + 暗部色带 + 褶皱 / 缝线 / 口袋 / 扣子 / 泥渍，四肢仍画成整条收腰轮廓（关节无缝）；
 *   4) 动作：走 / 跑（腿有摆幅与提膝、手有前后摆、躯干前倾、衣摆头发跟摆）、砍伐 / 摇树 / 蹲采 / 烹饪、J 手击 / K 脚踢。
 */
function drawPlayerAt(sx, sy, p, time) {
  const FEM = p.gender === 'f';
  const dir = p.dirv === undefined ? 0 : p.dirv;   // 0 侧面 / 1 正面 / -1 背面
  const moving = !!p.moving;
  const ph = p.anim * 11;
  const amp = p.ampS === undefined ? (moving ? 1 : 0) : p.ampS;   // 步幅（0 站立 → 1 走 → 1.56 跑）
  const amp1 = Math.min(1.25, amp);
  const sw = moving ? Math.sin(ph) * Math.min(1, amp) : 0;
  const at = p.action && p.action.o ? p.action.o.t : '';
  let kind = '';
  if (at) {
    if (at === 'tree' || at === 'bamboo' || at === 'rock' || at === 'cave') kind = 'chop';
    else if (at === 'palm') kind = 'shake';
    else if (at === 'campfire' || at === 'stove') kind = 'cook';
    else kind = 'crouch';
  }
  // v0.23 空击动作：J 手击（出拳 / 持械挥击）、K 踢腿；持续采集动作优先，不叠加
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
  let lean = 0, crouch = 0, toolA = null, modeF = 'rest', modeB = 'rest', g = null;
  if (kind === 'chop') { crouch = 3; lean = 0.08 + sinT * 0.035; toolA = -2.4 + (sinT * 0.5 + 0.5) * 2.8; modeF = 'up'; }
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

  // ---------- 配色（参考图：男旧灰蓝衬衫 / 脏米白背心 / 橄榄棕工装裤 / 棕军靴；女黑高领背心 / 系腰皮衣 / 黑工装裤 / 黑军靴） ----------
  const OUTC = '#2b1d16';
  const SOFT = 'rgba(43,29,22,.48)';
  const SKIN = FEM ? '#f7cfab' : '#e7b387';
  const SKIN_S = FEM ? '#dca17c' : '#c58c5e';
  const SKIN_H = FEM ? '#fff0df' : '#f8d8b6';
  const SKIN_FAR = FEM ? '#e4b38f' : '#cf9a6e';
  const HAIR = FEM ? '#4c2d1c' : '#19181d';
  const HAIR_M = FEM ? '#784a2a' : '#302e3a';
  const HAIR_H = FEM ? '#b37b47' : '#555169';
  const BROW = FEM ? '#5b3721' : '#1d140e';
  const IRIS = FEM ? '#704526' : '#5a3c22';
  const IRIS_L = FEM ? '#c28c4e' : '#a1723c';
  const LIP = '#c56c63', LIP_S = '#964642', LIP_H = '#f1b4ac';
  // 男装
  const SHIRT = '#8789a0', SHIRT_S = '#5f6178', SHIRT_H = '#b6b8cb', SHIRT_D = '#404258';
  const TANK = '#ece1cb', TANK_S = '#c6b699', TANK_D = '#9d8d70';
  const PANT = '#6f6747', PANT_S = '#4a452f', PANT_H = '#918762', PANT_D = '#35311f';
  const PANT_FAR = '#5b553b', PANT_FAR_S = '#3d3928', PANT_FAR_H = '#797150';
  const BOOT = '#755134', BOOT_S = '#4a2f1c', BOOT_D = '#2c1a10', BOOT_H = '#ad8258', LACE = '#d8ba8f';
  // 女装
  const TOP = '#23232b', TOP_S = '#0f0f15', TOP_H = '#4d5064';
  const JKT = '#1c1c23', JKT_S = '#0b0b10', JKT_H = '#5d6076', JKT_M = '#343646';
  const FPANT = '#202028', FPANT_S = '#0c0c12', FPANT_H = '#3d4052';
  const FBOOT = '#18181f', FBOOT_S = '#09090d', FBOOT_H = '#565a70', FLACE = '#7c8097';

  // ---------- 骨架 ----------
  const L_TH = 25.2, L_SH = 24.8;             // 大腿 / 小腿
  const L_UA = 13.6, L_FA = 13.9;             // 上臂 / 前臂
  const ANK_Y = -4.4;                          // 脚踝离地
  const HIP0 = -54.0;                          // 站立髋高
  const SH_Y = -27.4;                          // 肩（躯干局部坐标）
  const RXH = FEM ? 6.1 : 6.3, RYH = FEM ? 6.9 : 7.1;
  const KS = 0.82;
  const HCY = SH_Y - 2.4 - RYH * 0.92;         // 头心
  const TW = FEM ? 7.4 : 8.9;                  // 肩 / 胸半宽
  const HW = FEM ? 5.9 : 7.1;                  // 腰半宽
  const HPW = FEM ? 8.5 : 8.2;                 // 胯半宽
  const SHX = FEM ? 8.2 : 9.4;                 // 正 / 背面肩关节 X
  const SHX_N = FEM ? 0.1 : 0.2;               // 侧面近侧肩 X
  const SHX_F = FEM ? -2.0 : -2.2;             // 侧面远侧肩 X
  const HIP_X = FEM ? 4.6 : 4.7;
  const ANK_X = FEM ? 5.0 : 5.4;
  const FS = FEM ? 0.70 : 0.77;                // 脚的大小
  const bobAmp = FEM ? 0.88 : 1;
  const headXform = () => { ctx.translate(0, SH_Y - 1.0); ctx.scale(KS, KS); ctx.translate(0, -(SH_Y - 1.0)); };

  const bob = moving ? Math.abs(Math.sin(ph - 0.35)) * (running ? 3.1 : 1.65) * amp1 * bobAmp : Math.sin(time * 1.6) * 0.45 * bobAmp;
  const hipY = HIP0 + crouch * 0.62 + bob * 0.55;
  const hipSway = (dir !== 0 && moving) ? Math.sin(ph) * (FEM ? 1.15 : 0.85) : 0;
  const hipX = dir === 0 ? 0 : hipSway;
  const swayH = moving ? Math.sin(ph * 0.9 + 0.6) * (running ? 2.8 : 1.4) * amp1 : Math.sin(time * 1.3) * 0.55;
  const swayCloth = moving ? Math.sin(ph * 2 + 0.4) * (running ? 2.1 : 0.9) * amp1 : Math.sin(time * 1.7) * 0.35;

  // ---------- 通用工具 ----------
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
  // 收腰肢体：整条轮廓，先描边后填色，再沿背光侧铺一条暗部色带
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
  // 软褶 / 缝线
  const fold = (x1, y1, cx, cy, x2, y2, col, w, a) => {
    ctx.save(); ctx.globalAlpha = a === undefined ? 0.8 : a;
    ctx.strokeStyle = col; ctx.lineWidth = w || 1.0; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(cx, cy, x2, y2); ctx.stroke();
    ctx.restore();
  };
  const stitch = (x1, y1, x2, y2, col, w, dash) => {
    ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = w || 0.8; ctx.setLineDash(dash || [1.4, 1.6]); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.restore();
  };
  const dab = (x, y, rx, ry, col, rot) => { ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, 6.2832); ctx.fill(); ctx.restore(); };
  // 沿躯干轮廓铺一层暗部 / 受光（clip 后画柔和色带）
  const vshade = (path, x0, x1, col, a) => {
    ctx.save(); path(); ctx.clip();
    const g = ctx.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = a === undefined ? 1 : a; ctx.fillStyle = g; ctx.fillRect(x0 - 2, -40, Math.abs(x1 - x0) + 4, 64);
    ctx.restore();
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
      const kax = 2.2 + (12.5 - 2.2) * kickCh + (31.0 - 12.5) * kickExt;
      const kay = ANK_Y - 25.5 * kickCh + 7.5 * kickExt;
      legs.push({ R: IK(0, hipY, kax, kay, L_TH, L_SH, -1), dx: 1, far: false, rot: -0.12 - 0.5 * kickExt });
    } else {
      const A = 11.8 * amp, LH = 6.6 * amp;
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
    const LH2 = 5.8 * amp;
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
        const hx = hipX + dx * HIP_X, ax = hipX + dx * ANK_X + (moving ? Math.sin(phi) * 0.45 : 0), ay = ANK_Y - lift;
        const kx = (hx + ax) / 2 + dx * (running ? 1.5 : 0.45), ky = (hipY + ay) / 2 - lift * 0.24;
        legs.push({ R: { kx, ky, ax, ay }, dx, far: false, rot: 0 });
      }
    }
  }

  // ---------- 军靴（侧面：鞋面 + 鞋头 + 鞋底 + 系带；正面 / 背面：圆鞋尖 + 鞋底） ----------
  const drawFoot = (ax, ay, L, far) => {
    const c = FEM ? (far ? '#121218' : FBOOT) : (far ? '#5b3d25' : BOOT);
    const cd = FEM ? FBOOT_S : (far ? '#2f1c11' : BOOT_D);
    const ch = FEM ? (far ? '#33354a' : FBOOT_H) : (far ? '#7d5c3c' : BOOT_H);
    const lc = FEM ? (far ? '#4e5064' : FLACE) : (far ? '#a58b68' : LACE);
    ctx.save(); ctx.translate(ax, ay + 1.3); ctx.rotate(L.rot); ctx.scale(FS, FS);
    if (dir === 0) {
      // 靴筒口 / 鞋帮
      ctx.beginPath();
      ctx.moveTo(-4.2, -4.0);
      ctx.quadraticCurveTo(-5.0, -6.2, -1.0, -5.8);
      ctx.quadraticCurveTo(3.6, -5.0, 7.4, -1.8);
      ctx.quadraticCurveTo(10.2, -0.2, 10.4, 1.6);
      ctx.quadraticCurveTo(10.4, 2.8, 9.0, 2.9);
      ctx.lineTo(-4.6, 2.9);
      ctx.quadraticCurveTo(-5.2, -0.4, -4.2, -4.0);
      ctx.closePath(); ink(c, 0.95);
      // 鞋头受光
      ctx.save(); ctx.clip();
      ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.moveTo(-5, 3); ctx.lineTo(11, 3); ctx.lineTo(11, -1); ctx.quadraticCurveTo(2, -2.6, -5, -1.6); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = far ? 'rgba(160,132,104,.28)' : ch; ctx.lineWidth = 1.25; ctx.beginPath(); ctx.moveTo(2.4, -2.8); ctx.quadraticCurveTo(6.6, -2.2, 8.8, 0.1); ctx.stroke();
      ctx.restore();
      // 鞋带
      if (!far) {
        ctx.strokeStyle = lc; ctx.lineWidth = 0.95;
        for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(0.1 + k * 1.35, -4.7 + k * 1.15); ctx.lineTo(2.7 + k * 1.35, -4.1 + k * 1.15); ctx.stroke(); }
        ctx.beginPath(); ctx.moveTo(-0.6, -4.9); ctx.lineTo(-2.0, -6.6); ctx.moveTo(-0.2, -4.9); ctx.lineTo(-1.2, -6.8); ctx.stroke();
      }
      // 鞋底 + 鞋跟
      ctx.beginPath(); ctx.moveTo(-4.9, 2.2); ctx.lineTo(10.3, 2.2); ctx.quadraticCurveTo(11.0, 3.0, 10.0, 4.0); ctx.lineTo(2.2, 4.0); ctx.lineTo(1.2, 3.5); ctx.lineTo(-4.9, 3.5); ctx.closePath(); ink(cd, 0.85);
      ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(-4.2, 2.6); ctx.lineTo(9.8, 2.6); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.ellipse(L.dx * 0.55, 0.9, 4.2, 2.9, 0, 0, 6.2832); ink(c, 0.95);
      if (!far) {
        ctx.beginPath(); ctx.ellipse(L.dx * 0.55 - 0.75, 0.1, 2.2, 1.3, 0, Math.PI, Math.PI * 1.78); ctx.strokeStyle = ch; ctx.lineWidth = 0.95; ctx.stroke();
        // 正面鞋带 / 鞋舌
        ctx.strokeStyle = lc; ctx.lineWidth = 0.85; ctx.beginPath(); ctx.moveTo(L.dx * 0.55 - 1.1, -0.7); ctx.lineTo(L.dx * 0.55 + 0.1, 0.4); ctx.moveTo(L.dx * 0.55 + 1.1, -0.7); ctx.lineTo(L.dx * 0.55 - 0.1, 0.4); ctx.stroke();
      }
      ctx.beginPath(); ctx.ellipse(L.dx * 0.55, 2.5, 4.3, 1.5, 0, 0, 6.2832); ink(cd, 0.8);
    }
    ctx.restore();
  };

  const drawLeg = (L) => {
    const { kx, ky, ax, ay } = L.R;
    const hx = dir === 0 ? 0 : hipX + L.dx * HIP_X, hy = hipY + 1.2;
    const far = dir === 0 && L.far;
    const bootC = FEM ? (far ? '#121218' : FBOOT) : (far ? '#5b3d25' : BOOT);
    const bootS = FEM ? FBOOT_S : (far ? '#2f1c11' : BOOT_D);
    const bootH = FEM ? (far ? '#33354a' : FBOOT_H) : (far ? '#7d5c3c' : BOOT_H);
    const laceC = FEM ? (far ? '#4e5064' : FLACE) : (far ? '#a58b68' : LACE);
    const cx = kx + (ax - kx) * 0.74, cy = ky + (ay - ky) * 0.74;
    // 工装裤主轮廓
    let base, sh, hi, lw0;
    if (FEM) { base = far ? '#14141a' : FPANT; sh = far ? '#08080c' : FPANT_S; hi = far ? '#262835' : FPANT_H; lw0 = [8.2, 6.7, 5.9]; }
    else { base = far ? PANT_FAR : PANT; sh = far ? PANT_FAR_S : PANT_S; hi = far ? PANT_FAR_H : PANT_H; lw0 = [8.9, 7.5, 6.5]; }
    limb([[hx, hy], [kx, ky], [cx, cy]], lw0, base, sh, 1.1);
    if (!far) {
      if (FEM) {
        // 大腿外侧工装口袋 / 缝线 / 膝褶
        if (dir === 0) {
          const [nx2, ny2] = perp(hx, hy, kx, ky);
          ctx.save(); ctx.translate(hx + (kx - hx) * 0.44 + nx2 * 2.9, hy + (ky - hy) * 0.44 + ny2 * 2.9); ctx.rotate(Math.atan2(ky - hy, kx - hx) - 0.05);
          ctx.fillStyle = hi; ctx.strokeStyle = sh; ctx.lineWidth = 1.0; ctx.beginPath(); ctx.roundRect(-2.2, -3.0, 4.4, 6.0, 0.8); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(-2.2, -1.4); ctx.lineTo(2.2, -1.4); ctx.stroke(); ctx.restore();
        } else {
          const px = L.dx * (HIP_X + 2.9), py = hy + (ky - hy) * 0.42;
          ctx.fillStyle = hi; ctx.beginPath(); ctx.roundRect(px - 2.1, py - 2.8, 4.2, 5.6, 0.8); ctx.fill();
          ctx.strokeStyle = sh; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(px - 2.1, py - 1.1); ctx.lineTo(px + 2.1, py - 1.1); ctx.stroke();
          circ(px, py - 1.1, 0.55, sh, null, 0);
        }
        fold(kx - 1.5, ky + 0.7, kx, ky + 1.5, kx + 1.3, ky + 0.4, sh, 1.05, 0.9);
        fold(hx + (kx - hx) * 0.18, hy + (ky - hy) * 0.18, hx + (kx - hx) * 0.34 + 1.2, hy + (ky - hy) * 0.34, hx + (kx - hx) * 0.52, hy + (ky - hy) * 0.52, hi, 0.95, 0.7);
        line(cx - 1.6, cy - 0.6, cx + 1.7, cy - 0.9, hi, 1.25);
      } else {
        // 泥渍 / 磨旧 / 口袋 / 膝褶 / 裤脚堆叠
        dab(hx + (kx - hx) * 0.36 + 1.0, hy + (ky - hy) * 0.36, 2.7, 1.35, 'rgba(170,150,104,.34)', 0.35);
        dab(hx + (kx - hx) * 0.68 - 0.9, hy + (ky - hy) * 0.68, 2.2, 1.1, 'rgba(49,44,28,.36)', -0.3);
        dab(kx + 0.8, ky + 3.6, 2.0, 1.0, 'rgba(160,140,98,.28)', 0.2);
        if (dir === 0) {
          const [nx2, ny2] = perp(hx, hy, kx, ky);
          ctx.save(); ctx.translate(hx + (kx - hx) * 0.43 + nx2 * 3.1, hy + (ky - hy) * 0.43 + ny2 * 3.1); ctx.rotate(Math.atan2(ky - hy, kx - hx) - 0.05);
          ctx.fillStyle = hi; ctx.strokeStyle = sh; ctx.lineWidth = 1.0; ctx.beginPath(); ctx.roundRect(-2.4, -3.1, 4.8, 6.2, 0.8); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(-2.4, -1.4); ctx.lineTo(2.4, -1.4); ctx.stroke(); ctx.restore();
        } else {
          const px = L.dx * (HIP_X + 3.2), py = hy + (ky - hy) * 0.42;
          ctx.fillStyle = hi; ctx.beginPath(); ctx.roundRect(px - 2.4, py - 3.0, 4.8, 6.0, 0.8); ctx.fill();
          ctx.strokeStyle = sh; ctx.lineWidth = 0.95; ctx.beginPath(); ctx.moveTo(px - 2.4, py - 1.2); ctx.lineTo(px + 2.4, py - 1.2); ctx.stroke();
          circ(px, py - 1.2, 0.6, sh, null, 0);
        }
        fold(kx - 1.7, ky + 0.8, kx, ky + 1.6, kx + 1.4, ky + 0.4, sh, 1.1, 0.9);
        fold(hx + (kx - hx) * 0.16, hy + (ky - hy) * 0.16, hx + (kx - hx) * 0.36 + 1.4, hy + (ky - hy) * 0.36, hx + (kx - hx) * 0.56, hy + (ky - hy) * 0.56, hi, 1.0, 0.7);
        line(cx - 1.8, cy - 0.7, cx + 1.9, cy - 1.0, hi, 1.3);
      }
    }
    // 裤脚收边 + 靴筒 + 鞋
    const [nx, ny] = perp(kx, ky, cx, cy);
    const cuffW = FEM ? 2.9 : 3.2;
    line(cx - nx * cuffW, cy - ny * cuffW, cx + nx * cuffW, cy + ny * cuffW, far ? sh : hi, 1.9);
    const shaftW0 = FEM ? 5.8 : 6.6, shaftW1 = FEM ? 5.2 : 5.9;
    const scx = cx + (ax - cx) * 0.10, scy = cy + (ay - cy) * 0.10;
    limb([[scx, scy], [ax, ay + 1.0]], [shaftW0, shaftW1], bootC, bootS, 1.08);
    if (!far) {
      line(scx + (ax - scx) * 0.22 + 1.9, scy + (ay - scy) * 0.22, ax + 1.6, ay - 0.8, bootH, 1.15);
      // 靴筒系带
      for (let k = 0; k < 3; k++) {
        const t = 0.32 + k * 0.22;
        line(scx + (ax - scx) * t - 1.5, scy + (ay - scy) * t, scx + (ax - scx) * t + 1.5, scy + (ay - scy) * t - 0.35, laceC, 0.9);
      }
      // 靴口折边
      fold(scx - 1.6, scy - 0.4, scx, scy + 0.9, scx + 1.7, scy - 0.2, bootH, 1.0, 0.6);
    }
    drawFoot(ax, ay, L, far);
  };
  legs.forEach(drawLeg);

  // ---- 手臂目标点（躯干局部坐标） ----
  const restArmX = (dx, side) => side ? (dx > 0 ? 1.8 : -2.4) : dx * (HPW + (FEM ? 0.45 : 0.55));
  const armTarget = (dx, mode, side) => {
    if (mode === 'punch') {
      const windP = side ? [-3.2, -13.6] : [dx * (TW - 3.0), -10.8];
      const restP = [restArmX(dx, side), 3.2];
      const extP = side ? [26.5, -23.6] : (dir === 1 ? [dx * (TW - 2.8), -17.0] : [dx * (TW - 1.8), -36.0]);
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
      if (side) return [dx > 0 ? 6.4 : 0.4, dx > 0 ? -14.4 : -10.8];
      return [dx * (TW - 2.6), -11.2];
    }
    if (mode === 'swing') {
      if (side) {
        const ar = dx < 0 ? sw : -sw;
        if (dx > 0) {
          if (running) return [1.6 + ar * 12.8, 3.0 - Math.abs(ar) * 6.0 - 1.6];
          return [1.8 + ar * 8.0, 3.0 - Math.abs(ar) * 2.6];
        }
        if (running) return [-2.4 + ar * 11.6, 2.2 - Math.abs(ar) * 5.4 - 1.2];
        return [-2.4 + ar * 7.2, 2.2 - Math.abs(ar) * 2.2];
      }
      const ar = dx > 0 ? -sw : sw;
      const bx = restArmX(dx, false);
      if (running) return [bx + dx * ar * 0.5, 3.2 + ar * 9.0 - 1.4];
      return [bx + dx * ar * 0.3, 3.2 + ar * 4.6];
    }
    if (side) {
      if (mode === 'up') return [dx * 1.2 + 2.2 + sinT * 1.0, -46.5 + sinT * 2.4];
      if (mode === 'shake') return [8.4 + sinT * 0.6, -19.0 + sinT * 3.0];
      if (mode === 'mouth') return [5.2, HCY + 7.4 + Math.sin(time * 24) * 1.0];
      if (mode === 'reach') return [13.6, 5.2 - sinT * 2.2];
      if (mode === 'fwd') return [13.8, -11.5 + sinT * 1.8];
      return [restArmX(dx, true), 3.2];
    }
    if (mode === 'up') return [dx * (SHX + 1.2), -46.0 + sinT * 2.8];
    if (mode === 'shake') return [dx * 5.2, -19.0 + dx * sinT * 3.0];
    if (mode === 'mouth') return [dx * 1.2, HCY + 7.8 + Math.sin(time * 24) * 1.0];
    if (mode === 'reach') return [dx * 7.4, 5.6 - sinT * 2.0];
    if (mode === 'fwd') return [dx * 7.2, -10.4 + sinT * 1.8];
    return [restArmX(dx, false), 3.2];
  };
  // 手：手掌 + 并拢手指 + 拇指（不再是一个圆球）
  const handShape = (x, y, rx, ry, cS, rot, far) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, 6.2832); ctx.fillStyle = cS; ctx.fill();
    ctx.strokeStyle = OUTC; ctx.lineWidth = 1.0; ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0.12, Math.PI - 0.12); ctx.stroke();
    // 手指并拢的指缝
    ctx.strokeStyle = 'rgba(64,38,24,.55)'; ctx.lineWidth = 0.65;
    for (const k of [-0.45, 0.0, 0.45]) {
      ctx.beginPath(); ctx.moveTo(k * rx * 0.7, ry * 0.25); ctx.lineTo(k * rx * 0.8, ry * 0.95); ctx.stroke();
    }
    // 拇指
    ctx.beginPath(); ctx.ellipse(-rx * 0.78, -ry * 0.15, rx * 0.42, ry * 0.36, -0.5, 0, 6.2832); ctx.fillStyle = cS; ctx.fill();
    ctx.strokeStyle = OUTC; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.ellipse(-rx * 0.78, -ry * 0.15, rx * 0.42, ry * 0.36, -0.5, Math.PI * 0.6, Math.PI * 1.7); ctx.stroke();
    ctx.restore();
  };
  const armDraw = (dx, mode, front) => {
    const side = dir === 0;
    const hand = armTarget(dx, mode, side);
    const shx = side ? (dx > 0 ? (FEM ? -0.6 : 0.0) : SHX_F) : dx * (TW - (FEM ? 1.5 : 1.9)), shy = SH_Y + 4.2;
    const R = IK(shx, shy, hand[0], hand[1], L_UA, L_FA, side ? 1 : -dx);
    const cS = front ? SKIN : SKIN_FAR;
    const fl = Math.hypot(R.ax - R.kx, R.ay - R.ky) || 1, ux = (R.ax - R.kx) / fl, uy = (R.ay - R.ky) / fl;
    const wx = R.kx + (R.ax - R.kx) * 0.80, wy = R.ky + (R.ay - R.ky) * 0.80;
    const fa = Math.atan2(uy, ux) - 1.5708;
    const handScale = (mode === 'punch') ? (dir === 1 ? 1 + 0.72 * handExt : dir === -1 ? 1 + 0.28 * handExt : 1.0) : 1;
    if (FEM) {
      // 裸露手臂：细长、三角肌处略宽
      limb([[shx, shy], [R.kx, R.ky], [wx, wy]], [4.2, 3.7, 3.1], cS, front ? SKIN_S : 'rgba(120,72,46,.32)', 1.0, true);
      // 手腕黑色缠带（参考图）
      const t0 = 0.58, t1 = 0.86;
      limb([[R.kx + (R.ax - R.kx) * t0, R.ky + (R.ay - R.ky) * t0], [R.kx + (R.ax - R.kx) * t1, R.ky + (R.ay - R.ky) * t1]], [4.7, 4.3], front ? '#23232d' : '#13131a', '#08080c', 0.85);
      const lx = R.kx + (R.ax - R.kx) * 0.68, ly = R.ky + (R.ay - R.ky) * 0.68;
      const [pnx, pny] = perp(R.kx, R.ky, R.ax, R.ay);
      line(lx - pnx * 1.5 + ux * 0.8, ly - pny * 1.5 + uy * 0.8, lx + pnx * 1.5 + ux * 0.8, ly + pny * 1.5 + uy * 0.8, front ? '#5c6078' : '#2c2e3e', 0.85);
      // 手指露出的半指手套腕边
      line(R.ax - ux * 1.0 - pnx * 1.6, R.ay - uy * 1.0 - pny * 1.6, R.ax - ux * 1.0 + pnx * 1.6, R.ay - uy * 1.0 + pny * 1.6, '#0c0c12', 1.3);
      handShape(R.ax + ux * 0.9, R.ay + uy * 0.9, 1.65 * handScale, 2.55 * handScale, cS, fa, !front);
    } else {
      const cSh = front ? SHIRT : SHIRT_S;
      const tx = shx + (R.kx - shx) * 0.72, ty = shy + (R.ky - shy) * 0.72;
      // 整条手臂：手下垂时露出小臂肌肉线条
      limb([[shx, shy], [R.kx, R.ky], [wx, wy]], [5.0, 4.5, 3.7], cS, front ? SKIN_S : 'rgba(120,72,46,.36)', 1.0, true);
      handShape(R.ax + ux * 1.0, R.ay + uy * 1.0, 1.9 * handScale, 2.95 * handScale, cS, fa, !front);
      // 卷起的旧衬衫袖子：肩到手肘，袖口用折叠圆角袖边收口（避免圆球感）
      const mx = shx + (R.kx - shx) * 0.86, my = shy + (R.ky - shy) * 0.86;
      limb([[shx, shy], [mx, my]], [5.35, 4.95], cSh, front ? SHIRT_S : 'rgba(40,36,48,.45)', 1.06, true);
      const [nx, ny] = perp(shx, shy, mx, my);
      const cx = shx + (R.kx - shx) * 0.87, cy = shy + (R.ky - shy) * 0.87;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.atan2(R.ky - shy, R.kx - shx));
      ctx.beginPath(); ctx.roundRect(-1.45, -2.85, 2.9, 5.7, 0.95); ink(front ? SHIRT_H : SHIRT_S, 1.0);
      ctx.strokeStyle = front ? SHIRT_S : '#2f2b3a'; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(-0.2, -2.1); ctx.lineTo(-0.85, 0); ctx.lineTo(-0.2, 2.1); ctx.stroke();
      ctx.restore();
      // 袖褶
      fold(shx + (R.kx - shx) * 0.24, shy + (R.ky - shy) * 0.24 + 1.4, shx + (R.kx - shx) * 0.44, shy + (R.ky - shy) * 0.44, shx + (R.kx - shx) * 0.62, shy + (R.ky - shy) * 0.62, SHIRT_D, 0.9, 0.6);
      fold(shx - nx * 2.4 + (R.kx - shx) * 0.16, shy - ny * 2.4 + (R.ky - shy) * 0.16, shx - nx * 1.2 + (R.kx - shx) * 0.34, shy - ny * 1.2 + (R.ky - shy) * 0.34, shx + (R.kx - shx) * 0.48 - nx * 2.6, shy + (R.ky - shy) * 0.48 - ny * 2.6, SHIRT_H, 0.95, 0.6);
      // 袖口污渍
      dab(cx + nx * 1.6, cy + ny * 1.6, 1.5, 0.8, 'rgba(186,170,148,.3)', 0.4);
    }
    return R;
  };

  // ================= 躯干组（髋为原点，随前倾旋转） =================
  ctx.save();
  ctx.translate(hipX, hipY);
  const rot = lean * (dir === 0 ? 1 : 0.55);
  ctx.rotate(rot);

  // 侧面：远侧手臂在躯干之后（先画，被身体挡住）
  if (dir === 0) armDraw(-1, modeB, false);

  // 躯干轮廓函数（局部坐标；dir=1/ -1 用 TW / HW，dir=0 侧面朝右）
  const topY = SH_Y + 1.8;          // 肩线上沿 ≈ -25.6
  const waistY = -5.4;              // 腰线
  const torsoPath = () => {
    ctx.beginPath();
    if (dir === 0) {
      ctx.moveTo(-5.2, topY + 0.8);
      ctx.quadraticCurveTo(-1.4, topY - 1.3, 3.0, topY + 0.2);
      ctx.quadraticCurveTo(6.3, topY + 2.4, 7.2, -19.4);
      ctx.quadraticCurveTo(7.9, -14.6, 6.0, -10.0);
      ctx.quadraticCurveTo(5.3, -7.2, 5.8, waistY);
      ctx.lineTo(-5.6, waistY);
      ctx.quadraticCurveTo(-6.7, -12.5, -6.3, -17.5);
      ctx.quadraticCurveTo(-6.0, -22.8, -5.2, topY + 0.8);
    } else {
      ctx.moveTo(-2.3, topY - 1.5);
      ctx.quadraticCurveTo(-TW * 0.7, topY - 0.3, -TW, topY + 3.2);
      ctx.quadraticCurveTo(-TW - 0.5, -18.5, -HW - 0.3, waistY);
      ctx.lineTo(HW + 0.3, waistY);
      ctx.quadraticCurveTo(TW + 0.5, -18.5, TW, topY + 3.2);
      ctx.quadraticCurveTo(TW * 0.7, topY - 0.3, 2.3, topY - 1.5);
      ctx.quadraticCurveTo(0, topY - 0.2, -2.3, topY - 1.5);
    }
    ctx.closePath();
  };
  const hipPath = () => {
    ctx.beginPath();
    if (dir === 0) {
      ctx.moveTo(-4.8, -6.0); ctx.lineTo(5.5, -6.0);
      ctx.quadraticCurveTo(6.2, -1.6, 4.8, 1.6);
      ctx.quadraticCurveTo(2.0, 3.6, -0.4, 2.2);
      ctx.quadraticCurveTo(-3.8, 3.4, -5.4, 1.8);
      ctx.quadraticCurveTo(-6.2, -2.0, -4.8, -6.0);
    } else {
      ctx.moveTo(-HPW - 0.2, -6.0); ctx.lineTo(HPW + 0.2, -6.0);
      ctx.quadraticCurveTo(HPW + 0.7, -0.8, HPW - 0.4, 2.2);
      ctx.quadraticCurveTo(HIP_X + 2.0, 3.7, 1.2, 2.4); ctx.lineTo(0, 1.1); ctx.lineTo(-1.2, 2.4);
      ctx.quadraticCurveTo(-HIP_X - 2.0, 3.7, -HPW + 0.4, 2.2);
      ctx.quadraticCurveTo(-HPW - 0.7, -0.8, -HPW - 0.2, -6.0);
    }
    ctx.closePath();
  };

  // ---- 髋部 / 裤腰 / 皮带（男女共用基底，女在皮衣下） ----
  const drawHips = (base, shade, hi) => {
    hipPath(); ink(base, 1.08);
    ctx.save(); hipPath(); ctx.clip();
    const g = ctx.createLinearGradient(-HPW, 0, HPW, 0);
    g.addColorStop(0, 'rgba(255,255,255,.08)'); g.addColorStop(0.55, 'rgba(0,0,0,0)'); g.addColorStop(1, shade);
    ctx.globalAlpha = 0.85; ctx.fillStyle = g; ctx.fillRect(-HPW - 2, -7, HPW * 2 + 4, 12);
    ctx.restore();
    if (dir === 0) {
      fold(-2.6, -3.4, -1.2, -1.0, -2.0, 1.4, shade, 1.0, 0.8);
      line(1.2, -2.8, 2.6, 1.8, hi, 1.1);
    } else {
      line(0, -2.8, 0, 1.6, shade, 1.0);
      fold(-3.6, -2.4, -2.6, -0.4, -3.4, 1.6, shade, 0.95, 0.7);
      fold(3.6, -2.4, 2.6, -0.4, 3.4, 1.6, shade, 0.95, 0.7);
    }
    // 皮带
    const by = -6.6, bh = 2.3;
    ctx.beginPath();
    if (dir === 0) ctx.rect(-5.0, by, 10.7, bh); else ctx.rect(-HPW - 0.1, by, HPW * 2 + 0.2, bh);
    ink(FEM ? '#15151b' : '#3a2a1e', 0.95);
    // 皮带高光 / 扣
    line(-HPW + 1.0, by + 0.5, HPW - 1.5, by + 0.5, FEM ? '#45485c' : '#6b5239', 0.75);
    if (dir !== -1) {
      const bx = dir === 0 ? 2.0 : 0.4, bw = dir === 0 ? 2.4 : 3.0;
      ctx.beginPath(); ctx.roundRect(bx - bw / 2, by - 0.2, bw, bh + 0.4, 0.6); ink('#c7b17c', 0.85);
      ctx.fillStyle = 'rgba(60,42,22,.55)'; ctx.fillRect(bx - bw * 0.22, by + 0.45, bw * 0.44, bh - 0.9);
    }
    // 裤袢
    if (dir !== -1) {
      const loops = dir === 0 ? [-3.4, 4.1] : [-HPW + 2.2, HPW - 2.2];
      for (const lx of loops) { ctx.fillStyle = FEM ? '#2b2d3a' : '#5a4832'; ctx.fillRect(lx - 0.45, by - 0.35, 0.9, bh + 0.7); }
    }
  };

  // ================= 女装：高领无袖上衣 + 系腰黑皮夹克 =================
  if (FEM) {
    drawHips(FPANT, FPANT_S, FPANT_H);

    // 上衣主体（贴身剪裁：肩窄、胸线、收腰）
    torsoPath(); ink(TOP, 1.1);
    ctx.save(); torsoPath(); ctx.clip();
    // 右侧暗部
    let g = ctx.createLinearGradient(dir === 0 ? -7 : -TW, 0, dir === 0 ? 8 : TW, 0);
    g.addColorStop(0, 'rgba(255,255,255,.1)'); g.addColorStop(0.42, 'rgba(0,0,0,0)'); g.addColorStop(1, TOP_S);
    ctx.fillStyle = g; ctx.fillRect(-TW - 2, topY - 2, TW * 2 + 4, Math.abs(waistY - topY) + 4);
    // 胸下 / 腰部结构暗面
    ctx.fillStyle = 'rgba(7,7,12,.42)';
    if (dir === 0) { ctx.beginPath(); ctx.moveTo(1.2, -20.2); ctx.quadraticCurveTo(4.6, -16.0, 2.8, -11.4); ctx.quadraticCurveTo(1.0, -13.0, 0.4, waistY); ctx.lineTo(-4.6, waistY); ctx.lineTo(-4.6, -20.0); ctx.closePath(); ctx.fill(); }
    else { ctx.beginPath(); ctx.moveTo(dir === 1 ? 3.8 : -TW, -20.4); ctx.quadraticCurveTo(dir === 1 ? 5.6 : -5.6, -15, dir === 1 ? 3.4 : -3.4, -10.8); ctx.lineTo(dir === 1 ? 3.8 : -3.8, waistY); ctx.lineTo(TW + 1, waistY); ctx.lineTo(TW + 1, topY - 2); ctx.closePath(); ctx.fill(); }
    ctx.restore();
    // 受光高光边（左侧）
    if (dir === 0) { fold(-4.0, -23.0, -5.4, -16.0, -4.0, -8.0, TOP_H, 1.3, 0.85); fold(4.8, -19.6, 5.7, -14.0, 4.6, -9.0, 'rgba(120,124,155,.4)', 1.0, 0.7); }
    else { const s = dir === 1 ? -1 : 1; fold(s * (TW - 1.2), -22.2, s * (TW - 1.6), -16.0, s * (HW + 0.4), -7.0, TOP_H, 1.25, 0.8); }
    // 布料褶皱与胸线
    if (dir === 1) {
      fold(-4.6, -11.2, -2.6, -9.8, -0.5, -10.8, 'rgba(108,112,142,.62)', 1.05, 0.85);
      fold(4.6, -11.2, 2.6, -9.8, 0.5, -10.8, 'rgba(108,112,142,.62)', 1.05, 0.85);
      fold(-3.2, -8.8, -1.6, -7.6, -0.2, -8.4, SOFT, 0.9, 0.7);
      fold(3.6, -7.6, 2.2, -6.4, 1.0, -6.8, 'rgba(92,96,122,.55)', 0.9, 0.65);
      // 领口包边
      ctx.beginPath(); ctx.moveTo(-3.3, -25.4); ctx.quadraticCurveTo(0, -24.6, 3.3, -25.4); ctx.strokeStyle = TOP_H; ctx.lineWidth = 1.15; ctx.stroke();
    } else if (dir === 0) {
      fold(-0.4, -24.0, 1.0, -19.0, 1.4, -13.0, 'rgba(100,104,134,.55)', 1.0, 0.75);
      fold(2.8, -10.4, 4.2, -8.6, 4.6, -6.2, SOFT, 0.9, 0.7);
    } else {
      // 背面：肩胛骨之间一条中缝 + 腰部收褶
      line(0, -24.4, 0, -7.0, 'rgba(92,96,122,.55)', 0.9);
      fold(-4.2, -19.0, -2.2, -16.0, -3.8, -12.4, 'rgba(92,96,122,.42)', 0.9, 0.65);
      fold(4.2, -19.0, 2.2, -16.0, 3.8, -12.4, 'rgba(92,96,122,.42)', 0.9, 0.65);
    }
    // 腰部露肤（短上衣与裤腰之间若隐若现的皮肤）
    if (dir !== -1) {
      ctx.beginPath();
      if (dir === 0) { ctx.moveTo(-5.4, waistY - 0.2); ctx.lineTo(5.6, waistY - 0.2); ctx.lineTo(5.4, -4.2); ctx.quadraticCurveTo(0, -3.4, -5.4, -4.2); ctx.closePath(); }
      else { ctx.moveTo(-HW, waistY - 0.2); ctx.lineTo(HW, waistY - 0.2); ctx.lineTo(HW + 0.2, -3.9); ctx.quadraticCurveTo(0, -3.1, -HW - 0.2, -3.9); ctx.closePath(); }
      ink(SKIN, 0.85);
      ctx.save(); ctx.clip(); ctx.fillStyle = SKIN_S; ctx.globalAlpha = 0.45; ctx.fillRect(dir === 0 ? 1.6 : 1.2, -6, 8, 4); ctx.restore();
      fold(dir === 0 ? -2.6 : -2.0, -4.8, dir === 0 ? -1.4 : 0, -4.4, dir === 0 ? 2.4 : 2.0, -4.8, SKIN_S, 0.85, 0.7);
    }
    // 腰间系着的黑皮夹克：主体包裹 + 前/侧打结 + 两条垂下的袖子
    {
      const bandTop = -4.8, bandBot = 2.4;
      ctx.beginPath();
      if (dir === 0) {
        ctx.moveTo(-5.6, bandTop); ctx.lineTo(6.0, bandTop);
        ctx.quadraticCurveTo(7.1, -2.6, 6.2, bandBot);
        ctx.quadraticCurveTo(2.2, bandBot + 2.2 + swayCloth * 0.25, -1.8, bandBot + 0.8);
        ctx.quadraticCurveTo(-5.0, bandBot + 1.8, -6.0, -1.6);
        ctx.closePath();
      } else {
        ctx.moveTo(-HPW - 0.8, bandTop); ctx.lineTo(HPW + 0.8, bandTop);
        ctx.quadraticCurveTo(HPW + 1.6, -2.0, HPW + 0.4, bandBot + 0.4 + swayCloth * 0.16);
        ctx.quadraticCurveTo(HPW * 0.45, bandBot + 2.4 + swayCloth * 0.3, 1.0, bandBot + 0.8);
        ctx.lineTo(0, bandBot - 0.6); ctx.lineTo(-1.0, bandBot + 0.8);
        ctx.quadraticCurveTo(-HPW * 0.45, bandBot + 2.4 - swayCloth * 0.3, -HPW - 0.4, bandBot + 0.4 - swayCloth * 0.16);
        ctx.quadraticCurveTo(-HPW - 1.6, -2.0, -HPW - 0.8, bandTop);
      }
      ctx.closePath(); ink(JKT, 1.12);
      ctx.save(); ctx.clip();
      g = ctx.createLinearGradient(-HPW, 0, HPW, 0);
      g.addColorStop(0, 'rgba(255,255,255,.13)'); g.addColorStop(0.45, 'rgba(0,0,0,0)'); g.addColorStop(1, JKT_S);
      ctx.fillStyle = g; ctx.fillRect(-HPW - 3, bandTop - 1, HPW * 2 + 6, 12);
      // 皮面折痕 / 拉链
      if (dir !== -1) {
        fold(dir === 0 ? 2.8 : -HPW + 2.4, bandTop + 1.2, dir === 0 ? 4.2 : -2.6, -2.2, dir === 0 ? 3.6 : -HPW + 3.0, bandBot - 0.6, JKT_H, 1.05, 0.6);
        fold(dir === 0 ? -2.8 : HPW - 2.6, bandTop + 1.0, dir === 0 ? -3.8 : 2.6, -1.6, dir === 0 ? -3.0 : HPW - 3.2, bandBot - 0.4, JKT_M, 1.0, 0.65);
        stitch(dir === 0 ? -4.4 : -HPW + 1.2, bandTop + 1.8, dir === 0 ? -4.8 : -HPW + 1.8, bandBot - 0.6, JKT_H, 0.7, [1.2, 1.4]);
      } else {
        fold(-3.2, bandTop + 1.1, -1.0, -1.4, -3.6, bandBot - 0.2, JKT_H, 1.05, 0.55);
        fold(3.2, bandTop + 1.1, 1.0, -1.4, 3.6, bandBot - 0.2, JKT_H, 1.05, 0.45);
        line(0, bandTop + 0.8, 0, bandBot - 0.4, JKT_S, 1.2);
      }
      ctx.restore();
      // 打结处 + 两条垂下的袖子
      const knotX = dir === 0 ? 4.2 : (dir === 1 ? 0.2 : 0.0), knotY = -2.8;
      if (dir !== -1) {
        const s1 = Math.sin(ph * 2 + 0.2) * (moving ? 1.3 : 0.3), s2 = Math.sin(ph * 2 + 1.2) * (moving ? 1.5 : 0.35);
        const tail = (x0, y0, x1, y1, x2, y2, w) => limb([[x0, y0], [x1, y1], [x2, y2]], [w, w * 0.95, w * 0.82], JKT, JKT_S, 1.05);
        tail(knotX + 0.6, knotY + 0.4, knotX + 2.4 + s1 * 0.7, knotY + 5.6, knotX + 1.6 + s1, knotY + 10.6 + Math.abs(s1) * 0.3, 3.9);
        tail(knotX - 1.2, knotY + 0.4, knotX - 2.2 + s2 * 0.7, knotY + 5.0, knotX - 1.8 + s2, knotY + 9.4 + Math.abs(s2) * 0.3, 3.6);
        // 袖口拉链 / 高光
        fold(knotX + 1.2, knotY + 3.2, knotX + 2.4 + s1 * 0.5, knotY + 6.4, knotX + 1.8 + s1, knotY + 9.6, JKT_H, 0.95, 0.55);
        fold(knotX - 1.6, knotY + 3.0, knotX - 2.2 + s2 * 0.5, knotY + 5.8, knotX - 1.8 + s2, knotY + 8.6, JKT_M, 0.9, 0.55);
        ctx.beginPath(); ctx.ellipse(knotX, knotY, 2.7, 2.3, 0.1, 0, 6.2832); ink(JKT, 1.05);
        fold(knotX - 1.1, knotY - 0.8, knotX, knotY + 0.2, knotX + 1.2, knotY - 0.4, JKT_H, 1.0, 0.75);
        circ(knotX - 0.7, knotY - 0.9, 0.75, JKT_H, null, 0);
      } else {
        // 背面：皮衣在腰后打结的下摆与两侧垂袖
        const s1 = Math.sin(ph * 2 + 0.2) * (moving ? 1.2 : 0.3);
        limb([[4.6, -5.0], [6.3 + s1 * 0.6, 0.2], [5.6 + s1, 5.6]], [3.6, 3.5, 3.0], JKT, JKT_S, 1.0);
        limb([[-4.6, -5.0], [-6.3 - s1 * 0.6, 0.0], [-5.6 - s1, 5.2]], [3.6, 3.5, 3.0], JKT, JKT_S, 1.0);
        fold(4.7, -2.8, 6.0 + s1 * 0.4, 0.8, 5.6 + s1 * 0.8, 4.6, JKT_M, 0.9, 0.6);
        fold(-4.7, -2.8, -6.0 - s1 * 0.4, 0.8, -5.6 - s1 * 0.8, 4.6, JKT_M, 0.9, 0.6);
        ctx.beginPath(); ctx.ellipse(0, -4.6, 3.1, 2.5, 0, 0, 6.2832); ink(JKT, 1.05);
        fold(-1.3, -5.4, 0, -4.3, 1.4, -5.0, JKT_H, 1.0, 0.65);
      }
    }
  } else {
    // ================= 男装：工装裤髋部 + 米白背心 + 敞开的旧灰蓝衬衫 =================
    drawHips(PANT, PANT_S, PANT_H);

    // 1) 衬衫整体（领口到腰下一点，后摆略长、下摆有破边）
    ctx.beginPath();
    if (dir === 0) {
      ctx.moveTo(-5.6, topY + 0.9);
      ctx.quadraticCurveTo(-1.4, topY - 1.4, 3.2, topY + 0.1);
      ctx.quadraticCurveTo(6.6, topY + 2.2, 7.4, -19.4);
      ctx.quadraticCurveTo(8.1, -14.4, 6.2, -9.6);
      ctx.quadraticCurveTo(5.8, -6.6, 6.4, -2.6);
      ctx.lineTo(4.2, -1.4); ctx.lineTo(1.2, -2.8); ctx.lineTo(-1.6, -1.2); ctx.lineTo(-4.4, -2.4); ctx.lineTo(-6.0, -1.6);
      ctx.quadraticCurveTo(-6.9, -10.0, -6.5, -16.0);
      ctx.quadraticCurveTo(-6.1, -22.0, -5.6, topY + 0.9);
    } else {
      ctx.moveTo(-2.4, topY - 1.6);
      ctx.quadraticCurveTo(-TW * 0.7, topY - 0.4, -TW, topY + 3.2);
      ctx.quadraticCurveTo(-TW - 0.6, -18.4, -HW - 0.6, -2.2);
      ctx.lineTo(-HW + 0.4, -0.8); ctx.lineTo(-HW + 2.8, -2.2); ctx.lineTo(-2.6, -0.9); ctx.lineTo(-0.8, -2.4); ctx.lineTo(1.0, -0.9); ctx.lineTo(3.0, -2.2); ctx.lineTo(HW - 0.6, -0.8); ctx.lineTo(HW + 0.6, -2.2);
      ctx.quadraticCurveTo(TW + 0.6, -18.4, TW, topY + 3.2);
      ctx.quadraticCurveTo(TW * 0.7, topY - 0.4, 2.4, topY - 1.6);
      ctx.quadraticCurveTo(0, topY - 0.3, -2.4, topY - 1.6);
    }
    ctx.closePath(); ink(SHIRT, 1.12);
    // 衬衫大面明暗（左亮右暗）+ 布料褶皱
    ctx.save(); ctx.clip();
    g = ctx.createLinearGradient(dir === 0 ? -7 : -TW, 0, dir === 0 ? 8 : TW, 0);
    g.addColorStop(0, 'rgba(255,255,255,.14)'); g.addColorStop(0.4, 'rgba(0,0,0,0)'); g.addColorStop(1, SHIRT_S);
    ctx.fillStyle = g; ctx.fillRect(-TW - 3, topY - 3, TW * 2 + 6, Math.abs(waistY - topY) + 12);
    // 旧污渍 / 磨白
    dab(dir === 0 ? 0.6 : -TW + 2.6, -9.2, 2.5, 1.6, 'rgba(196,180,158,.22)', 0.3);
    dab(dir === 0 ? -3.6 : -TW + 2.2, -16.8, 2.2, 1.3, 'rgba(72,64,72,.25)', -0.4);
    dab(dir === 0 ? 1.6 : TW - 2.2, -5.4, 2.6, 1.4, 'rgba(190,172,146,.2)', 0.2);
    ctx.restore();

    // 2) 背面：完整衬衫 + 后过肩 / 中褶 / 后领
    if (dir === -1) {
      fold(-TW + 1.0, -21.8, 0, -20.4, TW - 1.0, -21.8, SHIRT_D, 1.15, 0.7);
      line(-TW + 1.4, -21.2, TW - 1.4, -21.2, 'rgba(184,186,204,.32)', 0.8);
      // 后背箱褶
      ctx.beginPath(); ctx.moveTo(-1.4, -20.8); ctx.lineTo(-2.0, -1.8); ctx.lineTo(0, -0.8); ctx.lineTo(2.0, -1.8); ctx.lineTo(1.4, -20.8); ctx.closePath(); ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fill();
      line(0, -20.6, 0, -1.0, SHIRT_D, 1.0);
      fold(-TW + 1.6, -16.2, -3.4, -13.6, -TW + 2.8, -8.2, SHIRT_D, 1.0, 0.62);
      fold(TW - 1.8, -15.8, 3.8, -12.8, TW - 2.6, -7.8, SHIRT_D, 1.0, 0.62);
      fold(-4.8, -7.8, -2.0, -6.0, -4.2, -3.6, SHIRT_D, 0.95, 0.55);
      fold(4.4, -7.4, 2.0, -5.6, 4.0, -3.2, SHIRT_D, 0.95, 0.55);
      // 后领
      ctx.beginPath(); ctx.moveTo(-3.0, topY - 1.0); ctx.quadraticCurveTo(0, topY - 2.4, 3.0, topY - 1.0); ctx.lineTo(2.7, topY + 1.0); ctx.quadraticCurveTo(0, topY - 0.2, -2.7, topY + 1.0); ctx.closePath(); ink(SHIRT_H, 0.95);
    } else if (dir === 1) {
      // 3) 正面：敞开衬衫露出背心
      // 背心主体
      ctx.beginPath();
      ctx.moveTo(-4.3, topY - 0.4);
      ctx.quadraticCurveTo(-2.4, topY + 0.8, -1.9, -22.2);
      ctx.quadraticCurveTo(0, -20.6, 1.9, -22.2);
      ctx.quadraticCurveTo(2.4, topY + 0.8, 4.3, topY - 0.4);
      ctx.quadraticCurveTo(4.8, -16.0, 4.0, -10.0);
      ctx.quadraticCurveTo(3.8, -7.0, 4.4, waistY);
      ctx.lineTo(-4.4, waistY);
      ctx.quadraticCurveTo(-3.8, -7.0, -4.0, -10.0);
      ctx.quadraticCurveTo(-4.8, -16.0, -4.3, topY - 0.4);
      ctx.closePath(); ink(TANK, 0.95);
      ctx.save(); ctx.clip();
      // 背心明暗 + 汗渍 / 污渍 + 褶皱
      g = ctx.createLinearGradient(-4.4, 0, 4.6, 0);
      g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(0.45, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(124,108,84,.32)');
      ctx.fillStyle = g; ctx.fillRect(-5, topY - 1, 10, 24);
      dab(1.8, -14.6, 1.8, 2.4, 'rgba(126,110,86,.24)', 0.2);
      dab(-1.6, -8.2, 2.2, 1.3, 'rgba(126,110,86,.2)', -0.2);
      ctx.restore();
      fold(-2.7, -17.6, -1.2, -16.2, -0.6, -14.8, 'rgba(150,128,96,.5)', 0.9, 0.7);
      fold(2.6, -16.8, 1.4, -15.0, 0.8, -13.4, 'rgba(150,128,96,.5)', 0.9, 0.7);
      fold(-2.0, -7.8, -0.6, -6.4, -2.2, -4.8, 'rgba(136,116,86,.5)', 0.9, 0.7);
      fold(1.6, -24.4, 0.8, -23.0, 0.2, -22.0, TANK_D, 0.8, 0.65);
      // 锁骨 / 胸口皮肤
      ctx.beginPath(); ctx.moveTo(-3.1, topY - 0.6); ctx.quadraticCurveTo(0, topY + 1.6, 3.1, topY - 0.6); ctx.lineTo(2.4, -22.0); ctx.quadraticCurveTo(0, -20.4, -2.4, -22.0); ctx.closePath(); ink(SKIN, 0.85);
      fold(-2.8, topY + 0.4, -1.8, topY + 1.0, -0.8, topY + 1.4, 'rgba(160,98,62,.5)', 0.8, 0.75);
      fold(2.8, topY + 0.4, 1.8, topY + 1.0, 0.8, topY + 1.4, 'rgba(160,98,62,.5)', 0.8, 0.75);
      // 衬衫领子 / 两片前襟边缘 / 扣眼 / 胸袋 / 泥渍
      // 左前襟（画面左）
      ctx.beginPath(); ctx.moveTo(-2.6, topY - 1.4); ctx.quadraticCurveTo(-4.6, topY - 1.8, -TW + 0.6, topY + 2.4); ctx.lineTo(-TW + 1.2, topY + 4.6); ctx.quadraticCurveTo(-5.6, topY + 1.8, -3.4, topY + 0.8); ctx.closePath(); ink(SHIRT_H, 0.95);
      fold(-5.2, topY + 1.4, -4.0, topY - 0.2, -2.8, topY - 0.6, SHIRT_H, 0.9, 0.8);
      // 右前襟（画面右）
      ctx.beginPath(); ctx.moveTo(2.6, topY - 1.4); ctx.quadraticCurveTo(4.6, topY - 1.8, TW - 0.6, topY + 2.4); ctx.lineTo(TW - 1.2, topY + 4.6); ctx.quadraticCurveTo(5.6, topY + 1.8, 3.4, topY + 0.8); ctx.closePath(); ink(SHIRT, 0.95);
      fold(5.2, topY + 1.4, 4.0, topY - 0.2, 2.8, topY - 0.6, SHIRT_H, 0.9, 0.7);
      // 前襟边条（从领口到裤腰）
      fold(-4.5, -22.8, -4.9, -14.0, -4.2, -5.4, SHIRT_D, 1.05, 0.75);
      fold(4.5, -22.8, 4.9, -14.0, 4.2, -5.4, SHIRT_D, 1.05, 0.75);
      stitch(-4.9, -22.2, -4.6, -5.8, 'rgba(214,216,232,.4)', 0.65, [1.2, 1.5]);
      stitch(4.9, -22.2, 4.6, -5.8, 'rgba(214,216,232,.4)', 0.65, [1.2, 1.5]);
      // 扣子（画面左襟）
      for (let k = 0; k < 5; k++) circ(-4.85 - k * 0.04, -21.6 + k * 3.5, 0.52, SHIRT_D, null, 0);
      // 胸袋（他的左胸 = 画面右）
      ctx.save(); ctx.translate(5.5, -18.3); ctx.rotate(0.025);
      ctx.fillStyle = SHIRT; ctx.strokeStyle = SHIRT_D; ctx.lineWidth = 0.95; ctx.beginPath(); ctx.rect(-2.0, -2.1, 4.0, 4.4); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-2.0, -2.1); ctx.lineTo(0, -0.3); ctx.lineTo(2.0, -2.1); ctx.stroke();
      ctx.fillStyle = SHIRT_H; ctx.beginPath(); ctx.moveTo(-2.0, -2.1); ctx.lineTo(0, -0.3); ctx.lineTo(2.0, -2.1); ctx.lineTo(1.5, -2.6); ctx.lineTo(-1.5, -2.6); ctx.closePath(); ctx.globalAlpha = 0.55; ctx.fill(); ctx.globalAlpha = 1;
      circ(0, -0.7, 0.45, SHIRT_D, null, 0);
      ctx.restore();
      // 衬衫下摆 / 腰侧褶皱 / 泥渍
      fold(-TW + 1.4, -15.4, -5.8, -12.4, -TW + 1.9, -7.4, SHIRT_D, 0.95, 0.65);
      fold(TW - 1.4, -13.4, 5.8, -10.4, TW - 2.0, -6.4, SHIRT_D, 0.95, 0.65);
      fold(-5.8, -8.2, -4.2, -6.4, -5.6, -4.2, SHIRT_D, 0.9, 0.55);
      dab(5.8, -8.2, 2.0, 1.2, 'rgba(176,158,136,.28)', 0.25);
      dab(-6.6, -6.6, 1.8, 1.0, 'rgba(70,60,68,.3)', -0.2);
    } else {
      // 侧面：敞开衬衫，前方露出背心 + 锁骨
      ctx.beginPath();
      ctx.moveTo(3.0, topY + 0.2);
      ctx.quadraticCurveTo(6.4, topY + 2.2, 7.3, -19.4);
      ctx.quadraticCurveTo(7.8, -14.8, 6.2, -10.2);
      ctx.quadraticCurveTo(5.8, -7.6, 6.3, -5.2);
      ctx.lineTo(2.6, -4.8);
      ctx.quadraticCurveTo(4.0, -11.0, 4.4, -17.0);
      ctx.quadraticCurveTo(4.8, -22.0, 3.0, topY + 0.2);
      ctx.closePath(); ink(TANK, 0.9);
      ctx.save(); ctx.clip();
      ctx.fillStyle = 'rgba(126,110,86,.24)'; ctx.beginPath(); ctx.moveTo(4.6, -15.0); ctx.quadraticCurveTo(6.6, -12.0, 5.4, -8.0); ctx.lineTo(3.0, -8.0); ctx.closePath(); ctx.fill();
      ctx.restore();
      // 胸前皮肤 / 锁骨
      ctx.beginPath(); ctx.moveTo(2.6, topY + 0.4); ctx.quadraticCurveTo(5.2, topY + 1.6, 6.0, topY + 4.2); ctx.quadraticCurveTo(5.0, -21.8, 3.2, -22.6); ctx.closePath(); ink(SKIN, 0.85);
      fold(2.2, topY + 1.2, 3.4, topY + 2.2, 4.8, topY + 2.2, 'rgba(160,98,62,.5)', 0.8, 0.75);
      // 前襟边 / 领子 / 纽扣 / 污渍 / 侧口袋
      fold(2.9, -24.8, 3.8, -15.8, 2.8, -5.8, SHIRT_D, 1.0, 0.8);
      stitch(3.5, -23.6, 3.0, -6.4, 'rgba(214,216,232,.4)', 0.65, [1.2, 1.5]);
      for (let k = 0; k < 4; k++) circ(3.2 - k * 0.14, -21.4 + k * 4.0, 0.5, SHIRT_D, null, 0);
      ctx.beginPath(); ctx.moveTo(1.8, topY - 0.6); ctx.quadraticCurveTo(4.0, topY - 1.0, 5.8, topY + 1.6); ctx.lineTo(5.0, topY + 3.4); ctx.quadraticCurveTo(3.8, topY + 1.2, 1.8, topY + 1.0); ctx.closePath(); ink(SHIRT_H, 0.95);
      // 侧面胸袋
      ctx.save(); ctx.translate(0.2, -18.4); ctx.rotate(-0.03);
      ctx.fillStyle = SHIRT; ctx.strokeStyle = SHIRT_D; ctx.lineWidth = 0.95; ctx.beginPath(); ctx.rect(-2.0, -2.0, 4.0, 4.2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-2.0, -2.0); ctx.lineTo(0, -0.2); ctx.lineTo(2.0, -2.0); ctx.stroke(); ctx.restore();
      fold(-TW + 1.0, -17.2, -4.4, -14.0, -TW + 1.8, -9.8, SHIRT_D, 1.0, 0.65);
      fold(-4.8, -8.4, -3.4, -6.4, -4.4, -4.0, SHIRT_D, 0.9, 0.55);
      dab(-1.2, -12.2, 2.2, 1.4, 'rgba(70,60,68,.28)', -0.3);
      dab(-5.0, -7.0, 1.8, 1.0, 'rgba(188,170,146,.24)', 0.2);
    }
  }

  // ---- 脖子（手绘梯形，不用圆头肢体，避免颈根出现环状描边） ----
  ctx.beginPath();
  if (FEM) {
    ctx.moveTo(-1.9, SH_Y - 2.8); ctx.lineTo(2.2, SH_Y - 2.8);
    ctx.lineTo(2.4, SH_Y + 2.6); ctx.quadraticCurveTo(0.2, SH_Y + 3.4, -2.0, SH_Y + 2.6);
  } else {
    ctx.moveTo(-2.1, SH_Y - 2.8); ctx.lineTo(2.5, SH_Y - 2.8);
    ctx.lineTo(2.7, SH_Y + 2.4); ctx.quadraticCurveTo(0.2, SH_Y + 3.6, -2.3, SH_Y + 2.4);
  }
  ctx.closePath(); ink(SKIN, 0.8);
  ctx.save(); ctx.clip();
  ctx.fillStyle = FEM ? 'rgba(215,150,112,.55)' : 'rgba(176,118,74,.55)';
  ctx.beginPath(); ctx.moveTo(0.4, SH_Y - 3.2); ctx.lineTo(3.4, SH_Y - 3.2); ctx.lineTo(3.4, SH_Y + 3.8); ctx.lineTo(0.8, SH_Y + 3.8); ctx.closePath(); ctx.fill();
  ctx.restore();
  if (FEM) {
    // 黑色高领（包住颈根，上缘收进下巴下方）
    ctx.beginPath();
    ctx.moveTo(-3.0, SH_Y - 3.0); ctx.quadraticCurveTo(0.2, SH_Y - 4.0, 3.2, SH_Y - 3.0);
    ctx.lineTo(3.4, SH_Y + 2.2); ctx.quadraticCurveTo(0.2, SH_Y + 3.2, -3.2, SH_Y + 2.2);
    ctx.closePath(); ink(TOP, 0.95);
    ctx.beginPath(); ctx.moveTo(-2.7, SH_Y - 1.9); ctx.quadraticCurveTo(0.2, SH_Y - 1.1, 2.9, SH_Y - 1.9); ctx.strokeStyle = TOP_H; ctx.lineWidth = 1.0; ctx.stroke();
    fold(-1.8, SH_Y + 0.5, 0.2, SH_Y + 1.1, 2.2, SH_Y + 0.5, 'rgba(92,96,122,.5)', 0.8, 0.65);
  } else if (dir !== -1) {
    // 喉结 / 锁骨阴影
    if (dir === 0) fold(2.0, SH_Y - 1.2, 2.6, SH_Y - 0.3, 2.0, SH_Y + 0.6, 'rgba(150,92,58,.45)', 0.85, 0.65);
    else fold(-2.2, SH_Y + 0.6, 0, SH_Y + 1.5, 2.2, SH_Y + 0.6, 'rgba(150,92,58,.45)', 0.9, 0.65);
  }

  // ---- 头部整体缩放 ----
  ctx.save(); headXform();

  // ---- 后发（在脸后面） ----
  if (FEM) {
    const sw2 = swayH;
    if (dir === 1) {
      // 正面：齐肩微卷波波头后层（发尾到颈侧，不压胸口）
      ctx.beginPath();
      ctx.moveTo(-RXH - 1.4, HCY - 1.0);
      ctx.bezierCurveTo(-RXH - 2.6, HCY + 3.4, -RXH - 3.0, HCY + 8.0, -RXH - 2.2 + sw2 * 0.4, HCY + 11.6);
      ctx.quadraticCurveTo(-RXH - 3.4 + sw2, HCY + 13.8, -RXH - 1.6 + sw2, HCY + 13.0);
      ctx.quadraticCurveTo(-RXH - 0.6 + sw2, HCY + 14.6, RXH - 2.6 + sw2 * 0.8, HCY + 12.6);
      ctx.quadraticCurveTo(RXH + 0.6 + sw2, HCY + 14.2, RXH + 2.0 + sw2, HCY + 12.2);
      ctx.quadraticCurveTo(RXH + 3.4 + sw2, HCY + 13.0, RXH + 2.6 + sw2 * 0.4, HCY + 10.8);
      ctx.bezierCurveTo(RXH + 3.0, HCY + 7.0, RXH + 2.6, HCY + 3.0, RXH + 1.4, HCY - 1.0);
      ctx.bezierCurveTo(RXH + 1.2, HCY - 8.8, -RXH - 1.2, HCY - 8.8, -RXH - 1.4, HCY - 1.0);
      ctx.closePath(); ink(HAIR, 1.1);
      fold(-RXH - 1.8, HCY + 3.0, -RXH - 1.8 + sw2 * 0.3, HCY + 7.6, -RXH - 1.4 + sw2 * 0.4, HCY + 11.4, HAIR_M, 1.15, 0.78);
      fold(RXH + 1.8, HCY + 3.0, RXH + 1.7 + sw2 * 0.3, HCY + 7.4, RXH + 1.3 + sw2 * 0.4, HCY + 11.2, HAIR_M, 1.15, 0.72);
    } else if (dir === 0) {
      // 侧面：脑后波波头到肩颈，发梢微翘
      ctx.beginPath();
      ctx.moveTo(RXH + 0.2, HCY - 3.4);
      ctx.bezierCurveTo(-1.8, HCY - 10.0, -RXH - 2.6, HCY - 8.6, -RXH - 2.8, HCY - 1.8);
      ctx.bezierCurveTo(-RXH - 3.4, HCY + 3.4, -RXH - 3.8, HCY + 8.6, -RXH - 2.0 + sw2, HCY + 12.0);
      ctx.quadraticCurveTo(-RXH - 3.6 + sw2, HCY + 14.4, -RXH - 0.8 + sw2, HCY + 13.2);
      ctx.quadraticCurveTo(RXH - 1.2 + sw2 * 0.5, HCY + 15.0, RXH - 0.8 + sw2 * 0.5, HCY + 11.8);
      ctx.quadraticCurveTo(RXH - 1.2, HCY + 8.4, RXH - 1.2, HCY + 4.6);
      ctx.bezierCurveTo(RXH - 1.4, HCY + 1.0, RXH - 0.8, HCY - 1.8, RXH + 0.2, HCY - 3.4);
      ctx.closePath(); ink(HAIR, 1.1);
      fold(-RXH - 1.4, HCY + 1.4, -RXH - 1.8 + sw2 * 0.3, HCY + 6.6, -RXH - 1.0 + sw2 * 0.5, HCY + 11.8, HAIR_M, 1.15, 0.75);
      fold(-RXH + 0.6, HCY + 4.0, -RXH - 0.2 + sw2 * 0.2, HCY + 8.0, 0.8 + sw2 * 0.3, HCY + 11.0, HAIR_H, 0.95, 0.5);
    }
  } else if (dir !== -1) {
    // 男生后脑勺头发（贴头，只比头轮廓大一点）
    ctx.beginPath();
    ctx.ellipse(0, HCY - 1.4, RXH + 0.5, RYH + 0.1, 0, 0, 6.2832); ink(HAIR, 1.05);
  }

  // ================= 头 =================
  const blink = ((time + 0.4) % 3.7) < 0.12;
  // 耳朵
  if (dir === 0) {
    ctx.beginPath(); ctx.ellipse(-1.6, HCY + 1.7, 1.25, 1.95, -0.12, 0, 6.2832); ink(SKIN_S, 0.95);
    fold(-1.9, HCY + 0.8, -1.2, HCY + 1.6, -1.8, HCY + 2.5, 'rgba(140,84,56,.55)', 0.8, 0.7);
  } else if (dir === 1 || !FEM) {
    const es = dir === 1 ? 1 : -1;
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.ellipse(s * (RXH + 0.1), HCY + 1.4, 1.22, 1.9, 0, 0, 6.2832); ink(SKIN_S, 0.95);
      fold(s * (RXH + 0.4), HCY + 0.7, s * (RXH - 0.1), HCY + 1.4, s * (RXH + 0.2), HCY + 2.2, 'rgba(140,84,56,.5)', 0.75, 0.65);
    }
  }

  // 脸型 / 后脑（背面是头发）
  if (dir === -1) {
    ctx.beginPath(); ctx.ellipse(0, HCY - 0.2, RXH + 0.2, RYH + 0.7, 0, 0, 6.2832); ink(FEM ? HAIR : HAIR, 1.05);
  } else {
    const facePath = () => {
      ctx.beginPath();
      if (dir === 0) {
        ctx.moveTo(-RXH * 0.96, HCY - 1.2);
        ctx.bezierCurveTo(-RXH * 0.96, HCY - RYH * 1.28, RXH * 0.72, HCY - RYH * 1.32, RXH * 0.90, HCY - 2.2);
        ctx.quadraticCurveTo(RXH * 1.02, HCY - 1.2, RXH * 0.93, HCY + 0.2);
        ctx.quadraticCurveTo(RXH * 1.06, HCY + 1.0, RXH * 1.20, HCY + 2.15);
        ctx.quadraticCurveTo(RXH * 1.28, HCY + 2.7, RXH * 1.02, HCY + 2.85);
        ctx.quadraticCurveTo(RXH * 1.10, HCY + 3.6, RXH * 0.96, HCY + 4.05);
        ctx.quadraticCurveTo(RXH * 1.02, HCY + 4.8, RXH * 0.86, HCY + 5.35);
        ctx.quadraticCurveTo(RXH * 0.82, HCY + 6.4, RXH * 0.42, HCY + RYH * 0.94);
        ctx.quadraticCurveTo(-RXH * 0.28, HCY + RYH + 0.4, -RXH * 0.72, HCY + 4.8);
        ctx.quadraticCurveTo(-RXH * 1.02, HCY + 2.4, -RXH * 0.96, HCY - 1.2);
      } else {
        ctx.moveTo(-RXH, HCY - 1.6);
        ctx.bezierCurveTo(-RXH, HCY - RYH * 1.34, RXH, HCY - RYH * 1.34, RXH, HCY - 1.6);
        ctx.bezierCurveTo(RXH, HCY + 1.8, RXH * 0.82, HCY + RYH * 0.72, RXH * 0.40, HCY + RYH + 0.2);
        ctx.quadraticCurveTo(0, HCY + RYH + 1.0, -RXH * 0.40, HCY + RYH + 0.2);
        ctx.bezierCurveTo(-RXH * 0.82, HCY + RYH * 0.72, -RXH, HCY + 1.8, -RXH, HCY - 1.6);
      }
      ctx.closePath();
    };
    facePath(); ink(SKIN, 1.0);
    ctx.save(); facePath(); ctx.clip();
    // 面部侧影（右暗左亮）
    if (dir === 0) {
      ctx.fillStyle = 'rgba(0,0,0,.1)'; ctx.beginPath(); ctx.moveTo(-RXH, HCY - 6); ctx.lineTo(-RXH + 3.2, HCY - 6); ctx.quadraticCurveTo(-1.8, HCY + 1.6, -RXH + 3.8, HCY + RYH + 1); ctx.lineTo(-RXH - 1, HCY + RYH + 1); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.beginPath(); ctx.ellipse(RXH * 0.78, HCY + 2.5, 2.6, 1.8, 0.2, 0, 6.2832); ctx.fill();
    } else {
      const g2 = ctx.createLinearGradient(-RXH, 0, RXH, 0);
      g2.addColorStop(0, 'rgba(255,255,255,.16)'); g2.addColorStop(0.52, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(118,70,42,.22)');
      ctx.fillStyle = g2; ctx.fillRect(-RXH - 1, HCY - RYH - 1, RXH * 2 + 2, RYH * 2 + 3);
      // 下颌 / 颧骨阴影
      ctx.fillStyle = FEM ? 'rgba(208,146,112,.26)' : 'rgba(176,112,70,.24)';
      ctx.beginPath(); ctx.moveTo(RXH * 0.42, HCY - RYH); ctx.quadraticCurveTo(RXH * 0.96, HCY - 0.4, RXH * 0.72, HCY + RYH + 1); ctx.lineTo(RXH + 1, HCY + RYH + 1); ctx.lineTo(RXH + 1, HCY - RYH); ctx.closePath(); ctx.fill();
      // 眼窝淡影 / 脸颊红晕（女）
      if (FEM) {
        ell(-RXH * 0.56, HCY + 4.2, RXH * 0.34, RYH * 0.19, 'rgba(236,128,116,.24)');
        ell(RXH * 0.56, HCY + 4.2, RXH * 0.34, RYH * 0.19, 'rgba(236,128,116,.2)');
        // 鼻梁受光 / 唇下影
        ctx.strokeStyle = 'rgba(255,255,255,.34)'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(-0.4, HCY + 2.2); ctx.lineTo(-0.5, HCY + 4.3); ctx.stroke();
      } else {
        fold(-RXH * 0.66, HCY + 3.0, -RXH * 0.5, HCY + 4.6, -RXH * 0.3, HCY + 5.6, 'rgba(158,98,62,.4)', 0.8, 0.65);
      }
    }
    ctx.restore();
  }

  // ---- 五官 ----
  const eye = (ex, ey, w, h, s, fem) => {
    if (blink) {
      ctx.beginPath(); ctx.moveTo(ex - w * 1.15, ey + 0.3); ctx.quadraticCurveTo(ex, ey + h * 0.65, ex + w * 1.15, ey + 0.3);
      ctx.strokeStyle = '#23140d'; ctx.lineWidth = fem ? 1.55 : 1.35; ctx.stroke(); return;
    }
    // 眼白
    ctx.beginPath(); ctx.ellipse(ex, ey, w, h, 0, 0, 6.2832); ctx.fillStyle = '#fffaf4'; ctx.fill();
    ctx.save(); ctx.clip();
    // 虹膜（上深下浅）+ 瞳孔 + 高光
    ctx.beginPath(); ctx.ellipse(ex + s * 0.12, ey + 0.15, w * 0.78, h * 0.92, 0, 0, 6.2832); ctx.fillStyle = IRIS; ctx.fill();
    ctx.beginPath(); ctx.ellipse(ex + s * 0.12, ey + h * 0.45, w * 0.54, h * 0.42, 0, 0, 6.2832); ctx.fillStyle = IRIS_L; ctx.fill();
    ctx.beginPath(); ctx.ellipse(ex + s * 0.12, ey - 0.05, w * 0.35, h * 0.46, 0, 0, 6.2832); ctx.fillStyle = '#1b0f08'; ctx.fill();
    ctx.restore();
    circ(ex - w * 0.36, ey - h * 0.44, w * 0.34, '#ffffff', null, 0);
    circ(ex + w * 0.38, ey + h * 0.42, w * 0.15, 'rgba(255,255,255,.9)', null, 0);
    // 上睫毛 / 眼线
    ctx.beginPath(); ctx.moveTo(ex - w * 1.18, ey - h * 0.28); ctx.quadraticCurveTo(ex - w * 0.2, ey - h * 1.32, ex + w * 1.18, ey - h * 0.34);
    ctx.strokeStyle = '#23140d'; ctx.lineWidth = fem ? 1.5 : 1.3; ctx.stroke();
    if (fem) { ctx.beginPath(); ctx.moveTo(ex + s * w * 1.05, ey - h * 0.42); ctx.lineTo(ex + s * w * 1.72, ey - h * 0.9); ctx.lineWidth = 1.05; ctx.stroke(); }
    // 下眼睑淡线
    ctx.beginPath(); ctx.moveTo(ex - w * 0.66, ey + h * 0.92); ctx.quadraticCurveTo(ex, ey + h * 1.12, ex + w * 0.7, ey + h * 0.86);
    ctx.strokeStyle = 'rgba(120,72,48,.35)'; ctx.lineWidth = 0.7; ctx.stroke();
  };
  const mouthOpen = eating && Math.sin(time * 16) > -0.2;
  if (dir !== -1) {
    if (dir === 1) {
      if (FEM) {
        eye(-RXH * 0.45, HCY + 1.7, RXH * 0.265, RYH * 0.255, -1, true);
        eye(RXH * 0.45, HCY + 1.7, RXH * 0.265, RYH * 0.255, 1, true);
        // 鼻梁 / 鼻尖
        fold(-0.15, HCY + 2.2, 0.25, HCY + 3.4, -0.3, HCY + 4.7, 'rgba(166,104,74,.5)', 0.8, 0.7);
        fold(0.6, HCY + 4.5, 0.1, HCY + 4.75, -0.4, HCY + 4.5, 'rgba(160,96,68,.62)', 0.85, 0.75);
      } else {
        eye(-RXH * 0.46, HCY + 1.5, RXH * 0.295, RYH * 0.255, -1, false);
        eye(RXH * 0.46, HCY + 1.5, RXH * 0.295, RYH * 0.255, 1, false);
        // 鼻梁阴影 + 鼻头
        fold(-0.25, HCY + 2.1, -0.1, HCY + 3.6, -0.45, HCY + 4.7, 'rgba(150,90,58,.55)', 0.85, 0.75);
        fold(0.75, HCY + 4.4, 0.15, HCY + 4.75, -0.3, HCY + 4.4, 'rgba(140,84,54,.7)', 0.9, 0.8);
        // 下颌线
        fold(-RXH * 0.55, HCY + 5.4, 0, HCY + RYH + 0.35, RXH * 0.55, HCY + 5.4, 'rgba(140,84,54,.32)', 0.8, 0.55);
      }
      if (mouthOpen) { ctx.beginPath(); ctx.ellipse(0.1, HCY + 5.9, FEM ? 1.5 : 1.3, 1.25, 0, 0, 6.2832); ink('#6a3324', 0.75); }
      else if (FEM) {
        ctx.beginPath();
        ctx.moveTo(-RXH * 0.32, HCY + 5.8); ctx.quadraticCurveTo(-RXH * 0.16, HCY + 5.32, 0, HCY + 5.66); ctx.quadraticCurveTo(RXH * 0.16, HCY + 5.32, RXH * 0.32, HCY + 5.8);
        ctx.quadraticCurveTo(RXH * 0.16, HCY + 6.9, 0, HCY + 6.84); ctx.quadraticCurveTo(-RXH * 0.16, HCY + 6.9, -RXH * 0.32, HCY + 5.8);
        ctx.closePath(); ctx.fillStyle = LIP; ctx.fill(); ctx.strokeStyle = LIP_S; ctx.lineWidth = 0.8; ctx.stroke();
        fold(-RXH * 0.15, HCY + 6.22, 0, HCY + 6.42, RXH * 0.15, HCY + 6.2, LIP_H, 0.8, 0.9);
      } else {
        ctx.beginPath(); ctx.moveTo(-RXH * 0.27, HCY + 5.9); ctx.quadraticCurveTo(-RXH * 0.04, HCY + 6.28, RXH * 0.30, HCY + 5.62);
        ctx.strokeStyle = '#6f3d2c'; ctx.lineWidth = 0.95; ctx.stroke();
        fold(-RXH * 0.12, HCY + 6.6, 0.2, HCY + 6.75, RXH * 0.3, HCY + 6.4, 'rgba(140,84,54,.5)', 0.75, 0.75);
      }
    } else {
      // 侧面（朝右）
      eye(RXH * 0.62, HCY + 1.55, RXH * 0.24, RYH * (FEM ? 0.28 : 0.24), 1, FEM);
      // 眉毛在头发之后统一画
      // 鼻翼 / 唇线
      fold(RXH * 0.78, HCY + 3.3, RXH * 0.96, HCY + 3.7, RXH * 0.86, HCY + 4.15, 'rgba(150,90,60,.65)', 0.8, 0.7);
      if (mouthOpen) { ctx.beginPath(); ctx.ellipse(RXH * 0.78, HCY + 5.7, 1.4, 1.2, 0, 0, 6.2832); ink('#6a3324', 0.75); }
      else if (FEM) {
        ctx.beginPath();
        ctx.moveTo(RXH * 0.42, HCY + 5.55); ctx.quadraticCurveTo(RXH * 0.78, HCY + 5.9, RXH * 1.02, HCY + 5.32);
        ctx.quadraticCurveTo(RXH * 0.9, HCY + 6.5, RXH * 0.62, HCY + 6.42); ctx.quadraticCurveTo(RXH * 0.46, HCY + 6.1, RXH * 0.42, HCY + 5.55);
        ctx.closePath(); ctx.fillStyle = LIP; ctx.fill(); ctx.strokeStyle = LIP_S; ctx.lineWidth = 0.75; ctx.stroke();
      } else {
        fold(RXH * 0.50, HCY + 5.7, RXH * 0.74, HCY + 5.95, RXH * 0.95, HCY + 5.35, '#6f3d2c', 0.95, 0.95);
      }
    }
  }

  // ================= 头发（前发 / 侧发 / 后发） =================
  if (!FEM) {
    if (dir === 1) {
      // 正面：凌乱黑短发，碎刘海停在眉上，露出眉眼
      ctx.beginPath();
      ctx.moveTo(-RXH - 0.9, HCY + 1.8);
      ctx.quadraticCurveTo(-RXH - 1.6, HCY - 1.6, -RXH - 1.2, HCY - 4.4);
      ctx.bezierCurveTo(-RXH - 0.8, HCY - 8.6, -3.4, HCY - 10.2, -2.2, HCY - 10.0);
      ctx.lineTo(-2.8, HCY - 11.6); ctx.lineTo(-0.6, HCY - 10.2); ctx.lineTo(0.8, HCY - 12.0); ctx.lineTo(2.4, HCY - 9.9);
      ctx.lineTo(4.2, HCY - 10.8); ctx.lineTo(4.0, HCY - 8.8);
      ctx.bezierCurveTo(RXH + 0.6, HCY - 8.0, RXH + 1.6, HCY - 3.2, RXH + 0.9, HCY + 1.8);
      // 右鬓角
      ctx.quadraticCurveTo(RXH + 0.1, HCY + 0.6, RXH - 0.4, HCY - 2.0);
      ctx.quadraticCurveTo(RXH - 0.9, HCY - 3.0, RXH - 1.6, HCY - 3.2);
      // 碎刘海（从右到左，发尖停在眉上）
      ctx.quadraticCurveTo(RXH - 1.8, HCY - 2.2, 4.0, HCY - 1.6);
      ctx.quadraticCurveTo(3.6, HCY - 4.6, 2.8, HCY - 6.6);
      ctx.quadraticCurveTo(2.0, HCY - 4.2, 1.4, HCY - 1.8);
      ctx.quadraticCurveTo(0.6, HCY - 4.8, -0.4, HCY - 7.0);
      ctx.quadraticCurveTo(-1.2, HCY - 4.2, -2.0, HCY - 2.0);
      ctx.quadraticCurveTo(-3.0, HCY - 4.8, -4.0, HCY - 6.2);
      ctx.quadraticCurveTo(-4.4, HCY - 3.8, -5.4, HCY - 2.4);
      ctx.quadraticCurveTo(-RXH + 0.2, HCY - 2.2, -RXH + 0.3, HCY - 0.4);
      ctx.quadraticCurveTo(-RXH + 0.1, HCY + 1.0, -RXH - 0.9, HCY + 1.8);
      ctx.closePath(); ink(HAIR, 1.05);
      // 发束与高光
      ctx.strokeStyle = HAIR_H; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(-4.2, HCY - 7.0); ctx.quadraticCurveTo(-0.8, HCY - 9.4, 3.8, HCY - 8.0); ctx.stroke();
      ctx.strokeStyle = HAIR_M; ctx.lineWidth = 1.0;
      ctx.beginPath(); ctx.moveTo(-5.4, HCY - 5.4); ctx.quadraticCurveTo(-6.4, HCY - 3.2, -6.2, HCY - 0.6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(5.4, HCY - 5.4); ctx.quadraticCurveTo(6.4, HCY - 3.2, 6.1, HCY - 0.6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-0.8, HCY - 8.2); ctx.quadraticCurveTo(-1.6, HCY - 5.6, -1.8, HCY - 3.4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(2.0, HCY - 8.2); ctx.quadraticCurveTo(2.2, HCY - 5.8, 2.6, HCY - 4.0); ctx.stroke();
      // 翘起的发梢
      fold(-RXH - 0.4, HCY - 7.4, -RXH - 2.0, HCY - 9.0, -RXH - 1.8, HCY - 6.2, HAIR, 1.7, 0.95);
      fold(RXH + 0.2, HCY - 7.8, RXH + 1.8, HCY - 9.2, RXH + 1.5, HCY - 6.4, HAIR, 1.5, 0.95);
    } else if (dir === 0) {
      // 侧面：短碎发，露出眉骨与眼睛，后颈微翘
      ctx.beginPath();
      ctx.moveTo(RXH + 0.8, HCY - 2.0);
      ctx.lineTo(RXH + 1.9, HCY - 3.0); ctx.lineTo(RXH + 0.9, HCY - 4.0);
      ctx.bezierCurveTo(RXH + 0.4, HCY - 8.6, 2.0, HCY - 10.8, -1.2, HCY - 10.2);
      ctx.lineTo(-2.0, HCY - 11.8); ctx.lineTo(-3.0, HCY - 10.2); ctx.lineTo(-4.6, HCY - 10.8); ctx.lineTo(-5.0, HCY - 8.8);
      ctx.bezierCurveTo(-RXH - 1.8, HCY - 7.4, -RXH - 2.6, HCY - 3.0, -RXH - 1.8, HCY - 0.4);
      ctx.lineTo(-RXH - 2.6, HCY + 0.6); ctx.lineTo(-RXH - 1.0, HCY + 1.4);
      ctx.lineTo(-RXH - 1.8, HCY + 3.0); ctx.lineTo(-RXH + 0.2, HCY + 2.6);
      ctx.quadraticCurveTo(-RXH + 1.6, HCY + 2.0, -RXH + 1.9, HCY + 0.6);
      ctx.quadraticCurveTo(-2.4, HCY - 0.2, -1.8, HCY - 2.0);
      ctx.quadraticCurveTo(-0.8, HCY + 0.2, 0.6, HCY + 0.2);
      ctx.quadraticCurveTo(0.4, HCY - 2.0, 1.4, HCY - 3.8);
      ctx.quadraticCurveTo(2.0, HCY - 2.2, RXH + 0.8, HCY - 2.0);
      ctx.closePath(); ink(HAIR, 1.05);
      ctx.strokeStyle = HAIR_H; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(-4.2, HCY - 7.0); ctx.quadraticCurveTo(-0.6, HCY - 9.4, 3.4, HCY - 7.8); ctx.stroke();
      ctx.strokeStyle = HAIR_M; ctx.lineWidth = 1.0;
      ctx.beginPath(); ctx.moveTo(-5.4, HCY - 5.4); ctx.quadraticCurveTo(-7.0, HCY - 2.8, -6.6, HCY + 0.2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-4.6, HCY - 4.0); ctx.quadraticCurveTo(-5.2, HCY - 1.4, -4.6, HCY + 1.8); ctx.stroke();
      fold(-2.2, HCY - 10.6, -1.9, HCY - 12.2, -1.6, HCY - 9.8, HAIR, 1.6, 0.95);
    } else {
      // 背面：后脑短发 + 发旋 + 颈后碎发
      ctx.beginPath();
      ctx.moveTo(-RXH - 0.2, HCY + 1.8);
      ctx.bezierCurveTo(-RXH - 2.0, HCY - 1.0, -RXH - 1.4, HCY - 9.0, -2.0, HCY - 10.2);
      ctx.lineTo(-1.4, HCY - 11.6); ctx.lineTo(0.6, HCY - 10.4); ctx.lineTo(2.6, HCY - 11.4); ctx.lineTo(3.0, HCY - 9.4);
      ctx.bezierCurveTo(RXH + 1.6, HCY - 8.6, RXH + 2.0, HCY - 2.2, RXH + 0.4, HCY + 1.8);
      ctx.lineTo(RXH - 0.6, HCY + 4.4); ctx.lineTo(4.0, HCY + 6.4); ctx.lineTo(2.4, HCY + 5.2); ctx.lineTo(1.2, HCY + 8.0); ctx.lineTo(-0.4, HCY + 5.8); ctx.lineTo(-2.0, HCY + 8.2); ctx.lineTo(-3.2, HCY + 5.4); ctx.lineTo(-4.8, HCY + 7.2); ctx.lineTo(-4.2, HCY + 4.2);
      ctx.closePath(); ink(HAIR, 1.05);
      ctx.strokeStyle = HAIR_H; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(-4.8, HCY - 6.8); ctx.quadraticCurveTo(-1.2, HCY - 9.4, 3.4, HCY - 8.2); ctx.stroke();
      ctx.strokeStyle = HAIR_M; ctx.lineWidth = 1.0;
      ctx.beginPath(); ctx.moveTo(-4.8, HCY - 3.0); ctx.quadraticCurveTo(-3.0, HCY + 0.8, -3.8, HCY + 4.2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(4.0, HCY - 3.0); ctx.quadraticCurveTo(5.2, HCY + 0.6, 4.4, HCY + 4.0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-0.4, HCY - 6.2); ctx.quadraticCurveTo(1.2, HCY - 1.6, 0.2, HCY + 5.6); ctx.stroke();
    }
  } else {
    const sw2 = swayH;
    if (dir === 1) {
      // 正面：八字刘海 + 两侧修饰脸型的微卷发束（发尾到下颌 / 颈侧）
      ctx.beginPath();
      ctx.moveTo(-RXH - 1.5, HCY + 7.2);
      ctx.bezierCurveTo(-RXH - 2.4, HCY + 3.2, -RXH - 2.0, HCY - 3.2, -RXH - 1.2, HCY - 5.8);
      ctx.bezierCurveTo(-RXH - 0.6, HCY - 10.6, -2.2, HCY - 11.6, 0.4, HCY - 11.2);
      ctx.bezierCurveTo(3.2, HCY - 11.6, RXH + 0.6, HCY - 10.4, RXH + 1.2, HCY - 5.8);
      ctx.bezierCurveTo(RXH + 2.0, HCY - 3.0, RXH + 2.4, HCY + 3.2, RXH + 1.5, HCY + 6.8);
      // 右侧发束末端卷曲
      ctx.quadraticCurveTo(RXH + 2.4 + sw2 * 0.35, HCY + 8.6, RXH + 0.6 + sw2 * 0.4, HCY + 8.0);
      ctx.quadraticCurveTo(RXH + 0.2, HCY + 5.6, RXH - 0.2, HCY + 3.4);
      ctx.quadraticCurveTo(RXH - 0.8, HCY + 0.6, RXH - 1.4, HCY - 1.6);
      // 右侧八字刘海
      ctx.quadraticCurveTo(RXH - 0.4, HCY - 4.6, 2.4, HCY - 8.0);
      ctx.quadraticCurveTo(1.2, HCY - 7.4, 0.4, HCY - 8.6);
      // 左侧八字刘海
      ctx.quadraticCurveTo(-1.6, HCY - 7.0, -3.4, HCY - 7.4);
      ctx.quadraticCurveTo(-RXH + 0.5, HCY - 4.4, -RXH + 1.0, HCY - 1.4);
      ctx.quadraticCurveTo(-RXH + 0.2, HCY + 1.4, -RXH - 0.2, HCY + 4.0);
      ctx.quadraticCurveTo(-RXH - 0.6, HCY + 6.0, -RXH - 0.6 + sw2 * 0.4, HCY + 8.2);
      ctx.quadraticCurveTo(-RXH - 2.2 + sw2 * 0.3, HCY + 8.8, -RXH - 1.5, HCY + 7.2);
      ctx.closePath(); ink(HAIR, 1.1);
      ctx.strokeStyle = HAIR_H; ctx.lineWidth = 1.15;
      ctx.beginPath(); ctx.moveTo(-4.0, HCY - 9.0); ctx.quadraticCurveTo(-0.4, HCY - 10.8, 3.4, HCY - 9.6); ctx.stroke();
      ctx.strokeStyle = HAIR_M; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(0.8, HCY - 9.2); ctx.quadraticCurveTo(2.6, HCY - 6.6, 4.4, HCY - 5.0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-1.2, HCY - 9.4); ctx.quadraticCurveTo(-2.6, HCY - 6.8, -4.4, HCY - 4.8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(RXH + 0.6, HCY + 1.4); ctx.quadraticCurveTo(RXH + 1.4, HCY + 4.4, RXH + 0.8 + sw2 * 0.3, HCY + 7.4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-RXH - 0.6, HCY + 1.4); ctx.quadraticCurveTo(-RXH - 1.4, HCY + 4.4, -RXH - 0.8 + sw2 * 0.3, HCY + 7.2); ctx.stroke();
      // 发丝高光
      fold(-4.6, HCY - 6.2, -5.4, HCY - 2.0, -5.0 + sw2 * 0.2, HCY + 3.4, 'rgba(214,164,108,.48)', 0.85, 0.7);
      fold(4.8, HCY - 6.0, 5.4, HCY - 1.8, 5.0 + sw2 * 0.2, HCY + 3.2, 'rgba(214,164,108,.4)', 0.85, 0.65);
    } else if (dir === 0) {
      // 侧面：齐肩微卷短发，八字刘海扫过额头，发尾在颈后微翘
      ctx.beginPath();
      ctx.moveTo(RXH + 0.5, HCY - 4.8);
      ctx.lineTo(RXH + 1.9, HCY - 2.4);
      ctx.lineTo(RXH + 0.2, HCY - 2.6);
      ctx.bezierCurveTo(RXH - 1.0, HCY - 9.0, -2.2, HCY - 11.4, -RXH - 0.8, HCY - 8.2);
      ctx.bezierCurveTo(-RXH - 2.6, HCY - 4.4, -RXH - 3.0, HCY + 2.6, -RXH - 2.0 + sw2 * 0.3, HCY + 8.4);
      ctx.quadraticCurveTo(-RXH - 3.0 + sw2, HCY + 11.0, -RXH - 1.2 + sw2, HCY + 10.2);
      ctx.quadraticCurveTo(RXH - 1.8 + sw2 * 0.5, HCY + 11.8, RXH - 1.8 + sw2 * 0.5, HCY + 9.2);
      ctx.quadraticCurveTo(RXH - 2.2, HCY + 6.2, -1.4, HCY + 3.4);
      ctx.quadraticCurveTo(0.0, HCY + 1.2, 0.0, HCY - 1.2);
      ctx.quadraticCurveTo(RXH - 2.0, HCY - 1.6, RXH + 0.5, HCY - 4.8);
      ctx.closePath(); ink(HAIR, 1.1);
      ctx.strokeStyle = HAIR_H; ctx.lineWidth = 1.15;
      ctx.beginPath(); ctx.moveTo(-4.2, HCY - 7.8); ctx.quadraticCurveTo(-1.0, HCY - 10.0, 2.8, HCY - 8.8); ctx.stroke();
      ctx.strokeStyle = HAIR_M; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(-5.4, HCY - 5.2); ctx.quadraticCurveTo(-RXH - 2.0, HCY - 1.4, -RXH - 1.6, HCY + 3.6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-RXH - 1.4, HCY + 4.8); ctx.quadraticCurveTo(-RXH - 2.0, HCY + 7.4, -RXH - 1.0 + sw2 * 0.5, HCY + 9.6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-3.4, HCY - 1.2); ctx.quadraticCurveTo(-4.0, HCY + 1.6, -3.2 + sw2 * 0.3, HCY + 4.6); ctx.stroke();
      fold(-4.2, HCY - 6.8, -5.2, HCY - 2.4, -4.8 + sw2 * 0.2, HCY + 2.2, 'rgba(214,164,108,.46)', 0.85, 0.68);
    } else {
      // 背面：微卷波波头后视，发尾到颈根
      ctx.beginPath();
      ctx.moveTo(-RXH - 1.0, HCY + 1.6);
      ctx.bezierCurveTo(-RXH - 2.2, HCY - 3.4, -RXH - 1.2, HCY - 9.8, 0, HCY - 10.2);
      ctx.bezierCurveTo(RXH + 1.2, HCY - 9.8, RXH + 2.2, HCY - 3.4, RXH + 1.0, HCY + 1.6);
      ctx.bezierCurveTo(RXH + 2.6, HCY + 5.0, RXH + 2.6, HCY + 8.6, RXH + 1.6 + sw2 * 0.35, HCY + 11.4);
      ctx.quadraticCurveTo(RXH + 0.4 + sw2, HCY + 13.4, RXH - 1.4 + sw2, HCY + 11.8);
      ctx.quadraticCurveTo(1.8, HCY + 13.8, 0.0 + sw2 * 0.4, HCY + 12.2);
      ctx.quadraticCurveTo(-2.0, HCY + 14.0, -3.2 + sw2 * 0.5, HCY + 11.6);
      ctx.quadraticCurveTo(-RXH + 0.4 + sw2, HCY + 13.4, -RXH - 1.2 + sw2, HCY + 11.2);
      ctx.bezierCurveTo(-RXH - 2.6, HCY + 8.4, -RXH - 2.4, HCY + 4.8, -RXH - 1.0, HCY + 1.6);
      ctx.closePath(); ink(HAIR, 1.1);
      ctx.strokeStyle = HAIR_H; ctx.lineWidth = 1.15;
      ctx.beginPath(); ctx.moveTo(-4.2, HCY - 7.6); ctx.quadraticCurveTo(-0.6, HCY - 9.6, 3.4, HCY - 8.2); ctx.stroke();
      ctx.strokeStyle = HAIR_M; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(0.2, HCY - 8.4); ctx.quadraticCurveTo(1.0, HCY + 1.0, 0.4 + sw2 * 0.3, HCY + 11.2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-4.6, HCY - 5.4); ctx.quadraticCurveTo(-5.4, HCY + 1.0, -4.8 + sw2 * 0.4, HCY + 9.8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(4.6, HCY - 5.4); ctx.quadraticCurveTo(5.4, HCY + 1.0, 4.8 + sw2 * 0.4, HCY + 9.8); ctx.stroke();
      fold(-4.0, HCY - 6.0, -4.6, HCY + 1.0, -3.8 + sw2 * 0.3, HCY + 8.6, 'rgba(214,164,108,.4)', 0.85, 0.65);
    }
  }

  // ---- 眉毛（画在刘海之上） ----
  if (dir !== -1) {
    ctx.strokeStyle = BROW; ctx.lineCap = 'round';
    if (dir === 1) {
      if (FEM) {
        ctx.lineWidth = 1.0;
        ctx.beginPath(); ctx.moveTo(-RXH * 0.68, HCY - 1.6); ctx.quadraticCurveTo(-RXH * 0.5, HCY - 2.9, -RXH * 0.25, HCY - 2.3); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(RXH * 0.68, HCY - 1.6); ctx.quadraticCurveTo(RXH * 0.5, HCY - 2.9, RXH * 0.25, HCY - 2.3); ctx.stroke();
      } else {
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(-RXH * 0.74, HCY - 1.6); ctx.lineTo(-RXH * 0.24, HCY - 1.9); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(RXH * 0.74, HCY - 1.6); ctx.lineTo(RXH * 0.24, HCY - 1.9); ctx.stroke();
      }
    } else {
      ctx.lineWidth = FEM ? 1.0 : 1.35;
      ctx.beginPath(); ctx.moveTo(RXH * 0.26, HCY - 1.5); ctx.quadraticCurveTo(RXH * 0.52, HCY - (FEM ? 2.5 : 2.1), RXH * 0.82, HCY - 1.7); ctx.stroke();
    }
  }

  ctx.restore();   // 结束头部缩放

  // 手臂：正面 / 背面两只都画在最上层；侧面只画近侧（远侧手臂已提前画在躯干后面）
  const armF = armDraw(1, modeF, true);
  if (dir !== 0) armDraw(-1, modeB, true);
  ctx.restore();   // 结束躯干组

  // ---- 手部局部坐标 → 世界坐标 ----
  const toW = (h) => [hipX + h[0] * Math.cos(rot) - h[1] * Math.sin(rot), hipY + h[0] * Math.sin(rot) + h[1] * Math.cos(rot)];

  // ---- 手里拿的工具 / 食物 ----
  const drawHeldTool = (hw, ang, wid) => {
    ctx.save(); ctx.translate(hw[0], hw[1]); ctx.rotate(ang);
    if (wid === 'spear') {
      ctx.strokeStyle = OUTC; ctx.lineWidth = 3.8; ctx.beginPath(); ctx.moveTo(0, 11); ctx.lineTo(0, -43); ctx.stroke();
      ctx.strokeStyle = '#b9a56a'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(0, 11); ctx.lineTo(0, -43); ctx.stroke();
      ctx.strokeStyle = 'rgba(80,62,32,.65)'; ctx.lineWidth = 1.1;
      for (const ly of [-28, -15, -2]) { ctx.beginPath(); ctx.moveTo(-2, ly); ctx.lineTo(2, ly); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(-4.2, -41); ctx.lineTo(0, -55); ctx.lineTo(4.2, -41); ctx.closePath();
      ctx.fillStyle = '#d9d8ca'; ctx.fill(); ctx.strokeStyle = OUTC; ctx.lineWidth = 1.8; ctx.stroke();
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
    } else if (wid === 'pick') {
      ctx.strokeStyle = OUTC; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, 7); ctx.lineTo(0, -22); ctx.stroke();
      ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 3.0; ctx.beginPath(); ctx.moveTo(0, 7); ctx.lineTo(0, -22); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-9, -20); ctx.quadraticCurveTo(0, -27, 9, -20); ctx.strokeStyle = OUTC; ctx.lineWidth = 5; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-9, -20); ctx.quadraticCurveTo(0, -27, 9, -20); ctx.strokeStyle = '#c2c4ba'; ctx.lineWidth = 3.0; ctx.stroke();
    } else {
      ctx.strokeStyle = OUTC; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, 7); ctx.lineTo(0, -22); ctx.stroke();
      ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 3.0; ctx.beginPath(); ctx.moveTo(0, 7); ctx.lineTo(0, -22); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-2, -22); ctx.quadraticCurveTo(12, -24, 13, -13); ctx.quadraticCurveTo(6, -14, -2, -12); ctx.closePath();
      ctx.fillStyle = '#cdd2d8'; ctx.fill(); ctx.strokeStyle = OUTC; ctx.lineWidth = 2.0; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(4, -20); ctx.quadraticCurveTo(10, -20, 10.6, -15); ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = 1.3; ctx.stroke();
    }
    ctx.restore();
  };
  if (kind === 'chop' && toolA !== null) {
    const hw = toW([armF.ax, armF.ay]);
    const hasAxe = has('axe'), hasPick = !hasAxe && has('pick');
    drawHeldTool(hw, toolA + lean, hasPick ? 'pick' : 'axe');
  }
  if (stKind === 'hand' && handExt > 0.04) {
    const wid = currentWeaponId();
    if (wid !== 'fist') {
      const hw = toW([armF.ax, armF.ay]);
      drawHeldTool(hw, -0.55 + handExt * 1.95 + lean, wid);
    }
  }
  if (eating) {
    const hw = toW([armF.ax, armF.ay]);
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
 * v0.23 空击拖影 / 扬尘（屏幕坐标，画在角色之后）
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