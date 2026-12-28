/* =========================================================
 * v0.38 帮助面板 / 漂流者营地 NPC / 人性试炼弹层
 * ========================================================= */
const HELP_HTML = `
  <div class="helpGrid">
    <div><kbd>W A S D</kbd>移动</div><div><kbd>Shift</kbd>切换走路 / 跑步</div>
    <div><kbd>F</kbd>互动 / 使用当前武器攻击</div><div><kbd>J</kbd>手击　<kbd>K</kbd>脚踢</div>
    <div><kbd>E</kbd>翻滚闪避（短暂无敌，消耗精力）</div><div><kbd>Q</kbd>切换武器</div>
    <div><kbd>B</kbd>背包　<kbd>C</kbd>制作　<kbd>V</kbd>属性</div><div><kbd>T</kbd>锻炼　<kbd>X</kbd>拆除面前设施</div>
    <div><kbd>1~0</kbd>快捷使用物品</div><div><kbd>M</kbd>小地图　<kbd>R</kbd>刻日　<kbd>H</kbd>显隐状态栏</div>
    <div><kbd>Space</kbd>暂停 / 继续</div><div><kbd>?</kbd>打开本手册　<kbd>Esc</kbd>关闭面板</div>
  </div>
  <h4>生存循环</h4>
  <div class="helpNote">先找干草/棕榈叶/树枝，用镁棒或营火生火；天黑前搭好庇护所。饥饿、口渴、精神、体温都会持续消耗，记得吃熟食、喝干净水、烤火取暖。饱食/水分/精神任一归零都会持续掉血。</div>
  <h4>战斗：翻滚、精力与野人</h4>
  <div class="helpNote">攻击与翻滚都会消耗<b>精力</b>，精力不足时挥不出下一击、也滚不动；停下来几秒会快速恢复，奔跑也会慢慢耗精力。按 <kbd>E</kbd> 朝移动方向翻滚，整个翻滚过程（0.32 秒）无敌——狼扑、野人挥棒都能躲。野人分<b>斥候</b>（快而脆、打完就绕）、<b>壮汉</b>（慢而重、暴击也难打退）、<b>精英</b>（每波最多 1 个），看清前摇再翻滚反击。尖刺拒马能替你挡刀，但会消耗耐久。</div>
  <h4>人性 / 野性</h4>
  <div class="helpNote">吃生食、喝生水、受伤、精神低于 30 都会推高野性；野性 ≥50 起增加近战伤害但压低精神上限，满 100 会沦为野人失败。烤熟的食物、急救包、庇护所安睡、刻日、巨榕静心、与老秦交谈都能拉回人性。野性在 35~90 之间会触发<b>人性试炼</b>：克制（吃掉一份熟食或硬扛）压回野性，或顺从换取 12 小时 +10% 近战与饱腹感，但野性上涨、精神下降。</div>
  <h4>随机事件与应对</h4>
  <div class="helpNote"><b>陨石</b>：落地前有 7 秒警报、HUD 倒计时和落点危险圈，跑出 5 格外或按 E 翻滚躲开；落点会尽量避开营地 8 格。护住所抗砸：石木屋只掉 25%（正中只掉 65%），竹屋 45%，竹棚 62%，窝棚 82%；站在巨榕或石窟旁可挡掉 70% 气浪伤害。「金子」除了挖陨石岩，也能从部分补给箱（约 1/3）和精英野人（60%）身上获得。<b>野人</b>：每 6 天黄昏一波，16:00 预警；第 N 波 N 人、单波最多 6 人、最多 1 个精英。<b>夜间野兽</b>：屋里有火最安全，火把有概率逼退，拒马有 55% 概率挡退；第 1 夜最多只会来 1 只，之后每次袭击后还有 6 小时安静期。</div>
  <h4>背包与负重</h4>
  <div class="helpNote">20 格背包按种类叠放，每件物品都有重量；总重超过负重上限 25% 开始减速，满重一步也走不动。按 <kbd>B</kbd> 可按分类/名称过滤和搜索，点「丢最重」快速减负；木箱支持「全部存入」「只存材料食物」「尽量取出」。</div>
  <h4>营地设施与老秦</h4>
  <div class="helpNote">在出生点到岛心的半路上能找到<b>漂流者老秦</b>：每天可交谈（精神 +10、野性 -2）、交换补给、每 2 天打听最近未开的补给箱并在地图上标出、分一份熟食给他（精神 +8、野性 -5）。<b>雨水收集器</b>（竹竿×3、藤蔓×1、大叶×2）会自动接雨水，最多存 6 杯干净水，按 F 收成竹杯水，不用再喝生水涨野性。</div>
`;
function toggleHelp() {
  if (!G || G.over) return;
  const panel = $('helpPanel'); if (!panel) return;
  if (panel.classList.contains('hidden')) {
    if ($('helpBody')) $('helpBody').innerHTML = HELP_HTML;
    closeAllSidePanels('helpPanel');
    panel.classList.remove('hidden'); syncPanelPause();
    if (typeof sfx === 'function') sfx('uiOpen');
  } else {
    panel.classList.add('hidden'); syncPanelPause();
    if (typeof sfx === 'function') sfx('uiClose');
  }
}
function closeHelp() {
  const p = $('helpPanel'); if (p) p.classList.add('hidden');
  syncPanelPause();
}

/* ---------- 漂流者营地 · 老秦 ---------- */
let NPC_OPEN = null;
const NPC_LORE = [
  '「我在这片海上跑了三十年船，最后被一条疯狗浪拍到礁石上。醒来时，就剩这条裤衩和半包烟。」',
  '「北边那棵树别砍，它比咱们都老。下雨时躲树底下，比什么屋顶都管用。」',
  '「夜里没火就别出屋，听见爪子挠门也别开。野兽这东西，你越怕它越来。」',
  '「我见过有人饿疯了，连生鱼带鳞吞。后来他眼里就没光了，跟山里的野人一个样。」',
  '「你烤东西的时候多烤一份，分我一口，我帮你看看身上的伤。人活着，得有点人味。」',
  '「沉船那边还有箱子，我看过几个位置。有些箱子被藤蔓缠住了，得自己找。」',
  '「你要真想走，就别光等船。凑点木头竹子扎个筏子，退潮时从沙滩推出去，往东边划。」'
];
const NPC_COOKED = ['coconut_c', 'berry_c', 'shell_c', 'mushroom_c', 'fish_c', 'potato_c', 'chili_c', 'crab_c', 'shrimp_c', 'banana_c', 'pandan_c', 'glasswort_c', 'acorn_c', 'turtle_egg_c', 'boar_c', 'snake_c', 'barnacle_c', 'seaweed_c', 'rabbit_c', 'fish_dry', 'biscuit'];
function npcFindCooked() {
  for (const id of NPC_COOKED) if (G.inv[id] > 0) return id;
  return null;
}
function openNpc(o) {
  if (!G || !o || o.t !== 'npc_camp') return;
  closeAllSidePanels('npcPanel');
  NPC_OPEN = o;
  G.flags = G.flags || {};
  if (!G.flags.npcMet) {
    G.flags.npcMet = true;
    G.player.san = clamp(G.player.san + 6, 0, 100);
    if (typeof addWild === 'function') addWild(-3, '遇到同类', { float: true });
    toast('营地边坐着个晒得黝黑的男人——他说自己叫老秦，是翻船的幸存者。在这座孤岛上看见活人，你鼻子一酸。（精神 +6，野性 -3）', 'good');
  }
  $('npcPanel').classList.remove('hidden');
  renderNpc();
  syncPanelPause();
  if (typeof sfx === 'function') sfx('uiOpen');
}
function closeNpc() {
  const p = $('npcPanel'); if (p) p.classList.add('hidden');
  NPC_OPEN = null;
  syncPanelPause();
  if (typeof sfx === 'function') sfx('uiClose');
}
function renderNpc() {
  if (!G || !NPC_OPEN) return;
  const o = NPC_OPEN, day = dayOf(G);
  const body = $('npcBody'); if (!body) return;
  const talked = o.talkDay === day;
  const traded = o.tradeDay === day;
  const fed = o.feedDay === day;
  const asked = o.askDay === day;
  const loreIdx = (o.talkCount || 0) % NPC_LORE.length;
  const cooked = npcFindCooked();
  const canStone = invCount('stone') >= 2;
  const canFish = invCount('fish_raw') >= 1;
  const tradeReady = !traded && (canStone || canFish);
  const tradeWhy = traded ? '今天已经交换过了，明天再来。' : (canStone ? '用 2 块石头帮他补灶，他回赠 1 个急救包。' : (canFish ? '送他 1 条生鱼，他回赠 1 份烤鱼和 1 块破布。' : '需要 2 块石头或 1 条生鱼才能交换。'));
  body.innerHTML = `
    <div class="npcCard">
      <b>老秦</b> · 前跑船木匠，在岛上已经撑了四个多月。头发乱糟糟的，正蹲在用贝壳垒的小灶前拨火。
      <div class="npcQuote" style="margin-top:6px">${talked ? '「今天话匣子已经合上啦，去忙你的吧。」' : NPC_LORE[loreIdx]}</div>
    </div>
    <div class="npcBtns">
      <button id="npcTalk" ${talked ? 'disabled' : ''}>坐下来听老秦唠一会儿<small>${talked ? '今天已经聊过了' : '精神 +10，野性 -2，每天一次'}</small></button>
      <button id="npcTrade" ${tradeReady ? '' : 'disabled'}>和老秦交换补给<small>${tradeWhy}</small></button>
      <button id="npcAsk" ${asked ? 'disabled' : ''}>打听岛上的情况<small>${asked ? '今天已经问过了' : '标出最近一个未开的补给箱方向与位置，每 2 天一次'}</small></button>
      <button id="npcFeed" ${(fed || !cooked) ? 'disabled' : ''}>分给老秦一份熟食<small>${fed ? '今天已经分过了' : cooked ? `消耗 1 份${ITEMS[cooked].n}：精神 +8，野性 -5` : '需要一份熟食（烤熟的食物 / 风干鱼 / 饼干）'}</small></button>
    </div>
    <div class="bagTip">老秦不会跟你走，也不会替你打架——但在这座孤岛上，能说句话的人本身就很稀缺。</div>`;
  if ($('npcTalk')) $('npcTalk').onclick = () => {
    if (o.talkDay === day) return;
    o.talkDay = day; o.talkCount = (o.talkCount || 0) + 1;
    G.player.san = clamp(G.player.san + 10, 0, 100);
    if (typeof addWild === 'function') addWild(-2, '老秦的闲话', { float: true });
    toast('你听老秦讲了半天海上旧事，心里松快不少。（精神 +10，野性 -2）', 'good');
    renderNpc(); afterBagChange();
  };
  if ($('npcTrade')) $('npcTrade').onclick = () => {
    if (o.tradeDay === day) return;
    if (invCount('stone') >= 2) {
      take('stone', 2); give('bandage', 1);
      toast('老秦收下 2 块石头补灶，塞给你 1 个急救包：「拿着，岛上用得着。」', 'good');
    } else if (invCount('fish_raw') >= 1) {
      take('fish_raw', 1); give('fish_c', 1); give('cloth', 1);
      toast('老秦接过生鱼烤得滋滋响，分你一条烤鱼和一块破布。', 'good');
    } else return;
    o.tradeDay = day;
    if (typeof sfx === 'function') sfx('craft');
    renderNpc(); afterBagChange();
  };
  if ($('npcAsk')) $('npcAsk').onclick = () => {
    if (o.askDay === day) return;
    const p = G.player;
    let best = null, bd = 1e9;
    for (const q of G.objs) {
      if (q.t !== 'cache' || q.looted) continue;
      const d = Math.hypot(q.x - o.x, q.y - o.y);
      if (d < bd) { bd = d; best = q; }
    }
    o.askDay = day;
    if (!best) {
      toast('老秦挠挠头：「附近的箱子都被你翻遍了吧？往岛更深处找找。」', 'good');
    } else {
      // 在小地图上翻开补给箱周围一圈，并提示方向/距离
      const dx = best.x - p.x, dy = best.y - p.y;
      const ang = Math.atan2(dx - dy, dx + dy); // 等距屏幕方向近似
      const dirs = ['东', '东南', '南', '西南', '西', '西北', '北', '东北'];
      const di = Math.round(((ang + Math.PI * 2) % (Math.PI * 2)) / (Math.PI / 4)) % 8;
      for (let yy = Math.floor(best.y) - 7; yy <= Math.floor(best.y) + 7; yy++) for (let xx = Math.floor(best.x) - 7; xx <= Math.floor(best.x) + 7; xx++) {
        if (xx < 0 || yy < 0 || xx >= G.size || yy >= G.size) continue;
        if (Math.hypot(xx - best.x, yy - best.y) <= 7) G.seen[yy * G.size + xx] = 1;
      }
      G.flags = G.flags || {}; G.flags.cacheHint = { x: best.x, y: best.y, until: G.gm + 1440 };
      toast(`老秦用树枝在沙地上比划：往${dirs[di]}走大约 ${Math.round(Math.hypot(dx, dy))} 格，有个没撬开的补给箱，他已经帮你在地图上标了。`, 'good');
    }
    renderNpc(); updateHUD(true);
  };
  if ($('npcFeed')) $('npcFeed').onclick = () => {
    if (o.feedDay === day) return;
    const id = npcFindCooked(); if (!id) return;
    take(id, 1);
    o.feedDay = day;
    G.player.san = clamp(G.player.san + 8, 0, 100);
    if (typeof addWild === 'function') addWild(-5, '分食给老秦', { float: true });
    toast(`你把一份${ITEMS[id].n}递给老秦。他愣了愣，掰成两半，把大的那半又塞回你手里。（精神 +8，野性 -5）`, 'good');
    renderNpc(); afterBagChange();
  };
}

/* ---------- 人性试炼弹层 ---------- */
function showTrialModal() {
  const ov = $('trialOverlay'); if (!ov) return;
  const cooked = npcFindCooked();
  $('trialTitle').textContent = '火堆边，那股冲动又冒出来了';
  $('trialText').innerHTML = cooked
    ? `火堆上还温着一份${ITEMS[cooked].n}。可你盯着火光，忽然觉得生肉的血腥味比什么都香，手指不自觉地抠紧了掌心。<br><br>你可以把熟食吃下去，用热乎的人间味道把那股野性压回去；也可以任由它在血管里烧起来——更快、更狠，但离人更远一步。`
    : '火堆边什么都没有。你饿得发慌，手边没有熟食，只有胃里那股越想越凶的欲望，和血管里咝咝作响的什么东西。<br><br>你可以咬紧牙关硬扛过去；也可以松开缰绳，让那股野性烧起来——更快、更狠，但离人更远一步。';
  $('trialA').textContent = cooked ? `吃掉${ITEMS[cooked].n}，守住人性（消耗 1 份熟食 · 野性 -10 · 精神 +5）` : '咬牙硬扛（野性 -4 · 精神 -8）';
  $('trialB').textContent = '松开缰绳，顺从野性（野性 +10 · 饱食 +20 · 12 小时内近战伤害 +10% · 精神 -6）';
  $('trialA').onclick = () => resolveWildTrial('resist');
  $('trialB').onclick = () => resolveWildTrial('yield');
  ov.classList.remove('hidden');
  if (G) { G._trialOpen = true; G.paused = true; }
}
function resolveWildTrial(choice) {
  if (!G || !G._trialOpen) return;
  const p = G.player;
  G.flags = G.flags || {};
  G._trialOpen = false;
  $('trialOverlay').classList.add('hidden');
  if (choice === 'resist') {
    const id = npcFindCooked();
    if (id) {
      take(id, 1);
      p.san = clamp(p.san + 5, 0, 100);
      if (typeof addWild === 'function') addWild(-10, '守住人性', { float: true });
      toast(`你慢慢吃掉那份${ITEMS[id].n}，热乎的油脂味把血腥冲动压了回去。（野性 -10，精神 +5）`, 'good');
    } else {
      p.san = clamp(p.san - 8, 0, 100);
      if (typeof addWild === 'function') addWild(-4, '咬紧牙关', { float: true });
      toast('你咬住手背硬扛过去，疼得清醒了一点。（野性 -4，精神 -8）', 'good');
    }
    G.flags.trialsResisted = (G.flags.trialsResisted || 0) + 1;
  } else {
    p.hunger = clamp(p.hunger + 20, 0, 100);
    p.san = clamp(p.san - 6, 0, 100);
    if (typeof addWild === 'function') addWild(10, '顺从野性', { float: true });
    G.feralSurgeUntil = G.gm + 720;
    G.flags.trialsYielded = (G.flags.trialsYielded || 0) + 1;
    toast('你听见自己喉咙里发出一声不像人的低吼，饱腹感和力量一齐涌上来。（野性 +10，12 小时内伤害 +10%）', 'warn');
  }
  if (typeof sfx === 'function') sfx(choice === 'resist' ? 'ack' : 'crit');
  syncPanelPause(); afterBagChange();
}