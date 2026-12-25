// Composes Buzz the Table's music and the hum of its drones from nothing but arithmetic, so there is no outside sound to credit. Quick and light, like
// something small in a hurry: plucked strings and bells over a busy bass. The instruments are Window Shoppers'.
//   node src/buzz/compose.mjs            writes audio/O1_buzz_theme.m4a, O2_buzz_race.m4a and O3_buzz_drones.m4a (needs ffmpeg)
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';
import { Tune, line, midi } from '../shoppers/compose.mjs';

const chord = { Dm: ['D2', 'F4 A4 D5'], Gm: ['G2', 'G4 Bb4 D5'], A: ['A2', 'E4 A4 C#5'], Bb: ['Bb2', 'F4 Bb4 D5'], C: ['C3', 'G4 C5 E5'], F: ['F2', 'F4 A4 C5'], G: ['G2', 'G4 B4 D5'], D: ['D2', 'F#4 A4 D5'], Em: ['E2', 'G4 B4 E5'] };
function band(t, bars, drive) {
  bars.forEach((c, i) => {
    const b = i * 4, [root, ch] = chord[c], r = midi(root), up = ch.split(' ').map(midi);
    for (let k = 0; k < 8; k++) t.bass(b + k * 0.5, r + [0, 12, 0, 7, 0, 12, 7, 12][k], 0.32, k % 2 ? 0.5 : 0.85);
    for (let k = 0; k < (drive ? 16 : 8); k++) t.pluck(b + k * (drive ? 0.25 : 0.5), up[[0, 1, 2, 1, 0, 2, 1, 2][k % 8]] + (k % 8 === 6 ? 12 : 0), 0.3, drive ? 0.26 : 0.34, k % 2 ? 0.4 : -0.4, 0.85, 0.2);
    for (let k = 0; k < 4; k++) { t.kick(b + k, drive ? 0.75 : k % 2 ? 0 : 0.55); t.brush(b + k + 0.5, 1.1, 0.06); if (k % 2) { t.snap(b + k, drive ? 0.6 : 0.35); t.sleigh(b + k, 1.1); } if (drive) t.tick(b + k + 0.75, 0.6); } if (i % 8 === 7) for (let k = 0; k < 4; k++) t.snap(b + 3 + k * 0.25, 0.2 + k * 0.12);
  });
}
function theme() {
  const t = new Tune(138, 128), A = ['D', 'D', 'G', 'D', 'Em', 'A', 'D', 'A'], B = ['G', 'G', 'D', 'D', 'Em', 'Em', 'A', 'A'], bars = [...A, ...A, ...B, ...A]; band(t, bars, false);
  const lead = (b, m, l) => { t.vibes(b, m, l, 0.95); t.pluck(b, m, l + 0.2, 0.5, 0.2, 0.7); }, a = '0:D5:0.5 0.5:F#5:0.5 1:A5:0.5 1.5:B5:0.5 2:A5:1 3:F#5:1 4:D5:0.5 4.5:E5:0.5 5:F#5:0.5 5.5:D5:0.5 6:A4:2 8:B4:0.5 8.5:D5:0.5 9:G5:1 10:F#5:0.5 10.5:E5:0.5 11:D5:1 12:F#5:1.5 13.5:E5:0.5 14:D5:2 16:E5:0.5 16.5:G5:0.5 17:B5:1 18:A5:0.5 18.5:G5:0.5 19:E5:1 20:C#5:0.5 20.5:E5:0.5 21:A5:1 22:G5:0.5 22.5:E5:0.5 23:C#5:1 24:D5:1 25:F#5:0.5 25.5:A5:0.5 26:D6:2 28:A5:0.5 28.5:G5:0.5 29:E5:1 30:C#5:1';
  const m = '0:B5:1.5 1.5:A5:0.5 2:G5:1 3:D5:1 4:E5:0.5 4.5:G5:0.5 5:B5:1 6:D6:2 8:A5:1.5 9.5:F#5:0.5 10:D5:1 11:F#5:1 12:A5:3 16:G5:1 17:B5:1 18:E6:1.5 19.5:D6:0.5 20:B5:1 21:G5:1 22:E5:2 24:C#6:1 25:A5:1 26:E5:1 27:A5:1 28:G5:0.5 28.5:F#5:0.5 29:E5:0.5 29.5:C#5:0.5 30:A4:1';
  line(0, a, lead); line(32, a, lead); line(64, m, lead); line(96, a, lead); line(32, a, (b, n) => t.bell(b, n + 12, 0.35)); line(96, a, (b, n) => t.bell(b, n + 12, 0.45)); t.save('O1_buzz_theme');
}
function race() {
  const t = new Tune(164, 160), A = ['Dm', 'Dm', 'Bb', 'C', 'Dm', 'Dm', 'Bb', 'A'], B = ['F', 'C', 'Gm', 'Dm', 'Bb', 'F', 'Gm', 'A']; band(t, [...A, ...A, ...B, ...A, ...B], true);
  const lead = v => (b, m, l) => { t.pluck(b, m, l + 0.15, 0.8 * v, 0.1, 0.9, 0.3); t.keys(b, m, l, 0.8 * v, -0.15); }, a = '0:D5:0.5 0.75:D5:0.25 1:F5:0.5 1.5:E5:0.5 2:D5:0.5 2.5:A4:0.5 3:C5:0.5 3.5:D5:0.5 4:F5:0.5 4.75:F5:0.25 5:A5:0.5 5.5:G5:0.5 6:F5:0.5 6.5:E5:0.5 7:D5:1 8:Bb4:0.5 8.75:Bb4:0.25 9:D5:0.5 9.5:F5:0.5 10:Bb5:1 11:A5:0.5 11.5:F5:0.5 12:G5:0.5 12.75:G5:0.25 13:E5:0.5 13.5:C5:0.5 14:E5:0.5 14.5:G5:0.5 15:C6:1';
  const z = '16:D6:0.5 16.75:D6:0.25 17:A5:0.5 17.5:F5:0.5 18:D5:0.5 18.5:F5:0.5 19:A5:0.5 19.5:D6:0.5 20:C6:0.5 20.5:A5:0.5 21:F5:1 22:A5:0.5 22.5:G5:0.5 23:F5:1 24:Bb5:0.5 24.5:A5:0.5 25:F5:0.5 25.5:D5:0.5 26:Bb4:1 27:D5:0.5 27.5:F5:0.5 28:E5:0.5 28.5:F5:0.5 29:G5:0.5 29.5:A5:0.5 30:C#6:1.5', hi = '0:A5:1.5 1.5:C6:0.5 2:F6:2 4:E6:1 5:C6:1 6:G5:2 8:Bb5:1.5 9.5:D6:0.5 10:G6:2 12:F6:1 13:E6:1 14:D6:2 16:D6:1 17:Bb5:1 18:F5:1 19:Bb5:1 20:C6:1.5 21.5:A5:0.5 22:F5:2 24:G5:1 25:Bb5:1 26:D6:1 27:Bb5:1 28:A5:1 29:C#6:1 30:E6:1.5';
  for (const p of [0, 32, 96]) { line(p, a + ' ' + z, lead(p === 96 ? 1 : 0.9)); if (p) line(p, a, (b, n) => t.bell(b, n + 12, 0.3)); } for (const p of [64, 128]) { line(p, hi, (b, m, l) => { t.strings(b, m, l, 1.5, 0.2); t.vibes(b, m, l, 0.7); }); line(p, hi, (b, m) => t.bell(b, m, 0.35)); } t.save('O2_buzz_race');
}
/** eight little motors, each on a note of its own that wanders; every wave fits the loop exactly, so there is no join */
function drones() {
  const SR = 32000, L = 12, n = SR * L, o = [new Float32Array(n), new Float32Array(n)], fit = f => Math.round(f * L) / L;
  for (let d = 0; d < 7; d++) { const f = fit(178 + d * 23.7), w = 1 + (d % 4), a = 1.5 + d * 0.5, ph = d * 1.3, pan = d / 6; for (let i = 0; i < n; i++) { const t = i / SR, p = 2 * Math.PI * f * t + (a * 6) * Math.sin((2 * Math.PI * w * t) / L + ph), s = Math.sin(p) + 0.5 * Math.sin(2 * p + 1) + 0.33 * Math.sin(3 * p) + 0.18 * Math.sin(5 * p), v = 0.05 * (0.55 + 0.45 * Math.sin((2 * Math.PI * (1 + (d * 2) % 3) * t) / L + d * 2)) * (0.85 + 0.15 * Math.sin(2 * Math.PI * fit(27 + d) * t)); o[0][i] += s * v * Math.cos(pan * 1.57); o[1][i] += s * v * Math.sin(pan * 1.57); } }
  const pcm = Buffer.alloc(n * 4); for (let i = 0; i < n; i++) for (let c = 0; c < 2; c++) pcm.writeInt16LE(Math.round(Math.tanh(o[c][i]) * 32000), i * 4 + c * 2); spawnSync('ffmpeg', ['-y', '-v', 'error', '-f', 's16le', '-ar', String(SR), '-ac', '2', '-i', '-', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', join(dirname(fileURLToPath(import.meta.url)), '../../audio/O3_buzz_drones.m4a')], { input: pcm });
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { theme(); race(); drones(); }
