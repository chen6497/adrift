/* 游戏内 HUD：状态条 / 环境信息 / 物品栏 / 提示 / 刻日 */
/* =========================================================
 * HUD
 * ========================================================= */
/* v0.23：左右上角状态栏随窗口大小等比缩放 + 显隐开关 */
let HUD_SCALE = 1;
const HUD_BARS_OFF_KEY = 'adrift_hud_bars_off';
let hudBarsHidden = false;
function syncHudScale() {
  // 以 1280×800 为基准，宽高同时参与；限制上下限避免小窗看不清 / 大屏大到离谱
  const s = clamp(Math.min(window.innerWidth / 1280, window.innerHeight / 800), 0.62, 1.55);
  HUD_SCALE = s;
  document.documentElement.style.setProperty('--hud-s', s.toFixed(3));
}
function applyHudBars() {
  const h = $('hud'); if (h) h.classList.toggle('bars-off', hudBarsHidden);
  const b = $('hbBars');
  if (b) { b.textContent = hudBarsHidden ? '显示状态栏 H' : '隐藏状态栏 H'; b.classList.toggle('on', hudBarsHidden); }
}
function initHudBars() {
  try { hudBarsHidden = localStorage.getItem(HUD_BARS_OFF_KEY) === '1'; } catch (e) { hudBarsHidden = false; }
  syncHudScale();
  applyHudBars();
}
function toggleStatusBars() {
  hudBarsHidden = !hudBarsHidden;
  try { localStorage.setItem(HUD_BARS_OFF_KEY, hudBarsHidden ? '1' : '0'); } catch (e) { }
  applyHudBars();
}

const STAT_DEFS = [
  ['hp', '生命', '#e05a4f', 0], ['hunger', '饱食', '#e0a04f', 0], ['thirst', '水分', '#4fa3e0', 0],
  ['sta', '精力', '#ffcf5a', 0],   // v0.39：精力是战斗核心（翻滚 / 格挡 / 出拳），常显为主状态
  ['san', '精神', '#b07fe0', 0], ['humanity', '人性', '#d8b45a', 0], ['wild', '野性', '#c0453a', 0],
  ['temp', '体温', '#ffd27f', 1], ['wet', '潮湿', '#7fbfd9', 1], ['weight', '负重', '#d9a84f', 1]
];
const HUD_FULL_STATS_KEY = 'adrift_hud_full_stats';
let hudFullStats = false;
function applyHudStatsMode() {
  for (const [k, , , minor] of STAT_DEFS) {
    if (!minor) continue;
    const row = $('st_' + k) && $('st_' + k).closest('.stat');
    if (row) row.classList.toggle('hidden', !hudFullStats);
  }
  const b = $('statMore'); if (b) b.textContent = hudFullStats ? '收起' : '展开';
}
function toggleHudStatsMode() {
  hudFullStats = !hudFullStats;
  try { localStorage.setItem(HUD_FULL_STATS_KEY, hudFullStats ? '1' : '0'); } catch (e) { }
  applyHudStatsMode();
  if (G) updateHUD(true);
}
function buildStatsDom() {
  const box = $('stats'); if (!box) return;
  try { hudFullStats = localStorage.getItem(HUD_FULL_STATS_KEY) === '1'; } catch (e) { hudFullStats = false; }
  box.innerHTML = '';
  for (const [k, name, col, minor] of STAT_DEFS) {
    const row = document.createElement('div'); row.className = 'stat' + (minor ? ' minor' : '');
    row.innerHTML = `<span class="lb">${name}</span><span class="bar"><i id="st_${k}" style="background:${col}"></i></span><span class="vl" id="sv_${k}"></span>`;
    box.appendChild(row);
  }
  const tags = document.createElement('div'); tags.id = 'statusTags'; box.appendChild(tags);
  const tools = document.createElement('div'); tools.id = 'statTools';
  tools.innerHTML = `<span id="statMinorLine" title="点击展开/收起体温、潮湿与负重">体温 — · 潮湿 — · 负重 —</span><button id="statMore" title="展开 / 收起次要状态条">更多</button>`;
  box.appendChild(tools);
  $('statMinorLine').onclick = toggleHudStatsMode;
  $('statMore').onclick = toggleHudStatsMode;
  applyHudStatsMode();
}

const ITEM_ORDER = Object.keys(ITEMS);
/* v0.43 快捷栏减压：背包里点 ☆ 锁定的物品优先占前排（最多 10 种）；
 * 未锁定的按「食物/药品 → 工具 → 材料」自动排，常用烤鱼、急救包不再被树枝石块挤下去。 */
function hotbarIds() {
  const owned = Object.keys(G.inv || {}).filter(id => (G.inv[id] || 0) > 0 && ITEMS[id]);
  const pinned = Array.isArray(G.pinned) ? G.pinned : [];
  const out = [];
  for (const id of pinned) if (owned.includes(id) && out.indexOf(id) < 0 && out.length < 10) out.push(id);
  const rank = id => { const k = ITEMS[id] && ITEMS[id].k; return k === 'food' || k === 'med' ? 0 : k === 'tool' ? 1 : 2; };
  const rest = owned.filter(id => out.indexOf(id) < 0)
    .sort((a, b) => (rank(a) - rank(b)) || (ITEM_ORDER.indexOf(a) - ITEM_ORDER.indexOf(b)));
  for (const id of rest) if (out.length < 10) out.push(id);
  return out;
}
function togglePinItem(id) {
  if (!G || !ITEMS[id]) return;
  if (!Array.isArray(G.pinned)) G.pinned = [];
  const i = G.pinned.indexOf(id);
  if (i >= 0) G.pinned.splice(i, 1);
  else if (G.pinned.length >= 10) { toast('快捷栏最多锁定 10 种，先取消一个星标再锁新的。', 'warn'); return; }
  else G.pinned.push(id);
  G.dirtyHud = true;
  buildHotbar();
  if (typeof renderBag === 'function' && typeof panelOpen === 'function' && panelOpen('bagPanel')) renderBag();
}
function buildHotbar() {
  const hb = $('hotbar'); hb.innerHTML = '';
  const ids = hotbarIds();
  for (let i = 0; i < 10; i++) {
    const id = ids[i];
    const d = document.createElement('div');
    d.className = 'slot' + (id ? '' : ' empty') + (id && PASSIVE[id] ? '' : '');
    const key = i < 9 ? (i + 1) : 0;
    if (id) {
      const it = ITEMS[id];
      const pinned = Array.isArray(G.pinned) && G.pinned.indexOf(id) >= 0;
      d.innerHTML = `<span class="key">${key}</span><span class="ic">${it.ic}</span><span class="nm">${it.n}</span><span class="ct">${G.inv[id]}</span>${pinned ? '<span class="pin">★</span>' : ''}${PASSIVE[id] ? '<span class="eq">装备</span>' : ''}`;
      d.dataset.tipN = it.n; d.dataset.tipD = (it.d || '') + `（单重 ${(it.wt || 0).toFixed(2)} kg，这格共 ${((it.wt || 0) * G.inv[id]).toFixed(1)} kg）` + (pinned ? '（已★锁定快捷栏）' : '') + (PASSIVE[id] ? '（装备后生效）' : ''); d.dataset.tipIc = it.ic;
      d.onclick = () => useItem(id);
    } else {
      d.innerHTML = `<span class="key">${key}</span>`;
    }
    hb.appendChild(d);
  }
  hotSig = JSON.stringify(G.inv) + '|' + (G.pinned || []).join(',') + '|' + ids.length + '|' + bagWeight().toFixed(2) + '|' + carryCap().toFixed(1);
  // v0.29：背包 20 格角标（超过 10 种的物品在背包面板 B 里查看 / 使用）；v0.36 附带负重
  const bm = $('bagMeter');
  if (bm) {
    const used = bagUsed(), w = bagWeight(), cap = carryCap();
    bm.textContent = `🎒 ${used}/${BAG_CAP} 格 · ${w.toFixed(1)}/${cap.toFixed(1)} kg · B`;
    bm.classList.toggle('full', used >= BAG_CAP || w >= cap - 0.01);
    bm.title = w >= cap - 0.01 ? '负重已满：一步也走不动！打开背包丢掉或存起一些东西' : '打开背包（B）';
  }
}

function tallyStr(n) {
  if (n <= 0) return '（还没有）';
  const full = Math.floor(n / 5), rem = n % 5;
  return '正'.repeat(full) + (rem ? '一二三四'[rem - 1] : '');
}
function periodOf(hour) {
  if (hour < 5) return '深夜';
  if (hour < 7) return '清晨';
  if (hour < 11) return '上午';
  if (hour < 13) return '正午';
  if (hour < 17) return '下午';
  if (hour < 19) return '黄昏';
  if (hour < 22) return '夜晚';
  return '深夜';
}

// v0.43：HUD 目标与左侧生存指引完全共用同一套阶段目标，不再各说各话
function currentExploreGoal() {
  if (!G) return '';
  return (typeof findGuideStep === 'function') ? findGuideStep().title : '';
}

function updateHUD(force) {
  if (!G) return;
  const p = G.player;
  const setBar = (k, pct, txt) => {
    const el = $('st_' + k); if (!el) return;
    el.style.width = clamp(pct, 0, 100) + '%';
    $('sv_' + k).textContent = txt;
  };
  setBar('hp', p.hp, Math.round(p.hp));
  setBar('hunger', p.hunger, Math.round(p.hunger));
  setBar('thirst', p.thirst, Math.round(p.thirst));
  const staNow = (typeof ensureStamina === 'function') ? ensureStamina() : (p.stamina === undefined ? 100 : p.stamina);
  setBar('sta', staNow, Math.round(staNow));
  const staEl = $('st_sta'); if (staEl) staEl.classList.toggle('low', staNow < 25);
  const sanCapNow = typeof wildSanCap === 'function' ? wildSanCap() : 100;
  setBar('san', p.san, sanCapNow < 100 ? `${Math.round(p.san)}/${sanCapNow}` : Math.round(p.san));
  setBar('temp', (p.temp - 32) / (42 - 32) * 100, p.temp.toFixed(1) + '°');
  setBar('wet', p.wet, Math.round(p.wet) + '%');
  const wildNow = typeof ensureWild === 'function' ? ensureWild() : 0;
  setBar('humanity', 100 - wildNow, Math.round(100 - wildNow));
  setBar('wild', wildNow, Math.round(wildNow));
  const wNow = bagWeight(), wCap = carryCap(), wRatio = wCap > 0 ? wNow / wCap : 1;
  setBar('weight', wRatio * 100, `${wNow.toFixed(1)}/${wCap.toFixed(0)}`);
  const wbEl = $('st_weight');
  if (wbEl) wbEl.style.background = wRatio >= 1 - 1e-6 ? '#d04a3f' : wRatio >= 0.75 ? '#e08a4f' : '#d9a84f';
  // v0.39 精简模式下的次要状态摘要行（体温/潮湿/负重；精力已升为主状态条）
  const ml = $('statMinorLine');
  if (ml) {
    ml.textContent = `体温 ${p.temp < 35 ? '⚠ ' : ''}${p.temp.toFixed(1)}° · 潮湿 ${Math.round(p.wet)}% · 负重 ${Math.round(wRatio * 100)}%`;
    ml.classList.toggle('warn', p.temp < 35 || p.temp > 38.5 || p.wet >= 70 || wRatio >= 0.75);
  }

  // 状态标签（v0.38：警报置顶，最多显示 5 条，避免刷屏遮视野）
  const topTags = [], tags = [];
  if (wRatio >= 1 - 1e-6) topTags.push('<span class="tag" style="border-color:#c94a4a;color:#ff9e94">⚖ 负重已满 · 动不了！丢掉或存起物品</span>');
  if (typeof hasActiveRaid === 'function' && hasActiveRaid()) {
    const ra = G.raiders.filter(r => !r.dead);
    const ec = ra.filter(r => r.elite).length;
    topTags.push(`<span class="tag">⚔ 野人袭击！剩 ${ra.length}${ec ? '（精英 ' + ec + '）' : ''}</span>`);
  }
  const nearFire = nearLitFire(p.x, p.y, 3.4), shel = nearShelter(p.x, p.y, 3.2);
  let shelKind = '';
  if (shel) {
    for (const o of (G._shelterObjs || G.objs || [])) {
      if (o && SHELTERS[o.t] && Math.hypot(o.x + 0.5 - p.x, o.y + 0.5 - p.y) <= 3.2) { shelKind = o.t; break; }
    }
  }
  if (typeof isBeastNightNow === 'function' && isBeastNightNow() && !nearFire && !(typeof beastNightIdOf === 'function' && beastNightIdOf(G.gm) === 2)) {
    const bp = Math.round((G.beast && G.beast.prob ? G.beast.prob : BEAST_START_CHANCE) * 100);
    topTags.push(`<span class="tag">夜·无火 · 野兽 ${bp}%</span>`);
  }
  if (wRatio >= 0.75 && wRatio < 1 - 1e-6) tags.push(`<span class="tag">⚖ 负重 ${Math.round(wRatio * 100)}%（移速 ${Math.round(carrySpeedMul() * 100)}%）</span>`);
  else if (wRatio > 0.25) tags.push(`<span class="tag info">负重 ${Math.round(wRatio * 100)}%（移速 ${Math.round(carrySpeedMul() * 100)}%）</span>`);
  const goal = currentExploreGoal();
  if (goal) tags.push(`<span class="tag info">目标：${goal}</span>`);
  if (p.runMode) tags.push('<span class="tag info">跑步模式</span>');
  if (p.guard) tags.push('<span class="tag ok">格挡中（Z 松开卸防）</span>');
  else if (p.counterT > 0) tags.push('<span class="tag ok">反击窗口！按 F / J 追加伤害</span>');
  if (p.sick) tags.push('<span class="tag">生病</span>');
  if (p.poison) tags.push('<span class="tag">蛇毒</span>');
  if (p.temp < 35) {
    const sec = (typeof coldSecondsLeft === 'function') ? coldSecondsLeft(p, G._felt === undefined ? 10 : G._felt) : 0;
    tags.push(`<span class="tag" style="border-color:#d0504a;color:#ff9e94">失温${sec > 0 ? ` · 约 ${Math.ceil(sec)} 秒后危险！生火 / 进屋` : ' · 快生火或进屋'}</span>`);
  } else if (typeof G._coldSec === 'number' && G._coldSec > 0 && G._coldSec <= 45) {
    tags.push(`<span class="tag" style="border-color:#d0504a;color:#ffb0a6">⚠ 失温倒计时 ${Math.ceil(G._coldSec)} 秒 · 生火 / 进屋</span>`);
  }
  if (p.temp > 38.5) tags.push('<span class="tag">中暑</span>');
  const banyanNear = typeof nearGreatBanyan === 'function' && nearGreatBanyan(p.x, p.y, GREAT_BANYAN_RAIN_R);
  const hNow = hourOf(G), isRainNow = G.weather && (G.weather.type === 'rain' || G.weather.type === 'storm');
  if (nearFire) tags.push('<span class="tag ok">火堆取暖</span>');
  if (shel) tags.push('<span class="tag ok">庇护所避雨</span>');
  else if (banyanNear && isRainNow) tags.push('<span class="tag ok">巨榕树冠挡雨</span>');
  else if (banyanNear && hNow >= 8 && hNow < 17) tags.push('<span class="tag ok">巨榕树荫</span>');
  if (G.wind > 0) tags.push(`<span class="tag ${G.wind >= 2 ? '' : 'info'}">${windName(G.wind)}</span>`);
  if (typeof wildNow === 'number') {
    if (wildNow >= 75) tags.push('<span class="tag">野性失控（伤害+24% · 精神上限60）</span>');
    else if (wildNow >= 50) tags.push('<span class="tag">野性缠身（伤害+14% · 精神上限80）</span>');
    else if (wildNow >= 25) tags.push('<span class="tag">野性滋长（伤害+6%）</span>');
    else if (wildNow === 0) tags.push('<span class="tag ok">人性完整</span>');
  }
  if (nearFire && typeof isBeastNightNow === 'function' && isBeastNightNow()) tags.push('<span class="tag ok">火堆驱兽</span>');
  if ((G._shelterObjs || G.objs).some(o => SHELTERS[o.t] && o.maxDur && o.dur / o.maxDur <= 0.35)) tags.push('<span class="tag">庇护所耐久告急</span>');
  if (G.tideExposed && G.tidal && G.tidal[Math.floor(p.y) * G.size + Math.floor(p.x)]) tags.push('<span class="tag info">滩涂赶海</span>');
  const wx = G.weather.type;
  if (wx === 'rain' || wx === 'storm') tags.push('<span class="tag info">' + wxName[wx] + '</span>');
  if (G.weather && G.weather.streak === 'drought') tags.push('<span class="tag">☀ 干旱 · 水塘干涸、火更费柴</span>');
  if (G.weather && G.weather.streak === 'flood') tags.push('<span class="tag">🌧 山洪 · 塘水浑浊，生水易病</span>');
  if (G.challenge && G.challenge.id && G.challenge.id !== 'none') tags.push(`<span class="tag">⚑ ${G.challenge.n}</span>`);
  const allTags = topTags.concat(tags);
  $('statusTags').innerHTML = allTags.slice(0, 5).join('') + (allTags.length > 5 ? `<span class="tag info" title="还有 ${allTags.length - 5} 条次要状态">+${allTags.length - 5}</span>` : '');
  updateRunModeUI();

  // 时钟
  const day = dayOf(G), hour = hourOf(G), mins = G.gm % 1440;
  const cd = $('cDay'), ct = $('cTime'), cr = $('cRescue'), cw = $('cWx');
  if (G.cognition === 'exact') {
    cd.textContent = `第 ${day} 天`;
    ct.textContent = `时间 ${fmtHM(G.gm)}`;
  } else if (G.cognition === 'coarse') {
    cd.textContent = `刻痕：${tallyStr(G.tally)}`;
    ct.textContent = `时段 · ${periodOf(hour)}（记得按 R 刻日）`;
  } else {
    cd.textContent = `第 ？ 天`;
    const vis = !(wx === 'rain' || wx === 'storm');
    ct.textContent = !vis ? '看不出时辰' : (hour >= 20 || hour < 5 ? '漆黑一片' : `约莫 ${periodOf(hour)}`);
  }
  // 救援信息
  if (G.rescueDay > 0) {
    if (G.cognition === 'exact') {
      const left = (G.rescueDay - 1) * 1440 + 540 - G.gm;
      cr.textContent = left > 0 ? `救援：第 ${G.rescueDay} 天 09:00（还有 ${fmtDur(left)}）` : `救援日到了！`;
    } else if (G.cognition === 'coarse') {
      cr.textContent = `救援：大约第 ${G.rescueDay} 天前后`;
    } else {
      cr.textContent = `救援：不知道哪一天`;
    }
  } else cr.textContent = '永不救援 · 靠自己活下去';
  const ctide = $('cTide');
  if (ctide) ctide.textContent = `潮汐：${typeof tideName === 'function' ? tideName() : '—'}${G.tideExposed ? '（可赶海）' : ''}`;
  const cwp = $('cWeapon');
  if (cwp) {
    ensureAttrs();
    const w = currentWeapon();
    const wMulNow = (typeof wildCombatMul === 'function') ? wildCombatMul() : 1;
    cwp.textContent = `武器：${w.ic} ${w.n}（伤害约 ${Math.round(w.dmg * attrDamageMul() * wMulNow)} · 20% 效果拔群）`;
  }
  const crd = $('cRaid');
  if (crd && typeof nextRaidDay === 'function') {
    if (typeof hasActiveRaid === 'function' && hasActiveRaid()) {
      const ra = G.raiders.filter(r => !r.dead);
      crd.textContent = `野人袭击：第 ${G.raid.wave} 波 · 还剩 ${ra.length} 个`;
    } else {
      const nd = nextRaidDay(), left = nd - day;
      crd.textContent = `野人：第 ${nd} 天 17:00 来袭（${left <= 0 ? '今天黄昏' : left + ' 天后'}）`;
    }
  }
  const feltNow = (typeof feltTemperature === 'function') ? feltTemperature(p, hour, wx, nearFire, shel, shelKind, banyanNear) : Math.round(G._felt || 0);
  cw.textContent = `${wxName[wx]} · ${windName(G.wind || 0)} · 体感${Math.round(feltNow)}°C${shelKind ? '（屋内挡寒 +' + shelterWarmOf(shelKind) + '°）' : ''}`;

  // 提示
  const hint = $('hint');
  if (G.target && !p.action) {
    const info = actionInfo(G.target);
    const extra = ((G.target.t === 'campfire' || G.target.t === 'stove') && !G.target.lit && !(G.lighterFuel > 0) && !has('torch')) ? '（需火源：镁棒+引火物 / 燧石+干草 / 木材+树枝）' : '';
    const dem = SHELTERS[G.target.t] ? ' · <b>X</b> 拆除回收部分材料'
      : (G.target.t === 'chest' && chestUsed(G.target.store || {}) === 0 ? ' · <b>X</b> 拆掉木箱（回收 3 木材）' : '');
    const nightBeast = (SHELTERS[G.target.t] && typeof isBeastNightNow === 'function' && isBeastNightNow() && !shelterHasFire(G.target)) ? ' · 屋里没火，睡觉得防野兽撞门' : '';
    const fireCook = (G.target.t === 'campfire' || G.target.t === 'stove') ? ' · <b>G</b> 烤肉' : '';
    const upgTip = (SHELTERS[G.target.t] && SHELTER_UPGRADES[G.target.t]) ? ' · <b>Y</b> 原址升级' : (G.target.t === 'workbench' ? ' · <b>Y</b> 打磨武器' : '');
    const atkTip = (WILD_ANIMALS[G.target.t] || G.target.t === 'raider') ? ' · <b>J</b> 手击 · <b>K</b> 脚踢 · <b>Q</b> 换武器' : '';
    hint.innerHTML = `<b>F</b> ${info.label} · ${OBJ_DEF[G.target.t].n}${extra}${fireCook}${dem}${upgTip}${nightBeast}${atkTip}`;
  } else if (p.action) {
    hint.innerHTML = `正在 ${p.action.label}……`;
  } else if (wRatio >= 1 - 1e-6) {
    hint.innerHTML = `<b>⚖ 负重已满（${wNow.toFixed(1)}/${wCap.toFixed(1)} kg）——一步也走不动！</b> 按 <b>B</b> 打开背包丢弃物品，或把东西存进木箱${G.target ? ' · <b>F</b> 互动' : ''}`;
  } else {
    hint.innerHTML = `<b>WASD</b> 移动 · <b>F</b> 互动（火堆添柴）· <b>G</b> 烤肉 · <b>Y</b> 营地升级 · <b>J/K</b> 手击/脚踢 · <b>E</b> 翻滚 · <b>B</b> 背包 · <b>C</b> 制作 · <b>?</b> 全部键位`;
  }
  // 生存指引卡 + 陨石倒计时 + 精力/闪避冷却提示
  if (typeof updateGuideCard === 'function') updateGuideCard();
  if (typeof updateMeteorWarn === 'function') updateMeteorWarn();

  // 快捷栏
  const sig = JSON.stringify(G.inv) + '|' + (G.pinned || []).join(',') + '|' + Object.keys(G.inv).length + '|' + bagWeight().toFixed(2) + '|' + carryCap().toFixed(1);
  if (force || sig !== hotSig) buildHotbar();

  // 制作面板实时刷新
  if (!$('craftPanel').classList.contains('hidden')) {
    craftTimer += 0.1;
    if (craftTimer > 0.35) { craftTimer = 0; renderCraft(); }
  }
}

/* ---------- 陨石倒计时条（v0.38）---------- */
let meteorWarnSig = '';
function updateMeteorWarn() {
  const el = $('meteorWarn'); if (!el) return;
  const m = G && G.meteors && G.meteors[0];
  if (!m) {
    if (meteorWarnSig !== '') { meteorWarnSig = ''; el.classList.add('hidden'); el.innerHTML = ''; }
    return;
  }
  el.classList.remove('hidden');
  const left = Math.max(0, m.t), total = Math.max(0.01, m.dur || 7), prog = clamp(1 - left / total, 0, 1);
  const p = G.player; let tip = '', danger = false;
  if (p) {
    const d = Math.hypot(m.x - p.x, m.y - p.y);
    if (d < 5.2) { tip = ` · 距你 ${d.toFixed(1)} 格！快翻滚离开`; danger = true; }
    else tip = ` · 距你 ${Math.round(d)} 格`;
  }
  const sig = left.toFixed(1) + '|' + tip + '|' + (danger ? 1 : 0);
  if (sig === meteorWarnSig) return;
  meteorWarnSig = sig;
  el.innerHTML = `<b>☄️ 陨石落地 ${left.toFixed(1)}s</b>${tip}<div class="mBar"><i style="width:${(prog * 100).toFixed(0)}%"></i></div>`;
}

/* ---------- 刻日 ---------- */
function doTally() {
  if (!G || G.over) return;
  const d = dayOf(G);
  if (G.tallyDay === d) { toast('今天已经刻过了。'); return; }
  G.tally++; G.tallyDay = d;
  addWild(-1, '刻痕记事', { float: true });
  toast(`你在木签上郑重划下一道刻痕：已刻 ${G.tally} 天。刻痕提醒着你还是个人（野性 -1，但已经压不住多少冲动了）。`, 'good');
}
