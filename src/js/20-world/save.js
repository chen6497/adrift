/* 存档读写（localStorage） */
/* ---------- 存档序列化 ---------- */
function saveGame() {
  if (!G || G.over) return;
  try {
    const s = {};
    for (const k in G) {
      if (k === 'diff' || k === 'perk' || k === 'objs' || k === 'grid' || k === 'map' || k === 'seen' || k === 'shore' || k === 'tidal' || k === 'fogT' || k === 'beastFx' || k === 'groves' || k === 'floats') continue;
      s[k] = G[k];
    }
    s.map = Array.from(G.map); s.seen = Array.from(G.seen); s.tidal = Array.from(G.tidal);
    // 物件字段整体保存（耐久 dur / maxDur / 废墟战利品 loot / 木箱 store 等新字段不能再被白名单丢掉）
    s.objs = G.objs.map(o => { const c = {}; for (const k in o) { if (k === 'id' || k === '_open') continue; c[k] = o[k]; } return c; });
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
    for (let i = 0; i < s.objs.length; i++) {
      s.objs[i].id = i; s.grid[s.objs[i].y * s.size + s.objs[i].x] = i;
      if (SHELTERS[s.objs[i].t]) ensureShelterFields(s.objs[i]);
      // v0.29：木箱储物 & 开盖动画字段兼容
      if (s.objs[i].t === 'chest') { if (!s.objs[i].store || typeof s.objs[i].store !== 'object') s.objs[i].store = {}; }
      delete s.objs[i]._open;
    }
    if (s.weather && typeof s.weather === 'object') s.weather = s.weather; else s.weather = { type: 'clear', day: 1 };
    if (s.wind === undefined || s.wind === null) s.wind = 1;
    s.wind = Math.max(0, Math.min(3, s.wind | 0));
    delete s.fogT;
  s.showMap = false; s.paused = false; s.speed = 1;
    if (s.player) { s.player.action = null; s.player.strike = null; s.player.hasTorch = false; s.player.runMode = !!s.player.runMode; if (s.player.gender !== 'f') s.player.gender = (s.cfg && s.cfg.gender === 'f') ? 'f' : 'm'; }
    if (!Array.isArray(s.respawns)) s.respawns = [];
    if (!s.beast || typeof s.beast !== 'object') s.beast = { prob: BEAST_START_CHANCE, timer: 0, nightId: 0, attacks: 0, misses: 0, last: null };
    if (!(s.beast.prob > 0 && s.beast.prob <= 1)) s.beast.prob = BEAST_START_CHANCE;
    if (!(s.beast.timer >= 0)) s.beast.timer = 0;
    if (s.beast.nightId === undefined) s.beast.nightId = 0;
    if (s.beast.attacks === undefined) s.beast.attacks = 0;
    if (s.beast.misses === undefined) s.beast.misses = 0;
    if (s.beast.last === undefined) s.beast.last = null;
    s.beastFx = null;
    s.floats = [];       // v0.29：浮动伤害数字不存档
    /* v0.29 背包上限 20 格：旧存档如果已经带了超过 20 种物品，不强行删物品，只是补新种类前必须先腾格子 */
    /* v0.21 属性与武器兼容旧存档：旧档没有这些字段就从初始值补起 */
    s.attrs = normalizeAttrs(s.attrs);
    if (!s.attrMilestone || typeof s.attrMilestone !== 'object') s.attrMilestone = {};
    if (!s.weapon || !WEAPONS[s.weapon]) s.weapon = null;
    if (Array.isArray(s.objs)) for (const o of s.objs) if (WILD_ANIMALS[o.t]) ensureAnimalState(o);
    s.daySec = (+s.daySec > 0) ? +s.daySec : ((s.cfg && +s.cfg.daySec > 0) ? +s.cfg.daySec : 240);
    if (s.cfg) s.cfg.daySec = s.daySec;
    s.target = null;
    s.shore = null;
    if (!Array.isArray(s.groves)) s.groves = [];
    return s;
  } catch (e) { return null; }
}
function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { } }
