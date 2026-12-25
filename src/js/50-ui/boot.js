/* =========================================================
 * 初始化
 * ========================================================= */
loadMeta();
buildSprites();
initHudBars();
audioLoadPrefs();          // v0.29：读取音乐 / 音效开关
audioInstallUnlock();      // 首次点击 / 按键时解锁 WebAudio
audioRefreshUI();
resize();
window.addEventListener('resize', resize);
refreshMenu();
showScreen('menu');
requestAnimationFrame(frame);
