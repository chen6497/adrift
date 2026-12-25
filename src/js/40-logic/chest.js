/* =========================================================
 * 木箱储物逻辑（v0.29）
 *   - 木箱（chest）是放在地上的场景物件：o.store = { 物品id: 数量 }，上限 CHEST_CAP = 30 格
 *   - 背包最多 BAG_CAP = 20 格（每种物品占 1 格、同种叠加），木箱用来放多出来的种类
 *   - 存取都在暂停状态下通过面板按钮完成（见 50-ui/bag-panel.js）
 * ========================================================= */
function chestUsed(store) {
  let n = 0;
  for (const k in (store || {})) if (store[k] > 0) n++;
  return n;
}
function chestCanAccept(chest, id) {
  if (!chest || chest.t !== 'chest' || !ITEMS[id]) return false;
  const st = chest.store || {};
  return (st[id] || 0) > 0 || chestUsed(st) < CHEST_CAP;
}

/* 背包 → 木箱：all=true 整叠存入，否则只存 1 个 */
function chestDeposit(chest, id, all) {
  if (!G || !chest || chest.t !== 'chest') return false;
  const have = G.inv[id] || 0;
  if (have <= 0) return false;
  if (!chestCanAccept(chest, id)) { toast(`木箱满了（${chestUsed(chest.store)}/${CHEST_CAP} 格）。`, 'warn'); if (typeof sfx === 'function') sfx('deny'); return false; }
  if (!chest.store) chest.store = {};
  const n = all ? have : 1;
  take(id, n);
  chest.store[id] = (chest.store[id] || 0) + n;
  if (typeof sfx === 'function') sfx('store');
  return true;
}

/* 木箱 → 背包：背包没有这一格且已满 20 格时拒绝（提示背包已满） */
function chestWithdraw(chest, id, all) {
  if (!G || !chest || chest.t !== 'chest') return false;
  const st = chest.store || {};
  const have = st[id] || 0;
  if (have <= 0) return false;
  if (!bagHasRoomFor(id)) { bagFullNotify(); return false; }
  const n = all ? have : 1;
  st[id] = have - n; if (st[id] <= 0) delete st[id];
  give(id, n);
  if (typeof sfx === 'function') sfx('pickup');
  return true;
}