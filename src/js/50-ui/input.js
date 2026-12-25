/* =========================================================
 * 输入
 * ========================================================= */
window.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (curScreen === 'cg') { if (k === 'escape' || k === ' ' || k === 'enter') startGame(cg.pending); return; }
  if (curScreen !== 'game' || !G) return;
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'].includes(k)) { KEYS[k] = true; return; }
  if (e.repeat) return;
  if (k === 'f') tryInteract();
  else if (k === 'j') tryStrike('hand');
  else if (k === 'k') tryStrike('kick');
  else if (k === 'h') toggleStatusBars();
  else if (k === 'x') tryDemolish();
  else if (k === 'c') toggleCraft();
  else if (k === 'v') toggleAttr();
  else if (k === 't') doExercise();
  else if (k === 'q') cycleWeapon();
  else if (k === 'm') G.showMap = !G.showMap;
  else if (k === 'r') doTally();
  else if (k === 'escape') {
    if (!$('craftPanel').classList.contains('hidden')) toggleCraft();
    else if ($('attrPanel') && !$('attrPanel').classList.contains('hidden')) toggleAttr();
    else G.showMap = false;
  }
  else if (k === ' ') { G.speed = G.speed === 0 ? 1 : 0; syncSpeedBtns(); }
  else if (/^[0-9]$/.test(k)) {
    const n = k === '0' ? 9 : (+k - 1);
    const ids = Object.keys(G.inv).sort((a, b) => ITEM_ORDER.indexOf(a) - ITEM_ORDER.indexOf(b));
    if (ids[n]) useItem(ids[n]);
  }
});
window.addEventListener('keyup', e => { KEYS[e.key.toLowerCase()] = false; });
window.addEventListener('blur', () => { for (const k in KEYS) KEYS[k] = false; if (curScreen === 'game' && G && !G.over) saveGame(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && curScreen === 'game' && G && !G.over) saveGame(); });
window.addEventListener('beforeunload', () => { if (curScreen === 'game' && G && !G.over) saveGame(); });

function syncSpeedBtns() {
  document.querySelectorAll('#speedBtns button').forEach(b => b.classList.toggle('on', +b.dataset.sp === G.speed));
}
