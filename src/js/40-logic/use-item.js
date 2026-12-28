/* ---------- 物品使用 ---------- */
function useItem(id) {
  if (!G || G.over || !G.inv[id]) return;
  const it = ITEMS[id], p = G.player;
  if (it.k === 'food') {
    // 竹杯清水喝完要把空竹杯还回来：背包已满且不止一杯时先腾一格，避免空杯丢失
    if (id === 'cup_w' && (G.inv.cup_w || 0) > 1 && !G.inv.cup && bagUsed() >= BAG_CAP) {
      toast('背包满了：先腾出一格，喝完这杯才有地方放空竹杯。', 'warn'); if (typeof sfx === 'function') sfx('deny'); return;
    }
    p.eat = 0.95;
    take(id, 1);
    if (id === 'cup_w') give('cup', 1);        // 喝完，空竹杯回到手里
    if (it.hun) p.hunger = clamp(p.hunger + it.hun, 0, 100);
    if (it.thi) p.thirst = clamp(p.thirst + it.thi, 0, 100);
    if (it.san) p.san = clamp(p.san + it.san, 0, 100);
    if (it.heal) p.hp = clamp(p.hp + it.heal, 0, 100);
    if (typeof sfx === 'function') sfx((id === 'cup_w' || id === 'water_bottle') ? 'drink' : 'eat');
    if (it.heal) { const pp = G.player; addFloat(pp.x, pp.y, '+' + it.heal, { color: '#8ee08a', size: 20, h: 108 }); }
    // v0.33：生食推高野性，烤熟 / 风干的热食安抚野性
    let wildNote = '';
    if (it.rawSick) {
      const gain = wildFromRawFood(it);
      const ch = addWild(gain, '生食', { float: true });
      if (ch) wildNote = ` 生食让原始冲动在体内翻涌（野性 +${Math.round(gain)}）。`;
    } else if (isCookedMeal(id, it)) {
      const beforeW = G.wild;
      addWild(-1, '热食', { float: true });
      if (G.wild < beforeW) wildNote = ' 一口热食下肚，心绪安稳了些（野性 -1）。';
    }
    toast((id === 'cup_w' ? '你端起竹杯，把清水喝了个干净。' : `你吃了${it.n}。`) + wildNote, it.rawSick ? 'warn' : (id === 'cup_w' ? 'good' : undefined));
    if (G.over) return;
    if (it.rawSick) maybeSick(it.rawSick);
    return;
  }
  if (id === 'herb') {
    take(id, 1);
    p.temp = lerp(p.temp, 36.6, 0.55);
    p.hp = clamp(p.hp + 4, 0, 100); p.san = clamp(p.san + 3, 0, 100);
    if (p.poison) {
      p.poison = false; p.hp = clamp(p.hp + 8, 0, 100);
      toast('你把清热草嚼烂咽下，又把草渣敷在蛇咬的伤口上……一阵发麻之后，蛇毒退了。', 'good');
      return;
    }
    if (p.sick) {
      if (rnd() < 0.4) { p.sick = false; p.sickUntil = 0; toast('清热草嚼下去苦得舌头发麻……过了一会儿，肚子里那股绞痛居然退了。病好了！', 'good'); }
      else { p.sickUntil -= 300; toast('嚼了一把清热草，苦味直冲脑门，感觉病好了一些。', 'good'); }
    } else toast('你嚼了几片清热草，清苦回甘，发烧的燥热退了退。', 'good');
    return;
  }
  if (id === 'cup') { toast('空竹杯。到水塘或引水竹槽边按 F，会自动接满一杯清水。'); return; }
  if (id === 'firestarter') { toast('镁棒打火石：点营火 / 泥灶时自动使用（配干草、棕榈叶、树枝、火绒、桦树皮、松针、羽毛都能引火），不会用坏。'); return; }
  if (id === 'bandage') {
    take(id, 1); const m = G.perk.med ? 2 : 1;
    p.hp = clamp(p.hp + 30 * m, 0, 100);
    if (p.sick) { p.sick = false; p.sickUntil = 0; }
    addWild(-1.5, '包扎疗伤', { float: true });
    toast('处理了伤口，吃了药，感觉好多了。（野性 -1.5）', 'good'); return;
  }
  if (id === 'purify') {
    take(id, 1); p.thirst = clamp(p.thirst + 22, 0, 100);
    addWild(-0.5, '净水', { float: true });
    toast('净水片化开了……你喝下一份干净的水。（下次在水塘喝水会自动使用；野性 -0.5）', 'good'); return;
  }
  if (id === 'battery') {
    take(id, 1);
    if (G.rescueDay > 0) {
      const wasBlind = G.cognition !== 'exact';
      G.cognition = 'exact';
      toast(wasBlind ? `卫星电话屏幕亮了：救援将在第 ${G.rescueDay} 天上午 9 点抵达！` : `又一次确认：第 ${G.rescueDay} 天上午 9 点，救援会来。`, 'good');
      p.san = clamp(p.san + 6, 0, 100);
    } else { toast('这台电话里只有海浪的杂音——没有人会来。', 'warn'); p.san = clamp(p.san - 5, 0, 100); }
    return;
  }
  if (id === 'watch') {
    toast(`现在是 第${dayOf(G)}天 ${fmtHM(G.gm)}。`); return;
  }
  if (id === 'lighter') { toast(`打火机燃料还剩 ${Math.round(G.lighterFuel)}。点营火时自动使用。`); return; }
  if (PASSIVE[id]) { toast(it.n + '：' + it.d); return; }
  toast(it.n + '：' + it.d);
}
function fmtHM(gm) {
  const m = Math.floor(((gm % 1440) + 1440) % 1440);
  return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
}
function fmtDur(min) {
  min = Math.max(0, Math.round(min));
  const d = Math.floor(min / 1440), h = Math.floor((min % 1440) / 60), m = min % 60;
  return (d > 0 ? d + ' 天 ' : '') + (h > 0 ? h + ' 小时 ' : '') + m + ' 分';
}
