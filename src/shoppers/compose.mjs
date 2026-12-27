// Composes the three Window Shoppers tunes from nothing but arithmetic, so there is no outside music to credit.
//   node src/shoppers/compose.mjs            writes audio/W1_shop_theme.m4a, W2_shop_play.m4a and W3_shop_final.m4a (needs ffmpeg)
// Each tune is written onto a loop: a note that rings past the end carries on at the start, so the join can't be heard.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '../../audio'), SR = 44100, TAU = Math.PI * 2;
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), noise = () => rnd() * 2 - 1;
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
const NAMES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** 'F#4' to a midi number */
export const midi = s => { const m = /^([A-G])([#b]?)(\d)$/.exec(s); return NAMES[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (+m[3] + 1) * 12; };

export class Tune {
  constructor(bpm, beats, swing = 0) { this.spb = 60 / bpm; this.n = Math.round(beats * this.spb * SR); this.swing = swing; this.dry = [new Float32Array(this.n), new Float32Array(this.n)]; this.wet = [new Float32Array(this.n), new Float32Array(this.n)]; }
  /** swung quavers: the second half of each beat comes late */
  when(b) { const w = Math.floor(b), f = b - w; return (w + (f < 0.5 ? f * (1 + this.swing) : 0.5 * (1 + this.swing) + (f - 0.5) * (1 - this.swing))) * this.spb; }
  put(b, len, gain, pan, send, voice) {
    const at = Math.round((this.when(b) + rnd() * 0.006) * SR), n = Math.round(len * SR), l = Math.cos((pan + 1) * Math.PI / 4), r = Math.sin((pan + 1) * Math.PI / 4);
    for (let i = 0; i < n; i++) { const s = voice(i / SR, i) * gain * Math.min(1, (n - i) / 400), k = (at + i) % this.n; this.dry[0][k] += s * l; this.dry[1][k] += s * r; this.wet[0][k] += s * l * send; this.wet[1][k] += s * r * send; }
  }
  bell(b, m, v = 1, pan = 0.3) { const f = hz(m); this.put(b, 1.8, 0.1 * v, pan, 0.5, t => Math.min(1, t * 900) * (Math.sin(TAU * f * t) * Math.exp(-t * 3) + 0.4 * Math.sin(TAU * f * 2.756 * t) * Math.exp(-t * 7) + 0.16 * Math.sin(TAU * f * 5.4 * t) * Math.exp(-t * 14))); }
  vibes(b, m, len, v = 1, pan = -0.2) { const f = hz(m); this.put(b, len * this.spb + 0.9, 0.13 * v, pan, 0.35, t => Math.min(1, t * 400) * (1 + 0.22 * Math.sin(TAU * 5.2 * t)) * (Math.sin(TAU * f * t) + 0.22 * Math.sin(TAU * f * 4 * t) * Math.exp(-t * 6)) * Math.exp(-t * 1.7) * (t > len * this.spb ? Math.exp(-(t - len * this.spb) * 5) : 1)); }
  keys(b, m, len, v = 1, pan = 0) { const f = hz(m), hold = len * this.spb; this.put(b, hold + 0.35, 0.085 * v, pan, 0.25, t => Math.min(1, t * 300) * Math.sin(TAU * f * t + (1.1 * Math.exp(-t * 4) + 0.25) * Math.sin(TAU * f * t) + 0.35 * Math.exp(-t * 22) * Math.sin(TAU * f * 14 * t)) * Math.exp(-t * 1.3) * (t > hold ? Math.exp(-(t - hold) * 14) : 1)); }
  /** a plucked string */
  pluck(b, m, len, v = 1, pan = 0, damp = 0.5, send = 0.25) { const p = SR / hz(m), N = Math.floor(p), buf = new Float32Array(N); let q = 0; for (let i = 0; i < N; i++) { q += (noise() - q) * damp; buf[i] = q; } let j = 0, was = 0; const step = (N + 0.4) / p, hold = len * this.spb, keep = Math.exp(-3 / (hold * hz(m))); let pos = 0; // read at the exact pitch
    this.put(b, hold + 0.1, 0.42 * v, pan, send, () => { const i0 = Math.floor(pos) % N, fr = pos - Math.floor(pos), out = buf[i0] * (1 - fr) + buf[(i0 + 1) % N] * fr; pos += step; while (j < Math.floor(pos)) { const k = j % N, x = buf[k]; buf[k] = (x * 0.6 + was * 0.4) * keep; was = x; j++; } return out; }); }
  bass(b, m, len, v = 1) { const f = hz(m), hold = len * this.spb; this.put(b, hold + 0.08, 0.3 * v, 0, 0.04, t => Math.min(1, t * 200) * (Math.sin(TAU * f * t) + 0.42 * Math.exp(-t * 5) * Math.sin(TAU * 2 * f * t) + 0.2 * Math.exp(-t * 9) * Math.sin(TAU * 3 * f * t)) * Math.exp(-t * 1.9) * (t > hold ? Math.exp(-(t - hold) * 60) : 1)); }
  strings(b, m, len, v = 1, pan = 0) { const f = hz(m), hold = len * this.spb, ph = [0, 0.3, 0.7], de = [0.9965, 1, 1.0035]; let lp = 0; this.put(b, hold + 0.5, 0.05 * v, pan, 0.5, t => { let s = 0; for (let k = 0; k < 3; k++) { ph[k] = (ph[k] + (f * de[k]) / SR) % 1; s += ph[k] * 2 - 1; } lp += (s - lp) * 0.13; return lp * Math.min(1, t * 5) * (t > hold ? Math.exp(-(t - hold) * 9) : 1); }); }
  brush(b, v = 1, len = 0.09) { let h = 0; this.put(b, len + 0.05, 0.055 * v, 0.25, 0.12, t => { const x = noise(), y = x - h; h = x; return y * Math.min(1, t * 300) * Math.exp(-t / (len * 0.45)); }); }
  kick(b, v = 1) { let p = 0; this.put(b, 0.26, 0.4 * v, 0, 0.02, t => { p += (46 + 85 * Math.exp(-t * 34)) / SR; return Math.sin(TAU * p) * Math.exp(-t * 14); }); }
  snap(b, v = 1) { let l = 0, h = 0; this.put(b, 0.16, 0.34 * v, -0.15, 0.45, t => { l += (noise() - l) * 0.32; h += (l - h) * 0.09; return (l - h) * Math.exp(-t * 34); }); }
  tick(b, v = 1, f = 2100) { this.put(b, 0.05, 0.075 * v, 0.4, 0.2, t => Math.sin(TAU * f * t) * Math.exp(-t * 120)); }
  sleigh(b, v = 1) { const f = [3920, 4870, 5710, 6630]; this.put(b, 0.22, 0.014 * v, 0.5, 0.3, t => { let s = 0; for (const q of f) s += Math.sin(TAU * q * t); return s * Math.min(1, t * 200) * Math.exp(-t * 19); }); }
  /** a small room, run twice round the loop so that it is already ringing when the loop starts */
  room() { [[1557, 1617, 1491, 1422], [1580, 1640, 1514, 1445]].forEach((d, c) => { const w = this.wet[c], o = this.dry[c], comb = d.map(x => ({ b: new Float32Array(x), i: 0, l: 0 })), ap = [225, 556].map(x => ({ b: new Float32Array(x + c * 23), i: 0 })); for (let i = 0; i < this.n * 2; i++) { const x = w[i % this.n]; let s = 0; for (const q of comb) { const y = q.b[q.i]; q.l = y * 0.72 + q.l * 0.28; q.b[q.i] = x + q.l * 0.8; q.i = (q.i + 1) % q.b.length; s += y; } for (const q of ap) { const y = q.b[q.i], z = s + y * 0.5; q.b[q.i] = z; q.i = (q.i + 1) % q.b.length; s = y - z * 0.5; } if (i >= this.n) o[i - this.n] += s * 0.19; } }); }
  save(name, rate = '128k', hz = SR) {
    this.room(); let top = 0, sum = 0; for (const c of this.dry) for (const x of c) { top = Math.max(top, Math.abs(x)); sum += x * x; } const rms = Math.sqrt(sum / this.n / 2), g = Math.min(0.13 / rms, 1.5 / top), pcm = Buffer.alloc(this.n * 4);
    for (let i = 0; i < this.n; i++) for (let c = 0; c < 2; c++) pcm.writeInt16LE(Math.round(Math.tanh(this.dry[c][i] * g) * 32000), i * 4 + c * 2);
    const r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-f', 's16le', '-ar', String(SR), '-ac', '2', '-i', '-', '-ar', String(hz), '-c:a', 'aac', '-b:a', rate, '-movflags', '+faststart', join(OUT, name + '.m4a')], { input: pcm }); if (r.status) throw new Error(String(r.stderr)); console.log(name, (this.n / SR).toFixed(1) + 's');
  }
}
/** play a line written as 'beat:note:length' */
export const line = (at, text, f) => text.trim().split(/\s+/).forEach(x => { const [b, n, l] = x.split(':'); f(at + +b, midi(n), +(l || 1)); });

// ---------- W1: the shop theme. A swinging stroll in F, with bells in the window. 32 bars of A A B A ----------
function theme() {
  const t = new Tune(132, 128, 0.3);
  const F = ['F2', 'A3 C4 E4 G4'], D7 = ['D2', 'F#3 C4 E4 A4'], Gm = ['G2', 'Bb3 D4 F4 A4'], C7 = ['C2', 'Bb3 E4 G4 A4'], Bb = ['Bb1', 'A3 C4 D4 F4'], Bbm = ['Bb1', 'Ab3 Db4 F4 G4'], Am = ['A1', 'G3 C4 E4 G4'], G7 = ['G2', 'F3 B3 D4 E4'];
  const A1 = [F, D7, Gm, C7, F, D7, Gm, C7], A2 = [F, D7, Gm, C7, Bb, Bbm, F, F], B = [Bb, Bb, Am, D7, G7, G7, Gm, C7], bars = [...A1, ...A2, ...B, ...A2];
  bars.forEach(([root, ch], i) => {
    const b = i * 4, r = midi(root), next = midi(bars[(i + 1) % 32][0]), third = ch === Gm[1] || ch === Bbm[1] || ch === Am[1] ? 3 : 4; [r, r + third, r + 7, next + (i % 2 ? 1 : -1)].forEach((m, k) => t.bass(b + k, m, 0.86, k % 2 ? 0.85 : 1));
    for (const [at, v] of i % 2 ? [[0.5, 0.8], [2.5, 1]] : [[1, 0.8], [2.5, 0.9]]) ch.split(' ').forEach((n, k) => t.keys(b + at, midi(n), 0.4, 0.62 * v, -0.35 + k * 0.12));
    for (let k = 0; k < 4; k++) { t.brush(b + k, k % 2 ? 1.5 : 0.9, k % 2 ? 0.13 : 0.08); if (k % 2) { t.brush(b + k + 0.5, 0.8); t.snap(b + k, 0.32); t.sleigh(b + k); } } t.kick(b, 0.5); if (i % 4 === 3) t.kick(b + 2.5, 0.4);
  });
  const hookA = '0:C5:0.5 0.5:D5:0.5 1:F5:1 2.5:A5:0.5 3:G5:1 4:F#5:0.5 4.5:A5:0.5 5:D5:1.5 8:Bb4:0.5 8.5:D5:0.5 9:F5:1 10.5:A5:0.5 11:G5:1 12:E5:0.5 12.5:G5:0.5 13:C5:2';
  const endA = '16:A5:0.5 16.5:G5:0.5 17:F5:1 18:C5:1 19:A4:1 20:C5:0.5 20.5:D5:0.5 21:F#5:1 22.5:A5:1 24:Bb5:1 25:A5:0.5 25.5:G5:0.5 26:F5:1 27:D5:1 28:E5:1 29:G5:0.5 29.5:F5:0.5 30:E5:1 31:Bb4:1';
  const home = '16:D5:0.5 16.5:F5:0.5 17:A5:1 18.5:F5:0.5 19:D5:1 20:Db5:0.5 20.5:F5:0.5 21:Ab5:1 22.5:G5:0.5 23:F5:1 24:A5:1 25:G5:0.5 25.5:F5:0.5 26:C5:1 27:D5:0.5 27.5:E5:0.5 28:F5:2';
  const mid = '0:D5:1.5 1.5:F5:0.5 2:A5:2 4.5:A5:0.5 5:Bb5:0.5 5.5:A5:0.5 6:F5:1.5 8:C5:1.5 9.5:E5:0.5 10:G5:2 12:F#5:1 13:A5:1 14:C6:2 16:B5:1.5 17.5:A5:0.5 18:G5:1 19:F5:1 20:D5:1 21:E5:0.5 21.5:F5:0.5 22:G5:2 24:A5:1 25:F5:1 26:D5:1 27:Bb4:1 28:G5:1 29:E5:1 30:C5:2';
  const lead = (m0) => (b, m, l) => { t.vibes(b, m, l, 1); if (m0) t.bell(b, m + 12, 0.42); };
  line(0, hookA, lead(0)); line(0, endA, lead(0)); line(32, hookA, lead(1)); line(32, home, lead(1)); line(64, mid, lead(0)); line(96, hookA, lead(1)); line(96, home, lead(1));
  for (let i = 0; i < 8; i++) [0, 4, 7].forEach((k, j) => t.strings(64 + i * 4, midi(B[i][1].split(' ')[j]) , 3.8, 0.55, -0.5 + j * 0.5));
  [28, 60, 124].forEach(b => [0, 0.5, 1, 1.5, 2, 2.5].forEach((d, k) => t.bell(b + 1 + d, midi('C6') + [0, 2, 4, 7, 9, 12][k], 0.4, 0.6))); t.save('W1_shop_theme');
}
// ---------- W2: while people think. Light plucked strings and a soft beat, quiet enough to talk over ----------
function play() {
  const t = new Tune(104, 96, 0.12), chords = [['D2', 'F#3 A3 C#4 E4'], ['B1', 'F#3 A3 B3 D4'], ['G2', 'F#3 A3 B3 D4'], ['A1', 'E3 G3 B3 C#4']], alt = [['G2', 'F#3 A3 B3 D4'], ['F#2', 'E3 A3 C#4 E4'], ['E2', 'G3 B3 D4 F#4'], ['A1', 'G3 B3 C#4 E4']];
  const bars = [...chords, ...chords, ...chords, ...alt, ...chords, ...alt];
  bars.forEach(([root, ch], i) => {
    const b = i * 4, r = midi(root), c = ch.split(' ').map(midi); t.bass(b, r, 1.3, 0.9); t.bass(b + 1.5, r, 0.4, 0.6); t.bass(b + 2.5, r + 7, 1, 0.75);
    [0, 1, 2, 3, 1, 2, 3, 2].forEach((k, j) => t.pluck(b + j * 0.5, c[k] + 12, 0.8, j % 2 ? 0.3 : 0.42, j % 2 ? 0.45 : -0.45, 0.45)); c.forEach((m, k) => t.keys(b + (i % 2 ? 1.5 : 0), m, 1.6, 0.42, -0.2 + k * 0.13));
    t.kick(b, 0.55); t.kick(b + 2.5, 0.4); t.snap(b + 1, 0.4); t.snap(b + 3, 0.45); for (let k = 0; k < 8; k++) t.brush(b + k * 0.5, k % 2 ? 0.85 : 0.5, 0.05);
  });
  const a = '0:A4:0.5 0.5:B4:0.5 1:D5:1 2.5:F#5:1 4:E5:0.5 4.5:D5:0.5 5:B4:1.5 8:B4:0.5 8.5:D5:0.5 9:F#5:1 10.5:A5:1 12:G5:0.5 12.5:E5:0.5 13:C#5:2', b = '0:F#5:1.5 1.5:G5:0.5 2:A5:1.5 4:C#5:1.5 5.5:E5:0.5 6:A5:1.5 8:G5:1 9:F#5:1 10:D5:1.5 12:E5:1 13:C#5:0.5 13.5:B4:0.5 14:A4:1.5';
  const v = (b, m, l) => t.vibes(b, m, l, 0.62), g = (b, m) => t.bell(b, m + 12, 0.34); line(16, a, v); line(32, a, v); line(32, a, g); line(48, b, v); line(64, a, g); line(80, b, v); line(80, b, g); t.save('W2_shop_play');
}
// ---------- W3: the wheel and the grand windows. A clock ticking in D minor, with strings leaning in ----------
function final() {
  const t = new Tune(120, 128), ch = [['D2', 'D4 F4 A4'], ['D2', 'D4 F4 Bb4'], ['Bb1', 'D4 F4 Bb4'], ['A1', 'C#4 E4 A4'], ['D2', 'D4 F4 A4'], ['C2', 'E4 G4 C5'], ['Bb1', 'F4 Bb4 D5'], ['A1', 'E4 A4 C#5']], bars = [...ch, ...ch, ...ch, ...ch];
  bars.forEach(([root, c], i) => {
    const b = i * 4, r = midi(root), n = c.split(' ').map(midi), full = i >= 8, big = i >= 16 && i < 28; for (let k = 0; k < 8; k++) { t.bass(b + k * 0.5, r + (k === 3 || k === 6 ? 12 : 0), 0.36, k ? 0.62 : 0.95); t.tick(b + k * 0.5, k % 2 ? 0.55 : 1, k % 2 ? 1700 : 2200); }
    n.forEach((m, k) => t.strings(b, m, 3.9, full ? 0.85 : 0.6, -0.5 + k * 0.5)); [0, 1, 2, 1, 0, 1, 2, 1].forEach((k, j) => t.pluck(b + j * 0.5, n[k], 0.5, j % 4 ? 0.34 : 0.5, 0.35, 0.6));
    t.kick(b, 0.8); if (full) { t.kick(b + 2, 0.7); t.snap(b + 1, 0.5); t.snap(b + 3, 0.55); } if (big) { t.kick(b + 1.5, 0.5); t.kick(b + 3.5, 0.45); for (let k = 0; k < 8; k++) t.brush(b + k * 0.5, k % 2 ? 1 : 0.6, 0.05); t.sleigh(b + 1); t.sleigh(b + 3); }
    if (i % 8 === 7) for (let k = 0; k < 16; k++) t.snap(b + k * 0.25, 0.08 + k * 0.026);
  });
  const m = '0:D5:1.5 1.5:E5:0.5 2:F5:2 4:F5:1 5:E5:1 6:D5:2 8:D5:1.5 9.5:F5:0.5 10:Bb5:2 12:A5:1 13:G5:1 14:E5:2 16:F5:1.5 17.5:G5:0.5 18:A5:2 20:G5:1 21:E5:1 22:C5:2 24:D5:1 25:F5:1 26:Bb5:1 27:D6:1 28:C#6:3';
  line(32, m, (b, n, l) => t.vibes(b, n, l, 0.85)); line(64, m, (b, n, l) => { t.vibes(b, n, l, 0.8); t.bell(b, n + 12, 0.45); t.strings(b, n, l * 0.95, 0.8, 0.1); }); line(96, m, (b, n) => t.bell(b, n + 12, 0.55)); t.save('W3_shop_final');
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { theme(); play(); final(); } // other games' tunes borrow the instruments (src/champions/compose.mjs)
