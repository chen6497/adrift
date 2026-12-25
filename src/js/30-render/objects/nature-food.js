/* 可采集食物与药材：野土豆 / 辣椒 / 大蒜（含作物形态）/ 香蕉 / 木瓜 / 清热草 / 蜂巢 */
OBJ_PAINTERS['potato'] = function (o, sx, sy, time, seed) {
  blobShadow(sx, sy + 2, 17, 6.5, 0.8);
  for (const [dx, dy, a] of [[-12, -8, -0.5], [-5, -12, -0.1], [3, -12, 0.1], [10, -9, 0.45], [0, -7, 0]]) {
    ctx.save(); ctx.translate(sx + dx, sy + dy); ctx.rotate(a);
    ell(0, 0, 8.4, 4.2, '#3f7d3a', OUT, 1.9); line(-6, 0, 6, 0, '#2b5c2b', 1.2); line(-5, -1.8, 4, -2, 'rgba(160,210,130,.4)', 1);
    ctx.restore();
  }
  circ(sx - 3, sy - 15.5, 2.8, '#f3ecf7', '#7a6a8a', 1.1); circ(sx + 5, sy - 16.5, 2.4, '#f3ecf7', '#7a6a8a', 1);
  circ(sx - 3.6, sy - 16.2, 0.9, '#e8b13a'); circ(sx + 4.4, sy - 17.2, 0.8, '#e8b13a');
  ell(sx + 9.5, sy - 2, 5.2, 3.6, '#c99a5a', OUT, 1.7); ell(sx + 8, sy - 3, 2, 1, 'rgba(255,230,190,.5)');
  ell(sx + 7.4, sy + 1, 3.8, 2.5, '#b98a4c', OUT, 1.5);
};

OBJ_PAINTERS['crop_potato'] = function (o, sx, sy, time, seed) {
  const ready = G && G.gm >= (o.growAt || 0);
  ell(sx, sy + 1, 17, 7.5, '#6f5133', '#402d1a', 1.8);
  ell(sx, sy - 0.6, 15, 6.2, '#83613e');
  ell(sx - 4, sy - 1.6, 5, 1.8, '#96724b');
  if (!ready) {
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(sx + i * 5, sy - 1); ctx.quadraticCurveTo(sx + i * 5 + 2, sy - 9, sx + i * 5 - 2, sy - 14);
      ctx.strokeStyle = OUT; ctx.lineWidth = 5.4; ctx.lineCap = 'round'; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(sx + i * 5, sy - 1); ctx.quadraticCurveTo(sx + i * 5 + 2, sy - 9, sx + i * 5 - 2, sy - 14);
      ctx.strokeStyle = '#5fa34e'; ctx.lineWidth = 3; ctx.stroke();
      ell(sx + i * 5 - 4, sy - 15, 4.4, 2.4, '#4d9443', OUT, 1.5);
      line(sx + i * 5 - 6.5, sy - 15.4, sx + i * 5 - 1.5, sy - 15.4, 'rgba(170,215,140,.5)', 1);
    }
  } else {
    for (const [dx, dy, a] of [[-14, -10, -0.5], [-5, -15, -0.15], [4, -15, 0.15], [13, -10, 0.5], [0, -8, 0]]) {
      ctx.save(); ctx.translate(sx + dx, sy + dy); ctx.rotate(a);
      ell(0, 0, 9.4, 4.6, '#3f7d3a', OUT, 1.9); line(-7, 0, 7, 0, '#2b5c2b', 1.2); line(-6, -1.8, 5, -2, 'rgba(170,215,140,.45)', 1);
      ctx.restore();
    }
    circ(sx - 4, sy - 19, 3, '#f7f0fa', '#8a7a9a', 1.1); circ(sx - 4.8, sy - 19.8, 0.9, '#e8b13a');
    circ(sx + 7, sy - 19, 2.8, '#f7f0fa', '#8a7a9a', 1); circ(sx + 6.3, sy - 19.8, 0.8, '#e8b13a');
    ell(sx + 12, sy - 1, 5, 3.5, '#d2a462', OUT, 1.7); ell(sx + 10.6, sy - 2, 1.8, 0.9, 'rgba(255,235,195,.55)');
    ell(sx - 12, sy + 1, 4.4, 3, '#c99a5a', OUT, 1.6);
  }
};

OBJ_PAINTERS['chili'] = OBJ_PAINTERS['crop_chili'] = function (o, sx, sy, time, seed) {
  const isCrop = o.t === 'crop_chili';
  const ready = !isCrop || (G && G.gm >= (o.growAt || 0));
  const sw = isCrop ? 0.8 : 1;
  if (isCrop) { ell(sx, sy + 1, 15, 6.5, '#6f5133', '#402d1a', 1.7); ell(sx, sy - 0.4, 13, 5.2, '#83613e'); }
  if (isCrop && !ready) {
    line(sx, sy - 1, sx + 1, sy - 17 * sw, '#3f7a34', 4.4);
    line(sx, sy - 1, sx + 1, sy - 17 * sw, '#5fa34e', 2.4);
    ell(sx - 6, sy - 13, 5.4, 2.8, '#4d9443', OUT, 1.5); ell(sx + 7, sy - 18, 5.4, 2.8, '#4d9443', OUT, 1.5);
    ell(sx + 1, sy - 24, 4.8, 2.4, '#5fa34e', OUT, 1.5);
    line(sx - 10, sy - 13, sx - 2, sy - 13, 'rgba(175,220,145,.5)', 1);
    return;
  }
  if (!o.avail && !isCrop) {
    for (let i = -1; i <= 1; i++) line(sx + i * 6, sy, sx + i * 9, sy - 12, '#4a7a3a', 2.8);
    return;
  }
  blobShadow(sx, sy + 3, 20 * sw, 7.5 * sw);
  leafBlob(sx - 10 * sw, sy - 11 * sw, 10.5 * sw, '#2f6a33', 2.3);
  leafBlob(sx + 10 * sw, sy - 10 * sw, 10.5 * sw, '#367338', 2.3);
  leafBlob(sx, sy - 18 * sw, 11.5 * sw, '#40803f', 2.3);
  leafBlob(sx - 4 * sw, sy - 23 * sw, 6 * sw, '#4f9249', 2.1);
  leafBlob(sx + 8 * sw, sy - 21 * sw, 5.4 * sw, '#4a8b44', 2);
  for (const [dx, dy, a] of [[-12, -12, -0.5], [-2, -17, 0.1], [9, -13, 0.5], [4, -7, 0.9], [-8, -6, -0.9], [13, -8, 1.2]]) {
    const px = sx + dx * sw, py = sy + dy * sw;
    ctx.save(); ctx.translate(px, py); ctx.rotate(a);
    ctx.beginPath(); ctx.moveTo(0, -4.4); ctx.quadraticCurveTo(5, 0, 0.8, 8); ctx.quadraticCurveTo(-4.4, 1, 0, -4.4); ctx.closePath();
    ctx.fillStyle = '#e0402c'; ctx.fill(); ctx.strokeStyle = '#7d1a12'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-1.4, -2.6); ctx.quadraticCurveTo(-2.4, 1, -0.6, 4); ctx.strokeStyle = 'rgba(255,200,170,.55)'; ctx.lineWidth = 1.1; ctx.stroke();
    line(0.4, -5.4, 2, -8, '#3f7a34', 1.8);
    ctx.restore();
  }
};

OBJ_PAINTERS['garlic'] = OBJ_PAINTERS['crop_garlic'] = function (o, sx, sy, time, seed) {
  const isCrop = o.t === 'crop_garlic';
  const ready = !isCrop || (G && G.gm >= (o.growAt || 0));
  if (isCrop) { ell(sx, sy + 1, 14, 6, '#6f5133', '#402d1a', 1.7); ell(sx, sy - 0.3, 12, 4.8, '#83613e'); }
  if (isCrop && !ready) {
    line(sx - 3, sy - 1, sx - 5, sy - 11, '#3f7a34', 3.6); line(sx - 3, sy - 1, sx - 5, sy - 11, '#6aa84f', 2);
    line(sx + 3, sy - 1, sx + 5, sy - 12, '#3f7a34', 3.6); line(sx + 3, sy - 1, sx + 5, sy - 12, '#6aa84f', 2);
    return;
  }
  if (!o.avail && !isCrop) { for (let i = -1; i <= 1; i++) line(sx + i * 4, sy, sx + i * 5, sy - 5, '#7fa85a', 2.2); return; }
  blobShadow(sx, sy + 2, 16, 6, 0.8);
  const sway = wsway(Math.sin(time * 1.8 + seed) * 1.6);
  for (let i = -2; i <= 2; i++) {
    const k = i * 2.6;
    ctx.beginPath(); ctx.moveTo(sx + i * 3, sy);
    ctx.quadraticCurveTo(sx + i * 5, sy - 13, sx + i * 7.5 + sway, sy - 24 + Math.abs(i) * 2.4);
    ctx.strokeStyle = OUT; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sx + i * 3, sy);
    ctx.quadraticCurveTo(sx + i * 5, sy - 13, sx + i * 7.5 + sway, sy - 24 + Math.abs(i) * 2.4);
    ctx.strokeStyle = i % 2 ? '#63a04e' : '#4f8c42'; ctx.lineWidth = 2.8; ctx.stroke();
  }
  // 蒜头
  ell(sx + 9, sy - 2, 5.6, 4.6, '#f4eee1', OUT, 1.8);
  line(sx + 9, sy - 6, sx + 10, sy - 10, '#9a9a78', 1.6);
  line(sx + 6.4, sy - 1, sx + 6.4, sy - 4.6, 'rgba(150,140,110,.55)', 1.2);
  line(sx + 11.6, sy - 1, sx + 11.6, sy - 4.6, 'rgba(150,140,110,.55)', 1.2);
  // 蒜花
  circ(sx + sway, sy - 27, 4.6, '#f8f5ea', '#8a8570', 1.5);
  circ(sx + sway - 3.6, sy - 23.6, 2.8, '#f8f5ea', '#8a8570', 1.3);
  circ(sx + sway + 3.6, sy - 23.6, 2.8, '#f8f5ea', '#8a8570', 1.3);
  circ(sx + sway - 0.8, sy - 27.6, 1.4, '#d9d2b4');
};

OBJ_PAINTERS['banana'] = function (o, sx, sy, time, seed) {
  blobShadow(sx, sy + 2, 23, 8.5);
  const sw2 = wsway(Math.sin(time * 1.1 + seed) * 1.6);
  // 假茎
  poly([[sx - 4.6, sy], [sx - 2.8, sy - 26], [sx + 2.8, sy - 26], [sx + 4.6, sy]], '#8da65a', OUT, 2.2);
  poly([[sx + 1.2, sy], [sx + 0.8, sy - 26], [sx + 2.8, sy - 26], [sx + 4.4, sy]], '#6f8a45');
  for (let k = 1; k <= 3; k++) line(sx - 3.4, sy - k * 7, sx + 3.4, sy - k * 7, 'rgba(60,80,30,.5)', 1.2);
  // 大叶
  const la = [-2.85, -2.4, -1.95, -1.57, -1.18, -0.72, -0.28];
  for (let i = 0; i < la.length; i++) {
    const a = la[i] + wsway(Math.sin(time * 1.2 + i + seed) * 0.05);
    const len = 30 + (i % 2) * 6;
    const tx = sx + sw2 * 0.4, ty = sy - 26;
    const ex = tx + Math.cos(a) * len, ey = ty + Math.sin(a) * len * 0.78 + 10;
    const mx = tx + Math.cos(a) * len * 0.55, my = ty + Math.sin(a) * len * 0.55 - 9;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo(mx, my, ex, ey); ctx.strokeStyle = OUT; ctx.lineWidth = 10.5; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo(mx, my, ex, ey); ctx.strokeStyle = i % 2 ? '#4f9d45' : '#69b356'; ctx.lineWidth = 6.6; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo(mx, my, ex, ey); ctx.strokeStyle = 'rgba(190,232,140,.5)'; ctx.lineWidth = 1.4; ctx.stroke();
    // 叶脉
    ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo(mx, my - 1.5, ex, ey); ctx.strokeStyle = 'rgba(40,90,40,.5)'; ctx.lineWidth = 1.2; ctx.stroke();
  }
  if (o.avail) {
    // 一串香蕉挂在叶腋
    const bx = sx + 7, by = sy - 17 + sw2 * 0.3;
    line(bx - 4, by - 5, bx - 1, by + 4, '#5c7a38', 2.6);
    for (let r = 0; r < 2; r++) for (let c2 = 0; c2 < 3; c2++) {
      const x0 = bx - 7 + c2 * 5.2 + r * 2.4, y0 = by + 2 + r * 4.6;
      ctx.save(); ctx.translate(x0, y0); ctx.rotate(0.5 + r * 0.15);
      ell(0, 0, 4.6, 2.7, r ? '#e3c247' : '#f0d35c', OUT, 1.4);
      ell(-1, -0.8, 1.6, 0.8, 'rgba(255,248,190,.6)');
      circ(4, 0, 0.9, '#6a5a2a');
      ctx.restore();
    }
  } else {
    // 割过的蕉桩
    line(sx + 5, sy - 20, sx + 9, sy - 13, '#6f8a45', 3.2);
  }
};

OBJ_PAINTERS['papaya'] = function (o, sx, sy, time, seed) {
  blobShadow(sx, sy + 2, 24, 9);
  const sd2 = hash2(o.x, o.y, 27);
  const sw3 = wsway(Math.sin(time * 1.05 + sd2 * 6) * 1.8);
  // 树干（灰褐、有叶痕）
  const trunk = (w, col) => {
    ctx.beginPath(); ctx.moveTo(sx, sy - 1); ctx.quadraticCurveTo(sx - 3, sy - 28, sx + 2, sy - 56);
    ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.stroke();
  };
  trunk(11.5, OUT); trunk(7.6, '#8a7a62'); trunk(3.4, '#a39178'); trunk(1.2, '#bfae92');
  for (let i = 1; i < 7; i++) {
    const k = i / 7, bx = sx - 3 * 2 * k * (1 - k) * 0.4 + 2 * k * k, by = sy - 1 - 55 * k;
    line(bx - 3.8, by, bx + 3.8, by - 0.8, 'rgba(70,58,40,.5)', 1.4);
  }
  const tx = sx + 2 + sw3 * 0.5, ty = sy - 56;
  // 掌状大叶
  const la = [-2.95, -2.42, -1.85, -1.3, -0.75, -0.2];
  for (let i = 0; i < la.length; i++) {
    const a = la[i] + wsway(Math.sin(time * 1.15 + i * 1.3 + seed) * 0.06);
    const lx = tx + Math.cos(a) * 22, ly = ty + Math.sin(a) * 15 + 3;
    ctx.save(); ctx.translate((tx + lx) / 2, (ty + ly) / 2); ctx.rotate(Math.atan2(ly - ty, lx - tx));
    ell(0, 0, 16, 8.6, i % 2 ? '#4c8f3f' : '#5ea54c', OUT, 2.2);
    line(-12, 0, 12, 0, 'rgba(30,70,30,.55)', 1.5);
    for (let k = -2; k <= 2; k++) line(k * 4.6, -0.4, k * 4.6 + 2.4, k % 2 ? -5.8 : 5.8, 'rgba(30,70,30,.45)', 1.1);
    ell(-4, -3.4, 5.6, 1.6, 'rgba(200,240,150,.3)');
    ctx.restore();
  }
  // 叶柄
  for (let i = 0; i < 3; i++) { const a = -2.6 + i * 1.15; ctx.beginPath(); ctx.moveTo(tx, ty + 3); ctx.lineTo(tx + Math.cos(a) * 7, ty + Math.sin(a) * 6 + 1); ctx.strokeStyle = '#6f8a4f'; ctx.lineWidth = 2.4; ctx.stroke(); }
  // 挂果
  if (o.avail) {
    for (const [dx, dy, r] of [[-7, 3, 6.4], [1, 6, 6.8], [7, 2, 6.0], [-2, -3, 5.6], [5, 10, 5.4]]) {
      ell(tx + dx, ty + dy, r * 0.86, r, '#e6a23c', OUT, 1.8);
      ell(tx + dx - r * 0.28, ty + dy - r * 0.3, r * 0.34, r * 0.44, 'rgba(255,225,160,.55)');
      ell(tx + dx + r * 0.3, ty + dy + r * 0.3, r * 0.3, r * 0.36, 'rgba(170,100,30,.35)');
    }
  }
};

OBJ_PAINTERS['herb'] = function (o, sx, sy, time, seed) {
  blobShadow(sx, sy + 1.5, 13, 5, 0.7);
  const sw4 = wsway(Math.sin(time * 1.6 + seed) * 1.2);
  const blades = [[-9, -11, -0.5], [-4.4, -15, -0.2], [0.4, -17, 0], [4.6, -14, 0.2], [9, -10, 0.5], [-2.4, -10, -0.35], [3, -9, 0.3]];
  for (let i = 0; i < blades.length; i++) {
    const [dx, dy, a] = blades[i];
    const ex = sx + dx + sw4, ey = sy + dy;
    ctx.beginPath(); ctx.moveTo(sx + dx * 0.3, sy); ctx.quadraticCurveTo(sx + dx * 0.8, sy + dy * 0.6, ex, ey);
    ctx.strokeStyle = OUT; ctx.lineWidth = 5.2; ctx.lineCap = 'round'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sx + dx * 0.3, sy); ctx.quadraticCurveTo(sx + dx * 0.8, sy + dy * 0.6, ex, ey);
    ctx.strokeStyle = i % 2 ? '#5c9a4a' : '#74b35c'; ctx.lineWidth = 2.8; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sx + dx * 0.3, sy); ctx.quadraticCurveTo(sx + dx * 0.8, sy + dy * 0.6, ex, ey);
    ctx.strokeStyle = 'rgba(200,240,170,.45)'; ctx.lineWidth = 1.1; ctx.stroke();
  }
  if (o.avail) {
    for (const [dx, dy] of [[-4.6, -15.4], [0.8, -17.4], [4.8, -14.4]]) {
      circ(sx + dx + sw4, sy + dy, 2.5, '#eef4ff', '#8aa0c8', 1);
      circ(sx + dx + sw4, sy + dy, 1, '#f0d060');
    }
  }
};

OBJ_PAINTERS['hive'] = function (o, sx, sy, time, seed) {
  blobShadow(sx, sy + 2, 22, 8.5);
  // 半截老树桩
  poly([[sx - 14, sy], [sx - 12, sy - 34], [sx - 4, sy - 36], [sx - 3, sy]], '#573a21', OUT, 2.4);
  poly([[sx - 8, sy], [sx - 7.6, sy - 34], [sx - 4.4, sy - 35], [sx - 3.4, sy]], '#7a5430');
  poly([[sx - 12, sy - 34], [sx - 4, sy - 36], [sx + 8, sy - 33], [sx + 8, sy - 29], [sx - 10, sy - 27]], '#6a4728', OUT, 2);
  // 蜂巢
  ell(sx + 15, sy - 27, 11.5, 14.5, '#d9a441', OUT, 2.4);
  for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.ellipse(sx + 15, sy - 27 + i * 6, 11, 3.4, 0, 0, Math.PI); ctx.strokeStyle = 'rgba(130,86,26,.65)'; ctx.lineWidth = 1.6; ctx.stroke(); }
  ell(sx + 11.4, sy - 33, 3.4, 6, 'rgba(255,230,150,.4)');
  circ(sx + 15, sy - 21, 3.6, '#4a2f12', OUT, 1.4);
  if (o.avail) {
    ell(sx + 15, sy - 13.4, 3.2, 2, 'rgba(255,196,60,.85)');
    ell(sx + 20, sy - 39, 3, 1.4, 'rgba(240,220,150,.5)');
    // 绕飞的小蜜蜂
    for (let i = 0; i < 3; i++) {
      const a = time * 1.9 + i * 2.1, bx = sx + 10 + Math.cos(a) * 13, by = sy - 26 + Math.sin(a * 1.3) * 8;
      ell(bx, by, 2.3, 1.6, '#e8b73a', OUT, 0.9);
      line(bx - 0.6, by, bx + 0.6, by, '#3a2a14', 1);
      circ(bx - 1, by - 2, 1.1, 'rgba(235,245,255,.6)');
    }
  } else {
    circ(sx + 15, sy - 13.4, 1.6, '#a8772a');
  }
};
