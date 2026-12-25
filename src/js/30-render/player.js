/* ---------- 主角：漫剧风手绘 · 三向视图 · 两段关节 IK 步态 · 走 / 跑 · 男 / 女两套形象 ----------
 * 画法要点（区别于“木偶感”的关键）：
 *   1) 四肢用「收腰的整条轮廓」画（根部粗、关节略收、末端细），一条路径描边一次、填色一次，关节处没有接缝；
 *   2) 细的暖棕描边（约 1.2px）代替粗黑线，赛璐璐两段式明暗（暗部一条色带 + 少量高光）；
 *   3) 头部是「宽颅 + 收下颌」的漫剧脸型，眼睛只画上睫毛线 + 虹膜 + 高光，不画眼圈；
 *   4) 头发分「后发 / 前发」两层，带发簇、高光带和发丝线，走跑时发梢与衣摆有次级摆动。
 *   男：蓬松黑碎发（偏分碎刘海）、敞开的灰紫旧衬衫（袖卷到肘上、胸袋）、脏米白背心、橄榄棕多口袋工装长裤、棕色系带军靴
 *   女：暖棕齐肩微卷短发（八字刘海）、黑色高领无袖背心、腰间系一件黑皮夹克、黑色多口袋工装长裤、黑色系带军靴、手腕缠黑带
 */
function drawPlayerAt(sx, sy, p, time) {
  const FEM = p.gender === 'f';
  const dir = p.dirv === undefined ? 0 : p.dirv;   // 0 侧面 / 1 正面 / -1 背面
  const moving = !!p.moving;
  const ph = p.anim * 11;
  const amp = p.ampS === undefined ? (moving ? 1 : 0) : p.ampS;   // 步幅（0 站立 → 1 走 → 1.56 跑）
  const amp1 = Math.min(1, amp);
  const sw = moving ? Math.sin(ph) * amp1 : 0;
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
  // 手击：0-0.24 收拳蓄力 → 0.24-0.68 出拳并停顿 → 0.68-1 收招
  const handExt = stKind === 'hand'
    ? (stU < 0.24 ? 0 : stU < 0.68 ? easeOut3((stU - 0.24) / 0.28) : 1 - easeInOut2((stU - 0.68) / 0.32))
    : 0;
  // 踢腿：0-0.26 提膝蓄力 → 0.26-0.68 踹出并停顿 → 0.68-1 收腿
  const kickCh = stKind === 'kick'
    ? (stU < 0.26 ? easeOut3(stU / 0.26) : stU < 0.68 ? 1 : 1 - easeOut3((stU - 0.68) / 0.32))
    : 0;
  const kickExt = stKind === 'kick'
    ? (stU < 0.26 ? 0 : stU < 0.68 ? easeOut3((stU - 0.26) / 0.26) : 1 - easeInOut2((stU - 0.68) / 0.32))
    : 0;

  // ---------- 姿态 ----------
  let lean = 0, crouch = 0, toolA = null, modeF = 'rest', modeB = 'rest';
  if (kind === 'chop') { crouch = 2; lean = 0.09 + sinT * 0.035; toolA = -2.4 + (sinT * 0.5 + 0.5) * 2.7; modeF = 'up'; }
  else if (kind === 'shake') { lean = 0.03 + sinT * 0.02; modeF = 'shake'; modeB = 'shake'; }
  else if (kind === 'crouch') { crouch = 15 + sinT * 1.6; lean = 0.30; modeF = 'reach'; modeB = dir === 0 ? 'rest' : 'reach'; }
  else if (kind === 'cook') { lean = 0.11; modeF = sinT > 0.1 ? 'reach' : 'fwd'; modeB = dir === 0 ? 'rest' : 'fwd'; }
  else if (moving) lean = (running ? 0.19 : 0.05) * amp1;
  else lean = Math.sin(time * 1.5) * 0.012;
  if (eating) modeF = 'mouth';
  if (p.sick) lean += 0.05;
  if (stKind === 'hand') { modeF = 'punch'; modeB = 'guard'; lean += 0.10 * handExt; }
  else if (stKind === 'kick') { modeF = 'guard'; modeB = 'guard'; lean -= 0.13 * kickExt; }
  if (moving && modeF === 'rest') { modeF = 'swing'; modeB = 'swing'; }

  // ---------- 配色 ----------
  const OUTC = '#2a1c15';
  const SKIN = FEM ? '#ffd7b5' : '#f2bf90';
  const SKIN_S = FEM ? '#ebae88' : '#d79866';
  const SKIN_H = FEM ? '#ffeede' : '#fbd8b2';
  const SKIN_FAR = FEM ? '#f0b894' : '#d9a273';
  const HAIR = FEM ? '#43281a' : '#1c1a1e';
  const HAIR_M = FEM ? '#744729' : '#35323c';
  const HAIR_H = FEM ? '#b17a46' : '#605c6e';
  const BROW = FEM ? '#5a3620' : '#1d140e';
  const IRIS = FEM ? '#7a4c2a' : '#5f4024';
  const IRIS_L = FEM ? '#c48e52' : '#a87840';
  const LIP = '#c96a62', LIP_S = '#9c4a46', LIP_H = '#f3b6ae';
  // 男装（参考图：灰紫旧衬衫 / 米白脏背心 / 橄榄棕工装裤）
  const SHIRT = '#8e869e', SHIRT_S = '#6a637c', SHIRT_H = '#bcb3cc', SHIRT_D = '#4b4458';
  const TANK = '#ece2cc', TANK_S = '#c4b79c';
  const PANT = '#6f6a48', PANT_S = '#4e4a32', PANT_H = '#8f8760', PANT_T = '#a3936a', PANT_G = '#58533a';
  const PANT_FAR = '#5a563a', PANT_FAR_S = '#403d2a';
  const PANT_FAR_H = '#716c4e';
  // 女装（参考图：黑背心 / 系腰黑皮衣 / 黑工装裤 / 黑军靴）
  const TOP = '#26252c', TOP_S = '#101015', TOP_H = '#565870';
  const JKT = '#26262d', JKT_S = '#0d0d12', JKT_H = '#6d6f80';
  const SHORT = '#1f1f27', SHORT_S = '#0c0c11';

  // ---------- 骨架 ----------
  const L_TH = 22.4, L_SH = 22.4;             // 大腿 / 小腿
  const L_UA = 11.2, L_FA = 11.4;             // 上臂 / 前臂
  const ANK_Y = -3.6;                          // 脚踝离地
  const HIP0 = -48.4;                          // 站立髋高
  const SH_Y = -24;                            // 肩（躯干局部坐标）
  const RXH = FEM ? 8.0 : 8.2, RYH = FEM ? 8.8 : 9.0;
  const HCY = SH_Y - 3.0 - RYH * 0.9;          // 头心
  const TW = FEM ? 8.6 : 10.4;                 // 肩 / 胸半宽
  const HW = FEM ? 6.6 : 8.2;                  // 腰半宽
  const HPW = FEM ? 8.2 : 8.4;                 // 胯半宽
  const SHX = FEM ? 8.8 : 10.2;                // 正 / 背面肩关节 X
  const SHX_N = FEM ? -0.6 : -0.8;             // 侧面近侧肩 X
  const SHX_F = FEM ? -2.6 : -3.2;             // 侧面远侧肩 X
  const HIP_X = FEM ? 4.8 : 5.0;
  const ANK_X = FEM ? 6.0 : 6.8;
  const FS = FEM ? 0.70 : 0.76;                // 脚的大小
  const bobAmp = FEM ? 0.86 : 1;
  const KS = 0.82;                            // 头部整体缩放（漫剧比例：头略小、腿偏长）
  const headXform = () => { ctx.translate(0, SH_Y - 2.4); ctx.scale(KS, KS); ctx.translate(0, -(SH_Y - 2.4)); };

  const bob = moving ? Math.abs(Math.sin(ph - 0.35)) * (running ? 3.4 : 1.9) * amp1 * bobAmp : Math.sin(time * 1.6) * 0.5 * bobAmp;
  const hipY = HIP0 + crouch * 0.62 + bob * 0.55;
  const hipSway = (dir !== 0 && moving) ? Math.sin(ph) * 1.0 : 0;
  const hipX = dir === 0 ? 0 : hipSway;
  const swayH = moving ? Math.sin(ph * 0.9 + 0.6) * (running ? 2.6 : 1.3) * amp1 : Math.sin(time * 1.3) * 0.6;
  const swayCloth = moving ? Math.sin(ph * 2 + 0.4) * (running ? 2.0 : 0.9) * amp1 : Math.sin(time * 1.7) * 0.4;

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
  // 收腰肢体：一条轮廓（两端带圆头），先描边后填色，再沿背光侧铺一条暗部色带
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
  // open=true：根部不描边（肩膀处和衣服连成一体，不出现“球状肩”）
  const limb = (pts, ws, fill, shade, lw, open) => {
    limbPath(pts, ws, open);
    ctx.strokeStyle = OUTC; ctx.lineWidth = (lw || 1.15) * 2; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.fillStyle = fill; ctx.fill();
    if (open) { ctx.beginPath(); ctx.arc(pts[0][0], pts[0][1], ws[0] / 2, 0, 6.2832); ctx.fill(); }
    if (shade) {
      ctx.save(); ctx.clip();
      ctx.beginPath();
      for (let i = 0; i < pts.length; i++) {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
        let [nx, ny] = perp(a[0], a[1], b[0], b[1]);
        if (nx < 0) { nx = -nx; ny = -ny; }
        const w = ws[i] * 0.66;
        const x = pts[i][0] + nx * w, y = pts[i][1] + ny * w;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = shade; ctx.lineWidth = 3.0; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
      ctx.restore();
    }
  };
  // 任意路径：细描边 + 填色
  const ink = (fill, lw) => {
    ctx.strokeStyle = OUTC; ctx.lineWidth = (lw || 1.15) * 2; ctx.lineJoin = 'round'; ctx.stroke();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  };

  // ---------- 地面软阴影 ----------
  ell(sx, sy + 1.5, 19 - crouch * 0.2 + (running ? 2 : 0), 6.6 - crouch * 0.12, 'rgba(0,0,0,.11)');
  ell(sx, sy + 1.2, 13 - crouch * 0.16, 4.5 - crouch * 0.08, 'rgba(0,0,0,.16)');
  ell(sx, sy + 1.0, 7.6, 2.7, 'rgba(0,0,0,.2)');

  ctx.save();
  ctx.translate(sx, sy);
  if (dir === 0 && p.face < 0) ctx.scale(-1, 1);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';

  // ================= 腿 =================
  const legs = [];
  if (dir === 0) {
    if (stKind === 'kick') {
      // 支撑腿站直；近侧腿：提膝 → 向前踹出（脚踝抬到腰高）→ 收回
      legs.push({ R: IK(0, hipY, -3.0, ANK_Y, L_TH, L_SH, -1), dx: -1, far: true, rot: 0 });
      const kax = 2.4 + (12 - 2.4) * kickCh + (34 - 12) * kickExt;
      const kay = ANK_Y - 25.4 * kickCh + 7.0 * kickExt;
      const Rk = IK(0, hipY, kax, kay, L_TH, L_SH, -1);
      legs.push({ R: Rk, dx: 1, far: false, rot: -0.12 - 0.5 * kickExt });
    } else {
      const A = 10.6 * amp, LH = 6.0 * amp;
      const mk = (phi, dx, far) => {
        let fx = Math.sin(phi) * A + (running ? 1.8 * amp1 : 0);
        if (!moving) fx = dx > 0 ? 2.4 : -3.2;
        const lift = moving ? LH * Math.pow(Math.max(0, Math.cos(phi)), 1.15) : 0;
        const R = IK(0, hipY, fx, ANK_Y - lift, L_TH, L_SH, -1);
        legs.push({ R, dx, far, rot: moving ? (running ? -0.55 : -0.4) * Math.sin(phi + (running ? 0.5 : 0.55)) * amp1 : 0 });
      };
      mk(ph + Math.PI, -1, true);
      mk(ph, 1, false);
    }
  } else {
    const LH2 = 5.8 * amp;
    for (const dx of [-1, 1]) {
      if (stKind === 'kick' && dx === 1) {
        // 正面 / 背面：右腿提膝向前踹出（朝镜头方向抬脚）
        const hx = hipX + dx * HIP_X;
        const ax = hipX + dx * (ANK_X + 1.4 * kickCh + 2.6 * kickExt);
        const ay = ANK_Y - 16.5 * kickCh - 3.0 * kickExt;
        const kx = (hx + ax) / 2 + dx * (3.2 + 2.8 * kickExt);
        const ky = (hipY + ay) / 2 - 4.0 * kickCh - 2.5 * kickExt;
        legs.push({ R: { kx, ky, ax, ay }, dx, far: false, rot: dx * (0.18 + 0.25 * kickExt) });
      } else if (stKind === 'kick') {
        const hx = hipX + dx * HIP_X, ax = hipX + dx * ANK_X, ay = ANK_Y;
        legs.push({ R: { kx: (hx + ax) / 2 + dx * 0.5, ky: (hipY + ay) / 2, ax, ay }, dx, far: false, rot: 0 });
      } else {
        const phi = dx > 0 ? ph : ph + Math.PI;
        const lift = moving ? LH2 * Math.pow(Math.max(0, Math.sin(phi)), 1.05) : 0;
        const hx = hipX + dx * HIP_X, ax = hipX + dx * ANK_X + (moving ? Math.sin(phi) * 0.5 : 0), ay = ANK_Y - lift;
        const kx = (hx + ax) / 2 + dx * (running ? 1.6 : 0.5), ky = (hipY + ay) / 2 - lift * 0.25;
        legs.push({ R: { kx, ky, ax, ay }, dx, far: false, rot: 0 });
      }
    }
  }

  // ---------- 军靴（侧面：鞋面 + 鞋底 + 系带；正面/背面：圆鞋尖 + 鞋底） ----------
  const drawFoot = (ax, ay, L, far) => {
    const bootC = FEM ? (far ? '#15151b' : '#20202a') : (far ? '#54381f' : '#6e4c31');
    const bootS = FEM ? '#0a0a0f' : '#3a2616';
    const bootH = FEM ? '#4e5064' : '#a37c54';
    ctx.save(); ctx.translate(ax, ay + 1.2); ctx.rotate(L.rot); ctx.scale(FS, FS);
    if (dir === 0) {
      // 鞋面（鞋头略翘）
      ctx.beginPath();
      ctx.moveTo(-4.4, -3.0);
      ctx.quadraticCurveTo(-4.8, -5.0, -0.6, -4.8);
      ctx.quadraticCurveTo(4.4, -4.4, 8.2, -0.8);
      ctx.quadraticCurveTo(10.6, 0.6, 9.4, 2.2);
      ctx.lineTo(-4.6, 2.2);
      ctx.closePath(); ink(bootC, 0.95);
      // 鞋头受光
      ctx.beginPath(); ctx.moveTo(2.0, -3.4); ctx.quadraticCurveTo(6.0, -2.6, 8.4, 0.0); ctx.strokeStyle = far ? 'rgba(150,124,100,.32)' : bootH; ctx.lineWidth = 1.3; ctx.stroke();
      if (!far) { ctx.strokeStyle = FEM ? '#55586e' : '#cdb086'; ctx.lineWidth = 1.0; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(1.2 + k * 1.9, -3.8 + k * 1.15); ctx.lineTo(3.5 + k * 1.9, -3.2 + k * 1.15); ctx.stroke(); } }
      // 鞋底（深色一整条）
      ctx.beginPath(); ctx.moveTo(-4.9, 1.9); ctx.lineTo(9.8, 1.9); ctx.quadraticCurveTo(10.6, 2.8, 9.5, 3.9); ctx.lineTo(-4.9, 3.9); ctx.closePath(); ink(bootS, 0.9);
    } else {
      ctx.beginPath(); ctx.ellipse(L.dx * 0.6, 0.9, 4.5, 3.1, 0, 0, 6.2832); ink(bootC, 0.95);
      if (!far) { ctx.beginPath(); ctx.ellipse(L.dx * 0.6 - 0.8, 0.2, 2.4, 1.4, 0, Math.PI, Math.PI * 1.75); ctx.strokeStyle = bootH; ctx.lineWidth = 1.0; ctx.stroke(); }
      ctx.beginPath(); ctx.ellipse(L.dx * 0.6, 2.5, 4.4, 1.6, 0, 0, 6.2832); ink(bootS, 0.8);
    }
    ctx.restore();
  };

  const drawLeg = (L) => {
    const { kx, ky, ax, ay } = L.R;
    const hx = dir === 0 ? 0 : hipX + L.dx * HIP_X, hy = hipY + 1.0;
    const far = dir === 0 && L.far;
    // 靴筒配色（女黑 / 男棕）
    const bootC = FEM ? (far ? '#15151b' : '#1f1f28') : (far ? '#54381f' : '#6b4a30');
    const bootS = FEM ? '#0a0a0f' : '#3a2616';
    const bootH = FEM ? '#4f5166' : '#a37c54';
    const laceC = FEM ? '#5a5d76' : '#cfb188';
    // 工装大口袋（正面 / 背面：口袋贴在大腿外侧）
    const sidePocket = (hi, sh, w, h, off, capY) => {
      const px = L.dx * (HIP_X + off), py = hy + (ky - hy) * 0.40;
      ctx.fillStyle = hi; ctx.beginPath(); ctx.roundRect(px - w / 2, py - h / 2, w, h, 1.0); ctx.fill();
      ctx.strokeStyle = sh; ctx.lineWidth = 1.0; ctx.beginPath(); ctx.moveTo(px - w / 2, py - capY); ctx.lineTo(px + w / 2, py - capY); ctx.stroke();
    };
    // 靴筒（裤脚以下到脚踝）+ 受光条 + 鞋带横纹
    const bootShaft = (cx, cy, w0, w1) => {
      limb([[cx + (ax - cx) * 0.08, cy + (ay - cy) * 0.08], [ax, ay + 0.9]], [w0, w1], bootC, bootS, 1.1);
      if (!far) {
        line(cx + (ax - cx) * 0.26 + 2.3, cy + (ay - cy) * 0.26, ax + 2.0, ay - 0.8, bootH, 1.2);
        for (let k = 0; k < 2; k++) {
          const t = 0.40 + k * 0.28;
          line(cx + (ax - cx) * t - 1.7, cy + (ay - cy) * t, cx + (ax - cx) * t + 1.7, cy + (ay - cy) * t - 0.3, laceC, 1.0);
        }
      }
    };
    if (FEM) {
      // 女：黑色多口袋工装长裤 + 黑色军靴
      const base = far ? '#16161c' : '#23232c', sh = far ? '#0b0b10' : '#101016', hi = far ? '#2a2a36' : '#3d4052';
      const cx = kx + (ax - kx) * 0.70, cy = ky + (ay - ky) * 0.70;
      limb([[hx, hy], [kx, ky], [cx, cy]], [9.8, 7.9, 7.4], base, sh, 1.15);
      if (!far) {
        if (dir === 0) {
          const [nx2, ny2] = perp(hx, hy, kx, ky);
          ctx.save(); ctx.translate(hx + (kx - hx) * 0.46 + nx2 * 3.5, hy + (ky - hy) * 0.46 + ny2 * 3.5); ctx.rotate(Math.atan2(ky - hy, kx - hx) - 0.06);
          ctx.fillStyle = hi; ctx.strokeStyle = sh; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.rect(-2.4, -2.9, 4.8, 5.8); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(-2.4, -1.2); ctx.lineTo(2.4, -1.2); ctx.stroke();
          ctx.restore();
        } else sidePocket(hi, sh, 4.6, 6.0, 2.8, -1.4);
        line(kx - 1.6, ky + 0.8, kx + 1.4, ky + 0.4, sh, 1.2);   // 膝部褶皱
        line(hx + (kx - hx) * 0.2, hy + (ky - hy) * 0.2, hx + (kx - hx) * 0.58, hy + (ky - hy) * 0.58, hi, 1.1);
      }
      const [nx, ny] = perp(kx, ky, cx, cy);
      line(cx - nx * 3.3, cy - ny * 3.3, cx + nx * 3.3, cy + ny * 3.3, far ? sh : hi, 2.0);
      bootShaft(cx, cy, 6.8, 6.2);
      drawFoot(ax, ay, L, far);
      return;
    }
    // 男：橄榄棕多口袋工装长裤（沾泥）+ 棕色军靴
    const base = far ? PANT_FAR : PANT, sh = far ? PANT_FAR_S : PANT_S, hi = far ? PANT_FAR_H : PANT_H;
    const cx = kx + (ax - kx) * 0.74, cy = ky + (ay - ky) * 0.74;
    limb([[hx, hy], [kx, ky], [cx, cy]], [10.0, 8.7, 8.0], base, sh, 1.15);
    if (!far) {
      // 泥渍 / 磨旧色斑
      const dirt = (t, o, rx, ry, col, r) => { const [nx, ny] = perp(hx, hy, kx, ky), ux = kx - hx, uy = ky - hy; ctx.save(); ctx.translate(hx + ux * t + nx * o, hy + uy * t + ny * o); ctx.rotate(Math.atan2(uy, ux) + r); ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, 6.2832); ctx.fillStyle = col; ctx.fill(); ctx.restore(); };
      dirt(0.38, 1.2, 3.0, 1.5, 'rgba(164,144,100,.32)', 0.3); dirt(0.72, -1.2, 2.4, 1.2, 'rgba(62,56,36,.34)', -0.3);
      if (dir === 0) {
        const [nx2, ny2] = perp(hx, hy, kx, ky);
        ctx.save(); ctx.translate(hx + (kx - hx) * 0.44 + nx2 * 3.9, hy + (ky - hy) * 0.44 + ny2 * 3.9); ctx.rotate(Math.atan2(ky - hy, kx - hx) - 0.06);
        ctx.fillStyle = hi; ctx.strokeStyle = sh; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.rect(-2.6, -3.0, 5.2, 6.2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-2.6, -1.3); ctx.lineTo(2.6, -1.3); ctx.stroke();
        ctx.restore();
      } else sidePocket(hi, sh, 5.0, 6.4, 2.9, -1.5);
      line(kx - 1.8, ky + 0.8, kx + 1.4, ky + 0.4, sh, 1.2);   // 膝部褶皱
    }
    const [nx, ny] = perp(kx, ky, cx, cy);
    line(cx - nx * 3.5, cy - ny * 3.5, cx + nx * 3.5, cy + ny * 3.5, far ? PANT_FAR_S : PANT_H, 2.1);   // 裤脚收边
    bootShaft(cx, cy, 7.6, 6.9);
    drawFoot(ax, ay, L, far);
  };
  legs.forEach(drawLeg);

  // ================= 躯干组（髋为原点，随前倾旋转） =================
  ctx.save();
  ctx.translate(hipX, hipY);
  const rot = lean * (dir === 0 ? 1 : 0.55);
  ctx.rotate(rot);

  // ---- 女：肩后的披发（在衣服后面） ----
  if (FEM && dir === 1) {
    const sw2 = swayH * 0.5;
    ctx.save(); headXform();
    ctx.beginPath();
    ctx.moveTo(-RXH - 2.4, HCY - 2);
    ctx.bezierCurveTo(-RXH - 4.6, HCY + 6, -RXH - 3.6, HCY + 14, -RXH - 4.6 + sw2, HCY + 20);
    ctx.quadraticCurveTo(-RXH - 3.2 + sw2, HCY + 23.6, -RXH - 1.2 + sw2, HCY + 21.6);
    ctx.quadraticCurveTo(-3, HCY + 23.8, sw2 * 0.6, HCY + 21.8);
    ctx.quadraticCurveTo(3, HCY + 23.8, RXH + 1.2 + sw2, HCY + 21.6);
    ctx.quadraticCurveTo(RXH + 3.2 + sw2, HCY + 23.6, RXH + 4.6 + sw2, HCY + 20);
    ctx.bezierCurveTo(RXH + 3.6, HCY + 14, RXH + 4.6, HCY + 6, RXH + 2.4, HCY - 2);
    ctx.bezierCurveTo(RXH + 2, HCY - 10, -RXH - 2, HCY - 10, -RXH - 2.4, HCY - 2);
    ctx.closePath(); ink(HAIR, 1.15);
    line(-RXH - 2.6, HCY + 6, -RXH - 2.8 + sw2, HCY + 18, HAIR_M, 1.6);
    line(RXH + 2.6, HCY + 6, RXH + 2.8 + sw2, HCY + 18, HAIR_M, 1.6);
    ctx.restore();
  }

  // ---- 手臂目标点（躯干局部坐标） ----
  const armTarget = (dx, mode, side) => {
    if (mode === 'punch') {
      // 出拳 / 持械手击：收拳（蓄力）→ 打出 → 收招
      const windP = side ? [-6.0, -11.5] : [dx * (SHX - 0.8), -10.0];
      const restP = side ? [dx > 0 ? 0.4 : -1.6, dx > 0 ? -0.4 : 1.0] : [dx * (SHX + 0.8), FEM ? 2.0 : 1.0];
      const extP = side ? [26.0, -22.5] : (dir === 1 ? [dx * (SHX - 2.8), 4.2] : [dx * (SHX - 2.0), -34.0]);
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
      if (side) return [dx > 0 ? 8.2 : 1.5, dx > 0 ? -12.0 : -8.5];
      return [dx * (SHX - 4.0), -11.5];
    }
    if (mode === 'swing') {
      if (side) {
        const ar = dx < 0 ? sw : -sw, bx = dx > 0 ? 0.4 : -2.0;
        if (running) return [bx + ar * 12.4 + 1.4, -9.4 - Math.abs(ar) * 1.0];
        return [bx + ar * 7.2 + 0.4, -1.6 - Math.abs(ar) * 1.4];
      }
      const ar = dx > 0 ? -sw : sw;
      if (running) return [dx * (SHX + 3.2) + dx * ar * 0.8, -7.0 + ar * 5.8];
      return [dx * (SHX + 0.8) + ar * 1.2, 0.8 + ar * 3.0];
    }
    if (side) {
      if (mode === 'up') return [dx * 1.4 + 2.4 + sinT * 1.0, -40.0 + sinT * 2.4];
      if (mode === 'shake') return [8.6 + sinT * 0.6, -15.0 + sinT * 3.0];
      if (mode === 'mouth') return [5.4, HCY + 6.4 + Math.sin(time * 24) * 1.0];
      if (mode === 'reach') return [12.8, 4.4 - sinT * 2.2];
      if (mode === 'fwd') return [13.4, -10.0 + sinT * 1.8];
      return [dx > 0 ? 0.4 : -1.6, dx > 0 ? -0.4 : 1.0];
    }
    if (mode === 'up') return [dx * (SHX + 1.6), -41.0 + sinT * 2.8];
    if (mode === 'shake') return [dx * 5.6, -16.0 + dx * sinT * 3.2];
    if (mode === 'mouth') return [dx * 1.2, HCY + 7.0 + Math.sin(time * 24) * 1.0];
    if (mode === 'reach') return [dx * 8.0, 5.0 - sinT * 2.0];
    if (mode === 'fwd') return [dx * 7.8, -9.0 + sinT * 1.8];
    return [dx * (SHX + 0.8), FEM ? 2.0 : 1.0];
  };
  // 手：填色盖住前臂末端的圆头，再只描「朝外的一半」轮廓 —— 手和手腕连成一体，不再是圆球
  const handShape = (x, y, rx, ry, cS, rot) => {
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, 6.2832);
    ctx.fillStyle = cS; ctx.fill();
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0.05, Math.PI - 0.05);
    ctx.strokeStyle = OUTC; ctx.lineWidth = 1.6; ctx.lineCap = 'round'; ctx.stroke();
  };
  const armDraw = (dx, mode, front) => {
    const side = dir === 0;
    const hand = armTarget(dx, mode, side);
    const shx = side ? (dx > 0 ? SHX_N : SHX_F) : dx * (SHX - (FEM ? 1.4 : 1.0)), shy = SH_Y + (side ? 2.8 : (FEM ? 4.2 : 3.0));
    const R = IK(shx, shy, hand[0], hand[1], L_UA, L_FA, side ? 1 : -dx);
    const cS = front ? SKIN : SKIN_FAR;
    const fl = Math.hypot(R.ax - R.kx, R.ay - R.ky) || 1, ux = (R.ax - R.kx) / fl, uy = (R.ay - R.ky) / fl;
    const wx = R.kx + (R.ax - R.kx) * 0.78, wy = R.ky + (R.ay - R.ky) * 0.78;   // 手腕
    const fa = Math.atan2(uy, ux) - 1.5708;
    // 正 / 背面朝镜头出拳时，近身透视让拳头变大，补足前伸的冲击感
    const handScale = (mode === 'punch') ? (dir === 1 ? 1 + 0.72 * handExt : dir === -1 ? 1 + 0.28 * handExt : 1) : 1;
    if (FEM) {
      limb([[shx, shy], [R.kx, R.ky], [wx, wy]], [4.8, 4.3, 3.5], cS, front ? SKIN_S : null, 1.05, true);
      // 手腕上的黑色缠带（参考图细节）
      limb([[R.kx + (R.ax - R.kx) * 0.60, R.ky + (R.ay - R.ky) * 0.60], [R.kx + (R.ax - R.kx) * 0.85, R.ky + (R.ay - R.ky) * 0.85]], [5.2, 4.8], front ? '#24242e' : '#15151c', '#09090d', 0.9);
      line(R.kx + (R.ax - R.kx) * 0.70 - 1.8, R.ky + (R.ay - R.ky) * 0.70, R.kx + (R.ax - R.kx) * 0.84 - 1.6, R.ky + (R.ay - R.ky) * 0.84, front ? '#5a5d76' : '#2c2c38', 1.0);
      handShape(R.ax + ux * 1.0, R.ay + uy * 1.0, 1.9 * handScale, 3.0 * handScale, cS, fa);
    } else {
      const cSh = front ? SHIRT : SHIRT_S;
      const tx = shx + (R.kx - shx) * 0.58, ty = shy + (R.ky - shy) * 0.58;
      // 整条手臂一条轮廓（肘部没有接缝），再把卷起的袖子盖在上面
      limb([[shx, shy], [R.kx, R.ky], [wx, wy]], [5.2, 4.6, 3.8], cS, front ? SKIN_S : null, 1.05);
      handShape(R.ax + ux * 1.0, R.ay + uy * 1.0, 2.1 * handScale, 3.3 * handScale, cS, fa);
      limb([[shx, shy], [tx, ty]], [6.4, 6.6], cSh, front ? SHIRT_S : null, 1.15, true);
      const [nx, ny] = perp(shx, shy, tx, ty);
      line(tx - nx * 2.7, ty - ny * 2.7, tx + nx * 2.7, ty + ny * 2.7, front ? SHIRT_H : SHIRT_D, 2.0);
    }
    return R;
  };

  // 侧面：远侧手臂在躯干之后
  if (dir === 0) armDraw(-1, modeB, false);

  // ================= 服装：躯干 =================
  if (FEM) {
    // ---------- 女：黑色高领无袖上衣 + 黑短裤 + 腰间系皮夹克 ----------
    ctx.beginPath();
    if (dir === 0) {
      ctx.moveTo(-6.8, -4.8); ctx.lineTo(7.4, -4.8);
      ctx.quadraticCurveTo(8.6, 0.0, 8.0, 4.2);
      ctx.quadraticCurveTo(4.4, 6.2, 0.8, 4.4);
      ctx.quadraticCurveTo(-3.4, 6.2, -7.2, 4.0);
      ctx.quadraticCurveTo(-8.2, 0.0, -6.8, -4.8);
    } else {
      ctx.moveTo(-HPW + 0.2, -4.8); ctx.lineTo(HPW - 0.2, -4.8);
      ctx.quadraticCurveTo(HPW + 0.8, 0, HPW + 0.2, 4.6);
      ctx.quadraticCurveTo(HIP_X + 2.6, 6.4, 1.0, 4.6); ctx.lineTo(0, 2.6); ctx.lineTo(-1.0, 4.6);
      ctx.quadraticCurveTo(-HIP_X - 2.6, 6.4, -HPW - 0.2, 4.6);
      ctx.quadraticCurveTo(-HPW - 0.8, 0, -HPW + 0.2, -4.8);
    }
    ctx.closePath(); ink(SHORT, 1.15);
    if (dir !== 0) line(0, -4.6, 0, 2.4, SHORT_S, 1.2);
    // 上衣
    ctx.beginPath();
    if (dir === 0) {
      ctx.moveTo(-5.6, -22.6);
      ctx.quadraticCurveTo(-1.0, -25.0, 3.6, -24.2);
      ctx.quadraticCurveTo(7.6, -22.4, 8.6, -17.6);
      ctx.quadraticCurveTo(8.8, -13.4, 6.4, -9.6);
      ctx.quadraticCurveTo(6.2, -6.6, 7.0, -4.4);
      ctx.lineTo(-6.2, -4.4);
      ctx.quadraticCurveTo(-6.6, -10.0, -7.0, -15.0);
      ctx.quadraticCurveTo(-7.4, -20.0, -5.6, -22.6);
    } else {
      ctx.moveTo(-5.4, -23.8);
      ctx.quadraticCurveTo(-TW + 0.4, -23.4, -TW + 0.2, -19.6);
      ctx.quadraticCurveTo(-TW - 0.4, -13, -HW - 0.2, -4.4);
      ctx.lineTo(HW + 0.2, -4.4);
      ctx.quadraticCurveTo(TW + 0.4, -13, TW - 0.2, -19.6);
      ctx.quadraticCurveTo(TW - 0.4, -23.4, 5.4, -23.8);
      ctx.quadraticCurveTo(0, -22.6, -5.4, -23.8);
    }
    ctx.closePath(); ink(TOP, 1.15);
    ctx.save(); ctx.clip();
    ctx.fillStyle = TOP_S; ctx.beginPath();
    if (dir === 0) { ctx.moveTo(2.6, -26); ctx.lineTo(11, -26); ctx.lineTo(11, -3); ctx.lineTo(2.0, -3); ctx.quadraticCurveTo(5.4, -12, 2.6, -26); }
    else { ctx.moveTo(3.6, -26); ctx.lineTo(TW + 2, -26); ctx.lineTo(TW + 2, -3); ctx.lineTo(2.6, -3); ctx.quadraticCurveTo(6.0, -13, 3.6, -26); }
    ctx.closePath(); ctx.fill();
    if (dir !== -1) {
      ctx.strokeStyle = TOP_H; ctx.lineWidth = 1.5;
      if (dir === 1) { ctx.beginPath(); ctx.moveTo(-6.4, -20.6); ctx.quadraticCurveTo(-5.0, -14.4, -3.8, -7.4); ctx.stroke(); }
      else { ctx.beginPath(); ctx.moveTo(-2.6, -19.6); ctx.quadraticCurveTo(-1.0, -14.0, -1.6, -8.0); ctx.stroke(); }
    }
    ctx.restore();
    if (dir !== -1) {
      ctx.beginPath(); ctx.moveTo(-3.6, -23.2); ctx.quadraticCurveTo(0, -21.8, 3.6, -23.2); ctx.strokeStyle = TOP_H; ctx.lineWidth = 1.5; ctx.stroke();
      if (dir === 1) {
        ctx.beginPath(); ctx.moveTo(-5.6, -12.4); ctx.quadraticCurveTo(-3.4, -10.6, -1.0, -11.8); ctx.strokeStyle = 'rgba(96,100,126,.75)'; ctx.lineWidth = 1.4; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(5.6, -12.4); ctx.quadraticCurveTo(3.4, -10.6, 1.0, -11.8); ctx.stroke();
      }
    }
    // 腰间系着的皮夹克
    {
      const kx = dir === 0 ? 3.0 : 4.0;
      ctx.beginPath();
      if (dir === -1) {
        ctx.moveTo(-HW - 1.6, -6.0); ctx.lineTo(HW + 1.6, -6.0);
        ctx.quadraticCurveTo(TW - 1.4, -1.0, HW + 2.2, 3.4 + swayCloth * 0.22);
        ctx.quadraticCurveTo(4.0, 5.6, 1.0, 4.0); ctx.lineTo(-0.4, 1.4); ctx.lineTo(-1.8, 4.2 + swayCloth * 0.22);
        ctx.quadraticCurveTo(-5.2, 5.6, -HW - 2.2, 3.4 + swayCloth * 0.22);
        ctx.quadraticCurveTo(-TW + 1.4, -1.0, -HW - 1.6, -6.0);
      } else {
        ctx.moveTo(-HW - 1.6, -6.2);
        ctx.quadraticCurveTo(-TW + 0.6, -2.4, -HW - 1.2, 0.6);
        ctx.quadraticCurveTo(0, 2.2, HW + 1.2, 0.6);
        ctx.quadraticCurveTo(TW - 1.0, -2.4, HW + 1.6, -6.2);
        ctx.quadraticCurveTo(0, -4.8, -HW - 1.6, -6.2);
      }
      ctx.closePath(); ink(JKT, 1.15);
      ctx.save(); ctx.clip();
      ctx.fillStyle = JKT_S; ctx.fillRect(2.4, -7, 12, 9);
      ctx.strokeStyle = JKT_H; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(-HW + 0.6, -4.8); ctx.quadraticCurveTo(0, -3.4, HW - 0.4, -4.8); ctx.stroke();
      ctx.restore();
      if (dir !== -1) {
        const s1 = Math.sin(ph * 2) * (moving ? 1.5 : 0.35), s2 = Math.sin(ph * 2 + 1.1) * (moving ? 1.7 : 0.45);
        const tail = (x0, y0, x1, y1, x2, y2, w) => limb([[x0, y0], [x1, y1], [x2, y2]], [w, w * 0.92, w * 0.78], JKT, JKT_S, 1.05);
        tail(kx + 0.8, -3.4, kx + 2.8 + s1, 1.0, kx + 1.0 + s1 * 1.2, 6.4 + Math.abs(s1) * 0.3, 4.4);
        tail(kx - 1.4, -3.6, kx - 2.6 + s2, 0.6, kx - 1.8 + s2 * 1.2, 5.2 + Math.abs(s2) * 0.3, 4.0);
        ctx.beginPath(); ctx.ellipse(kx, -4.0, 2.8, 2.4, 0, 0, 6.2832); ink(JKT, 1.05);
        circ(kx - 0.6, -4.6, 0.9, JKT_H, null, 0);
      }
    }
  } else {
    // ---------- 男：白背心 + 敞开的灰蓝旧衬衫（袖子卷起） ----------
    ctx.beginPath();
    ctx.moveTo(-HPW + 0.4, -5.0); ctx.lineTo(HPW - 0.4, -5.0);
    ctx.quadraticCurveTo(HPW + 0.4, -0.6, HPW - 0.6, 2.4);
    ctx.quadraticCurveTo(0, 4.0, -HPW + 0.6, 2.4);
    ctx.quadraticCurveTo(-HPW - 0.4, -0.6, -HPW + 0.4, -5.0);
    ctx.closePath(); ink(PANT_S, 1.1);
    ctx.beginPath();
    if (dir === 0) {
      ctx.moveTo(-6.4, -22.0);
      ctx.quadraticCurveTo(-3.0, -25.2, 2.4, -24.8);
      ctx.quadraticCurveTo(7.4, -23.6, 9.0, -18.6);
      ctx.quadraticCurveTo(9.8, -11.0, 7.8, -2.6);
      ctx.lineTo(7.0, 0.6); ctx.lineTo(5.0, -1.6); ctx.lineTo(3.0, 0.8); ctx.lineTo(1.0, -1.6); ctx.lineTo(-1.0, 0.6); ctx.lineTo(-3.0, -1.6); ctx.lineTo(-5.0, 0.6); ctx.lineTo(-6.8, -2.6);
      ctx.quadraticCurveTo(-7.8, -12.0, -6.4, -22.0);
    } else {
      ctx.moveTo(-TW + 0.6, -20.2);
      ctx.quadraticCurveTo(-TW + 2.0, -23.6, -4.4, -24.8);
      ctx.lineTo(4.4, -24.8);
      ctx.quadraticCurveTo(TW - 2.0, -23.6, TW - 0.6, -20.2);
      ctx.quadraticCurveTo(TW + 0.8, -12.0, HW + 0.8, -2.4);
      ctx.lineTo(HW - 0.6, 0.6); ctx.lineTo(HW - 2.8, -1.6); ctx.lineTo(2.2, 0.8); ctx.lineTo(0.6, -1.4); ctx.lineTo(-1.4, 0.8); ctx.lineTo(-3.0, -1.6); ctx.lineTo(-HW + 1.0, 0.6);
      ctx.lineTo(-HW - 0.8, -2.4);
      ctx.quadraticCurveTo(-TW - 0.8, -12.0, -TW + 0.6, -20.2);
    }
    ctx.closePath(); ink(SHIRT, 1.15);
    ctx.save(); ctx.clip();
    ctx.fillStyle = SHIRT_S; ctx.beginPath();
    if (dir === 0) { ctx.moveTo(0.6, -27); ctx.lineTo(12, -27); ctx.lineTo(12, 3); ctx.lineTo(-0.6, 3); ctx.quadraticCurveTo(3.4, -12, 0.6, -27); }
    else { ctx.moveTo(3.4, -27); ctx.lineTo(TW + 2, -27); ctx.lineTo(TW + 2, 3); ctx.lineTo(2.4, 3); ctx.quadraticCurveTo(6.0, -12, 3.4, -27); }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(214,226,244,.38)'; ctx.beginPath();
    if (dir === 0) { ctx.moveTo(-6.6, -22); ctx.lineTo(-3.6, -23); ctx.quadraticCurveTo(-5.0, -12, -4.0, -2); ctx.lineTo(-7.4, -2); ctx.closePath(); }
    else { ctx.moveTo(-TW, -21); ctx.lineTo(-TW + 3.0, -22); ctx.quadraticCurveTo(-TW + 2.6, -11, -HW + 2.4, -2); ctx.lineTo(-HW - 1, -2); ctx.closePath(); }
    ctx.fill();
    ctx.restore();

    if (dir === 1) {
      ctx.beginPath();
      ctx.moveTo(-4.6, -24.6); ctx.quadraticCurveTo(-3.4, -13, -3.0, -2.6); ctx.lineTo(3.0, -2.6); ctx.quadraticCurveTo(3.4, -13, 4.6, -24.6);
      ctx.closePath(); ink(TANK, 0.9);
      ctx.fillStyle = TANK_S; ctx.beginPath(); ctx.moveTo(1.2, -18); ctx.quadraticCurveTo(2.2, -10, 2.0, -3); ctx.lineTo(2.9, -3); ctx.quadraticCurveTo(3.3, -13, 4.2, -24); ctx.lineTo(2.6, -24); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-4.4, -24.7); ctx.lineTo(0, -17.6); ctx.lineTo(4.4, -24.7); ctx.closePath(); ink(SKIN, 0.9);
      line(-2.6, -22.6, -0.9, -21.9, 'rgba(176,108,70,.5)', 1.2); line(2.6, -22.6, 0.9, -21.9, 'rgba(176,108,70,.5)', 1.2);
      line(0.2, -21.2, 0.3, -19.2, 'rgba(176,108,70,.45)', 1.1);
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(s * 6.0, -24.6); ctx.lineTo(s * 4.3, -24.2); ctx.lineTo(s * 4.9, -19.6); ctx.lineTo(s * 7.4, -21.6);
        ctx.closePath(); ctx.fillStyle = s > 0 ? SHIRT_H : '#93a8c9'; ctx.fill();
        ctx.strokeStyle = SHIRT_D; ctx.lineWidth = 0.9; ctx.stroke();
      }
      line(-8.0, -8.6, -4.8, -9.8, SHIRT_D, 1.3); line(-8.4, -14.2, -5.4, -15.0, SHIRT_D, 1.2);
      line(6.0, -12.6, 9.0, -12.0, SHIRT_D, 1.2); line(6.4, -8.2, 8.8, -8.8, SHIRT_D, 1.2);
      ctx.save(); ctx.translate(-7.2, -15.4); ctx.rotate(-0.04);
      ctx.fillStyle = SHIRT_H; ctx.strokeStyle = SHIRT_D; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.rect(-2.2, -2.2, 4.6, 4.6); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-2.2, -2.2); ctx.lineTo(0, 0.1); ctx.lineTo(2.4, -2.2); ctx.stroke();
      ctx.restore();
    } else if (dir === 0) {
      ctx.beginPath();
      ctx.moveTo(4.6, -24.4); ctx.quadraticCurveTo(8.2, -22.8, 9.4, -18.0); ctx.quadraticCurveTo(10.0, -11.0, 8.0, -2.6);
      ctx.lineTo(5.6, -2.6); ctx.quadraticCurveTo(6.4, -11.0, 5.8, -17.0); ctx.quadraticCurveTo(5.4, -21.0, 4.6, -24.4);
      ctx.closePath(); ink(TANK, 0.9);
      poly([[4.4, -24.7], [8.0, -23.2], [9.6, -19.6], [7.6, -17.8], [5.6, -19.4]], SKIN, OUTC, 0.9);
      ctx.beginPath();
      ctx.moveTo(4.2, -24.8); ctx.lineTo(6.8, -24.0); ctx.lineTo(8.0, -21.4); ctx.lineTo(5.6, -20.2); ctx.lineTo(4.2, -22.0);
      ctx.closePath(); ctx.fillStyle = SHIRT_H; ctx.fill(); ctx.strokeStyle = SHIRT_D; ctx.lineWidth = 0.9; ctx.stroke();
      line(-5.6, -8.6, -1.4, -10.0, SHIRT_D, 1.3); line(-6.6, -14.0, -3.0, -15.0, SHIRT_D, 1.2);
      ctx.save(); ctx.translate(0.6, -15.0); ctx.rotate(0.04);
      ctx.fillStyle = SHIRT_H; ctx.strokeStyle = SHIRT_D; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.rect(-2.4, -2.2, 4.8, 4.6); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-2.4, -2.2); ctx.lineTo(0, 0.1); ctx.lineTo(2.4, -2.2); ctx.stroke();
      ctx.restore();
    } else {
      ctx.beginPath(); ctx.moveTo(-6.6, -18.8); ctx.quadraticCurveTo(0, -16.8, 6.6, -18.8); ctx.strokeStyle = SHIRT_D; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0.2, -19.4); ctx.quadraticCurveTo(1.0, -12.0, 0, -4.0); ctx.stroke();
      line(-7.4, -9.4, -3.4, -10.4, SHIRT_D, 1.3); line(4.0, -8.4, 7.6, -9.8, SHIRT_D, 1.3);
    }
  }

  // ---- 脖子 ----
  limb([[0.2, SH_Y + 1.6], [0.2, SH_Y - 3.4]], [FEM ? 4.6 : 5.6, FEM ? 4.2 : 5.0], SKIN, null, 1.0);
  if (FEM) {
    ctx.beginPath();
    ctx.moveTo(-2.7, SH_Y - 1.5); ctx.quadraticCurveTo(0.2, SH_Y - 0.6, 2.9, SH_Y - 1.5);
    ctx.lineTo(3.3, SH_Y + 1.9); ctx.quadraticCurveTo(0.2, SH_Y + 2.9, -3.1, SH_Y + 1.9);
    ctx.closePath(); ink(TOP, 1.0);
    ctx.beginPath(); ctx.moveTo(-2.4, SH_Y + 0.2); ctx.quadraticCurveTo(0.2, SH_Y + 1.1, 2.6, SH_Y + 0.2); ctx.strokeStyle = TOP_H; ctx.lineWidth = 1.1; ctx.stroke();
  }

  // ---- 头部整体缩放 ----
  ctx.save(); headXform();

  // ---- 男：后脑发量（画在脸后面） ----
  if (!FEM && dir !== -1) {
    ctx.beginPath(); ctx.ellipse(0, HCY - 1.6, RXH + 1.6, RYH + 0.8, 0, 0, 6.2832); ink(HAIR, 1.1);
    if (dir === 1) {
      ctx.beginPath();
      ctx.moveTo(-RXH + 0.4, HCY + 5.6); ctx.lineTo(-RXH - 1.2, HCY + 7.8); ctx.lineTo(-RXH + 2.6, HCY + 7.4);
      ctx.lineTo(-4.2, HCY + 9.6); ctx.lineTo(-2.6, HCY + 7.4); ctx.lineTo(0, HCY + 9.4); ctx.lineTo(1.4, HCY + 7.4);
      ctx.lineTo(4.4, HCY + 9.4); ctx.lineTo(4.6, HCY + 7.2); ctx.lineTo(RXH - 1.2, HCY + 7.8); ctx.lineTo(RXH + 0.2, HCY + 5.4);
      ctx.closePath(); ink(HAIR, 1.0);
    }
  }

  // ================= 头 =================
  const blink = ((time + 0.4) % 3.7) < 0.12;
  if (dir === 0) {
    ctx.beginPath(); ctx.ellipse(-2.6, HCY + 1.8, 1.7, 2.4, 0, 0, 6.2832); ink(SKIN_S, 1.0);
  } else if (dir === 1 || !FEM) {
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * (RXH - 0.2), HCY + 1.4, 1.6, 2.3, 0, 0, 6.2832); ink(SKIN_S, 1.0); }
  }
  if (dir === -1 && !FEM) {
    ctx.beginPath(); ctx.ellipse(0, HCY, RXH, RYH, 0, 0, 6.2832); ink(HAIR, 1.1);
  } else {
    ctx.beginPath();
    if (dir === 0) {
      ctx.moveTo(-RXH * 0.95, HCY - 2.5);
      ctx.bezierCurveTo(-RXH * 0.95, HCY - RYH * 1.28, RXH * 0.9, HCY - RYH * 1.28, RXH * 0.92, HCY - 2.5);
      ctx.quadraticCurveTo(RXH * 1.0, HCY + 0.4, RXH * 0.96, HCY + 1.2);
      ctx.lineTo(RXH + 1.5, HCY + 3.4);
      ctx.lineTo(RXH * 0.86, HCY + 4.4);
      ctx.quadraticCurveTo(RXH * 0.98, HCY + 5.6, RXH * 0.84, HCY + 6.6);
      ctx.quadraticCurveTo(RXH * 0.9, HCY + RYH * 0.9, RXH * 0.36, HCY + RYH);
      ctx.quadraticCurveTo(-RXH * 0.3, HCY + RYH * 0.98, -RXH * 0.5, HCY + 5.4);
      ctx.quadraticCurveTo(-RXH * 0.98, HCY + 3.6, -RXH * 0.95, HCY - 2.5);
    } else {
      ctx.moveTo(-RXH, HCY - 1.5);
      ctx.bezierCurveTo(-RXH, HCY - RYH * 1.3, RXH, HCY - RYH * 1.3, RXH, HCY - 1.5);
      ctx.bezierCurveTo(RXH, HCY + 3.6, RXH * 0.62, HCY + RYH * 0.92, 0, HCY + RYH);
      ctx.bezierCurveTo(-RXH * 0.62, HCY + RYH * 0.92, -RXH, HCY + 3.6, -RXH, HCY - 1.5);
    }
    ctx.closePath(); ink(SKIN, 1.1);
    ctx.save(); ctx.clip();
    ctx.fillStyle = FEM ? 'rgba(235,174,136,.5)' : 'rgba(215,152,102,.5)';
    ctx.beginPath();
    if (dir === 0) { ctx.moveTo(-RXH, HCY - 4); ctx.lineTo(-RXH + 5.4, HCY - 4); ctx.quadraticCurveTo(-1.6, HCY + 2, -RXH + 3.4, HCY + RYH + 1); ctx.lineTo(-RXH - 1, HCY + RYH + 1); }
    else { ctx.moveTo(RXH * 0.6, HCY - RYH - 1); ctx.lineTo(RXH + 2, HCY - RYH - 1); ctx.lineTo(RXH + 2, HCY + RYH + 1); ctx.lineTo(RXH * 0.18, HCY + RYH + 1); ctx.quadraticCurveTo(RXH * 0.66, HCY + 4, RXH * 0.6, HCY - RYH - 1); }
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // ---- 眼睛：上睫毛线 + 虹膜 + 高光（不画眼圈） ----
  const eye = (ex, ey, w, h, s, fem) => {
    if (blink) {
      ctx.beginPath(); ctx.moveTo(ex - w * 1.1, ey + 0.3); ctx.quadraticCurveTo(ex, ey + h * 0.6, ex + w * 1.1, ey + 0.3);
      ctx.strokeStyle = '#23140d'; ctx.lineWidth = 1.5; ctx.stroke(); return;
    }
    ctx.beginPath(); ctx.ellipse(ex, ey, w, h, 0, 0, 6.2832); ctx.fillStyle = '#fffaf4'; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.beginPath(); ctx.ellipse(ex + s * 0.15, ey + 0.25, w * 0.76, h * 0.9, 0, 0, 6.2832); ctx.fillStyle = IRIS; ctx.fill();
    ctx.beginPath(); ctx.ellipse(ex + s * 0.15, ey + h * 0.46, w * 0.52, h * 0.4, 0, 0, 6.2832); ctx.fillStyle = IRIS_L; ctx.fill();
    ctx.beginPath(); ctx.ellipse(ex + s * 0.15, ey - 0.1, w * 0.34, h * 0.44, 0, 0, 6.2832); ctx.fillStyle = '#1c1008'; ctx.fill();
    ctx.restore();
    circ(ex - w * 0.34, ey - h * 0.42, w * 0.32, '#ffffff', null, 0);
    circ(ex + w * 0.36, ey + h * 0.4, w * 0.15, 'rgba(255,255,255,.9)', null, 0);
    ctx.beginPath(); ctx.moveTo(ex - w * 1.16, ey - h * 0.3); ctx.quadraticCurveTo(ex - w * 0.2, ey - h * 1.3, ex + w * 1.16, ey - h * 0.36);
    ctx.strokeStyle = '#23140d'; ctx.lineWidth = fem ? 1.7 : 1.5; ctx.stroke();
    if (fem) { ctx.beginPath(); ctx.moveTo(ex + s * w * 1.1, ey - h * 0.4); ctx.lineTo(ex + s * w * 1.7, ey - h * 0.86); ctx.lineWidth = 1.2; ctx.stroke(); }
  };
  const mouthOpen = eating && Math.sin(time * 16) > -0.2;

  if (dir !== -1) {
    if (dir === 1) {
      for (const s of [-1, 1]) eye(s * 3.7, HCY + 1.7, FEM ? 2.05 : 1.85, FEM ? 2.5 : 2.25, s, FEM);
      ctx.beginPath(); ctx.moveTo(0.4, HCY + 3.7); ctx.lineTo(0.9, HCY + 4.9); ctx.lineTo(0.1, HCY + 5.2); ctx.strokeStyle = SKIN_S; ctx.lineWidth = 1.2; ctx.stroke();
      if (mouthOpen) { ctx.beginPath(); ctx.ellipse(0.2, HCY + 7.2, 1.8, 1.5, 0, 0, 6.2832); ink('#6a3324', 0.8); }
      else if (FEM) {
        ctx.beginPath();
        ctx.moveTo(-2.0, HCY + 7.2); ctx.quadraticCurveTo(-1.0, HCY + 6.6, 0, HCY + 7.0); ctx.quadraticCurveTo(1.0, HCY + 6.6, 2.0, HCY + 7.2);
        ctx.quadraticCurveTo(1.0, HCY + 8.5, 0, HCY + 8.4); ctx.quadraticCurveTo(-1.0, HCY + 8.5, -2.0, HCY + 7.2);
        ctx.closePath(); ctx.fillStyle = LIP; ctx.fill(); ctx.strokeStyle = LIP_S; ctx.lineWidth = 0.9; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-0.9, HCY + 7.7); ctx.quadraticCurveTo(0, HCY + 8.0, 0.9, HCY + 7.6); ctx.strokeStyle = LIP_H; ctx.lineWidth = 0.9; ctx.stroke();
        ell(-5.6, HCY + 5.0, 2.0, 1.2, 'rgba(236,128,116,.28)'); ell(5.6, HCY + 5.0, 2.0, 1.2, 'rgba(236,128,116,.28)');
      } else {
        ctx.beginPath(); ctx.moveTo(-2.1, HCY + 6.9); ctx.quadraticCurveTo(0.2, HCY + 7.8, 2.5, HCY + 6.6); ctx.strokeStyle = '#8a4f3a'; ctx.lineWidth = 1.4; ctx.stroke();
      }
    } else {
      eye(RXH - 3.6, HCY + 1.7, 1.55, FEM ? 2.45 : 2.2, 1, FEM);
      ctx.beginPath(); ctx.moveTo(RXH - 1.6, HCY + 4.4); ctx.lineTo(RXH - 3.2, HCY + 5.0); ctx.strokeStyle = SKIN_S; ctx.lineWidth = 1.2; ctx.stroke();
      if (mouthOpen) { ctx.beginPath(); ctx.ellipse(RXH - 1.8, HCY + 7.2, 1.6, 1.4, 0, 0, 6.2832); ink('#6a3324', 0.8); }
      else if (FEM) {
        ctx.beginPath();
        ctx.moveTo(RXH - 3.6, HCY + 7.0); ctx.quadraticCurveTo(RXH - 1.8, HCY + 7.8, RXH - 0.3, HCY + 6.6);
        ctx.quadraticCurveTo(RXH - 0.8, HCY + 8.3, RXH - 2.4, HCY + 8.3); ctx.quadraticCurveTo(RXH - 3.6, HCY + 8.0, RXH - 3.6, HCY + 7.0);
        ctx.closePath(); ctx.fillStyle = LIP; ctx.fill(); ctx.strokeStyle = LIP_S; ctx.lineWidth = 0.9; ctx.stroke();
        ell(1.6, HCY + 5.0, 2.1, 1.3, 'rgba(236,128,116,.26)');
      } else {
        ctx.beginPath(); ctx.moveTo(RXH - 3.6, HCY + 6.9); ctx.quadraticCurveTo(RXH - 1.6, HCY + 7.7, RXH - 0.2, HCY + 6.4); ctx.strokeStyle = '#8a4f3a'; ctx.lineWidth = 1.4; ctx.stroke();
      }
    }
  }

  // ================= 头发（前发） =================
  if (!FEM) {
    if (dir === 1) {
      ctx.beginPath();
      ctx.moveTo(-RXH - 0.6, HCY + 1.6);
      ctx.bezierCurveTo(-RXH - 2.8, HCY - 3.6, -RXH - 2.0, HCY - 10.2, -2.6, HCY - 11.6);
      ctx.lineTo(-1.6, HCY - 13.4); ctx.lineTo(-0.2, HCY - 11.4);
      ctx.lineTo(1.8, HCY - 13.6); ctx.lineTo(3.0, HCY - 11.2);
      ctx.bezierCurveTo(RXH + 2.0, HCY - 10.0, RXH + 2.8, HCY - 3.6, RXH + 0.6, HCY + 1.6);
      ctx.lineTo(RXH - 0.4, HCY - 2.4);
      ctx.lineTo(5.8, HCY - 1.2); ctx.lineTo(5.0, HCY - 5.0);
      ctx.lineTo(3.0, HCY - 0.9); ctx.lineTo(1.8, HCY - 5.6);
      ctx.lineTo(-0.2, HCY - 1.5); ctx.lineTo(-1.4, HCY - 5.8);
      ctx.lineTo(-3.2, HCY - 1.0); ctx.lineTo(-4.4, HCY - 5.2);
      ctx.lineTo(-6.2, HCY - 1.6); ctx.lineTo(-6.8, HCY - 4.2);
      ctx.lineTo(-RXH + 0.2, HCY - 2.2);
      ctx.closePath(); ink(HAIR, 1.1);
      ctx.strokeStyle = HAIR_H; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(-5.2, HCY - 8.2); ctx.quadraticCurveTo(0, HCY - 10.6, 5.0, HCY - 8.4); ctx.stroke();
      ctx.strokeStyle = HAIR_M; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(-6.6, HCY - 6.2); ctx.quadraticCurveTo(-7.6, HCY - 4.0, -7.4, HCY - 1.8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(6.4, HCY - 6.4); ctx.quadraticCurveTo(7.4, HCY - 4.2, 7.2, HCY - 1.8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(1.4, HCY - 9.4); ctx.quadraticCurveTo(2.6, HCY - 7.6, 3.0, HCY - 6.0); ctx.stroke();
    } else if (dir === 0) {
      ctx.beginPath();
      ctx.moveTo(RXH + 0.9, HCY - 2.4);
      ctx.lineTo(RXH + 2.2, HCY - 3.6);
      ctx.lineTo(RXH + 0.8, HCY - 5.6);
      ctx.bezierCurveTo(RXH - 0.6, HCY - 10.6, 2.4, HCY - 13.2, -1.6, HCY - 12.4);
      ctx.lineTo(-2.8, HCY - 14.2); ctx.lineTo(-3.8, HCY - 11.8);
      ctx.bezierCurveTo(-RXH - 1.8, HCY - 10.6, -RXH - 4.4, HCY - 4.4, -RXH - 2.6, HCY + 0.6);
      ctx.lineTo(-RXH - 4.2, HCY + 1.8);
      ctx.lineTo(-RXH - 1.6, HCY + 3.0);
      ctx.lineTo(-RXH - 2.8, HCY + 6.2);
      ctx.lineTo(-RXH + 0.4, HCY + 5.6);
      ctx.quadraticCurveTo(-4.6, HCY + 6.8, -3.6, HCY + 3.2);
      ctx.quadraticCurveTo(-1.0, HCY + 2.6, -0.8, HCY - 2.0);
      ctx.lineTo(0.6, HCY - 3.0);
      ctx.quadraticCurveTo(RXH - 2.6, HCY - 3.4, RXH - 0.2, HCY - 4.6);
      ctx.closePath(); ink(HAIR, 1.1);
      ctx.strokeStyle = HAIR_H; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(-4.6, HCY - 8.4); ctx.quadraticCurveTo(-0.6, HCY - 10.8, 3.6, HCY - 9.0); ctx.stroke();
      ctx.strokeStyle = HAIR_M; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(-7.2, HCY - 6.4); ctx.quadraticCurveTo(-8.8, HCY - 3.4, -8.6, HCY - 0.4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-5.6, HCY - 4.4); ctx.quadraticCurveTo(-6.6, HCY - 1.4, -6.2, HCY + 2.0); ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-RXH - 0.4, HCY + 3.6);
      ctx.quadraticCurveTo(-RXH - 2.6, HCY + 0.6, -RXH - 1.4, HCY - 3.0);
      ctx.bezierCurveTo(-RXH - 2.4, HCY - 8.6, -3.4, HCY - 12.4, -0.6, HCY - 11.6);
      ctx.lineTo(0.4, HCY - 13.4); ctx.lineTo(1.8, HCY - 11.4);
      ctx.bezierCurveTo(RXH + 2.0, HCY - 10.6, RXH + 2.6, HCY - 5.6, RXH + 1.4, HCY - 3.0);
      ctx.quadraticCurveTo(RXH + 2.6, HCY + 0.6, RXH + 0.4, HCY + 3.6);
      ctx.lineTo(6.0, HCY + 6.4); ctx.lineTo(4.4, HCY + 5.6); ctx.lineTo(2.8, HCY + 8.6); ctx.lineTo(1.0, HCY + 6.6); ctx.lineTo(-0.8, HCY + 9.0); ctx.lineTo(-2.4, HCY + 6.4); ctx.lineTo(-4.6, HCY + 8.4); ctx.lineTo(-5.6, HCY + 5.8);
      ctx.closePath(); ink(HAIR, 1.1);
      ctx.strokeStyle = HAIR_H; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(-5.4, HCY - 7.6); ctx.quadraticCurveTo(-1.4, HCY - 10.2, 3.0, HCY - 9.2); ctx.stroke();
      ctx.strokeStyle = HAIR_M; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(-5.2, HCY - 2.6); ctx.quadraticCurveTo(-3.4, HCY + 1.2, -4.2, HCY + 4.8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(3.8, HCY - 3.0); ctx.quadraticCurveTo(5.4, HCY + 0.8, 4.6, HCY + 4.4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-0.6, HCY - 6.6); ctx.quadraticCurveTo(1.2, HCY - 2.4, 0.4, HCY + 5.0); ctx.stroke();
    }
  } else {
    const sw2 = swayH;
    if (dir === 1) {
      ctx.beginPath();
      ctx.moveTo(-RXH - 0.4, HCY + 13.4);
      ctx.bezierCurveTo(-RXH - 3.0, HCY + 8, -RXH - 3.0, HCY - 2, -RXH - 2.2, HCY - 5);
      ctx.bezierCurveTo(-RXH - 1.4, HCY - 11.4, -3, HCY - 13.6, 0.6, HCY - 13.0);
      ctx.bezierCurveTo(4.6, HCY - 13.6, RXH + 1.4, HCY - 11, RXH + 2.2, HCY - 5);
      ctx.bezierCurveTo(RXH + 3.0, HCY - 2, RXH + 3.0, HCY + 8, RXH + 0.4, HCY + 13.4);
      ctx.quadraticCurveTo(RXH + 1.6, HCY + 9, RXH + 0.4, HCY + 5);
      ctx.quadraticCurveTo(RXH - 0.6, HCY + 1, RXH - 1.2, HCY - 2);
      ctx.quadraticCurveTo(5.2, HCY - 4.4, 3.2, HCY - 7.6);
      ctx.quadraticCurveTo(1.8, HCY - 9.4, 0.6, HCY - 9.8);
      ctx.quadraticCurveTo(-1.6, HCY - 9.2, -3.4, HCY - 7.2);
      ctx.quadraticCurveTo(-5.4, HCY - 4.2, -RXH + 1.2, HCY - 1.8);
      ctx.quadraticCurveTo(-RXH + 0.8, HCY + 1, -RXH + 0.2, HCY + 5);
      ctx.quadraticCurveTo(-RXH - 0.8, HCY + 9, -RXH - 0.4, HCY + 13.4);
      ctx.closePath(); ink(HAIR, 1.15);
      ctx.strokeStyle = HAIR_H; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(-4.8, HCY - 10.2); ctx.quadraticCurveTo(-0.8, HCY - 12.4, 3.4, HCY - 11.4); ctx.stroke();
      ctx.strokeStyle = HAIR_M; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(0.6, HCY - 9.6); ctx.quadraticCurveTo(1.2, HCY - 6.4, 0.6, HCY - 4.0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(RXH + 1.0, HCY + 1.0); ctx.quadraticCurveTo(RXH + 1.8, HCY + 6, RXH + 1.0, HCY + 10.4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-RXH - 1.0, HCY + 1.0); ctx.quadraticCurveTo(-RXH - 1.8, HCY + 6, -RXH - 1.0, HCY + 10.4); ctx.stroke();
    } else if (dir === 0) {
      ctx.beginPath();
      ctx.moveTo(RXH + 0.4, HCY - 6.0);
      ctx.lineTo(RXH + 2.4, HCY - 2.6);
      ctx.lineTo(RXH - 0.6, HCY - 3.8);
      ctx.bezierCurveTo(RXH - 2.0, HCY - 10.8, -3.6, HCY - 14.4, -RXH - 1.4, HCY - 9.4);
      ctx.bezierCurveTo(-RXH - 4.2, HCY - 4.0, -RXH - 4.4, HCY + 5.0, -RXH - 3.2 + sw2, HCY + 16.4);
      ctx.quadraticCurveTo(-RXH - 4.6 + sw2, HCY + 21.8, -RXH - 1.8 + sw2, HCY + 20.4);
      ctx.quadraticCurveTo(-RXH - 0.8 + sw2, HCY + 23.0, RXH - 3.0 + sw2 * 0.6, HCY + 20.8);
      ctx.quadraticCurveTo(RXH - 3.8, HCY + 14, -2.6, HCY + 6.6);
      ctx.quadraticCurveTo(-1.2, HCY + 3.0, -0.8, HCY - 1.6);
      ctx.quadraticCurveTo(RXH - 3.2, HCY - 2.6, RXH + 0.4, HCY - 6.0);
      ctx.closePath(); ink(HAIR, 1.15);
      ctx.strokeStyle = HAIR_H; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(-5.6, HCY - 9.2); ctx.quadraticCurveTo(-1.6, HCY - 12.2, 2.6, HCY - 10.8); ctx.stroke();
      ctx.strokeStyle = HAIR_M; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(-6.8, HCY - 6.6); ctx.quadraticCurveTo(-RXH - 2.4, HCY - 2, -RXH - 2.6, HCY + 4.0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-RXH - 2.4, HCY + 6.4); ctx.quadraticCurveTo(-RXH - 3.2, HCY + 11, -RXH - 2.2 + sw2 * 0.7, HCY + 16.6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-4.6, HCY - 2.0); ctx.quadraticCurveTo(-5.6, HCY + 3.0, -4.6 + sw2 * 0.5, HCY + 9.6); ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-RXH - 1.4, HCY + 2.4);
      ctx.bezierCurveTo(-RXH - 3.2, HCY - 4, -RXH - 1.6, HCY - 11.8, 0, HCY - 12.0);
      ctx.bezierCurveTo(RXH + 1.6, HCY - 11.8, RXH + 3.2, HCY - 4, RXH + 1.4, HCY + 2.4);
      ctx.bezierCurveTo(RXH + 3.4, HCY + 9, RXH + 3.8, HCY + 15, RXH + 2.4 + sw2, HCY + 21.4);
      ctx.quadraticCurveTo(RXH + 0.6 + sw2, HCY + 24.4, RXH - 1.2 + sw2, HCY + 22.4);
      ctx.quadraticCurveTo(2.4, HCY + 25.8, 0.4 + sw2 * 0.6, HCY + 23.6);
      ctx.quadraticCurveTo(-2.0, HCY + 26.0, -4.0 + sw2 * 0.6, HCY + 23.2);
      ctx.quadraticCurveTo(-RXH + 1.0 + sw2, HCY + 24.8, -RXH - 1.2 + sw2, HCY + 21.6);
      ctx.bezierCurveTo(-RXH - 3.6, HCY + 15, -RXH - 3.4, HCY + 9, -RXH - 1.4, HCY + 2.4);
      ctx.closePath(); ink(HAIR, 1.15);
      ctx.strokeStyle = HAIR_H; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(-5.0, HCY - 9.0); ctx.quadraticCurveTo(-0.6, HCY - 11.4, 3.6, HCY - 9.6); ctx.stroke();
      ctx.strokeStyle = HAIR_M; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(0.2, HCY - 9.6); ctx.quadraticCurveTo(1.4, HCY + 3.0, 0.4 + sw2 * 0.4, HCY + 20.0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-5.8, HCY - 6.4); ctx.quadraticCurveTo(-7.2, HCY + 3.6, -6.6 + sw2 * 0.6, HCY + 18.6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(5.8, HCY - 6.6); ctx.quadraticCurveTo(7.2, HCY + 3.0, 6.6 + sw2 * 0.6, HCY + 18.8); ctx.stroke();
    }
  }

  // ---- 眉毛（画在刘海之上，漫剧常见处理） ----
  if (dir !== -1) {
    ctx.strokeStyle = BROW; ctx.lineCap = 'round';
    if (dir === 1) {
      if (FEM) {
        ctx.lineWidth = 1.15;
        ctx.beginPath(); ctx.moveTo(-6.0, HCY - 2.9); ctx.quadraticCurveTo(-4.4, HCY - 4.3, -2.6, HCY - 3.6); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(6.0, HCY - 2.9); ctx.quadraticCurveTo(4.4, HCY - 4.3, 2.6, HCY - 3.6); ctx.stroke();
      } else {
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(-6.1, HCY - 3.4); ctx.lineTo(-2.4, HCY - 3.0); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(6.1, HCY - 3.4); ctx.lineTo(2.4, HCY - 3.0); ctx.stroke();
      }
    } else {
      ctx.lineWidth = FEM ? 1.3 : 1.6;
      ctx.beginPath(); ctx.moveTo(RXH - 6.4, HCY - (FEM ? 3.2 : 2.8)); ctx.quadraticCurveTo(RXH - 3.8, HCY - (FEM ? 4.2 : 3.6), RXH - 1.4, HCY - (FEM ? 3.4 : 3.6)); ctx.stroke();
    }
  }

  ctx.restore();   // 结束头部缩放

  // ---- 手臂：正面 / 背面两只都画在最上层；侧面只画近侧 ----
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
      // 收拳时武器举在肩后，挥出时随手臂向前扫过去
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
  const reach = kick ? 34 : 28;
  const cyBase = sy - (kick ? 24 : 36) + fy * 14;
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
