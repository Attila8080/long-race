// Composes the tune Champions plays under its rounds, from nothing but arithmetic, so there is no outside music to credit.
//   node src/champions/compose.mjs            writes audio/V9_champions_play.m4a (needs ffmpeg)
// A cheeky quiz-show strut in G with a Christmas bell on top: A A' B A'' break A', 48 bars, about 1 minute 45 before it comes round again.
// The instruments, and the trick that hides the join, are Window Shoppers'.
import { Tune, line, midi } from '../shoppers/compose.mjs';

const t = new Tune(110, 192, 0.16);
const G = ['G2', 'B3 D4 F#4 A4'], Em = ['E2', 'B3 D4 G4 A4'], C = ['C2', 'C4 E4 G4 B4'], D7 = ['D2', 'C4 E4 F#4 A4'], Am = ['A1', 'C4 E4 G4 B4'], B7 = ['B1', 'B3 D#4 F#4 A4'], Cm = ['C2', 'C4 Eb4 G4 A4'], A7 = ['A1', 'C#4 E4 G4 B4'];
const A = [G, Em, C, D7, G, Em, Am, D7], A2 = [G, Em, C, D7, G, B7, C, D7], B = [C, Cm, G, Em, A7, A7, Am, D7], BR = [Em, Em, C, C, Am, Am, D7, D7];
const bars = [...A, ...A2, ...B, ...A2, ...BR, ...A2];
bars.forEach(([root, ch], i) => {
  const b = i * 4, r = midi(root), c = ch.split(' ').map(midi), part = Math.floor(i / 8), thin = part === 4, next = midi(bars[(i + 1) % bars.length][0]);
  // the bass struts: down on one, a skip up the octave, and a step towards wherever it goes next
  const walk = [[0, 0, 0.6, 1], [0.75, 12, 0.2, 0.55], [1.5, 7, 0.4, 0.75], [2, 0, 0.5, 0.9], [2.75, 12, 0.2, 0.5], [3.25, 10, 0.3, 0.6]]; (thin ? walk.slice(0, 3) : walk).forEach(([d, up, l, v]) => t.bass(b + d, r + up, l, v)); t.bass(b + 3.5, next + (next > r ? -1 : 1), 0.4, 0.7);
  // off-beat chords, alternately short and held
  for (const [d, l, v] of i % 2 ? [[0.5, 0.25, 0.8], [1.5, 0.25, 0.9], [2.75, 0.9, 0.85]] : [[0.5, 0.25, 0.9], [2.5, 0.25, 0.75], [3.5, 0.25, 0.6]]) c.forEach((m, k) => t.keys(b + d, m, l, 0.55 * v, -0.4 + k * 0.12));
  if (thin) [0, 1, 2, 3, 2, 1, 2, 3].forEach((k, j) => t.pluck(b + j * 0.5, c[k] + 12, 0.7, j % 2 ? 0.3 : 0.44, j % 2 ? 0.45 : -0.4, 0.5));
  if (part === 2 || part === 5) [0, 1, 3].forEach((k, j) => t.strings(b, c[k], 3.8, 0.42, -0.5 + j * 0.5));
  // finger clicks on two and four, a soft kick, brushes, and sleigh bells once the tune is under way
  t.snap(b + 1, 0.42); t.snap(b + 3, 0.46); if (!thin) { t.kick(b, 0.6); t.kick(b + 1.75, 0.3); t.kick(b + 2.5, 0.45); } else t.kick(b, 0.45);
  for (let k = 0; k < 8; k++) { t.brush(b + k * 0.5, k % 2 ? 0.95 : 0.55, 0.05); if (part && k % 2 === 0) t.sleigh(b + k * 0.5, k % 4 ? 0.9 : 0.5); }
  if (i % 8 === 7) [2, 2.5, 3, 3.25, 3.5, 3.75].forEach((d, k) => t.snap(b + d, 0.16 + k * 0.05));
});
const hook = '0.5:D5:0.5 1:G5:0.5 1.5:A5:0.5 2:B5:1 3.5:A5:0.5 4:G5:0.5 4.5:E5:0.5 5:D5:1.5 8.5:E5:0.5 9:G5:0.5 9.5:A5:0.5 10:G5:0.5 10.5:E5:0.5 11:C5:1 12:D5:0.5 12.5:F#5:0.5 13:A5:1.5';
const answer = '16.5:D5:0.5 17:G5:0.5 17.5:A5:0.5 18:B5:1 19.5:D6:0.5 20:B5:0.5 20.5:G5:0.5 21:E5:1.5 24:C5:0.5 24.5:E5:0.5 25:G5:0.5 25.5:E5:0.5 26:A5:1 28:F#5:0.5 28.5:E5:0.5 29:D5:1.5';
const home = '16.5:D5:0.5 17:G5:0.5 17.5:A5:0.5 18:B5:1 19.5:D6:0.5 20:D#6:1 21:B5:0.5 21.5:A5:0.5 22:F#5:1 24:E5:0.5 24.5:G5:0.5 25:C6:1 26:B5:0.5 26.5:A5:0.5 27:G5:0.5 28:A5:0.5 28.5:F#5:0.5 29:D5:0.5 29.5:E5:0.5 30:F#5:1';
const mid = '0:G5:1.5 1.5:E5:0.5 2:C5:1 3:E5:1 4:G5:1.5 5.5:Eb5:0.5 6:C5:2 8:D5:0.5 8.5:G5:0.5 9:B5:1.5 10.5:A5:0.5 11:G5:1 12:B5:1 13:G5:1 14:E5:2 16:C#5:0.5 16.5:E5:0.5 17:G5:1 18:A5:1 19:G5:1 20:E5:1 21:C#5:1 22:A4:2 24:C5:0.5 24.5:E5:0.5 25:A5:1 26:G5:1 27:E5:1 28:F#5:1 29:A5:1 30:C6:1.5';
const vib = (v, up = 0) => (b, m, l) => t.vibes(b, m + up, l, v), ring = v => (b, m) => t.bell(b, m + 12, v);
line(0, hook, vib(0.75)); line(0, answer, vib(0.75));
line(32, hook, vib(0.8)); line(32, hook, ring(0.3)); line(32, home, vib(0.8)); line(32, home, ring(0.3));
line(64, mid, vib(0.72));
line(96, hook, vib(0.8)); line(96, home, vib(0.8)); line(96, home, ring(0.34));
// the break: only bells, a line of Jingle Bells hidden in E minor
line(128, '0:B4:0.5 0.5:B4:0.5 1:B4:1 4:B4:0.5 4.5:B4:0.5 5:B4:1 8:B4:0.5 8.5:D5:0.5 9:G4:0.75 9.75:A4:0.25 10:B4:2 16:C5:0.5 16.5:C5:0.5 17:C5:0.75 17.75:C5:0.25 18:C5:0.5 18.5:B4:0.5 19:B4:1 24:A4:0.5 24.5:A4:0.5 25:B4:0.5 25.5:A4:0.5 26:D5:2', ring(0.55));
line(160, hook, vib(0.8)); line(160, hook, ring(0.34)); line(160, home, vib(0.8)); line(160, home, ring(0.36));
t.save('V9_champions_play');
