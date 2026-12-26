// Wrap Stars: the rules. A rapper raps in time with the music and everyone taps along, or taps it back, on four pads, for 1 to 8, in two sides or everyone alone. No DOM.
// Nothing here waits for anything but the clock: a song starts at a moment on the host's clock, and every phone sends the moments it was tapped.
// People hear a TV late, and each phone's clock is a little out, so a sound check finds out how late each player taps and every tap of theirs is judged by that.
import type { GameRules, PartyState, Seat, SettingValue } from '../party/types';
import { perHead } from '../party/fair';
import { grade } from '../party/grade';
import { ANSWER, BEATS, HARD, HOW, INSANE, MEDIUM, ROUNDS, WORTH, depth, lineAt, lineFor, slackOf, span, taps, tempoOf, wait, type Note, type Spot } from './rounds';
import { blank, drift, jam, jamPerfect, jamWorth, lagOf, median, perfect, tap, worth, type Tally, type Tap } from './judge';

/** what a player's last tap did, for their paper doll. n: counts up. q: 0 a miss, 1 near, 2 perfect, 3 in time but worth nothing. l: what the last few earned, for the points that fly up: n, and how many; twice: a perfect run, which doubled the line */
export interface Last { n: number; p: number; q: number; l: { n: number; v: number; twice?: boolean }[] }
export interface Player extends Seat {
  icon: number; picks: Record<string, string>; side: string; /** any pad will do */ any: boolean;
  /** how long after a beat they tap when they are in time, ms. null: not known yet */ lag: number | null; /** a computer player's lag means nothing if a person takes the seat */ auto: boolean;
  score: number; got: number[]; /** for each line of the song: which pads are theirs, how it is going, their taps and what it has earned. Only up to the line after the one that is on */ own: number[]; y: Tally[]; taps: Tap[][]; pts: number[]; /** taps of the sound check */ claps: number[]; plan: Tap[]; last: Last; frac: number; birds: number;
  /** how well each line of this song went, 0 to 1, if they were here for it; each round out of a hundred, null if they weren't there; and the perfects and near misses of each round */ went: number[]; marks: (number | null)[]; hits: [number, number][];
}
export type Phase = { k: 'lobby' } | { k: 'check' | 'intro' | 'song' | 'marks' | 'over'; at: number };
export interface State extends PartyState { game: 'wrap'; players: Record<string, Player>; phase: Phase; order: string[]; set: number[]; round: number; line: number; mood: number; /** how the room did on the line just gone */ was: { line: number; room: number } | null; /** Insane may be chosen */ open: boolean; /** and it was this game that opened it */ won: boolean }
export interface PubPlayer { rid: string; name: string; bot: boolean; level: number; online: boolean; icon: number; side: string; any: boolean; score: number; got: number[]; own: number[]; last: Last; /** the line just gone, 0 to 1 */ frac: number; birds: number; /** has been heard tapping in the sound check */ heard: boolean; /** for the round just played, and for the whole game */ grade: string; overall: string; /** perfects and near misses, round by round */ hits: [number, number][] }
export interface View {
  game: 'wrap'; v: number; settings: Record<string, SettingValue>; phase: Phase; until: number; solo: boolean; /** sped up for a test */ rate: number; /** how fast the songs go, that and the difficulty together */ tempo: number; /** 0 Easy to 3 Insane */ level: number; open: boolean; won: boolean;
  /** which of ROUNDS each round is, and which one is on */ set: number[]; round: number; line: number; mood: number; was: State['was'];
  /** how late the room hears the sound, ms */ lag: number;
  sides: { id: string; name: string; score: number; each: number }[]; players: PubPlayer[];
  you?: { rid: string; lag: number; own: number[]; any: boolean; taps: number };
}

export const T = { sec: 1000, lead: 2600, intro: 9500, marks: 9000 };
let RATE = 1;
export const LEVELS = ['Off beat', 'On beat', 'Superstar'];
export const TEAMS: Record<string, [string, string]> = { gb: ['Girls', 'Boys'], ak: ['Grown-ups', 'Kids'], pick: ['Ribbons', 'Bows'], random: ['Ribbons', 'Bows'] };
export const SETS: Record<number, number[]> = { 2: [0, 5], 4: [0, 1, 3, 5], 6: [0, 1, 2, 3, 4, 5] };
export const ICONS = 12;
/** the sound check: a count of four, then sixteen beats to tap along with. Its tune is mixed to this */
export const CHECK = { bpm: 96, count: 4, beats: 28, claps: 16 };
/** how long after a line's end the last taps may still be on their way */
const LATE = 420;

const shuffle = <X>(a: X[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const own = (o: object, k: unknown): k is string => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const everyone = (s: State) => Object.keys(s.players).map(k => s.players[k]).sort((a, b) => a.joined - b.joined);
const table = (s: State) => (s.phase.k === 'lobby' ? everyone(s) : s.order.map(r => s.players[r]));
export const solo = (s: { settings: Record<string, SettingValue> }) => s.settings.teams === 'solo';
const here = (p: Player) => p.bot || p.online;
function to(s: State, p: Phase) { s.phase = p; s.v++; }
/** the round that is on: its number in ROUNDS */
export const which = (s: { set: number[]; round: number }) => s.set[s.round] || 0;
/** milliseconds a beat */
export const beatMs = (r: number, rate: number) => 60000 / ROUNDS[r].bpm / rate;
/** how hard this game is, 0 to 3 */
export const levelOf = (s: { settings: Record<string, SettingValue> }) => { const n = Number(s.settings.hard); return HOW[n] ? n : MEDIUM; };
/** where the game has got to, which is what makes it harder */
export const spot = (s: { settings: Record<string, SettingValue>; round: number; set: number[] }): Spot => ({ level: levelOf(s), round: s.round, rounds: Math.max(1, s.set.length) });
const tempo = (s: State) => RATE * tempoOf(spot(s)), songMs = (s: State) => beatMs(which(s), tempo(s)), song = (s: State) => ROUNDS[which(s)], lines = (s: State) => song(s).lines.length;
/** how hard a line of the round that is on is */
export const depthOf = (s: { settings: Record<string, SettingValue>; round: number; set: number[] }, i: number) => depth(spot(s), ROUNDS[which(s)], i);
const slack = (s: State, i: number) => slackOf(depthOf(s, i), songMs(s) * RATE) / RATE;
/** whether Insane has been opened on this screen. main.ts keeps it */
export const memory = { open: () => false, keep: () => {} };
const checkMs = () => 60000 / CHECK.bpm / RATE;

// ---------- the lobby ----------
const fresh = () => ({ side: '', score: 0, got: [] as number[], own: [] as number[], y: [] as Tally[], taps: [] as Tap[][], pts: [] as number[], claps: [] as number[], plan: [] as Tap[], last: { n: 0, p: 0, q: 0, l: [] } as Last, frac: 0, birds: 0, went: [] as number[], marks: [] as (number | null)[], hits: [] as [number, number][] });
function newGame(prev?: State): State {
  const s: State = { game: 'wrap', v: 1, players: {}, settings: { teams: 'solo', hard: MEDIUM, rounds: 6 }, phase: { k: 'lobby' }, order: [], set: [], round: 0, line: 0, mood: 0.5, was: null, open: memory.open(), won: false };
  if (prev) { s.open = s.open || prev.open; s.settings = { ...prev.settings }; everyone(prev).filter(here).forEach(p => { s.players[p.rid] = { ...p, ...fresh() }; }); }
  return s;
}
function freeIcon(s: State, from: number, me: string) { const used = everyone(s).filter(p => p.rid !== me).map(p => p.icon); for (let i = 0; i < ICONS; i++) if (!used.includes((from + i) % ICONS)) return (from + i) % ICONS; return 0; }
function seated(s: State, rid: string) { const p = s.players[rid]; Object.assign(p, { icon: freeIcon(s, 0, rid), picks: {}, any: false, lag: null, auto: p.bot, ...fresh() }); }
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
  all.forEach(p => { Object.assign(p, fresh(), { side: side[p.rid] }); }); s.order = everyone(s).map(p => p.rid); s.set = (SETS[Number(s.settings.rounds)] || SETS[6]).slice(); s.round = 0; s.line = 0; s.mood = 0.5; s.was = null; s.won = false;
  // people who have played this evening are in time already
  if (all.some(p => !p.bot && p.lag === null)) to(s, { k: 'check', at: now + T.lead / RATE }); else to(s, { k: 'intro', at: now });
}

// ---------- the clock's own business ----------
/** how late people here hear the TV */
export function roomLag(s: State) { const l = table(s).filter(p => !p.bot && p.lag !== null).map(p => p.lag!); return l.length ? median(l) : 120; }
const lagFor = (s: State, p: Player) => (p.lag === null ? roomLag(s) : p.lag);
function checked(s: State, now: number) {
  table(s).forEach(p => { if (!p.bot && p.claps.length) { const l = lagOf(p.claps, checkMs(), CHECK.count * checkMs()); if (l !== null) p.lag = l; } p.claps = []; }); to(s, { k: 'intro', at: now });
}
/** a song begins. Lines are made ready one ahead, because in most rounds they follow one another without a gap */
function begin(s: State) { s.line = 0; table(s).forEach(p => { p.own = []; p.y = []; p.taps = []; p.pts = []; p.plan = []; p.went = []; p.hits[s.round] = [0, 0]; }); prepare(s, 0); prepare(s, 1); }
/** who has which sound in a line, and what the computer players are going to do about it */
function prepare(s: State, i: number) {
  const R = song(s); if (i >= R.lines.length) return; const free = R.lines[i].free, notes = taps(R, i, depthOf(s, i)), all = table(s), ms = songMs(s), from = (lineAt(R, i) + wait(R)) * ms;
  // with one sound each, everyone who is here gets one, and spare sounds go round again; with more people than sounds, they double up. They keep them for three lines
  const crew = R.twist === 'band' ? all.filter(here) : all, give = new Map<string, number>(); if (R.twist === 'band' && crew.length) for (let k = 0; k < Math.max(4, crew.length); k++) { const p = crew[(k + Math.floor(i / 3)) % crew.length]; give.set(p.rid, (give.get(p.rid) || 0) | (1 << (k % 4))); }
  all.forEach(p => {
    p.own[i] = R.twist === 'band' ? give.get(p.rid) || 1 : 15; p.y[i] = blank(free ? 16 : notes.length); p.taps[i] = []; p.pts[i] = 0; if (!p.bot) return;
    const slop = [85, 48, 24][p.level] / RATE, miss = [0.24, 0.1, 0.03][p.level], wild = () => (Math.random() + Math.random() + Math.random() - 1.5) * slop * 1.4, lag = roomLag(s);
    if (free) shuffle(Array.from({ length: 15 }, (_, k) => k)).slice(0, 4 + p.level * 2).sort((a, b) => a - b).forEach((k, n) => p.plan.push([from + (k * ms) / 2 + wild() * 0.7 + lag, (n * 3 + i) % 4]));
    else notes.forEach(n => { if (p.own[i] & (1 << n.p) && Math.random() > miss) p.plan.push([from + n.t * ms + wild() + lag, Math.random() < miss * 0.4 && R.twist !== 'band' ? (n.p + 1) % 4 : n.p]); }); p.plan.sort((a, b) => a[0] - b[0]);
  });
}
/** points for a player, up or down, shown flying up from their doll */
function earn(s: State, p: Player, i: number, v: number, pad: number, q: number, twice = false) {
  p.pts[i] += v; p.score += v; p.got[s.round] = (p.got[s.round] || 0) + v; const n = p.last.n + 1; p.last = { n, p: pad, q, l: [...p.last.l, { n, v, ...(twice ? { twice } : {}) }].slice(-5) }; s.v++;
}
/** the line is over: a perfect run counts double, and the room's mood moves */
function close(s: State) {
  const R = song(s), i = s.line, d = depthOf(s, i), notes = taps(R, i, d), ms = songMs(s), free = R.lines[i].free; let sum = 0, n = 0;
  table(s).forEach(p => {
    const y = p.y[i]; if (!y) return; const f = free ? jamWorth(y) : worth(notes, y, p.own[i]), run = !p.any && (free ? jamPerfect(y) : perfect(notes, y, p.own[i])); p.frac = f; if (here(p)) { sum += f; n++; p.went.push(f); }
    if (run && p.pts[i] > 0) { p.birds++; earn(s, p, i, p.pts[i], p.last.p, 2, true); }
    // a phone that is steadily early or late is out of time with the room, not its owner: move with it, a little each line
    if (!p.bot && !free) { const o = drift(notes, p.taps[i], ms, p.own[i]); if (o !== null) p.lag = Math.round(Math.max(-150, Math.min(600, lagFor(s, p) + o * (p.lag === null || Math.abs(o) > GOODLAG ? 0.85 : 0.3)))); }
  });
  const room = n ? sum / n : 0, much = span(R) > ANSWER ? 0.55 : 0.35; s.mood = s.mood * (1 - much) + room * much; s.was = { line: i, room }; s.v++;
}
const GOODLAG = 90;

// ---------- what phones send ----------
function act(s: State, rid: string, a: any, now: number) {
  if (!own(s.players, rid) || !a) return; const p = s.players[rid], ph = s.phase;
  if (ph.k === 'lobby' || a.k === 'any') switch (a.k) {
    // someone here has opened Insane on another screen
    case 'open': if (!s.open) { s.open = true; s.v++; } return;
    case 'icon': if (ph.k === 'lobby') { p.icon = freeIcon(s, p.icon + 1, rid); s.v++; } return;
    case 'side': { const m = String(s.settings.teams); if ((m === 'gb' || m === 'ak' || m === 'pick') && (a.s === 'A' || a.s === 'B')) { p.picks[m] = a.s; s.v++; } return; }
    case 'any': if (typeof a.on === 'boolean' && ph.k !== 'song' && ph.k !== 'over') { p.any = a.on; s.v++; } return;
    default: return;
  }
  if (a.k !== 'tap' || !s.order.includes(rid) || !Array.isArray(a.l) || (ph.k !== 'song' && ph.k !== 'check') || a.at !== ph.at) return;
  for (const x of a.l.slice(0, 24)) if (Array.isArray(x) && typeof x[0] === 'number' && isFinite(x[0]) && [0, 1, 2, 3].includes(x[1]) && x[0] < now - ph.at + 1500) strike(s, p, x[0], x[1]);
}
/** t: milliseconds since the song started, on the player's own phone */
function strike(s: State, p: Player, t: number, pad: number) {
  if (s.phase.k === 'check') { if (p.claps.length < 60) p.claps.push(t); p.last = { ...p.last, n: p.last.n + 1, p: pad, q: 1 }; s.v++; return; }
  // its own time says which line a tap belongs to: it may arrive when the next one has begun
  const R = song(s), ms = songMs(s), x0 = t - lagFor(s, p), i = lineFor(R, x0 / ms); if (i < s.line || i > s.line + 1 || !p.y[i] || p.taps[i].length >= 60) return;
  const x = x0 - (lineAt(R, i) + wait(R)) * ms; if (x < -0.45 * ms || x > ANSWER * ms) return; // while the rapper is showing how it goes, and during the count, tap all you like
  const d = depthOf(s, i), k = slack(s, i), full = WORTH(d), q = R.lines[i].free ? jam(p.y[i], [x, pad], ms, p.taps[i].map(z => z[1]), k) : tap(taps(R, i, d), p.y[i], [x, pad], ms, p.own[i], p.any, k); p.taps[i].push([x, pad]);
  if (q > 0) p.hits[s.round][q === 2 ? 0 : 1]++; if (q > 0) earn(s, p, i, q === 2 ? full : full / 2, pad, q); else if (q < 0) { p.last = { ...p.last, n: p.last.n + 1, p: pad, q: 3 }; s.v++; } else earn(s, p, i, -Math.min(full / 2, p.pts[i]), pad, 0);
}

// ---------- the clock ----------
/** all six rounds on Hard, with a person playing, open Insane */
function finish(s: State, now: number) { if (levelOf(s) === HARD && s.set.length === ROUNDS.length && table(s).some(p => !p.bot)) { s.won = !s.open; s.open = true; memory.keep(); } to(s, { k: 'over', at: now }); }
/** when the line that is on has been answered and the last taps are in */
const lineEnd = (s: State) => (lineAt(song(s), s.line) + wait(song(s)) + ANSWER) * songMs(s) + Math.max(0, Math.min(450, roomLag(s))) / RATE + LATE / RATE;
function deadline(s: State): number {
  const ph = s.phase; if (ph.k === 'lobby' || ph.k === 'over') return 0;
  if (ph.k === 'check') return ph.at + (CHECK.count + CHECK.claps + 4) * checkMs() + 500 / RATE;
  if (ph.k === 'song') return ph.at + BEATS * songMs(s) + 900 / RATE;
  return ph.at + (ph.k === 'intro' ? T.intro : T.marks) / RATE;
}
function advance(s: State, now: number): boolean {
  const v = s.v, ph = s.phase; if (ph.k === 'lobby' || ph.k === 'over') return false;
  table(s).forEach(p => { if (p.auto && !p.bot) { p.auto = false; p.lag = null; p.plan = []; } });
  if (ph.k === 'song') {
    const t = now - ph.at; table(s).forEach(p => { while (p.plan.length && p.plan[0][0] <= t) { const x = p.plan.shift()!; const was = p.lag; p.lag = roomLag(s); strike(s, p, x[0], x[1]); p.lag = was; } });
    if (s.line < lines(s) && t >= lineEnd(s)) { close(s); s.line++; prepare(s, s.line + 1); }
  }
  if (ph.k === 'check' && now < deadline(s)) table(s).forEach(p => { if (p.bot) { const n = Math.floor((now - ph.at) / checkMs()); if (n >= CHECK.count && n < CHECK.count + CHECK.claps && p.last.n < n - CHECK.count + 1) { p.last = { ...p.last, n: n - CHECK.count + 1, p: 0, q: 1 }; s.v++; } } });
  if (now >= deadline(s)) switch (ph.k) {
    case 'check': checked(s, now); break;
    case 'intro': s.was = null; s.mood = 0.5; to(s, { k: 'song', at: now + T.lead / RATE }); begin(s); break;
    case 'song': table(s).forEach(p => { p.marks[s.round] = p.went.length ? (100 * p.went.reduce((a, x) => a + x, 0)) / p.went.length : null; }); to(s, { k: 'marks', at: now }); break;
    case 'marks': if (s.round + 1 >= s.set.length) finish(s, now); else { s.round++; s.line = 0; to(s, { k: 'intro', at: now }); } break;
  }
  return s.v !== v;
}
/** picked up again after a while: a song can't be joined in the middle, so that round starts again */
function wake(s: State, now: number) {
  const k = s.phase.k; if (k === 'lobby' || k === 'over') return; if (k === 'check') { table(s).forEach(p => { p.claps = []; }); to(s, { k: 'check', at: now + 6000 }); return; }
  if (k === 'song') table(s).forEach(p => { p.score -= p.got[s.round] || 0; p.got[s.round] = 0; }); s.line = k === 'marks' ? s.line : 0; to(s, { k: k === 'marks' ? 'marks' : 'intro', at: now });
}

// ---------- what each screen may see ----------
/** what a point is worth to a side with fewer people on it */
export function each(s: State, side: string): number { if (solo(s) || s.phase.k === 'lobby') return 1; const mine = table(s).filter(p => p.side === side).length; return perHead(100, mine, s.order.length - mine) / 100; }
export const points = (s: State, p: Player) => Math.round(p.score * each(s, p.side));
const graded = (s: State, p: Player) => { const k = s.phase.k, m = p.marks[s.round], l = p.marks.filter((x): x is number => typeof x === 'number'); return { grade: k === 'marks' && typeof m === 'number' ? grade(m) : '', overall: k === 'over' && l.length ? grade(l.reduce((a, x) => a + x, 0) / l.length) : '' }; };
export function viewFor(s: State, rid: string | null): View {
  const now = s.phase.k === 'lobby' ? sidesNow(s) : null, m = String(s.settings.teams), all = table(s);
  const players: PubPlayer[] = all.map(p => ({ rid: p.rid, name: p.name, bot: p.bot, level: p.level, online: p.online, icon: p.icon, side: now ? now[p.rid] : p.side, any: p.any, score: points(s, p), got: p.got.map(g => Math.round(g * each(s, p.side))), own: p.own, last: { ...p.last, l: p.last.l.map(x => ({ ...x, v: Math.round(x.v * each(s, p.side)) })) }, frac: p.frac, birds: p.birds, heard: p.last.n > 4, hits: p.hits, ...graded(s, p) }));
  const me = rid !== null && own(s.players, rid) ? s.players[rid] : null;
  return {
    game: 'wrap', v: s.v, settings: s.settings, phase: s.phase, until: deadline(s), solo: solo(s), rate: RATE, tempo: tempo(s), level: levelOf(s), open: s.open, won: s.won, set: s.set, round: s.round, line: s.line, mood: s.mood, was: s.was, lag: Math.round(roomLag(s)),
    sides: solo(s) ? [] : ['A', 'B'].map((id, i) => ({ id, name: TEAMS[m][i], score: players.filter(p => p.side === id).reduce((a, p) => a + p.score, 0), each: each(s, id) })), players,
    ...(me ? { you: { rid: me.rid, lag: Math.round(lagFor(s, me)), own: me.own, any: me.any, taps: me.claps.length } } : {}),
  };
}
export type { Note };
export const RULES: GameRules<State, View> = {
  id: 'wrap', dir: 'wrap/', title: 'Wrap Stars', tagline: 'Hear the rap. Tap the beat.', maxPlayers: 8, levels: LEVELS, botNames: ['Ziggy', 'Noodle', 'Pickle', 'Biscuit', 'Waffle', 'Pepper', 'Teapot'],
  settings: [
    { key: 'teams', label: 'Sides', opts: [{ name: 'Solo', v: 'solo' }, { name: 'Girls v boys', v: 'gb' }, { name: 'Adults v kids', v: 'ak' }, { name: 'Pick teams', v: 'pick' }, { name: 'Random', v: 'random' }] },
    { key: 'hard', label: 'Difficulty', opts: [{ name: 'Easy', small: 'Climbs gently', v: 0 }, { name: 'Medium', small: 'Climbs steadily', v: 1 }, { name: 'Hard', small: 'Climbs fast', v: 2 }, { name: 'Insane', small: 'Hang on tight', v: INSANE }] },
    { key: 'rounds', label: 'Rounds', opts: [{ name: 'Two', small: '4 min', v: 2 }, { name: 'Four', small: '7 min', v: 4 }, { name: 'All six', small: '10 min', v: 6 }] },
  ],
  locked: (s, key, v) => (key === 'hard' && v === INSANE && !s.open ? 'Finish all six on Hard' : ''),
  newGame, seated, canStart, start, act, advance, wake, viewFor, speedUp: by => { RATE = by; },
};
