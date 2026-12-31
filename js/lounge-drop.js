/* (2026-12-28, his pick: "build-up, then big drop") What the big button on the decks sounds like. While it is held the song thins out, a riser climbs in the song's own key and a roll speeds up in time with it;
   let go: everything stops for a moment, then the song comes back exactly on its beat with a deep hit under it. All of it is made here, nothing is downloaded. */
import { DEVICE } from './device.js';
import { MORE } from './lounge-more.js';

/* the note each song rests on (tools/lounge/keys.py), as a number of half steps above C, and what its roll is played on, and how loud the recording is beside the others */
const KEY = { video: [4, 'rap', 1], meghalaya: [3, 'rap', 1], cbsc: [3, 'rap', .95], bout: [4, 'rap', .82], rec_01: [11, 'rock', .58], rec_03: [4, 'soft', .9], rec_04: [3, 'club', 1], rec_05: [8, 'raga', .20] };
const hz = n => 440 * Math.pow(2, (n - 69) / 12), cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
let NOISE = null; const noise = ctx => { if (NOISE?.sampleRate === ctx.sampleRate) return NOISE; const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = b.getChannelData(0); let s = 1; for (let i = 0; i < d.length; i++) { s = (s * 48271) % 2147483647; d[i] = s / 1073741823.5 - 1; } return NOISE = b; };

export class Drop {
  constructor(ctx) {
    this.ctx = ctx; const c = this.lim = ctx.createDynamicsCompressor(); c.threshold.value = -9; c.ratio.value = 12; c.knee.value = 4; c.attack.value = .002; c.release.value = .16; { const k = ctx.createWaveShaper(), t = new Float32Array(513); for (let i = 0; i < 513; i++) t[i] = .52 * Math.tanh((i / 256 - 1) * 1.7); k.curve = t; c.connect(k); k.connect(ctx.destination); }      // (a ceiling: with the song on top nothing ever crackles)
    this.out = this.g(0, c); this.room = null; if (!DEVICE.mobile) { const n = ctx.sampleRate * 1.5 | 0, b = ctx.createBuffer(2, n, ctx.sampleRate); for (const k of [0, 1]) { const d = b.getChannelData(k); let s = 7 + k * 91, y = 0; for (let i = 0; i < n; i++) { s = (s * 48271) % 2147483647; const w = s / 1073741823.5 - 1; y += (w - y) * (.55 - .35 * i / n); d[i] = y * Math.pow(1 - i / n, 3.2); } } const v = this.room = ctx.createConvolver(); v.buffer = b; v.connect(this.g(.5, this.out)); }      // (a room round the sounds, so they sit in this one)
  }
  g(v, to) { const g = this.ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }
  f(type, freq, q, to) { const f = this.ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; f.connect(to); return f; }
  osc(type, freq, to, t0, t1, det = 0) { const o = this.ctx.createOscillator(); o.type = type; o.frequency.value = freq; o.detune.value = det; o.connect(to); o.start(t0); if (t1) o.stop(t1); return o; }
  hiss(to, t0, t1, rate = 1) { const s = this.ctx.createBufferSource(); s.buffer = noise(this.ctx); s.loop = true; s.playbackRate.value = rate; s.connect(to); s.start(t0, (t0 * 7.3) % 1.7); if (t1) s.stop(t1); return s; }
  env(t, a, peak, d) { const g = this.g(0, this.out); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); if (this.room) g.connect(this.room); return g; }

  /* the button goes down. key: which song */
  start(key) {
    this.stop(.05); const t = this.ctx.currentTime, [n, kind, lv] = KEY[key] || MORE.find(s => s.key === key)?.drop || [4, 'rap', .8]; this.lv = lv; this.n = n; this.kind = kind; this.next = null; this.hits = 0; const raga = kind === 'raga', soft = kind === 'soft' || raga, R = this.r = { g: this.g(.0001, this.out), all: [] }; if (this.room) R.g.connect(this.room);
    R.lp = this.f('lowpass', 300, soft ? .7 : 2.2, R.g); const base = hz(48 + n); for (const [k, v] of [[1, .30], [1.5, .16], [2, .14]]) { const g = this.g(v, R.lp); for (const d of [-9, 8]) R.all.push([this.osc(raga ? 'triangle' : 'sawtooth', base * k, g, t, 0, d), base * k]); }      // the note, its fifth and its octave: right in major and in minor
    R.bp = this.f('bandpass', 400, 1.1, R.ng = this.g(.0001, R.g)); R.all.push([this.hiss(R.bp, t), 0]);
  }
  /* every frame while it is held. q: 0..1 how far the build is; beat, bps: where the song is; vol: how loud the room is where you stand */
  hold(q, beat, bps, vol) {
    const R = this.r; if (!R) return; vol *= this.lv; const t = this.ctx.currentTime, s = (p, v, k = .06) => p.setTargetAtTime(v, t, k), raga = this.kind === 'raga', soft = raga || this.kind === 'soft'; s(this.out.gain, vol, .05);
    s(R.g.gain, (soft ? .10 : .12) + .20 * q * q); s(R.lp.frequency, 260 + (soft ? 1500 : 4200) * q * q); s(R.bp.frequency, 500 + 6500 * Math.pow(q, 1.6)); s(R.ng.gain, (soft ? .25 : .75) * q * q); for (const [o, f] of R.all) if (f) s(o.frequency, f * (raga ? 1 : Math.pow(2, q)), .05);      // (it arrives at the same note, one octave up)
    if (raga || !(bps > .2)) return;
    const step = q < .28 ? 1 : q < .62 ? .5 : q < .9 ? .25 : .125; if (this.next === null) this.next = Math.ceil(beat + .02); this.next = Math.min(this.next, Math.ceil((beat + .12 * bps + .001) / step) * step + step);
    while (this.next < beat + .12 * bps) { if (this.next > beat - .02) this.tap(t + Math.max(0, (this.next - beat) / bps), q, this.next % 1 === 0); this.next = Math.round((this.next + step) / step) * step; }
  }
  tap(t, q, strong) {      // one stroke of the roll
    const v = (.16 + .30 * q) * (strong ? 1 : .72), k = this.kind; this.hits++;
    if (k === 'rock') { const e = this.env(t, .002, v * 1.1, .16), o = this.osc('sine', 150 + 90 * q, e, t, t + .25); o.frequency.exponentialRampToValueAtTime(85 + 60 * q, t + .14); this.hiss(this.f('bandpass', 1700, .7, this.env(t, .001, v * .55, .09)), t, t + .15); }
    else if (k === 'soft') { for (const d of [0, .011, .021]) this.hiss(this.f('bandpass', 1350 + 300 * q, 1.4, this.env(t + d, .001, v * .75, .07)), t + d, t + d + .12); }      // hands
    else { const e = this.env(t, .001, v * .55, .07), o = this.osc('triangle', 205 + 120 * q, e, t, t + .12); o.frequency.exponentialRampToValueAtTime(150 + 100 * q, t + .06); this.hiss(this.f('highpass', 1300 + 900 * q, .7, this.env(t, .001, v * .8, .10)), t, t + .16); }
  }
  /* let go: the riser is cut, a breath in, and at time `at` the hit */
  land(at, q, spb, vol) {
    vol *= this.lv; const t = this.ctx.currentTime, R = this.r, raga = this.kind === 'raga', soft = this.kind === 'soft', p = (.55 + .45 * q) * .66; this.out.gain.setTargetAtTime(vol, t, .02); this.stop(.025); at = Math.max(at, t + .02); const root = hz(24 + this.n + (this.n < 8 ? 12 : 0));      // between 62 and 98 Hz: a laptop can still say it
    { const g = this.g(0, this.out), gap = at - t; if (gap > .12 && !raga) { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.16 * p, at - .035); g.gain.linearRampToValueAtTime(0, at - .02); const f = this.f('bandpass', 900, .8, g); f.frequency.setValueAtTime(700, t); f.frequency.exponentialRampToValueAtTime(5200, at - .03); this.hiss(f, t, at); } }      // the breath
    if (raga) { for (const [k, v, d] of [[1, .55, 3.2], [2, .16, 2.6], [3, .10, 2.2], [4.02, .05, 1.8]]) this.osc('sine', root * k, this.env(at, .03, v * p, d), at, at + d + .1); return; }      // a raga: one deep string, let ring
    const sh = this.ctx.createWaveShaper(), c = new Float32Array(257); for (let i = 0; i < 257; i++) c[i] = Math.tanh((i / 128 - 1) * 2.2); sh.curve = c; sh.connect(this.lowOut ||= this.g(1, this.out));
    const e = this.g(0, sh), d = soft ? .9 : 1.7; e.gain.setValueAtTime(.0001, at); e.gain.exponentialRampToValueAtTime(.95 * p, at + .006); e.gain.exponentialRampToValueAtTime(.42 * p, at + .22); e.gain.exponentialRampToValueAtTime(.0001, at + d); const o = this.osc('sine', root * 4, e, at, at + d + .05); o.frequency.setValueAtTime(root * 4, at); o.frequency.exponentialRampToValueAtTime(root, at + .075);      // the deep one
    this.hiss(this.f('lowpass', 420, .5, this.env(at, .002, .55 * p, .16)), at, at + .3); this.hiss(this.f('bandpass', 1900, .8, this.env(at, .001, (soft ? .22 : .34) * p, .15)), at, at + .3);
    { const g = this.env(at, .003, (soft ? .10 : .17) * p, soft ? 1.4 : 2.4); this.hiss(this.f('highpass', 5200, .5, g), at, at + 2.7); }      // the air above it
    { const g = this.env(at, .004, (soft ? .10 : .15) * p, spb * 3), f = this.f('lowpass', 3800, 1.2, g); f.frequency.setValueAtTime(4200, at); f.frequency.exponentialRampToValueAtTime(260, at + spb * 2.6); for (const k of [2, 3, 4]) for (const x of [-7, 7]) this.osc('sawtooth', root * k, f, at, at + spb * 3 + .1, x); }      // the note itself, opening the song again
    if (!soft && q > .5) for (const b of [8, 16]) { const w = at + b * spb, g = this.env(w, .004, .10 * p, 1.6); this.hiss(this.f('highpass', 5600, .5, g), w, w + 1.8); const z = this.osc('sine', root * 2, this.env(w, .005, .30 * p, .55), w, w + .7); z.frequency.exponentialRampToValueAtTime(root, w + .06); }      // and it is remembered twice, eight beats apart
  }
  stop(k = .06) { const R = this.r; if (!R) return; this.r = null; const t = this.ctx.currentTime; R.g.gain.cancelScheduledValues(t); R.g.gain.setTargetAtTime(0, t, k / 3); for (const [o] of R.all) o.stop(t + k * 2 + .05); setTimeout(() => { R.g.disconnect(); }, 2500); }
}
