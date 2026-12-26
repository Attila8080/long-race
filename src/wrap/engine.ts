// Wrap Stars: the rules. A rapper says a line in time with the music and everyone taps it back on four pads, for 1 to 8, in two sides or everyone alone. No DOM.
// Nothing here waits for anything but the clock: a song starts at a moment on the host's clock, and every phone sends the moments it was tapped.
// People hear a TV late, and each phone's clock is a little out, so a sound check finds out how late each player taps and every tap of theirs is judged by that.
import type { GameRules, PartyState, Seat, SettingValue } from '../party/types';
import { perHead } from '../party/fair';
import { ANSWER, BEATS, CALL, HARD, HOW, INSANE, LINES, MEDIUM, ROUNDS, WORTH, answer, lineAt, type Note } from './rounds';
import { blank, clean, drift, freestyle, lagOf, median, tap, worth, type Tally, type Tap } from './judge';

/** what a player's last tap did, for their paper doll. n: counts up */
export interface Last { n: number; p: number; q: number }
export interface Player extends Seat {
  icon: number; picks: Record<string, string>; side: string; /** any pad will do */ any: boolean;
  /** how long after a beat they tap when they are in time, ms. null: not known yet */ lag: number | null; /** a computer player's lag means nothing if a person takes the seat */ auto: boolean;
  score: number; got: number[]; own: number; y: Tally; taps: Tap[]; plan: Tap[]; last: Last; frac: number; birds: number;
}
export type Phase = { k: 'lobby' } | { k: 'check' | 'intro' | 'song' | 'marks' | 'over'; at: number };
export interface State extends PartyState { game: 'wrap'; players: Record<string, Player>; phase: Phase; order: string[]; set: number[]; round: number; line: number; mood: number; /** how the room did on the line just gone */ was: { line: number; room: number } | null; /** Insane may be chosen */ open: boolean; /** and it was this game that opened it */ won: boolean }
export interface PubPlayer { rid: string; name: string; bot: boolean; level: number; online: boolean; icon: number; side: string; any: boolean; score: number; got: number[]; own: number; last: Last; /** the line just gone, 0 to 1 */ frac: number; birds: number; /** has been heard tapping in the sound check */ heard: boolean }
export interface View {
  game: 'wrap'; v: number; settings: Record<string, SettingValue>; phase: Phase; until: number; solo: boolean; /** sped up for a test */ rate: number; /** how fast the songs go, that and the difficulty together */ tempo: number; /** 0 Easy to 3 Insane */ level: number; open: boolean; won: boolean;
  /** which of ROUNDS each round is, and which one is on */ set: number[]; round: number; line: number; mood: number; was: State['was'];
  /** how late the room hears the sound, ms */ lag: number;
  sides: { id: string; name: string; score: number; each: number }[]; players: PubPlayer[];
  you?: { rid: string; lag: number; own: number; any: boolean; taps: number };
}

export const T = { sec: 1000, lead: 2600, intro: 9500, marks: 9000 };
let RATE = 1;
export const LEVELS = ['Off beat', 'On beat', 'Superstar'];
export const TEAMS: Record<string, [string, string]> = { gb: ['Girls', 'Boys'], ak: ['Grown-ups', 'Kids'], pick: ['Ribbons', 'Bows'], random: ['Ribbons', 'Bows'] };
export const SETS: Record<number, number[]> = { 2: [0, 5], 4: [0, 1, 3, 5], 6: [0, 1, 2, 3, 4, 5] };
export const ICONS = 12;
/** the sound check: a count of four, then sixteen beats to tap along with. Its tune is mixed to this */
export const CHECK = { bpm: 96, count: 4, beats: 28, claps: 16 };
/** a bird, for a line with nothing wrong in it */
export const BIRD = 200;
/** what any-pad players earn: it is easier, but it is still the rhythm that counts */
export const EASY = 0.8;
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
const tempo = (s: State) => RATE * HOW[levelOf(s)].tempo, songMs = (s: State) => beatMs(which(s), tempo(s)), slack = (s: State) => HOW[levelOf(s)].slack / RATE;
/** whether Insane has been opened on this screen. main.ts keeps it */
export const memory = { open: () => false, keep: () => {} };
const checkMs = () => 60000 / CHECK.bpm / RATE;

// ---------- the lobby ----------
const fresh = () => ({ side: '', score: 0, got: [] as number[], own: 15, y: blank(0), taps: [] as Tap[], plan: [] as Tap[], last: { n: 0, p: 0, q: 0 }, frac: 0, birds: 0 });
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
  table(s).forEach(p => { if (!p.bot && p.taps.length) { const l = lagOf(p.taps.map(x => x[0]), checkMs(), CHECK.count * checkMs()); if (l !== null) p.lag = l; } p.taps = []; }); to(s, { k: 'intro', at: now });
}
/** a line begins: who has which sound, and what the computer players are going to do about it */
function open(s: State, at: number) {
  const r = which(s), R = ROUNDS[r], i = s.line, notes = answer(R, i, levelOf(s)), all = table(s), ms = songMs(s), from = (lineAt(i) + CALL) * ms;
  // with one sound each, everyone who is here gets one, and spare sounds go round again; with more people than sounds, they double up
  const crew = R.twist === 'band' ? all.filter(here) : all, give = new Map<string, number>(); if (R.twist === 'band' && crew.length) for (let k = 0; k < Math.max(4, crew.length); k++) { const p = crew[(k + i) % crew.length]; give.set(p.rid, (give.get(p.rid) || 0) | (1 << (k % 4))); }
  all.forEach(p => {
    p.own = R.twist === 'band' ? give.get(p.rid) || 1 : 15; p.y = blank(notes.length); p.taps = []; p.plan = []; if (!p.bot) return;
    const slop = [85, 48, 24][p.level] / RATE, miss = [0.24, 0.1, 0.03][p.level], wild = () => (Math.random() + Math.random() + Math.random() - 1.5) * slop * 1.4, lag = roomLag(s);
    if (R.lines[i].free) { const n = 5 + p.level * 2; const slots = shuffle(Array.from({ length: 15 }, (_, k) => k)).slice(0, n).sort((a, b) => a - b); p.plan = slots.map(k => [from + (k * ms) / 2 + wild() * 0.7 + lag, Math.floor(Math.random() * 4)] as Tap); }
    else notes.forEach(n => { if (p.own & (1 << n.p) && Math.random() > miss) p.plan.push([from + n.t * ms + wild() + lag, Math.random() < miss * 0.4 && R.twist !== 'band' ? (n.p + 1) % 4 : n.p]); }); p.plan.sort((a, b) => a[0] - b[0]);
  });
  s.v++;
}
/** the line has been answered: points all round, and the room's mood */
function close(s: State) {
  const r = which(s), R = ROUNDS[r], i = s.line, notes = answer(R, i, levelOf(s)), ms = songMs(s), free = R.lines[i].free; let sum = 0, n = 0;
  table(s).forEach(p => {
    const f = free ? freestyle(p.taps, ms, Math.min(1.1 / RATE, slack(s))) : worth(notes, p.y, p.own), bird = free ? f >= 0.9 : clean(notes, p.y, p.own); p.frac = f; if (here(p)) { sum += f; n++; } if (bird) p.birds++;
    const pts = Math.round(f * 100) * 10 * (p.any ? EASY : 1) + (bird ? BIRD : 0); p.score += pts * WORTH(r); p.got[s.round] = (p.got[s.round] || 0) + pts * WORTH(r);
    // a phone that is steadily early or late is out of time with the room, not its owner: move with it, a little each line
    if (!p.bot && !free) { const d = drift(notes, p.taps, ms, p.own); if (d !== null) p.lag = Math.round(Math.max(-150, Math.min(600, lagFor(s, p) + d * (p.lag === null || Math.abs(d) > GOODLAG ? 0.85 : 0.3)))); }
  });
  const room = n ? sum / n : 0; s.mood = s.mood * 0.45 + room * 0.55; s.was = { line: i, room }; s.v++;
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
  if (p.taps.length >= 60) return;
  if (s.phase.k === 'check') { p.taps.push([t, pad]); p.last = { n: p.last.n + 1, p: pad, q: 1 }; s.v++; return; }
  if (s.line >= LINES) return; const r = which(s), ms = songMs(s), i = s.line, x = t - lagFor(s, p) - (lineAt(i) + CALL) * ms; if (x < -ms || x > (ANSWER + 0.6) * ms) return; // between lines, tap all you like
  const notes = answer(ROUNDS[r], i, levelOf(s)), k = slack(s); let q: number; p.taps.push([x, pad]);
  if (ROUNDS[r].lines[i].free) { const h = ms / 2, d = Math.abs(x - Math.round(x / h) * h); q = d <= 35 * k ? 2 : d <= 60 * k ? 1 : 0; } else q = tap(notes, p.y, [x, pad], ms, p.own, p.any, k);
  p.last = { n: p.last.n + 1, p: pad, q }; s.v++;
}

// ---------- the clock ----------
/** all six rounds on Hard, with a person playing, open Insane */
function finish(s: State, now: number) { if (levelOf(s) === HARD && s.set.length === ROUNDS.length && table(s).some(p => !p.bot)) { s.won = !s.open; s.open = true; memory.keep(); } to(s, { k: 'over', at: now }); }
/** when the line that is on has been answered and the last taps are in */
const lineEnd = (s: State) => (lineAt(s.line) + CALL + ANSWER) * songMs(s) + Math.max(0, Math.min(450, roomLag(s))) / RATE + LATE / RATE;
function deadline(s: State): number {
  const ph = s.phase; if (ph.k === 'lobby' || ph.k === 'over') return 0;
  if (ph.k === 'check') return ph.at + (CHECK.count + CHECK.claps + 4) * checkMs() + 500 / RATE;
  if (ph.k === 'song') return ph.at + BEATS * songMs(s) + 900 / RATE;
  return ph.at + (ph.k === 'intro' ? T.intro : T.marks) / RATE;
}
function advance(s: State, now: number): boolean {
  const v = s.v, ph = s.phase; if (ph.k === 'lobby' || ph.k === 'over') return false;
  table(s).forEach(p => { if (p.auto && !p.bot) { p.auto = false; p.lag = null; } });
  if (ph.k === 'song') {
    const t = now - ph.at; table(s).forEach(p => { while (p.plan.length && p.plan[0][0] <= t) { const x = p.plan.shift()!; const was = p.lag; p.lag = roomLag(s); strike(s, p, x[0], x[1]); p.lag = was; } });
    if (s.line < LINES && t >= lineEnd(s)) { close(s); s.line++; if (s.line < LINES) open(s, now); }
  }
  if (ph.k === 'check' && now < deadline(s)) table(s).forEach(p => { if (p.bot) { const n = Math.floor((now - ph.at) / checkMs()); if (n >= CHECK.count && n < CHECK.count + CHECK.claps && p.last.n < n - CHECK.count + 1) { p.last = { n: n - CHECK.count + 1, p: 0, q: 1 }; s.v++; } } });
  if (now >= deadline(s)) switch (ph.k) {
    case 'check': checked(s, now); break;
    case 'intro': s.line = 0; s.was = null; s.mood = 0.5; to(s, { k: 'song', at: now + T.lead / RATE }); open(s, now); break;
    case 'song': to(s, { k: 'marks', at: now }); break;
    case 'marks': if (s.round + 1 >= s.set.length) finish(s, now); else { s.round++; s.line = 0; to(s, { k: 'intro', at: now }); } break;
  }
  return s.v !== v;
}
/** picked up again after a while: a song can't be joined in the middle, so that round starts again */
function wake(s: State, now: number) {
  const k = s.phase.k; if (k === 'lobby' || k === 'over') return; if (k === 'check') { table(s).forEach(p => { p.taps = []; }); to(s, { k: 'check', at: now + 6000 }); return; }
  if (k === 'song') table(s).forEach(p => { p.score -= p.got[s.round] || 0; p.got[s.round] = 0; }); s.line = k === 'marks' ? s.line : 0; to(s, { k: k === 'marks' ? 'marks' : 'intro', at: now });
}

// ---------- what each screen may see ----------
/** what a point is worth to a side with fewer people on it */
export function each(s: State, side: string): number { if (solo(s) || s.phase.k === 'lobby') return 1; const mine = table(s).filter(p => p.side === side).length; return perHead(100, mine, s.order.length - mine) / 100; }
export const points = (s: State, p: Player) => Math.round((p.score * each(s, p.side)) / 10) * 10;
export function viewFor(s: State, rid: string | null): View {
  const now = s.phase.k === 'lobby' ? sidesNow(s) : null, m = String(s.settings.teams), all = table(s);
  const players: PubPlayer[] = all.map(p => ({ rid: p.rid, name: p.name, bot: p.bot, level: p.level, online: p.online, icon: p.icon, side: now ? now[p.rid] : p.side, any: p.any, score: points(s, p), got: p.got.map(g => Math.round((g * each(s, p.side)) / 10) * 10), own: p.own, last: p.last, frac: p.frac, birds: p.birds, heard: p.last.n > 4 }));
  const me = rid !== null && own(s.players, rid) ? s.players[rid] : null;
  return {
    game: 'wrap', v: s.v, settings: s.settings, phase: s.phase, until: deadline(s), solo: solo(s), rate: RATE, tempo: tempo(s), level: levelOf(s), open: s.open, won: s.won, set: s.set, round: s.round, line: s.line, mood: s.mood, was: s.was, lag: Math.round(roomLag(s)),
    sides: solo(s) ? [] : ['A', 'B'].map((id, i) => ({ id, name: TEAMS[m][i], score: players.filter(p => p.side === id).reduce((a, p) => a + p.score, 0), each: each(s, id) })), players,
    ...(me ? { you: { rid: me.rid, lag: Math.round(lagFor(s, me)), own: me.own, any: me.any, taps: s.phase.k === 'check' ? me.taps.length : 0 } } : {}),
  };
}
export type { Note };
export const RULES: GameRules<State, View> = {
  id: 'wrap', dir: 'wrap/', title: 'Wrap Stars', tagline: 'Hear the rap. Tap it back.', maxPlayers: 8, levels: LEVELS, botNames: ['Ziggy', 'Noodle', 'Pickle', 'Biscuit', 'Waffle', 'Pepper', 'Teapot'],
  settings: [
    { key: 'teams', label: 'Sides', opts: [{ name: 'Solo', v: 'solo' }, { name: 'Girls v boys', v: 'gb' }, { name: 'Adults v kids', v: 'ak' }, { name: 'Pick teams', v: 'pick' }, { name: 'Random', v: 'random' }] },
    { key: 'hard', label: 'Difficulty', opts: [{ name: 'Easy', small: 'Slower, fewer taps', v: 0 }, { name: 'Medium', small: 'As it comes', v: 1 }, { name: 'Hard', small: 'Faster, stricter', v: 2 }, { name: 'Insane', small: 'Good luck', v: INSANE }] },
    { key: 'rounds', label: 'Rounds', opts: [{ name: 'Two', small: '4 min', v: 2 }, { name: 'Four', small: '7 min', v: 4 }, { name: 'All six', small: '10 min', v: 6 }] },
  ],
  locked: (s, key, v) => (key === 'hard' && v === INSANE && !s.open ? 'Finish all six on Hard' : ''),
  newGame, seated, canStart, start, act, advance, wake, viewFor, speedUp: by => { RATE = by; },
};
