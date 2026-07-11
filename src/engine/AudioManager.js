// AudioManager.js — Howler.js wrapper with WebAudio-synthesized SFX.
// No external audio files shipped; all SFX are generated procedurally via
// an offline-rendered buffer pipeline so the game is fully self-contained.
import { Howler } from 'howler';

export class AudioManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.enabled = true;
    this._musicNodes = [];
    this._unlocked = false;
  }

  /** Must be called from a user gesture. */
  unlock() {
    if (this._unlocked) return;
    try {
      // Reuse Howler's context so both systems share output
      this.ctx = Howler.ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (this.ctx.state === 'suspended') this.ctx.resume();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.8;
      this.masterGain.connect(this.ctx.destination);
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.7;
      this.sfxGain.connect(this.masterGain);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.25;
      this.musicGain.connect(this.masterGain);
      this._unlocked = true;
    } catch (e) {
      console.warn('[Audio] init failed', e);
      this.enabled = false;
    }
  }

  _noiseBuffer(duration = 1) {
    const rate = this.ctx.sampleRate;
    const buf = this.ctx.createBuffer(1, rate * duration, rate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  /** Gunshot: noise burst + low thump. */
  gunshot(power = 1) {
    if (!this._unlocked || !this.enabled) return;
    const t = this.ctx.currentTime;
    // Noise crack
    const noise = this.ctx.createBufferSource();
    noise.buffer = this._noiseBuffer(0.3);
    const nf = this.ctx.createBiquadFilter();
    nf.type = 'lowpass';
    nf.frequency.setValueAtTime(4500 * power, t);
    nf.frequency.exponentialRampToValueAtTime(300, t + 0.18);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.55 * power, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    noise.connect(nf).connect(ng).connect(this.sfxGain);
    noise.start(t);
    noise.stop(t + 0.3);
    // Low thump
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.exponentialRampToValueAtTime(40, t + 0.12);
    const og = this.ctx.createGain();
    og.gain.setValueAtTime(0.5 * power, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    osc.connect(og).connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.2);
  }

  reload() {
    if (!this._unlocked || !this.enabled) return;
    const t = this.ctx.currentTime;
    [0, 0.15, 0.35].forEach((off, i) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.value = 900 + i * 300;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.08, t + off);
      g.gain.exponentialRampToValueAtTime(0.001, t + off + 0.06);
      osc.connect(g).connect(this.sfxGain);
      osc.start(t + off);
      osc.stop(t + off + 0.08);
    });
  }

  /** Zombie growl: detuned saw drone + LFO. */
  growl(pitch = 1) {
    if (!this._unlocked || !this.enabled) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(70 * pitch, t);
    osc.frequency.linearRampToValueAtTime(55 * pitch, t + 0.7);
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 11;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 22;
    lfo.connect(lfoGain).connect(osc.frequency);
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 500;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0, t);
    g.gain.linearRampToValueAtTime(0.16, t + 0.1);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
    osc.connect(f).connect(g).connect(this.sfxGain);
    osc.start(t); lfo.start(t);
    osc.stop(t + 1); lfo.stop(t + 1);
  }

  hurt() {
    if (!this._unlocked || !this.enabled) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(300, t);
    osc.frequency.exponentialRampToValueAtTime(90, t + 0.25);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.3, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    osc.connect(g).connect(this.sfxGain);
    osc.start(t); osc.stop(t + 0.35);
  }

  pickup() {
    if (!this._unlocked || !this.enabled) return;
    const t = this.ctx.currentTime;
    [523, 659, 784].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = f;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.12, t + i * 0.07);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.07 + 0.25);
      osc.connect(g).connect(this.sfxGain);
      osc.start(t + i * 0.07);
      osc.stop(t + i * 0.07 + 0.3);
    });
  }

  explosion() {
    if (!this._unlocked || !this.enabled) return;
    const t = this.ctx.currentTime;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this._noiseBuffer(1);
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(900, t);
    f.frequency.exponentialRampToValueAtTime(60, t + 0.8);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.7, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
    noise.connect(f).connect(g).connect(this.sfxGain);
    noise.start(t); noise.stop(t + 1);
  }

  bell() {
    if (!this._unlocked || !this.enabled) return;
    const t = this.ctx.currentTime;
    for (let s = 0; s < 4; s++) {
      const start = t + s * 1.4;
      [220, 277, 330, 440].forEach((f, i) => {
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = f * (1 + i * 0.002);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.12 / (i + 1), start);
        g.gain.exponentialRampToValueAtTime(0.001, start + 1.3);
        osc.connect(g).connect(this.sfxGain);
        osc.start(start); osc.stop(start + 1.35);
      });
    }
  }

  scream() {
    if (!this._unlocked || !this.enabled) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(700, t);
    osc.frequency.linearRampToValueAtTime(1300, t + 0.4);
    osc.frequency.linearRampToValueAtTime(500, t + 1.0);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.18, t + 0.15);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.1);
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 2;
    osc.connect(f).connect(g).connect(this.sfxGain);
    osc.start(t); osc.stop(t + 1.2);
  }

  /** Ambient drone loop per level (index 1 = coastal, 2 = greenhouse). */
  startMusic(levelIndex = 1) {
    if (!this._unlocked || !this.enabled) return;
    this.stopMusic();
    const t = this.ctx.currentTime;
    const chord = levelIndex === 1 ? [110, 164.8, 220, 329.6] : [98, 146.8, 196, 293.7];
    for (const freq of chord) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      osc.detune.value = (Math.random() - 0.5) * 8;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.05, t + 4);
      const lfo = this.ctx.createOscillator();
      lfo.frequency.value = 0.05 + Math.random() * 0.1;
      const lg = this.ctx.createGain();
      lg.gain.value = 0.02;
      lfo.connect(lg).connect(g.gain);
      osc.connect(g).connect(this.musicGain);
      osc.start(t); lfo.start(t);
      this._musicNodes.push(osc, lfo);
    }
  }

  stopMusic() {
    for (const n of this._musicNodes) {
      try { n.stop(); } catch (_) {}
    }
    this._musicNodes.length = 0;
  }
}
