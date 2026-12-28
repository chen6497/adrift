/* 内陆与高地森林：槟榔树 / 蒲葵 / 榕树 / 铁木 / 柚木 / 冷杉 / 栎树 / 桦树 / 矮柳 / 越橘丛 / 苔藓 / 地衣 */

OBJ_PAINTERS['betel'] = function (o, sx, sy, time, seed) {
  const sd = hash2(o.x, o.y, 83), sway = wsway(Math.sin(time * 1.1 + sd * 6.28) * 2);
  blobShadow(sx, sy + 3, 22, 8.5);
  // 细长环纹树干（槟榔树标志性的竹节状环痕）
  const tx = sx + 3, ty = sy - 96;
  ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(sx - 3, sy - 48, tx, ty);
  ctx.strokeStyle = OUT; ctx.lineWidth = 10.5; ctx.lineCap = 'round'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(sx - 3, sy - 48, tx, ty);
  ctx.strokeStyle = '#b9ad92'; ctx.lineWidth = 6.4; ctx.lineCap = 'round'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(sx + 1.4, sy - 2); ctx.quadraticCurveTo(sx - 1.2, sy - 48, tx + 1.2, ty + 1);
  ctx.strokeStyle = 'rgba(244,236,214,.75)'; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.stroke();
  for (let i = 1; i < 11; i++) {
    const k = i / 11, bx = sx - 3 * (1 - k) * k * 2 + 3 * k * k, by = sy - 96 * k;
    line(bx - 4.4, by, bx + 4.4, by - 1.4, 'rgba(70,60,44,.55)', 1.5);
  }
  const cx = tx + sway, cy = ty;
  // 冠部绿色叶鞘
  ell(cx, cy + 5, 6, 8, '#6f9a44', OUT, 2);
  // 羽状叶（比椰子更细密）
  const angs = [-2.85, -2.42, -1.98, -1.57, -1.15, -0.72, -0.28];
  for (let i = 0; i < angs.length; i++) {
    const a = angs[i] + wsway(Math.sin(time * 1.25 + i + sd * 4) * 0.05);
    const len = 30 + (i % 3) * 5;
    const ex = cx + Math.cos(a) * len, ey = cy + 4 + Math.sin(a) * len * 0.68 + 10;
    const mx = cx + Math.cos(a) * len * 0.55, my = cy + Math.sin(a) * len * 0.55 - 8;
    ctx.beginPath(); ctx.moveTo(cx, cy + 4); ctx.quadraticCurveTo(mx, my, ex, ey);
    ctx.strokeStyle = OUT; ctx.lineWidth = 8.4; ctx.lineCap = 'round'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, cy + 4); ctx.quadraticCurveTo(mx, my, ex, ey);
    ctx.strokeStyle = i % 2 ? '#3d8c3f' : '#55a34c'; ctx.lineWidth = 4.8; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, cy + 4); ctx.quadraticCurveTo(mx, my, ex, ey);
    ctx.strokeStyle = 'rgba(190,235,150,.5)'; ctx.lineWidth = 1.2; ctx.stroke();
  }
  // 槟榔果串
  if (o.avail) {
    for (const [dx, dy] of [[-5, 14], [0, 17], [5, 13], [2, 21]]) {
      ell(cx + dx, cy + dy, 3.6, 4.4, '#e68a2e', OUT, 1.6);
      ell(cx + dx - 1, cy + dy - 1.4, 1.2, 1.6, 'rgba(255,224,160,.6)');
    }
    line(cx, cy + 9, cx + 1, cy + 14, '#7c8a3a', 2);
  }
};

OBJ_PAINTERS['fanpalm'] = function (o, sx, sy, time, seed) {
  const sd = hash2(o.x, o.y, 89), sway = wsway(Math.sin(time * 1.0 + sd * 6.28) * 2);
  blobShadow(sx, sy + 3, 25, 9.5);
  // 短粗纤维状树干
  poly([[sx - 8, sy], [sx - 6, sy - 34], [sx + 6, sy - 34], [sx + 8, sy]], '#6d5034', OUT, 2.6);
  poly([[sx + 2, sy], [sx + 1.6, sy - 34], [sx + 6, sy - 34], [sx + 7, sy]], '#8a6a46');
  ctx.strokeStyle = 'rgba(40,26,12,.5)'; ctx.lineWidth = 1.5;
  for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(sx - 7 + (i % 2) * 2, sy - 5 - i * 5.4); ctx.lineTo(sx + 7 - (i % 2) * 2, sy - 7 - i * 5.4); ctx.stroke(); }
  // 蒲葵扇叶：扇形折页
  const fan = (px, py, ang, rad, col, col2, k) => {
    const a0 = ang - 1.05 * k, a1 = ang + 1.05 * k;
    ctx.save(); ctx.translate(px, py);
    // 叶柄
    line(0, 14, Math.cos(ang) * 8, Math.sin(ang) * 8 - 2, OUT, 6.2);
    line(0, 14, Math.cos(ang) * 8, Math.sin(ang) * 8 - 2, '#8aa84c', 3.2);
    ctx.beginPath(); ctx.moveTo(Math.cos(ang) * 6, Math.sin(ang) * 6);
    for (let i = 0; i <= 8; i++) { const a = a0 + (a1 - a0) * i / 8; const rr = rad * (i % 2 ? 0.9 : 1); ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    ctx.closePath();
    ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2.3; ctx.lineJoin = 'round'; ctx.stroke();
    // 扇骨折痕
    ctx.strokeStyle = col2; ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 1; i < 8; i++) { const a = a0 + (a1 - a0) * i / 8; ctx.moveTo(Math.cos(ang) * 6, Math.sin(ang) * 6); ctx.lineTo(Math.cos(a) * rad * 0.9, Math.sin(a) * rad * 0.9); }
    ctx.stroke();
    ctx.restore();
  };
  const px0 = sx + sway * 0.2, py0 = sy - 36;
  if (o.avail) {
    fan(px0 - 3 + sway * 0.4, py0 + 2, -2.55, 30, '#3f8a4a', 'rgba(180,228,150,.5)', 0.95);
    fan(px0 + 2 + sway * 0.6, py0, -1.62, 32, '#4e9e50', 'rgba(190,235,160,.5)', 1.0);
    fan(px0 + 3 + sway * 0.8, py0 + 2, -0.62, 30, '#3a8145', 'rgba(170,220,140,.45)', 0.95);
    fan(px0 + sway * 0.5, py0 + 8, -1.1, 22, '#5cae58', 'rgba(205,240,170,.5)', 0.9);
  } else {
    // 割过的叶柄残桩 + 中心新抽的小扇叶
    for (const [dx, a] of [[-7, -2.5], [0, -1.6], [8, -0.7]]) { line(px0 + dx * 0.4, py0 + 4, px0 + dx, py0 - 5, '#7c9a48', 4.6); circ(px0 + dx, py0 - 5.4, 2, '#9ab05a', OUT, 1.4); }
    fan(px0 + sway * 0.4, py0 + 4, -1.57, 14, '#63b25a', 'rgba(205,240,170,.5)', 0.9);
  }
};

OBJ_PAINTERS['banyan'] = function (o, sx, sy, time, seed) {
  const sd = hash2(o.x, o.y, 97), sway = wsway(Math.sin(time * 0.9 + sd * 6.28) * 2.2);
  if (!o.avail) {
    // 砍过后的榕树桩 + 新芽
    blobShadow(sx, sy + 3, 30, 11);
    ell(sx, sy - 4, 24, 11, '#6b4a2c', OUT, 2.4);
    ell(sx, sy - 7, 20, 8.4, '#c9a36a');
    ell(sx - 4, sy - 8, 9, 3.4, '#e2be84');
    ctx.strokeStyle = 'rgba(110,74,40,.6)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); for (let i = 0; i < 3; i++) { ctx.ellipse(sx, sy - 7, 6 + i * 6, 2.4 + i * 2.4, 0, 0, 6.2832); } ctx.stroke();
    leafBlob(sx - 6, sy - 15, 6.4, '#4c9a4c', 1.8); leafBlob(sx + 5, sy - 16, 5.6, '#5cae58', 1.8);
    return;
  }
  blobShadow(sx, sy + 4, 44, 15);
  // 板根 + 虬结的粗树干
  poly([[sx - 24, sy + 3], [sx - 14, sy - 14], [sx - 4, sy - 8], [sx - 2, sy + 2]], '#553a22', OUT, 2.4);
  poly([[sx + 24, sy + 3], [sx + 15, sy - 14], [sx + 5, sy - 8], [sx + 2, sy + 2]], '#6d4c2c', OUT, 2.4);
  poly([[sx - 12, sy], [sx - 8, sy - 46], [sx + 8, sy - 46], [sx + 12, sy]], '#5f4226', OUT, 2.8);
  poly([[sx + 2, sy], [sx + 1.6, sy - 46], [sx + 8, sy - 46], [sx + 10, sy]], '#80592f');
  poly([[sx + 6, sy - 2], [sx + 5.4, sy - 42], [sx + 8, sy - 42], [sx + 9, sy - 2]], '#9a6e3c');
  line(sx - 5, sy - 8, sx - 3, sy - 34, '#3d2814', 1.8); line(sx - 1, sy - 18, sx + 0.4, sy - 38, '#3d2814', 1.4);
  line(sx - 8, sy - 24, sx + 8, sy - 28, '#3d2814', 1.8);
  // 垂挂的气生根：从树冠一直垂到地面（部分垂到半空）
  ctx.lineCap = 'round';
  for (const [dx, top, len, bend] of [[-36, -78, 80, -3], [-25, -88, 90, 2], [-13, -92, 84, -2], [14, -92, 88, 3], [27, -86, 78, -2], [38, -76, 72, 2], [-30, -70, 54, 2], [32, -68, 56, -2]]) {
    ctx.beginPath(); ctx.moveTo(sx + dx * 0.86 + sway, sy + top);
    ctx.quadraticCurveTo(sx + dx + bend, sy + top + len * 0.58, sx + dx * 0.96, sy + top + len);
    ctx.strokeStyle = OUT; ctx.lineWidth = 4.4; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sx + dx * 0.86 + sway, sy + top);
    ctx.quadraticCurveTo(sx + dx + bend, sy + top + len * 0.58, sx + dx * 0.96, sy + top + len);
    ctx.strokeStyle = '#a7834e'; ctx.lineWidth = 2.2; ctx.stroke();
  }
  // 巨大的伞状树冠
  const P = ['#22553a', '#2b6a44', '#36804a', '#469455', '#5cae60'];
  for (const [dx, dy, r] of [[-34, -72, 22], [34, -72, 22], [-18, -88, 24], [18, -88, 24], [0, -76, 24], [-40, -62, 16], [40, -62, 16]]) leafBlob(sx + dx + sway * 0.5, sy + dy, r, P[0], 2.8);
  for (const [dx, dy, r] of [[-26, -86, 18], [-8, -98, 20], [10, -97, 20], [28, -85, 18], [0, -84, 18], [-36, -76, 14], [36, -76, 14]]) leafBlob(sx + dx + sway * 0.8, sy + dy, r, P[2], 2.4);
  for (const [dx, dy, r] of [[-16, -100, 13], [0, -106, 14], [16, -100, 12], [-30, -88, 11], [30, -88, 11]]) leafBlob(sx + dx + sway, sy + dy, r, P[3], 2.2);
  circ(sx - 6 + sway, sy - 108, 5.2, P[4]); circ(sx + 14 + sway, sy - 100, 4, P[4]); circ(sx - 26 + sway, sy - 90, 3.4, P[4]);
  // 榕果点点
  for (const [dx, dy] of [[-20, -92], [6, -96], [22, -86], [-4, -82], [30, -78], [-34, -80]]) circ(sx + dx + sway * 0.8, sy + dy, 2, '#b8443c');
  ctx.strokeStyle = 'rgba(14,34,18,.42)'; ctx.lineWidth = 1.7; ctx.lineCap = 'round';
  for (const [dx, dy] of [[-24, -82], [4, -90], [24, -80], [-8, -74], [12, -70]]) { ctx.beginPath(); ctx.arc(sx + dx + sway * 0.8, sy + dy, 9, 0.35, 1.5); ctx.stroke(); }
};

/* ---------- v0.30 岛中央唯一千年巨榕 ----------
 * 比普通榕树大一圈的岛心地标：粗壮板根 + 数人合抱的树干 + 百余条垂地气根 + 巨伞形树冠（约 5 格宽）。
 * 只作为雨棚：树冠下 5.2 格内可挡雨（见 nearGreatBanyan），不提供睡眠 / 防风 / 精神等额外效果。 */
OBJ_PAINTERS['greatbanyan'] = function (o, sx, sy, time, seed) {
  const sd = hash2(o.x, o.y, 197), sway = wsway(Math.sin(time * 0.62 + sd * 6.28) * 2.7);
  blobShadow(sx, sy + 8, 118, 36, 1.05);
  // 板根：像裙摆一样从树干基部向四周撑开
  const roots = [
    [[-88, sy + 8], [-66, sy - 12], [-34, sy - 54], [-14, sy - 12], [-8, sy + 8]],
    [[88, sy + 8], [66, sy - 12], [38, sy - 54], [14, sy - 12], [8, sy + 8]],
    [[-54, sy + 12], [-42, sy - 4], [-24, sy - 30], [-8, sy - 8]],
    [[56, sy + 12], [44, sy - 4], [26, sy - 34], [8, sy - 8]],
    [[4, sy + 12], [2, sy - 26], [22, sy - 6]],
  ];
  const rcols = ['#4b3220', '#60422a', '#765132', '#5c3d26', '#806039'];
  roots.forEach((pts, i) => {
    const p2 = pts.map(([x, y]) => [sx + x, y]);
    poly(p2, rcols[i % rcols.length], OUT, 2.8);
  });
  // 主根亮面与树皮沟壑
  poly([[sx + 8, sy + 2], [sx + 13, sy - 44], [sx + 30, sy - 72], [sx + 20, sy - 36], [sx + 18, sy + 2]], '#8b673d');
  poly([[sx - 4, sy + 4], [sx - 5, sy - 70], [sx - 16, sy - 136], [sx + 14, sy - 136], [sx + 8, sy - 68], [sx + 9, sy + 4]], '#5a3c22', OUT, 3.2);
  poly([[sx + 2, sy], [sx + 2, sy - 132], [sx + 13, sy - 132], [sx + 17, sy]], '#7a5630');
  poly([[sx + 9, sy - 4], [sx + 10, sy - 122], [sx + 13, sy - 122], [sx + 14, sy - 4]], '#9c7442');
  ctx.lineCap = 'round';
  for (const [x0, y0, x1, y1, w] of [[-22, -12, -15, -74, 3], [-12, -46, -8, -120, 2.6], [-28, -58, -10, -96, 2.4], [4, -20, 5, -88, 2.2], [18, -30, 14, -108, 2.2], [-10, -90, 22, -104, 2.4]]) {
    line(sx + x0, sy + y0, sx + x1 + sway * 0.15, sy + y1, 'rgba(38,24,14,.55)', w);
  }
  // 主枝：从树干顶部向四周撑开
  const limbs = [[-128, -166], [-84, -182], [-34, -188], [30, -188], [84, -182], [130, -164], [-56, -154], [58, -154]];
  for (const [lx, ly] of limbs) {
    const mx = lx * 0.55, my = (ly + 110) * 0.45 - 40;
    ctx.strokeStyle = OUT; ctx.lineWidth = 13; ctx.beginPath(); ctx.moveTo(sx + (lx < 0 ? -18 : 18), sy - 118); ctx.quadraticCurveTo(sx + mx, sy + my, sx + lx + sway, sy + ly); ctx.stroke();
    ctx.strokeStyle = '#5d4027'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(sx + (lx < 0 ? -18 : 18), sy - 118); ctx.quadraticCurveTo(sx + mx, sy + my, sx + lx + sway, sy + ly); ctx.stroke();
    ctx.strokeStyle = '#8a6439'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(sx + (lx < 0 ? -16 : 16), sy - 122); ctx.quadraticCurveTo(sx + mx + 3, sy + my - 4, sx + lx + sway, sy + ly - 2); ctx.stroke();
  }
  // 垂挂气生根：从树冠边缘一直垂到地面 / 垂到半空，风一吹随树冠轻摆
  const vines = [
    [-142, -160, 162, -6], [-116, -150, 154, 4], [-92, -140, 144, -3], [-68, -134, 140, 5],
    [-42, -130, 136, -4], [-18, -126, 132, 2], [10, -126, 130, -5], [34, -128, 134, 4],
    [58, -132, 140, -2], [82, -138, 146, 3], [106, -146, 152, -4], [134, -156, 160, 5],
    [-104, -168, 92, 6], [100, -170, 96, -5], [-52, -178, 72, 3], [52, -180, 74, -4],
  ];
  for (const [dx, top, len, bend] of vines) {
    const bx = sx + dx + sway * 0.75;
    ctx.beginPath(); ctx.moveTo(sx + dx * 0.82 + sway * 0.5, sy + top);
    ctx.quadraticCurveTo(bx + bend * 2.2, sy + top + len * 0.55, sx + dx * 0.98 + sway * 0.9, sy + top + len);
    ctx.strokeStyle = OUT; ctx.lineWidth = 5; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sx + dx * 0.82 + sway * 0.5, sy + top);
    ctx.quadraticCurveTo(bx + bend * 2.2, sy + top + len * 0.55, sx + dx * 0.98 + sway * 0.9, sy + top + len);
    ctx.strokeStyle = '#a9824f'; ctx.lineWidth = 2.4; ctx.stroke();
  }
  // 巨伞树冠：后暗 → 主绿 → 受光黄绿 → 顶部亮斑，层层叠出体积
  const P = ['#173f2d', '#20543a', '#2b6a44', '#3a834e', '#4e9f5a', '#69b96a'];
  const back = [[-132, -168, 46], [-84, -186, 52], [-30, -194, 54], [28, -194, 54], [84, -186, 52], [132, -168, 46], [-156, -146, 34], [156, -146, 34], [-58, -156, 42], [58, -156, 42], [0, -166, 46]];
  for (const [dx, dy, r] of back) leafBlob(sx + dx + sway * 0.35, sy + dy, r, P[0], 3.2);
  const mid = [[-142, -160, 36], [-100, -178, 40], [-52, -188, 42], [0, -194, 44], [52, -188, 42], [100, -178, 40], [142, -160, 36], [-118, -146, 30], [118, -146, 30], [-66, -150, 34], [66, -150, 34], [0, -160, 38]];
  for (const [dx, dy, r] of mid) leafBlob(sx + dx + sway * 0.6, sy + dy, r, P[2], 2.8);
  const lit = [[-116, -174, 28], [-72, -190, 32], [-24, -200, 34], [26, -200, 34], [74, -190, 32], [116, -174, 28], [-44, -166, 26], [42, -166, 26], [0, -176, 30]];
  for (const [dx, dy, r] of lit) leafBlob(sx + dx + sway * 0.85, sy + dy, r, P[3], 2.5);
  for (const [dx, dy, r] of [[-94, -186, 20], [-48, -204, 22], [0, -212, 24], [48, -204, 22], [94, -186, 20], [-26, -184, 18], [28, -184, 18]]) {
    leafBlob(sx + dx + sway, sy + dy, r, P[4], 2.2);
  }
  for (const [dx, dy, r] of [[-72, -200, 11], [-24, -216, 12], [24, -216, 12], [72, -200, 11], [0, -198, 10]]) {
    circ(sx + dx + sway * 1.05, sy + dy, r, P[5]);
  }
  // 树冠底缘阴影弧 + 垂挂的小叶串
  ctx.strokeStyle = 'rgba(8,30,20,.45)'; ctx.lineWidth = 2.2;
  for (const [dx, dy, rr] of [[-110, -142, 16], [-64, -134, 20], [-14, -128, 20], [38, -130, 20], [88, -138, 18], [128, -150, 14]]) {
    ctx.beginPath(); ctx.arc(sx + dx + sway * 0.6, sy + dy, rr, 0.25, 1.5); ctx.stroke();
  }
  for (const [dx, dy] of [[-126, -132], [-88, -120], [-46, -108], [0, -104], [46, -108], [88, -122], [126, -134], [-106, -152], [104, -154]]) {
    line(sx + dx + sway * 0.8, sy + dy, sx + dx + sway * 1.0 + 2, sy + dy + 16, '#3a7f4a', 2);
    leafBlob(sx + dx + sway * 1.0 + 1, sy + dy + 16, 5, '#4f9c57', 1.6);
  }
  // 老榕果：暗红果子一串串挂在冠下
  for (const [dx, dy] of [[-74, -150], [-38, -160], [14, -164], [56, -156], [98, -148], [-114, -154], [122, -150], [0, -148]]) {
    circ(sx + dx + sway * 0.7, sy + dy, 2.6, '#b54a3e');
    circ(sx + dx + 5 + sway * 0.7, sy + dy + 4, 2, '#c45c4a');
  }
  // 树冠中若隐若现的藤蔓与苔藓
  ctx.strokeStyle = 'rgba(20,52,32,.42)'; ctx.lineWidth = 1.8;
  for (const [dx, dy] of [[-96, -182], [-24, -196], [58, -190], [118, -170]]) {
    ctx.beginPath(); ctx.arc(sx + dx + sway * 0.8, sy + dy, 14, 0.4, 1.7); ctx.stroke();
  }
};

/* ---------- 陨石岩（v0.35） ----------
 * 陨石砸出的焦黑环形坑 + 半埋的暗色天外岩体：裂缝里透出将熄未熄的暗红余温，
 * 岩体上嵌着一粒粒陨金。采空后只剩裂开的焦壳空腔，永远留在原地。 */
OBJ_PAINTERS['meteorite'] = function (o, sx, sy, time, seed) {
  const alive = o.avail !== false && !(o.hits <= 0);
  const pulse = 0.55 + 0.45 * Math.sin(time * 2.4 + seed * 0.7);
  // 焦土冲击环：无论是否采空都留在地上的焦黑痕迹
  ctx.save();
  ctx.fillStyle = 'rgba(30,22,18,.72)';
  ctx.beginPath(); ctx.ellipse(sx, sy + 2, 36, 14.5, 0, 0, 6.2832); ctx.fill();
  ctx.fillStyle = 'rgba(74,48,32,.55)';
  ctx.beginPath(); ctx.ellipse(sx - 2, sy + 1, 27, 10.2, 0, 0, 6.2832); ctx.fill();
  ctx.strokeStyle = 'rgba(255,154,74,.20)';
  ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(sx, sy + 2, 31, 12, 0, 0, 6.2832); ctx.stroke();
  ctx.restore();
  blobShadow(sx + 2, sy + 5, 27, 10, 0.9);

  if (!alive) {
    // 挖空的陨石壳：焦黑、内凹、没有金粒和余温
    poly([[sx - 24, sy + 2], [sx - 21, sy - 17], [sx - 9, sy - 30], [sx + 8, sy - 27], [sx + 22, sy - 13], [sx + 21, sy + 2]], '#39322f', OUT, 2.6);
    poly([[sx - 15, sy - 10], [sx - 4, sy - 22], [sx + 10, sy - 16], [sx + 13, sy - 3], [sx - 2, sy + 1], [sx - 12, sy - 1]], '#171412');
    poly([[sx - 14, sy - 9], [sx - 4, sy - 19], [sx + 6, sy - 14], [sx - 2, sy - 4]], '#2a2420');
    line(sx - 19, sy - 6, sx - 13, sy + 0, 'rgba(120,104,92,.55)', 1.8);
    line(sx + 13, sy - 18, sx + 18, sy - 8, 'rgba(120,104,92,.5)', 1.6);
    return;
  }

  // 半埋的陨石主体：暗褐黑岩壳，棱角比岛上普通岩石更锐利
  poly([[sx - 26, sy + 2], [sx - 23, sy - 18], [sx - 11, sy - 34], [sx + 4, sy - 41], [sx + 19, sy - 29], [sx + 26, sy - 11], [sx + 22, sy + 2]], '#3c3532', OUT, 2.8);
  // 受光顶面（左上冷亮）与背光面
  poly([[sx - 22, sy - 18], [sx - 11, sy - 33], [sx + 3, sy - 39], [sx + 10, sy - 24], [sx - 7, sy - 15]], '#786b62');
  poly([[sx + 3, sy - 39], [sx + 18, sy - 28], [sx + 25, sy - 11], [sx + 12, sy - 8], [sx + 10, sy - 24]], '#2b2523');
  poly([[sx - 23, sy - 18], [sx - 7, sy - 15], [sx + 10, sy - 24], [sx + 12, sy - 8], [sx + 20, sy + 1], [sx - 14, sy + 1], [sx - 25, sy - 6]], '#4a3f39');
  // 顶面高光棱线
  line(sx - 20, sy - 19, sx - 10, sy - 31, 'rgba(232,214,192,.72)', 2.2);
  line(sx - 10, sy - 31, sx + 2, sy - 37, 'rgba(232,214,192,.62)', 2);
  // 熔壳裂缝：暗红余温随呼吸明灭
  ctx.lineCap = 'round';
  ctx.save(); ctx.globalAlpha = 0.5 + pulse * 0.45;
  line(sx - 12, sy - 25, sx - 1, sy - 16, '#ff7b38', 2.2);
  line(sx - 1, sy - 16, sx + 9, sy - 21, '#ffb15c', 1.8);
  line(sx - 1, sy - 16, sx + 5, sy - 5, '#e85a2a', 1.8);
  line(sx + 9, sy - 21, sx + 17, sy - 12, '#ff8b42', 1.5);
  ctx.restore();
  // 气印 / 小凹坑
  circ(sx - 15, sy - 12, 2.3, 'rgba(18,14,12,.7)');
  circ(sx + 15, sy - 5, 1.9, 'rgba(18,14,12,.65)');
  circ(sx - 4, sy - 4, 1.5, 'rgba(18,14,12,.6)');
  // 嵌在岩体里的金粒（剩余层数越多，金粒越多）
  const nug = [[-8, -27, 2.4], [8, -30, 2.0], [-17, -19, 1.8], [13, -16, 2.1], [2, -10, 1.7], [-10, -11, 1.4], [19, -8, 1.6], [-20, -8, 1.4]];
  const cnt = Math.min(nug.length, 4 + Math.max(0, o.hits | 0) * 2);
  for (let i = 0; i < cnt; i++) { const [dx, dy, r] = nug[i]; circ(sx + dx, sy + dy, r, '#ffd24a'); circ(sx + dx - 0.5, sy + dy - 0.5, r * 0.42, '#fff3b0'); }
  // 落地不久后的余烬微光（仅视觉）
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const gg = ctx.createRadialGradient(sx, sy - 16, 2, sx, sy - 16, 40);
  gg.addColorStop(0, `rgba(255,132,54,${0.16 + pulse * 0.10})`); gg.addColorStop(1, 'rgba(255,100,40,0)');
  ctx.fillStyle = gg; ctx.fillRect(sx - 42, sy - 58, 84, 84);
  ctx.restore();
};

OBJ_PAINTERS['ironwood'] = function (o, sx, sy, time, seed) {
  const sd = hash2(o.x, o.y, 101), sway = wsway(Math.sin(time * 1.0 + sd * 6.28) * 1.8);
  if (!o.avail) {
    blobShadow(sx, sy + 3, 24, 9);
    ell(sx, sy - 3, 16, 8, '#4a3222', OUT, 2.4);
    ell(sx, sy - 5.6, 13, 5.8, '#8a5a3c');
    ell(sx - 2, sy - 6.4, 6, 2.2, '#b07e58');
    return;
  }
  blobShadow(sx, sy + 3, 30, 11.5);
  // 铁木：深红褐笔直树干，基部外扩
  poly([[sx - 14, sy + 1], [sx - 7, sy - 16], [sx - 5.4, sy - 78], [sx + 5.4, sy - 78], [sx + 7, sy - 16], [sx + 14, sy + 1]], '#4d3020', OUT, 2.6);
  poly([[sx + 1.4, sy], [sx + 1.2, sy - 78], [sx + 5.4, sy - 78], [sx + 8.4, sy]], '#6b4229');
  poly([[sx + 4.4, sy - 2], [sx + 4, sy - 74], [sx + 5.4, sy - 74], [sx + 6, sy - 2]], '#8a5a3a');
  for (const [x0, y0, x1, y1] of [[-3, -10, -2.6, -44], [0, -22, 0.4, -68], [-4, -30, -3.6, -60], [5, -16, 5, -40]]) line(sx + x0, sy + y0, sx + x1, sy + y1, 'rgba(34,20,12,.55)', 1.6);
  // 枝杈 + 细长深绿叶片
  line(sx, sy - 66, sx - 20, sy - 86, OUT, 5.2); line(sx, sy - 66, sx - 20, sy - 86, '#543424', 2.8);
  line(sx, sy - 68, sx + 20, sy - 88, OUT, 5.2); line(sx, sy - 68, sx + 20, sy - 88, '#543424', 2.8);
  const P = ['#1e4a34', '#286040', '#34784a', '#459058', '#5ca868'];
  for (const [dx, dy, r] of [[-24, -90, 15], [0, -98, 17], [24, -92, 15], [-12, -104, 14], [13, -104, 14], [0, -86, 14]]) leafBlob(sx + dx + sway * 0.7, sy + dy, r, P[0], 2.4);
  for (const [dx, dy, r] of [[-20, -98, 12], [-4, -106, 13], [14, -104, 12], [26, -96, 10], [4, -90, 11]]) leafBlob(sx + dx + sway, sy + dy, r, P[2], 2.2);
  for (const [dx, dy] of [[-10, -108], [8, -110], [20, -98], [-22, -100]]) circ(sx + dx + sway, sy + dy, 3.6, P[4]);
};

OBJ_PAINTERS['teak'] = function (o, sx, sy, time, seed) {
  const sd = hash2(o.x, o.y, 103), sway = wsway(Math.sin(time * 1.0 + sd * 6.28) * 2);
  if (!o.avail) {
    blobShadow(sx, sy + 3, 24, 9);
    ell(sx, sy - 3, 17, 8.4, '#6b563c', OUT, 2.4);
    ell(sx, sy - 5.6, 13.6, 6, '#b09a72');
    ell(sx - 2, sy - 6.6, 6, 2.4, '#d6c094');
    return;
  }
  blobShadow(sx, sy + 3, 32, 12);
  // 柚木：灰褐色粗干、微斜
  ctx.beginPath(); ctx.moveTo(sx - 10, sy + 1); ctx.quadraticCurveTo(sx - 8, sy - 40, sx - 2, sy - 74);
  ctx.strokeStyle = OUT; ctx.lineWidth = 22; ctx.lineCap = 'round'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(sx - 10, sy + 1); ctx.quadraticCurveTo(sx - 8, sy - 40, sx - 2, sy - 74);
  ctx.strokeStyle = '#7d6d54'; ctx.lineWidth = 17; ctx.lineCap = 'round'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(sx - 6, sy - 4); ctx.quadraticCurveTo(sx - 4, sy - 40, sx + 1, sy - 70);
  ctx.strokeStyle = '#9c8c6e'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.stroke();
  for (const [x0, y0, y1] of [[-9, -6, -30], [-3, -18, -50], [3, -8, -26]]) line(sx + x0, sy + y0, sx + x0 + 1, sy + y1, 'rgba(60,48,32,.5)', 1.6);
  // 枝
  line(sx - 2, sy - 60, sx - 22, sy - 78, OUT, 5); line(sx - 2, sy - 60, sx - 22, sy - 78, '#6b5b44', 2.6);
  line(sx - 1, sy - 64, sx + 22, sy - 80, OUT, 5); line(sx - 1, sy - 64, sx + 22, sy - 80, '#6b5b44', 2.6);
  // 柚木标志性的大椭圆阔叶
  const bigleaf = (lx, ly, rx, ry, ang, col) => {
    ctx.save(); ctx.translate(lx + sway * 0.8, ly); ctx.rotate(ang + sway * 0.012);
    ell(0, 0, rx, ry, col, OUT, 2.4);
    ell(-rx * 0.2, -ry * 0.32, rx * 0.5, ry * 0.3, 'rgba(214,236,150,.42)');
    line(-rx * 0.86, 0, rx * 0.86, 0, 'rgba(30,66,26,.6)', 1.6);
    ctx.strokeStyle = 'rgba(30,66,26,.36)'; ctx.lineWidth = 1.1; ctx.beginPath();
    for (let i = -2; i <= 2; i++) { const px = i * rx * 0.3; ctx.moveTo(px, 0); ctx.lineTo(px + rx * 0.14, -ry * 0.62); ctx.moveTo(px, 0); ctx.lineTo(px + rx * 0.14, ry * 0.62); }
    ctx.stroke(); ctx.restore();
  };
  for (const [dx, dy, rx, ry, ang, col] of [[-26, -82, 20, 13, -0.5, '#3a7c3e'], [24, -84, 21, 13, 0.45, '#356f39'], [0, -98, 22, 14, -0.08, '#4a9248'], [-16, -102, 16, 10.4, 0.2, '#55a050'], [16, -102, 16, 10.4, -0.22, '#4c9749'], [0, -82, 17, 11, 0.05, '#3f8542']]) bigleaf(sx + dx, sy + dy, rx, ry, ang, col);
  // 柚树叶脉亮斑
  for (const [dx, dy] of [[-30, -88], [22, -92], [4, -104]]) circ(sx + dx + sway, sy + dy, 3.2, 'rgba(150,206,120,.55)');
};

OBJ_PAINTERS['fir'] = function (o, sx, sy, time, seed) {
  const sd = hash2(o.x, o.y, 107), sway = wsway(Math.sin(time * 0.9 + sd * 6.28) * 1.6);
  if (!o.avail) {
    blobShadow(sx, sy + 3, 22, 8.4);
    ell(sx, sy - 3, 13, 6.6, '#5c4630', OUT, 2.3);
    ell(sx, sy - 5, 10, 4.6, '#b8a47e');
    return;
  }
  blobShadow(sx, sy + 3, 28, 11);
  // 树干
  poly([[sx - 5, sy], [sx - 3.6, sy - 36], [sx + 3.6, sy - 36], [sx + 5, sy]], '#5f4630', OUT, 2.2);
  poly([[sx + 1, sy], [sx + 1, sy - 36], [sx + 3.6, sy - 36], [sx + 4, sy]], '#7d5f40');
  // 冷杉：层层下垂的伞状枝盘（蓝绿、墨绿相间）
  const tiers = [[-16, 30, 16, '#2b5f52'], [-32, 26, 15, '#33705e'], [-48, 22, 14, '#2b5f52'], [-63, 18, 13, '#3a7c64'], [-77, 14, 12, '#33705e'], [-89, 10, 11, '#2f6b58'], [-100, 7, 10, '#3a7c64']];
  for (let i = 0; i < tiers.length; i++) {
    const [dy, w, h, col] = tiers[i];
    const cy = sy + dy + sway * (0.3 + i * 0.1), cx = sx + sway * (0.4 + i * 0.12);
    // 左右下垂的枝层
    poly([[cx - w, cy + 4], [cx - w * 0.5, cy - h * 0.7], [cx, cy - h * 0.4], [cx + w * 0.5, cy - h * 0.7], [cx + w, cy + 4], [cx + w * 0.5, cy + 8], [cx, cy + 5], [cx - w * 0.5, cy + 8]], col, OUT, 2.3);
    // 左亮右暗
    poly([[cx - w * 0.82, cy + 3], [cx - w * 0.45, cy - h * 0.55], [cx - w * 0.1, cy - h * 0.42], [cx - w * 0.4, cy + 5]], 'rgba(150,206,176,.35)');
    for (const k of [-0.55, 0, 0.55]) line(cx + k * w * 0.5, cy - h * 0.3, cx + k * w * 0.72, cy + 5, 'rgba(12,40,34,.45)', 1.4);
  }
  // 树梢
  poly([[sx + sway * 1.3, sy - 118], [sx + sway * 1.2 - 5, sy - 102], [sx + sway * 1.2 + 5, sy - 102]], '#2f6b58', OUT, 2);
};

OBJ_PAINTERS['oak'] = function (o, sx, sy, time, seed) {
  const sd = hash2(o.x, o.y, 109), sway = wsway(Math.sin(time * 1.05 + sd * 6.28) * 1.8);
  if (!o.avail) {
    blobShadow(sx, sy + 3, 24, 9);
    ell(sx, sy - 3, 15, 7.4, '#5a3e24', OUT, 2.3);
    ell(sx, sy - 5.4, 12, 5.2, '#c9a470');
    ell(sx - 2, sy - 6, 5.4, 2, '#e2c08a');
    return;
  }
  blobShadow(sx, sy + 3, 31, 11.5);
  // 虬曲的老树干
  poly([[sx - 12, sy + 1], [sx - 7, sy - 14], [sx - 5.6, sy - 46], [sx + 5.6, sy - 46], [sx + 7, sy - 14], [sx + 13, sy + 1]], '#5e4126', OUT, 2.6);
  poly([[sx + 1.6, sy], [sx + 1.4, sy - 46], [sx + 5.6, sy - 46], [sx + 7.6, sy]], '#7d5832');
  poly([[sx + 4.4, sy - 2], [sx + 4, sy - 44], [sx + 5.6, sy - 44], [sx + 6.4, sy - 2]], '#9a7042');
  line(sx - 4, sy - 10, sx - 2.6, sy - 34, '#3a2612', 1.7); ell(sx - 1.6, sy - 22, 1.8, 2.6, '#3a2612');
  // 粗枝
  line(sx, sy - 40, sx - 22, sy - 64, OUT, 6); line(sx, sy - 40, sx - 22, sy - 64, '#5e4126', 3.2);
  line(sx, sy - 42, sx + 24, sy - 64, OUT, 6); line(sx, sy - 42, sx + 24, sy - 64, '#5e4126', 3.2);
  // 圆阔的团簇树冠
  const P = ['#3e6b26', '#4c7e2e', '#5c9438', '#71aa46', '#8cc05a'];
  for (const [dx, dy, r] of [[-24, -68, 18], [24, -68, 18], [0, -86, 20], [-14, -58, 15], [14, -58, 15], [0, -60, 16]]) leafBlob(sx + dx + sway * 0.6, sy + dy, r, P[0], 2.6);
  for (const [dx, dy, r] of [[-20, -78, 14], [-2, -92, 16], [18, -80, 14], [0, -74, 14], [-30, -66, 11], [30, -66, 11]]) leafBlob(sx + dx + sway * 0.9, sy + dy, r, P[2], 2.2);
  for (const [dx, dy, r] of [[-8, -96, 10], [8, -94, 10], [-22, -82, 8], [20, -82, 8]]) leafBlob(sx + dx + sway, sy + dy, r, P[3], 2);
  circ(sx - 4 + sway, sy - 99, 4.4, P[4]); circ(sx + 14 + sway, sy - 90, 3.2, P[4]);
  // 挂在叶间的橡子
  if (o.avail) {
    for (const [dx, dy] of [[-16, -64], [-2, -62], [13, -66], [24, -60], [-26, -58]]) {
      ell(sx + dx + sway * 0.8, sy + dy, 3.2, 4.2, '#c28e46', OUT, 1.5);
      ell(sx + dx + sway * 0.8, sy + dy - 2.8, 3.4, 1.8, '#6b4a24', OUT, 1.3);
      circ(sx + dx + sway * 0.8, sy + dy - 4.6, 0.9, '#6b4a24');
    }
  }
};

OBJ_PAINTERS['birch'] = function (o, sx, sy, time, seed) {
  const sd = hash2(o.x, o.y, 113), sway = wsway(Math.sin(time * 1.15 + sd * 6.28) * 2);
  if (!o.avail) {
    blobShadow(sx, sy + 3, 20, 8);
    ell(sx, sy - 3, 12, 6.2, '#e4ddcc', OUT, 2.3);
    ell(sx, sy - 5, 9, 4.2, '#f4eedc');
    ell(sx, sy - 5, 4.6, 2, '#c9b88c');
    return;
  }
  blobShadow(sx, sy + 3, 26, 10.5);
  // 白桦：白色树皮带黑色横纹，微微弯
  ctx.beginPath(); ctx.moveTo(sx - 1, sy + 1); ctx.quadraticCurveTo(sx + 2, sy - 40, sx - 1 + sway * 0.4, sy - 78);
  ctx.strokeStyle = OUT; ctx.lineWidth = 13; ctx.lineCap = 'round'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(sx - 1, sy + 1); ctx.quadraticCurveTo(sx + 2, sy - 40, sx - 1 + sway * 0.4, sy - 78);
  ctx.strokeStyle = '#e9e2d0'; ctx.lineWidth = 8.6; ctx.lineCap = 'round'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(sx + 1.8, sy - 2); ctx.quadraticCurveTo(sx + 4.4, sy - 40, sx + 0.6 + sway * 0.4, sy - 74);
  ctx.strokeStyle = '#f9f4e6'; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.stroke();
  for (const [y0, w] of [[-8, 4.6], [-18, 3.6], [-29, 5], [-42, 3.6], [-54, 4.4], [-66, 3.4]]) {
    const lx = sx + 2 * (1 - (-y0 / 78)) * 0.4;
    line(lx - w, sy + y0, lx + w, sy + y0 - 1.4, 'rgba(36,32,28,.72)', 2);
  }
  ell(sx + 1, sy - 13, 2.6, 3.4, 'rgba(36,32,28,.7)');
  // 稀疏轻盈的黄绿树冠
  line(sx - 1, sy - 62, sx - 18, sy - 80, OUT, 4.4); line(sx - 1, sy - 62, sx - 18, sy - 80, '#7c6a50', 2.2);
  line(sx - 1, sy - 66, sx + 18, sy - 84, OUT, 4.4); line(sx - 1, sy - 66, sx + 18, sy - 84, '#7c6a50', 2.2);
  const P = ['#6b8a3a', '#86a044', '#a3b850', '#c2d064', '#dbe684'];
  for (const [dx, dy, r] of [[-20, -84, 13], [18, -86, 13], [0, -96, 15], [-10, -76, 11], [10, -76, 11]]) leafBlob(sx + dx + sway * 0.8, sy + dy, r, P[0], 2.3);
  for (const [dx, dy, r] of [[-16, -92, 10], [2, -102, 12], [16, -92, 10], [-2, -84, 10]]) leafBlob(sx + dx + sway * 1.1, sy + dy, r, P[2], 2.1);
  for (const [dx, dy] of [[-8, -104], [10, -98], [-18, -96]]) circ(sx + dx + sway * 1.2, sy + dy, 3.4, P[4]);
};

OBJ_PAINTERS['willow'] = function (o, sx, sy, time, seed) {
  const sd = hash2(o.x, o.y, 127), sway = wsway(Math.sin(time * 1.3 + sd * 6.28) * 2);
  blobShadow(sx, sy + 2, 22, 8);
  if (!o.avail) {
    for (const [dx, h] of [[-8, 14], [0, 18], [8, 13]]) { line(sx + dx, sy, sx + dx * 1.2, sy - h, OUT, 5.4); line(sx + dx, sy, sx + dx * 1.2, sy - h, '#8a7648', 2.8); }
    return;
  }
  // 多枝矮柳：灰褐细枝 + 灰绿窄叶
  for (const [dx, h, lean] of [[-10, 26, -6], [-4, 32, -2], [3, 34, 2], [10, 27, 6], [0, 24, 0]]) {
    ctx.beginPath(); ctx.moveTo(sx + dx * 0.4, sy); ctx.quadraticCurveTo(sx + dx + lean, sy - h * 0.6, sx + dx * 1.4 + lean + sway * 0.6, sy - h);
    ctx.strokeStyle = OUT; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sx + dx * 0.4, sy); ctx.quadraticCurveTo(sx + dx + lean, sy - h * 0.6, sx + dx * 1.4 + lean + sway * 0.6, sy - h);
    ctx.strokeStyle = '#8f7c52'; ctx.lineWidth = 3; ctx.stroke();
    // 垂下的细枝
    for (let j = 0; j < 3; j++) {
      const bx = sx + dx * 1.4 + lean + sway * 0.6 + (j - 1) * 4, by = sy - h + 2;
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx + (j - 1) * 4 + sway, by + 8, bx + (j - 1) * 5 + sway * 1.3, by + 16);
      ctx.strokeStyle = '#7a8a4c'; ctx.lineWidth = 1.8; ctx.stroke();
    }
    for (let j = 0; j < 4; j++) {
      const u = j / 4;
      ell(sx + dx * 1.1 + lean * 0.6 + sway * (0.4 + u * 0.6) + (j % 2 ? 5 : -5), sy - h * (0.45 + u * 0.5), 4.6, 1.9, j % 2 ? '#8aa05c' : '#75904e', OUT, 1.3);
    }
  }
};

OBJ_PAINTERS['bilberry'] = function (o, sx, sy, time, seed) {
  const sd = hash2(o.x, o.y, 131), sway = wsway(Math.sin(time * 1.5 + sd * 6.28) * 1);
  blobShadow(sx, sy + 2, 17, 6, 0.8);
  // 低矮圆丛：深绿小叶
  for (const [dx, dy, r] of [[-9, -9, 8], [0, -14, 9.4], [9, -9, 8], [-4, -6, 7], [6, -6, 7]]) leafBlob(sx + dx + sway * 0.4, sy + dy, r, '#2e5e3c', 2);
  for (const [dx, dy, r] of [[-6, -14, 5.4], [3, -18, 6], [9, -13, 5]]) leafBlob(sx + dx + sway * 0.6, sy + dy, r, '#3d7a4c', 1.8);
  // 越橘果：蓝紫色小圆果
  if (o.avail) {
    for (const [dx, dy] of [[-11, -7], [-3, -4], [4, -9], [10, -5], [-6, -13], [2, -15], [8, -12]]) {
      circ(sx + dx + sway * 0.5, sy + dy, 2.7, '#4a4aa0', OUT, 1.3);
      circ(sx + dx - 0.8 + sway * 0.5, sy + dy - 0.8, 0.9, 'rgba(200,210,255,.75)');
    }
  } else {
    for (const [dx, dy] of [[-10, -7], [5, -8]]) circ(sx + dx, sy + dy, 1.6, '#3a5a3a');
  }
};

OBJ_PAINTERS['moss'] = function (o, sx, sy, time, seed) {
  blobShadow(sx, sy + 1, 15, 5, 0.6);
  const k = o.avail ? 1 : 0.55;
  ell(sx - 7, sy - 1.4, 9 * k + 2, 4.4, '#5d8a48');
  ell(sx + 6, sy - 2, 8 * k + 2, 4.6, '#4f7c3e');
  ell(sx, sy - 4, 9 * k + 2, 4.8, '#6c9a52');
  ell(sx - 2, sy - 5.6, 5.4 * k + 1, 2.4, '#8ab86a');
  ell(sx + 8, sy - 4.4, 3.4 * k + 1, 1.8, '#7eae5e');
  // 细小的孢蒴柄
  if (o.avail) {
    for (const [dx, dy, len] of [[-8, -5, 7], [-1, -7, 8], [6, -6, 7], [10, -4, 6]]) {
      line(sx + dx, sy + dy, sx + dx + wsway(Math.sin(time * 2 + dx) * 0.8), sy + dy - len, '#7a9a4a', 1.4);
      ell(sx + dx + wsway(Math.sin(time * 2 + dx) * 0.8), sy + dy - len - 1, 1.5, 1.9, '#c9a44a', OUT, 1);
    }
  }
};

OBJ_PAINTERS['lichen'] = function (o, sx, sy, time, seed) {
  blobShadow(sx, sy + 1, 14, 4.6, 0.55);
  ell(sx, sy - 1, 13, 5.4, '#6a6a60', OUT, 2);
  ell(sx - 2, sy - 2.4, 9, 3.4, '#8b8b7e');
  const col = o.avail ? '#c7cf9a' : '#8f9480';
  // 壳状地衣斑块
  for (const [dx, dy, rx, ry, c2] of [[-6, -3, 5.4, 2.8, col], [4, -4, 5.8, 2.8, '#d7cf8a'], [-1, -1.4, 4.4, 2.2, '#a8b584'], [8, -2, 3.4, 2, col]]) {
    ell(sx + dx, sy + dy, rx, ry, c2);
    ctx.strokeStyle = 'rgba(90,96,70,.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(sx + dx, sy + dy, rx, ry, 0, 0, 6.2832); ctx.stroke();
  }
  // 杯状地衣（小喇叭）
  if (o.avail) {
    for (const [dx, dy, h] of [[-9, -4, 6], [-2, -5, 7], [5, -6, 6]]) {
      line(sx + dx, sy + dy, sx + dx + 0.6, sy + dy - h, '#9aa67a', 1.8);
      ell(sx + dx + 0.6, sy + dy - h - 1, 2.4, 1.5, '#b9c48c', OUT, 1.1);
    }
  }
};