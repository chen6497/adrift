/* 世界生成：长条形岛屿 / 中央岩山 / 潮间带 / 物件密度 */
/* ---------- 世界生成 ----------
 * v0.30：岛屿不再是圆形/正方形，而是类似台湾 / 日本本岛那样西南—东北走向的狭长弧形大岛；
 *        中央保留一棵千年巨榕的栖地，一侧隆起一块与陆地山根相连的连续岩山（外围高地 / 岩石、主峰岩山），
 *        山体在构造时一次成形，没有漂浮孤石。WORLD_SHAPE 把山体与巨榕的坐标交给 newGame 布置洞穴 / 矿脉。 */
let WORLD_SHAPE = null;
function genWorld(seedInt, N) {
  const map = new Uint8Array(N * N);
  const c = (N - 1) / 2;
  const theta = -0.62;                         // 长轴方向：右上方—左下方（西南 → 东北）
  const ct = Math.cos(theta), st = Math.sin(theta);
  const L = N * 0.43;                          // 长轴半长
  const W = N * 0.15;                          // 短轴半宽
  const curveAmp = N * 0.055;                  // 中段弯曲，像岛弧一样微微弓起
  const freqK = 88 / N;                        // 噪声尺度跟着地图大小缩放，880 上仍保持完整的大陆块面
  const offN = (seedInt % 97) * 0.013;
  const spine = t => {
    const u = t * L;
    const vc = curveAmp * Math.sin(t * 1.35 + 0.25) + N * 0.015 * t;
    return [c + u * ct - vc * st, c + u * st + vc * ct];
  };
  const bx = Math.round(c), by = Math.round(c);
  const [mx, my] = spine(-0.34);
  const mR = N * 0.095;
  const mc = Math.cos(0.42), ms = Math.sin(0.42);
  let mountainN = 0;

  /* v0.30 性能：大岛（600~1400）逐格算 4 层 fbm 需要 2000 万次哈希，开一局会卡十几秒。
   * 噪声本身都是低频连续场（最短波长也有几十格），先按 step 间隔算粗网格再双线性插值，
   * 880 上噪声采样量降到 1/9，地形外形与细节波段保持一致。 */
  const step = N <= 220 ? 1 : (N <= 480 ? 2 : 3);
  const gw = Math.ceil(N / step) + 2, gh = gw;
  const cf1 = new Float32Array(gw * gh), cf2 = new Float32Array(gw * gh), cf3 = new Float32Array(gw * gh);
  const cfj = new Float32Array(gw * gh), cfm = new Float32Array(gw * gh);
  const ci = (gx, gy) => gy * gw + gx;
  for (let gy = 0; gy < gh; gy++) {
    const y = Math.min(N - 1, gy * step);
    for (let gx = 0; gx < gh; gx++) {
      const x = Math.min(N - 1, gx * step);
      const k = ci(gx, gy);
      cf1[k] = fbm(x * 0.055 * freqK + offN, y * 0.055 * freqK + offN, seedInt);
      cf2[k] = fbm(x * 0.16 * freqK + 19, y * 0.16 * freqK + 7, seedInt + 3);
      cf3[k] = fbm(x * 0.032 * freqK + 41, y * 0.032 * freqK + 23, seedInt + 9);
      cfj[k] = fbm(x * 0.09 * freqK + 31, y * 0.09 * freqK + 17, seedInt + 5);
      cfm[k] = fbm(x * 0.24 * freqK + 77, y * 0.24 * freqK + 33, seedInt + 17);
    }
  }
  const sampleC = (arr, x, y) => {
    const fx = x / step, fy = y / step;
    const ix = fx | 0, iy = fy | 0, tx = fx - ix, ty = fy - iy;
    const a = arr[ci(ix, iy)], b = arr[ci(ix + 1, iy)], cc = arr[ci(ix, iy + 1)], d = arr[ci(ix + 1, iy + 1)];
    return (a + (b - a) * tx) * (1 - ty) + (cc + (d - cc) * tx) * ty;
  };

  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = x - c, dy = y - c;
    const u = dx * ct + dy * st;
    const v = -dx * st + dy * ct;
    const tt = u / L;
    const vc = curveAmp * Math.sin(tt * 1.35 + 0.25) + N * 0.015 * tt;
    const env = Math.sqrt(Math.max(0, 1 - Math.min(1, Math.abs(tt)) * 0.90));
    const Wt = W * (0.74 + 0.26 * env) * (1 - 0.16 * Math.pow(Math.abs(tt), 3));
    const q = Math.hypot(tt, (v - vc) / (Wt || 1));
    const n1 = sampleC(cf1, x, y);
    const n2 = sampleC(cf2, x, y);
    const n3 = sampleC(cf3, x, y);
    let e = 1 - q * 1.06 + (n1 - 0.5) * 0.62 + (n2 - 0.5) * 0.22 + (n3 - 0.5) * 0.18;
    let t;
    if (e < 0.07) t = T.DEEP;
    else if (e < 0.16) t = T.SHALLOW;
    else if (e < 0.32) t = T.SAND;
    else if (e < 0.54) t = T.GRASS;
    else if (e < 0.66) t = T.JUNGLE;
    else if (e < 0.80) t = T.HIGHLAND;
    else t = T.ROCK;
    if (t === T.GRASS) {
      if (sampleC(cfj, x, y) > 0.55) t = T.JUNGLE;
    }

    /* 中央岩山：一个连续的隆起山体，外圈高地→岩石→主峰岩山，山根紧接地面 */
    const mdx = x - mx, mdy = y - my;
    const mu = (mdx * mc + mdy * ms) / (mR * 1.16);
    const mv = (-mdx * ms + mdy * mc) / (mR * 0.86);
    const mq = Math.hypot(mu, mv) + (sampleC(cfm, x, y) - 0.5) * 0.26;
    if (t >= T.GRASS && mq < 1.30) {
      if (mq < 0.60) { t = T.MOUNTAIN; mountainN++; }
      else if (mq < 1.0) { t = T.ROCK; mountainN++; }
      else if (t === T.GRASS || t === T.JUNGLE) t = T.HIGHLAND;
    }

    /* 千年巨榕的栖地：岛中央留一小片平整的草地，避免中心被山体 / 海岸吞掉 */
    const bd = Math.hypot(x - bx, y - by);
    if (bd < 6.5) {
      if (t < T.GRASS) t = T.GRASS;
      else if (t === T.HIGHLAND || t === T.ROCK || t === T.MOUNTAIN) t = T.GRASS;
    }

    map[y * N + x] = t;
  }

  WORLD_SHAPE = { bx, by, mx, my, mR, L, W, theta, mountainN };
  return map;
}

/* 潮间带：紧贴陆地的浅滩格，退潮时露出成为可走的滩涂 */
function computeTidal(map, N) {
  const tidal = new Uint8Array(N * N);
  for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
    if (map[y * N + x] !== T.SHALLOW) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (map[(y + dy) * N + x + dx] >= T.SAND) { tidal[y * N + x] = 1; break; }
    }
  }
  return tidal;
}

/* 物件密度：每格概率（会再乘以资源丰富度）
 * 生态分区：沙滩=海岸带植物/海龟；草地=热带果蔬+矮柳/越橘；丛林=热带硬木+蛇/野猪；
 *           高地=冷杉/栎树/桦树+苔藓地衣；岩石=地衣/苔藓/壁虎；岩山主峰=稀疏耐寒石生植物。
 * v0.30：普通榕树从丛林散生与种群中全部移除，全岛只在中央保留一棵「千年巨榕」。
 * v0.22：竹林与大型树种不再靠独立随机点撒满全岛，而是由下方 plantPopulations() 成片种植；
 *        这里只保留少量散生个体作为林缘过渡（密度明显调低，竹林完全由种群生成）。 */
const DENSITY = {};
DENSITY[T.SAND] = { pandanus: 0.0045, seagrape: 0.004, saltgrass: 0.004, glasswort: 0.003, drift: 0.007, shell: 0.005, flower: 0.0015, barnacle: 0.004, turtlenest: 0.002, turtle: 0.001 };
DENSITY[T.GRASS] = { grass: 0.050, flower: 0.014, bush: 0.010, fern: 0.010, flint: 0.010, tree: 0.0025, vine: 0.005, mush: 0.004, potato: 0.010, chili: 0.008, garlic: 0.008, banana: 0.010, papaya: 0.006, herb: 0.010, fanpalm: 0.009, betel: 0.008, willow: 0.010, bilberry: 0.010, butterfly: 0.008, ant: 0.004, beetle: 0.004, lizard: 0.005, snake: 0.003 };
DENSITY[T.JUNGLE] = { tree: 0.012, ironwood: 0.0014, teak: 0.0014, fern: 0.032, vine: 0.020, bush: 0.009, mush: 0.005, flower: 0.006, chili: 0.004, garlic: 0.004, potato: 0.004, banana: 0.022, papaya: 0.012, herb: 0.007, hive: 0.004, butterfly: 0.008, ant: 0.006, beetle: 0.008, lizard: 0.006, snake: 0.008, boar: 0.004, gecko: 0.005 };
DENSITY[T.HIGHLAND] = { rock: 0.022, flint: 0.010, grass: 0.012, fern: 0.008, fir: 0.0025, oak: 0.0015, birch: 0.0015, bilberry: 0.014, willow: 0.006, moss: 0.020, lichen: 0.016, flower: 0.004, potato: 0.008, garlic: 0.006, herb: 0.006, lizard: 0.005 };
DENSITY[T.ROCK] = { rock: 0.050, flint: 0.012, lichen: 0.028, moss: 0.024, gecko: 0.010 };
DENSITY[T.MOUNTAIN] = { rock: 0.014, flint: 0.006, lichen: 0.014, moss: 0.010, gecko: 0.004 };

/* ---------- v0.22 种群分布：竹林成片 / 大型树木群落 ----------
 * 每个物种按配置在合适生境里找若干中心，再用带噪声扰动的不规则椭圆种成一片；
 * 竹林全岛固定 2~3 片「大型竹林」（含 1 片靠近出生地），但随地图尺寸线性放大每片竹林的面积；
 * 其他大型树种按地图边长开方增加群落数量，避免 10 倍大的岛上只有三两撮树。 */
const GROVE_SPECIES = [
  { t: 'bamboo',   biomes: [T.GRASS, T.JUNGLE],     n: 2, extraP: 0.5,  rx: [3.4, 4.8], ry: [2.4, 3.4], den: 0.92, sepSame: 12, need: 0.32, minCount: 8, nearSpawn: true, fixedGroves: true },
  { t: 'tree',     biomes: [T.GRASS, T.JUNGLE],     n: 2, extraP: 0.35, rx: [2.8, 4.0], ry: [2.0, 3.0], den: 0.40, sepSame: 9,  need: 0.28, minCount: 4 },
  { t: 'palm',     biomes: [T.SAND],                n: 1, extraP: 0.35, rx: [2.8, 3.8], ry: [1.6, 2.2], den: 0.27, sepSame: 10, need: 0.30, minCount: 5, avoidCenter: 8 },
  { t: 'ironwood', biomes: [T.JUNGLE],              n: 1, extraP: 0.5,  rx: [2.4, 3.6], ry: [1.9, 2.8], den: 0.34, sepSame: 9,  need: 0.26, minCount: 3 },
  { t: 'teak',     biomes: [T.JUNGLE, T.GRASS],     n: 1, extraP: 0.35, rx: [2.3, 3.4], ry: [1.8, 2.6], den: 0.32, sepSame: 9,  need: 0.24, minCount: 3 },
  { t: 'fir',      biomes: [T.HIGHLAND],            n: 1, extraP: 0.5,  rx: [2.8, 4.0], ry: [2.0, 2.8], den: 0.36, sepSame: 9,  need: 0.26, minCount: 4 },
  { t: 'oak',      biomes: [T.HIGHLAND],            n: 1, extraP: 0.2,  rx: [2.2, 3.2], ry: [1.8, 2.5], den: 0.30, sepSame: 9,  need: 0.24, minCount: 3 },
  { t: 'birch',    biomes: [T.HIGHLAND],            n: 1, extraP: 0.4,  rx: [2.2, 3.2], ry: [1.7, 2.4], den: 0.32, sepSame: 9,  need: 0.24, minCount: 3 },
];

function plantPopulations(map, N, S, rich, grid, addObj, groves, sx, sy) {
  const c = (N - 1) / 2;
  const sizeK = clamp(N / 88, 1, 2.4);            // 880 时一片竹林约为小岛的 2.4 倍线性尺度
  const groveMul = Math.max(1, Math.round(Math.sqrt(N / 88)));
  const richF = 0.72 + 0.28 * clamp(rich, 0.55, 2.2);
  const sepAny = (N >= 88 ? 4.4 : 3.4) * Math.max(1, sizeK * 0.62);
  const candCache = {};
  const candFor = (key, biomes) => {
    if (candCache[key]) return candCache[key];
    const arr = [];
    for (let i = 0; i < N * N; i++) if (biomes.includes(map[i])) arr.push(i);
    return (candCache[key] = arr);
  };
  const bioKey = biomes => biomes.join(',');
  const bs = WORLD_SHAPE || null;

  for (let si = 0; si < GROVE_SPECIES.length; si++) {
    const cfg = GROVE_SPECIES[si];
    // 竹林是整岛地标级别的「大型竹林」，随岛体线性尺度放大得更明显（880 上直径约 30~45 格）
    const scK = cfg.fixedGroves ? clamp(N / 88, 1, 5.2) : sizeK;
    const baseWant = cfg.n + (hash2(S, si * 7 + 1, 9301) < cfg.extraP ? 1 : 0);
    const want = cfg.fixedGroves ? baseWant : Math.max(1, Math.round(baseWant * groveMul));
    const candidates = candFor(bioKey(cfg.biomes), cfg.biomes);
    if (!candidates.length) continue;
    const mine = () => groves.filter(g => g.t === cfg.t);
    for (let gi = 0; gi < want; gi++) {
      let placed = null;
      // 第一片竹林优先放在出生地附近（保证前期能找到成片竹子）
      const nearNeed = cfg.nearSpawn && gi === 0 && !mine().some(g => Math.hypot(g.x - sx, g.y - sy) <= 18 * sizeK);
      let chosen = null;
      const nearMin = 5.5 + scK * 1.8, nearMax = 18 + scK * 5.5;
      for (let attempt = 0; attempt < 360 && !chosen; attempt++) {
        const relax = attempt >= 140; // 前 140 次严格挑生境，找不到再逐步放宽
        const r1 = hash2(S + si * 97 + gi * 31, attempt * 7 + 1, 9311);
        const r2 = hash2(S + si * 97 + gi * 31, attempt * 7 + 2, 9313);
        const idx = candidates[Math.floor(r1 * candidates.length) % candidates.length];
        const cx = idx % N, cy = (idx / N) | 0;
        if (grid[idx] >= 0) continue;
        if (Math.hypot(cx - sx, cy - sy) < 3.6) continue;
        if (cfg.avoidCenter && Math.hypot(cx - c, cy - c) < cfg.avoidCenter * sizeK) continue;
        // 巨榕周围留出空地，别让群落把岛中央的巨榕埋掉
        if (bs && Math.hypot(cx - bs.bx, cy - bs.by) < 8 + sizeK * 2) continue;
        const dSpawn = Math.hypot(cx - sx, cy - sy);
        if (nearNeed && !relax && (dSpawn < nearMin || dSpawn > nearMax)) continue;
        // 与已有群落拉开距离：同种更远，避免几片林子挤成一坨
        let ok = true;
        for (const g of groves) {
          const d = Math.hypot(cx - g.x, cy - g.y);
          const minD = (g.t === cfg.t ? cfg.sepSame * Math.max(1, sizeK * 0.82) : sepAny);
          if (d < minD) { ok = false; break; }
        }
        if (!ok) continue;
        // 生境适配度：中心 5×5 范围内合适地形占比
        if (!relax) {
          let good = 0, tot = 0;
          for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
            const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
            tot++; if (cfg.biomes.includes(map[ny * N + nx])) good++;
          }
          if (tot && good / tot < cfg.need) continue;
        }
        const rx = (cfg.rx[0] + (cfg.rx[1] - cfg.rx[0]) * r1) * scK;
        const ry = (cfg.ry[0] + (cfg.ry[1] - cfg.ry[0]) * r2) * scK;
        const rot = hash2(S, si * 53 + gi * 19 + attempt, 9337) * Math.PI;
        const salt = si * 23 + gi * 11 + 1;
        // 预先收集本片要长的格子：不足 minCount 就换一个中心，避免出现「半片小林子」
        const co = Math.cos(rot), sn = Math.sin(rot);
        const R = Math.ceil(Math.max(rx, ry) * 1.3);
        const spots = [];
        for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
          const x = Math.round(cx + dx), y = Math.round(cy + dy);
          if (x < 0 || y < 0 || x >= N || y >= N) continue;
          if (Math.hypot(x - sx, y - sy) < 3.2) continue;
          const ti = y * N + x;
          if (grid[ti] >= 0 || !cfg.biomes.includes(map[ti])) continue;
          const u = dx * co + dy * sn, v = -dx * sn + dy * co;
          const wob = 0.78 + 0.34 * fbm((x + 13.7) * 0.33 + salt, (y + 7.3) * 0.33 + salt, S + 911);
          const q = (u * u / (rx * rx) + v * v / (ry * ry)) / (wob * wob);
          if (q > 1.32) continue;
          const core = Math.max(0, 1 - q);
          const nz = hash2(x, y, S + 919 + salt);
          if (core < 0.08 && nz > 0.55) continue;             // 边缘参差
          if (core > 0.34 && nz < 0.05) continue;             // 林窗
          const p = cfg.den * richF * (0.25 + 0.95 * core);
          if (nz < p) spots.push([x, y]);
        }
        if (spots.length >= cfg.minCount) {
          chosen = { cx, cy, rx, ry, rot, spots };
        }
      }
      if (!chosen) continue;
      const pts = [];
      for (const [x, y] of chosen.spots) {
        if (grid[y * N + x] >= 0) continue;
        addObj(cfg.t, x, y); pts.push([x, y]);
      }
      if (pts.length >= cfg.minCount) {
        placed = { t: cfg.t, x: chosen.cx, y: chosen.cy, rx: +chosen.rx.toFixed(1), ry: +chosen.ry.toFixed(1), n: pts.length };
        groves.push(placed);
      }
    }
  }
}