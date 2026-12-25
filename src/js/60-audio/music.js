/* =========================================================
 * 动态配乐（v0.29）：WebAudio 实时合成的五套场景音乐
 *   menu   主界面 / 开局 / 商店 / 图鉴：A 小调五声音阶 · 卡林巴 + 柔垫
 *   day    白昼海岛：D 大调五声 · 马林巴琶音 + 贝斯 + 沙锤 + 手鼓（约 106 BPM）
 *   night  夜晚：E 小调 · 低沉长垫 + 稀疏卡林巴 + 远处闷鼓（约 66 BPM）
 *   combat 打斗 / 被袭：D 小调 · 快鼓点 + 八分音符贝斯 + 切分和弦（约 140 BPM）
 *   cg     开场风暴：低频长垫 + 远鼓 + 零星高音
 *   end    结算：暖色大三和弦琶音（一次性铺开）
 * 调度：提前 0.25 秒把八分音符排进 AudioContext 时钟，切页面回来不会补播。
 * ========================================================= */
const MUSIC = { mode: null, wanted: 'menu', step: 0, nextT: 0, timer: null, motif: null, motifLoop: -1 };

const MUSIC_BPM = { menu: 76, day: 106, night: 66, combat: 140, cg: 60, end: 60 };
const MUSIC_CHORDS = {
  menu: [
    [45, 57, 60, 64, 67],   // Am7
    [41, 53, 57, 60, 64],   // Fmaj7
    [48, 60, 62, 64, 67],   // Cadd9
    [43, 55, 59, 62, 64],   // G6
  ],
  day: [
    [38, 50, 57, 62, 66],   // D
    [35, 47, 54, 59, 62],   // Bm
    [43, 55, 59, 62, 67],   // G
    [45, 57, 61, 64, 69],   // A
  ],
  night: [
    [40, 52, 55, 59, 64],   // Em
    [36, 48, 52, 55, 59, 64], // Cmaj7
    [45, 57, 60, 64, 67],   // Am
    [47, 59, 62, 66, 69],   // Bm
  ],
  combat: [
    [38, 50, 57, 62, 65, 69], // Dm
    [34, 46, 53, 58, 62, 65], // Bb
    [36, 48, 55, 60, 64, 67], // C
    [45, 57, 61, 64, 69, 72], // A
  ],
};
const MUSIC_SCALES = {
  menu:   [69, 72, 74, 76, 79, 81, 84],      // A 小调五声
  day:    [66, 69, 71, 74, 76, 78, 81, 83],  // D 大调五声
  night:  [64, 67, 69, 71, 74, 76, 79, 81],  // E 小调五声
  combat: [62, 65, 67, 69, 72, 74, 77, 79],  // D 小调
};

function midiFreq(m) { return 440 * Math.pow(2, (m - 69) / 12); }

/* ---------- 乐器（都接到 musicBus，音量按混音比例给得比较克制） ---------- */
function mPad(notes, t, dur, gain, lp) {
  for (let k = 0; k < notes.length; k++) {
    const f = midiFreq(notes[k]);
    sndOsc(f, t, dur, { type: 'triangle', gain: gain, atk: Math.min(dur * 0.35, 0.9), bus: SND.musicBus, lp: lp || 900, detune: k % 2 ? 6 : -6, q: 0.4 });
    sndOsc(f * 1.005, t, dur, { type: 'sine', gain: gain * 0.55, atk: Math.min(dur * 0.4, 0.8), bus: SND.musicBus, lp: lp || 900 });
  }
}
function mMarimba(f, t, g, dur) {
  dur = dur || 0.32;
  sndOsc(f, t, dur, { type: 'sine', gain: g, atk: 0.002, bus: SND.musicBus });
  sndOsc(f * 2, t, dur * 0.55, { type: 'triangle', gain: g * 0.22, atk: 0.002, bus: SND.musicBus });
  sndOsc(f * 4, t, dur * 0.3, { type: 'sine', gain: g * 0.16, atk: 0.001, bus: SND.musicBus });
  sndNoise(t, 0.022, { ft: 'bandpass', freq: Math.min(6000, f * 3.2), q: 2, gain: g * 0.5, bus: SND.musicBus });
}
function mKalimba(f, t, g) {
  sndOsc(f, t, 0.85, { type: 'sine', gain: g, atk: 0.003, bus: SND.musicBus });
  sndOsc(f * 2.01, t, 0.22, { type: 'sine', gain: g * 0.22, atk: 0.002, bus: SND.musicBus });
  sndOsc(f * 5.4, t, 0.07, { type: 'sine', gain: g * 0.1, atk: 0.001, bus: SND.musicBus });
  sndNoise(t, 0.02, { ft: 'bandpass', freq: Math.min(7000, f * 4), q: 2.2, gain: g * 0.35, bus: SND.musicBus });
}
function mLead(f, t, dur, g) {
  sndOsc(f, t, dur, { type: 'triangle', gain: g, atk: 0.012, bus: SND.musicBus, lp: 2400 });
  sndOsc(f * 2, t, dur * 0.6, { type: 'sine', gain: g * 0.3, atk: 0.015, bus: SND.musicBus });
}
function mBass(f, t, dur, g) {
  sndOsc(f, t, dur, { type: 'triangle', gain: g, atk: 0.008, bus: SND.musicBus, lp: 320 });
  sndOsc(f * 0.5, t, dur, { type: 'sine', gain: g * 0.7, atk: 0.01, bus: SND.musicBus });
}
function mKick(t, g) { sndOsc(140, t, 0.17, { type: 'sine', gain: g, to: 44, bend: 0.8, atk: 0.002, bus: SND.musicBus }); }
function mSnare(t, g) {
  sndNoise(t, 0.14, { ft: 'bandpass', freq: 1900, q: 0.8, gain: g, bus: SND.musicBus });
  sndOsc(190, t, 0.09, { type: 'triangle', gain: g * 0.5, to: 120, bus: SND.musicBus });
}
function mHat(t, g) { sndNoise(t, 0.045, { ft: 'highpass', freq: 6500, gain: g, bus: SND.musicBus }); }
function mShaker(t, g) { sndNoise(t, 0.055, { ft: 'bandpass', freq: 5200, q: 1.1, gain: g, atk: 0.012, bus: SND.musicBus }); }
function mTom(t, f, g) { sndOsc(f, t, 0.2, { type: 'sine', gain: g, to: f * 0.55, bus: SND.musicBus }); }

/* ---------- 旋律动机：每 4 小节（32 个八分音符）生成一条新的五声音阶旋律 ---------- */
function musicNewMotif(mode, loop) {
  const sc = MUSIC_SCALES[mode]; if (!sc) return [];
  const dens = mode === 'combat' ? 0.62 : mode === 'day' ? 0.52 : mode === 'menu' ? 0.40 : 0.24;
  const out = []; let idx = 2 + ((loop * 3) % 4);
  const salt = (mode.charCodeAt(0) | 0) + loop * 17;
  for (let i = 0; i < 32; i++) {
    if (i % 8 === 0) idx = 2 + ((((i / 8) | 0) + loop) % 4);
    const r = hash2(i + 3, salt, 911), r2 = hash2(i * 5 + 1, salt, 313);
    if (r > dens) { out.push(null); continue; }
    idx = clamp(idx + (r2 < 0.32 ? -1 : r2 > 0.68 ? 1 : 0), 0, sc.length - 1);
    out.push(sc[idx]);
  }
  return out;
}

/* ---------- 单步（八分音符）编曲 ---------- */
const DAY_ARP = [
  [0, 1, 2, 3, 2, 1, 2, 3],
  [0, 2, 1, 3, 2, 4, 3, 2],
  [0, 1, 3, 2, 4, 3, 2, 1],
  [0, 2, 3, 1, 2, 4, 3, 4],
];
const COMBAT_BASS = [0, 0, 0, 7, 0, 0, 10, 7];

function musicScheduleStep(step, t) {
  const mode = MUSIC.mode;
  const bpm = MUSIC_BPM[mode] || 90, beat = 60 / bpm;
  const bar = Math.floor(step / 8), i = step % 8;
  const loop = Math.floor(step / 32);
  if (loop !== MUSIC.motifLoop) { MUSIC.motifLoop = loop; MUSIC.motif = musicNewMotif(mode, loop); }
  const moti = MUSIC.motif || [];
  const note = moti[step % 32];

  if (mode === 'menu') {
    const chord = MUSIC_CHORDS.menu[bar % 4];
    if (i === 0) { mPad(chord.slice(1), t, beat * 4.4, 0.036, 850); mBass(midiFreq(chord[0]), t, beat * 2.6, 0.1); }
    if (i === 4) mBass(midiFreq(chord[2] - 12), t, beat * 1.8, 0.065);
    if (note) mKalimba(midiFreq(note), t, 0.08);
    if (i % 2 === 1) mShaker(t, 0.022);
    if (i === 7 && hash2(bar, 7, 3) > 0.5) mKalimba(midiFreq(MUSIC_SCALES.menu[5] + 12), t, 0.03);
    return;
  }

  if (mode === 'day') {
    const chord = MUSIC_CHORDS.day[bar % 4];
    const root = chord[0];
    if (i === 0) mPad(chord.slice(1), t, beat * 4.2, 0.028, 1200);
    if (i === 0 || i === 4) mBass(midiFreq(root), t, beat * 0.55, 0.125);
    else if (i === 3 || i === 6) mBass(midiFreq(root + 7), t, beat * 0.42, 0.095);
    else if (i === 7) mBass(midiFreq(root + 12), t, beat * 0.3, 0.06);
    // 马林巴固定琶音
    const arp = DAY_ARP[bar % 4];
    const cn = chord[1 + (arp[i] % (chord.length - 1))];
    mMarimba(midiFreq(cn), t, i === 0 ? 0.062 : 0.048);
    // 旋律
    if (note) mLead(midiFreq(note + 12), t, beat * 0.72, 0.05);
    mShaker(t, i % 2 === 0 ? 0.028 : 0.017);
    if (i === 0 || i === 4) mKick(t, 0.15);
    if (i === 3 || i === 7) mTom(t, 132, 0.085);
    if (i === 6 && hash2(step, 9, 5) > 0.5) mKalimba(midiFreq(MUSIC_SCALES.day[6] + 12), t, 0.028);
    return;
  }

  if (mode === 'night') {
    const chord = MUSIC_CHORDS.night[bar % 4];
    if (i === 0) { mPad(chord.slice(1), t, beat * 4.6, 0.042, 680); mBass(midiFreq(chord[0]), t, beat * 3.6, 0.105); }
    if (i === 4) mBass(midiFreq(chord[0] + 7), t, beat * 1.9, 0.06);
    if (i === 0 || i === 4) mTom(t, 74, 0.075);
    if (note) mKalimba(midiFreq(note), t, 0.07);
    if (i === 7) mKalimba(midiFreq(MUSIC_SCALES.night[6] + (bar % 2 ? 2 : 0)), t, 0.022);
    return;
  }

  if (mode === 'combat') {
    const chord = MUSIC_CHORDS.combat[bar % 4];
    const root = chord[0];
    if (i % 2 === 0) mKick(t, i === 0 ? 0.32 : 0.26);
    if (i === 2 || i === 6) mSnare(t, 0.2);
    mHat(t, i % 2 === 0 ? 0.05 : 0.032);
    if (bar % 4 === 3 && i >= 6) mTom(t, i === 6 ? 150 : 110, 0.16);
    if (step % 32 === 0) mHat(t, 0.01), sndNoise(t, 0.6, { ft: 'highpass', freq: 4800, gain: 0.055, bus: SND.musicBus });
    // 八分音符贝斯
    sndOsc(midiFreq(root + COMBAT_BASS[i]), t, beat * 0.44, { type: 'sawtooth', gain: 0.14, atk: 0.005, bus: SND.musicBus, lp: 480, q: 1.2 });
    sndOsc(midiFreq(root + COMBAT_BASS[i] - 12), t, beat * 0.44, { type: 'sine', gain: 0.09, atk: 0.005, bus: SND.musicBus });
    // 和弦切分
    if (i === 0) for (const n of chord.slice(1)) sndOsc(midiFreq(n), t, beat * 0.5, { type: 'sawtooth', gain: 0.032, atk: 0.006, bus: SND.musicBus, lp: 1300 });
    else if (i === 3 || i === 5) for (const n of chord.slice(2, 4)) sndOsc(midiFreq(n), t, beat * 0.28, { type: 'triangle', gain: 0.04, atk: 0.005, bus: SND.musicBus });
    if (note) mLead(midiFreq(note + 12), t, beat * 0.42, 0.052);
    return;
  }

  if (mode === 'cg') {
    if (step % 16 === 0) mPad([36, 43, 48, 51], t, 8.2, 0.07, 420);
    if (step % 8 === 4) mTom(t, 60, 0.13);
    if (step % 16 === 12) mKalimba(midiFreq(75 + (loop % 2) * 2), t, 0.035);
    return;
  }
}

/* 结局：一次性铺开一串暖色大三和弦 + 铃音琶音 */
function musicPlayEnding() {
  const c = SND.ctx; if (!c) return;
  const t0 = c.currentTime + 0.12, beat = 0.95;
  const prog = [[50, 57, 62, 66], [43, 55, 59, 62], [45, 57, 61, 64], [38, 50, 57, 62, 66]];
  for (let b = 0; b < prog.length; b++) {
    const t = t0 + b * beat * 1.75;
    mPad(prog[b], t, beat * 2.4, 0.05, 1100);
    mBass(midiFreq(prog[b][0] - 12), t, beat * 1.7, 0.1);
    if (b === prog.length - 1) {
      const arp = [62, 66, 69, 74, 78, 81, 86];
      arp.forEach((n, i) => mKalimba(midiFreq(n), t + 0.35 + i * 0.14, 0.06));
    }
  }
}

function musicStart() {
  if (MUSIC.timer || !SND.ctx) return;
  const mode = MUSIC.wanted || 'menu';
  if (MUSIC.mode !== mode) { MUSIC.mode = mode; MUSIC.step = 0; MUSIC.motifLoop = -1; MUSIC.motif = null; }
  MUSIC.nextT = SND.ctx.currentTime + 0.16;
  if (mode === 'end') musicPlayEnding();
  MUSIC.timer = setInterval(musicTick, 45);
}
function musicStop() { if (MUSIC.timer) { clearInterval(MUSIC.timer); MUSIC.timer = null; } }

/* 切换场景音乐（重复调用同一 mode 无副作用；音频未解锁时只记住想要的那首） */
function musicSet(mode) {
  if (!mode) return;
  MUSIC.wanted = mode;
  if (MUSIC.mode === mode) return;
  MUSIC.mode = mode; MUSIC.step = 0; MUSIC.motif = null; MUSIC.motifLoop = -1;
  const c = SND.ctx;
  if (c && SND.unlocked) {
    MUSIC.nextT = c.currentTime + 0.12;
    if (mode === 'end') musicPlayEnding();
  }
}

function musicTick() {
  const c = SND.ctx; if (!c || c.state !== 'running') return;
  const mode = MUSIC.mode; if (!mode || mode === 'end') return;
  if (MUSIC.nextT < c.currentTime - 0.6) MUSIC.nextT = c.currentTime + 0.06;   // 切后台回来不补播一堆音符
  const stepSec = (60 / (MUSIC_BPM[mode] || 90)) / 2;
  let guard = 0;
  while (MUSIC.nextT < c.currentTime + 0.24 && guard++ < 8) {
    try { musicScheduleStep(MUSIC.step, MUSIC.nextT); } catch (e) { }
    MUSIC.step++;
    MUSIC.nextT += stepSec;
  }
}