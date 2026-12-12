// Procedural WebAudio: glass chimes, lantern thumps, tide ambience. No files.
'use strict';
const SoundSynth = {
  ctx: null, muted: false, ambienceStarted: false, unlocked: false,
  ensure() {
    if (!this.unlocked) return; // never create AudioContext before a user gesture
    if (this.ctx || typeof window === 'undefined' || !window.AudioContext) return;
    try { this.ctx = new window.AudioContext(); } catch (e) { this.ctx = null; }
    if (this.ctx && !this.ambienceStarted) { this.ambienceStarted = true; this.ambience(); }
  },
  tone(freq, dur, type, gain, slideTo) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator(), g = this.ctx.createGain();
    osc.type = type || 'sine'; osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain || 0.12, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  },
  noise(dur, gain, freq) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass'; filter.frequency.value = freq || 900;
    const g = this.ctx.createGain(); g.gain.value = gain || 0.1;
    src.connect(filter).connect(g).connect(this.ctx.destination);
    src.start(t);
  },
  ambience() {
    if (!this.ctx) return;
    const len = this.ctx.sampleRate * 3;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; data[i] = last * 3.2; }
    const src = this.ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 420;
    const g = this.ctx.createGain(); g.gain.value = this.muted ? 0 : 0.05;
    const lfo = this.ctx.createOscillator(), lfoG = this.ctx.createGain();
    lfo.frequency.value = 0.09; lfoG.gain.value = 0.025;
    lfo.connect(lfoG).connect(g.gain);
    src.connect(filter).connect(g).connect(this.ctx.destination);
    src.start(); lfo.start();
    this.ambienceGain = g;
  },
  toggleMute() {
    this.muted = !this.muted;
    if (this.ambienceGain) this.ambienceGain.gain.value = this.muted ? 0 : 0.05;
    return this.muted;
  },
  click() { this.ensure(); this.tone(880, 0.07, 'triangle', 0.06); },
  cardPlay(suit) {
    this.ensure();
    const base = { ember: 520, tide: 392, thorn: 440, star: 784 }[suit] || 520;
    this.tone(base, 0.16, 'triangle', 0.1, base * 1.5);
    this.noise(0.12, 0.05, 2400);
  },
  hit() { this.ensure(); this.noise(0.14, 0.14, 700); this.tone(140, 0.16, 'sine', 0.16, 70); },
  hurt() { this.ensure(); this.tone(220, 0.22, 'sawtooth', 0.07, 110); },
  guard() { this.ensure(); this.tone(1180, 0.2, 'sine', 0.08); this.tone(1560, 0.26, 'sine', 0.05); },
  banner() { this.ensure(); [523, 659, 784, 1046].forEach((f, i) =>
    setTimeout(() => this.tone(f, 0.4, 'triangle', 0.1), i * 85)); },
  tide() { this.ensure(); this.noise(0.9, 0.12, 480); this.tone(196, 0.8, 'sine', 0.08, 294); },
  gold() { this.ensure(); this.tone(1568, 0.12, 'sine', 0.07); this.tone(2093, 0.18, 'sine', 0.06); },
  victory() { this.ensure(); [392, 523, 659, 784, 1046].forEach((f, i) =>
    setTimeout(() => this.tone(f, 0.55, 'triangle', 0.11), i * 130)); },
};
