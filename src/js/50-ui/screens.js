/* =========================================================
 * UI：屏幕切换 / 开局 / 商店 / 图鉴 / HUD / CG / 输入 / 主循环
 * ========================================================= */
let curScreen = 'menu';
let hudTimer = 0, hotSig = '', craftTimer = 0;
const startSel = { diffKey: 'survivor', gender: 'm', char: 'survivor', carry: [], days: 30, size: 880, rich: 1, daySec: 240, challenge: 'none', shortRun: false };
const cg = { t: 0, phase: 'storm', flash: 0, boltSeed: 1, awake: 0, lines: [], lineIdx: -2, pending: null, timing: [] };

const SCREEN_IDS = ['scr-menu', 'scr-start', 'scr-shop', 'scr-codex', 'scr-end'];
function showScreen(s) {
  curScreen = s;
  const map = { menu: 'scr-menu', start: 'scr-start', shop: 'scr-shop', codex: 'scr-codex', end: 'scr-end' };
  SCREEN_IDS.forEach(id => $(id).classList.toggle('hidden', map[s] !== id));
  $('hud').classList.toggle('hidden', s !== 'game');
  $('cg').classList.toggle('hidden', s !== 'cg');
  if (s !== 'game') {
    if (typeof closeAllSidePanels === 'function') closeAllSidePanels();
    else $('craftPanel').classList.add('hidden');
    if (typeof G !== 'undefined' && G && !G.over) G.paused = false;
  }
  // v0.29：按画面切 BGM（游戏内由 audioFrameUpdate 按昼夜 / 战斗实时切换）
  if (typeof musicSet === 'function') {
    if (s === 'cg') musicSet('cg');
    else if (s === 'end') musicSet('end');
    else if (s !== 'game') musicSet('menu');
  }
}
