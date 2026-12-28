/* =========================================================
 * 庇护所与风灾系统（v0.19）
 *   - 风灾：G.wind = 0/1/2/3（无风 / 小风 / 中风 / 大风），每天 0 点按天气重掷；
 *   - 风损按「游戏分钟」全局结算（与玩家在不在附近无关）：风越大、庇护所等级越低掉得越多；
 *   - 等级越高抗风越强、能被伤到的风力门槛也越高：小风只磨 Lv1–2，中风才碰 Lv3，大风才碰 Lv4；
 *   - 庇护所耐久归零 / 玩家按 X 主动拆除 → 原地留下「废墟」（ruin），按 F 回收部分材料；
 *   - 不支持往旧庇护所上堆材料升级：高级庇护所直接按完整配方另起一座。
 * ========================================================= */

function isShelterType(t) { return !!SHELTERS[t]; }
/* 给新建 / 旧存档的庇护所补上耐久字段；旧版 bamboo 窝棚迁移成独立类型 bamboohut */
function ensureShelterFields(o) {
  if (o.t === 'shelter' && o.bamboo) { o.t = 'bamboohut'; delete o.bamboo; }
  const info = SHELTERS[o.t];
  if (!info) return;
  if (!(o.maxDur > 0) || o.maxDur === Infinity) o.maxDur = info.dur;
  if (!(o.dur >= 0)) o.dur = o.maxDur;
  if (o.dur > o.maxDur) o.dur = o.maxDur;
  if (!o.warned) o.warned = 0;
}
function makeShelterObj(type, id, x, y) {
  const info = SHELTERS[type];
  return { id, t: type, x, y, avail: true, regrow: 0, dur: info.dur, maxDur: info.dur, warned: 0 };
}

/* ---------- 风 ---------- */
function rollWind(w, day) {
  const r = hash2(day, 517, (G && G.seedInt) || 1);
  if (w === 'storm') return 3;
  if (w === 'rain') return r < 0.62 ? 3 : 2;
  if (w === 'cloud') return r < 0.32 ? 0 : (r < 0.82 ? 1 : 2);
  // 晴天：约 55% 无风，35% 小风，10% 中风（平时叶子完全静止，起风才会摆）
  return r < 0.55 ? 0 : (r < 0.90 ? 1 : 2);
}
function windName(w) { return WIND_NAMES[clamp(Math.round(w || 0), 0, 3)]; }
/* 当前风损倍率（暴风雨 / 雨天会额外放大一点） */
function windWeatherMul() {
  const wx = G && G.weather ? G.weather.type : 'clear';
  return wx === 'storm' ? 1.25 : wx === 'rain' ? 1.1 : 1;
}
/* 当前 1 游戏小时对某级庇护所造成的基础伤害（未乘 resist） */
function baseWindDmgPerHour(wind, wx) {
  const b = WIND_DMG_PER_HR[clamp(wind | 0, 0, 3)];
  if (!b) return 0;
  const m = wx === 'storm' ? 1.25 : wx === 'rain' ? 1.1 : 1;
  return b * m;
}

/* ---------- 风损结算 ---------- */
function tickShelterWeather(dg) {
  if (!G || !(dg > 0)) return;
  const wind = clamp(G.wind || 0, 0, 3);
  const wx = G.weather ? G.weather.type : 'clear';
  const base = baseWindDmgPerHour(wind, wx);
  for (const o of (G._shelterObjs || G.objs).slice()) {
    const info = SHELTERS[o.t];
    if (!info) continue;
    ensureShelterFields(o);
    if (!isFinite(o.maxDur)) continue;
    if (base > 0 && wind >= info.minWind) {
      const dmg = base * info.resist * (dg / 60);
      o.dur = Math.max(0, o.dur - dmg);
      const frac = o.dur / o.maxDur;
      if (frac <= 0.25 && o.warned < 2) {
        o.warned = 2;
        toast(`你的${info.n}快撑不住了（耐久 ${Math.ceil(o.dur)}/${o.maxDur}）！赶紧拆掉回收材料，或换更结实的庇护所。`, 'warn');
      } else if (frac <= 0.5 && o.warned < 1) {
        o.warned = 1;
        toast(`${windName(wind)}正在磨损你的${info.n}（耐久 ${Math.ceil(o.dur)}/${o.maxDur}），大风天它还会继续掉耐久。`, 'warn');
      }
      if (o.dur <= 0.0001) { destroyShelter(o, 'wind'); continue; }
    }
  }
}

/* ---------- 倒塌 / 拆除 → 废墟与材料返还 ---------- */
function shelterLoot(type, ratio) {
  const info = SHELTERS[type], loot = {};
  if (!info || !info.mats) return loot;
  for (const k in info.mats) {
    const n = Math.max(1, Math.floor(info.mats[k] * ratio));
    if (n > 0) loot[k] = n;
  }
  return loot;
}
function lootText(loot) {
  const arr = [];
  for (const k in (loot || {})) {
    const it = ITEMS[k];
    arr.push(`${it ? it.n : k}×${loot[k]}`);
  }
  return arr.length ? arr.join('、') : '什么都没有';
}
function destroyShelter(o, cause, byName) {
  const info = SHELTERS[o.t];
  if (!info || o.t === 'ruin') return false;
  const ratio = cause === 'demolish' ? 0.6 : 0.45;
  const loot = shelterLoot(o.t, ratio);
  const x = o.x, y = o.y, nm = info.n;
  removeObj(o);
  if (Object.keys(loot).length) {
    addObj('ruin', x, y, { loot, fromT: o.t, avail: true, regrow: 0 });
  }
  if (cause === 'demolish') {
    toast(`你拆掉了${nm}，还能用的材料堆在原地——按 F 回收（可得 ${lootText(loot)}）。`, 'good');
  } else if (cause === 'beast') {
    toast(`${nm}被${byName || '野兽'}撞塌了！废墟里还能捡回：${lootText(loot)}（按 F 回收）。`, 'warn');
  } else if (cause === 'raider') {
    toast(`${nm}被野人砸塌了！废墟里还能捡回：${lootText(loot)}（按 F 回收）。`, 'warn');
  } else if (cause === 'meteor') {
    toast(`${nm}被陨石砸塌了！废墟里还能捡回：${lootText(loot)}（按 F 回收）。`, 'warn');
  } else {
    toast(`${nm}被大风撕碎了！废墟里还能捡回：${lootText(loot)}（按 F 回收）。`, 'warn');
  }
  return true;
}
/* X 键：拆除面前的玩家自建庇护所 */
function tryDemolish() {
  if (!G || G.over || G.paused || G.player.action) return;
  const o = G.target;
  if (o && o.t === 'chest') {
    if (chestUsed(o.store || {}) > 0) { toast('木箱里还有东西，先把它们取出来再拆。', 'warn'); return; }
    if (bagMaxCanTake('wood', 3) < 3) { bagFullNotify(itemWt('wood') > carryCap() - bagWeight() + 1e-6 && ((G.inv.wood || 0) > 0 || bagUsed() < BAG_CAP) ? 'weight' : 'slot'); return; }
    removeObj(o); give('wood', 3);
    if (typeof sfx === 'function') sfx('build');
    toast('拆掉了木箱，回收 3 份木材。', 'good');
    return;
  }
  if (!o || !SHELTERS[o.t]) { toast('面前没有可以拆除的庇护所。', 'warn'); return; }
  if (destroyShelter(o, 'demolish') && typeof sfx === 'function') sfx('build');
}
/* 回收废墟：背包放不下全部材料时先不拆废墟，避免材料凭空消失 */
function salvageRuin(o) {
  const loot = o.loot || {};
  const ids = [];
  for (const k in loot) if ((loot[k] | 0) > 0 && ITEMS[k]) ids.push(k);
  if (ids.length && !bagFitAfter(null, loot).ok) { bagFullNotify(); return; }
  const arr = [];
  for (const k in loot) {
    const n = loot[k] | 0;
    if (n > 0 && ITEMS[k]) { give(k, n); arr.push(`${ITEMS[k].n}×${n}`); }
  }
  removeObj(o);
  if (arr.length) { if (typeof sfx === 'function') sfx('pickup'); toast(`从废墟里回收了：${arr.join('、')}。`, 'good'); }
  else toast('废墟里已经没什么能用的了。');
}

/* ---------- 悬停 / HUD 用的状态文字 ---------- */
function shelterDurText(o) {
  const info = SHELTERS[o.t];
  if (!info) return '';
  ensureShelterFields(o);
  const pct = Math.max(0, Math.min(100, Math.round(o.dur / o.maxDur * 100)));
  return `Lv.${info.lv} ${info.n} · 耐久 ${Math.ceil(o.dur)}/${o.maxDur}（${pct}%）· 抗风${info.lv <= 2 ? '较弱' : info.lv === 3 ? '中等' : '极强'}`;
}
function ruinLootText(o) { return '可回收：' + lootText(o.loot); }