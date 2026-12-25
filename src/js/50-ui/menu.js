/* =========================================================
 * 主界面
 * ========================================================= */
function refreshMenu() {
  $('menuPts').textContent = META.pts;
  $('btnContinue').classList.toggle('hidden', !hasSave());
}
