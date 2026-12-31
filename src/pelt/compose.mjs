// Composes Full Pelt!'s four tunes from nothing but arithmetic, so there is no outside music to credit. The instruments are Window Shoppers'.
//   node src/pelt/compose.mjs [theme hills cold stole]      writes audio/A1_pelt_theme.m4a to A4_pelt_stole.m4a (needs ffmpeg)
import { fileURLToPath } from 'node:url';
import { Tune, line, midi } from '../shoppers/compose.mjs';
const CH = { C: ['C2', 'E4 G4 C5'], D: ['D2', 'F#4 A4 D5'], Dm: ['D2', 'F4 A4 D5'], Em: ['E2', 'G4 B4 E5'], F: ['F2', 'F4 A4 C5'], G: ['G2', 'D4 G4 B4'], Gm: ['G2', 'D4 G4 Bb4'], Am: ['A2', 'E4 A4 C5'], A: ['A2', 'E4 A4 C#5'], Bb: ['Bb2', 'F4 Bb4 D5'], Bm: ['B2', 'F#4 B4 D5'], Eb: ['Eb2', 'G4 Bb4 Eb5'], Cm: ['C2', 'G4 C5 Eb5'], E: ['E2', 'E4 G#4 B4'] };
/** drums, a galloping bass and chords off the beat. hard: 0 to 2. icy: chiming broken chords */
function band(t, bars, hard, icy = false) {
  bars.forEach((c, i) => { const b = i * 4, [root, ch] = CH[c], r = midi(root), up = ch.split(' ').map(midi), turn = i % 8 === 7;
    [0, 0, 12, 0, 0, 12, 7, 12].forEach((o, k) => t.bass(b + k * 0.5, r + o, 0.34, k % 2 ? 0.7 : 1)); if (hard) [1.75, 3.75].forEach(o => t.bass(b + o, r + 12, 0.2, 0.5));
    (hard === 2 ? [0, 0.75, 1.5, 2.5, 3.25] : [0.5, 1.5, 2.5, 3.25, 3.5]).forEach((o, k) => up.forEach((m, z) => t.keys(b + o, m, 0.22, 0.42, -0.35 + z * 0.35) || k)); for (let k = 0; k < 16; k++) if (icy || k % 2) t.pluck(b + k * 0.25, up[[0, 1, 2, 1][k % 4]] + (icy ? 12 : 0), 0.25, icy ? 0.34 : 0.22, k % 2 ? 0.5 : -0.5, 0.9, 0.35); up.forEach((m, z) => t.strings(b, m - (hard === 2 ? 12 : 0), 3.8, hard === 2 ? 0.8 : 0.4, -0.4 + z * 0.4));
    [0, 1, 2, 3].forEach(k => { t.kick(b + k, k % 2 && !hard ? 0.35 : 0.85); if (k % 2) t.snap(b + k, 0.6); t.brush(b + k + 0.5, 1.1, 0.06); if (hard) { t.brush(b + k + 0.25, 0.6, 0.04); t.brush(b + k + 0.75, 0.6, 0.04); } }); t.kick(b + 2.5, 0.6); if (turn) [2.5, 2.75, 3, 3.25, 3.5, 3.75].forEach((o, k) => t.snap(b + o, 0.2 + k * 0.08)); });
}
const by = (s, d) => s.split(' ').map(x => { const [b, n, l] = x.split(':'); return `${+b + d}:${n}:${l}`; }).join(' ');
const lead = (t, v = 1) => (x, m, l) => { t.keys(x, m, l, 1.35 * v, 0.1); t.pluck(x, m, l + 0.1, 0.7 * v, -0.2, 0.9, 0.3); }, high = (t, v = 1) => (x, m, l) => { t.vibes(x, m, l, 0.9 * v); t.strings(x, m, l, 1.1 * v, 0.2); };
function theme() { // off you go, then
  const t = new Tune(138, 96), A = ['D', 'Bm', 'G', 'A', 'D', 'Bm', 'G', 'A'], B = ['G', 'A', 'Bm', 'D', 'Em', 'G', 'A', 'A']; band(t, [...A, ...B, ...A], 0);
  const a = '0:D5:0.5 0.5:F#5:0.5 1:A5:0.75 1.75:B5:0.75 2.5:A5:0.5 3:F#5:1 4:D5:0.5 4.5:F#5:0.5 5:B5:0.75 5.75:A5:0.75 6.5:F#5:0.5 7:E5:1 8:G5:0.75 8.75:B5:0.75 9.5:D6:0.5 10:C#6:0.5 10.5:B5:0.5 11:G5:1 12:A5:1.5 13.5:E5:0.5 14:C#5:0.5 14.5:E5:0.5 15:A5:1', b = '0:B5:1.5 1.5:D6:1.5 3:B5:1 4:C#6:1.5 5.5:A5:1.5 7:E5:1 8:D6:1.5 9.5:C#6:1.5 11:B5:1 12:A5:3 16:G5:1 17:B5:1 18:E6:1.5 19.5:D6:0.5 20:D6:1 21:B5:1 22:G5:2 24:A5:1 25:C#6:1 26:E6:2 28:C#6:1 29:A5:1 30:E5:1';
  line(0, a + ' ' + by(a, 16), lead(t)); line(32, b, high(t)); line(64, a + ' ' + by(a, 16), lead(t)); line(64, a + ' ' + by(a, 16), (x, m) => t.bell(x, m + 12, 0.35)); t.save('A1_pelt_theme');
}
function hills() { // flat out over the downs
  const t = new Tune(172, 128), A = ['G', 'G', 'C', 'D', 'G', 'Em', 'C', 'D'], B = ['Em', 'C', 'G', 'D', 'Em', 'C', 'Am', 'D']; band(t, [...A, ...A, ...B, ...A], 1);
  const a = '0:G5:0.5 0.75:G5:0.25 1:B5:0.5 1.5:D6:1 2.5:B5:0.5 3:G5:0.5 3.5:A5:0.5 4:B5:0.75 4.75:A5:0.75 5.5:G5:0.5 6:D5:1.5 8:E5:0.5 8.5:G5:0.5 9:C6:0.75 9.75:B5:0.75 10.5:A5:0.5 11:G5:1 12:F#5:0.75 12.75:A5:0.75 13.5:D6:0.5 14:A5:1.5 16:G5:0.5 16.75:G5:0.25 17:B5:0.5 17.5:D6:1 18.5:G6:0.5 19:F#6:0.5 19.5:D6:0.5 20:E6:0.75 20.75:B5:0.75 21.5:G5:0.5 22:B5:1.5 24:C6:0.5 24.5:E6:0.5 25:D6:0.75 25.75:C6:0.75 26.5:B5:0.5 27:A5:1 28:D6:1 29:C6:0.5 29.5:A5:0.5 30:F#5:1.5', b = '0:E6:2 2:B5:1 3:G5:1 4:C6:2 6:E6:2 8:D6:1.5 9.5:B5:0.5 10:G5:2 12:A5:1.5 13.5:F#5:0.5 14:D5:2 16:E5:1 17:G5:1 18:B5:2 20:C6:1 21:E6:1 22:G6:2 24:E6:1.5 25.5:C6:0.5 26:A5:2 28:D6:1 29:E6:1 30:F#6:2';
  line(0, a, lead(t)); line(32, a, lead(t)); line(32, a, (x, m) => t.bell(x, m + 12, 0.3)); line(64, b, high(t, 1.15)); line(96, a, lead(t, 1.05)); line(96, a, (x, m, l) => t.vibes(x, m + 12, l, 0.35)); t.save('A2_pelt_hills');
}
function cold() { // skidding
  const t = new Tune(160, 128), A = ['Am', 'F', 'C', 'G', 'Am', 'F', 'Dm', 'E'], B = ['F', 'G', 'Am', 'C', 'F', 'G', 'E', 'E']; band(t, [...A, ...A, ...B, ...A], 1, true);
  const a = '0:E5:0.75 0.75:A5:0.75 1.5:C6:1 2.5:B5:0.5 3:A5:1 4:C6:1.5 5.5:A5:0.5 6:F5:2 8:E5:0.75 8.75:G5:0.75 9.5:C6:1 10.5:D6:0.5 11:E6:1 12:D6:1.5 13.5:B5:0.5 14:G5:2 16:A5:0.75 16.75:C6:0.75 17.5:E6:1 18.5:D6:0.5 19:C6:1 20:A5:1.5 21.5:C6:0.5 22:F6:2 24:F6:0.75 24.75:E6:0.75 25.5:D6:0.5 26:A5:1 27:D6:1 28:B5:1 29:G#5:1 30:E5:1.5', b = '0:A5:1 1:C6:1 2:F6:2 4:G6:1.5 5.5:D6:0.5 6:B5:2 8:C6:1 9:E6:1 10:A6:2 12:G6:1.5 13.5:E6:0.5 14:C6:2 16:F6:1 17:E6:1 18:D6:1 19:C6:1 20:B5:1 21:D6:1 22:G6:2 24:G#5:1 25:B5:1 26:E6:2 28:D6:1 29:B5:1 30:G#5:1.5';
  line(0, a, high(t, 1.2)); line(32, a, lead(t)); line(32, a, (x, m, l) => t.vibes(x, m, l, 0.6)); line(64, b, high(t, 1.2)); line(64, b, (x, m) => t.bell(x, m, 0.5)); line(96, a, lead(t, 1.05)); line(96, a, (x, m) => t.bell(x, m + 12, 0.35)); t.save('A3_pelt_cold');
}
function stole() { // she wants your fur
  const t = new Tune(176, 128), A = ['Gm', 'Gm', 'Eb', 'D', 'Gm', 'Cm', 'Eb', 'D'], B = ['Cm', 'Gm', 'Eb', 'Bb', 'Cm', 'Gm', 'D', 'D']; band(t, [...A, ...A, ...B, ...A], 2);
  const a = '0:G5:0.5 0.5:G5:0.25 0.75:F#5:0.25 1:G5:0.5 1.5:Bb5:1 2.5:A5:0.5 3:G5:1 4:D5:0.5 4.5:G5:0.5 5:Bb5:0.75 5.75:D6:1.75 8:Eb6:0.75 8.75:D6:0.75 9.5:Bb5:0.5 10:G5:1 11:Bb5:1 12:A5:0.75 12.75:F#5:0.75 13.5:D5:0.5 14:F#5:1 15:A5:1 16:G5:0.5 16.5:G5:0.25 16.75:F#5:0.25 17:G5:0.5 17.5:D6:1 18.5:C6:0.5 19:Bb5:1 20:C6:0.75 20.75:Eb6:0.75 21.5:G6:0.5 22:Eb6:2 24:D6:0.75 24.75:Bb5:0.75 25.5:G5:0.5 26:Bb5:2 28:A5:0.5 28.5:C6:0.5 29:D6:0.5 29.5:F#6:0.5 30:D6:1.5', b = '0:Eb6:1.5 1.5:D6:0.5 2:C6:2 4:D6:1.5 5.5:Bb5:0.5 6:G5:2 8:Bb5:1 9:Eb6:1 10:G6:2 12:F6:1.5 13.5:D6:0.5 14:Bb5:2 16:C6:1 17:Eb6:1 18:G6:2 20:Bb5:1 21:D6:1 22:G6:2 24:F#6:1.5 25.5:D6:0.5 26:A5:2 28:C6:1 29:A5:1 30:F#5:1.5';
  line(0, a, lead(t)); line(0, a, (x, m, l) => t.strings(x, m - 12, l, 1.2, -0.2)); line(32, a, lead(t)); line(32, a, (x, m, l) => t.strings(x, m, l, 1.4, 0.2)); line(64, b, (x, m, l) => { t.strings(x, m, l, 1.9, 0); t.vibes(x, m, l, 0.8); }); line(96, a, lead(t, 1.1)); line(96, a, (x, m) => t.bell(x, m, 0.45)); line(96, a, (x, m, l) => t.strings(x, m, l, 1.4, 0.2)); t.save('A4_pelt_stole');
}
const all = { theme, hills, cold, stole }; if (process.argv[1] === fileURLToPath(import.meta.url)) (process.argv.length > 2 ? process.argv.slice(2) : Object.keys(all)).forEach(k => all[k]());
