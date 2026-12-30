/* =========================================================
 * v0.43 老秦的每日委托系列 → 海水过滤器蓝图
 *   - 完成老秦最初两桩托付后解锁，每天可交付一份他点名的物资
 *   - 六天六份，全部完成后老秦交出「海水过滤器蓝图」
 *   - 进度存在老秦营地物件上（qinStep / qinTaskDay），随存档保存
 * ========================================================= */
const QIN_TASKS = [
  { n: '补灶棚', need: { wood: 4, grass: 3 }, reward: { bandage: 1, flint: 2 }, san: 4, wild: 0,
    say: '「灶棚顶上漏风，先给我四份木材、三把干草，我把火塘堵严实。」' },
  { n: '垒石灶', need: { stone: 3, vine: 2 }, reward: { rope: 2, salt: 1 }, san: 4, wild: -1,
    say: '「石头灶裂了道缝，给我三块石头、两段藤，捆一捆就能再烧几天。」' },
  { n: '晒鱼架', need: { bamboo: 3, rope: 1 }, reward: { cloth: 2, iron: 1 }, san: 5, wild: -1,
    say: '「鱼总得晾着才存得住，三根竹竿一捆绳，我给你搭个像样的架子。」' },
  { n: '过冬鱼', need: { fish_raw: 2 }, reward: { fish_c: 2, honey: 1 }, san: 5, wild: -2,
    say: '「两条鲜鱼吧，我抹上盐熏起来。等风大出不了门，就靠它顶命。」' },
  { n: '磨刀料', need: { iron: 1, hardwood: 1 }, reward: { gold: 1, hardwood: 1 }, san: 6, wild: -2,
    say: '「一块铁片、一段硬木，我给斧头换个把。你往后进林子也省点力。」' },
  { n: '最后一趟', need: { moss: 2, leaf: 3, salt: 1 }, reward: { filter_blueprint: 1, bandage: 2, iron: 2 }, san: 15, wild: -8,
    say: '「火绒、大叶、粗盐……都齐了。你这些天没把我落下，我也不能空手送你走。」' },
];

function findQinCamp() {
  if (!G || !G.objs) return null;
  for (const o of G.objs) if (o.t === 'npc_camp') return o;
  return null;
}
function qinTaskProgress(o) {
  const camp = o && o.t === 'npc_camp' ? o : findQinCamp();
  const step = camp ? clamp(camp.qinStep || 0, 0, QIN_TASKS.length) : 0;
  return {
    step, total: QIN_TASKS.length, done: step >= QIN_TASKS.length,
    todayDone: !!(camp && camp.qinTaskDay === dayOf(G)),
    unlocked: !!(camp && camp.quest >= 2),
    current: step < QIN_TASKS.length ? QIN_TASKS[step] : null,
    camp,
  };
}
function qinTodayNeedText(task) {
  if (!task) return '';
  const arr = [];
  for (const k in task.need) arr.push(`${ITEMS[k].n}×${task.need[k]}（${invCount(k)}/${task.need[k]}）`);
  return arr.join('、');
}
function qinDeliver(o) {
  if (!G || G.over || !o || o.t !== 'npc_camp') return false;
  const st = qinTaskProgress(o);
  if (!st.unlocked) { toast('先把老秦最初的两桩托付做完，他才会托付后面的事。', 'warn'); return false; }
  if (st.done) { toast('老秦的六份委托都办妥了，海水过滤器蓝图已经在你手里。', 'good'); return false; }
  if (st.todayDone) { toast('今天已经给老秦送过物资了，明天再来一趟。'); return false; }
  const task = st.current, miss = [];
  for (const k in task.need) if (invCount(k) < task.need[k]) miss.push(`${ITEMS[k].n}×${task.need[k] - invCount(k)}`);
  if (miss.length) { toast(`还差 ${miss.join('、')}——岛上去找齐，明天前送来就行。`, 'warn'); return false; }
  for (const k in task.need) take(k, task.need[k]);
  o.qinStep = (o.qinStep || 0) + 1;
  o.qinTaskDay = dayOf(G);
  for (const k in task.reward) give(k, task.reward[k]);
  G.player.san = clamp(G.player.san + (task.san || 0), 0, 100);
  if (task.wild && typeof addWild === 'function') addWild(task.wild, '老秦的委托', { float: true });
  if (o.qinStep >= QIN_TASKS.length) {
    G.flags = G.flags || {};
    G.flags.filterBlueprint = true;
    toast(`${task.say}「拿着这张图：海水过滤器。滤芯不是凡物，去岩山北面的礁石滩找那头「潮脊巨兽」，把它放倒才拿得到海晶滤芯。」（海水过滤器蓝图×1，精神 +${task.san}，野性 ${task.wild}）`, 'good');
    if (typeof sfx === 'function') sfx('levelup');
  } else {
    const rew = [];
    for (const k in task.reward) rew.push(`${ITEMS[k].n}×${task.reward[k]}`);
    toast(`${task.say}（第 ${o.qinStep}/${QIN_TASKS.length} 份 · 回赠 ${rew.join('、')}，精神 +${task.san}）`, 'good');
    if (typeof sfx === 'function') sfx('ack');
  }
  G._guideSig = '';
  G.dirtyHud = true;
  return true;
}
