/* =========================================================
 * v0.38 帮助面板 / 漂流者营地 NPC / 人性试炼弹层
 * ========================================================= */
const HELP_HTML = `
  <h4>按键操作</h4>
  <div class="helpGrid">
    <div><kbd>W A S D</kbd>移动</div><div><kbd>Shift</kbd>切换走路 / 跑步</div>
    <div><kbd>F</kbd>互动 / 使用当前武器攻击</div><div><kbd>J</kbd>手击　<kbd>K</kbd>脚踢（各耗精力）</div>
    <div><kbd>E</kbd>翻滚闪避（0.30s 无敌，耗 24 精力）</div><div><kbd>Z</kbd>按住格挡 · 按下瞬间完美招架</div>
    <div><kbd>Q</kbd>切换武器　<kbd>X</kbd>拆设施</div><div><kbd>G</kbd>烤肉　<kbd>Y</kbd>庇护所原址升级 / 木工台打磨</div>
    <div><kbd>B</kbd>背包（点 ☆ 锁快捷栏）　<kbd>C</kbd>制作</div><div><kbd>V</kbd>属性　<kbd>T</kbd>锻炼　<kbd>M</kbd>地图</div>
    <div><kbd>1~0</kbd>快捷使用（★ 优先占位）　<kbd>R</kbd>刻日</div><div><kbd>H</kbd>显隐状态栏　<kbd>Space</kbd>暂停</div>
    <div><kbd>Space</kbd>暂停 / 继续（恢复暂停前的倍速）</div><div><kbd>?</kbd>打开本手册　<kbd>Esc</kbd>关闭面板</div>
  </div>
  <h4>生存循环</h4>
  <div class="helpNote">先割草、去沙滩捡<b>浮木</b>（每块 1~2 份木材；椰子树只给椰子和棕榈叶，没有斧头砍不了乔木），按 C 做营火并用镁棒点燃；天黑前搭好庇护所。左上角常显<b>生命 / 饱食 / 水分 / 精力 / 精神 / 人性 / 野性</b>，体温、潮湿、负重收在下方摘要行，点「更多」可展开成完整状态条。饱食、水分、精神任一归零都会持续掉血。<br>
  <b>保暖与营火（v0.43）</b>：窝棚 / 竹棚 / 竹屋 / 石木屋分别提供挡寒 <b>+4 / +6 / +9 / +12</b>，屋檐挡雨淋湿减半以上（普通屋檐只受 35% 雨湿，巨榕树冠 60%）；营火点燃自带燃料，上限 130，燃料低于 40 时按 <kbd>F</kbd> 优先添柴、不被烤肉抢走，按 <kbd>G</kbd> 随时专门烤肉。对庇护所按 <kbd>Y</kbd> 可<b>原址升级</b>（窝棚 → 竹棚 → 竹屋 → 石木屋），不用拆掉重盖。第 1 夜不会有夜兽来犯，安心学生火。错过救援日的飞机也不会结束游戏：可以扎木筏离岛，或一直活到第 60 天。</div>
  <h4>战斗：精力、翻滚、格挡与招架</h4>
  <div class="helpNote"><b>精力</b>是战斗核心：手击耗 12（小刀 9）、脚踢耗 10、翻滚耗 24、格挡每秒耗 6。出手 / 翻滚 / 格挡后有约 1 秒恢复延迟，静止每秒只回 7，奔跑每秒耗 4.5；精力见底就挥不出下一击、滚不动也举不住格挡。<br>
  <b>E 翻滚</b>：压低重心团身前滚翻 0.30 秒，全程无敌，冷却 1.05 秒，滚过攻击可获得 0.8 秒<b>反击窗口</b>（下一击伤害 ×1.35）。<br>
  <b>Z 格挡 / 完美招架</b>：按住 Z 缓慢横移并举臂格挡，普通格挡只吃 35% 伤害；在<b>按下 Z 后 0.22 秒内</b>迎上攻击触发<b>完美招架</b>——0 伤害、伴随暖白慢闪反馈并立刻获得反击窗口。<br>
  <b>看招拆招</b>：野猪（獠牙挑 / 冲撞 / 蓄力猛撞）、花斑蛇（毒牙快咬 / 甩尾抽击 / 盘身扑咬）、野人（挥棒横扫 / 快速突刺 / 蓄力破防）出手前都会亮招式名与前摇条——<b>直接走开或按 E 翻滚就能躲开</b>，黄圈招可在落招瞬间按 Z 招架；<b>红字「蓄力破防 / 蓄力猛撞」会破掉一直按住的普通格挡</b>，要么走开翻滚，要么卡准时机完美招架。动物挨打后不再零帧瞬间咬人。<br>
  <b>武器特色与平衡</b>：铁矛（28）与金矛（32）伤害不再断崖碾压——金矛强在出手最快（0.62s）、暴击倍率 2.25 与 2.1 格手长，铁矛胜在均衡耐用。斧类每次命中都能打出踉跄并打断蓄力（对动物还能「破招」打断前摇），对已经在踉跄的野人还会额外延长 0.25 秒；镐类（石镐 / 铁镐 / 金镐）破甲 +20%；矛类对大型动物 +25%、对蓄力目标穿刺 +25%，手长按竹矛 1.75 格 / 铁矛 1.9 格 / 金矛 2.1 格递增；小刀出手快、耗精力更少。<br>
  野人分<b>斥候</b>（快而脆、打完绕圈）、<b>壮汉</b>（慢而重、暴击也难打退）、<b>精英</b>（每波最多 1 个）。尖刺拒马能替你挡刀但会掉耐久。</div>
  <h4>人性 / 野性</h4>
  <div class="helpNote">吃生食、喝生水、受伤、精神低于 30 都会推高野性；野性 ≥25 起就增加近战伤害（25 / 50 / 75 三档分别 +6% / +14% / +24%），但 50 起精神上限被压低到 80、75 只剩 60，满 100 会沦为野人失败。烤熟的食物、急救包、庇护所安睡、刻日、巨榕静心（精神 +14、野性 -2）、与老秦相处都能拉回人性。<b>金护符</b>只让野性增长 -10%，是护身符不是免罪符。野性在 <b>35~89</b> 时会触发<b>人性试炼</b>（约每天一次）：有熟食时吃掉可换野性 -10、精神 +5；没有熟食硬扛只回野性 -2，却要付出精神 -14、生命 -4 的代价；也可以顺从野性换饱腹 +20、野性 +10 与 12 小时内近战 +10%（同时获得 12 小时狂暴增幅）。</div>
  <h4>背包与快捷栏</h4>
  <div class="helpNote">20 格背包按种类叠放，但每件物品都有重量；总重超过负重上限（初始 30 kg，体魄越高越高）25% 开始减速，满重一步也走不动、也捡不了新东西。按 <kbd>B</kbd> 可按分类 / 名称过滤、搜索与排序；<b>「丢最重」需要再点一次确认，且不会选你当前装备的武器</b>。<br>
  <b>★ 星标锁定快捷栏</b>：在背包面板点物品右上角的 <b>☆</b>，它会变成 ★ 并优先占住底部 <kbd>1~0</kbd> 快捷键位（按锁定先后顺序），最多锁 10 种；没锁定的位置自动按「食物药品 → 工具 → 材料」排。木箱支持「全部存入」「只存材料食物」「尽量取出」。<br>
  <b>制作取材</b>：按 <kbd>C</kbd> 制作时材料可由背包与 4 格内的木箱共同提供（面板里会标出含箱数量）；像石木屋这种总重超过随身负重上限的大工程，把材料分批存进附近木箱再站到箱边制作即可。</div>
  <h4>营地设施与老秦</h4>
  <div class="helpNote">在出生点到岛心的半路上能找到<b>漂流者老秦</b>：每天可交谈一次（精神 +4）；每天可交换一次补给（3 石块 → 1 急救包；或 1 生鱼 → 1 烤鱼 + 1 破布）；每 <b>3 天</b>可打听一次最近的未开补给箱；分一份熟食给他（精神 +8、野性 -5）。他还有<b>两段托付</b>：①帮老秦修灶棚（木材×3 + 石块×3 → 燧石×2 + 绳索×1，并标出最近补给箱）；②给老秦带一份熟食（→ 铁片×1、精神 +10、野性 -3）。<br>
  <b>老秦的每日委托（系列六天）</b>：两段托付做完后解锁。老秦每天点一份物资（补灶棚木草 → 垒石灶石藤 → 晒鱼架竹竿绳 → 过冬生鱼 → 磨刀铁与硬木 → 火绒大叶粗盐），每天可交付一次，回赠药品、绳索、铁片、金片等实用物资。<b>六份全部完成后，老秦会交出「海水过滤器蓝图」</b>。<br>
  <b>潮脊巨兽与海水过滤器</b>：岩山北面的礁石滩上盘踞着 Boss <b>潮脊巨兽</b>（165 生命，钳击 / 甩尾横扫 / 蓄力破防三招，蓄力时会逼近追打，跑远可脱战）。击败它必得<b>海晶滤芯</b>（背包满了会原地变成补给箱，绝不弄丢滤芯）和铁片石料。带着蓝图 + 海晶滤芯 + 竹竿×4 + 湿泥×3 + 石块×3，在<b>靠海沙滩</b>建造<b>海水过滤器</b>：不用燃料，每小时自动滤出约 1 杯干净竹杯水（最多存 4 杯），按 F 收取。<br>
  <b>营地成长设施</b>：<b>木工台</b>（按 F 或 Y 打磨当前武器，每把永久 +3 伤害限一次；站在旁边 4 格内制作东西额外涨巧手）；<b>营地灯</b>（点亮后夜里 4.5 格内精神回升、蚊虫不近身、体感更暖，灯灭需火绒重燃）；<b>大晾晒架</b>（一次挂 3 条生鱼，2.5 小时风干成耐放的风干鱼）。<br>
  <b>雨水收集器</b>（竹竿×3、藤蔓×1、大叶×2）只在<b>下雨 / 暴雨</b>时自动接水，晴天一滴也接不到；最多存 <b>4 杯</b>，按 F 收成竹杯水，每杯只让野性 -0.15，不能再靠它把野性线做穿。</div>
  <h4>随机事件、天气与野性</h4>
  <div class="helpNote"><b>陨石</b>：每 <b>1.5~4 个游戏日</b>随机坠落一颗（开局首颗 5~16 小时），落地前有 7 秒警报（按现实秒计时，2×/4× 倍速不会偷时间）、HUD 倒计时与落点危险圈；跑出危险圈、按 <kbd>E</kbd> 翻滚无敌，或按住 <kbd>Z</kbd> 在 0.22 秒内迎击<b>完美招架气浪</b>（0 伤害；普通格挡只吃 35%），也可躲在巨榕 / 石窟旁挡掉 70% 气浪。每颗陨石有 <b>25%</b> 概率直冲你的营地（落在目标 0~2 格内），其余只轻度避开营地 4 格（前 8 次尝试）：<b>庇护所、设施、农田、老秦营地、木筏和植被都会被砸</b>——石木屋 -25%（正中 -65%）、竹屋 -45%、竹棚 -62%、窝棚 -82%，普通设施直接摧毁，木筏会被砸散，老秦营地会记下受损，半径内植被与岩石直接抹平。预警中的陨石会随存档保留——存档 / 读档 / 切后台不能把它消掉。陨石岩可挖 3 层，产出石料 / 燧石 / <b>金子</b>（一颗共 6 石 + 3 金）；金子也能从约 <b>1/4</b> 的补给箱（保底 1 箱）与 <b>35%</b> 的精英野人身上获得，用于制作金镐、金斧、金矛、金护符。<br>
  <b>野人</b>：每 6 天黄昏一波，16:00 预警；第 N 波 N 人、单波最多 6 人、最多 1 个精英。<br>
  <b>夜间野兽</b>：每 <b>18 秒</b>判定一次，初始 <b>10%</b>，未中则翻倍；屋里有火最安全，但火会照常烧燃料，烧尽后照常判定；火把有概率逼退（熟睡刚惊醒那一下不认），拒马有 55% 概率挡退（睡着撞门时也会替庇护所挡）；<b>第 1 夜完全不刷夜兽</b>；每次袭击后有 <b>3 小时（180 分钟）</b>冷静期（睡着时同样生效，不会 18 秒连撞）。营火雨天只能搭在庇护所旁或巨榕树冠下，泥灶有顶随时可点。<br>
  <b>天气极端化</b>：连续晴天 / 多云满 <b>3 天</b>触发<b>干旱</b>——水塘见底喝不到水、营火烧得更费柴（耗柴 ×1.2），记得提前囤水、做雨水收集器以外的备用水（海水过滤器在干旱时照常工作）；连续下雨 / 暴雨满 <b>3 天</b>触发<b>山洪</b>——水塘水变浑浊、直接喝更容易生病，淋雨也更湿，用净水片、煮水或海水过滤器才稳妥。<br>
  <b>野性视听化</b>：野性 ≥50 时，视野边缘会渐渐发暗泛红，耳边响起低沉心跳，屏幕下方浮现荒野低语；老秦也会对你更加警惕，说话语气改变。多和老秦相处、吃熟食、安睡、刻日能把自己拉回来。</div>
  <h4>制作、目标、挑战与结局</h4>
  <div class="helpNote">按 C 打开制作面板：可按分类筛选、搜索配方或材料、勾选「只看可制作」，点配方右侧 ☆ 收藏置顶；配方按<b>起步与石器 → 农作与食物 → 铁器与高级设施 → 陨金与远航</b>四层展示。庇护所按 <kbd>Y</kbd> 可原址逐级升级。<br>
  <b>三段式目标</b>：开局 8 步新手引导 → 第 6~15 天「稳住营地与铁器」 → 第 16~30 天「老秦的委托」与海水过滤器 → 终局自由抉择（等救援 / 扎木筏 / 活到第 60 天成为岛之主人）。<br>
  <b>挑战词条与 7 天速通</b>：开局页可选<b>挑战词条</b>——无火夜（夜里点不着火，×1.25）、陨石雨（陨石间隔减半，×1.20）、猛兽潮（夜兽更凶更密，×1.20）、禁熟食（不能烤肉，×1.30），得分按倍率加成；开启<b>7 天速通</b>后救援日固定第 7 天，单独记入速通榜。结局演出会按基调切换光束 / 雨幕 / 余烬 / 潮雾与逐段入场动画，并响起对应和弦。</div>
`;
function buildHelpNav() {
  const body = $('helpBody'); if (!body) return;
  const hs = body.querySelectorAll('h4'); if (!hs.length) return;
  const nav = document.createElement('div'); nav.id = 'helpNav';
  hs.forEach((h, i) => {
    if (!h.id) h.id = 'helpSec' + (i + 1);
    h.classList.add('helpSection');
    const b = document.createElement('button');
    b.className = 'chip';
    b.textContent = h.textContent.replace(/\s+/g, '');
    b.onclick = () => h.scrollIntoView({ behavior: 'smooth', block: 'start' });
    nav.appendChild(b);
  });
  const top = document.createElement('button');
  top.className = 'chip top'; top.textContent = '↑ 回顶部';
  top.onclick = () => body.scrollTo({ top: 0, behavior: 'smooth' });
  nav.appendChild(top);
  body.insertBefore(nav, body.firstChild);
}
function toggleHelp() {
  if (!G || G.over) return;
  const panel = $('helpPanel'); if (!panel) return;
  if (panel.classList.contains('hidden')) {
    if ($('helpBody')) { $('helpBody').innerHTML = HELP_HTML; buildHelpNav(); }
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
/* v0.43 野性视听化：野性 ≥50 时老秦的话变得警惕、低沉，对话选项也随之改变 */
const NPC_WILD_LORE = [
  '「……你走近的时候，我下意识往后挪了半步。别介意，夜里林子里也有这种脚步声。」',
  '「你眼睛里那股劲，我见过。跑船那几年，在撞沉的船上见过一回。」',
  '「火堆边坐着吧，离我两步就好。人得离人近一点，才记得自己是个人。」',
  '「别把生肉带过来……我不是怕你抢，是怕你尝不出熟味了。」',
  '「我手里这把柴刀现在没往你那边放。你明白就行。」',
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
    G.player.san = clamp(G.player.san + 5, 0, 100);
    if (typeof addWild === 'function') addWild(-1, '遇到同类', { float: true });
    toast('营地边坐着个晒得黝黑的男人——他说自己叫老秦，是翻船的幸存者。在这座孤岛上看见活人，你鼻子一酸。（精神 +5，野性 -1）', 'good');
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
  if (typeof o.quest !== 'number') o.quest = 0;
  const talked = o.talkDay === day;
  const traded = o.tradeDay === day;
  const fed = o.feedDay === day;
  const askReady = !(o.askAt > -1e8) || (G.gm - o.askAt >= 4320);
  const loreList = (G.wild >= 50) ? NPC_WILD_LORE : NPC_LORE;
  const loreIdx = (o.talkCount || 0) % loreList.length;
  const cooked = npcFindCooked();
  const canStone = invCount('stone') >= 3;
  const canFish = invCount('fish_raw') >= 1;
  const tradeReady = !traded && (canStone || canFish);
  const tradeWhy = traded ? '今天已经交换过了，明天再来。' : (canStone ? '用 3 块石头帮他补灶，他回赠 1 个急救包。' : (canFish ? '送他 1 条生鱼，他回赠 1 份烤鱼和 1 块破布。' : '需要 3 块石头或 1 条生鱼才能交换。'));
  const qinSt = qinTaskProgress(o);
  let qinWhy = '', qinBtn = '', qinCan = false;
  if (!qinSt.unlocked) qinWhy = '先替老秦把最初两桩托付办妥（修灶棚、送熟食），他才敢把后面的事交给你。';
  else if (qinSt.done) qinWhy = '六天的物资都送齐了。老秦把「海水过滤器蓝图」交给了你——打倒岩山北面的潮脊巨兽拿海晶滤芯，就能造出淡水。';
  else {
    qinCan = !qinSt.todayDone;
    for (const k in qinSt.current.need) if (invCount(k) < qinSt.current.need[k]) qinCan = false;
    qinWhy = `${qinSt.current.say}<br>今日委托（第 ${qinSt.step + 1}/${qinSt.total} 份 · 每天一次）：${qinTodayNeedText(qinSt.current)}${qinSt.todayDone ? '　<b>今天已交付，明天再来。</b>' : ''}`;
    qinBtn = `交付今日物资 · ${qinSt.current.n}`;
  }
  let questHtml = '', questWhy = '', questBtn = '', questCan = false;
  if (o.quest === 0) {
    questCan = invCount('wood') >= 3 && invCount('stone') >= 3;
    questWhy = questCan ? '交付 木材×3、石块×3：老秦会把漏雨的灶棚修好，回赠 燧石×2、绳索×1，并帮你标出最近的补给箱。' : `帮老秦修灶棚：需要 木材×3（${invCount('wood')}/3）、石块×3（${invCount('stone')}/3）。`;
    questBtn = '帮老秦修好漏雨的灶棚';
  } else if (o.quest === 1) {
    questCan = !!cooked;
    questWhy = questCan ? `给老秦带一份${ITEMS[cooked].n}：他会把压箱底的铁片给你，并告诉你一段离岛的旧航线。` : '给老秦带一份熟食（烤熟的食物 / 风干鱼 / 饼干）：他会回赠 1 块铁片。';
    questBtn = '给老秦带一份热乎的熟食';
  } else {
    questWhy = `老秦的灶棚已经修好，他也吃上了你带的热食。现在他愿意把压箱底的铁片和旧航线都告诉你。（已完成）`;
  }
  body.innerHTML = `
    <div class="npcCard">
      <b>老秦</b> · 前跑船木匠，在岛上已经撑了四个多月。头发乱糟糟的，正蹲在用贝壳垒的小灶前拨火。
      <div class="npcQuote" style="margin-top:6px">${talked ? '「今天话匣子已经合上啦，去忙你的吧。」' : loreList[loreIdx]}</div>
    </div>
    <div class="npcCard">
      <b>老秦的每日委托</b> · ${qinSt.done ? '全部完成 · 已得海水过滤器蓝图' : `${qinSt.step}/${qinSt.total} 份`}
      <div style="margin-top:4px;color:#b9c8de">${qinWhy}</div>
      ${qinSt.unlocked && !qinSt.done ? `<div class="npcBtns" style="margin-top:7px"><button id="npcQinTask" ${qinCan ? '' : 'disabled'}>${qinBtn}</button></div>` : ''}
    </div>
    <div class="npcCard">
      <b>老秦的托付</b> · ${o.quest >= 2 ? '已了却两桩心事' : `进度 ${o.quest + 1}/2`}
      <div style="margin-top:4px;color:#b9c8de">${questWhy}</div>
      ${o.quest < 2 ? `<div class="npcBtns" style="margin-top:7px"><button id="npcQuest" ${questCan ? '' : 'disabled'}>${questBtn}</button></div>` : ''}
    </div>
    <div class="npcBtns">
      <button id="npcTalk" ${talked ? 'disabled' : ''}>坐下来听老秦唠一会儿<small>${talked ? '今天已经聊过了' : (G.wild >= 50 ? '他今天的话压低了些，听着反倒让人清醒（精神 +4，每天一次）' : '精神 +4（不再白送野性回落），每天一次')}</small></button>
      <button id="npcTrade" ${tradeReady ? '' : 'disabled'}>和老秦交换补给<small>${tradeWhy}</small></button>
      <button id="npcAsk" ${askReady ? '' : 'disabled'}>打听岛上的情况<small>${askReady ? '标出最近一个未开的补给箱方向与位置，每 3 天一次' : '老秦已经讲过这片海域了，过两天再来问'}</small></button>
      <button id="npcFeed" ${(fed || !cooked) ? 'disabled' : ''}>分给老秦一份熟食<small>${fed ? '今天已经分过了' : cooked ? `消耗 1 份${ITEMS[cooked].n}：精神 +8，野性 -5${G.wild >= 50 ? '（老秦把大的那半推回给你，手一直没松开柴刀）' : ''}` : '需要一份熟食（烤熟的食物 / 风干鱼 / 饼干）'}</small></button>
    </div>
    <div class="bagTip">老秦不会跟你走，也不会替你打架——但他有灶棚要修、有旧航线要讲；这座岛上能说句话的人本身就很稀缺。</div>`;
  if ($('npcQinTask')) $('npcQinTask').onclick = () => {
    if (qinDeliver(o)) { renderNpc(); afterBagChange(); updateHUD(true); }
  };
  if ($('npcQuest')) $('npcQuest').onclick = () => {
    if (!G || G.over) return;
    if (o.quest === 0) {
      if (invCount('wood') < 3 || invCount('stone') < 3) return;
      take('wood', 3); take('stone', 3);
      o.quest = 1;
      give('flint', 2); give('rope', 1);
      G.player.san = clamp(G.player.san + 6, 0, 100);
      // 顺手标出最近一个未开的补给箱
      let best = null, bd = 1e9;
      for (const q of G.objs) {
        if (q.t !== 'cache' || q.looted) continue;
        const d = Math.hypot(q.x - o.x, q.y - o.y);
        if (d < bd) { bd = d; best = q; }
      }
      if (best) {
        for (let yy = Math.floor(best.y) - 6; yy <= Math.floor(best.y) + 6; yy++) for (let xx = Math.floor(best.x) - 6; xx <= Math.floor(best.x) + 6; xx++) {
          if (xx < 0 || yy < 0 || xx >= G.size || yy >= G.size) continue;
          if (Math.hypot(xx - best.x, yy - best.y) <= 6) G.seen[yy * G.size + xx] = 1;
        }
        G.flags = G.flags || {}; G.flags.cacheHint = { x: best.x, y: best.y, until: G.gm + 1440 };
      }
      toast('你和老秦用木头和石头把漏雨的灶棚重新垒好。他翻出一块燧石、一截绳索塞给你：「后生，往那边走有个没撬开的箱子。」（精神 +6）', 'good');
      if (typeof sfx === 'function') sfx('craft');
    } else if (o.quest === 1) {
      const id = npcFindCooked(); if (!id) return;
      take(id, 1);
      o.quest = 2;
      give('iron', 1);
      G.player.san = clamp(G.player.san + 10, 0, 100);
      if (typeof addWild === 'function') addWild(-3, '老秦的托付', { float: true });
      toast(`老秦捧着那份${ITEMS[id].n}，吃得很慢。吃完他从怀里摸出一块磨得发亮的铁片，又在地上画了一条旧航线：「真想走，就顺着这条线出去。」（铁片×1，精神 +10，野性 -3）`, 'good');
      if (typeof sfx === 'function') sfx('ack');
    }
    renderNpc(); afterBagChange(); updateHUD(true);
  };
  if ($('npcTalk')) $('npcTalk').onclick = () => {
    if (o.talkDay === day) return;
    o.talkDay = day; o.talkCount = (o.talkCount || 0) + 1;
    G.player.san = clamp(G.player.san + 4, 0, 100);
    toast('你听老秦讲了半天海上旧事，心里松快了一点。（精神 +4）', 'good');
    renderNpc(); afterBagChange();
  };
  if ($('npcTrade')) $('npcTrade').onclick = () => {
    if (o.tradeDay === day) return;
    if (invCount('stone') >= 3) {
      take('stone', 3); give('bandage', 1);
      toast('老秦收下 3 块石头补灶，塞给你 1 个急救包：「拿着，岛上用得着。」', 'good');
    } else if (invCount('fish_raw') >= 1) {
      take('fish_raw', 1); give('fish_c', 1); give('cloth', 1);
      toast('老秦接过生鱼烤得滋滋响，分你一条烤鱼和一块破布。', 'good');
    } else return;
    o.tradeDay = day;
    if (typeof sfx === 'function') sfx('craft');
    renderNpc(); afterBagChange();
  };
  if ($('npcAsk')) $('npcAsk').onclick = () => {
    if (o.askAt > -1e8 && G.gm - o.askAt < 4320) return;
    const p = G.player;
    let best = null, bd = 1e9;
    for (const q of G.objs) {
      if (q.t !== 'cache' || q.looted) continue;
      const d = Math.hypot(q.x - o.x, q.y - o.y);
      if (d < bd) { bd = d; best = q; }
    }
    o.askAt = G.gm;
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
  $('trialA').textContent = cooked ? `吃掉${ITEMS[cooked].n}，守住人性（消耗 1 份熟食 · 野性 -10 · 精神 +5）` : '咬牙硬扛（野性 -2 · 精神 -14 · 生命 -4）';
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
      // v0.39：没有熟食硬扛的代价显著抬高，不再是无脑最优解
      p.san = clamp(p.san - 14, 0, 100);
      p.hp = clamp(p.hp - 4, 0, 100);
      if (typeof addWild === 'function') addWild(-2, '咬紧牙关', { float: true });
      toast('你咬住手背硬扛过去，牙齿把皮肉都咬破了，疼得眼前发黑。（野性 -2，精神 -14，生命 -4）', 'warn');
      if (p.hp <= 0 && typeof ending === 'function') { ending('wound'); return; }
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