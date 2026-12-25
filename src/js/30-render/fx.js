/* 特效：火焰 */
function drawFlame(sx, sy, t, s) {
  // 外发光
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const gg = ctx.createRadialGradient(sx, sy - 8 * s, 2, sx, sy - 8 * s, 46 * s);
  gg.addColorStop(0, 'rgba(255,170,70,.30)'); gg.addColorStop(0.45, 'rgba(255,120,40,.12)'); gg.addColorStop(1, 'rgba(255,100,30,0)');
  ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(sx, sy - 8 * s, 46 * s, 0, 6.2832); ctx.fill();
  ctx.restore();
  const cols = ['#ff5a1f', '#ff9d2e', '#ffe14a', '#fff6c8'];
  for (let i = 0; i < 4; i++) {
    const h = (30 + Math.sin(t * 9 + i * 1.7) * 5 + i * 4) * s;
    const w = (11.5 - i * 2.4) * s;
    const ox = Math.sin(t * 7 + i * 2) * 2.5 * s;
    ctx.beginPath();
    ctx.moveTo(sx - w, sy);
    ctx.quadraticCurveTo(sx - w * 1.34, sy - h * 0.55, sx + ox, sy - h);
    ctx.quadraticCurveTo(sx + w * 1.34, sy - h * 0.55, sx + w, sy);
    ctx.closePath(); ctx.fillStyle = cols[i]; ctx.fill();
  }
}
