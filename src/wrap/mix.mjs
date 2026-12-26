// Mixes Wrap Stars' music: each round is one of the project's six signature tunes, cut up on the bar and put over a new beat, with the rapper's voice on top.
// The pads themselves are not in the songs: the TV plays the very same sounds as the phones, on top (cues in deck.ts).
//   node src/wrap/mix.mjs            writes all of audio/E*_wrap*.m4a (needs an ffmpeg with librubberband and libflite)
//   node src/wrap/mix.mjs nana red   just those rounds; also: check, theme, pads
//   node src/wrap/mix.mjs nana:b     another of a round's choices of tune, as audio/E1_wrap_nana_b.m4a, to listen to (OUT=folder puts everything there)
// The rappers' words and their times come from rounds.ts. A round is two files that play together: the song, and what is added when the room is on form.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';
import { transform } from 'esbuild';
const HERE = dirname(fileURLToPath(import.meta.url)), IN_DIR = join(HERE, '../../audio'), OUT = process.env.OUT || IN_DIR, SR = 44100, TAU = Math.PI * 2;
const { ROUNDS, BEATS, shown, lineAt, counts } = await import('data:text/javascript,' + encodeURIComponent((await transform(readFileSync(join(HERE, 'rounds.ts'), 'utf8'), { loader: 'ts' })).code));
const ff = (args, input) => { const r = spawnSync('ffmpeg', ['-v', 'error', ...args], { input, maxBuffer: 1 << 29 }); if (r.status) throw new Error(String(r.stderr)); return r.stdout; };
const floats = b => new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + (b.length >> 2) * 4));
let seed = 11; const noise = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1, hz = m => 440 * Math.pow(2, (m - 69) / 12);

// ---------- the tunes to cut from: beats a minute, and seconds to the first beat ----------
const TUNES = {
  Q1_lobby: [188], Q2_think: [96], Q3_results: [150], Q4_victory: [172], G1_menu: [112], T6_house: [158], T7_think: [98], T8_final: [104], V9_champions_play: [110],
  F1_robin_theme: [172], F2_robin_play: [96], F3_robin_final: [124], K1_snap_theme: [136], K2_snap_play: [112], K3_snap_final: [168], N1_stocking_theme: [140], N2_stocking_play: [104], N3_stocking_final: [150],
  O1_buzz_theme: [138], O2_buzz_race: [164], P1_paper_theme: [118], P2_paper_play: [126], P3_paper_final: [104], R1_pudding_theme: [152], R2_pudding_play: [108], R3_pudding_last: [164], R1_tinsel_theme: [124], R2_tinsel_play: [100], R3_tinsel_final: [140],
  T1_tree_theme: [126], T2_tree_climb: [92], T3_tree_final: [132], U1_ice_theme: [96], U2_ice_cross: [104], U3_ice_last: [140], V8_mince_final: [135], W1_getaway_theme: [132], W2_getaway_run: [104], W3_getaway_dash: [160], W1_shop_theme: [132], W2_shop_play: [104], W3_shop_final: [120],
  J1_musicbox: [112, 0.476], J3_jazz: [108, 0.54], J4_folk: [91, 0.386], V1_manor_theme: [96, 0.135], V3_champions_theme: [129.95, 0.009], V4_champions_duel: [110, 0.494], V5_champions_win: [125.8, 0.378], V6_mince_theme: [116, 0.15], V7_mince_play: [91.05, 0.127],
};
/** tune, from which bar, semitones to move it. half: play it at half time, two of its beats to one of ours */
const cut = (id, bar, semi = 0, half = false) => ({ id, bar, semi, half });
// Where every second bar of the signature tunes really starts, in seconds, measured: people and machines both drift a little.
const BARS = {
  V1_manor_theme: [0.138, 5.134, 10.134, 15.138, 20.138, 25.138, 30.138, 35.138, 40.142, 45.142, 50.142, 55.138, 60.138, 65.138, 70.126, 75.13, 80.138, 85.126, 90.126, 95.13, 100.142, 105.146, 110.15],
  V3_champions_theme: [0.365, 4.094, 7.816, 11.542, 15.256, 18.953, 22.651, 26.341, 30.031, 33.724, 37.414, 41.084, 44.789, 48.483, 52.169, 55.859],
  V4_champions_duel: [2.136, 6.5, 10.856, 15.219, 19.591, 23.947, 28.31, 32.674, 37.033, 41.401, 45.765, 50.128, 54.488],
  V5_champions_win: [1.381, 5.208, 9.056, 12.896, 16.727, 20.343, 24.166, 28.002, 31.826, 35.661, 39.493, 43.32, 47.144, 50.967, 54.787, 58.603, 62.418, 66.242, 70.057, 73.869, 77.681, 81.492, 85.296, 89.103, 92.907, 96.714, 100.518, 104.314, 108.113],
  V6_mince_theme: [0.141, 4.279, 8.417, 12.555, 16.693, 20.831, 24.969, 29.107, 33.248, 37.386, 41.52, 45.658, 49.8, 53.938],
  V7_mince_play: [0.158, 5.425, 10.687, 15.954, 21.225, 26.495, 31.762, 37.025, 42.295, 47.57, 52.845, 58.119, 63.386, 68.657, 73.931, 79.206, 84.493],
};
// sixteen lots of two bars: the way in, six of rapping, two of dancing, six of rapping, the way out. bars: which two bars of the tune each one is.
// key: the tune's own, so nothing is out of tune. Each round has three to choose from, and PICK says which one is in the game
const run = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i), straight = run(0, 15);
const PLANS = {
  nana: { a: { key: 58, minor: false, feel: 'bap', tune: 'V7_mince_play', bars: [0, 2, 3, 4, 5, 6, 7, 10, 11, 2, 3, 4, 5, 13, 14, 15] }, b: { key: 50, minor: false, feel: 'creep', tune: 'J1_musicbox', bars: straight }, c: { key: 55, minor: false, feel: 'bap', tune: 'Q1_lobby', half: true, bars: straight } },
  captain: { a: { key: 50, minor: true, feel: 'march', tune: 'V4_champions_duel', bars: [0, 3, 4, 5, 6, 7, 8, 1, 2, 5, 6, 7, 8, 9, 10, 11] }, b: { key: 60, minor: true, feel: 'march', tune: 'V1_manor_theme', bars: [0, ...run(4, 9), 14, 15, 10, ...run(16, 21)] }, c: { key: 55, minor: true, feel: 'bap', tune: 'P3_paper_final', bars: [...run(0, 8), ...run(1, 4), ...run(9, 11)] } },
  drift: { a: { key: 51, minor: false, feel: 'break', tune: 'V3_champions_theme', bars: straight }, b: { key: 50, minor: true, feel: 'break', tune: 'V4_champions_duel', bars: [0, 3, 4, 5, 6, 7, 8, 1, 2, 5, 6, 7, 8, 9, 10, 11] }, c: { key: 62, minor: false, feel: 'floor', tune: 'G1_menu', bars: straight } },
  sprouts: { a: { key: 60, minor: true, feel: 'creep', tune: 'V1_manor_theme', bars: [0, ...run(4, 9), 14, 15, 10, ...run(16, 21)] }, b: { key: 61, minor: false, feel: 'bap', tune: 'J3_jazz', bars: [...run(0, 8), ...run(2, 8)] }, c: { key: 58, minor: false, feel: 'creep', tune: 'V7_mince_play', bars: [0, 2, 3, 4, 5, 6, 7, 10, 11, 2, 3, 4, 5, 13, 14, 15] } },
  rewind: { a: { key: 63, minor: true, feel: 'step', tune: 'V6_mince_theme', bars: [0, ...run(1, 6), 10, 11, ...run(2, 7), 12] }, b: { key: 60, minor: true, feel: 'step', tune: 'V1_manor_theme', bars: [0, ...run(4, 9), 14, 15, 10, ...run(16, 21)] }, c: { key: 64, minor: true, feel: 'break', tune: 'P2_paper_play', bars: straight } },
  red: { a: { key: 51, minor: false, feel: 'floor', tune: 'V5_champions_win', bars: [13, ...run(14, 19), 22, 23, ...run(14, 20)] }, b: { key: 51, minor: false, feel: 'floor', tune: 'V3_champions_theme', bars: straight }, c: { key: 55, minor: false, feel: 'break', tune: 'T1_tree_theme', bars: straight } },
};
const PICK = { nana: 'a', captain: 'a', drift: 'a', sprouts: 'a', rewind: 'a', red: 'a' };

const TAIL = 0.06;
/** two bars of a signature tune at our speed, a little longer than asked, to melt into the next */
function bars(p, k, bpm) {
  const g = BARS[p.tune]; if (g) { const len = k + 1 < g.length ? g[k + 1] - g[k] : g[k] - g[k - 1]; return stretch(p.tune, g[k], len, len / ((8 * 60) / bpm), 0, 8, bpm); }
  return piece(cut(p.tune, k * (p.half ? 4 : 2), 0, p.half), bpm, 8);
}
/** a cut at our speed and in our key, stereo, all brought to one loudness; a little longer than asked, to melt into the next */
function piece(c, bpm, beats) {
  const [own, first = 0] = TUNES[c.id], theirs = beats * (c.half ? 2 : 1), len = (theirs * 60) / own, tempo = len / ((beats * 60) / bpm), from = first + (c.bar * 4 * 60) / own;
  return stretch(c.id, from, len, tempo, c.semi, beats, bpm);
}
function stretch(id, from, len, tempo, semi, beats, bpm) {
  const lead = Math.min(from, 0.5), raw = floats(ff(['-ss', String(from - lead), '-t', String(len + lead + 1), '-i', join(IN_DIR, id + '.m4a'), '-af', `aresample=${SR},rubberband=tempo=${tempo}:pitch=${Math.pow(2, semi / 12)}:pitchq=quality`, '-ac', '2', '-f', 'f32le', '-']));
  const skip = Math.round((lead / tempo) * SR), n = Math.round(((beats * 60) / bpm + TAIL) * SR), out = [new Float32Array(n), new Float32Array(n)]; let sum = 0;
  for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) { const s = raw[(i + skip) * 2 + k] || 0; out[k][i] = s; sum += s * s; }
  const g = 0.115 / Math.sqrt(sum / n / 2 + 1e-9); for (const o of out) for (let i = 0; i < n; i++) o[i] *= g; return out;
}

// ---------- drums and bells. No record scratches, no hiss that swells, and nothing sharp: every drum with noise in it is rounded off ----------
class Mix {
  constructor(bpm, beats) { this.spb = 60 / bpm; this.n = Math.ceil(beats * this.spb * SR); this.c = [new Float32Array(this.n), new Float32Array(this.n)]; }
  add(beat, len, vol, pan, voice) { const at = Math.round(beat * this.spb * SR), n = Math.round(len * SR), l = Math.cos((pan + 1) * Math.PI / 4) * vol, r = Math.sin((pan + 1) * Math.PI / 4) * vol; for (let i = 0; i < n; i++) { const k = at + i; if (k < 0 || k >= this.n) continue; const s = voice(i / SR, i) * Math.min(1, (n - i) / 300); this.c[0][k] += s * l; this.c[1][k] += s * r; } }
  kick(b, v = 1, note = 31) { let p = 0; const f = hz(note); this.add(b, 0.42, 0.62 * v, 0, t => { p += (f + 150 * Math.exp(-t * 42) + 40 * Math.exp(-t * 9)) / SR; return Math.tanh(1.7 * Math.sin(TAU * p)) * Math.exp(-t * 7.5) + 0.25 * noise() * Math.exp(-t * 400); }); }
  snare(b, v = 1) { let l = 0, s = 0; this.add(b, 0.24, 0.38 * v, 0.05, t => { const x = noise(); l += (x - l) * 0.4; s += (l - s) * 0.12; return (l - s) * 0.75 * Math.exp(-t * 21) + 0.75 * Math.sin(TAU * (188 + 60 * Math.exp(-t * 50)) * t) * Math.exp(-t * 22); }); }
  clap(b, v = 1) { let l = 0, h = 0; this.add(b, 0.3, 0.55 * v, -0.1, t => { l += (noise() - l) * 0.34; h += (l - h) * 0.12; const e = t < 0.033 ? Math.exp(-(t % 0.011) * 260) : Math.exp(-(t - 0.033) * 20); return (l - h) * e; }); }
  hat(b, v = 1, open = false) { let l = 0, h = 0; this.add(b, open ? 0.12 : 0.045, 0.17 * v, 0.3, t => { l += (noise() - l) * 0.55; h += (l - h) * 0.45; return (l - h) * Math.min(1, t * 1500) * Math.exp(-t * (open ? 32 : 95)); }); }
  sleigh(b, v = 1) { const f = [3920, 4870, 5710, 6630]; this.add(b, 0.2, 0.022 * v, -0.45, t => { let s = 0; for (const q of f) s += Math.sin(TAU * q * t); return s * Math.min(1, t * 250) * Math.exp(-t * 20); }); }
  bell(b, m, v = 1, pan = 0.35) { const f = hz(m); this.add(b, 1.4, 0.12 * v, pan, t => Math.min(1, t * 900) * (Math.sin(TAU * f * t) * Math.exp(-t * 3.4) + 0.4 * Math.sin(TAU * f * 2.756 * t) * Math.exp(-t * 7) + 0.16 * Math.sin(TAU * f * 5.4 * t) * Math.exp(-t * 14))); }
  brass(b, m, len, v = 1) { const hold = len * this.spb; for (const d of [-0.09, 0, 0.08]) { const f = hz(m + d); let p = 0, lp = 0; this.add(b, hold + 0.08, 0.085 * v, d * 5, t => { p = (p + f / SR) % 1; const cut = 0.06 + 0.3 * Math.min(1, t * 28) * Math.exp(-t * 3); lp += (p * 2 - 1 - lp) * cut; return lp * Math.min(1, t * 90) * (t > hold ? Math.exp(-(t - hold) * 45) : 1); }); } }
  sub(b, m, len, v = 1) { const f = hz(m), hold = len * this.spb; this.add(b, hold, 0.34 * v, 0, t => Math.tanh(1.5 * Math.sin(TAU * f * t)) * Math.min(1, t * 120) * Math.min(1, (hold - t) * 60)); }
  /** a hand drum, m: how high */
  tom(b, m, v = 1, pan = 0) { let p = 0; const f = hz(m); this.add(b, 0.22, 0.34 * v, pan, t => { p += f * (1 + 0.5 * Math.exp(-t * 60)) / SR; return Math.sin(TAU * p) * Math.min(1, t * 900) * Math.exp(-t * 17); }); }
  /** a cork out of a bottle: a round note that jumps up */
  pop(b, v = 1, from = 330, to = 880, len = 0.13) { let p = 0; this.add(b, len, 0.42 * v, 0, t => { const u = t / len; p += (from + (to - from) * u * u) / SR; return (Math.sin(TAU * p) + 0.22 * Math.sin(TAU * 2 * p)) * Math.min(1, t * 700) * Math.pow(1 - u, 0.7); }); }
  crash(b, v = 1) { let l = 0, h = 0; this.add(b, 1, 0.13 * v, 0.1, t => { l += (noise() - l) * 0.45; h += (l - h) * 0.3; return (l - h) * Math.min(1, t * 400) * Math.exp(-t * 5); }); }
  put(beat, st, vol = 1) { const at = Math.round(beat * this.spb * SR), n = st[0].length, f = TAIL * SR; for (let i = 0; i < n; i++) { const k = at + i; if (k < 0 || k >= this.n) continue; const e = Math.min(1, i / (f / 4), (n - i) / f) * vol; this.c[0][k] += st[0][i] * e; this.c[1][k] += st[1][i] * e; } }
  /** everything so far breathes with the kick drum */
  duck(beats, deep = 0.45) { const hits = beats.map(b => b * this.spb).sort((a, b) => a - b); let j = 0; for (let i = 0; i < this.n; i++) { const t = i / SR; while (j + 1 < hits.length && hits[j + 1] <= t) j++; const d = t - hits[j]; if (d >= 0 && d < 0.24) { const g = 1 - deep * (1 - d / 0.24) * Math.min(1, d * 300); this.c[0][i] *= g; this.c[1][i] *= g; } } }
  /** take the rumble out from under a tune, so that the kick drum has the bottom to itself */
  thin(f = 85) { const a = Math.exp(-TAU * f / SR); for (const c of this.c) { let x1 = 0, y1 = 0, x2 = 0, y2 = 0; for (let i = 0; i < this.n; i++) { const x = c[i], y = a * (y1 + x - x1); x1 = x; y1 = y; const z = a * (y2 + y - x2); x2 = y; y2 = z; c[i] = z; } } }
  level(vol) { for (const c of this.c) for (let i = 0; i < this.n; i++) c[i] *= vol; }
  over(m, vol = 1) { for (let k = 0; k < 2; k++) for (let i = 0; i < this.n; i++) this.c[k][i] += m.c[k][i] * vol; }
  save(id, gain, rate = '128k') { const pcm = Buffer.alloc(this.n * 4); for (let i = 0; i < this.n; i++) for (let k = 0; k < 2; k++) pcm.writeInt16LE(Math.round(Math.tanh(this.c[k][i] * gain) * 32000), i * 4 + k * 2); ff(['-y', '-f', 's16le', '-ar', String(SR), '-ac', '2', '-i', '-', '-c:a', 'aac', '-b:a', rate, '-movflags', '+faststart', join(OUT, id + '.m4a')], pcm); console.log(id, (this.n / SR).toFixed(2) + 's'); }
}
const FEEL = { // over two bars, in beats: kick, snare and clap together, hand drums between, swing
  bap: { k: [0, 0.75, 2.5, 4, 4.75, 5.75, 6.5], s: [1, 3, 5, 7], g: [2.75, 5.25, 7.75], swing: 0.1 },
  march: { k: [0, 0.75, 1.5, 2.5, 4, 4.75, 5.5, 6.5], s: [1, 3, 5, 7], g: [1.75, 3.5, 3.75, 5.75, 7.25, 7.5, 7.75], swing: 0 },
  break: { k: [0, 0.5, 2.5, 2.75, 4, 4.5, 6.25, 6.5], s: [1, 3, 5, 7], g: [1.75, 2.25, 3.75, 5.75, 6.75, 7.75], swing: 0 },
  creep: { k: [0, 1.5, 2, 2.75, 4, 5.5, 6, 6.75], s: [1, 3, 5, 7], g: [3.75, 7.5], swing: 0 },
  step: { k: [0, 1.5, 2.5, 4, 5.75, 6.5], s: [1, 3, 5, 7], g: [0.75, 2.75, 3.75, 6.25, 7.75], swing: 0.04 },
  floor: { k: [0, 1, 2, 3, 4, 5, 6, 7], s: [1, 3, 5, 7], g: [3.75, 6.75, 7.75], swing: 0 },
  soft: { k: [0, 1.75, 2.5, 4, 5.5, 6.5], s: [1, 3, 5, 7] },
};

// ---------- the rappers' voices: a plain reading voice, one word at a time, run through a talk box ----------
const VOICE = { nana: { v: 'slt', rate: 0.9, oct: 0, dry: 0.75 }, captain: { v: 'rms', rate: 1, oct: -12, dry: 0.7 }, drift: { v: 'kal16', rate: 0.78, oct: -12, dry: 0.6 }, sprouts: { v: 'slt', rate: 1.2, oct: 0, dry: 0.5, trio: true }, rewind: { v: 'awb', rate: 1.08, oct: -12, dry: 0.65 }, red: { v: 'rms', rate: 0.8, oct: -12, dry: 0.7 } };
const spoken = new Map();
function word(who, w) {
  const k = who + w; let s = spoken.get(k); if (s) return s; const o = VOICE[who]; const text = w.toLowerCase().replace(/'/g, '’').replace(/[^a-z’ ]/g, '');
  s = floats(ff(['-f', 'lavfi', '-i', `flite=text=${text}:voice=${o.v}`, '-af', `aresample=${SR},rubberband=pitch=${o.rate}:formant=shifted`, '-ac', '1', '-f', 'f32le', '-']));
  let a = 0, b = s.length - 1, top = 0; for (const x of s) top = Math.max(top, Math.abs(x)); while (a < b && Math.abs(s[a]) < top * 0.06) a++; while (b > a && Math.abs(s[b]) < top * 0.05) b--; s = s.slice(Math.max(0, a - 200), b + 200).map(x => x / top);
  spoken.set(k, s); return s;
}
/** where the vowel starts, which is what sounds like the beat */
function vowel(s) { const h = 441; let best = 0, prev = 0, top = 0; const e = []; for (let i = 0; i + h < s.length; i += h) { let q = 0, l = 0; for (let j = 0; j < h; j++) { l += (s[i + j] - l) * 0.12; q += l * l; } e.push(Math.sqrt(q / h)); top = Math.max(top, e[e.length - 1]); } for (let i = 0; i < e.length; i++) if (e[i] > top * 0.45) { best = i; break; } return best * h; }
/** a two-pole band filter */
const band = (f, q) => { const w = TAU * f / SR, a = Math.sin(w) / (2 * q), n = 1 + a, b0 = a / n, a1 = -2 * Math.cos(w) / n, a2 = (1 - a) / n; let x1 = 0, x2 = 0, y1 = 0, y2 = 0; return x => { const y = b0 * (x - x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; }; };
function talkbox(s, notes) {
  const n = s.length + 2000, out = new Float32Array(n), ph = notes.map((_, i) => i * 0.37), car = new Float32Array(n); for (let i = 0; i < n; i++) { let c = 0; notes.forEach((m, k) => { ph[k] = (ph[k] + hz(m) / SR) % 1; c += ph[k] * 2 - 1; }); car[i] = c / notes.length + noise() * 0.03; }
  for (let b = 0; b < 20; b++) { const f = 130 * Math.pow(60, b / 19), A = band(f, 5), A2 = band(f, 5), B = band(f, 5), B2 = band(f, 5); let e = 0; for (let i = 0; i < n; i++) { const x = Math.abs(A2(A(s[i] || 0))); e += (x - e) * (x > e ? 0.02 : 0.004); out[i] += B2(B(car[i])) * e * (1 + b * 0.16); } }
  let top = 0; for (const x of out) top = Math.max(top, Math.abs(x)); for (let i = 0; i < n; i++) out[i] /= top || 1; return out;
}
function say(m, who, w, beat, room, plan, step = 0, vol = 1) {
  const o = VOICE[who]; let s = word(who, w); const most = Math.round(room * m.spb * SR * 1.02); if (s.length > most) { const k = Math.min(1.9, s.length / most); s = floats(ff(['-f', 'f32le', '-ar', String(SR), '-ac', '1', '-i', '-', '-af', `rubberband=tempo=${k}`, '-f', 'f32le', '-'], Buffer.from(s.buffer, s.byteOffset, s.byteLength))).slice(0, most + 3000); }
  const scale = plan.minor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9], root = plan.key + o.oct, m0 = root + scale[step % 5], notes = o.trio ? [m0 + 12, m0 + 16, m0 + 19] : [m0, m0 + 12.06, m0 + 7], box = talkbox(s, notes), pre = Math.min(vowel(s), 0.09 * SR);
  const at = beat - pre / SR / m.spb; m.add(at, box.length / SR, 0.5 * vol, 0, (_, i) => box[i]); m.add(at, s.length / SR, 0.62 * o.dry * vol, 0, (_, i) => s[i]); m.add(at + 0.5, s.length / SR, 0.09 * vol, 0.7, (_, i) => box[i] || 0); m.add(at + 0.75, s.length / SR, 0.06 * vol, -0.7, (_, i) => box[i] || 0);
}

// ---------- a round ----------
function round(r, no, pick) {
  const plan = PLANS[r.id][pick || PICK[r.id]], name = pick ? '_' + pick : '', f = FEEL[plan.feel], song = new Mix(r.bpm, BEATS), hype = new Mix(r.bpm, BEATS), drums = new Mix(r.bpm, BEATS), voice = new Mix(r.bpm, BEATS), kicks = [], root = plan.key % 12 + 24 + (plan.key % 12 < 4 ? 12 : 0), tonic = plan.key + (plan.key < 56 ? 24 : 12), show = shown(r);
  // the tune: full in the dance break, and stepping back while the rapper talks over it
  plan.bars.forEach((k, i) => { const dance = i === 7 || i === 8, talk = !dance && i > 0 && i < 15 && r.lines.some((_, k) => lineAt(r, k) === i * 8); song.put(i * 8, bars(plan, k, r.bpm), dance ? 1.3 : talk ? 0.8 : 1.05); });
  const sw = b => { const w = Math.floor(b), q = b - w; return q === 0.5 || q === 0.25 || q === 0.75 ? b + f.swing * (q === 0.5 ? 1 : 0.6) : b; }, hit = (b, v) => { drums.kick(b, v, root); kicks.push(b); }, back = (b, v = 1) => { drums.snare(b, 1.05 * v); drums.clap(b, 0.75 * v); };
  for (let i = 0; i < 16; i++) {
    const b = i * 8, dance = i === 7 || i === 8, fill = i === 6 || i === 8 || i === 14;
    if (i === 0) { [0, 1, 2, 3].forEach(k => { drums.hat(k, 1.4); drums.hat(k + 0.5, 0.8); }); [4, 5, 6, 7].forEach(k => { drums.clap(k, 0.9); hit(k, 0.9); drums.hat(k + 0.5, 1); }); if (show) say(voice, r.id, 'listen', 5, 2, plan, 0, 0.9); continue; }
    if (i === 15) { drums.crash(b); for (const k of [0, 1, 2, 3]) hit(b + k, 1); back(b + 1); back(b + 3); drums.snare(b + 4, 1.2); hit(b + 4, 1.2); drums.crash(b + 4, 1.2); [0, 4, 7, 12].forEach((s, k) => song.bell(b + 4 + k * 0.25, tonic + (plan.minor && s === 4 ? 3 : s), 1)); continue; }
    for (const k of f.k) if (!(fill && k >= 6)) hit(b + sw(k), k % 1 ? 0.85 : 1.1);
    for (const k of f.s) if (!(fill && k >= 6)) back(b + k); for (const k of f.g) if (!(fill && k >= 6)) drums.tom(b + sw(k), tonic - (k % 2 > 1 ? 12 : 5), 0.5, k % 2 > 1 ? 0.4 : -0.4);
    for (let k = 0; k < 8; k += 0.5) { const q = k % 1; drums.hat(b + sw(k), q ? 1.1 : 0.6, (dance || plan.feel === 'floor') && q === 0.5); }
    if (fill) { [6, 6.5, 7, 7.25, 7.5, 7.75].forEach((k, j) => drums.tom(b + k, tonic - 12 - [0, 0, 3, 5, 7, 12][j], 1 + j * 0.1, 0.5 - j * 0.2)); }
    if (i === 1 || i === 7 || i === 9) drums.crash(b, 1.1);
    if (dance && !fill) for (const [k, n] of [[3.5, 7], [3.75, 12], [7, 7], [7.25, 0]]) drums.tom(b + k, tonic - 12 + n, 0.9, n ? 0.3 : -0.3);
  }
  // the rapper; and, before a line of your own, two bells
  r.lines.forEach((l, i) => { const at = lineAt(r, i); l.notes.forEach((n, k) => { const next = k + 1 < l.notes.length ? l.notes[k + 1].t : Math.min(8, n.t + 1.4); say(voice, r.id, n.w, at + n.t, Math.min(1.5, next - n.t), plan, [0, 2, 3, 1][n.p] + (k % 3 === 2 ? 1 : 0), 0.9); }); if (l.free) { drums.bell(at - 0.5, tonic + 7, 0.7); drums.bell(at - 0.25, tonic + 12, 0.7); } });
  // ready, three, two, one: before each go at a line that was shown, and before each half of a live round
  counts(r).forEach(b => ['ready', 'three', 'two', 'one'].forEach((w, k) => { say(voice, r.id, w, b - 4 + k, 1, plan, [0, 1, 2, 3][k], 1.1); if (k) drums.pop(b - 4 + k, 0.8, 500, 620, 0.09); }));
  // what a room on form adds: a crowd's claps, sleigh bells, a low end and, in the break, brass and a bell tune
  const sc = plan.minor ? [0, 3, 5, 7, 10, 12] : [0, 2, 4, 7, 9, 12];
  for (let i = 1; i < 15; i++) { const b = i * 8, dance = i === 7 || i === 8; for (let k = 0; k < 8; k++) { hype.sleigh(b + k + 0.5, 1.3); if (k % 2) hype.clap(b + k, 0.8); }
    hype.sub(b, root, 0.45, 0.6); hype.sub(b + 4, root, 0.45, 0.6);
    if (dance) for (let k = 0; k < 16; k++) hype.bell(b + k * 0.5, tonic + sc[[0, 3, 5, 3, 1, 3, 4, 3][k % 8]], 0.4, k % 2 ? 0.6 : -0.6); [0, 7, 12].forEach(s => { if (i % 2 === 0) hype.brass(b + 7.5, plan.key + 12 + s, 0.4, 0.6); }); }
  song.thin(); song.duck(kicks, 0.5); hype.duck(kicks, 0.3); song.over(drums, 1.0); song.over(voice, 0.85); song.save(`E${no}_wrap_${r.id}${name}`, 1); hype.save(`E${no}_wraphype_${r.id}${name}`, 0.95, '96k');
}
/** the sound check: a count, then sixteen claps to tap along with, over the music box */
function check() {
  const m = new Mix(96, 28), d = new Mix(96, 28); m.put(4, piece(cut('Q1_lobby', 0, 0, true), 96, 8), 0.5); m.put(12, piece(cut('Q1_lobby', 4, 0, true), 96, 8), 0.5); for (let k = 0; k < 4; k++) d.hat(k, 1.6);
  for (let k = 4; k < 20; k++) { d.clap(k, 1.5); d.kick(k, 0.8, 31); } d.crash(20); [0, 4, 7, 12].forEach((s, k) => d.bell(20 + k * 0.25, 67 + s, 1)); m.over(d); m.save('E0_wrap_check', 1.05);
}
/** the start screen, the lobby and the end: a loop of the best bits of every round, no rapping */
function theme() {
  const bpm = 104, l = [cut('G1_menu', 16, 5), cut('G1_menu', 18, 5), cut('Q1_lobby', 0, 0, true), cut('Q1_lobby', 4, 0, true), cut('V9_champions_play', 16), cut('V9_champions_play', 18), cut('T1_tree_theme', 8), cut('T1_tree_theme', 10), cut('R2_pudding_play', 8, -5), cut('R2_pudding_play', 10, -5), cut('U1_ice_theme', 8), cut('U1_ice_theme', 10), cut('J1_musicbox', 8, 5), cut('J1_musicbox', 10, 5), cut('Q1_lobby', 16, 0, true), cut('Q1_lobby', 20, 0, true)];
  const m = new Mix(bpm, 128), d = new Mix(bpm, 128), kicks = []; l.forEach((c, i) => { m.put(i * 8, piece(c, bpm, 8), 1); for (const k of FEEL.soft.k) { d.kick(i * 8 + k, 0.8, 31); kicks.push(i * 8 + k); } for (const k of FEEL.soft.s) d.snare(i * 8 + k, 0.8); for (let k = 0; k < 8; k += 0.5) { d.hat(i * 8 + k + (k % 1 ? 0.1 : 0), 0.7); if (k % 1) d.sleigh(i * 8 + k, 0.8); } if (i % 4 === 3) [[7, 67], [7.25, 64], [7.5, 60], [7.75, 55]].forEach(([k, n]) => d.tom(i * 8 + k, n - 12, 0.9)); if (i % 4 === 0) d.crash(i * 8, 0.8); });
  m.duck(kicks, 0.35); m.over(d, 0.8); m.save('E7_wrap_theme', 1.0);
}
/** the four pads, and paper */
function pads() {
  const one = (id, len, f) => { const m = new Mix(60, len); f(m); m.save(id, 1.2, '96k'); };
  one('I1_wrap_bell', 0.7, m => { m.bell(0, 79, 5, 0); m.bell(0, 91, 2, 0); }); one('I2_wrap_ho', 0.4, m => { const s = word('red', 'ho'), v = vowel(s); m.add(0, 0.38, 1, 0, (_, i) => s[i + Math.max(0, v - 700)] || 0); m.kick(0, 0.7, 36); }); one('I3_wrap_clap', 0.35, m => { m.clap(0, 2); m.snare(0, 0.5); }); one('I4_wrap_pop', 0.25, m => { m.pop(0, 1.9); }); one('I5_wrap_slide', 0.3, m => { m.pop(0, 1.5, 300, 560, 0.24); });
}
const only = process.argv.slice(2), want = k => !only.length || only.includes(k);
if (want('pads')) pads(); if (want('check')) check(); if (want('theme')) theme(); ROUNDS.forEach((r, i) => { if (want(r.id)) round(r, i + 1); only.filter(k => k.startsWith(r.id + ':')).forEach(k => round(r, i + 1, k.split(':')[1])); });
