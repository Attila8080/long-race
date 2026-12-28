// Composes the three Over the Moon tunes from nothing but arithmetic, so there is no outside music to credit. A Tyneside jig, all plucked strings and
// bells, with nothing scratchy in it. The instruments are Window Shoppers'.
//   node src/moon/compose.mjs            writes audio/M1_moon_theme.m4a, M2_moon_climb.m4a and M3_moon_last.m4a (needs ffmpeg)
import { Tune, line, midi } from '../shoppers/compose.mjs';
/** half the size of the other games' tunes: players unpack them at 32 kHz anyway */
const SMALL = ['72k', 32000];
/** a jig has three quavers to a beat; here a beat is one quaver and a bar is six */
const G = ['G2', 'B3 D4 G4'], C = ['C2', 'C4 E4 G4'], D = ['D2', 'A3 D4 F#4'], Em = ['E2', 'B3 E4 G4'], Am = ['A2', 'A3 C4 E4'];

// ---------- M1: the start screen, the lobby and the end. A jig in G: A A B B, twice, the second time with everybody in ----------
function theme() {
  const t = new Tune(330, 192), A = [G, C, G, D, G, C, D, G], B = [Em, C, G, D, Em, C, D, G], bars = [...A, ...A, ...B, ...B];
  bars.forEach(([root, ch], i) => {
    const b = i * 6, r = midi(root), n = ch.split(' ').map(midi), full = i >= 8, big = i >= 16; t.bass(b, r, 2.4, 1); t.bass(b + 3, r + 7, 2.2, 0.75); t.kick(b, 0.7); if (full) t.kick(b + 3, 0.45); if (big) { t.snap(b + 3, 0.34); t.sleigh(b + 3, 1.2); }
    [2, 5].forEach((q, k) => n.forEach((m, j) => t.keys(b + q, m, 0.8, 0.5 - k * 0.08, -0.35 + j * 0.2))); for (let q = 0; q < 6; q++) t.brush(b + q, q % 3 ? 0.4 : 0.85, 0.06); if (big) n.forEach((m, j) => t.strings(b, m, 5.6, 0.45, -0.4 + j * 0.4));
  });
  const a = '0:D5:1 1:G5:1 2:B5:1 3:B5:1 4:A5:1 5:G5:1 6:E5:1 7:G5:1 8:C6:1 9:B5:2 11:G5:1 12:D5:1 13:G5:1 14:B5:1 15:D6:1 16:B5:1 17:G5:1 18:A5:2 20:F#5:1 21:D5:3 24:D5:1 25:G5:1 26:B5:1 27:B5:1 28:A5:1 29:G5:1 30:E5:1 31:G5:1 32:C6:1 33:E6:2 35:C6:1 36:B5:1 37:A5:1 38:G5:1 39:A5:1 40:F#5:1 41:D5:1 42:G5:3 45:G5:2';
  const b = '0:E6:2 2:B5:1 3:G5:1 4:B5:1 5:E6:1 6:E6:1 7:D6:1 8:C6:1 9:G5:3 12:D6:2 14:B5:1 15:G5:1 16:B5:1 17:D6:1 18:D6:1 19:C6:1 20:A5:1 21:F#5:3 24:E6:2 26:B5:1 27:G5:1 28:B5:1 29:E6:1 30:C6:1 31:D6:1 32:E6:1 33:G6:2 35:E6:1 36:D6:1 37:C6:1 38:A5:1 39:F#5:1 40:A5:1 41:C6:1 42:B5:1 43:G5:1 44:G5:1 45:G5:2';
  const string = v => (x, m, l) => t.pluck(x, m, l + 0.8, 0.8 * v, -0.15, 0.6, 0.35), low = (x, m, l) => t.vibes(x, m - 12, l, 0.55), bell = (x, m) => t.bell(x, m, 0.42);
  line(0, a, string(1)); line(48, a, string(1)); line(48, a, low); line(96, b, string(1)); line(96, b, low); line(144, b, string(1.05)); line(144, b, bell); line(144, b, low); t.save('M1_moon_theme', ...SMALL);
}
// ---------- M2: while people think. A slow music box over soft strings, going up a step at a time and never arriving ----------
function climb() {
  const t = new Tune(88, 96), ch = [['G2', 'D4 G4 B4'], ['A2', 'E4 A4 C5'], ['B2', 'D4 G4 B4'], ['C3', 'E4 G4 C5'], ['D3', 'F#4 A4 C5'], ['C3', 'E4 G4 C5'], ['B2', 'D4 G4 B4'], ['D2', 'F#4 A4 D5']], bars = [...ch, ...ch, ...ch];
  bars.forEach(([root, c], i) => { const b = i * 4, r = midi(root), n = c.split(' ').map(midi), pass = Math.floor(i / 8); t.bass(b, r, 2.2, 0.8); t.bass(b + 2.5, r, 1, 0.5); n.forEach((m, k) => t.strings(b, m - 12, 3.9, 0.55, -0.45 + k * 0.45)); [0, 1, 2, 1, 2, 1, 0, 1].forEach((k, j) => t.pluck(b + j * 0.5, n[k] + (j === 4 ? 12 : 0), 1, j % 4 ? 0.26 : 0.4, j % 2 ? 0.4 : -0.35, 0.4, 0.45)); t.kick(b, 0.42); t.kick(b + 2.5, 0.26); if (pass) { t.snap(b + 2, 0.2); for (let k = 0; k < 4; k++) t.brush(b + k + 0.5, 0.5, 0.06); } });
  const m = '0:B5:1.5 1.5:D6:0.5 2:G5:2 5:C6:1 6:A5:1 7:E5:1 8:D6:1.5 9.5:B5:0.5 10:G5:2 13:E6:1 14:C6:1 15:G5:1 16:F#6:2 18:D6:1 19:A5:1 20:E6:1.5 21.5:D6:0.5 22:C6:2 24:B5:1 25:D6:1 26:G5:2 28:A5:3';
  line(32, m, (b, n, l) => t.vibes(b, n - 12, l, 0.6)); line(64, m, (b, n) => t.bell(b, n, 0.4)); line(64, m, (b, n, l) => t.vibes(b, n - 12, l, 0.45)); t.save('M2_moon_climb', ...SMALL);
}
// ---------- M3: the dash, and the climb for double. The jig in E minor, quicker, with drums ----------
function last() {
  const t = new Tune(396, 192), a = [Em, Em, C, D, Em, Em, Am, D], bars = [...a, ...a, ...a, ...a];
  bars.forEach(([root, ch], i) => { const b = i * 6, r = midi(root), n = ch.split(' ').map(midi), full = i >= 8; [0, 2, 3, 5].forEach(q => t.bass(b + q, r + (q === 5 ? 7 : 0), 0.9, q % 3 ? 0.6 : 1)); t.kick(b, 0.8); t.kick(b + 3, 0.6); if (full) { t.snap(b + 3, 0.42); t.kick(b + 5, 0.35); } for (let q = 0; q < 6; q++) { t.tick(b + q, q % 3 ? 0.4 : 0.8, q % 3 ? 1500 : 1900); if (i >= 16) t.brush(b + q, q % 3 ? 0.5 : 0.9, 0.05); } n.forEach((m, j) => t.strings(b, m, 5.7, full ? 0.7 : 0.5, -0.4 + j * 0.4)); if (i % 8 === 7) for (let q = 0; q < 12; q++) t.snap(b + q * 0.5, 0.06 + q * 0.03); });
  const m = '0:E5:1 1:G5:1 2:B5:1 3:E6:2 5:B5:1 6:D6:1 7:B5:1 8:G5:1 9:B5:3 12:C6:1 13:B5:1 14:G5:1 15:E5:2 17:G5:1 18:A5:1 19:F#5:1 20:D5:1 21:F#5:3 24:E5:1 25:G5:1 26:B5:1 27:E6:2 29:F#6:1 30:G6:1 31:E6:1 32:B5:1 33:G5:3 36:A5:1 37:C6:1 38:E6:1 39:C6:2 41:A5:1 42:D6:1 43:C6:1 44:A5:1 45:F#5:3';
  const s = (b, n, l) => t.pluck(b, n, l + 0.7, 0.78, -0.15, 0.6, 0.35); line(48, m, s); line(96, m, s); line(96, m, (b, n, l) => t.vibes(b, n - 12, l, 0.6)); line(144, m, s); line(144, m, (b, n) => t.bell(b, n, 0.4)); t.save('M3_moon_last', ...SMALL);
}
theme(); climb(); last();
