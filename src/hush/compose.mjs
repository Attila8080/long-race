// Composes Ho Ho Hush!'s four tunes from nothing but arithmetic, so there is no outside music to credit. The instruments are Window Shoppers'.
//   node src/hush/compose.mjs     writes audio/S1_hush_theme.m4a, S2_hush_fly.m4a, S3_hush_tiptoe.m4a and S4_hush_lullaby.m4a (needs ffmpeg)
import { Tune, midi } from '../shoppers/compose.mjs';

/** a tune's notes as [beat, semitones above the key, length], played from wherever it is put */
const phrase = (at, key, notes, f) => notes.forEach(([b, n, l]) => f(at + b, key + n, l));
const MAJ = [0, 4, 7], MIN = [0, 3, 7];

// ---------- S1: the start screen, the lobby and the end. A sleigh ride in F that keeps stopping to say shh ----------
function theme() {
  const t = new Tune(132, 128, 0.12), F = midi('F2'), K = midi('F4');
  // sixteen bars twice over: home, sixth, fourth, fifth, with a hush at the end of each eight
  const bars = [[0, MAJ], [9, MIN], [5, MAJ], [7, MAJ], [0, MAJ], [9, MIN], [2, MIN], [7, MAJ], [5, MAJ], [5, MAJ], [0, MAJ], [9, MIN], [2, MIN], [7, MAJ], [0, MAJ], [0, MAJ]];
  for (let i = 0; i < 32; i++) {
    const b = i * 4, [n, ch] = bars[i % 16], r = F + (n > 6 ? n - 12 : n), hush = i % 8 === 7, big = i >= 16;
    if (hush) { t.bass(b, r, 0.4, 0.9); t.snap(b + 1, 0.35); for (let k = 0; k < 6; k++) t.brush(b + 2 + k * 0.25, 0.9 - k * 0.12, 0.2); t.bell(b + 3.5, r + 36, 0.5); continue; }
    t.bass(b, r, 0.7, 1); t.bass(b + 1.5, r + 7, 0.4, 0.6); t.bass(b + 2, r, 0.7, 0.85); t.bass(b + 3.5, r + (ch === MAJ ? 4 : 3), 0.4, 0.55); [1, 3].forEach(k => ch.forEach((c, j) => t.pluck(b + k, r + 24 + c, 0.35, 0.42, -0.4 + j * 0.3)));
    for (let k = 0; k < 8; k++) t.sleigh(b + k * 0.5, k % 2 ? 0.45 : 1); t.kick(b, 0.55); t.kick(b + 2, 0.45); t.snap(b + 1, 0.3); t.snap(b + 3, 0.34); if (big) ch.forEach((c, j) => t.strings(b, r + 24 + c, 3.8, 0.55, -0.5 + j * 0.5));
  }
  const A = [[0, 0, 0.5], [0.5, 2, 0.5], [1, 4, 1], [2, 7, 1], [3, 4, 0.5], [3.5, 2, 0.5], [4, 0, 1], [5, 4, 0.5], [5.5, 7, 0.5], [6, 9, 2]], B = [[0, 9, 1], [1, 7, 0.5], [1.5, 5, 0.5], [2, 9, 1], [3, 12, 1], [4, 11, 1], [5, 9, 0.5], [5.5, 7, 0.5], [6, 7, 2]];
  const C = [[0, 9, 0.5], [0.5, 9, 0.5], [1, 9, 1], [2, 12, 1], [3, 9, 1], [4, 5, 0.5], [4.5, 7, 0.5], [5, 9, 1], [6, 12, 2]], D = [[0, 7, 1], [1, 4, 1], [2, 7, 0.5], [2.5, 9, 0.5], [3, 7, 1], [4, 4, 1], [5, 0, 1], [6, 4, 2]], E = [[0, 5, 0.5], [0.5, 5, 0.5], [1, 9, 1], [2, 5, 1], [3, 2, 1], [4, 7, 1], [5, 5, 0.5], [5.5, 2, 0.5], [6, -1, 2]];
  for (const [p, f] of [[0, (b, m, l) => t.vibes(b, m, l + 0.2, 0.95)], [64, (b, m, l) => { t.pluck(b, m, l + 0.3, 0.8, 0.12, 0.7); t.bell(b, m + 12, 0.42); }]]) { phrase(p, K, A, f); phrase(p + 8, K, B, f); phrase(p + 16, K, A, f); phrase(p + 24, K, [[0, 5, 0.5], [0.5, 7, 0.5], [1, 9, 1], [2, 5, 1], [3, 2, 1], [4, 7, 0.4]], f); phrase(p + 32, K, C, f); phrase(p + 40, K, D, f); phrase(p + 48, K, E, f); phrase(p + 56, K, [[0, 0, 1], [1, 4, 0.5], [1.5, 7, 0.5], [2, 12, 1.5], [4, 0, 0.4]], f); }
  t.save('S1_hush_theme');
}
// ---------- S2: flying and climbing. A gallop in D, always going up ----------
function fly() {
  const t = new Tune(160, 128), D = midi('D2'), K = midi('D4'), bars = [[0, MAJ], [0, MAJ], [10, MAJ], [10, MAJ], [5, MAJ], [5, MAJ], [7, MAJ], [7, MAJ]];
  for (let i = 0; i < 32; i++) {
    const b = i * 4, [n, ch] = bars[i % 8], r = D + (n > 7 ? n - 12 : n), pass = i >> 3; for (let k = 0; k < 4; k++) { t.bass(b + k, r, 0.32, 1); t.bass(b + k + 0.5, r + (k % 2 ? 7 : 0), 0.2, 0.55); t.bass(b + k + 0.75, r + 12, 0.18, 0.5); t.sleigh(b + k, 1.1); t.sleigh(b + k + 0.5, 0.6); t.brush(b + k + 0.5, 0.8, 0.05); }
    t.kick(b, 0.75); t.kick(b + 2, 0.7); t.kick(b + 2.75, 0.4); t.snap(b + 1, 0.5); t.snap(b + 3, 0.55); if (i % 8 === 7) for (let k = 0; k < 8; k++) t.snap(b + 2 + k * 0.25, 0.2 + k * 0.05);
    ch.forEach((c, j) => { t.strings(b, r + 24 + c, 3.9, pass % 2 ? 0.85 : 0.6, -0.5 + j * 0.5); if (pass) [0.5, 1.5, 2.5, 3.5].forEach(k => t.keys(b + k, r + 24 + c, 0.2, 0.42, -0.3 + j * 0.3)); });
  }
  const a = [[0, 0, 0.75], [0.75, 2, 0.25], [1, 4, 0.75], [1.75, 5, 0.25], [2, 7, 1.5], [3.5, 9, 0.5], [4, 7, 1], [5, 4, 1], [6, 7, 2]], b = [[0, 5, 0.75], [0.75, 7, 0.25], [1, 9, 0.75], [1.75, 10, 0.25], [2, 12, 1.5], [3.5, 14, 0.5], [4, 12, 1], [5, 9, 1], [6, 5, 2]], c = [[0, 9, 0.75], [0.75, 7, 0.25], [1, 9, 1], [2, 12, 1], [3, 9, 1], [4, 5, 0.75], [4.75, 7, 0.25], [5, 9, 1], [6, 12, 2]], d = [[0, 11, 1], [1, 7, 1], [2, 11, 1], [3, 14, 1], [4, 13, 0.5], [4.5, 11, 0.5], [5, 9, 1], [6, 7, 2]];
  for (let p = 0; p < 4; p++) { const at = p * 32, f = p % 2 ? (q, m, l) => { t.pluck(q, m + 12, l + 0.2, 0.7, -0.1, 0.8); t.bell(q, m + 12, 0.4); } : (q, m, l) => { t.keys(q, m, l, 0.75, 0.1); t.vibes(q, m + 12, l, 0.45); }; phrase(at, K, a, f); phrase(at + 8, K, b, f); phrase(at + 16, K, c, f); phrase(at + 24, K, d, f); }
  t.save('S2_hush_fly');
}
// ---------- S3: everything that has to be done quietly. Tiptoes in A minor, with a clock and a creak or two of a bass ----------
function tiptoe() {
  const t = new Tune(104, 96, 0.2), A = midi('A2'), K = midi('A4'), bars = [0, 0, 5, 0, 8, 7, 0, 7];
  for (let i = 0; i < 24; i++) {
    const b = i * 4, n = bars[i % 8], r = A + (n > 6 ? n - 12 : n), maj = n === 8 || n === 7, third = maj ? 4 : 3, pass = i >> 3; [[0, 0], [1, 7], [2, 12], [3, 7]].forEach(([k, m]) => t.pluck(b + k, r + m, 0.3, 0.75, -0.2, 0.4)); if (i % 2) t.pluck(b + 3.5, r + third, 0.25, 0.5, -0.2, 0.4);
    [1.5, 3.5].forEach(k => [12 + third, 19].forEach((m, j) => t.pluck(b + k, r + m, 0.18, 0.4, 0.3 - j * 0.2, 0.5))); for (let k = 0; k < 4; k++) t.tick(b + k, k % 2 ? 0.5 : 0.8); if (i % 4 === 3) { t.snap(b + 1, 0.3); t.snap(b + 3, 0.3); } if (pass === 2) [0, third, 7].forEach((m, j) => t.strings(b, r + 12 + m, 3.8, 0.4, -0.4 + j * 0.4));
  }
  const a = [[0, 0, 0.5], [1, 3, 0.5], [2, 7, 0.5], [2.5, 6, 0.5], [3, 7, 1], [5, 3, 0.5], [6, 2, 0.5], [6.5, 3, 0.5], [7, 0, 0.8]], c = [[0, 5, 0.5], [1, 8, 0.5], [2, 12, 0.5], [2.5, 11, 0.5], [3, 12, 1], [5, 10, 0.5], [5.5, 8, 0.5], [6, 7, 0.5], [7, 3, 0.8]], e = [[0, 8, 0.5], [0.5, 7, 0.5], [1, 8, 0.5], [2, 12, 1], [4, 11, 0.5], [4.5, 9, 0.5], [5, 11, 0.5], [6, 14, 1]], z = [[0, 12, 0.5], [1, 7, 0.5], [2, 3, 0.5], [3, 0, 0.8], [5, -1, 0.5], [5.5, 2, 0.5], [6, 4, 0.5], [6.5, 7, 0.5], [7, 8, 0.5]];
  const one = (b, m, l) => t.vibes(b, m, l + 0.1, 0.7), two = (b, m, l) => t.pluck(b, m, l, 0.7, 0.2, 0.6), three = (b, m, l) => { t.bell(b, m, 0.5); t.pluck(b, m - 12, l, 0.55, -0.2, 0.6); };
  [one, two, three].forEach((f, p) => { phrase(p * 32, K, a, f); phrase(p * 32 + 8, K, c, f); phrase(p * 32 + 16, K, e, f); phrase(p * 32 + 24, K, z, f); }); t.save('S3_hush_tiptoe');
}
// ---------- S4: settling the child. A musical box in three-time, in G ----------
function lullaby() {
  const t = new Tune(92, 96), G = midi('G3'), bars = [[0, MAJ], [9, MIN], [5, MAJ], [7, MAJ], [0, MAJ], [4, MIN], [5, MAJ], [7, MAJ]];
  for (let i = 0; i < 32; i++) { const b = i * 3, [n, ch] = bars[i % 8], r = G + (n > 6 ? n - 12 : n); t.bass(b, r - 12, 2.4, 0.55); t.vibes(b + 1, r + ch[1], 0.9, 0.4); t.vibes(b + 1, r + 7, 0.9, 0.36); t.vibes(b + 2, r + 7, 0.9, 0.36); t.vibes(b + 2, r + 12, 0.9, 0.3); if (i >= 16) ch.forEach((c, j) => t.strings(b, r + c, 2.9, 0.42, -0.5 + j * 0.5)); }
  const a = [[0, 7, 2], [2, 9, 1], [3, 12, 2], [5, 9, 1], [6, 9, 1.5], [7.5, 7, 0.5], [8, 5, 1], [9, 7, 2.5]], b = [[0, 4, 2], [2, 7, 1], [3, 11, 2], [5, 7, 1], [6, 9, 1], [7, 7, 1], [8, 5, 1], [9, 2, 2.5]], c = [[0, 12, 2], [2, 11, 1], [3, 12, 1], [4, 16, 1], [5, 12, 1], [6, 9, 2], [8, 12, 1], [9, 11, 2.5]], d = [[0, 7, 1], [1, 9, 1], [2, 7, 1], [3, 4, 2], [5, 7, 1], [6, 5, 1], [7, 2, 1], [8, -1, 1], [9, 0, 2.5]];
  const box = (q, m) => t.bell(q, m + 12, 0.75), soft = (q, m, l) => { t.bell(q, m + 12, 0.5); t.keys(q, m, l, 0.4); }; [[0, box, [a, b]], [24, box, [a, d]], [48, soft, [c, b]], [72, soft, [c, d]]].forEach(([at, f, l]) => l.forEach((x, k) => phrase(at + k * 12, G, x, f))); t.save('S4_hush_lullaby');
}
theme(); fly(); tiptoe(); lullaby();
