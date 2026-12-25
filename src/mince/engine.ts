// Mince Words: the rules. A word-guessing game for 2 to 8 in the spirit of the TV show Lingo. No DOM.
// Teams take turns at hidden words, a teammate a go, with whispers from the rest; five goes and the other side can steal.
// Playing solo, everyone works on the same word at once, each on their own phone. Every round ends with a puzzle word to buzz in on.
// The final is private: three words against the clock, then stop, or risk it all on a fourth. Points are mince pies.
// Secrets: the hidden word, whispers, other people's letters and who is gambling never leave the host except through viewFor().
import type { GameRules, PartyState, Seat, SettingValue } from '../party/types';
import { perHead } from '../party/fair';
import { WORDS, PUZZLES } from './words';
import { could, easy, isWord, known, mark, type Row } from './mark';

export interface Player extends Seat { icon: number; picks: Record<string, string>; help: boolean; side: string; pies: number; note: string; noteN: number }
export type Item = { k: 'word'; len: number; w: string; round: number } | { k: 'puzzle'; p: number; round: number } | { k: 'final' };
export interface Word { w: string; given: number[]; side: string; rows: Row[]; ideas: Record<string, string>; steal: boolean; won: string; gain: number }
export interface Puz { order: number[]; shown: number; out: string[]; won: string }
export interface Run { rows: Row[]; done: boolean; pies: number }
/** one player's final. step 0 to 2 are the three words, 3 is the gamble */
export interface Fin { step: number; swaps: number; rows: Row[]; state: 'go' | 'choose' | 'stopped' | 'won' | 'lost' | 'time'; pies: number }
export type Phase =
  | { k: 'lobby' }
  | { k: 'intro' | 'round' | 'shown' | 'pass' | 'done' | 'race' | 'raced' | 'puzzle' | 'solved' | 'score' | 'finalintro' | 'final' | 'finalshow' | 'over'; at: number }
  | { k: 'ready'; at: number; again: boolean } // the count before the buzzers open, the same on every screen
  | { k: 'turn' | 'buzzed'; at: number; by: string }
  | { k: 'wrong'; at: number; by: string; text: string };
export interface State extends PartyState {
  game: 'mince'; players: Record<string, Player>; phase: Phase; order: string[]; scores: Record<string, number>;
  plan: Item[]; at: number; used: string[]; turn: Record<string, number>; first: string;
  word: Word | null; puz: Puz | null; runs: Record<string, Run>; fins: Record<string, Fin>; finWords: string[][];
}
export interface PubPlayer { rid: string; name: string; bot: boolean; level: number; online: boolean; icon: number; side: string; pies: number; help: boolean }
/** what a phone is typing at: the rows so far, the letters known, and how long the word is */
export interface Pad { len: number; known: string[]; rows: Row[] }
export interface View {
  game: 'mince'; v: number; settings: Record<string, SettingValue>; phase: Phase; until: number; solo: boolean;
  sides: { id: string; name: string; score: number }[]; players: PubPlayer[];
  round: number; rounds: number; len: number; nth: number; of: number;
  word: null | { len: number; side: string; rows: Row[]; known: string[]; steal: boolean; value: number; won: string; answer: string };
  /** solo words: only the colours of each player's goes, never the letters */
  runs: null | Record<string, { marks: string[]; done: boolean; pies: number }>;
  puzzle: null | { clue: string; letters: string[]; value: number; out: string[]; won: string; answer: string; closes: number };
  final: null | Record<string, { step: number; busy: boolean; state?: Fin['state']; pies?: number }>;
  finWords: string[];
  /** only on that player's own phone */
  you?: { rid: string; side: string; pad: Pad | null; idea: string; ideas: { name: string; t: string }[]; choices: string[]; fin: { step: number; state: Fin['state']; swaps: number; pies: number; pays: number[] } | null; out: boolean; note: string; noteN: number };
}

export const T = { sec: 1000, intro: 6500, round: 5000, flip: 330, pass: 3400, done: 5000, raced: 6500, ready: 5000, again: 3000, letter: 3000, lastletter: 8000, buzzed: 25000, wrong: 3000, solved: 5500, score: 6000, finalintro: 8000, finalshow: 13000, away: 5000, bot: 1400 };
export const LEVELS = ['Sleepy', 'Sharp', 'Brilliant'];
export const GOES = 5, FIN_PIES = [30, 40, 50], SWAPS = 2, PLACED = 10;
export const ICONS = ['🦊', '🐻', '🐧', '🦉', '🐸', '🦁', '🐼', '🦄', '🐙', '🐯', '🐨', '🦖'];
export const TEAMS: Record<string, [string, string]> = { gb: ['Girls', 'Boys'], ak: ['Grown-ups', 'Kids'], pick: ['Holly', 'Ivy'], random: ['Holly', 'Ivy'] };
/** where the words already used are remembered between visits; main.ts plugs in the device's storage */
export const memory = { load: (): string[] => [], save: (_: string[]) => {} };

const shuffle = <X>(a: X[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const own = (o: object, k: unknown): k is string => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
/** a steady "random" number from 0 to 1, so a choice made while drawing a view is the same every time */
export function dice(...a: (string | number)[]) { let h = 2166136261; for (const c of a.join('~')) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; }
const everyone = (s: State) => Object.keys(s.players).map(k => s.players[k]).sort((a, b) => a.joined - b.joined);
const table = (s: State) => (s.phase.k === 'lobby' ? everyone(s) : s.order.map(r => s.players[r]));
export const solo = (s: { settings: Record<string, SettingValue> }) => s.settings.teams === 'solo';
const members = (s: State, side: string) => table(s).filter(p => p.side === side);
const here = (p: Player) => p.bot || p.online;
const other = (x: string) => (x === 'A' ? 'B' : 'A');
const item = (s: State) => s.plan[s.at];
const goTime = (s: State) => Number(s.settings.time) * T.sec;
export const worth = (len: number) => len * 10;
const puzzle = (s: State) => PUZZLES[(item(s) as Extract<Item, { k: 'puzzle' }>).p];
export const puzWorth = (shown: number) => Math.max(10, 110 - shown * 10);
const spell = (w: string, at: number[]) => w.split('').map((c, i) => (at.includes(i) ? c : ''));
const givens = (w: Word) => spell(w.w, w.given);
const letters = (t: unknown) => String(t ?? '').toLowerCase().replace(/[^a-z]/g, '').slice(0, 14);
function to(s: State, p: Phase) { s.phase = p; s.v++; }
function tell(s: State, p: Player, t: string) { p.note = t; p.noteN++; s.v++; }

// ---------- the lobby ----------
function newGame(prev?: State): State {
  const s: State = { game: 'mince', v: 1, players: {}, settings: { teams: 'gb', size: 'normal', time: 30 }, phase: { k: 'lobby' }, order: [], scores: {}, plan: [], at: 0, used: prev ? prev.used : memory.load(), turn: {}, first: 'A', word: null, puz: null, runs: {}, fins: {}, finWords: [] };
  if (prev) { s.settings = { ...prev.settings }; everyone(prev).filter(here).forEach(p => { s.players[p.rid] = { ...p, ...fresh() }; }); }
  return s;
}
const fresh = () => ({ side: '', pies: 0, note: '', noteN: 0 });
function freeIcon(s: State, from: number, me: string) {
  const used = everyone(s).filter(p => p.rid !== me).map(p => p.icon);
  for (let i = 0; i < ICONS.length; i++) if (!used.includes((from + i) % ICONS.length)) return (from + i) % ICONS.length;
  return 0;
}
function seated(s: State, rid: string) { Object.assign(s.players[rid], { icon: freeIcon(s, 0, rid), picks: {}, help: false, ...fresh() }); }
/** who is on which side as things stand. People choose; computer players even up the numbers. '' = not chosen yet */
export function sidesNow(s: State): Record<string, string> {
  const out: Record<string, string> = {}, mode = String(s.settings.teams), all = everyone(s);
  if (mode === 'solo') { all.forEach(p => { out[p.rid] = p.rid; }); return out; }
  all.forEach(p => { out[p.rid] = mode === 'random' || p.bot ? '' : p.picks[mode] || ''; });
  if (mode !== 'random') all.filter(p => p.bot).forEach(p => { const n = (x: string) => all.filter(q => out[q.rid] === x).length; out[p.rid] = n('B') < n('A') ? 'B' : 'A'; });
  return out;
}
function canStart(s: State): string {
  const all = everyone(s); if (all.length < 2) return 'Two or more players needed';
  if (solo(s) || s.settings.teams === 'random') return '';
  const now = sidesNow(s), lost = all.filter(p => !now[p.rid]);
  if (lost.length) return lost.length > 1 ? `${lost.length} people still to pick a side` : `${lost[0].name} still has to pick a side`;
  const empty = ['A', 'B'].findIndex(x => !all.some(p => now[p.rid] === x));
  return empty >= 0 ? `Nobody is on ${TEAMS[String(s.settings.teams)][empty]} yet` : '';
}
/** how many words of 4, 5 and 6 letters. Teams get an even number, so that both sides start as often */
const SIZES: Record<string, number[][]> = { short: [[2, 2], [2, 2]], normal: [[4, 4], [3, 3]], long: [[4, 4, 2], [3, 3, 2]] };
/** words not used lately on this screen; once a list runs out, it starts again */
function deal(s: State, all: string[], n: number): string[] {
  let left = all.filter(w => !s.used.includes(w)); if (left.length < n) { s.used = s.used.filter(w => !all.includes(w)); left = all; }
  const got = shuffle(left.slice()).slice(0, n); s.used = s.used.concat(got); return got;
}
function start(s: State, now: number) {
  const all = shuffle(everyone(s)), side = sidesNow(s);
  if (s.settings.teams === 'random') all.forEach((p, i) => { side[p.rid] = i % 2 ? 'B' : 'A'; });
  all.forEach(p => Object.assign(p, fresh(), { side: side[p.rid] }));
  s.order = all.map(p => p.rid); s.scores = solo(s) ? {} : { A: 0, B: 0 }; s.turn = { A: 0, B: 0 }; s.word = s.puz = null; s.runs = {}; s.fins = {};
  s.plan = []; const long = PUZZLES.map(p => p.w);
  SIZES[String(s.settings.size)][solo(s) ? 1 : 0].forEach((n, round) => {
    deal(s, WORDS[round + 4], n).forEach(w => s.plan.push({ k: 'word', len: round + 4, w, round }));
    s.plan.push({ k: 'puzzle', p: long.indexOf(deal(s, long, 1)[0]), round });
  });
  s.plan.push({ k: 'final' }); s.finWords = [4, 5, 6].map(n => deal(s, WORDS[n], SWAPS + 1)).concat([deal(s, WORDS[7], 1)]);
  memory.save(s.used); s.at = -1; to(s, { k: 'intro', at: now });
}

// ---------- moving through the plan ----------
function next(s: State, now: number) {
  const was = s.plan[s.at]; s.at++; const it = item(s); s.word = null; s.puz = null; s.runs = {};
  if (it.k === 'final') { to(s, { k: 'finalintro', at: now }); return; }
  if (!was || was.k === 'puzzle') { // a new round: whoever is behind goes first
    s.first = s.scores.A === s.scores.B ? (Math.random() < 0.5 ? 'A' : 'B') : s.scores.A < s.scores.B ? 'A' : 'B'; to(s, { k: 'round', at: now }); return;
  }
  open(s, now);
}
function open(s: State, now: number) {
  const it = item(s);
  if (it.k === 'puzzle') { const n = PUZZLES[it.p].w.length; s.puz = { order: [0].concat(shuffle(Array.from({ length: n - 1 }, (_, i) => i + 1))), shown: 1, out: [], won: '' }; to(s, { k: 'ready', at: now, again: false }); return; }
  if (it.k !== 'word') return;
  const nth = s.plan.slice(0, s.at).filter(x => x.k === 'word' && x.round === it.round).length;
  s.word = { w: it.w, given: [0], side: solo(s) ? '' : nth % 2 ? other(s.first) : s.first, rows: [], ideas: {}, steal: false, won: '', gain: 0 };
  if (solo(s)) { s.order.forEach(r => { s.runs[r] = { rows: [], done: false, pies: 0 }; }); to(s, { k: 'race', at: now }); } else turn(s, now);
}
/** the next go belongs to the next person on the side that has the word */
function turn(s: State, now: number) {
  const w = s.word!, all = members(s, w.side); let i = s.turn[w.side] % all.length;
  for (let k = 0; k < all.length && !here(all[i]); k++) i = (i + 1) % all.length;
  s.turn[w.side] = i + 1; w.ideas = {}; to(s, { k: 'turn', at: now, by: all[i].rid });
}
/** every pie a side has was earned by somebody on it, so its people always add up to its score */
function earn(s: State, rid: string, n: number) { const p = s.players[rid]; p.pies += n; if (!solo(s)) s.scores[p.side] += n; }
/** the final's words pay more a head on the smaller side, so a bigger side has no head start */
function finPies(s: State, side: string) { const mine = members(s, side).length; return FIN_PIES.map(n => (solo(s) ? n : perHead(n, mine, s.order.length - mine, 10))); }

/** why a word can't be played, or '' */
function refuse(w: string, len: number, given: string[], rows: Row[]): string {
  if (w.length !== len) return `It needs ${len} letters.`;
  if (w[0] !== given[0]) return `It starts with ${given[0].toUpperCase()}.`;
  if (rows.some(r => r.w === w)) return `${w.toUpperCase()} has been tried.`;
  return isWord(w) ? '' : `${w.toUpperCase()} isn't in our dictionary. Try another.`;
}
function guess(s: State, p: Player, text: string, now: number) {
  const w = s.word!, no = refuse(text, w.w.length, givens(w), w.rows); if (no) { tell(s, p, no); return; }
  const before = known(givens(w), w.rows).filter(Boolean).length, m = mark(text, w.w); w.rows.push({ by: p.rid, w: text, m });
  w.gain = (known(givens(w), w.rows).filter(Boolean).length - before) * PLACED + (text === w.w ? worth(w.w.length) : 0); p.note = ''; if (text === w.w) w.won = w.side;
  to(s, { k: 'shown', at: now });
}
function afterGo(s: State, now: number) {
  const w = s.word!, by = w.rows[w.rows.length - 1].by; earn(s, by, w.gain); w.gain = 0; // paid once the letters have turned over, so the score doesn't give it away
  if (w.won || w.steal) { to(s, { k: 'done', at: now }); return; }
  if (w.rows.length < GOES) { turn(s, now); return; }
  // out of goes: the other side gets one more letter and one go
  w.steal = true; w.side = other(w.side); const k = known(givens(w), w.rows), gaps = k.map((c, i) => (c ? -1 : i)).filter(i => i >= 0);
  if (gaps.length > 1) w.given.push(gaps[Math.floor(Math.random() * gaps.length)]);
  to(s, { k: 'pass', at: now });
}

// ---------- the final ----------
const finWord = (s: State, f: Fin) => s.finWords[f.step][f.step < 3 ? f.swaps : 0];
function finGuess(s: State, p: Player, text: string) {
  const f = s.fins[p.rid], w = finWord(s, f), no = refuse(text, w.length, [w[0]], f.rows); if (no) { tell(s, p, no); return; }
  f.rows.push({ by: p.rid, w: text, m: mark(text, w) }); p.note = ''; s.v++; if (text !== w) return;
  if (f.step === 3) { f.state = 'won'; f.pies *= 2; return; }
  f.pies += finPies(s, p.side)[f.step]; if (f.step === 2) { f.state = 'choose'; return; } f.step++; f.swaps = 0; f.rows = [];
}
function endFinal(s: State, now: number) {
  table(s).forEach(p => { const f = s.fins[p.rid]; if (f.state === 'choose') f.state = 'stopped'; if (f.state === 'go') { if (f.step === 3) { f.state = 'lost'; f.pies = 0; } else f.state = 'time'; } earn(s, p.rid, f.pies); });
  to(s, { k: 'finalshow', at: now });
}

// ---------- what phones send ----------
function act(s: State, rid: string, a: any, now: number) {
  if (!own(s.players, rid)) return; const p = s.players[rid], ph = s.phase;
  switch (a.k) {
    case 'icon': if (ph.k === 'lobby') { p.icon = freeIcon(s, p.icon + 1, rid); s.v++; } return;
    case 'side': { const m = String(s.settings.teams); if (ph.k === 'lobby' && (m === 'gb' || m === 'ak' || m === 'pick') && (a.s === 'A' || a.s === 'B')) { p.picks[m] = a.s; s.v++; } return; }
    case 'help': p.help = !!a.on; s.v++; return;
  }
  if (!s.order.includes(rid)) return; const w = s.word, z = s.puz, text = letters(a.w), f = s.fins[rid];
  switch (a.k) {
    case 'guess':
      if (ph.k === 'turn' && w && ph.by === rid) guess(s, p, text, now);
      else if (ph.k === 'race' && w && !s.runs[rid].done) {
        const r = s.runs[rid], no = refuse(text, w.w.length, givens(w), r.rows); if (no) { tell(s, p, no); return; }
        r.rows.push({ by: rid, w: text, m: mark(text, w.w) }); p.note = ''; s.v++;
        if (text === w.w) { r.done = true; r.pies = (GOES + 1 - r.rows.length) * 10 + (w.w.length - 4) * 10; earn(s, rid, r.pies); } else if (r.rows.length >= GOES) r.done = true;
      } else if (ph.k === 'final' && f && f.state === 'go') finGuess(s, p, text);
      return;
    case 'idea': if (ph.k === 'turn' && w && ph.by !== rid && p.side === w.side) { const no = refuse(text, w.w.length, givens(w), w.rows); if (no) tell(s, p, no); else { w.ideas[rid] = text; p.note = ''; s.v++; } } return;
    case 'buzz': if (ph.k === 'ready' && now >= deadline(s)) { to(s, { k: 'puzzle', at: now }); act(s, rid, a, now); return; } // on the stroke of go
      if (ph.k === 'puzzle' && z && !z.out.includes(p.side)) to(s, { k: 'buzzed', at: now, by: rid }); return;
    case 'answer': if (ph.k === 'buzzed' && z && ph.by === rid && text) {
      if (text === puzzle(s).w) { z.won = rid; const n = puzWorth(z.shown); earn(s, rid, n); to(s, { k: 'solved', at: now }); }
      else { z.out.push(p.side); to(s, { k: 'wrong', at: now, by: rid, text }); }
    } return;
    case 'swap': if (ph.k === 'final' && f && f.state === 'go' && f.step < 3 && f.swaps < SWAPS) { f.swaps++; f.rows = []; p.note = ''; s.v++; } return;
    case 'gamble': if (ph.k === 'final' && f && f.state === 'choose') { if (a.on) { f.step = 3; f.rows = []; f.state = 'go'; } else f.state = 'stopped'; s.v++; } return;
  }
}

// ---------- the clock ----------
/** how long the marks take to turn over on the TV */
export const flipTime = (len: number) => len * T.flip + 900;
function deadline(s: State): number {
  const ph = s.phase; if (ph.k === 'lobby' || ph.k === 'over') return 0;
  const away = (rid: string, t: number) => { const p = s.players[rid]; return here(p) ? ph.at + t : Math.max(ph.at, p.offAt) + T.away; };
  switch (ph.k) {
    case 'turn': return away(ph.by, goTime(s));
    case 'buzzed': return away(ph.by, T.buzzed);
    case 'shown': return ph.at + (s.word!.rows[s.word!.rows.length - 1].w ? flipTime(s.word!.w.length) : 1600);
    case 'race': return ph.at + goTime(s) * 4;
    case 'puzzle': return ph.at + (s.puz!.shown >= puzzle(s).w.length - 1 ? T.lastletter : T.letter);
    case 'final': return ph.at + goTime(s) * 4;
    case 'ready': return ph.at + (ph.again ? T.again : T.ready);
    default: return ph.at + T[ph.k];
  }
}
/** when the buzzers close for good, if nobody buzzes: the letters still to come, and the wait after the last */
function closes(s: State): number {
  if (s.phase.k !== 'puzzle') return 0; const more = puzzle(s).w.length - 1 - s.puz!.shown;
  return deadline(s) + (more > 0 ? (more - 1) * T.letter + T.lastletter : 0);
}
/** nobody who is here still has something to do */
function allIn(s: State): boolean {
  const on = table(s).filter(here); if (!on.length) return false;
  if (s.phase.k === 'race') return on.every(p => s.runs[p.rid].done);
  if (s.phase.k === 'final') return on.every(p => s.fins[p.rid].state !== 'go' && s.fins[p.rid].state !== 'choose');
  return false;
}
/** computer players see only the marks. How good they are decides how much of them they take in */
export function think(level: number, n: number, given: string[], rows: Row[]): string {
  const k = known(given, rows), tried = (w: string) => rows.some(r => r.w === w), loose = () => easy(n).filter(w => !tried(w) && k.every((c, i) => !c || w[i] === c));
  const l = level === 2 || (level === 1 && Math.random() < 0.65) ? could(n, given, rows) : loose(), use = l.length ? l : loose().length ? loose() : [];
  return use.length ? use[Math.floor(Math.random() * use.length)] : '';
}
function bots(s: State, now: number) {
  const ph = s.phase; if (!('at' in ph)) return;
  for (const p of table(s)) {
    if (!p.bot || s.phase !== ph) continue;
    const slow = 2 - p.level, late = (n: number) => now >= ph.at + n * (T.bot / 1400), w = s.word;
    const say = (t: string) => { if (t) act(s, p.rid, { k: 'guess', w: t }, now); }; // stuck: let the clock run
    if (ph.k === 'turn' && w && ph.by === p.rid) {
      // with people on its side, a computer player waits a little for their ideas, and often takes one
      const r = dice(p.rid, ph.at), said = members(s, w.side).filter(q => !q.bot).map(q => w.ideas[q.rid]).find(Boolean);
      if (said ? late(1500) : late(3500 + r * 3500 + slow * 800 + (members(s, w.side).some(q => !q.bot && q.online) ? 5000 : 0))) say(said || think(p.level, w.w.length, givens(w), w.rows));
    } else if (ph.k === 'race' && w && !s.runs[p.rid].done) {
      const r = s.runs[p.rid]; if (late((r.rows.length + 1) * (7000 + slow * 3000 + dice(p.rid, ph.at) * 5000))) say(think(p.level, w.w.length, givens(w), r.rows));
    } else if (ph.k === 'final') {
      const f = s.fins[p.rid]; if (f.state === 'choose') { act(s, p.rid, { k: 'gamble', on: dice(p.rid, ph.at) < 0.5 }, now); continue; }
      if (f.state === 'go' && late((dice(p.rid, ph.at) + 1 + f.step * 3 + f.rows.length + f.swaps * 4) * (5000 + slow * 2500))) { const x = finWord(s, f); say(think(p.level, x.length, spell(x, [0]), f.rows)); }
    } else if (ph.k === 'puzzle' && !s.puz!.out.includes(p.side)) {
      // an honest guess at when a player like this would see it: the more letters, the likelier
      const f = s.puz!.shown / puzzle(s).w.length; if (late(1200) && dice(p.rid, ph.at) < [0.01, 0.03, 0.08][p.level] + Math.max(0, f - 0.45) * [0.25, 0.5, 0.8][p.level]) act(s, p.rid, { k: 'buzz' }, now);
    } else if (ph.k === 'buzzed' && ph.by === p.rid && late(2800)) act(s, p.rid, { k: 'answer', w: dice(p.rid, ph.at, 'sure') < [0.6, 0.8, 0.93][p.level] ? puzzle(s).w : 'pudding' }, now);
  }
}
function advance(s: State, now: number): boolean {
  const before = s.v, due = deadline(s); if (!due) return false;
  bots(s, now); if (s.v !== before) return true;
  if (now < due && !allIn(s)) return false;
  const ph = s.phase;
  switch (ph.k) {
    case 'intro': case 'score': next(s, now); break;
    case 'round': open(s, now); break;
    case 'turn': {
      const w = s.word!, p = s.players[ph.by]; if (!here(p) && members(s, w.side).some(here)) { turn(s, now); break; } // gone to get a drink: a teammate goes instead
      w.rows.push({ by: ph.by, w: '', m: '' }); to(s, { k: 'shown', at: now }); break;
    }
    case 'shown': afterGo(s, now); break;
    case 'pass': turn(s, now); break;
    case 'done': case 'raced': next(s, now); break;
    case 'race': table(s).forEach(p => { s.runs[p.rid].done = true; }); to(s, { k: 'raced', at: now }); break;
    case 'ready': to(s, { k: 'puzzle', at: now }); break;
    case 'puzzle': { const z = s.puz!; if (z.shown >= puzzle(s).w.length - 1) to(s, { k: 'solved', at: now }); else { z.shown++; to(s, { k: 'puzzle', at: now }); } break; }
    case 'buzzed': s.puz!.out.push(s.players[ph.by].side); to(s, { k: 'wrong', at: now, by: ph.by, text: '' }); break;
    case 'wrong': { const left = table(s).some(p => here(p) && !s.puz!.out.includes(p.side)); to(s, left ? { k: 'ready', at: now, again: true } : { k: 'solved', at: now }); break; }
    case 'solved': to(s, { k: 'score', at: now }); break;
    case 'finalintro': s.order.forEach(r => { s.fins[r] = { step: 0, swaps: 0, rows: [], state: 'go', pies: 0 }; }); to(s, { k: 'final', at: now }); break;
    case 'final': endFinal(s, now); break;
    case 'finalshow': to(s, { k: 'over', at: now }); break;
  }
  return s.v !== before;
}

// ---------- what each screen may see ----------
/** "Give me choices": four words from the game's own list, topped up with other everyday ones, that fit the marks. The real one is among them from the third go */
function choices(p: Player, word: string, given: string[], rows: Row[]): string[] {
  const by = (t: string) => dice(p.rid, word, rows.length, t), all = could(word.length, given, rows).filter(w => w !== word).sort((x, y) => by(x) - by(y)), ours = (w: string) => WORDS[word.length].includes(w), l = all.filter(ours).concat(all.filter(w => !ours(w))), sure = rows.length >= 2 || l.length < 4;
  return (sure ? [word].concat(l.slice(0, 3)) : l.slice(0, 4)).sort((x, y) => by(x + '.') - by(y + '.'));
}
export function viewFor(s: State, rid: string | null): View {
  const ph = s.phase, lob = ph.k === 'lobby', now = lob ? sidesNow(s) : null, alone = solo(s), names = TEAMS[String(s.settings.teams)], it = lob || s.at < 0 ? null : item(s), w = s.word, z = s.puz;
  const mates = it && it.k !== 'final' ? s.plan.filter(x => x.k === 'word' && x.round === it.round) : [], fin = ph.k === 'finalshow' || ph.k === 'over';
  const out: View = {
    game: 'mince', v: s.v, settings: s.settings, phase: ph, until: deadline(s), solo: alone,
    sides: alone ? [] : ['A', 'B'].map((id, i) => ({ id, name: names[i], score: s.scores[id] || 0 })),
    players: table(s).map(p => ({ rid: p.rid, name: p.name, bot: p.bot, level: p.level, online: p.online, icon: p.icon, side: now ? now[p.rid] : p.side, pies: p.pies, help: p.help })),
    round: it && it.k !== 'final' ? it.round : -1, rounds: SIZES[String(s.settings.size)][0].length, len: it && it.k !== 'final' ? it.round + 4 : 0, nth: it ? mates.indexOf(it as any) : -1, of: mates.length,
    word: null, runs: null, puzzle: null, final: null, finWords: fin ? s.finWords.map((l, i) => l[0]) : [],
  };
  if (w && !lob) out.word = { len: w.w.length, side: w.side, rows: w.rows, known: known(givens(w), w.rows), steal: w.steal, value: worth(w.w.length), won: w.won, answer: ph.k === 'done' || ph.k === 'raced' ? w.w : '' };
  if (w && alone && !lob) { out.runs = {}; s.order.forEach(r => { const x = s.runs[r]; out.runs![r] = { marks: x.rows.map(y => y.m), done: x.done, pies: x.pies }; }); }
  if (z && !lob) { const x = puzzle(s), all = ph.k === 'solved'; out.puzzle = { clue: x.clue, letters: all ? x.w.split('') : spell(x.w, z.order.slice(0, z.shown)), value: puzWorth(z.shown), out: z.out, won: z.won, answer: all ? x.w : '', closes: closes(s) }; }
  if (!lob && (ph.k === 'final' || fin)) { out.final = {}; s.order.forEach(r => { const f = s.fins[r]; out.final![r] = fin ? { step: f.state === 'stopped' ? 3 : f.step, busy: false, state: f.state, pies: f.pies } : { step: f.state === 'choose' || f.state === 'stopped' ? 3 : f.step, busy: f.step < 3 && f.state === 'go' }; }); }
  const me = rid !== null && own(s.players, rid) ? s.players[rid] : null;
  if (me && !lob && s.order.includes(me.rid)) {
    const f = s.fins[me.rid], r = s.runs[me.rid], mine = !!w && ph.k === 'turn' && w.side === me.side, go = mine && (ph as any).by === me.rid;
    let pad: Pad | null = null, ch: string[] = [];
    if (w && !alone) pad = { len: w.w.length, known: out.word!.known, rows: w.rows }; else if (w && r) pad = { len: w.w.length, known: known(givens(w), r.rows), rows: r.rows };
    else if (ph.k === 'final' && f.state === 'go') { const x = finWord(s, f); pad = { len: x.length, known: known(spell(x, [0]), f.rows), rows: f.rows }; }
    if (me.help) {
      if (go || (w && ph.k === 'race' && !r.done)) ch = choices(me, w!.w, givens(w!), alone ? r.rows : w!.rows);
      else if (pad && ph.k === 'final') { const x = finWord(s, f); ch = choices(me, x, spell(x, [0]), f.rows); }
      else if (z && ph.k === 'buzzed' && ph.by === me.rid) { const a = puzzle(s).w, by = (t: string) => dice(me.rid, a, t); ch = [a].concat(PUZZLES.map(x => x.w).filter(x => x !== a).sort((x, y) => by(x) - by(y)).slice(0, 3)).sort((x, y) => by(x + '.') - by(y + '.')); }
    }
    out.you = {
      rid: me.rid, side: me.side, pad, choices: ch, idea: mine && !go ? w!.ideas[me.rid] || '' : '',
      ideas: go ? members(s, w!.side).filter(p => p !== me && w!.ideas[p.rid]).map(p => ({ name: p.name, t: w!.ideas[p.rid] })) : [],
      fin: f && (ph.k === 'final' || fin) ? { step: f.step, state: f.state, swaps: SWAPS - f.swaps, pies: f.pies, pays: finPies(s, me.side) } : null, out: !!z && z.out.includes(me.side), note: me.note, noteN: me.noteN,
    };
  }
  return out;
}

export const RULES: GameRules<State, View> = {
  id: 'mince', dir: 'mince/', title: 'Mince Words', tagline: 'Crack the word. Nick the pies.', maxPlayers: 8, levels: LEVELS,
  botNames: ['Al Phabet', 'Mince Spy', 'Crumbs', 'Pastry Clive', 'Ginger Ned', 'Paige Turner', 'Dot Comma', 'Sir Cumflex'],
  settings: [
    { key: 'teams', label: 'Sides', opts: [{ name: 'Girls v boys', v: 'gb' }, { name: 'Adults v kids', v: 'ak' }, { name: 'Pick teams', v: 'pick' }, { name: 'Random', v: 'random' }, { name: 'Solo', v: 'solo' }] },
    { key: 'size', label: 'Game', opts: [{ name: 'Short', v: 'short' }, { name: 'Normal', v: 'normal' }, { name: 'Long', v: 'long' }] },
    { key: 'time', label: 'Time for each go', opts: [{ name: '20s', v: 20 }, { name: '30s', v: 30 }, { name: '45s', v: 45 }] },
  ],
  newGame, seated, canStart, start, act, advance, viewFor,
  wake(s, now) { if ('at' in s.phase) (s.phase as { at: number }).at = now; s.v++; },
  speedUp(by) { (Object.keys(T) as (keyof typeof T)[]).forEach(k => { T[k] /= by; }); },
};
