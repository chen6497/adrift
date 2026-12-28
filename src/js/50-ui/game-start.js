/* =========================================================
 * 开始游戏
 * ========================================================= */
function startGame(cfg) {
  G = newGame(cfg);
  buildTerrainCanvas(G);
  buildStatsDom();
  showScreen('game');
  $('craftPanel').classList.add('hidden');
  buildHotbar();
  updateHUD(true);
  updateRunModeUI();
  const tips = [
    '你在沙滩上醒来，头还有点晕……左上角有生存指引卡，跟着金色箭头走。',
    'WASD 移动，Shift 切换走 / 跑（跑步耗精力），F 互动；按 ? 可随时打开「操作与生存手册」。',
    '天黑前生一堆火：出生点附近有干草，营火要木材×2 + 干草×3，镁棒会自动引火。第一夜最多只来 1 只野兽，有火它就不敢靠近。',
    '岛心岩山有石窟（带镐凿开，会塌、不能当庇护所）和千年巨榕（按 F 歇脚回精神，还能挡陨石气浪）。',
    '幸存者老秦能交谈、交换、打听补给箱；补给箱与陨石岩藏着金子，可打金镐 / 金斧 / 金矛 / 金护符。野性 35~89 会触发「人性试炼」二选一。',
    '战斗别只会连点：出手、翻滚（E）都耗精力；按住 Z 格挡、看准前摇瞬间挡下可完美招架并反击。陨石落地前 7 秒警报，跑出 5 格外或翻滚躲避。',
    '背包既看格也看负重：超过负重上限 25% 就变慢，满重定身且拿不了新东西；按 B 分类 / 搜索 / 丢最重，多余的存木箱。',
    '不想干等救援：凑齐材料在靠海沙滩扎木筏（按 F 推筏出海）主动离岛；每 6 天 17:00 野人来袭，提前立尖刺拒马。',
  ];
  let i = 0;
  const t = setInterval(() => {
    if (!G || curScreen !== 'game') { clearInterval(t); return; }
    toast(tips[i++], 'good');
    if (i >= tips.length) clearInterval(t);
  }, 7000);
  // 新开局若还有上一局残留的提示条，先清空，避免开局糊满屏幕
  const tb = $('toasts'); if (tb) tb.innerHTML = '';
  saveGame();
}
