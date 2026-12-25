/* 生存点商店 / 被动道具 */
/* ---------- 商店物品 ---------- */
const SHOP_ITEMS = [
  { id: 'lighter', price: 8 }, { id: 'watch', price: 10 }, { id: 'knife', price: 12 },
  { id: 'purify', price: 6 }, { id: 'biscuit', price: 6 }, { id: 'bandage', price: 14 },
  { id: 'raincoat', price: 12 }, { id: 'binoc', price: 10 }, { id: 'tarp', price: 8 },
  { id: 'battery', price: 20 },
];
const SHOP_ORDER = SHOP_ITEMS.map(s => s.id);
const SHOP_PRICE = {}; SHOP_ITEMS.forEach(s => SHOP_PRICE[s.id] = s.price);
/* 携带即生效的被动道具 */
const PASSIVE = { watch: 1, knife: 1, raincoat: 1, tarp: 1, binoc: 1 };
