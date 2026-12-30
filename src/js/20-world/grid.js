/* 网格查询：地形 / 物件 / 行走与碰撞判定 */
/* 世界坐标 → 屏幕（需 cam） */
function tileAt(G, x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  if (xi < 0 || yi < 0 || xi >= G.size || yi >= G.size) return -1;
  return G.map[yi * G.size + xi];
}
function objAt(G, x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  if (xi < 0 || yi < 0 || xi >= G.size || yi >= G.size) return null;
  const id = G.grid[yi * G.size + xi];
  return id >= 0 ? G.objs[id] : null;
}
/* 实际可通行地形：退潮时潮间带视作沙滩 */
function walkTileAt(G, x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  if (xi < 0 || yi < 0 || xi >= G.size || yi >= G.size) return -1;
  const i = yi * G.size + xi, t = G.map[i];
  if (t === T.SHALLOW && G.tidal && G.tidal[i] && G.tideExposed) return T.SAND;
  return t;
}
function blockedAt(G, x, y) {
  const t = walkTileAt(G, x, y);
  if (t < 0 || !TERRAIN[t].walk) return true;
  // 检查周围 3x3 物件（考虑物件实际格中心半径）
  const xi = Math.floor(x), yi = Math.floor(y);
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const ox = xi + dx, oy = yi + dy;
    if (ox < 0 || oy < 0 || ox >= G.size || oy >= G.size) continue;
    const id = G.grid[oy * G.size + ox];
    if (id < 0) continue;
    const o = G.objs[id], def = OBJ_DEF[o.t];
    if (!def || !def.block) continue;
    if (o.t === 'campfire' || o.t === 'shelter') { if (o.dying) continue; }
    if (o.t === 'boss' && !(o.hp > 0)) continue;
    const cx = ox + 0.5, cy = oy + 0.5;
    if (Math.abs(x - cx) < 0.62 && Math.abs(y - cy) < 0.62) return true;
  }
  return false;
}

/* ---------- v0.23 平滑碰撞：玩家圆形体积 vs 地形 AABB / 物件圆形体积 ----------
 * 旧版用目标点做 0.62 方格阻挡 + 撞墙直接把该轴速度清零：
 *   - 物件像看不见的方块，斜着走会卡角；
 *   - 擦墙时另一个轴速度不减，出现一顿一窜；
 *   - 4 倍速下一步跨度过大，可能挤进阻挡格再被弹出来。
 * 现在改成：玩家一个小圆（半径 0.26 格），物件按“树干/实体核心”给圆形碰撞半径；
 * 每帧位移拆成 <=0.06 格的小步，逐步把圆从地形/物件里沿法线推出来（自然形成滑墙），
 * 速度用实际位移反推，撞墙只吃掉法向分量、保留切向速度。 */
const PLAYER_COL_R = 0.26;
const OBJ_COL_R = {
  palm: 0.34, tree: 0.38, bush: 0.26, rock: 0.38, pond: 0.40, wreck: 0.45,
  campfire: 0.26, shelter: 0.48, bamboohut: 0.50, stonehouse: 0.56,
  cave: 0.50, bamboo: 0.30, banana: 0.30, papaya: 0.32,
  hive: 0.28, spout: 0.26, stove: 0.28, rack: 0.32, banyan: 0.50,
  greatbanyan: 1.12, meteorite: 0.55,
  ironwood: 0.50, teak: 0.50, fir: 0.44, oak: 0.38, birch: 0.36,
  pandanus: 0.34, mangrove: 0.30, betel: 0.30, fanpalm: 0.32, birdcolony: 0.34,
};
function objColRadius(o) { return OBJ_COL_R[o.t] || 0.36; }
function tileBlockedForCircle(G, tx, ty) {
  if (tx < 0 || ty < 0 || tx >= G.size || ty >= G.size) return true;
  const t = walkTileAt(G, tx + 0.5, ty + 0.5);
  return t < 0 || !TERRAIN[t].walk;
}
/* 把圆心从阻挡地形 / 物件里推出来（迭代几轮，处理角落和相邻两个碰撞体） */
function resolveCircleWorld(G, x, y, r) {
  const N = G.size;
  let px = x, py = y, anyHit = false;
  for (let pass = 0; pass < 4; pass++) {
    let moved = false;
    // 1) 阻挡地形：把不可走格当成实心 AABB，圆和 AABB 做最近点推出（四角是圆的不是方的）
    const x0 = Math.floor(px - r - 1e-6), x1 = Math.floor(px + r + 1e-6);
    const y0 = Math.floor(py - r - 1e-6), y1 = Math.floor(py + r + 1e-6);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      if (!tileBlockedForCircle(G, tx, ty)) continue;
      const qx = clamp(px, tx, tx + 1), qy = clamp(py, ty, ty + 1);
      let dx = px - qx, dy = py - qy, d2 = dx * dx + dy * dy;
      if (d2 >= r * r - 1e-9) continue;
      if (d2 > 1e-10) {
        const d = Math.sqrt(d2), push = r - d;
        px += dx / d * push; py += dy / d * push;
      } else {
        // 圆心已经落进阻挡格内：从最近的一条边推出去
        const dl = px - tx, dr = tx + 1 - px, dt = py - ty, db = ty + 1 - py;
        const m = Math.min(dl, dr, dt, db);
        if (m === dl) px = tx - r; else if (m === dr) px = tx + 1 + r;
        else if (m === dt) py = ty - r; else py = ty + 1 + r;
      }
      anyHit = true; moved = true;
    }
    // 2) 挡路物件：圆 vs 圆（格心到格心），沿两圆连心线推出 → 绕树/绕石头自然滑过去
    const cx = Math.floor(px), cy = Math.floor(py);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const ox = cx + dx, oy = cy + dy;
      if (ox < 0 || oy < 0 || ox >= N || oy >= N) continue;
      const id = G.grid[oy * N + ox];
      if (id < 0) continue;
      const o = G.objs[id], def = OBJ_DEF[o.t];
      if (!def || !def.block) continue;
      if ((o.t === 'campfire' || o.t === 'shelter') && o.dying) continue;
      if (o.t === 'boss' && !(o.hp > 0)) continue;
      const ocx = o.x + 0.5, ocy = o.y + 0.5, R = r + objColRadius(o);
      let ddx = px - ocx, ddy = py - ocy, d2 = ddx * ddx + ddy * ddy;
      if (d2 >= R * R - 1e-9) continue;
      let d = Math.sqrt(d2);
      if (d < 1e-5) { ddx = 0.001; ddy = 0; d = 0.001; }
      const push = R - d;
      px += ddx / d * push; py += ddy / d * push;
      anyHit = true; moved = true;
    }
    if (!moved) break;
  }
  return { x: px, y: py, hit: anyHit };
}
/* 带子步的玩家位移：返回实际位移（用于反推速度，切向保留、法向归零） */
function movePlayerSmooth(p, dx, dy) {
  const len = Math.hypot(dx, dy);
  if (len < 1e-7) return { dx: 0, dy: 0, hit: false };
  const steps = Math.max(1, Math.ceil(len / 0.055));
  const sx = dx / steps, sy = dy / steps;
  const ox = p.x, oy = p.y;
  let hit = false;
  for (let i = 0; i < steps; i++) {
    const r = resolveCircleWorld(G, p.x + sx, p.y + sy, PLAYER_COL_R);
    if (r.hit) hit = true;
    p.x = r.x; p.y = r.y;
  }
  return { dx: p.x - ox, dy: p.y - oy, hit };
}
