/* 存档读写（localStorage） */
/* ---------- 存档序列化 ---------- */
function saveGame() {
  if (!G || G.over) return;
  try {
    const s = {};
    for (const k in G) {
      if (k === 'diff' || k === 'perk' || k === 'objs' || k === 'grid' || k === 'map' || k === 'seen' || k === 'shore' || k === 'tidal' || k === 'fogT') continue;
      s[k] = G[k];
    }
    s.map = Array.from(G.map); s.seen = Array.from(G.seen); s.tidal = Array.from(G.tidal);
    s.objs = G.objs.map(o => ({ id: o.id, t: o.t, x: o.x, y: o.y, avail: o.avail, regrow: o.regrow, lit: o.lit, fuel: o.fuel, dying: o.dying }));
    localStorage.setItem(SAVE_KEY, JSON.stringify(s));
  } catch (e) { }
}
function hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } }
function loadGame() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (!s) return null;
    const diff = DIFFS[s.diffKey] || DIFFS.survivor;
    s.diff = diff; s.perk = (CHARS[s.char] || CHARS.survivor).perk;
    s.map = new Uint8Array(s.map); s.seen = new Uint8Array(s.seen);
    s.tidal = s.tidal ? new Uint8Array(s.tidal) : computeTidal(s.map, s.size);
    if (s.tide === undefined) s.tide = 0.6; s.tideExposed = false;
    s.grid = new Int32Array(s.size * s.size).fill(-1);
    for (let i = 0; i < s.objs.length; i++) { s.objs[i].id = i; s.grid[s.objs[i].y * s.size + s.objs[i].x] = i; }
    if (s.weather && typeof s.weather === 'object') s.weather = s.weather; else s.weather = { type: 'clear', day: 1 };
    delete s.fogT;
  s.showMap = false; s.paused = false; s.speed = 1;
    if (s.player) { s.player.action = null; s.player.hasTorch = false; if (s.player.gender !== 'f') s.player.gender = (s.cfg && s.cfg.gender === 'f') ? 'f' : 'm'; }
    if (!Array.isArray(s.respawns)) s.respawns = [];
    s.daySec = (+s.daySec > 0) ? +s.daySec : ((s.cfg && +s.cfg.daySec > 0) ? +s.cfg.daySec : 240);
    if (s.cfg) s.cfg.daySec = s.daySec;
    s.target = null;
    s.shore = null;
    return s;
  } catch (e) { return null; }
}
function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { } }
