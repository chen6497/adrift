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
    const cx = ox + 0.5, cy = oy + 0.5;
    if (Math.abs(x - cx) < 0.62 && Math.abs(y - cy) < 0.62) return true;
  }
  return false;
}
