// Composes the three tunes of 1000 to 1's theatre, from nothing but arithmetic, so there is no outside music to credit.
//   node src/thousand/compose.mjs            writes audio/T6_house, T7_think and T8_final (.m4a, needs ffmpeg)
// The instruments, and the trick that hides the join when a tune loops, are Window Shoppers'; the clarinet, the kettle drums and the shivering strings are here.
import { Tune, line, midi } from '../shoppers/compose.mjs';

const TAU = Math.PI * 2, hz = m => 440 * 2 ** ((m - 69) / 12);
const clarinet = (t, b, m, len, v, pan = -0.25) => { const f = hz(m), hold = len * t.spb * 0.95; t.put(b, hold + 0.15, 0.1 * v, pan, 0.45, s => { const w = TAU * f * s + 0.05 * Math.sin(TAU * 5 * s) * Math.min(1, s * 2) * 3; return (Math.sin(w) + 0.32 * Math.sin(3 * w) + 0.12 * Math.sin(5 * w) + 0.05 * Math.sin(2 * w)) * Math.min(1, s * 22) * (s > hold ? Math.exp(-(s - hold) * 30) : 1); }); };
const drum = (t, b, m, v) => { const f = hz(m); let p = 0; t.put(b, 1.1, 0.34 * v, 0.1, 0.35, s => { p += (f * (1 + 0.25 * Math.exp(-s * 40))) / 44100; return (Math.sin(TAU * p) + 0.35 * Math.sin(TAU * p * 1.5) * Math.exp(-s * 6)) * Math.exp(-s * 4.2) * Math.min(1, s * 500); }); };
/** strings bowed very fast and very softly */
const shiver = (t, b, m, len, v, pan) => { const f = hz(m), hold = len * t.spb; let p = 0.2, q = 0.6, lp = 0; t.put(b, hold + 0.3, 0.055 * v, pan, 0.5, s => { p = (p + f / 44100) % 1; q = (q + (f * 1.004) / 44100) % 1; lp += (p * 2 - 1 + (q * 2 - 1) - lp) * 0.16; return lp * (0.55 + 0.45 * Math.sin(TAU * 11 * s)) * Math.min(1, s * 4) * (s > hold ? Math.exp(-(s - hold) * 12) : 1); }); };

// ---------- T6: the theatre filling up. A waltz in F for a small pit orchestra, A A' B A' ----------
function house() {
  const t = new Tune(158, 192), F = ['F2', 'A3 C4 F4'], Gm = ['G2', 'Bb3 D4 G4'], C7 = ['C2', 'Bb3 C4 E4'], A7 = ['A1', 'G3 C#4 E4'], Dm = ['D2', 'A3 D4 F4'], G7 = ['G2', 'B3 D4 F4'], Bb = ['Bb1', 'Bb3 D4 F4'], Bbm = ['Bb1', 'Bb3 Db4 F4'], D7 = ['D2', 'A3 C4 F#4'];
  const A = [F, F, Gm, C7, Gm, C7, F, F, F, A7, Dm, Dm, G7, G7, C7, C7], A2 = [F, F, Gm, C7, Gm, C7, A7, Dm, Bb, Bbm, F, D7, Gm, C7, F, F], B = [Bb, Bb, F, F, Gm, A7, Dm, Dm, Bb, Bb, F, D7, G7, G7, C7, C7];
  [...A, ...A2, ...B, ...A2].forEach(([root, ch], i) => {
    const b = i * 3, r = midi(root), c = ch.split(' ').map(midi), part = Math.floor(i / 16), big = part === 3; t.bass(b, r, 1.6, 0.95);
    [1, 2].forEach(d => c.forEach((m, k) => { t.pluck(b + d, m, 0.5, 0.4, -0.4 + k * 0.4, 0.5, 0.35); t.keys(b + d, m, 0.35, 0.38, 0.3 - k * 0.2); })); if (part) t.strings(b, c[0], 2.9, 0.4, -0.5), t.strings(b, c[1], 2.9, 0.4, 0.5);
    t.kick(b, big ? 0.45 : 0.25); t.brush(b + 1, 0.8, 0.07); t.brush(b + 2, 1, 0.07); if (big) t.sleigh(b, 0.7); if (i % 16 === 15) for (let k = 0; k < 6; k++) drum(t, b + k * 0.5, midi('C2'), 0.12 + k * 0.06);
  });
  const a = '0:A4:2 2:C5:1 3:F5:3 6:G5:2 8:F5:1 9:E5:3 12:D5:2 14:E5:1 15:G5:2 17:E5:1 18:F5:2 20:C5:1 21:A4:3 24:A4:2 26:C5:1 27:E5:2 29:C#5:1 30:F5:3 33:A5:2 35:G5:1 36:F5:2 38:D5:1 39:B4:3 42:C5:1 43:D5:1 44:E5:1 45:G5:2 47:Bb4:1';
  const a2 = '0:A4:2 2:C5:1 3:F5:3 6:Bb5:2 8:A5:1 9:G5:3 12:G5:2 14:F5:1 15:E5:2 17:G5:1 18:A5:2 20:E5:1 21:F5:3 24:D5:2 26:F5:1 27:Db5:2 29:F5:1 30:C5:2 32:A4:1 33:F#5:2 35:A5:1 36:Bb5:2 38:G5:1 39:E5:1 40:D5:1 41:E5:1 42:F5:5';
  const b = '0:D5:1.5 1.5:F5:0.5 2:Bb5:1 3:A5:2 5:G5:1 6:A5:3 9:C5:3 12:Bb4:1.5 13.5:D5:0.5 14:G5:1 15:G5:2 17:C#5:1 18:F5:3 21:D5:3 24:D5:1.5 25.5:F5:0.5 26:Bb5:1 27:D6:2 29:Bb5:1 30:A5:3 33:F#5:2 35:A5:1 36:G5:2 38:F5:1 39:D5:2 41:B4:1 42:E5:1 43:G5:1 44:Bb5:1 45:G5:2 47:E5:1';
  const reed = v => (x, m, l) => clarinet(t, x, m, l, v), bow = v => (x, m, l) => t.strings(x, m, l * 0.96, v, 0.15), ring = v => (x, m) => t.bell(x, m + 12, v);
  line(0, a, reed(0.8)); line(48, a2, bow(1.5)); line(48, a2, reed(0.45)); line(96, b, reed(0.75)); line(96, b, ring(0.3)); line(144, a2, bow(1.7)); line(144, a2, ring(0.42)); line(144, a2, reed(0.5)); t.save('T6_house');
}
// ---------- T7: under the questions. Tiptoeing in C minor, with room to think ----------
function think() {
  const t = new Tune(98, 128, 0.12), Cm = ['C2', 'G3 C4 Eb4'], Ab = ['Ab1', 'Ab3 C4 Eb4'], Fm = ['F2', 'Ab3 C4 F4'], G7 = ['G1', 'G3 B3 F4'], Do = ['D2', 'Ab3 C4 F4'], Eb = ['Eb2', 'G3 Bb3 Eb4'], Bb = ['Bb1', 'F3 Bb3 D4'], A = [Cm, Ab, Fm, G7, Cm, Ab, Do, G7], B = [Eb, Bb, Cm, Ab, Fm, Cm, G7, G7];
  [...A, ...A, ...B, ...A].forEach(([root, ch], i) => {
    const b = i * 4, r = midi(root), c = ch.split(' ').map(midi), part = Math.floor(i / 8); t.bass(b, r, 0.7, 0.85); t.bass(b + 2.5, r + (r < 34 ? 12 : 7), 0.5, 0.6);
    [[0.5, 1], [1, 2], [1.5, 0], [2.5, 2], [3, 1], [3.5, 0]].forEach(([d, k], j) => t.pluck(b + d, c[k] + (j % 3 === 1 ? 12 : 0), 0.55, 0.5, j % 2 ? 0.4 : -0.4, 0.45, 0.4)); if (part) c.forEach((m, k) => t.strings(b, m, 3.8, 0.3, -0.5 + k * 0.5));
    for (let k = 0; k < 4; k++) t.tick(b + k, k % 2 ? 0.45 : 0.7, k % 2 ? 1500 : 1900); t.brush(b + 1, 0.6, 0.06); t.brush(b + 3, 0.75, 0.06); t.kick(b, 0.3); if (part === 2) t.snap(b + 3, 0.2);
  });
  const a = '0:G4:0.5 0.5:C5:0.5 1:Eb5:1.5 3:D5:1 4:C5:2 8:Ab4:0.5 8.5:C5:0.5 9:F5:1.5 11:Eb5:1 12:D5:2.5 16:G4:0.5 16.5:C5:0.5 17:G5:1.5 19:F5:1 20:Eb5:2 24:D5:0.5 24.5:F5:0.5 25:Ab5:1.5 27:F5:1 28:D5:1 29:B4:2';
  const b = '0:Bb4:1 1:Eb5:1 2:G5:1.5 4:F5:1 5:D5:2 8:Eb5:1 9:G5:1 10:C6:1.5 12:Bb5:1 13:Ab5:2 16:Ab5:1 17:F5:1 18:C5:1.5 20:G5:1 21:Eb5:2 24:F5:1 25:D5:1 26:B4:1 28:G4:3';
  line(0, a, (x, m, l) => t.vibes(x, m, l, 0.55)); line(64, b, (x, m, l) => clarinet(t, x, m - 12, l, 0.55)); line(64, b, (x, m) => t.bell(x, m, 0.2)); line(96, a, (x, m, l) => t.vibes(x, m, l, 0.5)); line(96, a, (x, m) => t.bell(x, m + 12, 0.2)); t.save('T7_think');
}
// ---------- T8: the last ten. A heartbeat, a clock, and a bass that keeps going down ----------
function final() {
  const t = new Tune(104, 128), bars = [['C2', 'Eb4 G4 C5'], ['B1', 'D4 G4 B4'], ['Bb1', 'Eb4 G4 C5'], ['A1', 'Eb4 G4 C5'], ['Ab1', 'Eb4 Ab4 C5'], ['F1', 'F4 Ab4 C5'], ['G1', 'D4 G4 C5'], ['G1', 'D4 F4 B4']];
  [...bars, ...bars, ...bars, ...bars].forEach(([root, ch], i) => {
    const b = i * 4, r = midi(root), c = ch.split(' ').map(midi), part = Math.floor(i / 8), bare = part === 3; drum(t, b, r + 12, 0.75); drum(t, b + 0.5, r + 12, 0.42); if (!bare) { drum(t, b + 2, r + 12, 0.55); drum(t, b + 2.5, r + 12, 0.32); }
    t.bass(b, r, 3.6, 0.7); t.bass(b, r + 12, 3.6, 0.4); c.forEach((m, k) => shiver(t, b, m - (part === 0 ? 12 : 0), 3.9, part === 2 ? 0.95 : 0.75, -0.6 + k * 0.6)); for (let k = 0; k < 8; k++) t.tick(b + k * 0.5, k % 2 ? 0.5 : 0.95, k % 2 ? 1700 : 2200);
    if (part === 1 || part === 2) [0, 1, 2, 1, 0, 1, 2, 1].forEach((k, j) => t.pluck(b + j * 0.5, c[k] - 12, 0.4, j % 4 ? 0.4 : 0.55, -0.3, 0.6, 0.3)); if (part === 2) { t.kick(b, 0.5); t.kick(b + 2, 0.45); t.snap(b + 3, 0.22); }
    if (i % 8 === 7) for (let k = 0; k < 8; k++) drum(t, b + 2 + k * 0.25, midi('G2'), 0.12 + k * 0.05);
  });
  const m = '0:C5:3 3:D5:1 4:D5:2 6:B4:2 8:Eb5:3 11:D5:1 12:C5:4 16:C5:2 18:Eb5:2 20:F5:4 24:G5:3 27:F5:1 28:D5:2 30:B4:2';
  line(32, m, (x, n, l) => t.strings(x, n - 12, l * 0.97, 1.5, 0.1)); line(64, m, (x, n, l) => t.strings(x, n, l * 0.97, 1.35, 0.1)); line(64, m, (x, n) => t.bell(x, n + 12, 0.32)); line(96, '0:G5 4:G5 8:Eb5 12:Eb5 16:Eb5 20:C5 24:D5 28:B4', (x, n) => t.bell(x, n + 12, 0.36)); t.save('T8_final');
}
house(); think(); final();
