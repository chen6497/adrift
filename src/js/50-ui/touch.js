/* =========================================================
 * v0.42 触屏操作（虚拟摇杆 + 动作键）
 *   原来只支持 WASD / 字母键，手机、平板打开就动不了、也点不了攻击。
 *   这里不改输入系统的内核，只把触屏事件映射到 KEYS 与现有动作函数，
 *   所以键鼠玩家的手感、判定、招架窗口全部保持不变。
 * ========================================================= */
const TOUCH_PREF_KEY = 'hdsq_touch_v1';
let TOUCH_ENABLED = false;
let JOY_POINTER = null;

function touchAvailable() {
  if (typeof window === 'undefined') return false;
  const nav = (typeof navigator !== 'undefined') ? navigator : {};
  return ('ontouchstart' in window) || (nav.maxTouchPoints > 0) ||
    !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
}
function touchReleaseAll() {
  if (typeof KEYS !== 'undefined') { KEYS.w = KEYS.a = KEYS.s = KEYS.d = KEYS.z = false; }
  JOY_POINTER = null;
  const knob = $('joyKnob'), base = $('joyBase');
  if (knob) knob.style.transform = '';
  if (base) base.classList.remove('active');
  const btns = $('touchBtns');
  if (btns && btns.querySelectorAll) btns.querySelectorAll('.tb').forEach(b => b.classList.remove('on'));
}
function touchSetEnabled(on) {
  TOUCH_ENABLED = !!on;
  try { localStorage.setItem(TOUCH_PREF_KEY, TOUCH_ENABLED ? '1' : '0'); } catch (e) { }
  const body = document.body;
  if (body && body.classList) body.classList.toggle('touchOn', touchAvailable() && TOUCH_ENABLED);
  const b = $('hbTouch');
  if (b) {
    b.classList.toggle('hidden', !touchAvailable());
    b.textContent = (TOUCH_ENABLED ? '触屏 关' : '触屏 开');
    b.classList.toggle('on', TOUCH_ENABLED);
  }
  if (!TOUCH_ENABLED) touchReleaseAll();
}
/* 摇杆：屏幕方向 → 与 WASD 完全相同的 KEYS，走/跑、禁足、格挡等逻辑无需改动 */
function touchJoyMove(dx, dy) {
  const base = $('joyBase'); if (!base) return;
  const r = Math.max(20, (base.offsetWidth ? base.offsetWidth / 2 : 59)) - 24;
  const len = Math.hypot(dx, dy), lim = Math.min(len, r);
  const nx = len ? dx / len * lim : 0, ny = len ? dy / len * lim : 0;
  const knob = $('joyKnob');
  if (knob) knob.style.transform = 'translate(' + nx.toFixed(1) + 'px,' + ny.toFixed(1) + 'px)';
  const ax = nx / r, ay = ny / r, th = 0.34;
  KEYS.w = ay < -th; KEYS.s = ay > th; KEYS.a = ax < -th; KEYS.d = ax > th;
}
const TOUCH_ACTIONS = {
  interact: () => { if (typeof tryInteract === 'function') tryInteract(); },
  attack: () => { if (typeof tryStrike === 'function') tryStrike('hand'); },
  kick: () => { if (typeof tryStrike === 'function') tryStrike('kick'); },
  dodge: () => { if (typeof tryDodge === 'function') tryDodge(); },
  weapon: () => { if (typeof cycleWeapon === 'function') cycleWeapon(); },
  run: () => { if (typeof toggleRunMode === 'function') toggleRunMode(); },
};
function initTouchUI() {
  let pref = null;
  try { pref = localStorage.getItem(TOUCH_PREF_KEY); } catch (e) { }
  // 触屏设备默认开启；没有触摸的设备完全不显示（也不占用屏幕）
  touchSetEnabled(touchAvailable() ? (pref !== '0') : false);

  const base = $('joyBase');
  if (base && base.addEventListener) {
    const center = () => {
      const r = base.getBoundingClientRect ? base.getBoundingClientRect() : { left: 0, top: 0, width: 118, height: 118 };
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    };
    base.addEventListener('pointerdown', e => {
      if (!TOUCH_ENABLED || JOY_POINTER !== null) return;
      JOY_POINTER = e.pointerId === undefined ? 1 : e.pointerId;
      const c = center();
      base.classList.add('active');
      if (base.setPointerCapture && e.pointerId !== undefined) { try { base.setPointerCapture(e.pointerId); } catch (err) { } }
      touchJoyMove((e.clientX || 0) - c.x, (e.clientY || 0) - c.y);
      e.preventDefault();
    });
    base.addEventListener('pointermove', e => {
      if (JOY_POINTER === null || (e.pointerId !== undefined && e.pointerId !== JOY_POINTER)) return;
      const c = center();
      touchJoyMove((e.clientX || 0) - c.x, (e.clientY || 0) - c.y);
      e.preventDefault();
    });
    const end = e => {
      if (JOY_POINTER === null || (e.pointerId !== undefined && e.pointerId !== JOY_POINTER)) return;
      JOY_POINTER = null;
      touchJoyMove(0, 0);
      base.classList.remove('active');
    };
    base.addEventListener('pointerup', end);
    base.addEventListener('pointercancel', end);
    base.addEventListener('lostpointercapture', end);
  }

  const btns = $('touchBtns');
  if (btns && btns.addEventListener) {
    btns.addEventListener('pointerdown', e => {
      const b = e.target && e.target.closest ? e.target.closest('.tb') : null;
      if (!b || !TOUCH_ENABLED) return;
      const act = b.dataset && b.dataset.act;
      b.classList.add('on');
      if (act === 'guard') KEYS.z = true;
      else if (TOUCH_ACTIONS[act]) TOUCH_ACTIONS[act]();
      e.preventDefault();
    });
    const release = e => {
      const b = e.target && e.target.closest ? e.target.closest('.tb') : null;
      if (!b) return;
      b.classList.remove('on');
      if (b.dataset && b.dataset.act === 'guard') KEYS.z = false;
    };
    btns.addEventListener('pointerup', release);
    btns.addEventListener('pointercancel', release);
    btns.addEventListener('pointerleave', release);
  }
  // 切后台 / 失焦时松开全部触屏键，避免回来后人物自己一直走
  if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('blur', touchReleaseAll);
  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('visibilitychange', () => { if (document.hidden) touchReleaseAll(); });
  }
  const hb = $('hbTouch');
  if (hb) hb.onclick = () => touchSetEnabled(!TOUCH_ENABLED);
}
