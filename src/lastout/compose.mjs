// Composes Last One Out's three tunes from nothing but arithmetic, so there is no outside music to credit. The instruments are Window Shoppers'.
//   node src/lastout/compose.mjs     writes audio/Y5_lastout_theme.m4a, Y6_lastout_room.m4a and Y7_lastout_vault.m4a (needs ffmpeg)
import { Tune, midi } from '../shoppers/compose.mjs';
/** half the size of a full one: players unpack them at 32 kHz anyway */
const SMALL = ['72k', 32000];

const phrase = (at, key, notes, f) => notes.forEach(([b, n, l]) => f(at + b, key + n, l)), MIN = [0, 3, 7], MAJ = [0, 4, 7], DIM = [0, 3, 6];

// ---------- Y5: the start screen, the lobby and the end. A waltz in D minor for a ballroom nobody has swept ----------
function theme() {
  const t = new Tune(126, 144), D = midi('D2'), K = midi('D4'), bars = [[0, MIN], [0, MIN], [7, MAJ], [7, MAJ], [5, MIN], [0, MIN], [7, MAJ], [0, MIN], [8, MAJ], [3, MAJ], [5, MIN], [0, MIN], [1, MAJ], [7, MAJ], [0, MIN], [0, MIN]];
  for (let i = 0; i < 48; i++) {
    const b = i * 3, [n, ch] = bars[i % 16], r = D + (n > 6 ? n - 12 : n), pass = Math.floor(i / 16); t.bass(b, r, 0.9, 1); [1, 2].forEach(k => ch.forEach((c, j) => t.pluck(b + k, r + 24 + c, 0.3, 0.34, -0.4 + j * 0.3)));
    if (pass) ch.forEach((c, j) => t.strings(b, r + 24 + c, 2.9, pass > 1 ? 0.8 : 0.45, -0.5 + j * 0.5)); if (pass > 1) { t.kick(b, 0.4); t.tick(b + 1, 0.3); t.tick(b + 2, 0.3); } if (i % 8 === 7) t.bell(b + 2, r + 48, 0.35);
  }
  const A = [[0, 7, 2], [2, 8, 1], [3, 7, 1], [4, 3, 1], [5, 0, 1], [6, 2, 2], [8, 3, 1], [9, 2, 2.5], [12, 5, 2], [14, 7, 1], [15, 3, 2], [17, 0, 1], [18, -1, 1], [19, 2, 1], [20, 5, 1], [21, 3, 2.6]];
  const B = [[0, 12, 2], [2, 8, 1], [3, 10, 2], [5, 7, 1], [6, 8, 1], [7, 5, 1], [8, 8, 1], [9, 7, 2.6], [12, 5, 1], [13, 8, 1], [14, 13, 1], [15, 11, 2], [17, 7, 1], [18, 12, 1], [19, 7, 1], [20, 3, 1], [21, 0, 2.6]];
  for (const [p, f] of [[0, (b, m, l) => t.bell(b, m + 12, 0.8)], [48, (b, m, l) => { t.vibes(b, m, l, 0.8); t.pluck(b, m + 12, l, 0.35, 0.3); }], [96, (b, m, l) => { t.strings(b, m, l, 1.5, 0.1); t.bell(b, m + 12, 0.5, -0.3); }]]) { phrase(p, K, A, f); phrase(p + 24, K, B, f); }
  t.save('Y5_lastout_theme', ...SMALL);
}
// ---------- Y6: searching a room. Hardly there: a low string that never settles, a slow heart, and a note or two that shouldn't be there ----------
function room() {
  const t = new Tune(66, 64), A = midi('A1'), lows = [0, 1, 0, -2, 0, 1, 3, 1];
  for (let i = 0; i < 8; i++) { const b = i * 8, r = A + lows[i]; t.strings(b, r + 12, 7.8, 1.1, -0.3); t.strings(b + 0.5, r + 19, 7, 0.45, 0.4); if (i % 2) t.strings(b + 4, r + 30, 3.6, 0.35, 0.6); for (const k of [0, 2, 4, 6]) { t.kick(b + k, 0.32); t.kick(b + k + 0.42, 0.18); } }
  [[3, 24], [3.5, 30], [13, 25], [21.5, 36], [22, 31], [30, 23], [37, 24], [37.5, 30], [38, 35], [47, 26], [54.5, 37], [55, 30], [61, 25]].forEach(([b, n], i) => (i % 3 ? t.bell(b, A + n + 24, 0.32, i % 2 ? 0.7 : -0.7) : t.pluck(b, A + n + 12, 1.6, 0.3, 0.5)));
  t.save('Y6_lastout_room', ...SMALL);
}
// ---------- Y7: the vault. A clock, a creeping bass, and strings that climb a step every four bars ----------
function vault() {
  const t = new Tune(96, 96), E = midi('E2'), steps = [0, 0, 1, 1, 3, 3, 4, 4, 6, 6, 7, 7];
  for (let i = 0; i < 24; i++) { const b = i * 4, n = steps[i >> 1], r = E + n, late = i >= 12; for (let k = 0; k < 4; k++) { t.tick(b + k, k % 2 ? 0.45 : 0.75); if (late) t.tick(b + k + 0.5, 0.3); } [0, 0.75, 1.5, 2.5, 3].forEach((k, j) => t.bass(b + k, r + [0, 0, 7, 6, 3][j] - (j === 2 || j === 3 ? 12 : 0), 0.4, j ? 0.55 : 0.95)); t.kick(b, 0.5); if (late) t.kick(b + 2, 0.45); (i % 2 ? DIM : MIN).forEach((c, j) => t.strings(b, r + 24 + c, 3.8, late ? 0.75 : 0.45, -0.5 + j * 0.5)); [0, 1, 2, 3].forEach(k => { if ((i + k) % 3 !== 2) t.keys(b + k + 0.5, r + 36 + [0, 3, 6, 3][k], 0.25, 0.35, k % 2 ? 0.4 : -0.4); }); if (i % 4 === 3) t.bell(b + 3, r + 47, 0.4); }
  t.save('Y7_lastout_vault', ...SMALL);
}
theme(); room(); vault();
