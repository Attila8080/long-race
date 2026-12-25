// Arranges Xmas Quiz's four tunes for a small band, from nothing but arithmetic: old carols that belong to everyone, so there is no music to credit.
//   node src/quiz/compose.mjs            writes audio/Q1_lobby, Q2_think, Q3_results and Q4_victory (.m4a, needs ffmpeg)
// The instruments, and the trick that hides the join when a tune loops, are Window Shoppers'.
import { Tune, midi } from '../shoppers/compose.mjs';

const CH = { G: ['G2', 'G3 B3 D4'], C: ['C2', 'G3 C4 E4'], D7: ['D2', 'F#3 C4 D4'], D: ['D2', 'F#3 A3 D4'], A7: ['A1', 'G3 C#4 E4'], Am: ['A1', 'A3 C4 E4'], Em: ['E2', 'G3 B3 E4'], B7: ['B1', 'F#3 A3 D#4'], F: ['F2', 'A3 C4 F4'], G7: ['G2', 'F3 B3 D4'], Dm: ['D2', 'F3 A3 D4'] };
const chord = n => ({ r: midi(CH[n][0]), c: CH[n][1].split(' ').map(midi) });
/** a line written as 'note:length', one after another, from beat `at`; '-' is a rest */
const sing = (at, text, f, up = 0) => { let b = at; text.trim().split(/\s+/).forEach(x => { const [n, l] = x.split(':'), len = +(l || 1); if (n !== '-') f(b, midi(n) + up, len); b += len; }); return b; };
/** a trumpet section, a little soft at the edges */
const horn = (t, v, pan = -0.15) => (b, m, len) => { const f = 440 * 2 ** ((m - 69) / 12), hold = len * t.spb * 0.9; let p = 0, lp = 0; t.put(b, hold + 0.12, 0.075 * v, pan, 0.4, s => { p = (p + f * (1 + 0.004 * Math.sin(s * 34) * Math.min(1, s * 3)) / 44100) % 1; const open = 0.1 + 0.22 * Math.min(1, s * 14) * Math.exp(-s * 1.4); lp += ((p * 2 - 1) - lp) * open; return lp * 2.2 * Math.min(1, s * 60) * (s > hold ? Math.exp(-(s - hold) * 40) : 1); }); };
const vib = (t, v) => (b, m, l) => t.vibes(b, m, l, v), ring = (t, v, up = 12) => (b, m) => t.bell(b, m + up, v), bow = (t, v, up = 0) => (b, m, l) => t.strings(b, m + up, l * 0.96, v, 0.1), pick = (t, v) => (b, m, l) => t.pluck(b, m, Math.max(0.7, l), v, 0.2, 0.55, 0.35);

// ---------- Q1: Jingle Bells (J. Pierpont, 1857) at a trot. Verse, chorus, verse up in C, chorus with everybody ----------
function lobby() {
  const t = new Tune(188, 256), V = 'G G G C Am D7 D7 G G G G C Am D7 D7 G', K = 'G G G G C G A7 D7 G G G G C G D7 G';
  const verse = 'D4 B4 A4 G4 D4:3 D4:0.5 D4:0.5 D4 B4 A4 G4 E4:4 E4 C5 B4 A4 F#4:4 D5 D5 C5 A4 B4:4 D4 B4 A4 G4 D4:4 D4 B4 A4 G4 E4:3 E4 E4 C5 B4 A4 D5 D5 D5 D5 E5 D5 C5 A4 G4:2 D5:2';
  const chorus = 'B4 B4 B4:2 B4 B4 B4:2 B4 D5 G4:1.5 A4:0.5 B4:4 C5 C5 C5:1.5 C5:0.5 C5 B4 B4 B4:0.5 B4:0.5 B4 A4 A4 B4 A4:2 D5:2 B4 B4 B4:2 B4 B4 B4:2 B4 D5 G4:1.5 A4:0.5 B4:4 C5 C5 C5:1.5 C5:0.5 C5 B4 B4 B4:0.5 B4:0.5 D5 D5 C5 A4 G4:4';
  [[V, 0, 0], [K, 0, 1], [V, 5, 2], [K, 0, 3]].forEach(([names, up, part]) => names.split(' ').forEach((n, i) => {
    const b = part * 64 + i * 4, { r, c } = chord(n), full = part % 2, low = r + up > 45 ? r + up - 12 : r + up; // oom-pah, with the hooves in between
    t.bass(b, low, 0.9, 0.95); t.bass(b + 2, low + (i % 2 ? 7 : -5) + (low < 34 && !(i % 2) ? 12 : 0), 0.9, 0.8); [1, 3].forEach(d => c.forEach((m, k) => t.keys(b + d, m + up, 0.35, 0.6, -0.3 + k * 0.15)));
    for (let k = 0; k < 4; k++) { t.sleigh(b + k, k % 2 ? 1.5 : 0.9); t.tick(b + k, k % 2 ? 0.7 : 1, k % 2 ? 1250 : 980); if (k % 2) t.tick(b + k + 0.5, 0.5, 980); }
    t.kick(b, 0.5); t.kick(b + 2, 0.4); if (full) { t.snap(b + 1, 0.3); t.snap(b + 3, 0.34); for (let k = 0; k < 8; k++) t.brush(b + k * 0.5, k % 2 ? 0.7 : 0.4, 0.04); } if (part) t.strings(b, c[2] + up, 3.9, 0.4, -0.4), t.strings(b, c[0] + up, 3.9, 0.4, 0.4);
  }));
  sing(0, verse, vib(t, 0.95)); sing(64, chorus, vib(t, 0.95)); sing(64, chorus, ring(t, 0.5));
  sing(128, verse, pick(t, 0.75), 5); sing(128, verse, bow(t, 0.95), 5);
  sing(192, chorus, horn(t, 0.95)); sing(192, chorus, ring(t, 0.6)); sing(192, chorus, vib(t, 0.6));
  // an answer from the bells in the gaps
  [[76, 'D6 B5 G5'], [108, 'D6 B5 G5'], [204, 'G6 D6 B5'], [236, 'G6 D6 B5']].forEach(([b, x]) => x.split(' ').forEach((n, k) => t.bell(b + 1 + k * 0.5, midi(n), 0.5, 0.6))); t.save('Q1_lobby');
}
// ---------- Q2: Silent Night (F. X. Gruber, 1818), light enough to think and talk over. Twice through, then a rest ----------
function think() {
  const t = new Tune(96, 168), names = 'C C C C G7 G7 C C F F C C F F C C G7 G7 C C C G7 C C'.split(' '), again = 'C Am C Am G7 G7 C C F F C Am F F C Am G7 G7 Am Am C G7 C C'.split(' '), end = 'F C G7 C F C G7 G7'.split(' ');
  const tune = 'G4:1.5 A4:0.5 G4 E4:3 G4:1.5 A4:0.5 G4 E4:3 D5:2 D5 B4:3 C5:2 C5 G4:3 A4:2 A4 C5:1.5 B4:0.5 A4 G4:1.5 A4:0.5 G4 E4:3 A4:2 A4 C5:1.5 B4:0.5 A4 G4:1.5 A4:0.5 G4 E4:3 D5:2 D5 F5:1.5 D5:0.5 B4 C5:3 E5:3 C5:1.5 G4:0.5 E4 G4:1.5 F4:0.5 D4 C4:6';
  [...names, ...again, ...end].forEach((n, i) => {
    const b = i * 3, { r, c } = chord(n), h = [...c, c[0] + 12], late = i >= 24 && i < 48; t.bass(b, r, 2.4, 0.75); [0, 1, 2, 3, 2, 1].forEach((k, j) => t.pluck(b + j * 0.5, h[k] + 12, 1, j ? 0.34 : 0.48, j % 2 ? 0.45 : -0.45, 0.4, 0.4));
    c.forEach((m, k) => t.keys(b + 1, m, 1.6, 0.36, -0.2 + k * 0.2)); if (late) c.forEach((m, k) => t.strings(b, m, 2.9, 0.42, -0.5 + k * 0.5)); t.brush(b + 1, 0.5, 0.07); t.brush(b + 2, 0.65, 0.07); if (late) t.sleigh(b, 0.45); t.kick(b, 0.25);
  });
  sing(0, tune, vib(t, 0.7)); sing(72, tune, vib(t, 0.6)); sing(72, tune, ring(t, 0.28)); sing(144, 'A5:2 F5 G5:2 E5 F5:1.5 D5:0.5 B4 C5:3 A5:2 C6 G5:3 F5 D5 B4 G4:3', ring(t, 0.42, 0)); t.save('Q2_think');
}
// ---------- Q3: Deck the Halls (Welsh, 16th century), skipping along while the answers and the sleighs go by. Three verses ----------
function results() {
  const t = new Tune(150, 192), line1 = 'D5:1.5 C5:0.5 B4 A4 G4 A4 B4 G4 A4:0.5 B4:0.5 C5:0.5 A4:0.5 B4:1.5 A4:0.5 G4 F#4 G4:2', verse = `${line1} ${line1} A4:1.5 B4:0.5 C5 A4 B4:1.5 C5:0.5 D5 A4 B4:0.5 C#5:0.5 D5 E5:0.5 F#5:0.5 G5 F#5 E5 D5:2 D5:1.5 C5:0.5 B4 A4 G4 A4 B4 G4 E5:0.5 E5:0.5 E5:0.5 E5:0.5 D5:1.5 C5:0.5 B4 A4 G4:2`;
  const l = 'G G G G D7 G D7 G', halves = `${l} ${l} D7 D7 G D7 G A7 A7 D G G G G C G D7 G`.split(' ');
  [0, 5, 0].forEach((up, part) => halves.forEach((n, i) => {
    const b = part * 64 + i * 2, { r, c } = chord(n), low = r + up > 45 ? r + up - 12 : r + up; t.bass(b, low, 0.7, 0.95); t.bass(b + 1, low + (low < 36 ? 12 : 7), 0.5, 0.65);
    [0.5, 1.5].forEach(d => c.forEach((m, k) => t.keys(b + d, m + up, 0.25, 0.6, -0.3 + k * 0.2))); if (part) c.forEach((m, k) => t.strings(b, m + up, 1.95, 0.4, -0.5 + k * 0.5));
    t.kick(b, 0.6); t.snap(b + 1, 0.42); for (let k = 0; k < 4; k++) t.brush(b + k * 0.5, k % 2 ? 0.9 : 0.5, 0.05); t.sleigh(b, 0.9); t.sleigh(b + 1, 1.3); if (part === 2) { t.sleigh(b + 0.5, 0.7); t.sleigh(b + 1.5, 0.7); }
  }));
  sing(0, verse, vib(t, 0.95)); sing(0, verse, ring(t, 0.3)); sing(64, verse, pick(t, 0.9), 5); sing(64, verse, vib(t, 0.5), 5); sing(128, verse, horn(t, 0.85)); sing(128, verse, ring(t, 0.55)); t.save('Q3_results');
}
// ---------- Q4: We Wish You a Merry Christmas (West Country, traditional): a proper ending, a breath, then round again ----------
function victory() {
  const t = new Tune(172, 159), wish = 'D4 G4 G4:0.5 A4:0.5 G4:0.5 F#4:0.5 E4 E4 E4 A4 A4:0.5 B4:0.5 A4:0.5 G4:0.5 F#4 D4 D4 B4 B4:0.5 C5:0.5 B4:0.5 A4:0.5 G4 E4 D4:0.5 D4:0.5 E4 A4 F#4 G4:2', good = 'D4 G4 G4 G4 F#4:2 F#4 G4 F#4 E4 D4:2 A4 B4 A4 G4 D5 D4 D4:0.5 D4:0.5 E4 A4 F#4 G4:2';
  const W = 'G C A7 D B7 Em D7 G'.split(' '), T = 'G D7 A7 D G G D7 G'.split(' ');
  [[W, 0], [T, 0], [W, 0], [T, 0], [W, 2]].forEach(([names, up], part) => names.forEach((n, i) => {
    const b = 3 + part * 24 + i * 3, { r, c } = chord(n), soft = part === 3, low = r + up; t.bass(b, low, 0.9, soft ? 0.7 : 1); [1, 2].forEach(d => c.forEach((m, k) => t.keys(b + d, m + up, 0.4, soft ? 0.45 : 0.62, -0.3 + k * 0.2)));
    if (part && !soft) c.forEach((m, k) => t.strings(b, m + up, 2.9, 0.55, -0.5 + k * 0.5)); if (!soft) { t.kick(b, 0.7); t.snap(b + 1, 0.3); t.snap(b + 2, 0.36); } for (let k = 0; k < 3; k++) { t.sleigh(b + k, k ? 1.2 : 1.6); t.brush(b + k, 0.7, 0.05); }
    if (soft) [0, 1, 2, 1, 2, 1].forEach((k, j) => t.pluck(b + j * 0.5, c[k] + 12, 0.7, 0.4, j % 2 ? 0.4 : -0.4));
  }));
  sing(2, wish, vib(t, 1)); sing(2, wish, ring(t, 0.5)); sing(26, good, bow(t, 1.1, 12)); sing(26, good, vib(t, 0.8)); sing(50, wish, horn(t, 0.95)); sing(50, wish, ring(t, 0.5)); sing(74, good, ring(t, 0.7)); sing(98, wish, horn(t, 1.1), 2); sing(98, wish, ring(t, 0.65), 2); sing(98, wish, vib(t, 0.7), 2);
  // the last chord: a run up, a crash of bells and a roll
  ['A4', 'C#5', 'E5', 'A5', 'C#6', 'E6', 'A6'].forEach((n, k) => t.bell(123 + k * 0.5, midi(n), 0.7, -0.4 + k * 0.13)); for (let k = 0; k < 12; k++) t.snap(123 + k * 0.25, 0.1 + k * 0.03);
  ['A3', 'C#4', 'E4', 'A4', 'C#5'].forEach((n, k) => { horn(t, 1, -0.5 + k * 0.25)(126, midi(n), 5); t.strings(126, midi(n), 5, 0.8, 0.5 - k * 0.25); }); t.bass(126, midi('A1'), 4, 1.1); t.kick(126, 1); for (let k = 0; k < 14; k++) t.sleigh(126 + k * 0.33, 2 - k * 0.12);
  // and once it has settled, the bells remember it on their own
  sing(134, 'E4 A4 A4:0.5 B4:0.5 A4:0.5 G#4:0.5 F#4:2 F#4 E4 G#4 B4 A4:4', ring(t, 0.45)); t.save('Q4_victory');
}
lobby(); think(); results(); victory();
