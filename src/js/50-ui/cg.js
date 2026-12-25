/* =========================================================
 * CG 开场（字幕与时间轴；画面在 30-render/cg-scene.js）
 * 分镜：第 1 天 23:47 出海 → 浪砸甲板、灯灭 → 巨浪掀翻 → 黑海漂木 · 无线电 → 沉默 → 睁眼 · 晨光沙滩与船骸
 * ========================================================= */
function buildCGLines(cfg) {
  // 计算认知（携带手表可提升）
  const diff = DIFFS[cfg.diffKey];
  const cog = (diff.cognition !== 'exact' && (cfg.carry || []).includes('watch')) ? 'exact' : diff.cognition;
  const N = cfg.days;
  let radio2;
  if (cog === 'exact') radio2 = `<span class="radio">「救援编队将在第 ${N} 天上午 9 点抵达。记住——点燃篝火，我们才能看见你。」</span>`;
  else if (cog === 'coarse') radio2 = `<span class="radio">「救援大约……第 ${N} 天……前后……信号不稳……滋啦……」</span>`;
  else radio2 = `<span class="radio">「……救援……第……天……（电流杂音）……坚持……（断线）」</span>`;
  if (N <= 0) radio2 = `<span class="radio">「这片海域……没有航线……（长久的杂音）」</span>`;
  return [
    { t0: 0.4, t1: 4.2, phase: 'sail', html: `<span class="date">第 1 天 · 23:47 · 南太平洋</span>小型渔船在返航途中，撞上了这场风暴。` },
    { t0: 4.2, t1: 8.2, phase: 'deck', html: `浪头一个接一个砸在甲板上。船舱的灯闪了两下，灭了。` },
    { t0: 8.2, t1: 12.4, phase: 'capsize', html: `一个巨浪把船掀翻。你死死抱住一块浮木，咸涩的海水灌进喉咙。` },
    { t0: 12.8, t1: 17.3, phase: 'plank', html: `<span class="radio">「……搜救中心……这里是海警搜救中心……你的求救信号我们收到了。坚持住！」</span>` },
    { t0: 17.5, t1: 22.4, phase: 'plank', html: radio2 },
    { t0: 22.8, t1: 26.9, phase: 'dark', html: `信号断了。黑暗里，你只剩下一个念头——活下去。` },
    { t0: 28.4, t1: 31.4, phase: 'wake', html: `……` },
    { t0: 31.6, t1: 35.4, phase: 'wake', html: `再睁开眼时，阳光刺得你睁不开眼。海浪把你推上了沙滩。` },
    { t0: 35.6, t1: 39.0, phase: 'wake', html: `不远处是半截被冲上岸的船骸。你活了下来。` },
  ];
}
function startCG(cfg) {
  cg.pending = cfg; cg.t = 0; cg.phase = 'storm'; cg.flash = 0; cg.awake = 0; cg.lineIdx = -2; cg.hold = false;
  cg.lines = buildCGLines(cfg);
  $('cgText').innerHTML = ''; $('cgText').style.opacity = '0';
  showScreen('cg');
  window.__cg = cg;                       // 调试/自动化：可直接跳时间轴
  window.__cgAt = function (t, hold) { cg.t = t; cg.hold = !!hold; cg.phase = t >= CG_T.wake ? 'wake' : 'storm'; cg.awake = t >= CG_AWAKE_T ? clamp((t - CG_AWAKE_T) * 1.25, 0, 1) : 0; cg.lineIdx = -2; };
}
function updateCG(dt) {
  if (!cg.hold) cg.t += dt;
  if (cg.phase === 'storm') {
    if (cg.t > CG_T.wake) cg.phase = 'wake';
  } else {
    if (cg.t > CG_AWAKE_T) cg.awake = Math.min(1, cg.awake + dt * 1.25);
    if (cg.t > CG_END_T) { startGame(cg.pending); return; }
  }
  // 字幕
  let idx = -1;
  for (let i = 0; i < cg.lines.length; i++) { const l = cg.lines[i]; if (cg.t >= l.t0 && cg.t < l.t1) { idx = i; break; } }
  const el = $('cgText');
  if (idx !== cg.lineIdx) {
    cg.lineIdx = idx;
    if (idx < 0) el.style.opacity = '0';
    else { el.innerHTML = cg.lines[idx].html; el.style.opacity = '1'; }
  }
}