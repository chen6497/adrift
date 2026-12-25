/* =========================================================
 * 初始化
 * ========================================================= */
loadMeta();
buildSprites();
initHudBars();
resize();
window.addEventListener('resize', resize);
refreshMenu();
showScreen('menu');
requestAnimationFrame(frame);
