/* =========================================================
 * 开场 CG（v0.15 重做）：暴风雨夜 · 沉船 → 巨浪掀翻 → 黑海漂木 → 无线电 → 睁眼 · 晨光沙滩与船骸
 * 整段都是手绘油画法：厚涂云层 / 受光浪脊 / 泡沫白尖 / 暖光晕，与游戏内阳光海岛同一套笔触语言。
 * 分镜：sail(0–4.2) · deck(4.2–8.2) · capsize(8.2–12.4) · plank+dark(12.4–27) · wake(27–39.3)
 * ========================================================= */
const CG_T = { sail: 0, deck: 4.2, capsize: 8.2, plank: 12.4, dark: 22.5, wake: 27.0 };
const CG_END_T = 39.3;     // 总时长：之后进入游戏
const CG_AWAKE_T = 37.6;   // 从这里开始化白

/* 闪电事件：t0 起始 / dur 持续 / amp 强度 / seed 分叉种子 / x 落点(0~1) / bolt 是否画闪电主干 */
const CG_LIGHTNING = [
  { t0: 1.20, dur: 0.55, amp: 0.34, seed: 11, x: 0.14, bolt: 1 },
  { t0: 3.10, dur: 0.60, amp: 0.56, seed: 23, x: 0.80, bolt: 1 },
  { t0: 5.55, dur: 0.50, amp: 0.70, seed: 37, x: 0.86, bolt: 1 },
  { t0: 7.55, dur: 0.42, amp: 0.42, seed: 41, x: 0.30, bolt: 0 },
  { t0: 8.45, dur: 0.80, amp: 1.00, seed: 53, x: 0.90, bolt: 1 },
  { t0: 11.15, dur: 0.42, amp: 0.42, seed: 59, x: 0.22, bolt: 0 },
  { t0: 13.65, dur: 0.52, amp: 0.52, seed: 67, x: 0.20, bolt: 1 },
  { t0: 18.95, dur: 0.58, amp: 0.64, seed: 79, x: 0.74, bolt: 1 },
  { t0: 23.55, dur: 0.52, amp: 0.30, seed: 83, x: 0.40, bolt: 0 },
];

function cgEase(u) { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }
function cgSeg(t, a, b) { return clamp((t - a) / (b - a), 0, 1); }
function cgStrokeP(p, col, lw) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(p); }
function cgBlob(x, y, rx, ry, col, rot) { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot || 0, 0, 6.2832); ctx.fill(); }
/* 柔边色团（径向渐变，边缘完全化开）：用于水面漫过的暗部 / 光晕 */
function cgSoft(x, y, rx, ry, rgb, a) {
  ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, rx * 0.22, 0, 0, rx);
  g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(0.6, `rgba(${rgb},${a * 0.84})`); g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rx, 0, 6.2832); ctx.fill(); ctx.restore();
}

/* ---------- 闪电 ---------- */
function cgFlash(t) {
  let a = 0, seed = 1, x = 0.5, bolt = 0, age = 1;
  for (const e of CG_LIGHTNING) {
    const d = t - e.t0;
    if (d < 0 || d > e.dur) continue;
    const flick = 0.72 + 0.28 * Math.sin(d * 64 + e.seed);
    const env = Math.min(1, d / 0.04) * Math.pow(1 - d / e.dur, 1.5);
    const v = e.amp * env * flick;
    if (v > a) { a = v; seed = e.seed; x = e.x; bolt = e.bolt; age = d; }
  }
  return { a, seed, x, bolt, age };
}
function cgBolt(fx, seed, alpha) {
  if (alpha <= 0.02) return;
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const top = H * 0.01, endY = H * 0.46;
  const pts = [[fx * W, top]];
  let px = fx * W, py = top;
  const n = 7;
  for (let i = 1; i <= n; i++) {
    px += (hash2(i, seed, 91) - 0.5) * 78;
    py += (endY - top) / n;
    pts.push([px, py]);
  }
  const draw = (pp, w, col, blur) => {
    ctx.beginPath(); ctx.moveTo(pp[0][0], pp[0][1]);
    for (let i = 1; i < pp.length; i++) ctx.lineTo(pp[i][0], pp[i][1]);
    ctx.strokeStyle = col; ctx.lineWidth = w; ctx.shadowColor = 'rgba(170,205,255,.9)'; ctx.shadowBlur = blur; ctx.stroke();
  };
  draw(pts, 7, `rgba(140,184,255,${alpha * 0.55})`, 28);
  draw(pts, 2.6, `rgba(242,249,255,${alpha})`, 12);
  // 分叉
  const bi = 3 + Math.floor(hash2(seed, 2, 93) * 3);
  const bp = [pts[bi]];
  let bx = pts[bi][0], by = pts[bi][1];
  const dir = hash2(seed, 3, 97) > 0.5 ? 1 : -1;
  for (let i = 0; i < 4; i++) { bx += (18 + hash2(i, seed, 95) * 34) * dir; by += 20 + hash2(i, seed, 99) * 16; bp.push([bx, by]); }
  draw(bp, 3.6, `rgba(150,196,255,${alpha * 0.5})`, 18);
  draw(bp, 1.4, `rgba(242,249,255,${alpha * 0.9})`, 8);
  ctx.restore();
}

/* ---------- 暴风云贴图（一次性生成） ---------- */
let cgCloudSpr = null;
function cgClouds() {
  if (cgCloudSpr) return cgCloudSpr;
  const mk = (lo, mid, hi) => {
    const c = document.createElement('canvas'); c.width = 640; c.height = 300;
    const g = c.getContext('2d');
    const blob = (x, y, r, col, a) => {
      const rg = g.createRadialGradient(x, y, r * 0.18, x, y, r);
      rg.addColorStop(0, `rgba(${col},${a})`); rg.addColorStop(0.58, `rgba(${col},${a * 0.78})`); rg.addColorStop(1, `rgba(${col},0)`);
      g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill();
    };
    // 云底（暗）
    for (let i = 0; i < 16; i++) blob(70 + hash2(i, 1, 31) * 500, 175 + hash2(i, 2, 31) * 64, 66 + hash2(i, 3, 31) * 56, lo, 0.86);
    // 云团（中调，翻滚隆起的云头；大小两层让边缘更蓬松）
    for (let i = 0; i < 15; i++) {
      const x = 76 + hash2(i, 4, 33) * 488, y = 108 + Math.abs(Math.sin(i * 1.3)) * 60 + hash2(i, 5, 33) * 42;
      const r = 44 + hash2(i, 6, 33) * 50;
      blob(x, y, r, mid, 0.70);
      blob(x - r * 0.32, y - r * 0.42, r * 0.52, hi, 0.26);
      blob(x + r * 0.5, y + r * 0.3, r * 0.56, lo, 0.42);
    }
    for (let i = 0; i < 18; i++) {
      const x = 70 + hash2(i, 7, 35) * 500, y = 96 + hash2(i, 8, 35) * 80;
      blob(x, y, 18 + hash2(i, 9, 35) * 24, mid, 0.36);
    }
    // 四边柔化（避免贴图出现直边）
    g.globalCompositeOperation = 'destination-in';
    const mxx = g.createLinearGradient(0, 0, 640, 0);
    mxx.addColorStop(0, 'rgba(0,0,0,0)'); mxx.addColorStop(0.14, 'rgba(0,0,0,1)'); mxx.addColorStop(0.86, 'rgba(0,0,0,1)'); mxx.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = mxx; g.fillRect(0, 0, 640, 300);
    const myy = g.createLinearGradient(0, 0, 0, 300);
    myy.addColorStop(0, 'rgba(0,0,0,0)'); myy.addColorStop(0.18, 'rgba(0,0,0,1)'); myy.addColorStop(0.80, 'rgba(0,0,0,1)'); myy.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = myy; g.fillRect(0, 0, 640, 300);
    return c;
  };
  cgCloudSpr = {
    dark: mk('6,10,22', '18,30,52', '50,74,108'),
    mid: mk('10,17,32', '28,45,72', '74,102,140'),
    lit: mk('20,32,56', '58,86,124', '182,210,244'),
  };
  return cgCloudSpr;
}
function cgCloudLayer(t, spr, yFrac, scale, speed, alpha, seed, hz) {
  if (!spr) return;
  const cw = 640 * scale, ch = 300 * scale;
  const total = W + cw * 2;
  for (let i = 0; i < 4; i++) {
    const sp = speed * (0.8 + hash2(i, seed, 41) * 0.5);
    const x = ((hash2(i, seed, 43) * total + t * sp) % total) - cw;
    const y = (yFrac + (hash2(i, seed, 45) - 0.5) * 0.05) * hz - ch * 0.56;
    ctx.globalAlpha = alpha * (0.72 + hash2(i, seed, 47) * 0.34);
    ctx.drawImage(spr, x, y, cw, ch);
  }
  ctx.globalAlpha = 1;
}
function cgDrawStormSky(t, hz, fl) {
  let g = ctx.createLinearGradient(0, 0, 0, hz + 6);
  g.addColorStop(0, '#050a16'); g.addColorStop(0.38, '#0b1529'); g.addColorStop(0.72, '#162b45'); g.addColorStop(1, '#24435c');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, hz + 8);
  // 云隙后的冷月光
  const mx = W * 0.70, my = hz * 0.30;
  const rg = ctx.createRadialGradient(mx, my, 8, mx, my, H * 0.44);
  rg.addColorStop(0, 'rgba(160,196,230,.30)'); rg.addColorStop(0.35, 'rgba(110,152,196,.13)'); rg.addColorStop(1, 'rgba(90,130,180,0)');
  ctx.fillStyle = rg; ctx.fillRect(0, 0, W, hz + 4);
  cgBlob(mx, my, H * 0.032, H * 0.030, 'rgba(216,230,246,.36)');
  // 三层暴风云（远 → 近）
  const s = cgClouds();
  cgCloudLayer(t, s.mid, 0.50, H * 0.44 / 300, 9, 0.85, 3, hz);
  cgCloudLayer(t, s.dark, 0.35, H * 0.54 / 300, 15, 0.90, 5, hz);
  cgCloudLayer(t, s.lit, 0.17, H * 0.70 / 300, 24, 0.84, 8, hz);
  if (fl.a > 0.02) {
    cgCloudLayer(t, s.lit, 0.22, H * 0.64 / 300, 24, Math.min(1, fl.a * 0.72), 8, hz);
    ctx.fillStyle = `rgba(164,198,248,${fl.a * 0.30})`; ctx.fillRect(0, 0, W, hz + 8);
  }
  if (fl.bolt && fl.age < 0.28) cgBolt(fl.x, fl.seed, clamp(1 - fl.age / 0.28, 0, 1) * Math.min(1, fl.a * 1.7));
}

/* ---------- 暴雨 ---------- */
function cgRain(t, o) {
  const n = o.n || 180, spd = o.spd || 1100, len = o.len || 34, slant = o.slant === undefined ? 0.28 : o.slant;
  const w = o.w || 1.3, a = o.a || 0.28, seed = o.seed || 1, col = o.col || '206,228,255';
  ctx.strokeStyle = `rgba(${col},${a})`; ctx.lineWidth = w; ctx.lineCap = 'round';
  ctx.beginPath();
  const total = W + 460, TH2 = H + 90;
  for (let i = 0; i < n; i++) {
    const sp = spd * (0.7 + hash2(i, seed, 211) * 0.6);
    const L = len * (0.7 + hash2(i, seed, 213) * 0.6);
    const x = (((hash2(i, seed, 215) * total + t * sp * slant) % total) + total) % total - 230;
    const y = (((hash2(i, seed, 217) * TH2 + t * sp) % TH2) + TH2) % TH2 - 60;
    ctx.moveTo(x, y); ctx.lineTo(x - L * slant, y + L);
  }
  ctx.stroke();
}
function cgRainSheets(t, a) {
  for (let i = 0; i < 3; i++) {
    const span = W + 1100;
    const x = (((hash2(i, 7, 231) * span + t * (820 + i * 240)) % span)) - 480;
    ctx.save();
    ctx.transform(1, 0, -0.30, 1, 0, 0);
    const g = ctx.createLinearGradient(x, 0, x + 220, 0);
    g.addColorStop(0, 'rgba(190,216,244,0)'); g.addColorStop(0.5, `rgba(190,216,244,${a})`); g.addColorStop(1, 'rgba(190,216,244,0)');
    ctx.fillStyle = g; ctx.fillRect(x, -H * 0.2, 220, H * 1.5);
    ctx.restore();
  }
}

/* ---------- 暴风雨的海：六层涌浪 + 受光浪脊 + 白浪花 ---------- */
function cgStormSea(t, hz, roll, calm) {
  const k = 1 - clamp(calm || 0, 0, 1) * 0.74;
  let g = ctx.createLinearGradient(0, hz, 0, H);
  g.addColorStop(0, '#345a76'); g.addColorStop(0.16, '#21405c'); g.addColorStop(0.5, '#122c44'); g.addColorStop(1, '#071726');
  ctx.fillStyle = g; ctx.fillRect(0, hz, W, H - hz + 2);
  // 海平线冷光
  g = ctx.createLinearGradient(0, hz - 3, 0, hz + 32);
  g.addColorStop(0, 'rgba(166,204,232,.34)'); g.addColorStop(1, 'rgba(166,204,232,0)');
  ctx.fillStyle = g; ctx.fillRect(0, hz - 2, W, 34);
  const tops = ['#3a617e', '#325873', '#2a4c67', '#20405a', '#18344c', '#10293e'];
  const bots = ['#223f59', '#1b354e', '#152c42', '#0f2336', '#0a1b2b', '#06121e'];
  const bands = 6;
  for (let b = 0; b < bands; b++) {
    const f = b / (bands - 1);
    const base = hz + 5 + Math.pow(f, 1.5) * (H - hz) * 0.96;
    const amp = (4 + f * 36) * roll * k;
    const freq = 0.016 - f * 0.009;
    const spd = (0.8 + f * 1.6) * (0.5 + 0.5 * k);
    const wv = x => base + Math.sin(x * freq + t * spd + b * 1.9) * amp + Math.sin(x * freq * 2.15 - t * spd * 0.8 + b * 3.7) * amp * 0.36 + Math.sin(x * freq * 0.52 + t * spd * 0.42) * amp * 0.5;
    const gb = ctx.createLinearGradient(0, base - amp * 1.35, 0, base + (H - hz) * 0.44);
    gb.addColorStop(0, tops[b]); gb.addColorStop(1, bots[b]);
    ctx.fillStyle = gb;
    ctx.beginPath(); ctx.moveTo(-24, H + 24);
    for (let x = -24; x <= W + 24; x += 16) ctx.lineTo(x, wv(x));
    ctx.lineTo(W + 24, H + 24); ctx.closePath(); ctx.fill();
    // 受光浪脊
    ctx.strokeStyle = `rgba(190,224,246,${(0.10 + f * 0.17) * (0.55 + 0.45 * k)})`; ctx.lineWidth = 1.2 + f * 2.2; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let x = -24; x <= W + 24; x += 16) { const y = wv(x); if (x === -24) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
    ctx.stroke();
    // 白浪花（中景起的浪峰上）
    if (b >= 2) {
      ctx.fillStyle = '#e8f3fb';
      for (let i = 0; i < 3 + b * 3; i++) {
        const span = W + 260;
        const px = (((hash2(i, b, 311) * span - t * (26 + b * 26) * (0.5 + 0.5 * k)) % span) + span) % span - 130;
        const yTop = wv(px);
        if (yTop < base - amp * 0.42) {
          const s = 0.5 + hash2(i, b, 313) * 0.9;
          const al = (0.20 + 0.40 * f) * (0.62 + 0.38 * Math.sin(t * 2.3 + i * 1.3 + b)) * (0.4 + 0.6 * k);
          ctx.globalAlpha = clamp(al, 0, 1);
          const rw = (18 + f * 44) * s, rh = (2.6 + f * 5) * s;
          ctx.beginPath(); ctx.ellipse(px, yTop + 2, rw, rh, -0.06, 0, 6.2832); ctx.fill();
          ctx.beginPath(); ctx.ellipse(px + rw * 0.62, yTop + rh + 2.5, rw * 0.55, rh * 0.72, 0, 0, 6.2832); ctx.fill();
          ctx.globalAlpha = 1;
        }
      }
    }
  }
  // 雨打海面的小水花
  const ra = (1 - clamp(calm || 0, 0, 1)) * 0.5;
  if (ra > 0.02) {
    for (let i = 0; i < 44; i++) {
      const ph = (t * 2.4 + hash2(i, 5, 331)) % 1;
      const x = hash2(i, 1, 333) * W;
      const depth = (hash2(i, 2, 335) * 0.9 + 0.06);
      const y = hz + depth * (H - hz);
      const r = 1 + ph * 4.4 * (0.35 + depth);
      ctx.globalAlpha = (1 - ph) * ra;
      ctx.fillStyle = 'rgb(204,228,246)';
      ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.42, 0, 0, 6.2832); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

/* ---------- 渔船（侧视，局部坐标：原点 = 水线中点，船头朝右 +x） ---------- */
function cgSheerPath(off) {
  off = off || 0;
  const p = new Path2D();
  p.moveTo(-160, -46 + off);
  p.bezierCurveTo(-110, -36 + off, -20, -34 + off, 40, -42 + off);
  p.bezierCurveTo(90, -48 + off, 125, -56 + off, 162, -66 + off);
  return p;
}
function cgBoatHullPath() {
  const p = new Path2D();
  p.moveTo(-160, -46);
  p.bezierCurveTo(-110, -36, -20, -34, 40, -42);
  p.bezierCurveTo(90, -48, 125, -56, 162, -66);
  p.bezierCurveTo(158, -30, 128, 2, 100, 20);
  p.bezierCurveTo(40, 38, -80, 38, -120, 20);
  p.bezierCurveTo(-148, 10, -158, -16, -160, -46);
  p.closePath();
  return p;
}
function cgDrawBoat(t, o) {
  o = o || {};
  const lamp = o.lamp === undefined ? 1 : o.lamp;
  const lan = o.lantern === undefined ? 1 : o.lantern;
  const fy = o.flick === undefined ? 1 : o.flick;
  /* —— 船体 —— */
  const hull = cgBoatHullPath();
  let g = ctx.createLinearGradient(0, -70, 0, 38);
  g.addColorStop(0, '#2e767e'); g.addColorStop(0.34, '#1e5460'); g.addColorStop(0.72, '#123442'); g.addColorStop(1, '#0a1f2b');
  ctx.fillStyle = g; ctx.fill(hull);
  ctx.save(); ctx.clip(hull);
  ctx.strokeStyle = 'rgba(3,14,22,.40)'; ctx.lineWidth = 1.5;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(-164, -30 + i * 12);
    ctx.bezierCurveTo(-90, -20 + i * 13, 10, -22 + i * 13, 158, -44 + i * 13);
    ctx.stroke();
  }
  g = ctx.createLinearGradient(0, -72, 0, -14);
  g.addColorStop(0, 'rgba(172,222,242,.24)'); g.addColorStop(1, 'rgba(172,222,242,0)');
  ctx.fillStyle = g; ctx.fillRect(-180, -84, 360, 80);
  g = ctx.createLinearGradient(0, 6, 0, 42);
  g.addColorStop(0, 'rgba(4,14,22,0)'); g.addColorStop(1, 'rgba(4,14,22,.74)');
  ctx.fillStyle = g; ctx.fillRect(-180, 2, 360, 52);
  ctx.restore();
  // 腰线：奶白宽带 + 橙细线 + 舷缘木条
  cgStrokeP(cgSheerPath(7), 'rgba(236,222,188,.86)', 6.5);
  cgStrokeP(cgSheerPath(12.5), 'rgba(224,116,74,.82)', 2.2);
  cgStrokeP(cgSheerPath(0), '#8a6a46', 6);
  cgStrokeP(cgSheerPath(-1.6), 'rgba(246,214,166,.45)', 1.6);

  /* —— 后甲板杂物 —— */
  const crate = (x, y, w, h, rot) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.fillStyle = '#5f4430'; ctx.fillRect(-w / 2, -h, w, h);
    ctx.fillStyle = '#865f3c'; ctx.fillRect(-w / 2, -h, w, h * 0.34);
    ctx.strokeStyle = 'rgba(28,18,12,.6)'; ctx.lineWidth = 1.6; ctx.strokeRect(-w / 2, -h, w, h);
    ctx.beginPath(); ctx.moveTo(-w / 2, -h * 0.35); ctx.lineTo(w / 2, -h * 0.35); ctx.stroke();
    ctx.restore();
  };
  crate(96, -54, 30, 23, -0.05);
  crate(126, -61, 21, 17, 0.07);
  // 缆绳卷
  for (let i = 0; i < 3; i++) { ctx.strokeStyle = i === 0 ? '#7a6242' : '#b99a6a'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.ellipse(146, -67 + i * 2.2, 11 - i * 1.2, 4.2, 0, 0, 6.2832); ctx.stroke(); }

  /* —— 驾驶室 —— */
  const cab = new Path2D();
  cab.moveTo(-98, -36); cab.lineTo(-94, -104); cab.lineTo(2, -108); cab.lineTo(20, -44); cab.closePath();
  g = ctx.createLinearGradient(-100, 0, 22, 0);
  g.addColorStop(0, '#33241d'); g.addColorStop(0.45, '#5e4432'); g.addColorStop(1, '#7d5b3f');
  ctx.fillStyle = g; ctx.fill(cab);
  ctx.save(); ctx.clip(cab);
  ctx.strokeStyle = 'rgba(20,14,10,.35)'; ctx.lineWidth = 1.4;
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-100, -92 + i * 14); ctx.lineTo(24, -95 + i * 14); ctx.stroke(); }
  ctx.restore();
  // 顶棚
  ctx.fillStyle = '#221a17'; ctx.beginPath(); ctx.roundRect(-106, -111, 134, 10, 4); ctx.fill();
  cgBlob(-42, -110, 52, 2.4, 'rgba(154,194,218,.38)');
  // 烟囱 + 随风抽走的烟
  ctx.fillStyle = '#2a201c'; ctx.fillRect(-74, -128, 7, 19); ctx.fillRect(-77, -131, 13, 4);
  for (let i = 0; i < 4; i++) {
    const ph = ((t * 0.55 + i * 0.25) % 1);
    cgBlob(-74 - ph * 46 - i * 4, -134 - ph * 16, 5 + ph * 11, 4 + ph * 8, `rgba(178,198,220,${0.20 * (1 - ph)})`);
  }
  // 窗（亮灯 / 熄灯）
  const win = (x, y, w, h) => {
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 3);
    if (lamp > 0.02) {
      const gg = ctx.createLinearGradient(x, y, x, y + h);
      gg.addColorStop(0, `rgba(255,240,186,${lamp})`); gg.addColorStop(0.55, `rgba(255,198,108,${lamp})`); gg.addColorStop(1, `rgba(228,140,62,${lamp})`);
      ctx.fillStyle = gg; ctx.fill();
    } else {
      ctx.fillStyle = '#0e1926'; ctx.fill();
      ctx.strokeStyle = 'rgba(130,170,200,.24)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(x + w * 0.18, y + h * 0.8); ctx.lineTo(x + w * 0.6, y + h * 0.16); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(18,12,9,.9)'; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.strokeStyle = 'rgba(26,18,12,.75)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x + w / 2, y + 1.5); ctx.lineTo(x + w / 2, y + h - 1.5); ctx.stroke();
  };
  win(-84, -92, 21, 23); win(-56, -94, 21, 23); win(-28, -95, 21, 23);
  // 灯溢出（玻璃外的暖光晕）
  if (lamp > 0.02) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const wx of [-73.5, -45.5, -17.5]) {
      const rg = ctx.createRadialGradient(wx, -82, 3, wx, -82, 76);
      rg.addColorStop(0, `rgba(255,190,104,${0.42 * lamp})`); rg.addColorStop(1, 'rgba(255,170,80,0)');
      ctx.fillStyle = rg; ctx.fillRect(wx - 80, -162, 160, 160);
    }
    ctx.restore();
    // 暖光洒在甲板上
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    cgBlob(28, -44, 46, 8, `rgba(255,176,92,${0.20 * lamp})`, -0.1);
    ctx.restore();
  }
  // 救生圈（挂在舱壁上）
  const buo = (x, y, r, rot) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
    ctx.lineWidth = r * 0.42; ctx.strokeStyle = '#ff7d4d';
    ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.2832); ctx.stroke();
    ctx.strokeStyle = '#f4e8cf';
    for (const a0 of [-1.15, 1.15, 2.0]) { ctx.beginPath(); ctx.arc(0, 0, r, a0, a0 + 0.42); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(30,18,10,.45)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(0, 0, r * 1.21, 0, 6.2832); ctx.stroke();
    ctx.restore();
  };
  buo(9, -70, 12.5, 0);

  /* —— 桅杆 · 收起的帆 · 索具 · 旗 —— */
  ctx.strokeStyle = '#221913'; ctx.lineWidth = 7.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(46, -40); ctx.lineTo(54, -240); ctx.stroke();
  ctx.strokeStyle = '#7a5e3e'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(44, -40); ctx.lineTo(52, -240); ctx.stroke();
  // 横桁
  ctx.strokeStyle = '#6d5336'; ctx.lineWidth = 5.5;
  ctx.beginPath(); ctx.moveTo(53, -114); ctx.lineTo(-40, -93); ctx.stroke();
  // 卷起捆好的帆布（沿横桁垂下的一条布卷 + 三道捆绳）
  {
    const sg = ctx.createLinearGradient(0, -106, 0, -76);
    sg.addColorStop(0, '#e6dcc0'); sg.addColorStop(0.45, '#c2b596'); sg.addColorStop(0.8, '#8d8166'); sg.addColorStop(1, '#5f5542');
    ctx.strokeStyle = sg; ctx.lineWidth = 17; ctx.lineCap = 'round';
    const rp = new Path2D(); rp.moveTo(48, -102); rp.quadraticCurveTo(8, -96, -34, -83);
    ctx.stroke(rp);
    // 顶端受光细线
    ctx.strokeStyle = 'rgba(255,246,222,.5)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    const rh = new Path2D(); rh.moveTo(46, -108); rh.quadraticCurveTo(8, -102, -32, -89);
    ctx.stroke(rh);
    // 捆绳
    ctx.strokeStyle = 'rgba(74,54,32,.78)'; ctx.lineWidth = 2.4;
    for (const k of [0.16, 0.5, 0.84]) {
      const bx = lerp(46, -32, k), by = lerp(-101, -86, k);
      ctx.beginPath(); ctx.moveTo(bx - 2, by - 10); ctx.lineTo(bx + 2, by + 9); ctx.stroke();
    }
  }
  // 索具
  ctx.strokeStyle = 'rgba(214,228,240,.30)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(54, -238); ctx.lineTo(160, -66); ctx.moveTo(54, -236); ctx.lineTo(-158, -46); ctx.moveTo(51, -150); ctx.lineTo(-96, -106); ctx.stroke();
  // 桅顶三角旗（迎风向左飘 —— 风从右往左吹）
  const fw = Math.sin(t * 7.2) * 5, fw2 = Math.sin(t * 7.2 + 1.2) * 7;
  ctx.fillStyle = '#e2603c';
  ctx.beginPath(); ctx.moveTo(54, -242);
  ctx.quadraticCurveTo(18, -240 + fw, -16, -236 + fw2);
  ctx.quadraticCurveTo(18, -228 + fw * 0.6, 54, -228);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(120,36,20,.5)';
  ctx.beginPath(); ctx.moveTo(54, -236); ctx.quadraticCurveTo(18, -232 + fw, -10, -234 + fw2); ctx.quadraticCurveTo(18, -228 + fw, 54, -228); ctx.closePath(); ctx.fill();
  // 桅顶信号灯
  const sig = Math.sin(t * 6.5) > 0.15 ? 1 : 0.25;
  ctx.fillStyle = `rgba(255,226,168,${0.9 * sig})`; ctx.beginPath(); ctx.arc(54, -246, 3.4, 0, 6.2832); ctx.fill();
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const sg2 = ctx.createRadialGradient(54, -246, 1, 54, -246, 30);
  sg2.addColorStop(0, `rgba(255,214,140,${0.55 * sig})`); sg2.addColorStop(1, 'rgba(255,200,120,0)');
  ctx.fillStyle = sg2; ctx.fillRect(14, -286, 80, 80);
  ctx.restore();

  /* —— 船尾马灯 —— */
  ctx.strokeStyle = '#3a2c22'; ctx.lineWidth = 3.6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-150, -44); ctx.lineTo(-150, -102); ctx.lineTo(-138, -102); ctx.stroke();
  ctx.strokeStyle = '#2a201a'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-138, -102); ctx.lineTo(-138, -95); ctx.stroke();
  const lf = lan * (0.82 + 0.18 * Math.sin(t * 21 + Math.sin(t * 6.3) * 2)) * fy;
  ctx.fillStyle = '#3a2a1e'; ctx.beginPath(); ctx.roundRect(-144, -96, 12, 4.5, 2); ctx.fill();
  if (lf > 0.03) {
    ctx.fillStyle = `rgba(255,226,150,${0.55 + 0.45 * lf})`; ctx.beginPath(); ctx.roundRect(-142.5, -92, 9, 13, 3.5); ctx.fill();
    ctx.fillStyle = `rgba(255,255,236,${0.8 * lf})`; ctx.beginPath(); ctx.ellipse(-138, -86, 2.6, 4.2, 0, 0, 6.2832); ctx.fill();
  } else { ctx.fillStyle = '#1a2028'; ctx.beginPath(); ctx.roundRect(-142.5, -92, 9, 13, 3.5); ctx.fill(); }
  ctx.fillStyle = '#3a2a1e'; ctx.beginPath(); ctx.roundRect(-144, -80, 12, 4, 2); ctx.fill();
  if (lf > 0.03) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const lg = ctx.createRadialGradient(-138, -86, 2, -138, -86, 96);
    lg.addColorStop(0, `rgba(255,192,104,${0.56 * lf})`); lg.addColorStop(0.4, `rgba(255,170,84,${0.20 * lf})`); lg.addColorStop(1, 'rgba(255,160,70,0)');
    ctx.fillStyle = lg; ctx.fillRect(-238, -186, 200, 200);
    ctx.restore();
    cgBlob(-140, -42, 22, 6, `rgba(255,180,100,${0.22 * lf})`);
  }

  /* —— 吃水线与船周浪花：水线以下的船身压进水里（只裁在船体轮廓内，不外溢） —— */
  const wl = x => 2 + Math.sin(x * 0.06 + t * 3.1) * 3.4 + Math.sin(x * 0.15 - t * 4.2) * 1.5;
  ctx.save(); ctx.clip(hull);
  ctx.beginPath(); ctx.moveTo(-166, wl(-166));
  for (let x = -166; x <= 168; x += 8) ctx.lineTo(x, wl(x));
  ctx.lineTo(168, 46); ctx.lineTo(-166, 46); ctx.closePath();
  const wg2 = ctx.createLinearGradient(0, 0, 0, 42);
  wg2.addColorStop(0, 'rgba(46,100,124,.62)'); wg2.addColorStop(0.35, 'rgba(16,48,68,.9)'); wg2.addColorStop(1, 'rgba(6,20,32,.97)');
  ctx.fillStyle = wg2; ctx.fill();
  ctx.restore();
  // 水线亮边（贴着船身，两端自然收细）
  ctx.strokeStyle = 'rgba(196,228,246,.42)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let x = -160; x <= 162; x += 8) { const y = wl(x) + 1.5; if (x === -160) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
  ctx.stroke();
  // 船艏犁开的浪花
  const bf = 0.72 + 0.28 * Math.sin(t * 3.3);
  cgBlob(150, -3 + Math.sin(t * 3.4) * 2, 30 * bf, 9 * bf, 'rgba(234,246,253,.62)');
  cgBlob(172, 4, 22, 6.4, 'rgba(234,246,253,.5)');
  cgBlob(130, 3, 24, 5, 'rgba(234,246,253,.32)');
  cgBlob(112, 6, 26, 5, 'rgba(234,246,253,.20)');
  // 船身两侧贴着的水沫
  for (let i = 0; i < 7; i++) {
    const fx = -150 + i * 44;
    cgBlob(fx, wl(fx) + 3, 20 + (i % 3) * 8, 3.4, `rgba(232,244,252,${0.28 + 0.16 * Math.sin(t * 2.6 + i)})`);
  }
  // 船尾拖出的白沫带
  for (let i = 0; i < 11; i++) {
    const k = i / 10;
    const x = -166 - k * 158;
    const a = Math.max(0, (0.48 - k * 0.40)) * (0.72 + 0.28 * Math.sin(t * 2.4 + i));
    cgBlob(x, 3 + Math.sin(t * 2 + i) * 2 + k * 4, 24 + k * 28, 4 + k * 4.5, `rgba(232,244,252,${a})`);
  }
}

/* ---------- 浪花飞溅（deck 浪砸甲板 / capsize 落水） ---------- */
function cgSplash(x, y, s, age) {
  if (age <= 0 || age >= 1) return;
  const rise = Math.sin(Math.min(1, age * 1.7) * Math.PI * 0.5);
  const fall = age > 0.55 ? 1 - (age - 0.55) / 0.45 : 1;
  ctx.save();
  // 浪花团
  for (let i = 0; i < 16; i++) {
    const dx = (hash2(i, 7, 401) - 0.5) * 160 * s;
    const dy = -rise * (26 + hash2(i, 8, 401) * 100) * s;
    const r = (10 + hash2(i, 9, 401) * 26) * s * (0.55 + 0.65 * age);
    ctx.globalAlpha = 0.72 * fall * (0.4 + 0.6 * hash2(i, 10, 401));
    ctx.fillStyle = 'rgb(230,243,253)';
    ctx.beginPath(); ctx.ellipse(x + dx, y + dy, r, r * 0.82, 0, 0, 6.2832); ctx.fill();
  }
  // 飞溅水珠（抛物线）
  ctx.fillStyle = 'rgb(238,247,255)';
  for (let i = 0; i < 28; i++) {
    const ang = -Math.PI * (0.22 + hash2(i, 1, 411) * 0.64);
    const v = (150 + hash2(i, 2, 411) * 330) * s;
    const px = x + Math.cos(ang) * v * age;
    const py = y + Math.sin(ang) * v * age + 540 * s * age * age;
    const r = (1.5 + hash2(i, 3, 411) * 3.4) * s;
    ctx.globalAlpha = 0.86 * fall;
    ctx.beginPath(); ctx.arc(px, py, r, 0, 6.2832); ctx.fill();
  }
  ctx.restore();
}

/* =========================================================
 * 分镜 1：出海 · 风暴夜（远景）
 * ========================================================= */
function cgShotSail(t) {
  const hz = Math.round(H * 0.46);
  const fl = cgFlash(t);
  cgDrawStormSky(t, hz, fl);
  cgStormSea(t, hz, 0.85, 0);
  cgRainSheets(t, 0.07);
  cgRain(t, { n: 210, spd: 950, len: 30, w: 1.2, a: 0.24, seed: 1 });
  // 渔船
  const s0 = Math.min(H / 800, W / 1400) * 1.12;
  const u = cgSeg(t, 0, CG_T.deck);
  const bx = W * (0.40 + u * 0.07), by = hz + (H - hz) * 0.50 + Math.sin(t * 1.7) * 9;
  const rot = Math.sin(t * 1.5) * 0.085 + Math.sin(t * 0.8) * 0.04;
  // 船后海面的暖光倒影（随船走）
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i++) {
    cgBlob(bx - 140 * s0 - i * 12 * s0, by + 10 + i * 5, (26 - i * 3) * s0, 3 * s0, `rgba(255,178,96,${0.20 - i * 0.035})`);
  }
  ctx.restore();
  ctx.save(); ctx.translate(bx, by); ctx.rotate(rot); ctx.scale(s0, s0);
  cgDrawBoat(t, { lamp: 1, lantern: 1 });
  ctx.restore();
  // 前景近浪（压在最前，拉开纵深）
  cgRain(t, { n: 46, spd: 1500, len: 52, w: 2.0, a: 0.20, seed: 4 });
  // 幕间淡入
  const fi = 1 - cgEase(cgSeg(t, 0.05, 1.0));
  if (fi > 0.01) { ctx.fillStyle = `rgba(2,4,9,${fi})`; ctx.fillRect(0, 0, W, H); }
}

/* =========================================================
 * 分镜 2：浪砸甲板 · 船舱灯灭（近景）
 * ========================================================= */
function cgDeckLamp(t) {
  const u = t - CG_T.deck;
  if (u < 0.95) return 1;
  if (u < 1.18) return 0.06;        // 第一次灭
  if (u < 1.42) return 1;           // 又亮
  if (u < 1.72) return 0.05;        // 第二次灭
  if (u < 1.95) return 0.82;        // 回光一闪
  return 0;                          // 彻底熄灭
}
function cgShotDeck(t) {
  const u = t - CG_T.deck;
  const hz = Math.round(H * 0.36);
  const fl = cgFlash(t);
  cgDrawStormSky(t, hz, fl);
  cgStormSea(t, hz, 1.05, 0);
  cgRainSheets(t, 0.09);
  cgRain(t, { n: 220, spd: 1000, len: 32, w: 1.3, a: 0.26, seed: 2 });
  // 船（近景，大）
  const s0 = Math.min(H / 800, W / 900) * 2.0;
  const bx = W * 0.47 + Math.sin(t * 0.7) * 12;
  const by = H * 0.655 + Math.sin(t * 1.9) * 15;
  const rot = Math.sin(t * 1.62) * 0.135 + Math.sin(t * 2.75) * 0.045;
  const lamp = cgDeckLamp(t);
  ctx.save(); ctx.translate(bx, by); ctx.rotate(rot); ctx.scale(s0, s0);
  cgDrawBoat(t, { lamp, lantern: lamp > 0.5 ? 1 : Math.max(0, 1 - (u - 1.95) * 2.2), flick: 1 });
  ctx.restore();
  // 浪砸船艏：三次（时间点 0.30 / 1.55 / 2.80）
  const bowX = W * 0.47 + 118 * s0, bowY = H * 0.655 - 20 * s0;
  for (const ev of [0.30, 1.55, 2.80]) {
    const age = (u - ev) / 1.25;
    if (age > 0 && age < 1) {
      // 浪头本体（从右下涌起，盖过船艏）
      if (age < 0.62) {
        const k = age / 0.62;
        const rise = Math.sin(k * Math.PI * 0.5);
        const g = ctx.createLinearGradient(0, bowY - 60, 0, H);
        g.addColorStop(0, 'rgba(96,160,186,.86)'); g.addColorStop(0.4, 'rgba(30,84,112,.92)'); g.addColorStop(1, 'rgba(9,32,50,.95)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(W + 20, H + 20);
        ctx.bezierCurveTo(W * 0.98, bowY + 30 - rise * H * 0.30, bowX + 260 * s0 * 0.5, bowY - rise * H * 0.34, bowX + 40 * s0, bowY - rise * H * 0.30);
        ctx.bezierCurveTo(bowX - 60 * s0, bowY - rise * H * 0.10, bowX - 150 * s0, bowY + 80, bowX - 220 * s0, H + 20);
        ctx.closePath(); ctx.fill();
        // 浪头白沫边
        ctx.strokeStyle = `rgba(240,249,255,${0.8 * (1 - k * 0.5)})`; ctx.lineWidth = 16; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(W * 0.99, bowY + 26 - rise * H * 0.30);
        ctx.quadraticCurveTo(bowX + 260 * s0 * 0.5, bowY - rise * H * 0.34, bowX + 40 * s0, bowY - rise * H * 0.30); ctx.stroke();
      }
      cgSplash(bowX + 20 * s0, bowY - 6 * s0, s0 * 0.62, age);
    }
  }
  cgRain(t, { n: 54, spd: 1550, len: 56, w: 2.2, a: 0.22, seed: 6 });
  // 进镜淡入
  const fi = (1 - cgEase(cgSeg(u, 0, 0.32))) * 0.9;
  if (fi > 0.01) { ctx.fillStyle = `rgba(2,4,9,${fi})`; ctx.fillRect(0, 0, W, H); }
  // 幕尾压暗
  const fo = cgEase(cgSeg(u, 3.55, 4.0)) * 0.75;
  if (fo > 0.01) { ctx.fillStyle = `rgba(2,4,9,${fo})`; ctx.fillRect(0, 0, W, H); }
}

/* =========================================================
 * 分镜 3：巨浪掀翻
 * ========================================================= */
function cgShotCapsize(t) {
  const u = t - CG_T.capsize;
  const hz = Math.round(H * 0.44);
  const fl = cgFlash(t);
  cgDrawStormSky(t, hz, fl);
  cgStormSea(t, hz, 1.15, 0.22);
  const lift = 0.72 + 0.28 * cgEase(cgSeg(u, 0, 0.8));
  // 巨浪轮廓（前坡缓、后坡陡的不对称驼峰，峰在 0.60W）
  const crestY = (x, lf) => {
    const k = x / W;
    const d = k - 0.60;
    const w = d < 0 ? 0.40 : 0.25;
    const bump = Math.exp(-Math.pow(d / w, 2));
    return hz + H * (0.18 - 0.46 * bump * lf) + Math.sin(x * 0.011 + t * 2.6) * 9 + Math.sin(x * 0.027 - t * 3.4) * 4;
  };
  // 后层浪（远、暗）
  {
    const p = new Path2D();
    p.moveTo(-40, H + 30);
    for (let x = -40; x <= W + 40; x += 18) p.lineTo(x, crestY(x + W * 0.10, lift * 0.66) + H * 0.03);
    p.lineTo(W + 40, H + 30); p.closePath();
    const g = ctx.createLinearGradient(0, hz - H * 0.15, 0, H);
    g.addColorStop(0, '#1a4258'); g.addColorStop(0.5, '#0e2a40'); g.addColorStop(1, '#071726');
    ctx.fillStyle = g; ctx.fill(p);
  }
  // 主浪体
  {
    const p = new Path2D();
    p.moveTo(-40, H + 30);
    for (let x = -40; x <= W + 40; x += 14) p.lineTo(x, crestY(x, lift));
    p.lineTo(W + 40, H + 30); p.closePath();
    const g = ctx.createLinearGradient(0, hz - H * 0.32, 0, H);
    g.addColorStop(0, '#3b8590'); g.addColorStop(0.16, '#1f5b70'); g.addColorStop(0.42, '#123c55'); g.addColorStop(0.78, '#0a2338'); g.addColorStop(1, '#061624');
    ctx.fillStyle = g; ctx.fill(p);
    // 浪体透光带（浪脊下方一条青绿亮带）+ 浪唇下的深影
    ctx.save(); ctx.clip(p);
    const tg = ctx.createLinearGradient(0, hz - H * 0.30, 0, hz + H * 0.08);
    tg.addColorStop(0, 'rgba(150,218,206,.46)'); tg.addColorStop(0.5, 'rgba(74,150,160,.16)'); tg.addColorStop(1, 'rgba(74,150,160,0)');
    ctx.fillStyle = tg;
    ctx.beginPath(); ctx.moveTo(-40, hz - H * 0.36);
    for (let x = -40; x <= W + 40; x += 14) ctx.lineTo(x, crestY(x, lift) + H * 0.085);
    ctx.lineTo(W + 40, hz - H * 0.36); ctx.closePath(); ctx.fill();
    // 浪唇下的深影（右侧凹面）
    const shg = ctx.createRadialGradient(W * 0.70, hz - H * 0.02, 10, W * 0.70, hz - H * 0.02, W * 0.24);
    shg.addColorStop(0, 'rgba(6,38,56,.62)'); shg.addColorStop(1, 'rgba(6,38,56,0)');
    ctx.fillStyle = shg; ctx.fillRect(W * 0.45, hz - H * 0.26, W * 0.56, H * 0.44);
    // 浪面上的水流/泡沫垂纹
    for (let i = 0; i < 22; i++) {
      const k = 0.2 + hash2(i, 1, 451) * 0.72;
      const x0 = k * W;
      const y0 = crestY(x0, lift) + 8 + hash2(i, 2, 451) * 22;
      const len = 70 + hash2(i, 3, 451) * 170;
      const sw = Math.sin(t * 2 + i) * 14;
      ctx.strokeStyle = i % 3 === 0 ? `rgba(230,244,252,${0.24 + 0.2 * hash2(i, 4, 451)})` : `rgba(170,214,226,${0.10 + 0.1 * hash2(i, 4, 451)})`;
      ctx.lineWidth = i % 3 === 0 ? 3.2 : 2;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(x0 + 10 + sw, y0 + len * 0.5, x0 - 6 + sw, y0 + len);
      ctx.stroke();
    }
    ctx.restore();
    // 浪脊白沫：厚沫脊（粗细两层）→ 大小沫团 → 沫洞 → 浪唇泻下的白瀑 → 被风卷走的碎沫
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(244,250,255,.92)'; ctx.lineWidth = 30 * (H / 800);
    ctx.beginPath();
    for (let x = W * 0.22; x <= W * 0.97; x += 16) { const y = crestY(x, lift) - 4; if (x === W * 0.22) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(226,242,252,.9)'; ctx.lineWidth = 17 * (H / 800);
    ctx.beginPath();
    for (let x = W * 0.26; x <= W * 0.95; x += 16) { const y = crestY(x, lift) + 11; if (x === W * 0.26) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
    ctx.stroke();
    ctx.restore();
    for (let i = 0; i < 56; i++) {
      const k = 0.22 + (i / 55) * 0.75;
      const x = k * W + (hash2(i, 11, 457) - 0.5) * 26;
      const y = crestY(x, lift) - 6 - hash2(i, 12, 457) * 14 + Math.sin(t * 3 + i * 0.9) * 3;
      const rr = (9 + hash2(i, 13, 457) * 19) * (0.65 + 0.55 * Math.sin(k * Math.PI)) * (H / 800);
      cgBlob(x, y, rr * 1.4, rr * 0.86, `rgba(244,250,255,${0.78 + 0.16 * Math.sin(t * 2.2 + i)})`, (hash2(i, 14, 457) - 0.5) * 0.5);
    }
    // 沫洞（透出浪体青色，打破一整条白）
    for (let i = 0; i < 28; i++) {
      const k = 0.26 + hash2(i, 15, 457) * 0.64;
      const x = k * W, y = crestY(x, lift) + 3 + hash2(i, 16, 457) * 15;
      cgBlob(x, y, (8 + hash2(i, 17, 457) * 14) * (H / 800), (4 + hash2(i, 17, 457) * 5) * (H / 800), 'rgba(56,128,142,.78)');
    }
    // 从浪唇泻下的白瀑
    for (let i = 0; i < 10; i++) {
      const k = 0.47 + i * 0.03;
      const x0 = k * W, y0 = crestY(x0, lift) + 12;
      ctx.strokeStyle = `rgba(232,246,253,${0.30 + 0.18 * Math.sin(t * 2 + i)})`; ctx.lineWidth = (4 + (i % 3) * 3) * (H / 800); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(x0 + 14 + Math.sin(t * 2.4 + i) * 8, y0 + 50, x0 - 6 + Math.sin(t * 2 + i) * 12, y0 + 96 + (i % 4) * 22);
      ctx.stroke();
    }
    // 被风卷走的浪花碎沫（向左上方飞）
    for (let i = 0; i < 34; i++) {
      const k = 0.30 + hash2(i, 6, 453) * 0.62;
      const ph = ((t * (0.32 + hash2(i, 7, 453) * 0.22) + hash2(i, 8, 453)) % 1);
      const x = k * W - ph * 180;
      const y = crestY(k * W, lift) - 10 - ph * 90 + ph * ph * 70;
      cgBlob(x, y, (5 + ph * 16) * (H / 800), (3.4 + ph * 9) * (H / 800), `rgba(238,248,255,${0.52 * (1 - ph)})`, -0.4);
    }
  }
  // 渔船：先冲上浪坡，再侧翻滑落
  const s0 = Math.min(H / 800, W / 1150) * 1.42;
  let bx, by, rot, alpha = 1;
  if (u < 1.75) {
    const e = cgEase(u / 1.75);
    bx = lerp(W * 0.25, W * 0.50, e); by = lerp(hz + H * 0.26, hz - H * 0.16, e); rot = lerp(0.06, -0.60, e);
  } else {
    const k = clamp((u - 1.75) / 0.95, 0, 1);
    bx = lerp(W * 0.50, W * 0.63, k); by = lerp(hz - H * 0.16, hz + H * 0.22, k * k * 0.85 + k * 0.15); rot = lerp(-0.60, -1.62, k);
    alpha = 1 - cgSeg(k, 0.74, 1);
  }
  if (alpha > 0.01) {
    ctx.save(); ctx.globalAlpha = alpha;
    ctx.translate(bx, by); ctx.rotate(rot); ctx.scale(s0, s0);
    cgDrawBoat(t, { lamp: 0, lantern: 1, flick: 1 });
    ctx.restore();
  }
  // 落水点的泡沫爆开 + 漫白（吞没画面）
  if (u > 2.35) {
    const k = cgSeg(u, 2.35, 3.45);
    const cx = W * 0.64, cy = hz + H * 0.20;
    for (let i = 0; i < 26; i++) {
      const a = hash2(i, 1, 471) * 6.2832, d = (0.2 + hash2(i, 2, 471) * 0.9) * k * W * 0.7;
      const rr = (26 + hash2(i, 3, 471) * 60) * (0.5 + k * 1.5) * (H / 800);
      cgBlob(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.5, rr, rr * 0.8, `rgba(236,246,253,${0.62 * (1 - k * 0.35)})`);
    }
    cgSplash(cx, cy, 1.35, clamp((u - 2.35) / 1.2, 0, 0.98));
    const flood = cgEase(cgSeg(u, 2.75, 3.45));
    if (flood > 0.01) { ctx.fillStyle = `rgba(222,238,248,${flood * 0.92})`; ctx.fillRect(0, 0, W, H); }
  }
  // 幕首一闪淡入、幕尾沉黑
  const fi = 1 - cgEase(cgSeg(u, 0, 0.16));
  if (fi > 0.01) { ctx.fillStyle = `rgba(2,4,9,${fi})`; ctx.fillRect(0, 0, W, H); }
  const fo = cgEase(cgSeg(u, 3.45, 4.2));
  if (fo > 0.01) { ctx.fillStyle = `rgba(2,5,10,${fo})`; ctx.fillRect(0, 0, W, H); }
}

/* =========================================================
 * 分镜 4 + 5：黑海里抱着浮木 · 无线电 → 沉入黑暗
 * ========================================================= */
function cgShotPlank(t) {
  const u = t - CG_T.plank;
  const calm = cgEase(cgSeg(t, CG_T.dark - 0.2, CG_T.wake - 0.5));
  const hz = Math.round(H * 0.30);
  const fl = cgFlash(t);
  cgDrawStormSky(t, hz, fl);
  cgStormSea(t, hz, 0.95, calm * 0.85);
  const rainA = 1 - calm;
  if (rainA > 0.02) {
    cgRainSheets(t, 0.05 * rainA);
    cgRain(t, { n: Math.round(150 * rainA), spd: 980, len: 30, w: 1.2, a: 0.22 * rainA, seed: 3 });
  }
  // 远处的漂浮残骸：救生圈、木箱（中景）
  const bob = (x, y, ph) => [x + Math.sin(t * 0.5 + ph) * 10, y + Math.sin(t * 1.05 + ph) * 10];
  {
    const [dx, dy] = bob(W * 0.17, hz + (H - hz) * 0.34, 1.2);
    ctx.save(); ctx.translate(dx, dy); ctx.rotate(Math.sin(t * 0.9 + 1.2) * 0.16); ctx.scale(H / 800 * 0.55, H / 800 * 0.55 * 0.42);
    ctx.lineWidth = 15; ctx.strokeStyle = 'rgba(214,96,60,.9)'; ctx.beginPath(); ctx.arc(0, 0, 38, 0, 6.2832); ctx.stroke();
    ctx.strokeStyle = 'rgba(232,220,196,.9)';
    for (const a0 of [-1.1, 1.2, 2.1]) { ctx.beginPath(); ctx.arc(0, 0, 38, a0, a0 + 0.5); ctx.stroke(); }
    ctx.restore();
    const [ex, ey] = bob(W * 0.84, hz + (H - hz) * 0.30, 3.4);
    ctx.save(); ctx.translate(ex, ey); ctx.rotate(Math.sin(t * 0.8 + 3.4) * 0.2); ctx.scale(H / 800 * 0.5, H / 800 * 0.5 * 0.5);
    ctx.fillStyle = 'rgba(86,62,42,.95)'; ctx.fillRect(-34, -22, 68, 40);
    ctx.fillStyle = 'rgba(122,88,56,.95)'; ctx.fillRect(-34, -22, 68, 14);
    ctx.strokeStyle = 'rgba(24,16,10,.7)'; ctx.lineWidth = 4; ctx.strokeRect(-34, -22, 68, 40);
    ctx.beginPath(); ctx.moveTo(-34, -2); ctx.lineTo(34, -2); ctx.stroke();
    ctx.restore();
  }
  // —— 近景涌浪（浮木所在的浪脊）——
  const waveY = x => H * 0.63 + Math.sin(x * 0.0045 + t * 0.85) * 22 * (1 - calm * 0.55) + Math.sin(x * 0.011 - t * 1.3) * 9 * (1 - calm * 0.6);
  const drawSwell = (xoff, yoff, cTop, cBot, a) => {
    ctx.beginPath(); ctx.moveTo(-40, H + 40);
    for (let x = -40; x <= W + 40; x += 20) ctx.lineTo(x, waveY(x + xoff) + yoff);
    ctx.lineTo(W + 40, H + 40); ctx.closePath();
    const g = ctx.createLinearGradient(0, H * 0.52, 0, H);
    g.addColorStop(0, cTop); g.addColorStop(1, cBot);
    ctx.globalAlpha = a; ctx.fillStyle = g; ctx.fill(); ctx.globalAlpha = 1;
  };
  drawSwell(W * 0.12, -H * 0.07, '#24506b', '#0d2436', 0.9);     // 后一层
  drawSwell(0, 0, '#1b425c', '#081a2a', 1);                        // 主浪脊
  // 主浪脊受光 & 白沫
  ctx.strokeStyle = 'rgba(196,228,246,.34)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let x = -40; x <= W + 40; x += 20) { const y = waveY(x); if (x === -40) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
  ctx.stroke();
  for (let i = 0; i < 16; i++) {
    const px = ((hash2(i, 2, 481) * (W + 200) - t * 30) % (W + 200) + (W + 200)) % (W + 200) - 100;
    const y = waveY(px);
    const s = 0.6 + hash2(i, 3, 481) * 0.9;
    cgBlob(px, y + 3, (20 + 46 * s), (3.4 + 5 * s), `rgba(228,242,252,${(0.22 + 0.3 * Math.sin(t * 1.9 + i)) * (1 - calm * 0.5)})`);
  }
  // —— 浮木 + 死死扒住的双手 ——
  const px0 = W * 0.50 + Math.sin(t * 0.42) * 14;
  const py0 = waveY(W * 0.50) - 6 + Math.sin(t * 1.15) * 9;
  const rot = Math.sin(t * 0.95) * 0.085 + 0.06;
  const s0 = H / 800 * 1.65;
  ctx.save(); ctx.translate(px0, py0); ctx.rotate(rot); ctx.scale(s0, s0);
  // 浮木下的水影（柔边）
  cgSoft(0, 30, 230, 30, '4,16,28', 0.72);
  // 浮木（断裂的船板：右端是锯齿断口）
  const pk = new Path2D();
  pk.moveTo(-168, -14); pk.lineTo(146, -17); pk.lineTo(150, -6); pk.lineTo(138, 2); pk.lineTo(158, 8); pk.lineTo(142, 15); pk.lineTo(154, 22); pk.lineTo(128, 22);
  pk.lineTo(-164, 20); pk.lineTo(-172, 3); pk.closePath();
  let pg = ctx.createLinearGradient(0, -20, 0, 24);
  pg.addColorStop(0, '#8d6a45'); pg.addColorStop(0.3, '#6a4a30'); pg.addColorStop(0.75, '#42301f'); pg.addColorStop(1, '#241a12');
  ctx.fillStyle = pg; ctx.fill(pk);
  ctx.save(); ctx.clip(pk);
  // 木纹
  ctx.strokeStyle = 'rgba(36,24,14,.5)'; ctx.lineWidth = 1.8;
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-170, -10 + i * 7); ctx.bezierCurveTo(-80, -14 + i * 7.5, 30, -12 + i * 7, 150, -10 + i * 7.4); ctx.stroke(); }
  // 湿面高光（左上冷光）
  ctx.fillStyle = 'rgba(196,226,242,.24)'; ctx.fillRect(-176, -20, 340, 9);
  ctx.restore();
  // 断口木刺
  ctx.fillStyle = '#c9a878';
  for (const [x, y, w, h, r] of [[146, -17, 22, 5, 0.1], [150, -8, 16, 4.5, -0.15], [140, 2, 20, 4.5, 0.2], [152, 14, 18, 5, -0.1]]) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.beginPath(); ctx.moveTo(-2, -h / 2); ctx.lineTo(w, 0); ctx.lineTo(-2, h / 2); ctx.closePath(); ctx.fill(); ctx.restore();
  }
  // 铁箍
  ctx.fillStyle = 'rgba(52,58,64,.9)'; ctx.fillRect(70, -18, 12, 40);
  ctx.fillStyle = 'rgba(120,132,140,.55)'; ctx.fillRect(70, -18, 12, 4);
  // 缠在木头上的海藻
  ctx.strokeStyle = 'rgba(40,86,60,.85)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-108 + i * 12, -15); ctx.quadraticCurveTo(-102 + i * 12 + Math.sin(t * 1.4 + i) * 6, 8, -112 + i * 12 + Math.sin(t * 1.4 + i) * 10, 30); ctx.stroke(); }
  // —— 双手（死死扒住木板）：左右各一只 ——
  const hand = (hx, tilt, flip) => {
    ctx.save(); ctx.translate(hx, -16); ctx.rotate(tilt);
    // 小臂（从水里伸上来，略斜；下段没入暗水里）
    const ag = ctx.createLinearGradient(0, 0, 0, 50);
    ag.addColorStop(0, '#d7a17a'); ag.addColorStop(0.36, '#b47e5c'); ag.addColorStop(1, 'rgba(26,56,78,.96)');
    ctx.fillStyle = ag;
    ctx.beginPath(); ctx.moveTo(-14, 5); ctx.bezierCurveTo(-15, 22, -17 + Math.sin(t * 1.1 + flip) * 2, 36, -20, 52);
    ctx.lineTo(14, 52); ctx.bezierCurveTo(12, 36, 13, 22, 14, 5); ctx.closePath(); ctx.fill();
    // 手臂暗面（背光侧）
    ctx.fillStyle = 'rgba(96,58,40,.30)';
    ctx.beginPath(); ctx.moveTo(flip > 0 ? 3 : -14, 6); ctx.lineTo(flip > 0 ? 14 : -2, 6);
    ctx.bezierCurveTo(flip > 0 ? 12 : -3, 24, flip > 0 ? 13 : -5, 36, flip > 0 ? 14 : -7, 52); ctx.closePath(); ctx.fill();
    // 掌背（压在木板顶面）
    const pg2 = ctx.createLinearGradient(0, -22, 0, 10);
    pg2.addColorStop(0, '#f0c29a'); pg2.addColorStop(0.55, '#d69c72'); pg2.addColorStop(1, '#a46f4e');
    ctx.fillStyle = pg2;
    ctx.beginPath(); ctx.roundRect(-18, -20, 37, 26, 9); ctx.fill();
    // 四指（从板顶扣下来，指尖扣住木板前缘）
    for (let i = 0; i < 4; i++) {
      const fx = -14.5 + i * 8.6;
      const fl = 23 - Math.abs(i - 1.4) * 2.6;
      const hg = ctx.createLinearGradient(fx - 4, 0, fx + 4, 0);
      hg.addColorStop(0, '#f2c69e'); hg.addColorStop(0.55, '#dca37a'); hg.addColorStop(1, '#ad7857');
      ctx.fillStyle = hg;
      ctx.beginPath(); ctx.roundRect(fx - 3.9, -5, 7.8, fl, 3.9); ctx.fill();
      ctx.strokeStyle = 'rgba(96,54,34,.42)'; ctx.lineWidth = 1.1; ctx.stroke();
      ctx.fillStyle = 'rgba(140,88,60,.40)'; ctx.beginPath(); ctx.roundRect(fx - 3.6, fl - 9, 7.2, 2.4, 1.2); ctx.fill();
    }
    // 拇指（扣在木板外侧）
    ctx.fillStyle = '#ecba92';
    ctx.beginPath(); ctx.roundRect(flip > 0 ? 10.5 : -22.5, -9, 12, 21, 6); ctx.fill();
    ctx.strokeStyle = 'rgba(96,54,34,.4)'; ctx.lineWidth = 1.1; ctx.stroke();
    // 湿润高光
    ctx.fillStyle = 'rgba(255,238,218,.5)'; ctx.beginPath(); ctx.ellipse(-5, -14.5, 11, 3.2, -0.15, 0, 6.2832); ctx.fill();
    ctx.fillStyle = 'rgba(255,238,218,.30)'; ctx.beginPath(); ctx.ellipse(6, 30, 4, 12, 0.08, 0, 6.2832); ctx.fill();
    // 手腕：女 → 黑缠带；男 → 灰紫旧衫袖口（袖口下段没入水里）
    if (cg.pending && cg.pending.gender === 'f') {
      ctx.strokeStyle = 'rgba(18,18,22,.92)'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(-15, 16); ctx.lineTo(14, 13); ctx.stroke();
      ctx.strokeStyle = 'rgba(92,94,106,.6)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-15, 11); ctx.lineTo(14, 8); ctx.stroke();
    } else {
      const slg = ctx.createLinearGradient(0, 26, 0, 50);
      slg.addColorStop(0, '#6f6e86'); slg.addColorStop(0.6, '#5a5972'); slg.addColorStop(1, 'rgba(26,48,68,.95)');
      ctx.fillStyle = slg;
      ctx.beginPath(); ctx.moveTo(-17, 26); ctx.lineTo(15, 23); ctx.lineTo(19, 50); ctx.lineTo(-21, 50); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(40,36,52,.5)'; ctx.fillRect(-17, 26, 32, 5);
      ctx.fillStyle = 'rgba(196,192,214,.34)'; ctx.fillRect(-17, 26, 32, 1.8);
      // 袖口破边
      ctx.fillStyle = '#5a5972'; ctx.beginPath(); ctx.moveTo(-17, 26); ctx.lineTo(-12, 23); ctx.lineTo(-7, 26); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  };
  hand(-24, -0.10, 1);
  hand(44, 0.10, -1);
  ctx.restore();
  // 水漫过浮木下缘与手臂（深色柔边色团 + 水线泡沫，让木头和手臂都“泡”在水里）
  ctx.save(); ctx.translate(px0, py0); ctx.rotate(rot); ctx.scale(s0, s0);
  cgSoft(0, 64, 330, 54, '5,20,34', 0.97);
  cgSoft(0, 44, 250, 22, '8,28,44', 0.66);
  const wash = x => 16 + Math.sin(x * 0.05 + t * 2.4) * 4 + Math.sin(x * 0.12 - t * 3.1) * 2;
  for (let i = 0; i < 14; i++) {
    const fx = -176 + i * 27 + Math.sin(t * 1.7 + i) * 6;
    const s = 0.6 + (i % 3) * 0.3;
    cgBlob(fx, wash(fx) + 2, 26 * s, 4.6 * s, `rgba(232,244,252,${0.26 + 0.2 * Math.sin(t * 2.1 + i * 1.3)})`);
  }
  ctx.restore();
  // 雨落水面小圈（前景）
  if (rainA > 0.05) {
    for (let i = 0; i < 26; i++) {
      const ph = (t * 1.9 + hash2(i, 5, 491)) % 1;
      const x = hash2(i, 1, 493) * W, y = H * 0.4 + hash2(i, 2, 493) * H * 0.56;
      ctx.strokeStyle = `rgba(214,236,250,${(1 - ph) * 0.36 * rainA})`; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(x, y, 3 + ph * 16, (3 + ph * 16) * 0.36, 0, 0, 6.2832); ctx.stroke();
    }
  }
  // 前景雨（更粗、更近）
  if (rainA > 0.02) cgRain(t, { n: Math.round(46 * rainA), spd: 1500, len: 54, w: 2.1, a: 0.20 * rainA, seed: 5 });
  // 渐入：从白沫/黑里浮出
  const fi = (1 - cgEase(cgSeg(u, 0, 0.55)));
  if (fi > 0.01) { ctx.fillStyle = `rgba(2,5,10,${fi})`; ctx.fillRect(0, 0, W, H); }
  // 沉入黑暗（分镜 5）
  const dk = Math.pow(cgSeg(t, CG_T.dark - 0.25, CG_T.wake - 0.35), 1.25);
  if (dk > 0.001) {
    ctx.fillStyle = `rgba(2,6,12,${dk * 0.95})`; ctx.fillRect(0, 0, W, H);
    // 黑暗里最后一点海面冷光
    if (dk > 0.4) {
      const a2 = (dk - 0.4) * 0.35 * (0.6 + 0.4 * Math.sin(t * 0.8));
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(W * 0.5, H * 0.52, 10, W * 0.5, H * 0.52, W * 0.46);
      g.addColorStop(0, `rgba(60,104,140,${a2})`); g.addColorStop(1, 'rgba(30,60,90,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }
}

/* =========================================================
 * 分镜 6：睁眼 —— 晨光 · 沙滩 · 半截船骸
 * ========================================================= */
function cgPalm(px, py, sc, lean, seed, time, lit) {
  // 树干：二次贝塞尔，下粗上细，带环纹与受光面
  const tx = px + lean, ty = py - 620 * sc;
  const B = u => {
    const a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, c = u * u;
    return [a * px + b * (px + lean * 0.14) + c * tx, a * py + b * (py - 380 * sc) + c * ty];
  };
  ctx.lineCap = 'round';
  const seg = 16;
  for (let i = 0; i < seg; i++) {
    const u0 = i / seg, u1 = (i + 1) / seg;
    const [x0, y0] = B(u0), [x1, y1] = B(u1);
    const w = lerp(34, 14, u0) * sc;
    ctx.strokeStyle = '#33281e'; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.strokeStyle = '#7d6140'; ctx.lineWidth = w * 0.46; ctx.beginPath(); ctx.moveTo(x0 + lit * w * 0.2, y0); ctx.lineTo(x1 + lit * w * 0.2, y1); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,214,150,.42)'; ctx.lineWidth = w * 0.16; ctx.beginPath(); ctx.moveTo(x0 + lit * w * 0.36, y0); ctx.lineTo(x1 + lit * w * 0.36, y1); ctx.stroke();
    if (i % 2 === 1) { ctx.strokeStyle = 'rgba(28,20,14,.5)'; ctx.lineWidth = Math.max(1.4, w * 0.1); ctx.beginPath(); ctx.moveTo(x0 - w * 0.4, y0); ctx.lineTo(x0 + w * 0.4, y0 + 2); ctx.stroke(); }
  }
  // 树冠：一圈下垂的羽状叶
  const crown = B(1);
  const n = 11;
  for (let k = 0; k < n; k++) {
    const side = k / (n - 1);                                // 0..1 从左垂到右
    const a0 = Math.PI * (1.04 - side * 1.10) + Math.sin(time * 0.85 + k * 1.25 + seed) * 0.045;
    const L = (128 + ((k * 53 + seed * 29) % 76) + (k % 3 === 0 ? 34 : 0)) * sc;
    const dirx = Math.cos(a0), diry = Math.sin(a0);
    const droop = (0.44 + (k % 2) * 0.22);
    const p0 = crown;
    const p2 = [crown[0] + dirx * L, crown[1] + diry * L * 0.52 + droop * L * 0.42];
    const p1 = [crown[0] + dirx * L * 0.55, crown[1] + diry * L * 0.56 - L * 0.20];
    const mid = [0.25 * p0[0] + 0.5 * p1[0] + 0.25 * p2[0], 0.25 * p0[1] + 0.5 * p1[1] + 0.25 * p2[1]];
    const dark = k % 3 === 0 ? '#1d5540' : (k % 3 === 1 ? '#276b4a' : '#2f8052');
    const lightc = k % 2 === 0 ? '#9ccf6c' : '#7dbb62';
    // 叶片（羽状小叶）：沿主轴两侧斜向叶尖
    const steps = 15;
    for (let s = 0; s < steps; s++) {
      const uu = 0.10 + (s / (steps - 1)) * 0.90;
      const ax = (1 - uu) * (1 - uu) * p0[0] + 2 * (1 - uu) * uu * p1[0] + uu * uu * p2[0];
      const ay = (1 - uu) * (1 - uu) * p0[1] + 2 * (1 - uu) * uu * p1[1] + uu * uu * p2[1];
      const dxn = 2 * (1 - uu) * (p1[0] - p0[0]) + 2 * uu * (p2[0] - p1[0]);
      const dyn = 2 * (1 - uu) * (p1[1] - p0[1]) + 2 * uu * (p2[1] - p1[1]);
      const dl = Math.hypot(dxn, dyn) || 1;
      const nx = -dyn / dl, ny = dxn / dl;
      const ll = (30 - Math.abs(uu - 0.55) * 26) * sc * (0.66 + (k % 3) * 0.12 + hash2(s, k + seed, 17) * 0.42);
      for (const sgn of [-1, 1]) {
        const ex = ax + nx * sgn * ll + (dxn / dl) * ll * 0.55, ey = ay + ny * sgn * ll + (dyn / dl) * ll * 0.55 + ll * 0.22;
        ctx.strokeStyle = dark; ctx.lineWidth = 4.6 * sc; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ex, ey); ctx.stroke();
        if (sgn === lit) { ctx.strokeStyle = lightc; ctx.globalAlpha = 0.55; ctx.lineWidth = 2.6 * sc; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ex, ey); ctx.stroke(); ctx.globalAlpha = 1; }
      }
    }
    // 叶轴
    ctx.strokeStyle = k % 2 ? '#4d8a56' : '#3c7a4c'; ctx.lineWidth = 5.5 * sc; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.quadraticCurveTo(p1[0], p1[1], p2[0], p2[1]); ctx.stroke();
    ctx.strokeStyle = 'rgba(210,236,150,.5)'; ctx.lineWidth = 1.8 * sc;
    ctx.beginPath(); ctx.moveTo(p0[0], p0[1] - 1); ctx.quadraticCurveTo(p1[0], p1[1] - 2, p2[0], p2[1] - 1); ctx.stroke();
  }
  // 椰果
  for (const [ox, oy] of [[-10, 8], [6, 12], [16, 6]]) {
    ctx.fillStyle = '#5a3f24'; ctx.beginPath(); ctx.arc(crown[0] + ox * sc, crown[1] + oy * sc, 8 * sc, 0, 6.2832); ctx.fill();
    ctx.fillStyle = 'rgba(210,170,110,.55)'; ctx.beginPath(); ctx.arc(crown[0] + (ox - 2) * sc, crown[1] + (oy - 2.4) * sc, 3.2 * sc, 0, 6.2832); ctx.fill();
  }
}
function cgGull(x, y, s, flap) {
  ctx.strokeStyle = 'rgba(252,252,250,.95)'; ctx.lineWidth = 2.6 * s; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 16 * s, y + flap * 5 * s); ctx.quadraticCurveTo(x - 7 * s, y - 8 * s, x, y);
  ctx.quadraticCurveTo(x + 7 * s, y - 8 * s, x + 16 * s, y + flap * 5 * s); ctx.stroke();
  ctx.strokeStyle = 'rgba(120,140,160,.6)'; ctx.lineWidth = 1.5 * s;
  ctx.beginPath(); ctx.moveTo(x + 8 * s, y - 4 * s); ctx.lineTo(x + 16 * s, y + flap * 5 * s); ctx.moveTo(x - 8 * s, y - 4 * s); ctx.lineTo(x - 16 * s, y + flap * 5 * s); ctx.stroke();
}
/* 半截船骸：前半截船体 + 断舱壁 + 断桅 + 破帆 + 海藻 */
function cgDrawWreck(t) {
  const hull = cgBoatHullPath();
  // 沙地投影
  ctx.save(); ctx.rotate(0); cgBlob(-30, 34, 190, 20, 'rgba(120,86,52,.34)', 0.04); ctx.restore();
  ctx.save();
  // 只保留船头（x > 44），断口略斜
  const clipP = new Path2D();
  clipP.moveTo(44, -90); clipP.lineTo(52, 70); clipP.lineTo(220, 70); clipP.lineTo(220, -90); clipP.closePath();
  ctx.clip(clipP);
  // 船体
  let g = ctx.createLinearGradient(0, -72, 0, 40);
  g.addColorStop(0, '#3a7f82'); g.addColorStop(0.34, '#245863'); g.addColorStop(0.7, '#16394a'); g.addColorStop(1, '#0e2735');
  ctx.fillStyle = g; ctx.fill(hull);
  ctx.save(); ctx.clip(hull);
  // 船板缝 + 盐渍 / 青苔
  ctx.strokeStyle = 'rgba(4,16,24,.42)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(40, -30 + i * 12); ctx.bezierCurveTo(90, -22 + i * 13, 130, -30 + i * 13, 168, -46 + i * 13); ctx.stroke(); }
  cgBlob(96, 16, 52, 12, 'rgba(60,96,54,.55)', -0.2);
  cgBlob(128, 6, 34, 8, 'rgba(60,96,54,.4)', -0.2);
  cgBlob(150, -22, 34, 18, 'rgba(232,222,196,.25)', -0.3);
  // 暖色受光（日轮在左后方 → 船头右上方受暖光）
  const rg = ctx.createLinearGradient(60, -70, 170, 10);
  rg.addColorStop(0, 'rgba(255,206,140,0)'); rg.addColorStop(0.6, 'rgba(255,206,140,.20)'); rg.addColorStop(1, 'rgba(255,216,156,.42)');
  ctx.fillStyle = rg; ctx.fillRect(30, -90, 150, 140);
  ctx.restore();
  // 腰线
  cgStrokeP(cgSheerPath(7), 'rgba(232,216,180,.72)', 6.5);
  cgStrokeP(cgSheerPath(12.5), 'rgba(214,110,70,.72)', 2.2);
  cgStrokeP(cgSheerPath(0), '#8a6a46', 6);
  cgStrokeP(cgSheerPath(-1.8), 'rgba(255,222,170,.65)', 1.8);
  // 残留的舱壁一角（带一个破了玻璃的窗）
  ctx.fillStyle = '#5e4432'; ctx.fillRect(44, -104, 30, 68);
  ctx.fillStyle = '#3a2a20'; ctx.fillRect(42, -108, 36, 8);
  ctx.fillStyle = '#0f1a24'; ctx.fillRect(50, -94, 18, 20);
  ctx.strokeStyle = '#2a1c12'; ctx.lineWidth = 2.4; ctx.strokeRect(50, -94, 18, 20);
  ctx.fillStyle = '#7d5b3f'; ctx.beginPath(); ctx.moveTo(50, -74); ctx.lineTo(60, -94); ctx.lineTo(68, -94); ctx.lineTo(68, -74); ctx.closePath(); ctx.fill();
  ctx.restore();

  // 断口木刺（锯断的船板茬口，向左炸开）
  for (const [x, y, len, w, r, col] of [[44, -38, 26, 9, -0.10, '#7c5a3a'], [46, -22, 34, 10, 0.06, '#6a4a30'], [48, -6, 24, 9, -0.05, '#7c5a3a'], [50, 8, 30, 10, 0.10, '#5a3f2a'], [52, 20, 22, 9, 0.02, '#6a4a30']]) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(r);
    ctx.fillStyle = col; ctx.fillRect(-len, -w / 2, len, w);
    ctx.fillStyle = '#c7a676'; ctx.beginPath(); ctx.moveTo(-len, -w / 2); ctx.lineTo(-len - 8, -w * 0.12); ctx.lineTo(-len - 2, w * 0.1); ctx.lineTo(-len - 7, w / 2); ctx.lineTo(-len, w / 2); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  // 断桅（斜靠在船骸上）
  ctx.save();
  ctx.strokeStyle = '#241a13'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(74, -34); ctx.lineTo(36, -186); ctx.stroke();
  ctx.strokeStyle = '#7a5e3e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(72, -34); ctx.lineTo(34, -186); ctx.stroke();
  // 断口
  ctx.fillStyle = '#c7a676'; ctx.beginPath(); ctx.moveTo(30, -192); ctx.lineTo(38, -178); ctx.lineTo(42, -196); ctx.lineTo(32, -198); ctx.closePath(); ctx.fill();
  // 破帆（挂在断桅上，随风轻轻起伏）
  const sw = Math.sin(t * 1.15) * 5, sw2 = Math.sin(t * 1.15 + 0.9) * 8;
  const slg = ctx.createLinearGradient(40, -176, 100, -60);
  slg.addColorStop(0, 'rgba(250,243,224,.96)'); slg.addColorStop(0.45, 'rgba(230,216,190,.95)'); slg.addColorStop(1, 'rgba(178,158,132,.94)');
  ctx.fillStyle = slg;
  ctx.beginPath();
  ctx.moveTo(40, -176); ctx.lineTo(62, -172);
  ctx.bezierCurveTo(96 + sw, -140, 104 + sw2, -96, 88 + sw, -58);
  ctx.lineTo(76 + sw * 0.5, -70); ctx.lineTo(66 + sw, -56); ctx.lineTo(56 + sw * 0.4, -76);
  ctx.bezierCurveTo(58, -110, 48, -146, 40, -176);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(176,150,112,.6)';
  ctx.beginPath(); ctx.moveTo(42, -174); ctx.bezierCurveTo(64, -140, 72, -100, 66 + sw, -60); ctx.lineTo(56 + sw * 0.4, -76); ctx.bezierCurveTo(58, -110, 48, -146, 42, -174); ctx.closePath(); ctx.fill();
  // 帆上的破洞
  cgBlob(74 + sw * 0.6, -116, 8, 12, 'rgba(54,88,96,.85)', 0.2);
  cgBlob(78 + sw2 * 0.5, -86, 5, 8, 'rgba(54,88,96,.8)', -0.3);
  // 从桅顶垂下的索具
  ctx.strokeStyle = 'rgba(226,212,180,.7)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(36, -184); ctx.quadraticCurveTo(60, -120, 70 + sw, -24); ctx.stroke();
  ctx.restore();
  // 垂挂的海藻
  for (let i = 0; i < 6; i++) {
    const bx = 58 + i * 17, by = -40 + (i % 3) * 12;
    const sw = Math.sin(t * 1.4 + i) * 8;
    ctx.strokeStyle = i % 2 ? 'rgba(46,96,62,.9)' : 'rgba(36,78,54,.9)'; ctx.lineWidth = 4.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx + 6 + sw, by + 16, bx - 2 + sw * 1.4, by + 30 + (i % 2) * 10); ctx.stroke();
  }
  // 靠在船骸上的救生圈
  ctx.save(); ctx.translate(116, 26); ctx.rotate(-0.5);
  ctx.lineWidth = 7.6; ctx.strokeStyle = '#f47a4a'; ctx.beginPath(); ctx.ellipse(0, 0, 17, 15, 0, 0, 6.2832); ctx.stroke();
  ctx.strokeStyle = '#f6ecd4';
  for (const a0 of [-1.0, 1.25, 2.2]) { ctx.beginPath(); ctx.ellipse(0, 0, 17, 15, 0, a0, a0 + 0.42); ctx.stroke(); }
  ctx.restore();
  // 缠在船头的缆绳（垂到沙里）
  ctx.strokeStyle = '#caa878'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(158, -64); ctx.bezierCurveTo(176, -40, 150, -8, 168, 26); ctx.bezierCurveTo(174, 34, 160, 38, 150, 34); ctx.stroke();
  // 船头埋在沙里的部分（沙丘盖住吃水线）
  ctx.fillStyle = '#f6ddab';
  ctx.beginPath(); ctx.moveTo(18, 46);
  ctx.bezierCurveTo(60, 22, 120, 30, 150, 22); ctx.bezierCurveTo(166, 18, 178, 26, 190, 40); ctx.lineTo(190, 70); ctx.lineTo(10, 70); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,244,214,.8)';
  ctx.beginPath(); ctx.moveTo(30, 44); ctx.bezierCurveTo(74, 22, 122, 28, 152, 22); ctx.bezierCurveTo(130, 34, 80, 34, 30, 44); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(206,166,112,.4)';
  ctx.beginPath(); ctx.ellipse(120, 44, 60, 8, 0.05, 0, 6.2832); ctx.fill();
}

function cgWakeScene(t, w) {
  const hz = H * 0.50;
  /* ---- 1) 晨空 ---- */
  let g = ctx.createLinearGradient(0, -H * 0.1, 0, hz + 2);
  g.addColorStop(0, '#2f5d97'); g.addColorStop(0.34, '#5b98c8'); g.addColorStop(0.62, '#aacfdd'); g.addColorStop(0.82, '#f4cf9f'); g.addColorStop(1, '#ffe9c2');
  ctx.fillStyle = g; ctx.fillRect(-W * 0.35, -H * 0.35, W * 1.7, hz + H * 0.35 + 4);
  /* ---- 2) 朝阳 ---- */
  const sunX = W * 0.585, sunY = hz - H * 0.035;
  let rg = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, H * 0.80);
  rg.addColorStop(0, 'rgba(255,250,226,.98)'); rg.addColorStop(0.07, 'rgba(255,240,194,.86)'); rg.addColorStop(0.22, 'rgba(255,214,150,.44)'); rg.addColorStop(0.52, 'rgba(255,196,138,.15)'); rg.addColorStop(1, 'rgba(255,190,130,0)');
  ctx.fillStyle = rg; ctx.fillRect(-W * 0.35, -H * 0.35, W * 1.7, H * 1.3);
  cgBlob(sunX, sunY, H * 0.046, H * 0.046, 'rgba(255,253,238,.98)');
  /* ---- 3) 霞云：扁长条（下暖上冷）+ 积云 ---- */
  for (let i = 0; i < 10; i++) {
    const cx = ((hash2(i, 1, 501) * (W + 420) + t * (3 + (i % 4)) * 1.4) % (W + 420)) - 210;
    const cy = hz * (0.12 + hash2(i, 2, 501) * 0.68);
    const cw = (70 + hash2(i, 3, 501) * 150) * (H / 800);
    const ch = (9 + hash2(i, 4, 501) * 12) * (H / 800);
    // 下缘暖光、上缘冷灰：各用 3 个错开的小扁团拼成，避免"飞碟"感
    for (let j = 0; j < 3; j++) {
      const ox = (j - 1) * cw * 0.55, ww = cw * (0.55 + 0.2 * (j % 2));
      cgBlob(cx + ox + cw * 0.10, cy + ch * 0.42 + (j % 2) * ch * 0.16, ww, ch * (0.62 + 0.12 * j), 'rgba(255,194,140,.52)');
      cgBlob(cx + ox, cy + (j % 2) * ch * 0.18, ww * 0.92, ch * 0.62, 'rgba(134,148,186,.56)');
      cgBlob(cx + ox - ww * 0.16, cy - ch * 0.30 + (j % 2) * ch * 0.1, ww * 0.56, ch * 0.42, 'rgba(186,194,220,.44)');
    }
    cgBlob(cx + cw * 0.35, cy + ch * 0.84, cw * 0.5, ch * 0.42, 'rgba(255,232,200,.42)');
  }
  const cum = (x, y, s) => {
    const lobes = [[-1.1, 0.10, .42], [-0.55, -0.02, .60], [0.05, -0.10, .70], [0.64, 0.02, .55], [1.12, 0.14, .40], [0, 0.22, .82]];
    for (const [dx, dy, r] of lobes) cgBlob(x + dx * s + 0.06 * s, y + dy * s + 0.22 * s, r * s * 0.96, r * s * 0.92, 'rgba(247,170,118,.74)');
    for (const [dx, dy, r] of lobes) cgBlob(x + dx * s, y + dy * s, r * s * 0.92, r * s * 0.86, 'rgba(255,231,200,.90)');
    for (const [dx, dy, r] of lobes.slice(1, 5)) cgBlob(x + dx * s - 0.06 * s, y + dy * s - 0.22 * s, r * s * 0.62, r * s * 0.56, 'rgba(255,251,236,.94)');
  };
  cum(W * 0.15, hz * 0.40, H * 0.058);
  cum(W * 0.82, hz * 0.28, H * 0.042);
  cum(W * 0.40, hz * 0.16, H * 0.030);
  /* ---- 4) 远处的岛（蓝绿剪影） ---- */
  ctx.fillStyle = 'rgba(70,116,132,.80)';
  ctx.beginPath(); ctx.moveTo(-W * 0.02, hz + 2);
  ctx.quadraticCurveTo(W * 0.05, hz - H * 0.040, W * 0.105, hz - H * 0.026);
  ctx.quadraticCurveTo(W * 0.145, hz - H * 0.026, W * 0.19, hz - H * 0.010);
  ctx.quadraticCurveTo(W * 0.21, hz - H * 0.004, W * 0.235, hz + 2);
  ctx.closePath(); ctx.fill();
  // 岛上的小棕榈剪影
  for (const [dx, hh] of [[W * 0.085, H * 0.036], [W * 0.108, H * 0.030], [W * 0.13, H * 0.024]]) {
    ctx.strokeStyle = 'rgba(52,96,112,.9)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(dx, hz - 2); ctx.quadraticCurveTo(dx + 4, hz - hh * 0.6, dx + 2, hz - hh); ctx.stroke();
    for (let k = 0; k < 5; k++) { const a = -2.7 + k * 0.62; ctx.beginPath(); ctx.moveTo(dx + 2, hz - hh); ctx.quadraticCurveTo(dx + 2 + Math.cos(a) * 12, hz - hh - 6 + Math.sin(a) * 4, dx + 2 + Math.cos(a) * 22, hz - hh + Math.sin(a) * 10 + 4); ctx.lineWidth = 2.6; ctx.stroke(); }
  }
  /* ---- 5) 海 ---- */
  g = ctx.createLinearGradient(0, hz, 0, H * 0.82);
  g.addColorStop(0, '#ffe3b2'); g.addColorStop(0.08, '#f9dcb2'); g.addColorStop(0.17, '#9bdcd2'); g.addColorStop(0.38, '#45c2c4'); g.addColorStop(0.68, '#1fa3b8'); g.addColorStop(1, '#12809e');
  ctx.fillStyle = g; ctx.fillRect(-W * 0.35, hz, W * 1.7, H);
  g = ctx.createLinearGradient(0, hz - 4, 0, hz + 24);
  g.addColorStop(0, 'rgba(255,240,200,.78)'); g.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.fillStyle = g; ctx.fillRect(-W * 0.35, hz - 3, W * 1.7, 28);
  // 日轮在海面的碎光路（长短错落的闪点，不再是整齐的横条）
  for (let i = 0; i < 36; i++) {
    const k = Math.pow(i / 35, 1.25);
    const y = hz + 4 + k * H * 0.33;
    const ww = ((8 + k * 74 + hash2(i, 2, 505) * k * 46) * (H / 800)) * (0.72 + 0.28 * Math.sin(t * 1.3 + i * 1.9));
    const xx = sunX + (hash2(i, 3, 505) - 0.5) * k * 130 + Math.sin(t * 0.8 + i * 1.7) * (4 + k * 10);
    cgBlob(xx, y, ww, 1.3 + k * 2.1, `rgba(255,248,222,${(0.56 - k * 0.36) * (0.62 + 0.38 * Math.sin(t * 1.8 + i * 2.3))})`);
  }
  // 柔和涌浪线
  for (let i = 0; i < 7; i++) {
    const k = i / 6;
    const y0 = hz + 14 + Math.pow(k, 1.5) * H * 0.22;
    ctx.strokeStyle = `rgba(255,250,236,${0.10 + k * 0.13})`; ctx.lineWidth = 1.2 + k * 1.8; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let x = -W * 0.25; x <= W * 1.25; x += 26) { const yy = y0 + Math.sin(x * 0.012 + t * 0.9 + i * 1.4) * (2 + k * 5); if (x === -W * 0.25) ctx.moveTo(x, yy); else ctx.lineTo(x, yy); }
    ctx.stroke();
  }
  // 海面碎光
  for (let i = 0; i < 16; i++) {
    const k = hash2(i, 3, 511);
    const y = hz + 12 + Math.pow(k, 1.3) * H * 0.22;
    const x = ((hash2(i, 5, 511) * (W + 200) + t * (8 + k * 14)) % (W + 200)) - 100;
    const len = 8 + k * 26;
    ctx.strokeStyle = `rgba(255,255,248,${0.18 + 0.2 * Math.sin(t * 1.8 + i)})`; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - len, y); ctx.quadraticCurveTo(x, y - 2.4, x + len, y); ctx.stroke();
  }
  /* ---- 6) 沙滩 ---- */
  const SH = x => H * 0.72 + Math.sin(x * 0.0042 + 0.4) * H * 0.02 - (x / W) * H * 0.035;
  const DH = x => H * 0.805 + Math.sin(x * 0.003 + 1.7) * H * 0.016 - (x / W) * H * 0.02;
  // 湿沙（映着天光）
  g = ctx.createLinearGradient(0, H * 0.64, 0, H * 0.82);
  g.addColorStop(0, '#ffe8be'); g.addColorStop(0.45, '#f7d8a4'); g.addColorStop(1, '#f1cf96');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-W * 0.35, H * 1.4);
  for (let x = -W * 0.35; x <= W * 1.35; x += 26) ctx.lineTo(x, SH(x));
  ctx.lineTo(W * 1.35, H * 1.4); ctx.closePath(); ctx.fill();
  // 湿沙上的天光反光带
  g = ctx.createLinearGradient(0, H * 0.66, 0, H * 0.80);
  g.addColorStop(0, 'rgba(255,236,206,.6)'); g.addColorStop(1, 'rgba(255,236,206,0)');
  ctx.fillStyle = g; ctx.fillRect(-W * 0.35, SH(W * 0.4), W * 1.7, H * 0.06);
  // 干沙
  g = ctx.createLinearGradient(0, H * 0.78, 0, H * 1.1);
  g.addColorStop(0, '#fbeccb'); g.addColorStop(0.6, '#f5ddaa'); g.addColorStop(1, '#e9c58d');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-W * 0.35, H * 1.4);
  for (let x = -W * 0.35; x <= W * 1.35; x += 26) ctx.lineTo(x, DH(x));
  ctx.lineTo(W * 1.35, H * 1.4); ctx.closePath(); ctx.fill();
  // 干湿交界亮线
  ctx.strokeStyle = 'rgba(255,247,224,.72)'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath();
  for (let x = -W * 0.3; x <= W * 1.3; x += 26) { const yy = DH(x); if (x === -W * 0.3) ctx.moveTo(x, yy); else ctx.lineTo(x, yy); }
  ctx.stroke();
  // 沙纹
  ctx.strokeStyle = 'rgba(206,166,112,.36)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
  for (let i = 0; i < 28; i++) {
    const px = hash2(i, 2, 521) * W * 1.12 - W * 0.06;
    const py = DH(px) + 12 + hash2(i, 3, 521) * Math.max(20, H - DH(px) - 16);
    const len = 26 + hash2(i, 4, 521) * 84;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(px + len * 0.5, py - 6, px + len, py + 2); ctx.stroke();
  }
  // 沙粒亮点
  ctx.fillStyle = 'rgba(255,246,220,.55)';
  for (let i = 0; i < 70; i++) { const px = hash2(i, 6, 523) * W; const py = DH(px) + 8 + hash2(i, 7, 523) * Math.max(10, H - DH(px)); ctx.beginPath(); ctx.arc(px, py, 1.1, 0, 6.2832); ctx.fill(); }
  // 一串从浪边走上来的脚印
  for (let i = 0; i < 7; i++) {
    const k = i / 6;
    const fx0 = lerp(W * 0.46, W * 0.30, k), fy0 = lerp(H * 0.752, H * 0.93, k);
    const s = 1.05 + k * 1.25;
    for (const side of [-1, 1]) {
      cgBlob(fx0 + side * 11 * s, fy0 + side * 5 * s, 11 * s, 5.4 * s, 'rgba(196,156,106,.52)', -0.3);
      cgBlob(fx0 + side * 11 * s + 1.5, fy0 + side * 5 * s + 3 * s, 8.5 * s, 2.2 * s, 'rgba(255,240,208,.42)', -0.3);
    }
  }
  // 薄薄一层涌上沙滩的海水
  ctx.fillStyle = 'rgba(198,242,240,.30)';
  ctx.beginPath(); ctx.moveTo(-W * 0.35, H * 1.4);
  for (let x = -W * 0.35; x <= W * 1.35; x += 26) ctx.lineTo(x, SH(x) + Math.sin(t * 0.85 + x * 0.01) * 7);
  ctx.lineTo(W * 1.35, H * 1.4); ctx.closePath(); ctx.fill();
  // 浪边白沫带（三层，一进一退）
  for (let k = 0; k < 3; k++) {
    const off = k * 9 + Math.sin(t * 0.85 + k * 1.3) * 8;
    ctx.strokeStyle = `rgba(255,255,255,${0.82 - k * 0.22})`; ctx.lineWidth = 10 - k * 2.6; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let x = -W * 0.25; x <= W * 1.25; x += 22) { const yy = SH(x) - off + Math.sin(x * 0.03 + t * 1.6 + k) * 3; if (x === -W * 0.25) ctx.moveTo(x, yy); else ctx.lineTo(x, yy); }
    ctx.stroke();
  }
  // 泡沫花边（贴着浪线的一串扁泡沫，随浪一进一退）
  for (let i = 0; i < 72; i++) {
    const px = (hash2(i, 3, 531) * W * 1.18) - W * 0.06;
    const py = SH(px) + 2 + Math.sin(t * 0.85 + i * 0.55) * 6 + (i % 4) * 4;
    const r = 10 + hash2(i, 4, 531) * 18;
    cgBlob(px, py, r, r * 0.34, `rgba(255,255,255,${0.42 + 0.26 * Math.sin(t * 1.2 + i * 0.9)})`);
    cgBlob(px + r * 0.5, py + 3, r * 0.6, r * 0.26, 'rgba(255,255,255,.36)');
  }
  /* ---- 7) 沙滩上的杂物：木桶 & 断板 ---- */
  ctx.save(); ctx.translate(W * 0.20, H * 0.80); ctx.rotate(-0.22);
  ctx.fillStyle = 'rgba(120,86,52,.35)'; cgBlob(6, 24, 38, 8, 'rgba(120,86,52,.35)');
  let bg = ctx.createLinearGradient(-22, 0, 22, 0);
  bg.addColorStop(0, '#6a4a30'); bg.addColorStop(0.5, '#966a42'); bg.addColorStop(1, '#5a3e28');
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(-22, -26, 44, 50, 8); ctx.fill();
  ctx.fillStyle = 'rgba(64,70,76,.9)'; ctx.fillRect(-23, -16, 46, 5); ctx.fillRect(-23, 8, 46, 5);
  ctx.fillStyle = 'rgba(60,44,28,.6)'; cgBlob(0, -26, 20, 5, 'rgba(60,44,28,.6)');
  ctx.restore();
  ctx.save(); ctx.translate(W * 0.40, H * 0.865); ctx.rotate(0.16);
  cgBlob(0, 10, 64, 10, 'rgba(120,86,52,.32)');
  ctx.fillStyle = '#7c5a3a'; ctx.beginPath(); ctx.roundRect(-62, -8, 124, 17, 3); ctx.fill();
  ctx.fillStyle = 'rgba(255,228,176,.5)'; ctx.fillRect(-62, -8, 124, 4);
  ctx.fillStyle = 'rgba(50,34,22,.55)'; ctx.fillRect(-20, -8, 7, 17);
  ctx.restore();
  /* ---- 8) 半截船骸 ---- */
  ctx.save();
  ctx.translate(W * 0.665, H * 0.650);
  ctx.rotate(-0.15); ctx.scale(H / 800 * 0.96, H / 800 * 0.96);
  cgDrawWreck(t);
  ctx.restore();
  // 船骸脚下又被浪推上来的一圈白沫
  for (let i = 0; i < 9; i++) {
    const px = W * 0.60 + i * W * 0.022;
    cgBlob(px, SH(px) + 10 + Math.sin(t * 0.9 + i) * 4, 24, 6, `rgba(255,255,255,${0.42 + 0.22 * Math.sin(t * 1.3 + i * 0.8)})`);
  }
  /* ---- 9) 棕榈（前景构图） ---- */
  cgPalm(W * 0.015, H * 1.06, H / 800 * 1.16, W * 0.15, 3, t, 1);
  cgPalm(W * 0.965, H * 0.86, H / 800 * 0.84, -W * 0.055, 7, t, -1);
  /* ---- 10) 海鸟 ---- */
  for (let i = 0; i < 4; i++) {
    const gx = ((t * (20 + i * 9) + i * 320) % (W * 1.25)) - W * 0.12;
    const gy = H * 0.13 + i * 24 + Math.sin(t * 0.7 + i * 1.4) * 12;
    cgGull(gx, gy, 0.65 + i * 0.16, Math.sin(t * 4.6 + i * 1.9));
  }
  /* ---- 11) 逆光暖雾 ---- */
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const bg2 = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, H * 0.66);
  bg2.addColorStop(0, 'rgba(255,228,168,.28)'); bg2.addColorStop(0.5, 'rgba(255,200,130,.09)'); bg2.addColorStop(1, 'rgba(255,190,120,0)');
  ctx.fillStyle = bg2; ctx.fillRect(-W * 0.35, -H * 0.35, W * 1.7, H * 1.7);
  ctx.restore();
}

function cgShotWake(t, time) {
  const w = t - CG_T.wake;                    // 0 .. 12.3
  const p = cgEase(cgSeg(w, 0.9, 2.9));       // 眼睑睁开
  // 镜头：先是微微收回的呼吸感 → 缓缓推向船骸
  const k1 = cgEase(cgSeg(w, 2.8, 8.0));
  const k2 = cgEase(cgSeg(w, 7.3, 10.6));
  const zoom = lerp(lerp(1.07, 1.0, k1), 1.3, k2);
  const hw = W / (2 * zoom), hh = H / (2 * zoom);
  const fx = clamp(lerp(W * 0.5, W * 0.62, k2), hw + 2, W - hw - 2);
  const fy = clamp(lerp(H * 0.52, H * 0.62, k2), hh + 2, H - hh - 2);
  ctx.save();
  ctx.translate(W / 2, H / 2); ctx.scale(zoom, zoom); ctx.translate(-fx, -fy);
  cgWakeScene(time, w);
  ctx.restore();
  // 底部压暗（让浅色沙滩上的字幕清晰可读）
  let sc = ctx.createLinearGradient(0, H * 0.66, 0, H);
  sc.addColorStop(0, 'rgba(12,20,30,0)'); sc.addColorStop(0.55, 'rgba(12,20,30,.38)'); sc.addColorStop(1, 'rgba(10,16,26,.72)');
  ctx.fillStyle = sc; ctx.fillRect(0, H * 0.66, W, H * 0.34);
  // 逆光过曝（刚睁眼时一片白茫茫 → 慢慢看清）
  const veil = (1 - cgEase(cgSeg(w, 1.5, 4.4))) * 0.92;
  if (veil > 0.01) { ctx.fillStyle = `rgba(255,246,226,${veil})`; ctx.fillRect(0, 0, W, H); }
  // 眼睑（上下两片黑幕向两边收开）
  if (p < 1) {
    const lid = H * 0.58 * (1 - p);
    ctx.fillStyle = '#030407';
    ctx.fillRect(0, 0, W, lid + 1);
    ctx.fillRect(0, H - lid - 1, W, lid + 1);
    if (p > 0.01) {
      // 眼睑边缘被晨光染出的暖边
      let eg = ctx.createLinearGradient(0, lid - 14, 0, lid + 2);
      eg.addColorStop(0, 'rgba(255,214,150,0)'); eg.addColorStop(1, 'rgba(255,224,170,.55)');
      ctx.fillStyle = eg; ctx.fillRect(0, lid - 14, W, 16);
      eg = ctx.createLinearGradient(0, H - lid + 14, 0, H - lid - 2);
      eg.addColorStop(0, 'rgba(255,214,150,0)'); eg.addColorStop(1, 'rgba(255,224,170,.55)');
      ctx.fillStyle = eg; ctx.fillRect(0, H - lid - 2, W, 16);
    }
  }
  // 化白进入游戏
  if (cg.awake > 0.001) { ctx.fillStyle = `rgba(255,250,235,${clamp(cg.awake, 0, 1)})`; ctx.fillRect(0, 0, W, H); }
}

/* ---------- 胶片颗粒与暗角 ---------- */
let cgGrainPat = null;
function cgGrain(a) {
  if (!grainCv) return;
  if (!cgGrainPat) cgGrainPat = ctx.createPattern(grainCv, 'repeat');
  if (!cgGrainPat) return;
  ctx.save(); ctx.globalAlpha = a; ctx.globalCompositeOperation = 'overlay'; ctx.fillStyle = cgGrainPat; ctx.fillRect(0, 0, W, H); ctx.restore();
}
function cgVignette(a) {
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.34, W / 2, H / 2, H * 0.98);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(0,0,0,${a})`);
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
}

/* ---------- 总入口 ---------- */
function renderCG(cg, time) {
  ctx.save();
  if (cg.t < CG_T.wake) {
    if (cg.t < CG_T.deck) cgShotSail(cg.t);
    else if (cg.t < CG_T.capsize) cgShotDeck(cg.t);
    else if (cg.t < CG_T.plank) cgShotCapsize(cg.t);
    else cgShotPlank(cg.t);
    cgVignette(0.52);
    cgGrain(0.10);
  } else {
    cgShotWake(cg.t, time);
    cgGrain(0.06);
  }
  ctx.restore();
}