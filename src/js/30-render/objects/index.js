/* =========================================================
 * 物件绘制注册表
 *   blobShadow / leafBlob / leafDab : 公共绘制小工具（油画感）
 *   每个物件类型在 objects/*.js 里注册自己的 painter：
 *     OBJ_PAINTERS['palm'] = function (o, sx, sy, time, seed) { ... }
 *   seed 是按物件坐标算出的稳定随机种子（0~96）
 * ========================================================= */
const OBJ_PAINTERS = {};

/* 接触软阴影：太阳在左上，影子略偏右下；偏冷绿而不是死黑 */
function blobShadow(x, y, rx, ry, k) {
  k = k || 1;
  if (shadowCv) {
    ctx.save();
    ctx.globalAlpha = k;
    ctx.drawImage(shadowCv, x - rx * 1.15 + rx * 0.16, y - ry * 1.15 + ry * 0.16, rx * 2.3, ry * 2.3);
    ctx.restore();
    return;
  }
  ell(x + rx * 0.1, y + ry * 0.1, rx, ry, `rgba(16,54,42,${0.22 * k})`);
}

/* 不规则叶团轮廓（避免“完美圆”的贴纸感） */
function blobPath(x, y, r, seed, n, flat) {
  n = n || 7;
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const a = i / n * 6.2832;
    const rr = r * (0.88 + hash2(seed | 0, i, 7) * 0.26);
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * (flat || 0.94);
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

/* 油画叶团：暗底 → 主色 → 左上受光黄绿 → 右下冷影，最后几笔小叶 */
function leafBlob(x, y, r, col, lw) {
  const sd = ((x * 31 + y * 17) | 0);
  // 底：偏右下的冷暗影（把叶团从背景里“托”起来）
  ctx.fillStyle = 'rgba(12,50,42,.42)';
  blobPath(x + r * 0.12, y + r * 0.16, r * 1.02, sd + 3, 7, 0.94); ctx.fill();
  // 主色体块
  ctx.fillStyle = col;
  blobPath(x, y, r, sd, 7, 0.94); ctx.fill();
  // 左上受光面：偏暖的亮色
  const lit = mixHex(typeof col === 'string' && col[0] === '#' ? col : '#3a8a4a', '#d6f08a', 0.5);
  ctx.save(); ctx.globalAlpha = 0.5; ctx.fillStyle = lit;
  ctx.beginPath(); ctx.ellipse(x - r * 0.3, y - r * 0.34, r * 0.56, r * 0.36, -0.55, 0, 6.2832); ctx.fill();
  ctx.restore();
  // 右下冷影
  ctx.save(); ctx.globalAlpha = 0.42; ctx.fillStyle = '#0d3d38';
  ctx.beginPath(); ctx.ellipse(x + r * 0.3, y + r * 0.34, r * 0.62, r * 0.36, -0.5, 0, 6.2832); ctx.fill();
  ctx.restore();
  // 叶簇小笔触（亮面）
  ctx.save(); ctx.globalAlpha = 0.55; ctx.strokeStyle = '#eaf7a8'; ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const a = -2.7 + i * 0.75 + hash2(sd, i, 11) * 0.4;
    const px = x - r * 0.18 + Math.cos(a) * r * 0.28, py = y - r * 0.2 + Math.sin(a) * r * 0.24;
    ctx.lineWidth = Math.max(1.1, r * 0.1);
    ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(px + Math.cos(a) * r * 0.2, py + Math.sin(a) * r * 0.16 - 2, px + Math.cos(a) * r * 0.42, py + Math.sin(a) * r * 0.3); ctx.stroke();
  }
  ctx.restore();
  // 极淡收边
  ctx.strokeStyle = outlineFor(col); ctx.lineWidth = (lw || 2.4) * 0.45; ctx.lineJoin = 'round';
  ctx.stroke();
}

/* 单片画意叶：从 (x,y) 朝 ang 方向长出一片带受光的叶（可用于灌木 / 蕨 / 大叶植物） */
function leafDab(x, y, len, ang, col, litCol, wpc) {
  const w = wpc || 1;
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  const L = len, Wd = len * 0.36 * w;
  // 主色叶形
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(L * 0.45, -Wd, L, 0); ctx.quadraticCurveTo(L * 0.45, Wd, 0, 0); ctx.closePath(); ctx.fill();
  // 叶脉亮线
  ctx.strokeStyle = litCol || 'rgba(220,245,160,.55)'; ctx.lineWidth = Math.max(1, len * 0.055); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(L * 0.08, 0); ctx.lineTo(L * 0.92, 0); ctx.stroke();
  // 上半叶受光
  ctx.save(); ctx.globalAlpha = 0.4; ctx.fillStyle = litCol || '#d8f28c';
  ctx.beginPath(); ctx.moveTo(L * 0.1, 0); ctx.quadraticCurveTo(L * 0.45, -Wd * 0.9, L * 0.9, 0); ctx.quadraticCurveTo(L * 0.45, -Wd * 0.2, L * 0.1, 0); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.restore();
}

function drawObjShape(o, sx, sy, time) {
  const seed = (o.x * 13 + o.y * 7) % 97;
  const paint = OBJ_PAINTERS[o.t];
  if (paint) paint(o, sx, sy, time, seed);
}