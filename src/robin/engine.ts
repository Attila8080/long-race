// Round Robin: the rules. A wheel-and-letters game for 2 to 8 in the spirit of the TV show Wheel of Fortune. No DOM.
// Every round opens with a quick puzzle to buzz in on; the winner's side starts on the wreath. Spin, call a consonant, buy a vowel, or
// solve it. Miss, or meet the cat, and the go moves on. On a team, each spin is the next teammate's.
// Nobody just sits there: anyone may lay an egg, one secret answer a puzzle, worth more the earlier it is laid.
// If a round drags on it gets dark: letters appear by themselves and anyone can buzz. The final is private, everyone at once.
// Secrets: the phrase, eggs, whispers and what people pick in the final never leave the host except through viewFor().
import type { GameRules, PartyState, Seat, SettingValue } from '../party/types';
import { perHead } from '../party/fair';
import { PUZZLES, VOWELS, CONSONANTS, isLetter, mask, hidden, count, type Kind, type Puzzle } from './puzzles';
import { WEDGES, stopAngle, worth } from './wheel';

export interface Player extends Seat { icon: number; picks: Record<string, string>; help: boolean; side: string; berries: number; note: string; noteN: number }
export type Item = { k: Kind; p: number; round: number };
/** cracked: already tried out loud, and wrong */
export interface Egg { t: string; worth: number; cracked: boolean }
export interface Fin { picks: string; state: 'pick' | 'go' | 'won' | 'time'; prize: number; tries: number }
export type Gift = '' | 'feather' | number;
export type Phase =
  | { k: 'lobby' }
  | { k: 'intro' | 'round' | 'toss' | 'dusk' | 'solved' | 'score' | 'finalintro' | 'pick' | 'final' | 'finalshow' | 'over'; at: number }
  | { k: 'buzzed' | 'turn' | 'solve'; at: number; by: string }
  | { k: 'wrong'; at: number; by: string; text: string; round: boolean; saved: boolean }
  | { k: 'spin'; at: number; by: string; from: number; to: number; w: number }
  | { k: 'letter'; at: number; by: string; w: number; vowel: boolean }
  | { k: 'hit'; at: number; by: string; l: string; n: number; gain: number; gift: Gift }
  | { k: 'miss'; at: number; by: string; l: string; saved: boolean }
  | { k: 'bad'; at: number; by: string; w: number; lost: number; saved: boolean };
export interface State extends PartyState {
  game: 'robin'; players: Record<string, Player>; phase: Phase; order: string[]; scores: Record<string, number>; feathers: Record<string, number>;
  plan: Item[]; at: number; used: string[]; turn: Record<string, number>; side: string; angle: number;
  /** the puzzle in play: letters called, places uncovered one by one, who is out of the buzzing */
  called: string; places: number[]; shown: number; out: string[]; won: string; gain: number; buzzing: boolean;
  pot: Record<string, number>; mine: Record<string, number>; streak: number; eggs: Record<string, Egg>; ideas: Record<string, string>; roundAt: number; fins: Record<string, Fin>;
}
export interface PubPlayer { rid: string; name: string; bot: boolean; level: number; online: boolean; icon: number; side: string; berries: number; help: boolean; egg: boolean }
export interface View {
  game: 'robin'; v: number; settings: Record<string, SettingValue>; phase: Phase; until: number; solo: boolean;
  sides: { id: string; name: string; score: number; pot: number; feathers: number }[]; players: PubPlayer[];
  round: number; rounds: number; angle: number;
  /** the last good letter of this go */
  goDone: boolean;
  /** m is the phrase with an underscore for each letter still hidden */
  board: null | { m: string; cat: string; called: string; quick: boolean; dusk: boolean; value: number; out: string[]; won: string; gain: number; answer: boolean };
  /** once a round is solved: what everyone had under them */
  eggs: { rid: string; t: string; worth: number; ok: boolean }[];
  /** the final. State is told only at the end; before that, just whether someone is still busy */
  final: null | Record<string, { busy: boolean; picks?: string; won?: boolean; prize?: number }>;
  you?: { rid: string; side: string; m: string; egg: Egg | null; crack: { rid: string; name: string }[]; ideas: { name: string; l: string }[]; idea: string; choices: string[]; letters: string[]; vowels: string[]; vowelCost: number; fin: Fin | null; prizes: number[]; out: boolean; note: string; noteN: number };
}

export const T = { sec: 1000, intro: 6000, round: 4500, toss: 1900, lastletter: 5000, spin: 5200, letterUp: 650, hit: 1500, miss: 2600, bad: 4200, wrong: 3400, dusk: 5000, solved: 8500, quick: 5000, score: 6000, finalintro: 8000, finalshow: 14000, away: 5000, bot: 1000 };
export const LEVELS = ['Sleepy', 'Sharp', 'Brilliant'];
export const VOWEL = 25, LEAST = 100, QUICK = 100, DUSK = 100, EGG = 5, FIN_BASE = 150, FIN_EXTRA = 50, FIN_PICKS = 4, GIVEN = 'RSTLNE', GO = 3;
export const BIRDS = ['Blue tit', 'Owl', 'Penguin', 'Puffin', 'Goldfinch', 'Duck', 'Flamingo', 'Turkey', 'Parrot', 'Magpie', 'Chick', 'Swan'];
export const TEAMS: Record<string, [string, string]> = { gb: ['Girls', 'Boys'], ak: ['Grown-ups', 'Kids'], pick: ['Holly', 'Ivy'], random: ['Holly', 'Ivy'] };
/** where the phrases already used are remembered between visits; main.ts plugs in the device's storage */
export const memory = { load: (): string[] => [], save: (_: string[]) => {} };

const shuffle = <X>(a: X[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const own = (o: object, k: unknown): k is string => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
/** a steady "random" number from 0 to 1, so a choice made while drawing a view is the same every time */
export function dice(...a: (string | number)[]) { let h = 2166136261; for (const c of a.join('~')) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; }
const everyone = (s: State) => Object.keys(s.players).map(k => s.players[k]).sort((a, b) => a.joined - b.joined);
const table = (s: State) => (s.phase.k === 'lobby' ? everyone(s) : s.order.map(r => s.players[r]));
export const solo = (s: { settings: Record<string, SettingValue> }) => s.settings.teams === 'solo';
const sideIds = (s: State) => (solo(s) ? s.order : ['A', 'B']);
const members = (s: State, side: string) => table(s).filter(p => p.side === side);
const here = (p: Player) => p.bot || p.online;
const goTime = (s: State) => Number(s.settings.time) * T.sec;
const item = (s: State) => s.plan[s.at];
export const puzzle = (s: State): Puzzle => PUZZLES[item(s).k][item(s).p];
const letters = (t: unknown) => String(t ?? '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 60);
const right = (s: State, t: string) => t === letters(puzzle(s).t);
/** what everyone can see of the phrase */
const showing = (s: State) => mask(puzzle(s).t, item(s).k === 'last' ? GIVEN : s.called, s.places.slice(0, s.shown));
const left = (s: State, of: string) => of.split('').filter(c => !s.called.includes(c));
/** consonants still hidden. The players are told when these run out, as on the show */
const consLeft = (s: State) => left(s, CONSONANTS).some(c => puzzle(s).t.includes(c));
const vowelCost = (s: State) => (consLeft(s) ? VOWEL : 0);
function to(s: State, p: Phase) { s.phase = p; s.v++; }
function tell(s: State, p: Player, t: string) { p.note = t; p.noteN++; s.v++; }
/** berries for a player, and for their side */
function earn(s: State, rid: string, n: number) { s.players[rid].berries += n; s.scores[s.players[rid].side] += n; }

// ---------- the lobby ----------
const fresh = () => ({ side: '', berries: 0, note: '', noteN: 0 });
function newGame(prev?: State): State {
  const s: State = { game: 'robin', v: 1, players: {}, settings: { teams: 'gb', size: 'normal', time: 30 }, phase: { k: 'lobby' }, order: [], scores: {}, feathers: {}, plan: [], at: 0, used: prev ? prev.used : memory.load(), turn: {}, side: '', angle: 0, called: '', places: [], shown: 0, out: [], won: '', gain: 0, buzzing: false, pot: {}, mine: {}, streak: 0, eggs: {}, ideas: {}, roundAt: 0, fins: {} };
  if (prev) { s.settings = { ...prev.settings }; everyone(prev).filter(here).forEach(p => { s.players[p.rid] = { ...p, ...fresh() }; }); }
  return s;
}
function freeIcon(s: State, from: number, me: string) {
  const used = everyone(s).filter(p => p.rid !== me).map(p => p.icon);
  for (let i = 0; i < BIRDS.length; i++) if (!used.includes((from + i) % BIRDS.length)) return (from + i) % BIRDS.length;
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
export const ROUNDS: Record<string, number> = { short: 2, normal: 3, long: 5 };
/** phrases not used lately on this screen; once a list runs out, it starts again */
function deal(s: State, k: Kind, n: number): number[] {
  const all = PUZZLES[k].map(p => p.t); let l = all.filter(t => !s.used.includes(t)); if (l.length < n) { s.used = s.used.filter(t => !all.includes(t)); l = all; }
  const got = shuffle(l.slice()).slice(0, n); s.used = s.used.concat(got); return got.map(t => all.indexOf(t));
}
function start(s: State, now: number) {
  const all = shuffle(everyone(s)), side = sidesNow(s), n = ROUNDS[String(s.settings.size)] || 3;
  if (s.settings.teams === 'random') all.forEach((p, i) => { side[p.rid] = i % 2 ? 'B' : 'A'; });
  all.forEach(p => Object.assign(p, fresh(), { side: side[p.rid] })); s.order = all.map(p => p.rid); s.scores = {}; s.turn = {}; s.feathers = {}; s.side = '';
  sideIds(s).forEach(x => { s.scores[x] = 0; s.turn[x] = 0; s.feathers[x] = 0; });
  const q = deal(s, 'quick', n), l = deal(s, 'long', n); s.plan = [];
  for (let i = 0; i < n; i++) s.plan.push({ k: 'quick', p: q[i], round: i }, { k: 'long', p: l[i], round: i });
  s.plan.push({ k: 'last', p: deal(s, 'last', 1)[0], round: n }); memory.save(s.used); s.at = -1; to(s, { k: 'intro', at: now });
}

// ---------- moving through the plan ----------
function next(s: State, now: number) {
  s.at++; s.called = ''; s.places = []; s.shown = 0; s.out = []; s.won = ''; s.gain = 0; s.eggs = {}; s.ideas = {}; s.mine = {}; s.streak = 0; s.pot = {}; sideIds(s).forEach(x => { s.pot[x] = 0; });
  const k = item(s).k; to(s, { k: k === 'last' ? 'finalintro' : 'round', at: now });
}
/** letters start to appear by themselves, in any order */
function uncover(s: State, now: number) {
  const m = showing(s); s.places = shuffle(m.split('').map((c, i) => (c === '_' ? i : -1)).filter(i => i >= 0)); s.shown = Math.min(1, s.places.length); s.out = []; s.buzzing = true; to(s, { k: 'toss', at: now });
}
function open(s: State, now: number) {
  if (item(s).k === 'quick') { uncover(s, now); return; }
  s.buzzing = false; s.roundAt = now;
  if (!s.side) { const l = sideIds(s).slice().sort((a, b) => s.scores[a] - s.scores[b]); s.side = l[0]; } // nobody won the quick one: whoever is behind starts
  give(s, now);
}
/** the go belongs to the next person on the side that has the wreath */
function give(s: State, now: number, stay = false) {
  const all = members(s, s.side); let i = s.turn[s.side] % all.length; if (stay) i = (i + all.length - 1) % all.length;
  for (let k = 0; k < all.length && !here(all[i]); k++) i = (i + 1) % all.length;
  s.turn[s.side] = i + 1; s.ideas = {}; to(s, { k: 'turn', at: now, by: all[i].rid });
}
/** the go moves to the next side with anyone there. Past the round's time it gets dark instead */
function moveOn(s: State, now: number) {
  if (now - s.roundAt > lightFor(s)) { to(s, { k: 'dusk', at: now }); return; }
  const l = sideIds(s); let i = l.indexOf(s.side); for (let k = 0; k < l.length; k++) { i = (i + 1) % l.length; if (members(s, l[i]).some(here)) break; } s.side = l[i]; s.streak = 0; give(s, now);
}
/** with four or more playing solo, a go is three good letters at most, so that nobody waits too long */
const goDone = (s: State) => solo(s) && s.order.length > 3 && s.streak >= GO;
const lightFor = (s: State) => ({ short: 180, normal: 240, long: 270 }[String(s.settings.size)] || 240) * T.sec;
/** a lost go, unless there's a feather to save it */
function feather(s: State): boolean { if (!s.feathers[s.side]) return false; s.feathers[s.side]--; return true; }

// ---------- the wreath and the letters ----------
/** power runs from 0 to 1. It only decides how far the wreath goes round; where it stops is luck */
function spin(s: State, rid: string, power: number, now: number) {
  const w = Math.floor(Math.random() * WEDGES.length), from = s.angle, to_ = stopAngle(from, w, 3 + Math.round(3 * power), Math.random()); s.angle = to_ % 360; to(s, { k: 'spin', at: now, by: rid, from, to: to_, w });
}
function landed(s: State, by: string, w: number, now: number) {
  const x = WEDGES[w]; if (x.k === 'cat') { const lost = s.pot[s.side]; s.pot[s.side] = 0; members(s, s.side).forEach(p => { s.mine[p.rid] = 0; }); to(s, { k: 'bad', at: now, by, w, lost, saved: false }); return; }
  if (x.k === 'snow') { to(s, { k: 'bad', at: now, by, w, lost: 0, saved: feather(s) }); return; }
  to(s, { k: 'letter', at: now, by, w, vowel: false });
}
export const GIFTS: Gift[] = [50, 100, 'feather', 150];
function call(s: State, rid: string, l: string, now: number) {
  const ph = s.phase; if (ph.k !== 'letter') return; const n = count(puzzle(s).t, l), x = WEDGES[ph.w]; s.called += l; s.ideas = {};
  if (!n) { to(s, { k: 'miss', at: now, by: rid, l, saved: feather(s) }); return; }
  let gain = 0, gift: Gift = '';
  if (!ph.vowel) { gain = n * worth(x, item(s).round); if (x.k === 'feather') { gift = 'feather'; } if (x.k === 'gift') gift = GIFTS[Math.floor(Math.random() * GIFTS.length)]; }
  if (gift === 'feather') s.feathers[s.side]++; else if (gift) gain += gift;
  s.pot[s.side] += gain; s.mine[rid] = (s.mine[rid] || 0) + gain; s.streak++; to(s, { k: 'hit', at: now, by: rid, l, n, gain, gift });
}
function solved(s: State, rid: string, now: number) {
  const it = item(s), p = s.players[rid]; s.won = rid;
  if (it.k === 'quick') { s.gain = QUICK; s.side = p.side; earn(s, rid, QUICK); s.turn[p.side] = members(s, p.side).indexOf(p); }
  else {
    s.gain = Math.max(LEAST, s.pot[p.side]) + (s.buzzing ? DUSK : 0); s.scores[p.side] += s.gain;
    // everyone keeps what their own letters brought in, and whoever solves it has the rest
    let rest = s.gain; for (const q of members(s, p.side)) if (q !== p) { const n = Math.min(rest, s.mine[q.rid] || 0); q.berries += n; rest -= n; } p.berries += rest;
  }
  finish(s, now);
}
function finish(s: State, now: number) {
  if (item(s).k === 'long') { for (const r of s.order) { const e = s.eggs[r]; if (e && right(s, e.t)) earn(s, r, e.worth); } s.side = ''; } else if (!s.won) s.side = '';
  to(s, { k: 'solved', at: now });
}
function answer(s: State, rid: string, t: string, now: number) {
  if (right(s, t)) { solved(s, rid, now); return; }
  const text = spellOut(puzzle(s).t, t); if (s.buzzing) { s.out.push(s.players[rid].side); to(s, { k: 'wrong', at: now, by: rid, text, round: false, saved: false }); } else to(s, { k: 'wrong', at: now, by: rid, text, round: true, saved: t ? feather(s) : false });
}
/** put someone's letters back into the shape of the phrase, spaces and all */
export function spellOut(t: string, l: string) { if (!l) return ''; let i = 0; return t.split('').map(c => (isLetter(c) ? l[i++] || '' : c)).join('').trim(); }

// ---------- the final ----------
const finMask = (s: State, f: Fin) => mask(puzzle(s).t, GIVEN + f.picks);
/** what a letter fewer is worth, and the least: more a head on the smaller side, so a bigger side has no head start */
function each(s: State, side: string, n: number) { if (solo(s)) return n; const mine = members(s, side).length; return perHead(n, mine, s.order.length - mine, 10); }
/** the prize for asking for this many letters */
const finPrize = (s: State, side: string, asked: number) => each(s, side, FIN_BASE + (asked ? FIN_PICKS - asked : 0) * FIN_EXTRA);
function endPicks(s: State, now: number) { s.order.forEach(r => { const f = s.fins[r]; f.state = 'go'; f.prize = finPrize(s, s.players[r].side, f.picks.length); }); to(s, { k: 'final', at: now }); }
function endFinal(s: State, now: number) {
  s.order.forEach(r => { const f = s.fins[r]; if (f.state !== 'won') { f.state = 'time'; f.prize = 0; } earn(s, r, f.prize); });
  to(s, { k: 'finalshow', at: now });
}

// ---------- what phones send ----------
const eggTime = (k: string) => ['turn', 'spin', 'letter', 'hit', 'miss', 'bad', 'wrong'].includes(k);
function act(s: State, rid: string, a: any, now: number) {
  if (!own(s.players, rid)) return; const p = s.players[rid], ph = s.phase;
  switch (a.k) {
    case 'icon': if (ph.k === 'lobby') { p.icon = freeIcon(s, p.icon + 1, rid); s.v++; } return;
    case 'side': { const m = String(s.settings.teams); if (ph.k === 'lobby' && (m === 'gb' || m === 'ak' || m === 'pick') && (a.s === 'A' || a.s === 'B')) { p.picks[m] = a.s; s.v++; } return; }
    case 'help': p.help = !!a.on; s.v++; return;
  }
  if (!s.order.includes(rid) || s.at < 0) return; const mine = 'by' in ph && ph.by === rid, l = letters(a.l).slice(0, 1), text = letters(a.t), f = s.fins[rid];
  switch (a.k) {
    case 'spin': if (ph.k === 'turn' && mine && consLeft(s)) spin(s, rid, Math.max(0, Math.min(1, +a.p || 0)), now); return;
    case 'vowel': {
      if (ph.k !== 'turn' || !mine || !l || !VOWELS.includes(l) || s.called.includes(l)) return; const c = vowelCost(s); if (s.pot[p.side] < c) return;
      s.pot[p.side] -= c; s.phase = { k: 'letter', at: now, by: rid, w: 0, vowel: true }; call(s, rid, l, now); return;
    }
    case 'call': if (ph.k === 'letter' && mine && !ph.vowel && l && CONSONANTS.includes(l) && !s.called.includes(l)) call(s, rid, l, now); return;
    case 'solve': if (ph.k === 'turn' && mine) to(s, { k: 'solve', at: now, by: rid }); return;
    case 'crack': if (ph.k === 'turn' && mine && own(s.eggs, a.r) && !s.eggs[a.r].cracked && s.players[a.r].side === p.side) { s.eggs[a.r].cracked = true; answer(s, a.r, s.eggs[a.r].t, now); } return;
    case 'answer': if ((ph.k === 'solve' || ph.k === 'buzzed') && mine && text) answer(s, rid, text, now); return;
    case 'buzz': if (ph.k === 'toss' && !s.out.includes(p.side)) to(s, { k: 'buzzed', at: now, by: rid }); return;
    case 'egg': {
      if (item(s).k !== 'long' || s.buzzing || !eggTime(ph.k) || !text || s.eggs[rid]) return; const n = hidden(showing(s)); if (!n) return;
      if (text.length !== letters(puzzle(s).t).length) { tell(s, p, 'Fill in every letter first.'); return; } s.eggs[rid] = { t: text, worth: n * EGG, cracked: false }; p.note = ''; s.v++; return;
    }
    case 'idea': if ((ph.k === 'turn' || ph.k === 'letter') && !mine && s.side === p.side && l && !s.called.includes(l)) { s.ideas[rid] = l; s.v++; } return;
    case 'picks': {
      if (ph.k !== 'pick' || !f || f.picks) return; const t = [...new Set(letters(a.t))].filter(c => !GIVEN.includes(c)), v = t.filter(c => VOWELS.includes(c));
      if (!t.length || t.length > FIN_PICKS || v.length > 1 || t.length - v.length > 3) return; f.picks = t.join(''); s.v++; return;
    }
    case 'try': if (ph.k === 'final' && f && f.state === 'go' && text) { f.tries++; if (right(s, text)) { f.state = 'won'; p.note = ''; s.v++; } else tell(s, p, 'Not quite. Try again!'); } return;
  }
}

// ---------- the clock ----------
function deadline(s: State): number {
  const ph = s.phase; if (ph.k === 'lobby' || ph.k === 'over') return 0;
  const away = (rid: string, t: number) => { const p = s.players[rid]; return here(p) ? ph.at + t : Math.max(ph.at, p.offAt) + T.away; };
  switch (ph.k) {
    case 'turn': case 'letter': return away(ph.by, goTime(s));
    case 'solve': case 'buzzed': return away(ph.by, goTime(s) * 1.5);
    case 'toss': return ph.at + (s.shown >= s.places.length ? T.lastletter : T.toss);
    case 'hit': return ph.at + T.hit + ph.n * T.letterUp + (ph.gift ? T.hit : 0);
    case 'solved': return ph.at + (item(s).k === 'quick' ? T.quick : T.solved);
    case 'pick': return ph.at + goTime(s) * 1.5;
    case 'final': return ph.at + goTime(s) * 2;
    default: return ph.at + T[ph.k];
  }
}
/** nobody who is here still has something to do */
function allIn(s: State): boolean {
  const on = table(s).filter(here); if (!on.length) return false;
  if (s.phase.k === 'pick') return on.every(p => s.fins[p.rid].picks);
  return s.phase.k === 'final' && on.every(p => s.fins[p.rid].state !== 'go');
}
const COMMON = 'TNSRHLDCMFPGWYBVKXJQZ';
/** how much of a phrase has to be showing before this computer player sees it. Weaker ones sometimes never do */
const insight = (s: State, p: Player) => [0.8, 0.66, 0.5][p.level] + dice(p.rid, puzzle(s).t, 'see') * 0.34;
const seen = (s: State, m: string) => 1 - hidden(m) / letters(puzzle(s).t).length;
/** computer players call the commonest letters left. They know nothing a person couldn't, except that a clever one has a feel for the phrase */
function pick(s: State, p: Player, from: string[]): string {
  const said = members(s, p.side).filter(q => !q.bot).map(q => s.ideas[q.rid]).find(c => c && from.includes(c)); if (said) return said;
  if (dice(p.rid, s.called, 'feel') < [0.1, 0.35, 0.6][p.level]) { const good = from.filter(c => puzzle(s).t.includes(c)); if (good.length) return good[Math.floor(Math.random() * good.length)]; }
  const l = COMMON.split('').filter(c => from.includes(c)); return l[Math.floor(Math.random() * Math.min(l.length, 5 - p.level))] || from[0];
}
function bots(s: State, now: number) {
  const ph = s.phase; if (!('at' in ph) || s.at < 0) return; const full = letters(puzzle(s).t);
  for (const p of table(s)) {
    if (!p.bot || s.phase !== ph) continue;
    const r = dice(p.rid, ph.at), late = (n: number) => now >= ph.at + n * T.bot, mine = 'by' in ph && ph.by === p.rid, m = item(s).k === 'last' ? '' : showing(s), knows = !!m && seen(s, m) >= insight(s, p), mates = members(s, p.side).some(q => !q.bot && q.online);
    if (ph.k === 'turn' && mine) {
      if (!late(1.6 + r * 1.4 + (mates ? 1.5 : 0))) continue; const cost = vowelCost(s), vow = left(s, VOWELS), pot = s.pot[p.side], egg = members(s, p.side).find(q => !q.bot && s.eggs[q.rid] && !s.eggs[q.rid].cracked);
      if (egg && seen(s, m) > 0.5) { act(s, p.rid, { k: 'crack', r: egg.rid }, now); continue; } // it trusts a person's egg
      if (knows || !hidden(m)) act(s, p.rid, { k: 'solve' }, now);
      else if (vow.length && pot >= cost && (!consLeft(s) || (pot >= cost * 2 && r < 0.45))) act(s, p.rid, { k: 'vowel', l: ['E', 'A', 'O', 'I', 'U'].find(c => vow.includes(c)) }, now);
      else if (consLeft(s)) act(s, p.rid, { k: 'spin', p: r }, now); else act(s, p.rid, { k: 'solve' }, now);
    } else if (ph.k === 'letter' && mine) { if (late(1.8 + r * 1.6 + (mates ? 2.5 : 0))) act(s, p.rid, { k: 'call', l: pick(s, p, left(s, CONSONANTS)) }, now); }
    else if ((ph.k === 'solve' || ph.k === 'buzzed') && mine) { if (late(3 + r * 2)) answer(s, p.rid, knows || s.buzzing ? (dice(p.rid, ph.at, 'slip') < [0.2, 0.08, 0.02][p.level] ? slip(full) : full) : slip(full), now); }
    else if (ph.k === 'toss' && knows && !s.out.includes(p.side) && late(0.6 + r * 1.1)) act(s, p.rid, { k: 'buzz' }, now);
    else if (item(s).k === 'long' && !s.buzzing && ph.k === 'turn' && !mine && !s.eggs[p.rid] && knows && late(1.2 + r * 2)) act(s, p.rid, { k: 'egg', t: full }, now);
    else if (ph.k === 'pick' && late(5 + r * 8)) act(s, p.rid, { k: 'picks', t: ['HDOM', 'DCAG', 'HMI', 'PHO'][Math.floor(r * 4)] }, now);
    else if (ph.k === 'final' && s.fins[p.rid].state === 'go' && seen(s, finMask(s, s.fins[p.rid])) >= insight(s, p) - 0.08 && late(8 + r * 22 + (2 - p.level) * 6)) act(s, p.rid, { k: 'try', t: full }, now);
  }
}
/** a near miss: two letters the wrong way round */
function slip(t: string) { for (let i = 1; i < t.length - 1; i++) if (t[i] !== t[i + 1]) return t.slice(0, i) + t[i + 1] + t[i] + t.slice(i + 2); return t + 'S'; }
function advance(s: State, now: number): boolean {
  const before = s.v, due = deadline(s); if (!due) return false;
  bots(s, now); if (s.v !== before) return true;
  if (now < due && !allIn(s)) return false;
  const ph = s.phase;
  switch (ph.k) {
    case 'intro': case 'score': next(s, now); break;
    case 'round': open(s, now); break;
    case 'toss': if (s.shown >= s.places.length) finish(s, now); else { s.shown++; to(s, { k: 'toss', at: now }); } break;
    case 'buzzed': answer(s, ph.by, '', now); break;
    case 'wrong':
      if (ph.round) { if (ph.saved) give(s, now, true); else moveOn(s, now); }
      else if (sideIds(s).some(x => !s.out.includes(x) && members(s, x).some(here))) to(s, { k: 'toss', at: now }); else finish(s, now); break;
    case 'turn': if (!here(s.players[ph.by]) && members(s, s.side).some(here)) give(s, now); else moveOn(s, now); break; // gone to get a drink: a teammate goes instead
    case 'letter': to(s, { k: 'miss', at: now, by: ph.by, l: '', saved: false }); break;
    case 'solve': answer(s, ph.by, '', now); break;
    case 'spin': landed(s, ph.by, ph.w, now); break;
    case 'hit': if (!hidden(showing(s))) solved(s, ph.by, now); else if (now - s.roundAt > lightFor(s) * 1.4) to(s, { k: 'dusk', at: now }); else if (goDone(s)) moveOn(s, now); else give(s, now); break;
    case 'miss': case 'bad': if (ph.saved) give(s, now, true); else moveOn(s, now); break;
    case 'dusk': uncover(s, now); break;
    case 'solved': if (item(s).k === 'quick') next(s, now); else to(s, { k: 'score', at: now }); break;
    case 'finalintro': s.order.forEach(r => { s.fins[r] = { picks: '', state: 'pick', prize: 0, tries: 0 }; }); to(s, { k: 'pick', at: now }); break;
    case 'pick': endPicks(s, now); break;
    case 'final': endFinal(s, now); break;
    case 'finalshow': to(s, { k: 'over', at: now }); break;
  }
  return s.v !== before;
}

// ---------- what each screen may see ----------
/** "Give me a hand": four phrases to choose from once half the letters are showing, the right one among them */
function choices(s: State, rid: string): string[] {
  const p = puzzle(s), k = item(s).k, by = (t: string) => dice(rid, p.t, t), near = PUZZLES[k].filter(x => x.t !== p.t).sort((x, y) => (x.cat === p.cat ? 0 : 1) - (y.cat === p.cat ? 0 : 1) || by(x.t) - by(y.t)).slice(0, 3);
  return near.map(x => x.t).concat(p.t).sort((x, y) => by(x + '.') - by(y + '.'));
}
export function viewFor(s: State, rid: string | null): View {
  const ph = s.phase, lob = ph.k === 'lobby', now = lob ? sidesNow(s) : null, alone = solo(s), names = TEAMS[String(s.settings.teams)] || ['', ''], it = lob || s.at < 0 ? null : item(s), end = ph.k === 'finalshow' || ph.k === 'over', done = ph.k === 'solved' || ph.k === 'score' || end;
  const boardOn = !!it && ph.k !== 'round' && ph.k !== 'finalintro';
  const out: View = {
    game: 'robin', v: s.v, settings: s.settings, phase: ph, until: deadline(s), solo: alone,
    sides: alone ? [] : ['A', 'B'].map((id, i) => ({ id, name: names[i], score: s.scores[id] || 0, pot: s.pot[id] || 0, feathers: s.feathers[id] || 0 })),
    players: table(s).map(p => ({ rid: p.rid, name: p.name, bot: p.bot, level: p.level, online: p.online, icon: p.icon, side: now ? now[p.rid] : p.side, berries: p.berries, help: p.help, egg: !lob && own(s.eggs, p.rid) })),
    round: it && it.k !== 'last' ? it.round : -1, rounds: ROUNDS[String(s.settings.size)] || 3, angle: s.angle, goDone: !lob && ph.k === 'hit' && goDone(s), board: null, eggs: [], final: null,
  };
  if (alone && !lob) out.sides = s.order.map(r => ({ id: r, name: s.players[r].name, score: s.scores[r], pot: s.pot[r] || 0, feathers: s.feathers[r] }));
  if (boardOn) out.board = { m: done ? puzzle(s).t : showing(s), cat: puzzle(s).cat, called: it!.k === 'last' ? GIVEN : s.called, quick: it!.k === 'quick', dusk: it!.k === 'long' && s.buzzing, value: it!.k === 'quick' ? QUICK : DUSK, out: s.out, won: s.won, gain: s.gain, answer: done };
  if (ph.k === 'solved' && it!.k === 'long') out.eggs = s.order.filter(r => s.eggs[r]).map(r => ({ rid: r, t: spellOut(puzzle(s).t, s.eggs[r].t), worth: s.eggs[r].worth, ok: right(s, s.eggs[r].t) }));
  if (!lob && (ph.k === 'pick' || ph.k === 'final' || end)) { out.final = {}; s.order.forEach(r => { const f = s.fins[r]; out.final![r] = end ? { busy: false, picks: f.picks, won: f.state === 'won', prize: f.prize } : { busy: ph.k === 'pick' ? !f.picks : f.state === 'go' }; }); }
  const me = rid !== null && own(s.players, rid) ? s.players[rid] : null;
  if (me && !lob && s.order.includes(me.rid)) {
    const by = 'by' in ph ? ph.by : '', mine = by === me.rid, f = it && it.k === 'last' ? s.fins[me.rid] || null : null, m = !boardOn ? '' : f && ph.k === 'final' ? finMask(s, f) : out.board!.m, egg = own(s.eggs, me.rid) ? s.eggs[me.rid] : null, team = !!it && it.k === 'long' && !s.buzzing && s.side === me.side;
    // while it's the phrase you must give, or could lay
    const asking = me.help && !!m && !done && seen(s, m) >= 0.5 && (f ? ph.k === 'final' && f.state === 'go' : ph.k === 'buzzed' || ph.k === 'solve' ? mine : it!.k === 'long' && !s.buzzing && !egg);
    let few: string[] = []; if (me.help && team && (ph.k === 'letter' || ph.k === 'turn')) { const l = left(s, CONSONANTS), good = l.filter(c => puzzle(s).t.includes(c)), d = (c: string) => dice(me.rid, s.called, c), g = good.sort((x, y) => d(x) - d(y)).slice(0, 3); few = g.concat(l.filter(c => !g.includes(c) && !puzzle(s).t.includes(c)).sort((x, y) => d(x) - d(y)).slice(0, 6 - g.length)).sort(); }
    out.you = {
      rid: me.rid, side: me.side, m, egg, crack: ph.k === 'turn' && mine ? members(s, me.side).filter(p => s.eggs[p.rid] && !s.eggs[p.rid].cracked).map(p => ({ rid: p.rid, name: p.name })) : [],
      ideas: (ph.k === 'turn' || ph.k === 'letter') && mine ? members(s, me.side).filter(p => p !== me && s.ideas[p.rid]).map(p => ({ name: p.name, l: s.ideas[p.rid] })) : [], idea: s.ideas[me.rid] || '',
      choices: asking ? choices(s, me.rid) : [], letters: !boardOn || it!.k !== 'long' ? [] : few.length ? few : consLeft(s) ? left(s, CONSONANTS) : [], vowels: it && it.k === 'long' ? left(s, VOWELS) : [], vowelCost: it && it.k === 'long' ? vowelCost(s) : VOWEL,
      fin: f, prizes: ph.k === 'pick' ? [0, 1, 2, 3, 4].map(n => finPrize(s, me.side, n)) : [], out: s.out.includes(me.side), note: me.note, noteN: me.noteN,
    };
  }
  return out;
}

export const RULES: GameRules<State, View> = {
  id: 'robin', dir: 'robin/', title: 'Round Robin', tagline: 'Spin the wreath. Spell it out.', maxPlayers: 8, levels: LEVELS,
  botNames: ['Tim Burr', 'Holly Daze', 'Sir Spinalot', 'Wendy Wings', 'Berry White', 'Fern Tastic', 'Nick Nack', 'Polly Filler'],
  settings: [
    { key: 'teams', label: 'Sides', opts: [{ name: 'Girls v boys', v: 'gb' }, { name: 'Adults v kids', v: 'ak' }, { name: 'Pick teams', v: 'pick' }, { name: 'Random', v: 'random' }, { name: 'Solo', v: 'solo' }] },
    { key: 'size', label: 'Game', opts: [{ name: 'Short', v: 'short' }, { name: 'Normal', v: 'normal' }, { name: 'Long', v: 'long' }] },
    { key: 'time', label: 'Time for each go', opts: [{ name: '20s', v: 20 }, { name: '30s', v: 30 }, { name: '45s', v: 45 }] },
  ],
  newGame, seated, canStart, start, act, advance, viewFor,
  wake(s, now) { if ('at' in s.phase) (s.phase as { at: number }).at = now; s.roundAt = now; s.v++; },
  speedUp(by) { (Object.keys(T) as (keyof typeof T)[]).forEach(k => { T[k] /= by; }); },
};
