/* =========================================================
 * 事件绑定
 * ========================================================= */
$('btnNew').onclick = openStart;
$('btnBackStart').onclick = () => { refreshMenu(); showScreen('menu'); };
$('btnContinue').onclick = () => {
  const s = loadGame(); if (!s) { toast('没有找到存档。'); return; }
  G = s; G.paused = false; G.speed = 1;
  buildTerrainCanvas(G);
  buildStatsDom(); showScreen('game'); buildHotbar(); updateHUD(true); syncSpeedBtns(); updateRunModeUI();
  toast('回到了岛上。', 'good');
};
$('btnShop').onclick = () => { renderShop(); showScreen('shop'); };
$('btnBackShop').onclick = () => { refreshMenu(); showScreen('menu'); };
$('btnCodex').onclick = () => { renderCodex(); showScreen('codex'); };
$('btnBackCodex').onclick = () => { refreshMenu(); showScreen('menu'); };
$('btnEndMenu').onclick = () => { G = null; refreshMenu(); showScreen('menu'); };
$('btnEndAgain').onclick = () => { G = null; openStart(); };
$('btnGo').onclick = () => {
  const d = DIFFS[startSel.diffKey];
  const days = +$('selDays').value, size = +$('selSize').value, rich = +$('selRich').value;
  const daySec = +$('selDayLen').value || 240;
  const seedTxt = $('inpSeed').value.trim();
  const seedInt = seedTxt ? seedFromStr(seedTxt) : Math.floor(rnd() * 1000000);
  if (hasSave()) clearSave();
  startCG({ days, size, rich, daySec, diffKey: startSel.diffKey, gender: startSel.gender, char: startSel.char, carry: startSel.carry.slice(0, d.slots), seedInt });
};
$('cgSkip').onclick = () => { if (curScreen === 'cg') startGame(cg.pending); };
$('btnCloseCraft').onclick = () => toggleCraft();
$('hbCraft').onclick = () => toggleCraft();
$('hbAttr').onclick = () => toggleAttr();
$('btnCloseAttr').onclick = () => toggleAttr();
$('hbBag').onclick = () => toggleBag();
$('bagMeter').onclick = () => toggleBag();
$('btnCloseBag').onclick = () => toggleBag();
$('btnCloseChest').onclick = () => closeChest();
// v0.29 音频开关（主界面右下 / 游戏内右下 HUD 按钮同效）
$('btnMusic').onclick = () => toggleMusic();
$('btnSfx').onclick = () => toggleSfx();
$('hbMusic').onclick = () => toggleMusic();
$('hbSfx').onclick = () => toggleSfx();
// 按钮点击的轻提示音（捕获阶段：即使按钮本身会切面板也先响一下）
document.addEventListener('pointerdown', e => {
  const b = e.target && e.target.closest ? e.target.closest('button') : null;
  if (b && !b.disabled && b.id !== 'hbSfx' && b.id !== 'btnSfx') { if (typeof sfx === 'function') sfx('click'); }
}, true);
$('hbTrain').onclick = () => doExercise();
$('hbHelp').onclick = () => toggleHelp();
$('btnCloseHelp').onclick = () => closeHelp();
$('btnCloseNpc').onclick = () => closeNpc();
$('bagDropHeavy').onclick = () => dropHeaviestStack();
$('chestDepositAll').onclick = () => chestBulkDeposit('all');
$('chestDepositMat').onclick = () => chestBulkDeposit('mats');
$('chestWithdrawAll').onclick = () => chestBulkWithdraw();
$('hbBars').onclick = () => toggleStatusBars();
$('hbRun').onclick = () => toggleRunMode();
$('hbMap').onclick = () => { if (G) G.showMap = !G.showMap; };
$('hbTally').onclick = () => doTally();
$('hbSave').onclick = () => { if (G && !G.over) { saveGame(); toast('已存档。', 'good'); } };
$('hbQuit').onclick = () => {
  if (!G) return;
  if (!confirm('放弃当前挑战并返回主界面？本局不会结算生存点。')) return;
  clearSave(); G = null; refreshMenu(); showScreen('menu');
};
document.querySelectorAll('#speedBtns button').forEach(b => {
  b.onclick = () => { if (!G) return; G.speed = +b.dataset.sp; syncSpeedBtns(); };
});
