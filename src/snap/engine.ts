// Snap Crackers: the rules. A picture quiz for 1 to 8, solo or in two sides. No DOM.
// Pictures come up on the TV and everyone names them on their own phone, all at once, as many goes as they like.
//   warm    four pictures, then five                       50 each, 100 more for the lot
//   streak  one at a time                                  50 each, 100 more for four in a row (S, N, A, P)
//   board   a side or player picks a theme of six          100 each, 200 more for the lot; whatever they miss, anyone else who had it takes
//   frost   a picture under ice that slowly thaws          100 down to 20: the sooner, the more
//   final   twelve pictures and two clues each             100 each, and 200, 400 or 1000 more for 8, 10 or all 12
// Naming a full set pulls a cracker. In teams everyone who names a picture scores for their side, a side's bonus is shared out between its
// people, and in the final each picture goes to the first side to name it. So a side's score is what its people earned.
// Secrets: answers, and who is stuck on what, leave the host only through viewFor().
import type { GameRules, PartyState, Seat, SettingValue } from '../party/types';
import { perHead } from '../party/fair';
import { find, norm } from '../champions/match';
import { PICS } from './pics';

export type Kind = 'warm' | 'streak' | 'board' | 'frost' | 'final';
export interface Player extends Seat { icon: number; picks: Record<string, string>; help: boolean; side: string; pts: number; run: number; clues: number; note: string; good: boolean; noteN: number }
/** one screenful of pictures. part and parts count within a round: picture 3 of 8, or board 2 of 4 */
export interface Step { kind: Kind; round: number; part: number; parts: number; n: number; pics: string[]; control: string; picker: string; offers: string[]; theme: string }
export type Phase =
  | { k: 'lobby' }
  | { k: 'intro' | 'round' | 'pick' | 'ready' | 'play' | 'show' | 'over'; at: number };
export interface State extends PartyState {
  game: 'snap'; players: Record<string, Player>; phase: Phase;
  order: string[]; scores: Record<string, number>; runs: Record<string, number>; steps: Step[]; at: number; used: string[]; themes: string[];
  /** who named which picture, and how long it took; wrong picks by people playing from choices; who has finished; clues taken */
  found: Record<string, Record<number, number>>; gone: Record<string, number[]>; done: Record<string, boolean>; clued: Record<string, number[]>;
  first: Record<number, string>;
  got: Record<string, number>; gotSide: Record<string, number>; full: string[]; stole: Record<number, string[]>;
}
export interface PubPlayer { rid: string; name: string; bot: boolean; level: number; online: boolean; icon: number; side: string; pts: number; help: boolean; run: number }
export interface PubPic { id: string; /** once the round is over */ ans?: string; by?: string[]; /** the side that has it, in a team final */ side?: string }
export interface View {
  game: 'snap'; v: number; settings: Record<string, SettingValue>; phase: Phase; until: number; solo: boolean;
  sides: { id: string; name: string; score: number; run: number }[]; players: PubPlayer[];
  step: null | { kind: Kind; round: number; rounds: number; part: number; parts: number; last: boolean; control: string; picker: string; offers: string[]; theme: string; pics: PubPic[]; count: Record<string, number>; done: string[]; got: Record<string, number>; gotSide: Record<string, number>; full: string[]; stole: Record<number, string[]> };
  /** pictures to fetch now, so that they are there on time */
  load: string[];
  /** only on that player's own phone. have: the pictures they have named; wrong: spent, for those playing from choices */
  you?: { rid: string; side: string; have: (string | null)[]; wrong: number[]; choices: string[][]; clues: number; clue: string[]; done: boolean; note: string; good: boolean; noteN: number };
}

export const T = { intro: 6500, round: 5200, pick: 16000, ready: 3200, warm: 11000, streak: 16000, board: 60000, frost: 26000, final: 105000, show: 3400, each: 650, bang: 3400, away: 5000 };
export const LEVELS = ['Sleepy', 'Sharp', 'Brilliant'];
export const ICONS = ['🦊', '🐻', '🐧', '🦉', '🐸', '🦁', '🐼', '🦄', '🐙', '🐯', '🐨', '🦖'];
export const TEAMS: Record<string, [string, string]> = { gb: ['Girls', 'Boys'], ak: ['Grown-ups', 'Kids'], pick: ['Holly', 'Ivy'], random: ['Holly', 'Ivy'] };
export const THEMES: Record<string, [string, string]> = {
  food: ['On the menu', '🍽️'], veg: ['Fruit and veg', '🍓'], wild: ['Wild things', '🦓'], birds: ['Feathered friends', '🦜'], dogs: ['Top dogs', '🐶'], sea: ['Under the sea', '🐙'], bugs: ['Creepy crawlies', '🐞'],
  music: ['Make some noise', '🎷'], move: ['Getting around', '🚁'], home: ['Round the house', '🫖'], retro: ['Blast from the past', '📼'], plants: ['In the garden', '🌻'], xmas: ['Christmas', '🎄'], play: ['Fun and games', '🎳'],
  street: ['Out and about', '🗼'], close: ['Up close', '🔍'], uk: ['Best of British', '💂'], world: ['Around the world', '🌍'], film: ['Films in emoji', '🎬'], carol: ['Christmas songs in emoji', '🎶'], say: ['Sayings in emoji', '💬'], flag: ['Flags', '🚩'], shape: ['Countries by shape', '🗺️'],
};
export const BOARD_N = 6, CLUES = 2, RUN = 4;
const PUZZLES = ['film', 'carol', 'say', 'flag', 'shape'];
const EACH: Record<Kind, number> = { warm: 50, streak: 50, board: 100, frost: 100, final: 100 };
const FULL: Record<Kind, number> = { warm: 100, streak: 0, board: 200, frost: 0, final: 0 };
/** where the pictures already seen are remembered between visits; main.ts plugs in the device's storage */
export const memory = { load: (): string[] => [], save: (_: string[]) => {} };

interface Pic { id: string; theme: string; says: string[] }
export const ALL: Record<string, Pic> = {};
for (const theme in PICS) for (const l of PICS[theme]) { const [n, ...says] = l.split('|'); ALL['p' + n] = { id: 'p' + n, theme, says }; }
const IDS = Object.keys(ALL);
const EXACT: Record<string, true> = {}; IDS.forEach(i => ALL[i].says.forEach(t => { EXACT[norm(t)] = true; }));
/** does this name that picture? A slip of the thumb is forgiven, unless it spells out some other picture: Ireland is not a slip for Iceland */
export function names(text: string, id: string): boolean {
  const says = ALL[id].says, t = norm(text); if (says.some(x => norm(x) === t)) return true;
  return !EXACT[t] && find(text, [says]) === 0;
}
export const initials = (id: string) => ALL[id].says[0].split(/[\s-]+/).map(w => w[0].toUpperCase() + '·'.repeat(Math.max(0, w.replace(/[^\p{L}\p{N}]/gu, '').length - 1))).join('  ');

const shuffle = <X>(a: X[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const own = (o: object, k: unknown): k is string => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
/** a steady "random" number from 0 to 1, so a choice made while drawing a view is the same every time */
export function dice(...a: (string | number)[]) { let h = 2166136261; for (const c of a.join('~')) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; }
const everyone = (s: State) => Object.keys(s.players).map(k => s.players[k]).sort((a, b) => a.joined - b.joined);
const table = (s: State) => (s.phase.k === 'lobby' ? everyone(s) : s.order.map(r => s.players[r]));
export const solo = (s: { settings: Record<string, SettingValue> }) => s.settings.teams === 'solo';
const here = (p: Player) => p.bot || p.online;
const step = (s: State) => s.steps[s.at];
const has = (s: State, rid: string, i: number) => i in (s.found[rid] || {});
const hits = (s: State, rid: string) => Object.keys(s.found[rid] || {}).length;
function to(s: State, p: Phase) { s.phase = p; s.v++; if (p.k !== 'show') table(s).forEach(q => { q.note = ''; }); }
function tell(p: Player, t: string, good = false) { p.note = t; p.good = good; p.noteN++; }

// ---------- the lobby ----------
function newGame(prev?: State): State {
  const s: State = { game: 'snap', v: 1, players: {}, settings: { teams: 'solo', length: 'full', pace: 1, pics: 'tv' }, phase: { k: 'lobby' }, order: [], scores: {}, runs: {}, steps: [], at: 0, used: prev ? prev.used : memory.load(), themes: [], ...blank() };
  if (prev) { s.settings = { ...prev.settings }; everyone(prev).filter(here).forEach(p => { s.players[p.rid] = { ...p, ...fresh() }; }); }
  return s;
}
const fresh = () => ({ side: '', pts: 0, run: 0, clues: CLUES, note: '', good: false, noteN: 0 });
const blank = () => ({ found: {}, gone: {}, done: {}, clued: {}, first: {}, got: {}, gotSide: {}, full: [], stole: {} });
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
  const all = everyone(s); if (!all.length) return 'Waiting for a player';
  if (solo(s)) return '';
  if (all.length < 2) return 'Teams need two or more players';
  if (s.settings.teams === 'random') return '';
  const now = sidesNow(s), lost = all.filter(p => !now[p.rid]);
  if (lost.length) return lost.length > 1 ? `${lost.length} people still to pick a side` : `${lost[0].name} still has to pick a side`;
  const empty = ['A', 'B'].findIndex(x => !all.some(p => now[p.rid] === x));
  return empty >= 0 ? `Nobody is on ${TEAMS[String(s.settings.teams)][empty]} yet` : '';
}
/** n pictures nobody has seen lately, no two with the same answer in one game, from as many different themes as possible */
function draw(s: State, n: number, themes: string[]): string[] {
  const out: string[] = [], said = new Set<string>(); s.steps.forEach(x => x.pics.forEach(i => said.add(norm(ALL[i].says[0]))));
  let pool = shuffle(themes.slice());
  for (let turn = 0; out.length < n && turn < 400; turn++) {
    const t = pool[turn % pool.length], free = IDS.filter(i => ALL[i].theme === t && !out.includes(i) && !said.has(norm(ALL[i].says[0]))), left = free.filter(i => !s.used.includes(i)), from = left.length ? left : free;
    if (!from.length) continue;
    const i = from[Math.floor(Math.random() * from.length)]; out.push(i); said.add(norm(ALL[i].says[0]));
  }
  // most of the pictures have been round: forget the older half
  s.used = s.used.concat(out); if (s.used.length > IDS.length * 0.7) s.used = s.used.slice(-Math.floor(IDS.length * 0.35)); memory.save(s.used);
  return shuffle(out);
}
function start(s: State, now: number) {
  const all = shuffle(everyone(s)), side = sidesNow(s), quick = s.settings.length === 'quick', names = Object.keys(THEMES), photos = names.filter(t => !PUZZLES.includes(t));
  if (s.settings.teams === 'random') all.forEach((p, i) => { side[p.rid] = i % 2 ? 'B' : 'A'; });
  all.forEach(p => Object.assign(p, fresh(), { side: side[p.rid] })); Object.assign(s, blank());
  s.order = all.map(p => p.rid); s.steps = []; s.at = 0; s.themes = []; s.scores = {}; s.runs = {}; if (!solo(s)) { s.scores = { A: 0, B: 0 }; s.runs = { A: 0, B: 0 }; }
  let round = 0;
  const add = (kind: Kind, counts: number[], from: string[], pick = true) => { counts.forEach((n, part) => { s.steps.push({ kind, round, part, parts: counts.length, n, pics: pick ? draw(s, n, from) : [], control: '', picker: '', offers: [], theme: '' }); }); round++; };
  add('warm', quick ? [4] : [4, 5], names);
  add('streak', Array(quick ? 5 : 8).fill(1), names);
  // whose boards: every solo player gets one, or each side one or two, a different person picking each time
  const turns: [string, string][] = [];
  if (solo(s)) { if (!quick || all.length < 5) all.forEach(p => turns.push([p.rid, p.rid])); }
  else { const first = Math.random() < 0.5 ? 'A' : 'B', n = { A: 0, B: 0 }; for (let i = 0; i < (quick ? 2 : 4); i++) { const x = i % 2 ? (first === 'A' ? 'B' : 'A') : first, l = all.filter(p => p.side === x); turns.push([x, l[n[x as 'A' | 'B']++ % l.length].rid]); } }
  if (turns.length) { const at = s.steps.length; add('board', turns.map(() => BOARD_N), names, false); turns.forEach(([c, r], i) => { s.steps[at + i].control = c; s.steps[at + i].picker = r; }); }
  add('frost', Array(quick ? 3 : 5).fill(1), photos);
  add('final', [12], names);
  to(s, { k: 'intro', at: now });
}

// ---------- the running order ----------
function open(s: State, at: number, now: number) {
  Object.assign(s, blank()); s.at = at; const st = step(s); if (!st) { s.at = s.steps.length - 1; to(s, { k: 'over', at: now }); return; }
  if (st.part === 0) table(s).forEach(p => { p.run = 0; });
  if (st.part === 0 && !solo(s)) s.runs = { A: 0, B: 0 };
  if (st.part === 0) to(s, { k: 'round', at: now }); else begin(s, now);
}
function begin(s: State, now: number) {
  const st = step(s); if (st.kind !== 'board') { to(s, { k: 'play', at: now }); return; }
  // four themes to choose from, not one that has had a board already, each with enough pictures left
  const enough = (t: string, fresh: boolean) => IDS.filter(i => ALL[i].theme === t && !(fresh && s.used.includes(i))).length >= BOARD_N;
  const free = shuffle(Object.keys(THEMES).filter(t => !s.themes.includes(t))), good = free.filter(t => enough(t, true)), ok = good.concat(free.filter(t => !good.includes(t) && enough(t, false)));
  st.offers = ok.slice(0, 4); const p = s.players[st.picker];
  if (!here(p) && !solo(s)) { const q = table(s).find(x => x.side === st.control && here(x)); if (q) st.picker = q.rid; }
  to(s, { k: 'pick', at: now });
}
function choose(s: State, theme: string, now: number) { const st = step(s); st.theme = theme; s.themes.push(theme); st.pics = draw(s, st.n, [theme]); to(s, { k: 'ready', at: now }); }

/** how long this screenful lasts */
export function span(s: { settings: Record<string, SettingValue> }, st: { kind: Kind; pics: unknown[] }) { return Math.round((st.kind === 'warm' ? T.warm * st.pics.length : T[st.kind]) * Number(s.settings.pace)); }
/** what a thawing picture is worth after so long */
export function worth(ms: number, all: number) { return Math.max(20, Math.round((100 - (80 * ms) / (all * 0.85)) / 5) * 5); }

/** time is up, or everyone has finished: count it all up */
function settle(s: State, now: number) {
  const st = step(s), all = table(s), n = st.pics.length, long = span(s, st), alone = solo(s); s.got = {}; s.gotSide = {}; s.full = []; s.stole = {};
  /** points for a set of pictures. at: when each was named */
  const count = (at: Record<number, number>): number => {
    const l = Object.keys(at).map(Number); let x = 0; l.forEach(i => { x += st.kind === 'frost' ? worth(at[i], long) : EACH[st.kind]; });
    if (l.length === n) x += FULL[st.kind]; return x;
  };
  const prize = (l: number) => (l >= 12 ? 1000 : l >= 10 ? 400 : l >= 8 ? 200 : 0);
  const team = (x: string) => { const at: Record<number, number> = {}; all.filter(p => p.side === x).forEach(p => { for (const i in s.found[p.rid]) at[i] = Math.min(i in at ? at[i] : 1e9, s.found[p.rid][i]); }); return at; };
  const mine = st.kind === 'board' ? team(st.control) : {};
  for (const p of all) {
    const at = s.found[p.rid] || {}, l = Object.keys(at).map(Number);
    if (st.kind === 'board' && p.side !== st.control) { const loot = l.filter(i => !(i in mine)); s.got[p.rid] = loot.length * EACH.board; loot.forEach(i => { (s.stole[i] = s.stole[i] || []).push(p.rid); }); continue; }
    if (!alone) { // everyone who names a picture is paid for it, with more a head on the smaller side, so a bigger side has no head start
      const keep = st.kind === 'final' ? l.filter(i => s.first[i] === p.side) : l, mine_ = all.filter(q => q.side === p.side).length;
      s.got[p.rid] = perHead(keep.reduce((x, i) => x + (st.kind === 'frost' ? worth(at[i], long) : EACH[st.kind]), 0), mine_, all.length - mine_, 5); continue;
    }
    s.got[p.rid] = count(at) + (st.kind === 'final' ? prize(l.length) : 0);
    if (st.kind === 'streak') { p.run = l.length ? p.run + 1 : 0; if (l.length && p.run % RUN === 0) { s.got[p.rid] += 100; s.full.push(p.rid); } }
    else if (st.kind !== 'frost' && l.length === n) s.full.push(p.rid);
  }
  if (!alone) for (const x of ['A', 'B']) {
    const l = Object.keys(team(x)).length, us = all.filter(p => p.side === x); let bonus = 0;
    if (st.kind === 'board') { if (x === st.control && l === n) bonus = FULL.board; }
    else if (st.kind === 'final') { const f = Object.keys(s.first).filter(i => s.first[+i] === x).length, g = Object.keys(s.first).length - f; if (f > g) bonus = 500; }
    else if (st.kind === 'streak') { s.runs[x] = l ? s.runs[x] + 1 : 0; if (l && s.runs[x] % RUN === 0) bonus = 100; } else if (st.kind === 'warm' && l === n) bonus = FULL.warm;
    if (bonus) { s.full.push(x); us.forEach(p => { s.got[p.rid] += Math.round(bonus / us.length / 5) * 5; }); }
    s.gotSide[x] = us.reduce((t, p) => t + s.got[p.rid], 0); s.scores[x] += s.gotSide[x];
  }
  all.forEach(p => { p.pts += s.got[p.rid]; }); to(s, { k: 'show', at: now });
}

// ---------- what phones send ----------
const clean = (t: unknown) => String(t ?? '').replace(/[\u0000-\u001f\s]+/g, ' ').trim().slice(0, 48);
/** four to choose from for one picture, one of them right, in a steady order */
export function choices(s: State, i: number, rid: string): string[] {
  const me = ALL[step(s).pics[i]], seed = [rid, me.id], says = new Set(me.says.map(norm));
  const rest = IDS.map(x => ALL[x]).filter(p => p.theme === me.theme && p.id !== me.id && !p.says.some(t => says.has(norm(t)))).sort((a, b) => dice(...seed, a.id) - dice(...seed, b.id)).slice(0, 3);
  return [me, ...rest].sort((a, b) => dice(...seed, a.id, 'o') - dice(...seed, b.id, 'o')).map(p => p.says[0]);
}
function mark(s: State, p: Player, i: number, now: number) {
  const st = step(s), at = s.phase.k === 'lobby' ? now : s.phase.at; (s.found[p.rid] = s.found[p.rid] || {})[i] = now - at;
  if (st.kind === 'final' && !solo(s) && !(i in s.first)) s.first[i] = p.side;
  tell(p, ALL[st.pics[i]].says[0], true); if (hits(s, p.rid) + (s.gone[p.rid] || []).length === st.pics.length) s.done[p.rid] = true; s.v++;
}
function act(s: State, rid: string, a: any, now: number) {
  if (!own(s.players, rid)) return; const p = s.players[rid], ph = s.phase;
  if (ph.k === 'lobby') {
    if (a.k === 'icon') { p.icon = freeIcon(s, p.icon + 1, rid); s.v++; }
    else if (a.k === 'side') { const m = String(s.settings.teams); if ((m === 'gb' || m === 'ak' || m === 'pick') && (a.s === 'A' || a.s === 'B')) { p.picks[m] = a.s; s.v++; } }
    else if (a.k === 'help') { p.help = !!a.on; s.v++; }
    else if (a.k === 'notv' && s.settings.pics !== 'both') { s.settings.pics = 'both'; s.v++; } // a phone is hosting: there may be no TV to look at
    return;
  }
  if (!s.order.includes(rid)) return; const st = step(s);
  if (a.k === 'pick') { if (ph.k === 'pick' && st.picker === rid && st.offers.includes(a.t)) choose(s, a.t, now); return; }
  if (ph.k !== 'play' || s.done[rid]) return;
  const i = Number(a.i), real = Number.isInteger(i) && i >= 0 && i < st.pics.length;
  switch (a.k) {
    case 'say': {
      if (p.help) return; const t = clean(a.t); if (!/[a-z0-9\u00c0-\u024f]/i.test(t)) return;
      const l = st.pics.map((_, n) => n).filter(n => names(t, st.pics[n])), n = l.find(x => !has(s, rid, x));
      if (n !== undefined) mark(s, p, n, now); else { tell(p, l.length ? `You already have ${ALL[st.pics[l[0]]].says[0]}` : `Not “${t}”`); s.v++; }
      return;
    }
    case 'choose': {
      if (!p.help || !real || has(s, rid, i) || (s.gone[rid] || []).includes(i)) return; const l = choices(s, i, rid), t = String(a.t); if (!l.includes(t)) return;
      if (ALL[st.pics[i]].says[0] === t) { mark(s, p, i, now); return; }
      (s.gone[rid] = s.gone[rid] || []).push(i); tell(p, `Not “${t}”`); if (hits(s, rid) + s.gone[rid].length === st.pics.length) s.done[rid] = true; s.v++; return;
    }
    case 'clue': if (st.kind === 'final' && !p.help && real && p.clues > 0 && !has(s, rid, i) && !(s.clued[rid] || []).includes(i)) { p.clues--; (s.clued[rid] = s.clued[rid] || []).push(i); s.v++; } return;
    case 'done': s.done[rid] = true; s.v++; return;
  }
}

// ---------- the clock ----------
function deadline(s: State): number {
  const ph = s.phase; if (ph.k === 'lobby' || ph.k === 'over') return 0; const st = step(s);
  switch (ph.k) {
    case 'pick': { const p = s.players[st.picker]; return here(p) ? ph.at + T.pick : Math.max(ph.at, p.offAt) + T.away; }
    case 'play': return ph.at + span(s, st);
    case 'show': return ph.at + T.show + st.pics.length * T.each + (s.full.length ? T.bang : 0);
    default: return ph.at + T[ph.k];
  }
}
/** computer players. Whether one knows a picture, and how long it takes to come to them, is settled by dice, never by peeking at people */
function know(s: State, p: Player, i: number): number {
  const st = step(s), id = st.pics[i], hard = PUZZLES.includes(ALL[id].theme) ? 0.8 : 1, long = span(s, st);
  if (dice(p.rid, id, 'knows') > [0.38, 0.6, 0.84][p.level] * hard) return 0;
  return long * (st.pics.length === 1 ? 0.2 + 0.6 * dice(p.rid, id, 'when') * (1.25 - p.level * 0.2) : 0.1 + 0.8 * dice(p.rid, id, 'when'));
}
function bots(s: State, now: number) {
  const ph = s.phase; if (ph.k !== 'pick' && ph.k !== 'play') return; const st = step(s), t = now - ph.at;
  if (ph.k === 'pick') { const p = s.players[st.picker]; if (p.bot && t > T.pick * 0.22) choose(s, st.offers[Math.floor(dice(p.rid, ph.at) * st.offers.length)], now); return; }
  for (const p of table(s)) {
    if (!p.bot || s.done[p.rid]) continue; let last = 0;
    st.pics.forEach((_, i) => { const w = know(s, p, i); last = Math.max(last, w); if (w && t >= w && !has(s, p.rid, i)) mark(s, p, i, now); });
    if (!s.done[p.rid] && t > Math.max(last, span(s, st) * 0.55)) { s.done[p.rid] = true; s.v++; }
  }
}
function advance(s: State, now: number): boolean {
  const before = s.v, due = deadline(s); if (!due) return false;
  bots(s, now); if (s.v !== before) return true;
  const ph = s.phase, all = ph.k === 'play' && table(s).filter(here).every(p => s.done[p.rid]);
  if (now < due && !all) return false;
  switch (ph.k) {
    case 'intro': open(s, 0, now); break;
    case 'round': begin(s, now); break;
    case 'pick': { const l = step(s).offers; choose(s, l[Math.floor(Math.random() * l.length)], now); break; }
    case 'ready': to(s, { k: 'play', at: now }); break;
    case 'play': settle(s, now); break;
    case 'show': open(s, s.at + 1, now); break;
  }
  return s.v !== before;
}

// ---------- what each screen may see ----------
export function viewFor(s: State, rid: string | null): View {
  const ph = s.phase, lob = ph.k === 'lobby', now = lob ? sidesNow(s) : null, alone = solo(s), names2 = TEAMS[String(s.settings.teams)], st = lob ? null : step(s);
  const out: View = {
    game: 'snap', v: s.v, settings: s.settings, phase: ph, until: deadline(s), solo: alone,
    sides: alone ? [] : ['A', 'B'].map((id, i) => ({ id, name: names2[i], score: s.scores[id] || 0, run: s.runs[id] || 0 })),
    players: table(s).map(p => ({ rid: p.rid, name: p.name, bot: p.bot, level: p.level, online: p.online, icon: p.icon, side: now ? now[p.rid] : p.side, pts: p.pts, help: p.help, run: p.run })),
    step: null, load: [],
  };
  if (!st) return out;
  const show = ph.k === 'show', on = show || ph.k === 'play', nxt = s.steps[s.at + 1];
  out.load = ph.k === 'intro' || ph.k === 'round' || ph.k === 'ready' ? st.pics : show && nxt ? nxt.pics : [];
  const count: Record<string, number> = {}; if (on) s.order.forEach(r => { count[r] = hits(s, r); });
  out.step = {
    kind: st.kind, round: st.round, rounds: s.steps[s.steps.length - 1].round + 1, part: st.part, parts: st.parts, last: s.at === s.steps.length - 1, control: st.control, picker: st.picker, offers: ph.k === 'pick' ? st.offers : [], theme: st.theme, count,
    done: ph.k === 'play' ? Object.keys(s.done) : [], got: show ? s.got : {}, gotSide: show ? s.gotSide : {}, full: show ? s.full : [], stole: show ? s.stole : {},
    pics: on ? st.pics.map((id, i) => ({ id, ...(show ? { ans: ALL[id].says[0], by: s.order.filter(r => has(s, r, i)) } : {}), ...(i in s.first ? { side: s.first[i] } : {}) })) : [],
  };
  const me = rid !== null && own(s.players, rid) && s.order.includes(rid) ? s.players[rid] : null;
  if (me) {
    const live = ph.k === 'play';
    out.you = {
      rid: me.rid, side: me.side, have: on ? st.pics.map((id, i) => (has(s, me.rid, i) ? ALL[id].says[0] : null)) : [], wrong: on ? s.gone[me.rid] || [] : [],
      choices: live && me.help ? st.pics.map((_, i) => choices(s, i, me.rid)) : [], clues: st.kind === 'final' ? me.clues : 0, clue: live ? st.pics.map((id, i) => ((s.clued[me.rid] || []).includes(i) ? initials(id) : '')) : [],
      done: !!s.done[me.rid], note: on ? me.note : '', good: me.good, noteN: me.noteN,
    };
  }
  return out;
}

export const RULES: GameRules<State, View> = {
  id: 'snap', dir: 'snap/', title: 'Snap Crackers', tagline: 'Name the pictures. Pull the cracker.', maxPlayers: 8, levels: LEVELS,
  botNames: ['Polly Roid', 'Snappy Gilmore', 'Phil M. Roll', 'Zoom Zoe', 'Flash Gordon Bennett', 'Mince Spy', 'Holly Wood', 'Iris Shutter'],
  settings: [
    { key: 'teams', label: 'Sides', opts: [{ name: 'Solo', v: 'solo' }, { name: 'Girls v boys', v: 'gb' }, { name: 'Adults v kids', v: 'ak' }, { name: 'Pick teams', v: 'pick' }, { name: 'Random', v: 'random' }] },
    { key: 'length', label: 'Game', opts: [{ name: 'Quick', v: 'quick' }, { name: 'Full', v: 'full' }] },
    { key: 'pace', label: 'Time to answer', opts: [{ name: 'Relaxed', v: 1.4 }, { name: 'Normal', v: 1 }, { name: 'Speedy', v: 0.7 }] },
    { key: 'pics', label: 'Pictures', opts: [{ name: 'On the TV', v: 'tv' }, { name: 'On phones too', v: 'both' }] },
  ],
  newGame, seated, start, act, advance, viewFor, canStart,
  wake: (s, now) => { if ('at' in s.phase) s.phase.at = now; },
  speedUp: by => { (Object.keys(T) as (keyof typeof T)[]).forEach(k => { T[k] = Math.max(1, Math.round(T[k] / by)); }); },
};
