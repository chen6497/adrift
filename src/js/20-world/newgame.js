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
  /* v0.30 大岛沙滩带宽会随地图放大到十几格，出生点优先选「贴着一片内陆草地/丛林」的岸边沙滩，
   * 既保留沉船旁沙滩，又保证开局走几步就能进树林，不会困在宽沙滩中央。 */
  let best = -1, bestD = 1e9;
  for (let y = 2; y < N - 2; y++) for (let x = 2; x < N - 2; x++) {
    const idx = y * N + x;
    if (map[idx] !== T.SAND) continue;
    const d = Math.abs(x - c) + Math.abs(y - c) + hash2(x, y, S + 7) * 4;
    if (d >= bestD) continue;
    let sandN = 0, innerN = 0;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const tt = map[(y + dy) * N + x + dx];
      if (tt === T.SAND) sandN++;
      else if (tt === T.GRASS || tt === T.JUNGLE || tt === T.HIGHLAND) innerN++;
    }
    if (sandN >= 8 && innerN >= 2) { bestD = d; best = idx; }
  }
  if (best < 0) { // 兜底：任意 3×3 较完整的沙滩
    bestD = 1e9;
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
      const idx = y * N + x;
      if (map[idx] !== T.SAND) continue;
      const d = Math.abs(x - c) + Math.abs(y - c) + hash2(x, y, S + 7) * 4;
      if (d >= bestD) continue;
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

  /* 0c) 岛中央唯一一棵「千年巨榕」：雨天挡雨、白天遮阴，按 F 可歇脚恢复精神（v0.31） */
  const shape = WORLD_SHAPE || { bx: Math.round(c), by: Math.round(c), mx: c + N * 0.09, my: c, mR: N * 0.095, mountainN: 0 };
  if (!shape.bx && shape.bx !== 0) shape.bx = Math.round(c);
  const banyanX = Math.max(1, Math.min(N - 2, shape.bx)), banyanY = Math.max(1, Math.min(N - 2, shape.by));
  const banyanObj = addObj('greatbanyan', banyanX, banyanY);

  /* 0d) 山体石窟：只在岩石山体上布置 2~3 处可凿石窟（v0.31 起只出一次性物资、不能住人；v0.35 起不再生成矿脉） */
  const nearMt = (tx, ty, tiers, maxR) => {
    let best = -1, bd = 1e9;
    for (let dy = -maxR; dy <= maxR; dy++) for (let dx = -maxR; dx <= maxR; dx++) {
      const x = Math.round(tx + dx), y = Math.round(ty + dy);
      if (x < 1 || y < 1 || x >= N - 1 || y >= N - 1) continue;
      const i = y * N + x;
      if (grid[i] >= 0 || !tiers.includes(map[i])) continue;
      const d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = [x, y]; }
    }
    return best;
  };
  const mtTiers = [T.MOUNTAIN, T.ROCK, T.HIGHLAND];
  const cavePts = [], caveAng = [0.4, 0.4 + 2.094, 0.4 + 4.189];
  for (let k = 0; k < 3; k++) {
    let placedCave = null;
    for (let tries = 0; tries < 6 && !placedCave; tries++) {
      const ang = caveAng[k] + (hash2(S, k * 7 + tries, 1201) - 0.5) * 0.7 + tries * 0.35;
      const rr = shape.mR * (0.45 + 0.35 * hash2(S, k * 11 + tries, 1203));
      const raw = [shape.mx + Math.cos(ang) * rr * 1.12, shape.my + Math.sin(ang) * rr * 0.86];
      const spot = nearMt(raw[0], raw[1], mtTiers, 12);
      if (!spot) continue;
      // 洞穴彼此隔开至少小半个山体，别挤在同一面山坡上
      if (cavePts.some(p => Math.hypot(p[0] - spot[0], p[1] - spot[1]) < Math.max(7, shape.mR * 0.32))) continue;
      placedCave = spot;
    }
    if (!placedCave) {
      // 兜底：从山体中心按环形随机再找一处
      for (let tries = 0; tries < 60 && !placedCave; tries++) {
        const a = rnd() * 6.2832, rr = shape.mR * (0.35 + rnd() * 0.55);
        const spot = nearMt(shape.mx + Math.cos(a) * rr, shape.my + Math.sin(a) * rr, mtTiers, 8);
        if (spot && !cavePts.some(p => Math.hypot(p[0] - spot[0], p[1] - spot[1]) < Math.max(6, shape.mR * 0.28))) placedCave = spot;
      }
    }
    if (placedCave) {
      addObj('cave', placedCave[0], placedCave[1]);
      cavePts.push(placedCave);
    }
  }
  // v0.35：移除可无限挖矿的山体矿脉（quarry）——石材改为一次性岩石 + 陨石岩补充
  /* 0e) 遇难者补给箱（v0.32）：沿长岛纵深分散布置 5~10 只一次性物资箱，给探索实打实的回报与路线目标 */
  const cacheCount = Math.max(5, Math.min(10, Math.round(N / 110)));
  const CACHE_NOTES = [
    '箱盖内侧用刀刻着一行字：「船散了，往岛心走，榕树下能歇脚。」',
    '一张油纸包里裹着半张航海图，只画着这座长岛的轮廓和一句「别在沙滩上过夜」。',
    '一本泡胀的日记里写着：「听见林子里的喘息就添柴，火比刀管用。」',
    '箱底压着一枚刻了日期的木牌，背面潦草地写着：「撑到救援船来。」',
  ];
  const cacheCand = [];
  for (let y = 5; y < N - 5; y += 3) for (let x = 5; x < N - 5; x += 3) {
    const i = y * N + x, t0 = map[i];
    if (grid[i] >= 0 || (t0 !== T.GRASS && t0 !== T.JUNGLE && t0 !== T.HIGHLAND)) continue;
    if (Math.hypot(x + 0.5 - (sx + 0.5), y + 0.5 - (sy + 0.5)) < 28) continue;
    if (Math.hypot(x - banyanX, y - banyanY) < 10) continue;
    let inland = true;
    for (let dy = -2; dy <= 2 && inland; dy++) for (let dx = -2; dx <= 2; dx++) {
      const tt = map[(y + dy) * N + x + dx];
      if (tt === T.DEEP || tt === T.SHALLOW) { inland = false; break; }
    }
    if (inland) cacheCand.push([x, y]);
  }
  const cachePts = [];
  const pickSeeds = [[sx + 0.5, sy + 0.5]];
  for (let k = 0; k < cacheCount && cacheCand.length; k++) {
    let bestC = -1, bestD = -1;
    for (let i = 0; i < cacheCand.length; i++) {
      const c0 = cacheCand[i]; let md = 1e9;
      for (const p0 of pickSeeds) { const dd = Math.hypot(c0[0] - p0[0], c0[1] - p0[1]); if (dd < md) md = dd; }
      if (md > bestD) { bestD = md; bestC = i; }
    }
    if (bestC < 0 || bestD < 12) break;
    const pt = cacheCand.splice(bestC, 1)[0]; cachePts.push(pt); pickSeeds.push([pt[0] + 0.5, pt[1] + 0.5]);
    const h = hash2(pt[0], pt[1], S + 777), h2v = hash2(pt[0], pt[1], S + 779);
    const loot = { biscuit: 1 + (h < 0.42 ? 1 : 0), rope: 1, cloth: 1 };
    const bonus = ['bandage', 'iron', 'lighter', 'flint'][Math.floor(h2v * 4) % 4];
    loot[bonus] = 1;
    if (hash2(pt[0], pt[1], S + 781) < 0.26) loot.gold = 1; // v0.39：约 1/4 补给箱藏着金子（保底 1 箱），不再批发
    addObj('cache', pt[0], pt[1], { loot, note: CACHE_NOTES[Math.floor(h * CACHE_NOTES.length) % CACHE_NOTES.length] });
  }
  // v0.38：至少保证一个补给箱藏着金子（约 1/3 概率，兜底再补一个最远的），不让金子完全看陨石脸色
  if (!objs.some(o => o.t === 'cache' && o.loot && o.loot.gold)) {
    const cs = objs.filter(o => o.t === 'cache');
    if (cs.length) cs[cs.length - 1].loot.gold = 1;
  }

  /* 0f) v0.38 漂流者营地：在出生点到岛心的半路上安置一位幸存者老秦（交谈 / 交易 / 打听 / 分食） */
  {
    const midX = (sx + banyanX) / 2, midY = (sy + banyanY) / 2;
    let np = null, nbd = 1e18;
    for (let y = 4; y < N - 4; y++) for (let x = 4; x < N - 4; x++) {
      const idx = y * N + x;
      if (grid[idx] >= 0) continue;
      const tt = map[idx];
      if (tt !== T.GRASS && tt !== T.JUNGLE && tt !== T.HIGHLAND) continue;
      if (Math.hypot(x - sx, y - sy) < 12 || Math.hypot(x - banyanX, y - banyanY) < 9) continue;
      let open = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < N && ny < N && grid[ny * N + nx] < 0 && map[ny * N + nx] >= T.SAND) open++;
      }
      if (open < 5) continue;
      const d = (x - midX) * (x - midX) + (y - midY) * (y - midY);
      if (d < nbd) { nbd = d; np = [x, y]; }
    }
    if (np) {
      // 营地周围清出一点空地，别让老秦被树丛埋了
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
        const nx = np[0] + dx, ny = np[1] + dy;
        if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
        const gi = grid[ny * N + nx];
        if (gi >= 0) {
          const q = objs[gi];
          if (q && (q.t === 'grass' || q.t === 'flower' || q.t === 'fern' || q.t === 'bush' || q.t === 'vine')) {
            grid[ny * N + nx] = -1; objs.splice(objs.indexOf(q), 1);
          }
        }
      }
      // 清理后对象 id 会变，重建索引即可保证 grid / objs 一致
      objs.forEach((q, i) => { q.id = i; });
      grid.fill(-1);
      for (let i = 0; i < objs.length; i++) grid[objs[i].y * N + objs[i].x] = i;
      addObj('npc_camp', np[0], np[1], { npc: 'qin', talkDay: 0, tradeDay: 0, askDay: 0, feedDay: 0, talkCount: 0, askAt: -9999, quest: 0 });
    }
  }

  /* 1) 按地形撒散生小物件（已占格 / 出生点跳过；竹林与大型树只保留少量林缘散生个体）
   *    v0.30：巨榕树冠下留出干净林荫空地，中心草丛不遮住巨榕树根。 */
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const idx = y * N + x;
    if (grid[idx] >= 0) continue;
    if (x === sx && y === sy) continue;
    if (Math.hypot(x - sx, y - sy) < 4.2) continue;
    if (Math.hypot(x - banyanX, y - banyanY) < 3.2) continue;
    const t = map[idx], den = DENSITY[t]; if (!den) continue;
    let dmul = 1;
    if (t >= T.GRASS) {
      let coastal = false;
      for (let dy = -1; dy <= 1 && !coastal; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < N && ny < N && map[ny * N + nx] === T.SAND) { coastal = true; break; }
      }
      if (coastal) dmul = 0.5;
    }
    const r = hash2(x, y, S + 99);
    let acc = 0;
    for (const k in den) {
      acc += den[k] * rich * dmul;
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
    if (nearLand && hash2(x, y, S + 555) < 0.032 * rich && grid[y * N + x] < 0) addObj('fish', x, y);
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
  /* 3b) （v0.30 已移除）旧版散落全岛的随机小洞穴，改由 0d 在中央岩山山体上布置 2~3 处洞穴 */
  /* 3c) 红树林：紧贴陆地的潮间带（红树耐盐，根扎在滩涂上） */
  {
    const tidalMap = computeTidal(map, N);
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
      const idx = y * N + x;
      if (!tidalMap[idx] || grid[idx] >= 0) continue;
      if (hash2(x, y, S + 801) < 0.045 * rich) addObj('mangrove', x, y);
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

  /* 4b) v0.43 潮脊巨兽：岩山北面的礁石滩，守住海晶滤芯 */
  {
    const tx0 = shape.mx, ty0 = Math.max(4, shape.my - shape.mR - 6);
    let bp = null, bd = 1e18;
    for (let y = 2; y < N - 2; y++) for (let x = 2; x < N - 2; x++) {
      const idx = y * N + x, tt = map[idx];
      if (grid[idx] >= 0 || tt < T.SAND) continue;
      let nearSea = false;
      for (let dy = -3; dy <= 3 && !nearSea; dy++) for (let dx = -3; dx <= 3; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
        if (map[ny * N + nx] === T.SHALLOW) { nearSea = true; break; }
      }
      if (!nearSea) continue;
      const d = Math.hypot(x - tx0, (y - ty0) * 1.4);
      if (d < bd) { bd = d; bp = [x, y]; }
    }
    if (bp) addObj('boss', bp[0], bp[1], { hp: BOSS_DEF.maxHp, maxHp: BOSS_DEF.maxHp, attackCd: 1.2, windup: 0, moveIdx: -1, aggro: false });
  }

  /* 5) 出生点保底：v0.23 起沙滩只留极少量起步资源（1 棵椰子树 + 1 块浮木 + 1 块燧石），
   *    不再把 30 多件东西硬塞在出生点周围；其余基础植物改放到最近的内陆草地/丛林中。 */
  const tryPlaceNearSpawn = (t, offs, ok) => {
    for (const [dx, dy] of offs) {
      const tx = sx + dx, ty = sy + dy;
      if (tx < 0 || ty < 0 || tx >= N || ty >= N) continue;
      const ti = ty * N + tx, tt = map[ti];
      if ((tx === sx && ty === sy) || grid[ti] >= 0 || !ok(tt)) continue;
      addObj(t, tx, ty); return true;
    }
    return false;
  };
  tryPlaceNearSpawn('palm', [[1, 1], [-1, 1], [1, -1], [-1, -1], [2, 0], [-2, 0], [0, 2], [0, -2], [2, 2], [-2, -2]], tt => tt === T.SAND);
  tryPlaceNearSpawn('drift', [[-1, 1], [0, 1], [1, -1], [0, -1], [-1, -1], [2, 1]], tt => tt === T.SAND);
  tryPlaceNearSpawn('flint', [[1, 2], [-1, 2], [2, 1], [-2, 1], [1, -2], [-1, -2]], tt => tt === T.SAND);
  // v0.38 新手保底：出生点两步内保证有一丛干草（沙滩也能割到海滨干草），避免第一晚连火都生不起来
  tryPlaceNearSpawn('grass', [[2, 1], [-2, 1], [1, 2], [-1, 2], [2, -1], [-2, -1], [1, -2], [-1, -2], [3, 0], [-3, 0], [0, 3], [0, -3]], tt => tt === T.SAND || tt >= T.GRASS);
  // 最近的一块草地/丛林：补几样内陆基础资源（干草 / 浆果 / 藤蔓 / 清热草 / 野花 / 香蕉）
  // 搜索半径随岛宽放大：880 的沙滩带本身就有十几格厚，中心到内陆可能二十多格。
  let ix = -1, iy = -1, ibest = 1e9;
  const inR = Math.max(12, Math.ceil(N * 0.055));
  for (let dy = -inR; dy <= inR; dy++) for (let dx = -inR; dx <= inR; dx++) {
    const d2 = dx * dx + dy * dy;
    if (d2 >= ibest) continue;
    const tx = sx + dx, ty = sy + dy;
    if (tx < 0 || ty < 0 || tx >= N || ty >= N) continue;
    const ti = ty * N + tx, tt = map[ti];
    if ((tt === T.GRASS || tt === T.JUNGLE) && grid[ti] < 0) { ibest = d2; ix = tx; iy = ty; }
  }
  if (ix >= 0) {
    const nearLand = [['grass', 0, 0], ['bush', -1, 0], ['vine', 0, -1], ['herb', 1, -1], ['banana', 1, 1]];
    for (const [t, dx, dy] of nearLand) {
      const tx = ix + dx, ty = iy + dy;
      if (tx < 0 || ty < 0 || tx >= N || ty >= N) continue;
      const ti = ty * N + tx, tt = map[ti];
      if (grid[ti] >= 0) continue;
      if (t === 'bush' || t === 'vine' || t === 'banana') { if (tt !== T.GRASS && tt !== T.JUNGLE) continue; }
      else if (t === 'grass' || t === 'herb' || t === 'flower') { if (tt !== T.GRASS && tt !== T.JUNGLE && tt !== T.HIGHLAND) continue; }
      addObj(t, tx, ty);
    }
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
    greatBanyan: banyanObj,              // 岛中央唯一千年巨榕（挡雨 / 遮阴 / 歇脚，读档时会重新定位）
    cacheTotal: cachePts.length,         // 本局遇难者补给箱总数（HUD 探索目标进度）
    tidal: computeTidal(map, N), tide: 0.6, tideExposed: false,
    inv, lighterFuel,
    player: {
      x: sx + 0.5, y: sy + 0.5, gender: cfg.gender === 'f' ? 'f' : 'm', hp: 100, hunger: 85, thirst: 80, san: 100,
      temp: 36.6, wet: 0, sick: false, sickUntil: 0, face: 1, dirv: 0, eat: 0, moving: false, anim: 0,
      action: null, hurtBy: '', strike: null, runMode: false,   // v0.24：Shift 切换走路/跑步，默认走路
      stamina: 100, dodge: null, dodgeCd: 0, dodgeVx: 0, dodgeVy: 0, dodgeT: 0,   // v0.38：精力 / 翻滚闪避状态
      guard: false, guardT: 0, staminaDelay: 0, counterT: 0   // v0.39：格挡 / 完美招架 / 反击窗口
    },
    gm: 420,           // 第 1 天 07:00
    speed: 1, paused: false, over: false, showMap: N >= 300,
    weather: { type: 'clear', day: 1 },
    wind: 1,            // 风力 0 无风 / 1 小风 / 2 中风 / 3 大风（每天 0 点随天气重掷）
    beast: { prob: BEAST_START_CHANCE, timer: 0, nightId: 0, attacks: 0, misses: 0, last: null }, // 夜间野兽概率状态
    beastFx: null,      // 被袭击时的红色暗角 + 爪痕特效（不存档）
    floats: [],         // v0.29：世界坐标浮动文字（伤害数字 / 暴击 / 闪避 / 回复，不存档）
    lightning: 0,
    flags: {},
    wild: 0,            // v0.33：野性值 0~100（人性值 = 100 - 野性值），满 100 沦为野人
    feralSurgeUntil: 0, // v0.38：顺从野性后的近战增益截止时刻（游戏分钟）
    trialNext: 1440, // v0.39：下一次人性试炼检查时刻（游戏分钟）
    raid: defaultRaidState(), // v0.33：野人袭击排期 / 战绩状态
    raiders: [],        // v0.33：场上存活的野人敌怪（实时追击，随存档保存）
    meteor: { nextAt: 420 + METEOR_FIRST_MIN + rnd() * (METEOR_FIRST_MAX - METEOR_FIRST_MIN), count: 0, lastAt: 0, lastX: -1, lastY: -1 }, // v0.35：陨石事件排期与统计
    meteors: [],        // v0.35：已预警、正在坠落的陨石（不存档）
    meteorFx: [],       // v0.35：落地冲击波特效（不存档）
    respawns: [],       // 消失型可再生资源的重生队列（按 G.gm 到点原地重生）
    attrs: normalizeAttrs(null), // 五维属性：力量/体魄/敏捷/耐力/巧手（初始 10，上限 20）
    attrMilestone: {},  // 属性成长到整数时的提示记录（随存档保存，避免读档后重复提示）
    weapon: null,       // 当前武器：null 时自动取背包里最好的一把（fist/torch/knife/pick/axe/spear）
    tally: 0,           // 玩家自己刻下的天数
    tallyDay: 1,        // 上一次刻日对应的真实天
    deathCause: '',
    rainWarned: false,
    pinned: [],         // v0.43：背包星标锁定（最多 10 种，优先占快捷栏）
    polished: {},       // v0.43：木工台已打磨过的武器 id
    challenge: (typeof challengeObj === 'function') ? challengeObj(cfg.challenge && cfg.challenge.id ? cfg.challenge.id : (typeof cfg.challenge === 'string' ? cfg.challenge : 'none')) : (cfg.challenge || null), // v0.43：随机挑战词条
    shortRun: !!cfg.shortRun,         // v0.43：7 天速通独立记分
    endScore: 0,
  };
  // 若带手表则已知精确时间
  rebuildWorldIndex(G);
  return G;
}


