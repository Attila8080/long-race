// Composes Hide Till Dawn's three tunes from nothing but arithmetic, so there is no outside music to credit. The instruments are Window Shoppers'.
//   node src/dawn/compose.mjs     writes audio/D1_dawn_theme.m4a, D2_dawn_town.m4a and D3_dawn_hunt.m4a (needs ffmpeg)
import { Tune, line, midi } from '../shoppers/compose.mjs';
const SMALL = ['72k', 32000], MIN = [0, 3, 7], MAJ = [0, 4, 7], DIM = [0, 3, 6];

// ---------- D1: the start screen and the morning. Somebody tiptoeing home through the snow, in E minor: bass and bells first, then strings ----------
function theme() {
  const t = new Tune(112, 128, 0.18), E = midi('E2'), bars = [[0, MIN], [0, MIN], [8, MAJ], [7, MAJ], [0, MIN], [5, MIN], [6, DIM], [7, MAJ], [0, MIN], [3, MAJ], [8, MAJ], [5, MIN], [0, MIN], [6, DIM], [7, MAJ], [0, MIN]];
  for (let i = 0; i < 32; i++) {
    const b = i * 4, [n, ch] = bars[i % 16], r = E + (n > 7 ? n - 12 : n), late = i >= 16; [[0, 0], [1, 7], [2, 12], [3, 7]].forEach(([k, m], j) => t.pluck(b + k, r + m, 0.7, j ? 0.5 : 0.8, -0.2, 0.35)); [1.5, 3.5].forEach((k, j) => ch.forEach((c, z) => t.pluck(b + k, r + 24 + c, 0.25, 0.26, 0.1 + z * 0.25, 0.6)));
    for (let k = 0; k < 4; k++) t.tick(b + k + 0.5, k % 2 ? 0.45 : 0.25, 2600); if (i >= 8) { t.kick(b, 0.4); t.snap(b + 2, 0.22); t.brush(b + 1, 0.6); t.brush(b + 3, 0.6); } if (late) ch.forEach((c, j) => t.strings(b, r + 24 + c, 3.8, 0.55, -0.5 + j * 0.5)); if (i % 8 === 7) [0, 3, 7, 12].forEach((c, j) => t.bell(b + 2 + j * 0.5, E + 48 + c, 0.35));
  }
  const A = '0:E5:0.5 0.5:G5:0.5 1:B5:1.5 3:A#5:0.5 3.5:B5:0.5 4:E5:1.5 6:F#5:1 8:C5:0.5 8.5:E5:0.5 9:G5:1.5 11:F#5:1 12:D#5:1 13:B4:2 16:E5:0.5 16.5:G5:0.5 17:B5:1.5 19:C6:0.5 19.5:B5:0.5 20:A5:1.5 22:E5:1 24:A#4:0.5 24.5:C#5:0.5 25:E5:1 26:G5:1 27:E5:1 28:D#5:1 29:F#5:1 30:B5:1.5';
  const B = '0:G5:1 1:F#5:0.5 1.5:E5:0.5 2:B4:2 4:G5:1 5:B5:0.5 5.5:A5:0.5 6:G5:2 8:E5:1 9:G5:1 10:C6:1.5 12:C6:0.5 12.5:B5:0.5 13:A5:1 14:E5:2 16:B5:1 17:G5:0.5 17.5:E5:0.5 18:B5:1.5 20:E5:1 21:C#5:0.5 21.5:A#4:0.5 22:G5:1.5 24:F#5:1 25:D#5:1 26:B4:1 27:D#5:1 28:E5:3';
  line(0, A, (b, m) => t.bell(b, m, 0.75)); line(32, B, (b, m, l) => { t.vibes(b, m, l, 0.8); }); line(64, A, (b, m, l) => { t.vibes(b, m, l, 0.75); t.bell(b, m + 12, 0.35); }); line(96, B, (b, m, l) => { t.strings(b, m, l, 1.5, 0.15); t.bell(b, m + 12, 0.45, -0.3); }); t.save('D1_dawn_theme', ...SMALL);
}
// ---------- D2: choosing. A clock, a low pulse and a few cold notes, quiet enough to whisper over ----------
function town() {
  const t = new Tune(80, 80), D = midi('D2'), low = [0, 0, -2, -2, 1, 1, 0, 0, 3, 3, 1, 1, -2, -2, -1, -1, 0, 0, 0, 0];
  for (let i = 0; i < 20; i++) { const b = i * 4, r = D + low[i]; t.bass(b, r, 1.4, 0.7); t.bass(b + 1.5, r, 0.4, 0.4); t.bass(b + 2.5, r + (i % 2 ? 7 : 12), 0.8, 0.45); for (let k = 0; k < 4; k++) t.tick(b + k, k % 2 ? 0.35 : 0.6, k % 2 ? 1700 : 2100); if (i % 2 === 0) (i % 4 ? DIM : MIN).forEach((c, j) => t.strings(b, r + 24 + c, 7.4, 0.5, -0.5 + j * 0.5)); }
  [[2, 36], [2.5, 39], [7.5, 38], [13, 43], [14, 37], [21, 36], [21.5, 42], [27, 41], [34, 39], [34.5, 43], [35, 46], [42, 38], [47.5, 37], [54, 36], [54.5, 33], [61, 35], [67, 36], [67.5, 39], [68, 43], [75, 42], [76, 38]].forEach(([b, n], i) => (i % 3 ? t.bell(b, D + n, 0.4, i % 2 ? 0.7 : -0.7) : t.keys(b, D + n - 12, 1.2, 0.5, 0.4))); t.save('D2_dawn_town', ...SMALL);
}
// ---------- D3: the last hours. Running: a bass that never stops, and strings a step higher each time round ----------
function hunt() {
  const t = new Tune(138, 128), E = midi('E2'), up = [0, 0, 1, 1, 0, 0, 3, 3, 5, 5, 6, 6, 7, 7, 8, 8];
  for (let i = 0; i < 32; i++) { const b = i * 4, r = E + up[i >> 1], big = i >= 16; [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5].forEach((k, j) => t.bass(b + k, r + [0, 0, 12, 0, 3, 0, 6, 1][j], 0.32, j % 2 ? 0.5 : 0.85)); t.kick(b, 0.6); t.kick(b + 2, 0.55); t.kick(b + 2.5, 0.35); t.snap(b + 1, 0.35); t.snap(b + 3, 0.4); for (let k = 0; k < 8; k++) t.brush(b + k * 0.5, k % 2 ? 0.8 : 0.5, 0.05); (i % 2 ? DIM : MIN).forEach((c, j) => [0, 1.5, 3].forEach(k => t.strings(b + k, r + 24 + c, 0.7, big ? 0.85 : 0.55, -0.5 + j * 0.5))); if (i % 4 === 3) [0, 1, 3, 6, 7].forEach((c, j) => t.pluck(b + 1.5 + j * 0.5, r + 36 + c, 0.5, 0.5, 0.4)); if (big && i % 2) t.bell(b + 3.5, r + 43, 0.35); }
  t.save('D3_dawn_hunt', ...SMALL);
}
theme(); town(); hunt();
