/* ---------- 制作面板（v0.38：分类 / 只看可制作 / 缺料提示 / 可制作优先） ---------- */
let CRAFT_FILTER = 'all', CRAFT_ONLY_OK = false;
const CRAFT_CATS = [['all', '全部'], ['tool', '工具/药品'], ['facility', '生存设施'], ['build', '建筑/防御'], ['farm', '种植']];
const CRAFT_PLACE_NAMES = { __campfire: '营火', __chest: '木箱', __shelter: '窝棚', __bamboohut: '竹棚', __crop_potato: '土豆苗', __crop_chili: '辣椒丛', __crop_garlic: '蒜苗', __spout: '引水竹槽', __saltpan: '晒盐池', __rack: '风干架', __trap: '竹鱼笼', __snare: '套索陷阱', __stove: '泥灶', __bamhouse: '竹屋', __stonehouse: '石木屋', __ruin: '废墟', __spikes: '尖刺拒马', __raft: '木筏', __raincatcher: '雨水收集器' };
function recipeCategory(r) {
  const out = String(r.out);
  if (out.indexOf('__crop_') === 0) return 'farm';
  if (out.indexOf('__') === 0) {
    if (/__(campfire|chest|stove|rack|spout|saltpan|trap|snare|raincatcher)$/.test(out)) return 'facility';
    return 'build';
  }
  return 'tool';
}
function recipeTitle(r) {
  return CRAFT_PLACE_NAMES[r.out] || (ITEMS[r.out] ? ITEMS[r.out].n : r.out);
}
function buildCraftTools() {
  const tabs = $('craftTabs');
  if (tabs && !tabs.dataset.ready) {
    tabs.dataset.ready = '1';
    tabs.innerHTML = CRAFT_CATS.map(([k, n]) => `<button class="chip${k === CRAFT_FILTER ? ' on' : ''}" data-f="${k}">${n}</button>`).join('');
    tabs.querySelectorAll('.chip').forEach(b => {
      b.onclick = () => {
        CRAFT_FILTER = b.dataset.f;
        tabs.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x.dataset.f === CRAFT_FILTER));
        renderCraft();
      };
    });
    const only = $('craftOnlyOk');
    if (only) only.onchange = () => { CRAFT_ONLY_OK = !!only.checked; renderCraft(); };
  }
}
function toggleCraft() {
  if (!G || G.over) return;
  const panel = $('craftPanel');
  const willOpen = panel.classList.contains('hidden');
  if (willOpen) {
    closeAllSidePanels('craftPanel');
    panel.classList.remove('hidden'); renderCraft(); syncPanelPause();
    if (typeof sfx === 'function') sfx('uiOpen');
  } else {
    panel.classList.add('hidden'); syncPanelPause();
    if (typeof sfx === 'function') sfx('uiClose');
  }
}
function closeCraft() {
  $('craftPanel').classList.add('hidden');
  syncPanelPause();
}
function renderCraft() {
  if (!G) return;
  buildCraftTools();
  const box = $('craftList'); if (!box) return;
  const visible = [];
  let okTotal = 0;
  for (const r of RECIPES) {
    const need = recipeNeed(r), ok = canCraft(r);
    if (ok) okTotal++;
    if (CRAFT_FILTER !== 'all' && recipeCategory(r) !== CRAFT_FILTER) continue;
    if (CRAFT_ONLY_OK && !ok) continue;
    visible.push({ r, need, ok });
  }
  // 可制作的排在前面；同组内保持配方原顺序
  visible.sort((a, b) => (a.ok === b.ok ? 0 : (a.ok ? -1 : 1)));
  const cnt = $('craftCount');
  if (cnt) cnt.textContent = `显示 ${visible.length} 项 · 当前可制作 ${okTotal}/${RECIPES.length} 项${CRAFT_ONLY_OK ? ' · 已过滤不可制作' : ''}`;
  box.innerHTML = '';
  if (!visible.length) {
    box.innerHTML = `<div class="bagEmptyNote">${CRAFT_ONLY_OK ? '当前分类没有能直接制作的东西——先去找点材料，或取消「只看可制作」。' : '这个分类暂时没有配方。'}</div>`;
    return;
  }
  for (const { r, need, ok } of visible) {
    const outName = recipeTitle(r);
    const cost = [];
    const missing = [];
    for (const k in need) {
      const own = invCount(k);
      const lack = own < need[k];
      if (lack) missing.push(`${ITEMS[k].n}×${need[k] - own}`);
      cost.push(`<span class="${lack ? 'no lack' : ''}">${ITEMS[k].n} ${own}/${need[k]}</span>`);
    }
    const d = document.createElement('div'); d.className = 'recipe' + (ok ? '' : ' cant');
    const badge = ok ? '<span class="rTag ok">可制作</span>' : `<span class="rTag no">还差 ${missing.length} 项</span>`;
    const lackLine = ok ? '' : `<br><span class="lack" style="color:#e08a7a">缺：${missing.join('、')}</span>`;
    d.innerHTML = `<div class="info"><b>${outName}</b>${badge}<small>${r.d}<br><span class="cost">${cost.join('　')}</span>${lackLine}</small></div>`;
    const b = document.createElement('button');
    b.className = 'btn small' + (ok ? ' primary' : '');
    b.textContent = r.out.indexOf('__crop_') === 0 ? '种下' : (r.out.indexOf('__') === 0 ? '建造' : '制作');
    b.disabled = !ok;
    b.onclick = () => { craft(r); renderCraft(); };
    d.appendChild(b);
    box.appendChild(d);
  }
}