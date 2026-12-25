/* 自然植被（油画重绘）：棕榈 / 乔木 / 灌木 / 蕨 / 野花 / 竹林 / 藤蔓 / 蘑菇 / 草丛 / 岩石 / 燧石
 * 画法：不靠黑边勾形，靠「暗底 + 主色块 + 左上受光黄绿 + 右下冷影 + 高光小笔触」塑形，和阳光一起读。 */
const VGP = {
  barkD: '#3f2822', barkS: '#5c3a2c', barkM: '#8a5a38', barkL: '#c08a56', barkH: '#ecc48c',
  gD: '#1c5c46', gS: '#2c7e4e', gM: '#48a04f', gL: '#78c250', gH: '#b6e468', gR: '#e6f8a0',
};

/* 一片羽毛状叶（棕榈 / 蕨 通用）：沿二次贝塞尔叶轴两侧长出渐短的小叶
 * 颜色按层（back / mid / front）切换明暗，自动带受光面 */
function paintFrond(ox, oy, ang, len, layer, time, phase, droop) {
  const a = ang + wsway(Math.sin(time * 1.1 + phase) * 0.05);
  const k = layer === 0 ? 0.84 : layer === 1 ? 0.95 : 1.04;
  const L = len * k;
  // 叶轴：先拱起再随重力下垂
  const mx = ox + Math.cos(a) * L * 0.5, my = oy + Math.sin(a) * L * 0.46 - 15 * k;
  const ex = ox + Math.cos(a) * L * 1.04, ey = oy + Math.sin(a) * L * 0.62 + (droop === undefined ? 15 : droop) * k;
  const pt = (u) => {
    const m = 1 - u;
    return [m * m * ox + 2 * m * u * mx + u * u * ex, m * m * oy + 2 * m * u * my + u * u * ey];
  };
  const pal = layer === 0
    ? ['#164c40', '#246b48', '#2f8049']
    : layer === 1
      ? ['#1f6646', '#318a4b', '#4da24d']
      : ['#2a7a48', '#4aa64c', '#8cc954'];
  // 叶轴暗影（整条先垫一层，树冠有厚度）
  ctx.strokeStyle = pal[0]; ctx.lineWidth = 4.6 * k; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ox, oy + 2); ctx.quadraticCurveTo(mx, my + 3, ex, ey + 3); ctx.stroke();
  // 小叶（羽片）：两侧交替，越靠尖端越短
  const n = 9;
  for (let i = 1; i <= n; i++) {
    const u = i / (n + 0.6);
    const P = pt(u), Q = pt(Math.min(1, u + 0.05));
    let tx = Q[0] - P[0], ty = Q[1] - P[1];
    const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
    const nx = -ty, ny = tx;
    const ll = (3.2 + Math.sin(u * 2.6) * 8.5) * k;
    for (const side of [-1, 1]) {
      const lx = P[0] + nx * side * ll * 0.92 + tx * 3.4;
      const ly = P[1] + ny * side * ll * 0.92 + ty * 3.4 + ll * 0.42;   // 羽片自然下垂
      const lit = (ny * side) < 0 ? 2 : (layer === 2 ? 2 : 1);            // 朝上的那一侧叶子受光
      ctx.strokeStyle = pal[Math.min(2, lit)]; ctx.lineWidth = (layer === 2 ? 2.3 : 1.9) * k;
      ctx.beginPath(); ctx.moveTo(P[0], P[1]); ctx.quadraticCurveTo(P[0] + nx * side * ll * 0.55 + tx * 1.6, P[1] + ny * side * ll * 0.55 + ty * 1.6, lx, ly); ctx.stroke();
    }
  }
  // 叶轴高光
  ctx.strokeStyle = layer === 2 ? 'rgba(232,248,170,.72)' : 'rgba(190,232,150,.42)'; ctx.lineWidth = 1.5 * k;
  ctx.beginPath(); ctx.moveTo(ox, oy); ctx.quadraticCurveTo(mx, my, ex, ey); ctx.stroke();
}

OBJ_PAINTERS['palm'] = function (o, sx, sy, time, seed) {
  const sd = hash2(o.x, o.y, 23);
  blobShadow(sx + 5, sy + 3, 30, 11);
  // ---- 弯曲的环纹树干（左侧受光，右侧背光）----
  const bx = sx, by = sy - 2, tx = sx + 7, ty = sy - 86;
  const ctrlX = sx - 13, ctrlY = sy - 42;
  const N = 11, L = [], R = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, m = 1 - t;
    const px = m * m * bx + 2 * m * t * ctrlX + t * t * tx, py = m * m * by + 2 * m * t * ctrlY + t * t * ty;
    const w = 7.4 * (1 - 0.42 * t);
    L.push([px - w, py]); R.push([px + w, py]);
  }
  // 树干根部外撇
  poly([[bx - 10, by + 1], [L[1][0] - 1, L[1][1]], [L[2][0], L[2][1]], [bx - 1, by + 1]], VGP.barkM);
  poly([[bx + 9, by + 1], [R[1][0] + 1, R[1][1]], [R[2][0], R[2][1]], [bx + 1, by + 1]], VGP.barkS);
  // 主色
  ctx.beginPath(); ctx.moveTo(L[0][0], L[0][1]);
  for (let i = 1; i <= N; i++) ctx.lineTo(L[i][0], L[i][1]);
  for (let i = N; i >= 0; i--) ctx.lineTo(R[i][0], R[i][1]);
  ctx.closePath(); ctx.fillStyle = VGP.barkM; ctx.fill();
  // 受光面（左侧一条暖亮带）与背光面（右侧冷暗带）
  const band = (arr, k0, k1, col) => {
    ctx.beginPath();
    for (let i = 0; i <= N; i++) { const px = L[i][0] + (R[i][0] - L[i][0]) * k0, py = L[i][1]; if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
    for (let i = N; i >= 0; i--) { const px = L[i][0] + (R[i][0] - L[i][0]) * k1, py = L[i][1]; ctx.lineTo(px, py); }
    ctx.closePath(); ctx.fillStyle = col; ctx.fill();
  };
  band(0, 0.34, VGP.barkL); band(0.08, 0.2, VGP.barkH); band(0.66, 1, VGP.barkS); band(0.84, 1, VGP.barkD);
  // 环纹
  for (let k = 1; k < N; k++) {
    const w = 7.4 * (1 - 0.42 * k / N);
    ctx.strokeStyle = 'rgba(66,38,26,.5)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(L[k][0] + 1.5, L[k][1] + 0.6); ctx.quadraticCurveTo(L[k][0] + w, L[k][1] + 2, R[k][0] - 1.5, R[k][1] + 0.6); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,226,180,.34)'; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(L[k][0] + 2, L[k][1] - 1.4); ctx.quadraticCurveTo(L[k][0] + w, L[k][1] - 0.2, R[k][0] - 4, R[k][1] - 1.4); ctx.stroke();
  }
  // ---- 椰子 ----
  if (o.avail) {
    const nuts = [[tx - 7.6, ty + 9, 5.6, '#9a5a2c', '#e2a05c'], [tx + 6.4, ty + 10, 5.5, '#a8642f', '#eab068'], [tx - 0.4, ty + 14.4, 5.3, '#8c522a', '#dc9a56']];
    for (const [nx, ny, nr, c1, c2] of nuts) {
      ell(nx + 1, ny + 1.4, nr, nr, 'rgba(26,52,36,.4)');
      circ(nx, ny, nr, c1);
      ctx.save(); ctx.globalAlpha = 0.75; ctx.fillStyle = c2;
      ctx.beginPath(); ctx.ellipse(nx - nr * 0.3, ny - nr * 0.34, nr * 0.48, nr * 0.32, -0.6, 0, 6.2832); ctx.fill(); ctx.restore();
      ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = '#2f1810';
      ctx.beginPath(); ctx.ellipse(nx + nr * 0.3, ny + nr * 0.36, nr * 0.56, nr * 0.36, -0.5, 0, 6.2832); ctx.fill(); ctx.restore();
    }
    line(tx - 2, ty + 5, tx - 5, ty + 10, '#6a4426', 2); line(tx + 2, ty + 5, tx + 5.6, ty + 10, '#6a4426', 2);
  } else {
    line(tx - 6, ty + 9, tx - 9, ty + 14, '#6a4426', 2.2); line(tx + 5, ty + 10, tx + 8, ty + 15, '#6a4426', 2.2);
  }
  // ---- 树冠：后层（暗、短）→ 中层 → 前层（亮、长、受光）----
  const back = [-2.95, -2.48, -1.98, -1.57, -1.14, -0.68, -0.2];
  for (let i = 0; i < back.length; i++) paintFrond(tx, ty, back[i], 34 + (i % 3) * 4, 0, time, i + sd * 9, 17);
  const mid = [-2.72, -2.2, -1.78, -1.36, -0.9, -0.45];
  for (let i = 0; i < mid.length; i++) paintFrond(tx, ty, mid[i], 40 + (i % 2) * 5, 1, time, i * 1.7 + sd * 9, 15);
  const front = [-2.42, -1.98, -1.57, -1.12, -0.66];
  for (let i = 0; i < front.length; i++) paintFrond(tx, ty, front[i], 44 + (i % 3) * 3, 2, time, i * 2.3 + sd * 9, 13);
  // 冠心亮点
  circ(tx - 1, ty + 1, 3.4, '#b9e46a'); circ(tx + 2, ty + 2.4, 2.2, '#e6f8a0');
};

OBJ_PAINTERS['tree'] = function (o, sx, sy, time, seed) {
  const sd = hash2(o.x, o.y, 21);
  const sc = 0.86 + hash2(o.x, o.y, 5) * 0.40;
  if (o.avail) {
    blobShadow(sx + 5, sy + 3, 35 * sc, 13.5 * sc);
    const sway = wsway(Math.sin(time * 1.05 + sd * 6.283) * 1.7);
    // 根盘
    poly([[sx - 15 * sc, sy + 1], [sx - 12 * sc, sy - 8 * sc], [sx - 4 * sc, sy - 5 * sc], [sx - 2 * sc, sy + 1]], VGP.barkM);
    poly([[sx + 15 * sc, sy + 1], [sx + 11 * sc, sy - 8 * sc], [sx + 4 * sc, sy - 5 * sc], [sx + 2 * sc, sy + 1]], VGP.barkS);
    // 树干：主色 + 左缘暖光 + 右缘冷影
    poly([[sx - 9.5 * sc, sy], [sx - 6 * sc, sy - 14 * sc], [sx - 5.2 * sc, sy - 46 * sc], [sx + 5.2 * sc, sy - 46 * sc], [sx + 6 * sc, sy - 14 * sc], [sx + 9.5 * sc, sy]], VGP.barkM);
    poly([[sx - 8.2 * sc, sy - 2], [sx - 5.6 * sc, sy - 16 * sc], [sx - 5.2 * sc, sy - 44 * sc], [sx - 2.6 * sc, sy - 44 * sc], [sx - 3 * sc, sy - 16 * sc], [sx - 5.2 * sc, sy - 2]], VGP.barkL);
    poly([[sx - 7 * sc, sy - 10 * sc], [sx - 5 * sc, sy - 30 * sc], [sx - 4.2 * sc, sy - 30 * sc], [sx - 6 * sc, sy - 10 * sc]], 'rgba(255,226,176,.5)');
    poly([[sx + 2.2 * sc, sy - 2], [sx + 2.6 * sc, sy - 44 * sc], [sx + 5.2 * sc, sy - 44 * sc], [sx + 7.6 * sc, sy - 2]], VGP.barkS);
    poly([[sx + 4.4 * sc, sy - 4], [sx + 4.6 * sc, sy - 42 * sc], [sx + 5.4 * sc, sy - 42 * sc], [sx + 6 * sc, sy - 4]], VGP.barkD);
    // 树皮纹
    ctx.save(); ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(60,34,22,.5)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(sx - 3.4 * sc, sy - 8 * sc); ctx.quadraticCurveTo(sx - 4.6 * sc, sy - 20 * sc, sx - 3 * sc, sy - 34 * sc); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sx + 1 * sc, sy - 14 * sc); ctx.quadraticCurveTo(sx + 2 * sc, sy - 24 * sc, sx + 1.2 * sc, sy - 38 * sc); ctx.stroke();
    ctx.restore();
    ell(sx - 1.6 * sc, sy - 22 * sc, 1.8 * sc, 2.6 * sc, '#3d2618');
    // 树冠：深 → 中 → 亮 四层叶团（leafBlob 自带受光 / 冷影）
    const s2 = sway;
    for (const [dx, dy, r] of [[-22, -44, 19], [21, -47, 20], [0, -38, 18], [-8, -64, 17], [13, -62, 16]]) leafBlob(sx + dx * sc + s2 * 0.4, sy + dy * sc, r * sc, '#236449', 2.6);
    for (const [dx, dy, r] of [[-19, -53, 16], [-4, -62, 17], [11, -58, 16], [22, -51, 14], [1, -46, 15]]) leafBlob(sx + dx * sc + s2 * 0.7, sy + dy * sc, r * sc, '#378f52', 2.4);
    for (const [dx, dy, r] of [[-13, -68, 12], [5, -72, 12], [16, -62, 10], [-21, -59, 9], [0, -55, 10]]) leafBlob(sx + dx * sc + s2, sy + dy * sc, r * sc, '#5db456', 2.2);
    // 顶梢暖光（叶丛受光的小笔触）
    ctx.save(); ctx.lineCap = 'round'; ctx.globalAlpha = 0.8;
    for (const [dx, dy, r] of [[-16, -73, 6], [-2, -78, 7], [10, -70, 6], [-24, -63, 4.5], [4, -64, 5]]) {
      ctx.strokeStyle = 'rgba(196,238,120,.85)'; ctx.lineWidth = 3.2 * sc;
      ctx.beginPath(); ctx.moveTo(sx + (dx - r * 0.5) * sc + s2, sy + (dy + 1) * sc); ctx.quadraticCurveTo(sx + dx * sc + s2, sy + (dy - r * 0.55) * sc, sx + (dx + r * 0.6) * sc + s2, sy + (dy + 1.5) * sc); ctx.stroke();
    }
    ctx.restore();
    // 果实
    if (sd > 0.68) {
      for (const [dx, dy] of [[-15, -47], [9, -53], [18, -44]]) {
        const fx = sx + dx * sc + s2 * 0.8, fy = sy + dy * sc;
        circ(fx + 0.8, fy + 1, 3 * sc, 'rgba(24,48,34,.4)');
        circ(fx, fy, 2.9 * sc, '#e0543c');
        circ(fx - 0.9 * sc, fy - 1 * sc, 1.1 * sc, 'rgba(255,226,190,.9)');
      }
    }
  } else {
    // 被砍过的树桩：年轮 + 新芽
    blobShadow(sx + 3, sy + 2, 16, 6);
    poly([[sx - 10, sy], [sx - 8, sy - 13], [sx + 8, sy - 13], [sx + 10, sy]], '#7a5434');
    poly([[sx - 9, sy - 1], [sx - 7.4, sy - 13], [sx - 4, sy - 13], [sx - 6, sy - 1]], '#b07c4a');
    poly([[sx + 2.2, sy], [sx + 2.6, sy - 13], [sx + 7.6, sy - 13], [sx + 8.6, sy]], '#5a3b28');
    ell(sx, sy - 13, 8.4, 3.8, '#e8c088');
    ell(sx - 1, sy - 13.4, 5.6, 2.4, '#f6dba8');
    ell(sx, sy - 13, 2.4, 1, '#c08e58');
    leafBlob(sx - 6, sy - 16, 4.6, '#5db456', 1.6); leafBlob(sx + 5, sy - 17, 4.2, '#78c250', 1.6);
  }
};

OBJ_PAINTERS['bush'] = function (o, sx, sy, time, seed) {
  blobShadow(sx + 3, sy + 3, 25, 9);
  const sw = wsway(Math.sin(time * 1.2 + seed) * 0.8);
  if (o.avail) {
    leafBlob(sx - 12, sy - 12, 13, '#2b7a4c', 2.2); leafBlob(sx + 12 + sw * 0.5, sy - 11, 13, '#318550', 2.2);
    leafBlob(sx - 2 + sw * 0.6, sy - 20, 14, '#3f9754', 2.2); leafBlob(sx - 8, sy - 26, 8.6, '#5db456', 2); leafBlob(sx + 9 + sw, sy - 22, 8, '#63ba58', 2);
    // 叶面亮笔触
    ctx.save(); ctx.lineCap = 'round'; ctx.globalAlpha = 0.75;
    for (const [dx, dy] of [[-16, -20], [-2, -28], [10, -26], [16, -17], [-8, -12]]) {
      ctx.strokeStyle = 'rgba(198,238,126,.8)'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(sx + dx - 4, sy + dy + 1); ctx.quadraticCurveTo(sx + dx, sy + dy - 3, sx + dx + 4, sy + dy); ctx.stroke();
    }
    ctx.restore();
    // 浆果（红润带高光）
    for (const [dx, dy] of [[-12, -16], [-4, -10], [9, -15], [2, -25], [14, -8], [-7, -22], [6, -8], [-1, -18]]) {
      const fx = sx + dx, fy = sy + dy;
      circ(fx + 0.7, fy + 1, 2.9, 'rgba(24,48,34,.4)');
      circ(fx, fy, 2.7, '#e04a3c');
      circ(fx - 0.8, fy - 0.9, 1, 'rgba(255,224,200,.9)');
    }
  } else {
    leafBlob(sx - 7, sy - 8, 8, '#2e7448', 2); leafBlob(sx + 7, sy - 8, 8, '#368250', 2);
  }
};

OBJ_PAINTERS['fern'] = function (o, sx, sy, time, seed) {
  if (!o.avail) {
    for (let i = -1; i <= 1; i++) line(sx + i * 4, sy, sx + i * 6, sy - 6, '#5d8c38', 2.4);
    return;
  }
  const sd2 = hash2(o.x, o.y, 29);
  blobShadow(sx + 2, sy + 1.6, 18, 6.4, 0.8);
  const cols = [['#1c6046', '#2f844c', '#57b152'], ['#236e48', '#3c9650', '#8ccf58'], ['#2b7c4a', '#55ae52', '#c0e870']];
  for (let i = 0; i < 7; i++) {
    const a = -2.82 + i * (2.26 / 6) + wsway(Math.sin(time * 1.3 + i + seed) * 0.045);
    const len = 26 + (i % 2) * 7;
    const layer = i === 3 || i === 2 || i === 4 ? 2 : (i === 1 || i === 5 ? 1 : 0);
    const p = cols[layer];
    const ex = sx + Math.cos(a) * len, ey = sy - 4 + Math.sin(a) * len * 0.62 + 12;
    const mx = sx + Math.cos(a) * len * 0.5, my = sy - 4 + Math.sin(a) * len * 0.5 - 14;
    ctx.strokeStyle = p[0]; ctx.lineWidth = 3.6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(sx, sy - 3); ctx.quadraticCurveTo(mx, my, ex, ey); ctx.stroke();
    // 羽片
    ctx.strokeStyle = p[1]; ctx.lineWidth = 2.1;
    for (let k = 1; k <= 5; k++) {
      const u = 0.24 + k * 0.15, m = 1 - u;
      const px = m * m * sx + 2 * m * u * mx + u * u * ex, py = m * m * (sy - 3) + 2 * m * u * my + u * u * ey;
      const ll = (10 - k * 1.1) * (layer === 2 ? 1.08 : 1);
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + Math.cos(a + 1.2) * ll, py + Math.sin(a + 1.2) * ll + ll * 0.35); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + Math.cos(a - 1.2) * ll, py + Math.sin(a - 1.2) * ll + ll * 0.35); ctx.stroke();
    }
    if (layer === 2) {
      ctx.strokeStyle = 'rgba(224,246,160,.7)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(sx, sy - 3); ctx.quadraticCurveTo(mx, my, ex, ey); ctx.stroke();
    }
  }
  // 叶心亮尖
  ctx.save(); ctx.globalAlpha = 0.85; ctx.strokeStyle = '#d6f28e'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(sx - 1, sy - 8); ctx.quadraticCurveTo(sx + 1, sy - 16, sx + 3, sy - 22); ctx.stroke();
  ctx.restore();
};

OBJ_PAINTERS['flower'] = function (o, sx, sy, time, seed) {
  const pal = [['#fff6e0', '#fffdf4', '#ffd77a'], ['#ffe066', '#fff3a8', '#ff9d3a'], ['#ff9fb8', '#ffd2de', '#ffe066'], ['#ff9d54', '#ffc48c', '#ffe9a0'], ['#c9a4ff', '#e6d6ff', '#fff0a0']][Math.floor(hash2(o.x, o.y, 3) * 5)];
  const sway = wsway(Math.sin(time * 2 + seed) * 2.2);
  // 茎 + 两片叶
  ctx.strokeStyle = '#3f8a46'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(sx + sway * 0.4, sy - 7, sx + sway, sy - 13); ctx.stroke();
  leafDab(sx, sy - 5, 9, -0.42, '#3f9750', '#a8dc7a', 0.8);
  leafDab(sx, sy - 7, 8.4, -2.6, '#358a4c', '#9cd672', 0.8);
  // 花冠：外层暗瓣 → 内层亮瓣 → 花心
  const cx = sx + sway, cy = sy - 15;
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + seed + 0.3; circ(cx + Math.cos(a) * 4.8 + 0.9, cy + Math.sin(a) * 3.6 + 1, 3.8, 'rgba(26,54,34,.3)'); }
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + seed; circlePetal(cx + Math.cos(a) * 4.6, cy + Math.sin(a) * 3.4, 3.7, 2.9, pal[0], a); }
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + seed; circlePetal(cx + Math.cos(a) * 3, cy + Math.sin(a) * 2.2 - 0.6, 2.6, 2, pal[1], a); }
  circ(cx, cy, 2.5, pal[2]); circ(cx - 0.6, cy - 0.8, 1, 'rgba(255,255,255,.75)');
};
function circlePetal(x, y, rx, ry, col, rot) {
  ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, 6.2832); ctx.fill();
}

OBJ_PAINTERS['bamboo'] = function (o, sx, sy, time, seed) {
  if (!o.avail) {
    for (let i = 0; i < 3; i++) {
      const bx = sx - 14 + i * 14, by = sy - (i === 1 ? 4 : 0), hh2 = 11 + i * 2;
      ell(bx + 1.6, by + 0.6, 5, 2.2, 'rgba(16,54,42,.5)');
      ell(bx, by - hh2, 4.4, hh2, '#7fb24a');
      ell(bx - 1.4, by - hh2, 1.6, hh2 * 0.9, '#b6d97a');
      ell(bx, by - hh2, 4.4, 1.8, '#e2f0b4');
    }
    return;
  }
  blobShadow(sx + 4, sy + 3, 28, 10);
  const stalks = [[-15, 100, 0.86], [-7, 122, 0.94], [2, 136, 1], [10, 116, 0.92], [18, 94, 0.85]];
  for (let i = 0; i < stalks.length; i++) {
    const dx = stalks[i][0], hh2 = stalks[i][1], w = stalks[i][2];
    const sway = wsway(Math.sin(time * 1.2 + i * 0.9 + seed) * 3.2);
    const bx = sx + dx, ty = sy - hh2, tx = bx + sway * 2.2;
    ctx.lineCap = 'round';
    const seg = (lw, col, off) => {
      ctx.beginPath(); ctx.moveTo(bx + off, sy); ctx.quadraticCurveTo(bx + sway + off, sy - hh2 * 0.5, tx + off, ty);
      ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.stroke();
    };
    // 影 → 暗边 → 主色 → 受光面 → 高光细线
    seg(8.6 * w, 'rgba(20,62,44,.75)', 1.6 * w);
    seg(7.4 * w, '#2e6e3c', 0);
    seg(6.0 * w, i % 2 ? '#6fae44' : '#5e9e3e', -0.4 * w);
    seg(2.8 * w, i % 2 ? '#a6d55e' : '#94c654', -1.8 * w);
    seg(1.2 * w, 'rgba(230,248,170,.8)', -2.4 * w);
    // 竹节
    for (let k = 1; k <= 6; k++) {
      const kk = k / 7, nx = bx + sway * 2 * kk, ny = sy - hh2 * kk;
      line(nx - 3.3 * w, ny, nx + 3.3 * w, ny, 'rgba(26,64,34,.62)', 1.6);
      line(nx - 2.8 * w, ny + 1.5, nx + 2.8 * w, ny + 1.5, 'rgba(226,246,170,.55)', 1);
    }
    // 顶叶：几片朝外舒展的细长叶
    for (let k = 0; k < 5; k++) {
      const a = -2.7 + k * 0.55 + wsway(Math.sin(time * 1.3 + i + k) * 0.07);
      const L = 17 + (k % 2) * 5;
      leafDab(tx + Math.cos(a) * 2, ty + 3, L * w, a * 0.82 + 0.3, k % 2 ? '#3f8f4a' : '#57a84e', k % 2 ? '#b6e468' : '#d6f28e', 0.6);
    }
  }
  // 根部受光的小草
  ell(sx - 4, sy + 3, 12, 3.4, 'rgba(170,210,110,.4)');
};

OBJ_PAINTERS['grass'] = function (o, sx, sy, time, seed) {
  const sd = hash2(o.x, o.y, 13);
  ctx.save(); ctx.lineCap = 'round';
  if (o.avail) {
    const sway = wsway(Math.sin(time * 1.6 + seed) * 1.2);
    // 暗底叶（后层）
    for (let i = -3; i <= 3; i++) {
      const bx = sx + i * 3.1, h = 13 + (i % 2 ? 3 : 0) + (hash2(i + 9, o.x, o.y) * 3);
      const lean = i * 2.2 + (i % 2 ? 2.6 : -2.6) + sway;
      ctx.strokeStyle = i % 2 ? '#2f7d4c' : '#3b8c4c'; ctx.lineWidth = 3.0;
      ctx.beginPath(); ctx.moveTo(bx, sy + 0.5); ctx.quadraticCurveTo(bx + lean * 0.4, sy - h * 0.6, bx + lean, sy - h); ctx.stroke();
    }
    // 中层
    for (let i = -2; i <= 2; i++) {
      const bx = sx + i * 3.4 + 0.8, h = 14 + Math.abs(i) * 1 + (hash2(i + 21, o.x, o.y) * 3);
      const lean = i * 2.6 + (i % 2 ? 2.2 : -2) + sway * 1.1;
      ctx.strokeStyle = i % 2 ? '#63b04c' : '#52a248'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(bx, sy + 0.5); ctx.quadraticCurveTo(bx + lean * 0.4, sy - h * 0.62, bx + lean, sy - h); ctx.stroke();
    }
    // 受光的亮尖
    for (let i = -1; i <= 1; i++) {
      const bx = sx + i * 3.6 - 0.6, h = 15 + (i === 0 ? 3 : 0);
      const lean = i * 2.4 - 1.6 + sway * 1.15;
      ctx.strokeStyle = 'rgba(196,236,120,.9)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(bx, sy - 2); ctx.quadraticCurveTo(bx + lean * 0.4, sy - h * 0.62, bx + lean, sy - h); ctx.stroke();
    }
  } else {
    for (let i = -2; i <= 2; i++) {
      ctx.strokeStyle = i % 2 ? '#c8b068' : '#b09a58'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(sx + i * 3, sy); ctx.quadraticCurveTo(sx + i * 3.4, sy - 4, sx + i * 4 + (i % 2 ? 2 : -2), sy - 7 - Math.abs(i)); ctx.stroke();
    }
  }
  ctx.restore();
};

OBJ_PAINTERS['rock'] = function (o, sx, sy, time, seed) {
  const s = o.avail ? 1 : 0.55;
  blobShadow(sx + 3 * s, sy + 2, 25 * s, 9 * s);
  // 底座（暗面）
  poly([[sx - 23 * s, sy], [sx - 21 * s, sy - 18 * s], [sx - 8 * s, sy - 31 * s], [sx + 10 * s, sy - 28 * s], [sx + 23 * s, sy - 10 * s], [sx + 20 * s, sy]], '#b06a48');
  // 背光面（右下）：冷棕紫
  poly([[sx + 1 * s, sy - 13 * s], [sx + 10 * s, sy - 28 * s], [sx + 23 * s, sy - 10 * s], [sx + 20 * s, sy], [sx + 3 * s, sy]], '#8a5244');
  poly([[sx + 10 * s, sy - 28 * s], [sx + 23 * s, sy - 10 * s], [sx + 19 * s, sy], [sx + 13 * s, sy - 9 * s]], '#6e4040');
  // 受光顶面：暖砂岩
  poly([[sx - 21 * s, sy - 17 * s], [sx - 8 * s, sy - 30 * s], [sx + 9 * s, sy - 27 * s], [sx + 1 * s, sy - 13 * s], [sx - 12 * s, sy - 12 * s]], '#eda878');
  poly([[sx - 19 * s, sy - 19 * s], [sx - 8 * s, sy - 28.6 * s], [sx + 3 * s, sy - 26 * s], [sx - 5 * s, sy - 18 * s]], '#ffc896');
  // 受光棱线
  ctx.strokeStyle = 'rgba(255,232,190,.9)'; ctx.lineWidth = 2 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(sx - 19 * s, sy - 19.6 * s); ctx.lineTo(sx - 8 * s, sy - 29.4 * s); ctx.lineTo(sx + 4 * s, sy - 27 * s); ctx.stroke();
  // 岩缝
  ctx.strokeStyle = 'rgba(110,62,44,.6)'; ctx.lineWidth = 1.6 * s;
  ctx.beginPath(); ctx.moveTo(sx + 2 * s, sy - 12 * s); ctx.lineTo(sx + 12 * s, sy - 6 * s); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(sx - 9 * s, sy - 6 * s); ctx.lineTo(sx - 2 * s, sy - 11 * s); ctx.stroke();
  // 苔藓 / 草皮
  for (const [dx, dy, rx2] of [[-14, -4.6, 5.6], [14, -3.4, 4.4], [-17, -21, 4.4]]) {
    ell(sx + dx * s, sy + dy * s, rx2 * s, rx2 * 0.48 * s, 'rgba(104,174,86,.85)');
    ell(sx + (dx - 1.2) * s, sy + (dy - 0.8) * s, rx2 * 0.55 * s, rx2 * 0.26 * s, 'rgba(186,232,120,.85)');
  }
};

OBJ_PAINTERS['flint'] = function (o, sx, sy, time, seed) {
  blobShadow(sx + 1, sy + 1, 11, 4, 0.8);
  poly([[sx - 6, sy + 1], [sx - 1, sy - 11], [sx + 5, sy - 3], [sx + 3, sy + 1]], '#5a5a70');
  poly([[sx - 3.6, sy - 1.6], [sx - 0.8, sy - 8.6], [sx + 2.2, sy - 3.6]], '#a6a0bc');
  poly([[sx - 2.4, sy - 2.6], [sx - 0.6, sy - 7.4], [sx + 0.6, sy - 4.2]], '#d8d4ea');
  poly([[sx + 2, sy + 1], [sx + 7, sy - 7], [sx + 11, sy + 1]], '#72708a');
  poly([[sx + 4.6, sy - 1], [sx + 6.8, sy - 5.4], [sx + 8.4, sy - 1]], '#b0acc4');
};

OBJ_PAINTERS['vine'] = function (o, sx, sy, time, seed) {
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(sx - 8, sy);
    ctx.bezierCurveTo(sx - 12 + i * 6, sy - 14, sx + 10 - i * 5, sy - 16, sx + (i - 1.5) * 5, sy - 27 - i * 2);
    ctx.strokeStyle = 'rgba(24,62,44,.55)'; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sx - 8, sy);
    ctx.bezierCurveTo(sx - 12 + i * 6, sy - 14, sx + 10 - i * 5, sy - 16, sx + (i - 1.5) * 5, sy - 27 - i * 2);
    ctx.strokeStyle = i % 2 ? '#3d8a48' : '#5fb055'; ctx.lineWidth = 2.1; ctx.stroke();
  }
  leafDab(sx - 7, sy - 12, 8.6, -0.5, '#3f9750', '#b6e468', 0.8);
  leafDab(sx + 4, sy - 18, 8.6, 2.5, '#4aa652', '#d6f28e', 0.8);
  leafDab(sx - 2, sy - 6, 7.6, 0.2, '#54ac54', '#c4ea78', 0.8);
};

OBJ_PAINTERS['mush'] = function (o, sx, sy, time, seed) {
  if (!o.avail) return;
  blobShadow(sx + 1.4, sy + 1, 11, 4, 0.8);
  // 菌柄
  ctx.beginPath(); ctx.moveTo(sx - 3.4, sy); ctx.quadraticCurveTo(sx - 4.6, sy - 5, sx - 2, sy - 9); ctx.lineTo(sx + 2, sy - 9); ctx.quadraticCurveTo(sx + 4.6, sy - 5, sx + 3.4, sy); ctx.closePath();
  ctx.fillStyle = '#f2e4c2'; ctx.fill();
  ctx.fillStyle = 'rgba(140,104,70,.35)'; ctx.beginPath(); ctx.ellipse(sx + 1.8, sy - 4.4, 1.6, 4.4, 0.1, 0, 6.2832); ctx.fill();
  // 菌盖：暖红渐变 + 受光
  const capC = seed % 2 ? ['#d2523a', '#f07a4e'] : ['#b8843e', '#e0aa5a'];
  ctx.beginPath(); ctx.arc(sx, sy - 9, 10.4, Math.PI, 0); ctx.closePath();
  const cg = ctx.createLinearGradient(sx - 8, sy - 19, sx + 8, sy - 9);
  cg.addColorStop(0, capC[1]); cg.addColorStop(1, capC[0]);
  ctx.fillStyle = cg; ctx.fill();
  ctx.strokeStyle = 'rgba(255,235,200,.7)'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(sx, sy - 9.6, 6.6, Math.PI * 1.12, Math.PI * 1.58); ctx.stroke();
  for (const [dx, dy, r] of [[-3.6, -13.4, 1.9], [4, -12.8, 1.5], [0.6, -16, 1.3]]) { circ(sx + dx, sy + dy, r, '#fff4dc'); }
};