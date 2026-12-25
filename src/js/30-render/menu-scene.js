/* 主界面动态背景：阳光明媚的热带海岛（蓝天积云 · 松石绿海面 · 白浪沙滩 · 小岛棕榈） */
function menuCloud(mx, my, s, seed, time, alpha) {
  const dr = Math.sin(time * 0.12 + seed * 9) * 7;
  const cx = mx + dr, cy = my;
  ctx.save(); ctx.globalAlpha = alpha === undefined ? 1 : alpha;
  // 云底淡蓝灰影（下半）
  ctx.fillStyle = '#bcdcf0';
  const lobes = [[-1.05, 0.12, 0.44], [-0.5, 0.2, 0.56], [0.1, 0.22, 0.62], [0.7, 0.16, 0.52], [1.18, 0.14, 0.38], [0, 0.3, 0.78]];
  for (const [dx, dy, r] of lobes) { ctx.beginPath(); ctx.arc(cx + dx * s, cy + dy * s + 0.1 * s, r * s, 0, 6.2832); ctx.fill(); }
  ctx.fillRect(cx - 1.5 * s, cy + 0.15 * s, 3 * s, 0.42 * s);
  // 云体：奶白
  ctx.fillStyle = '#f6fbff';
  for (const [dx, dy, r] of [[-1.02, 0.05, 0.42], [-0.48, 0.08, 0.56], [0.12, 0.08, 0.62], [0.7, 0.06, 0.5], [1.16, 0.08, 0.36], [-0.1, -0.16, 0.5], [0.42, -0.12, 0.42]]) {
    ctx.beginPath(); ctx.arc(cx + dx * s, cy + dy * s, r * s, 0, 6.2832); ctx.fill();
  }
  // 顶部受光：纯白（左上太阳方向）
  ctx.fillStyle = 'rgba(255,255,255,.92)';
  for (const [dx, dy, r] of [[-0.5, -0.1, 0.36], [0.05, -0.24, 0.4], [0.44, -0.16, 0.3], [0.72, -0.02, 0.27], [-0.9, -0.02, 0.24]]) {
    ctx.beginPath(); ctx.arc(cx + dx * s, cy + dy * s, r * s, 0, 6.2832); ctx.fill();
  }
  ctx.restore();
}

function renderMenuScene(time) {
  const hz = Math.round(H * 0.56);
  /* ---- 1) 天空：明快湛蓝渐变 ---- */
  let g = ctx.createLinearGradient(0, 0, 0, hz);
  g.addColorStop(0, '#1b78d2'); g.addColorStop(0.42, '#4fb0ee'); g.addColorStop(0.8, '#a3e2f8'); g.addColorStop(1, '#e6fbff');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, hz + 1);
  /* ---- 2) 太阳与光晕（右上）---- */
  const sunX = W * 0.82, sunY = hz * 0.34;
  const sg = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, H * 0.5);
  sg.addColorStop(0, 'rgba(255,252,224,.92)'); sg.addColorStop(0.1, 'rgba(255,246,198,.62)'); sg.addColorStop(0.36, 'rgba(255,238,180,.2)'); sg.addColorStop(1, 'rgba(255,238,180,0)');
  ctx.fillStyle = sg; ctx.fillRect(0, 0, W, hz + 20);
  ctx.fillStyle = 'rgba(255,254,240,.95)'; ctx.beginPath(); ctx.arc(sunX, sunY, Math.min(W, H) * 0.034, 0, 6.2832); ctx.fill();
  /* ---- 3) 积云：由远到近三层 ---- */
  menuCloud(W * 0.2, hz * 0.26, H * 0.052, 0.13, time, 0.92);
  menuCloud(W * 0.62, hz * 0.16, H * 0.04, 0.41, time, 0.85);
  menuCloud(W * 0.9, hz * 0.36, H * 0.062, 0.77, time, 0.95);
  menuCloud(W * 0.42, hz * 0.44, H * 0.035, 0.52, time, 0.7);
  menuCloud(W * 0.06, hz * 0.5, H * 0.03, 0.29, time, 0.62);
  /* ---- 4) 大海：远浅青 → 松石绿 → 深湖蓝 ---- */
  g = ctx.createLinearGradient(0, hz, 0, H);
  g.addColorStop(0, '#a8eeee'); g.addColorStop(0.08, '#6fdfe0'); g.addColorStop(0.24, '#3bcbd2'); g.addColorStop(0.5, '#1aa7c6'); g.addColorStop(0.8, '#0f86b4'); g.addColorStop(1, '#0c72a4');
  ctx.fillStyle = g; ctx.fillRect(0, hz, W, H - hz);
  // 海平线亮辉
  g = ctx.createLinearGradient(0, hz - 4, 0, hz + 18);
  g.addColorStop(0, 'rgba(255,255,250,.5)'); g.addColorStop(1, 'rgba(255,255,250,0)');
  ctx.fillStyle = g; ctx.fillRect(0, hz - 2, W, 22);
  // 太阳在海面的光带（暖白闪点，越近越宽）
  for (let i = 0; i < 16; i++) {
    const k = i / 15, y = hz + 6 + Math.pow(k, 1.5) * (H - hz) * 0.52;
    const half = 12 + k * 90 + Math.sin(time * 1.3 + i * 1.7) * (4 + k * 10);
    const xx = sunX - k * 70 + Math.sin(time * 0.8 + i * 2.1) * 9;
    ctx.fillStyle = `rgba(255,252,232,${0.42 - k * 0.24})`;
    ctx.beginPath(); ctx.ellipse(xx, y, half, 1.6 + k * 2.2, 0, 0, 6.2832); ctx.fill();
  }
  // 波光短笔触（随深度变长、变粗）
  for (let i = 0; i < 34; i++) {
    const k = hash2(i, 3, 71);
    const y = hz + 10 + Math.pow(k, 1.4) * (H - hz - 30);
    const depth = (y - hz) / (H - hz);
    const len = 8 + depth * 34 + hash2(i, 5, 73) * 14;
    const spd = 6 + depth * 16;
    const x = ((hash2(i, 7, 75) * (W + 160) + time * spd) % (W + 160)) - 80;
    const a = 0.1 + depth * 0.26 + 0.08 * Math.sin(time * 1.8 + i);
    ctx.strokeStyle = `rgba(255,255,255,${a})`; ctx.lineWidth = 1.2 + depth * 1.6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - len / 2, y); ctx.quadraticCurveTo(x, y - 2.4 - depth * 2, x + len / 2, y); ctx.stroke();
  }
  /* ---- 5) 远处小岛（右侧海平线上）：沙滩 + 绿丘 + 棕榈 + 小茅棚 ---- */
  const ix = W * 0.76, iy = hz + 5;
  // 环岛浅滩光晕
  const hal = ctx.createRadialGradient(ix, iy + 4, 10, ix, iy + 4, 190);
  hal.addColorStop(0, 'rgba(190,250,240,.55)'); hal.addColorStop(1, 'rgba(190,250,240,0)');
  ctx.fillStyle = hal; ctx.beginPath(); ctx.ellipse(ix, iy + 5, 190, 20, 0, 0, 6.2832); ctx.fill();
  // 岛体：沙丘
  g = ctx.createLinearGradient(ix - 130, iy - 40, ix + 120, iy + 10);
  g.addColorStop(0, '#fdf0cc'); g.addColorStop(0.55, '#f2d9a4'); g.addColorStop(1, '#d9b47e');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(ix - 140, iy + 5);
  ctx.quadraticCurveTo(ix - 96, iy - 28, ix - 30, iy - 40);
  ctx.quadraticCurveTo(ix + 40, iy - 52, ix + 96, iy - 22);
  ctx.quadraticCurveTo(ix + 132, iy - 6, ix + 152, iy + 5); ctx.closePath(); ctx.fill();
  // 绿丘（丛生灌木）
  for (const [dx, dy, r, c] of [[-52, -32, 24, '#2b7a4c'], [32, -34, 26, '#2f8450'], [-12, -42, 26, '#3f9754'], [-36, -46, 17, '#56ae54'], [16, -50, 18, '#63ba58'], [48, -40, 14, '#56ae54']]) {
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(ix + dx, iy + dy, r, 0, 6.2832); ctx.fill();
  }
  ctx.fillStyle = 'rgba(190,236,122,.75)';
  for (const [dx, dy] of [[-24, -58], [-4, -64], [20, -60], [40, -50], [-44, -48]]) { ctx.beginPath(); ctx.ellipse(ix + dx, iy + dy, 8, 4, -0.3, 0, 6.2832); ctx.fill(); }
  // 棕榈（弯曲树干 + 羽状叶）
  const mPalm = (px, py, sc) => {
    ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 6 * sc; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(px - 10 * sc, py - 36 * sc, px + 6 * sc, py - 76 * sc); ctx.stroke();
    ctx.strokeStyle = '#c89460'; ctx.lineWidth = 2.4 * sc;
    ctx.beginPath(); ctx.moveTo(px - 1.6 * sc, py); ctx.quadraticCurveTo(px - 11.6 * sc, py - 36 * sc, px + 4.4 * sc, py - 76 * sc); ctx.stroke();
    const tx = px + 6 * sc, ty = py - 76 * sc;
    for (let k = 0; k < 9; k++) {
      const a = -2.95 + k * 0.49 + Math.sin(time * 1.05 + k * 0.8 + px) * 0.045;
      const L = (k % 2 ? 44 : 52) * sc;
      const ex = tx + Math.cos(a) * L, ey = ty + Math.sin(a) * L * 0.6 + 14 * sc;
      const mx = tx + Math.cos(a) * L * 0.5, my = ty + Math.sin(a) * L * 0.48 - 12 * sc;
      ctx.strokeStyle = k % 2 ? '#236b48' : '#2f8450'; ctx.lineWidth = (k % 3 === 0 ? 6 : 7.5) * sc;
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo(mx, my, ex, ey); ctx.stroke();
      ctx.strokeStyle = 'rgba(170,222,110,.7)'; ctx.lineWidth = 2 * sc;
      ctx.beginPath(); ctx.moveTo(tx - 1, ty - 1); ctx.quadraticCurveTo(mx - 1, my - 2, ex, ey - 3); ctx.stroke();
    }
  };
  mPalm(ix - 72, iy - 24, 1.05); mPalm(ix - 44, iy - 30, 0.86); mPalm(ix + 44, iy - 26, 0.92); mPalm(ix + 74, iy - 14, 0.72);
  // 小茅棚
  ctx.fillStyle = '#b8843e'; ctx.beginPath(); ctx.moveTo(ix + 2, iy - 30); ctx.lineTo(ix + 22, iy - 30); ctx.lineTo(ix + 22, iy - 18); ctx.lineTo(ix + 2, iy - 18); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8c070'; ctx.beginPath(); ctx.moveTo(ix - 6, iy - 28); ctx.lineTo(ix + 12, iy - 44); ctx.lineTo(ix + 30, iy - 28); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(90,56,24,.55)'; ctx.fillRect(ix + 6, iy - 24, 6, 6);
  /* ---- 6) 前景：左下角白浪沙滩与贝壳海星 ---- */
  const shX = W * 0.02, shY = H * 0.93;
  // 浅水白沫带（柔边弧线）
  for (let k = 3; k >= 0; k--) {
    const ry = shY - 26 - k * 12 + Math.sin(time * 1.1 + k) * 3;
    ctx.strokeStyle = `rgba(255,255,255,${0.5 - k * 0.12})`; ctx.lineWidth = 9 - k * 1.6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(shX - 20, ry + 26); ctx.quadraticCurveTo(shX + 150, ry - 26 - k * 4, shX + 300 + k * 24, ry + 20 + k * 10); ctx.stroke();
  }
  // 沙滩面
  g = ctx.createLinearGradient(shX, shY - 50, shX + 260, H);
  g.addColorStop(0, '#fdeec6'); g.addColorStop(0.55, '#f7dfa8'); g.addColorStop(1, '#eccb8e');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(shX - 10, shY + 30);
  ctx.quadraticCurveTo(shX + 150, shY - 22, shX + 318, shY + 26);
  ctx.quadraticCurveTo(shX + 240, H + 10, shX - 10, H + 10); ctx.closePath(); ctx.fill();
  // 湿沙亮边
  ctx.strokeStyle = 'rgba(255,250,232,.8)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(shX + 6, shY + 22); ctx.quadraticCurveTo(shX + 150, shY - 26, shX + 306, shY + 22); ctx.stroke();
  // 海星
  const stX = shX + 96, stY = shY + 46;
  ctx.fillStyle = 'rgba(120,84,40,.32)'; ctx.beginPath(); ctx.ellipse(stX + 2, stY + 3, 14, 6, 0, 0, 6.2832); ctx.fill();
  ctx.fillStyle = '#ff8a66';
  ctx.beginPath();
  for (let k = 0; k < 10; k++) { const a = k / 10 * 6.2832 - 1.2, rr = k % 2 ? 6 : 15; const px = stX + Math.cos(a) * rr, py = stY + Math.sin(a) * rr * 0.7; if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,214,170,.85)'; ctx.beginPath(); ctx.ellipse(stX - 2, stY - 2, 5, 2.6, -0.4, 0, 6.2832); ctx.fill();
  // 扇贝
  const clX = shX + 190, clY = shY + 44;
  ctx.fillStyle = 'rgba(120,84,40,.3)'; ctx.beginPath(); ctx.ellipse(clX + 2, clY + 4, 12, 4.4, 0, 0, 6.2832); ctx.fill();
  ctx.fillStyle = '#ffe6d2'; ctx.beginPath(); ctx.moveTo(clX - 12, clY + 2); ctx.quadraticCurveTo(clX, clY - 18, clX + 12, clY + 2); ctx.quadraticCurveTo(clX, clY + 8, clX - 12, clY + 2); ctx.fill();
  ctx.strokeStyle = 'rgba(206,140,110,.6)'; ctx.lineWidth = 1.2;
  for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(clX, clY + 3); ctx.lineTo(clX + k * 5, clY - 9 + Math.abs(k) * 2.6); ctx.stroke(); }
  /* ---- 7) 海鸟 ---- */
  for (let i = 0; i < 5; i++) {
    const bx = ((time * (16 + i * 5) + i * 340) % (W + 200)) - 100;
    const by = H * 0.16 + i * 24 + Math.sin(time * 0.7 + i * 1.4) * 10;
    const w = 6 + i * 1.2, flap = Math.sin(time * 5 + i * 1.6);
    ctx.strokeStyle = 'rgba(250,253,255,.92)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(bx - w, by + flap * w * 0.36); ctx.quadraticCurveTo(bx - w * 0.4, by - w * 0.56, bx, by); ctx.quadraticCurveTo(bx + w * 0.4, by - w * 0.56, bx + w, by + flap * w * 0.36); ctx.stroke();
  }
}