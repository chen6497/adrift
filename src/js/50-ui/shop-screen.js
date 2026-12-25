/* 生存点商店界面 */
/* =========================================================
 * 商店
 * ========================================================= */
function renderShop() {
  $('shopPts').textContent = META.pts;
  const ib = $('shopItems'); ib.innerHTML = '';
  for (const sid of SHOP_ORDER) {
    const it = ITEMS[sid], price = SHOP_PRICE[sid], owned = META.items.includes(sid);
    const card = document.createElement('div');
    card.className = 'card' + (owned ? ' owned' : '');
    card.innerHTML = `<div class="nm"><span>${it.ic} ${it.n}</span></div><div class="ds">${it.d}</div>
      <div class="ft"><span class="pr">${owned ? '已解锁' : price + ' 生存点'}</span></div>`;
    const btn = document.createElement('button');
    btn.className = 'btn small' + (owned ? '' : ' primary');
    btn.textContent = owned ? '✓' : '解锁';
    btn.disabled = owned || META.pts < price;
    if (!owned) btn.onclick = () => {
      if (META.pts < price) return;
      META.pts -= price; META.items.push(sid); saveMeta(); renderShop(); refreshMenu();
    };
    card.querySelector('.ft').appendChild(btn);
    ib.appendChild(card);
  }
  const cb = $('shopChars'); cb.innerHTML = '';
  for (const k in CHARS) {
    const c = CHARS[k]; if (c.price <= 0) continue;
    const owned = META.chars.includes(k);
    const card = document.createElement('div');
    card.className = 'card' + (owned ? ' owned' : '');
    card.innerHTML = `<div class="nm"><span>🧍 ${c.n}</span></div><div class="ds">${c.d}</div>
      <div class="ft"><span class="pr">${owned ? '已解锁' : c.price + ' 生存点'}</span></div>`;
    const btn = document.createElement('button');
    btn.className = 'btn small' + (owned ? '' : ' primary');
    btn.textContent = owned ? '✓' : '解锁';
    btn.disabled = owned || META.pts < c.price;
    if (!owned) btn.onclick = () => {
      if (META.pts < c.price) return;
      META.pts -= c.price; META.chars.push(k); saveMeta(); renderShop(); refreshMenu();
    };
    card.querySelector('.ft').appendChild(btn);
    cb.appendChild(card);
  }
}
