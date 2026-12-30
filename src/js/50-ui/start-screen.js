/* 开始新的挑战：难度 / 角色 / 携带 / 时长 / 岛屿大小 / 丰富度 / 种子 */
/* =========================================================
 * 开局设定面板
 * ========================================================= */
function openStart() {
  // 修剪无效选择
  if (!META.chars.includes(startSel.char)) startSel.char = 'survivor';
  startSel.carry = startSel.carry.filter(id => META.items.includes(id));
  renderStart();
  showScreen('start');
}

function renderStart() {
  // 难度卡片
  const dc = $('diffCards'); dc.innerHTML = '';
  for (const k in DIFFS) {
    const d = DIFFS[k];
    const b = document.createElement('button');
    b.className = 'optBtn' + (startSel.diffKey === k ? ' sel' : '');
    b.innerHTML = `<b>${d.n}</b><small>生存点 ×${d.mult} · 携带 ${d.slots} 件</small>`;
    b.onclick = () => { startSel.diffKey = k; renderStart(); };
    dc.appendChild(b);
  }
  // 难度说明
  const d = DIFFS[startSel.diffKey];
  const effCog = (startSel.carry.includes('watch') && d.cognition !== 'exact') ? 'exact' : d.cognition;
  $('diffInfo').innerHTML = d.d + `<div class="axisChips">
    <span class="chip">开局物品<b>${d.kit.length ? d.kit.map(id => ITEMS[id].n).join('、') : '一无所有'}</b></span>
    <span class="chip">时间认知<b>${AXIS_LABEL[effCog]}</b></span>
    <span class="chip">生火<b>${AXIS_LABEL[d.fire]}</b></span>
    <span class="chip">环境<b>${['温和', '标准', '严酷'][d.env < 0.8 ? 0 : d.env <= 1 ? 1 : 2]}</b></span>
    ${d.cognition !== 'exact' && startSel.carry.includes('watch') ? '<span class="chip hot">携带手表 → 时间认知提升为「精确」</span>' : ''}
  </div>`;

  // 主角（仅外观）：男 / 女 立绘 + 缩略卡
  const gl = $('genderList'); gl.innerHTML = '';
  const GENDERS = [
    { k: 'm', n: '男', s: '灰紫旧衫 · 棕军靴', tag: '灰紫旧衫 · 工装裤 · 棕军靴', d: '黑色凌乱碎发、敞开的灰紫旧衬衫（袖子卷到手肘、胸前口袋与污渍）配米白旧背心和狗牌项链、脏旧橄榄棕多口袋工装裤、棕色系带军靴，手腕戴着黑带。' },
    { k: 'f', n: '女', s: '黑短背心 · 系腰皮衣', tag: '黑短背心 · 系腰皮衣 · 黑军靴', d: '暖棕齐肩微卷短发、中分八字刘海；黑色圆领无袖短背心露出一截腰腹，腰间系着黑色皮夹克（正面皮带扣与两侧垂袖）、黑色多口袋工装裤配黑色厚底系带军靴，手腕戴黑色皮护腕。' },
  ];
  for (const gg of GENDERS) {
    const b = document.createElement('button');
    b.className = 'gCard' + (startSel.gender === gg.k ? ' sel' : '');
    const th = (typeof PORTRAIT_IMG !== 'undefined' && PORTRAIT_IMG[gg.k + 'T']) || '';
    b.innerHTML = `<img src="${th}" alt=""><span><b>${gg.n}</b><small>${gg.s}</small></span>`;
    b.onclick = () => { startSel.gender = gg.k; renderStart(); };
    gl.appendChild(b);
  }
  const curG = GENDERS.find(x => x.k === startSel.gender) || GENDERS[0];
  const pImg = $('portraitImg');
  if (pImg) { pImg.src = (typeof PORTRAIT_IMG !== 'undefined' && PORTRAIT_IMG[curG.k]) || ''; pImg.alt = (curG.n === '女' ? '女主立绘' : '男主立绘'); }
  $('portraitName').textContent = curG.n + ' · 流落者';
  $('portraitLook').textContent = curG.tag;
  $('genderInfo').innerHTML = `<span class="gTag">${curG.tag}</span><br>${curG.d}`;

  // 出身（角色特长）
  const cl = $('charList'); cl.innerHTML = '';
  for (const k in CHARS) {
    const c = CHARS[k], owned = META.chars.includes(k);
    const b = document.createElement('button');
    b.className = 'optBtn' + (startSel.char === k ? ' sel' : '');
    b.disabled = !owned;
    b.innerHTML = `<b>${c.n}${owned ? '' : ' 🔒'}</b><small>${owned ? c.d : '在生存点商店解锁'}</small>`;
    b.onclick = () => { startSel.char = k; renderStart(); };
    cl.appendChild(b);
  }

  // 携带物品
  const clist = $('carryList'); clist.innerHTML = '';
  const slots = d.slots;
  startSel.carry = startSel.carry.slice(0, slots);
  $('carrySlots').textContent = `（已选 ${startSel.carry.length} / ${slots}）`;
  if (!META.items.length) {
    clist.innerHTML = '<span class="spEmpty">还没有可携带的物品——去「生存点商店」解锁吧。</span>';
  } else {
    for (const id of META.items) {
      const it = ITEMS[id];
      const sel = startSel.carry.includes(id);
      const b = document.createElement('button');
      b.className = 'carryItem' + (sel ? ' sel' : '');
      b.disabled = slots === 0 || (!sel && startSel.carry.length >= slots);
      b.innerHTML = `<span class="dot"></span>${it.ic} ${it.n}`;
      b.title = it.d;
      b.onclick = () => {
        if (sel) startSel.carry = startSel.carry.filter(x => x !== id);
        else if (startSel.carry.length < slots) startSel.carry.push(id);
        renderStart();
      };
      clist.appendChild(b);
    }
    if (slots === 0) clist.innerHTML += '<span class="spWarn">该难度不携带任何物品</span>';
  }

  // v0.43：随机挑战词条与 7 天速通
  const cl2 = $('challengeList');
  if (cl2) {
    cl2.innerHTML = '';
    for (const id of CHALLENGE_ORDER) {
      const c = CHALLENGES[id], sel = startSel.challenge === id;
      const b = document.createElement('button');
      b.className = 'challengeItem' + (sel ? ' sel' : '');
      b.innerHTML = `${c.n} ×${c.scoreMul}<small>${c.d}</small>`;
      b.onclick = () => { startSel.challenge = id; renderStart(); };
      cl2.appendChild(b);
    }
  }
  const sb = $('btnSprint7');
  if (sb) {
    sb.textContent = startSel.shortRun ? '7 天速通：开 ✓' : '7 天速通：关';
    sb.classList.toggle('on', !!startSel.shortRun);
    sb.onclick = () => { startSel.shortRun = !startSel.shortRun; renderStart(); };
  }
  const si = $('sprintInfo');
  if (si) {
    const best = (META.scores && META.scores.sprint7 && META.scores.sprint7[0]) || null;
    si.textContent = startSel.shortRun
      ? `救援固定在第 7 天 · 按速通得分独立记榜${best ? `（最佳 ${best.score} 分 · ${challengeName({ challenge: challengeObj(best.challenge) })}）` : ''}`
      : `标准玩法 · 上方自选救援日${best ? ` · 速通最佳 ${best.score} 分` : ''}`;
  }
}

/* ---------- 开局设定页：游戏内小人实时动作小窗（与立绘同一个阳光海滩色调） ---------- */
function renderCharPreview(time) {
  const c = $('charPrev'); if (!c || curScreen !== 'start') return;
  const pw = 118, ph = 96, dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (c.width !== Math.round(pw * dpr) || c.height !== Math.round(ph * dpr)) {
    c.width = Math.round(pw * dpr); c.height = Math.round(ph * dpr);
  }
  const pc = c.getContext('2d');
  pc.setTransform(dpr, 0, 0, dpr, 0, 0);
  pc.clearRect(0, 0, pw, ph);
  // 天空
  let bg = pc.createLinearGradient(0, 0, 0, ph * 0.46);
  bg.addColorStop(0, '#8fd5f3'); bg.addColorStop(1, '#e9fbff');
  pc.fillStyle = bg; pc.fillRect(0, 0, pw, ph * 0.5);
  // 海
  bg = pc.createLinearGradient(0, ph * 0.4, 0, ph);
  bg.addColorStop(0, '#8ce6e3'); bg.addColorStop(0.45, '#35c3cf'); bg.addColorStop(1, '#178fbc');
  pc.fillStyle = bg; pc.fillRect(0, ph * 0.4, pw, ph * 0.6);
  // 太阳光晕（右上）
  const sg = pc.createRadialGradient(pw - 20, 12, 1, pw - 20, 12, 34);
  sg.addColorStop(0, 'rgba(255,250,220,.95)'); sg.addColorStop(0.32, 'rgba(255,240,190,.5)'); sg.addColorStop(1, 'rgba(255,240,190,0)');
  pc.fillStyle = sg; pc.fillRect(pw - 60, 0, 70, 70);
  // 远处小岛
  pc.fillStyle = '#3d8f5a'; pc.beginPath(); pc.ellipse(24, ph * 0.43, 20, 6.5, 0, 0, 6.2832); pc.fill();
  pc.fillStyle = '#2e7550'; pc.beginPath(); pc.ellipse(29, ph * 0.41, 10, 5.4, 0, 0, 6.2832); pc.fill();
  // 沙滩（弧线）
  pc.fillStyle = '#f9e8bf';
  pc.beginPath(); pc.moveTo(0, ph - 11); pc.quadraticCurveTo(pw * 0.46, ph - 24, pw, ph - 12); pc.lineTo(pw, ph); pc.lineTo(0, ph); pc.closePath(); pc.fill();
  // 浪花亮边
  pc.strokeStyle = 'rgba(255,255,255,.9)'; pc.lineWidth = 2.2; pc.lineCap = 'round';
  pc.beginPath(); pc.moveTo(-2, ph - 11); pc.quadraticCurveTo(pw * 0.46, ph - 24, pw + 2, ph - 12); pc.stroke();
  pc.strokeStyle = 'rgba(255,255,255,.3)'; pc.lineWidth = 1.3;
  pc.beginPath(); pc.moveTo(4, ph - 16); pc.quadraticCurveTo(pw * 0.46, ph - 28, pw - 4, ph - 17); pc.stroke();
  // 临时切换全局绘图上下文，复用手绘主角
  const mainCtx = ctx;
  ctx = pc;
  pc.save();
  pc.translate(pw / 2, ph - 6);
  pc.scale(0.82, 0.82);
  const prev = { dirv: 0, face: 1, moving: true, running: false, anim: time * 0.36 + 0.35, gender: startSel.gender === 'f' ? 'f' : 'm', eat: 0, action: null, strike: null };
  drawPlayerAt(0, 0, prev, time);
  pc.restore();
  ctx = mainCtx;
}

function seedFromStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) % 1000000;
}
