/* =========================================================
 * 背包面板（B）与木箱存取面板（F 打开木箱）（v0.29）
 *   - 背包固定 20 格（BAG_CAP）：每种物品占 1 格、同种叠加；满了就采不了新种类
 *   - 木箱 30 格（CHEST_CAP）：木材×5 制作，放在地上按 F 打开，把物品存进去 / 取出来
 *   - 制作 / 属性 / 背包 / 木箱面板互斥，打开任意一个都暂停游戏（与旧版 C / V 行为一致）
 * ========================================================= */
const SIDE_PANELS = ['craftPanel', 'attrPanel', 'bagPanel', 'chestPanel'];
let CHEST_OPEN = null;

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
  G.paused = open;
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
  const ids = sortedInvIds(), used = bagUsed(), w = bagWeight(), wCap = carryCap();
  const cap = $('bagCap');
  if (cap) {
    const fullCls = used >= BAG_CAP ? 'capFull' : '';
    const wCls = w >= wCap - 0.01 ? 'capFull' : '';
    cap.innerHTML = `已携带 <b class="${fullCls}">${used}</b> / ${BAG_CAP} 格 · 负重 <b class="${wCls}">${w.toFixed(1)}</b> / ${wCap.toFixed(1)} kg`;
  }
  grid.innerHTML = '';
  for (let i = 0; i < BAG_CAP; i++) {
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
        `<span class="bsDropWrap"><button class="bsDrop" data-d="1" title="丢弃 1 个">丢1</button><button class="bsDrop" data-d="all" title="丢弃整组">丢全</button></span>`;
      d.onclick = () => { useItem(id); renderBag(); afterBagChange(); };
      const drops = d.querySelectorAll('.bsDrop');
      drops.forEach(b => { b.onclick = (ev) => { ev.stopPropagation(); if (b.dataset.d === 'all') dropAllItem(id); else dropOneItem(id); }; });
    } else {
      d.innerHTML = `<span class="bsIdx">${i + 1}</span>`;
    }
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