/* =========================================================
 * v0.43 营地成长设施 & 潮脊巨兽 / 海水过滤器绘画
 *   复用 objects/index.js 的油画原语：line / ell / poly / circ / blobShadow / OUT
 * ========================================================= */

/* 木工台：厚木板 + 石砧 + 磨刀石 + 工具 */
OBJ_PAINTERS['workbench'] = function (o, sx, sy, time, seed) {
  blobShadow(sx, sy + 3, 30, 10);
  // 四条粗木腿
  for (const dx of [-20, 20]) {
    line(sx + dx, sy + 1, sx + dx - 2, sy - 24, OUT, 6.5);
    line(sx + dx, sy + 1, sx + dx - 2, sy - 24, '#8a5c38', 4);
  }
  // 台面：两块厚木板
  poly([[-28, -24], [26, -29], [31, -21], [-24, -16]], '#9b6b42', OUT, 2);
  line(sx - 26, sy - 22, sx + 28, sy - 27, '#c49563', 2);
  line(sx - 23, sy - 18, sx + 29, sy - 23, '#6d452a', 1.4);
  // 石砧与磨石
  ell(sx - 13, sy - 28, 10, 5, '#8d9490', OUT, 1.7);
  ell(sx - 14, sy - 30, 7, 3, '#b9c0b8');
  ell(sx + 12, sy - 29, 7, 3.6, '#6e7472', OUT, 1.3);
  // 立在台上的斧头与小刀
  line(sx + 2, sy - 26, sx + 7, sy - 44, '#6d452a', 2.6);
  poly([[4, -44], [12, -47], [14, -41], [5, -39]], '#aeb6b2', OUT, 1.2);
  // 藤绳捆扎
  line(sx - 22, sy - 15, sx - 16, sy - 11, '#c9b06c', 1.7);
};

/* 营地灯：竹竿挑着的贝壳灯盏，夜里暖光 */
OBJ_PAINTERS['camp_lamp'] = function (o, sx, sy, time, seed) {
  blobShadow(sx, sy + 2, 15, 6);
  line(sx, sy + 1, sx, sy - 44, OUT, 6);
  line(sx, sy + 1, sx, sy - 44, '#a8cf63', 3.6);
  line(sx - 1, sy - 43, sx + 15, sy - 46, '#8eb650', 3);
  line(sx + 14, sy - 45, sx + 14, sy - 34, '#c9b06c', 1.2);
  // 贝壳灯盏
  ell(sx + 14, sy - 32, 9, 5.4, '#d9cbb0', OUT, 1.6);
  ell(sx + 14, sy - 34, 7, 2.4, '#f4e7c8');
  const on = o.lit !== false;
  if (on) {
    const fl = 0.85 + 0.15 * Math.sin(time * 8 + seed);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const gg = ctx.createRadialGradient(sx + 14, sy - 37, 1, sx + 14, sy - 37, 30 * fl);
    gg.addColorStop(0, 'rgba(255,210,110,.42)'); gg.addColorStop(1, 'rgba(255,170,70,0)');
    ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(sx + 14, sy - 37, 30 * fl, 0, 6.2832); ctx.fill();
    ctx.restore();
    poly([[-3, -37], [0, -44], [3, -37]], '#ffd96a');
    poly([[-1.6, -37], [0, -41], [1.6, -37]], '#fff6c8');
  }
};

/* 大晾晒架：双横梁，最多挂 3 条鱼 */
OBJ_PAINTERS['dryingrack'] = function (o, sx, sy, time, seed) {
  blobShadow(sx, sy + 3, 36, 10);
  const pole = (x1, y1, x2, y2) => { line(x1, y1, x2, y2, OUT, 6.2); line(x1, y1, x2, y2, '#a8cf63', 3.6); };
  pole(sx - 26, sy, sx - 20, sy - 58); pole(sx - 14, sy, sx - 20, sy - 58);
  pole(sx + 26, sy, sx + 20, sy - 58); pole(sx + 14, sy, sx + 20, sy - 58);
  pole(sx - 30, sy - 54, sx + 30, sy - 54);
  pole(sx - 24, sy - 36, sx + 24, sy - 36);
  for (const dx of [-20, 20]) { line(sx + dx - 4, sy - 55, sx + dx + 4, sy - 51, '#c9b06c', 2); }
  const slots = (o && Array.isArray(o.slots)) ? o.slots : [];
  for (let i = 0; i < 3; i++) {
    const fx = sx + (i - 1) * 17, st = slots[i];
    if (!st) continue;
    const ready = G && G.gm >= st.readyAt;
    const sway = Math.sin(time * 1.2 + i + seed) * 1.4;
    line(fx, sy - 54, fx + sway * 0.3, sy - 37, '#d9d2b8', 1.3);
    ctx.save(); ctx.translate(fx + sway, sy - 32); ctx.rotate((i - 1) * 0.09);
    ell(0, 0, 8, 4, ready ? '#e3b266' : '#cfc3a4', OUT, 1.5);
    poly([[-7, 0], [-13, -3.5], [-12, 0], [-13, 3.5]], ready ? '#cf9a4c' : '#b9ae92', OUT, 1.3);
    circ(5, -1, 1, '#2a1d13');
    ctx.restore();
  }
};

/* 海水过滤器：竹架 + 双层陶滤缸 + 海晶滤芯 + 滴水管与竹杯 */
OBJ_PAINTERS['salt_filter'] = function (o, sx, sy, time, seed) {
  blobShadow(sx, sy + 3, 34, 11);
  const pole = (x1, y1, x2, y2) => { line(x1, y1, x2, y2, OUT, 6); line(x1, y1, x2, y2, '#a8cf63', 3.6); };
  pole(sx - 24, sy, sx - 24, sy - 62); pole(sx + 24, sy, sx + 24, sy - 62);
  pole(sx - 26, sy - 60, sx + 26, sy - 60);
  // 上层海水缸
  poly([[-17, -58], [17, -58], [14, -38], [-14, -38]], '#8a9e9a', OUT, 1.8);
  ell(sx, sy - 58, 17, 5, '#a9bfb8', OUT, 1.6);
  ell(sx, sy - 57, 13, 3.4, '#59b6c4');
  // 中层海晶滤芯（泛青光的晶石层）
  poly([[-13, -38], [13, -38], [11, -24], [-11, -24]], '#6d7d78', OUT, 1.6);
  for (let i = -2; i <= 2; i++) {
    poly([[i * 4.5 - 2, -28], [i * 4.5, -35], [i * 4.5 + 2.2, -28]], '#8fe4e0', OUT, 0.8);
  }
  // 滴水管与接水竹杯
  line(sx, sy - 24, sx, sy - 15, '#d5c9a8', 1.4);
  const drip = Math.sin(time * 3.2) > 0.3;
  if (drip) circ(sx, sy - 12, 1.6, '#bfeef2');
  const n = Math.floor(o.water || 0);
  ell(sx, sy - 4, 8, 4.6, n > 0 ? '#d5e6e8' : '#c9b98e', OUT, 1.5);
  if (n > 0) ell(sx, sy - 6, 6, 2, '#6ed0d8');
  // 旗标：水滴纹
  poly([[-2, -76], [10, -72], [-2, -68]], '#5cc6cf', OUT, 1.2);
};

/* 潮脊巨兽：岩鳞海兽 Boss——厚重青灰甲壳、背脊尖刺、琥珀巨眼与巨钳 */
OBJ_PAINTERS['boss'] = function (o, sx, sy, time, seed) {
  const dead = o.hp <= 0;
  if (dead) { blobShadow(sx, sy, 52, 17, 0.6); ell(sx, sy - 8, 46, 16, '#6b7470', OUT, 2); return; }
  const breath = Math.sin(time * 2.1 + seed) * 2.2;
  blobShadow(sx, sy + 4, 58, 19);
  // 粗壮尾巴
  ctx.beginPath();
  ctx.moveTo(sx - 30, sy - 22);
  ctx.quadraticCurveTo(sx - 62, sy - 14 + breath, sx - 76, sy - 34 + breath);
  ctx.quadraticCurveTo(sx - 60, sy - 4, sx - 28, sy - 8);
  ctx.closePath(); ctx.fillStyle = '#415b57'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.4; ctx.stroke();
  // 四足
  for (const dx of [-26, -8, 18, 34]) {
    poly([[dx - 7, -20], [dx + 7, -20], [dx + 10, 0], [dx - 5, 1]], '#3b524f', OUT, 2);
    poly([[dx + 5, -3], [dx + 14, -2], [dx + 12, 1], [dx + 4, 2]], '#a8b4a4', OUT, 1.2);
  }
  // 岩甲身躯
  ell(sx + 2, sy - 34 + breath, 46, 25, '#4e6a64', OUT, 2.8);
  ell(sx - 8, sy - 42 + breath, 30, 14, '#6b8880');
  // 背脊尖鳞
  for (let i = -3; i <= 3; i++) {
    const bx = sx + i * 11, by = sy - 52 + breath + Math.abs(i) * 1.6;
    poly([[bx - 5, by + 9], [bx, by - 11 - (i === 0 ? 6 : 0)], [bx + 5, by + 9]], '#9cb7a6', OUT, 1.6);
    line(bx, by - 8, bx, by + 6, '#d6e6cc', 1);
  }
  // 巨钳（右前）
  poly([[sx + 34, sy - 30], [sx + 62, sy - 38 + breath], [sx + 70, sy - 24 + breath], [sx + 40, sy - 16]], '#55736b', OUT, 2.2);
  poly([[sx + 62, sy - 38 + breath], [sx + 80, sy - 45 + breath], [sx + 72, sy - 28 + breath]], '#8aa89a', OUT, 1.8);
  poly([[sx + 64, sy - 24 + breath], [sx + 81, sy - 18 + breath], [sx + 70, sy - 14 + breath]], '#7c9a8d', OUT, 1.8);
  // 头与琥珀眼
  ell(sx + 32, sy - 45 + breath, 20, 14, '#5c7a70', OUT, 2.4);
  poly([[sx + 46, sy - 48 + breath], [sx + 62, sy - 43 + breath], [sx + 46, sy - 37 + breath]], '#8ba89a', OUT, 1.6);
  const flash = o.hurtFlash > 0;
  circ(sx + 38, sy - 48 + breath, 3.6, flash ? '#ff5a4d' : '#ffc452', OUT, 1);
  circ(sx + 39, sy - 49 + breath, 1.2, '#fff4cc');
  // 蓄力时张开的裂口与发光喉纹
  if (o.windup > 0) {
    poly([[sx + 44, sy - 39 + breath], [sx + 61, sy - 38 + breath], [sx + 44, sy - 33 + breath]], '#b53d32', OUT, 1.2);
    line(sx + 20, sy - 44 + breath, sx + 45, sy - 41 + breath, '#ffe08a', 1.6);
  }
};
