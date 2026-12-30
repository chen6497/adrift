/* =========================================================
 * 输入
 * ========================================================= */
window.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (curScreen === 'cg') { if (k === 'escape' || k === ' ' || k === 'enter') startGame(cg.pending); return; }
  if (curScreen !== 'game' || !G) return;
  // v0.41：人性试炼弹层打开时只能点选项；禁止 B/C/V/F/Space 等在这里改暂停态或放游戏偷跑
  if (G._trialOpen) { if (k === '?') toggleHelp(); return; }
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) { KEYS[k] = true; return; }
  if (e.repeat) return;
  if (k === 'z') { KEYS.z = true; return; }   // v0.39：按住格挡 / 按下瞬间完美招架
  if (k === 'shift') { toggleRunMode(); return; }
  if (k === '?') { toggleHelp(); return; }
  if (k === 'f') tryInteract();
  else if (k === 'g') {
    if (G.target && (G.target.t === 'campfire' || G.target.t === 'stove') && typeof cookAtFire === 'function') cookAtFire(G.target);
    else toast('先面向燃着的营火或泥灶，再按 G 烤制食物（F 键负责生火 / 添柴）。');
  }
  else if (k === 'y') {
    if (G.target && G.target.t === 'workbench' && typeof tryPolishWeapon === 'function') tryPolishWeapon(G.target);
    else if (typeof tryCampUpgrade === 'function') tryCampUpgrade();
  }
  else if (k === 'j') tryStrike('hand');
  else if (k === 'k') tryStrike('kick');
  else if (k === 'e') tryDodge();
  else if (k === 'h') toggleStatusBars();
  else if (k === 'x') tryDemolish();
  else if (k === 'c') toggleCraft();
  else if (k === 'v') toggleAttr();
  else if (k === 'b') toggleBag();
  else if (k === 't') doExercise();
  else if (k === 'q') cycleWeapon();
  else if (k === 'm') G.showMap = !G.showMap;
  else if (k === 'r') doTally();
  else if (k === 'escape') {
    if (typeof panelOpen === 'function' && panelOpen('helpPanel')) closeHelp();
    else if (typeof panelOpen === 'function' && panelOpen('npcPanel')) closeNpc();
    else if (typeof panelOpen === 'function' && panelOpen('chestPanel')) closeChest();
    else if (typeof panelOpen === 'function' && panelOpen('bagPanel')) toggleBag();
    else if (typeof panelOpen === 'function' && panelOpen('craftPanel')) toggleCraft();
    else if (typeof panelOpen === 'function' && panelOpen('attrPanel')) toggleAttr();
    else G.showMap = false;
  }
  else if (k === ' ') {
    // v0.41：暂停时记住暂停前的倍速，继续时恢复（不再一律掉回 1×）
    if (G.speed === 0) G.speed = (G._pauseSpeed > 0 ? G._pauseSpeed : 1);
    else { G._pauseSpeed = G.speed; G.speed = 0; }
    syncSpeedBtns();
  }
  else if (/^[0-9]$/.test(k)) {
    const n = k === '0' ? 9 : (+k - 1);
    const ids = (typeof hotbarIds === 'function') ? hotbarIds() : Object.keys(G.inv).sort((a, b) => ITEM_ORDER.indexOf(a) - ITEM_ORDER.indexOf(b));
    if (ids[n]) useItem(ids[n]);
  }
});
window.addEventListener('keyup', e => { const k = e.key.toLowerCase(); if (k === 'shift') return; KEYS[k] = false; });   // Shift 是切换键，松手不改变走/跑模式
window.addEventListener('blur', () => { for (const k in KEYS) KEYS[k] = false; if (curScreen === 'game' && G && !G.over) saveGame(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && curScreen === 'game' && G && !G.over) saveGame(); });
window.addEventListener('beforeunload', () => { if (curScreen === 'game' && G && !G.over) saveGame(); });

function syncSpeedBtns() {
  document.querySelectorAll('#speedBtns button').forEach(b => b.classList.toggle('on', +b.dataset.sp === G.speed));
}

/* v0.24：Shift 不再是按住奔跑，而是切换「走路 ↔ 跑步」模式（松手保持，再按切回） */
function updateRunModeUI() {
  const b = $('hbRun'); if (!b || !G || !G.player) return;
  const run = !!G.player.runMode;
  b.textContent = run ? '跑步模式 Shift' : '走路模式 Shift';
  b.classList.toggle('on', run);
  const tip = document.getElementById('keysTip'); if (tip) tip.dataset.run = run ? '1' : '0';
}
function toggleRunMode() {
  if (!G || !G.player) return;
  G.player.runMode = !G.player.runMode;
  updateRunModeUI();
  updateHUD(true);
  toast(G.player.runMode ? '已切换为跑步模式（再按 Shift 切回走路）' : '已切换为走路模式（再按 Shift 切换跑步）', 'good');
}
