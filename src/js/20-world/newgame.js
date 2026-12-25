/* 新开一局：初始化玩家、背包、世界物件、天气与潮汐 */
function newGame(cfg) {
  const N = cfg.size, S = cfg.seedInt, rich = cfg.rich, diff = DIFFS[cfg.diffKey];
  // 一天时长（现实秒）：开局可选 240–720 秒；未指定按旧版 240 秒（4 分钟/天）
  const daySec = Math.max(120, Math.min(1800, Math.round(+(cfg.daySec) || 240)));
  const cfgFull = Object.assign({}, cfg, { daySec });
  const map = genWorld(S, N);
  const objs = [], grid = new Int32Array(N * N).fill(-1);
  function addObj(t, x, y, extra) {
    const id = objs.length;
    const o = Object.assign({ id, t, x, y, avail: true, regrow: 0 }, extra || {});
    objs.push(o); grid[y * N + x] = id; return o;
  }
  /* 0) 先定位沉船与出生沙滩（种群种植要避开出生点，并让第一片竹林靠近出生地） */
  const c = (N - 1) / 2;
  let best = -1, bestD = 1e9;
  for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
    const idx = y * N + x;
    if (map[idx] !== T.SAND) continue;
    const d = Math.abs(x - c) + Math.abs(y - c) + hash2(x, y, S + 7) * 4;
    if (d < bestD) {
      let sandN = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (map[(y + dy) * N + x + dx] === T.SAND) sandN++;
      if (sandN >= 5) { bestD = d; best = idx; }
    }
  }
  if (best < 0) { for (let i = 0; i < N * N; i++) if (map[i] === T.SAND) { best = i; break; } }
  if (best < 0) { // 极端兜底：中心造一块沙滩
    const cx = (N / 2) | 0, cy = (N / 2) | 0;
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) map[(cy + dy) * N + cx + dx] = T.SAND;
    best = cy * N + cx;
  }
  const wx = best % N, wy = (best / N) | 0;
  // 出生点：沉船旁边的沙滩（保持为空地，留给玩家落脚）
  let sx = wx, sy = wy, okSpawn = false;
  const nb = [[0, 1], [1, 0], [-1, 0], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]];
  for (const [dx, dy] of nb) {
    const tx = wx + dx, ty = wy + dy;
    if (tx < 0 || ty < 0 || tx >= N || ty >= N) continue;
    const ti = ty * N + tx;
    if (map[ti] === T.SAND) { sx = tx; sy = ty; okSpawn = true; break; }
  }
  if (!okSpawn) {
    const tx = wx + 1 < N ? wx + 1 : wx - 1, ty = wy;
    map[ty * N + tx] = T.SAND; sx = tx; sy = ty;
  }

  /* 0b) 种群分布：竹林成片、大型树木按生境聚成群落（先种，占用优质生境格） */
  const groves = [];
  plantPopulations(map, N, S, rich, grid, addObj, groves, sx + 0.5, sy + 0.5);
  addObj('wreck', wx, wy);

  /* 1) 按地形撒散生小物件（已占格 / 出生点跳过；竹林与大型树只保留少量林缘散生个体） */
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const idx = y * N + x;
    if (grid[idx] >= 0) continue;
    if (x === sx && y === sy) continue;
    const t = map[idx], den = DENSITY[t]; if (!den) continue;
    const r = hash2(x, y, S + 99);
    let acc = 0;
    for (const k in den) {
      acc += den[k] * rich;
      if (r < acc) { addObj(k, x, y); break; }
    }
  }
  /* 2) 鱼群：靠近陆地的浅滩 */
  for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
    if (map[y * N + x] !== T.SHALLOW) continue;
    let nearLand = false;
    for (let dy = -1; dy <= 1 && !nearLand; dy++) for (let dx = -1; dx <= 1; dx++) {
      const tt = map[(y + dy) * N + x + dx]; if (tt >= T.SAND) { nearLand = true; break; }
    }
    if (nearLand && hash2(x, y, S + 555) < 0.045 * rich && grid[y * N + x] < 0) addObj('fish', x, y);
  }
  /* 3) 水塘：草地随机几口 */
  const grassTiles = [];
  for (let i = 0; i < N * N; i++) if (map[i] === T.GRASS && grid[i] < 0) grassTiles.push(i);
  const nPond = Math.max(2, Math.round(N / 16));
  for (let k = 0; k < nPond && grassTiles.length; k++) {
    for (let tryn = 0; tryn < 40; tryn++) {
      const idx = grassTiles[Math.floor(rnd() * grassTiles.length)];
      if (grid[idx] >= 0) continue;
      const x = idx % N, y = (idx / N) | 0;
      addObj('pond', x, y); break;
    }
  }
  /* 3a) 塘边湿泥：每口水塘旁边找 1~2 格空地，挖泥用 */
  for (const o of objs.slice()) {
    if (o.t !== 'pond') continue;
    const cand = [];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
      const tx = o.x + dx, ty = o.y + dy;
      if (tx < 1 || ty < 1 || tx >= N - 1 || ty >= N - 1) continue;
      const ti = ty * N + tx, tt = map[ti];
      if (tt >= T.SAND && tt !== T.ROCK && TERRAIN[tt].walk && grid[ti] < 0) cand.push([tx, ty]);
    }
    const want = Math.min(cand.length, 1 + (hash2(o.x, o.y, S + 71) < 0.45 ? 1 : 0));
    for (let k = 0; k < want; k++) {
      const pickI = Math.floor(hash2(o.x + k * 7, o.y + k * 3, S + 73 + k) * cand.length) % cand.length;
      const c2 = cand.splice(pickI, 1)[0];
      if (c2) addObj('mudpit', c2[0], c2[1]);
    }
  }
  /* 3b) 洞穴：山脚朝向低地的岩壁（带石镐可凿开成庇护所） */
  let caveN = 0;
  for (let tries = 0; tries < 900 && caveN < 3; tries++) {
    const idx = Math.floor(rnd() * N * N), x = idx % N, y = (idx / N) | 0;
    const tt = map[idx];
    if (tt !== T.ROCK && tt !== T.HIGHLAND) continue;
    if (grid[idx] >= 0) continue;
    let facesLow = false;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 1 || ny < 1 || nx >= N - 1 || ny >= N - 1) continue;
      const nt = map[ny * N + nx];
      if ((nt === T.GRASS || nt === T.JUNGLE || nt === T.SAND) && grid[ny * N + nx] < 0) { facesLow = true; break; }
    }
    if (!facesLow) continue;
    addObj('cave', x, y); caveN++;
  }
  /* 3c) 红树林：紧贴陆地的潮间带（红树耐盐，根扎在滩涂上） */
  {
    const tidalMap = computeTidal(map, N);
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
      const idx = y * N + x;
      if (!tidalMap[idx] || grid[idx] >= 0) continue;
      if (hash2(x, y, S + 801) < 0.085 * rich) addObj('mangrove', x, y);
    }
  }
  /* 3d) 海鸟栖息地：海边礁石（鸟粪和羽毛的来源；礁石上聚着海鸟） */
  let colonyN = 0;
  for (let tries = 0; tries < 1200 && colonyN < 4; tries++) {
    const idx = Math.floor(rnd() * N * N), x = idx % N, y = (idx / N) | 0;
    if (map[idx] !== T.SAND || grid[idx] >= 0) continue;
    let nearSea = false;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
      const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
      const nt = map[ny * N + nx];
      if (nt === T.SHALLOW || nt === T.DEEP) { nearSea = true; break; }
    }
    if (!nearSea) continue;
    // 别挤在一起：与其他栖息地至少隔 6 格
    if (objs.some(q => q.t === 'birdcolony' && Math.abs(q.x - x) + Math.abs(q.y - y) < 6)) continue;
    addObj('birdcolony', x, y); colonyN++;
  }

  /* 5) 出生点附近保底撒点基础物资 */
  const near = [['palm', 1, 1], ['palm', -1, 1], ['palm', 2, 0], ['palm', -2, -1], ['grass', 1, -1], ['grass', 2, 1],
    ['grass', -1, 2], ['bush', -1, 0], ['bush', 2, -1], ['flint', 1, 2], ['drift', -1, 1], ['drift', 3, 1], ['vine', -2, 1],
    ['fern', 2, 2], ['flower', -1, -1], ['flower', 0, 2], ['herb', 3, -1], ['herb', 0, -2],
    ['banana', 3, 2], ['banana', -3, -1], ['mudpit', 0, 3], ['papaya', -2, 3],
    ['potato', 2, 1], ['chili', -2, 2], ['garlic', 1, -2],
    ['seagrape', 1, 3], ['saltgrass', 4, 1], ['glasswort', 4, -1], ['pandanus', -4, 1], ['fanpalm', -3, 2], ['willow', 0, -3]];
  for (const [t, dx, dy] of near) {
    const tx = sx + dx, ty = sy + dy;
    if (tx < 0 || ty < 0 || tx >= N || ty >= N) continue;
    const ti = ty * N + tx;
    if (map[ti] >= T.SAND && map[ti] !== T.SHALLOW && grid[ti] < 0) addObj(t, tx, ty);
  }
  // 极端地形兜底：任何竹林都没长出来时，在出生地旁补一小丛（正常岛屿有 2~3 片大竹林，不会走到这里）
  if (!objs.some(o => o.t === 'bamboo')) {
    for (const [dx, dy] of [[-3, 1], [-2, -2], [3, -2]]) {
      const tx = sx + dx, ty = sy + dy;
      if (tx < 0 || ty < 0 || tx >= N || ty >= N) continue;
      if (grid[ty * N + tx] < 0 && map[ty * N + tx] >= T.SAND) addObj('bamboo', tx, ty);
    }
  }

  /* ---------- 玩家与全局状态 ---------- */
  const inv = {};
  const give = (id, n) => { inv[id] = (inv[id] || 0) + (n || 1); };
  diff.kit.forEach(id => give(id));
  (cfg.carry || []).forEach(id => give(id));
  let lighterFuel = diff.lighterFuel || 0;
  if ((cfg.carry || []).includes('lighter')) lighterFuel += 50;
  if (diff.kit.includes('lighter') && lighterFuel <= 0) lighterFuel = 35;
  const perk = CHARS[cfg.char].perk;
  if (perk.battery) give('battery');
  if (inv.watch && diff.cognition !== 'exact') { /* 自带手表：把时间认知提升为精确 */ }

  const G = {
    cfg: cfgFull, diffKey: cfg.diffKey, diff, diffName: diff.n,
    daySec,
    seedInt: S, size: N, rich,
    rescueDay: cfg.days > 0 ? cfg.days : 0,
    cognition: (inv.watch && diff.cognition !== 'exact') ? 'exact' : diff.cognition,
    baseCognition: diff.cognition,
    fireMode: diff.fire, env: diff.env, sickMul: diff.sick,
    char: cfg.char, perk,
    map, seen: new Uint8Array(N * N), objs, grid, groves,
    tidal: computeTidal(map, N), tide: 0.6, tideExposed: false,
    inv, lighterFuel,
    player: {
      x: sx + 0.5, y: sy + 0.5, gender: cfg.gender === 'f' ? 'f' : 'm', hp: 100, hunger: 85, thirst: 80, san: 100,
      temp: 36.6, wet: 0, sick: false, sickUntil: 0, face: 1, dirv: 0, eat: 0, moving: false, anim: 0,
      action: null, hurtBy: ''
    },
    gm: 420,           // 第 1 天 07:00
    speed: 1, paused: false, over: false, showMap: false,
    weather: { type: 'clear', day: 1 },
    wind: 1,            // 风力 0 无风 / 1 小风 / 2 中风 / 3 大风（每天 0 点随天气重掷）
    beast: { prob: BEAST_START_CHANCE, timer: 0, nightId: 0, attacks: 0, misses: 0, last: null }, // 夜间野兽概率状态
    beastFx: null,      // 被袭击时的红色暗角 + 爪痕特效（不存档）
    lightning: 0,
    flags: {},
    respawns: [],       // 消失型可再生资源的重生队列（按 G.gm 到点原地重生）
    attrs: normalizeAttrs(null), // 五维属性：力量/体魄/敏捷/耐力/巧手（初始 10，上限 20）
    attrMilestone: {},  // 属性成长到整数时的提示记录（随存档保存，避免读档后重复提示）
    weapon: null,       // 当前武器：null 时自动取背包里最好的一把（fist/torch/knife/pick/axe/spear）
    tally: 0,           // 玩家自己刻下的天数
    tallyDay: 1,        // 上一次刻日对应的真实天
    deathCause: '',
    rainWarned: false,
  };
  // 若带手表则已知精确时间
  return G;
}
