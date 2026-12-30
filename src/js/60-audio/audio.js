/* =========================================================
 * 音频引擎（v0.29）：全部用 WebAudio 实时合成，不依赖任何外部音频文件
 *   - SND：AudioContext / 总线 / 合成小工具 / 音效表 / 环境音
 *   - 背景音乐在 60-audio/music.js（BGM 按 菜单 / 白昼 / 夜晚 / 战斗 / 开场 / 结局 切换）
 *   - 浏览器自动播放限制：首次 pointerdown / keydown 时由 audioInstallUnlock() 解锁
 * ========================================================= */
const AUDIO_KEY = 'adrift_audio_v1';
const SND = {
  ctx: null, master: null, comp: null, musicBus: null, sfxBus: null, ambBus: null,
  musicOn: true, sfxOn: true, unlocked: false, noiseBuf: null,
  last: {},
  amb: {},                       // 常驻环境音 { waves, rain, wind, fire } → { gain, lfo }
  ambTarget: { waves: 0, rain: 0, wind: 0, fire: 0 },
  installed: false,
};

function audioLoadPrefs() {
  try {
    const p = JSON.parse(localStorage.getItem(AUDIO_KEY) || 'null');
    if (p && typeof p === 'object') { SND.musicOn = p.music !== false; SND.sfxOn = p.sfx !== false; }
  } catch (e) { SND.musicOn = true; SND.sfxOn = true; }
}
function audioSavePrefs() {
  try { localStorage.setItem(AUDIO_KEY, JSON.stringify({ music: SND.musicOn, sfx: SND.sfxOn })); } catch (e) { }
}

/* 创建 AudioContext 与总线（只建一次；没有 WebAudio 的环境直接返回 null，游戏照常可玩） */
function audioCtxCreate() {
  if (SND.ctx) return SND.ctx;
  const AC = (typeof window !== 'undefined') && (window.AudioContext || window.webkitAudioContext);
  if (!AC) return null;
  try {
    const c = new AC();
    SND.ctx = c;
    SND.master = c.createGain(); SND.master.gain.value = 0.9;
    SND.master.connect(c.destination);
    if (c.createDynamicsCompressor) {
      const comp = c.createDynamicsCompressor();
      comp.threshold.value = -16; comp.knee.value = 22; comp.ratio.value = 4;
      comp.attack.value = 0.004; comp.release.value = 0.2;
      comp.connect(SND.master);
      SND.comp = comp;
    }
    const out = SND.comp || SND.master;
    SND.sfxBus = c.createGain(); SND.sfxBus.gain.value = SND.sfxOn ? 0.9 : 0; SND.sfxBus.connect(out);
    SND.musicBus = c.createGain(); SND.musicBus.gain.value = SND.musicOn ? 0.78 : 0; SND.musicBus.connect(out);
    SND.ambBus = c.createGain(); SND.ambBus.gain.value = 0.85; SND.ambBus.connect(out);
    // 2 秒白噪声循环缓冲（滤波后做海浪 / 雨 / 风声 / 打击噪声）
    const len = Math.floor(c.sampleRate * 2);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    SND.noiseBuf = buf;
    return c;
  } catch (e) { SND.ctx = null; return null; }
}

/* 首次用户手势 → 解锁音频（恢复上下文、启动环境音与音乐） */
function unlockAudio() {
  const c = audioCtxCreate(); if (!c) return;
  try { if (c.state === 'suspended') c.resume(); } catch (e) { }
  if (!SND.unlocked) {
    SND.unlocked = true;
    audioStartAmbience();
    if (typeof musicStart === 'function') musicStart();
    audioRefreshUI();
  }
}
function audioInstallUnlock() {
  if (SND.installed || typeof window === 'undefined') return;
  SND.installed = true;
  const go = () => { unlockAudio(); };
  window.addEventListener('pointerdown', go, { capture: true, passive: true });
  window.addEventListener('keydown', go, { capture: true });
  window.addEventListener('touchstart', go, { capture: true, passive: true });
}

/* ---------- 合成小工具 ---------- */
function sndNow() { return SND.ctx ? SND.ctx.currentTime : 0; }

/* 振荡器单音：o = { type, gain, to, bend, atk, lp, lpTo, q, detune, bus } */
function sndOsc(freq, t0, dur, o) {
  o = o || {};
  const c = SND.ctx; if (!c || !(dur > 0)) return;
  try {
    const osc = c.createOscillator(), g = c.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(Math.max(1, freq), t0);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.to), t0 + dur * (o.bend === undefined ? 0.85 : o.bend));
    if (o.detune) osc.detune.setValueAtTime(o.detune, t0);
    const peak = Math.max(0.0002, o.gain === undefined ? 0.2 : o.gain);
    const atk = Math.min(o.atk === undefined ? 0.004 : o.atk, dur * 0.6);
    g.gain.setValueAtTime(0.0001, t0);
    if (atk > 0.001) g.gain.linearRampToValueAtTime(peak, t0 + atk);
    else g.gain.setValueAtTime(peak, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    let node = osc;
    if (o.lp) {
      const f = c.createBiquadFilter(); f.type = 'lowpass';
      f.frequency.setValueAtTime(Math.max(40, o.lp), t0);
      if (o.lpTo) f.frequency.exponentialRampToValueAtTime(Math.max(40, o.lpTo), t0 + dur);
      f.Q.value = o.q === undefined ? 0.6 : o.q;
      node.connect(f); node = f;
    }
    node.connect(g); g.connect(o.bus || SND.sfxBus);
    osc.start(t0); osc.stop(t0 + dur + 0.04);
  } catch (e) { }
}

/* 噪声单发：o = { ft, freq, freqTo, q, gain, atk, rate, bus } */
function sndNoise(t0, dur, o) {
  o = o || {};
  const c = SND.ctx; if (!c || !SND.noiseBuf || !(dur > 0)) return;
  try {
    const src = c.createBufferSource(); src.buffer = SND.noiseBuf; src.loop = true;
    src.playbackRate.value = o.rate || 1;
    const f = c.createBiquadFilter(); f.type = o.ft || 'bandpass';
    f.frequency.setValueAtTime(Math.max(20, o.freq || 1200), t0);
    if (o.freqTo) f.frequency.exponentialRampToValueAtTime(Math.max(20, o.freqTo), t0 + dur);
    f.Q.value = o.q === undefined ? 0.8 : o.q;
    const g = c.createGain();
    const peak = Math.max(0.0002, o.gain === undefined ? 0.2 : o.gain);
    const atk = Math.min(o.atk === undefined ? 0.004 : o.atk, dur * 0.6);
    g.gain.setValueAtTime(0.0001, t0);
    if (atk > 0.001) g.gain.linearRampToValueAtTime(peak, t0 + atk);
    else g.gain.setValueAtTime(peak, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(o.bus || SND.sfxBus);
    src.start(t0, Math.random() * 1.2); src.stop(t0 + dur + 0.04);
  } catch (e) { }
}

/* ---------- 音效表 ---------- */
const SFX_DEFS = {
  click(t) { sndOsc(880, t, 0.055, { type: 'triangle', gain: 0.07, to: 660 }); },
  uiOpen(t) { sndOsc(520, t, 0.08, { type: 'sine', gain: 0.07, to: 760 }); sndNoise(t, 0.09, { freq: 1900, gain: 0.03 }); },
  uiClose(t) { sndOsc(640, t, 0.08, { type: 'sine', gain: 0.06, to: 420 }); },
  swing(t) { sndNoise(t, 0.15, { ft: 'bandpass', freq: 650, freqTo: 2200, q: 1.3, gain: 0.14 }); },
  hit(t) {
    sndOsc(150, t, 0.13, { type: 'sine', gain: 0.32, to: 48 });
    sndNoise(t, 0.09, { ft: 'lowpass', freq: 1900, freqTo: 320, gain: 0.26 });
    sndNoise(t, 0.05, { ft: 'bandpass', freq: 900, q: 1.4, gain: 0.15 });
  },
  crit(t) {
    sndOsc(170, t, 0.22, { type: 'sawtooth', gain: 0.26, to: 40, lp: 1600, lpTo: 200 });
    sndNoise(t, 0.17, { ft: 'lowpass', freq: 3000, freqTo: 260, gain: 0.32 });
    sndOsc(1320, t + 0.012, 0.15, { type: 'triangle', gain: 0.11, to: 1760 });
    sndOsc(1760, t + 0.065, 0.2, { type: 'triangle', gain: 0.08, to: 1320 });
  },
  hurt(t) {
    sndOsc(220, t, 0.2, { type: 'sawtooth', gain: 0.15, to: 88, lp: 900, lpTo: 300 });
    sndNoise(t, 0.12, { ft: 'lowpass', freq: 720, gain: 0.19 });
  },
  critHurt(t) {
    sndOsc(240, t, 0.28, { type: 'sawtooth', gain: 0.2, to: 70, lp: 1100, lpTo: 240 });
    sndNoise(t, 0.18, { ft: 'lowpass', freq: 900, gain: 0.25 });
    sndOsc(1180, t + 0.02, 0.18, { type: 'triangle', gain: 0.08, to: 700 });
  },
  dodge(t) {
    // v0.39 独立翻滚音效：布料破风 + 落地闷响 + 轻尘
    sndNoise(t, 0.20, { ft: 'bandpass', freq: 700, freqTo: 2400, q: 1.1, gain: 0.14, atk: 0.02 });
    sndNoise(t + 0.03, 0.14, { ft: 'highpass', freq: 2600, gain: 0.05 });
    sndOsc(120, t + 0.20, 0.11, { type: 'sine', gain: 0.16, to: 62 });
  },
  guard(t) {
    // 举盾 / 架臂：短促木头与金属摩擦声
    sndOsc(210, t, 0.09, { type: 'triangle', gain: 0.13, to: 150 });
    sndNoise(t, 0.08, { ft: 'bandpass', freq: 1100, freqTo: 700, q: 1.4, gain: 0.07 });
  },
  parry(t) {
    // 完美招架：清脆的金属撞击 + 上扬泛音
    sndOsc(1480, t, 0.16, { type: 'triangle', gain: 0.22, to: 2180 });
    sndOsc(2220, t + 0.015, 0.22, { type: 'sine', gain: 0.12, to: 2900 });
    sndNoise(t, 0.07, { ft: 'highpass', freq: 3200, gain: 0.14 });
    sndOsc(180, t + 0.03, 0.15, { type: 'square', gain: 0.07, to: 90, lp: 700 });
  },
  counter(t) {
    sndOsc(880, t, 0.08, { type: 'triangle', gain: 0.12, to: 1320 });
    sndOsc(1320, t + 0.05, 0.11, { type: 'sine', gain: 0.10, to: 1760 });
  },
  heartbeat(t) {
    // v0.43：野性 ≥50 的低沉心跳（两下，隔着一点喘息）
    sndOsc(62, t, 0.14, { type: 'sine', gain: 0.10, to: 40 });
    sndOsc(54, t + 0.22, 0.18, { type: 'sine', gain: 0.08, to: 34 });
  },
  chop(t) {
    sndNoise(t, 0.08, { ft: 'bandpass', freq: 2400, freqTo: 900, q: 1.1, gain: 0.21 });
    sndOsc(190, t, 0.12, { type: 'triangle', gain: 0.24, to: 82 });
    sndOsc(560, t, 0.055, { type: 'square', gain: 0.045, to: 300, lp: 1400 });
  },
  pick(t) {
    sndOsc(1450, t, 0.09, { type: 'triangle', gain: 0.12, to: 980 });
    sndOsc(2180, t + 0.008, 0.12, { type: 'sine', gain: 0.075, to: 1500 });
    sndNoise(t, 0.07, { ft: 'highpass', freq: 1600, gain: 0.13 });
  },
  rustle(t) { sndNoise(t, 0.18, { ft: 'bandpass', freq: 1700, freqTo: 3200, q: 0.9, gain: 0.11, atk: 0.03 }); },
  pickup(t) {
    sndOsc(660, t, 0.07, { type: 'sine', gain: 0.12 });
    sndOsc(990, t + 0.06, 0.1, { type: 'sine', gain: 0.11 });
    sndNoise(t, 0.06, { ft: 'highpass', freq: 3000, gain: 0.04 });
  },
  splash(t) {
    sndNoise(t, 0.35, { ft: 'bandpass', freq: 900, freqTo: 300, q: 0.7, gain: 0.22, atk: 0.02 });
    sndNoise(t + 0.05, 0.25, { ft: 'highpass', freq: 2400, gain: 0.07 });
  },
  eat(t) { for (let i = 0; i < 3; i++) sndNoise(t + i * 0.09, 0.06, { ft: 'bandpass', freq: 1500 + i * 320, q: 1.6, gain: 0.12 }); },
  drink(t) {
    for (let i = 0; i < 3; i++) sndOsc(520 - i * 50, t + i * 0.1, 0.09, { type: 'sine', gain: 0.1, to: 340 });
    sndNoise(t, 0.3, { ft: 'lowpass', freq: 500, gain: 0.06, atk: 0.05 });
  },
  craft(t) {
    sndNoise(t, 0.05, { ft: 'highpass', freq: 1800, gain: 0.12 });
    sndOsc(300, t, 0.08, { type: 'triangle', gain: 0.15, to: 180 });
    sndOsc(660, t + 0.12, 0.1, { type: 'sine', gain: 0.1 });
    sndOsc(880, t + 0.2, 0.16, { type: 'sine', gain: 0.11 });
  },
  build(t) {
    sndOsc(170, t, 0.14, { type: 'triangle', gain: 0.26, to: 70 });
    sndNoise(t, 0.09, { ft: 'bandpass', freq: 900, gain: 0.18 });
    sndOsc(170, t + 0.14, 0.14, { type: 'triangle', gain: 0.22, to: 70 });
    sndNoise(t + 0.14, 0.09, { ft: 'bandpass', freq: 800, gain: 0.15 });
  },
  ignite(t) {
    sndNoise(t, 0.5, { ft: 'bandpass', freq: 400, freqTo: 2600, q: 0.8, gain: 0.2, atk: 0.06 });
    for (let i = 0; i < 5; i++) sndNoise(t + 0.18 + i * 0.08, 0.04, { ft: 'highpass', freq: 2400, gain: 0.08 });
  },
  cook(t) {
    sndNoise(t, 0.4, { ft: 'highpass', freq: 2600, q: 0.5, gain: 0.09, atk: 0.03 });
    sndOsc(520, t + 0.06, 0.09, { type: 'sine', gain: 0.07, to: 420 });
  },
  step(t, o) {
    const sand = o && o.terrain === 'sand';
    sndNoise(t, 0.07, { ft: 'lowpass', freq: sand ? 680 : 1050, gain: sand ? 0.075 : 0.06, atk: 0.01 });
    sndOsc(sand ? 92 : 118, t, 0.06, { type: 'sine', gain: 0.045, to: 55 });
  },
  victory(t) { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => sndOsc(f, t + i * 0.09, 0.22, { type: 'triangle', gain: 0.11 })); },
  levelup(t) {
    [659.25, 783.99, 1046.5].forEach((f, i) => sndOsc(f, t + i * 0.08, 0.25, { type: 'sine', gain: 0.1 }));
    sndOsc(1318.5, t + 0.24, 0.35, { type: 'sine', gain: 0.085 });
  },
  deny(t) { sndOsc(185, t, 0.12, { type: 'square', gain: 0.06, lp: 720 }); sndOsc(150, t + 0.11, 0.14, { type: 'square', gain: 0.06, lp: 720 }); },
  thunder(t) {
    sndNoise(t, 1.7, { ft: 'lowpass', freq: 320, freqTo: 60, gain: 0.3, atk: 0.05 });
    sndNoise(t + 0.1, 0.6, { ft: 'lowpass', freq: 900, gain: 0.11 });
  },
  chestOpen(t) {
    sndOsc(210, t, 0.12, { type: 'triangle', gain: 0.16, to: 130 });
    sndNoise(t + 0.05, 0.2, { ft: 'bandpass', freq: 900, freqTo: 500, q: 0.7, gain: 0.14, atk: 0.04 });
  },
  chestClose(t) {
    sndOsc(140, t, 0.14, { type: 'triangle', gain: 0.18, to: 80 });
    sndNoise(t, 0.07, { ft: 'bandpass', freq: 700, gain: 0.12 });
  },
  store(t) {
    sndOsc(320, t, 0.08, { type: 'triangle', gain: 0.12, to: 200 });
    sndNoise(t, 0.06, { ft: 'bandpass', freq: 1200, gain: 0.08 });
  },
  ack(t) { sndOsc(880, t, 0.07, { type: 'sine', gain: 0.055 }); },
  warn(t) { sndOsc(320, t, 0.1, { type: 'triangle', gain: 0.06, to: 240 }); },
  ending(t, opt) {
    // v0.39：按结局基调切换和弦与节奏，不再所有结局一个音
    const tone = opt && opt.tone;
    const chords = {
      win: [523.25, 659.25, 783.99, 1046.5, 1318.5],
      tragic: [220, 261.63, 329.63, 293.66],
      wild: [196, 233.08, 293.66, 349.23],
      neutral: [392, 466.16, 523.25, 587.33],
    };
    const seq = chords[tone] || chords.neutral;
    seq.forEach((f, i) => sndOsc(f, t + i * 0.16, tone === 'tragic' ? 2.0 : 1.3, { type: tone === 'wild' ? 'triangle' : 'sine', gain: 0.085, atk: 0.08 }));
    if (tone === 'tragic') sndOsc(110, t + seq.length * 0.16, 2.3, { type: 'sine', gain: 0.09, atk: 0.2 });
    if (tone === 'win') sndOsc(1568, t + seq.length * 0.16, 1.6, { type: 'triangle', gain: 0.055, atk: 0.05 });
  },
};

/* 播一个音效：name 见 SFX_DEFS；同帧连发有最小间隔，防止爆音 */
function sfx(name, opt) {
  if (!SND.sfxOn) return;
  const c = SND.ctx;
  if (!c || !SND.unlocked) return;
  const def = SFX_DEFS[name]; if (!def) return;
  try { if (c.state === 'suspended') c.resume(); } catch (e) { }
  const now = c.currentTime + 0.005;
  const gap = name === 'step' ? 0.11 : (name === 'swing' || name === 'hit' || name === 'click') ? 0.035 : 0;
  if (gap && SND.last[name] && now - SND.last[name] < gap) return;
  SND.last[name] = now;
  try { def(now, opt || {}); } catch (e) { }
}

/* ---------- 常驻环境音：海浪 / 雨 / 风 / 火（滤波噪声 + 慢速 LFO） ---------- */
function audioStartAmbience() {
  const c = SND.ctx; if (!c || SND.amb.waves) return;
  const mk = (ft, freq, q, lfoRate, lfoDepth) => {
    try {
      const src = c.createBufferSource(); src.buffer = SND.noiseBuf; src.loop = true;
      const f = c.createBiquadFilter(); f.type = ft; f.frequency.value = freq; f.Q.value = q;
      const g = c.createGain(); g.gain.value = 0.0001;
      src.connect(f); f.connect(g); g.connect(SND.ambBus);
      let lfo = null;
      if (lfoRate) {
        lfo = c.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = lfoRate;
        const lg = c.createGain(); lg.gain.value = lfoDepth;
        lfo.connect(lg); lg.connect(g.gain);
        lfo.start();
      }
      src.start(0, Math.random() * 1.5);
      return { gain: g, lfo: lfo };
    } catch (e) { return null; }
  };
  // 海浪：低频带通 + 0.11Hz 起伏
  SND.amb.waves = mk('bandpass', 420, 0.55, 0.11, 0.06);
  // 雨声：高频沙沙
  SND.amb.rain = mk('highpass', 1500, 0.5, 0.23, 0.015);
  // 风声：中频带通，随风力调增益
  SND.amb.wind = mk('bandpass', 520, 0.7, 0.16, 0.04);
  // 火堆：低频呼呼 + 细碎爆裂
  SND.amb.fire = mk('bandpass', 760, 0.6, 0.9, 0.03);
}

/* 平滑设置环境音目标（0~1 左右） */
const AMB_LEVEL = { waves: 0.55, rain: 0.5, wind: 0.5, fire: 0.55 };
function audioSetAmbience(t) {
  if (!SND.ctx || !SND.unlocked) return;
  const c = SND.ctx, now = c.currentTime;
  for (const k in AMB_LEVEL) {
    const v = Math.max(0, Math.min(1.2, (t && t[k]) || 0));
    SND.ambTarget[k] = v;
    const a = SND.amb[k]; if (!a || !a.gain) continue;
    const target = 0.0001 + v * AMB_LEVEL[k] * 0.55;
    try { a.gain.gain.setTargetAtTime(target, now, 0.55); } catch (e) { }
  }
}

/* ---------- 开关与界面状态 ---------- */
function audioApplyVolumes() {
  const c = SND.ctx; if (!c) return;
  const now = c.currentTime;
  try {
    SND.musicBus.gain.setTargetAtTime(SND.musicOn ? 0.78 : 0.0001, now, 0.15);
    SND.sfxBus.gain.setTargetAtTime(SND.sfxOn ? 0.9 : 0.0001, now, 0.08);
  } catch (e) { }
}
function audioRefreshUI() {
  const set = (id, txt, on) => {
    const b = document.getElementById(id); if (!b) return;
    b.textContent = txt; b.classList.toggle('on', !!on);
  };
  set('btnMusic', SND.musicOn ? '♪ 音乐 开' : '♪ 音乐 关', SND.musicOn);
  set('btnSfx', SND.sfxOn ? '🔊 音效 开' : '🔊 音效 关', SND.sfxOn);
  set('hbMusic', SND.musicOn ? '音乐 开' : '音乐 关', SND.musicOn);
  set('hbSfx', SND.sfxOn ? '音效 开' : '音效 关', SND.sfxOn);
}
function toggleMusic() {
  SND.musicOn = !SND.musicOn;
  audioSavePrefs(); audioApplyVolumes(); audioRefreshUI();
  if (SND.musicOn) { unlockAudio(); if (typeof musicStart === 'function') musicStart(); }
  if (SND.sfxOn) { unlockAudio(); sfx('click'); }
  if (typeof G !== 'undefined' && G && !G.over && typeof toast === 'function') toast(SND.musicOn ? '背景音乐：开' : '背景音乐：关');
}
function toggleSfx() {
  SND.sfxOn = !SND.sfxOn;
  audioSavePrefs(); audioApplyVolumes(); audioRefreshUI();
  if (SND.sfxOn) { unlockAudio(); sfx('ack'); }
  if (typeof G !== 'undefined' && G && !G.over && typeof toast === 'function') toast(SND.sfxOn ? '音效：开' : '音效：关');
}

/* ---------- 每帧调度：按当前画面 / 游戏内时间与战斗状态切歌、调环境音 ---------- */
let audioAmbT = 0;
function audioFrameUpdate(dt) {
  if (!SND.ctx || !SND.unlocked) return;
  if (typeof curScreen === 'undefined') return;
  if (curScreen === 'game' && typeof G !== 'undefined' && G && !G.over) {
    const p = G.player, hour = hourOf(G);
    const fighting = !!(p.strike) || !!(G.beastFx && G.beastFx.t > 0);
    const mode = fighting ? 'combat' : ((hour >= 19.5 || hour < 5.5) ? 'night' : 'day');
    if (typeof musicSet === 'function') musicSet(mode);
    if (audioAmbT > 0) { audioAmbT -= dt; return; }
    audioAmbT = 0.3;
    const wx = (G.weather && G.weather.type) || 'clear';
    const nearFire = nearLitFire(p.x, p.y, 4.2) ? 0.9 : 0;
    audioSetAmbience({
      waves: wx === 'storm' ? 0.95 : wx === 'rain' ? 0.6 : 0.5,
      rain: wx === 'storm' ? 0.75 : wx === 'rain' ? 0.55 : 0,
      wind: Math.min(0.75, (G.wind || 0) * 0.22 + (wx === 'storm' ? 0.25 : 0)),
      fire: nearFire,
    });
  } else if (audioAmbT <= 0) {
    audioAmbT = 0.4;
    if (curScreen === 'cg') {
      if (typeof musicSet === 'function') musicSet('cg');
      audioSetAmbience({ waves: 1.0, rain: 0.6, wind: 0.55, fire: 0 });
    } else if (curScreen === 'end') {
      if (typeof musicSet === 'function') musicSet('end');
      audioSetAmbience({ waves: 0.55, rain: 0, wind: 0, fire: 0 });
    } else {
      if (typeof musicSet === 'function') musicSet('menu');
      audioSetAmbience({ waves: 0.55, rain: 0, wind: 0.06, fire: 0 });
    }
  }
}