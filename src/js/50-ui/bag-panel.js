/* =========================================================
 * 背包面板（B）与木箱存取面板（F 打开木箱）（v0.29）
 *   - 背包固定 20 格（BAG_CAP）：每种物品占 1 格、同种叠加；满了就采不了新种类
 *   - 木箱 30 格（CHEST_CAP）：木材×5 制作，放在地上按 F 打开，把物品存进去 / 取出来
 *   - 制作 / 属性 / 背包 / 木箱面板互斥，打开任意一个都暂停游戏（与旧版 C / V 行为一致）
 * ========================================================= */
const SIDE_PANELS = ['craftPanel', 'attrPanel', 'bagPanel', 'chestPanel', 'npcPanel', 'helpPanel'];
let CHEST_OPEN = null;
/* v0.38：背包筛选 / 搜索 / 排序状态 */
let BAG_FILTER = 'all', BAG_SORT = 'order';
const BAG_CATS = [['all', '全部'], ['food', '食物'], ['mat', '材料'], ['tool', '工具'], ['med', '药品']];
function bagCatOf(id) {
  const k = ITEMS[id] && ITEMS[id].k;
  return (k === 'food' || k === 'mat' || k === 'tool' || k === 'med') ? k : 'other';
}
function buildBagTools() {
  const tabs = $('bagTabs');
  if (tabs && !tabs.dataset.ready) {
    tabs.dataset.ready = '1';
    tabs.innerHTML = BAG_CATS.map(([k, n]) => `<button class="chip${k === BAG_FILTER ? ' on' : ''}" data-f="${k}">${n}</button>`).join('');
    tabs.querySelectorAll('.chip').forEach(b => {
      b.onclick = () => {
        BAG_FILTER = b.dataset.f;
        tabs.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x.dataset.f === BAG_FILTER));
        renderBag();
      };
    });
    const search = $('bagSearch');
    if (search) search.oninput = () => renderBag();
    const sort = $('bagSort');
    if (sort) sort.onchange = () => { BAG_SORT = sort.value; renderBag(); };
  }
}
function visibleBagIds() {
  let ids = sortedInvIds();
  if (BAG_FILTER !== 'all') ids = ids.filter(id => bagCatOf(id) === BAG_FILTER);
  const q = (($('bagSearch') && $('bagSearch').value) || '').trim().toLowerCase();
  if (q) ids = ids.filter(id => (ITEMS[id].n || '').toLowerCase().includes(q) || id.toLowerCase().includes(q));
  if (BAG_SORT === 'weight') ids.sort((a, b) => (itemWt(b) * G.inv[b]) - (itemWt(a) * G.inv[a]));
  else if (BAG_SORT === 'name') ids.sort((a, b) => (ITEMS[a].n || '').localeCompare(ITEMS[b].n || '', 'zh-CN'));
  return ids;
}
/* v0.39：「丢最重」改为两段确认，且不会自动选当前装备中的武器，避免手滑丢金镐金矛 */
let DROP_HEAVY_PENDING = null, DROP_HEAVY_TIMER = null;
function resetDropHeavyBtn() {
  DROP_HEAVY_PENDING = null;
  if (DROP_HEAVY_TIMER) { clearTimeout(DROP_HEAVY_TIMER); DROP_HEAVY_TIMER = null; }
  const btn = $('bagDropHeavy');
  if (btn) { btn.textContent = '丢最重'; btn.classList.remove('danger'); }
}
function dropHeaviestStack() {
  if (!G) return;
  const ids = sortedInvIds();
  if (!ids.length) { resetDropHeavyBtn(); toast('背包是空的。'); return; }
  const equipped = (typeof G.weapon === 'string' && G.weapon !== 'fist' && G.inv[G.weapon] > 0) ? G.weapon : null;
  let best = null, bw = -1;
  for (const id of ids) {
    if (id === equipped) continue;                 // 保护当前装备的武器
    const w = itemWt(id) * G.inv[id];
    if (w > bw) { bw = w; best = id; }
  }
  if (!best) {
    resetDropHeavyBtn();
    toast('剩下的都是你装备中的武器，不自动丢弃——要丢请在物品格上手动点「丢全」。', 'warn');
    return;
  }
  const btn = $('bagDropHeavy');
  if (DROP_HEAVY_PENDING !== best) {
    DROP_HEAVY_PENDING = best;
    if (DROP_HEAVY_TIMER) clearTimeout(DROP_HEAVY_TIMER);
    const n = G.inv[best];
    if (btn) { btn.textContent = `确认丢 ${ITEMS[best].n}×${n}？`; btn.classList.add('danger'); }
    toast(`再点一次「确认丢 ${ITEMS[best].n}×${n}？」：预计减负 ${bw.toFixed(1)} kg（3 秒内有效）`, 'warn');
    DROP_HEAVY_TIMER = setTimeout(() => { resetDropHeavyBtn(); }, 3200);
    return;
  }
  const n = G.inv[best];
  take(best, n);
  resetDropHeavyBtn();
  if (typeof sfx === 'function') sfx('store');
  toast(`丢掉最重的一组：${ITEMS[best].n}×${n}（减负 ${bw.toFixed(1)} kg）。`);
  renderBag(); afterBagChange();
}

function panelOpen(id) {
  const el = $(id);
  return !!(el && !el.classList.contains('hidden'));
}
function closeAllSidePanels(exceptId) {
  for (const id of SIDE_PANELS) {
    const el = $(id);
    if (el && id !== exceptId) el.classList.add('hidden');
  }
  if (exceptId !== 'chestPanel' && CHEST_OPEN) { CHEST_OPEN._open = false; CHEST_OPEN = null; }
}
function syncPanelPause() {
  if (!G) return;
  let open = false;
  for (const id of SIDE_PANELS) if (panelOpen(id)) { open = true; break; }
  // v0.41：人性试炼弹层也算暂停态，关掉侧面板不能把试炼背后的游戏放跑
  G.paused = open || !!G._trialOpen;
}

/* ---------- 背包面板 ---------- */
function toggleBag() {
  if (!G || G.over) return;
  if (panelOpen('bagPanel')) {
    $('bagPanel').classList.add('hidden');
    syncPanelPause();
    if (typeof sfx === 'function') sfx('uiClose');
    return;
  }
  closeAllSidePanels('bagPanel');
  $('bagPanel').classList.remove('hidden');
  renderBag();
  syncPanelPause();
  if (typeof sfx === 'function') sfx('uiOpen');
}
function closeBag() {
  const p = $('bagPanel'); if (p) p.classList.add('hidden');
  syncPanelPause();
}
function sortedInvIds() {
  return Object.keys(G.inv).filter(id => (G.inv[id] || 0) > 0)
    .sort((a, b) => ITEM_ORDER.indexOf(a) - ITEM_ORDER.indexOf(b));
}
function sortedStoreIds(store) {
  return Object.keys(store || {}).filter(id => (store[id] || 0) > 0 && ITEMS[id])
    .sort((a, b) => ITEM_ORDER.indexOf(a) - ITEM_ORDER.indexOf(b));
}
function renderBag() {
  if (!G) return;
  const grid = $('bagGrid'); if (!grid) return;
  buildBagTools();
  const ids = visibleBagIds(), used = bagUsed(), w = bagWeight(), wCap = carryCap();
  const cap = $('bagCap');
  if (cap) {
    const fullCls = used >= BAG_CAP ? 'capFull' : '';
    const wCls = w >= wCap - 0.01 ? 'capFull' : '';
    cap.innerHTML = `已携带 <b class="${fullCls}">${used}</b> / ${BAG_CAP} 格 · 负重 <b class="${wCls}">${w.toFixed(1)}</b> / ${wCap.toFixed(1)} kg`;
  }
  grid.innerHTML = '';
  if (!ids.length && used > 0) {
    grid.innerHTML = `<div class="bagEmptyNote">没有符合「${BAG_CATS.find(c => c[0] === BAG_FILTER)[1]}」筛选的物品。<br>换个分类或清空搜索词看看。</div>`;
    return;
  }
  for (let i = 0; i < Math.max(ids.length, 0); i++) {
    if (i >= BAG_CAP) break;
    const id = ids[i];
    const d = document.createElement('div');
    d.className = 'bslot' + (id ? '' : ' empty');
    if (id) {
      const it = ITEMS[id];
      const wt = itemWt(id), sub = wt * G.inv[id];
      d.dataset.tipN = it.n;
      d.dataset.tipD = (it.d || '') + `（单重 ${wt.toFixed(2)} kg，这格共 ${sub.toFixed(1)} kg）` + (PASSIVE[id] ? '（装备后生效）' : '');
      d.dataset.tipIc = it.ic;
      d.innerHTML = `<span class="bsIdx">${i + 1}</span><span class="bsIc">${it.ic}</span><span class="bsNm">${it.n}</span>` +
        `<span class="bsCt">×${G.inv[id]}<span class="bsWt">${sub.toFixed(1)}kg</span></span>${PASSIVE[id] ? '<span class="bsEq">装备</span>' : ''}` +
        `<span class="bsPinWrap"><button class="bsPin${Array.isArray(G.pinned) && G.pinned.indexOf(id) >= 0 ? ' on' : ''}" title="★ 锁定到快捷栏前排（最多 10 种）">${Array.isArray(G.pinned) && G.pinned.indexOf(id) >= 0 ? '★' : '☆'}</button></span>` +
        `<span class="bsDropWrap"><button class="bsDrop" data-d="1" title="丢弃 1 个">丢1</button><button class="bsDrop" data-d="all" title="丢弃整组">丢全</button></span>`;
      d.onclick = () => { useItem(id); renderBag(); afterBagChange(); };
      const pin = d.querySelector('.bsPin');
      if (pin) pin.onclick = (ev) => { ev.stopPropagation(); togglePinItem(id); };
      const drops = d.querySelectorAll('.bsDrop');
      drops.forEach(b => { b.onclick = (ev) => { ev.stopPropagation(); if (b.dataset.d === 'all') dropAllItem(id); else dropOneItem(id); }; });
    }
    grid.appendChild(d);
  }
  // 补空槽到 20 格，保持面板结构稳定
  for (let i = ids.length; i < BAG_CAP; i++) {
    const d = document.createElement('div');
    d.className = 'bslot empty';
    d.innerHTML = `<span class="bsIdx">${i + 1}</span>`;
    grid.appendChild(d);
  }
}
function dropOneItem(id) {
  if (!G || !(G.inv[id] > 0)) return;
  take(id, 1);
  if (typeof sfx === 'function') sfx('store');
  toast(`丢弃了 1 个${ITEMS[id].n}。`);
  renderBag(); afterBagChange();
}
function dropAllItem(id) {
  if (!G || !(G.inv[id] > 0)) return;
  const n = G.inv[id];
  take(id, n);
  if (typeof sfx === 'function') sfx('store');
  toast(`丢弃了全部 ${n} 个${ITEMS[id].n}。`);
  renderBag(); afterBagChange();
}
/* 背包内容变化后同步快捷栏 / 角标 / 木箱面板 */
function afterBagChange() {
  if (!G) return;
  G.dirtyHud = true;
  if (typeof buildHotbar === 'function') buildHotbar();
  if (typeof updateHUD === 'function') updateHUD(true);
  if (panelOpen('chestPanel')) renderChest();
}

/* ---------- 木箱面板 ---------- */
function openChest(o) {
  if (!G || !o || o.t !== 'chest') return;
  closeAllSidePanels('chestPanel');
  CHEST_OPEN = o; o._open = true;
  $('chestPanel').classList.remove('hidden');
  renderChest();
  syncPanelPause();
  if (typeof sfx === 'function') sfx('chestOpen');
}
function closeChest() {
  if ($('chestPanel')) $('chestPanel').classList.add('hidden');
  if (CHEST_OPEN) CHEST_OPEN._open = false;
  CHEST_OPEN = null;
  syncPanelPause();
  if (typeof sfx === 'function') sfx('chestClose');
}
function afterChestChange() {
  if (!G) return;
  renderChest();
  G.dirtyHud = true;
  if (typeof buildHotbar === 'function') buildHotbar();
  if (typeof updateHUD === 'function') updateHUD(true);
}
function renderChest() {
  if (!G || !CHEST_OPEN) return;
  const chest = CHEST_OPEN;
  if (!chest.store) chest.store = {};
  const store = chest.store;
  const bagIds = sortedInvIds(), boxIds = sortedStoreIds(store);
  const bc = $('chestBagCap'), xc = $('chestBoxCap');
  const wNow = bagWeight(), wCap = carryCap();
  if (bc) bc.innerHTML = `已携带 <b class="${bagUsed() >= BAG_CAP ? 'capFull' : ''}">${bagUsed()}</b> / ${BAG_CAP} 格 · 负重 <b class="${wNow >= wCap - 0.01 ? 'capFull' : ''}">${wNow.toFixed(1)}</b> / ${wCap.toFixed(1)} kg`;
  if (xc) xc.innerHTML = `已存放 <b>${chestUsed(store)}</b> / ${CHEST_CAP} 格`;

  const bg = $('chestBagGrid');
  if (bg) {
    bg.innerHTML = '';
    for (let i = 0; i < BAG_CAP; i++) {
      const id = bagIds[i];
      const d = document.createElement('div');
      d.className = 'bslot' + (id ? '' : ' empty');
      if (id) {
        const it = ITEMS[id], wt = itemWt(id);
        d.dataset.tipN = it.n; d.dataset.tipD = (it.d || '') + `（单重 ${wt.toFixed(2)} kg，这格共 ${(wt * G.inv[id]).toFixed(1)} kg）`; d.dataset.tipIc = it.ic;
        d.innerHTML = `<span class="bsIc">${it.ic}</span><span class="bsNm">${it.n}</span><span class="bsCt">×${G.inv[id]}<span class="bsWt">${(wt * G.inv[id]).toFixed(1)}kg</span></span>` +
          `<span class="bsBtns"><button class="bsAct" data-a="1">存1</button><button class="bsAct" data-a="all">存全</button></span>`;
        d.querySelector('[data-a="1"]').onclick = (ev) => { ev.stopPropagation(); if (chestDeposit(chest, id, false)) afterChestChange(); };
        d.querySelector('[data-a="all"]').onclick = (ev) => { ev.stopPropagation(); if (chestDeposit(chest, id, true)) afterChestChange(); };
      }
      bg.appendChild(d);
    }
  }

  const xg = $('chestBoxGrid');
  if (xg) {
    xg.innerHTML = '';
    for (let i = 0; i < CHEST_CAP; i++) {
      const id = boxIds[i];
      const d = document.createElement('div');
      d.className = 'bslot' + (id ? '' : ' empty');
      if (id) {
        const it = ITEMS[id], wt = itemWt(id);
        d.dataset.tipN = it.n; d.dataset.tipD = (it.d || '') + `（单重 ${wt.toFixed(2)} kg，这格共 ${(wt * store[id]).toFixed(1)} kg）`; d.dataset.tipIc = it.ic;
        d.innerHTML = `<span class="bsIc">${it.ic}</span><span class="bsNm">${it.n}</span><span class="bsCt">×${store[id]}<span class="bsWt">${(wt * store[id]).toFixed(1)}kg</span></span>` +
          `<span class="bsBtns"><button class="bsAct" data-a="1">取1</button><button class="bsAct" data-a="all">取全</button></span>`;
        d.querySelector('[data-a="1"]').onclick = (ev) => { ev.stopPropagation(); if (chestWithdraw(chest, id, false)) afterChestChange(); };
        d.querySelector('[data-a="all"]').onclick = (ev) => { ev.stopPropagation(); if (chestWithdraw(chest, id, true)) afterChestChange(); };
      }
      xg.appendChild(d);
    }
  }
}

/* ---------- v0.38 木箱批量存取 ---------- */
function chestBulkDeposit(mode) {
  if (!G || !CHEST_OPEN) return;
  const chest = CHEST_OPEN;
  const bagIds = sortedInvIds();
  let kinds = 0, total = 0, blocked = 0;
  for (const id of bagIds) {
    if (!(G.inv[id] > 0)) continue;
    if (mode === 'mats' && !(bagCatOf(id) === 'mat' || bagCatOf(id) === 'food')) continue;
    const n = G.inv[id];
    if (!chestCanAccept(chest, id)) { blocked++; continue; }
    if (chestDeposit(chest, id, true)) { kinds++; total += n; }
  }
  if (total > 0) toast(`存进木箱：${total} 件（${kinds} 组）。${blocked ? `有 ${blocked} 组因木箱已满没存下。` : ''}`, blocked ? 'warn' : 'good');
  else toast(blocked ? '木箱已经满了，一组也存不下。' : '背包里没有符合条件的东西。', 'warn');
  afterChestChange();
}
function chestBulkWithdraw() {
  if (!G || !CHEST_OPEN) return;
  const chest = CHEST_OPEN;
  if (!chest.store) chest.store = {};
  let kinds = 0, total = 0;
  for (const id of sortedStoreIds(chest.store)) {
    let moved = 0;
    for (let guard = 0; guard < 200; guard++) {
      const have = chest.store[id] || 0;
      if (have <= 0) break;
      const canN = bagMaxCanTake(id, have);
      if (canN <= 0) break;
      const n = canN;
      chest.store[id] = have - n; if (chest.store[id] <= 0) delete chest.store[id];
      give(id, n); moved += n; total += n;
      if (n >= have) break;
    }
    if (moved > 0) kinds++;
    if (bagUsed() >= BAG_CAP && bagWeight() >= carryCap() - 0.01) break;
  }
  if (total > 0) { G._giveNote = ''; toast(`从木箱取出：${total} 件（${kinds} 组）。`, 'good'); if (typeof sfx === 'function') sfx('pickup'); }
  else toast('背包已经满了或超重了，什么也拿不出来。', 'warn');
  afterChestChange();
}