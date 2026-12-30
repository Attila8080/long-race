// Composes the three Cold Hearts tunes from nothing but arithmetic, so there is no outside music to credit. D minor: a sly waltz on plucked strings,
// a slow round-table pulse, and a lullaby that isn't quite safe. The instruments are Window Shoppers'.
//   node src/cold/compose.mjs            writes audio/C1_cold_theme.m4a, C2_cold_table.m4a and C3_cold_night.m4a (needs ffmpeg)
import { Tune, line, midi } from '../shoppers/compose.mjs';
const SMALL = ['72k', 32000];
const Dm = ['D2', 'A3 D4 F4'], Gm = ['G2', 'Bb3 D4 G4'], A = ['A2', 'A3 C#4 E4'], Bb = ['A#2', 'Bb3 D4 F4'], F = ['F2', 'A3 C4 F4'], C = ['C2', 'G3 C4 E4'], E = ['E2', 'Bb3 C#4 G4'];
const ms = l => l.split(' ').map(x => midi(x.replace('Bb', 'A#').replace('A#3', 'A#3')));

// ---------- C1: the start screen, the lobby and the end. A waltz for somebody creeping down a staircase: A A B A, twice ----------
function theme() {
  const a = [Dm, Dm, Gm, Dm, Bb, Gm, A, A], a2 = [Dm, Dm, Gm, Dm, Bb, A, Dm, Dm], b = [F, C, Gm, Dm, F, C, E, A], bars = [...a, ...a2, ...b, ...a2], all = [...bars, ...bars], t = new Tune(152, all.length * 3);
  all.forEach(([root, ch], i) => {
    const x = i * 3, r = midi(root), n = ms(ch), more = i >= 8, big = i >= 32; t.bass(x, r, 2.2, 1); [1, 2].forEach(q => n.forEach((m, j) => t.pluck(x + q, m, 0.5, 0.26, -0.4 + j * 0.3, 0.4, 0.3)));
    if (more) { t.kick(x, 0.45); t.brush(x + 1, 0.5, 0.06); t.brush(x + 2, 0.6, 0.06); } if (big) { n.forEach((m, j) => t.strings(x, m, 2.9, 0.55, -0.4 + j * 0.4)); if (i % 2) t.sleigh(x, 0.9); }
  });
  const A1 = '0:A4:1.5 1.5:G#4:0.5 2:A4:1 3:D5:2 5:F5:1 6:E5:1 7:D5:1 8:A#4:1 9:A4:3 12:D5:1.5 13.5:C#5:0.5 14:D5:1 15:G5:2 17:F5:1 18:E5:1 19:F5:1 20:G5:1 21:E5:3';
  const A2 = '0:A4:1.5 1.5:G#4:0.5 2:A4:1 3:D5:2 5:F5:1 6:E5:1 7:D5:1 8:A#4:1 9:A4:3 12:F5:1.5 13.5:E5:0.5 14:D5:1 15:C#5:1 16:E5:1 17:G4:1 18:F4:1 19:A4:1 20:C#5:1 21:D5:3';
  const B1 = '0:C5:1 1:F5:1 2:A5:1 3:G5:2 5:E5:1 6:A#5:1 7:A5:1 8:G5:1 9:F5:3 12:A5:1 13:G5:1 14:F5:1 15:E5:2 17:C5:1 18:C#5:1 19:E5:1 20:G5:1 21:A5:3';
  const cel = v => (b, n, l) => { t.bell(b, n, 0.34 * v); t.pluck(b, n, l + 0.6, 0.62 * v, -0.15, 0.6, 0.4); }, low = (b, n, l) => t.vibes(b, n - 12, l, 0.5), str = (b, n, l) => t.strings(b, n, l, 0.8, 0.2);
  [0, 96].forEach((o, k) => { line(o, A1, cel(1)); line(o + 24, A2, cel(1)); line(o + 24, A2, low); line(o + 48, B1, low); line(o + 48, B1, cel(0.8)); line(o + 72, A2, cel(1)); if (k) { line(o, A1, str); line(o + 48, B1, str); line(o + 72, A2, str); } line(o + 72, A2, low); }); t.save('C1_cold_theme', ...SMALL);
}
// ---------- C2: the round table and the vote. A heartbeat, a clock, and strings that lean on the wrong note ----------
function table() {
  const ch = [Dm, Dm, Bb, Bb, Gm, Gm, E, A], bars = [...ch, ...ch, ...ch], t = new Tune(84, bars.length * 4);
  bars.forEach(([root, c], i) => { const b = i * 4, r = midi(root), n = ms(c), k = Math.floor(i / 8); t.kick(b, 0.6); t.kick(b + 0.35, 0.36); t.kick(b + 2, 0.5); t.kick(b + 2.35, 0.3); t.bass(b, r, 3.4, 0.8); n.forEach((m, j) => t.strings(b, m, 3.9, 0.5 + k * 0.08, -0.45 + j * 0.45)); for (let q = 0; q < 8; q++) t.tick(b + q * 0.5, q % 2 ? 0.25 : 0.5, q % 2 ? 1500 : 1900); if (k) [0, 1, 2, 1, 0, 2, 1, 2].forEach((q, j) => t.pluck(b + j * 0.5, n[q], 0.6, j % 4 ? 0.2 : 0.32, j % 2 ? 0.4 : -0.4, 0.35, 0.3)); });
  const m = '1:A4:1 2:D5:1.5 3.5:C#5:0.5 4:D5:3 9:F5:1 10:E5:1.5 11.5:D5:0.5 12:A#4:3 17:G4:1 18:A#4:1 19:D5:1 20:G5:2.5 24:E5:1.5 25.5:C#5:0.5 26:A#4:2 28:A4:3.5';
  line(32, m, (b, n, l) => t.vibes(b, n, l, 0.5)); line(64, m, (b, n, l) => t.vibes(b, n - 12, l, 0.55)); line(64, m, (b, n) => t.bell(b, n, 0.26)); t.save('C2_cold_table', ...SMALL);
}
// ---------- C3: the night, and the fire. A music box winding down over a held low note ----------
function night() {
  const ch = [Dm, Gm, Dm, A, Dm, Bb, E, A], bars = [...ch, ...ch], t = new Tune(96, bars.length * 3);
  bars.forEach(([root, c], i) => { const b = i * 3, n = ms(c), k = i >= 8; t.strings(b, midi('D3'), 2.95, 0.42, 0); if (k) t.strings(b, n[1], 2.95, 0.32, 0.3); if (i % 2 === 0) t.bass(b, midi(root), 5, 0.6); [0, 1, 2].forEach(q => t.bell(b + q, n[q] + 12, q ? 0.16 : 0.24)); });
  line(0, '0:A5:2 2:G#5:1 3:A#5:2 5:G5:1 6:F5:2 8:D5:1 9:E5:3 12:F5:2 14:A5:1 15:D6:2 17:A#5:1 18:G5:2 20:E5:1 21:C#5:3', (b, n) => t.bell(b, n, 0.4)); line(24, '0:A5:2 2:G#5:1 3:A#5:2 5:G5:1 6:F5:2 8:D5:1 9:E5:3 12:D6:2 14:A5:1 15:F5:2 17:D5:1 18:C#5:2 20:E5:1 21:D5:3', (b, n, l) => { t.bell(b, n, 0.36); t.vibes(b, n - 24, l, 0.4); }); t.save('C3_cold_night', ...SMALL);
}
theme(); table(); night();
