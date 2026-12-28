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
