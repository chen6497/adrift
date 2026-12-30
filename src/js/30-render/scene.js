/* ---------- 主场景渲染 ---------- */
let camSX = 0, camSY = 0, camSG = null, grainPat = null;
/* 各物件从脚底锚点向上的绘制高度（同时用于：遮挡主角时半透明、F 标记位置、鼠标悬停命中框） */
const OBJ_HOFF = { pond: 36, fish: 36, raider: 82, palm: 110, tree: 106, wreck: 100, shelter: 92, bamboohut: 94, stonehouse: 122, ruin: 34, cave: 74, cache: 50, meteorite: 56, greatbanyan: 265, campfire: 64, chest: 46, rock: 44, bush: 42, fern: 34, flower: 32, vine: 38, mush: 26, grass: 22, flint: 18, drift: 16, shell: 16, bamboo: 150, potato: 26, chili: 44, garlic: 44, crop_potato: 30, crop_chili: 34, crop_garlic: 36, crab: 40, shrimp: 26, clam: 28, sdead: 32, banana: 66, papaya: 84, herb: 26, hive: 64, mudpit: 22, spout: 48, saltpan: 34, stove: 62, rack: 68, trap: 32, snare: 44, bamhouse: 104,
  pandanus: 84, seagrape: 26, saltgrass: 24, glasswort: 26, mangrove: 74, oyster: 26, barnacle: 26, turtlenest: 18, turtle: 40, birdcolony: 76,
  betel: 128, fanpalm: 86, banyan: 142, ironwood: 150, teak: 152, fir: 132, oak: 112, birch: 122, willow: 42, bilberry: 36, moss: 20, lichen: 20,
  snake: 34, boar: 54, lizard: 22, gecko: 30, butterfly: 42, beetle: 20, ant: 18, hermit: 20, starfish: 16, urchin: 16, seaweed: 14, sargassum: 18, raft: 66, spikes: 56, npc_camp: 98, raincatcher: 78,
  workbench: 48, camp_lamp: 52, dryingrack: 68, salt_filter: 80, boss: 112 };
function renderGame(G, time, dt) {
  const p = G.player, N = G.size;
  const hw = TW / 2, hh = TH / 2;
  // 镜头：阻尼跟随 + 朝行进方向的轻微前瞻；对齐到整像素，地表不会因为亚像素重采样而发虚
  const lx = ((p.vx || 0) - (p.vy || 0)) * 5.5, ly = ((p.vx || 0) + (p.vy || 0)) * 3;
  const tX = W * 0.5 - (p.x - p.y) * hw + lx, tY = H * 0.5 - (p.x + p.y) * hh - 12 + (p.elevS || 0) + ly;
  if (camSG !== G || !dt) { camSX = tX; camSY = tY; camSG = G; }
  else { const k = 1 - Math.exp(-dt * 7.5); camSX += (tX - camSX) * k; camSY += (tY - camSY) * k; }
  const camX = Math.round(camSX), camY = Math.round(camSY);
  G.camX = camX; G.camY = camY;

  // 风力驱动植物动画：无风时幅度归零（叶子回正完全静止）；小 / 中 / 大风摆动幅度与频率逐档拉开
  WIND_STATE.level = clamp(G.wind || 0, 0, 3);
  const wTarget = WIND_ANIM_RATE[WIND_STATE.level] || 0;
  WIND_STATE.rate += (wTarget - WIND_STATE.rate) * Math.min(1, (dt || 0.016) * 2.5);
  WIND_STATE.amp = WIND_ANIM_AMP[WIND_STATE.level] || 0;
  WIND_STATE.animT += (dt || 0) * WIND_STATE.rate;

  ctx.fillStyle = '#179ec2'; ctx.fillRect(0, 0, W, H);

  // 视口对应的图块范围（先算，地表分块 / 雾 / 实体 / 浪花都用它）
  const toIso = (sx, sy) => { const u = sx - camX, v = sy - camY; return [u / TW + v / TH, v / TH - u / TW]; };
  const cs = [toIso(0, 0), toIso(W, 0), toIso(0, H), toIso(W, H)];
  let gxMin = 1e9, gxMax = -1e9, gyMin = 1e9, gyMax = -1e9;
  for (const c of cs) { gxMin = Math.min(gxMin, c[0]); gxMax = Math.max(gxMax, c[0]); gyMin = Math.min(gyMin, c[1]); gyMax = Math.max(gyMax, c[1]); }
  gxMin = Math.max(0, Math.floor(gxMin) - 1); gxMax = Math.min(N - 1, Math.ceil(gxMax) + 1);
  gyMin = Math.max(0, Math.floor(gyMin) - 1); gyMax = Math.min(N - 1, Math.ceil(gyMax) + 1);

  // 1) 地表：小地图沿用整张预烘焙；v0.30 的 600~1400 大岛按 14×14 分块懒烘焙 + 视口裁剪贴图
  if (terrainChunkState && terrainChunkState.G === G) {
    drawTerrainChunked(G, ctx, camX, camY, gxMin, gxMax, gyMin, gyMax);
  } else if (terrainCv) {
    const lw = N * TW, lh = N * TH + TOY + 30;
    const dx = camX - N * hw, dy = camY - TOY;
    const x0 = Math.max(0, dx), y0 = Math.max(0, dy), x1 = Math.min(W, dx + lw), y1 = Math.min(H, dy + lh);
    if (x1 > x0 && y1 > y0) {
      const kx = terrainCv.width / lw, ky = terrainCv.height / lh;
      ctx.drawImage(terrainCv,
        (x0 - dx) * kx, (y0 - dy) * ky, (x1 - x0) * kx, (y1 - y0) * ky,
        x0, y0, x1 - x0, y1 - y0);
    }
  }

  // 1b) 退潮：潮间带露出湿沙（软边沙洲贴图自然叠合，按潮位淡入淡出）
  if (G.tidal && G.tide !== undefined) {
    const tideV = G.tide;
    const ex = clamp((0.44 - tideV) / 0.10, 0, 1);
    if (ex > 0.02) {
      ctx.save();
      ctx.globalAlpha = ex * 0.82;
      for (let gy = gyMin; gy <= gyMax; gy++) for (let gx = gxMin; gx <= gxMax; gx++) {
        const idx = gy * N + gx;
        if (!G.tidal[idx]) continue;
        const sxp = (gx - gy) * hw + camX, syp = (gx + gy) * hh + camY + hh;
        if (sxp < -70 || sxp > W + 70 || syp < -50 || syp > H + 50) continue;
        const jx = (hash2(gx, gy, 3) - 0.5) * 10, jy = (hash2(gx, gy, 5) - 0.5) * 5;
        if (wetCv) ctx.drawImage(wetCv, sxp - 42 + jx, syp - 23 + jy, 84, 46);
        // 细沙颗粒（避免整片死板）
        ctx.fillStyle = 'rgba(190,150,92,.30)';
        for (let i = 0; i < 3; i++) {
          const h1 = hash2(gx * 5 + i, gy * 3 + 1, 71), h2 = hash2(gx * 3 + 2, gy * 5 + i, 73);
          ctx.beginPath(); ctx.ellipse(sxp + (h1 - 0.5) * 36, syp + (h2 - 0.5) * 15, 1.5, 0.9, 0, 0, 6.2832); ctx.fill();
        }
        // 湿沙上的小水洼反光
        if (hash2(gx, gy, 57) > 0.45) {
          const px2 = sxp + (hash2(gx, gy, 59) - 0.5) * 24, py2 = syp - 1 + (hash2(gx, gy, 61) - 0.5) * 8;
          ctx.fillStyle = 'rgba(150,226,232,.55)';
          ctx.beginPath(); ctx.ellipse(px2, py2, 9, 3.4, 0, 0, 6.2832); ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.ellipse(px2, py2, 5.4, 1.8, 0, 0.2, 2.6); ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  // 2) 岸边动态浪花：白色泡沫带随潮位涨落、朝岸方向一进一退（软白泡沫团 + 主浪线 + 飞溅泡沫珠）
  if (G.shore || G._shoreBuckets) {
    const tideK = G.tide === undefined ? 0.5 : G.tide;
    ctx.lineCap = 'round';
    const drawShoreOne = (s0, i) => {
      const fx = s0[0], fy = s0[1], ndx = s0[2] || 0, ndy = s0[3] || 0;
      const sxp = (fx - fy) * hw + camX, syp = (fx + fy) * hh + camY + hh;
      if (sxp < -70 || sxp > W + 70 || syp < -50 || syp > H + 50) return;
      if (!G.seen[fy * N + fx]) return;
      // 指向岸的法线（屏幕空间）
      let ux = (ndx - ndy) * hw * 0.3, uy = (ndx + ndy) * hh * 0.3;
      if (!ux && !uy) { ux = 0; uy = 6; }
      const nl = Math.hypot(ux, uy) || 1; ux /= nl; uy /= nl;
      const vx = -uy, vy = ux;
      const k = Math.sin(time * 1.25 + (fx + fy) * 0.7 + i * 0.19), kk = k * 0.5 + 0.5;
      const off = (tideK - 0.5) * 14 + k * 4.2;
      const ox = ux * off, oy = uy * off;
      const len = 24 + k * 6;
      // 贴近岸边的半透明白色水膜
      const gs = ctx.createLinearGradient(sxp + ox - ux * 16, syp + oy - uy * 16, sxp + ox + ux * 10, syp + oy + uy * 10);
      gs.addColorStop(0, 'rgba(255,255,255,0)'); gs.addColorStop(0.56, `rgba(255,255,255,${0.09 + 0.08 * kk})`); gs.addColorStop(1, 'rgba(255,255,255,.32)');
      ctx.fillStyle = gs;
      ctx.beginPath(); ctx.ellipse(sxp + ox + ux * 3, syp + oy + uy * 3 + 2, len * 0.95, 7.2 + kk * 1.4, 0, 0, 6.2832); ctx.fill();
      // 软白泡沫团（靠岸一侧最厚，边缘化成雾）
      const fcx = sxp + ox + ux * 4.5, fcy = syp + oy + uy * 4.5 + 1.5;
      const fr = len * 0.86;
      const fg = ctx.createRadialGradient(fcx, fcy, 1, fcx, fcy, fr);
      fg.addColorStop(0, `rgba(255,255,255,${0.5 + 0.32 * kk})`); fg.addColorStop(0.55, `rgba(244,254,255,${0.32 + 0.24 * kk})`); fg.addColorStop(1, 'rgba(240,252,255,0)');
      ctx.fillStyle = fg;
      ctx.save(); ctx.translate(fcx, fcy); ctx.scale(1, 0.26); ctx.beginPath(); ctx.arc(0, 0, fr, 0, 6.2832); ctx.fill(); ctx.restore();
      // 主浪线（向岸鼓出，亮白）
      ctx.beginPath();
      ctx.moveTo(sxp + ox - vx * len, syp + oy - vy * len + 3);
      ctx.quadraticCurveTo(sxp + ox + ux * 7, syp + oy + uy * 7 + 1, sxp + ox + vx * len, syp + oy + vy * len + 3);
      ctx.strokeStyle = `rgba(255,255,255,${0.46 + 0.36 * kk})`; ctx.lineWidth = 2.8; ctx.stroke();
      // 退浪的淡线
      ctx.beginPath();
      ctx.moveTo(sxp + ox * 0.4 - vx * (len + 8), syp + oy * 0.4 - vy * (len + 8) + 7);
      ctx.quadraticCurveTo(sxp + ox * 0.4 + ux * 4, syp + oy * 0.4 + uy * 4 + 6, sxp + ox * 0.4 + vx * (len + 8), syp + oy * 0.4 + vy * (len + 8) + 7);
      ctx.strokeStyle = `rgba(235,252,255,${0.2 + 0.14 * kk})`; ctx.lineWidth = 1.6; ctx.stroke();
      // 泡沫珠链：沿浪线撒开的碎沫，随浪涨落
      for (let j = -3; j <= 3; j++) {
        const t = j / 3.4, ht = hash2(fx * 7 + j, fy * 5 - j, 33);
        const bxp = sxp + ox + vx * len * t * 0.95 + ux * (5 - Math.abs(t) * 6) + (ht - 0.5) * 6;
        const byp = syp + oy + vy * len * t * 0.95 + uy * (5 - Math.abs(t) * 6) + 2 + (ht - 0.5) * 3;
        ctx.fillStyle = `rgba(255,255,255,${(0.3 + 0.5 * kk) * (0.5 + ht * 0.5)})`;
        ctx.beginPath(); ctx.arc(bxp, byp, 0.9 + ht * 1.3 * (0.6 + kk * 0.6), 0, 6.2832); ctx.fill();
      }
    };
    if (G._shoreBuckets) {
      // 大岛：只遍历视口覆盖到的岸线桶，避免每帧检查整圈海岸线
      let si = 0;
      const bx0 = Math.max(0, Math.floor((gxMin - 2) / 16)), bx1 = Math.floor((gxMax + 2) / 16);
      const by0 = Math.max(0, Math.floor((gyMin - 2) / 16)), by1 = Math.floor((gyMax + 2) / 16);
      for (let by = by0; by <= by1; by++) for (let bx = bx0; bx <= bx1; bx++) {
        const arr = G._shoreBuckets.get((by << 8) | bx);
        if (!arr) continue;
        for (let k = 0; k < arr.length; k++) drawShoreOne(arr[k], si++);
      }
    } else if (G.shore) {
      for (let i = 0; i < G.shore.length; i++) drawShoreOne(G.shore[i], i);
    }
  }

  // 3) 迷雾：未探索区被积云铺盖（云海风格，边缘化开）；已探索的水面加动态波光
  let sx0 = (gxMin - gyMin) * hw + camX, sy0 = (gxMin + gyMin) * hh + camY + hh;
  for (let gx = gxMin; gx <= gxMax; gx++) {
    let sx = sx0, sy = sy0;
    for (let gy = gyMin; gy <= gyMax; gy++) {
      const idx = gy * N + gx;
      const ft = G.fogT ? G.fogT[idx] : undefined;
      if (!G.seen[idx] || ft !== undefined) {
        const el = ELEV[G.map[idx]];
        // 新探索到的图块：云层在 0.8 秒内化开（不再“啪”一下由暗变亮）
        let fa = 1;
        if (G.seen[idx]) { fa = 1 - (time - ft) / 0.8; if (fa <= 0) { delete G.fogT[idx]; fa = 0; } }
        if (fa > 0 && fogPuffs) {
          const pv = ((gx * 7 + gy * 13) % 4 + 4) % 4;
          const h1 = hash2(gx, gy, 201), h2 = hash2(gx, gy, 203), h3 = hash2(gx, gy, 205), h4 = hash2(gx, gy, 207);
          const drift = Math.sin(time * 0.22 + h1 * 6.28) * 5;
          ctx.globalAlpha = fa;
          // 薄雾底：极淡的青白水汽（透出海色与水下地形），再稀疏叠积云
          if (fogSeaCv) ctx.drawImage(fogSeaCv, sx - hw * 1.5, sy - hh * 1.7 - el * 0.4, hw * 3.0, hh * 3.6);
          // 紧挨已探索区的一圈只留薄雾不铺云，让视野边缘干净透亮
          let rim = false;
          if (!G.seen[idx]) {
            for (const [ddx, ddy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
              const nx = gx + ddx, ny = gy + ddy;
              if (nx >= 0 && ny >= 0 && nx < N && ny < N && G.seen[ny * N + nx]) { rim = true; break; }
            }
          }
          if (!rim && h3 > 0.62) {
            const pw = hw * (2.0 + h2 * 1.5), ph = pw * (0.84 + h1 * 0.2);
            ctx.globalAlpha = fa * (0.36 + h4 * 0.26);
            ctx.drawImage(fogPuffs[pv], sx - pw / 2 + (h1 - 0.5) * 30 + drift, sy - ph / 2 - ph * 0.16 - el * 0.5 + (h2 - 0.5) * 14, pw, ph);
          }
          ctx.globalAlpha = 1;
        }
      } else if (G.map[idx] === T.DEEP) {
        const hst = hash2(gx, gy, 41);
        if (hst > 0.58) {
          const drift = ((time * 0.32 + hst * 13) % 1) - 0.5;
          const ox = drift * 22 + (hash2(gx, gy, 43) - 0.5) * 14;
          const oy = (hash2(gx, gy, 45) - 0.5) * 10;
          const a = Math.sin((drift + 0.5) * 3.14) * 0.26;
          ctx.beginPath(); ctx.moveTo(sx + ox - 15, sy + oy + 2); ctx.quadraticCurveTo(sx + ox, sy + oy - 3, sx + ox + 15, sy + oy + 2);
          ctx.strokeStyle = `rgba(235,250,255,${a})`; ctx.lineWidth = 1.8; ctx.lineCap = 'round'; ctx.stroke();
        }
      } else if (G.map[idx] === T.SHALLOW) {
        const ph = Math.sin(time * 1.5 + gx * 0.8 + gy * 1.6);
        if (ph > 0.1 && !(G.tidal && G.tidal[idx] && G.tideExposed)) {
          const ox = (hash2(gx, gy, 7) - 0.5) * 26, oy = (hash2(gx, gy, 11) - 0.5) * 10;
          const w2 = 7 + 5 * ph;
          ctx.beginPath(); ctx.moveTo(sx + ox - w2, sy + oy); ctx.quadraticCurveTo(sx + ox, sy + oy - 3.6, sx + ox + w2, sy + oy);
          ctx.strokeStyle = `rgba(255,255,255,${0.2 + 0.34 * ph})`; ctx.lineWidth = 1.8; ctx.lineCap = 'round'; ctx.stroke();
          // 水面星芒（偶尔一闪）
          const tw = Math.sin(time * 2.2 + gx * 1.3 + gy * 2.1);
          if (tw > 0.86) {
            const gx2 = sx + ox + 6, gy2 = sy + oy - 4, s2 = 2.2 + (tw - 0.86) * 14;
            ctx.strokeStyle = `rgba(255,255,255,${(tw - 0.86) * 4})`; ctx.lineWidth = 1.3;
            ctx.beginPath(); ctx.moveTo(gx2 - s2, gy2); ctx.lineTo(gx2 + s2, gy2); ctx.moveTo(gx2, gy2 - s2 * 0.7); ctx.lineTo(gx2, gy2 + s2 * 0.7); ctx.stroke();
          }
        }
      }
      sx -= hw; sy += hh;
    }
    sx0 += hw; sy0 += hh;
  }

  // 4) 实体按深度排序
  const ents = [];
  const inView = (sx, sy) => sx > -150 && sx < W + 150 && sy > -30 && sy < H + 190;
  // 只取视口附近的物件桶（视口外多留 5 格给高树冠 / 巨榕），不再每帧扫全量几万个物件
  const visObjs = getObjsInRect(G, gxMin - 5, gxMax + 5, gyMin - 5, gyMax + 5, []);
  for (let i = 0; i < visObjs.length; i++) {
    const o = visObjs[i];
    const sxp = (o.x - o.y) * hw + camX, syp = (o.x + o.y) * hh + camY + hh - ELEV[G.map[o.y * N + o.x]];
    if (!inView(sxp, syp)) continue;
    if (!G.seen[o.y * N + o.x]) continue;
    ents.push({ d: o.x + o.y, k: 1, o, sx: sxp, sy: syp });
  }
  const pSx = (p.x - p.y) * hw + camX, pSy = (p.x + p.y) * hh + camY + hh - (p.elevS || 0);
  ents.push({ d: p.x + p.y + 0.01, k: 2, sx: pSx, sy: pSy });
  // v0.33：野人敌怪按深度插入实体排序（和树木 / 主角互相遮挡）
  if (Array.isArray(G.raiders) && G.raiders.length) {
    for (const r of G.raiders) {
      if (!r || typeof r.x !== 'number') continue;
      const tx = clamp(Math.floor(r.x), 0, N - 1), ty = clamp(Math.floor(r.y), 0, N - 1);
      if (!G.seen[ty * N + tx]) continue;
      const rsx = (r.x - r.y) * hw + camX, rsy = (r.x + r.y) * hh + camY + hh - ELEV[G.map[ty * N + tx]];
      if (!inView(rsx, rsy)) continue;
      ents.push({ d: r.x + r.y, k: 3, r, sx: rsx, sy: rsy });
    }
  }
  ents.sort((a, b) => a.d - b.d);
  // 挡在主角前面的高物件（树冠、竹丛……）半透明，主角不会被整棵树“吞掉”
  for (const e of ents) {
    if (e.k === 3) { drawRaider(e.r, e.sx, e.sy, time); continue; }
    if (e.k === 2) { drawPlayerAt(e.sx, e.sy, p, time); drawStrikeFx(p, e.sx, e.sy); continue; }
    const hgt = OBJ_HOFF[e.o.t] || 40;
    // 物件包围盒（宽约 0.6×高）与主角包围盒相交、且物件在前方 → 半透明
    const bw = hgt * 0.3;
    const cover = e.d > p.x + p.y && hgt >= 30 && e.sx + bw > pSx - 15 && e.sx - bw < pSx + 15 && e.sy > pSy - 102 && e.sy - hgt < pSy;
    if (cover) ctx.globalAlpha = 0.38;
    drawObjShape(e.o, e.sx, e.sy, time);
    if (typeof drawAnimalHpBar === 'function' && WILD_ANIMALS[e.o.t]) drawAnimalHpBar(e.o, e.sx, e.sy);
    if (cover) ctx.globalAlpha = 1;
  }

  // 交互目标标记
  if (G.target && !p.action) {
    const o = G.target;
    const tx = (o.x - o.y) * hw + camX, ty = (o.x + o.y) * hh + camY + hh - ELEV[G.map[o.y * N + o.x]];
    const by = ty - (OBJ_HOFF[o.t] || 40) + Math.sin(time * 5) * 3;
    circ(tx, by, 11, 'rgba(20,16,8,.78)', '#e9c46a', 2);
    ctx.fillStyle = '#e9c46a'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('F', tx, by + 0.5);
  }
  if (p.action) {
    const a = p.action, k = clamp((G.gm - a.start) / a.dur, 0, 1);
    const bx = pSx - 22, by = pSy - 78;
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(bx - 2, by - 2, 48, 10);
    ctx.fillStyle = '#e9c46a'; ctx.fillRect(bx, by, 44 * k, 6);
    ctx.fillStyle = '#fff'; ctx.font = '11px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(a.label, pSx, by - 8);
  }

  // 4b) 海鸟：白天在海岸上空盘旋的鸟群（纯氛围；暴风雨时躲光）
  {
    const wxNow = G.weather.type;
    if (wxNow !== 'storm' && G.tideExposed !== undefined) {
      const dayK = (hourOf(G) >= 5.5 && hourOf(G) < 19) ? 1 : 0;
      if (dayK) {
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        for (let i = 0; i < 7; i++) {
          const bs = hash2(i, 3, 17), bp = 30 + bs * 24;
          const tt = ((time * 0.55 + i * 8.7) / bp) % 1;
          const bx = -70 + tt * (W + 140);
          const by = H * (0.14 + hash2(i, 5, 11) * 0.24) + Math.sin(time * 0.6 + i * 1.9) * 16;
          const flap = Math.sin(time * 4.6 + i * 1.7);
          const sz = 5.2 + bs * 4.2;
          const col = `rgba(245,248,252,${0.55 + bs * 0.3})`;
          ctx.strokeStyle = col; ctx.lineWidth = 2.1;
          ctx.beginPath();
          ctx.moveTo(bx - sz * 1.9, by + flap * sz * 0.42);
          ctx.quadraticCurveTo(bx - sz * 0.8, by - sz * 0.62, bx, by);
          ctx.quadraticCurveTo(bx + sz * 0.8, by - sz * 0.62, bx + sz * 1.9, by + flap * sz * 0.42);
          ctx.stroke();
          // 远处第二层淡影
          ctx.strokeStyle = `rgba(200,214,226,${0.28 + bs * 0.16})`; ctx.lineWidth = 1.5;
          const bx2 = bx - 36 + Math.sin(time * 0.4 + i) * 12, by2 = by + 22 + Math.cos(time * 0.5 + i * 2) * 6;
          ctx.beginPath();
          ctx.moveTo(bx2 - sz * 1.2, by2 + flap * sz * 0.25);
          ctx.quadraticCurveTo(bx2 - sz * 0.5, by2 - sz * 0.4, bx2, by2);
          ctx.quadraticCurveTo(bx2 + sz * 0.5, by2 - sz * 0.4, bx2 + sz * 1.2, by2 + flap * sz * 0.25);
          ctx.stroke();
        }
      }
    }
  }

  // 5) 夜间光照
  const minsOfDay = G.gm % 1440, hour = minsOfDay / 60;
  let night = 0;
  if (hour >= 20 || hour < 5) night = 0.86;
  else if (hour >= 18) night = 0.3 + 0.56 * (hour - 18) / 2;
  else if (hour >= 17) night = 0.3 * (hour - 17);
  else if (hour >= 5 && hour < 6) night = 0.86 * (1 - (hour - 5));
  const wx = G.weather.type;
  if (wx === 'rain') night = Math.min(0.92, night + 0.14);
  if (wx === 'storm') night = Math.min(0.94, night + 0.26);
  if (hour >= 16.5 && hour < 19.5) {
    const k = hour < 18 ? (hour - 16.5) / 1.5 : 1 - (hour - 18) / 1.5;
    ctx.fillStyle = `rgba(255,138,64,${0.18 * k})`; ctx.fillRect(0, 0, W, H);
  }
  // 4c) 日光与色调：左上暖阳斜照 + 右下冷影（白天），雨天 / 风暴减弱 —— 整幅画面统一在同一束光里
  {
    const dayK = clamp(1 - night * 1.15, 0, 1);
    if (dayK > 0.03) {
      const sg2 = ctx.createLinearGradient(0, 0, W * 0.85, H * 0.95);
      sg2.addColorStop(0, `rgba(255,246,206,${0.17 * dayK})`);
      sg2.addColorStop(0.45, `rgba(255,246,206,${0.04 * dayK})`);
      sg2.addColorStop(1, `rgba(14,74,116,${0.13 * dayK})`);
      ctx.fillStyle = sg2; ctx.fillRect(0, 0, W, H);
      // 镜头正中的柔和天光（轻微提亮中间、压暗四周，像正午的明亮空气）
      const hg = ctx.createRadialGradient(W * 0.5, H * 0.46, 10, W * 0.5, H * 0.5, Math.max(W, H) * 0.62);
      hg.addColorStop(0, `rgba(255,252,232,${0.07 * dayK})`); hg.addColorStop(1, 'rgba(255,252,232,0)');
      ctx.fillStyle = hg; ctx.fillRect(0, 0, W, H);
    }
  }
  if (night > 0.02) {
    const lx = lightCtx;
    lx.setTransform(DPR, 0, 0, DPR, 0, 0);
    lx.globalCompositeOperation = 'source-over';
    lx.clearRect(0, 0, W, H);
    lx.fillStyle = `rgba(7,11,30,${night})`;
    lx.fillRect(0, 0, W, H);
    lx.globalCompositeOperation = 'destination-out';
    const hole = (hx, hy, r, a) => {
      const g = lx.createRadialGradient(hx, hy, 0, hx, hy, r);
      g.addColorStop(0, `rgba(0,0,0,${a})`);
      g.addColorStop(0.5, `rgba(0,0,0,${a * 0.72})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      lx.fillStyle = g; lx.fillRect(hx - r, hy - r, r * 2, r * 2);
    };
    for (const e of ents) {
      if (e.k === 1 && (e.o.t === 'campfire' || e.o.t === 'stove') && e.o.lit) {
        hole(e.sx, e.sy - 12, (e.o.t === 'stove' ? 160 : 185) + Math.sin(time * 11 + e.o.x) * 9, 1);
      }
            if (e.k === 1 && e.o.t === 'bamhouse') hole(e.sx, e.sy - 16, 112, 0.82);
      if (e.k === 1 && e.o.t === 'stonehouse') hole(e.sx, e.sy - 20, 118, 0.8);
      if (e.k === 3 && !e.r.dead) hole(e.sx, e.sy - 22, e.r.elite ? 104 : 82, 0.78);
    }
    if (p.hasTorch) hole(pSx, pSy - 26, 120 + Math.sin(time * 10) * 4, 0.85);
    else hole(pSx, pSy - 14, 74, 0.72);
    lx.globalCompositeOperation = 'source-over';
    ctx.drawImage(lightCv, 0, 0, W, H);
  }

  // 5a) 世界坐标浮动文字（v0.29：伤害数字 / 效果拔群 / 闪避 / 回复）——画在夜色层之后，夜里也亮
  if (G.floats && G.floats.length) {
    ctx.save();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    for (const f of G.floats) {
      const u = clamp(f.t / f.dur, 0, 1);
      const pop = u < 0.14 ? 1.55 - (u / 0.14) * 0.55 : 1;
      const alpha = u > 0.68 ? Math.max(0, 1 - (u - 0.68) / 0.32) : 1;
      const fx2 = (f.x - f.y) * hw + camX + f.dx * u;
      const fy2 = (f.x + f.y) * hh + camY + hh - f.h - 14 - u * 38;
      ctx.globalAlpha = alpha;
      ctx.font = `900 ${Math.round(f.size * pop)}px "Noto Sans SC","Microsoft YaHei",sans-serif`;
      ctx.shadowColor = f.crit ? f.color : 'rgba(0,0,0,.45)';
      ctx.shadowBlur = f.crit ? 14 : 4;
      ctx.lineWidth = Math.max(4, f.size * 0.24); ctx.strokeStyle = 'rgba(16,12,8,.9)';
      ctx.strokeText(f.text, fx2, fy2);
      ctx.shadowBlur = 0;
      ctx.fillStyle = f.color; ctx.fillText(f.text, fx2, fy2);
      if (f.sub) {
        const sy2 = fy2 + f.size * 0.62 + 4;
        ctx.font = `800 ${Math.round(13 * pop)}px "Noto Sans SC","Microsoft YaHei",sans-serif`;
        ctx.lineWidth = 3.4; ctx.strokeStyle = 'rgba(16,12,8,.9)';
        ctx.strokeText(f.sub, fx2, sy2);
        ctx.fillStyle = f.crit ? '#ffd98a' : f.color;
        ctx.fillText(f.sub, fx2, sy2);
      }
    }
    ctx.restore();
  }

  // 5b) 鼠标悬停的物件：脚下一圈柔和的暖光呼吸圈（放在夜色层之后，夜里也看得清指的是哪一个）
  if (typeof HOVER !== 'undefined' && HOVER.obj && HOVER.on) {
    const ho = HOVER.obj;
    if (G.seen[ho.y * N + ho.x]) {
      const hsx = (ho.x - ho.y) * hw + camX, hsy = (ho.x + ho.y) * hh + camY + hh - ELEV[G.map[ho.y * N + ho.x]];
      const hh2 = OBJ_HOFF[ho.t] || 40;
      const rw = Math.max(24, Math.min(96, hh2 * 0.46)), rh = rw * 0.44;
      const pul = 0.5 + 0.5 * Math.sin(time * 4.4);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const hg = ctx.createRadialGradient(hsx, hsy - 2, 2, hsx, hsy - 2, rw);
      hg.addColorStop(0, `rgba(255,236,168,${0.26 + 0.12 * pul})`); hg.addColorStop(0.62, `rgba(255,214,120,${0.1 + 0.06 * pul})`); hg.addColorStop(1, 'rgba(255,200,90,0)');
      ctx.fillStyle = hg;
      ctx.beginPath(); ctx.ellipse(hsx, hsy - 2, rw, rh, 0, 0, 6.2832); ctx.fill();
      ctx.strokeStyle = `rgba(255,240,186,${0.34 + 0.3 * pul})`; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.ellipse(hsx, hsy - 2, rw * 0.84, rh * 0.84, 0, 0, 6.2832); ctx.stroke();
      ctx.restore();
    }
  }

  // 6) 天气
  const windNow = clamp(G.wind || 0, 0, 3);
  if (wx === 'rain' || wx === 'storm') {
    const cnt = wx === 'storm' ? 260 : 150;
    ctx.strokeStyle = wx === 'storm' ? 'rgba(190,215,255,.42)' : 'rgba(190,215,255,.3)';
    ctx.lineWidth = 1.3; ctx.beginPath();
    const seedt = time * 1300;
    const lean = 0.28 + windNow * 0.13;
    for (let i = 0; i < cnt; i++) {
      const rx = ((hash2(i, 7, 3) * (W + 200) + seedt * (0.22 + windNow * 0.16) * (0.6 + hash2(i, 3, 9))) % (W + 200)) - 100;
      const ry = (hash2(i, 11, 5) * H + seedt * (0.8 + hash2(i, 5, 2) * 0.5)) % H;
      const len = wx === 'storm' ? 20 : 13;
      ctx.moveTo(rx, ry); ctx.lineTo(rx - len * lean, ry + len * Math.max(0.55, 1 - windNow * 0.12));
    }
    ctx.stroke();
  }
  if (G.lightning > 0) {
    ctx.fillStyle = `rgba(235,240,255,${clamp(G.lightning, 0, 1) * 0.55})`; ctx.fillRect(0, 0, W, H);
  }
  if (wx === 'rain') { ctx.fillStyle = 'rgba(40,60,90,.14)'; ctx.fillRect(0, 0, W, H); }
  if (wx === 'storm') { ctx.fillStyle = 'rgba(30,45,75,.24)'; ctx.fillRect(0, 0, W, H); }

  // 6a) 风的可视化：风线 + 被吹跑的叶片（无风时完全没有）
  if (windNow > 0) {
    const fcnt = WIND_PARTICLE_CNT[windNow] || 0;
    ctx.save(); ctx.lineCap = 'round';
    ctx.strokeStyle = `rgba(240,248,235,${0.10 + windNow * 0.045})`; ctx.lineWidth = 1.2; ctx.beginPath();
    for (let i = 0; i < fcnt; i++) {
      const spd = 80 + windNow * 75 + hash2(i, 3, 7) * 80;
      let fx = (hash2(i, 17, 5) * (W + 240) - time * spd * (0.7 + hash2(i, 2, 3) * 0.6)) % (W + 240); if (fx < 0) fx += W + 240; fx -= 120;
      const fy = 24 + hash2(i, 23, 9) * H * 0.82 + Math.sin(time * 1.6 + i * 1.3) * 10;
      const ll = (16 + hash2(i, 5, 11) * 34) * (0.7 + windNow * 0.25);
      ctx.moveTo(fx, fy); ctx.quadraticCurveTo(fx + ll * 0.5, fy - 3, fx + ll, fy + 2);
    }
    ctx.stroke();
    const leafCnt = Math.ceil(fcnt * 0.55);
    for (let i = 0; i < leafCnt; i++) {
      const spd = 115 + windNow * 85 + hash2(i, 31, 5) * 95;
      let lx = (hash2(i, 41, 3) * (W + 160) - time * spd) % (W + 160); if (lx < 0) lx += W + 160; lx -= 80;
      const ly = 46 + hash2(i, 43, 7) * H * 0.76 + Math.sin(time * (2 + windNow * 0.7) + i * 1.7) * 24;
      ctx.save(); ctx.translate(lx, ly); ctx.rotate(time * (2.6 + windNow * 2) + i * 1.1);
      ctx.fillStyle = i % 3 === 0 ? 'rgba(196,166,82,.6)' : 'rgba(150,178,92,.62)';
      ctx.beginPath(); ctx.ellipse(0, 0, 3.4 + windNow * 0.5, 1.4 + windNow * 0.2, 0, 0, 6.2832); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  // 6b) 火光泛光 + 镜头暗角
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const e of ents) {
    if (e.k !== 1) continue;
    const fire = (e.o.t === 'campfire' || e.o.t === 'stove') && e.o.lit, cave = e.o.t === 'bamhouse' || e.o.t === 'stonehouse';
    if (fire || cave) {
      const rr = fire ? (e.o.t === 'stove' ? 105 : 125) : 84;
      const g2 = ctx.createRadialGradient(e.sx, e.sy - 14, 0, e.sx, e.sy - 14, rr);
      g2.addColorStop(0, fire ? 'rgba(255,152,62,.22)' : 'rgba(255,150,70,.14)');
      g2.addColorStop(0.5, 'rgba(255,120,50,.07)'); g2.addColorStop(1, 'rgba(255,100,40,0)');
      ctx.fillStyle = g2; ctx.fillRect(e.sx - rr, e.sy - 14 - rr, rr * 2, rr * 2);
    }
  }
  if (p.hasTorch) {
    const g2 = ctx.createRadialGradient(pSx, pSy - 34, 0, pSx, pSy - 34, 92);
    g2.addColorStop(0, 'rgba(255,160,70,.16)'); g2.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = g2; ctx.fillRect(pSx - 92, pSy - 126, 184, 184);
  }
  ctx.restore();
  // 6c) 野兽袭击的瞬间反馈：血色暗角 + 三道爪痕 + 野兽名（由 G.beastFx.t 计时淡出）
  if (G.beastFx && G.beastFx.t > 0) {
    const fx = G.beastFx, k = clamp(fx.t / 1.25, 0, 1), beast = (typeof BEASTS !== 'undefined') ? BEASTS[fx.key] : null;
    ctx.save();
    const rg = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.24, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
    rg.addColorStop(0, 'rgba(140,0,0,0)'); rg.addColorStop(1, `rgba(150,8,8,${0.48 * k})`);
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
    ctx.lineCap = 'round'; ctx.lineWidth = 4;
    for (let i = 0; i < 3; i++) {
      const ox = W * 0.66 + i * 24, oy = H * 0.16;
      ctx.strokeStyle = `rgba(255,232,214,${0.6 * k})`;
      ctx.beginPath(); ctx.moveTo(ox, oy); ctx.quadraticCurveTo(ox - 32, oy + 78, ox - 58, oy + 168); ctx.stroke();
      ctx.strokeStyle = `rgba(120,10,10,${0.45 * k})`; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(ox + 4, oy + 4); ctx.quadraticCurveTo(ox - 26, oy + 80, ox - 50, oy + 166); ctx.stroke();
    }
    if (beast) {
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '700 30px "Noto Serif SC","Songti SC",serif';
      const t = `${beast.emoji} ${beast.n} 袭击！`;
      ctx.fillStyle = `rgba(40,6,6,${0.8 * k})`; ctx.fillText(t, W / 2 + 2, 112 + 2);
      ctx.fillStyle = `rgba(255,224,204,${0.95 * k})`; ctx.fillText(t, W / 2, 112);
      ctx.font = '600 14px sans-serif'; ctx.fillStyle = `rgba(255,210,190,${0.85 * k})`;
      ctx.fillText(beast.verb + '——没有火，它们就敢靠过来', W / 2, 140);
    }
    ctx.restore();
  }
  /* v0.35：陨石预警（天降火流星 + 落点红圈；落点在屏幕外时在屏幕边缘画指向箭头）与落地冲击波 */
  if (G.meteors && G.meteors.length) {
    for (const m of G.meteors) {
      const tx = clamp(m.tx | 0, 0, N - 1), ty = clamp(m.ty | 0, 0, N - 1);
      const sx0 = (m.x - m.y) * hw + camX, sy0 = (m.x + m.y) * hh + camY + hh - ELEV[G.map[ty * N + tx]];
      const on = sx0 > -30 && sx0 < W + 30 && sy0 > -20 && sy0 < H + 60;
      const prog = 1 - clamp(m.t / Math.max(0.01, m.dur), 0, 1);
      ctx.save();
      if (on) {
        // v0.38：真实危险圈——外圈=植被/岩石冲击波范围，内圈=玩家受伤范围，随坠落越来越急
        const pulse = 0.72 + 0.28 * Math.sin(time * 18);
        const rrBlast = ((typeof METEOR_BLAST_R !== 'undefined' ? METEOR_BLAST_R : 4.6)) * TW * 0.68;
        const rrHurt = ((typeof METEOR_HURT_R !== 'undefined' ? METEOR_HURT_R : 3.2)) * TW * 0.68;
        ctx.fillStyle = `rgba(255,92,42,${0.07 + 0.08 * prog})`;
        ctx.beginPath(); ctx.ellipse(sx0, sy0, rrBlast, rrBlast * 0.5, 0, 0, 6.2832); ctx.fill();
        ctx.strokeStyle = `rgba(255,110,56,${0.55 + 0.35 * pulse})`; ctx.lineWidth = 2.6;
        ctx.setLineDash([10, 7]);
        ctx.beginPath(); ctx.ellipse(sx0, sy0, rrBlast, rrBlast * 0.5, 0, 0, 6.2832); ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = `rgba(255,214,130,${0.65 + 0.3 * pulse})`; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(sx0, sy0, rrHurt, rrHurt * 0.5, 0, 0, 6.2832); ctx.stroke();
        // 中心十字准星
        ctx.strokeStyle = 'rgba(255,240,200,.85)'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(sx0 - 8, sy0); ctx.lineTo(sx0 + 8, sy0); ctx.moveTo(sx0, sy0 - 4); ctx.lineTo(sx0, sy0 + 4); ctx.stroke();
        // 火流星：从右上方斜坠向落点，越接近越大越亮
        const px = sx0 + (1 - prog) * 300, py = sy0 - 22 - (1 - prog) * 430;
        ctx.translate(px, py);
        ctx.rotate(Math.atan2(430, -300));
        const tail = 70 + 110 * prog;
        const grd = ctx.createLinearGradient(-tail, 0, 8, 0);
        grd.addColorStop(0, 'rgba(255,110,36,0)');
        grd.addColorStop(0.55, 'rgba(255,156,62,.68)');
        grd.addColorStop(1, 'rgba(255,248,214,1)');
        ctx.fillStyle = grd;
        ctx.beginPath(); ctx.moveTo(-tail, 0); ctx.quadraticCurveTo(-tail * 0.35, -9 - 4 * prog, 8, 0); ctx.quadraticCurveTo(-tail * 0.35, 9 + 4 * prog, -tail, 0); ctx.fill();
        ctx.fillStyle = '#fff3c8';
        ctx.beginPath(); ctx.arc(5, 0, 6 + 4 * prog, 0, 6.2832); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.9)';
        ctx.beginPath(); ctx.arc(4, -1, 2.6 + 1.6 * prog, 0, 6.2832); ctx.fill();
      } else {
        // 屏幕外落点：边缘警示箭头
        const dx = sx0 - W * 0.5, dy = sy0 - H * 0.5;
        const sc = Math.min((W * 0.5 - 42) / Math.max(1, Math.abs(dx)), (H * 0.5 - 42) / Math.max(1, Math.abs(dy)));
        const ex = W * 0.5 + dx * sc, ey = H * 0.5 + dy * sc;
        const ang = Math.atan2(dy, dx);
        ctx.translate(ex, ey); ctx.rotate(ang);
        const pulse = 0.65 + 0.35 * Math.sin(time * 16);
        ctx.fillStyle = `rgba(255,116,54,${pulse})`;
        ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(-8, -10); ctx.lineTo(-3, 0); ctx.lineTo(-8, 10); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(255,236,190,.95)'; ctx.lineWidth = 2; ctx.stroke();
      }
      ctx.restore();
    }
  }
  if (G.meteorFx && G.meteorFx.length) {
    for (const fx of G.meteorFx) {
      const N2 = G.size, fxi = clamp(Math.floor(fx.x), 0, N2 - 1), fyi = clamp(Math.floor(fx.y), 0, N2 - 1);
      const sx0 = (fx.x - fx.y) * hw + camX, sy0 = (fx.x + fx.y) * hh + camY + hh - ELEV[G.map[fyi * N2 + fxi]];
      const k = clamp(fx.t / fx.dur, 0, 1), inv = 1 - k;
      const rr = 26 + Math.min(1, k * 1.4) * (fx.r || 4.6) * TW * 0.72;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const gg = ctx.createRadialGradient(sx0, sy0 - 14, 0, sx0, sy0 - 14, rr * 1.05);
      gg.addColorStop(0, `rgba(255,240,190,${0.75 * inv * inv})`);
      gg.addColorStop(0.32, `rgba(255,146,58,${0.55 * inv * inv})`);
      gg.addColorStop(1, 'rgba(255,90,30,0)');
      ctx.fillStyle = gg; ctx.fillRect(sx0 - rr * 1.1, sy0 - 14 - rr * 1.1, rr * 2.2, rr * 2.2);
      ctx.strokeStyle = `rgba(255,206,128,${0.85 * inv})`; ctx.lineWidth = 2 + 5 * inv;
      ctx.beginPath(); ctx.ellipse(sx0, sy0, rr, rr * 0.5, 0, 0, 6.2832); ctx.stroke();
      ctx.strokeStyle = `rgba(255,245,220,${0.5 * inv})`; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.ellipse(sx0, sy0, rr * 0.6, rr * 0.3, 0, 0, 6.2832); ctx.stroke();
      // 飞溅火星：从中心向外抛物散开的短线
      ctx.strokeStyle = `rgba(255,188,96,${0.8 * inv})`; ctx.lineWidth = 2;
      for (let i = 0; i < 16; i++) {
        const a = i / 16 * 6.2832 + hash2(fxi, i, 31) * 0.5;
        const r0 = rr * (0.35 + k * 0.55), r1 = r0 + 8 + hash2(fxi, i, 37) * 16 * inv;
        const c0 = Math.cos(a), s0 = Math.sin(a) * 0.52;
        ctx.beginPath(); ctx.moveTo(sx0 + c0 * r0, sy0 - 8 + s0 * r0); ctx.lineTo(sx0 + c0 * r1, sy0 - 8 + s0 * r1 - 14 * inv); ctx.stroke();
      }
      ctx.restore();
    }
  }
  // 细颗粒：整幅画面覆一层极淡的纸面颗粒，地表 / 物件 / 角色被同一层“画质”统一，不再是各自为政的贴图
  if (grainCv) {
    if (!grainPat) grainPat = ctx.createPattern(grainCv, 'repeat');
    const ox = -((camX * 0.5) % 192), oy = -((camY * 0.5) % 192);
    ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = 0.05;
    ctx.translate(ox, oy); ctx.fillStyle = grainPat; ctx.fillRect(-ox, -oy, W, H);
    ctx.restore();
  }
  const vg = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.46, W * 0.5, H * 0.5, Math.max(W, H) * 0.8);
  vg.addColorStop(0, 'rgba(6,28,44,0)'); vg.addColorStop(1, 'rgba(6,28,44,.32)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);

  // v0.43 野性视听化：野性 ≥50 边缘暗角随心跳轻搏，画面下方浮出低语字幕
  if (G.wild >= 50) {
    const k = clamp((G.wild - 50) / 50, 0, 1);
    const pulse = 0.5 + 0.5 * Math.sin(time * (G.wild >= 75 ? 4.2 : 2.6));
    const wg = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * (0.42 - k * 0.10), W * 0.5, H * 0.5, Math.max(W, H) * 0.78);
    wg.addColorStop(0, 'rgba(40,6,14,0)');
    wg.addColorStop(1, `rgba(${Math.round(60 + k * 40)},${Math.round(8 + pulse * 10)},18,${(0.18 + k * 0.26 + pulse * 0.06).toFixed(3)})`);
    ctx.fillStyle = wg; ctx.fillRect(0, 0, W, H);
    if (G._whisper) {
      ctx.save();
      ctx.font = 'italic 15px "Noto Serif SC", serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = `rgba(255,220,205,${(0.55 + k * 0.35).toFixed(2)})`;
      ctx.shadowColor = 'rgba(0,0,0,.85)'; ctx.shadowBlur = 8;
      ctx.fillText(G._whisper, W * 0.5, H - 74);
      ctx.restore();
    }
  }
  // v0.43 完美招架：一瞬的暖白慢闪反馈
  if (G._parryFlash > 0) {
    ctx.save();
    const a = clamp(G._parryFlash / 0.42, 0, 1);
    ctx.fillStyle = `rgba(255,238,190,${(a * 0.34).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = `rgba(255,244,210,${(a * 0.85).toFixed(3)})`;
    ctx.lineWidth = 3 + a * 5;
    ctx.strokeRect(3, 3, W - 6, H - 6);
    ctx.restore();
  }

  // 7) 小地图
  if (G.showMap) {
    const ms = Math.min(190, Math.max(140, Math.floor(Math.min(W, H) * 0.26)));
    const mx = W - ms - 20;
    // 时钟随窗口缩放后高度会变，小地图跟着让开，避免叠在状态栏下面
    let my = Math.max(108, Math.round(14 + 136 * (typeof HUD_SCALE === 'number' ? HUD_SCALE : 1)));
    if (W < 640) my = Math.max(my, 150); // v0.39/v0.40：≤620px 时钟换行变高，小地图让开；621~639 也给足余量
    ctx.fillStyle = 'rgba(10,16,28,.86)'; ctx.fillRect(mx - 8, my - 8, ms + 16, ms + 16);
    ctx.strokeStyle = 'rgba(233,196,106,.5)'; ctx.lineWidth = 1; ctx.strokeRect(mx - 8, my - 8, ms + 16, ms + 16);
    if (terrainChunkState && terrainChunkState.G === G) {
      // 大岛：预缩放底图 + 已探索点亮 + 缓存标记，不再每帧遍历 880×880 全图
      drawBigMinimap(G, ctx, mx, my, ms, p);
    } else {
      const cell = ms / N;
      const mini = ['#0f5f96', '#2fb4c4', '#f7e6bb', '#96cf63', '#3c8848', '#a8c170', '#cabf9d', '#b2aa98'];
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        if (!G.seen[y * N + x]) continue;
        ctx.fillStyle = mini[G.map[y * N + x]];
        ctx.fillRect(mx + x * cell, my + y * cell, Math.ceil(cell), Math.ceil(cell));
      }
      for (const o of G.objs) {
        if (!G.seen[o.y * N + o.x]) continue;
        if (((o.t === 'campfire' || o.t === 'stove') && o.lit) || o.t === 'greatbanyan' || o.t === 'cave') { ctx.fillStyle = o.t === 'greatbanyan' ? '#7fe08a' : o.t === 'cave' ? '#d8c7a0' : '#ff9d2e'; ctx.fillRect(mx + o.x * cell - 1, my + o.y * cell - 1, Math.max(3, cell), Math.max(3, cell)); }
        if (o.t === 'wreck') { ctx.fillStyle = '#e9c46a'; ctx.fillRect(mx + o.x * cell - 1, my + o.y * cell - 1, Math.max(3, cell), Math.max(3, cell)); }
        if (o.t === 'cache') { ctx.fillStyle = o.looted ? 'rgba(150,135,112,.75)' : '#f4b942'; ctx.fillRect(mx + o.x * cell - 1, my + o.y * cell - 1, Math.max(3.4, cell * 1.2), Math.max(3.4, cell * 1.2)); }
      }
      ctx.fillStyle = '#fff'; ctx.fillRect(mx + p.x * cell - 2, my + p.y * cell - 2, 4, 4);
    }
    ctx.fillStyle = '#c9d4e4'; ctx.font = '11px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('已探索 ' + Math.round(G.seenCount / (N * N) * 100) + '%', mx + ms / 2, my + ms + 2);
  }
}
