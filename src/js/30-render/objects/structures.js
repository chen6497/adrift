/* 建筑与设施：营火 / 窝棚 / 洞穴与洞居 / 泥灶 / 竹屋 / 竹槽 / 晒盐池 / 风干架 / 鱼笼 / 套索 / 湿泥坑 */
OBJ_PAINTERS['mudpit'] = function (o, sx, sy, time, seed) {
  ell(sx, sy + 1, 24, 11, '#4a3a28', OUT, 1.8);
  ell(sx, sy + 0.6, 20, 8.6, o.avail ? '#6b563b' : '#54402c', OUT, 1.4);
  ell(sx - 4, sy - 1.4, 11, 3.6, 'rgba(160,196,214,.32)');
  if (o.avail) {
    ell(sx + 6, sy + 2, 6.4, 2.4, 'rgba(170,205,220,.25)');
    const rp = (time * 0.5 + seed * 0.1) % 1;
    ell(sx - 2, sy - 1, 3 + rp * 5, 1.2 + rp * 1.8, null, `rgba(210,235,245,${0.4 * (1 - rp)})`, 1.1);
  }
  // 泥堆和脚印
  for (const [dx, dy, r] of [[-17, 4, 4.4], [16, -2, 3.8], [12, 5, 3.2]]) { ell(sx + dx, sy + dy, r, r * 0.6, '#7a6446', OUT, 1.4); ell(sx + dx - 1, sy + dy - 0.8, r * 0.4, r * 0.22, 'rgba(200,175,130,.4)'); }
};

OBJ_PAINTERS['spout'] = function (o, sx, sy, time, seed) {
  blobShadow(sx, sy + 2, 22, 8);
  // 支架：两根分叉竹桩
  for (const dx of [-15, 8]) {
    line(sx + dx, sy + 1, sx + dx + 1, sy - 24, OUT, 6.2); line(sx + dx, sy + 1, sx + dx + 1, sy - 24, '#a8cf63', 3.6);
    line(sx + dx - 2.6, sy - 12, sx + dx + 3.6, sy - 12, '#86ad4b', 1.4);
  }
  // 竹槽（斜架，从水塘一侧引过来）
  const ax = sx - 24, ay = sy - 40, bx = sx + 16, by = sy - 21;
  line(ax, ay, bx, by, OUT, 9.4); line(ax, ay, bx, by, '#9cc45a', 5.8); line(ax, ay - 1.4, bx, by - 1.4, '#cfe694', 1.5);
  for (let i = 1; i <= 3; i++) { const k = i / 4; line(ax + (bx - ax) * k - 3, ay + (by - ay) * k - 3, ax + (bx - ax) * k + 3, ay + (by - ay) * k + 3, 'rgba(40,70,24,.55)', 1.5); }
  // 槽口
  ell(bx, by, 6.4, 4.6, '#d9e8a8', OUT, 1.8); ell(bx, by, 4.2, 2.8, '#3f6d7a');
  // 水流
  const wob = Math.sin(time * 6 + seed) * 1.2;
  ctx.beginPath(); ctx.moveTo(bx, by + 1.4); ctx.quadraticCurveTo(bx + 4 + wob, by + 10, bx - 1 + wob * 0.6, sy - 3);
  ctx.strokeStyle = 'rgba(120,205,235,.85)'; ctx.lineWidth = 4.4; ctx.lineCap = 'round'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(bx, by + 1.4); ctx.quadraticCurveTo(bx + 4 + wob, by + 10, bx - 1 + wob * 0.6, sy - 3);
  ctx.strokeStyle = 'rgba(235,252,255,.8)'; ctx.lineWidth = 1.4; ctx.stroke();
  // 接水竹盆
  ell(sx + 2, sy, 13, 5.6, '#8fb556', OUT, 1.9); ell(sx + 2, sy - 0.4, 10.4, 4.1, '#3f8fa8', '#25596c', 1.2);
  ell(sx + 0, sy - 1.2, 5, 1.3, 'rgba(230,250,255,.5)');
  const rp = (time * 1.1 + seed * 0.2) % 1;
  ell(sx - 1, sy - 0.6, 2 + rp * 8, 0.9 + rp * 2.8, null, `rgba(225,248,255,${0.55 * (1 - rp)})`, 1.2);
};

OBJ_PAINTERS['saltpan'] = function (o, sx, sy, time, seed) {
  // 泥埂盐池
  ell(sx, sy + 1, 28, 12.6, '#8a7355', OUT, 2.2);
  ell(sx, sy + 0.6, 24.5, 10, '#a58a66', OUT, 1.4);
  ell(sx, sy, 20.5, 8.2, o.ready ? '#efeade' : '#3f8ea6', OUT, 1.6);
  if (o.ready) {
    // 析出的白盐
    ell(sx - 2, sy - 0.8, 16, 5.6, '#fbf8ee');
    for (let i = 0; i < 12; i++) { const h1 = hash2(i, seed, 3), h2 = hash2(seed, i, 5); ell(sx + (h1 - 0.5) * 30, sy + (h2 - 0.5) * 10, 1.5, 0.9, 'rgba(150,150,160,.5)'); }
    ell(sx - 6, sy - 3, 7, 2.2, 'rgba(255,255,255,.85)');
    ell(sx + 8, sy + 2.6, 5.4, 2.4, '#ffffff', OUT, 1.2); // 盐堆
  } else {
    ell(sx - 3, sy - 1, 15, 4.4, '#5aa9c2');
    ell(sx - 6, sy - 2, 7, 1.8, 'rgba(230,250,255,.5)');
    const sp = Math.sin(time * 2.2 + seed) * 0.5 + 0.5;
    ell(sx + 6, sy + 1.4, 4 * sp + 1.5, 1.1 * sp + 0.4, `rgba(255,255,255,${0.35 + 0.4 * sp})`);
    // 日晒进度条
    const pr = clamp((o.prog || 0) / 420, 0, 1);
    if (pr > 0.03) {
      const bw = 34, bx = sx - bw / 2, by = sy - 30;
      ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(bx - 1.5, by - 1.5, bw + 3, 6.5);
      ctx.fillStyle = '#2a2a2a'; ctx.fillRect(bx, by, bw, 3.5);
      ctx.fillStyle = '#f4f1e4'; ctx.fillRect(bx, by, bw * pr, 3.5);
    }
  }
  // 竹片压边
  for (const [x1, y1, x2, y2] of [[-25, -2, -16, -8], [25, -2, 16, -8], [-24, 4, -14, 9], [24, 4, 14, 9]]) {
    line(sx + x1, sy + y1, sx + x2, sy + y2, OUT, 4.6); line(sx + x1, sy + y1, sx + x2, sy + y2, '#a8cf63', 2.4);
  }
};

OBJ_PAINTERS['stove'] = function (o, sx, sy, time, seed) {
  blobShadow(sx, sy + 3, 24, 9);
  // 泥灶身（圆顶）
  ctx.beginPath();
  ctx.moveTo(sx - 18, sy); ctx.quadraticCurveTo(sx - 17, sy - 26, sx - 7, sy - 32);
  ctx.quadraticCurveTo(sx + 1, sy - 36, sx + 8, sy - 32); ctx.quadraticCurveTo(sx + 17, sy - 26, sx + 18, sy);
  ctx.closePath();
  ctx.fillStyle = '#a8764f'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.6; ctx.stroke();
  // 受光 / 背光 / 裂纹 / 草筋
  ctx.beginPath(); ctx.moveTo(sx - 15, sy - 2); ctx.quadraticCurveTo(sx - 14, sy - 22, sx - 6, sy - 29); ctx.quadraticCurveTo(sx - 3, sy - 30, sx - 2, sy - 27); ctx.quadraticCurveTo(sx - 10, sy - 20, sx - 10, sy - 2); ctx.closePath();
  ctx.fillStyle = 'rgba(226,180,130,.5)'; ctx.fill();
  ctx.beginPath(); ctx.moveTo(sx + 7, sy - 2); ctx.quadraticCurveTo(sx + 9, sy - 22, sx + 4, sy - 32); ctx.quadraticCurveTo(sx + 12, sy - 29, sx + 16, sy - 2); ctx.closePath();
  ctx.fillStyle = 'rgba(110,70,40,.45)'; ctx.fill();
  line(sx - 11, sy - 20, sx - 5, sy - 14, 'rgba(80,48,24,.6)', 1.3); line(sx + 12, sy - 12, sx + 7, sy - 8, 'rgba(80,48,24,.5)', 1.2);
  for (let i = 0; i < 5; i++) line(sx - 13 + i * 6.4, sy - 5 - (i % 2) * 2, sx - 10.6 + i * 6.4, sy - 4 - (i % 2) * 2, 'rgba(210,180,120,.5)', 1.1);
  // 灶口
  ctx.beginPath(); ctx.moveTo(sx - 8.6, sy + 0.4); ctx.quadraticCurveTo(sx - 8.6, sy - 14, sx, sy - 15.4); ctx.quadraticCurveTo(sx + 8.6, sy - 14, sx + 8.6, sy + 0.4); ctx.closePath();
  ctx.fillStyle = 'rgba(255,140,50,.85)'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.2; ctx.stroke();
  if (o.lit) {
    ell(sx, sy - 2, 7.4, 3, 'rgba(255,200,100,.8)');
    drawFlame(sx, sy - 2.6, time, 0.56);
    for (let i = 0; i < 3; i++) { const ph = ((time * 1.2 + i * 0.41 + seed * 0.1) % 1); circ(sx + Math.sin(time * 4 + i * 2.3) * 5, sy - 20 - ph * 26, 1.4 * (1 - ph * 0.6), `rgba(255,${170 - ph * 60 | 0},60,${0.8 * (1 - ph)})`); }
    // 青烟
    for (let i = 0; i < 3; i++) {
      const ph = ((time * 0.35 + i * 0.33) % 1);
      circ(sx + 2 + Math.sin(time * 1.6 + i * 2) * 5 + ph * 6, sy - 36 - ph * 26, 3 + ph * 6, `rgba(210,215,220,${0.20 * (1 - ph)})`);
    }
  } else {
    ell(sx, sy - 3, 5.4, 2.2, '#241812');
    line(sx - 4, sy - 6, sx + 3, sy - 2.6, '#4a3020', 1.8);
  }
  // 灶顶烟囱口
  ell(sx + 2, sy - 34, 5.2, 2.4, '#7a5236', OUT, 1.8); ell(sx + 2, sy - 34.6, 2.8, 1.2, '#2b1a10');
  if (o.lit || o.fuel < 100) {
    const bw = 36, bx = sx - bw / 2, by = sy - 50;
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(bx - 1.5, by - 1.5, bw + 3, 7);
    ctx.fillStyle = '#2a2a2a'; ctx.fillRect(bx, by, bw, 4);
    ctx.fillStyle = o.fuel > 30 ? '#ffb347' : '#e76f51'; ctx.fillRect(bx, by, bw * clamp(o.fuel / 100, 0, 1), 4);
  }
};

OBJ_PAINTERS['rack'] = function (o, sx, sy, time, seed) {
  blobShadow(sx, sy + 3, 27, 9);
  // 竹竿人字架
  const pole = (x1, y1, x2, y2) => { line(x1, y1, x2, y2, OUT, 6.2); line(x1, y1, x2, y2, '#a8cf63', 3.6); line(x1, y1 - 1, x2, y2 - 1, '#cfe694', 1.1); };
  pole(sx - 17, sy, sx - 8, sy - 48); pole(sx - 5, sy, sx - 14, sy - 46);
  pole(sx + 17, sy, sx + 8, sy - 48); pole(sx + 5, sy, sx + 14, sy - 46);
  pole(sx - 20, sy - 44, sx + 20, sy - 44);
  for (const dx of [-14, 14]) { line(sx + dx - 2.4, sy - 20, sx + dx + 2.4, sy - 20, '#86ad4b', 1.4); line(sx + dx - 1.4, sy - 32, sx + dx + 1.6, sy - 32, '#86ad4b', 1.3); }
  // 交叉处藤绳
  for (const dx of [-11, 11]) { line(sx + dx - 3, sy - 45, sx + dx + 3, sy - 42, '#c9b06c', 2.2); line(sx + dx + 3, sy - 45, sx + dx - 3, sy - 42, '#c9b06c', 2.2); }
  if (o.slot) {
    const ready = G && G.gm >= (o.readyAt || 0);
    const sway = Math.sin(time * 1.3 + seed) * 1.6;
    for (const dx of [-5, 5]) {
      const fx = sx + dx + sway * 0.4, fy = sy - 31;
      line(fx, sy - 44, fx, fy - 8, '#d9d2b8', 1.4);
      ctx.save(); ctx.translate(fx, fy); ctx.rotate(dx < 0 ? 0.16 : -0.14);
      ell(0, 0, 8.6, 4.2, ready ? '#e3b266' : '#cfc3a4', OUT, 1.7);
      poly([[-7, 0], [-13, -3.8], [-12, 0], [-13, 3.6]], ready ? '#cf9a4c' : '#b9ae92', OUT, 1.4);
      ctx.beginPath(); ctx.arc(1, 0, 3.4, -1.1, 1.1); ctx.strokeStyle = ready ? 'rgba(150,96,36,.6)' : 'rgba(120,110,90,.5)'; ctx.lineWidth = 1.3; ctx.stroke();
      circ(5.4, -1.2, 1.1, '#2a1d13');
      ell(-1.4, -1.8, 4, 1.1, 'rgba(255,245,220,.4)');
      ctx.restore();
    }
  }
};

OBJ_PAINTERS['trap'] = function (o, sx, sy, time, seed) {
  // 水波
  ell(sx, sy + 0.5, 22, 8.6, null, 'rgba(225,248,255,.42)', 1.7);
  ell(sx, sy + 0.5, 26, 10.6, null, `rgba(225,248,255,${0.18 + 0.1 * Math.sin(time * 1.8 + seed)})`, 1.3);
  const bob = Math.sin(time * 1.7 + seed) * 1.4 + (o.catch ? Math.sin(time * 7) * 1.2 : 0);
  // 笼身（竹编）
  ell(sx, sy - 7 + bob, 15, 11.4, '#c9a86a', OUT, 2.3);
  ell(sx, sy - 7 + bob, 12.4, 8.8, 'rgba(0,0,0,0)');
  ctx.save(); ctx.beginPath(); ctx.ellipse(sx, sy - 7 + bob, 15, 11.4, 0, 0, 6.2832); ctx.clip();
  for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(sx + i * 6, sy - 19 + bob); ctx.quadraticCurveTo(sx + i * 7.4, sy - 7 + bob, sx + i * 6, sy + 6 + bob); ctx.strokeStyle = 'rgba(90,62,28,.55)'; ctx.lineWidth = 1.5; ctx.stroke(); }
  for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.ellipse(sx, sy - 7 + bob + i * 5.4, 15, 4.4, 0, 0, Math.PI); ctx.strokeStyle = 'rgba(90,62,28,.5)'; ctx.lineWidth = 1.4; ctx.stroke(); }
  ell(sx - 4, sy - 12 + bob, 6.4, 2.4, 'rgba(255,240,200,.4)');
  ctx.restore();
  // 进口
  ell(sx - 12.4, sy - 6.4 + bob, 4.6, 4.2, '#3a2a18', OUT, 1.6);
  ell(sx - 11.4, sy - 6.4 + bob, 2.6, 2.2, '#2a1c10');
  if (o.catch) {
    // 笼里的尾巴 / 鱼
    ctx.save(); ctx.translate(sx + 9, sy - 10 + bob); ctx.rotate(Math.sin(time * 6 + seed) * 0.25 - 0.4);
    ell(0, 0, 6.6, 3, o.catch === 'crab' ? '#d64f35' : o.catch === 'shrimp' ? '#f08a6c' : '#a9d0e2', OUT, 1.5);
    poly([[5, 0], [11, -3.6], [10, 0], [11.4, 3.6]], o.catch === 'crab' ? '#d64f35' : o.catch === 'shrimp' ? '#f08a6c' : '#8fb4c4', OUT, 1.3);
    ctx.restore();
    circ(sx, sy - 27 + bob, 2.4, '#e9c46a', OUT, 1.1);
  }
};

OBJ_PAINTERS['snare'] = function (o, sx, sy, time, seed) {
  ell(sx, sy + 1.5, 17, 7.4, 'rgba(88,66,36,.28)');
  const pegX = sx + 15, pegY = sy - 2;
  // 弹性小树苗（弯着）
  ctx.beginPath(); ctx.moveTo(pegX, pegY); ctx.quadraticCurveTo(pegX + 9, sy - 26, sx + 4, sy - 30);
  ctx.strokeStyle = OUT; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(pegX, pegY); ctx.quadraticCurveTo(pegX + 9, sy - 26, sx + 4, sy - 30);
  ctx.strokeStyle = '#7a5a34'; ctx.lineWidth = 2.6; ctx.stroke();
  line(sx + 4, sy - 30, sx + 10, sy - 34, '#5c9a3f', 2.4);
  // 木桩
  line(pegX, pegY, pegX + 1.6, pegY - 11, OUT, 5); line(pegX, pegY, pegX + 1.6, pegY - 11, '#7a5a34', 2.6);
  // 套索
  ctx.save(); ctx.beginPath(); ctx.ellipse(sx - 2, sy - 1.6, 12, 5.6, 0, 0, 6.2832);
  ctx.strokeStyle = OUT; ctx.lineWidth = 4.6; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(sx - 2, sy - 1.6, 12, 5.6, 0, 0, 6.2832);
  ctx.strokeStyle = '#d2b87a'; ctx.lineWidth = 2.2; ctx.stroke();
  ctx.restore();
  // 绳从套圈连到树苗尖
  ctx.beginPath(); ctx.moveTo(sx + 4, sy - 30); ctx.quadraticCurveTo(sx + 8, sy - 16, sx + 10, sy - 1);
  ctx.strokeStyle = '#c9b06c'; ctx.lineWidth = 1.5; ctx.stroke();
  if (o.catch) {
    // 套住的野兔
    const bx = sx - 3, by = sy - 7.6;
    ell(bx, by, 7.4, 5.4, '#c7b194', OUT, 1.8);
    ell(bx - 1.6, by + 0.8, 4.4, 3, '#e4d6bf');
    circ(bx - 6.4, by - 3.2, 3.8, '#c7b194', OUT, 1.7);
    ctx.save(); ctx.translate(bx - 7, by - 7); ctx.rotate(-0.35); ell(0, 0, 1.9, 5.4, '#c7b194', OUT, 1.5); ell(0.6, -0.6, 0.8, 3.6, '#e8b7b0'); ctx.restore();
    ctx.save(); ctx.translate(bx - 4.4, by - 7.6); ctx.rotate(-0.1); ell(0, 0, 1.9, 5.2, '#c7b194', OUT, 1.5); ell(0.6, -0.6, 0.8, 3.4, '#e8b7b0'); ctx.restore();
    circ(bx - 7.8, by - 3.4, 0.9, '#231a12');
    circ(bx + 5.4, by + 2.4, 2.3, '#f4ede0', OUT, 1.2);
  }
};

/* 庇护所耐久条：只有掉过耐久才显示，绿 → 橙 → 红 */
function drawShelterDurBar(o, sx, topY) {
  if (!o.maxDur || !isFinite(o.maxDur) || o.dur >= o.maxDur - 0.5) return;
  const k = clamp(o.dur / o.maxDur, 0, 1), bw = 46, bx = sx - bw / 2, by = topY;
  ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(bx - 1.5, by - 1.5, bw + 3, 8);
  ctx.fillStyle = '#2a2a2a'; ctx.fillRect(bx, by, bw, 5);
  ctx.fillStyle = k > 0.5 ? '#8bc34a' : k > 0.25 ? '#e6a23c' : '#e76f51';
  ctx.fillRect(bx, by, bw * k, 5);
  ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 1; ctx.strokeRect(bx - 0.5, by - 0.5, bw + 1, 6);
}

OBJ_PAINTERS['bamhouse'] = function (o, sx, sy, time, seed) {
  blobShadow(sx, sy + 5, 50, 15);
  // 左墙（背光）
  poly([[sx - 40, sy - 2], [sx - 40, sy - 46], [sx - 24, sy - 58], [sx - 24, sy - 10]], '#8a6a48', OUT, 2.5);
  // 正面土墙
  poly([[sx - 24, sy - 10], [sx - 24, sy - 58], [sx + 26, sy - 58], [sx + 26, sy - 6]], '#d2b184', OUT, 2.5);
  // 右墙（背光）
  poly([[sx + 26, sy - 58], [sx + 40, sy - 46], [sx + 40, sy - 2], [sx + 26, sy - 6]], '#a4815a', OUT, 2.5);
  // 土墙纹理：抹泥痕、草筋、裂纹
  ctx.save(); ctx.beginPath(); ctx.moveTo(sx - 24, sy - 10); ctx.lineTo(sx - 24, sy - 58); ctx.lineTo(sx + 26, sy - 58); ctx.lineTo(sx + 26, sy - 6); ctx.closePath(); ctx.clip();
  ctx.fillStyle = 'rgba(255,236,200,.35)'; ctx.fillRect(sx - 24, sy - 58, 50, 12);
  ctx.fillStyle = 'rgba(130,96,54,.30)'; ctx.fillRect(sx - 24, sy - 22, 50, 16);
  for (let i = 0; i < 6; i++) line(sx - 22 + i * 9, sy - 46 + (i % 2) * 3, sx - 16 + i * 9, sy - 44 + (i % 2) * 3, 'rgba(220,190,130,.5)', 1.2);
  line(sx - 14, sy - 34, sx - 8, sy - 29, 'rgba(96,66,34,.55)', 1.3); line(sx + 14, sy - 20, sx + 20, sy - 26, 'rgba(96,66,34,.45)', 1.3);
  line(sx + 8, sy - 44, sx + 12, sy - 38, 'rgba(96,66,34,.4)', 1.2);
  ctx.restore();
  // 竹骨：四角立柱 + 横梁
  const bam = (x1, y1, x2, y2, w) => { line(x1, y1, x2, y2, OUT, (w || 3.4) + 2.8); line(x1, y1, x2, y2, '#a8cf63', w || 3.4); line(x1 - 1, y1, x2 - 1, y2, 'rgba(214,236,160,.7)', 1); };
  bam(sx - 24, sy - 10, sx - 24, sy - 58); bam(sx + 26, sy - 6, sx + 26, sy - 58); bam(sx - 40, sy - 2, sx - 40, sy - 46, 3); bam(sx + 40, sy - 2, sx + 40, sy - 46, 3);
  bam(sx - 24, sy - 32, sx + 26, sy - 32, 2.6);
  for (const [nx, ny] of [[sx - 24, sy - 44], [sx - 24, sy - 24], [sx + 26, sy - 44], [sx + 26, sy - 22]]) line(nx - 2.4, ny, nx + 2.4, ny, 'rgba(60,92,36,.7)', 1.5);
  // 门洞
  ctx.beginPath(); ctx.moveTo(sx - 6, sy - 10.4); ctx.lineTo(sx - 6, sy - 36); ctx.quadraticCurveTo(sx - 6, sy - 41, sx, sy - 41.4); ctx.quadraticCurveTo(sx + 6, sy - 41, sx + 6, sy - 36); ctx.lineTo(sx + 6, sy - 8); ctx.closePath();
  ctx.fillStyle = '#2a1c10'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.2; ctx.stroke();
  // 门口竹帘
  for (let i = 0; i < 3; i++) line(sx - 4 + i * 4, sy - 39 + Math.abs(i - 1) * 1.6, sx - 4 + i * 4 + 0.6, sy - 12, '#b39362', 1.8);
  // 茅草屋顶（两坡）
  poly([[sx - 48, sy - 46], [sx - 34, sy - 76], [sx + 30, sy - 76], [sx + 48, sy - 48], [sx + 26, sy - 52], [sx - 24, sy - 52]], '#b58c4a', OUT, 2.8);
  ctx.save(); ctx.beginPath(); ctx.moveTo(sx - 48, sy - 46); ctx.lineTo(sx - 34, sy - 76); ctx.lineTo(sx + 30, sy - 76); ctx.lineTo(sx + 48, sy - 48); ctx.lineTo(sx + 26, sy - 52); ctx.lineTo(sx - 24, sy - 52); ctx.closePath(); ctx.clip();
  for (let i = 0; i < 11; i++) {
    const t2 = i / 10;
    line(sx - 42 + i * 8.6, sy - 76, sx - 46 + i * 9.4, sy - 46, 'rgba(120,86,38,.55)', 1.6);
    line(sx - 40 + i * 8.6, sy - 76, sx - 43 + i * 9.2, sy - 50, 'rgba(232,200,130,.35)', 1.1);
  }
  ctx.fillStyle = 'rgba(255,228,160,.22)'; ctx.fillRect(sx - 48, sy - 76, 96, 12);
  ctx.fillStyle = 'rgba(60,40,18,.22)'; ctx.fillRect(sx - 48, sy - 54, 98, 8);
  ctx.restore();
  // 屋脊竹竿 + 绑绳
  bam(sx - 35, sy - 77, sx + 31, sy - 77, 3);
  for (const dx of [-20, -2, 16]) { line(sx + dx - 2, sy - 80, sx + dx + 2, sy - 74, '#c9b06c', 2); line(sx + dx + 2, sy - 80, sx + dx - 2, sy - 74, '#c9b06c', 2); }
  // 屋顶小烟囱（竹筒）
  bam(sx + 18, sy - 74, sx + 23, sy - 90, 3.2);
  ell(sx + 23.4, sy - 90.6, 3.8, 1.8, '#d9e8a8', OUT, 1.5); ell(sx + 23.4, sy - 90.6, 2, 0.9, '#3a2a18');
  // 门口挂的竹杯做装饰
  line(sx + 10, sy - 44, sx + 10, sy - 40, '#c9b06c', 1.6); ell(sx + 10, sy - 37.4, 2.8, 2.4, '#cfd98a', OUT, 1.3);
  drawShelterDurBar(o, sx, sy - 106);
};

/* Lv.4 石木屋：硬木为梁、石块砌墙、厚茅草 + 石板压顶，明显比竹屋更厚重 */
OBJ_PAINTERS['stonehouse'] = function (o, sx, sy, time, seed) {
  blobShadow(sx, sy + 6, 54, 16);
  // 左墙（背光石墙）
  poly([[sx - 44, sy - 2], [sx - 44, sy - 48], [sx - 26, sy - 62], [sx - 26, sy - 10]], '#77756c', OUT, 2.6);
  // 正面石墙
  poly([[sx - 26, sy - 10], [sx - 26, sy - 62], [sx + 28, sy - 62], [sx + 28, sy - 6]], '#a3a093', OUT, 2.6);
  // 右墙（背光）
  poly([[sx + 28, sy - 62], [sx + 44, sy - 48], [sx + 44, sy - 2], [sx + 28, sy - 6]], '#827f74', OUT, 2.6);
  // 正面石块砌缝 + 受光/阴影
  ctx.save(); ctx.beginPath(); ctx.moveTo(sx - 26, sy - 10); ctx.lineTo(sx - 26, sy - 62); ctx.lineTo(sx + 28, sy - 62); ctx.lineTo(sx + 28, sy - 6); ctx.closePath(); ctx.clip();
  ctx.fillStyle = 'rgba(255,244,214,.32)'; ctx.fillRect(sx - 26, sy - 62, 54, 12);
  ctx.fillStyle = 'rgba(70,66,56,.28)'; ctx.fillRect(sx - 26, sy - 24, 54, 18);
  for (let r = 0; r < 5; r++) {
    const y = sy - 56 + r * 10;
    line(sx - 26, y, sx + 28, y, 'rgba(76,72,62,.55)', 1.5);
    for (let c = 0; c < 4; c++) {
      const xx = sx - 22 + c * 13 + (r % 2 ? 6 : 0);
      line(xx, y, xx, y + 10, 'rgba(76,72,62,.45)', 1.2);
      if ((r + c) % 3 === 0) ell(xx + 6, y + 5, 2.2, 1.4, 'rgba(214,206,176,.22)');
    }
  }
  ctx.restore();
  // 硬木立柱与横梁（比竹竿粗，深棕带暖高光）
  const beam = (x1, y1, x2, y2, w) => {
    line(x1, y1, x2, y2, OUT, (w || 5) + 2.6);
    line(x1, y1, x2, y2, '#6b4a2c', w || 5);
    line(x1 - 1, y1 - 0.6, x2 - 1, y2 - 0.6, 'rgba(190,148,94,.6)', 1.4);
  };
  beam(sx - 26, sy - 10, sx - 26, sy - 62, 5.2); beam(sx + 28, sy - 6, sx + 28, sy - 62, 5.2);
  beam(sx - 44, sy - 2, sx - 44, sy - 48, 4.4); beam(sx + 44, sy - 2, sx + 44, sy - 48, 4.4);
  beam(sx - 26, sy - 44, sx + 28, sy - 44, 3.4); beam(sx - 44, sy - 48, sx - 26, sy - 62, 3.4); beam(sx + 28, sy - 62, sx + 44, sy - 48, 3.4);
  // 拱门（厚木门 + 石拱）
  ctx.beginPath(); ctx.moveTo(sx - 8, sy - 10.4); ctx.lineTo(sx - 8, sy - 38); ctx.quadraticCurveTo(sx - 8, sy - 45, sx, sy - 45.6); ctx.quadraticCurveTo(sx + 8, sy - 45, sx + 8, sy - 38); ctx.lineTo(sx + 8, sy - 8); ctx.closePath();
  ctx.fillStyle = '#231810'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.4; ctx.stroke();
  // 木门（半掩，留一道暗缝）
  poly([[sx - 6.6, sy - 11], [sx - 6.6, sy - 37], [sx - 1.6, sy - 42], [sx - 1.6, sy - 11]], '#7d5a36', OUT, 1.2);
  line(sx - 4.6, sy - 14, sx - 4.6, sy - 38, 'rgba(50,32,16,.55)', 1.2);
  circ(sx - 3, sy - 24, 1.2, '#d9b25c');
  // 门边暖光小窗
  ell(sx + 16, sy - 34, 6.4, 5.2, '#ffcf7a', OUT, 1.8); ell(sx + 16, sy - 34, 4.2, 3.3, '#ffe7ae');
  line(sx + 16, sy - 39, sx + 16, sy - 29, '#6b4a2c', 1.4); line(sx + 10.4, sy - 34, sx + 21.6, sy - 34, '#6b4a2c', 1.4);
  // 厚茅草屋顶 + 石板压边
  poly([[sx - 52, sy - 64], [sx - 36, sy - 96], [sx + 30, sy - 96], [sx + 52, sy - 66], [sx + 28, sy - 70], [sx - 26, sy - 68]], '#b08a4a', OUT, 2.8);
  ctx.save(); ctx.beginPath(); ctx.moveTo(sx - 52, sy - 64); ctx.lineTo(sx - 36, sy - 96); ctx.lineTo(sx + 30, sy - 96); ctx.lineTo(sx + 52, sy - 66); ctx.lineTo(sx + 28, sy - 70); ctx.lineTo(sx - 26, sy - 68); ctx.closePath(); ctx.clip();
  for (let i = 0; i < 12; i++) {
    line(sx - 46 + i * 8.2, sy - 96, sx - 50 + i * 8.8, sy - 64, 'rgba(108,76,32,.6)', 1.6);
    line(sx - 44 + i * 8.2, sy - 96, sx - 47 + i * 8.6, sy - 68, 'rgba(230,198,128,.35)', 1.1);
  }
  ctx.fillStyle = 'rgba(255,228,160,.22)'; ctx.fillRect(sx - 52, sy - 96, 104, 12);
  ctx.fillStyle = 'rgba(52,36,16,.24)'; ctx.fillRect(sx - 52, sy - 72, 108, 9);
  ctx.restore();
  // 屋顶上压着几块石板 + 硬木屋脊
  for (const [dx, dy, w, h] of [[-30, -86, 16, 8], [-8, -92, 18, 7], [16, -88, 15, 8], [34, -78, 13, 7]]) {
    ell(sx + dx, sy + dy, w, h * 0.62, '#8f8d82', OUT, 1.5); ell(sx + dx - 2, sy + dy - 1.4, w * 0.5, h * 0.26, 'rgba(224,220,204,.35)');
  }
  beam(sx - 38, sy - 97, sx + 32, sy - 97, 4.8);
  for (const dx of [-22, -2, 18]) { line(sx + dx - 2, sy - 101, sx + dx + 2, sy - 93, '#c9b06c', 2); line(sx + dx + 2, sy - 101, sx + dx - 2, sy - 93, '#c9b06c', 2); }
  // 石烟囱
  poly([[sx + 22, sy - 94], [sx + 22, sy - 112], [sx + 31, sy - 112], [sx + 31, sy - 94]], '#8d8a7e', OUT, 2.2);
  ell(sx + 26.5, sy - 112, 5.6, 2.2, '#a19e90', OUT, 1.6); ell(sx + 26.5, sy - 112, 3, 1.1, '#2b2118');
  drawShelterDurBar(o, sx, sy - 128);
};

/* 倒塌的废墟：被风撕碎 / 主动拆除后的残骸，按 F 回收部分材料 */
OBJ_PAINTERS['ruin'] = function (o, sx, sy, time, seed) {
  blobShadow(sx, sy + 3, 36, 11);
  // 散落的石块
  ell(sx - 20, sy + 2, 6.2, 3.8, '#8c897c', OUT, 1.6); ell(sx - 21.4, sy + 0.8, 2.4, 1.2, 'rgba(220,216,200,.4)');
  ell(sx + 19, sy + 3, 5.2, 3.2, '#7d7a6e', OUT, 1.5); ell(sx + 9, sy + 4.4, 4, 2.4, '#95927f', OUT, 1.3);
  // 折断的梁木交叉倒着
  const stick = (x1, y1, x2, y2, c, w) => { line(x1, y1, x2, y2, OUT, (w || 4) + 2.2); line(x1, y1, x2, y2, c, w || 4); };
  stick(sx - 27, sy + 1, sx - 4, sy - 17, '#7a5a38', 5); stick(sx - 8, sy + 4, sx + 17, sy - 13, '#987546', 4.4);
  stick(sx + 3, sy + 2, sx + 27, sy - 6, '#6b4a2c', 4); stick(sx - 16, sy - 2, sx + 8, sy - 8, '#a48a58', 3.2);
  // 塌下来的半片茅草顶
  poly([[sx - 22, sy - 6], [sx - 9, sy - 26], [sx + 14, sy - 21], [sx + 25, sy - 5], [sx + 6, sy + 3]], '#9c8148', OUT, 2.2);
  for (let i = 0; i < 6; i++) line(sx - 15 + i * 6.6, sy - 20 + Math.abs(i - 2.5) * 1.5, sx - 11 + i * 6.8, sy - 2, 'rgba(104,74,34,.55)', 1.5);
  line(sx - 11, sy - 23, sx + 19, sy - 8, 'rgba(226,192,118,.35)', 1.4);
  // 露在外面的绑绳 / 碎片
  ctx.beginPath(); ctx.moveTo(sx + 5, sy - 10); ctx.quadraticCurveTo(sx + 14, sy + 2, sx + 22, sy + 5); ctx.strokeStyle = '#c9b06c'; ctx.lineWidth = 1.8; ctx.stroke();
  stick(sx - 6, sy - 2, sx + 2, sy - 29, '#7d5a36', 3);
  // 随风轻动的破草叶（只在有风时摆；无风时 time=0 保持不变）
  const sw = Math.sin(time * 1.8 + seed) * 1.6;
  line(sx + 12, sy - 19, sx + 18 + sw, sy - 28, '#c7a458', 1.8); line(sx - 11, sy - 21, sx - 16 + sw * 0.8, sy - 31, '#b3924a', 1.7);
};

OBJ_PAINTERS['campfire'] = function (o, sx, sy, time, seed) {
  blobShadow(sx, sy + 3, 23, 8.5);
  // 石圈
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * 6.283 + 0.2, rx = Math.cos(a) * 16, ry = Math.sin(a) * 7.6;
    const px = sx + rx, py = sy + ry;
    ell(px, py, 5, 3.6, i % 2 ? '#8e8e85' : '#a3a399', OUT, 1.6);
    ell(px - 1.2, py - 1, 2.2, 1.2, 'rgba(230,230,220,.4)');
  }
  // 木柴
  line(sx - 11, sy + 3, sx + 11, sy - 4, '#3f2814', 6.4); line(sx - 11, sy + 3, sx + 11, sy - 4, '#5c3d22', 3.8);
  line(sx + 11, sy + 3, sx - 11, sy - 4, '#3f2814', 6.4); line(sx + 11, sy + 3, sx - 11, sy - 4, '#6e4a2c', 3.8);
  if (o.lit) {
    // 底部炭火
    ell(sx, sy - 1, 10, 3.6, 'rgba(255,120,30,.75)');
    ell(sx - 2, sy - 1.4, 5, 1.8, 'rgba(255,220,120,.85)');
    drawFlame(sx, sy - 2, time, 1.05);
    // 火星
    for (let i = 0; i < 4; i++) {
      const ph = ((time * 1.3 + i * 0.37 + seed * 0.1) % 1);
      circ(sx + Math.sin(time * 5 + i * 2.1) * 6, sy - 14 - ph * 34, 1.7 * (1 - ph * 0.6), `rgba(255,${170 - ph * 60 | 0},60,${0.85 * (1 - ph)})`);
    }
  } else { ell(sx, sy - 2, 6, 2.6, '#2b2b2b'); }
  if (o.lit || o.fuel < 100) {
    const bw = 36, bx = sx - bw / 2, by = sy - 46;
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(bx - 1.5, by - 1.5, bw + 3, 7);
    ctx.fillStyle = '#2a2a2a'; ctx.fillRect(bx, by, bw, 4);
    ctx.fillStyle = o.fuel > 30 ? '#ffb347' : '#e76f51'; ctx.fillRect(bx, by, bw * clamp(o.fuel / 100, 0, 1), 4);
  }
};

OBJ_PAINTERS['shelter'] = function (o, sx, sy, time, seed) {
  const pc = o.bamboo ? '#a4c95e' : '#8a6238', pc2 = o.bamboo ? '#7ea843' : '#5f4226';
  const rc = o.bamboo ? '#5f9a45' : '#6fa64e', rc2 = o.bamboo ? '#3c6f30' : '#4d7f3b';
  blobShadow(sx, sy + 4, 42, 13);
  // 内部暗面
  ctx.beginPath(); ctx.moveTo(sx - 26, sy - 2); ctx.lineTo(sx - 29, sy - 46); ctx.lineTo(sx + 8, sy - 58); ctx.lineTo(sx + 11, sy - 10); ctx.closePath();
  ctx.fillStyle = '#241a10'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.2; ctx.stroke();
  // 立柱
  poly([[sx - 35, sy - 1], [sx - 37, sy - 53], [sx - 29, sy - 53], [sx - 27, sy - 1]], pc, OUT, 2.3);
  poly([[sx + 24, sy - 3], [sx + 26, sy - 51], [sx + 34, sy - 51], [sx + 32, sy - 3]], pc, OUT, 2.3);
  poly([[sx - 29.5, sy - 2], [sx - 30.5, sy - 52], [sx - 29, sy - 52], [sx - 28, sy - 2]], 'rgba(255,240,200,.25)');
  poly([[sx + 29.5, sy - 4], [sx + 30.5, sy - 50], [sx + 32, sy - 50], [sx + 31, sy - 4]], 'rgba(255,240,200,.2)');
  if (o.bamboo) { line(sx - 34, sy - 18, sx - 29, sy - 18, pc2, 1.7); line(sx - 34, sy - 35, sx - 29, sy - 35, pc2, 1.7); line(sx + 27, sy - 16, sx + 33, sy - 16, pc2, 1.7); line(sx + 27, sy - 33, sx + 33, sy - 33, pc2, 1.7); }
  // 草席
  ell(sx + 4, sy - 4, 23, 8.6, '#c9b06c', OUT, 1.8);
  for (let i = -2; i <= 2; i++) line(sx + 4 + i * 7, sy - 9 + Math.abs(i) * 1.2, sx + 4 + i * 7, sy + 1 - Math.abs(i) * 0.8, 'rgba(140,110,60,.45)', 1.3);
  // 屋顶（茅草层）
  poly([[sx - 43, sy - 46], [sx - 37, sy - 61], [sx + 38, sy - 77], [sx + 43, sy - 62]], rc, OUT, 2.7);
  for (let i = 0; i < 7; i++) {
    const t2 = i / 6;
    line(sx - 35 + i * 12.6, sy - 55.6 - t2 * 16, sx - 27 + i * 12.6, sy - 45 - t2 * 16, rc2, 1.7);
    line(sx - 32 + i * 12.6, sy - 52 - t2 * 16, sx - 27 + i * 12.6, sy - 45.6 - t2 * 16, 'rgba(210,235,160,.35)', 1.1);
  }
  poly([[sx - 37, sy - 46], [sx + 43, sy - 62], [sx + 43, sy - 55.6], [sx - 37, sy - 40.6]], rc2, OUT, 1.8);
  // 藤绳
  line(sx - 33, sy - 50, sx - 29, sy - 47, '#c9b06c', 2); line(sx + 30, sy - 60, sx + 34, sy - 65, '#c9b06c', 2);
  drawShelterDurBar(o, sx, sy - 93);
};
/* Lv.2 竹棚：沿用竹色版窝棚画法（旧存档里 bamboo:true 会迁移到 bamboohut） */
OBJ_PAINTERS['bamboohut'] = function (o, sx, sy, time, seed) {
  const o2 = Object.assign({}, o, { bamboo: true });
  OBJ_PAINTERS['shelter'](o2, sx, sy, time, seed);
};

OBJ_PAINTERS['cave'] = function (o, sx, sy, time, seed) {
  const dug = !!o.dug;
  blobShadow(sx, sy + 5, 40, 13);
  // 山体
  poly([[sx - 37, sy], [sx - 32, sy - 29], [sx - 15, sy - 50], [sx + 8, sy - 56], [sx + 29, sy - 37], [sx + 37, sy - 2]], '#88857a', OUT, 2.7);
  // 阴影侧（右）
  poly([[sx + 8, sy - 56], [sx + 29, sy - 37], [sx + 37, sy - 2], [sx + 16, sy - 2], [sx + 14, sy - 30]], '#6e6b60');
  // 受光顶面
  poly([[sx - 32, sy - 29], [sx - 15, sy - 50], [sx + 8, sy - 56], [sx + 2, sy - 38], [sx - 14, sy - 30]], '#a7a496');
  // 顶沿高光
  line(sx - 14, sy - 49.4, sx + 7, sy - 55, '#cfcbb8', 2);
  // 岩缝
  line(sx - 27, sy - 22, sx - 11, sy - 32, '#5f5c52', 1.7); line(sx + 12, sy - 31, sx + 27, sy - 18, '#55524a', 1.7);
  line(sx - 22, sy - 8, sx - 13, sy - 12, '#6f6c60', 1.4); line(sx + 22, sy - 8, sx + 30, sy - 5, '#55524a', 1.4);
  // 入口：v0.31 永久洞穴庇护所已移除，凿开后石窟会塌实封口，不再画成能住人的暖光山洞
  if (dug) {
    ctx.beginPath(); ctx.moveTo(sx - 16, sy - 1); ctx.quadraticCurveTo(sx - 16, sy - 27, sx, sy - 30); ctx.quadraticCurveTo(sx + 16, sy - 27, sx + 16, sy - 1); ctx.closePath();
    ctx.fillStyle = '#241d16'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.4; ctx.stroke();
    // 塌下来的乱石把洞口堵死
    circ(sx - 8, sy - 6, 8.2, '#8b8779', OUT, 1.8); circ(sx - 9.4, sy - 8.4, 2.8, 'rgba(225,220,205,.36)');
    circ(sx + 8, sy - 7.4, 8.8, '#777468', OUT, 1.8); circ(sx + 6.4, sy - 10, 2.8, 'rgba(225,220,205,.32)');
    circ(sx, sy - 17, 7.6, '#9a9788', OUT, 1.8); circ(sx - 1.6, sy - 19.4, 2.4, 'rgba(235,230,215,.4)');
    circ(sx - 10, sy - 16, 5.2, '#84816f', OUT, 1.6); circ(sx + 10, sy - 16.6, 5, '#8f8c7d', OUT, 1.6);
    circ(sx + 2, sy - 2.6, 5, '#6f6c60', OUT, 1.6); circ(sx - 14, sy - 2.4, 3.6, '#7d7a6e', OUT, 1.5);
    // 落石扬起的灰土
    ell(sx, sy + 4, 30, 6.4, 'rgba(156,148,130,.28)');
    for (let i = 0; i < 3; i++) circ(sx - 22 + i * 21, sy - 2 + (i % 2) * 4, 2.2, '#8a8779');
  } else {
    ctx.beginPath(); ctx.moveTo(sx - 13, sy - 1); ctx.quadraticCurveTo(sx - 13, sy - 29, sx, sy - 31); ctx.quadraticCurveTo(sx + 13, sy - 29, sx + 13, sy - 1); ctx.closePath();
    ctx.fillStyle = '#17120d'; ctx.fill();
    // 堵门的碎石
    circ(sx - 5, sy - 6, 6.4, '#7d7a6e', OUT, 1.8); circ(sx - 6, sy - 8, 2.4, 'rgba(220,215,200,.35)');
    circ(sx + 6, sy - 8.4, 7.2, '#8d8a7c', OUT, 1.8); circ(sx + 4.6, sy - 10.4, 2.6, 'rgba(220,215,200,.35)');
    circ(sx, sy - 16.4, 5.8, '#9a9788', OUT, 1.8); circ(sx - 1.4, sy - 18.2, 2, 'rgba(225,220,205,.4)');
    circ(sx - 8.4, sy - 14.4, 4.2, '#84816f', OUT, 1.6);
    circ(sx + 5, sy - 2.4, 3.6, '#6f6c60', OUT, 1.5);
  }
  // 苔藓 & 草丛
  ell(sx - 25, sy - 21, 6, 3, 'rgba(110,150,80,.6)'); ell(sx + 24, sy - 13, 5, 2.6, 'rgba(110,150,80,.55)');
  ell(sx - 20, sy - 43, 4.6, 2.2, 'rgba(120,158,86,.55)');
  for (let i = 0; i < 3; i++) line(sx - 34 + i * 34, sy, sx - 36 + i * 34, sy - 7, '#5f9440', 2.2);
};

/* 木箱（v0.29）：木材×5 制作，F 打开存取物品（30 格）；o._open 时画掀盖 + 箱内微光 */
OBJ_PAINTERS['chest'] = function (o, sx, sy, time, seed) {
  blobShadow(sx, sy + 3, 28, 10);
  const open = !!o._open;
  const rr = (x, y, w, h, r) => {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  };
  const bx = sx - 23, bw = 46, top = sy - 25, bot = sy + 1;
  // 箱体正面（上窄下宽的透视木板箱）
  ctx.beginPath(); ctx.moveTo(bx + 2, top); ctx.lineTo(bx + bw - 2, top); ctx.lineTo(bx + bw, bot - 2); ctx.lineTo(bx, bot - 2); ctx.closePath();
  const wood = ctx.createLinearGradient(bx, top, bx + bw, bot);
  wood.addColorStop(0, '#c08b52'); wood.addColorStop(0.5, '#a9743f'); wood.addColorStop(1, '#83562e');
  ctx.fillStyle = wood; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.4; ctx.lineJoin = 'round'; ctx.stroke();
  // 木板竖缝
  for (let i = 1; i < 5; i++) line(bx + bw * i / 5, top + 2, bx + bw * i / 5, bot - 3, 'rgba(70,42,18,.5)', 1.4);
  // 受光面与木纹
  ctx.save(); ctx.globalAlpha = 0.26; ctx.fillStyle = '#ffe0a8';
  ctx.beginPath(); ctx.moveTo(bx + 3, top + 2); ctx.lineTo(bx + 16, top + 2); ctx.lineTo(bx + 12, bot - 4); ctx.lineTo(bx + 1, bot - 4); ctx.closePath(); ctx.fill(); ctx.restore();
  line(bx + 20, top + 13, bx + 25, top + 14, 'rgba(80,48,22,.4)', 1.2); line(bx + 16, top + 19, bx + 21, top + 20, 'rgba(80,48,22,.32)', 1.1);
  // 铁箍 + 铆钉
  for (const dx of [8, 38]) {
    line(sx - 23 + dx, top + 1.5, sx - 23 + dx, bot - 2.5, '#4d535c', 4.2);
    line(sx - 24 + dx, top + 2, sx - 24 + dx, bot - 4, 'rgba(190,200,212,.35)', 1.2);
  }
  for (const [dx, dy] of [[8, 6], [8, 18], [38, 6], [38, 18]]) circ(sx - 23 + dx, top + dy, 1.5, '#cfd6e0');
  // 锁扣
  rr(sx - 5.5, top + 7, 11, 12, 2.4); ctx.fillStyle = '#d9b55c'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 1.6; ctx.stroke();
  circ(sx, top + 12.4, 1.8, '#3a2a16'); line(sx, top + 13, sx, top + 16, '#3a2a16', 1.6);
  if (open) {
    // 内部暗腔 + 物品微光
    ctx.beginPath(); ctx.moveTo(bx + 3, top); ctx.lineTo(bx + bw - 3, top); ctx.lineTo(bx + bw - 8, top - 10); ctx.lineTo(bx + 8, top - 10); ctx.closePath();
    ctx.fillStyle = '#2b1f14'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.2; ctx.stroke();
    const glow = 0.5 + 0.22 * Math.sin(time * 4 + seed);
    ell(sx, top - 4, 14, 3.4, `rgba(255,214,120,${glow})`);
    for (let i = 0; i < 4; i++) {
      const ph = (time * 0.6 + i * 0.27 + seed * 0.05) % 1;
      circ(sx - 12 + hash2(i, seed, 9) * 24, top - 4.6 - ph * 9, 1.3, `rgba(255,236,170,${0.7 * (1 - ph)})`);
    }
    // 掀起的箱盖（靠后立起）
    ctx.save(); ctx.translate(sx, top - 10); ctx.rotate(-0.1);
    rr(-24, -11, 48, 11, 3);
    const lidG = ctx.createLinearGradient(0, -11, 0, 0); lidG.addColorStop(0, '#c99a5e'); lidG.addColorStop(1, '#96683a');
    ctx.fillStyle = lidG; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.2; ctx.stroke();
    for (const dx of [-16, 16]) line(dx, -10, dx, 0, '#4d535c', 3.4);
    ctx.restore();
  } else {
    // 拱形箱盖
    ctx.beginPath(); ctx.moveTo(bx - 1, top + 1); ctx.quadraticCurveTo(bx - 1, top - 12, sx - 15, top - 14);
    ctx.lineTo(sx + 15, top - 14); ctx.quadraticCurveTo(bx + bw + 1, top - 12, bx + bw + 1, top + 1); ctx.closePath();
    const lidG = ctx.createLinearGradient(0, top - 14, 0, top + 1); lidG.addColorStop(0, '#d3a568'); lidG.addColorStop(0.5, '#b6824a'); lidG.addColorStop(1, '#94653a');
    ctx.fillStyle = lidG; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.4; ctx.lineJoin = 'round'; ctx.stroke();
    for (let i = 1; i < 4; i++) line(bx + 4 + (bw - 8) * i / 4, top - 12 + Math.abs(i - 2) * 1.2, bx + 4 + (bw - 8) * i / 4, top - 1, 'rgba(70,42,18,.45)', 1.3);
    line(bx + 5, top - 10, sx + 12, top - 10, 'rgba(255,228,178,.5)', 1.6);
    for (const dx of [8, 38]) { line(sx - 23 + dx, top - 12.4, sx - 23 + dx, top - 0.4, '#4d535c', 3.8); circ(sx - 23 + dx, top - 6.4, 1.4, '#cfd6e0'); }
  }
  // 腿脚
  for (const dx of [-20, 20]) { line(sx + dx, bot - 3, sx + dx, bot + 2, OUT, 5.2); line(sx + dx, bot - 3, sx + dx, bot + 2, '#6e4826', 2.8); }
};

/* 遇难者补给箱（v0.32）：被海浪冲上岸的木箱，半盖着防水油布、缠着旧绳；撬开后箱盖歪斜、只剩空壳 */
OBJ_PAINTERS['cache'] = function (o, sx, sy, time, seed) {
  const looted = !!o.looted;
  blobShadow(sx, sy + 4, 32, 11);
  // 箱体（略微倾斜的旧木箱）
  ctx.save(); ctx.translate(sx, sy - 2); ctx.rotate(-0.05 + (seed % 7) * 0.006);
  const bw = 46, bh = 24, bx = -bw / 2, by = -bh;
  const wg = ctx.createLinearGradient(bx, by, bx + bw, 0);
  wg.addColorStop(0, looted ? '#8a7458' : '#a98254'); wg.addColorStop(0.55, looted ? '#75614a' : '#8f6a42'); wg.addColorStop(1, '#5f4933');
  ctx.beginPath(); ctx.moveTo(bx + 3, by); ctx.lineTo(bx + bw - 2, by); ctx.lineTo(bx + bw, 0); ctx.lineTo(bx, 0); ctx.closePath();
  ctx.fillStyle = wg; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.stroke();
  // 木板缝 + 铁包角
  for (let i = 1; i < 4; i++) line(bx + bw * i / 4, by + 2, bx + bw * i / 4, -2, 'rgba(48,32,18,.48)', 1.5);
  for (const cx of [bx + 2, bx + bw - 2]) { line(cx, by + 1, cx, -1, '#59606a', 3.6); line(cx, by + 1, cx, -1, '#9da6b2', 1.2); }
  // 箱盖
  if (looted) {
    // 撬开的箱盖歪在一边，露出黑漆漆的空箱
    poly([[-24, by - 1], [10, by - 18], [27, by - 13], [-7, by + 3]], '#6f5a42', OUT, 2.2);
    ell(0, by + 1, 19, 5.4, '#1d1610', OUT, 1.8);
    line(-10, by - 1, 9, by - 4, 'rgba(190,160,120,.35)', 1.4);
  } else {
    // 盖着帆布、压着麻绳，边角透出一点黄铜光
    poly([[-25, by + 1], [-21, by - 15], [18, by - 17], [24, by - 1]], '#7d8b7a', OUT, 2.3);
    poly([[-21, by - 15], [18, by - 17], [13, by - 11], [-17, by - 9]], '#93a28d');
    line(-23, by - 9, 22, by - 12, '#c9b07a', 2.8); line(-20, by - 4, 21, by - 7, 'rgba(201,176,122,.55)', 1.6);
    circ(19, by - 12, 3.2, '#d8b45a', OUT, 1.5); circ(18.2, by - 12.8, 1.1, '#fff1b8');
    // 海水反光
    ell(-14, -1.5, 14, 2.2, 'rgba(130,200,220,.25)');
  }
  // 散落的小木板 / 贝壳
  line(-27, 2, -16, 4.4, OUT, 4.2); line(-27, 2, -16, 4.4, '#8d6e4a', 2);
  circ(25, 2.4, 2.6, '#e6d8c2', OUT, 1.2);
  ctx.restore();
};

/* 自救木筏（v0.37）：浮木与竹竿捆成的筏子、破布帆和木桨，停在沙滩浅水边等玩家推它出海 */
OBJ_PAINTERS['raft'] = function (o, sx, sy, time, seed) {
  blobShadow(sx, sy + 7, 42, 14, 1);
  const bob = Math.sin(time * 1.7 + seed * 0.2) * 0.9;
  ctx.save(); ctx.translate(sx, sy + bob);
  // 筏底：四根并排的浮木 / 粗竹
  for (const k of [-1, 0, 1, 2]) {
    const ox = k * 8.4 - 12, oy = -k * 4.4 + 4;
    line(ox - 23, oy - 4, ox + 23, oy + 4, OUT, 10.2);
    line(ox - 23, oy - 4, ox + 23, oy + 4, k % 2 ? '#a37a4c' : '#b98d5c', 6.2);
    line(ox - 18, oy - 5.4, ox + 18, oy + 2, 'rgba(248,214,156,.42)', 1.5);
    if (k === 0 || k === 2) { line(ox - 24, oy - 4, ox - 29, oy - 3, '#d9c49a', 2.2); line(ox + 23, oy + 4, ox + 28, oy + 3.6, '#d9c49a', 2.2); }
  }
  // 横绑的绳索
  for (const ox of [-13, 12]) {
    line(ox - 2, -13 + (ox + 13) * 0.12, ox + 2, 8 - (ox + 13) * 0.1, '#e2c98f', 2.3);
    line(ox - 4, -10 + (ox + 13) * 0.1, ox, 6 - (ox + 13) * 0.08, 'rgba(90,62,32,.6)', 1.2);
  }
  // 桅杆
  line(-3, -2, -1, -54, OUT, 5.8); line(-3, -2, -1, -54, '#7e5b38', 3.2);
  line(-1, -54, 1, -60, '#d8b782', 2.2);
  // 破布帆（微微鼓起）
  const fl = Math.sin(time * 2.2 + seed) * 1.2;
  poly([[0, -50], [25 + fl, -31], [2, -22]], '#d9c7a3', OUT, 2.2);
  poly([[1, -47], [19 + fl * 0.7, -32], [2, -26]], '#efe2c6');
  line(2, -27, 2, -44, 'rgba(104,74,44,.35)', 1.4);
  line(21 + fl * 0.7, -32, 22 + fl * 0.6, -25, 'rgba(90,64,36,.5)', 1.2);
  // 木桨斜靠在筏边
  line(-24, 2, -36, -11, OUT, 4.8); line(-24, 2, -36, -11, '#ad8352', 2.4);
  ctx.beginPath(); ctx.ellipse(-38, -13, 5.4, 2.8, -0.9, 0, 6.2832); ctx.fillStyle = '#c69a64'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 1.8; ctx.stroke();
  // 筏边水纹
  ell(-31, 7, 12, 3, 'rgba(170,224,238,.22)'); ell(30, 8, 13, 3.2, 'rgba(170,224,238,.2)');
  ctx.restore();
};

/* 尖刺拒马（v0.37）：原木底座上交叉绑着削尖的竹木桩，耐久越低越残破 */
OBJ_PAINTERS['spikes'] = function (o, sx, sy, time, seed) {
  blobShadow(sx, sy + 4, 31, 10, 1);
  const dmgK = o.hp !== undefined && o.maxHp ? clamp(o.hp / o.maxHp, 0, 1) : 1;
  ctx.save(); ctx.translate(sx, sy);
  // 横放的底座原木
  line(-28, 1, 28, 2.5, OUT, 9.6); line(-28, 1, 28, 2.5, '#8b6642', 5.8);
  line(-23, -0.6, 22, 0.6, 'rgba(246,212,154,.4)', 1.4);
  for (const cx of [-18, 16]) { circ(cx, 1 + (cx > 0 ? 0.8 : 0), 3.2, '#c89d65', OUT, 1.4); line(cx - 1, 0.4, cx + 1, 2, 'rgba(80,54,28,.6)', 1.2); }
  // 三组交叉的削尖木桩
  const groups = [[-19, 1], [0, -1], [18, 1]];
  for (let gi = 0; gi < groups.length; gi++) {
    const ox = groups[gi][0], dir = groups[gi][1];
    const broken = dmgK < 0.34 && gi === 1;
    const tipY = broken ? -22 : -46;
    line(ox - dir * 8.5, 2, ox + dir * 10, tipY, OUT, 7.6);
    line(ox - dir * 8.5, 2, ox + dir * 10, tipY, '#a97b4c', 4.4);
    line(ox + dir * 4.4, tipY + 13, ox + dir * 10, tipY, '#ecd7ab', 2.6);
    line(ox - dir * 5, -9, ox + dir * 6, -10, '#e1c78e', 1.8);
    line(ox - dir * 4.6, -7, ox + dir * 5.4, -8, 'rgba(80,54,28,.55)', 1);
  }
  if (dmgK < 0.67) { line(-14, -18, -6, -24, 'rgba(64,44,24,.55)', 1.6); line(16, -30, 24, -23, 'rgba(64,44,24,.5)', 1.6); }
  ctx.restore();
};

/* 雨水收集器（v0.38）：竹架撑着大叶漏斗，下面一排竹杯接过滤雨水；水位越高杯里的水越多 */
OBJ_PAINTERS['raincatcher'] = function (o, sx, sy, time, seed) {
  blobShadow(sx, sy + 4, 29, 10, 1);
  const wv = clamp(o.water || 0, 0, 6);
  ctx.save(); ctx.translate(sx, sy);
  // 两根 A 字竹支架
  for (const dx of [-22, 20]) {
    line(dx - 4, 2, dx + 2, -44, OUT, 6.6); line(dx - 4, 2, dx + 2, -44, '#a9cf63', 3.8);
    line(dx - 2, -20, dx + 7, -24, '#7fa447', 2.2);
  }
  // 架顶横竹
  line(-24, -42, 24, -44, OUT, 6.2); line(-24, -42, 24, -44, '#93bb52', 3.6);
  line(-19, -44.4, 18, -46, 'rgba(232,246,178,.65)', 1.3);
  // 大叶漏斗：四片香蕉叶向中心收拢，叶尖滴着水
  const sway = Math.sin(time * 1.4 + seed) * 1.4;
  poly([[-36, -52], [-4, -42], [-2, -39], [-30 + sway * 0.4, -38]], '#6fa049', OUT, 2.1);
  poly([[36, -50], [4, -42], [2, -39], [30 - sway * 0.4, -37]], '#8fbf55', OUT, 2.1);
  poly([[-26, -57 + sway * 0.3], [0, -47], [28, -55 - sway * 0.3], [2, -40]], '#a8d46a', OUT, 2.2);
  line(-14, -51, 0, -44, 'rgba(236,246,178,.55)', 1.4); line(8, -49, 2, -43, 'rgba(54,86,30,.45)', 1.3);
  // 叶漏斗下接水竹筒
  line(0, -41, 0, -22, OUT, 8.6); line(0, -41, 0, -22, '#b5d76a', 5.2);
  line(-1.6, -39, -1.6, -24, 'rgba(246,255,210,.55)', 1.4);
  // 下方一排 6 个接水竹杯（根据水位显示水）
  for (let i = 0; i < 6; i++) {
    const cx = -27 + i * 10.8, cy = 0 + (i % 2 ? 2.2 : 0.4);
    ell(cx, cy + 1, 5.4, 2.4, '#5a3f24', OUT, 1.2);
    ell(cx, cy - 2.4, 5.2, 3.4, '#d7b982', OUT, 1.5);
    ell(cx, cy - 3.2, 3.8, 2.0, '#3d2a16');
    const fill = clamp(wv - i, 0, 1);
    if (fill > 0.04) {
      ell(cx, cy - 2.7 - fill * 0.7, 3.1 * (0.55 + fill * 0.4), 1.2 + fill * 0.7, 'rgba(118,202,228,.92)');
      ell(cx - 0.8, cy - 3.2 - fill * 0.7, 1.4 * fill, 0.5, 'rgba(238,252,255,.75)');
    }
  }
  // 挂着的水珠 & 蓄满时杯口的微光
  const rp = (time * 0.85 + seed * 0.13) % 1;
  if (wv > 0.15 || rp < 0.5) {
    ell(0, -20 + rp * 16, 1.7, 2.6, `rgba(150,220,244,${0.75 * (1 - rp * 0.6)})`, '#2e5c70', 0.9);
  }
  if (wv >= 5.9) {
    const gl = 0.35 + 0.25 * Math.sin(time * 3 + seed);
    ell(0, -8, 28, 7, `rgba(160,230,250,${gl * 0.35})`);
  }
  ctx.restore();
};

/* 漂流者营地（v0.38）：老秦的斜棚、贝壳小灶和蹲着添柴的幸存者；头顶偶尔飘起一缕炊烟 */
OBJ_PAINTERS['npc_camp'] = function (o, sx, sy, time, seed) {
  blobShadow(sx, sy + 5, 44, 14, 1);
  ctx.save(); ctx.translate(sx, sy);
  const bob = Math.sin(time * 1.3 + seed) * 0.5;
  // 斜搭的破帆布棚：四根浮木桩 + 两大块旧帆布
  for (const [px, py, h] of [[-38, 4, -46], [-14, 2, -58], [28, 3, -45], [6, 4, -34]]) {
    line(px, py, px + 2, h, OUT, 6.0); line(px, py, px + 2, h, '#8a6a48', 3.4);
    line(px - 2, py - 1, px + 2, h + 3, 'rgba(242,206,148,.35)', 1.2);
  }
  poly([[-43, -44], [-15, -62], [31, -47], [8, -25]], '#b8a27c', OUT, 2.4);
  poly([[-37, -44], [-15, -58], [24, -46], [7, -30]], '#cdb994');
  poly([[7, -30], [24, -46], [31, -47], [8, -25]], '#97835f');
  line(-2, -54, 5, -29, 'rgba(92,64,36,.4)', 1.6); line(-20, -42, 11, -37, 'rgba(92,64,36,.32)', 1.4);
  poly([[-41, -43], [-35, -42], [-37, -35]], '#9a865f', OUT, 1.5); // 帆布破角
  // 帆布下挂着旧鱼干和贝壳风铃
  for (const dx of [-18, -8, 2]) {
    const sw = Math.sin(time * 1.8 + dx) * 1.8;
    line(dx, -46, dx + sw, -34, 'rgba(70,48,26,.7)', 1.2);
    if (dx === -18) { line(dx + sw - 3, -36, dx + sw + 3, -33, '#d9c08a', 2.4); line(dx + sw - 2, -35, dx + sw + 2, -33, '#b99864', 1.2); }
    else circ(dx + sw, -33, 2.4, '#eee0c4', OUT, 1.1);
  }
  // 贝壳垒的小灶与炭火
  ell(20, 4, 15, 6.4, '#6d5a45', OUT, 1.8);
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.2832; circ(20 + Math.cos(a) * 10.5, 3 + Math.sin(a) * 4.2, 2.5, '#e6d9c0', OUT, 1.1); }
  const em = 0.55 + 0.35 * Math.sin(time * 4.2 + seed);
  ell(20, 3.4, 7.2, 2.8, `rgba(255,132,52,${em})`);
  ell(20, 2.8, 4.2, 1.7, '#ffe6a0');
  // 一缕烟
  for (let i = 0; i < 4; i++) {
    const k = ((time * 0.22 + i * 0.25 + seed * 0.07) % 1);
    const sy2 = -4 - k * 38, sxp = 20 + Math.sin(time * 1.2 + k * 5 + i) * (5 + k * 9);
    ell(sxp, sy2, 3.2 + k * 5.6, 2.6 + k * 3.4, `rgba(220,214,202,${0.26 * (1 - k)})`);
  }
  // 蹲着拨火的老秦：斗笠 + 花白头发 + 旧布衣 + 木棍
  const figX = 8, figY = 2 + bob;
  ell(figX, figY + 1, 12, 4.4, 'rgba(30,20,12,.28)');
  // 身子（蹲坐）
  poly([[figX - 8, figY], [figX - 5, figY - 16], [figX + 4, figY - 17], [figX + 9, figY - 3], [figX + 5, figY + 2]], '#7b6448', OUT, 2.2);
  poly([[figX - 4, figY - 15], [figX + 3, figY - 15], [figX + 1, figY - 4], [figX - 5, figY - 5]], '#8d7656');
  // 腿 / 脚
  line(figX + 2, figY - 3, figX + 11, figY + 1, OUT, 5.2); line(figX + 2, figY - 3, figX + 11, figY + 1, '#5f4a34', 2.8);
  // 手臂和拨火棍
  const arm = Math.sin(time * 2.1 + seed) * 1.5;
  line(figX + 5, figY - 12, figX + 13, figY - 8 + arm, OUT, 4.6); line(figX + 5, figY - 12, figX + 13, figY - 8 + arm, '#8b6f50', 2.4);
  line(figX + 12, figY - 9 + arm, 21, figY + 2, '#6b4c2c', 2.0);
  // 头（略侧）
  circ(figX + 1, figY - 23, 7.4, '#d2a074', OUT, 2.0);
  circ(figX + 1.4, figY - 29.5, 7.4, '#d9d4c8', OUT, 1.6); // 花白头发
  // 斗笠
  ell(figX + 0.5, figY - 32, 15, 4.6, '#c9a25e', OUT, 2.1);
  poly([[figX - 14, figY - 32], [figX + 1, figY - 42], [figX + 15, figY - 32], [figX + 1, figY - 34]], '#d9b671', OUT, 2.0);
  line(figX - 8, figY - 35.5, figX + 1, figY - 40, 'rgba(255,238,190,.55)', 1.4);
  // 角落一堆捡来的椰子壳 / 木柴
  ell(-28, 3, 7.4, 3.2, '#76573a', OUT, 1.6); ell(-21, 5, 6.4, 2.8, '#8b6843', OUT, 1.5);
  line(-36, 6, -24, 3, OUT, 3.8); line(-36, 6, -24, 3, '#9a7850', 2.0);
  // 小木牌，写着「秦」的意思（看不清字的木刻划痕）
  line(34, 5, 33, -22, OUT, 4.2); line(34, 5, 33, -22, '#8e6b46', 2.2);
  poly([[26, -22], [41, -24], [41, -13], [26, -11]], '#c9aa78', OUT, 1.8);
  line(29, -19, 38, -20, 'rgba(64,42,22,.65)', 1.4); line(29, -16, 36, -17, 'rgba(64,42,22,.55)', 1.2);
  ctx.restore();
};
