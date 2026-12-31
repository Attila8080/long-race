// What is playing at each moment of the game: which sounds fall on which step. No DOM and no sound: mixer.ts plays it and the tests read it.
import { BACKS, INSTS, MINE, STYLES, bit, inst, row, sounds, stepMs, weight, STEPS, type Hit, type Pat, type Style } from './music';
import { NOTES } from './kit';
import { BAND, SHOW, T, type Snd, type View } from './engine';

/** one sound of a step. snd: somebody's own sound, in place of one from the kit */
export interface Note { hit?: Hit; snd?: Snd; vol: number; pan: number }
export interface Song { /** when it begins, on the clock it is played by, ms */ at: number; /** ms a step */ step: number; swing: number; /** how many steps it lasts */ steps: number; /** what falls on a step, counted from the start */ notes(step: number): Note[] }

const PAN: Record<string, number> = { drums: 0, bass: 0, keys: -0.35, bells: 0.4, strings: -0.5, hands: 0.3, horns: 0.2, jingles: 0.55 };
/** one instrument's lights on a step. The last row is its player's own sound */
export function part(id: string, p: Pat, st: Style, step: number, snd: Snd | null, vol = 1): Note[] {
  const s = step % STEPS, bar = Math.floor(step / STEPS), w = weight(s) * vol, out: Note[] = []; for (let r = 0; r < 3; r++) if (bit(p, r, s)) for (const hit of sounds(NOTES, id, r, st, bar)) out.push({ hit, vol: w * hit.vol, pan: PAN[id] || 0 });
  if (snd && bit(p, MINE, s)) out.push({ snd, vol: 0.62 * vol, pan: -0.15 }); return out;
}
/** By Ear's beat: the drums, and a cowbell on the last row */
export const ear = (p: Pat, st: Style, step: number): Note[] => [...part('drums', p, st, step, null), ...(bit(p, 3, step % STEPS) ? sounds(NOTES, 'jingles', 1, st, 0).map(hit => ({ hit, vol: 0.4, pan: 0.3 })) : [])];
/** a battle's beat, with the tune that was picked for it */
export const beat = (p: Pat, back: number, st: Style, step: number, snd: Snd | null): Note[] => [...part('drums', p, st, step, snd), ...(BACKS[back] || BACKS[0]).parts.flatMap(([id, q]) => part(id, q, st, step, null, 0.85))];
const loop = (st: Style, at: number, rate: number, steps: number, notes: (s: number) => Note[]): Song => ({ at, step: stepMs(st) / rate, swing: st.swing, steps, notes });
const HELLO = row('x-----x-x-x-x---');

/** the song at the end: everybody's part comes in, one a bar, then everybody's beat gets two bars, then all of it at once; and round again */
export function finale(v: View): { bars: number; who(bar: number): { say: string; rid: string }; notes(step: number): Note[]; st: Style } {
  const n = v.rounds.lastIndexOf('band'), st = STYLES[v.players.map(p => p.beat).find(b => b)?.style ?? 0], bands = v.players.filter(p => p.band && p.band.pat.some(r => r)), beats = v.players.filter(p => p.beat && p.beat.pat.some(r => r)), a = Math.max(1, bands.length), b = beats.length * 2, bars = a + b + 4, loud = 0.95 / Math.sqrt(Math.max(1, bands.length / 2.5)), rest = ['drums', 'bass'].filter(i => !bands.some(p => p.band!.inst === i));
  const all = (step: number, k: number) => [...bands.slice(0, k).flatMap(p => part(p.band!.inst, p.band!.pat, st, step, p.snd, loud)), ...rest.flatMap(i => part(i, inst(i).stock[0], st, step, null, 0.7))]; void n;
  return { bars, st, who: bar => { const k = bar % bars; if (k < a) return bands[k] ? { say: `${bands[k].name} on ${inst(bands[k].band!.inst).name.toLowerCase()}`, rid: bands[k].rid } : { say: 'All together', rid: '' }; const q = beats[(k - a) >> 1]; return q && k < a + b ? { say: `${q.name}'s beat`, rid: q.rid } : { say: 'Everybody!', rid: '*' }; },
    notes: step => { const k = Math.floor(step / STEPS) % bars; if (k < a) return all(step, k + 1); const q = beats[(k - a) >> 1]; return q && k < a + b ? beat(q.beat!.pat, q.beat!.back, st, step, q.snd) : all(step, 99); } };
}
/** the instruments nobody has, that a band can't do without */
export const spare = (v: View) => ['drums', 'bass', 'keys'].filter(i => !v.players.some(p => p.inst === i));

let made: { v: View; song: Song | null } | null = null;
/** what the TV plays now, or null */
export function songOf(v: View): Song | null { if (!made || made.v !== v) made = { v, song: write(v) }; return made.song; }
function write(v: View): Song | null {
  const ph = v.phase, st = STYLES[v.style]; if (ph.k === 'lobby') return null; const L = 1e6;
  switch (ph.k) {
    case 'parade': return { at: ph.at + 300 / v.rate, step: T.parade / STEPS / v.rate, swing: 0, steps: STEPS * v.players.length, notes: s => { const p = v.players[Math.floor(s / STEPS)], k = s % STEPS; if (!p) return []; const out: Note[] = HELLO & (1 << k) ? [{ snd: p.snd, vol: 0.9, pan: 0 }] : []; if (k >= 6 && k < 13 && k % 2 === 0) out.push({ hit: { slot: k % 4 === 2 ? 'hat2' : 'kick2', rate: 1, vol: 1, len: 1 }, vol: k % 4 === 2 ? 0.3 : 0.6, pan: 0 }); return out; } };
    case 'ear': return v.hidden && loop(st, ph.at + 600 / v.rate, v.rate, L, s => ear(v.hidden!, st, s));
    case 'shown': return v.hidden && loop(st, ph.at + 500 / v.rate, v.rate, L, s => [...ear(v.hidden!, st, s), ...BACKS[1].parts.flatMap(([id, q]) => part(id, q, st, s, null, 0.8))]);
    case 'band': case 'vote': { const loud = 1 / Math.sqrt(Math.max(1, v.players.length / 3)), rest = spare(v); return loop(st, ph.at, v.rate, ph.k === 'band' ? STEPS * (BAND.warm + BAND.each[v.half ? 0 : v.settings.hard === 2 ? 2 : 1] * BAND.wishes + BAND.end) : L, s => [...v.players.flatMap(p => (p.pat ? part(p.inst, p.pat, st, s, p.snd, loud) : [])), ...rest.flatMap(i => part(i, inst(i).stock[v.style === 1 ? 1 : 0], st, s, null, 0.75)), ...(s < STEPS && s % 4 === 0 ? sounds(NOTES, 'drums', 2, st, 0).map(hit => ({ hit, vol: 0.4, pan: 0 })) : [])]); }
    case 'show': return v.now && loop(st, ph.at, v.rate, STEPS * SHOW, s => beat(v.now!.pat, v.now!.back, st, s, v.now!.snd));
    case 'over': { const f = finale(v); return loop(f.st, ph.at + 2500 / v.rate, v.rate, L, f.notes); }
    default: return null;
  }
}
export { INSTS };
