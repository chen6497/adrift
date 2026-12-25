/* ---------- 主循环 ---------- */
let lastT = performance.now(), mtime = 0;
window.__game = function () { return (typeof G !== 'undefined') ? G : null; };   // 调试/自动化取当前存档状态
function frame(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now; mtime += dt;
  if (typeof updateHoverTip === 'function') updateHoverTip();   // 悬停名称：先进每帧（物件有则渲染时会画暖光圈）
  if (curScreen === 'cg') {
    updateCG(dt); renderCG(cg, mtime);
  } else if (curScreen === 'game') {
    updateGame(dt);
    if (G) { renderGame(G, mtime, dt); hudTimer += dt; if (hudTimer > 0.1) { hudTimer = 0; updateHUD(); } }
  } else if (curScreen === 'end' && G) {
    renderGame(G, mtime, 0);
  } else {
    renderMenuScene(mtime);
    if (curScreen === 'start') renderCharPreview(mtime);
  }
  if (typeof audioFrameUpdate === 'function') audioFrameUpdate(dt);   // v0.29：切歌 / 环境音 / 环境噪声
  requestAnimationFrame(frame);
}
