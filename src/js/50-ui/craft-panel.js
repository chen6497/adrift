/* ---------- 制作面板（v0.39：分类 / 搜索 / 收藏 / 科技分层 / 缺料提示 / 可制作优先） ---------- */
let CRAFT_FILTER = 'all', CRAFT_ONLY_OK = false, CRAFT_SEARCH = '', CRAFT_FAV_ONLY = false;
let CRAFT_FAVS = [];
try { const raw = JSON.parse(localStorage.getItem('adrift_craft_favs') || '[]'); if (Array.isArray(raw)) CRAFT_FAVS = raw.filter(x => typeof x === 'string'); } catch (e) { CRAFT_FAVS = []; }
const CRAFT_CATS = [['all', '全部'], ['tool', '工具/药品'], ['facility', '生存设施'], ['build', '建筑/防御'], ['farm', '种植']];
const CRAFT_TIERS = [['stone', '起步与石器'], ['farm', '农作与食物'], ['iron', '铁器与高级设施'], ['gold', '陨金与远航']];
const CRAFT_PLACE_NAMES = { __campfire: '营火', __chest: '木箱', __shelter: '窝棚', __bamboohut: '竹棚', __crop_potato: '土豆苗', __crop_chili: '辣椒丛', __crop_garlic: '蒜苗', __spout: '引水竹槽', __saltpan: '晒盐池', __rack: '风干架', __trap: '竹鱼笼', __snare: '套索陷阱', __stove: '泥灶', __bamhouse: '竹屋', __stonehouse: '石木屋', __ruin: '废墟', __spikes: '尖刺拒马', __raft: '木筏', __raincatcher: '雨水收集器', __workbench: '木工台', __camp_lamp: '营地灯', __dryingrack: '大晾晒架', __salt_filter: '海水过滤器' };
function recipeCategory(r) {
  const out = String(r.out);
  if (out.indexOf('__crop_') === 0) return 'farm';
  if (out.indexOf('__') === 0) {
    if (/__(campfire|chest|stove|rack|spout|saltpan|trap|snare|raincatcher|workbench|camp_lamp|dryingrack)$/.test(out)) return 'facility';
    return 'build';
  }
  return 'tool';
}
function recipeTitle(r) {
  return CRAFT_PLACE_NAMES[r.out] || (ITEMS[r.out] ? ITEMS[r.out].n : r.out);
}
function recipeId(r) { return String(r.id || r.out); }
function isRecipeFav(r) { return CRAFT_FAVS.indexOf(recipeId(r)) >= 0; }
function toggleRecipeFav(r) {
  const id = recipeId(r);
  const i = CRAFT_FAVS.indexOf(id);
  if (i >= 0) CRAFT_FAVS.splice(i, 1); else CRAFT_FAVS.push(id);
  try { localStorage.setItem('adrift_craft_favs', JSON.stringify(CRAFT_FAVS)); } catch (e) { }
}
/* 科技分层：让 32 条配方不再从第 1 秒平铺成一堵墙 */
function recipeTier(r) {
  const out = String(r.out);
  if (out.indexOf('__crop_') === 0 || /_crop$/.test(out)) return 'farm';
  if (/gold_/.test(out) || out === '__raft' || out === '__stonehouse' || out === '__bamhouse' || out === '__salt_filter') return 'gold';
  if (/^iron_/.test(out) || /^(__stove|__spout|__saltpan|__rack|__trap|__snare|__spikes|__raincatcher|__workbench|__camp_lamp|__dryingrack)$/.test(out)) return 'iron';
  return 'stone';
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
    const search = $('craftSearch');
    if (search) search.oninput = () => { CRAFT_SEARCH = search.value || ''; renderCraft(); };
    const favOnly = $('craftFavOnly');
    if (favOnly) favOnly.onclick = () => {
      CRAFT_FAV_ONLY = !CRAFT_FAV_ONLY;
      favOnly.classList.toggle('on', CRAFT_FAV_ONLY);
      favOnly.textContent = CRAFT_FAV_ONLY ? '★ 只看收藏' : '☆ 只看收藏';
      renderCraft();
    };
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
  const q = CRAFT_SEARCH.trim().toLowerCase();
  const visible = [];
  let okTotal = 0;
  for (const r of RECIPES) {
    const need = recipeNeed(r), ok = canCraft(r);
    if (ok) okTotal++;
    if (CRAFT_FILTER !== 'all' && recipeCategory(r) !== CRAFT_FILTER) continue;
    if (CRAFT_ONLY_OK && !ok) continue;
    if (CRAFT_FAV_ONLY && !isRecipeFav(r)) continue;
    if (q) {
      const title = recipeTitle(r), desc = r.d || '';
      let hit = title.toLowerCase().includes(q) || desc.toLowerCase().includes(q) || recipeId(r).toLowerCase().includes(q);
      if (!hit) for (const k in need) if ((ITEMS[k].n || '').toLowerCase().includes(q)) { hit = true; break; }
      if (!hit) continue;
    }
    visible.push({ r, need, ok, tier: recipeTier(r) });
  }
  const cnt = $('craftCount');
  if (cnt) {
    const favN = CRAFT_FAVS.length;
    cnt.textContent = `显示 ${visible.length} 项 · 当前可制作 ${okTotal}/${RECIPES.length} 项 · 已收藏 ${favN} 项 · 材料可用背包＋4 格内木箱${CRAFT_ONLY_OK ? ' · 已过滤不可制作' : ''}${CRAFT_SEARCH ? ' · 搜索「' + CRAFT_SEARCH.trim() + '」' : ''}`;
  }
  box.innerHTML = '';
  if (!visible.length) {
    box.innerHTML = `<div class="bagEmptyNote">${CRAFT_SEARCH ? '没有匹配这个关键词的配方——换个词试试，或清空搜索框。' : CRAFT_FAV_ONLY ? '还没有收藏任何配方：点配方右侧的 ☆ 就能把它钉在这里。' : CRAFT_ONLY_OK ? '当前分类没有能直接制作的东西——先去找点材料，或取消「只看可制作」。' : '这个分类暂时没有配方。'}</div>`;
    return;
  }
  for (const [tierKey, tierName] of CRAFT_TIERS) {
    const list = visible.filter(v => v.tier === tierKey);
    if (!list.length) continue;
    // 同层内：收藏优先，其次可制作优先，其余保持配方原顺序
    list.sort((a, b) => {
      const fa = isRecipeFav(a.r) ? 1 : 0, fb = isRecipeFav(b.r) ? 1 : 0;
      if (fa !== fb) return fb - fa;
      if (a.ok !== b.ok) return a.ok ? -1 : 1;
      return 0;
    });
    const group = document.createElement('div');
    group.className = 'craftGroup';
    group.textContent = `${tierName} · ${list.length}`;
    box.appendChild(group);
    for (const { r, need, ok } of list) {
      const outName = recipeTitle(r);
      const cost = [];
      const missing = [];
      for (const k in need) {
        const own = craftHave(k);
        const bagOwn = invCount(k);
        const lack = own < need[k];
        if (lack) missing.push(`${ITEMS[k].n}×${need[k] - own}`);
        const chestNote = own > bagOwn ? `（含箱 ${own - bagOwn}）` : '';
        cost.push(`<span class="${lack ? 'no lack' : ''}">${ITEMS[k].n} ${own}${chestNote}/${need[k]}</span>`);
      }
      const d = document.createElement('div'); d.className = 'recipe' + (ok ? '' : ' cant') + (isRecipeFav(r) ? ' fav' : '');
      const badge = ok ? '<span class="rTag ok">可制作</span>' : `<span class="rTag no">还差 ${missing.length} 项</span>`;
      const lackLine = ok ? '' : `<br><span class="lack" style="color:#e08a7a">缺：${missing.join('、')}</span>`;
      d.innerHTML = `<div class="info"><b>${outName}</b>${badge}<small>${r.d}<br><span class="cost">${cost.join('　')}</span>${lackLine}</small></div>`;
      const acts = document.createElement('div'); acts.className = 'recipeActs';
      const fav = document.createElement('button');
      fav.className = 'favBtn' + (isRecipeFav(r) ? ' on' : '');
      fav.textContent = isRecipeFav(r) ? '★' : '☆';
      fav.title = isRecipeFav(r) ? '取消收藏' : '收藏这个配方（置顶显示）';
      fav.onclick = () => { toggleRecipeFav(r); renderCraft(); };
      const b = document.createElement('button');
      b.className = 'btn small' + (ok ? ' primary' : '');
      b.textContent = r.out.indexOf('__crop_') === 0 ? '种下' : (r.out.indexOf('__') === 0 ? '建造' : '制作');
      b.disabled = !ok;
      b.onclick = () => { craft(r); renderCraft(); };
      acts.appendChild(fav); acts.appendChild(b);
      d.appendChild(acts);
      box.appendChild(d);
    }
  }
}