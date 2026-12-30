/* ---------- 天气 / 新的一天 ---------- */
function rollWeather() {
  const day = dayOf(G);
  if (day <= 1) return 'clear';
  const env = G.env || 1;
  const r = hash2(day, 77, G.seedInt);
  const pStorm = 0.10 * env, pRain = 0.26 * env, pCloud = 0.18;
  if (r < pStorm) return 'storm';
  if (r < pStorm + pRain) return 'rain';
  if (r < pStorm + pRain + pCloud) return 'cloud';
  return 'clear';
}
function onNewDay() {
  const day = dayOf(G);
  G.weather.type = rollWeather(); G.weather.day = day;
  G.wind = rollWind(G.weather.type, day);
  const w = G.weather.type;
  // v0.43 天气玩法化：连晴 ≥3 天 → 干旱（水塘见底、火耗更快）；连雨 ≥3 天 → 山洪（水源浑浊）
  G.weather.clearStreak = (w === 'clear' || w === 'cloud') ? ((G.weather.clearStreak || 0) + 1) : 0;
  G.weather.wetStreak = (w === 'rain' || w === 'storm') ? ((G.weather.wetStreak || 0) + 1) : 0;
  const streakBefore = G.weather.streak || '';
  G.weather.streak = G.weather.clearStreak >= 3 ? 'drought' : G.weather.wetStreak >= 3 ? 'flood' : '';
  if (G.weather.streak === 'drought' && streakBefore !== 'drought') {
    for (const o of (G.objs || [])) if (o.t === 'pond') { o.dry = true; o.muddy = false; }
    toast('☀️ 连晴三天，干旱来了：水塘见底不能喝了，草木干透，营火也烧得更费柴——先蓄满竹杯水。', 'warn');
  } else if (G.weather.streak === 'flood' && streakBefore !== 'flood') {
    for (const o of (G.objs || [])) if (o.t === 'pond') { o.dry = false; o.muddy = true; }
    toast('🌧 连日暴雨，山洪把水塘搅浑了：直接喝生水更容易生病，用净水片、雨水收集器或海水过滤器才稳妥。', 'warn');
  } else if (!G.weather.streak && streakBefore) {
    if (streakBefore === 'drought') {
      for (const o of (G.objs || [])) if (o && o.t === 'pond') o.dry = false;
    } else if (streakBefore === 'flood') {
      for (const o of (G.objs || [])) if (o && o.t === 'pond') o.muddy = false;
    }
    toast('天气缓过来了：水塘恢复了原来的样子。', 'good');
  }
  const wn = windName(G.wind);
  if (w === 'rain') toast('第 ' + day + ' 天：下雨了，' + wn + '。雨水会浇灭露天的火，淋湿会让你失温。', 'warn');
  else if (w === 'storm') toast('第 ' + day + ' 天：暴风雨来了，' + wn + '！', 'warn');
  else if (w === 'cloud') toast('第 ' + day + ' 天：天阴沉沉的，' + wn + '。');
  else toast('第 ' + day + ' 天：晴，' + wn + '。');
  if (G.wind >= 2) toast(wn + '会持续磨损简易庇护所的耐久——检查一下窝棚 / 竹棚，扛不住就早点换高级的。', 'warn');
  // 生态：野猪被猎光后，过些天会有新的野猪从丛林深处游荡过来（最多同时 2 头）
  {
    const boars = G.objs.filter(o => o.t === 'boar').length;
    if (boars < 2 && rnd() < 0.5) {
      const N = G.size;
      for (let tries = 0; tries < 200; tries++) {
        const idx = Math.floor(rnd() * N * N), x = idx % N, y = (idx / N) | 0;
        if (G.map[idx] === T.JUNGLE && G.grid[idx] < 0 && Math.hypot(x - G.player.x, y - G.player.y) > 8) {
          addObj('boar', x, y); break;
        }
      }
    }
  }
  // 无线电员 perk：提前一天收到电台预警（v0.41：不再要求“还不知道救援日”，用了电池照样收到）
  if (G.perk.battery && G.rescueDay > 0 && day === G.rescueDay - 1) {
    toast('口袋里的小收音机沙沙作响：“……明天上午……九点……抵达……”', 'good');
  }
}
