// Composes the three Pudding Bowl tunes from nothing but arithmetic, so there is no outside music to credit. Twelve-bar rock and roll, as a
// bowling alley should have, with sleigh bells on. The instruments are Window Shoppers'.
//   node src/pudding/compose.mjs            writes audio/R1_pudding_theme.m4a, R2_pudding_play.m4a and R3_pudding_last.m4a (needs ffmpeg)
import { Tune, line, midi } from '../shoppers/compose.mjs';

/** which chord each of the twelve bars is on, in semitones above the key */
const TWELVE = [0, 0, 0, 0, 5, 5, 0, 0, 7, 5, 0, 7], QUICK = [0, 5, 0, 0, 5, 5, 0, 0, 7, 5, 0, 7];
/** a riff as [beat, semitones above the chord, length], played wherever the chord has gone */
const riff = (at, root, notes, f) => notes.forEach(([b, n, l]) => f(at + b, root + n, l));

// ---------- R1: the start screen and the lobby. Four times round in G, jumping ----------
function theme() {
  const t = new Tune(152, 192, 0.3), G = midi('G2');
  for (let i = 0; i < 48; i++) {
    const b = i * 4, turn = i % 12, r = G + TWELVE[turn], pass = Math.floor(i / 12), low = r > midi('C3') ? r - 12 : r, stop = pass === 2 && turn < 4, up = i % 2 === 0;
    if (stop) { t.bass(b, low, 0.5, 1.1); t.kick(b, 0.9); t.snap(b, 0.5); [4, 7, 10].forEach((n, k) => t.keys(b, r + 12 + n, 0.4, 0.9, -0.3 + k * 0.3)); for (let k = 1; k < 4; k++) t.sleigh(b + k, 0.9); }
    else {
      (up ? [0, 4, 7, 9] : [10, 9, 7, 4]).forEach((n, k) => { t.bass(b + k, low + n, 0.8, k % 2 ? 0.85 : 1); t.bass(b + k + 0.5, low + n, 0.35, 0.4); });
      [[0.5, 0.7], [1.5, 0.9], [2.5, 0.7], [3.5, 0.9]].forEach(([at, v]) => [4, 7, 10].forEach((n, k) => t.keys(b + at, r + 12 + n, 0.25, 0.62 * v, -0.4 + k * 0.15)));
      t.kick(b, 0.7); t.kick(b + 2, 0.6); if (pass) t.kick(b + 2.5, 0.35); t.snap(b + 1, 0.55); t.snap(b + 3, 0.6); for (let k = 0; k < 4; k++) { t.brush(b + k, 1, 0.07); t.brush(b + k + 0.5, 0.7, 0.05); if (k % 2) t.sleigh(b + k, 1.1); }
    }
    if (turn === 11) for (let k = 0; k < 4; k++) t.snap(b + 2 + k * 0.5, 0.25 + k * 0.1);
  }
  const lead = v => (b, m, l) => { t.pluck(b, m, l + 0.3, 0.85 * v, 0.15, 0.75, 0.3); t.vibes(b, m, l, 0.5 * v); }, bells = (b, m) => t.bell(b, m, 0.5), K = midi('G4');
  const A = [[0, 0, 0.5], [0.5, 3, 0.5], [1, 4, 0.5], [1.5, 7, 1], [3, 9, 0.5], [3.5, 7, 0.5], [4, 10, 1], [5, 9, 0.5], [5.5, 7, 0.5], [6.5, 4, 1]], B = [[0, 12, 0.5], [0.5, 10, 0.5], [1, 9, 0.5], [1.5, 7, 0.5], [2.5, 9, 0.5], [3, 7, 0.5], [3.5, 4, 0.5], [4, 3, 0.5], [4.5, 4, 0.5], [5, 0, 1.5]];
  const end = '0:D5:0.5 0.5:F#5:0.5 1:A5:1 2.5:C6:0.5 3:A5:1 4:C5:0.5 4.5:E5:0.5 5:G5:1 6.5:Bb5:0.5 7:G5:1 8:G5:0.5 8.5:B5:0.5 9:D6:0.5 9.5:B5:0.5 10:G5:1 12:D5:0.5 12.5:D5:0.5 13:F#5:0.5 13.5:A5:0.5 14:D6:1';
  for (const p of [0, 1, 3]) { const at = p * 48, l = lead(p === 3 ? 1.1 : 1); riff(at, K, A, l); riff(at + 8, K, p === 1 ? B : A, l); riff(at + 16, K + 5, A, l); riff(at + 24, K, B, l); line(at + 32, end, l); if (p) { riff(at, K + 12, A, bells); riff(at + 16, K + 17, A, bells); line(at + 32, end, bells); } }
  // the third time round the band stops, and the bells answer
  for (let k = 0; k < 4; k++) riff(96 + k * 4, K, k % 2 ? [[1, 12, 0.5], [1.5, 10, 0.5], [2, 7, 0.5], [2.5, 9, 0.5], [3, 7, 0.5]] : [[1, 4, 0.5], [1.5, 7, 0.5], [2, 9, 0.5], [2.5, 7, 0.5], [3, 10, 0.5]], (b, m, l) => { t.bell(b, m + 12, 0.9); t.vibes(b, m, l, 0.8); });
  riff(112, K + 5, A, lead(1)); riff(120, K, B, lead(1)); line(128, end, lead(1)); t.save('R1_pudding_theme');
}
// ---------- R2: while people line up. A lazy shuffle in C, with fingers snapping ----------
function play() {
  const t = new Tune(108, 96, 0.32), C = midi('C2');
  for (let i = 0; i < 24; i++) {
    const b = i * 4, turn = i % 12, r = C + QUICK[turn], next = C + QUICK[(turn + 1) % 12]; [0, 7, 9].forEach((n, k) => t.bass(b + k, r + n, 0.85, k ? 0.7 : 0.95)); t.bass(b + 3, next + (i % 2 ? 1 : -1), 0.8, 0.7);
    [[1.5, 0.8], [3.5, 0.55]].forEach(([at, v]) => [16, 21, 22, 26].forEach((n, k) => t.keys(b + at, r + n, 0.5, 0.55 * v, -0.3 + k * 0.14))); t.kick(b, 0.45); t.kick(b + 2.5, 0.28); t.snap(b + 1, 0.4); t.snap(b + 3, 0.44); for (let k = 0; k < 4; k++) { t.brush(b + k, 0.8, 0.1); t.brush(b + k + 0.5, 0.5, 0.05); } if (i % 4 === 3) t.sleigh(b + 3, 0.8);
  }
  const soft = (b, m, l) => t.vibes(b, m, l, 0.6), string = (b, m, l) => t.pluck(b, m, l + 0.4, 0.5, 0.3, 0.6), K = midi('C5'), a = [[0.5, 0, 0.5], [1, 3, 0.5], [1.5, 4, 1], [3, 7, 1], [4.5, 9, 0.5], [5, 7, 1.5]], c = [[0, 10, 0.5], [0.5, 9, 0.5], [1, 7, 1], [2.5, 4, 0.5], [3, 3, 0.5], [3.5, 0, 1.5]];
  riff(0, K, a, soft); riff(16, K + 5 - 12, a, string); riff(24, K, c, soft); riff(32, K - 5, a, string); riff(40, K, c, soft); riff(56, K, a, string); riff(64, K - 7, c, soft); riff(72, K, a, soft); riff(80, K - 5, c, string); riff(88, K, c, soft); t.save('R2_pudding_play');
}
// ---------- R3: the last frame. Surf guitar on an icy sea, in E minor ----------
function last() {
  const t = new Tune(164, 192), E = midi('E2'), bars = [0, 0, 0, 0, 5, 5, 0, 0, 8, 7, 0, 0];
  for (let i = 0; i < 48; i++) {
    const b = i * 4, turn = i % 12, r = E + bars[turn], pass = Math.floor(i / 12), major = turn === 8 || turn === 9; for (let k = 0; k < 8; k++) t.bass(b + k * 0.5, r + (k === 3 ? 12 : k === 6 ? 7 : 0), 0.4, k % 2 ? 0.62 : 0.95);
    [12, major ? 16 : 15, 19].forEach((n, k) => { t.keys(b + 1, r + n, 0.3, 0.6, -0.3 + k * 0.3); t.keys(b + 2.5, r + n, 0.3, 0.6, -0.3 + k * 0.3); if (pass > 1) t.strings(b, r + n, 3.9, 0.7, -0.5 + k * 0.5); });
    t.kick(b, 0.85); t.kick(b + 2, 0.7); t.kick(b + 2.5, 0.5); t.snap(b + 1, 0.6); t.snap(b + 3, 0.65); t.snap(b + 3.5, 0.2); for (let k = 0; k < 8; k++) t.brush(b + k * 0.5, k % 2 ? 0.7 : 1.1, 0.045); if (pass % 2) for (let k = 0; k < 4; k++) t.sleigh(b + k, 0.9); if (turn === 11) for (let k = 0; k < 8; k++) t.snap(b + k * 0.5, 0.2 + k * 0.05);
  }
  /** one note picked very fast, as surf guitarists do */
  const surf = (b, m, l) => { const n = Math.max(1, Math.round(l * 4)); for (let k = 0; k < n; k++) t.pluck(b + k * 0.25, m, 0.32, k % 4 ? 0.62 : 0.85, -0.15, 0.85, 0.4); }, K = midi('E4');
  const a = [[0, 0, 1], [1, 2, 0.5], [1.5, 3, 1], [2.5, 7, 1.5], [4, 6, 1], [5, 7, 0.5], [5.5, 3, 1], [6.5, 0, 1.5]], z = '0:C5:1.5 1.5:E5:0.5 2:G5:2 4:B4:1.5 5.5:D#5:0.5 6:F#5:2 8:E5:3';
  for (let p = 0; p < 4; p++) { const at = p * 48; riff(at, K, a, surf); riff(at + 8, K + (p % 2 ? 12 : 0), a, surf); riff(at + 16, K + 5, a, surf); riff(at + 24, K, a, surf); line(at + 32, z, surf); if (p % 2) { riff(at, K + 24, a, (b, m) => t.bell(b, m, 0.5)); line(at + 32, z, (b, m) => t.bell(b, m + 12, 0.6)); } } t.save('R3_pudding_last');
}
theme(); play(); last();
