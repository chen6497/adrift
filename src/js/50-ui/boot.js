/* =========================================================
 * 初始化
 * ========================================================= */
loadMeta();
buildSprites();
initHudBars();
initTouchUI();            // v0.42：触屏设备装虚拟摇杆与动作键（无触摸设备不显示）
audioLoadPrefs();          // v0.29：读取音乐 / 音效开关
audioInstallUnlock();      // 首次点击 / 按键时解锁 WebAudio
audioRefreshUI();
resize();
window.addEventListener('resize', resize);
refreshMenu();
showScreen('menu');
requestAnimationFrame(frame);
