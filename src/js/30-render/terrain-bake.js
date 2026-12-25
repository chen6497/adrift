/* 地表预烘焙 v2（油画风大地图）：
 *   ① SDF（离岸距离场）像素底图：整片海水按深度平滑渐变的松石绿→湖蓝→深海蓝，海岸线是自然曲线（带噪声扭曲），
 *      近岸带浅滩融沙、湿沙带、两道白色浪花线、浅水焦散光纹；陆地按群系 RGB 双线性融合 + 大尺度云影/受光（fbm）；
 *   ② 矢量细节层（全分辨率）：草丛 / 野花 / 沙粒贝壳 / 丛林落叶 / 岩缝 / 水面波光；
 *   ③ 台地（高地 / 岩石）：暖色砂岩崖壁 + 抬升台面（复用底图像素，带受光渐变与亮边）；
 *   ④ 物件根部的柔和接触影。
 */
const LAND_RGB = {
  2: [247, 230, 187],   // 沙滩：暖奶油
  3: [150, 207, 99],    // 草地：明亮黄绿
  4: [60, 136, 84],     // 丛林：浓郁翡翠
  5: [168, 193, 112],   // 高地：橄榄
  6: [202, 188, 157],   // 岩石台地：暖砂岩
};
const SEA_STOPS = [
  [0.0, 210, 249, 236],
  [0.45, 158, 243, 228],
  [1.1, 92, 226, 215],
  [2.1, 50, 202, 206],
  [3.4, 30, 176, 201],
  [5.4, 22, 148, 192],
  [8.0, 16, 116, 174],
  [12.5, 12, 92, 154],
  [22.0, 10, 76, 141],
];

/* 预计算噪声 LUT（256×256，可循环采样） */
const LUT_SZ = 256, LUT_MASK = 255;
let LUT_WX = null, LUT_WY = null, LUT_DAP = null, LUT_CAU = null;
function buildTerrainLuts() {
  if (LUT_WX) return;
  LUT_WX = new Float32Array(LUT_SZ * LUT_SZ); LUT_WY = new Float32Array(LUT_SZ * LUT_SZ);
  LUT_DAP = new Float32Array(LUT_SZ * LUT_SZ); LUT_CAU = new Float32Array(LUT_SZ * LUT_SZ);
  for (let y = 0; y < LUT_SZ; y++) for (let x = 0; x < LUT_SZ; x++) {
    const i = y * LUT_SZ + x;
    LUT_WX[i] = fbm(x * 0.055, y * 0.055, 311);
    LUT_WY[i] = fbm(x * 0.055 + 57, y * 0.055 + 19, 317);
    LUT_DAP[i] = fbm(x * 0.042, y * 0.042, 331);
    const rd = 1 - Math.abs(2 * fbm(x * 0.07, y * 0.07, 337) - 1);
    LUT_CAU[i] = rd * rd * rd;
  }
}
function lutS(L, x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const x0 = xi & LUT_MASK, x1 = (xi + 1) & LUT_MASK, y0 = (yi & LUT_MASK) * LUT_SZ, y1 = ((yi + 1) & LUT_MASK) * LUT_SZ;
  const a = L[y0 + x0] + (L[y0 + x1] - L[y0 + x0]) * fx;
  const b = L[y1 + x0] + (L[y1 + x1] - L[y1 + x0]) * fx;
  return a + (b - a) * fy;
}

/* 海浪色带插值 */
function seaColorAt(s, out) {
  let i = 0;
  for (; i < SEA_STOPS.length - 2; i++) if (s < SEA_STOPS[i + 1][0]) break;
  const a = SEA_STOPS[i], b = SEA_STOPS[i + 1];
  const k = clamp((s - a[0]) / (b[0] - a[0]), 0, 1);
  out[0] = a[1] + (b[1] - a[1]) * k; out[1] = a[2] + (b[2] - a[2]) * k; out[2] = a[3] + (b[3] - a[3]) * k;
}

/* 8 邻域倒角距离变换：src 为「源点=0，其余=INF」 */
function chamferDist(isSrc, N) {
  const INF = 1e4, d = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) d[i] = isSrc[i] ? 0 : INF;
  const D = 1.4142;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x; let v = d[i];
    if (x > 0) v = Math.min(v, d[i - 1] + 1);
    if (y > 0) {
      v = Math.min(v, d[i - N] + 1);
      if (x > 0) v = Math.min(v, d[i - N - 1] + D);
      if (x < N - 1) v = Math.min(v, d[i - N + 1] + D);
    }
    d[i] = v;
  }
  for (let y = N - 1; y >= 0; y--) for (let x = N - 1; x >= 0; x--) {
    const i = y * N + x; let v = d[i];
    if (x < N - 1) v = Math.min(v, d[i + 1] + 1);
    if (y < N - 1) {
      v = Math.min(v, d[i + N] + 1);
      if (x < N - 1) v = Math.min(v, d[i + N + 1] + D);
      if (x > 0) v = Math.min(v, d[i + N - 1] + D);
    }
    d[i] = v;
  }
  return d;
}

/* ---------- 崖壁（砂岩暖色 · 受光面 / 背光面 · 层理 / 裂纹 / 苔痕） ----------
 * 不再是一块平涂米色方块：分面明暗 + 横向层理（暗缝 + 受光唇）+ 竖向裂纹 + 苔藓色斑 + 光亮棱边 */
function drawCliffEdge(t, cx, cy, el, elx, ely) {
  const hw = TW / 2, hh = TH / 2;
  const seedg = Math.round(cx * 13 + cy * 7);
  // 左下侧面（面向 (gx, gy+1)）：背光面，暖赭棕，底部更沉
  if (el > ely) {
    const H = el - ely;
    const g = t.createLinearGradient(0, cy - el, 0, cy - ely);
    g.addColorStop(0, '#cf9c6c'); g.addColorStop(0.4, '#ab7a50'); g.addColorStop(0.82, '#835c40'); g.addColorStop(1, '#6f4d38');
    const path = () => { t.beginPath(); t.moveTo(cx - hw, cy - el); t.lineTo(cx, cy + hh - el); t.lineTo(cx, cy + hh - ely); t.lineTo(cx - hw, cy - ely); t.closePath(); };
    path(); t.fillStyle = g; t.fill();
    t.save(); path(); t.clip();
    // 岩面色斑（受光 / 背光小块）
    for (let i = 0; i < 5; i++) {
      const u = hash2(seedg, i, 301), v = hash2(seedg, i, 303);
      t.fillStyle = i % 2 ? 'rgba(255,226,186,.16)' : 'rgba(80,48,30,.2)';
      t.beginPath(); t.ellipse(cx - hw + u * TW + 6, cy - el + u * TH + v * H, 6 + u * 8, 3.4 + v * 4, 0.5, 0, 6.2832); t.fill();
    }
    // 横向层理：暗缝 + 下方受光唇
    t.lineCap = 'round';
    for (const [k, a] of [[0.28, 0.34], [0.56, 0.42], [0.8, 0.3]]) {
      const wob = (hash2(seedg, k * 10, 305) - 0.5) * 3;
      const yL = cy - el + H * k + wob, yR = cy + hh - el + H * k + wob;
      t.strokeStyle = `rgba(72,44,26,${a})`; t.lineWidth = 1.7;
      t.beginPath(); t.moveTo(cx - hw + 2, yL); t.lineTo(cx - 1, yR); t.stroke();
      t.strokeStyle = `rgba(255,226,184,${a * 0.62})`; t.lineWidth = 1.2;
      t.beginPath(); t.moveTo(cx - hw + 3, yL + 2.2); t.lineTo(cx - 2, yR + 2.2); t.stroke();
    }
    // 竖向裂纹
    t.strokeStyle = 'rgba(70,44,26,.4)'; t.lineWidth = 1.2;
    for (const [u, len] of [[0.2, 0.5], [0.52, 0.4], [0.8, 0.62]]) {
      const x0 = cx - hw + u * TW, y0 = cy - el + u * TH + 2;
      t.beginPath(); t.moveTo(x0, y0); t.quadraticCurveTo(x0 - 1.6, y0 + H * len * 0.5, x0 - 1, y0 + H * len); t.stroke();
    }
    // 顶沿与底沿的苔藓 / 草皮垂边
    t.fillStyle = 'rgba(96,146,82,.5)';
    for (let i = 0; i < 3; i++) {
      const u = 0.16 + i * 0.3 + hash2(seedg, i, 307) * 0.1;
      t.beginPath(); t.ellipse(cx - hw + u * TW, cy - el + u * TH + 1.5, 6 + i, 2.4, 0.46, 0, 6.2832); t.fill();
    }
    t.restore();
    // 顶沿受光唇线 + 细轮廓
    t.strokeStyle = '#ffe4b2'; t.lineWidth = 2; t.lineCap = 'round';
    t.beginPath(); t.moveTo(cx - hw, cy - el + 1.2); t.lineTo(cx, cy + hh - el + 1.2); t.stroke();
    t.strokeStyle = 'rgba(88,56,32,.6)'; t.lineWidth = 1.7;
    t.beginPath(); t.moveTo(cx - hw, cy - el); t.lineTo(cx - hw, cy - ely); t.stroke();
    t.strokeStyle = 'rgba(56,36,22,.55)'; t.lineWidth = 1.9;
    t.beginPath(); t.moveTo(cx - hw, cy - ely); t.lineTo(cx, cy + hh - ely); t.stroke();
  }
  // 右下侧面（面向 (gx+1, gy)）：受光面，金砂岩
  if (el > elx) {
    const H = el - elx;
    const g = t.createLinearGradient(0, cy - el, 0, cy - elx);
    g.addColorStop(0, '#fde2aa'); g.addColorStop(0.42, '#efc28a'); g.addColorStop(0.82, '#d4a26c'); g.addColorStop(1, '#bd8b5a');
    const path = () => { t.beginPath(); t.moveTo(cx, cy + hh - el); t.lineTo(cx + hw, cy - el); t.lineTo(cx + hw, cy - elx); t.lineTo(cx, cy + hh - elx); t.closePath(); };
    path(); t.fillStyle = g; t.fill();
    t.save(); path(); t.clip();
    // 岩面受光斑（亮金 / 浅赭）
    for (let i = 0; i < 6; i++) {
      const u = hash2(seedg, i, 311), v = hash2(seedg, i, 313);
      t.fillStyle = i % 2 ? 'rgba(255,240,200,.32)' : 'rgba(170,112,60,.18)';
      t.beginPath(); t.ellipse(cx + u * TW + 2, cy - el + u * TH + v * H, 6 + u * 8, 3.2 + v * 3.6, -0.5, 0, 6.2832); t.fill();
    }
    // 横向层理：暗缝 + 亮唇
    t.lineCap = 'round';
    for (const [k, a] of [[0.26, 0.3], [0.54, 0.36], [0.8, 0.26]]) {
      const wob = (hash2(seedg, k * 10 + 3, 315) - 0.5) * 3;
      const yR = cy - el + H * k + wob, yL = cy + hh - el + H * k + wob;
      t.strokeStyle = `rgba(150,94,50,${a})`; t.lineWidth = 1.7;
      t.beginPath(); t.moveTo(cx + 1, yL); t.lineTo(cx + hw - 2, yR); t.stroke();
      t.strokeStyle = `rgba(255,242,206,${a * 1.4})`; t.lineWidth = 1.2;
      t.beginPath(); t.moveTo(cx + 2, yL + 2.2); t.lineTo(cx + hw - 3, yR + 2.2); t.stroke();
    }
    // 竖向裂纹
    t.strokeStyle = 'rgba(140,88,48,.42)'; t.lineWidth = 1.2;
    for (const [u, len] of [[0.22, 0.46], [0.58, 0.58], [0.84, 0.36]]) {
      const x0 = cx + u * TW, y0 = cy + hh - el - u * TH + 2;
      t.beginPath(); t.moveTo(x0, y0); t.quadraticCurveTo(x0 + 1.6, y0 + H * len * 0.5, x0 + 1, y0 + H * len); t.stroke();
    }
    // 底沿苔痕 + 顶沿垂草
    t.fillStyle = 'rgba(110,160,88,.42)';
    for (let i = 0; i < 3; i++) {
      const u = 0.2 + i * 0.28 + hash2(seedg, i, 317) * 0.1;
      t.beginPath(); t.ellipse(cx + u * TW, cy + hh - el - u * TH - 1.5, 7 + i, 2.4, -0.46, 0, 6.2832); t.fill();
    }
    t.restore();
    // 顶沿亮棱 + 轮廓
    t.strokeStyle = '#fff6da'; t.lineWidth = 2.2; t.lineCap = 'round';
    t.beginPath(); t.moveTo(cx, cy + hh - el + 1.3); t.lineTo(cx + hw, cy - el + 1.3); t.stroke();
    t.strokeStyle = 'rgba(96,60,34,.6)'; t.lineWidth = 1.7;
    t.beginPath(); t.moveTo(cx + hw, cy - el); t.lineTo(cx + hw, cy - elx); t.stroke();
    t.strokeStyle = 'rgba(72,46,26,.42)'; t.lineWidth = 1.7;
    t.beginPath(); t.moveTo(cx + hw, cy - elx); t.lineTo(cx, cy + hh - elx); t.stroke();
  }
}

/* ---------- 矢量细节：陆地 ---------- */
function bakeLandDetail(t, tt, cx, cy, h, S, gx, gy) {
  const hh2 = Math.round(h * 9973);
  if (tt === T.SAND) {
    // 沙粒
    for (let i = 0; i < 3; i++) {
      const x = cx + (hash2(hh2, i, 41) - 0.5) * 46, y = cy + (hash2(hh2, i, 43) - 0.5) * 20;
      t.fillStyle = 'rgba(190,150,92,.42)'; t.beginPath(); t.arc(x, y, 1.1 + hash2(hh2, i, 45) * 0.8, 0, 6.2832); t.fill();
    }
    for (let i = 0; i < 4; i++) {
      const x = cx + (hash2(hh2, i, 47) - 0.5) * 52, y = cy + (hash2(hh2, i, 49) - 0.5) * 24;
      t.fillStyle = 'rgba(255,248,228,.55)'; t.fillRect(x, y, 1.6, 1.6);
    }
    // 微微的沙纹（受光方向一致的短弧）
    t.strokeStyle = 'rgba(255,246,222,.4)'; t.lineWidth = 1.5; t.lineCap = 'round';
    for (let i = 0; i < 2; i++) {
      const bx = cx + (hash2(hh2, i, 46) - 0.5) * 34, by = cy + (hash2(hh2, i, 48) - 0.5) * 14;
      t.beginPath(); t.moveTo(bx - 7, by + 1); t.quadraticCurveTo(bx, by - 2.6, bx + 7, by + 1); t.stroke();
    }
    if (h > 0.93) {
      const ox = cx + 6, oy = cy - 2; t.fillStyle = '#ff9d86';
      for (let k = 0; k < 5; k++) {
        const a = k / 5 * 6.2832 + h * 10;
        t.beginPath(); t.ellipse(ox + Math.cos(a) * 4.4, oy + Math.sin(a) * 2.2, 3.4, 1.6, a, 0, 6.2832); t.fill();
      }
      t.fillStyle = '#ffd9a6'; t.beginPath(); t.arc(ox, oy, 2.1, 0, 6.2832); t.fill();
    } else if (h > 0.60 && h < 0.645) {
      t.fillStyle = '#fff1dc'; t.beginPath(); t.ellipse(cx + 8, cy - 2, 4.2, 2.5, 0, 0, 6.2832); t.fill();
      t.fillStyle = 'rgba(190,150,110,.5)'; t.beginPath(); t.ellipse(cx + 8, cy - 1.2, 3, 1.2, 0, 0, 6.2832); t.fill();
    }
  } else if (tt === T.GRASS) {
    // 草簇：几根受光的黄绿草叶 + 一撮暗部
    t.lineCap = 'round';
    const n = 1 + (h > 0.5 ? 1 : 0);
    for (let k = 0; k < n; k++) {
      const bx = cx + (hash2(hh2, k, 51) - 0.5) * 30, by = cy + (hash2(hh2, k, 53) - 0.5) * 12;
      const col = ['#6cbb50', '#8bd165', '#54a446'][Math.floor(hash2(hh2, k, 55) * 3)];
      t.strokeStyle = col; t.lineWidth = 1.9;
      for (let i = 0; i < 3; i++) {
        const a = -1.9 + i * 0.55 + (hash2(hh2, i + k * 3, 57) - 0.5) * 0.4, L = 6 + hash2(hh2, i + k * 3, 59) * 4;
        t.beginPath(); t.moveTo(bx + i * 2.4 - 2, by); t.quadraticCurveTo(bx + i * 2.4 - 2, by - L * 0.6, bx + i * 2.4 - 2 + Math.cos(a) * L * 0.7, by + Math.sin(a) * L); t.stroke();
      }
    }
    if (h > 0.90) {
      t.fillStyle = h > 0.95 ? '#fffbe8' : '#ffe066';
      const fx = cx + (hash2(hh2, 1, 61) - 0.5) * 26, fy = cy + (hash2(hh2, 2, 63) - 0.5) * 10 - 4;
      t.beginPath(); t.arc(fx, fy, 2.4, 0, 6.2832); t.fill();
      t.beginPath(); t.arc(fx + 4.6, fy + 2.2, 1.8, 0, 6.2832); t.fill();
      t.fillStyle = '#ffb84a'; t.beginPath(); t.arc(fx, fy, 0.9, 0, 6.2832); t.fill();
    }
  } else if (tt === T.JUNGLE) {
    // 林下：落叶小点 + 一丛亮色小叶
    for (let i = 0; i < 4; i++) {
      const x = cx + (hash2(hh2, i, 61) - 0.5) * 44, y = cy + (hash2(hh2, i, 63) - 0.5) * 18;
      const c = hash2(hh2, i, 65) < 0.5 ? 'rgba(150,200,90,.35)' : 'rgba(30,78,52,.5)';
      t.fillStyle = c; t.beginPath(); t.ellipse(x, y, 3.2, 1.5, hash2(hh2, i, 67) * 3, 0, 6.2832); t.fill();
    }
    t.strokeStyle = 'rgba(110,196,110,.6)'; t.lineWidth = 1.6; t.lineCap = 'round';
    const lx = cx + (hash2(hh2, 1, 69) - 0.5) * 30, ly = cy + (hash2(hh2, 2, 71) - 0.5) * 12;
    t.beginPath(); t.moveTo(lx - 6, ly); t.quadraticCurveTo(lx, ly - 4.4, lx + 6, ly - 1); t.stroke();
    t.beginPath(); t.moveTo(lx - 4, ly + 3); t.quadraticCurveTo(lx + 2, ly - 1, lx + 8, ly + 2); t.stroke();
  } else if (tt === T.HIGHLAND) {
    t.strokeStyle = 'rgba(116,148,84,.62)'; t.lineWidth = 1.8; t.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const bx = cx + (hash2(hh2, i, 67) - 0.5) * 32, by = cy + (hash2(hh2, i, 69) - 0.5) * 12;
      t.beginPath(); t.moveTo(bx, by); t.lineTo(bx + 2.2, by - 5.5); t.stroke();
      t.beginPath(); t.moveTo(bx + 3.4, by); t.lineTo(bx + 5, by - 4.4); t.stroke();
    }
    if (h > 0.76) { t.fillStyle = 'rgba(255,240,200,.5)'; t.beginPath(); t.ellipse(cx - 6, cy + 2, 4.6, 2.4, 0, 0, 6.2832); t.fill(); }
  } else if (tt === T.ROCK) {
    const lx = cx + (h - 0.5) * 22;
    // 折线裂纹 + 受光棱
    t.strokeStyle = 'rgba(120,88,56,.5)'; t.lineWidth = 1.6; t.lineCap = 'round'; t.lineJoin = 'round';
    t.beginPath(); t.moveTo(lx - 16, cy - 1); t.lineTo(lx - 4, cy - 7); t.lineTo(lx + 3, cy - 2); t.lineTo(lx + 15, cy - 6); t.stroke();
    if (h > 0.45) { t.strokeStyle = 'rgba(112,82,52,.42)'; t.lineWidth = 1.3; t.beginPath(); t.moveTo(lx + 2, cy - 2); t.lineTo(lx + 6, cy + 5); t.lineTo(lx - 2, cy + 8); t.stroke(); }
    t.strokeStyle = 'rgba(255,246,220,.55)'; t.lineWidth = 1.4;
    t.beginPath(); t.moveTo(lx - 12, cy - 3.4); t.lineTo(lx - 4, cy - 8.4); t.lineTo(lx + 2, cy - 4); t.stroke();
    for (let i = 0; i < 3; i++) { t.fillStyle = 'rgba(150,118,84,.45)'; t.beginPath(); t.arc(cx + (hash2(hh2, i, 81) - 0.5) * 44, cy + (hash2(hh2, i, 83) - 0.5) * 20, 1.4 + hash2(hh2, i, 85) * 1.2, 0, 6.2832); t.fill(); }
    if (h < 0.3) { t.fillStyle = 'rgba(150,196,96,.55)'; t.beginPath(); t.ellipse(cx + 8 + (h - 0.15) * 20, cy + 3, 9, 4, 0, 0, 6.2832); t.fill(); }
  }
}

/* ---------- 矢量细节：水面（波光 / 波纹） ---------- */
function bakeWaterDetail(t, tt, cx, cy, h, S, gx, gy) {
  const hh2 = Math.round(h * 9973);
  if (tt === T.SHALLOW) {
    // 浅水焦散弧光
    t.lineCap = 'round';
    for (let i = 0; i < 2; i++) {
      if (hash2(hh2, i, 91) < 0.35) continue;
      const ox = (hash2(hh2, i, 93) - 0.5) * 34, oy = (hash2(hh2, i, 95) - 0.5) * 16;
      const w2 = 8 + hash2(hh2, i, 97) * 9;
      t.strokeStyle = 'rgba(255,255,255,' + (0.16 + hash2(hh2, i, 99) * 0.2).toFixed(3) + ')'; t.lineWidth = 1.6;
      t.beginPath(); t.moveTo(cx + ox - w2, cy + oy); t.quadraticCurveTo(cx + ox, cy + oy - 4.2, cx + ox + w2, cy + oy); t.stroke();
    }
    if (h > 0.82) { // 水面星芒
      const sx2 = cx + (hash2(hh2, 1, 101) - 0.5) * 30, sy2 = cy + (hash2(hh2, 2, 103) - 0.5) * 12;
      t.fillStyle = 'rgba(255,255,255,.85)';
      t.beginPath(); t.moveTo(sx2, sy2 - 3.4); t.lineTo(sx2 + 1, sy2); t.lineTo(sx2, sy2 + 3.4); t.lineTo(sx2 - 1, sy2); t.closePath(); t.fill();
      t.beginPath(); t.moveTo(sx2 - 3.4, sy2); t.lineTo(sx2, sy2 - 1); t.lineTo(sx2 + 3.4, sy2); t.lineTo(sx2, sy2 + 1); t.closePath(); t.fill();
    }
  } else if (tt === T.DEEP) {
    // 深海：长条柔波
    if (hash2(hh2, 0, 111) < 0.42) {
      const ox = (hash2(hh2, 0, 113) - 0.5) * 30, oy = (hash2(hh2, 0, 115) - 0.5) * 14;
      const w2 = 14 + hash2(hh2, 0, 117) * 14;
      t.strokeStyle = 'rgba(190,236,250,' + (0.08 + hash2(hh2, 0, 119) * 0.1).toFixed(3) + ')'; t.lineWidth = 2.2; t.lineCap = 'round';
      t.beginPath(); t.moveTo(cx + ox - w2, cy + oy + 1); t.quadraticCurveTo(cx + ox, cy + oy - 3.4, cx + ox + w2, cy + oy + 1); t.stroke();
    }
    if (h > 0.93) {
      t.fillStyle = 'rgba(235,250,255,.55)';
      const sx2 = cx + (hash2(hh2, 1, 121) - 0.5) * 30, sy2 = cy + (hash2(hh2, 2, 123) - 0.5) * 12;
      t.fillRect(sx2 - 2.6, sy2 - 0.8, 5.2, 1.6);
    }
  }
}

/* ---------- 主烘焙 ---------- */
function buildTerrainCanvas(G) {
  buildTerrainLuts();
  const N = G.size, S = G.seedInt, map = G.map;
  const logicalW = N * TW, logicalH = N * TH + TOY + 30;
  const sc = clamp(Math.sqrt(24e6 / (logicalW * logicalH)), 0.62, 1);
  const cwk = Math.round(logicalW * sc), chk = Math.round(logicalH * sc);
  terrainCv = document.createElement('canvas'); terrainCv.width = cwk; terrainCv.height = chk;
  const t = terrainCv.getContext('2d');
  const cx0 = N * TW / 2, oy = TOY, hw = TW / 2, hh = TH / 2;
  const posx = (gx, gy) => (gx - gy) * hw + cx0;
  const posy = (gx, gy) => (gx + gy) * hh + hh + oy;

  /* ===== ① 像素底图（低分辨率计算 → 高分辨率平滑放大） ===== */
  // 1a. 离岸距离场（格单位，负=陆地内、正=海里）
  const isLand = new Uint8Array(N * N), isSea = new Uint8Array(N * N);
  for (let i = 0; i < N * N; i++) { isLand[i] = map[i] >= T.SAND ? 1 : 0; isSea[i] = map[i] <= T.SHALLOW ? 1 : 0; }
  const dToLand = chamferDist(isLand, N), dToSea = chamferDist(isSea, N);
  // 1b. 带 1 格 padding 的格字段（边缘复制），便于双线性采样
  const PW = N + 2, PN = PW * PW;
  const PS = new Float32Array(PN), PR = new Float32Array(PN), PG = new Float32Array(PN), PB = new Float32Array(PN);
  for (let y = -1; y <= N; y++) for (let x = -1; x <= N; x++) {
    const cx2 = clamp(x, 0, N - 1), cy2 = clamp(y, 0, N - 1), i = cy2 * N + cx2, pi = (y + 1) * PW + (x + 1);
    PS[pi] = isLand[i] ? -(dToSea[i] - 0.5) : (dToLand[i] - 0.5);
    const rgb = LAND_RGB[map[i]];
    if (rgb) { PR[pi] = rgb[0]; PG[pi] = rgb[1]; PB[pi] = rgb[2]; }
    else { PR[pi] = 220; PG[pi] = 220; PB[pi] = 220; }  // 海底：供浅水透沙混合
  }
  const LR = 0.36, LW = Math.max(64, Math.round(logicalW * LR)), LH = Math.max(64, Math.round(logicalH * LR));
  const lrCv = document.createElement('canvas'); lrCv.width = LW; lrCv.height = LH;
  const lctx = lrCv.getContext('2d');
  const img = lctx.createImageData(LW, LH), data = img.data;
  const sea = [0, 0, 0];
  const DAP_OFF = S * 0.37 % 97;
  for (let py = 0; py < LH; py++) {
    const sy = (py + 0.5) / LR;
    const v0 = (sy - oy) / TH;
    for (let px = 0; px < LW; px++) {
      const sx = (px + 0.5) / LR;
      const u0 = (sx - cx0) / TW;
      let gx = u0 + v0 - 0.5, gy = v0 - u0 - 0.5;
      // 噪声扭曲：把格状边界化成自然曲线
      const wx = lutS(LUT_WX, gx * 2.3, gy * 2.3), wy = lutS(LUT_WY, gx * 2.3, gy * 2.3);
      gx += (wx - 0.5) * 1.15; gy += (wy - 0.5) * 1.15;
      const cgx = clamp(gx, -0.5, N - 0.5), cgy = clamp(gy, -0.5, N - 0.5);
      const xi = Math.floor(cgx), yi = Math.floor(cgy), fx = cgx - xi, fy = cgy - yi;
      const i00 = (yi + 1) * PW + (xi + 1), i10 = i00 + 1, i01 = i00 + PW, i11 = i01 + 1;
      const w00 = (1 - fx) * (1 - fy), w10 = fx * (1 - fy), w01 = (1 - fx) * fy, w11 = fx * fy;
      const sd = PS[i00] * w00 + PS[i10] * w10 + PS[i01] * w01 + PS[i11] * w11;
      const dap = lutS(LUT_DAP, gx * 1.7 + DAP_OFF, gy * 1.7 + 13);           // 大尺度明暗（云影 / 受光）
      const kk = (dap - 0.5) * 2;                                             // -1..1
      const fine = lutS(LUT_DAP, gx * 8.3 + 77, gy * 8.3 + 41) - 0.5;         // 细碎色差
      let r, g, b;
      if (sd > 0.0) {
        /* ----- 海水 ----- */
        seaColorAt(sd, sea); r = sea[0]; g = sea[1]; b = sea[2];
        const lum = 1 + kk * 0.085 + fine * 0.06;
        r *= lum; g *= lum; b *= lum;
        // 浅水焦散光纹
        if (sd < 5.2) {
          const cf = clamp(1.15 - sd / 4.6, 0, 1);
          const c1 = lutS(LUT_CAU, gx * 4.6, gy * 4.6), c2 = lutS(LUT_CAU, gx * 7.1 + 90, gy * 7.1 + 31);
          const cu = Math.max(c1, c2 * 0.85) * cf;
          r += cu * 92; g += cu * 78; b += cu * 52;
        }
        // 深水大波带（很淡的亮带）
        if (sd > 2.5) {
          const c3 = lutS(LUT_CAU, gx * 1.2 + 20, gy * 2.6 + 55);
          const wb = c3 * clamp((sd - 2.5) / 4, 0, 1) * 0.14;
          r += wb * 150; g += wb * 170; b += wb * 170;
        }
        // 浪花：主岸线白沫 + 外圈断续浪线
        const fn = lutS(LUT_WX, gx * 3.4 + 11, gy * 3.4 + 7), fn2 = lutS(LUT_WY, gx * 2.6 + 53, gy * 2.6 + 29);
        const s1 = 0.10 + fn * 0.30;
        const f1 = clamp(1 - Math.abs(sd - s1) / 0.17, 0, 1); const f1s = f1 * f1;
        const s2 = 0.95 + fn2 * 0.65;
        const f2 = clamp(1 - Math.abs(sd - s2) / 0.11, 0, 1) * clamp((fn - 0.42) * 5, 0, 1);
        const fo = Math.max(f1s * 0.95, f2 * 0.62);
        if (fo > 0.01) { r += (255 - r) * fo; g += (255 - g) * fo; b += (255 - b) * fo; }
      } else {
        /* ----- 陆地 ----- */
        r = PR[i00] * w00 + PR[i10] * w10 + PR[i01] * w01 + PR[i11] * w11;
        g = PG[i00] * w00 + PG[i10] * w10 + PG[i01] * w01 + PG[i11] * w11;
        b = PB[i00] * w00 + PB[i10] * w10 + PB[i01] * w01 + PB[i11] * w11;
        // 大尺度受光 / 云影 + 细微色差
        const lum = 1 + kk * 0.19 + fine * 0.09;
        r *= lum; g *= lum; b *= lum;
        if (kk > 0) { r += kk * 14; g += kk * 8; } else { b += kk * 8; }
        // 湿沙带（近岸一圈更深更暖的湿沙 + 贴水高光）
        const wetW = clamp((sd + 1.7 + fnWet(gx, gy)) / 1.5, 0, 1);
        if (wetW > 0.01) {
          const wr = 206, wg = 172, wb = 124;
          r += (wr - r) * wetW * 0.86; g += (wg - g) * wetW * 0.86; b += (wb - b) * wetW * 0.86;
          const gl = clamp(1 - Math.abs(sd + 0.28) / 0.24, 0, 1);
          if (gl > 0.01) { r += (252 - r) * gl * 0.5; g += (244 - g) * gl * 0.5; b += (220 - b) * gl * 0.5; }
        }
      }
      const di = (py * LW + px) * 4;
      data[di] = r < 0 ? 0 : (r > 255 ? 255 : r);
      data[di + 1] = g < 0 ? 0 : (g > 255 ? 255 : g);
      data[di + 2] = b < 0 ? 0 : (b > 255 ? 255 : b);
      data[di + 3] = 255;
    }
  }
  lctx.putImageData(img, 0, 0);
  t.setTransform(sc, 0, 0, sc, 0, 0);
  t.imageSmoothingEnabled = true; t.imageSmoothingQuality = 'high';
  t.drawImage(lrCv, 0, 0, LW, LH, 0, 0, logicalW, logicalH);

  /* ===== ② 台地：先画全部崖壁，再按高度分层「整层抬升」（整层统一裁剪，没有逐格拼缝） ===== */
  for (let d = 0; d <= 2 * N - 2; d++) {
    for (let gx = Math.max(0, d - N + 1); gx <= Math.min(N - 1, d); gx++) {
      const gy = d - gx, idx = gy * N + gx, tt = map[idx], el = ELEV[tt];
      if (el <= 0) continue;
      const cx = posx(gx, gy), cy = posy(gx, gy);
      const ex = gx + 1 < N ? ELEV[map[gy * N + gx + 1]] : 0;
      const ey = gy + 1 < N ? ELEV[map[(gy + 1) * N + gx]] : 0;
      drawCliffEdge(t, cx, cy, el, ex, ey);
    }
  }
  // 2b. 台面：32 / 80 两层。同一层所有菱形并成一条路径一次裁剪 → 台面内部没有格线拼缝
  for (const tier of [32, 80]) {
    t.save();
    t.beginPath();
    let any = false;
    for (let gy = 0; gy < N; gy++) for (let gx = 0; gx < N; gx++) {
      if (ELEV[map[gy * N + gx]] < tier) continue;
      const cx = posx(gx, gy), cy = posy(gx, gy) - tier;
      t.moveTo(cx, cy - hh); t.lineTo(cx + hw, cy); t.lineTo(cx, cy + hh); t.lineTo(cx - hw, cy); t.closePath();
      any = true;
    }
    if (!any) { t.restore(); continue; }
    t.clip();
    // 复用底图像素：整张底图向上平移 tier（与抬升后的菱形对齐）
    t.drawImage(lrCv, 0, 0, LW, LH, 0, -tier, logicalW, logicalH);
    // 台面植被 / 岩石色斑（在整层裁剪内，不会切出拼缝）
    for (let gy = 0; gy < N; gy++) for (let gx = 0; gx < N; gx++) {
      const idx = gy * N + gx, tt = map[idx];
      if (ELEV[tt] < tier) continue;
      const cx = posx(gx, gy), cy = posy(gx, gy) - tier;
      for (let i = 0; i < 3; i++) {
        const hx = hash2(gx * 3 + i, gy * 5 + 1, S + 211), hy = hash2(gx * 5 + 1, gy * 3 + i, S + 213), hr = hash2(gx + i, gy + 2, S + 217);
        const col = tt === T.ROCK
          ? (hr > 0.55 ? 'rgba(255,236,202,.22)' : 'rgba(120,84,58,.16)')
          : (hr > 0.5 ? 'rgba(214,236,150,.20)' : 'rgba(58,116,80,.16)');
        t.fillStyle = col;
        t.beginPath(); t.ellipse(cx + (hx - 0.5) * 42, cy + (hy - 0.5) * 18, 9 + hr * 13, 3.6 + hr * 4.6, (hx - 0.5) * 0.9, 0, 6.2832); t.fill();
      }
    }
    // 整层统一光照：左上暖光 → 右下微冷暗（整片一个渐变，逐格渐变才会出格线）
    const lg = t.createLinearGradient(0, TOY - tier, logicalW, logicalH - tier);
    lg.addColorStop(0, 'rgba(255,244,210,.20)'); lg.addColorStop(0.45, 'rgba(255,244,210,.04)'); lg.addColorStop(1, 'rgba(58,46,38,.12)');
    t.fillStyle = lg; t.fillRect(-20, -tier - 20, logicalW + 40, logicalH + 40);
    t.restore();
  }
  // 2c. 台地边缘：只刻画真正露出来的边（本格高度 > 邻格高度）
  for (let d = 0; d <= 2 * N - 2; d++) {
    for (let gx = Math.max(0, d - N + 1); gx <= Math.min(N - 1, d); gx++) {
      const gy = d - gx, idx = gy * N + gx, tt = map[idx], el = ELEV[tt];
      if (el <= 0) continue;
      const cx = posx(gx, gy), cy = posy(gx, gy) - el;
      const ex = gx + 1 < N ? ELEV[map[gy * N + gx + 1]] : 0;
      const ey = gy + 1 < N ? ELEV[map[(gy + 1) * N + gx]] : 0;
      // 左下露边：顶沿亮唇 + 底部压暗
      if (el > ey) {
        t.lineCap = 'round';
        t.strokeStyle = 'rgba(52,36,24,.5)'; t.lineWidth = 2.2;
        t.beginPath(); t.moveTo(cx - hw, cy); t.lineTo(cx, cy + hh); t.stroke();
        t.strokeStyle = 'rgba(255,236,196,.62)'; t.lineWidth = 1.7;
        t.beginPath(); t.moveTo(cx - hw + 2, cy - 1.8); t.lineTo(cx - 2, cy + hh - 1.8); t.stroke();
        // 边缘垂草 / 苔痕
        t.fillStyle = tt === T.HIGHLAND ? 'rgba(150,204,104,.8)' : 'rgba(120,160,92,.62)';
        for (let i = 0; i < 2; i++) {
          const u = 0.26 + i * 0.44 + hash2(gx * 3 + i, gy, S + 231) * 0.16;
          t.beginPath(); t.ellipse(cx - hw + u * TW, cy + (u - 0.5) * TH - 1.6, 6 + i * 2, 2.6, 0.46, 0, 6.2832); t.fill();
        }
      }
      // 右下露边：更亮的受光金边 + 细阴影
      if (el > ex) {
        t.lineCap = 'round';
        t.strokeStyle = 'rgba(70,46,28,.42)'; t.lineWidth = 2;
        t.beginPath(); t.moveTo(cx, cy + hh); t.lineTo(cx + hw, cy); t.stroke();
        t.strokeStyle = 'rgba(255,248,220,.9)'; t.lineWidth = 2;
        t.beginPath(); t.moveTo(cx + 2, cy + hh - 1.9); t.lineTo(cx + hw - 2, cy - 1.9); t.stroke();
        t.fillStyle = tt === T.HIGHLAND ? 'rgba(176,224,120,.82)' : 'rgba(140,178,104,.6)';
        for (let i = 0; i < 2; i++) {
          const u = 0.3 + i * 0.4 + hash2(gx, gy * 3 + i, S + 233) * 0.16;
          t.beginPath(); t.ellipse(cx + hw - u * TW, cy + (u - 0.5) * TH - 1.8, 6 + i * 2, 2.6, -0.46, 0, 6.2832); t.fill();
        }
      }
    }
  }

  /* ===== ③ 矢量细节（陆地 + 水面） ===== */
  const shore = [];
  for (let d = 0; d <= 2 * N - 2; d++) {
    for (let gx = Math.max(0, d - N + 1); gx <= Math.min(N - 1, d); gx++) {
      const gy = d - gx, idx = gy * N + gx, tt = map[idx], h = hash2(gx, gy, S + 101);
      const cx = posx(gx, gy), cy = posy(gx, gy);
      if (tt <= T.SHALLOW) {
        bakeWaterDetail(t, tt, cx, cy, h, S, gx, gy);
        if (tt === T.SHALLOW) {
          let nearLand = false, ndx = 0, ndy = 0;
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nx = gx + dx, ny = gy + dy; if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
            if (map[ny * N + nx] >= T.SAND) { nearLand = true; ndx = dx; ndy = dy; break; }
          }
          if (nearLand && hash2(gx, gy, S + 131) < 0.86) shore.push([gx, gy, ndx, ndy]);
        }
      } else {
        bakeLandDetail(t, tt, cx, cy - ELEV[tt], h, S, gx, gy);
      }
    }
  }
  G.shore = shore;

  /* ===== ④ 物件根部接触影（柔和、偏暖绿，不再是黑椭圆） ===== */
  for (const o of G.objs) {
    if (!['tree', 'palm', 'bamboo', 'bush', 'rock', 'cave', 'cavehome', 'shelter', 'bamboohut', 'bamhouse', 'stonehouse', 'banana', 'papaya', 'hive', 'stove', 'rack', 'banyan', 'ironwood', 'teak', 'fir', 'oak', 'birch', 'betel', 'fanpalm', 'mangrove', 'pandanus'].includes(o.t)) continue;
    const cx = posx(o.x, o.y), cy = posy(o.x, o.y) + 2 - ELEV[map[o.y * N + o.x]];
    const rr = o.t === 'stonehouse' ? 56 : (o.t === 'bamhouse' || o.t === 'bamboohut') ? 52 : o.t === 'shelter' ? 44 : o.t === 'cave' ? 40 : o.t === 'cavehome' ? 40 : o.t === 'banyan' ? 52 : (o.t === 'teak' || o.t === 'ironwood') ? 40 : o.t === 'stove' ? 26 : o.t === 'rack' ? 28 : o.t === 'hive' ? 28 : (o.t === 'banana' || o.t === 'papaya') ? 24 : (o.t === 'tree' || o.t === 'fir' || o.t === 'oak') ? 34 : aa2(o.t);
    const ry = rr * 0.42;
    // 略朝右下偏移（光从左上来）
    t.save(); t.globalAlpha = 0.56;
    const gg = t.createRadialGradient(cx + rr * 0.14, cy + 1.5, rr * 0.15, cx + rr * 0.14, cy + 1.5, rr);
    gg.addColorStop(0, 'rgba(34,52,28,.5)'); gg.addColorStop(0.55, 'rgba(34,52,28,.28)'); gg.addColorStop(1, 'rgba(34,52,28,0)');
    t.fillStyle = gg; t.beginPath(); t.ellipse(cx + rr * 0.14, cy + 1.5, rr, ry, 0, 0, 6.2832); t.fill();
    t.restore();
  }

  /* ===== ⑤ 极轻的纸面颗粒（统一质感，不抢色） ===== */
  if (grainCv) {
    const pat = t.createPattern(grainCv, 'repeat');
    t.globalCompositeOperation = 'overlay'; t.globalAlpha = 0.10;
    t.fillStyle = pat; t.fillRect(0, 0, logicalW, logicalH);
    t.globalCompositeOperation = 'source-over'; t.globalAlpha = 1;
  }
}
function aa2(tt) {
  return tt === 'palm' ? 24 : tt === 'bamboo' ? 27 : tt === 'rock' ? 22 : tt === 'mangrove' ? 30 : tt === 'pandanus' ? 24 : tt === 'betel' ? 20 : tt === 'fanpalm' ? 22 : tt === 'birch' ? 26 : tt === 'banyan' ? 50 : 22;
}
/* 湿沙带边缘的轻微扰动 */
function fnWet(gx, gy) { return (lutS(LUT_WY, gx * 2.1 + 5, gy * 2.1 + 9) - 0.5) * 0.9; }