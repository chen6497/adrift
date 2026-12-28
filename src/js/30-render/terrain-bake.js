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
  7: [170, 163, 150],   // 岩山主峰：冷灰岩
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
  } else if (tt === T.MOUNTAIN) {
    // 岩山主峰：冷灰岩层理 + 亮棱 + 苔藓斑
    const lx = cx + (h - 0.5) * 26;
    t.strokeStyle = 'rgba(76,74,72,.55)'; t.lineWidth = 1.8; t.lineCap = 'round'; t.lineJoin = 'round';
    t.beginPath(); t.moveTo(lx - 18, cy + 1); t.lineTo(lx - 6, cy - 9); t.lineTo(lx + 2, cy - 3); t.lineTo(lx + 16, cy - 8); t.stroke();
    if (h > 0.4) { t.strokeStyle = 'rgba(64,60,58,.45)'; t.lineWidth = 1.4; t.beginPath(); t.moveTo(lx + 1, cy - 3); t.lineTo(lx + 7, cy + 6); t.lineTo(lx - 3, cy + 10); t.stroke(); }
    t.strokeStyle = 'rgba(244,240,232,.6)'; t.lineWidth = 1.5;
    t.beginPath(); t.moveTo(lx - 14, cy - 2.6); t.lineTo(lx - 6, cy - 10.4); t.lineTo(lx + 1, cy - 5); t.stroke();
    for (let i = 0; i < 4; i++) { t.fillStyle = i % 2 ? 'rgba(205,198,184,.5)' : 'rgba(98,92,88,.35)'; t.beginPath(); t.arc(cx + (hash2(hh2, i, 87) - 0.5) * 48, cy + (hash2(hh2, i, 89) - 0.5) * 22, 1.6 + hash2(hh2, i, 90) * 1.4, 0, 6.2832); t.fill(); }
    if (h < 0.26) { t.fillStyle = 'rgba(122,150,96,.45)'; t.beginPath(); t.ellipse(cx - 9, cy + 4, 8, 3.6, 0.2, 0, 6.2832); t.fill(); }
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
  if (G.size > 180) {
    terrainCv = null;
    buildTerrainChunks(G);
    return;
  }
  terrainChunkState = null;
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
  for (const tier of [32, 80, 120]) {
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
        const col = (tt === T.ROCK || tt === T.MOUNTAIN)
          ? (hr > 0.55 ? (tt === T.MOUNTAIN ? 'rgba(236,234,226,.24)' : 'rgba(255,236,202,.22)') : 'rgba(92,84,76,.18)')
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
    if (!['tree', 'palm', 'bamboo', 'bush', 'rock', 'cave', 'cache', 'shelter', 'bamboohut', 'bamhouse', 'stonehouse', 'banana', 'papaya', 'hive', 'stove', 'rack', 'banyan', 'ironwood', 'teak', 'fir', 'oak', 'birch', 'betel', 'fanpalm', 'mangrove', 'pandanus'].includes(o.t)) continue;
    const cx = posx(o.x, o.y), cy = posy(o.x, o.y) + 2 - ELEV[map[o.y * N + o.x]];
    const rr = o.t === 'stonehouse' ? 56 : (o.t === 'bamhouse' || o.t === 'bamboohut') ? 52 : o.t === 'shelter' ? 44 : o.t === 'cave' ? 40 : o.t === 'cache' ? 30 : o.t === 'banyan' ? 52 : (o.t === 'teak' || o.t === 'ironwood') ? 40 : o.t === 'stove' ? 26 : o.t === 'rack' ? 28 : o.t === 'hive' ? 28 : (o.t === 'banana' || o.t === 'papaya') ? 24 : (o.t === 'tree' || o.t === 'fir' || o.t === 'oak') ? 34 : aa2(o.t);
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
/* =========================================================
 * v0.30 大岛分块地表渲染（880 / 1120 / 1400）
 *   旧版把整张 N×N 岛烘焙到一张 (N*64)×(N*32) 的 canvas，880 时是 56320×28206 像素，浏览器根本分配不出来。
 *   现在按 14×14 图块一块块懒烘焙（每块 896×584，按需缓存最近 28 块，超出按 LRU 淘汰），
 *   每块内含：低分辨率 SDF 海陆渐变底图（平滑放大）、台地崖壁与抬升台面、矢量细节（草/沙/岩纹/水波）。
 *   海面 SDF 距离场与岸线泡沫桶全局只算一次；渲染时只画屏幕覆盖到的 1~9 块。
 * ========================================================= */
let terrainChunkState = null;
const TCH = 14, TCH_PAD = 128, TCH_W = TCH * TW, TCH_H = TCH * TH + TCH_PAD + 8, TCH_LR = 0.25, TCH_CACHE = 28;
const MINI_N = 220;
const MINI_COL = [[15,95,150],[47,180,196],[247,230,187],[150,207,99],[60,136,72],[168,193,112],[202,191,157],[178,170,155]];

function buildShoreBuckets(G) {
  const N = G.size, S = G.seedInt, map = G.map;
  const buckets = new Map(); let total = 0;
  for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
    const idx = y * N + x;
    if (map[idx] !== T.SHALLOW) continue;
    let near = false, ndx = 0, ndy = 0;
    if (map[idx + 1] >= T.SAND) { near = true; ndx = 1; }
    else if (map[idx - 1] >= T.SAND) { near = true; ndx = -1; }
    else if (map[idx + N] >= T.SAND) { near = true; ndy = 1; }
    else if (map[idx - N] >= T.SAND) { near = true; ndy = -1; }
    if (!near || hash2(x, y, S + 131) >= 0.86) continue;
    const key = ((y >> 4) << 8) | (x >> 4);
    let arr = buckets.get(key); if (!arr) { arr = []; buckets.set(key, arr); }
    arr.push([x, y, ndx, ndy]); total++;
  }
  G._shoreBuckets = buckets; G._shoreCount = total; G.shore = null;
}

function buildTerrainChunks(G) {
  buildTerrainLuts();
  const N = G.size, S = G.seedInt, map = G.map;
  const isLand = new Uint8Array(N * N), isSea = new Uint8Array(N * N);
  for (let i = 0; i < N * N; i++) { isLand[i] = map[i] >= T.SAND ? 1 : 0; isSea[i] = map[i] <= T.SHALLOW ? 1 : 0; }
  const dToLand = chamferDist(isLand, N), dToSea = chamferDist(isSea, N);
  terrainChunkState = { G, N, S, map, dToLand, dToSea, chunks: new Map(), miniBase: null, miniBaseData: null, miniCv: null, miniCtx: null, miniSeen: -1, miniAt: 0 };
  G._mapEnc = null;
  buildShoreBuckets(G);
  buildMiniBase(terrainChunkState);
}

function buildMiniBase(st) {
  const N = st.N, map = st.map;
  const cv = document.createElement('canvas'); cv.width = MINI_N; cv.height = MINI_N;
  const c = cv.getContext('2d');
  const img = c.createImageData(MINI_N, MINI_N), d = img.data;
  for (let py = 0; py < MINI_N; py++) for (let px = 0; px < MINI_N; px++) {
    const gx = Math.min(N - 1, Math.floor(px * N / MINI_N)), gy = Math.min(N - 1, Math.floor(py * N / MINI_N));
    const col = MINI_COL[map[gy * N + gx]] || MINI_COL[0];
    const di = (py * MINI_N + px) * 4;
    d[di] = col[0]; d[di + 1] = col[1]; d[di + 2] = col[2]; d[di + 3] = 255;
  }
  c.putImageData(img, 0, 0);
  st.miniBase = cv; st.miniBaseData = d;
}

function buildTerrainChunk(st, ccx, ccy) {
  const N = st.N, S = st.S, map = st.map, hw = TW / 2, hh = TH / 2;
  const tx0 = ccx * TCH, ty0 = ccy * TCH;
  const cv = document.createElement('canvas'); cv.width = TCH_W; cv.height = TCH_H;
  const t = cv.getContext('2d');
  const lcx = (i, j) => (i - j) * hw + TCH * hw;
  const lcy = (i, j) => (i + j) * hh + hh + TCH_PAD;

  /* 1) 低分辨率 SDF 底图：局部带 padding 的格字段 + 双线性采样，放大后与旧版整图烘焙同一套调色 */
  const PWc = TCH + 5, PNc = PWc * PWc, px0 = tx0 - 2, py0 = ty0 - 2;
  const PSl = new Float32Array(PNc), PRl = new Float32Array(PNc), PGl = new Float32Array(PNc), PBl = new Float32Array(PNc);
  for (let j = 0; j < PWc; j++) for (let i = 0; i < PWc; i++) {
    const gx = px0 + i, gy = py0 + j, pi = j * PWc + i;
    if (gx < 0 || gy < 0 || gx >= N || gy >= N) {
      PSl[pi] = 12; PRl[pi] = 220; PGl[pi] = 220; PBl[pi] = 220;
    } else {
      const idx = gy * N + gx;
      PSl[pi] = map[idx] >= T.SAND ? -(st.dToSea[idx] - 0.5) : (st.dToLand[idx] - 0.5);
      const rgb = LAND_RGB[map[idx]];
      if (rgb) { PRl[pi] = rgb[0]; PGl[pi] = rgb[1]; PBl[pi] = rgb[2]; }
      else { PRl[pi] = 220; PGl[pi] = 220; PBl[pi] = 220; }
    }
  }
  const LWc = Math.round(TCH_W * TCH_LR), LHc = Math.round(TCH_H * TCH_LR);
  const lrCv = document.createElement('canvas'); lrCv.width = LWc; lrCv.height = LHc;
  const lctx = lrCv.getContext('2d');
  const img = lctx.createImageData(LWc, LHc), data = img.data;
  const sea = [0, 0, 0];
  const DAP_OFF = S * 0.37 % 97;
  const baseOrigX = (tx0 - ty0 - TCH) * hw + N * hw;
  const baseOrigY = (tx0 + ty0) * hh + TOY - TCH_PAD;
  const cx0g = N * TW / 2;
  for (let py = 0; py < LHc; py++) {
    const origY = baseOrigY + (py + 0.5) / TCH_LR;
    const v0 = (origY - TOY) / TH;
    for (let px = 0; px < LWc; px++) {
      const origX = baseOrigX + (px + 0.5) / TCH_LR;
      const u0 = (origX - cx0g) / TW;
      let gx = u0 + v0 - 0.5, gy = v0 - u0 - 0.5;
      const wx = lutS(LUT_WX, gx * 2.3, gy * 2.3), wy = lutS(LUT_WY, gx * 2.3, gy * 2.3);
      gx += (wx - 0.5) * 1.15; gy += (wy - 0.5) * 1.15;
      const lx = clamp(gx - px0, 0, PWc - 1.001), ly = clamp(gy - py0, 0, PWc - 1.001);
      const xi = Math.floor(lx), yi = Math.floor(ly), fx = lx - xi, fy = ly - yi;
      const i00 = yi * PWc + xi, i10 = i00 + 1, i01 = i00 + PWc, i11 = i01 + 1;
      const w00 = (1 - fx) * (1 - fy), w10 = fx * (1 - fy), w01 = (1 - fx) * fy, w11 = fx * fy;
      const sd = PSl[i00] * w00 + PSl[i10] * w10 + PSl[i01] * w01 + PSl[i11] * w11;
      const dap = lutS(LUT_DAP, gx * 1.7 + DAP_OFF, gy * 1.7 + 13);
      const kk = (dap - 0.5) * 2;
      const fine = lutS(LUT_DAP, gx * 8.3 + 77, gy * 8.3 + 41) - 0.5;
      let r, g, b;
      if (sd > 0.0) {
        seaColorAt(sd, sea); r = sea[0]; g = sea[1]; b = sea[2];
        const lum = 1 + kk * 0.085 + fine * 0.06;
        r *= lum; g *= lum; b *= lum;
        if (sd < 5.2) {
          const cf = clamp(1.15 - sd / 4.6, 0, 1);
          const c1 = lutS(LUT_CAU, gx * 4.6, gy * 4.6), c2 = lutS(LUT_CAU, gx * 7.1 + 90, gy * 7.1 + 31);
          const cu = Math.max(c1, c2 * 0.85) * cf;
          r += cu * 92; g += cu * 78; b += cu * 52;
        }
        if (sd > 2.5) {
          const c3 = lutS(LUT_CAU, gx * 1.2 + 20, gy * 2.6 + 55);
          const wb = c3 * clamp((sd - 2.5) / 4, 0, 1) * 0.14;
          r += wb * 150; g += wb * 170; b += wb * 170;
        }
        const fn = lutS(LUT_WX, gx * 3.4 + 11, gy * 3.4 + 7), fn2 = lutS(LUT_WY, gx * 2.6 + 53, gy * 2.6 + 29);
        const s1 = 0.10 + fn * 0.30;
        const f1 = clamp(1 - Math.abs(sd - s1) / 0.17, 0, 1); const f1s = f1 * f1;
        const s2 = 0.95 + fn2 * 0.65;
        const f2 = clamp(1 - Math.abs(sd - s2) / 0.11, 0, 1) * clamp((fn - 0.42) * 5, 0, 1);
        const fo = Math.max(f1s * 0.95, f2 * 0.62);
        if (fo > 0.01) { r += (255 - r) * fo; g += (255 - g) * fo; b += (255 - b) * fo; }
      } else {
        r = PRl[i00] * w00 + PRl[i10] * w10 + PRl[i01] * w01 + PRl[i11] * w11;
        g = PGl[i00] * w00 + PGl[i10] * w10 + PGl[i01] * w01 + PGl[i11] * w11;
        b = PBl[i00] * w00 + PBl[i10] * w10 + PBl[i01] * w01 + PBl[i11] * w11;
        const lum = 1 + kk * 0.19 + fine * 0.09;
        r *= lum; g *= lum; b *= lum;
        if (kk > 0) { r += kk * 14; g += kk * 8; } else { b += kk * 8; }
        const wetW = clamp((sd + 1.7 + fnWet(gx, gy)) / 1.5, 0, 1);
        if (wetW > 0.01) {
          r += (206 - r) * wetW * 0.86; g += (172 - g) * wetW * 0.86; b += (124 - b) * wetW * 0.86;
          const gl = clamp(1 - Math.abs(sd + 0.28) / 0.24, 0, 1);
          if (gl > 0.01) { r += (252 - r) * gl * 0.5; g += (244 - g) * gl * 0.5; b += (220 - b) * gl * 0.5; }
        }
      }
      const di = (py * LWc + px) * 4;
      data[di] = r < 0 ? 0 : (r > 255 ? 255 : r);
      data[di + 1] = g < 0 ? 0 : (g > 255 ? 255 : g);
      data[di + 2] = b < 0 ? 0 : (b > 255 ? 255 : b);
      data[di + 3] = 255;
    }
  }
  lctx.putImageData(img, 0, 0);
  t.imageSmoothingEnabled = true; t.imageSmoothingQuality = 'high';
  t.drawImage(lrCv, 0, 0, LWc, LHc, 0, 0, TCH_W, TCH_H);

  /* 2) 崖壁（按等距深度排序） */
  for (let d = 0; d <= 2 * TCH - 2; d++) {
    for (let i = Math.max(0, d - (TCH - 1)); i <= Math.min(TCH - 1, d); i++) {
      const j = d - i, gx = tx0 + i, gy = ty0 + j;
      if (gx < 0 || gy < 0 || gx >= N || gy >= N) continue;
      const idx = gy * N + gx, tt = map[idx], el = ELEV[tt];
      if (el <= 0) continue;
      const ex = gx + 1 < N ? ELEV[map[gy * N + gx + 1]] : 0;
      const ey = gy + 1 < N ? ELEV[map[(gy + 1) * N + gx]] : 0;
      drawCliffEdge(t, lcx(i, j), lcy(i, j), el, ex, ey);
    }
  }
  /* 3) 台面：32 / 80 / 120 三层，整层裁剪后复用底图像素并叠加受光渐变 */
  for (const tier of [32, 80, 120]) {
    t.save(); t.beginPath(); let any = false;
    for (let j = 0; j < TCH; j++) for (let i = 0; i < TCH; i++) {
      const gx = tx0 + i, gy = ty0 + j;
      if (gx < 0 || gy < 0 || gx >= N || gy >= N) continue;
      if (ELEV[map[gy * N + gx]] < tier) continue;
      const cx = lcx(i, j), cy = lcy(i, j) - tier;
      t.moveTo(cx, cy - hh); t.lineTo(cx + hw, cy); t.lineTo(cx, cy + hh); t.lineTo(cx - hw, cy); t.closePath(); any = true;
    }
    if (!any) { t.restore(); continue; }
    t.clip();
    t.drawImage(lrCv, 0, 0, LWc, LHc, 0, -tier, TCH_W, TCH_H);
    for (let j = 0; j < TCH; j++) for (let i = 0; i < TCH; i++) {
      const gx = tx0 + i, gy = ty0 + j;
      if (gx < 0 || gy < 0 || gx >= N || gy >= N) continue;
      const idx = gy * N + gx, tt = map[idx];
      if (ELEV[tt] < tier) continue;
      const cx = lcx(i, j), cy = lcy(i, j) - tier;
      for (let k = 0; k < 3; k++) {
        const hx = hash2(gx * 3 + k, gy * 5 + 1, S + 211), hy = hash2(gx * 5 + 1, gy * 3 + k, S + 213), hr = hash2(gx + k, gy + 2, S + 217);
        const col = (tt === T.ROCK || tt === T.MOUNTAIN)
          ? (hr > 0.55 ? (tt === T.MOUNTAIN ? 'rgba(236,234,226,.24)' : 'rgba(255,236,202,.22)') : 'rgba(92,84,76,.18)')
          : (hr > 0.5 ? 'rgba(214,236,150,.20)' : 'rgba(58,116,80,.16)');
        t.fillStyle = col;
        t.beginPath(); t.ellipse(cx + (hx - 0.5) * 42, cy + (hy - 0.5) * 18, 9 + hr * 13, 3.6 + hr * 4.6, (hx - 0.5) * 0.9, 0, 6.2832); t.fill();
      }
    }
    const lg = t.createLinearGradient(0, TCH_PAD - tier, TCH_W, TCH_H - tier);
    lg.addColorStop(0, 'rgba(255,244,210,.20)'); lg.addColorStop(0.45, 'rgba(255,244,210,.04)'); lg.addColorStop(1, 'rgba(58,46,38,.14)');
    t.fillStyle = lg; t.fillRect(0, 0, TCH_W, TCH_H);
    t.restore();
  }
  /* 4) 台地边缘受光亮边 / 垂草 */
  for (let d = 0; d <= 2 * TCH - 2; d++) {
    for (let i = Math.max(0, d - (TCH - 1)); i <= Math.min(TCH - 1, d); i++) {
      const j = d - i, gx = tx0 + i, gy = ty0 + j;
      if (gx < 0 || gy < 0 || gx >= N || gy >= N) continue;
      const idx = gy * N + gx, tt = map[idx], el = ELEV[tt];
      if (el <= 0) continue;
      const cx = lcx(i, j), cy = lcy(i, j) - el;
      const ex = gx + 1 < N ? ELEV[map[gy * N + gx + 1]] : 0;
      const ey = gy + 1 < N ? ELEV[map[(gy + 1) * N + gx]] : 0;
      if (el > ey) {
        t.lineCap = 'round';
        t.strokeStyle = 'rgba(52,36,24,.5)'; t.lineWidth = 2.2;
        t.beginPath(); t.moveTo(cx - hw, cy); t.lineTo(cx, cy + hh); t.stroke();
        t.strokeStyle = 'rgba(255,236,196,.62)'; t.lineWidth = 1.7;
        t.beginPath(); t.moveTo(cx - hw + 2, cy - 1.8); t.lineTo(cx - 2, cy + hh - 1.8); t.stroke();
        t.fillStyle = tt === T.HIGHLAND ? 'rgba(150,204,104,.8)' : 'rgba(150,150,136,.62)';
        for (let k = 0; k < 2; k++) {
          const u = 0.26 + k * 0.44 + hash2(gx * 3 + k, gy, S + 231) * 0.16;
          t.beginPath(); t.ellipse(cx - hw + u * TW, cy + (u - 0.5) * TH - 1.6, 6 + k * 2, 2.6, 0.46, 0, 6.2832); t.fill();
        }
      }
      if (el > ex) {
        t.lineCap = 'round';
        t.strokeStyle = 'rgba(70,46,28,.42)'; t.lineWidth = 2;
        t.beginPath(); t.moveTo(cx, cy + hh); t.lineTo(cx + hw, cy); t.stroke();
        t.strokeStyle = 'rgba(255,248,220,.9)'; t.lineWidth = 2;
        t.beginPath(); t.moveTo(cx + 2, cy + hh - 1.9); t.lineTo(cx + hw - 2, cy - 1.9); t.stroke();
        t.fillStyle = tt === T.HIGHLAND ? 'rgba(176,224,120,.82)' : 'rgba(168,166,152,.6)';
        for (let k = 0; k < 2; k++) {
          const u = 0.3 + k * 0.4 + hash2(gx, gy * 3 + k, S + 233) * 0.16;
          t.beginPath(); t.ellipse(cx + hw - u * TW, cy + (u - 0.5) * TH - 1.8, 6 + k * 2, 2.6, -0.46, 0, 6.2832); t.fill();
        }
      }
    }
  }
  /* 5) 矢量细节（草簇 / 沙粒 / 落叶 / 岩纹 / 水面波光） */
  for (let d = 0; d <= 2 * TCH - 2; d++) {
    for (let i = Math.max(0, d - (TCH - 1)); i <= Math.min(TCH - 1, d); i++) {
      const j = d - i, gx = tx0 + i, gy = ty0 + j;
      if (gx < 0 || gy < 0 || gx >= N || gy >= N) continue;
      const tt = map[gy * N + gx], hsh = hash2(gx, gy, S + 101);
      if (tt <= T.SHALLOW) bakeWaterDetail(t, tt, lcx(i, j), lcy(i, j), hsh, S, gx, gy);
      else bakeLandDetail(t, tt, lcx(i, j), lcy(i, j) - ELEV[tt], hsh, S, gx, gy);
    }
  }
  return cv;
}

function drawTerrainChunked(G, g, camX, camY, gxMin, gxMax, gyMin, gyMax) {
  const st = terrainChunkState;
  if (!st || st.G !== G) return false;
  const hw = TW / 2, hh = TH / 2;
  const cx0 = Math.floor(gxMin / TCH), cx1 = Math.floor(gxMax / TCH);
  const cy0 = Math.floor(gyMin / TCH), cy1 = Math.floor(gyMax / TCH);
  for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
    if (cx < 0 || cy < 0 || cx * TCH >= st.N || cy * TCH >= st.N) continue;
    const key = (cy << 8) | cx;
    let cv = st.chunks.get(key);
    if (cv) { st.chunks.delete(key); st.chunks.set(key, cv); }
    else {
      cv = buildTerrainChunk(st, cx, cy);
      st.chunks.set(key, cv);
      if (st.chunks.size > TCH_CACHE) { const oldKey = st.chunks.keys().next().value; st.chunks.delete(oldKey); }
    }
    const tx0 = cx * TCH, ty0 = cy * TCH;
    const dx = camX + (tx0 - ty0) * hw - TCH * hw;
    const dy = camY + (tx0 + ty0) * hh - TCH_PAD;
    // 只贴屏幕覆盖到的部分，避免把画布外的大块也交给合成器
    const sx0 = Math.max(0, dx), sy0 = Math.max(0, dy);
    const sx1 = Math.min(W, dx + TCH_W), sy1 = Math.min(H, dy + TCH_H);
    if (sx1 <= sx0 || sy1 <= sy0) continue;
    g.drawImage(cv, sx0 - dx, sy0 - dy, sx1 - sx0, sy1 - sy0, sx0, sy0, sx1 - sx0, sy1 - sy0);
  }
  return true;
}

/* 大岛小地图：预缩放底图 + 已探索区域点亮 + 篝火 / 石窟 / 陨石岩 / 巨榕标记；最多 0.45 秒刷新一次 */
function drawBigMinimap(G, g, mx, my, ms, p) {
  const st = terrainChunkState;
  if (!st || st.G !== G) return false;
  const N = st.N, map = st.map;
  if (!st.miniCv) {
    st.miniCv = document.createElement('canvas'); st.miniCv.width = MINI_N; st.miniCv.height = MINI_N;
    st.miniCtx = st.miniCv.getContext('2d');
  }
  const now = (typeof mtime === 'number' ? mtime : 0);
  if (st.miniSeen !== G.seenCount || now - st.miniAt > 0.45 || st.miniSeen === -1) {
    const img = st.miniCtx.createImageData(MINI_N, MINI_N), d = img.data, bd = st.miniBaseData;
    for (let py = 0; py < MINI_N; py++) {
      const gy = Math.min(N - 1, Math.floor(py * N / MINI_N));
      for (let px = 0; px < MINI_N; px++) {
        const gx = Math.min(N - 1, Math.floor(px * N / MINI_N));
        const di = (py * MINI_N + px) * 4;
        if (G.seen[gy * N + gx]) {
          d[di] = bd[di]; d[di + 1] = bd[di + 1]; d[di + 2] = bd[di + 2]; d[di + 3] = 255;
        } else {
          const col = MINI_COL[map[gy * N + gx]] || MINI_COL[0];
          d[di] = 10 + col[0] * 0.14; d[di + 1] = 22 + col[1] * 0.16; d[di + 2] = 38 + col[2] * 0.18; d[di + 3] = 255;
        }
      }
    }
    st.miniCtx.putImageData(img, 0, 0);
    const cell = MINI_N / N;
    const mark = (o, force) => {
      if (!force && !G.seen[o.y * N + o.x]) return;
      const x = o.x * cell, y = o.y * cell, sz = Math.max(2.2, cell * 1.4);
      if (((o.t === 'campfire' || o.t === 'stove') && o.lit)) { st.miniCtx.fillStyle = '#ff9d2e'; st.miniCtx.fillRect(x - sz / 2, y - sz / 2, sz, sz); }
      else if (o.t === 'wreck' || o.t === 'greatbanyan') { st.miniCtx.fillStyle = o.t === 'greatbanyan' ? '#7fe08a' : '#e9c46a'; st.miniCtx.fillRect(x - sz / 2, y - sz / 2, sz, sz); }
      else if (o.t === 'cave') { st.miniCtx.fillStyle = 'rgba(216,199,160,.9)'; st.miniCtx.fillRect(x - sz / 2, y - sz / 2, Math.max(2.2, sz * 0.8), Math.max(2.2, sz * 0.8)); }
      else if (o.t === 'meteorite' && o.avail !== false && !(o.hits <= 0)) { st.miniCtx.fillStyle = '#ffd24a'; st.miniCtx.fillRect(x - 1.6, y - 1.6, Math.max(3.2, sz * 1.1), Math.max(3.2, sz * 1.1)); }
      else if (o.t === 'cache') { st.miniCtx.fillStyle = o.looted ? 'rgba(140,126,105,.7)' : '#f4b942'; st.miniCtx.fillRect(x - sz / 2, y - sz / 2, Math.max(2.6, sz * 0.9), Math.max(2.6, sz * 0.9)); }
    };
    if (G._tickObjs) for (const o of G._tickObjs) mark(o);
    if (G._shelterObjs) for (const o of G._shelterObjs) mark(o);
    if (G.greatBanyan) mark(G.greatBanyan);
    if (G.objs) for (const o of G.objs) {
      if (o.t === 'meteorite') { if (o.avail !== false && !(o.hits <= 0)) mark(o, true); }
      else if (o.t === 'wreck' || o.t === 'cave' || o.t === 'cache') mark(o);
    }
    st.miniSeen = G.seenCount; st.miniAt = now;
  }
  g.imageSmoothingEnabled = false;
  g.drawImage(st.miniCv, mx, my, ms, ms);
  g.imageSmoothingEnabled = true;
  const cell = ms / N;
  g.fillStyle = '#fff'; g.fillRect(mx + p.x * cell - 2, my + p.y * cell - 2, 4, 4);
  return true;
}
