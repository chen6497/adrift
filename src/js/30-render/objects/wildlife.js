/* 野生动物与潮间带生物：花斑蛇 / 野猪 / 草蜥 / 壁虎 / 蝴蝶 / 独角仙 / 蚁丘 / 寄居蟹 / 海星 / 海胆 / 石莼 / 马尾藻 */

OBJ_PAINTERS['snake'] = function (o, sx, sy, time, seed) {
  const sd = hash2(o.x, o.y, 137), wig = Math.sin(time * 2.2 + sd * 6.28);
  blobShadow(sx, sy + 1, 21, 6.4, 0.8);
  // 盘起的蛇身（两圈）
  const body = (col, w) => {
    ctx.beginPath(); ctx.ellipse(sx - 2, sy - 5.5, 14, 7.4, -0.12, 0.15, 6.05);
    ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(sx - 2, sy - 9.5, 9.2, 5, 0.18, 0.3, 6.0);
    ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke();
  };
  body(OUT, 9.4); body('#a8874c', 6);
  // 背上的深色花斑
  ctx.fillStyle = '#5f4424';
  for (const [dx, dy] of [[-12, -6.5], [-8, -2.4], [-1, -1.4], [5, -4], [9, -8], [-4, -5.6], [2, -10.4]]) ell(sx + dx, sy + dy, 2.4, 1.5, '#5f4424');
  // 昂起的头颈（随呼吸轻晃）
  const hx = sx + 8 + wig * 0.8, hy = sy - 22 + Math.abs(wig) * 0.6;
  ctx.beginPath(); ctx.moveTo(sx + 2, sy - 11); ctx.quadraticCurveTo(sx + 12, sy - 16, hx, hy);
  ctx.strokeStyle = OUT; ctx.lineWidth = 9.4; ctx.lineCap = 'round'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(sx + 2, sy - 11); ctx.quadraticCurveTo(sx + 12, sy - 16, hx, hy);
  ctx.strokeStyle = '#b8965a'; ctx.lineWidth = 6; ctx.stroke();
  ell(hx + 1.6, hy - 0.6, 5.2, 3.8, '#bf9c5e', OUT, 2);
  ell(hx + 2.6, hy - 1.4, 2.4, 1.4, 'rgba(240,220,170,.55)');
  circ(hx + 2.4, hy - 1.8, 1.25, '#1d1a12'); circ(hx + 2.8, hy - 2.2, 0.45, 'rgba(255,255,255,.9)');
  // 吐信
  if (wig > -0.2) {
    const tx = hx + 6.4, ty = hy + 0.4 + wig;
    line(hx + 5, hy, tx, ty, '#d6403c', 1.4);
    line(tx, ty, tx + 3, ty - 1.6, '#d6403c', 1.3); line(tx, ty, tx + 3, ty + 1.8, '#d6403c', 1.3);
  }
};

OBJ_PAINTERS['boar'] = function (o, sx, sy, time, seed) {
  const sd = hash2(o.x, o.y, 139), nod = Math.sin(time * 2.4 + sd * 6.28) * 1.6, br = Math.sin(time * 1.3 + sd) * 0.8;
  blobShadow(sx, sy + 2, 27, 8.6);
  // 四条短腿
  for (const [dx, ph] of [[-14, 0], [-8, 1], [9, 2], [15, 3]]) {
    const st = Math.sin(time * 3 + dx) * 1.2;
    line(sx + dx, sy - 9, sx + dx + st, sy + 1, OUT, 7.4); line(sx + dx, sy - 9, sx + dx + st, sy + 1, '#4f3a26', 4.2);
    ell(sx + dx + st, sy + 1.2, 3.4, 1.8, '#2f2418', OUT, 1.4);
  }
  // 浑圆修长的身体
  ell(sx + 2, sy - 17.4 + br, 25, 12.4, '#5c4632', OUT, 2.6);
  ell(sx - 1, sy - 21.4 + br, 18, 7.8, '#6f563c');
  ell(sx - 6, sy - 24.4 + br, 9.4, 3.2, 'rgba(160,134,96,.45)');
  // 背脊上的一排短鬃（只在肩背中部）
  ctx.strokeStyle = '#2f2418'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = -2; i <= 2; i++) { const bx = sx + 2 + i * 5.2, by = sy - 29.4 + br + Math.abs(i) * 1.1; ctx.moveTo(bx, by); ctx.lineTo(bx + 1.2, by - 3.8); }
  ctx.stroke();
  // 腹下阴影线
  ctx.beginPath(); ctx.moveTo(sx - 14, sy - 8 + br); ctx.quadraticCurveTo(sx + 2, sy - 4.4 + br, sx + 20, sy - 9 + br);
  ctx.strokeStyle = 'rgba(34,24,14,.5)'; ctx.lineWidth = 2; ctx.stroke();
  // 大头（低头拱地）
  const hx = sx - 20, hy = sy - 15 + nod + br * 0.4;
  ell(hx, hy, 13.4, 11.4, '#5a422e', OUT, 2.5);
  ell(hx - 3, hy - 3.4, 8, 5, '#6e543b');
  // 耳朵
  poly([[hx + 5, hy - 9], [hx + 12, hy - 15], [hx + 12, hy - 6]], '#4a3624', OUT, 2);
  // 吻部（鼻盘）
  ell(hx - 11, hy + 3.4, 6.4, 5.4, '#7a5c40', OUT, 2.1);
  ell(hx - 13.4, hy + 3.6, 3.4, 3.8, '#3a2a1c', OUT, 1.6);
  circ(hx - 14.2, hy + 2.2, 0.9, 'rgba(255,255,255,.35)');
  // 獠牙
  poly([[hx - 12, hy + 6.4], [hx - 18, hy + 9.6 + nod * 0.3], [hx - 13.6, hy + 3.6]], '#f4edda', OUT, 1.7);
  poly([[hx - 5.4, hy + 7.4], [hx - 8.6, hy + 11.6], [hx - 3.4, hy + 6.4]], '#e2d9c2', OUT, 1.6);
  // 眼睛（小而凶）
  circ(hx - 2.6, hy - 3.4, 1.9, '#1d1a12'); circ(hx - 2.2, hy - 3.8, 0.6, 'rgba(255,220,180,.9)');
  line(hx - 6.4, hy - 6.4, hx - 0.6, hy - 5.4, '#2f2418', 1.8);
  // 卷尾巴
  ctx.beginPath(); ctx.moveTo(sx + 23, sy - 22 + br); ctx.quadraticCurveTo(sx + 31, sy - 24, sx + 28, sy - 18); ctx.strokeStyle = OUT; ctx.lineWidth = 3.6; ctx.lineCap = 'round'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(sx + 23, sy - 22 + br); ctx.quadraticCurveTo(sx + 31, sy - 24, sx + 28, sy - 18); ctx.strokeStyle = '#5c4632'; ctx.lineWidth = 1.8; ctx.stroke();
};

OBJ_PAINTERS['lizard'] = function (o, sx, sy, time, seed) {
  const sd = hash2(o.x, o.y, 149), wr = Math.sin(time * 3.4 + sd * 6.28) * 1.4;
  blobShadow(sx, sy + 1, 15, 4.4, 0.7);
  if (!o.avail) {
    ell(sx, sy - 1.6, 9, 3.2, 'rgba(120,104,70,.3)');
    line(sx - 4, sy - 2, sx + 4, sy - 2.6, '#7c7a52', 2);
    return;
  }
  // 细长尾巴（摆动）
  ctx.beginPath(); ctx.moveTo(sx + 6, sy - 5); ctx.quadraticCurveTo(sx + 18, sy - 7 + wr, sx + 27 + wr, sy - 2.4);
  ctx.strokeStyle = OUT; ctx.lineWidth = 5.2; ctx.lineCap = 'round'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(sx + 6, sy - 5); ctx.quadraticCurveTo(sx + 18, sy - 7 + wr, sx + 27 + wr, sy - 2.4);
  ctx.strokeStyle = '#8a9456'; ctx.lineWidth = 2.6; ctx.stroke();
  // 四肢
  for (const [dx, sgn] of [[-6, -1], [-3, 1], [4, -1], [7, 1]]) {
    line(sx + dx, sy - 5, sx + dx + sgn * 5, sy - 1.4, OUT, 3.8); line(sx + dx, sy - 5, sx + dx + sgn * 5, sy - 1.4, '#9da65e', 1.8);
  }
  // 身体 + 浅色背纹
  ell(sx - 1, sy - 6.4, 11, 4.8, '#7f8c4e', OUT, 2);
  ell(sx - 1.4, sy - 7.2, 8, 2.4, '#aab468');
  ctx.strokeStyle = 'rgba(60,58,30,.6)'; ctx.lineWidth = 1.2;
  for (const dx of [-6, -2, 2, 5]) line(sx + dx, sy - 10, sx + dx + 1, sy - 6.6, 'rgba(60,58,30,.6)', 1.2);
  // 头 + 眼
  ell(sx - 12.4, sy - 8.4, 5.4, 3.8, '#8e9a5a', OUT, 1.9);
  circ(sx - 14, sy - 9.4, 1.25, '#1d1a12'); circ(sx - 14.3, sy - 9.8, 0.45, 'rgba(255,255,255,.9)');
  line(sx - 17, sy - 7.6, sx - 18.6, sy - 7.2, '#3d3a22', 1.1);
};

OBJ_PAINTERS['gecko'] = function (o, sx, sy, time, seed) {
  const sd = hash2(o.x, o.y, 151), bl = Math.sin(time * 1.8 + sd * 6.28) * 0.5;
  blobShadow(sx, sy + 1, 13, 4.4, 0.6);
  // 伏着的小石块
  ell(sx, sy - 2, 13, 5.6, '#7b786c', OUT, 2); ell(sx - 2, sy - 3.6, 8, 2.8, '#9a978a');
  // 壁虎：浅米色身体、大头大眼、卷尾
  const a = o.avail ? 1 : 0.72;
  ctx.save(); ctx.translate(sx, sy - 9); ctx.globalAlpha = a;
  // 卷曲尾巴
  ctx.beginPath(); ctx.moveTo(8, 2); ctx.quadraticCurveTo(17, 3, 15, -4 + bl); ctx.quadraticCurveTo(13, -8, 18, -8);
  ctx.strokeStyle = OUT; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8, 2); ctx.quadraticCurveTo(17, 3, 15, -4 + bl); ctx.quadraticCurveTo(13, -8, 18, -8);
  ctx.strokeStyle = '#d9c690'; ctx.lineWidth = 2.6; ctx.stroke();
  // 身体
  ell(2, 0, 10, 5.4, '#e2cf9a', OUT, 2);
  ell(1, -1.2, 6.6, 2.4, '#f2e4ba');
  // 张开的脚趾
  ctx.strokeStyle = '#c9b47c'; ctx.lineWidth = 1.7;
  ctx.beginPath();
  for (const [dx, dy] of [[-3, 4], [6, 4], [-2, -4], [7, -3]]) { ctx.moveTo(dx, dy); ctx.lineTo(dx - 1.6, dy + 2.4); ctx.moveTo(dx, dy); ctx.lineTo(dx + 1.8, dy + 2.2); }
  ctx.stroke();
  // 大头 + 两只鼓眼
  ell(-10, -1.6 + bl * 0.4, 6.6, 5.2, '#ecdcae', OUT, 2);
  circ(-11.4, -3.4 + bl * 0.4, 2.6, '#f6f0da', OUT, 1.4); circ(-12.6, -3.6 + bl * 0.4, 1.8, '#e0b85a', OUT, 1.1);
  circ(-12.8, -3.6 + bl * 0.4, 1.2, '#1d1a12'); circ(-13.2, -4 + bl * 0.4, 0.45, 'rgba(255,255,255,.95)');
  ctx.restore();
};

OBJ_PAINTERS['butterfly'] = function (o, sx, sy, time, seed) {
  const sd = hash2(o.x, o.y, 157);
  if (!o.avail) { ell(sx, sy - 1, 8, 3, 'rgba(110,128,60,.25)'); return; }
  const fl = Math.abs(Math.sin(time * 9 + sd * 6.28));
  const bx = sx + Math.sin(time * 1.7 + sd * 6) * 6, by = sy - 30 + Math.sin(time * 2.2 + sd * 4) * 5;
  // 地面小影
  ell(sx + Math.sin(time * 1.7 + sd * 6) * 6, sy - 1, 6, 2.2, 'rgba(0,0,0,.16)');
  ctx.save(); ctx.translate(bx, by);
  const sxw = 0.28 + fl * 0.72;
  for (const sgn of [-1, 1]) {
    ctx.save(); ctx.scale(sgn * sxw, 1);
    // 前翅
    ctx.beginPath(); ctx.moveTo(0, -1); ctx.bezierCurveTo(6, -15, 19, -17, 20, -8); ctx.bezierCurveTo(20, -1, 10, 1, 0, 1); ctx.closePath();
    ctx.fillStyle = '#f2b53c'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 1.8; ctx.stroke();
    // 前翅黑边与白点
    ctx.beginPath(); ctx.moveTo(20, -8); ctx.bezierCurveTo(20, -1, 10, 1, 0, 1); ctx.strokeStyle = '#2a2218'; ctx.lineWidth = 3.4; ctx.stroke();
    circ(13, -10, 2.2, '#2a2218'); circ(13, -10, 0.9, '#fdf3d0');
    // 后翅
    ctx.beginPath(); ctx.moveTo(0, 1); ctx.bezierCurveTo(12, 2, 16, 10, 9, 12); ctx.bezierCurveTo(4, 13, 0, 8, 0, 1); ctx.closePath();
    ctx.fillStyle = '#e89a2e'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 1.7; ctx.stroke();
    circ(7, 7.4, 1.6, '#2a2218');
    ctx.restore();
  }
  // 身体与触角
  ell(0, -1, 1.8, 6.4, '#2a2218');
  ctx.strokeStyle = '#2a2218'; ctx.lineWidth = 1.2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -6); ctx.quadraticCurveTo(-4, -13, -7, -12); ctx.moveTo(0, -6); ctx.quadraticCurveTo(4, -13, 7, -12); ctx.stroke();
  ctx.restore();
};

OBJ_PAINTERS['beetle'] = function (o, sx, sy, time, seed) {
  const sd = hash2(o.x, o.y, 163), wig = Math.sin(time * 2.6 + sd * 6.28) * 0.8;
  blobShadow(sx, sy + 1, 15, 5, 0.75);
  ell(sx, sy - 1, 13, 4.4, 'rgba(100,80,50,.25)');
  // 六条腿
  ctx.strokeStyle = '#1e1810'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  ctx.beginPath();
  for (const [dx, s] of [[-4, -1], [0, -1], [5, -1]]) { ctx.moveTo(sx + dx, sy - 6); ctx.lineTo(sx + dx + s * 7, sy - 9 - dx * 0.4); ctx.lineTo(sx + dx + s * 8, sy - 2); }
  for (const [dx, s] of [[-4, 1], [0, 1], [5, 1]]) { ctx.moveTo(sx + dx, sy - 6); ctx.lineTo(sx + dx + s * 7, sy - 9 - dx * 0.4); ctx.lineTo(sx + dx + s * 8, sy - 2); }
  ctx.stroke();
  // 鞘翅（深红褐，油亮）
  ell(sx + 3, sy - 9, 11.4, 8.4, '#5a2d1a', OUT, 2.2);
  ell(sx + 1, sy - 12, 7.4, 4.2, 'rgba(196,120,74,.55)');
  ell(sx + 6, sy - 7.6, 4.6, 2.2, 'rgba(255,180,120,.32)');
  line(sx + 3, sy - 17, sx + 4, sy - 1.4, 'rgba(36,16,8,.75)', 1.5);
  // 前胸背板 + 头
  ell(sx - 7, sy - 10, 6.4, 6.6, '#3a1e12', OUT, 2);
  ell(sx - 8.4, sy - 12, 3, 2, 'rgba(170,104,66,.5)');
  ell(sx - 12, sy - 9, 4.6, 4.2, '#2c1810', OUT, 1.9);
  // 独角（Y 形分叉）
  ctx.strokeStyle = OUT; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(sx - 13, sy - 11); ctx.quadraticCurveTo(sx - 20, sy - 19, sx - 24 + wig, sy - 21); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(sx - 13, sy - 11); ctx.quadraticCurveTo(sx - 20, sy - 19, sx - 24 + wig, sy - 21); ctx.strokeStyle = '#4a2a18'; ctx.lineWidth = 2; ctx.stroke();
  ctx.strokeStyle = '#3a2214'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(sx - 24 + wig, sy - 21); ctx.lineTo(sx - 27 + wig, sy - 25); ctx.moveTo(sx - 24 + wig, sy - 21); ctx.lineTo(sx - 21.6 + wig, sy - 25.6); ctx.stroke();
  circ(sx - 13.4, sy - 9.8, 0.9, '#0e0a06');
};

OBJ_PAINTERS['ant'] = function (o, sx, sy, time, seed) {
  blobShadow(sx, sy + 1, 16, 5, 0.7);
  // 松散的沙土堆（圆丘，带碎土粒）
  ell(sx, sy - 2.4, 17, 8.4, '#b89a6c', OUT, 2.1);
  ell(sx - 1, sy - 5.4, 12.4, 5.6, '#cdb184');
  ell(sx - 4, sy - 8, 6.4, 2.6, '#e0c89c');
  for (const [dx, dy, r] of [[-12, -1.4, 1.8], [-8, 1.4, 1.4], [10, 0.6, 1.8], [13, -2, 1.4], [5, 2.2, 1.4]]) circ(sx + dx, sy + dy, r, '#a5875a', OUT, 1.2);
  // 丘顶的洞口
  ell(sx + 1, sy - 9.6, 4.2, 2.4, o.avail ? '#3a2a1a' : '#7a6446', OUT, 1.6);
  ell(sx + 1.6, sy - 10, 2.2, 1.1, '#1c140c');
  if (o.avail) {
    // 一队蚂蚁沿着土堆爬行
    for (let i = 0; i < 5; i++) {
      const u = ((time * 0.16 + i * 0.2 + seed * 0.05) % 1);
      const ax = sx - 20 + u * 42, ay = sy + 2 - Math.sin(u * 3.14) * 15 + Math.sin(time * 8 + i) * 0.4;
      circ(ax, ay, 1.5, '#221810'); circ(ax - 2, ay + 0.2, 1.1, '#221810'); circ(ax + 1.8, ay - 0.2, 1.2, '#221810');
      ctx.strokeStyle = '#221810'; ctx.lineWidth = 0.9;
      ctx.beginPath(); for (const k of [-1, 1]) { ctx.moveTo(ax + k, ay); ctx.lineTo(ax + k + 1.4, ay + 1.6); ctx.moveTo(ax - k, ay); ctx.lineTo(ax - k - 1.4, ay + 1.6); } ctx.stroke();
    }
  }
};

OBJ_PAINTERS['hermit'] = function (o, sx, sy, time, seed) {
  const sd = hash2(o.x, o.y, 173), peek = Math.sin(time * 2.2 + sd * 6.28) * 1.4;
  blobShadow(sx, sy + 1, 14, 4.8, 0.75);
  // 螺壳（螺旋纹）
  ctx.save(); ctx.translate(sx + 2, sy - 8); ctx.rotate(0.25);
  ell(0, 0, 11.4, 9.4, '#d9b98a', OUT, 2.2);
  ell(-2, -2.4, 6.4, 4.2, '#efd6ac');
  ctx.strokeStyle = 'rgba(120,80,40,.75)'; ctx.lineWidth = 1.7;
  ctx.beginPath();
  for (let i = 0; i < 3; i++) ctx.ellipse(-1 + i * 1.4, 0.6 - i * 0.6, 10 - i * 2.8, 8.2 - i * 2.4, 0.1, 0.3, 5.6);
  ctx.stroke();
  ell(4.4, 3.2, 3.6, 3, '#6d5236', OUT, 1.6);
  ctx.restore();
  // 探出来的头、眼柄和红色小脚
  const hx = sx - 9.4, hy = sy - 9 + peek * 0.4;
  for (const [dx, len] of [[-2, 8], [0, 10], [2, 8]]) { line(sx - 5 + dx, sy - 5, sx - 8 + dx * 1.4 + peek * 0.5, sy - 4 + len * 0.3, OUT, 4); line(sx - 5 + dx, sy - 5, sx - 8 + dx * 1.4 + peek * 0.5, sy - 4 + len * 0.3, '#e0683c', 2.2); }
  ell(hx, hy, 5.2, 4.4, '#e8804a', OUT, 1.9);
  line(hx - 2, hy - 3.4, hx - 4, hy - 8.4, '#b0502e', 1.9); line(hx + 1.6, hy - 3.4, hx + 1.4, hy - 8.6, '#b0502e', 1.9);
  for (const [ex, ey] of [[hx - 4, hy - 9.4], [hx + 1.4, hy - 9.6]]) { circ(ex, ey, 2, '#f6f2e6', OUT, 1.2); circ(ex, ey, 1, '#1d1a12'); }
  // 小螯
  ctx.strokeStyle = OUT; ctx.lineWidth = 4; ctx.strokeStyle = '#d8603a';
};

OBJ_PAINTERS['starfish'] = function (o, sx, sy, time, seed) {
  const sd = hash2(o.x, o.y, 179);
  blobShadow(sx, sy + 1, 13, 4.6, 0.75);
  ell(sx, sy, 14, 4.8, 'rgba(86,146,158,.35)');
  const urchinStyle = sd > 0.55;
  // 五角海星（不规则一点更自然）
  const R = 15, r = 6.2;
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5 + (sd - 0.5) * 0.2;
    const rr = i % 2 === 0 ? R * (0.86 + hash2(i, Math.round(sd * 97), 5) * 0.24) : r;
    pts.push([Math.cos(a) * rr, Math.sin(a) * rr * 0.62]);
  }
  ell(sx, sy - 6.4, 13, 8, urchinStyle ? '#7a5d8a' : '#e0623c', OUT, 2.2);
  const pts0 = pts.map(([x, y]) => [sx + x, sy - 6.4 + y]).map(([x, y], i) => [x, y]);
  // 用圆润边缘模拟：先描 5 条腕
  ctx.save(); ctx.translate(sx, sy - 6.4);
  for (let k = 0; k < 5; k++) {
    const a = -Math.PI / 2 + k * Math.PI * 0.4 + (sd - 0.5) * 0.18;
    const len = R * (0.86 + hash2(k, Math.round(sd * 97), 5) * 0.22);
    const ex = Math.cos(a) * len, ey = Math.sin(a) * len * 0.66;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(ex, ey);
    ctx.strokeStyle = OUT; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(ex, ey);
    ctx.strokeStyle = urchinStyle ? '#b08cc8' : '#ef7a4a'; ctx.lineWidth = 6.2; ctx.lineCap = 'round'; ctx.stroke();
    // 管足小点
    for (let j = 1; j <= 3; j++) circ(ex * j / 4, ey * j / 4, 1, urchinStyle ? 'rgba(230,200,250,.55)' : 'rgba(255,214,150,.75)');
  }
  ell(0, -0.6, 6.4, 4.8, urchinStyle ? '#9472aa' : '#f08a54');
  ell(-1.6, -2, 3, 1.6, 'rgba(255,240,210,.55)');
  ctx.restore();
};

OBJ_PAINTERS['urchin'] = function (o, sx, sy, time, seed) {
  const sd = hash2(o.x, o.y, 181), sw = Math.sin(time * 0.9 + sd * 6.28) * 0.05;
  blobShadow(sx, sy + 1, 14, 4.8, 0.75);
  ell(sx, sy, 15, 5, 'rgba(86,146,158,.36)');
  ctx.save(); ctx.translate(sx, sy - 8.4); ctx.rotate(sw);
  // 放射刺
  ctx.strokeStyle = OUT; ctx.lineWidth = 2.1; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * 6.2832, len = 13.4 + (i % 2) * 2.4;
    ctx.moveTo(Math.cos(a) * 6, Math.sin(a) * 5.4); ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len * 0.88);
  }
  ctx.stroke();
  ctx.strokeStyle = '#5c3a7a'; ctx.lineWidth = 1.1;
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * 6.2832, len = 12 + (i % 2) * 2.2;
    ctx.moveTo(Math.cos(a) * 5.6, Math.sin(a) * 5); ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len * 0.86);
  }
  ctx.stroke();
  // 球体
  ell(0, 0, 8.6, 7.4, '#4a2c62', OUT, 2.2);
  ell(-2.4, -2.6, 4.4, 3, 'rgba(160,120,196,.55)');
  ell(2.6, 1.6, 3, 1.6, 'rgba(24,12,38,.5)');
  ctx.restore();
};

OBJ_PAINTERS['seaweed'] = function (o, sx, sy, time, seed) {
  const sd = hash2(o.x, o.y, 191), sw = Math.sin(time * 1.2 + sd * 6.28) * 1.4;
  blobShadow(sx, sy + 1, 16, 5, 0.6);
  ell(sx, sy, 16, 5, 'rgba(86,146,158,.3)');
  // 石莼：鲜绿、边缘起皱的薄片
  ctx.beginPath();
  const rr = [14, 12, 16, 11, 15, 12, 15, 11];
  for (let i = 0; i <= 12; i++) {
    const a = i / 12 * 6.2832, r = rr[i % 8] * (0.86 + hash2(i, Math.round(sd * 51), 3) * 0.26);
    const x = sx + Math.cos(a) * r + sw, y = sy - 2 + Math.sin(a) * r * 0.36;
    if (i === 0) ctx.moveTo(x, y); else ctx.quadraticCurveTo(sx + Math.cos(a - 0.24) * r * 1.06 + sw, sy - 2 + Math.sin(a - 0.24) * r * 0.4, x, y);
  }
  ctx.closePath(); ctx.fillStyle = '#5db04a'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.1; ctx.lineJoin = 'round'; ctx.stroke();
  // 褶皱与亮面
  ell(sx - 4 + sw, sy - 3.6, 7, 2.4, 'rgba(170,228,130,.65)');
  ell(sx + 6 + sw, sy - 1.6, 4.6, 1.8, 'rgba(46,110,44,.45)');
  ctx.strokeStyle = 'rgba(30,86,36,.55)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(sx - 9 + sw, sy - 2.4); ctx.quadraticCurveTo(sx, sy - 5, sx + 9 + sw, sy - 2); ctx.stroke();
  circ(sx + 13, sy - 8, 1.3, 'rgba(225,245,250,.6)');
};

OBJ_PAINTERS['sargassum'] = function (o, sx, sy, time, seed) {
  const sd = hash2(o.x, o.y, 193), sw = Math.sin(time * 1.1 + sd * 6.28) * 1.2;
  blobShadow(sx, sy + 1, 18, 5.4, 0.65);
  ell(sx, sy, 17, 5, 'rgba(86,146,158,.28)');
  // 马尾藻：细长的金褐色藻枝 + 小叶片 + 圆鼓鼓的气囊
  const branch = (x0, y0, ang, len, col) => {
    const mx = x0 + Math.cos(ang) * len * 0.5 + sw, my = y0 + Math.sin(ang) * len * 0.5 - 3;
    const ex = x0 + Math.cos(ang) * len + sw * 1.2, ey = y0 + Math.sin(ang) * len * 0.5;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(mx, my, ex, ey);
    ctx.strokeStyle = OUT; ctx.lineWidth = 3.8; ctx.lineCap = 'round'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(mx, my, ex, ey);
    ctx.strokeStyle = col; ctx.lineWidth = 1.8; ctx.stroke();
    for (let i = 1; i <= 4; i++) {
      const u = i / 5;
      const px = (1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * mx + u * u * ex;
      const py = (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * my + u * u * ey;
      const sgn = i % 2 ? 1 : -1;
      // 细叶
      ctx.save(); ctx.translate(px + sgn * 3.4, py - 1.6); ctx.rotate(sgn * -0.5);
      ell(0, 0, 4.6, 1.5, '#a8863a', OUT, 1.2);
      ctx.restore();
      // 气囊（小圆球，带高光）
      if (i % 2 === 1) { circ(px - sgn * 2.2, py + 1.8, 2.1, '#e6c766', OUT, 1.3); circ(px - sgn * 2.2 - 0.7, py + 1.1, 0.7, 'rgba(255,250,220,.85)'); }
    }
  };
  branch(sx - 12, sy - 1, 2.62, 20, '#96762f'); branch(sx + 2, sy - 1, 1.62, 27, '#a8863a');
  branch(sx + 11, sy - 1, 0.62, 20, '#96762f'); branch(sx - 2, sy - 2, 1.15, 15, '#b8943e');
  circ(sx + 15, sy - 8, 1.3, 'rgba(225,245,250,.6)');
};
