/* 世界生成：岛屿地形 / 潮间带 / 物件密度 */
/* ---------- 世界生成 ---------- */
function genWorld(seedInt, N) {
  const map = new Uint8Array(N * N);
  const c = (N - 1) / 2;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const nx = (x - c) / (N * 0.40), ny = (y - c) / (N * 0.40);
    const d = Math.sqrt(nx * nx + ny * ny);
    const n = fbm(x * 0.055, y * 0.055, seedInt);
    let e = 1 - d + (n - 0.5) * 0.62;
    e += (fbm(x * 0.14, y * 0.14, seedInt + 3) - 0.5) * 0.16;
    let t;
    if (e < 0.07) t = T.DEEP;
    else if (e < 0.16) t = T.SHALLOW;
    else if (e < 0.32) t = T.SAND;
    else if (e < 0.54) t = T.GRASS;
    else if (e < 0.66) t = T.JUNGLE;
    else if (e < 0.80) t = T.HIGHLAND;
    else t = T.ROCK;
    if (t === T.GRASS) {
      const j = fbm(x * 0.09 + 31, y * 0.09 + 17, seedInt + 5);
      if (j > 0.56) t = T.JUNGLE;
    }
    map[y * N + x] = t;
  }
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
 * 生态分区：沙滩=海岸带植物/海龟；草地=热带果蔬+矮柳/越橘；丛林=热带硬木+榕树+蛇/野猪；
 *           高地=冷杉/栎树/桦树+苔藓地衣；岩石=地衣/苔藓/壁虎/海鸟栖息地（另见 newGame）
 * v0.22：竹林与大型树种不再靠独立随机点撒满全岛，而是由下方 plantPopulations() 成片种植；
 *        这里只保留少量散生个体作为林缘过渡（密度明显调低，竹林完全由种群生成）。 */
const DENSITY = {};
// v0.23：沙滩整体稀疏化（原合计约 15% 沙地有物件 → 现约 5%），椰林压缩成 1~2 片小椰林，
// 不再在沙滩上随机撒椰子；露兜/马鞍藤/莎草/碱蓬/浮木/贝壳/藤壶/龟窝各自减量，沙滩保留开阔感。
DENSITY[T.SAND] = { pandanus: 0.0045, seagrape: 0.004, saltgrass: 0.004, glasswort: 0.003, drift: 0.007, shell: 0.005, flower: 0.0015, barnacle: 0.004, turtlenest: 0.002, turtle: 0.001 };
DENSITY[T.GRASS] = { grass: 0.050, flower: 0.014, bush: 0.010, fern: 0.010, flint: 0.010, tree: 0.0025, vine: 0.005, mush: 0.004, potato: 0.010, chili: 0.008, garlic: 0.008, banana: 0.010, papaya: 0.006, herb: 0.010, fanpalm: 0.009, betel: 0.008, willow: 0.010, bilberry: 0.010, butterfly: 0.008, ant: 0.004, beetle: 0.004, lizard: 0.005, snake: 0.003 };
DENSITY[T.JUNGLE] = { tree: 0.012, banyan: 0.0012, ironwood: 0.0014, teak: 0.0014, fern: 0.032, vine: 0.020, bush: 0.009, mush: 0.005, flower: 0.006, chili: 0.004, garlic: 0.004, potato: 0.004, banana: 0.022, papaya: 0.012, herb: 0.007, hive: 0.004, butterfly: 0.008, ant: 0.006, beetle: 0.008, lizard: 0.006, snake: 0.008, boar: 0.006, gecko: 0.005 };
DENSITY[T.HIGHLAND] = { rock: 0.022, flint: 0.010, grass: 0.012, fern: 0.008, fir: 0.0025, oak: 0.0015, birch: 0.0015, bilberry: 0.014, willow: 0.006, moss: 0.020, lichen: 0.016, flower: 0.004, potato: 0.008, garlic: 0.006, herb: 0.006, lizard: 0.005 };
DENSITY[T.ROCK] = { rock: 0.070, flint: 0.014, lichen: 0.030, moss: 0.026, gecko: 0.010 };

/* ---------- v0.22 种群分布：竹林成片 / 大型树木群落 ----------
 * 每个物种按配置在合适生境里找 1~N 个中心，再用带噪声扰动的不规则椭圆种成一片；
 * 中心密度高、边缘稀，林窗随机留空。全岛竹林固定 2~3 片大型竹林（含 1 片靠近出生地，方便前期取材）。 */
const GROVE_SPECIES = [
  { t: 'bamboo',   biomes: [T.GRASS, T.JUNGLE],     n: 2, extraP: 0.5,  rx: [3.4, 4.8], ry: [2.4, 3.4], den: 0.92, sepSame: 12, need: 0.32, minCount: 8, nearSpawn: true },
  { t: 'tree',     biomes: [T.GRASS, T.JUNGLE],     n: 2, extraP: 0.35, rx: [2.8, 4.0], ry: [2.0, 3.0], den: 0.40, sepSame: 9,  need: 0.28, minCount: 4 },
  { t: 'palm',     biomes: [T.SAND],                n: 1, extraP: 0.35, rx: [2.8, 3.8], ry: [1.6, 2.2], den: 0.27, sepSame: 10, need: 0.30, minCount: 5, avoidCenter: 8 },
  { t: 'banyan',   biomes: [T.JUNGLE],              n: 1, extraP: 0.45, rx: [2.4, 3.4], ry: [1.9, 2.7], den: 0.34, sepSame: 9,  need: 0.26, minCount: 3 },
  { t: 'ironwood', biomes: [T.JUNGLE],              n: 1, extraP: 0.5,  rx: [2.4, 3.6], ry: [1.9, 2.8], den: 0.34, sepSame: 9,  need: 0.26, minCount: 3 },
  { t: 'teak',     biomes: [T.JUNGLE, T.GRASS],     n: 1, extraP: 0.35, rx: [2.3, 3.4], ry: [1.8, 2.6], den: 0.32, sepSame: 9,  need: 0.24, minCount: 3 },
  { t: 'fir',      biomes: [T.HIGHLAND],            n: 1, extraP: 0.5,  rx: [2.8, 4.0], ry: [2.0, 2.8], den: 0.36, sepSame: 9,  need: 0.26, minCount: 4 },
  { t: 'oak',      biomes: [T.HIGHLAND],            n: 1, extraP: 0.2,  rx: [2.2, 3.2], ry: [1.8, 2.5], den: 0.30, sepSame: 9,  need: 0.24, minCount: 3 },
  { t: 'birch',    biomes: [T.HIGHLAND],            n: 1, extraP: 0.4,  rx: [2.2, 3.2], ry: [1.7, 2.4], den: 0.32, sepSame: 9,  need: 0.24, minCount: 3 },
];

function plantPopulations(map, N, S, rich, grid, addObj, groves, sx, sy) {
  const c = (N - 1) / 2;
  const sizeK = 0.84 + 0.16 * clamp(N / 88, 0.68, 1.45);
  const richF = 0.72 + 0.28 * clamp(rich, 0.55, 2.2);
  const sepAny = N >= 88 ? 4.4 : 3.4;
  const candCache = {};
  const candFor = (key, biomes) => {
    if (candCache[key]) return candCache[key];
    const arr = [];
    for (let i = 0; i < N * N; i++) if (biomes.includes(map[i])) arr.push(i);
    return (candCache[key] = arr);
  };
  const bioKey = biomes => biomes.join(',');
  const speciesIdx = {};
  GROVE_SPECIES.forEach((cfg, i) => { speciesIdx[cfg.t] = i; });

  for (let si = 0; si < GROVE_SPECIES.length; si++) {
    const cfg = GROVE_SPECIES[si];
    const want = cfg.n + (hash2(S, si * 7 + 1, 9301) < cfg.extraP || N >= 108 ? 1 : 0);
    const candidates = candFor(bioKey(cfg.biomes), cfg.biomes);
    if (!candidates.length) continue;
    const mine = () => groves.filter(g => g.t === cfg.t);
    for (let gi = 0; gi < want; gi++) {
      let placed = null;
      // 第一片竹林优先放在出生地附近 4~17 格（保证前期能找到成片竹子）
      const nearNeed = cfg.nearSpawn && gi === 0 && !mine().some(g => Math.hypot(g.x - sx, g.y - sy) <= 18);
      let chosen = null;
      for (let attempt = 0; attempt < 320 && !chosen; attempt++) {
        const relax = attempt >= 120; // 前 120 次严格挑生境，找不到再逐步放宽
        const r1 = hash2(S + si * 97 + gi * 31, attempt * 7 + 1, 9311);
        const r2 = hash2(S + si * 97 + gi * 31, attempt * 7 + 2, 9313);
        const idx = candidates[Math.floor(r1 * candidates.length) % candidates.length];
        const cx = idx % N, cy = (idx / N) | 0;
        if (grid[idx] >= 0) continue;
        // 出生点与沉船附近留出空地
        if (Math.hypot(cx - sx, cy - sy) < 3.6) continue;
        if (cfg.avoidCenter && Math.hypot(cx - c, cy - c) < cfg.avoidCenter) continue;
        const dSpawn = Math.hypot(cx - sx, cy - sy);
        if (nearNeed && !relax && (dSpawn < 4 || dSpawn > 17)) continue;
        // 与已有群落拉开距离：同种更远，避免几片竹林挤成一坨
        let ok = true;
        for (const g of groves) {
          const d = Math.hypot(cx - g.x, cy - g.y);
          const minD = (g.t === cfg.t ? cfg.sepSame : sepAny) * (g.t === cfg.t ? 0.9 + 0.1 * sizeK : 1);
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
        const rx = (cfg.rx[0] + (cfg.rx[1] - cfg.rx[0]) * r1) * sizeK;
        const ry = (cfg.ry[0] + (cfg.ry[1] - cfg.ry[0]) * r2) * sizeK;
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
