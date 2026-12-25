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

/* 风力动画状态：由 scene.js 每帧更新；植物类物件的 time 改用 animT
 *   - 无风（wind=0）：animT 冻结 → 叶子的 sin(time…) 常量，完全静止；
 *   - 小/中/大风：animT 以 0.55 / 1.0 / 1.45 倍速前进 → 风越大摆得越快。
 *   - 动物、火焰、水波、晾晒等非植物仍用真实 time，保持各自的常驻动画。 */
const WIND_STATE = { level: 0, rate: 0, amp: 0, animT: 0 };
/* 植物摆动幅度缩放：无风时 amp=0，所有植物严格回正不动；小 / 中 / 大风按 WIND_ANIM_AMP 逐档放大 */
function wsway(v) { return v * (WIND_STATE.amp || 0); }
const WIND_PLANTS = {
  palm: 1, tree: 1, bush: 1, fern: 1, flower: 1, bamboo: 1, grass: 1, vine: 1, mush: 1,
  pandanus: 1, seagrape: 1, saltgrass: 1, glasswort: 1, mangrove: 1,
  potato: 1, crop_potato: 1, chili: 1, crop_chili: 1, garlic: 1, crop_garlic: 1,
  banana: 1, papaya: 1, herb: 1, betel: 1, fanpalm: 1, banyan: 1, ironwood: 1, teak: 1,
  fir: 1, oak: 1, birch: 1, willow: 1, bilberry: 1, moss: 1, lichen: 1,
};

function drawObjShape(o, sx, sy, time) {
  const seed = (o.x * 13 + o.y * 7) % 97;
  const paint = OBJ_PAINTERS[o.t];
  if (!paint) return;
  const t = WIND_PLANTS[o.t] ? WIND_STATE.animT : time;
  paint(o, sx, sy, t, seed);
}