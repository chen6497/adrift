/* 海岸带生态：露兜树 / 马鞍藤 / 海滨莎草 / 盐地碱蓬 / 红树林 / 牡蛎礁 / 藤壶礁 / 海龟蛋窝 / 玳瑁海龟 / 海鸟栖息地 */

OBJ_PAINTERS['pandanus'] = function (o, sx, sy, time, seed) {
  const sd = hash2(o.x, o.y, 61), sway = wsway(Math.sin(time * 1.05 + sd * 6.28) * 1.6);
  blobShadow(sx, sy + 3, 27, 10.5);
  // 支柱根：从树干下部呈放射状扎进沙里
  const root = (x1, y1, x2, y2, w) => {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
    ctx.strokeStyle = OUT; ctx.lineWidth = w + 3.4; ctx.lineCap = 'round'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
    ctx.strokeStyle = '#7c5a38'; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.stroke();
  };
  for (const [dx1, dy1, dx2, dy2] of [[-2, -20, -19, 2], [-1, -18, -11, 3], [2, -19, 10, 3], [3, -21, 20, 2], [0, -17, 0, 3]]) root(sx + dx1, sy + dy1, sx + dx2 + sway * 0.2, sy + dy2, 2.8);
  // 微斜的环纹树干
  ctx.beginPath(); ctx.moveTo(sx - 5, sy - 1); ctx.quadraticCurveTo(sx - 2 + sway * 0.4, sy - 28, sx + 3 + sway * 0.8, sy - 54);
  ctx.strokeStyle = OUT; ctx.lineWidth = 13; ctx.lineCap = 'round'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(sx - 5, sy - 1); ctx.quadraticCurveTo(sx - 2 + sway * 0.4, sy - 28, sx + 3 + sway * 0.8, sy - 54);
  ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 8.6; ctx.lineCap = 'round'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(sx - 4, sy - 3); ctx.quadraticCurveTo(sx - 1 + sway * 0.4, sy - 28, sx + 2 + sway * 0.8, sy - 52);
  ctx.strokeStyle = '#a9865a'; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.stroke();
  for (let i = 1; i < 6; i++) {
    const k = i / 6, bx = sx - 5 + 8 * k + sway * 0.8 * k, by = sy - 1 - 52 * k;
    line(bx - 4, by + 1, bx + 4.4, by - 2.4, 'rgba(46,30,16,.55)', 1.5);
  }
  const tx = sx + 3 + sway, ty = sy - 56;
  // 剑形长叶：从顶端螺旋放射，暗底 + 中绿 + 受光细边（不描边，靠明暗分层）
  const angs = [-2.92, -2.45, -1.95, -1.5, -1.05, -0.55, -0.12, 0.25];
  for (let i = 0; i < angs.length; i++) {
    const a = angs[i] + wsway(Math.sin(time * 1.2 + i + sd * 5) * 0.05);
    const len = 36 + (i % 3) * 6;
    const ex = tx + Math.cos(a) * len, ey = ty + Math.sin(a) * len * 0.55 + 12;
    const mx = tx + Math.cos(a) * len * 0.55, my = ty + Math.sin(a) * len * 0.55 - 12;
    const lw = i % 2 ? 4.6 : 5.4;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#1d5a42'; ctx.lineWidth = lw + 2.2;
    ctx.beginPath(); ctx.moveTo(tx, ty + 1.6); ctx.quadraticCurveTo(mx, my + 2.4, ex, ey + 2.2); ctx.stroke();
    ctx.strokeStyle = i % 2 ? '#37874a' : '#4a9c4e'; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo(mx, my, ex, ey); ctx.stroke();
    ctx.strokeStyle = 'rgba(196,236,130,.72)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(tx, ty - 1.2); ctx.quadraticCurveTo(mx - 0.8, my - 1.4, ex + 0.4, ey - 1.2); ctx.stroke();
  }
  // 露兜果：像小菠萝的聚合果
  if (o.avail) {
    const fx = sx + sway * 0.5, fy = sy - 44;
    ell(fx, fy, 8.8, 11.4, '#d98c2e', OUT, 2.1);
    ell(fx - 2, fy - 2, 3.6, 5.2, 'rgba(255,214,130,.5)');
    ctx.strokeStyle = 'rgba(120,66,16,.6)'; ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let r = -1; r <= 1; r++) { ctx.moveTo(fx - 7, fy + r * 4.4); ctx.lineTo(fx + 7, fy + r * 4.4 + 2.2); }
    for (let c2 = -1; c2 <= 1; c2++) { ctx.moveTo(fx + c2 * 4.4, fy - 9); ctx.lineTo(fx + c2 * 4.4 - 1.4, fy + 9); }
    ctx.stroke();
    circ(fx, fy - 12.4, 2.2, '#6d8a3a', OUT, 1.4);
  } else {
    line(tx - 2, ty + 6, tx - 5, ty + 15, '#7c6238', 2.4);
    circ(sx + sway * 0.5 - 5, sy - 41, 1.8, '#8a7642');
  }
};

OBJ_PAINTERS['seagrape'] = function (o, sx, sy, time, seed) {
  const sd = hash2(o.x, o.y, 67), sway = wsway(Math.sin(time * 1.4 + sd * 6.28) * 1.2);
  blobShadow(sx, sy + 2, 24, 8.4, 0.85);
  // 匍匐藤茎
  const vine = (pts, w) => {
    ctx.beginPath(); ctx.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 4) ctx.quadraticCurveTo(pts[i], pts[i + 1], pts[i + 2], pts[i + 3]);
    ctx.strokeStyle = OUT; ctx.lineWidth = w + 2.6; ctx.lineCap = 'round'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 4) ctx.quadraticCurveTo(pts[i], pts[i + 1], pts[i + 2], pts[i + 3]);
    ctx.strokeStyle = '#7c8f46'; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.stroke();
  };
  if (o.avail) {
    vine([sx - 22, sy - 1, sx - 12, sy - 9, sx, sy - 3, sx + 8, sy - 10, sx + 21, sy - 2], 2.4);
    vine([sx - 14, sy - 2, sx - 4, sy - 14, sx + 6, sy - 8, sx + 13, sy - 15], 2);
  } else {
    vine([sx - 12, sy - 1, sx - 5, sy - 6, sx + 2, sy - 2, sx + 8, sy - 6], 2.2);
  }
  // 马鞍形的肾状圆叶（顶部微凹）
  const leaf = (x, y, r, rot, col) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.beginPath();
    ctx.moveTo(-r, 0); ctx.quadraticCurveTo(-r * 1.05, -r * 0.95, -r * 0.18, -r * 0.8);
    ctx.quadraticCurveTo(0, -r * 0.36, r * 0.18, -r * 0.8);
    ctx.quadraticCurveTo(r * 1.05, -r * 0.95, r, 0);
    ctx.quadraticCurveTo(0, r * 0.72, -r, 0); ctx.closePath();
    ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -r * 0.5); ctx.lineTo(0, r * 0.4); ctx.strokeStyle = 'rgba(30,70,34,.45)'; ctx.lineWidth = 1.1; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-r * 0.5, -r * 0.45); ctx.quadraticCurveTo(-r * 0.2, -r * 0.6, 0, -r * 0.45); ctx.strokeStyle = 'rgba(210,240,170,.4)'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.restore();
  };
  const lv = o.avail ? [[-16, -6, 7.6, -0.18, '#4f9a4c'], [-7, -11, 8.4, 0.1, '#5fae56'], [3, -8, 8, -0.08, '#4a9249'], [12, -10, 7.2, 0.2, '#63b25a'], [19, -4, 6.4, 0.1, '#4f9a4c'], [-1, -3, 7, 0.04, '#559f50']]
    : [[-8, -4, 6, -0.1, '#5a9c50'], [2, -6, 6.4, 0.12, '#6aad5a']];
  for (const [dx, dy, r, rot, col] of lv) leaf(sx + dx, sy + dy + sway * 0.35, r, rot + sway * 0.03, col);
  // 紫红色牵牛花
  if (o.avail) {
    for (const [dx, dy] of [[-11, -14], [9, -16], [16, -9]]) {
      circ(sx + dx + sway * 0.5, sy + dy, 3.6, '#b05bb8', OUT, 1.6);
      circ(sx + dx + sway * 0.5, sy + dy, 1.2, '#f6d772');
    }
  }
};

OBJ_PAINTERS['saltgrass'] = function (o, sx, sy, time, seed) {
  const sd = hash2(o.x, o.y, 71), sway = wsway(Math.sin(time * 1.7 + sd * 6.28) * 2);
  blobShadow(sx, sy + 1, 15, 5.2, 0.7);
  if (o.avail) {
    for (let i = 0; i < 11; i++) {
      const a = -1.95 + i * 0.19 + (sd - 0.5) * 0.3;
      const len = 22 + (i % 3) * 6;
      const ex = sx + Math.cos(a) * len + sway * (0.6 + i % 3 * 0.2), ey = sy - Math.sin(a) * len * 0.92 + Math.abs(Math.cos(a)) * 6;
      const col = i % 3 === 0 ? '#8c9f5a' : i % 3 === 1 ? '#6f8f4c' : '#a6b06a';
      ctx.beginPath(); ctx.moveTo(sx + (i - 5) * 1.2, sy); ctx.quadraticCurveTo(sx + Math.cos(a) * len * 0.4, sy - len * 0.72, ex, ey);
      ctx.strokeStyle = OUT; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(sx + (i - 5) * 1.2, sy); ctx.quadraticCurveTo(sx + Math.cos(a) * len * 0.4, sy - len * 0.72, ex, ey);
      ctx.strokeStyle = col; ctx.lineWidth = 2.6; ctx.stroke();
    }
    // 褐色穗头
    for (const [dx, dy, rot] of [[-9, -25, -0.4], [2, -31, 0.05], [11, -24, 0.45]]) {
      ctx.save(); ctx.translate(sx + dx + sway * 0.8, sy + dy); ctx.rotate(rot);
      ell(0, 0, 3, 7.4, '#a8823e', OUT, 1.6);
      line(0, -6, 0, 7, 'rgba(90,60,22,.5)', 1.1);
      ctx.restore();
    }
  } else {
    for (let i = -2; i <= 2; i++) line(sx + i * 3, sy, sx + i * 4.4 + sway * 0.6, sy - 7 - Math.abs(i) * -2, '#8c9f5a', 2.6);
  }
};

OBJ_PAINTERS['glasswort'] = function (o, sx, sy, time, seed) {
  const sd = hash2(o.x, o.y, 73), sway = wsway(Math.sin(time * 1.3 + sd * 6.28) * 1);
  blobShadow(sx, sy + 1, 14, 4.8, 0.7);
  if (o.avail) {
    // 肉质分枝：节节相套的小圆柱，下部青绿、梢头泛红
    const stem = (x0, y0, ang, n) => {
      let x = x0, y = y0;
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1);
        const ex = x + Math.cos(ang + sway * 0.03) * 6.4, ey = y - Math.sin(ang) * 6.4 - 0.8;
        const col = u > 0.66 ? '#d05a48' : u > 0.3 ? '#b88a4e' : '#6fa252';
        ell((x + ex) / 2, (y + ey) / 2, 3.5 - u * 0.9, 4.6 - u * 0.8, col, OUT, 1.6);
        ell((x + ex) / 2 - 0.8, (y + ey) / 2 - 1, 1.2, 1.8, 'rgba(255,240,210,.45)');
        x = ex; y = ey;
      }
    };
    stem(sx - 4, sy, 2.15, 5); stem(sx + 4, sy, 0.95, 5);
    stem(sx - 9, sy, 2.55, 4); stem(sx + 9, sy, 0.55, 4); stem(sx, sy - 1, 1.57, 6);
  } else {
    ell(sx, sy - 2.4, 8, 3.4, '#7a9a52', OUT, 1.8);
    line(sx - 5, sy - 4.6, sx - 7, sy - 6.4, '#8a5a3a', 1.8); line(sx + 5, sy - 4.6, sx + 7, sy - 6.2, '#8a5a3a', 1.8);
  }
};

OBJ_PAINTERS['mangrove'] = function (o, sx, sy, time, seed) {
  const sd = hash2(o.x, o.y, 79), sway = wsway(Math.sin(time * 0.95 + sd * 6.28) * 1.4);
  // 水面涟漪
  ell(sx, sy + 1, 25, 9.4, 'rgba(90,150,160,.36)');
  ell(sx, sy + 1, 17, 6, 'rgba(140,200,205,.22)');
  // 气生根拱门：从树干弯向水面
  const root = (dx, bend, w) => {
    ctx.beginPath(); ctx.moveTo(sx + dx * 0.25, sy - 26); ctx.quadraticCurveTo(sx + dx * 1.15 + bend, sy - 22, sx + dx, sy + 2);
    ctx.strokeStyle = OUT; ctx.lineWidth = w + 3.4; ctx.lineCap = 'round'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sx + dx * 0.25, sy - 26); ctx.quadraticCurveTo(sx + dx * 1.15 + bend, sy - 22, sx + dx, sy + 2);
    ctx.strokeStyle = '#6d5741'; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sx + dx * 0.25 - 1, sy - 24); ctx.quadraticCurveTo(sx + dx * 1.15 + bend - 1, sy - 20, sx + dx - 1, sy); ctx.strokeStyle = 'rgba(170,146,112,.55)'; ctx.lineWidth = 1.3; ctx.stroke();
  };
  root(-18, -5, 3); root(-9, -6, 3.2); root(0, 2, 3.4); root(9, 6, 3.2); root(18, 5, 3);
  // 短树干
  poly([[sx - 6, sy - 4], [sx - 4.4, sy - 30], [sx + 4.4, sy - 30], [sx + 6, sy - 4]], '#6a4e36', OUT, 2.2);
  poly([[sx + 1, sy - 4], [sx + 0.8, sy - 30], [sx + 4.4, sy - 30], [sx + 5, sy - 4]], '#856547');
  // 树冠：亮面厚叶
  const blobs = [[-20, -42, 13], [-8, -50, 15], [8, -51, 15], [20, -43, 13], [0, -40, 14], [-14, -36, 10], [14, -36, 10]];
  for (const [dx, dy, r] of blobs) leafBlob(sx + dx + sway * 0.6, sy + dy, r, '#2a6b42', 2.4);
  for (const [dx, dy, r] of [[-15, -48, 9], [-2, -54, 10], [11, -49, 9], [3, -43, 8]]) leafBlob(sx + dx + sway * 0.9, sy + dy, r, '#3a8450', 2);
  for (const [dx, dy] of [[-14, -52], [0, -57], [12, -52]]) ell(sx + dx + sway, sy + dy, 4.4, 2, 'rgba(150,215,150,.45)');
  // 垂挂的胚轴（小笔状胎生苗）
  for (const [dx, len] of [[-12, 20], [6, 24], [15, 17]]) {
    line(sx + dx + sway, sy - 36, sx + dx + sway + 1, sy - 36 + len, '#5c7a3a', 2.6);
    line(sx + dx + sway, sy - 36, sx + dx + sway + 1, sy - 36 + len, 'rgba(190,214,130,.5)', 0.9);
  }
  // 根上的牡蛎（可收获时挂几枚）
  if (o.avail) {
    ell(sx - 15, sy - 12, 4, 3, '#d8ccb2', OUT, 1.4);
    ell(sx + 14, sy - 9, 3.6, 2.8, '#cfc2a6', OUT, 1.4);
    ell(sx - 15.6, sy - 12.8, 1.4, 1, 'rgba(255,255,255,.55)');
  }
};

OBJ_PAINTERS['oyster'] = function (o, sx, sy, time, seed) {
  blobShadow(sx, sy + 1, 17, 6, 0.8);
  ell(sx, sy, 17, 5.6, 'rgba(120,100,64,.3)');
  const sh = (x, y, rx, ry, rot, col) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.beginPath();
    const n = 8;
    ctx.moveTo(-rx, 0);
    for (let i = 1; i <= n; i++) {
      const a = Math.PI + i / n * Math.PI;
      const rr = 1 + (i % 2 ? 0.12 : -0.06) + hash2(i, Math.round(x), 7) * 0.1;
      ctx.lineTo(Math.cos(a) * rx * rr, Math.sin(a) * ry * rr);
    }
    ctx.quadraticCurveTo(rx * 0.4, ry * 0.55, 0, ry * 0.42);
    ctx.quadraticCurveTo(-rx * 0.4, ry * 0.55, -rx, 0);
    ctx.closePath();
    ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 1.9; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.strokeStyle = 'rgba(110,98,80,.5)'; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-rx * 0.55, -ry * 0.68);
    ctx.moveTo(0, 0); ctx.lineTo(0, -ry * 0.98); ctx.moveTo(0, 0); ctx.lineTo(rx * 0.55, -ry * 0.68); ctx.stroke();
    ctx.restore();
  };
  sh(sx - 7, sy - 2, 8, 9.6, -0.35, '#cfc2a4'); sh(sx + 5, sy - 2.4, 8.4, 10, 0.28, '#dcd0b4'); sh(sx - 1, sy - 5.4, 7.6, 9.4, 0.02, '#bdb196');
  sh(sx + 12, sy - 1, 5.6, 7, 0.6, '#c6b99c');
  ell(sx - 9, sy - 8.6, 2.2, 1.2, 'rgba(255,255,255,.5)');
  circ(sx + 16, sy - 7, 1.4, 'rgba(225,245,250,.55)');
};

OBJ_PAINTERS['barnacle'] = function (o, sx, sy, time, seed) {
  blobShadow(sx, sy + 1, 17, 6, 0.8);
  // 湿礁石底座
  poly([[sx - 16, sy + 1], [sx - 12, sy - 8], [sx - 2, sy - 12], [sx + 9, sy - 10], [sx + 16, sy - 1], [sx + 11, sy + 3], [sx - 10, sy + 3]], '#5c5a52', OUT, 2.2);
  poly([[sx - 11, sy - 7], [sx - 2, sy - 11], [sx + 8, sy - 9], [sx + 2, sy - 5]], '#75736a');
  ell(sx, sy + 2.4, 17, 4, 'rgba(120,160,170,.32)');
  // 藤壶：白色火山锥，顶上有小孔
  const bar = (x, y, r) => {
    ctx.beginPath(); ctx.moveTo(x - r, y + r * 0.5); ctx.lineTo(x - r * 0.5, y - r * 0.66); ctx.lineTo(x + r * 0.5, y - r * 0.66); ctx.lineTo(x + r, y + r * 0.5); ctx.closePath();
    ctx.fillStyle = o.avail ? '#e9e2d0' : '#8f8a7c'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 1.6; ctx.lineJoin = 'round'; ctx.stroke();
    ell(x, y - r * 0.66, r * 0.42, r * 0.2, '#3a342c');
    line(x - r * 0.6, y + r * 0.3, x - r * 0.3, y - r * 0.5, 'rgba(160,150,130,.55)', 1);
  };
  if (o.avail) {
    for (const [dx, dy, r] of [[-10, -4, 4.4], [-4, -7, 4.8], [3, -8, 4.2], [9, -5, 4.6], [-6, -1, 3.8], [2, -2, 4], [8, 0, 3.4], [-1, -10, 3.2]]) bar(sx + dx, sy + dy, r);
  } else {
    for (const [dx, dy] of [[-10, -4], [-4, -7], [3, -8], [9, -5]]) bar(sx + dx, sy + dy, 3.6);
  }
  circ(sx - 14, sy - 8, 1.4, 'rgba(225,245,250,.55)');
};

OBJ_PAINTERS['turtlenest'] = function (o, sx, sy, time, seed) {
  // 沙窝：隆起的沙堆 + 两侧鳍肢爬痕
  ell(sx, sy + 1.4, 25, 9.4, 'rgba(120,100,64,.28)');
  ell(sx, sy - 2.4, 19, 9, '#ead9ae');
  ell(sx, sy - 5, 14.6, 7.4, '#f2e3bc');
  ctx.strokeStyle = 'rgba(160,136,88,.5)'; ctx.lineWidth = 1.6; ctx.setLineDash([4, 3]);
  ctx.beginPath(); ctx.moveTo(sx - 22, sy + 3); ctx.quadraticCurveTo(sx - 30, sy + 1, sx - 38, sy + 5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(sx + 22, sy + 3); ctx.quadraticCurveTo(sx + 30, sy + 1, sx + 38, sy + 5); ctx.stroke();
  ctx.setLineDash([]);
  // 中央沙坑
  ell(sx, sy - 5.4, 7.6, 3.8, o.avail ? '#a8905e' : '#8c7648', OUT, 1.6);
  if (o.avail) {
    // 露出几枚白蛋
    for (const [dx, dy, rot] of [[-3.4, -6, -0.3], [0.6, -7.4, 0.1], [3.8, -5.6, 0.35]]) {
      ctx.save(); ctx.translate(sx + dx, sy + dy); ctx.rotate(rot);
      ell(0, 0, 2.8, 3.8, '#fbf7ec', OUT, 1.4);
      ell(-0.8, -1.2, 0.9, 1.4, 'rgba(255,255,255,.9)');
      ctx.restore();
    }
  } else {
    // 破壳
    for (const [dx, dy] of [[-4, -6], [2, -5], [4.6, -6.6]]) ell(sx + dx, sy + dy, 2, 1.3, '#f3ecda', OUT, 1.1);
  }
  // 几根海草点缀
  line(sx - 13, sy - 4, sx - 16, sy - 9, '#7c9a52', 2); line(sx + 12, sy - 3, sx + 15, sy - 8, '#7c9a52', 2);
};

OBJ_PAINTERS['turtle'] = function (o, sx, sy, time, seed) {
  blobShadow(sx, sy + 3, 27, 9.5);
  const bob = Math.sin(time * 1.1 + seed) * 1.2;
  // 后鳍
  ell(sx + 20, sy - 2, 8, 4.4, '#5f8a54', OUT, 2);
  // 甲壳（玳瑁：琥珀底 + 放射纹盾片）
  ell(sx, sy - 12 + bob, 21, 13.4, '#b07a36', OUT, 2.4);
  ell(sx - 1, sy - 14 + bob, 17, 9.4, '#d09a48');
  ell(sx - 6, sy - 18 + bob, 8, 4, 'rgba(255,230,160,.55)');
  ctx.strokeStyle = 'rgba(86,48,14,.65)'; ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = -1; i <= 1; i++) { ctx.moveTo(sx + i * 8 - 3, sy - 21 + bob); ctx.lineTo(sx + i * 8 + 3, sy - 3 + bob); }
  ctx.moveTo(sx - 15, sy - 11 + bob); ctx.lineTo(sx + 15, sy - 13 + bob); ctx.stroke();
  // 头（缓慢伸缩）
  const hx = sx - 22 - Math.sin(time * 0.7 + seed) * 1.4, hy = sy - 13 + bob * 0.6;
  ell(hx, hy, 8.4, 6.6, '#86a868', OUT, 2.2);
  ell(hx - 3, hy - 1.6, 3.4, 2, 'rgba(214,236,180,.55)');
  circ(hx - 3.4, hy - 2.2, 1.6, '#1d1a12'); circ(hx - 3.9, hy - 2.7, 0.6, 'rgba(255,255,255,.85)');
  line(hx - 7, hy + 2.4, hx - 7.6, hy + 3.8, '#3d4f2c', 1.4);
  // 前鳍（大桨状，轻轻划沙）
  const fw = Math.sin(time * 1.4 + seed) * 0.18;
  ctx.save(); ctx.translate(sx - 11, sy - 7 + bob); ctx.rotate(-0.15 + fw);
  poly([[0, 0], [-15, 6], [-20, 13], [-8, 11], [2, 4]], '#70975c', OUT, 2);
  ctx.restore();
  // 尾
  poly([[19, sy - 8 + bob], [27, sy - 5], [20, sy - 3 + bob]], '#86a868', OUT, 1.8);
};

OBJ_PAINTERS['birdcolony'] = function (o, sx, sy, time, seed) {
  blobShadow(sx, sy + 3, 30, 10.5);
  // 海边礁石
  poly([[sx - 28, sy + 2], [sx - 22, sy - 16], [sx - 8, sy - 30], [sx + 8, sy - 28], [sx + 22, sy - 16], [sx + 29, sy + 1], [sx + 16, sy + 5], [sx - 14, sy + 5]], '#6b6a62', OUT, 2.6);
  poly([[sx - 21, sy - 15], [sx - 8, sy - 28], [sx + 7, sy - 26], [sx + 2, sy - 12], [sx - 12, sy - 6]], '#8b8a80');
  poly([[sx + 4, sy - 26], [sx + 20, sy - 15], [sx + 10, sy - 9]], '#77766d');
  // 鸟粪白痕：从礁石上流下来的白色条纹
  ctx.fillStyle = 'rgba(244,242,232,.78)';
  for (const [dx, top, len, w] of [[-14, -22, 20, 3], [-4, -27, 26, 3.6], [6, -25, 22, 3], [15, -19, 17, 2.6], [-9, -18, 12, 2.2]]) {
    ctx.beginPath(); ctx.moveTo(sx + dx - w, sy + top + 3); ctx.lineTo(sx + dx + w, sy + top + 3); ctx.lineTo(sx + dx + w * 0.5, sy + top + 3 + len); ctx.lineTo(sx + dx - w * 0.5, sy + top + 3 + len); ctx.closePath(); ctx.fill();
  }
  // 礁石上的海鸟（信天翁 / 鲣鸟 / 海鸥）：白身、灰翅、黄喙
  const bird = (bx, by, sc, rot, kind) => {
    const nod = Math.sin(time * 1.6 + bx * 0.2 + seed) * 2.2;
    ctx.save(); ctx.translate(bx, by); ctx.rotate(rot); ctx.scale(sc, sc);
    // 尾与翼尖
    poly([[-15, -9], [-25, -6], [-20, -3], [-13, -4]], '#3a3f48', OUT, 1.8);
    poly([[3, -5], [14, 1], [10, 4], [0, 0]], '#4a505a', OUT, 1.8);
    // 身体
    ell(0, -6, 13, 8.6, '#f5f4ee', OUT, 2.1);
    ell(-2, -8.6, 8.4, 4.2, 'rgba(255,255,255,.85)');
    // 翅背
    poly([[-9, -9], [2, -12], [8, -6], [-5, -3]], '#9aa3ad', OUT, 1.7);
    // 头颈（会点头）
    ell(-12, -15 + nod, 6, 5.6, kind === 'booby' ? '#e8eef2' : '#fbfaf4', OUT, 2);
    // 喙
    poly([[-17.4, -16 + nod], [-27, -13 + nod], [-17.4, -12 + nod]], kind === 'booby' ? '#e0b23a' : '#e8b93c', OUT, 1.7);
    circ(-13, -16 + nod, 1.4, '#1d1a12'); circ(-13.4, -16.6 + nod, 0.5, 'rgba(255,255,255,.9)');
    // 胸腹阴影
    ell(1, -2, 9, 3, 'rgba(150,160,170,.4)');
    ctx.restore();
  };
  bird(sx - 17, sy - 19, 0.9, -0.08, 'alba');
  bird(sx + 6, sy - 27, 0.98, 0.05, 'alba');
  bird(sx + 22, sy - 11, 0.74, 0.16, 'booby');
  // 头顶盘旋的小黑点
  for (let i = 0; i < 3; i++) {
    const a = time * 1.2 + i * 2.1, rx = 26 + i * 8, ry = 9 + i * 2;
    const px = sx + Math.cos(a) * rx, py = sy - 46 - i * 9 + Math.sin(a) * ry;
    ctx.strokeStyle = 'rgba(52,58,66,.75)'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(px - 5, py + Math.sin(time * 6 + i) * 2); ctx.quadraticCurveTo(px - 2, py - 2.4, px, py); ctx.quadraticCurveTo(px + 2, py - 2.4, px + 5, py + Math.sin(time * 6 + i) * 2); ctx.stroke();
  }
};