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
  const tips = ['你在沙滩上醒来，头还有点晕……', 'WASD 移动，按 Shift 切换走路 / 跑步模式（跑步更耗体力，不用长按），靠近物体按 F 互动。', '摘椰子、找水塘、捡浮木——天黑前生一堆火。', '口袋里的镁棒配干草/棕榈叶就能生火：点营火时自动用。', '岛中央的岩山上有被碎石堵住的石窟：带上石镐凿开能翻出石料和旧物，但洞会塌，不能当庇护所——想安稳过夜还得自己盖。', '岛中央还有一棵千年巨榕：雨天挡雨、白天遮阴，按 F 可在树下歇脚恢复精神。丛林里有竹林、野香蕉丛、野木瓜树和蜂巢；按 C 看看能造什么。', '岛上散落着遇难者留下的补给箱（小地图金色标记），撬开能拿到物资和前人线索；夜里手里有火把，还有机会把扑来的野兽逼退。'];
  let i = 0;
  const t = setInterval(() => { if (!G || curScreen !== 'game') { clearInterval(t); return; } toast(tips[i++], 'good'); if (i >= tips.length) clearInterval(t); }, 900);
  saveGame();
}
