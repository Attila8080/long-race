// Composes Tournament Night's two tunes from nothing but arithmetic, so there is no outside music to credit. The instruments are Window Shoppers'.
//   node src/cup/compose.mjs     writes audio/J5_cup_theme.m4a and J6_cup_tense.m4a (needs ffmpeg)
import { Tune, midi } from '../shoppers/compose.mjs';
const phrase = (at, key, notes, f) => notes.forEach(([b, n, l]) => f(at + b, key + n, l)), MAJ = [0, 4, 7], MIN = [0, 3, 7];
/** marching out under the lights: B flat major, a fanfare thrown between the strings and the bells */
function theme() {
  const t = new Tune(126, 96), R = midi('A#1'), K = midi('A#4'), bars = [[0, MAJ], [0, MAJ], [5, MAJ], [7, MAJ], [9, MIN], [5, MAJ], [7, MAJ], [0, MAJ]];
  for (let i = 0; i < 24; i++) {
    const b = i * 4, [n, ch] = bars[i % 8], r = R + (n > 6 ? n : n + 12), full = i >= 8;
    [0, 1, 2, 3].forEach(k => { t.kick(b + k, k % 2 ? 0.7 : 1); t.sleigh(b + k + 0.5, 0.8); }); [1, 3].forEach(k => t.snap(b + k, full ? 0.8 : 0.45)); if (i % 8 === 7) for (let k = 0; k < 8; k++) t.snap(b + 2 + k / 4, 0.25 + k * 0.08);
    [0, 0.75, 1.5, 2, 2.75, 3.5].forEach((q, k) => t.bass(b + q, r + (k === 5 ? 7 : 0), 0.4, 0.9)); ch.forEach((m, k) => { t.strings(b, r + 24 + m, 3.8, full ? 0.9 : 0.5, (k - 1) * 0.5); [0.5, 1.5, 2.5, 3.5].forEach(q => t.keys(b + q, r + 24 + m, 0.25, 0.5, 0.2)); });
  }
  const a = [[0, 0, 0.7], [0.75, 0, 0.2], [1, 4, 0.9], [2, 7, 1.8], [4, 4, 0.7], [4.75, 7, 0.2], [5, 12, 2.6], [8, 9, 0.7], [8.75, 9, 0.2], [9, 12, 0.9], [10, 9, 0.9], [11, 5, 0.9], [12, 7, 2], [14, 2, 0.9], [15, 4, 0.9]], c = [[0, 12, 1.4], [1.5, 9, 0.5], [2, 4, 1.8], [4, 9, 1.4], [5.5, 7, 0.5], [6, 5, 1.8], [8, 11, 0.7], [8.75, 9, 0.2], [9, 7, 0.9], [10, 2, 0.9], [11, 7, 0.9], [12, 12, 3]];
  const horn = (b, m, l) => { t.strings(b, m, l, 2.1, -0.1); t.strings(b, m - 12, l, 1.2, 0.15); t.vibes(b, m, l, 0.4); }, bells = (b, m, l) => { t.bell(b, m + 12, 0.7); t.pluck(b, m, l + 0.2, 0.7, -0.2, 0.7); }, both = (b, m, l) => { horn(b, m, l); t.bell(b, m + 12, 0.45); };
  [bells, horn, both].forEach((f, p) => { phrase(p * 32, K, a, f); phrase(p * 32 + 16, K, c, f); }); t.save('J5_cup_theme');
}
/** choosing, and waiting for the scores: C minor, ticking, with something coming */
function tense() {
  const t = new Tune(112, 64), R = midi('C2'), K = midi('C5'), bars = [[0, MIN], [0, MIN], [8, MAJ], [7, MAJ], [0, MIN], [5, MIN], [8, MAJ], [7, MAJ]];
  for (let i = 0; i < 16; i++) { const b = i * 4, [n, ch] = bars[i % 8], r = R + (n > 6 ? n - 12 : n), hi = i >= 8; for (let k = 0; k < 8; k++) { t.bass(b + k / 2, r + 12 + (k === 6 ? 7 : k === 7 ? 10 : 0), 0.3, k ? 0.65 : 1); t.tick(b + k / 2, k % 2 ? 0.6 : 1, k % 4 ? 2100 : 2800); } t.kick(b); t.kick(b + 2.5, 0.6); if (hi) t.snap(b + 2, 0.5); ch.forEach((m, k) => t.strings(b, r + 36 + m, 3.9, 0.6, (k - 1) * 0.6)); for (let k = 0; k < 4; k++) t.pluck(b + k + 0.5, r + 48 + ch[(k + i) % 3], 0.4, 0.55, 0.3, 0.6); }
  const a = [[0, 0, 0.5], [0.5, 3, 0.5], [1, 7, 1.4], [3, 8, 0.5], [3.5, 7, 0.5], [4, 3, 1.8], [8, 0, 0.5], [8.5, 3, 0.5], [9, 8, 1.4], [11, 7, 0.5], [11.5, 5, 0.5], [12, 2, 1], [13, 5, 1], [14, 7, 1.6]]; [0, 1, 2, 3].forEach(p => phrase(p * 16, K, a, (b, m, l) => { t.vibes(b, m, l, 0.8); if (p > 1) t.bell(b, m + 12, 0.35); })); t.save('J6_cup_tense');
}
theme(); tense();
