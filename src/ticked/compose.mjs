// Composes Ticked Off!'s three tunes from nothing but arithmetic, so there is no outside music to credit. The instruments are Window Shoppers'.
//   node src/ticked/compose.mjs     writes audio/I6_ticked_theme.m4a, I7_ticked_play.m4a and I8_ticked_red.m4a (needs ffmpeg)
import { Tune, line, midi } from '../shoppers/compose.mjs';
const SMALL = ['72k', 32000], ms = l => l.split(' ').map(midi);
const beat = (t, b, v = 1) => { t.kick(b, 0.7 * v); t.kick(b + 2, 0.7 * v); t.kick(b + 2.5, 0.4 * v); t.snap(b + 1, 0.4 * v); t.snap(b + 3, 0.44 * v); };

// ---------- I6: the show. A big brassy strut in D minor that keeps winking into F, with a clock for a hi-hat ----------
function theme() {
  const Dm = ['D2', 'D4 F4 A4'], Gm = ['G1', 'D4 G4 Bb4'], A7 = ['A1', 'C#4 G4 A4'], Bb = ['Bb1', 'D4 F4 Bb4'], F = ['F2', 'C4 F4 A4'], C = ['C2', 'C4 E4 G4'];
  const a = [Dm, Dm, Gm, Dm, Bb, Gm, A7, A7], a2 = [Dm, Dm, Gm, Dm, Bb, A7, Dm, Dm], b = [F, C, Bb, F, Gm, Dm, Bb, A7], bars = [...a, ...a2, ...b, ...a2], t = new Tune(138, bars.length * 4);
  bars.forEach(([root, ch], i) => { const x = i * 4, r = midi(root), n = ms(ch); beat(t, x); [[0, 0], [0.5, 12], [1.5, 0], [2, 7], [3, 12], [3.5, 10]].forEach(([k, m], j) => t.bass(x + k, r + m + 12, 0.42, j % 2 ? 0.65 : 1)); [0.5, 1.5, 2.75].forEach((k, j) => n.forEach((m, z) => t.keys(x + k, m, j === 2 ? 0.9 : 0.25, 0.75, -0.4 + z * 0.3))); for (let k = 0; k < 8; k++) t.tick(x + k * 0.5, k % 2 ? 0.7 : 1.1, k % 2 ? 1500 : 2050); if (i >= 16) n.forEach((m, z) => t.strings(x, m, 3.8, 0.45, -0.4 + z * 0.4)); if (i % 8 === 7) [2, 2.5, 3, 3.25, 3.5, 3.75].forEach((d, k) => t.snap(x + d, 0.18 + k * 0.06)); });
  const A = '0:D5:0.5 0.5:F5:0.5 1:A5:1 2.5:A5:0.5 3:G#5:0.5 3.5:A5:0.5 4:F5:1 5:D5:1.5 8:Bb5:0.5 8.5:A5:0.5 9:G5:1 10.5:Bb5:0.5 11:A5:0.5 11.5:G5:0.5 12:F5:1 13:A5:1.5 16:F5:0.5 16.5:G5:0.5 17:F5:0.5 17.5:D5:1 19:F5:1 20:G5:0.5 20.5:F5:0.5 21:D5:1.5 24:C#5:0.5 24.5:E5:0.5 25:G5:1 26:A5:1 27:Bb5:1 28:A5:3';
  const A2 = '0:D5:0.5 0.5:F5:0.5 1:A5:1 2.5:A5:0.5 3:G#5:0.5 3.5:A5:0.5 4:F5:1 5:D5:1.5 8:Bb5:0.5 8.5:A5:0.5 9:G5:1 10.5:Bb5:0.5 11:A5:0.5 11.5:G5:0.5 12:F5:1 13:A5:1.5 16:F5:0.5 16.5:G5:0.5 17:F5:0.5 17.5:D5:1 19:F5:1 20:E5:0.5 20.5:G5:0.5 21:A5:0.5 21.5:C#5:1 24:D5:1 25:A5:0.5 25.5:A5:0.5 26:D6:2';
  const B = '0:C6:1.5 1.5:A5:0.5 2:F5:1 3:A5:1 4:G5:1.5 5.5:E5:0.5 6:C5:2 8:D5:0.5 8.5:F5:0.5 9:Bb5:1.5 10.5:A5:0.5 11:G5:1 12:A5:3 16:Bb5:1 17:A5:0.5 17.5:G5:1 19:D5:1 20:F5:1 21:E5:0.5 21.5:D5:1 23:A5:1 24:G5:1 25:F5:1 26:D5:1 27:F5:1 28:E5:1 29:G5:1 30:A5:1.5';
  const lead = v => (b0, m, l) => { t.vibes(b0, m, l, 0.8 * v); t.keys(b0, m, l * 0.8, 0.9 * v, 0.15); }, hi = (b0, m) => t.bell(b0, m + 12, 0.24, -0.3); line(0, A, lead(1)); line(32, A2, lead(1)); line(32, A2, hi); line(64, B, lead(0.9)); line(64, B, (b0, m, l) => t.strings(b0, m, l, 0.9, 0.2)); line(96, A2, lead(1)); line(96, A2, hi); t.save('I6_ticked_theme', ...SMALL);
}
// ---------- I7: the questions. The same clock, low plucks and a riff that never quite settles: quick, and out of the way ----------
function play() {
  const t = new Tune(120, 128), roots = ['D2', 'D2', 'F2', 'G2', 'D2', 'D2', 'Bb1', 'A1'], tri = [[0, 3, 7], [0, 3, 7], [0, 4, 7], [0, 3, 7], [0, 3, 7], [0, 3, 7], [0, 4, 7], [0, 4, 10]];
  for (let i = 0; i < 32; i++) { const b = i * 4, r = midi(roots[i % 8]), c = tri[i % 8], part = Math.floor(i / 8); for (let k = 0; k < 8; k++) t.tick(b + k * 0.5, k % 2 ? 0.5 : 1, k % 2 ? 1500 : 2050); [0, 0.75, 1.5, 2.5, 3].forEach((k, j) => t.bass(b + k, r + 12 + [0, 0, c[2], 0, c[1]][j], 0.35, j ? 0.6 : 0.95)); if (part) { t.kick(b, 0.6); t.kick(b + 2, 0.55); t.brush(b + 1, 1); t.brush(b + 3, 1); } if (part > 1) { t.snap(b + 1, 0.22); t.snap(b + 3, 0.24); }
    [0, 1, 2, 1, 2, 1, 0, 2].forEach((k, j) => { if (part % 2 || j % 2 === 0) t.pluck(b + j * 0.5, r + 36 + c[k], 0.4, j % 2 ? 0.28 : 0.42, j % 2 ? 0.5 : -0.5, 0.6); }); if (part === 3 || part === 1) c.forEach((n, z) => t.keys(b + 1.5, r + 36 + n, 0.25, 0.4, -0.3 + z * 0.3)); if (i % 4 === 3) t.bell(b + 3, r + 60 + c[2], 0.3, 0.5); }
  t.save('I7_ticked_play', ...SMALL);
}
// ---------- I8: the red. Fast, with a heart under it, and strings that climb a step every bar ----------
function red() {
  const t = new Tune(168, 64); for (let i = 0; i < 16; i++) { const b = i * 4, up = i % 8, r = midi('D2') + [0, 1, 0, 1, 3, 4, 3, 4][up]; for (let k = 0; k < 4; k++) { t.kick(b + k, 0.85); t.tick(b + k, 1.3, 2050); t.tick(b + k + 0.5, 0.9, 1500); t.brush(b + k + 0.5, 1.1); } t.snap(b + 1, 0.4); t.snap(b + 3, 0.45); for (let k = 0; k < 8; k++) t.bass(b + k * 0.5, r + (k % 4 === 3 ? 24 : 12), 0.36, k % 2 ? 0.7 : 1); [0, 3, 6].forEach((n, z) => t.strings(b, r + 36 + n, 3.95, 0.62, -0.5 + z * 0.5)); [0, 3, 6, 9, 6, 3, 6, 9].forEach((n, k) => t.pluck(b + k * 0.5, r + 48 + n, 0.35, 0.45, k % 2 ? 0.5 : -0.5)); if (i % 2) t.bell(b + 2, r + 66, 0.4, 0.4); if (i % 8 === 7) [2, 2.25, 2.5, 2.75, 3, 3.25, 3.5, 3.75].forEach((d, k) => t.snap(b + d, 0.2 + k * 0.04)); }
  t.save('I8_ticked_red', ...SMALL);
}
theme(); play(); red();
