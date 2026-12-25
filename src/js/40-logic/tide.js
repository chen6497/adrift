/* ---------- 潮汐：12 游戏小时一个周期；高潮约 01:30 / 13:30，低潮约 07:30 / 19:30 ---------- */
const TIDE_PERIOD = 720, TIDE_PHASE = 90;
function tideLevel(gm) { return 0.5 + 0.5 * Math.cos((gm - TIDE_PHASE) / TIDE_PERIOD * 6.2832); }
function tideName() {
  const t = G.tide === undefined ? 0.5 : G.tide;
  const rising = Math.sin((G.gm - TIDE_PHASE) / TIDE_PERIOD * 6.2832) < 0;
  if (t < 0.32) return '退潮 · 滩涂露出';
  if (t > 0.68) return '涨潮 · 水位最高';
  return rising ? '涨潮中' : '退潮中';
}
function spawnTidalPickups() {
  const N = G.size, S = G.seedInt, day = dayOf(G);
  if (!G.tidal) return;
  for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
    const idx = y * N + x;
    if (!G.tidal[idx] || G.grid[idx] >= 0) continue;
    const h = hash2(x + day * 31, y, S + 977);
    if (h > 0.34) continue;                       // 约三分之一的滩涂格有东西
    const r = hash2(x, y + day * 17, S + 313);
    let k = 'clam';
    if (r < 0.17) k = 'clam'; else if (r < 0.30) k = 'crab'; else if (r < 0.42) k = 'shrimp'; else if (r < 0.52) k = 'sdead';
    else if (r < 0.63) k = 'seaweed'; else if (r < 0.73) k = 'sargassum'; else if (r < 0.82) k = 'starfish';
    else if (r < 0.90) k = 'hermit'; else if (r < 0.96) k = 'urchin'; else k = 'oyster';
    addObj(k, x, y, { tidal: true, regrow: 0 });
  }
}
function updateTide() {
  G.tide = tideLevel(G.gm);
  const ex = G.tide < 0.34;
  if (ex === G.tideExposed) return;
  if (ex) {
    G.tideExposed = true;
    spawnTidalPickups();
    settleTraps();
    if (G.flags.seenTide) toast('退潮了，滩涂露了出来，可以下去赶海了。', 'good');
    G.flags.seenTide = true;
  } else {
    G.tideExposed = false;
    // 涨潮：冲走没捡走的海鲜
    for (let i = G.objs.length - 1; i >= 0; i--) { if (G.objs[i].tidal) removeObj(G.objs[i]); }
    // 人还站在滩涂上 → 赶回岸
    const p = G.player, N = G.size, px = Math.floor(p.x), py = Math.floor(p.y);
    const idx = py * N + px;
    if (G.tidal[idx]) {
      let best = null, bd = 99;
      for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
        const nx = px + dx, ny = py + dy; if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
        const ni = ny * N + nx, tt = G.map[ni];
        if (tt < T.SAND || !TERRAIN[tt].walk) continue;
        const d = Math.abs(dx) + Math.abs(dy);
        if (d < bd && G.grid[ni] < 0) { bd = d; best = [nx, ny]; }
      }
      if (best) {
        p.x = best[0] + 0.5; p.y = best[1] + 0.5; p.action = null;
        p.wet = clamp(p.wet + 28, 0, 100);
        toast('潮水漫上来了！你连滚带爬退回岸上，裤腿全湿了。', 'warn');
      }
    } else if (G.flags.seenTide) toast('涨潮了，滩涂被海水重新淹没。');
  }
}

/* ---------- 竹鱼笼：每次退潮结算 ---------- */
function settleTraps() {
  let got = 0;
  for (const o of G.objs) {
    if (o.t !== 'trap' || o.catch) continue;
    if (hash2(o.x * 3 + dayOf(G) * 7, o.y + dayOf(G), G.seedInt + 41) < 0.42) continue;
    const r = hash2(o.x + dayOf(G), o.y * 5 + dayOf(G), G.seedInt + 43);
    o.catch = r < 0.46 ? 'fish_raw' : r < 0.72 ? 'shrimp' : 'crab';
    got++;
  }
  if (got > 0) toast('潮水退下去，竹鱼笼里有动静了——去收笼！', 'good');
}
