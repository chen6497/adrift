/* =========================================================
 * UI：屏幕切换 / 开局 / 商店 / 图鉴 / HUD / CG / 输入 / 主循环
 * ========================================================= */
let curScreen = 'menu';
let hudTimer = 0, hotSig = '', craftTimer = 0;
const startSel = { diffKey: 'survivor', gender: 'm', char: 'survivor', carry: [], days: 30, size: 72, rich: 1, daySec: 240 };
const cg = { t: 0, phase: 'storm', flash: 0, boltSeed: 1, awake: 0, lines: [], lineIdx: -2, pending: null, timing: [] };

const SCREEN_IDS = ['scr-menu', 'scr-start', 'scr-shop', 'scr-codex', 'scr-end'];
function showScreen(s) {
  curScreen = s;
  const map = { menu: 'scr-menu', start: 'scr-start', shop: 'scr-shop', codex: 'scr-codex', end: 'scr-end' };
  SCREEN_IDS.forEach(id => $(id).classList.toggle('hidden', map[s] !== id));
  $('hud').classList.toggle('hidden', s !== 'game');
  $('cg').classList.toggle('hidden', s !== 'cg');
  if (s !== 'game') { $('craftPanel').classList.add('hidden'); }
}
