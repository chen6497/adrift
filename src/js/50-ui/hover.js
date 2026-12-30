/* =========================================================
 * 悬停提示：鼠标指向场景物件 / 物品栏格子时，即时浮出名称
 *   - 场景物件：按绘制高度做椭圆命中，优先小物件（燧石 / 贝壳不会被身后的大树抢走）
 *   - 物品栏：data-tip-* 属性 → 名称 + 效果说明（替代浏览器自带 title 的延迟浮窗）
 *   - 悬停中的物件由 renderGame 在脚下画一圈暖光（见 scene.js 5b）
 * ========================================================= */
const HOVER = { on: false, mx: -999, my: -999, obj: null, key: '' };
let tipEl = null;

function initHover() {
  tipEl = $('tip');
  window.addEventListener('pointermove', e => { HOVER.mx = e.clientX; HOVER.my = e.clientY; HOVER.on = true; });
  window.addEventListener('pointerdown', e => { HOVER.mx = e.clientX; HOVER.my = e.clientY; HOVER.on = true; });
  document.addEventListener('pointerleave', () => { HOVER.on = false; HOVER.obj = null; hideTip(); });
  window.addEventListener('blur', () => { HOVER.on = false; HOVER.obj = null; hideTip(); });
}

function hideTip() {
  HOVER.key = '';
  if (tipEl && tipEl.className) { tipEl.className = ''; tipEl.innerHTML = ''; }
}

/* 物件状态小字：熟了 / 没熟 / 还晒着 / 火灭没灭……（没有就返回空串） */
function objSubLabel(o) {
  const p = G.player;
  if (o.t === 'chest') {
    const u = chestUsed(o.store || {});
    return u ? `存放中：${u}/${CHEST_CAP} 格物品 · 共 ${Object.values(o.store || {}).reduce((s, n) => s + (n || 0), 0)} 件` : '空木箱 · 可存 30 格物品';
  }
  if (o.t === 'campfire' || o.t === 'stove') {
    if (o.lit) return o.dying ? '火快灭了，得添柴' : '燃烧中';
    return (G.lighterFuel > 0 || has('torch')) ? '未点燃 · 可以生火' : '已熄灭 · 缺火源';
  }
  if (WILD_ANIMALS[o.t]) return animalSubLabel(o);
  if (o.t === 'boss') return o.hp > 0 ? bossSubLabel(o) : '潮脊巨兽已经倒下 · 甲缝里的海晶滤芯已取走';
  if (o.t === 'salt_filter') {
    const n = Math.floor(o.water || 0);
    return n >= 1 ? `已滤出 ${n} 杯淡水 · 按 F 收成竹杯清水` : '海晶滤芯正在渗水 · 约 1 小时滤出一杯';
  }
  if (o.t === 'dryingrack') {
    const sl = (o.slots || []).filter(Boolean), rd = dryingrackReadySlot(o);
    return sl.length ? `${sl.length}/3 条挂着 · ${rd >= 0 ? '有鱼风干好了，按 F 收' : '还在风干'}` : '空着 · 一次最多挂 3 条生鱼（2.5 小时风干）';
  }
  if (o.t === 'workbench') return `按 Y 打磨当前武器（+${WORKBENCH_POLISH_DMG} 伤害，每把限一次）· 在旁边制作多涨巧手`;
  if (o.t === 'camp_lamp') return o.lit === false ? '灯芯灭了 · 靠近按 F 用 1 份火绒重新点亮' : '夜里 4.5 格内安神驱蚊，体感 +1° · 按 F 拨亮灯芯';
  if (o.t === 'palm') return (!o.avail && o.regrow > G.gm) ? `约 ${fmtDur(o.regrow - G.gm)}后重新结果` : (o.avail ? '树上有椰子' : '');
  if (o.t === 'fish') return o.regrow > G.gm ? `鱼群受惊散开了 · 约 ${fmtDur(o.regrow - G.gm)}后聚群` : '';
  if (o.t === 'crop_potato' || o.t === 'crop_chili' || o.t === 'crop_garlic') return G.gm >= (o.growAt || 0) ? '已成熟，可以收获' : '还在生长';
  if (o.t === 'saltpan') return o.ready ? '盐已析出，可以收盐' : '正在晒盐';
  if (o.t === 'rack') { if (!o.slot) return '空着 · 可以挂生鱼'; return G.gm < o.readyAt ? '正在风干' : '风干好了，可以收'; }
  if (o.t === 'trap') return o.catch ? '笼里有货，可以收笼' : '';
  if (o.t === 'snare') return o.catch ? '套到猎物了' : '';
  if (o.t === 'turtlenest' || o.t === 'turtle' || o.t === 'birdcolony') {
    if (o.avail !== false) return '';
    return o.regrow > G.gm ? `约 ${fmtDur(o.regrow - G.gm)}后刷新` : '';
  }
  if (o.t === 'cache') {
    if (o.looted) return '已经翻空的遇难者补给箱 · 只剩湿木板和碎布';
    return '被海浪冲上岛的遇难者补给箱 · 撬开也许有能用物资和前人留下的线索';
  }
  if (o.t === 'cave') {
    if (o.dug) return '已经塌实的石窟 · 不能再当庇护所';
    return hasPick() ? '山体上的石窟，带镐可以凿开寻宝（但洞会塌，不能住人）' : '山体上的石窟，需要石镐、铁镐或金镐才能凿开';
  }
  if (o.t === 'rock') return o.avail ? '一次性岩石 · 可开采石块与燧石，采空后不可再生' : '已经采空的石坑 · 岩石不会再生（等陨石或许能补些石料）';
  if (o.t === 'meteorite') {
    if (!o.avail || !(o.hits > 0)) return '挖空的陨石壳 · 不会再长出新的陨石岩';
    return `陨石岩 · 内含金子，还能开采 ${o.hits} 层（需要镐；金镐每层多出 1 粒金子）`;
  }
  if (o.t === 'greatbanyan') return '岛中央千年巨榕 · 雨天挡雨、白天遮阴，按 F 可在树下歇脚恢复精神（约 6 小时一次）';
  if (o.t === 'raft') return '扎好的木筏 · 靠近按 F 就能推筏出海、离开这座岛（不用等救援）';
  if (o.t === 'spikes') return `尖刺拒马 · 耐久 ${Math.max(0, Math.ceil(o.hp || 0))}/${o.maxHp || 60} · 野人靠近会被刺伤击退，夜里的野兽也会忌惮`;
  if (SHELTERS[o.t]) {
    const info = SHELTERS[o.t];
    const nightNow = (typeof isBeastNightNow === 'function' && isBeastNightNow());
    const beastTail = nightNow ? (shelterHasFire(o) ? ' · 屋里有火，野兽不敢靠近' : ' · 屋里没火：关门睡觉也会被野兽撞门，耐久先掉、塌了再咬人') : '';
    const wn = windName(G.wind || 0);
    const hurt = (G.wind || 0) >= info.minWind ? `当前${wn}会磨损它` : `当前${wn}伤不到它`;
    return shelterDurText(o) + ' · ' + hurt + beastTail;
  }
  if (o.t === 'ruin') return ruinLootText(o);
  /* 通用：采空等待刷新的物件，直接显示还要多久长回来 */
  if (!o.avail && o.regrow > G.gm) return `约 ${fmtDur(o.regrow - G.gm)}后刷新`;
  return '';
}

/* 命中测试：屏幕坐标 → 物件（已探索、在视口内） */
function pickWorldObj(mx, my) {
  if (!G) return null;
  const N = G.size, hw = TW / 2, hh = TH / 2, camX = G.camX | 0, camY = G.camY | 0;
  // 只取视口覆盖到的空间桶，避免 880 / 1400 大岛每次鼠标移动都扫全量物件
  const u0 = (0 - camX) / hw, v0 = (0 - camY - hh) / hh;
  const u1 = (W - camX) / hw, v1 = (H - camY - hh) / hh;
  const xs = [(u0 + v0) / 2, (u0 + v1) / 2, (u1 + v0) / 2, (u1 + v1) / 2];
  const ys = [(v0 - u0) / 2, (v1 - u0) / 2, (v0 - u1) / 2, (v1 - u1) / 2];
  const gx0 = Math.min(...xs) - 4, gx1 = Math.max(...xs) + 4, gy0 = Math.min(...ys) - 4, gy1 = Math.max(...ys) + 4;
  let best = null, bestScore = 1e9;
  for (const o of getObjsInRect(G, gx0, gx1, gy0, gy1, [])) {
    if (!G.seen[o.y * N + o.x]) continue;
    const sx = (o.x - o.y) * hw + camX, sy = (o.x + o.y) * hh + camY + hh - ELEV[G.map[o.y * N + o.x]];
    if (sx < -80 || sx > W + 80 || sy < -60 || sy > H + 80) continue;
    const h = Math.max(16, OBJ_HOFF[o.t] || 40);
    const halfW = Math.max(15, h * (h >= 80 ? 0.4 : 0.46));
    const halfH = h * 0.56 + 6;
    const cy = sy - h * 0.5;
    const dx = mx - sx, dy = my - cy;
    if (Math.abs(dx) > halfW || Math.abs(dy) > halfH) continue;
    const metric = (dx * dx) / (halfW * halfW) + (dy * dy) / (halfH * halfH);
    if (metric > 1) continue;
    // 分越低越优先：越靠近物件中心，且小物件略微优先（不被身后的大树 / 竹林抢走）
    const score = metric * (0.55 + Math.min(h, 180) / 220);
    if (score < bestScore) { bestScore = score; best = o; }
  }
  return best;
}

function updateHoverTip() {
  if (!tipEl) return;
  if (!HOVER.on || curScreen !== 'game' || !G || G.over) { HOVER.obj = null; hideTip(); return; }
  const mx = HOVER.mx, my = HOVER.my;
  const el = document.elementFromPoint(mx, my);
  let html = '', key = '', obj = null;
  if (el && el.closest) {
    const it = el.closest('[data-tip-n]');
    if (it) {
      key = 'i:' + it.dataset.tipN;
      const ic = it.dataset.tipIc ? `<span class="tipIc">${it.dataset.tipIc}</span>` : '';
      const dd = it.dataset.tipD ? `<div class="tipSub">${it.dataset.tipD}</div>` : '';
      html = `<div class="tipName">${ic}${it.dataset.tipN}</div>${dd}`;
    }
  }
  if (!key && (!el || el.id === 'cv')) {
    obj = pickWorldObj(mx, my);
    if (obj) {
      const def = OBJ_DEF[obj.t];
      const sub = objSubLabel(obj);
      const isT = G.target === obj && !G.player.action;
      const canDem = isT && !!SHELTERS[obj.t];
      const canAtk = isT && (!!WILD_ANIMALS[obj.t] || obj.t === 'boss' || obj.t === 'raider');
      key = 'o:' + obj.id + ':' + sub + ':' + (isT ? actionInfo(obj).label : '') + ':' + (canDem ? 'x' : '') + ':' + (obj.hp !== undefined ? Math.ceil(obj.hp) : '');
      html = `<div class="tipName">${def.n}</div>` + (sub ? `<div class="tipSub">${sub}</div>` : '') +
        (isT ? `<div class="tipKey"><b>F</b>${actionInfo(obj).label}${canAtk ? ' · <b>Q</b>切换武器' : ''}</div>` : '') +
        (canDem ? `<div class="tipKey"><b>X</b>拆除庇护所 · 返还部分材料</div>` : '');
    }
  }
  HOVER.obj = obj;
  if (!key) { hideTip(); return; }
  if (HOVER.key !== key) { HOVER.key = key; tipEl.innerHTML = html; tipEl.className = 'on'; }
  const w = tipEl.offsetWidth, h = tipEl.offsetHeight;
  let x = mx + 18, y = my + 22;
  if (x + w > window.innerWidth - 8) x = mx - w - 14;
  if (y + h > window.innerHeight - 8) y = my - h - 14;
  tipEl.style.left = Math.round(Math.max(6, x)) + 'px';
  tipEl.style.top = Math.round(Math.max(6, y)) + 'px';
}

initHover();