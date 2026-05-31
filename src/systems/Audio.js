import { bus } from '../core/Events.js';

/**
 * AudioEngine — fully synthesized via WebAudio (no asset files, works offline).
 * A low drone + slow bell sets the melancholic temple mood; combat SFX are
 * procedurally generated. The design doc specifies tabla / sarangi / veena for a
 * full production score; here we evoke that palette with filtered synthesis.
 */
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this._droneNodes = [];
    bus.on('sfx', (e) => this.sfx(e.type));
    bus.on('shrineRest', () => this.bell());
  }

  /** Must be called from a user gesture (the Awaken button). */
  init() {
    if (this.ctx) { this.ctx.resume?.(); return; }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    this.ctx = new Ctx();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    this._startDrone();
  }

  setMuted(m) { this.muted = m; if (this.master) this.master.gain.value = m ? 0 : 0.5; }

  _now() { return this.ctx.currentTime; }

  _startDrone() {
    const c = this.ctx;
    // two detuned low oscillators + a slow filter sweep = temple "tanpura" drone
    const base = [55, 82.4]; // A1, E2 — a sparse fifth
    const filt = c.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 320;
    const g = c.createGain(); g.gain.value = 0.09;
    filt.connect(g); g.connect(this.master);
    for (const f of base) {
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f;
      const o2 = c.createOscillator(); o2.type = 'sine'; o2.frequency.value = f * 1.004;
      o.connect(filt); o2.connect(filt); o.start(); o2.start();
      this._droneNodes.push(o, o2);
    }
    // slow LFO on the filter for a breathing pad
    const lfo = c.createOscillator(); lfo.frequency.value = 0.07;
    const lfoGain = c.createGain(); lfoGain.gain.value = 120;
    lfo.connect(lfoGain); lfoGain.connect(filt.frequency); lfo.start();
  }

  _tone({ freq = 220, type = 'sine', dur = 0.2, gain = 0.3, attack = 0.005, decay, slideTo, filterFreq }) {
    if (!this.ctx || this.muted) return;
    const c = this.ctx, t = this._now();
    const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t + dur);
    let node = o;
    if (filterFreq) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filterFreq; o.connect(f); node = f; }
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (decay || dur));
    node.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + (decay || dur) + 0.05);
  }

  _noise({ dur = 0.15, gain = 0.3, type = 'bandpass', freq = 1200, q = 1 }) {
    if (!this.ctx || this.muted) return;
    const c = this.ctx, t = this._now();
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource(); src.buffer = buf;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain(); g.gain.value = gain;
    src.connect(f); f.connect(g); g.connect(this.master);
    src.start(t);
  }

  bell() {
    // temple bell: fundamental + inharmonic partials, long decay
    const partials = [1, 2.76, 5.4, 8.9];
    partials.forEach((p, i) => this._tone({
      freq: 196 * p, type: 'sine', dur: 3.2 / (i + 1), gain: 0.22 / (i + 1), decay: 3.2 / (i + 1),
    }));
  }

  sfx(type) {
    switch (type) {
      case 'light':      this._noise({ dur: 0.16, gain: 0.25, freq: 2400, q: 0.8 }); break;
      case 'heavy':      this._noise({ dur: 0.26, gain: 0.32, freq: 1400, q: 0.7 }); break;
      case 'dodge':      this._noise({ dur: 0.22, gain: 0.18, freq: 700, q: 1.2 }); break;
      case 'mantra':     this._tone({ freq: 160, type: 'sine', dur: 1.0, gain: 0.22, slideTo: 320, decay: 1.0 }); break;
      case 'playerHit':  this._tone({ freq: 180, type: 'square', dur: 0.18, gain: 0.3, slideTo: 70, filterFreq: 800 }); this._noise({ dur: 0.12, gain: 0.2, freq: 500 }); break;
      case 'enemyWindup':this._tone({ freq: 90, type: 'sawtooth', dur: 0.4, gain: 0.12, slideTo: 130, decay: 0.4 }); break;
      case 'enemySwing': this._noise({ dur: 0.2, gain: 0.22, freq: 900, q: 0.6 }); break;
      case 'hitSpark':
      case 'enemyHit':   this._noise({ dur: 0.1, gain: 0.18, freq: 3000, q: 1.5 }); break;
      case 'enemyDie':   this._tone({ freq: 220, type: 'triangle', dur: 0.5, gain: 0.2, slideTo: 60, decay: 0.5 }); break;
      case 'aggro':      this._tone({ freq: 130, type: 'sawtooth', dur: 0.3, gain: 0.12, slideTo: 180 }); break;
      case 'noStam':     this._tone({ freq: 110, type: 'sine', dur: 0.12, gain: 0.12 }); break;
      case 'bossRoar':   this._tone({ freq: 70, type: 'sawtooth', dur: 1.2, gain: 0.34, slideTo: 40, decay: 1.2, filterFreq: 600 });
                         this._noise({ dur: 1.0, gain: 0.18, freq: 300, q: 0.5 }); break;
      case 'bossDie':    this.bell(); this._tone({ freq: 90, type: 'sawtooth', dur: 1.6, gain: 0.3, slideTo: 35, decay: 1.6 }); break;
      case 'bell':       this.bell(); break;
    }
  }
}
