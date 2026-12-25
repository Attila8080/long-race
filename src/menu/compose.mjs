// Composes the tune behind the TV's games menu, from nothing but arithmetic, so there is no outside music to credit.
//   node src/menu/compose.mjs            writes audio/G1_menu.m4a (needs ffmpeg)
// A warm welcome in D: A A' B A' and then eight quiet bars before it comes round again. The instruments, and the trick that hides the join, are Window Shoppers'.
import { Tune, line, midi } from '../shoppers/compose.mjs';

const t = new Tune(112, 160, 0.2);
const D = ['D2', 'F#3 A3 C#4 E4'], Bm = ['B1', 'F#3 A3 B3 D4'], Em = ['E2', 'G3 B3 D4 F#4'], A7 = ['A1', 'G3 B3 C#4 E4'], G = ['G2', 'G3 B3 D4 F#4'], Gm = ['G2', 'G3 Bb3 D4 E4'], F7 = ['F#2', 'F#3 A#3 C#4 E4'], Fm = ['F#2', 'F#3 A3 C#4 E4'], D7 = ['D2', 'F#3 A3 C4 E4'], E7 = ['E2', 'G#3 B3 D4 E4'];
const A = [D, Bm, Em, A7, D, Bm, G, A7], A2 = [D, F7, Bm, D7, G, Gm, A7, D], B = [G, A7, Fm, Bm, G, E7, A7, A7], bars = [...A, ...A2, ...B, ...A2, ...A];
bars.forEach(([root, ch], i) => {
  const b = i * 4, r = midi(root), c = ch.split(' ').map(midi), part = Math.floor(i / 8), quiet = part === 4;
  t.bass(b, r, 1.4, 0.9); if (!quiet) { t.bass(b + 1.5, r + 12, 0.35, 0.45); t.bass(b + 2, r + 7, 1.3, 0.75); t.bass(b + 3.5, r + 12, 0.35, 0.45); }
  [0, 1, 2, 3, 2, 1, 2, 3].forEach((k, j) => t.pluck(b + j * 0.5, c[k] + 12, 0.9, j % 4 ? 0.32 : 0.46, j % 2 ? 0.45 : -0.45, 0.45, 0.35));
  c.forEach((m, k) => t.keys(b + (i % 2 ? 0 : 0.5), m, 1.4, 0.34, -0.2 + k * 0.13));
  if (part) c.slice(0, 3).forEach((m, k) => t.strings(b, m + (part === 2 ? 12 : 0), 3.9, part === 3 ? 0.6 : 0.42, -0.5 + k * 0.5));
  if (!quiet) { t.kick(b, 0.45); t.kick(b + 2.5, 0.3); t.snap(b + 1, 0.22); t.snap(b + 3, 0.26); for (let k = 0; k < 8; k++) t.brush(b + k * 0.5, k % 2 ? 0.7 : 0.45, 0.06); }
  if (part === 1 || part === 3) for (let k = 0; k < 4; k++) t.sleigh(b + k, k % 2 ? 1 : 0.6); else if (quiet) t.sleigh(b, 0.6);
});
const first = '0:F#5:1 1:A5:1 2:D6:1.5 3.5:C#6:0.5 4:B5:1 5:A5:0.5 5.5:F#5:0.5 6:D5:2 8:E5:1 9:G5:1 10:B5:1.5 11.5:A5:0.5 12:G5:1 13:E5:1 14:C#5:2 16:D5:1 17:F#5:1 18:A5:1.5 19.5:B5:0.5 20:D6:1 21:B5:0.5 21.5:A5:0.5 22:F#5:2 24:G5:1 25:A5:0.5 25.5:B5:0.5 26:D6:1 27:B5:1 28:A5:3';
const second = '0:F#5:1 1:A5:1 2:D6:1.5 3.5:C#6:0.5 4:A#5:1 5:C#6:1 6:F#5:2 8:B5:1 9:D6:1 10:F#6:1.5 11.5:E6:0.5 12:D6:1 13:C6:1 14:A5:2 16:B5:1.5 17.5:A5:0.5 18:G5:1 19:B5:1 20:Bb5:1.5 21.5:A5:0.5 22:G5:2 24:E5:1 25:G5:1 26:B5:1 27:C#6:1 28:D6:3';
const middle = '0:D5:0.5 0.5:G5:0.5 1:B5:2 3:A5:1 4:G5:0.5 4.5:E5:0.5 5:C#5:2.5 8:C#5:0.5 8.5:F#5:0.5 9:A5:2 11:G5:1 12:F#5:0.5 12.5:D5:0.5 13:B4:2.5 16:B4:0.5 16.5:D5:0.5 17:G5:1.5 18.5:F#5:0.5 19:G5:1 20:G#5:1 21:B5:1 22:D6:2 24:C#6:1.5 25.5:B5:0.5 26:A5:2';
const vib = v => (b, m, l) => t.vibes(b, m - 12, l, v), ring = v => (b, m) => t.bell(b, m, v);
line(0, first, vib(0.95)); line(32, second, vib(0.95)); line(32, second, ring(0.42)); line(64, middle, vib(0.9)); line(96, second, vib(0.95)); line(96, second, ring(0.55)); line(96, second, (b, m, l) => t.strings(b, m - 12, l * 0.95, 0.75, 0.15)); line(128, first, ring(0.6));
line(92, '0:A5 0.5:B5 1:C#6 1.5:E6 2:G6 2.5:A6 3:C#7', ring(0.4)); t.save('G1_menu');
