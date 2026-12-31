// Bauble Beats' music, as sums: what every light on every string plays, in every style. No DOM and no sound, so the game, the tests and kit.mjs (which mixes the
// theme tune) all use it. Whatever anybody switches on fits: every pitched light plays a note of the chord that is on, so there are no wrong ones.
/** a beat: four rows of sixteen lights, a number a row, the first light the lowest bit. The last row is always the player's own sound */
export type Pat = number[];
export const ROWS = 4, STEPS = 16, MINE = 3;
export const bit = (p: Pat, row: number, step: number) => !!((p[row] || 0) & (1 << step));
export const none = (): Pat => [0, 0, 0, 0];
/** 'x---x---' becomes a row */
export const row = (s: string) => { let n = 0; for (let i = 0; i < s.length; i++) if (s[i] === 'x') n |= 1 << i; return n; };
const pat = (...r: string[]): Pat => [0, 1, 2, 3].map(i => row(r[i] || ''));
export const count = (n: number) => { let c = 0; for (let i = 0; i < STEPS; i++) if (n & (1 << i)) c++; return c; };
export const lights = (p: Pat) => p.reduce((a, r) => a + count(r), 0);
/** on Easy there are only eight lights a row, every other one of the sixteen */
export const EVEN = 0x5555;

export interface Style { id: string; name: string; bpm: number; /** how late every other light is, as a share of a step */ swing: number; kit: number; bass: string; chords: string[] }
/** three notes near the middle of the piano, and the root down where the bass is */
const CHORD: Record<string, { t: [number, number, number]; r: number }> = { Am: { t: [57, 60, 64], r: 33 }, F: { t: [53, 57, 60], r: 41 }, C: { t: [55, 60, 64], r: 36 }, G: { t: [55, 59, 62], r: 43 }, Dm: { t: [53, 57, 62], r: 38 }, Em: { t: [55, 59, 64], r: 40 } };
export const STYLES: Style[] = [
  { id: 'bounce', name: 'Snowball Bounce', bpm: 92, swing: 0.2, kit: 0, bass: 'bass0', chords: ['Am', 'F', 'C', 'G'] },
  { id: 'disco', name: 'Bauble Disco', bpm: 116, swing: 0, kit: 1, bass: 'bass1', chords: ['F', 'G', 'Am', 'C'] },
  { id: 'stomp', name: 'Sleigh Stomp', bpm: 104, swing: 0.1, kit: 2, bass: 'bass0', chords: ['C', 'Am', 'Dm', 'G'] },
];
export const stepMs = (st: Style) => 60000 / st.bpm / 4;
export const barMs = (st: Style) => stepMs(st) * STEPS;

/** one sound: which slot of the kit, how fast, how loud (0 to 1), and cut off after so many seconds */
export interface Hit { slot: string; rate: number; vol: number; len: number }
export interface Inst { id: string; name: string; icon: string; rows: [string, string, string]; /** what it plays when nobody has it, and what a computer player starts from */ stock: Pat[] }
export const INSTS: Inst[] = [
  { id: 'drums', name: 'Drums', icon: '🥁', rows: ['Boom', 'Snap', 'Tick'], stock: [pat('x-----x---x-----', '----x-------x---', 'x-x-x-x-x-x-x-x-'), pat('x---x---x---x---', '----x-------x---', '--x---x---x---x-')] },
  { id: 'bass', name: 'Bass', icon: '🎸', rows: ['Low', 'Middle', 'High'], stock: [pat('x-----x---x-----', '', '--------------x-'), pat('x---x---x---x---', '', '--x---x---x---x-')] },
  { id: 'keys', name: 'Piano', icon: '🎹', rows: ['Low note', 'Chord', 'High chord'], stock: [pat('', 'x-----x---------', '----------x-----'), pat('', '--x---x---x---x-', '')] },
  { id: 'bells', name: 'Bells', icon: '🔔', rows: ['Low bell', 'Middle bell', 'High bell'], stock: [pat('x-----------x---', '----x-----------', '--------x-----x-'), pat('--x-------x-----', '------x---------', 'x-------x-------')] },
  { id: 'strings', name: 'Strings', icon: '🎻', rows: ['Low', 'Middle', 'High'], stock: [pat('x---x---x---x---', '--x-------x-----', '------x-------x-'), pat('x-------x-------', 'x-------x-------', '----x-------x---')] },
  { id: 'hands', name: 'Hand drums', icon: '🪘', rows: ['Doom', 'Tak', 'Tik'], stock: [pat('x-----x-----x---', '--x-------x-----', '----x---x-----x-'), pat('x-------x-------', '----x-x-----x-x-', '')] },
  { id: 'horns', name: 'Horns', icon: '🎺', rows: ['Low', 'Middle', 'High'], stock: [pat('x-------------x-', 'x-------------x-', ''), pat('', '------x-------x-', '------x-------x-')] },
  { id: 'jingles', name: 'Jingles', icon: '✨', rows: ['Shaker', 'Cowbell', 'Triangle'], stock: [pat('--x---x---x---x-', '', 'x---------------'), pat('x-x-x-x-x-x-x-x-', '----------x-----', '')] },
];
export const inst = (id: string) => INSTS.find(i => i.id === id) || INSTS[0];
/** the kit's pitched recordings: the note each one was played at, set by kit.mjs */
export type Notes = Record<string, number>;
/** the nearest recording to a note, and how fast to play it */
function pitched(kit: Notes, family: string, m: number): { slot: string; rate: number } {
  let best = '', far = 99; for (const k in kit) if (k.indexOf(family) === 0 && Math.abs(kit[k] - m) < far) { far = Math.abs(kit[k] - m); best = k; }
  return { slot: best, rate: Math.pow(2, (m - (kit[best] || m)) / 12) };
}
/** what one light plays, in bar number `bar` */
export function sounds(kit: Notes, id: string, r: number, st: Style, bar: number): Hit[] {
  const c = CHORD[st.chords[((bar % st.chords.length) + st.chords.length) % st.chords.length]], one = (slot: string, vol: number, len = 9, rate = 1): Hit[] => [{ slot, vol, len, rate }];
  const play = (family: string, l: number[], vol: number, len: number): Hit[] => l.map(m => ({ ...pitched(kit, family, m), vol, len })), [a, b, d] = c.t;
  switch (id) {
    case 'drums': return one(['kick', 'snare', 'hat'][r] + st.kit, [1, 0.8, 0.42][r]);
    case 'bass': return play(st.bass, [c.r + [0, 7, 12][r]], 0.72, 0.42);
    case 'keys': return r === 0 ? play('piano', [a - 12], 0.6, 0.8) : play('piano', r === 1 ? [a, b, d] : [b + 12, d + 12, a + 24], 0.36, 0.7);
    case 'bells': return play('bell', [[a, b, d][r] + 24], 0.42, 1.3);
    case 'strings': return play('string', [[a, b, d][r]], 0.62, 0.5);
    case 'hands': return one(['doom', 'tak', 'tik'][r], [0.85, 0.6, 0.55][r]);
    case 'horns': return play('horn', [[a, b, d][r] + (r === 0 ? 0 : 0)], 0.55, 0.4);
    default: return one(['shaker', 'cowbell', 'triangle'][r], [0.5, 0.4, 0.4][r]);
  }
}
/** the first beat of the bar is the loudest, then the other beats, then what falls between */
export const weight = (step: number) => (step === 0 ? 1 : step % 4 === 0 ? 0.92 : step % 2 === 0 ? 0.84 : 0.7);

/** in a battle, a beat goes with one of these. Each is a few instruments playing something of their own underneath */
export const BACKS: { name: string; icon: string; parts: [string, Pat][] }[] = [
  { name: 'Just bass', icon: '🎸', parts: [['bass', pat('x-----x---x-----', '--------------x-')]] },
  { name: 'Piano', icon: '🎹', parts: [['bass', pat('x-------x-------')], ['keys', pat('', '--x---x---------', '----------x---x-')]] },
  { name: 'Bells', icon: '🔔', parts: [['bass', pat('x-------x-----x-')], ['bells', pat('x-----x---------', '--x-------x-----', '----x-------x---')]] },
  { name: 'Strings', icon: '🎻', parts: [['bass', pat('x---------x-----')], ['strings', pat('x-x---x-x-----x-', '----x-------x---', '----------x-----')]] },
];

/** hidden beats for By Ear, easiest first. Three rows: Boom, Snap, Tick; the hardest have a cowbell on the fourth */
export const HIDDEN: { level: number; pat: Pat }[] = [
  ['x-------x-------', '----x-------x---'], ['x-x-----x-------', '----x-------x---'], ['x-----x---------', '----x-------x---'], ['x-------x-x-----', '----x-------x---'], ['x---x-----x-----', '--------x-------'], ['x-x---x---------', '--------x-----x-'],
].map(l => ({ level: 0, pat: pat(...l) })).concat([
  ['x-----x---x-----', '----x-------x---', '--x---x---x---x-'], ['x---x---x---x---', '----x-------x---', '--x---x---x---x-'], ['x-----x-x-------', '----x-------x-x-', 'x---x---x---x---'], ['x---------x---x-', '----x-------x---', 'x-x-x-------x-x-'], ['x-------x-x-----', '----x-x-----x---', '--x-------x---x-'], ['x--x--x---------', '--------x-------', '----x-------x---'],
].map(l => ({ level: 1, pat: pat(...l) }))).concat([
  ['x--x------x-----', '----x-------x---', 'x-x-x-x-x-x-x-x-', '------x-------x-'], ['x-----x--x------', '----x-------x--x', '--x---x---x---x-', 'x-------x-------'], ['x--x--x---x-----', '----x-------x---', 'x---x---x---x-x-', '--------x--x----'], ['x-x-------x--x--', '----x--x----x---', '--x---x---x---x-', '------------x---'], ['x---x---x---x---', '---x--x----x--x-', '--x---x---x---x-', 'x-------------x-'],
].map(l => ({ level: 2, pat: pat(...l) })));

// ---------- how good is a beat? ----------
/** what the crowd makes of a beat somebody made: a mark out of a hundred, and the best and worst thing about it. half: only eight lights a row */
export function groove(p: Pat, half: boolean): { mark: number; good: string; bad: string } {
  const [boom, snap, tick, mine] = p, n = lights(p), at = (r: number, l: number[]) => l.some(s => r & (1 << s)), all = boom | snap | tick | mine, gaps = STEPS - count(all) - (half ? 8 : 0), tests: [number, boolean | number, string, string][] = [
    [18, at(boom, [0]), 'The big Boom on one', 'It needs a Boom on the very first light'],
    [18, (at(snap, [4]) ? 0.5 : 0) + (at(snap, [12]) ? 0.5 : 0) || (snap ? 0.4 : 0), 'That Snap right on the clap', 'Try a Snap on lights ' + (half ? '3 and 7' : '5 and 13')],
    [14, Math.min(1, count(tick) / 4) * (count(tick) > (half ? 7 : 12) ? 0.7 : 1), 'The Tick keeps it moving', 'It wants a steady Tick'],
    [16, mine ? (count(mine) <= (half ? 4 : 6) ? 1 : 0.45) : 0, 'Your own sound made them laugh', mine ? 'Too much of your own sound' : 'Where was your own sound?'],
    [14, n >= (half ? 7 : 9) && n <= (half ? 18 : 28) ? 1 : n >= 5 && n <= (half ? 24 : 38) ? 0.5 : 0, 'Just busy enough', n < 9 ? 'A bit empty' : 'Far too busy'],
    [10, at(boom, [3, 6, 7, 9, 10, 11, 14, 15, 2]) || at(snap, [7, 9, 14, 15, 6, 10]), 'It bounces', 'Put something between the beats'],
    [10, gaps >= 1 && gaps <= (half ? 5 : 11) ? 1 : 0.2, 'It has room to breathe', 'Leave a gap or two'],
  ];
  if (!n) return { mark: 0, good: '', bad: 'Not a single light on' }; let mark = 0; const w = tests.map(([v, k, g, b]) => { const f = Number(k); mark += v * f; return { v, f, g, b }; });
  const best = w.filter(x => x.f >= 1).sort((a, b) => b.v - a.v), worst = w.filter(x => x.f < 0.6).sort((a, b) => b.v * (1 - b.f) - a.v * (1 - a.f)); if (n > (half ? 24 : 38)) mark *= 0.6; return { mark: Math.round(mark), good: best.length ? best[count(boom + snap) % Math.min(3, best.length)].g : '', bad: worst.length ? worst[0].b : '' };
}

// ---------- what the crowd shouts ----------
export interface Wish { id: string; say: string; ok(p: Pat, half: boolean): boolean }
const any = (p: Pat) => p[0] | p[1] | p[2] | p[3], used = (p: Pat) => p.filter(r => r).length;
export const WISHES: Wish[] = [
  { id: 'one', say: 'Everybody on light number one!', ok: p => !!(any(p) & 1) },
  { id: 'mine', say: 'Your own silly sound, twice or more!', ok: p => count(p[MINE]) >= 2 },
  { id: 'three', say: 'Only three lights each!', ok: p => lights(p) === 3 },
  { id: 'stop', say: 'Silence at the end: last four numbers empty!', ok: (p, h) => lights(p) > 0 && !(any(p) & (h ? 0xff00 : 0xf000)) },
  { id: 'busy', say: 'Louder! Ten lights or more!', ok: p => lights(p) >= 10 },
  { id: 'every', say: 'Use every row!', ok: p => used(p) === ROWS },
  { id: 'single', say: 'One row only, four lights or more!', ok: p => used(p) === 1 && lights(p) >= 4 },
  { id: 'twins', say: 'Three lights side by side, in one row!', ok: (p, h) => { const g = h ? 2 : 1; return p.some(r => { for (let s = 0; s + 2 * g < STEPS; s++) if (r & (1 << s) && r & (1 << (s + g)) && r & (1 << (s + 2 * g))) return true; return false; }); } },
  { id: 'again', say: 'Bottom half the same as the top half!', ok: p => lights(p) > 0 && p.every(r => (r & 255) === (r >> 8)) },
  { id: 'late', say: 'Keep light number one dark, but play on!', ok: p => lights(p) >= 3 && !(any(p) & 1) },
  { id: 'solo', say: 'Nothing but your own silly sound!', ok: p => p[MINE] > 0 && !p[0] && !p[1] && !p[2] },
];
export const wish = (id: string) => WISHES.find(w => w.id === id)!;
