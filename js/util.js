'use strict';
/* ---------- math & random ---------- */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a = 0, b = 1) => a + (b - a) * Math.random();
const randi = (a, b) => Math.floor(a + (b - a + 1) * Math.random());
const pick = a => a[Math.floor(Math.random() * a.length)];
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return c; }

/* ---------- colour ([r,g,b] arrays, 0-255) ---------- */
function rgb(c, a = 1) { return a >= 1 ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a < 0 ? 0 : a.toFixed(3)})`; }
function mixc(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
function shade(c, f) { return f <= 1 ? [c[0] * f, c[1] * f, c[2] * f] : mixc(c, [255, 255, 255], Math.min(1, f - 1)); }
function rgb2hsl(c) {
  const r = c[0] / 255, g = c[1] / 255, b = c[2] / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0; const l = (mx + mn) / 2;
  if (mx !== mn) {
    const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn);
    h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6;
  }
  return [h, s, l];
}
function hsl2rgb(h, s, l) {
  if (s === 0) return [l * 255, l * 255, l * 255];
  const q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = t => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < .5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255];
}
function hueRot(c, deg) { if (!deg) return c; const h = rgb2hsl(c); return hsl2rgb((h[0] + deg / 360 + 2) % 1, h[1], h[2]); }

/* ---------- tileable value noise (periodic in x) ---------- */
class Noise {
  constructor(seed) {
    const r = mulberry32(seed | 0); this.v = new Float32Array(65536);
    for (let i = 0; i < 65536; i++) this.v[i] = r();
  }
  n(x, y, px) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const x0 = ((xi % px) + px) % px, x1 = (x0 + 1) % px, y0 = (yi & 255) << 8, y1 = ((yi + 1) & 255) << 8;
    const v = this.v, a = v[x0 + y0], b = v[x1 + y0], c = v[x0 + y1], d = v[x1 + y1];
    const u = xf * xf * (3 - 2 * xf), w = yf * yf * (3 - 2 * yf);
    return a + (b - a) * u + (c - a + (a - b - c + d) * u) * w;
  }
  fbm(u, v, f, oct = 5, gain = .5) {
    let s = 0, amp = .5, tot = 0;
    for (let o = 0; o < oct; o++) { s += amp * this.n(u * f, v * f * .5 + o * 17.31, f); tot += amp; f *= 2; amp *= gain; }
    return s / tot;
  }
}

/* ---------- names ---------- */
const SYL1 = ['Ka', 'Ve', 'Zo', 'Lu', 'Ori', 'Tha', 'Pe', 'Xan', 'Qui', 'Sol', 'Ny', 'Ar', 'Kel', 'Mi', 'Dra', 'Cy', 'Ra', 'Mo', 'Bel', 'Ixi', 'Ul', 'Ae', 'Ze', 'Ta', 'Vor', 'Ely', 'Ost', 'Hy', 'Fen', 'Gal', 'Io', 'Sa', 'Pho', 'Ner', 'Ca'];
const SYL2 = ['ra', 'lon', 'mis', 'tar', 'vex', 'dor', 'nia', 'phe', 'rus', 'lia', 'tis', 'mon', 'kor', 'quen', 'dra', 'zar', 'los', 'mir', 'tha', 'vos', 'nel', 'sca', 'ron', 'bis', 'tal', 'ne', 'ria', 'lix'];
function genName(type) {
  const T = TYPES[type] || {};
  const base = () => pick(SYL1) + pick(SYL2) + (Math.random() < .25 ? pick(SYL2) : '');
  if (T.bh) return pick(['Abyss', 'Maw', 'Void', 'Umbra', 'Hollow', 'Gulf']) + ' ' + randi(1, 99);
  if (T.worm) return pick(['Gate', 'Rift', 'Tunnel', 'Fold']) + ' ' + pick(['A', 'B', 'C', 'D', 'E']) + randi(1, 9);
  if (T.ship) return pick(['Dumpling', 'Marshmallow', 'Gumdrop', 'Bubble', 'Muffin', 'Pip', 'Biscuit']) + ' ' + randi(1, 9);
  if (T.stellar) return Math.random() < .55 ? base() : pick(['HX', 'KOI', 'TYC', 'GJ', 'HD', 'LTT']) + ' ' + randi(100, 9999);
  if (type === 'asteroid' || type === 'comet' || type === 'mini') return base() + ' ' + randi(1, 999);
  if (type === 'moon') return base();
  return base() + (Math.random() < .4 ? ' ' + pick(['b', 'c', 'd', 'II', 'III', 'IV', 'Prime', 'Minor']) : '');
}

/* ---------- synthesized sound ---------- */
const Snd = {
  ctx: null, out: null, on: true, vol: .7, last: {}, thr: null, amb: null, music: false,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
    try {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      const x = this.ctx = new C();
      this.out = x.createGain(); this.out.gain.value = this.on ? this.vol : 0;
      const comp = x.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5;
      this.out.connect(comp); comp.connect(x.destination);
      const len = x.sampleRate * 2; this.nb = x.createBuffer(1, len, x.sampleRate);
      const d = this.nb.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      if (this.music) this.ambient(true);
    } catch (e) { this.ctx = null; }
  },
  setVol() { if (this.out) this.out.gain.setTargetAtTime(this.on ? this.vol : 0, this.ctx.currentTime, .05); },
  ok(k, gap) { if (!this.ctx || !this.on) return false; const t = performance.now(); if (this.last[k] && t - this.last[k] < gap) return false; this.last[k] = t; return true; },
  env(g, t, a, p, d) { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, p), t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); },
  tone(type, f0, f1, dur, vol, delay = 0) {
    const x = this.ctx, t = x.currentTime + delay, o = x.createOscillator(), g = x.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    this.env(g, t, .008, vol, dur); o.connect(g); g.connect(this.out); o.start(t); o.stop(t + dur + .05);
  },
  noise(dur, vol, ft, f0, f1, delay = 0, q = 1) {
    const x = this.ctx, t = x.currentTime + delay, s = x.createBufferSource(), f = x.createBiquadFilter(), g = x.createGain();
    s.buffer = this.nb; s.loop = true; f.type = ft; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    this.env(g, t, .01, vol, dur); s.connect(f); f.connect(g); g.connect(this.out); s.start(t, Math.random()); s.stop(t + dur + .05);
  },
  pop() { if (!this.ok('pop', 45)) return; this.tone('sine', 620, 190, .16, .22); this.tone('triangle', 1240, 400, .08, .05); },
  click() { if (!this.ok('click', 30)) return; this.tone('triangle', 900, 650, .05, .06); },
  thud(e) { if (!this.ok('thud', 70)) return; e = clamp(e, 0, 1); this.noise(.2 + e * .5, .08 + e * .4, 'lowpass', 700 + e * 1800, 70); this.tone('sine', 140, 38, .25 + e * .4, .08 + .3 * e); },
  boom(e) { if (!this.ok('boom', 120)) return; e = clamp(e, 0, 1); this.noise(.8 + e * 1.4, .25 + e * .45, 'lowpass', 1400 + e * 2000, 50); this.tone('sine', 90, 24, .9 + e, .35 + e * .25); },
  nova() { if (!this.ok('nova', 400)) return; this.noise(3.5, .7, 'lowpass', 4000, 40); this.tone('sine', 70, 18, 3, .55); this.noise(2.5, .12, 'bandpass', 6000, 1500, .1, 4); this.tone('sine', 880, 1320, 1.8, .05, .3); },
  zap() { if (!this.ok('zap', 60)) return; this.tone('square', 1100, 180, .11, .05); },
  whoosh() { if (!this.ok('whoosh', 150)) return; this.noise(.6, .2, 'bandpass', 300, 3000, 0, 3); this.tone('sine', 220, 660, .5, .08); },
  chime() { if (!this.ctx || !this.on) return; [784, 988, 1319].forEach((f, i) => this.tone('sine', f, f * 1.01, .5, .12, i * .09)); },
  wave() { if (!this.ok('wave', 400)) return; [55, 58, 62].forEach((f, i) => this.tone('sine', f, f * .5, 3, .18, i * .2)); },
  thrust(on) {
    if (!this.ctx) return;
    if (!this.thr) {
      const x = this.ctx, s = x.createBufferSource(), f = x.createBiquadFilter(), g = x.createGain();
      s.buffer = this.nb; s.loop = true; f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = 0;
      s.connect(f); f.connect(g); g.connect(this.out); s.start(); this.thr = g;
    }
    this.thr.gain.setTargetAtTime(on && this.on ? .16 : 0, this.ctx.currentTime, .05);
  },
  ambient(on) {
    this.music = on; if (!this.ctx) return;
    if (on && !this.amb) {
      const x = this.ctx, g = x.createGain(), f = x.createBiquadFilter(), lfo = x.createOscillator(), lg = x.createGain();
      f.type = 'lowpass'; f.frequency.value = 500; lfo.frequency.value = .05; lg.gain.value = 260; lfo.connect(lg); lg.connect(f.frequency); lfo.start();
      g.gain.value = 0; g.gain.setTargetAtTime(.06, x.currentTime, 2);
      const os = [55, 82.4, 110.3, 164.8].map((fr, i) => { const o = x.createOscillator(); o.type = i % 2 ? 'triangle' : 'sine'; o.frequency.value = fr; o.detune.value = rand(-8, 8); o.connect(f); o.start(); return o; });
      f.connect(g); g.connect(this.out); this.amb = { g, os, lfo };
    } else if (!on && this.amb) {
      const a = this.amb; a.g.gain.setTargetAtTime(0, this.ctx.currentTime, .6);
      setTimeout(() => { a.os.forEach(o => o.stop()); a.lfo.stop(); }, 3000); this.amb = null;
    }
  }
};

/* ---------- storage (may be unavailable) ---------- */
const store = {
  get(k, d) { try { const v = localStorage.getItem('orbitoy.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('orbitoy.' + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  del(k) { try { localStorage.removeItem('orbitoy.' + k); } catch (e) {} }
};
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
