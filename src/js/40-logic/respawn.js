/* =========================================================
 * 可再生资源刷新（全局时钟驱动，不是走近才刷）
 *   - respawnTick() 每帧都跑：只看 G.gm 是否到点，不查玩家坐标 / 视野 / 距离；
 *   - 物件分两种回收方式：
 *       A. 原地保留、采空等待：o.avail=false + o.regrow=到点时间（绝大多数植物 / 礁石）
 *       B. 采走后消失、到点原地重生：scheduleRespawn(o) 记入 G.respawns 队列
 *          （燧石 / 浮木 / 贝壳 / 蘑菇 / 野花 / 野土豆 / 独角仙 / 花斑蛇）
 *   - 时间来源：G.gm（游戏分钟）随 updateGame 推进、睡觉时整体前跳、读档后继续，
 *     所以倍速 / 挂机 / 睡觉 / 关掉页面再读档，都会按各自 CD 照常刷新。
 * ========================================================= */

/* 采走这类物件时调用：按 RESPAWN_CD 记下重生时刻，再把它从场景里移除 */
function scheduleRespawn(o) {
  const cd = respawnCd(o.t);
  if (cd && RESPAWN_CD[o.t]) {
    if (!G.respawns) G.respawns = [];
    G.respawns.push({ t: o.t, x: o.x, y: o.y, at: +((G.gm + cd).toFixed(2)) });
  }
  removeObj(o);
}

function respawnTick() {
  /* A. 消失型资源到点重生：原格若被别的东西占了（新物件 / 野猪等）就顺延 1 小时再试 */
  if (G.respawns && G.respawns.length) {
    const N = G.size;
    for (let i = G.respawns.length - 1; i >= 0; i--) {
      const r = G.respawns[i];
      if (G.gm < r.at) continue;
      const ti = r.y * N + r.x;
      if (ti < 0 || ti >= N * N) { G.respawns.splice(i, 1); continue; }
      if (G.grid[ti] >= 0) { r.at = G.gm + 60; continue; }
      addObj(r.t, r.x, r.y);
      G.respawns.splice(i, 1);
    }
  }
  /* B. 采空型资源到点恢复；v0.35 起普通岩石 / 陨石岩为一次性资源，永不恢复 */
  for (const o of G.objs) {
    if (o.t === 'rock' || o.t === 'meteorite') continue;
    if (!o.avail && o.regrow && G.gm >= o.regrow) { o.avail = true; o.regrow = 0; }
  }
}