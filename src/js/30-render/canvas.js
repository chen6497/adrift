/* 画布 & 基础绘图原语（油画感绘制工具集） */
/* =========================================================
 * 渲染：预烘焙油画地表 / 悬崖山体 / 物件 / 角色 / 光照 / 天气
 * 美术方向（v0.12 大改）：阳光明媚的手绘插画风——松石绿海水、奶油暖沙、
 *   多层受光植被、暖色砂岩、云朵般柔和的迷雾；物件不靠黑边定义，靠受光面 / 暗面 / 高光。
 * ========================================================= */
const cv = $('cv');
let ctx = cv.getContext('2d');
const lightCv = document.createElement('canvas'), lightCtx = lightCv.getContext('2d');
let W = 0, H = 0, DPR = 1;
const TW = 64, TH = 32;          // 图块宽高
const OUT = 'rgba(34,44,34,.40)'; // 描边色：极淡的暖深绿（只做“收边”，不再有剪贴画黑线）
const OUT_K = 0.6;                // 描边粗细系数
let terrainCv = null, TOY = 46;   // 预烘焙地表画布与顶部留白
let shadowCv = null, fogPuffs = null, fogSeaCv = null, grainCv = null, wetCv = null;  // 复用的小贴图

/* 颜色工具：hex → [r,g,b]；shade(hex, k) k>1 提亮、k<1 压暗；mix 两色混合 */
function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
function shade(hex, k, sat) {
  const c = hexRgb(hex);
  let r = c[0] * k, g = c[1] * k, b = c[2] * k;
  if (sat && k > 1) { const m = (r + g + b) / 3; r += (r - m) * sat; g += (g - m) * sat; b += (b - m) * sat; }
  return 'rgb(' + clamp(r | 0, 0, 255) + ',' + clamp(g | 0, 0, 255) + ',' + clamp(b | 0, 0, 255) + ')';
}
function rgba(hex, a) { const c = hexRgb(hex); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
function mixHex(a, b, t) {
  const A = hexRgb(a), B = hexRgb(b);
  return 'rgb(' + Math.round(A[0] + (B[0] - A[0]) * t) + ',' + Math.round(A[1] + (B[1] - A[1]) * t) + ',' + Math.round(A[2] + (B[2] - A[2]) * t) + ')';
}

/* 由填色推导“有色线稿”：描边取填色的暗版（不是黑边），且更淡更细 */
function outlineFor(fill) {
  if (typeof fill === 'string' && fill.length === 7 && fill[0] === '#') {
    const r = parseInt(fill.slice(1, 3), 16), g = parseInt(fill.slice(3, 5), 16), b = parseInt(fill.slice(5, 7), 16);
    return 'rgba(' + ((r * 0.5) | 0) + ',' + ((g * 0.5) | 0) + ',' + ((b * 0.5) | 0) + ',.55)';
  }
  return OUT;
}

/* ---------- 油画小工具（供物件 / 地表复用） ---------- */
/* 柔边色斑：由外到内叠几层低透明椭圆，像画笔点上去的一团颜色 */
function dab(x, y, rx, ry, col, a, rot) {
  ctx.save();
  ctx.globalAlpha = a === undefined ? 1 : a;
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot || 0, 0, 6.2832); ctx.fill();
  ctx.restore();
}
/* 圆头笔触：一条带粗细的弧线 */
function brush(x1, y1, x2, y2, x3, y3, col, w, a) {
  ctx.save();
  if (a !== undefined) ctx.globalAlpha = a;
  ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(x2, y2, x3, y3); ctx.stroke();
  ctx.restore();
}
/* 径向柔光（受光高光 / 阴影洇开） */
function glow(x, y, r, rgb, a) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

/* 一次性生成复用贴图 */
function buildSprites() {
  // 1) 接触阴影：偏冷的深绿蓝，边缘完全化开（太阳在左上 → 影子略偏右下）
  shadowCv = document.createElement('canvas'); shadowCv.width = shadowCv.height = 128;
  const sc = shadowCv.getContext('2d');
  const sg = sc.createRadialGradient(64, 64, 4, 64, 64, 64);
  sg.addColorStop(0, 'rgba(16,54,42,.52)'); sg.addColorStop(0.45, 'rgba(18,58,46,.3)'); sg.addColorStop(1, 'rgba(20,62,50,0)');
  sc.fillStyle = sg; sc.fillRect(0, 0, 128, 128);
  // 2) 积云迷雾：每个 puff 是一团「左上暖白受光、右下淡蓝影」的晴天积云（半透，云缝透出海色）
  fogPuffs = [];
  for (let v = 0; v < 4; v++) {
    const c = document.createElement('canvas'); c.width = c.height = 192;
    const g = c.getContext('2d');
    const blob = (x, y, r, col, a) => {
      const rg = g.createRadialGradient(x - r * 0.22, y - r * 0.26, r * 0.06, x, y, r);
      rg.addColorStop(0, 'rgba(' + col + ',' + a + ')'); rg.addColorStop(0.55, 'rgba(' + col + ',' + (a * 0.95) + ')'); rg.addColorStop(1, 'rgba(' + col + ',0)');
      g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill();
    };
    const pts = [];
    for (let i = 0; i < 6; i++) {
      const a = hash2(i, v, 51) * 6.2832, rr = i === 0 ? 0 : 22 + hash2(i, v, 53) * 24;
      pts.push([96 + Math.cos(a) * rr, 96 + Math.sin(a) * rr * 0.74, 38 + hash2(i, v, 55) * 20]);
    }
    // 底：淡蓝灰云底（只占下半，像积云的阴影面）
    for (const p of pts) blob(p[0] + 5, p[1] + 12, p[2], '150,196,226', 0.85);
    // 中：奶白云体
    for (const p of pts) blob(p[0], p[1] - 1, p[2] * 0.9, '255,251,242', 0.94);
    // 顶：暖白受光（左上鼓起的云头）
    for (const p of pts) blob(p[0] - p[2] * 0.2, p[1] - p[2] * 0.3, p[2] * 0.62, '255,255,252', 0.97);
    fogPuffs.push(c);
  }
  // 3) 海面上更薄的雾带（透出海水；边缘完全化开）
  const fc = document.createElement('canvas'); fc.width = fc.height = 128;
  const fg = fc.getContext('2d');
  const frg = fg.createRadialGradient(64, 62, 4, 64, 64, 64);
  frg.addColorStop(0, 'rgba(226,248,250,.62)'); frg.addColorStop(0.5, 'rgba(210,242,247,.4)'); frg.addColorStop(1, 'rgba(200,238,246,0)');
  fg.fillStyle = frg; fg.fillRect(0, 0, 128, 128);
  fogSeaCv = fc;
  // 4) 退潮湿沙：亮暖沙心 → 边缘透明
  const wc = document.createElement('canvas'); wc.width = 128; wc.height = 72;
  const wg = wc.getContext('2d');
  wg.save(); wg.translate(64, 36); wg.scale(1, 0.56);
  const wrg = wg.createRadialGradient(0, -6, 6, 0, 0, 62);
  wrg.addColorStop(0, 'rgba(247,224,178,.62)'); wrg.addColorStop(0.5, 'rgba(240,212,164,.56)'); wrg.addColorStop(0.82, 'rgba(228,196,148,.34)'); wrg.addColorStop(1, 'rgba(226,196,146,0)');
  wg.fillStyle = wrg; wg.beginPath(); wg.arc(0, 0, 62, 0, 6.2832); wg.fill();
  wg.restore();
  wetCv = wc;
  // 5) 纸面颗粒
  grainCv = document.createElement('canvas'); grainCv.width = grainCv.height = 192;
  const gg = grainCv.getContext('2d'), img = gg.createImageData(192, 192), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const v = 96 + Math.floor(rnd() * 96); d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
  gg.putImageData(img, 0, 0);
}

function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth; H = window.innerHeight;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  lightCv.width = cv.width; lightCv.height = cv.height;
  // 分辨率 / DPR 变了，物件贴图缓存需要按新清晰度重建（首次渲染时按需生成）
  if (typeof clearObjSpriteCache === 'function' && cv.width) clearObjSpriteCache();
  if (typeof syncHudScale === 'function') syncHudScale();   // 左上状态栏 / 右上时钟随窗口同步缩放
}

/* ---------- 基础形状 ---------- */
function poly(pts, fill, stroke, lw) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  strokePath(fill, stroke, lw);
}
function strokePath(fill, stroke, lw) {
  if (!stroke) return;
  const isOut = stroke === OUT;   // 统一描边 → 有色线稿 + 收细
  ctx.strokeStyle = isOut ? outlineFor(fill) : stroke;
  ctx.lineWidth = (lw || 2) * (isOut ? OUT_K : 1);
  ctx.lineJoin = 'round'; ctx.stroke();
}
function circ(x, y, r, fill, stroke, lw) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  strokePath(fill, stroke, lw);
}
function ell(x, y, rx, ry, fill, stroke, lw) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 6.2832);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  strokePath(fill, stroke, lw);
}
function line(x1, y1, x2, y2, col, lw) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.strokeStyle = col; ctx.lineWidth = lw || 2; ctx.lineCap = 'round'; ctx.stroke();
}
function shadow(x, y, rx, ry) { ell(x, y, rx, ry, 'rgba(0,0,0,.26)'); }