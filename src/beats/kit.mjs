// Makes Bauble Beats' sounds: audio/N5_beats_kit.m4a, one short recording holding every sound one after another, src/beats/kit.ts, which says where each one is,
// and audio/N6_beats_theme.m4a, the tune of the start screen, played by the same kit with the game's own music.ts.
// The recordings are all CC0 (nobody's rights, free for anything): Sonic Pi's samples, and the VSCO 2 and VCSL orchestras by Sam Gossner. They come from three npm packages:
//   for p in supersonic-scsynth-samples @minicut/music-samples-1 @minicut/music-samples-2; do npm pack $p; done    then unpack each into its own folder
//   SONIC=<folder of the first> VSCO1=<second> VSCO2=<third> node src/beats/kit.mjs
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { transform } from 'esbuild';
const HERE = dirname(fileURLToPath(import.meta.url)), AUDIO = join(HERE, '../../audio'), SR = 32000, { SONIC, VSCO1, VSCO2 } = process.env; if (!SONIC || !VSCO1 || !VSCO2) throw new Error('say where the three packages are: SONIC, VSCO1 and VSCO2');
const ff = (args, input) => { const r = spawnSync('ffmpeg', ['-v', 'error', ...args], { input, maxBuffer: 1 << 29 }); if (r.status) throw new Error(String(r.stderr)); return r.stdout; };
const read = f => { const b = ff(['-i', f, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-']); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + (b.length >> 2) * 4)); };
const S = n => `${SONIC}/samples/${n}.flac`, P = n => `${n < 21 ? VSCO1 : VSCO2}/VSCO-2-CE/Keys/Upright Piano/Player_dyn2_rr1_0${n}.wav`, C = n => `${VSCO2}/VSCO-2-CE/Strings/Cello Section/spic/spic_${n}_v2_RR1.wav`, T = n => `${VSCO1}/VSCO-2-CE/Brass/Tenor Trombone/sus/tenortbn_sus_${n}_v3_1.wav`, A = n => `${AUDIO}/${n}.m4a`;
const bell = m => { const n = Math.round(1.4 * SR), o = new Float32Array(n), f = 440 * Math.pow(2, (m - 69) / 12), w = Math.PI * 2; for (let i = 0; i < n; i++) { const t = i / SR; o[i] = Math.min(1, t * 900) * (Math.sin(w * f * t) * Math.exp(-t * 3.6) + 0.35 * Math.sin(w * f * 2.756 * t) * Math.exp(-t * 8) + 0.12 * Math.sin(w * f * 5.4 * t) * Math.exp(-t * 16)); } return o; };
// name: [recording, longest, note it plays]
const up = (n, semi) => { const b = ff(['-i', S(n), '-af', `aresample=${SR},rubberband=pitch=${Math.pow(2, semi / 12)}:pitchq=quality`, '-t', '1.2', '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-']); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + (b.length >> 2) * 4)); }; // a bass moved up the neck keeps its body, where one that is only played faster turns into a banjo
const LIST = {
  kick0: [S('bd_fat'), 0.4], snare0: [S('sn_dub'), 0.4], hat0: [S('hat_bdu'), 0.12], kick1: [S('bd_haus'), 0.4], snare1: [S('sn_dolf'), 0.38], hat1: [S('hat_cats'), 0.22], kick2: [S('drum_heavy_kick'), 0.4], snare2: [S('drum_snare_hard'), 0.4], hat2: [S('drum_cymbal_closed'), 0.2],
  bass0: [S('bass_woodsy_c'), 0.8, 36], bass0m: [up('bass_woodsy_c', 7), 0.7, 43], bass0h: [up('bass_woodsy_c', 14), 0.6, 50], bass1: [S('bass_thick_c'), 0.8, 36], bass1m: [up('bass_thick_c', 7), 0.7, 43], bass1h: [up('bass_thick_c', 14), 0.6, 50], bell0: [bell(76), 1.4, 76], bell1: [bell(84), 1.4, 84], bell2: [bell(91), 1.4, 91],
  piano0: [P(14), 1.1, 49], piano1: [P(16), 1.1, 53], piano2: [P(18), 1.1, 57], piano3: [P(20), 1.1, 61], piano4: [P(22), 1.1, 65], piano5: [P(24), 1.1, 69], piano6: [P(26), 1.1, 73], piano7: [P(30), 1.1, 81], string0: [C('F2'), 0.6, 53], string1: [C('C3'), 0.6, 60], string2: [C('G3'), 0.6, 66.8], horn0: [T('F2'), 0.55, 53], horn1: [T('C3'), 0.55, 60], horn2: [T('F3'), 0.55, 65],
  doom: [S('tabla_ghe3'), 0.6], tak: [S('tabla_na'), 0.4], tik: [S('tabla_te1'), 0.18], shaker: [S('hat_cab'), 0.16], cowbell: [S('drum_cowbell'), 0.35], triangle: [S('elec_triangle'), 0.22],
  // the toys people can start from when they make their own sound
  toy0: [A('I2_wrap_ho'), 0.4], toy1: [S('misc_burp'), 0.7], toy2: [S('misc_crow'), 0.48], toy3: [S('elec_twang'), 0.5], toy4: [S('mehackit_robot3'), 0.6], toy5: [S('perc_door'), 0.6], toy6: [S('elec_blup'), 0.5], toy7: [S('perc_till'), 0.7], toy8: [A('I4_wrap_pop'), 0.25], toy9: [S('mehackit_phone1'), 0.5],
};
const GAP = 0.06, slots = {}, parts = [], first = new Float32Array(Math.round(0.1 * SR)); first[Math.round(0.05 * SR)] = 0.9; parts.push(first); let at = 0.1; const cut = {};
for (const [k, [src, most, midi]] of Object.entries(LIST)) {
  let x = typeof src === 'string' ? read(src) : src, top = 0; for (const v of x) top = Math.max(top, Math.abs(v)); let a = 0; const soft = /^(string|horn|toy5|toy9)/.test(k) ? 0.28 : 0.06; /* a bow or a breath starts gently: cut to where it speaks, so that it isn't late */ while (Math.abs(x[a]) < top * soft) a++; a = Math.max(0, a - 32); x = x.slice(a, a + Math.round(most * SR));
  // quiet recordings are brought up to the same height as loud ones, by how loud their loudest 50 ms are and not only by their peak
  const w = Math.round(0.05 * SR); let loud = 0, sum = 0; top = 0; for (let i = 0; i < x.length; i++) { sum += x[i] * x[i]; if (i >= w) sum -= x[i - w] * x[i - w]; loud = Math.max(loud, sum / w); top = Math.max(top, Math.abs(x[i])); }
  const g = Math.min(0.92 / top, 0.36 / Math.sqrt(loud)), f = Math.min(x.length * 0.35, 0.12 * SR); x = x.map((v, i) => v * g * Math.min(1, i / (/^(string|horn)/.test(k) ? 200 : 24)) * Math.min(1, (x.length - i) / f)); cut[k] = x;
  slots[k] = [Number(at.toFixed(4)), Number((x.length / SR).toFixed(3)), ...(midi ? [midi] : [])]; const n = Math.round(GAP * SR); parts.push(x, new Float32Array(n)); at = parts.reduce((q, p) => q + p.length, 0) / SR;
}
const save = (id, ch, chans, rate) => { const pcm = Buffer.alloc(ch.length * 2); for (let i = 0; i < ch.length; i++) pcm.writeInt16LE(Math.round(Math.max(-1, Math.min(1, ch[i])) * 32000), i * 2); ff(['-y', '-f', 's16le', '-ar', String(SR), '-ac', String(chans), '-i', '-', '-c:a', 'aac', '-b:a', rate, '-movflags', '+faststart', join(AUDIO, id + '.m4a')], pcm); console.log(id, (ch.length / chans / SR).toFixed(1) + ' s'); };
const whole = new Float32Array(parts.reduce((q, p) => q + p.length, 0)); { let q = 0; for (const p of parts) { whole.set(p, q); q += p.length; } } save('N5_beats_kit', whole, 1, '112k');
writeFileSync(join(HERE, 'kit.ts'), `// Made by kit.mjs. Where each sound is in audio/N5_beats_kit: seconds in, seconds long and, if it has a pitch, its note. A click at MARK says where the recording really starts.\nexport const MARK = 0.05;\nexport const KIT: Record<string, number[]> = ${JSON.stringify(slots)};\nexport const NOTES: Record<string, number> = {}; for (const k in KIT) if (KIT[k][2]) NOTES[k] = KIT[k][2];\n`);

// ---------- the start screen's tune ----------
const M = await import('data:text/javascript,' + encodeURIComponent((await transform(readFileSync(join(HERE, 'music.ts'), 'utf8'), { loader: 'ts' })).code)), NOTES = Object.fromEntries(Object.entries(slots).filter(([, s]) => s[2]).map(([k, s]) => [k, s[2]]));
const st = M.STYLES[2], bars = 24, spb = M.barMs(st) / 1000, n = Math.round(bars * spb * SR), L = new Float32Array(n), R = new Float32Array(n), PAN = { drums: 0, bass: 0, keys: -0.35, bells: 0.4, strings: -0.5, hands: 0.3, horns: 0.2, jingles: 0.55, toy: -0.2 };
const put = (h, t, w, pan) => { const x = cut[h.slot], from = Math.round(t * SR), len = Math.min(x.length / h.rate, h.len * SR), l = Math.cos((pan + 1) * Math.PI / 4) * h.vol * w, r = Math.sin((pan + 1) * Math.PI / 4) * h.vol * w; for (let i = 0; i < len; i++) { const q = i * h.rate, a = Math.floor(q), s = ((x[a] || 0) * (1 - q + a) + (x[a + 1] || 0) * (q - a)) * Math.min(1, (len - i) / 700), k = (from + i) % n; L[k] += s * l; R[k] += s * r; } };
// who is in when: it builds, drops away, and builds again, and the end runs into the start
const IN = { drums: [[4, 11], [14, 24]], bass: [[2, 11], [12, 24]], keys: [[0, 24]], bells: [[0, 4], [8, 16], [20, 24]], strings: [[4, 12], [16, 24]], hands: [[8, 12], [16, 24]], horns: [[16, 24]], jingles: [[2, 12], [14, 24]] };
for (let b = 0; b < bars; b++) { for (const i of M.INSTS) if (IN[i.id].some(([a, z]) => b >= a && b < z)) for (let r = 0; r < 3; r++) for (let s = 0; s < 16; s++) if (M.bit(i.stock[Math.floor(b / 8) % 2 && i.id !== 'drums' ? 1 : 0], r, s)) for (const h of M.sounds(NOTES, i.id, r, st, b)) put(h, (b + (s + (s % 2 ? st.swing : 0)) / 16) * spb, M.weight(s), PAN[i.id]);
  if (b % 4 === 3) for (const [s, k] of [[10, 'toy0'], [12, 'toy0'], [14, 'toy8']]) put({ slot: k, rate: k === 'toy0' ? 1 : 0.9, vol: 0.6, len: 1 }, (b + s / 16) * spb, 1, PAN.toy); }
const both = new Float32Array(n * 2); for (let i = 0; i < n; i++) { both[i * 2] = Math.tanh(L[i] * 0.55); both[i * 2 + 1] = Math.tanh(R[i] * 0.55); } save('N6_beats_theme', both, 2, '128k');
