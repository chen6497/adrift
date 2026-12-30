/* 存档读写（localStorage）
 * v0.30 大岛存档压缩：
 *   - map：优先 RLE 游程编码 + base64（880 / 1400 的 % 深海连续区域压缩率极高；短数组回退原字节 base64）
 *   - seen：按 1 bit / 格打包成 base64（880×880 从约 3 MB JSON 降到 ~130 KB）
 *   - tidal：不存，读档时由 map 重新计算（省一大块）
 *   - objs：默认字段（avail:true / regrow:0 / id）省略，只保存 [t,x,y,{非默认字段}]，省掉 60% 以上字符
 *   旧版数组 / 普通对象存档仍可正常读取。 */
function bytesToB64(u8) {
  let s = ''; const CH = 0x8000;
  for (let i = 0; i < u8.length; i += CH) s += String.fromCharCode.apply(null, u8.subarray(i, i + CH));
  return btoa(s);
}
function b64ToBytes(b64) {
  const bin = atob(b64), u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return u8;
}
function encodeMapBytes(map) {
  const raw = bytesToB64(map);
  const runs = [];
  let i = 0;
  while (i < map.length) {
    const v = map[i]; let j = i + 1;
    while (j < map.length && map[j] === v && j - i < 0x1fffff) j++;
    let n = j - i;
    runs.push(v);
    while (n >= 128) { runs.push((n & 127) | 128); n = Math.floor(n / 128); }
    runs.push(n);
    i = j;
  }
  const rle = bytesToB64(new Uint8Array(runs));
  return raw.length <= rle.length ? 'b:' + raw : 'r:' + rle;
}
function decodeMapBytes(str, size) {
  if (typeof str !== 'string') return new Uint8Array(str);
  if (str[0] === 'b') return b64ToBytes(str.slice(2));
  const rle = b64ToBytes(str.slice(2));
  const map = new Uint8Array(size * size);
  let p = 0, q = 0;
  while (p < rle.length && q < map.length) {
    const v = rle[p++];
    let n = 0, shift = 0;
    while (p < rle.length) {
      const b = rle[p++]; n |= (b & 127) << shift;
      if (!(b & 128)) break;
      shift += 7;
    }
    const end = Math.min(map.length, q + n);
    map.fill(v, q, end); q = end;
  }
  return map;
}
function encodeSeenBits(seen) {
  const out = new Uint8Array(Math.ceil(seen.length / 8));
  for (let i = 0; i < seen.length; i++) if (seen[i]) out[i >> 3] |= (1 << (i & 7));
  return bytesToB64(out);
}
function decodeSeenBits(b64, len) {
  const bytes = b64ToBytes(b64);
  const seen = new Uint8Array(len);
  const lim = Math.min(len, bytes.length * 8);
  for (let i = 0; i < lim; i++) if (bytes[i >> 3] & (1 << (i & 7))) seen[i] = 1;
  return seen;
}
function packObjV2(o) {
  const a = [o.t, o.x, o.y];
  const ex = {};
  let hasEx = false;
  for (const k in o) {
    if (k === 'id' || k === 't' || k === 'x' || k === 'y' || k === '_open') continue;
    if (k === 'avail' && o[k] !== false) continue;
    if (k === 'regrow' && !o[k]) continue;
    ex[k] = o[k]; hasEx = true;
  }
  if (hasEx) a.push(ex);
  return a;
}
function unpackObjV2(a) {
  if (!Array.isArray(a)) return a;
  const o = { t: a[0], x: a[1], y: a[2], avail: true, regrow: 0 };
  if (a[3]) Object.assign(o, a[3]);
  return o;
}

/* ---------- 存档序列化 ---------- */
function saveGame() {
  if (!G || G.over) return;
  try {
    const s = {};
    for (const k in G) {
      if (k[0] === '_' || k === 'diff' || k === 'perk' || k === 'objs' || k === 'grid' || k === 'map' || k === 'seen' || k === 'shore' || k === 'tidal' || k === 'fogT' || k === 'beastFx' || k === 'groves' || k === 'floats' || k === 'greatBanyan' || k === 'target' || k === 'meteorFx') continue;
      // v0.41：meteors 不再跳过——预警中的陨石必须随存档保留
      s[k] = G[k];
    }
    if (!G._mapEnc) G._mapEnc = encodeMapBytes(G.map);
    s.map = G._mapEnc;
    s.seen = encodeSeenBits(G.seen);
    s.saveFmt = 2;
    s.objs = G.objs.map(packObjV2);
    localStorage.setItem(SAVE_KEY, JSON.stringify(s));
  } catch (e) {
    if (G && !G._saveWarned && typeof console !== 'undefined') {
      G._saveWarned = true;
      console.warn('[save] 存档失败：', e && e.message);
      if (typeof toast === 'function') toast('自动存档失败：浏览器本地存储空间不足或不可用。可先导出 / 清理其它站点数据再试。', 'warn');
    }
  }
}
function hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } }
/* v0.42：区分「没有存档」和「存档读取失败」。旧版两者都返回 null，
 * 玩家点「继续上次的挑战」只看到「没有找到存档」，明明存档还在却以为丢了。 */
let LAST_LOAD_ERROR = '';
function saveSnapshot() { try { return localStorage.getItem(SAVE_KEY); } catch (e) { return null; } }
function loadFromText(txt) {
  try {
    LAST_LOAD_ERROR = '';
    const s = JSON.parse(txt || 'null');
    if (!s) return null;
    const diff = DIFFS[s.diffKey] || DIFFS.survivor;
    s.diff = diff; s.perk = (CHARS[s.char] || CHARS.survivor).perk;
    const mapEnc = s.map;
    s.map = decodeMapBytes(mapEnc, s.size);
    s.seen = typeof s.seen === 'string' ? decodeSeenBits(s.seen, s.size * s.size) : new Uint8Array(s.seen);
    s.tidal = computeTidal(s.map, s.size);
    if (s.tide === undefined) s.tide = 0.6; s.tideExposed = false;
    s.grid = new Int32Array(s.size * s.size).fill(-1);
    s.objs = (s.objs || []).map(unpackObjV2);
    for (let i = 0; i < s.objs.length; i++) {
      const o = s.objs[i];
      // v0.31：永久洞穴庇护所已移除——旧档里的 cavehome 迁移成已塌实的山体石窟
      if (o.t === 'cavehome') {
        o.t = 'cave'; o.dug = true; o.avail = false;
        delete o.dur; delete o.maxDur; delete o.warned;
      }
      // v0.35：可无限挖矿的山体矿脉已移除——旧档里的 quarry 就地改成一次性普通岩石
      if (o.t === 'quarry') { o.t = 'rock'; o.avail = true; o.regrow = 0; delete o.infinite; }
      // v0.35：普通岩石改为一次性，旧档里正在等待刷新的空岩石永久保持采空
      if (o.t === 'rock' && o.regrow) o.regrow = 0;
      // 旧档陨石岩补齐可挖层数
      if (o.t === 'meteorite') {
        if (!(o.hits > 0)) o.hits = (o.avail === false) ? 0 : METEOR_ROCK_HITS;
        if (!(o.maxHits > 0)) o.maxHits = METEOR_ROCK_HITS;
      }
      if (SHELTERS[o.t]) ensureShelterFields(o);
      // v0.29：木箱储物 & 开盖动画字段兼容
      if (o.t === 'chest') { if (!o.store || typeof o.store !== 'object') o.store = {}; }
      // v0.38：老秦营地 / 雨水收集器字段兼容
      if (o.t === 'npc_camp') { if (!o.npc) o.npc = 'qin'; for (const k of ['talkDay', 'tradeDay', 'askDay', 'feedDay', 'talkCount', 'quest', 'qinStep', 'qinTaskDay']) if (typeof o[k] !== 'number') o[k] = 0; if (typeof o.askAt !== 'number' || !isFinite(o.askAt)) o.askAt = -9999; o.qinStep = clamp(o.qinStep || 0, 0, QIN_TASKS.length); }
      if (o.t === 'raincatcher' && !(o.water >= 0)) o.water = 0;
      if (o.t === 'salt_filter' && !(o.water >= 0)) o.water = 0;
      if (o.t === 'camp_lamp' && o.lit === undefined) o.lit = true;
      if (o.t === 'dryingrack' && !Array.isArray(o.slots)) o.slots = [];
      if (o.t === 'boss') { if (!(o.maxHp > 0)) o.maxHp = BOSS_DEF.maxHp; if (!(o.hp >= 0)) o.hp = o.maxHp; if (typeof o.attackCd !== 'number') o.attackCd = 1.2; if (typeof o.windup !== 'number') o.windup = 0; if (typeof o.moveIdx !== 'number') o.moveIdx = -1; if (typeof o.aggro !== 'boolean') o.aggro = false; }
      if (WILD_ANIMALS[o.t]) { ensureAnimalState(o); o.windup = 0; o.windupTotal = 0; o.moveIdx = -1; }
      delete o._open;
    }
    if (s.weather && typeof s.weather === 'object') s.weather = s.weather; else s.weather = { type: 'clear', day: 1 };
    if (!s.flags || typeof s.flags !== 'object') s.flags = {};
    if (s.cacheTotal === undefined) s.cacheTotal = s.objs.reduce((n, o) => n + (o.t === 'cache' ? 1 : 0), 0);
    if (s.wind === undefined || s.wind === null) s.wind = 1;
    s.wind = Math.max(0, Math.min(3, s.wind | 0));
    delete s.fogT;
    s.showMap = (s.showMap === undefined) ? (s.size >= 300) : !!s.showMap; s.paused = false; s.speed = 1;
    if (s.player) {
      s.player.action = null; s.player.strike = null; s.player.hasTorch = false; s.player.runMode = !!s.player.runMode;
      if (s.player.gender !== 'f') s.player.gender = (s.cfg && s.cfg.gender === 'f') ? 'f' : 'm';
      if (typeof s.player.stamina !== 'number' || !isFinite(s.player.stamina)) s.player.stamina = 100;
      s.player.stamina = clamp(s.player.stamina, 0, 100);
      s.player.dodge = null; s.player.dodgeCd = 0; s.player.dodgeT = 0;
    s.player.guard = false; s.player.guardT = 0; s.player.staminaDelay = 0; s.player.counterT = 0;   // v0.39：格挡 / 完美招架 / 精力恢复延迟
    }
    if (!Array.isArray(s.respawns)) s.respawns = [];
    s.respawns = s.respawns.filter(r => r && r.t !== 'rock' && r.t !== 'quarry');
    /* v0.35：陨石事件状态兼容旧存档 */
    const md = defaultMeteorState();
    if (!s.meteor || typeof s.meteor !== 'object') s.meteor = md;
    else { for (const k in md) if (typeof s.meteor[k] !== 'number' || !isFinite(s.meteor[k])) s.meteor[k] = md[k]; }
    /* v0.41：预警中的陨石随存档保留——读档 / 刷新 / 切后台不再把落下来的陨石消掉 */
    s.meteors = Array.isArray(s.meteors) ? s.meteors.filter(m => m && isFinite(m.x) && isFinite(m.y) && isFinite(m.tx) && isFinite(m.ty) && isFinite(m.t) && isFinite(m.dur))
      .map(m => ({ x: +m.x, y: +m.y, tx: +m.tx, ty: +m.ty, t: +m.t, dur: +m.dur > 0 ? +m.dur : METEOR_WARN_SEC, camp: !!m.camp })) : [];
    s.meteorFx = [];
    if (!s.beast || typeof s.beast !== 'object') s.beast = { prob: BEAST_START_CHANCE, timer: 0, nightId: 0, attacks: 0, misses: 0, last: null, nightAttacks: 0, calmUntil: 0 };
    if (!(s.beast.prob > 0 && s.beast.prob <= 1)) s.beast.prob = BEAST_START_CHANCE;
    if (!(s.beast.timer >= 0)) s.beast.timer = 0;
    if (s.beast.nightId === undefined) s.beast.nightId = 0;
    if (s.beast.attacks === undefined) s.beast.attacks = 0;
    if (s.beast.misses === undefined) s.beast.misses = 0;
    if (s.beast.last === undefined) s.beast.last = null;
    if (s.beast.nightAttacks === undefined) s.beast.nightAttacks = 0;
    if (!(s.beast.calmUntil >= 0)) s.beast.calmUntil = 0;
    s.beastFx = null;
    s.floats = [];       // v0.29：浮动伤害数字不存档
    /* v0.33：人性 / 野性值与野人袭击状态兼容旧存档 */
    s.wild = clamp(typeof s.wild === 'number' && isFinite(s.wild) ? s.wild : 0, 0, 100);
    const rd = defaultRaidState();
    if (!s.raid || typeof s.raid !== 'object') s.raid = rd;
    else {
      for (const k in rd) if (typeof s.raid[k] !== typeof rd[k] || (typeof rd[k] === 'number' && !isFinite(s.raid[k]))) s.raid[k] = rd[k];
    }
    if (!Array.isArray(s.raiders)) s.raiders = [];
    s.raiders = s.raiders.filter(r => r && typeof r === 'object' && typeof r.x === 'number' && typeof r.y === 'number');
    for (const r of s.raiders) {
      if (!(r.maxHp > 0)) r.maxHp = r.elite ? RAIDER_ELITE.hp : RAIDER_BASE.hp;
      if (!(r.hp >= 0)) r.hp = r.maxHp;
      if (!r.gender) r.gender = r.elite ? (s.player && s.player.gender === 'f' ? 'm' : 'f') : 'm';
      if (!r.name) r.name = r.elite ? (r.gender === 'f' ? '精英女野人' : '精英男野人') : '野人';
      if (!(r.dmg > 0)) r.dmg = r.elite ? RAIDER_ELITE.dmg : RAIDER_BASE.dmg;
      if (!(r.speed > 0)) r.speed = r.elite ? RAIDER_ELITE.speed : RAIDER_BASE.speed;
      if (!(r.reach > 0)) r.reach = r.elite ? RAIDER_ELITE.reach : RAIDER_BASE.reach;
      if (!(r.radius > 0)) r.radius = r.elite ? RAIDER_ELITE.radius : RAIDER_BASE.radius;
      if (typeof r.attackCd !== 'number') r.attackCd = 0.5;
      if (typeof r.windup !== 'number') r.windup = 0;
      if (typeof r.stagger !== 'number') r.stagger = 0;
      if (typeof r.anim !== 'number') r.anim = 0;
      if (r.dirv === undefined) r.dirv = 0;
      if (!r.face) r.face = 1;
      if (!r.role) r.role = r.elite ? 'elite' : 'normal';
      if (!(r.atkCdBase > 0)) r.atkCdBase = r.elite ? RAIDER_ELITE.attackCd : RAIDER_BASE.attackCd;
      if (!(r.windupBase > 0)) r.windupBase = r.elite ? RAIDER_ELITE.windup : RAIDER_BASE.windup;
    }
    /* v0.38：人性试炼 / 野性狂暴计时兼容 */
    if (typeof s.feralSurgeUntil !== 'number' || !isFinite(s.feralSurgeUntil)) s.feralSurgeUntil = 0;
    if (typeof s.trialNext !== 'number' || !isFinite(s.trialNext)) s.trialNext = (s.gm || 0) + 1440;
    s._trialOpen = false;
    /* v0.29 背包上限 20 格：旧存档如果已经带了超过 20 种物品，不强行删物品，只是补新种类前必须先腾格子 */
    /* v0.21 属性与武器兼容旧存档：旧档没有这些字段就从初始值补起 */
    s.attrs = normalizeAttrs(s.attrs);
    if (!s.attrMilestone || typeof s.attrMilestone !== 'object') s.attrMilestone = {};
    if (!s.weapon || !WEAPONS[s.weapon]) s.weapon = null;
    s.daySec = (+s.daySec > 0) ? +s.daySec : ((s.cfg && +s.cfg.daySec > 0) ? +s.cfg.daySec : 240);
    if (s.cfg) s.cfg.daySec = s.daySec;
    s.target = null;
    s.shore = null;
    if (!Array.isArray(s.groves)) s.groves = [];
    if (!Array.isArray(s.pinned)) s.pinned = [];
    if (!s.polished || typeof s.polished !== 'object') s.polished = {};
    // 挑战词条统一规整为完整对象（含 id / n / flags），防止读档把对象当字符串查表清空
    s.challenge = challengeObj((s.challenge && typeof s.challenge === 'object' && CHALLENGES[s.challenge.id]) ? s.challenge.id : (typeof s.challenge === 'string' && CHALLENGES[s.challenge] ? s.challenge : 'none'));
    s.shortRun = !!s.shortRun;
    if (s.shortRun && s.cfg) s.rescueDay = (s.rescueDay && s.rescueDay <= 7) ? s.rescueDay : 7;
    s._mapEnc = typeof mapEnc === 'string' ? mapEnc : null;
    rebuildWorldIndex(s);   // 建空间桶 / 营火与庇护所索引 / 找回中央巨榕引用
    return s;
  } catch (e) {
    LAST_LOAD_ERROR = 'corrupt';
    if (typeof console !== 'undefined' && console.warn) console.warn('[save] 存档读取失败：', e && e.message);
    return null;
  }
}
function loadGame() { return loadFromText(saveSnapshot()); }
function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { } }

/* ---------- 存档导出 / 导入（v0.42） ----------
 * 自动存档失败时提示玩家「可先导出」，以前却没有导出入口；
 * 现在主菜单可以把存档存成 JSON 文件、也能从文件读回来（换浏览器 / 重装不丢进度）。 */
function exportSaveText() {
  const txt = saveSnapshot();
  if (!txt) return null;
  try {
    const o = JSON.parse(txt);
    if (!o || typeof o !== 'object' || !(o.size > 0) || !o.map || !o.player) return null;
  } catch (e) { return null; }
  return txt;
}
function exportSaveFile() {
  const txt = exportSaveText();
  if (!txt) { if (typeof toast === 'function') toast('当前没有可导出的存档。', 'warn'); return false; }
  try {
    const blob = new Blob([txt], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = '荒岛求生-存档-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => { try { URL.revokeObjectURL(url); } catch (e) { } }, 1000);
    if (typeof toast === 'function') toast('存档已导出为 JSON 文件，请妥善保存。', 'good');
    return true;
  } catch (e) {
    if (typeof toast === 'function') toast('导出失败：浏览器不支持下载文件。', 'warn');
    return false;
  }
}
/* 先把候选存档放进去试读一遍，成功才留下；失败自动回滚到原存档，绝不把旧进度弄丢。 */
function importSaveText(txt) {
  if (typeof txt !== 'string' || txt.length > 12 * 1024 * 1024) return { ok: false, reason: '文件内容不是存档，或文件过大' };
  let parsed;
  try { parsed = JSON.parse(txt); } catch (e) { return { ok: false, reason: '文件不是有效的 JSON 存档' }; }
  if (!parsed || typeof parsed !== 'object' || !(parsed.size >= 100 && parsed.size <= 2000) || !parsed.map || !parsed.player) {
    return { ok: false, reason: '这不像是《荒岛求生》的存档文件' };
  }
  const prev = saveSnapshot();
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(parsed)); }
  catch (e) { return { ok: false, reason: '浏览器本地存储不可用' }; }
  const s = loadFromText(JSON.stringify(parsed));
  if (!s) {
    try { if (prev) localStorage.setItem(SAVE_KEY, prev); else clearSave(); } catch (e) { }
    return { ok: false, reason: '存档已损坏或版本不兼容，已保留原来的存档' };
  }
  return { ok: true, state: s };
}