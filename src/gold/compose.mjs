// Composes Fool's Gold's three tunes from nothing but arithmetic, so there is no outside music to credit. The instruments are Window Shoppers'.
//   node src/gold/compose.mjs     writes audio/G2_gold_theme.m4a, G3_gold_talk.m4a and G4_gold_choose.m4a (needs ffmpeg)
import { Tune, line, midi } from '../shoppers/compose.mjs';
const SMALL = ['72k', 32000], ms = l => l.split(' ').map(midi);

// ---------- G2: the start, the baubles and the winner. A casino tango in A minor for somebody with a card up their sleeve ----------
function theme() {
  const Am = ['A1', 'A3 C4 E4'], Dm = ['D2', 'A3 D4 F4'], E7 = ['E2', 'G#3 D4 E4'], F = ['F2', 'A3 C4 F4'], C = ['C2', 'G3 C4 E4'], G = ['G1', 'G3 B3 D4'], B = ['B1', 'A3 D#4 F#4'];
  const a = [Am, Am, Dm, Am, F, Dm, E7, E7], a2 = [Am, Am, Dm, Am, F, E7, Am, Am], b = [C, G, F, C, Dm, Am, B, E7], bars = [...a, ...a2, ...b, ...a2], t = new Tune(122, bars.length * 4);
  bars.forEach(([root, ch], i) => {
    const x = i * 4, r = midi(root) + 12, n = ms(ch), more = i >= 8; [[0, 0], [1.5, 0], [2, 7], [3, 0]].forEach(([k, m], j) => t.bass(x + k, r + m, j === 1 ? 0.4 : 0.8, j ? 0.7 : 1)); [0, 1.5, 2, 3].forEach((k, j) => n.forEach((m, z) => t.pluck(x + k, m, 0.3, j === 1 ? 0.16 : 0.26, -0.5 + z * 0.3, 0.6)));
    for (let k = 0; k < 4; k++) t.tick(x + k + 0.5, 0.35, 2300); if (more) { t.kick(x, 0.5); t.kick(x + 1.5, 0.3); t.snap(x + 3, 0.28); t.brush(x + 2, 0.7); n.forEach((m, z) => t.strings(x, m, 3.7, 0.42, -0.4 + z * 0.4)); } if (i % 4 === 3) t.sleigh(x + 3, 1);
  });
  const A = '0:E5:1.5 1.5:D#5:0.5 2:E5:1 3:A5:1 4:C6:1.5 5.5:B5:0.5 6:A5:2 8:F5:1.5 9.5:E5:0.5 10:D5:1 11:A5:1 12:E5:3 16:C5:1.5 17.5:E5:0.5 18:F5:1 19:A5:1 20:D5:1.5 21.5:F5:0.5 22:E5:1 23:D5:1 24:G#4:1 25:B4:1 26:D5:1 27:F5:1 28:E5:3';
  const A2 = '0:E5:1.5 1.5:D#5:0.5 2:E5:1 3:A5:1 4:C6:1.5 5.5:B5:0.5 6:A5:2 8:F5:1.5 9.5:E5:0.5 10:D5:1 11:A5:1 12:E5:3 16:F5:1 17:E5:1 18:C5:1 19:A4:1 20:G#4:1 21:B4:1 22:E5:1 23:G#5:1 24:A5:3 28:E5:1 29:A4:2';
  const B1 = '0:G5:2 2:E5:1 3:C5:1 4:D5:1.5 5.5:G5:0.5 6:B5:2 8:A5:1.5 9.5:G5:0.5 10:F5:1 11:C5:1 12:E5:3 16:F5:1.5 17.5:E5:0.5 18:D5:1 19:F5:1 20:E5:1 21:C5:1 22:A4:2 24:D#5:1 25:F#5:1 26:A5:1 27:B5:1 28:G#5:3';
  const lead = v => (b0, m, l) => { t.vibes(b0, m, l, 0.7 * v); t.pluck(b0, m, l + 0.4, 0.5 * v, 0.1, 0.6, 0.4); }, bow = (b0, m, l) => t.strings(b0, m, l, 1.2, 0.2), hi = (b0, m) => t.bell(b0, m + 12, 0.28, -0.3); line(0, A, lead(1)); line(32, A2, lead(1)); line(32, A2, bow); line(64, B1, bow); line(64, B1, hi); line(64, B1, lead(0.6)); line(96, A2, lead(1)); line(96, A2, bow); line(96, A2, hi); t.save('G2_gold_theme', ...SMALL);
}
// ---------- G3: the talking. A sly walking bass and a cat's worth of vibraphone, with plenty of room to lie in ----------
function talk() {
  const t = new Tune(96, 96, 0.24), A = midi('A1'), walk = [[0, 3, 5, 6], [7, 6, 5, 3], [0, 3, 5, 6], [7, 10, 9, 8], [5, 8, 10, 11], [12, 10, 8, 5], [0, 3, 5, 6], [7, 5, 4, 1]], ch = [[0, 3, 7, 10], [0, 3, 7, 10], [0, 3, 7, 9], [2, 4, 8, 10], [0, 3, 5, 8], [0, 3, 5, 8], [0, 3, 7, 10], [2, 4, 8, 11]];
  for (let i = 0; i < 24; i++) { const b = i * 4, w = walk[i % 8]; w.forEach((n, k) => t.bass(b + k, A + 12 + n - (n > 9 ? 12 : 0), 0.85, k ? 0.7 : 0.9)); [1, 3].forEach(k => { t.brush(b + k, 0.9, 0.1); t.snap(b + k, 0.14); }); for (let k = 0; k < 4; k++) t.brush(b + k, 0.5); if (i % 2) ch[i % 8].forEach((n, z) => t.keys(b + 1.5, A + 24 + n, 0.35, 0.4, -0.3 + z * 0.2)); else ch[i % 8].forEach((n, z) => t.keys(b + 2.5, A + 24 + n, 0.7, 0.3, -0.3 + z * 0.2)); }
  line(16, '0:E4:0.5 0.5:G4:0.5 1:A4:1.5 4:D#5:0.5 4.5:D5:0.5 5:C5:0.5 5.5:A4:1.5 10:G4:0.5 10.5:A4:0.5 11:C5:1 12:B4:1.5 14:G#4:1.5 17:F4:0.5 17.5:A4:0.5 18:D5:1.5 20:C5:0.5 20.5:D5:0.5 21:F5:1.5 24:E5:1 25:D#5:0.5 25.5:D5:0.5 26:C5:1.5 28:B4:1 29:G#4:2', (b, m, l) => t.vibes(b, m, l, 0.55)); line(60, '0:A5:0.5 0.5:G5:0.5 1:E5:1.5 5:D#5:0.5 5.5:E5:0.5 6:C5:1.5 9:A4:0.5 9.5:C5:0.5 10:D5:1 11:D#5:1 12:E5:2 17:F5:1 18:D5:1 19:A4:1.5 22:C5:1 23:A4:1 25:G#4:1 26:A4:3', (b, m, l) => t.vibes(b, m, l, 0.5)); t.save('G3_gold_talk', ...SMALL);
}
// ---------- G4: share or snatch. A clock, a heart, and strings that climb a step at a time and never arrive ----------
function choose() {
  const t = new Tune(100, 64), A = midi('A1'); for (let i = 0; i < 16; i++) { const b = i * 4, up = Math.floor(i / 2) % 8; for (let k = 0; k < 8; k++) t.tick(b + k * 0.5, k % 2 ? 0.3 : 0.7, k % 2 ? 1500 : 2000); [0, 2].forEach(k => { t.kick(b + k, 0.75); t.kick(b + k + 0.36, 0.45); }); t.bass(b, A + 12, 3.6, 0.7); [0, 3, 6].forEach((n, z) => t.strings(b, A + 24 + up + n, 3.95, 0.5, -0.5 + z * 0.5)); if (i % 2) t.bell(b + 3, A + 48 + up + 6, 0.3, i % 4 > 1 ? 0.6 : -0.6); if (i >= 8) [0, 1, 2, 3].forEach(k => t.pluck(b + k + 0.5, A + 36 + up + [0, 6, 3, 6][k], 0.4, 0.35, 0.4)); } t.save('G4_gold_choose', ...SMALL);
}
theme(); talk(); choose();
