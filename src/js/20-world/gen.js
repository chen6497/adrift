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
 *           高地=冷杉/栎树/桦树+苔藓地衣；岩石=地衣/苔藓/壁虎/海鸟栖息地（另见 newGame） */
const DENSITY = {};
DENSITY[T.SAND] = { palm: 0.050, pandanus: 0.017, seagrape: 0.016, saltgrass: 0.014, glasswort: 0.012, drift: 0.022, shell: 0.018, flower: 0.004, banana: 0.006, barnacle: 0.013, turtlenest: 0.009, turtle: 0.003 };
DENSITY[T.GRASS] = { grass: 0.050, flower: 0.014, bush: 0.010, fern: 0.010, flint: 0.010, tree: 0.010, vine: 0.005, mush: 0.004, palm: 0.006, bamboo: 0.008, potato: 0.010, chili: 0.008, garlic: 0.008, banana: 0.010, papaya: 0.006, herb: 0.010, fanpalm: 0.009, betel: 0.008, willow: 0.010, bilberry: 0.010, butterfly: 0.010, ant: 0.005, beetle: 0.005, lizard: 0.006, snake: 0.003 };
DENSITY[T.JUNGLE] = { tree: 0.046, banyan: 0.010, ironwood: 0.012, teak: 0.012, fern: 0.032, vine: 0.020, palm: 0.009, bush: 0.009, mush: 0.005, flower: 0.006, bamboo: 0.028, chili: 0.004, garlic: 0.004, potato: 0.004, banana: 0.022, papaya: 0.012, herb: 0.007, hive: 0.004, butterfly: 0.010, ant: 0.008, beetle: 0.010, lizard: 0.007, snake: 0.008, boar: 0.007, gecko: 0.006 };
DENSITY[T.HIGHLAND] = { rock: 0.022, flint: 0.010, grass: 0.012, fern: 0.008, fir: 0.018, oak: 0.014, birch: 0.014, bilberry: 0.014, willow: 0.006, moss: 0.020, lichen: 0.016, flower: 0.004, bamboo: 0.004, potato: 0.008, garlic: 0.006, herb: 0.006, lizard: 0.005 };
DENSITY[T.ROCK] = { rock: 0.070, flint: 0.014, lichen: 0.030, moss: 0.026, gecko: 0.010 };
