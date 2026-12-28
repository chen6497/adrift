/* =========================================================
 * 人性 / 野性值系统（v0.33 / v0.34 重平衡）
 *   - G.wild ∈ [0, 100]：野性值，初始 0；人性值 = 100 - 野性值
 *   - 野性值越高越接近退化；到 100 触发失败结局 ending('feral')「沦为野人」
 *   - 野性增长：吃生肉/生鱼/生贝等生食、直接喝生水、受伤（每次受击 + 重伤）、
 *               精神低于 30 持续滋长（低于 15 更快）、饥渴归零时缓慢滋长
 *   - 人性恢复：吃烤熟的热食、急救包、净水片、每天刻痕记事、在巨榕下静心、
 *               在庇护所安睡、吃饱喝足且安稳生活时缓慢回落、击退整波野人
 *   - v0.34 阈值代价/收益（双刃剑）：
 *       野性 ≥25：近战伤害 +6%
 *       野性 ≥50：近战伤害 +14%，但精神上限降到 80
 *       野性 ≥75：近战伤害 +24%，精神上限只有 60，离「沦为野人」只差一步
 *     日常白嫖回复被压低（刻痕 -1、安睡 -1.5、巨榕 -2、安稳生活 -0.0015/分），
 *     生食 +5/+6、生水 +4/+5…… 想靠野性换战力，就得承受精神上限被吞掉的代价。
 * ========================================================= */
const WILD_MAX = 100;
const WILD_WARN_MARKS = [25, 50, 75];

function ensureWild() {
  if (!G) return 0;
  if (typeof G.wild !== 'number' || !isFinite(G.wild)) G.wild = 0;
  G.wild = clamp(G.wild, 0, WILD_MAX);
  return G.wild;
}
function wildVal() { return ensureWild(); }
function humanityVal() { return WILD_MAX - ensureWild(); }

/* 当前野性阶段：0 人性完整 / 1 野性滋长 / 2 野性缠身 / 3 野性失控边缘 */
function wildTier() {
  const w = ensureWild();
  return w >= 75 ? 3 : w >= 50 ? 2 : w >= 25 ? 1 : 0;
}
/* 野性带来的近战增伤倍率（双刃剑的“收益”面）；v0.38 顺从试炼后 12 小时再 +10% */
function wildCombatMul() {
  const t = wildTier();
  let mul = t >= 3 ? 1.24 : t === 2 ? 1.14 : t === 1 ? 1.06 : 1;
  if (G && G.feralSurgeUntil > G.gm) mul += 0.10;
  return mul;
}
/* 野性吞掉的精神上限（双刃剑的“代价”面） */
function wildSanCap() {
  const t = wildTier();
  return t >= 3 ? 60 : t === 2 ? 80 : 100;
}

/* 增减野性：amount > 0 推高野性，amount < 0 恢复人性（降低野性）
 * opts: { float:true 在角色头顶弹 +N 浮字；toast:false 不弹提示；silent:true 不弹浮字也不弹阈值提示 } */
function addWild(amount, reason, opts) {
  if (!G || G.over || !amount || !isFinite(amount)) return 0;
  opts = opts || {};
  // v0.39：随身带着金护符，所有推高野性的来源 -10%（烤熟热食 / 刻痕 / 安睡等恢复不受影响）
  if (amount > 0 && has('gold_charm')) amount *= 0.9;
  const before = ensureWild();
  const after = clamp(before + amount, 0, WILD_MAX);
  if (after === before) return 0;
  G.wild = after;
  const p = G.player;
  if (p) {
    const cap = wildSanCap();
    if (p.san > cap) p.san = cap;
  }
  const quiet = !!opts.silent;
  if (opts.float && !quiet && p && typeof addFloat === 'function') {
    const d = after - before;
    const txt = (d > 0 ? '野性 +' : '野性 ') + (Math.abs(d) >= 1 ? Math.round(d) : d.toFixed(1));
    addFloat(p.x, p.y, txt, { h: 134, color: d > 0 ? '#ff6b57' : '#9fe0a8', size: d > 0 ? 21 : 18 });
  }
  G.dirtyHud = true;
  if (after > before && !opts.noWarn && !quiet) {
    G.flags = G.flags || {};
    for (const m of WILD_WARN_MARKS) {
      if (before < m && after >= m && !G.flags['wildWarn' + m]) {
        G.flags['wildWarn' + m] = true;
        if (typeof toast === 'function') {
          const msg = m === 25 ? '你开始习惯生食与血味，挥拳时下手更狠了（野性 25：近战伤害 +6%），但偶尔会对着海面低吼。'
            : m === 50 ? '镜中的自己眼神越来越陌生（野性 50：近战伤害 +14%，但精神上限降到 80）。再往前走，人性会被野性吞没。'
            : '你几乎要忘了怎么说话，只想凭本能活下去……（野性 75：近战伤害 +24%，精神上限只剩 60）再往前一步，就再也回不来了！';
          toast(msg, 'warn');
        }
      }
    }
  }
  if (after >= WILD_MAX && typeof ending === 'function') ending('feral');
  return after - before;
}

/* 吃生食：rawSick 越高的生肉，野性增长越多（贝壳/藤壶 +5，鱼/蟹/兔/猪等高风险生食 +6） */
function wildFromRawFood(it) {
  if (!it || !it.rawSick) return 0;
  return it.rawSick >= 0.25 ? 6 : 5;
}
/* 每帧（按游戏分钟 dg）结算持续来源：低精神、饥渴、重伤、安稳生活缓慢恢复人性 */
function wildTick(dg, p, nearFire, shel) {
  if (!G || G.over || !(dg > 0) || !p) return;
  ensureWild();
  const cap = wildSanCap();
  if (p.san > cap) p.san = cap;
  if (p.san < 15) addWild(0.036 * dg, '精神濒危', { silent: true });
  else if (p.san < 30) addWild(0.018 * dg, '精神低迷', { silent: true });
  if (p.hunger <= 0 || p.thirst <= 0) addWild(0.008 * dg, '饥渴煎熬', { silent: true });
  if (p.san < 30) {
    G.flags = G.flags || {};
    const day = dayOf(G);
    if (G.flags.lowSanWarnDay !== day) {
      G.flags.lowSanWarnDay = day;
      toast('精神跌进了低谷，脑子里全是原始的嘶吼——野性正在滋长。烤点热食、回庇护所睡一觉，或刻痕记事 / 去巨榕下静心稳住自己。', 'warn');
    }
  }
  if (G.over) return;
  if (G.wild > 0 && p.hunger >= 55 && p.thirst >= 55 && p.san >= 60 && (shel || nearFire)) {
    addWild(-0.0015 * dg, '安稳生活', { silent: true });
  }
  if (p.hp < 35 && !p.lowHpWild) {
    p.lowHpWild = true;
    addWild(4, '重伤', { float: true, silent: true });
  } else if (p.hp >= 50) p.lowHpWild = false;
}
/* v0.38 人性试炼：野性 35~89 时定期触发二选一（用熟食/硬扛压回去，或顺从换取短期战力）
 * 触发时暂停游戏并弹层；选择后由 help-npc.js 的 resolveWildTrial 结算 */
function wildTrialTick(dg) {
  if (!G || G.over || !(dg > 0) || G._trialOpen) return;
  if (G.wild < 35 || G.wild >= 90) return;
  if (typeof hasActiveRaid === 'function' && hasActiveRaid()) return;
  if (dayOf(G) < 2) return;
  if (typeof G.trialNext !== 'number' || !isFinite(G.trialNext)) G.trialNext = G.gm + 1440;
  if (G.gm < G.trialNext) return;
  G.trialNext = G.gm + 1440 + rnd() * 480;
  if (typeof showTrialModal === 'function') {
    G._trialOpen = true;
    G.paused = true;
    showTrialModal();
    if (typeof sfx === 'function') sfx('warn');
  }
}
/* 是否是烤熟 / 风干的热食（吃熟食可安抚野性） */
function isCookedMeal(id, it) {
  if (!it || it.k !== 'food' || it.rawSick || it.cook) return false;
  return /_c$/.test(id) || id === 'fish_dry';
}