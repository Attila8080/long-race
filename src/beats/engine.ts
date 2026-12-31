// Bauble Beats: the rules. Everyone makes a sound of their own, then builds beats out of lights on their phone, for 1 to 8, in two sides or everyone alone. No DOM.
// Nobody has to tap in time: a beat is a pattern of lights, a phone sends the pattern, and the TV plays whatever is on. So nothing depends on how late a phone or a TV is.
import type { GameRules, PartyState, Seat, SettingValue } from '../party/types';
import { perHead } from '../party/fair';
import { grade } from '../party/grade';
import { BACKS, EVEN, HIDDEN, INSTS, MINE, ROWS, STYLES, WISHES, barMs, bit, count, groove, inst, lights, none, wish, type Pat } from './music';

/** what somebody's own sound is. toy: which toy sound it was made from, or is played instead when the recording isn't here. id: '' for a plain toy; otherwise it names a recording in `clips` */
export interface Snd { toy: number; rate: number; id: string }
export interface Player extends Seat {
  icon: number; picks: Record<string, string>; side: string; snd: Snd; /** ready to go on */ done: boolean;
  /** the lights they have on now, and the tune under them in a battle */ pat: Pat; back: number; /** kept for the song at the end */ band: { inst: string; pat: Pat } | null; beat: { pat: Pat; back: number; style: number } | null;
  inst: string; /** who they voted for */ fave: string; /** what they gave each beat of the battle, 1 to 3 */ rates: Record<string, number>;
  score: number; got: number[]; /** in a few words, how each round went */ notes: string[]; marks: (number | null)[]; /** how many of the crowd's shouts they have answered */ hits: number; /** a computer player's next move, on the clock */ plan: number;
}
export type Kind = 'lab' | 'ear' | 'band' | 'battle';
export type Key = 'intro' | 'lab' | 'parade' | 'ear' | 'shown' | 'band' | 'vote' | 'make' | 'show' | 'marks' | 'over';
export type Phase = { k: 'lobby' } | { k: Key; at: number; /** which beat of the battle is being played */ i?: number };
export interface State extends PartyState {
  game: 'beats'; players: Record<string, Player>; phase: Phase; order: string[]; rounds: Kind[]; round: number; /** which of STYLES each round is in */ styles: number[];
  /** the beat to find in By Ear */ hidden: Pat | null; used: number[]; /** what the crowd will shout, how far it has got, and who answered the last one */ wishes: string[]; wish: number; did: string[] | null; /** the order the battle's beats are played in */ line: string[];
  results: { rid: string; crowd: number; room: number | null; good: string; bad: string }[]; stars: Record<string, number>;
}
export interface PubPlayer { rid: string; name: string; bot: boolean; level: number; online: boolean; icon: number; side: string; score: number; got: number[]; notes: string[]; done: boolean; inst: string; snd: Snd; /** how many lights they have on */ on: number; /** in the band everyone sees them, and at the end */ pat: Pat | null; beat: Player['beat']; band: Player['band']; hits: number; voted: boolean; grade: string; overall: string }
export interface View {
  game: 'beats'; v: number; settings: Record<string, SettingValue>; phase: Phase; until: number; solo: boolean; rate: number; half: boolean; rounds: Kind[]; round: number; kind: Kind; style: number;
  /** what the TV plays in By Ear. A phone gets only how many lights each row has, until it is over */ hidden: Pat | null; clue: number[]; wishes: string[]; wish: number; did: string[] | null;
  /** the beat that is being played in a battle. Not whose */ now: { pat: Pat; back: number; snd: Snd; i: number; of: number } | null; results: State['results']; stars: Record<string, number>;
  sides: { id: string; name: string; score: number }[]; players: PubPlayer[];
  you?: { rid: string; pat: Pat; back: number; fave: string; /** the beat being played is theirs */ mine: boolean; rated: number; /** the host has lost their recording: send it again */ need: boolean };
}
/** the recordings people make, by name. They are never part of the state, because the state is saved on the device: they live here until the next game starts, and go when the page does */
export const clips = new Map<string, string>();
/** the longest recording, in letters. 0.8 s at 16,000 a second, one byte each */
export const CLIP = 17600;

export const T = { intro: 8500, lab: [75000, 60000, 60000], parade: 2600, faves: 9000, ear: [75000, 65000, 60000], shown: 9500, vote: 14000, make: [95000, 85000, 80000], rate: 3200, marks: 9500 };
/** the band, in bars: to get going, for each shout, and to finish */
export const BAND = { warm: 6, each: [7, 6, 5], end: 4, wishes: 6 };
/** how many bars of each beat are played in a battle */
export const SHOW = 4;
let RATE = 1;
export const LEVELS = ['Tone deaf', 'In tune', 'Superstar'];
export const TEAMS: Record<string, [string, string]> = { gb: ['Girls', 'Boys'], ak: ['Grown-ups', 'Kids'], pick: ['Baubles', 'Bells'], random: ['Baubles', 'Bells'] };
export const SETS: Record<number, Kind[]> = { 3: ['lab', 'band', 'battle'], 4: ['lab', 'ear', 'band', 'battle'], 6: ['lab', 'ear', 'band', 'battle', 'ear', 'battle'] };
export const ICONS = 12, TOYS = 10;
/** what things are worth */
export const PAY = { fave: 15, wish: 12, all: 6, star: 20, ear: 100, exact: 25 };

const shuffle = <X>(a: X[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const own = (o: object, k: unknown): k is string => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const everyone = (s: State) => Object.keys(s.players).map(k => s.players[k]).sort((a, b) => a.joined - b.joined);
const table = (s: State) => (s.phase.k === 'lobby' ? everyone(s) : s.order.map(r => s.players[r]).filter(Boolean));
export const solo = (s: { settings: Record<string, SettingValue> }) => s.settings.teams === 'solo';
const here = (p: Player) => p.bot || p.online;
const hard = (s: { settings: Record<string, SettingValue> }) => { const n = Number(s.settings.hard); return n === 0 || n === 2 ? n : 1; };
const half = (s: { settings: Record<string, SettingValue> }) => hard(s) === 0;
function to(s: State, p: Phase) { s.phase = p; s.v++; }
export const kind = (s: { rounds: Kind[]; round: number }): Kind => s.rounds[s.round] || 'lab';
const style = (s: State) => STYLES[s.styles[s.round] || 0];
const bar = (s: State) => barMs(style(s)) / RATE;
/** whether enough people are here for a vote to mean anything */
const votes = (s: State) => table(s).filter(here).length > 2;

// ---------- the lobby ----------
const fresh = () => ({ side: '', done: false, pat: none(), back: 0, band: null, beat: null, inst: '', fave: '', rates: {}, score: 0, got: [] as number[], notes: [] as string[], marks: [] as (number | null)[], hits: 0, plan: 0 });
const plain = (toy: number): Snd => ({ toy, rate: 1, id: '' });
function newGame(prev?: State): State {
  const s: State = { game: 'beats', v: 1, players: {}, settings: { teams: 'solo', hard: 1, rounds: 4, mic: true }, phase: { k: 'lobby' }, order: [], rounds: [], round: 0, styles: [], hidden: null, used: [], wishes: [], wish: 0, did: null, line: [], results: [], stars: {} };
  clips.clear(); if (prev) { s.used = prev.used.slice(-8); s.settings = { ...s.settings, ...prev.settings }; everyone(prev).filter(here).forEach((p, i) => { s.players[p.rid] = { ...p, ...fresh(), snd: plain(i % TOYS) }; }); }
  return s;
}
function freeIcon(s: State, from: number, me: string) { const used = everyone(s).filter(p => p.rid !== me).map(p => p.icon); for (let i = 0; i < ICONS; i++) if (!used.includes((from + i) % ICONS)) return (from + i) % ICONS; return 0; }
function seated(s: State, rid: string) { const p = s.players[rid]; Object.assign(p, { icon: freeIcon(s, 0, rid), picks: {}, snd: plain((everyone(s).length - 1) % TOYS), ...fresh() }); }
/** who is on which side as things stand. People choose; computer players even up the numbers. '' = not chosen yet */
export function sidesNow(s: State): Record<string, string> {
  const out: Record<string, string> = {}, mode = String(s.settings.teams), all = everyone(s);
  if (mode === 'solo') { all.forEach(p => { out[p.rid] = p.rid; }); return out; }
  all.forEach(p => { out[p.rid] = mode === 'random' || p.bot ? '' : p.picks[mode] || ''; });
  if (mode !== 'random') all.filter(p => p.bot).forEach(p => { const n = (x: string) => all.filter(q => out[q.rid] === x).length; out[p.rid] = n('B') < n('A') ? 'B' : 'A'; });
  return out;
}
function canStart(s: State): string {
  const all = everyone(s); if (!all.length) return 'Waiting for players'; if (solo(s)) return '';
  if (all.length < 2) return 'Teams need two or more players'; if (s.settings.teams === 'random') return '';
  const now = sidesNow(s), lost = all.filter(p => !now[p.rid]);
  if (lost.length) return lost.length > 1 ? `${lost.length} people still to pick a side` : `${lost[0].name} still has to pick a side`;
  const empty = ['A', 'B'].findIndex(x => !all.some(p => now[p.rid] === x));
  return empty >= 0 ? `Nobody is on ${TEAMS[String(s.settings.teams)][empty]} yet` : '';
}
function start(s: State, now: number) {
  const all = shuffle(everyone(s)), side = sidesNow(s); if (s.settings.teams === 'random') all.forEach((p, i) => { side[p.rid] = i % 2 ? 'B' : 'A'; });
  clips.clear(); all.forEach((p, i) => { Object.assign(p, fresh(), { side: side[p.rid], snd: plain(i % TOYS) }); }); s.order = everyone(s).map(p => p.rid); s.rounds = (SETS[Number(s.settings.rounds)] || SETS[4]).slice(); s.round = 0;
  const l = shuffle([0, 1, 2]); s.styles = s.rounds.map((_, i) => l[i % 3]); s.results = []; s.stars = {}; to(s, { k: 'intro', at: now });
}

// ---------- points ----------
function earn(s: State, p: Player, n: number) {
  if (!solo(s)) { const size = (x: string) => table(s).filter(q => q.side === x).length; n = perHead(n, size(p.side), size(p.side === 'A' ? 'B' : 'A')); }
  n = Math.round(n); p.score += n; p.got[s.round] = (p.got[s.round] || 0) + n;
}
/** how close a beat is to the hidden one, 0 to 1, and in words. A wrong light takes away a right one */
export function close(want: Pat, p: Pat): { part: number; right: number; of: number; wrong: number } {
  let right = 0, wrong = 0; const of = lights(want); for (let r = 0; r < ROWS; r++) { right += count(want[r] & p[r]); wrong += count(p[r] & ~want[r]); } return { part: Math.max(0, right - wrong) / of, right, of, wrong };
}

// ---------- the rounds ----------
/** what a round starts with, once it has been explained */
function open(s: State, now: number) {
  const all = table(s), k = kind(s); all.forEach(p => { p.done = false; p.pat = none(); p.fave = ''; p.rates = {}; p.hits = 0; p.back = 0; p.plan = now + (4000 + Math.random() * 9000) / RATE; p.got[s.round] = 0; p.notes[s.round] = ''; p.marks[s.round] = null; }); s.did = null; s.wish = 0; s.stars = {}; s.results = [];
  if (k === 'lab') to(s, { k: 'lab', at: now });
  else if (k === 'ear') {
    // the second one in a game is a step harder than the first
    const want = Math.min(2, hard(s) + (s.rounds.indexOf('ear') < s.round && hard(s) ? 1 : 0)), l = HIDDEN.map((h, i) => ({ h, i })).filter(x => x.h.level === want), left = l.filter(x => !s.used.includes(x.i)), x = shuffle(left.length ? left : l)[0]; s.used.push(x.i); s.hidden = x.h.pat; to(s, { k: 'ear', at: now });
  } else if (k === 'band') {
    // drums, bass and piano always go to somebody; who gets what is a surprise
    const l = shuffle(INSTS.slice(0, Math.max(3, all.length)).map(i => i.id)), who = shuffle(all.slice()); who.forEach((p, i) => { p.inst = l[i % l.length]; }); s.wishes = pickWishes(); to(s, { k: 'band', at: now + 1200 / RATE });
  } else to(s, { k: 'make', at: now });
}
/** six different shouts: easy ones first, and never two in a row that the same lights would answer */
export function pickWishes(): string[] {
  const l = shuffle(WISHES.map(w => w.id).filter(x => x !== 'one' && x !== 'mine')), out = shuffle(['one', 'mine']), bad: Record<string, string[]> = { one: ['again'], three: ['stop', 'late'], solo: ['mine', 'single'], mine: ['solo'], single: ['solo', 'twins'], twins: ['single'], busy: ['every'], every: ['busy'] };
  while (out.length < BAND.wishes) { const last = out[out.length - 1], i = Math.max(0, l.findIndex(x => !(bad[last] || []).includes(x))); out.push(l.splice(i, 1)[0]); } return out;
}
const wishBars = (s: State) => BAND.each[hard(s)];
/** when shout n is judged, ms after the band starts */
const wishAt = (s: State, n: number) => (BAND.warm + (n + 1) * wishBars(s)) * bar(s);
function judge(s: State) {
  const w = wish(s.wishes[s.wish]), all = table(s), did = all.filter(p => w.ok(p.pat, half(s))), room = all.filter(here), every = room.length > 1 && room.every(p => did.includes(p));
  did.forEach(p => { p.hits++; earn(s, p, PAY.wish + (every ? PAY.all : 0)); }); s.did = did.map(p => p.rid); s.wish++; all.forEach(p => { p.plan = 0; }); s.v++;
}
function endBand(s: State, now: number) {
  table(s).forEach(p => { p.band = { inst: p.inst, pat: p.pat.slice() }; p.marks[s.round] = (100 * p.hits) / BAND.wishes; p.notes[s.round] = `${p.hits} of ${BAND.wishes} shouts`; p.done = false; p.plan = now + (2000 + Math.random() * 6000) / RATE; });
  if (votes(s)) to(s, { k: 'vote', at: now }); else to(s, { k: 'marks', at: now });
}
function tally(s: State, pay: number, what: string) { const n: Record<string, number> = {}; table(s).forEach(p => { if (p.fave && s.players[p.fave]) n[p.fave] = (n[p.fave] || 0) + 1; }); s.stars = n; table(s).forEach(p => { const k = n[p.rid] || 0; if (k) { earn(s, p, k * pay); p.notes[s.round] = [p.notes[s.round], `${k} ${what}${k > 1 ? 's' : ''}`].filter(Boolean).join(', '); } }); }
function endEar(s: State, now: number) {
  table(s).forEach(p => { const c = close(s.hidden!, p.pat); earn(s, p, PAY.ear * c.part + (c.part === 1 ? PAY.exact : 0)); p.marks[s.round] = 100 * c.part; p.notes[s.round] = c.part === 1 ? 'Every single light!' : `${c.right} of ${c.of} lights${c.wrong ? `, ${c.wrong} wrong` : ''}`; }); to(s, { k: 'shown', at: now });
}
function endMake(s: State, now: number) {
  table(s).forEach(p => { p.beat = { pat: p.pat.slice(), back: p.back, style: s.styles[s.round] || 0 }; }); s.line = shuffle(table(s).filter(p => lights(p.pat) > 0).map(p => p.rid)); if (s.line.length) show(s, 0, now); else endBattle(s, now);
}
function show(s: State, i: number, now: number) { table(s).forEach(p => { p.plan = now + (bar(s) * (1.5 + Math.random() * 2)); }); to(s, { k: 'show', at: now + 1000 / RATE, i }); }
function endBattle(s: State, now: number) {
  s.results = table(s).map(p => {
    const g = groove(p.beat ? p.beat.pat : none(), half(s)), l = table(s).filter(q => q.rid !== p.rid && q.rates[p.rid]).map(q => q.rates[p.rid]), room = l.length ? Math.round((50 * (l.reduce((a, x) => a + x, 0) / l.length - 1)) / 2) : null, crowd = room === null ? g.mark : Math.round(g.mark / 2);
    earn(s, p, crowd + (room || 0)); p.marks[s.round] = crowd + (room || 0); p.notes[s.round] = room === null ? `The crowd gave it ${crowd}` : `Crowd ${crowd}, room ${room}`; return { rid: p.rid, crowd, room, good: g.good, bad: g.bad };
  }).sort((a, b) => b.crowd + (b.room || 0) - a.crowd - (a.room || 0)); to(s, { k: 'marks', at: now });
}
function next(s: State, now: number) { if (s.round + 1 < s.rounds.length) { s.round++; to(s, { k: 'intro', at: now }); } else to(s, { k: 'over', at: now }); }

// ---------- computer players ----------
/** a few lights moved about */
const nudge = (p: Pat, h: boolean, n: number): Pat => { const q = p.slice(); for (let i = 0; i < n; i++) { const r = Math.floor(Math.random() * ROWS), s = Math.floor(Math.random() * 16) & (h ? ~1 : ~0); q[r] ^= 1 << s; } return q; };
const fit = (p: Pat, h: boolean) => (h ? p.map(r => r & EVEN) : p.slice());
/** a beat that does what the crowd wants, or null */
export function answer(from: Pat, id: string, h: boolean): Pat | null {
  const w = wish(id), g = h ? 2 : 1; if (w.ok(from, h)) return from;
  const made: Record<string, () => Pat> = { one: () => from.map((r, i) => (i ? r : r | 1)), mine: () => from.map((r, i) => (i === MINE ? r | (1 << 6) | (1 << 14) : r)), three: () => [1, 1 << 8, 0, 1 << 14], stop: () => from.map(r => (r | 1) & (h ? 0xff : 0xfff)), busy: () => from.map((r, i) => (i < 2 ? r | (EVEN << 0) : r)), every: () => from.map((r, i) => r | (1 << (i * 4))), single: () => [0, 0x1111, 0, 0], twins: () => from.map((r, i) => (i ? r : r | 1 | (1 << g) | (1 << (2 * g)))), again: () => from.map(r => { const t = r & 255 || 1; return t | (t << 8); }), late: () => from.map((r, i) => (i === 1 ? r | (1 << 4) | (1 << 8) | (1 << 12) : r) & ~1), solo: () => [0, 0, 0, 0x4411] };
  const p = fit(made[id](), h); return w.ok(p, h) ? p : null;
}
function bots(s: State, now: number) {
  const ph = s.phase as { k: Key; at: number; i?: number }, h = half(s); for (const p of table(s)) {
    if (!p.bot) continue; const go = p.plan && now >= p.plan, skill = [0.5, 0.78, 0.95][p.level];
    switch (ph.k) {
      case 'lab': if (go && !p.done) { p.snd = { toy: Math.floor(Math.random() * TOYS), rate: [0.7, 0.85, 1, 1.25, 1.5][Math.floor(Math.random() * 5)], id: '' }; p.done = true; s.v++; } break;
      case 'parade': case 'vote': if (go && !p.fave && votes(s)) { const l = table(s).filter(q => q.rid !== p.rid), best = l.slice().sort((a, b) => b.hits - a.hits)[0]; p.fave = (ph.k === 'vote' && Math.random() < 0.5 ? best : l[Math.floor(Math.random() * l.length)]).rid; s.v++; } break;
      case 'ear': if (go && !p.done) { const want = s.hidden!; if (lights(p.pat) >= lights(want)) { p.done = true; } else { let q = p.pat.slice(); for (let r = 0; r < ROWS; r++) for (let i = 0; i < 16; i++) if (bit(want, r, i) && !bit(q, r, i) && Math.random() < 0.3) { q[r] |= Math.random() < skill ? 1 << i : 1 << ((i + (h ? 2 : 1)) % 16); } p.pat = q; p.plan = now + (2500 + Math.random() * 4000) / RATE; } s.v++; } break;
      case 'band': {
        if (!lights(p.pat) && now > ph.at) { const l = inst(p.inst).stock; p.pat = fit(l[Math.floor(Math.random() * l.length)], h); p.pat[MINE] = h ? 1 << 14 : 1 << (Math.random() < 0.5 ? 11 : 14); s.v++; }
        if (s.wish >= s.wishes.length || now < ph.at + wishAt(s, s.wish) - wishBars(s) * bar(s)) break; if (!p.plan) { p.plan = now + (0.25 + Math.random() * 0.55) * wishBars(s) * bar(s); break; }
        if (go) { p.plan = now + 1e7; if (Math.random() < skill) { const a = answer(p.pat, s.wishes[s.wish], h); if (a) p.pat = a; } else p.pat = nudge(p.pat, h, 2); s.v++; } break;
      }
      case 'make': if (go && !p.done) { const l = inst('drums').stock[s.styles[s.round] === 1 ? 1 : 0]; let q = fit(l, h); q[MINE] = fit([1 << 6 | 1 << 14, 0, 0, 0], h)[0]; q = nudge(q, h, Math.round((1 - skill) * 12) + 1); p.pat = q; p.back = Math.floor(Math.random() * BACKS.length); p.done = true; s.v++; } break;
      case 'show': { const who = s.line[ph.i || 0]; if (go && who !== p.rid && !p.rates[who]) { const m = groove(s.players[who].beat!.pat, h).mark + (Math.random() - 0.5) * 50; p.rates[who] = m > 78 ? 3 : m > 45 ? 2 : 1; s.v++; } break; }
    }
  }
}

// ---------- what phones send ----------
const patOf = (x: unknown, h: boolean): Pat | null => (Array.isArray(x) && x.length === ROWS && x.every(n => typeof n === 'number' && n >= 0 && n < 65536 && n % 1 === 0) ? (h ? x.map(n => n & EVEN) : x.slice()) : null);
function act(s: State, rid: string, a: any, now: number) {
  if (!own(s.players, rid) || !a) return; const p = s.players[rid], ph = s.phase;
  if (ph.k === 'lobby') { if (a.k === 'icon') { p.icon = freeIcon(s, p.icon + 1, rid); s.v++; } else if (a.k === 'side') { const m = String(s.settings.teams); if ((m === 'gb' || m === 'ak' || m === 'pick') && (a.s === 'A' || a.s === 'B')) { p.picks[m] = a.s; s.v++; } } return; }
  if (!s.order.includes(rid)) return;
  // a recording can come again at any time, if the TV has lost it: only under the name this player's sound already has
  if (a.k === 'clip') { if (p.snd.id && a.id === p.snd.id && clean(a.clip) && !clips.has(a.id)) { clips.set(a.id, a.clip); s.v++; } return; }
  if (ph.k === 'over' || a.at !== ph.at) return;
  switch (a.k) {
    case 'snd': {
      if (ph.k !== 'lab') return; const toy = Number(a.toy), rate = Number(a.rate); if (!(toy >= 0 && toy < TOYS && toy % 1 === 0) || !(rate >= 0.4 && rate <= 2.5)) return; let id = '';
      if (a.clip !== undefined) { if (!clean(a.clip) || typeof a.id !== 'string' || !/^[a-z0-9]{6,20}$/.test(a.id)) return; id = a.id; if (p.snd.id) clips.delete(p.snd.id); if (clips.has(id)) return; clips.set(id, a.clip); } else if (p.snd.id) clips.delete(p.snd.id);
      p.snd = { toy, rate, id }; p.done = true; s.v++; return;
    }
    case 'pat': { if (ph.k !== 'ear' && ph.k !== 'band' && ph.k !== 'make') return; const q = patOf(a.p, half(s)); if (!q) return; if (ph.k === 'ear') for (let r = 0; r < ROWS; r++) if (!s.hidden![r]) q[r] = 0; p.pat = q; if (typeof a.b === 'number' && BACKS[a.b]) p.back = a.b; s.v++; return; }
    case 'done': if ((ph.k === 'ear' || ph.k === 'make' || ph.k === 'lab') && typeof a.on === 'boolean') { p.done = a.on; s.v++; } return;
    case 'fave': if ((ph.k === 'parade' || ph.k === 'vote') && own(s.players, a.who) && a.who !== rid && s.order.includes(a.who) && votes(s)) { p.fave = a.who; s.v++; } return;
    case 'rate': if (ph.k === 'show' && a.i === ph.i && s.line[ph.i || 0] !== rid && [1, 2, 3].includes(a.n)) { p.rates[s.line[ph.i || 0]] = a.n; s.v++; } return;
  }
}
const clean = (x: unknown): x is string => typeof x === 'string' && x.length > 100 && x.length <= CLIP && /^[A-Za-z0-9+/=]+$/.test(x);

// ---------- the clock ----------
function deadline(s: State): number {
  const ph = s.phase; if (ph.k === 'lobby' || ph.k === 'over') return 0; const n = hard(s), t = (ms: number) => ph.at + ms / RATE;
  switch (ph.k) {
    case 'intro': return t(T.intro); case 'lab': return t(T.lab[n]); case 'parade': return t(T.parade * s.order.length + (votes(s) ? T.faves : 1500)); case 'ear': return t(T.ear[n]); case 'shown': return t(T.shown); case 'vote': return t(T.vote); case 'make': return t(T.make[n]); case 'marks': return t(T.marks);
    case 'band': return ph.at + wishAt(s, BAND.wishes - 1) + BAND.end * bar(s); case 'show': return ph.at + SHOW * bar(s) + T.rate / RATE;
  }
}
const all = (s: State, f: (p: Player) => boolean) => { const l = table(s).filter(here); return l.length > 0 && l.every(f); };
/** everybody has finished, so there is no need to wait: but never before people have had a moment */
function early(s: State, now: number): boolean {
  const ph = s.phase; if (ph.k === 'lobby' || ph.k === 'over' || now < ph.at + 2500 / RATE) return false; const people = table(s).some(p => !p.bot && p.online);
  switch (ph.k) {
    case 'lab': case 'ear': case 'make': return people && all(s, p => p.done); case 'vote': return people && all(s, p => !!p.fave);
    case 'parade': return people && votes(s) && now > ph.at + (T.parade * s.order.length + 1500) / RATE && all(s, p => !!p.fave); case 'show': { const w = s.line[ph.i || 0]; return people && now > ph.at + SHOW * bar(s) && all(s, p => p.rid === w || !!p.rates[w]); } default: return false;
  }
}
function advance(s: State, now: number): boolean {
  const v = s.v, ph = s.phase; if (ph.k === 'lobby' || ph.k === 'over') return false; bots(s, now);
  if (ph.k === 'band' && s.wish < s.wishes.length && now >= ph.at + wishAt(s, s.wish) + 250 / RATE) judge(s);
  if (now >= deadline(s) || early(s, now)) switch (ph.k) {
    case 'intro': open(s, now); break; case 'lab': table(s).forEach(p => { p.fave = ''; p.plan = now + (T.parade * s.order.length + Math.random() * 4000) / RATE; }); to(s, { k: 'parade', at: now }); break;
    case 'parade': tally(s, PAY.fave, 'vote'); to(s, { k: 'marks', at: now }); break; case 'ear': endEar(s, now); break; case 'band': endBand(s, now); break; case 'vote': tally(s, PAY.star, 'star'); to(s, { k: 'marks', at: now }); break;
    case 'make': endMake(s, now); break; case 'show': if ((ph.i || 0) + 1 < s.line.length) show(s, (ph.i || 0) + 1, now); else endBattle(s, now); break; case 'shown': case 'marks': next(s, now); break;
  }
  return s.v !== v;
}
/** a saved game picked up again: what was going on starts from its beginning, and keeps what people had made. The recordings are not in what was saved, so their phones are asked for them */
function wake(s: State, now: number) {
  const ph = s.phase; if (ph.k === 'lobby' || ph.k === 'over') return; table(s).forEach(p => { if (p.plan) p.plan = now + 4000; });
  if (ph.k === 'band') { table(s).forEach(p => { p.score -= p.got[s.round] || 0; p.got[s.round] = 0; p.hits = 0; }); s.wish = 0; s.did = null; } to(s, { ...ph, at: now });
}

// ---------- who may see what ----------
export function viewFor(s: State, rid: string | null): View {
  const ph = s.phase, k = ph.k, m = String(s.settings.teams), me = rid && own(s.players, rid) ? s.players[rid] : null, side = k === 'lobby' ? sidesNow(s) : null, over = k === 'over', shown = k !== 'ear', who = k === 'show' ? s.players[s.line[(ph as { i?: number }).i || 0]] : null, avg = (l: (number | null)[]) => { const x = l.filter((n): n is number => typeof n === 'number'); return x.length ? x.reduce((a, n) => a + n, 0) / x.length : null; };
  const players = table(s).map((p): PubPlayer => { const mark = p.marks[s.round], end = avg(p.marks); return { rid: p.rid, name: p.name, bot: p.bot, level: p.level, online: p.online, icon: p.icon, side: side ? side[p.rid] : p.side, score: p.score, got: p.got, notes: p.notes, done: p.done, inst: p.inst, snd: p.snd, on: k === 'ear' ? 0 : lights(p.pat), pat: k === 'band' || k === 'shown' || k === 'vote' ? p.pat : null, beat: over || k === 'marks' ? p.beat : null, band: over ? p.band : null, hits: p.hits, voted: !!p.fave || (!!who && (who.rid === p.rid || !!p.rates[who.rid])), grade: k === 'marks' && typeof mark === 'number' ? grade(mark) : '', overall: over && end !== null ? grade(end) : '' }; });
  return {
    game: 'beats', v: s.v, settings: s.settings, phase: s.phase, until: deadline(s), solo: solo(s), rate: RATE, half: half(s), rounds: s.rounds, round: s.round, kind: kind(s), style: s.styles[s.round] || 0,
    // the TV has to play the hidden beat, and so does a phone that stands in for it. Nothing on a phone's own screen reads it before the end
    hidden: k === 'ear' || k === 'shown' ? s.hidden : null, clue: (k === 'ear' || !shown) && s.hidden ? s.hidden.map(count) : [], wishes: k === 'band' ? s.wishes.slice(0, s.wish + 1) : [], wish: s.wish, did: s.did,
    now: who && who.beat ? { pat: who.beat.pat, back: who.beat.back, snd: who.snd, i: (ph as { i?: number }).i || 0, of: s.line.length } : null, results: k === 'marks' ? s.results : [], stars: k === 'marks' ? s.stars : {},
    sides: solo(s) ? [] : ['A', 'B'].map((id, i) => ({ id, name: TEAMS[m][i], score: players.filter(p => p.side === id).reduce((a, p) => a + p.score, 0) })), players,
    ...(me ? { you: { rid: me.rid, pat: me.pat, back: me.back, fave: me.fave, mine: !!who && who.rid === me.rid, rated: who ? me.rates[who.rid] || 0 : 0, need: !!me.snd.id && !clips.has(me.snd.id) } } : {}),
  };
}
export const RULES: GameRules<State, View> = {
  id: 'beats', dir: 'beats/', title: 'Bauble Beats', tagline: 'Make a sound. Build a beat.', maxPlayers: 8, levels: LEVELS, botNames: ['Bongo', 'Maraca', 'Banjo', 'Kazoo', 'Cymbal', 'Ukulele', 'Tuba'],
  settings: [
    { key: 'teams', label: 'Sides', opts: [{ name: 'Solo', v: 'solo' }, { name: 'Girls v boys', v: 'gb' }, { name: 'Adults v kids', v: 'ak' }, { name: 'Pick teams', v: 'pick' }, { name: 'Random', v: 'random' }] },
    { key: 'hard', label: 'Difficulty', opts: [{ name: 'Easy', small: 'Eight lights a row', v: 0 }, { name: 'Medium', small: 'Sixteen lights', v: 1 }, { name: 'Hard', small: 'Less time', v: 2 }] },
    { key: 'rounds', label: 'Rounds', opts: [{ name: 'Three', small: '7 min', v: 3 }, { name: 'Four', small: '9 min', v: 4 }, { name: 'Six', small: '14 min', v: 6 }] },
    { key: 'mic', label: 'Your own sounds', opts: [{ name: 'Record them', small: 'Phone microphone', v: true }, { name: 'Toy sounds', small: 'No microphone', v: false }] },
  ],
  newGame, seated, canStart, start, act, advance, wake, viewFor, speedUp: by => { RATE = by; },
};
