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
  const tips = ['你在沙滩上醒来，头还有点晕……', 'WASD 移动，按 Shift 切换走路 / 跑步模式（跑步更耗体力，不用长按），靠近物体按 F 互动。', '摘椰子、找水塘、捡浮木——天黑前生一堆火。', '口袋里的镁棒配干草/棕榈叶就能生火：点营火时自动用。', '岛中央的岩山上有被碎石堵住的洞穴：带上石镐凿开，就是一间现成的庇护所。', '丛林里有竹林、野香蕉丛、野木瓜树和蜂巢；塘边能挖泥。按 C 看看能用竹子、泥块造些什么。'];
  let i = 0;
  const t = setInterval(() => { if (!G || curScreen !== 'game') { clearInterval(t); return; } toast(tips[i++], 'good'); if (i >= tips.length) clearInterval(t); }, 900);
  saveGame();
}
