/* 海岸与浅滩（油画重绘）：蟹 / 虾 / 蛤 / 搁浅鱼 / 浮木 / 贝壳 / 水塘 / 游鱼 / 沉船
 * 不靠黑描边，靠「受光面 → 主色 → 背光面 → 高光」塑形，和整幅画的左上暖光一致 */
OBJ_PAINTERS['crab'] = function (o, sx, sy, time, seed) {
  blobShadow(sx + 1, sy + 1.6, 16, 6, 0.85);
  const wig = Math.sin(time * 6 + seed) * 1.8;
  // 步足：暗红底 + 受光细线
  for (let i = -1; i <= 1; i++) {
    for (const sgn of [-1, 1]) {
      const ex = sx + sgn * 12 + i * 1.4, ey = sy - 6 - i * 1.6 + sgn * wig * 0.5;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#9a3324'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(sx + sgn * 6, sy - 6 + i * 1.2); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,170,120,.55)'; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(sx + sgn * 6, sy - 7.2 + i * 1.2); ctx.lineTo(ex - sgn * 0.6, ey - 1); ctx.stroke();
    }
  }
  // 螯：厚实渐变 + 小钳口
  for (const sgn of [-1, 1]) {
    ctx.save(); ctx.translate(sx + sgn * 15.5, sy - 11.5 + sgn * wig * 0.5); ctx.rotate(sgn * -0.42);
    const g = ctx.createLinearGradient(0, -7, 0, 7);
    g.addColorStop(0, '#ff9a68'); g.addColorStop(0.55, '#ef6a45'); g.addColorStop(1, '#c4402c');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(0, 0, 6.6, 4.9, 0, 0, 6.2832); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-4.6, -1.4); ctx.lineTo(-12.4, -5.4); ctx.lineTo(-10.4, 0.4); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-4.6, 1.6); ctx.lineTo(-12.4, 5.2); ctx.lineTo(-10.2, -0.4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,214,180,.65)'; ctx.beginPath(); ctx.ellipse(-1.6, -2.1, 3.2, 1.4, -0.25, 0, 6.2832); ctx.fill();
    ctx.restore();
  }
  // 蟹壳：左上受光 → 右下暗
  const bg = ctx.createRadialGradient(sx - 4, sy - 15, 1.5, sx, sy - 8, 16);
  bg.addColorStop(0, '#ffb27c'); bg.addColorStop(0.45, '#f4704a'); bg.addColorStop(1, '#bf4230');
  ctx.fillStyle = bg; ctx.beginPath(); ctx.ellipse(sx, sy - 8.6, 13.4, 9.8, 0, 0, 6.2832); ctx.fill();
  // 壳下沿暗部 + 顶部高光笔触
  ctx.fillStyle = 'rgba(130,36,28,.34)'; ctx.beginPath(); ctx.ellipse(sx + 2.4, sy - 4.4, 10.4, 3.6, 0.08, 0, 6.2832); ctx.fill();
  ctx.fillStyle = 'rgba(255,226,196,.62)'; ctx.beginPath(); ctx.ellipse(sx - 4.6, sy - 13.4, 5.4, 2.1, -0.32, 0, 6.2832); ctx.fill();
  circ(sx - 6.4, sy - 14.6, 1.2, 'rgba(255,250,236,.9)');
  // 壳纹小点
  for (const [dx, dy] of [[1, -12.6], [4.6, -11.4], [3, -14.2]]) { ctx.fillStyle = 'rgba(150,44,32,.4)'; ctx.beginPath(); ctx.arc(sx + dx, sy + dy, 1, 0, 6.2832); ctx.fill(); }
  // 眼柄 + 眼
  for (const sgn of [-1, 1]) {
    line(sx + sgn * 4, sy - 16.4, sx + sgn * 4.2, sy - 20, '#8f3322', 2);
    circ(sx + sgn * 4.2, sy - 21, 2.4, '#fff4e4');
    circ(sx + sgn * 4.2 + 0.3, sy - 21, 1.1, '#241a12');
    circ(sx + sgn * 4.2 - 0.4, sy - 21.6, 0.5, 'rgba(255,255,255,.9)');
  }
  // 吐泡泡
  const bp = (time * 1.4 + seed * 0.1) % 1;
  const bx = sx + 16, by = sy - 22 - bp * 9, br = 1.7 * (1 - bp * 0.4);
  circ(bx, by, br, `rgba(225,246,255,${0.5 * (1 - bp)})`);
  ctx.strokeStyle = `rgba(255,255,255,${0.7 * (1 - bp)})`; ctx.lineWidth = 0.9;
  ctx.beginPath(); ctx.arc(bx, by, br, -2.4, -1.2); ctx.stroke();
};

OBJ_PAINTERS['shrimp'] = function (o, sx, sy, time, seed) {
  blobShadow(sx + 1, sy + 1, 13, 4.6, 0.75);
  ell(sx, sy - 0.6, 16, 5.2, 'rgba(96,170,178,.34)');
  const wig = Math.sin(time * 9 + seed) * 1.3;
  ctx.save(); ctx.translate(sx - 1, sy - 7); ctx.rotate(-0.2 + wig * 0.03);
  // 腹节：由尾到头逐节变亮，每节带受光边
  for (let i = 4; i >= 0; i--) {
    const a = -1.05 + i * 0.44, px = Math.cos(a) * 10 - 5, py = Math.sin(a) * 8 - 1;
    const rx = 5.7 - i * 0.35, ry = 4.7 - i * 0.25;
    const g = ctx.createLinearGradient(px - rx, py - ry, px + rx, py + ry);
    g.addColorStop(0, i % 2 ? '#ffe0c8' : '#ffd0b4'); g.addColorStop(0.5, i % 2 ? '#f6957a' : '#faab90'); g.addColorStop(1, '#d66a52');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(px, py, rx, ry, 0, 0, 6.2832); ctx.fill();
    ctx.strokeStyle = 'rgba(255,240,225,.55)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(px - 0.6, py - 1.2, rx * 0.62, ry * 0.5, 0, Math.PI, Math.PI * 1.8); ctx.stroke();
  }
  // 尾扇
  const tg = ctx.createLinearGradient(10, -4, 18, 8);
  tg.addColorStop(0, '#ffc9ab'); tg.addColorStop(1, '#e0705a');
  ctx.fillStyle = tg;
  ctx.beginPath(); ctx.moveTo(5, 3); ctx.lineTo(16, -5 + wig * 0.5); ctx.lineTo(13.6, 2.4); ctx.lineTo(16.5, 8 + wig * 0.5); ctx.closePath(); ctx.fill();
  // 头
  const hg = ctx.createRadialGradient(-14, -8, 1, -11, -4, 8);
  hg.addColorStop(0, '#ffe4d0'); hg.addColorStop(0.6, '#fba98c'); hg.addColorStop(1, '#dc7458');
  ctx.fillStyle = hg; ctx.beginPath(); ctx.ellipse(-11.5, -4.5, 5.8, 5, 0, 0, 6.2832); ctx.fill();
  // 长须
  ctx.strokeStyle = 'rgba(210,110,88,.85)'; ctx.lineWidth = 1.3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-14, -4); ctx.quadraticCurveTo(-24, -14, -31, -7 + wig); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-13, -2); ctx.quadraticCurveTo(-23, -3, -29, 3 + wig); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,236,220,.7)'; ctx.lineWidth = 0.9;
  ctx.beginPath(); ctx.moveTo(-14, -5); ctx.quadraticCurveTo(-23, -13, -30, -8 + wig); ctx.stroke();
  // 眼
  circ(-12.8, -6.4, 1.7, '#2a1d16'); circ(-13.3, -7.1, 0.55, 'rgba(255,255,255,.9)');
  ctx.restore();
};

OBJ_PAINTERS['clam'] = function (o, sx, sy, time, seed) {
  blobShadow(sx + 1, sy + 1.4, 14, 5, 0.85);
  ell(sx, sy + 0.6, 14, 4.6, 'rgba(150,116,70,.25)');
  // 上壳：暖砂渐变 + 放射肋 + 亮边
  const g = ctx.createLinearGradient(sx - 10, sy - 11, sx + 10, sy - 1);
  g.addColorStop(0, '#f7ead0'); g.addColorStop(0.5, '#e3d0a8'); g.addColorStop(1, '#b79c70');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(sx, sy - 2.4, 12, 9.2, 0, Math.PI, 0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(140,112,72,.6)'; ctx.lineWidth = 1.4;
  for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(sx, sy - 11.4); ctx.quadraticCurveTo(sx + i * 4.9, sy - 6.2, sx + i * 5.4, sy - 2); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(255,248,230,.85)'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(sx - 8.6, sy - 6.6); ctx.quadraticCurveTo(sx - 6, sy - 9.8, sx - 2.4, sy - 10.8); ctx.stroke();
  // 下壳 + 壳内亮面
  ctx.fillStyle = '#cdb888'; ctx.beginPath(); ctx.ellipse(sx, sy - 1.2, 12, 3.8, 0, 0, 6.2832); ctx.fill();
  ctx.fillStyle = '#f8eeda'; ctx.beginPath(); ctx.ellipse(sx, sy - 1.6, 8, 2.2, 0, 0, 6.2832); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.ellipse(sx - 1.6, sy - 2, 4.4, 1, 0, 0, 6.2832); ctx.fill();
  // 小气泡
  circ(sx - 13.5, sy - 8.6, 1.5, 'rgba(232,248,252,.55)'); circ(sx + 12.6, sy - 11.4, 1.2, 'rgba(232,248,252,.45)');
};

OBJ_PAINTERS['sdead'] = function (o, sx, sy, time, seed) {
  blobShadow(sx, sy + 1, 20, 6, 0.7);
  ell(sx, sy - 1, 23, 8.4, 'rgba(86,160,172,.34)');
  ell(sx - 4, sy - 1.4, 14, 4.6, 'rgba(170,222,228,.34)');
  ctx.save(); ctx.translate(sx, sy - 7.5); ctx.rotate(0.14);
  // 尾鳍 + 背鳍
  const fg = ctx.createLinearGradient(0, -8, 0, 8);
  fg.addColorStop(0, '#9cc6d8'); fg.addColorStop(1, '#6b96ac');
  ctx.fillStyle = fg;
  ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(23, -7.6); ctx.lineTo(20.4, 0); ctx.lineTo(24, 7.2); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-2, -6.4); ctx.lineTo(5, -12.6); ctx.lineTo(8.4, -5.2); ctx.closePath(); ctx.fill();
  // 鱼身：背深腹亮
  const bg = ctx.createLinearGradient(0, -8, 0, 8);
  bg.addColorStop(0, '#7fa9c0'); bg.addColorStop(0.45, '#b6d6e4'); bg.addColorStop(0.8, '#eef8fb'); bg.addColorStop(1, '#cfe4ec');
  ctx.fillStyle = bg; ctx.beginPath(); ctx.ellipse(0, 0, 15.4, 7.6, 0, 0, 6.2832); ctx.fill();
  // 鳃盖弧 + 鳞光
  ctx.strokeStyle = 'rgba(70,104,120,.6)'; ctx.lineWidth = 1.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(-5, 0, 5.2, -0.95, 0.95); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.5)';
  for (const [dx, dy] of [[-0.4, -2.6], [3.6, -0.8], [0.4, 1.8], [6, 2.2], [7.6, -1.8]]) { ctx.beginPath(); ctx.ellipse(dx, dy, 1.6, 0.9, 0.5, 0, 6.2832); ctx.fill(); }
  ctx.beginPath(); ctx.ellipse(1, -4.2, 8.6, 1.6, -0.04, 0, 6.2832); ctx.fill();
  // 躺平的叉眼
  line(-8.8, -3.8, -5.4, -0.6, '#243440', 1.9); line(-5.4, -3.8, -8.8, -0.6, '#243440', 1.9);
  line(-14.6, 1.8, -12.8, 3.4, '#243440', 1.6);
  ctx.restore();
  // 水光
  ctx.strokeStyle = 'rgba(232,250,252,.5)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.ellipse(sx - 10, sy - 0.6, 6.4, 2, 0, 0.2, 2.7); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(sx + 12, sy + 1.4, 4.4, 1.4, 0, 0.3, 2.8); ctx.stroke();
};

OBJ_PAINTERS['drift'] = function (o, sx, sy, time, seed) {
  blobShadow(sx + 2, sy + 3.4, 20, 6.4, 0.9);
  ctx.save(); ctx.translate(sx, sy - 5); ctx.rotate(-0.18);
  // 浮木：上亮下暗的暖木渐变 + 木纹受光线
  const g = ctx.createLinearGradient(0, -7, 0, 7);
  g.addColorStop(0, '#e0bc86'); g.addColorStop(0.4, '#b28a58'); g.addColorStop(1, '#6e5236');
  ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(-19, -6.4, 38, 12.8, 6.4); ctx.fill();
  ctx.strokeStyle = 'rgba(255,236,196,.55)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-13, -3.4); ctx.quadraticCurveTo(-2, -4.8, 11, -3.2); ctx.stroke();
  ctx.strokeStyle = 'rgba(84,58,32,.55)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-12, 1.2); ctx.quadraticCurveTo(0, 0.2, 13, 1.8); ctx.stroke();
  line(-7.4, -5, -7, 5, 'rgba(84,58,32,.6)', 1.5); line(7.6, -5.4, 8, 5.2, 'rgba(84,58,32,.6)', 1.5);
  ell(1.6, 0.2, 2.2, 1.5, 'rgba(84,58,32,.5)');
  ell(-16.4, -1.4, 2.4, 3.2, 'rgba(255,236,196,.28)');
  ctx.restore();
};

OBJ_PAINTERS['shell'] = function (o, sx, sy, time, seed) {
  blobShadow(sx + 0.8, sy + 1.2, 9.4, 3.6, 0.8);
  // 扇贝：暖粉渐变 + 放射肋 + 顶部受光
  const g = ctx.createLinearGradient(sx - 6, sy - 10, sx + 6, sy - 1);
  g.addColorStop(0, '#fff1ea'); g.addColorStop(0.5, '#ffc9ba'); g.addColorStop(1, '#e2958a');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy - 2.4, 8.8, Math.PI, 0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(200,120,106,.65)'; ctx.lineWidth = 1.2; ctx.lineCap = 'round';
  for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(sx, sy - 2.8); ctx.quadraticCurveTo(sx + i * 3.6, sy - 5.6, sx + i * 4.4, sy - 9.2 + Math.abs(i) * 1.4); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(sx, sy - 2.8, 6.2, Math.PI * 1.12, Math.PI * 1.52); ctx.stroke();
  circ(sx - 3.2, sy - 6.6, 1.3, 'rgba(255,255,255,.7)');
};

OBJ_PAINTERS['pond'] = function (o, sx, sy, time, seed) {
  // 泥岸暗影 + 水面由深到浅
  ell(sx, sy - 0.4, 32.6, 16.4, 'rgba(46,76,58,.3)');
  const g = ctx.createRadialGradient(sx - 5, sy - 3, 2, sx, sy, 31);
  g.addColorStop(0, '#5fb6cf'); g.addColorStop(0.55, '#2f7f9e'); g.addColorStop(1, '#1f5c7c');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(sx, sy - 1, 28.4, 14.2, 0, 0, 6.2832); ctx.fill();
  // 水边一圈受光亮沿
  ctx.strokeStyle = 'rgba(190,238,242,.5)'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.ellipse(sx, sy - 1, 27.6, 13.6, 0, Math.PI * 1.05, Math.PI * 1.72); ctx.stroke();
  // 涟漪
  const r = 7 + Math.sin(time * 1.6 + seed) * 3.4;
  ctx.strokeStyle = 'rgba(225,246,250,.5)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.ellipse(sx - 5, sy - 2.6, r, r * 0.4, 0, 0, 6.2832); ctx.stroke();
  ctx.strokeStyle = 'rgba(225,246,250,.34)';
  ctx.beginPath(); ctx.ellipse(sx + 7, sy + 2.2, r * 0.7, r * 0.26, 0, 0, 6.2832); ctx.stroke();
  // 天光反光
  ell(sx - 12, sy - 6.4, 6.4, 2.2, 'rgba(232,250,255,.4)');
  ell(sx + 10, sy - 5.6, 3.6, 1.2, 'rgba(232,250,255,.26)');
};

OBJ_PAINTERS['fish'] = function (o, sx, sy, time, seed) {
  const ph = (time * 0.9 + seed) % 3;
  const k = ph < 1 ? ph : 0;
  // 涟漪
  ctx.strokeStyle = `rgba(210,244,252,${0.55 * (1 - k * 0.6)})`; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.ellipse(sx, sy - 1, 14 + k * 12, 5.6 + k * 4.6, 0, 0, 6.2832); ctx.stroke();
  ctx.strokeStyle = `rgba(210,244,252,${0.34 * (1 - k)})`; ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.ellipse(sx, sy - 1, 8 + k * 9, 3.4 + k * 3, 0, 0, 6.2832); ctx.stroke();
  if (ph < 0.62) {
    const jy = Math.sin(ph / 0.62 * Math.PI) * 11;
    const bx = sx + 2, by = sy - 4 - jy;
    ctx.save(); ctx.translate(bx, by); ctx.rotate(-0.25);
    // 尾鳍 / 背鳍（渐变）
    const fg = ctx.createLinearGradient(0, -6, 0, 5);
    fg.addColorStop(0, '#6fb4d0'); fg.addColorStop(1, '#3a84a8');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.moveTo(-6.6, 0); ctx.lineTo(-13.4, -4.8); ctx.lineTo(-12, 0); ctx.lineTo(-13.4, 4.4); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(0.6, -3); ctx.lineTo(4.4, -6.8); ctx.lineTo(6.4, -2.4); ctx.closePath(); ctx.fill();
    // 鱼身：背深腹亮
    const bg = ctx.createLinearGradient(0, -4.4, 0, 4.4);
    bg.addColorStop(0, '#3f8ab2'); bg.addColorStop(0.55, '#7cc0dc'); bg.addColorStop(1, '#e6f7fd');
    ctx.fillStyle = bg; ctx.beginPath(); ctx.ellipse(0, 0, 8.6, 3.9, 0, 0, 6.2832); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(0.6, -1.4, 5, 1.2, -0.05, 0, 6.2832); ctx.fill();
    circ(4.8, -0.9, 1.15, '#14232e'); circ(4.5, -1.3, 0.42, 'rgba(255,255,255,.9)');
    ctx.restore();
    // 水珠飞溅
    circ(sx - 7, sy - 2 - jy * 0.4, 1.6, 'rgba(238,251,255,.75)'); circ(sx + 11, sy - 1 - jy * 0.3, 1.2, 'rgba(238,251,255,.65)');
  }
};

OBJ_PAINTERS['wreck'] = function (o, sx, sy, time, seed) {
  blobShadow(sx, sy + 5, 48, 15);
  line(sx + 18, sy - 20, sx + 30, sy - 78, OUT, 6.4); line(sx + 18, sy - 20, sx + 30, sy - 78, '#7a5636', 3.6);
  line(sx + 20.6, sy - 22, sx + 32.6, sy - 78, 'rgba(226,188,130,.55)', 1.2);
  poly([[sx + 29, sy - 78], [sx + 53, sy - 64], [sx + 30, sy - 52]], '#b8ada0');
  poly([[sx + 33, sy - 70], [sx + 45, sy - 63], [sx + 34, sy - 57]], '#d8cfc0');
  // 船体：木板分层明暗
  const hg = ctx.createLinearGradient(sx - 44, sy - 34, sx + 40, sy);
  hg.addColorStop(0, '#8a6440'); hg.addColorStop(0.5, '#6c4a2e'); hg.addColorStop(1, '#4a3220');
  ctx.fillStyle = hg;
  ctx.beginPath(); ctx.moveTo(sx - 48, sy - 2); ctx.lineTo(sx + 44, sy); ctx.lineTo(sx + 30, sy - 30); ctx.lineTo(sx - 30, sy - 34); ctx.lineTo(sx - 44, sy - 20); ctx.closePath(); ctx.fill();
  poly([[sx - 40, sy - 18], [sx + 28, sy - 27], [sx + 34, sy - 8], [sx - 38, sy - 6]], '#8c663c');
  poly([[sx - 40, sy - 18], [sx + 28, sy - 27], [sx + 29, sy - 23], [sx - 40, sy - 14]], 'rgba(238,200,140,.4)');
  for (let i = -3; i <= 2; i++) line(sx + i * 15 - 4, sy - 20 + i * 2.2, sx + i * 15 + 8, sy - 22 + i * 2.2, 'rgba(50,32,16,.5)', 1.5);
  line(sx - 26, sy - 24, sx - 22, sy - 8, '#3d2814', 2.1); line(sx - 6, sy - 26, sx - 4, sy - 8, '#3d2814', 2.1);
  line(sx + 14, sy - 28, sx + 15, sy - 9, '#3d2814', 2.1);
  poly([[sx - 10, sy - 30], [sx + 14, sy - 34], [sx + 18, sy - 22], [sx - 6, sy - 20]], '#241c14');
  poly([[sx - 44, sy - 20], [sx - 30, sy - 34], [sx - 26, sy - 24], [sx - 38, sy - 12]], 'rgba(0,0,0,.25)');
  // 船头受光棱
  ctx.strokeStyle = 'rgba(246,214,160,.55)'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(sx - 44, sy - 20); ctx.lineTo(sx - 30, sy - 34); ctx.lineTo(sx + 28, sy - 28); ctx.stroke();
  if (!o.looted) { circ(sx - 30, sy - 12, 4, '#e9c46a'); circ(sx - 31.2, sy - 13.2, 1.3, 'rgba(255,245,200,.85)'); }
};