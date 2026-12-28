/* =========================================================
 * 角色与属性面板（V）
 *   - 显示五维属性当前值 / 上限 20（初始 10 的 2 倍）及各自效果
 *   - 列出所有武器（徒手 + 背包中持有的），点击或按 Q 切换当前武器
 * ========================================================= */
function toggleAttr() {
  if (!G || G.over) return;
  const panel = $('attrPanel'); if (!panel) return;
  const willOpen = panel.classList.contains('hidden');
  if (willOpen) {
    // 与制作 / 背包 / 木箱面板互斥，避免抢暂停状态
    closeAllSidePanels('attrPanel');
    panel.classList.remove('hidden'); renderAttr(); syncPanelPause();
    if (typeof sfx === 'function') sfx('uiOpen');
  } else {
    panel.classList.add('hidden'); syncPanelPause();
    if (typeof sfx === 'function') sfx('uiClose');
  }
}
function closeAttr() {
  const ap = $('attrPanel'); if (ap) ap.classList.add('hidden');
  syncPanelPause();
}
function renderAttr() {
  if (!G) return;
  const box = $('attrList'); if (!box) return;
  ensureAttrs();
  const wpn = currentWeapon();
  const dmgNow = Math.round(wpn.dmg * attrDamageMul());
  let html = `<div class="attrWpnHead">当前武器：<b>${wpn.ic} ${wpn.n}</b> · 伤害约 ${dmgNow} · 出手 ${(wpn.dur / attrAgiSpeed()).toFixed(2)}s · 每次攻击 20% 概率「效果拔群」（×${wpn.critMul}）</div><div class="attrWpns">`;
  for (const id of WEAPON_CYCLE) {
    const w = WEAPONS[id], have = id === 'fist' || has(id);
    html += `<button class="attrWpnBtn${G.weapon === id ? ' on' : ''}" data-wpn="${id}" ${have ? '' : 'disabled'}>${w.ic} ${w.n}<small>伤害 ${w.dmg}${have ? '' : ' · 未持有'}</small></button>`;
  }
  html += `</div><div class="attrTip">按 <b>Q</b> 快速切换武器 · 按 <b>T</b> 锻炼（消耗少量饱食 / 水分）· 攻击动物按 <b>F</b> 或 <b>J</b>，按 <b>K</b> 踢击；<b>E</b> 翻滚 0.30s 无敌、<b>Z</b> 格挡 / 按下瞬间完美招架，成功翻滚或招架后 0.8s 内下一击伤害 ×1.35。斧类延长野人踉跄，镐类破甲 +20%，矛类对大型动物 / 蓄力野人 +25%，小刀出手更省精力；每次攻击 20% 触发「效果拔群」。按 <b>Shift</b> 切换走路 / 跑步。跑步、打斗、采集、建造、制作都会缓慢成长；所有属性上限为初始值 10 的 2 倍（20）。</div>`;
  for (const k of ATTR_ORDER) {
    const def = ATTR_DEFS[k], val = attrVal(k), cap = attrCap(k);
    const pct = Math.max(0, Math.min(100, (val - def.base) / (cap - def.base) * 100));
    html += `<div class="attrRow"><div class="attrName">${def.ic} ${def.n}</div><div class="attrBar"><i style="width:${pct.toFixed(1)}%;background:${def.color}"></i></div><div class="attrVal">${val.toFixed(1)} / ${cap}</div><div class="attrDesc">${def.per}</div></div>`;
  }
  box.innerHTML = html;
  box.querySelectorAll('.attrWpnBtn').forEach(btn => {
    btn.onclick = () => {
      if (btn.disabled || !G || G.over) return;
      G.weapon = btn.dataset.wpn; ensureWeapon(); renderAttr(); updateHUD(true);
    };
  });
}