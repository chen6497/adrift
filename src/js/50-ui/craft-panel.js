/* ---------- 制作面板 ---------- */
function toggleCraft() {
  if (!G || G.over) return;
  const panel = $('craftPanel');
  const willOpen = panel.classList.contains('hidden');
  if (willOpen) {
    // 制作与属性面板互斥，避免两个面板同时抢暂停状态
    const ap = $('attrPanel'); if (ap) ap.classList.add('hidden');
    panel.classList.remove('hidden'); renderCraft(); G.paused = true;
  } else {
    panel.classList.add('hidden');
    const ap = $('attrPanel'); if (!ap || ap.classList.contains('hidden')) G.paused = false;
  }
}
function closeCraft() {
  const ap = $('attrPanel');
  if (G && (!ap || ap.classList.contains('hidden'))) G.paused = false;
  $('craftPanel').classList.add('hidden');
}
function renderCraft() {
  if (!G) return;
  const box = $('craftList'); box.innerHTML = '';
  for (const r of RECIPES) {
    const need = recipeNeed(r), ok = canCraft(r);
    const PLACE_NAMES = { __campfire: '营火', __shelter: '窝棚', __bamboohut: '竹棚', __crop_potato: '土豆苗', __crop_chili: '辣椒丛', __crop_garlic: '蒜苗', __spout: '引水竹槽', __saltpan: '晒盐池', __rack: '风干架', __trap: '竹鱼笼', __snare: '套索陷阱', __stove: '泥灶', __bamhouse: '竹屋', __stonehouse: '石木屋', __ruin: '废墟' };
    const outName = PLACE_NAMES[r.out] || (ITEMS[r.out] ? ITEMS[r.out].n : r.out);
    let cost = [];
    for (const k in need) {
      const own = invCount(k);
      cost.push(`<span class="${own >= need[k] ? '' : 'no'}">${ITEMS[k].n} ${own}/${need[k]}</span>`);
    }
    const d = document.createElement('div'); d.className = 'recipe';
    d.innerHTML = `<div class="info"><b>${outName}</b><small>${r.d}<br><span class="cost">${cost.join('　')}</span></small></div>`;
    const b = document.createElement('button');
    b.className = 'btn small' + (ok ? ' primary' : '');
    b.textContent = r.out.indexOf('__crop_') === 0 ? '种下' : (r.out.indexOf('__') === 0 ? '建造' : '制作');
    b.disabled = !ok;
    b.onclick = () => { craft(r); renderCraft(); };
    d.appendChild(b);
    box.appendChild(d);
  }
}
