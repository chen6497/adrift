/* =========================================================
 * 野人渲染（v0.33）
 *   - 普通野人：随机男女角色帧 + 泥渍兽皮色调 + 赭黄战纹
 *   - 精英野人：主角未选性别的角色帧（男→女野人 / 女→男野人），
 *               暗红战纹、骨饰项圈、体型略大、骨槌
 *   - 复用角色精灵帧做离屏调色缓存，不新增素材体积
 * ========================================================= */
const SAVAGE_FRAME_CACHE = {};

function getSavageFrame(gender, frameName, elite) {
  const key = gender + '|' + frameName + '|' + (elite ? 'e' : 'n');
  if (SAVAGE_FRAME_CACHE[key]) return SAVAGE_FRAME_CACHE[key];
  const src = SPRITE_IMG[gender] && SPRITE_IMG[gender][frameName];
  if (!src || !src.complete || !src.naturalWidth) return null;
  try {
    const cv = document.createElement('canvas');
    cv.width = src.naturalWidth; cv.height = src.naturalHeight;
    const c = cv.getContext('2d');
    const w = cv.width, h = cv.height;
    c.filter = elite
      ? 'sepia(0.38) saturate(0.92) brightness(0.82) contrast(1.22) hue-rotate(-12deg)'
      : 'sepia(0.52) saturate(0.62) brightness(0.76) contrast(1.14)';
    c.drawImage(src, 0, 0);
    c.filter = 'none';
    // 以下全部用 source-atop：只给人物像素上色，透明背景保持透明
    c.globalCompositeOperation = 'source-atop';
    const grad = c.createLinearGradient(0, h * 0.16, 0, h);
    grad.addColorStop(0, elite ? 'rgba(96,24,18,.18)' : 'rgba(74,54,28,.24)');
    grad.addColorStop(0.55, elite ? 'rgba(92,44,20,.20)' : 'rgba(92,66,34,.22)');
    grad.addColorStop(1, elite ? 'rgba(34,16,10,.36)' : 'rgba(38,28,16,.38)');
    c.fillStyle = grad; c.fillRect(0, 0, w, h);
    c.lineCap = 'round';
    // 面部战纹（横过颧骨/眼周）
    c.strokeStyle = elite ? 'rgba(184,36,24,.86)' : 'rgba(206,150,56,.62)';
    c.lineWidth = Math.max(2, w * 0.030);
    c.beginPath(); c.moveTo(w * 0.39, h * 0.165); c.lineTo(w * 0.61, h * 0.142); c.stroke();
    c.beginPath(); c.moveTo(w * 0.41, h * 0.195); c.lineTo(w * 0.59, h * 0.180); c.stroke();
    // 胸口三道爪痕战纹
    c.strokeStyle = elite ? 'rgba(202,42,26,.72)' : 'rgba(112,72,36,.58)';
    c.lineWidth = Math.max(2, w * 0.022);
    for (let i = 0; i < 3; i++) {
      c.beginPath(); c.moveTo(w * (0.425 + i * 0.052), h * 0.285); c.lineTo(w * (0.365 + i * 0.052), h * 0.475); c.stroke();
    }
    // 手臂与裤腿泥痕
    c.strokeStyle = elite ? 'rgba(58,26,16,.5)' : 'rgba(60,44,24,.55)';
    c.lineWidth = Math.max(2, w * 0.028);
    c.beginPath(); c.moveTo(w * 0.54, h * 0.52); c.lineTo(w * 0.63, h * 0.60); c.stroke();
    c.beginPath(); c.moveTo(w * 0.35, h * 0.68); c.lineTo(w * 0.48, h * 0.74); c.stroke();
    if (elite) {
      // 骨饰项圈（5 颗兽牙）
      c.fillStyle = 'rgba(240,231,208,.95)';
      for (let i = 0; i < 5; i++) {
        c.beginPath();
        c.arc(w * (0.425 + i * 0.034), h * (0.262 + Math.abs(i - 2) * 0.009), w * 0.012, 0, 6.2832);
        c.fill();
      }
    }
    c.globalCompositeOperation = 'source-over';
    SAVAGE_FRAME_CACHE[key] = cv;
    return cv;
  } catch (e) {
    return src;
  }
}

function raiderFrameName(r, time) {
  if (r.attackAnim > 0 || r.windup > 0) {
    let u = 0.68;
    if (r.windup > 0 && r.windupTotal > 0) u = clamp(1 - r.windup / r.windupTotal, 0, 1);
    else if (r.attackAnim > 0) u = clamp(1 - r.attackAnim / 0.38, 0.55, 1);
    return F_SEQ.punch[clamp(Math.floor(u * 4), 0, 3)];
  }
  const dir = r.dirv === undefined ? 0 : r.dirv;
  if (!r.moving) return dir === 1 ? 'idle_front' : dir === -1 ? 'idle_back' : 'idle_side';
  if (dir === 1) return F_SEQ.frontwalk[((Math.floor(r.anim * 8.4) % 8) + 8) % 8];
  if (dir === -1) return F_SEQ.backwalk[((Math.floor(r.anim * 8.4) % 8) + 8) % 8];
  const seq = r.elite ? F_SEQ.run : F_SEQ.walk;
  const k = r.elite ? 9.2 : 8.4;
  return seq[((Math.floor(r.anim * k) % 8) + 8) % 8];
}

/* 粗制木槌 / 精英骨槌：斜靠在肩侧，作为野人的剪影识别 */
function drawRaiderClub(sx, sy, H, r) {
  const side = r.face < 0 ? -1 : 1;
  ctx.save();
  ctx.translate(sx + (r.dirv === 0 ? side * 15 : side * 11), sy - H * 0.56);
  const swing = (r.windup > 0 || r.attackAnim > 0) ? Math.sin((1 - (r.windup / Math.max(0.01, r.windupTotal || 0.38))) * Math.PI) * 0.9 : 0;
  ctx.rotate((r.dirv === 0 ? -0.55 * side : -0.35) + swing);
  ctx.lineCap = 'round';
  // 木柄
  ctx.strokeStyle = '#3a2716'; ctx.lineWidth = r.elite ? 5.4 : 4.6;
  ctx.beginPath(); ctx.moveTo(0, 16); ctx.lineTo(0, -20); ctx.stroke();
  ctx.strokeStyle = '#8a5b32'; ctx.lineWidth = r.elite ? 3.0 : 2.4;
  ctx.beginPath(); ctx.moveTo(0, 15); ctx.lineTo(0, -19); ctx.stroke();
  // 槌头：普通是绑石木槌，精英是惨白兽骨槌
  ctx.fillStyle = r.elite ? '#efe6cf' : '#6f6a60';
  ctx.strokeStyle = r.elite ? '#7a2a1e' : '#241a10'; ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-6.5, -22); ctx.quadraticCurveTo(-8.5, -29, -2, -34);
  ctx.lineTo(3.5, -30); ctx.quadraticCurveTo(8.5, -27, 6, -21); ctx.closePath();
  ctx.fill(); ctx.stroke();
  if (r.elite) {
    ctx.fillStyle = '#b43a28';
    ctx.beginPath(); ctx.arc(0, -26.5, 1.8, 0, 6.2832); ctx.fill();
  } else {
    ctx.strokeStyle = '#c9b88a'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(-5.5, -23.5); ctx.lineTo(5.5, -30); ctx.stroke();
  }
  ctx.restore();
}

function drawRaider(r, sx, sy, time) {
  if (!r) return;
  const elite = !!r.elite;
  const H = elite ? 112 : 100;
  const frameName = r.dead ? 'idle_front' : raiderFrameName(r, time);
  const img = r.dead ? null : getSavageFrame(r.gender, frameName, elite);
  // 地面软阴影
  const fEll = (x, y, rx, ry, col) => { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 6.2832); ctx.fillStyle = col; ctx.fill(); };
  if (!r.dead) {
    const shW = elite ? 20 : 17;
    fEll(sx, sy + 1.6, shW, 6.2, 'rgba(0,0,0,.12)');
    fEll(sx, sy + 1.2, shW * 0.7, 4.2, 'rgba(0,0,0,.17)');
    if (elite) { // 精英脚下一圈暗红煞气
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(sx, sy, 2, sx, sy, 34);
      g.addColorStop(0, 'rgba(200,54,30,.16)'); g.addColorStop(1, 'rgba(200,54,30,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(sx, sy, 34, 14, 0, 0, 6.2832); ctx.fill();
      ctx.restore();
    }
    if (img) drawRaiderClub(sx, sy, H, r);
    if (img) {
      const W = img.width * (H / img.height);
      ctx.save();
      ctx.translate(sx, sy);
      if (r.dirv === 0 && r.face < 0) ctx.scale(-1, 1);
      if (r.hurtFlash > 0) ctx.filter = `brightness(${1 + r.hurtFlash * 0.55}) saturate(${1 + r.hurtFlash * 0.3})`;
      ctx.drawImage(img, -W / 2, -H, W, H);
      ctx.restore();
    } else {
      // 帧图没来得及加载：兜底画一个粗犷的人形剪影，不出现空白敌怪
      ctx.save(); ctx.translate(sx, sy);
      ctx.fillStyle = elite ? '#6e2a20' : '#5c452c';
      ctx.beginPath(); ctx.ellipse(0, -H * 0.42, H * 0.16, H * 0.34, 0, 0, 6.2832); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -H * 0.82, H * 0.13, 0, 6.2832); ctx.fill();
      ctx.restore();
    }
    // 头顶血条 + 名字（精英常显，普通受伤后或近身时显示）
    const p = G && G.player;
    const near = p && Math.hypot(p.x - r.x, p.y - r.y) < 13;
    if (elite || r.hp < r.maxHp || near) {
      const bw = elite ? 52 : 40, bh = elite ? 5.4 : 4.6;
      const bx = sx - bw / 2, by = sy - H - 14;
      ctx.fillStyle = 'rgba(12,10,14,.82)'; ctx.fillRect(bx - 1.5, by - 1.5, bw + 3, bh + 3);
      const pct = clamp(r.hp / r.maxHp, 0, 1);
      ctx.fillStyle = pct > 0.5 ? (elite ? '#e7b34c' : '#d1604f') : pct > 0.25 ? '#e9a84c' : '#d9534f';
      ctx.fillRect(bx, by, bw * pct, bh);
      if (elite) {
        ctx.strokeStyle = 'rgba(255,209,102,.85)'; ctx.lineWidth = 1.2; ctx.strokeRect(bx - 1.5, by - 1.5, bw + 3, bh + 3);
      }
      if (near || elite) {
        ctx.save();
        ctx.font = elite ? '800 11px "Noto Sans SC","Microsoft YaHei",sans-serif' : '700 10px "Noto Sans SC","Microsoft YaHei",sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.lineJoin = 'round';
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(14,10,8,.9)';
        ctx.strokeText(r.name, sx, by - 3);
        ctx.fillStyle = elite ? '#ffd166' : '#ffe1cf';
        ctx.fillText(r.name, sx, by - 3);
        ctx.restore();
      }
    }
    if (r.stagger > 0) {
      ctx.save();
      ctx.font = '700 11px sans-serif'; ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe066'; ctx.fillText('✶ 踉跄', sx, sy - H - 24);
      ctx.restore();
    }
  } else {
    // 倒地淡出
    const img2 = SPRITE_IMG[r.gender] && SPRITE_IMG[r.gender]['hurt_00'];
    const a = clamp(1 - (r.deadT || 0) / 2.4, 0, 1);
    ctx.save();
    ctx.globalAlpha = a * 0.8;
    fEll(sx, sy + 2, 22, 7, 'rgba(60,8,8,.24)');
    if (img2 && img2.complete && img2.naturalWidth) {
      const W2 = img2.naturalWidth * (82 / img2.naturalHeight);
      ctx.translate(sx, sy - 4); ctx.rotate(Math.PI / 2 * (r.face < 0 ? -1 : 1));
      ctx.filter = 'sepia(.45) brightness(.72) saturate(.7)';
      ctx.drawImage(img2, -W2 / 2, -76, W2, 82);
    }
    ctx.restore();
  }
}