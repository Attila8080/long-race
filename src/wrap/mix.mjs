// Mixes Wrap Stars' music out of every other game's tunes: a bar or two of each, brought to one speed and one key, over new drums, with the rappers' voices on top.
//   node src/wrap/mix.mjs            writes all of audio/E*_wrap*.m4a (needs an ffmpeg with librubberband and libflite)
//   node src/wrap/mix.mjs nana red   just those rounds; also: check, theme, pads
// The rappers' words and their times come from rounds.ts. A round is two files that play together: the song, and what is added when the room is on form.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';
import { transform } from 'esbuild';
const HERE = dirname(fileURLToPath(import.meta.url)), OUT = join(HERE, '../../audio'), SR = 44100, TAU = Math.PI * 2;
const { ROUNDS, BEATS, IN, CALL, ANSWER, BREAK, lineAt } = await import('data:text/javascript,' + encodeURIComponent((await transform(readFileSync(join(HERE, 'rounds.ts'), 'utf8'), { loader: 'ts' })).code));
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
// sixteen lots of two bars: the way in, three lines (call and answer), four bars of dancing, three lines, the way out
const PLAN = {
  nana: { key: 55, minor: false, feel: 'bap', cuts: [cut('J1_musicbox', 4, 5), cut('Q1_lobby', 0, 0, true), cut('Q1_lobby', 4, 0, true), cut('U1_ice_theme', 0), cut('U1_ice_theme', 2), cut('F2_robin_play', 8, 5), cut('F2_robin_play', 10, 5), cut('Q1_lobby', 16, 0, true), cut('Q1_lobby', 20, 0, true), cut('V9_champions_play', 8), cut('V9_champions_play', 10), cut('Q2_think', 8, -5), cut('Q2_think', 10, -5), cut('T2_tree_climb', 8, -5), cut('T2_tree_climb', 10, -5), cut('Q1_lobby', 28, 0, true)] },
  captain: { key: 55, minor: true, feel: 'march', cuts: [cut('W3_shop_final', 0, 5), cut('P3_paper_final', 8), cut('P3_paper_final', 10), cut('R2_tinsel_play', 8), cut('R2_tinsel_play', 10), cut('T8_final', 16), cut('T8_final', 18), cut('W3_shop_final', 16, 5), cut('W3_shop_final', 18, 5), cut('P1_paper_theme', 8), cut('P1_paper_theme', 10), cut('F3_robin_final', 16, 5), cut('F3_robin_final', 18, 5), cut('V4_champions_duel', 8, 5), cut('V4_champions_duel', 10, 5), cut('P3_paper_final', 22)] },
  drift: { key: 62, minor: false, feel: 'break', cuts: [cut('K2_snap_play', 0), cut('G1_menu', 8), cut('G1_menu', 10), cut('W2_shop_play', 8), cut('W2_shop_play', 10), cut('J1_musicbox', 16), cut('J1_musicbox', 18), cut('G1_menu', 16), cut('G1_menu', 18), cut('K2_snap_play', 8), cut('K2_snap_play', 10), cut('T7_think', 8, -1), cut('T7_think', 10, -1), cut('O1_buzz_theme', 8), cut('O1_buzz_theme', 10), cut('K2_snap_play', 20)] },
  sprouts: { key: 60, minor: false, feel: 'soul', cuts: [cut('R2_pudding_play', 0), cut('J3_jazz', 8, -1), cut('J3_jazz', 10, -1), cut('R2_pudding_play', 8), cut('R2_pudding_play', 10), cut('V7_mince_play', 8, 2), cut('V7_mince_play', 10, 2), cut('J3_jazz', 16, -1), cut('J3_jazz', 18, -1), cut('J4_folk', 8, 2), cut('J4_folk', 10, 2), cut('W2_getaway_run', 4), cut('W2_getaway_run', 6), cut('N2_stocking_play', 8, 5), cut('N2_stocking_play', 10, 5), cut('R2_pudding_play', 22)] },
  rewind: { key: 64, minor: true, feel: 'step', rev: true, cuts: [cut('P2_paper_play', 0), cut('P2_paper_play', 8), cut('P2_paper_play', 10), cut('U2_ice_cross', 8), cut('U2_ice_cross', 10), cut('V6_mince_theme', 8, 1), cut('V6_mince_theme', 10, 1), cut('U3_ice_last', 8), cut('U3_ice_last', 10), cut('V1_manor_theme', 8, 4), cut('V1_manor_theme', 10, 4), cut('R3_tinsel_final', 8), cut('R3_tinsel_final', 10), cut('V8_mince_final', 8, 2), cut('V8_mince_final', 10, 2), cut('P2_paper_play', 30)] },
  red: { key: 55, minor: false, feel: 'floor', cuts: [cut('R1_tinsel_theme', 0), cut('T1_tree_theme', 8), cut('R1_tinsel_theme', 8), cut('W1_getaway_theme', 8), cut('N1_stocking_theme', 8), cut('W1_shop_theme', 8, 2), cut('K1_snap_theme', 8, 2), cut('V5_champions_win', 16, 4), cut('Q3_results', 8), cut('O1_buzz_theme', 16), cut('R1_pudding_theme', 12), cut('V3_champions_theme', 16, 4), cut('F3_robin_final', 8, 2), cut('T3_tree_final', 8, 2), cut('W3_getaway_dash', 8, -5), cut('T1_tree_theme', 28)] },
};
// the way out of the last round runs through the ones that didn't fit anywhere else, a beat or two at a time
const FAST = ['F1_robin_theme', 'Q4_victory', 'T6_house', 'K3_snap_final', 'N3_stocking_final', 'O2_buzz_race', 'R3_pudding_last', 'V3_champions_theme'];

/** a cut at our speed and in our key, stereo, all brought to one loudness; a little longer than asked, to melt into the next */
const TAIL = 0.06;
function piece(c, bpm, beats) {
  const [own, first = 0] = TUNES[c.id], theirs = beats * (c.half ? 2 : 1), len = (theirs * 60) / own, tempo = len / ((beats * 60) / bpm), from = first + (c.bar * 4 * 60) / own;
  const lead = Math.min(from, 0.5), raw = floats(ff(['-ss', String(from - lead), '-t', String(len + lead + 1), '-i', join(OUT, c.id + '.m4a'), '-af', `aresample=${SR},rubberband=tempo=${tempo}:pitch=${Math.pow(2, c.semi / 12)}:pitchq=quality`, '-ac', '2', '-f', 'f32le', '-']));
  const skip = Math.round((lead / tempo) * SR), n = Math.round(((beats * 60) / bpm + TAIL) * SR), out = [new Float32Array(n), new Float32Array(n)]; let sum = 0;
  for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) { const s = raw[(i + skip) * 2 + k] || 0; out[k][i] = s; sum += s * s; }
  const g = 0.115 / Math.sqrt(sum / n / 2 + 1e-9); for (const o of out) for (let i = 0; i < n; i++) o[i] *= g; return out;
}

// ---------- drums, bells and records ----------
class Mix {
  constructor(bpm, beats) { this.spb = 60 / bpm; this.n = Math.ceil(beats * this.spb * SR); this.c = [new Float32Array(this.n), new Float32Array(this.n)]; }
  add(beat, len, vol, pan, voice) { const at = Math.round(beat * this.spb * SR), n = Math.round(len * SR), l = Math.cos((pan + 1) * Math.PI / 4) * vol, r = Math.sin((pan + 1) * Math.PI / 4) * vol; for (let i = 0; i < n; i++) { const k = at + i; if (k < 0 || k >= this.n) continue; const s = voice(i / SR, i) * Math.min(1, (n - i) / 300); this.c[0][k] += s * l; this.c[1][k] += s * r; } }
  kick(b, v = 1, note = 31) { let p = 0; const f = hz(note); this.add(b, 0.42, 0.62 * v, 0, t => { p += (f + 150 * Math.exp(-t * 42) + 40 * Math.exp(-t * 9)) / SR; return Math.tanh(1.7 * Math.sin(TAU * p)) * Math.exp(-t * 7.5) + 0.25 * noise() * Math.exp(-t * 400); }); }
  snare(b, v = 1) { let l = 0; this.add(b, 0.26, 0.36 * v, 0.05, t => { const x = noise(); l += (x - l) * 0.55; return (x - l) * 0.8 * Math.exp(-t * 17) + 0.7 * Math.sin(TAU * (188 + 60 * Math.exp(-t * 50)) * t) * Math.exp(-t * 26); }); }
  clap(b, v = 1) { let l = 0, h = 0; this.add(b, 0.3, 0.55 * v, -0.1, t => { l += (noise() - l) * 0.34; h += (l - h) * 0.12; const e = t < 0.033 ? Math.exp(-(t % 0.011) * 260) : Math.exp(-(t - 0.033) * 20); return (l - h) * e; }); }
  hat(b, v = 1, open = false) { let h = 0, q = 0; this.add(b, open ? 0.2 : 0.06, 0.1 * v, 0.3, t => { const x = noise(), y = x - h; h = x; const z = y - q; q = y; return z * Math.exp(-t * (open ? 14 : 75)); }); }
  sleigh(b, v = 1) { const f = [3920, 4870, 5710, 6630]; this.add(b, 0.2, 0.022 * v, -0.45, t => { let s = 0; for (const q of f) s += Math.sin(TAU * q * t); return s * Math.min(1, t * 250) * Math.exp(-t * 20); }); }
  bell(b, m, v = 1, pan = 0.35) { const f = hz(m); this.add(b, 1.4, 0.12 * v, pan, t => Math.min(1, t * 900) * (Math.sin(TAU * f * t) * Math.exp(-t * 3.4) + 0.4 * Math.sin(TAU * f * 2.756 * t) * Math.exp(-t * 7) + 0.16 * Math.sin(TAU * f * 5.4 * t) * Math.exp(-t * 14))); }
  brass(b, m, len, v = 1) { const hold = len * this.spb; for (const d of [-0.09, 0, 0.08]) { const f = hz(m + d); let p = 0, lp = 0; this.add(b, hold + 0.08, 0.085 * v, d * 5, t => { p = (p + f / SR) % 1; const cut = 0.06 + 0.3 * Math.min(1, t * 28) * Math.exp(-t * 3); lp += (p * 2 - 1 - lp) * cut; return lp * Math.min(1, t * 90) * (t > hold ? Math.exp(-(t - hold) * 45) : 1); }); } }
  sub(b, m, len, v = 1) { const f = hz(m), hold = len * this.spb; this.add(b, hold, 0.34 * v, 0, t => Math.tanh(1.5 * Math.sin(TAU * f * t)) * Math.min(1, t * 120) * Math.min(1, (hold - t) * 60)); }
  /** a record pushed and pulled. up: which way it goes */
  scratch(b, len, v = 1, up = true) { const n = len * this.spb; let p = 0, l = 0, r = 0; this.add(b, n, 0.4 * v, up ? 0.35 : -0.35, t => { const u = t / n, sp = Math.sin(Math.PI * u) * (up ? 1 + u : 2 - u); p += (260 + 1500 * sp) / SR; const x = (p % 1) * 2 - 1; l += (x + noise() * 0.5 - l) * (0.12 + 0.3 * sp); r += (l - r) * 0.05; return (l - r) * Math.sin(Math.PI * u); }); }
  rise(b, beats, v = 1) { let l = 0; const n = beats * this.spb; this.add(b, n, 0.16 * v, 0, t => { const u = t / n; l += (noise() - l) * (0.02 + 0.5 * u * u); return l * u * u * 2; }); }
  crash(b, v = 1) { let h = 0; this.add(b, 1.6, 0.13 * v, 0.1, t => { const x = noise(), y = x - h; h = x; return y * Math.exp(-t * 2.8); }); }
  put(beat, st, vol = 1, back = false) { const at = Math.round(beat * this.spb * SR), n = st[0].length, f = TAIL * SR; for (let i = 0; i < n; i++) { const k = at + i; if (k < 0 || k >= this.n) continue; const e = Math.min(1, i / (f / 4), (n - i) / f) * vol, j = back ? n - 1 - i : i; this.c[0][k] += st[0][j] * e; this.c[1][k] += st[1][j] * e; } }
  /** everything so far breathes with the kick drum */
  duck(beats, deep = 0.45) { const hits = beats.map(b => b * this.spb).sort((a, b) => a - b); let j = 0; for (let i = 0; i < this.n; i++) { const t = i / SR; while (j + 1 < hits.length && hits[j + 1] <= t) j++; const d = t - hits[j]; if (d >= 0 && d < 0.24) { const g = 1 - deep * (1 - d / 0.24) * Math.min(1, d * 300); this.c[0][i] *= g; this.c[1][i] *= g; } } }
  level(vol) { for (const c of this.c) for (let i = 0; i < this.n; i++) c[i] *= vol; }
  over(m, vol = 1) { for (let k = 0; k < 2; k++) for (let i = 0; i < this.n; i++) this.c[k][i] += m.c[k][i] * vol; }
  save(id, gain, rate = '128k') { const pcm = Buffer.alloc(this.n * 4); for (let i = 0; i < this.n; i++) for (let k = 0; k < 2; k++) pcm.writeInt16LE(Math.round(Math.tanh(this.c[k][i] * gain) * 32000), i * 4 + k * 2); ff(['-y', '-f', 's16le', '-ar', String(SR), '-ac', '2', '-i', '-', '-c:a', 'aac', '-b:a', rate, '-movflags', '+faststart', join(OUT, id + '.m4a')], pcm); console.log(id, (this.n / SR).toFixed(2) + 's'); }
}
const FEEL = { // kick, snare and hat over two bars: beats
  bap: { k: [0, 1.75, 2.5, 4, 5.5, 6.5], s: [1, 3, 5, 7], h: 0.5, swing: 0.1 }, march: { k: [0, 2, 4, 5.5, 6], s: [1, 3, 3.5, 5, 6.75, 7, 7.25, 7.5], h: 1, swing: 0 }, break: { k: [0, 0.5, 2.5, 4, 4.5, 6.25, 6.5], s: [1, 3, 3.75, 5, 7], h: 0.5, swing: 0 },
  soul: { k: [0, 1.5, 2, 4, 5.5, 6], s: [1, 3, 5, 7], h: 0.5, swing: 0.12 }, step: { k: [0, 1.5, 3, 4, 5.5, 7], s: [2, 6], h: 0.5, swing: 0 }, floor: { k: [0, 1, 2, 3, 4, 5, 6, 7], s: [1, 3, 5, 7], h: 0.5, swing: 0 },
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
  const n = s.length + 2000, out = new Float32Array(n), ph = notes.map((_, i) => i * 0.37), car = new Float32Array(n); for (let i = 0; i < n; i++) { let c = 0; notes.forEach((m, k) => { ph[k] = (ph[k] + hz(m) / SR) % 1; c += ph[k] * 2 - 1; }); car[i] = c / notes.length + noise() * 0.12; }
  for (let b = 0; b < 20; b++) { const f = 130 * Math.pow(60, b / 19), A = band(f, 5), A2 = band(f, 5), B = band(f, 5), B2 = band(f, 5); let e = 0; for (let i = 0; i < n; i++) { const x = Math.abs(A2(A(s[i] || 0))); e += (x - e) * (x > e ? 0.02 : 0.004); out[i] += B2(B(car[i])) * e * (1 + b * 0.16); } }
  let top = 0; for (const x of out) top = Math.max(top, Math.abs(x)); for (let i = 0; i < n; i++) out[i] /= top || 1; return out;
}
function say(m, who, w, beat, room, plan, step = 0, vol = 1) {
  const o = VOICE[who]; let s = word(who, w); const most = Math.round(room * m.spb * SR * 1.02); if (s.length > most) { const k = Math.min(1.9, s.length / most); s = floats(ff(['-f', 'f32le', '-ar', String(SR), '-ac', '1', '-i', '-', '-af', `rubberband=tempo=${k}`, '-f', 'f32le', '-'], Buffer.from(s.buffer, s.byteOffset, s.byteLength))).slice(0, most + 3000); }
  const scale = plan.minor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9], root = plan.key + o.oct, m0 = root + scale[step % 5], notes = o.trio ? [m0 + 12, m0 + 16, m0 + 19] : [m0, m0 + 12.06, m0 + 7], box = talkbox(s, notes), pre = Math.min(vowel(s), 0.09 * SR);
  const at = beat - pre / SR / m.spb; m.add(at, box.length / SR, 0.5 * vol, 0, (_, i) => box[i]); m.add(at, s.length / SR, 0.62 * o.dry * vol, 0, (_, i) => s[i]); m.add(at + 0.5, s.length / SR, 0.09 * vol, 0.7, (_, i) => box[i] || 0); m.add(at + 0.75, s.length / SR, 0.06 * vol, -0.7, (_, i) => box[i] || 0);
}

// ---------- a round ----------
function round(r, no) {
  const plan = PLAN[r.id], f = FEEL[plan.feel], song = new Mix(r.bpm, BEATS), hype = new Mix(r.bpm, BEATS), drums = new Mix(r.bpm, BEATS), kicks = [], root = plan.key - 24, tonic = plan.key + 12, last = r.id === 'red';
  plan.cuts.forEach((c, i) => { if (last && i === 15) return; const turn = plan.rev && (i === 7 || i === 2 || i === 11); song.put(i * 8, piece(c, r.bpm, 8), i === 0 || i === 15 ? 1.05 : i === 7 || i === 8 ? 1.25 : i % 2 ? 0.7 : 0.98, turn); });
  if (last) FAST.forEach((id, i) => { const semi = { F1_robin_theme: 0, Q4_victory: 0, T6_house: 2, K3_snap_final: -5, N3_stocking_final: 2, O2_buzz_race: 2, R3_pudding_last: 0, V3_champions_theme: 4 }[id]; song.put(120 + i, piece(cut(id, 16, semi), r.bpm, 1), 1.1); drums.scratch(120 + i + 0.75, 0.25, 0.5, i % 2 === 0); });
  const sw = b => { const w = Math.floor(b), q = b - w; return q >= 0.45 && q <= 0.55 ? w + 0.5 + f.swing : b; };
  for (let i = 0; i < 16; i++) {
    const b = i * 8, dance = i === 7 || i === 8, fill = i === 6 || i === 8 || i === 14, start = i === 0, end = i === 15;
    if (start) { [0, 1, 2, 3].forEach(k => drums.hat(k, 1.4)); [4, 5, 6, 7].forEach(k => { drums.clap(k, 0.75); drums.kick(k, 0.7, root); kicks.push(k); }); drums.rise(4, 4); say(song, r.id, 'one', 4, 1, plan, 0, 0.8); say(song, r.id, 'two', 5, 1, plan, 1, 0.8); say(song, r.id, 'three', 6, 1, plan, 2, 0.8); say(song, r.id, 'yo', 7, 1, plan, 3, 0.9); continue; }
    if (end) { drums.crash(b); for (const k of [0, 1, 2, 3]) { drums.kick(b + k, 1, root); kicks.push(b + k); } drums.clap(b + 1); drums.clap(b + 3); drums.snare(b + 4, 1.1); drums.kick(b + 4, 1.1, root); drums.crash(b + 4, 1.2); kicks.push(b + 4); [0, 4, 7, 12].forEach((s, k) => song.bell(b + 4 + k * 0.25, tonic + (plan.minor && s === 4 ? 3 : s), 1)); continue; }
    for (const k of f.k) { if (fill && k >= 6) continue; drums.kick(b + sw(k), k % 1 ? 0.75 : 1, root); kicks.push(b + sw(k)); }
    for (const k of f.s) if (!(fill && k >= 6)) { if (k % 2 === 1 || k === 2 || k === 6) drums.snare(b + k, 1); else drums.snare(b + k, 0.4); }
    for (let k = 0; k < 8; k += f.h) drums.hat(b + sw(k), k % 1 ? 0.95 : 0.6, dance && k % 1 === 0.5);
    if (fill) { [6, 6.5, 7, 7.25, 7.5, 7.75].forEach((k, j) => drums.snare(b + k, 0.5 + j * 0.1)); drums.rise(b + 4, 4); }
    if (i === 1 || i === 7 || i === 9) drums.crash(b);
    if (dance) for (const [k, l, up] of [[3.5, 0.25, 1], [3.75, 0.25, 0], [7, 0.33, 1]]) if (!fill) drums.scratch(b + k, l, 0.8, !!up);
  }
  // the rapper; an open space before each answer, and a scratch that hands over
  r.lines.forEach((l, i) => { const at = lineAt(i); l.notes.forEach((n, k) => { const next = k + 1 < l.notes.length ? l.notes[k + 1].t : n.t + 1.4; say(song, r.id, n.w, at + n.t, Math.min(1.5, next - n.t), plan, [0, 2, 3, 1][n.p] + (k % 3 === 2 ? 1 : 0)); }); drums.scratch(at + 7.5, 0.25, 0.7, true); drums.scratch(at + 7.75, 0.25, 0.7, false); });
  // what a room on form adds: a crowd's claps, sleigh bells, brass and a bell tune
  const sc = plan.minor ? [0, 3, 5, 7, 10, 12] : [0, 2, 4, 7, 9, 12];
  for (let i = 1; i < 15; i++) { const b = i * 8, dance = i === 7 || i === 8, call = !dance && ((i < 7 && i % 2 === 1) || (i > 8 && i % 2 === 1));
    for (let k = 0; k < 8; k++) { hype.sleigh(b + k + 0.5, 1.3); if (k % 2) hype.clap(b + k, 0.8); }
    hype.sub(b, root, 0.45, 0.7); hype.sub(b + 1.5, root, 0.4, 0.55); hype.sub(b + 4, root, 0.45, 0.7); hype.sub(b + 5.5, root + 7, 0.4, 0.5);
    if (dance) { for (let k = 0; k < 16; k++) hype.bell(b + k * 0.5, tonic + sc[[0, 3, 5, 3, 1, 3, 4, 3][k % 8]], 0.5, k % 2 ? 0.6 : -0.6); [[0, 0.4], [1.5, 0.3], [3, 0.8], [4, 0.4], [5.5, 0.3]].forEach(([k, l]) => [0, 7, 12].forEach(s => hype.brass(b + k, plan.key + s, l, 1))); }
    else if (!call) { [[6.5, 0.25], [7, 0.6]].forEach(([k, l]) => [0, 7, 12].forEach(s => hype.brass(b + k, plan.key + s, l, 0.8))); } }
  song.duck(kicks); hype.duck(kicks, 0.3); song.over(drums, 0.92); song.save(`E${no}_wrap_${r.id}`, 1); hype.save(`E${no}_wraphype_${r.id}`, 0.95, '96k');
}
/** the sound check: a count, then sixteen claps to tap along with, over the music box */
function check() {
  const m = new Mix(96, 28), d = new Mix(96, 28); m.put(4, piece(cut('Q1_lobby', 0, 0, true), 96, 8), 0.5); m.put(12, piece(cut('Q1_lobby', 4, 0, true), 96, 8), 0.5); for (let k = 0; k < 4; k++) d.hat(k, 1.6);
  for (let k = 4; k < 20; k++) { d.clap(k, 1.5); d.kick(k, 0.8, 31); } d.crash(20); [0, 4, 7, 12].forEach((s, k) => d.bell(20 + k * 0.25, 67 + s, 1)); m.over(d); m.save('E0_wrap_check', 1.05);
}
/** the start screen, the lobby and the end: a loop of the best bits of every round, no rapping */
function theme() {
  const bpm = 104, l = [cut('G1_menu', 16, 5), cut('G1_menu', 18, 5), cut('Q1_lobby', 0, 0, true), cut('Q1_lobby', 4, 0, true), cut('V9_champions_play', 16), cut('V9_champions_play', 18), cut('T1_tree_theme', 8), cut('T1_tree_theme', 10), cut('R2_pudding_play', 8, -5), cut('R2_pudding_play', 10, -5), cut('U1_ice_theme', 8), cut('U1_ice_theme', 10), cut('J1_musicbox', 8, 5), cut('J1_musicbox', 10, 5), cut('Q1_lobby', 16, 0, true), cut('Q1_lobby', 20, 0, true)];
  const m = new Mix(bpm, 128), d = new Mix(bpm, 128), kicks = []; l.forEach((c, i) => { m.put(i * 8, piece(c, bpm, 8), 1); for (const k of FEEL.bap.k) { d.kick(i * 8 + k, 0.8, 31); kicks.push(i * 8 + k); } for (const k of FEEL.bap.s) d.snare(i * 8 + k, 0.8); for (let k = 0; k < 8; k += 0.5) { d.hat(i * 8 + k + (k % 1 ? 0.1 : 0), 0.7); if (k % 1) d.sleigh(i * 8 + k, 0.8); } if (i % 4 === 3) [[7, 1], [7.25, 0], [7.5, 1], [7.75, 0]].forEach(([k, u]) => d.scratch(i * 8 + k, 0.25, 0.7, !!u)); if (i % 4 === 0) d.crash(i * 8, 0.8); });
  m.duck(kicks, 0.35); m.over(d, 0.8); m.save('E7_wrap_theme', 1.0);
}
/** the four pads, and paper */
function pads() {
  const one = (id, len, f) => { const m = new Mix(60, len); f(m); m.save(id, 1.2, '96k'); };
  one('I1_wrap_bell', 0.7, m => { m.bell(0, 79, 5, 0); m.bell(0, 91, 2, 0); }); one('I2_wrap_ho', 0.4, m => { const s = word('red', 'ho'), v = vowel(s); m.add(0, 0.38, 1, 0, (_, i) => s[i + Math.max(0, v - 700)] || 0); m.kick(0, 0.7, 36); }); one('I3_wrap_clap', 0.35, m => { m.clap(0, 2); m.snare(0, 0.5); }); one('I4_wrap_rip', 0.3, m => { m.scratch(0, 0.12, 1.8, true); m.scratch(0.12, 0.14, 1.6, false); });
}
const only = process.argv.slice(2), want = k => !only.length || only.includes(k);
if (want('pads')) pads(); if (want('check')) check(); if (want('theme')) theme(); ROUNDS.forEach((r, i) => { if (want(r.id)) round(r, i + 1); });
