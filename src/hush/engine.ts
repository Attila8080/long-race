// Ho Ho Hush!: the rules. One team of up to 8 helps Santa round the houses on Christmas Eve, and nobody must wake. No DOM.
// Every house is seven rounds: fly there, cross the roof, get past the Elf on the Shelf, work out a puzzle, tiptoe to the tree, settle the child who
// wakes, and climb back up the chimney. The team earns up to three stars a round together; everybody also has points of their own, 100 a round at most.
// What moves under a player's thumb is worked out on their own phone and told to the host, or judged by the time on the phone, so a slow line costs nobody.
// Secrets: a player's clues, their answers before the reveal, and what they hold for the child (you, in viewFor).
import type { GameRules, PartyState, Seat, SettingValue } from '../party/types';
import { CLIMB, CREEP, FLY, GRACE, ROOF, ROPE, STEADY, STEPS, TOP, WIDE, ahead, brick, bump, flight, lean, naps, way, wind } from './night';
import { together } from './ear';
import { puzzle, type Puzzle } from './puzzle';
import { ASKS } from './questions';
import { WISHES } from './wishes';

export type Game = 'fly' | 'roof' | 'elf' | 'sort' | 'creep' | 'shush' | 'climb';
export const ROUNDS: Game[] = ['fly', 'roof', 'elf', 'sort', 'creep', 'shush', 'climb'];
/** what each player is remembered for */
export interface Tally { stars: number; slips: number; right: number; solved: number; gifts: number; caught: number; soothed: number; bricks: number; hauls: number }
export interface Player extends Seat { icon: number; pts: number; got: number; sum: Tally; /** for the grade at the end: what they scored in the rounds they played themselves, and whether a computer had the seat for those */ marks?: number[]; was?: boolean }
export interface House { child: string; girl: boolean; sleeper: 'dad' | 'gran' | 'dog'; look: number }

// ---------- the rounds as they stand. Lists go by a player's place in s.order. t: seconds since the round began ----------
export interface Fly { g: 'fly'; seed: number; h: number[]; want: number[]; /** everybody's height every tenth of a second, the last few seconds of it, and how many have been dropped */ past: number[][]; gone: number; y: number; caught: number[]; hurt: number[]; next: number[]; hit: number[]; block: number; gifts: number; gift: number }
export interface Roof { g: 'roof'; seed: number; x: number[]; n: number[]; slips: number[]; home: number[]; down: number[]; /** computers */ step: number[] }
export interface Elf { g: 'elf'; asks: { q: string; a: string[]; ok: number; why: string }[]; i: number; stage: 'ask' | 'show'; from: number; picks: number[]; /** when they picked, and how quick they have been with right answers, 0 to 1 each */ when: number[]; quick: number[]; right: number[]; passed: boolean[] }
export interface Sort { g: 'sort'; p: Puzzle; hold: number[][]; draft: (number[] | null)[]; sent: boolean[]; /** when they sent it */ at: number[]; show: number; team: number[] }
/** what the phones' microphones make of the room, 0 to 1 each, or -1 for one that isn't listening, and when they last said. room: between them. deaf: no notice is taken until then */
export interface Hearing { loud: number[]; heard: number[]; mics: number; room: number; deaf: number }
export interface Creep extends Hearing { g: 'creep'; /** how near the noise is to disturbing the sleeper, 0 to 1, and when it has */ din: number; extra: [number, number][]; seed: number; x: number[]; on: boolean[]; /** the moment they last set off */ since: number[]; placed: number[]; caught: number[]; frozen: number[]; goal: number; /** computers */ nerve: number[] }
export interface Shush extends Hearing { g: 'shush'; calm: number; items: number[][]; n: number; wish: number; who: number; says: string; from: number; till: number; gap: number; hush: number; holding: boolean[]; wrong: number[]; did: number[]; /** how quick, 0 to 1 for each they gave */ quick: number[]; asked: number[]; hushed: number[]; shhs: number; last: { k: 'ok' | 'wrong' | 'late' | 'shh'; who: number; item: number; t: number } | null; end: '' | 'asleep' | 'cried' | 'time'; endAt: number; used: number[] }
export interface Climb { g: 'climb'; seed: number; h: number[]; i: number[]; good: number[]; hauls: number[]; slip: number[]; /** when everyone was up */ up: number; bot: number[] }
export type Round = Fly | Roof | Elf | Sort | Creep | Shush | Climb;
export type Phase = { k: 'lobby' } | { k: 'intro' | 'card' | 'play' | 'done' | 'over'; at: number };
export interface State extends PartyState { game: 'hush'; players: Record<string, Player>; phase: Phase; order: string[]; houses: House[]; /** which round of the night, from 0 */ n: number; r: Round | null; stars: number[]; /** how much of a racket they've made at this house, 0 to 100 */ noise: number; ready: string[]; asked: number[]; seen: number; told: number }

export interface PubPlayer { rid: string; name: string; bot: boolean; level: number; online: boolean; icon: number; pts: number; got: number; award: number; /** for the round just played, and the whole night */ grade: string; overall: string }
/** what everyone may see of a round */
export type PubRound = Omit<Fly, 'want' | 'next' | 'past' | 'gone'> | Omit<Roof, 'step'>
  | { g: 'elf'; i: number; of: number; stage: 'ask' | 'show'; q: string; a: string[]; ok: number; why: string; in: boolean[]; picks: number[]; passed: boolean[]; till: number }
  | { g: 'sort'; skin: Puzzle['skin']; slots: Puzzle['slots']; items: Puzzle['items']; /** seconds: all there are, and how many for three stars */ long: number; fast: number; sent: boolean[]; /** computers read theirs out */ said: { who: number; text: string }[]; ans: number[]; team: number[]; right: number[] }
  | Omit<Creep, 'nerve' | 'since' | 'loud' | 'heard' | 'deaf'>
  | { g: 'shush'; mics: number; room: number; calm: number; n: number; says: string; /** the thing itself, shown after a while as a hint */ hint: number; shh: boolean; from: number; till: number; hush: number; holding: boolean[]; last: Shush['last']; end: Shush['end']; endAt: number }
  | Omit<Climb, 'bot'>;
export interface You { rid: string; me: number; clues?: string[]; draft?: number[] | null; pick?: number; items?: number[]; brick?: number }
export interface View {
  game: 'hush'; v: number; settings: Record<string, SettingValue>; phase: Phase; until: number; /** milliseconds in a second of play: fewer in tests */ sec: number; lvl: number;
  players: PubPlayer[]; houses: House[]; house: number; n: number; total: number; now: Game | ''; stars: number[]; noise: number; ready: number[]; r: PubRound | null; you?: You;
}

export const T = { sec: 1000, intro: 9000, card: 25000, auto: 5000, done: 8000 };
/** seconds, by round */
export const LONG = { ask: 25, show: 6, sort: [95, 80, 74, 68, 62], reveal: 9, shush: 50 };
/** three stars for the puzzle take the whole team this much of the time, or less */
const FAST = 0.6;
/** a letter for how well somebody played, from what they scored out of 100 */
export const GRADES: [number, string][] = [[97, 'S+'], [92, 'S'], [87, 'S-'], [82, 'A+'], [77, 'A'], [72, 'A-'], [67, 'B+'], [61, 'B'], [55, 'B-'], [49, 'C+'], [43, 'C'], [37, 'C-'], [31, 'D+'], [25, 'D'], [19, 'D-'], [13, 'E+'], [7, 'E'], [-1, 'E-']];
export const grade = (x: number) => GRADES.filter(([k]) => x >= k)[0][1];
export const LEVELS = ['Clumsy', 'Helpful', 'Expert'];
export const ICONS = ['🦊', '🐻', '🐧', '🦉', '🐸', '🦁', '🐼', '🦄', '🐙', '🐯', '🐨', '🦖'];
export const AWARDS: { name: string; of: string; score: (t: Tally) => number }[] = [
  { name: 'Star Reindeer', of: 'caught the most stars', score: t => t.stars }, { name: 'Steadiest Feet', of: 'fewest slips on the roof', score: t => 6 - t.slips },
  { name: 'Elf Outwitter', of: 'knew the answers', score: t => t.right }, { name: 'Master Detective', of: 'solved the puzzles', score: t => t.solved },
  { name: 'Softest Tiptoes', of: 'got presents to the tree', score: t => t.gifts * 2 - t.caught }, { name: 'Champion Shusher', of: 'settled the children', score: t => t.soothed },
  { name: 'Chimney Champion', of: 'fastest up the bricks', score: t => t.bricks }, { name: 'Strongest Rope', of: 'hauled the others up', score: t => t.hauls },
];
/** what the whole team is called at the end, by the share of stars they won */
export const RANKS: [number, string][] = [[0.9, 'Legends of the North Pole'], [0.72, "Santa's A-team"], [0.5, 'Trusted helpers'], [0.3, 'Elves in training'], [0, 'On the naughty list']];
export const rank = (stars: number, most: number) => RANKS.filter(([k]) => stars / Math.max(1, most) >= k)[0][1];
const NAMES: [string, boolean][] = [['Poppy', true], ['Alfie', false], ['Maisie', true], ['Oscar', false], ['Ruby', true], ['Finn', false]];

const shuffle = <X>(a: X[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const own = (o: object, k: unknown): k is string => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const num = (n: unknown, a: number, b: number) => (typeof n === 'number' && isFinite(n) ? clamp(n, a, b) : null);
const two = (n: number) => Math.round(n * 100) / 100;
const everyone = (s: State) => Object.keys(s.players).map(k => s.players[k]).sort((a, b) => a.joined - b.joined);
const team = (s: State) => (s.phase.k === 'lobby' ? everyone(s) : s.order.map(r => s.players[r]));
const here = (p: Player) => p.bot || p.online;
const all = <X>(s: State, f: (i: number) => X): X[] => s.order.map((_, i) => f(i));
const count = (l: boolean[]) => l.filter(x => x).length;
export const total = (s: { settings: Record<string, SettingValue> }) => Number(s.settings.houses) * ROUNDS.length;
const houseOf = (s: State) => Math.min(s.houses.length - 1, Math.floor(s.n / ROUNDS.length));
/** 0 gentle to 4: a little harder at every house */
export const levelOf = (s: State) => clamp(Number(s.settings.hard) + houseOf(s), 0, 4);
const secs = (s: State, now: number) => ('at' in s.phase ? (now - s.phase.at) / T.sec : 0);
function racket(s: State, n: number) { s.noise = Math.round(clamp(s.noise + (n * 3) / (s.order.length + 2), 0, 100)); }

// ---------- the lobby ----------
const blank = (): Tally => ({ stars: 0, slips: 0, right: 0, solved: 0, gifts: 0, caught: 0, soothed: 0, bricks: 0, hauls: 0 });
function newGame(prev?: State): State {
  const s: State = { game: 'hush', v: 1, players: {}, settings: { houses: 1, hard: 1, mic: 1 }, phase: { k: 'lobby' }, order: [], houses: [], n: 0, r: null, stars: [], noise: 0, ready: [], asked: [], seen: 0, told: 0 };
  if (prev) { s.settings = { ...prev.settings }; s.asked = prev.asked.length > ASKS.length - 12 ? [] : prev.asked; everyone(prev).filter(here).forEach(p => { s.players[p.rid] = { ...p, pts: 0, got: 0, sum: blank(), marks: [] }; }); }
  return s;
}
function freeIcon(s: State, from: number, me: string) { const used = everyone(s).filter(p => p.rid !== me).map(p => p.icon); for (let i = 0; i < ICONS.length; i++) if (!used.includes((from + i) % ICONS.length)) return (from + i) % ICONS.length; return 0; }
function seated(s: State, rid: string) { Object.assign(s.players[rid], { icon: freeIcon(s, 0, rid), pts: 0, got: 0, sum: blank(), marks: [] }); }
function start(s: State, now: number) {
  s.order = shuffle(everyone(s)).map(p => p.rid); everyone(s).forEach(p => { p.pts = p.got = 0; p.sum = blank(); p.marks = []; p.was = p.bot; });
  const kids = shuffle(NAMES.slice()), sleepers = shuffle(['dad', 'gran', 'dog'] as House['sleeper'][]); s.houses = Array.from({ length: Number(s.settings.houses) }, (_, i) => ({ child: kids[i][0], girl: kids[i][1], sleeper: sleepers[i % 3], look: i % 3 }));
  s.n = 0; s.stars = []; s.noise = 0; s.r = null; to(s, 'intro', now);
}
function to(s: State, k: 'intro' | 'card' | 'play' | 'done' | 'over', now: number) { s.phase = { k, at: now }; s.ready = []; s.seen = now; s.v++; }

// ---------- setting a round up ----------
function deal(s: State): Round {
  const n = s.order.length, lvl = levelOf(s), seed = 1 + Math.floor(Math.random() * 1e6), zero = () => all(s, () => 0), h = houseOf(s), hearing = (): Hearing => ({ loud: all(s, () => -1), heard: zero(), mics: 0, room: 0, deaf: 1.5 });
  switch (ROUNDS[s.n % ROUNDS.length]) {
    case 'fly': return { g: 'fly', seed, h: all(s, () => 0.5), want: all(s, () => 0.5), past: [], gone: 0, y: 0.5, caught: zero(), hurt: zero(), next: zero(), hit: [], block: 0, gifts: 0, gift: 0 };
    case 'roof': return { g: 'roof', seed, x: zero(), n: zero(), slips: zero(), home: zero(), down: zero(), step: zero() };
    case 'elf': {
      const hard = Number(s.settings.hard), want = [0, hard ? 1 : 0, hard > 1 || h ? 2 : 1], asks = want.map(l => { const free = ASKS.map((_, i) => i).filter(i => ASKS[i].l === l && !s.asked.includes(i)), from = free.length ? free : ASKS.map((_, i) => i).filter(i => ASKS[i].l === l), i = from[Math.floor(Math.random() * from.length)], q = ASKS[i], a = shuffle(q.a.slice()); s.asked.push(i); return { q: q.q, a, ok: a.indexOf(q.a[0]), why: q.why || '' }; });
      return { g: 'elf', asks, i: 0, stage: 'ask', from: 0, picks: all(s, () => -1), when: zero(), quick: zero(), right: zero(), passed: [] };
    }
    case 'sort': { const p = puzzle(h % 2 ? 'fuses' : 'gifts', n, Number(s.settings.hard) + h < 1); return { g: 'sort', p, hold: all(s, i => p.clues.map((_, c) => c).filter(c => c % n === i % p.clues.length)), draft: all(s, () => null), sent: all(s, () => false), at: zero(), show: 0, team: [] }; }
    case 'creep': return { g: 'creep', ...hearing(), din: 0, extra: [], seed, x: zero(), on: all(s, () => false), since: zero(), placed: zero(), caught: zero(), frozen: zero(), goal: Math.max(2, team(s).filter(here).length * (lvl ? 4 : 3)), nerve: zero() };
    case 'shush': { const each = Math.min(4, Math.floor(WISHES.length / n)), cards = shuffle(WISHES.map((_, i) => i)); return { g: 'shush', ...hearing(), calm: Math.round(58 - s.noise * 0.3), items: all(s, i => cards.slice(i * each, (i + 1) * each)), n: 0, wish: -1, who: -1, says: '', from: 0, till: 0, gap: 1.6, hush: 0, holding: all(s, () => false), wrong: zero(), did: zero(), quick: zero(), asked: zero(), hushed: zero(), shhs: 0, last: null, end: '', endAt: 0, used: [] }; }
    default: return { g: 'climb', seed, h: zero(), i: zero(), good: zero(), hauls: zero(), slip: all(s, () => -9), up: 0, bot: zero() };
  }
}

// ---------- a round is over: stars for everyone together, points for each ----------
function finish(s: State, now: number) {
  const r = s.r!, ps = team(s), inn = ps.map(here), n = Math.max(1, count(inn)), steps = (x: number, l: number[]) => l.filter(k => x >= k).length; let stars = 0, got: number[] = [];
  switch (r.g) {
    case 'fly': { const f = flight(r.seed, levelOf(s)), most = f.blocks.length * 2 + f.gifts.length; stars = steps(((f.blocks.length - r.hit.length) * 2 + r.gifts) / most, [0.45, 0.72, 0.93]); got = r.caught.map((c, i) => 100 * clamp((c - r.hurt[i]) / (f.stars.length * 0.97))); break; }
    case 'roof': { const far = r.n.reduce((a, x, i) => a + (inn[i] ? x / STEPS : 0), 0) / n, slips = r.slips.reduce((a, x) => a + x, 0); stars = far > 0.995 ? (slips <= n * 0.5 ? 3 : 2) : steps(far, [0.6, 0.9]); got = r.n.map((x, i) => (60 * x) / STEPS + 25 * (x ? clamp(1 - r.slips[i] / 4) : 0) + (r.home[i] ? 15 * clamp((ROOF - r.home[i]) / (ROOF * 0.6)) : 0)); break; }
    case 'elf': stars = count(r.passed); got = r.right.map((x, i) => (80 * x + 20 * r.quick[i]) / r.asks.length); break;
    case 'sort': { const ok = r.team.filter((x, i) => x === r.p.ans[i]).length; const long = LONG.sort[levelOf(s)]; stars = ok === 4 ? (r.show <= long * FAST ? 3 : 2) : ok >= 2 ? 1 : 0; got = r.draft.map((d, i) => { const k = d ? d.filter((x, j) => x === r.p.ans[j]).length : 0; return 15 * k + (k === 4 && r.sent[i] ? 40 * clamp((long - r.at[i]) / (long * 0.65)) : 0); }); break; }
    case 'creep': { const k = r.placed.reduce((a, x) => a + x, 0) / r.goal; stars = steps(k, [0.4, 0.7, 1]); const lvl = levelOf(s), best = (CREEP - naps(r.seed, lvl, r.extra).reduce((a, [x, y]) => a + Math.min(CREEP, y) - x, 0)) / (4.4 + lvl * 0.2); got = r.placed.map((x, i) => 100 * clamp((x + r.x[i]) / (best * 0.93)) - 10 * r.caught[i]); break; }
    case 'shush': stars = r.end === 'asleep' ? (r.endAt < 38 ? 3 : 2) : r.end === 'time' && r.calm >= 45 ? 1 : 0; got = r.did.map((x, i) => (r.asked[i] + r.shhs ? (75 * (x + r.hushed[i])) / (r.asked[i] + r.shhs) + 25 * (x ? clamp((r.quick[i] / x) * 1.25) : r.hushed[i] ? 0.6 : 0) : 60) - 8 * r.wrong[i]); break;
    case 'climb': { const far = r.h.reduce((a, x, i) => a + (inn[i] ? x : 0), 0) / n / TOP; stars = r.up ? (r.up < 25 - levelOf(s) * 1.5 ? 3 : 2) : steps(far, [0.6]); got = r.good.map(x => (100 * x) / (3.6 * Math.max(6, r.up || CLIMB))); break; }
  }
  ps.forEach((p, i) => {
    p.got = Math.round(clamp(got[i], 0, 100)); p.pts += p.got; if (here(p)) (p.marks = p.marks || []).push(p.got); const t = p.sum;
    switch (r.g) { case 'fly': t.stars += r.caught[i]; break; case 'roof': t.slips += r.slips[i] + (r.n[i] ? 0 : 3); break; case 'elf': t.right += r.right[i]; break; case 'sort': if (p.got === 100) t.solved++; break; case 'creep': t.gifts += r.placed[i]; t.caught += r.caught[i]; break; case 'shush': t.soothed += r.did[i] * 2 + r.hushed[i]; break; case 'climb': t.bricks += r.good[i]; t.hauls += r.hauls[i]; break; }
  });
  if (r.g === 'shush') s.noise = 0; s.stars.push(stars); to(s, 'done', now);
}
function next(s: State, now: number) { s.n++; s.r = null; if (s.n >= total(s)) { s.n = total(s) - 1; to(s, 'over', now); } else { s.r = deal(s); to(s, 'card', now); } }

// ---------- time passing in a round. True when it is over ----------
type Tick = { s: State; ps: Player[]; t: number; dt: number; lvl: number };
const skill = (p: Player, a: number, b: number, c: number) => [a, b, c][p.level];

function fly(r: Fly, { s, ps, t, dt, lvl }: Tick): boolean {
  const f = flight(r.seed, lvl), n = ps.length; let sum = 0, k = 0;
  ps.forEach((p, i) => {
    const lead = t + ahead(i, n); if (p.bot) r.want[i] = clamp(way(f.blocks, lead + 0.25) + Math.sin(t * 0.9 + i * 2.3) * skill(p, 0.24, 0.13, 0.05)); else if (!here(p)) r.want[i] = r.y;
    r.h[i] += (r.want[i] - r.h[i]) * Math.min(1, dt * 5); if (here(p)) { const q = r.past[Math.floor((t - ahead(i, n)) * 10) - r.gone]; sum += q ? q[i] : 0.5; k++; }
    for (; r.next[i] < f.stars.length && f.stars[r.next[i]].t <= lead; r.next[i]++) if (here(p) && Math.abs(f.stars[r.next[i]].y - r.h[i]) < 0.1) r.caught[i]++;
    // a reindeer who meets a steeple is dizzy, and loses a star
    const b = f.blocks.filter(x => x.t > lead - dt - 0.001 && x.t <= lead)[0]; if (b && here(p) && bump(b, r.h[i])) r.hurt[i]++;
  });
  for (; (r.gone + r.past.length) / 10 <= t; ) { r.past.push(r.h.map(two)); if (r.past.length > 40) { r.past.shift(); r.gone++; } }
  // the sleigh comes along behind, at the average of the heights they had when they were where it is now
  if (k) r.y += (sum / k - r.y) * Math.min(1, dt * 8);
  for (; r.block < f.blocks.length && f.blocks[r.block].t + WIDE < t; r.block++);
  const b = f.blocks[r.block]; if (b && Math.abs(b.t - t) < WIDE && !r.hit.includes(r.block) && bump(b, r.y, 0.02)) { r.hit.push(r.block); racket(s, 4); }
  for (; r.gift < f.gifts.length && f.gifts[r.gift].t <= t; r.gift++) if (Math.abs(f.gifts[r.gift].y - r.y) < 0.1) r.gifts++;
  return t >= FLY;
}
function slip(s: State, r: Roof, i: number, t: number) { r.slips[i]++; r.down[i] = two(t + 2); r.n[i] = Math.max(0, r.n[i] - 2); r.x[i] = 0; racket(s, 6); }
function roof(r: Roof, { s, ps, t, dt, lvl }: Tick): boolean {
  const w = wind(r.seed, lvl, t), calm = ropes(r.home);
  ps.forEach((p, i) => {
    if (!p.bot || r.home[i] || r.down[i] > t) return; const hand = clamp(-r.x[i] * 2.2 - w * 0.42 + Math.sin(t * 2.3 + i * 1.9) * skill(p, 0.75, 0.45, 0.25), -1, 1);
    r.x[i] = lean(r.x[i], hand, w, calm, dt); if (Math.abs(r.x[i]) > 1) { slip(s, r, i, t); return; }
    if (t > r.step[i] && Math.abs(r.x[i]) < STEADY) { r.step[i] = t + skill(p, 0.85, 0.65, 0.5) + Math.random() * 0.3; r.n[i]++; r.x[i] += (Math.random() - 0.5) * 0.12; if (r.n[i] >= STEPS) r.home[i] = two(t); }
  });
  const l = ps.map((p, i) => (here(p) ? r.home[i] : -1)).filter(x => x >= 0); return t >= ROOF || (l.length > 0 && l.every(x => x > 0));
}
/** whoever is across holds the rope for the rest, and the wind counts for less */
export const ropes = (home: number[]) => 1 - (0.5 * home.filter(x => x > 0).length) / Math.max(1, home.length);

function elf(r: Elf, { s, ps, t }: Tick): boolean {
  const q = r.asks[r.i];
  if (r.stage === 'ask') {
    ps.forEach((p, i) => { if (p.bot && r.picks[i] < 0 && t > r.from + 4 + (i * 1.7) % 6) { r.picks[i] = Math.random() < skill(p, 0.4, 0.65, 0.9) ? q.ok : (q.ok + 1 + Math.floor(Math.random() * 3)) % 4; r.when[i] = t; s.v++; } });
    if (t < r.from + LONG.ask && !ps.every((p, i) => !here(p) || r.picks[i] >= 0)) return false;
    let ok = 0, n = 0; ps.forEach((p, i) => { if (r.picks[i] === q.ok) { ok++; r.right[i]++; r.quick[i] += clamp(1.2 - (r.when[i] - r.from) / LONG.ask); } if (here(p)) n++; }); const pass = ok > 0 && ok * 2 >= n; r.passed.push(pass); if (!pass) racket(s, 12); r.stage = 'show'; r.from = two(t); s.v++; return false;
  }
  if (t < r.from + LONG.show) return false; if (r.i + 1 >= r.asks.length) return true;
  r.i++; r.stage = 'ask'; r.from = two(t); r.picks = r.picks.map(() => -1); s.v++; return false;
}
function sort(r: Sort, { s, ps, t, lvl }: Tick): boolean {
  if (r.show) return t >= r.show + LONG.reveal;
  ps.forEach((p, i) => { if (!p.bot || r.sent[i] || t < 14 + (i * 5) % 16) return; const d = r.p.ans.slice(); if (Math.random() > skill(p, 0.45, 0.75, 0.95)) { const a = Math.floor(Math.random() * 4), b = (a + 1 + Math.floor(Math.random() * 3)) % 4; [d[a], d[b]] = [d[b], d[a]]; } r.draft[i] = d; r.sent[i] = true; r.at[i] = t; s.v++; });
  if (t < LONG.sort[lvl] && !ps.every((p, i) => !here(p) || r.sent[i])) return false;
  // the team's answer is what most people put in each place
  r.team = [0, 1, 2, 3].map(k => { const v = [0, 1, 2, 3].map(x => r.draft.filter(d => d && d[k] === x).length), top = Math.max(...v); return top ? (v[r.p.ans[k]] === top ? r.p.ans[k] : v.indexOf(top)) : -1; }); r.show = two(t); s.v++; return false;
}
function caught(s: State, r: Creep, i: number, till: number) { r.on[i] = false; r.x[i] = 0; r.caught[i]++; r.frozen[i] = two(till + 0.4); racket(s, 7); s.v++; }
/** the host waits this long past the limit before it catches anyone, in case word that they stopped in time is still on its way */
const LATE = 0.5;
/** how loud the room has to be to count: anything above a murmur while tiptoeing, but they have to talk to each other to settle the child */
export const LOUD = { creep: 0.2, shush: 0.5 };
function listen(r: Creep | Shush, ps: Player[], t: number) { const l = r.loud.filter((x, i) => x >= 0 && here(ps[i]) && t - r.heard[i] < 2.5); r.mics = l.length; r.room = two(t < r.deaf ? 0 : together(l)); }
/** setting off this close to the end of a stir is let go */
const EARLY = 0.4;
function creep(r: Creep, { s, ps, t, dt, lvl }: Tick): boolean {
  listen(r, ps, t); r.din = clamp(r.din + dt * (r.room > LOUD.creep ? 0.4 + r.room : -0.3));
  // they are told a moment before, so that word reaches every phone in time
  if (r.din >= 1 && t < CREEP - 3 && !naps(r.seed, lvl, r.extra).some(([a, b]) => t >= a - 0.4 && t < b)) { const from = two(t + 0.35); r.extra.push([from, two(from + 2)]); r.din = 0; r.deaf = from + 3.5; racket(s, 5); s.v++; }
  const l = naps(r.seed, lvl, r.extra), now = l.filter(([a, b]) => t >= a && t < b)[0], over = l.filter(([a, b]) => t >= a && t < b + LATE)[0], grace = GRACE[lvl];
  ps.forEach((p, i) => {
    if (p.bot) { if (now) { if (r.on[i] && !r.nerve[i]) r.nerve[i] = now[0] + grace * skill(p, 0.72, 0.6, 0.45) + Math.random() * grace * 0.45; if (r.nerve[i] && t >= r.nerve[i]) { r.on[i] = false; r.nerve[i] = 0; if (t > now[0] + grace) caught(s, r, i, now[1]); } } else if (!r.on[i] && t > r.frozen[i] && Math.random() < dt * skill(p, 1.5, 2.5, 4)) { r.on[i] = true; r.since[i] = t; r.nerve[i] = 0; } }
    else if (!here(p)) r.on[i] = false; else if (r.on[i] && over && t > over[0] + grace + LATE && r.since[i] < over[1]) { caught(s, r, i, over[1]); return; }
    if (!r.on[i] || t < r.frozen[i]) return; r.x[i] += dt / (4.4 + lvl * 0.2); if (r.x[i] >= 1) { r.x[i] = 0; r.placed[i]++; s.v++; }
  });
  return t >= CREEP;
}
function wish(s: State, r: Shush, t: number, lvl: number, ps: Player[]) {
  r.n++; r.from = two(t); r.hush = 0;
  if (r.n % 4 === 0) { r.wish = -2; r.who = -1; r.says = ''; r.shhs++; r.till = two(t + 9); return; }
  const l = ps.map((_, i) => i).filter(i => here(ps[i]) && r.items[i].length), least = Math.min(...l.map(i => r.asked[i])), who = shuffle(l.filter(i => r.asked[i] === least))[0]; if (who === undefined) { r.wish = -1; r.gap = t + 1; return; }
  const free = r.items[who].filter(x => !r.used.includes(x)), w = shuffle((free.length ? free : r.items[who]).slice())[0]; r.used.push(w); r.asked[who]++; r.wish = w; r.who = who; r.says = WISHES[w].says[Math.floor(Math.random() * WISHES[w].says.length)]; r.till = two(t + 9.4 - lvl * 0.8);
}
const say = (r: Shush, k: NonNullable<Shush['last']>['k'], who: number, item: number, t: number) => { r.last = { k, who, item, t: two(t) }; };
function shush(r: Shush, { s, ps, t, dt, lvl }: Tick): boolean {
  if (r.end) return t >= r.endAt + 4;
  listen(r, ps, t); if (r.wish === -2) { r.room = 0; r.deaf = t + 1.5; } // everybody is meant to be going shhh
  r.calm -= (1.4 + lvl * 0.35 + (r.room > LOUD.shush ? 3 + r.room * 5 : 0)) * dt;
  if (r.wish === -1) { if (t >= r.gap) { wish(s, r, t, lvl, ps); s.v++; } }
  else if (r.wish === -2) {
    ps.forEach((p, i) => { if (p.bot) r.holding[i] = t > r.from + skill(p, 2.2, 1.4, 0.9) + (i % 3) * 0.2; });
    r.hush = ps.every((p, i) => !here(p) || r.holding[i]) ? r.hush + dt : Math.max(0, r.hush - dt * 2);
    if (r.hush >= 1.5) { r.calm += 16; ps.forEach((p, i) => { if (here(p)) r.hushed[i]++; }); say(r, 'shh', -1, -1, t); r.wish = -1; r.gap = t + 1.2; r.holding = r.holding.map(() => false); s.v++; }
    else if (t > r.till) { r.calm -= 6; ps.forEach((p, i) => { if (r.holding[i]) r.hushed[i]++; }); say(r, 'late', -1, -1, t); r.wish = -1; r.gap = t + 1; r.holding = r.holding.map(() => false); s.v++; }
  } else {
    const p = ps[r.who]; if (p && p.bot && t > r.from + skill(p, 5, 3.4, 2.2)) soothe(s, r, r.who, r.wish, t);
    else if (t > r.till) { r.calm -= 9; say(r, 'late', r.who, r.wish, t); r.wish = -1; r.gap = t + 0.9; s.v++; }
  }
  r.calm = clamp(r.calm, 0, 100); const long = t >= LONG.shush; if (r.calm >= 100 || r.calm <= 0 || long) { r.end = r.calm >= 100 ? 'asleep' : r.calm <= 0 ? 'cried' : 'time'; r.endAt = two(t); r.wish = -1; s.v++; } return false;
}
function soothe(s: State, r: Shush, i: number, item: number, t: number) {
  if (r.wish < 0 || r.end) return; s.v++; if (item !== r.wish) { r.calm = Math.max(1, r.calm - 4); r.wrong[i]++; say(r, 'wrong', i, item, t); return; }
  r.calm += 12 + 5 * clamp((r.till - t) / (r.till - r.from)); r.did[i]++; r.quick[i] += clamp((r.till - t) / (r.till - r.from)); say(r, 'ok', i, item, t); r.wish = -1; r.gap = t + 1;
}
/** one press on a brick */
function pull(s: State, r: Climb, i: number, side: number, t: number, ps: Player[]) {
  if (r.up || t < r.slip[i]) return; const ok = side === brick(r.seed, i, r.i[i]); r.i[i]++;
  if (!ok) { r.h[i] = Math.max(0, r.h[i] - 1); r.slip[i] = two(t + 0.5); return; } r.good[i]++;
  // as far ahead as the rope goes, or at the top already: the pull lifts whoever is lowest
  const low = ps.map((_, k) => k).filter(k => here(ps[k])).sort((a, b) => r.h[a] - r.h[b])[0]; if (low !== undefined && low !== i && (r.h[i] >= TOP || r.h[i] >= r.h[low] + ROPE)) { r.h[low] = Math.min(TOP, r.h[low] + 0.5); r.hauls[i]++; } else r.h[i] = Math.min(TOP, r.h[i] + 1);
}
function climb(r: Climb, { s, ps, t }: Tick): boolean {
  if (r.up) return t >= r.up + 2.5;
  ps.forEach((p, i) => { if (p.bot && t > r.bot[i]) { r.bot[i] = Math.max(t, r.slip[i]) + skill(p, 0.62, 0.45, 0.33) * (0.8 + Math.random() * 0.4); const b = brick(r.seed, i, r.i[i]); pull(s, r, i, Math.random() < skill(p, 0.88, 0.94, 0.98) ? b : 1 - b, t, ps); } });
  if (ps.some(here) && ps.every((p, i) => !here(p) || r.h[i] >= TOP)) { r.up = two(t); s.v++; } return t >= CLIMB;
}

// ---------- what phones send ----------
function act(s: State, rid: string, a: any, now: number) {
  if (!own(s.players, rid)) return; const p = s.players[rid], ph = s.phase;
  if (ph.k === 'lobby') { if (a.k === 'icon') { p.icon = freeIcon(s, p.icon + 1, rid); s.v++; } return; }
  const i = s.order.indexOf(rid); if (i < 0) return;
  if (a.k === 'ready') { if ((ph.k === 'intro' || ph.k === 'card' || ph.k === 'done') && a.at === ph.at && !s.ready.includes(rid)) { s.ready.push(rid); s.v++; } return; }
  const r = s.r; if (ph.k !== 'play' || !r || a.at !== ph.at) return; const t = secs(s, now);
  /** when it happened, by the phone's own clock: never in the future, and not long ago */
  const when = () => { const x = num(a.t, t - 1.2, t); return x === null ? t : x; };
  if (a.k === 'hear') { if ((r.g === 'creep' || r.g === 'shush') && s.settings.mic !== 0) { const l = num(a.l, 0, 1); r.loud[i] = l === null ? -1 : l; r.heard[i] = t; } return; }
  switch (r.g) {
    case 'fly': { const y = num(a.y, 0, 1); if (a.k === 'steer' && y !== null) r.want[i] = y; return; }
    case 'roof': {
      if (a.k !== 'lean' || r.home[i]) return; const x = num(a.x, -1, 1), n = num(a.n, 0, STEPS), f = num(a.f, 0, 60); if (x === null || n === null || f === null) return;
      r.x[i] = two(x); r.n[i] = Math.min(Math.floor(n), Math.floor(t / 0.24)); const more = Math.min(3, Math.floor(f) - r.slips[i]); if (more > 0) { r.slips[i] += more; r.down[i] = two(t + 1.6); racket(s, 6 * more); } if (r.n[i] >= STEPS) { r.home[i] = two(t); s.v++; } return;
    }
    case 'elf': if (a.k === 'pick' && a.i === r.i && r.stage === 'ask' && [0, 1, 2, 3].includes(a.n)) { if (r.picks[i] !== a.n) r.when[i] = t; r.picks[i] = a.n; s.v++; } return;
    case 'sort': {
      if (a.k !== 'put' || r.show || r.sent[i] || !Array.isArray(a.d) || a.d.length !== 4 || !a.d.every((x: unknown) => x === -1 || x === 0 || x === 1 || x === 2 || x === 3)) return; const d: number[] = a.d.slice(), used = d.filter(x => x >= 0); if (new Set(used).size !== used.length) return;
      r.draft[i] = d; if (a.done === true && used.length === 4) { r.sent[i] = true; r.at[i] = t; } s.v++; return;
    }
    case 'creep': {
      if (a.k !== 'go' || typeof a.on !== 'boolean') return; const lvl = levelOf(s), x = when(), l = naps(r.seed, lvl, r.extra).filter(([p0, q0]) => x >= p0 && x < q0)[0]; if (a.on === r.on[i] || (a.on && x < r.frozen[i])) return;
      const early = !!l && a.on && x > l[1] - EARLY; // just as they nod off again
      if (l && !early && x > l[0] + (a.on ? 0.25 : GRACE[lvl])) { caught(s, r, i, l[1]); return; } r.on[i] = a.on; r.since[i] = early ? l![1] : x; s.v++; return;
    }
    case 'shush': if (a.k === 'give' && a.n === r.n && r.items[i].includes(a.i)) soothe(s, r, i, a.i, t); else if (a.k === 'shh' && typeof a.on === 'boolean' && r.wish === -2) { r.holding[i] = a.on; s.v++; } return;
    // presses come in order, each saying which brick it was for, so one that is lost or doubled does no harm
    case 'climb': if (a.k === 'grab' && (a.s === 0 || a.s === 1) && a.i === r.i[i] && r.i[i] <= t * 12 + 4) pull(s, r, i, a.s, t, team(s)); return;
  }
}

// ---------- the clock ----------
function deadline(s: State): number {
  const ph = s.phase; if (ph.k === 'lobby' || ph.k === 'over') return 0; const people = team(s).some(p => !p.bot);
  switch (ph.k) {
    case 'intro': return ph.at + T.intro; case 'card': return ph.at + (people ? T.card : T.auto); case 'done': return ph.at + T.done;
    default: { const r = s.r!, x = r.g === 'fly' ? FLY : r.g === 'roof' ? ROOF : r.g === 'creep' ? CREEP : r.g === 'climb' ? CLIMB : r.g === 'shush' ? LONG.shush : r.g === 'elf' ? r.from + (r.stage === 'ask' ? LONG.ask : LONG.show) : r.show ? r.show + LONG.reveal : LONG.sort[levelOf(s)]; return ph.at + x * T.sec; }
  }
}
function advance(s: State, now: number): boolean {
  const ph = s.phase, v = s.v; if (ph.k === 'lobby' || ph.k === 'over') return false;
  // somebody who takes over a computer's seat is graded on their own rounds only
  team(s).forEach(p => { if (p.was !== p.bot) { p.was = p.bot; p.marks = []; } });
  if (ph.k !== 'play') {
    const p = team(s).filter(q => !q.bot && q.online), all = p.length > 0 && p.every(q => s.ready.includes(q.rid)) && now > ph.at + T.sec; if (now < deadline(s) && !all) return false;
    if (ph.k === 'intro') { s.r = deal(s); to(s, 'card', now); } else if (ph.k === 'card') to(s, 'play', now); else next(s, now); return true;
  }
  const r = s.r!, from = secs(s, s.seen), t = secs(s, now), ps = team(s), lvl = levelOf(s); let end = false; s.seen = now;
  // in small steps, however long it has been
  const n = Math.max(1, Math.min(200, Math.ceil((t - from) / 0.06)));
  for (let k = 1; k <= n && !end; k++) { const c: Tick = { s, ps, t: from + ((t - from) * k) / n, dt: (t - from) / n, lvl }; switch (r.g) { case 'fly': end = fly(r, c); break; case 'roof': end = roof(r, c); break; case 'elf': end = elf(r, c); break; case 'sort': end = sort(r, c); break; case 'creep': end = creep(r, c); break; case 'shush': end = shush(r, c); break; case 'climb': end = climb(r, c); break; } }
  if (end) { finish(s, now); return true; }
  // the rounds that move are shown about ten times a second
  if (r.g !== 'elf' && r.g !== 'sort' && now - s.told >= 90) { s.told = now; s.v++; } return s.v !== v;
}

// ---------- what each screen may see ----------
function pub(s: State, r: Round): PubRound {
  const over = s.phase.k !== 'play';
  switch (r.g) {
    case 'fly': return { g: 'fly', seed: r.seed, h: r.h.map(two), y: two(r.y), caught: r.caught, hurt: r.hurt, hit: r.hit, block: r.block, gifts: r.gifts, gift: r.gift };
    case 'roof': return { g: 'roof', seed: r.seed, x: r.x.map(two), n: r.n, slips: r.slips, home: r.home, down: r.down };
    case 'elf': { const q = r.asks[r.i], show = r.stage === 'show'; return { g: 'elf', i: r.i, of: r.asks.length, stage: r.stage, q: s.phase.k === 'card' ? '' : q.q, a: s.phase.k === 'card' ? [] : q.a, ok: show ? q.ok : -1, why: show ? q.why : '', in: r.picks.map(x => x >= 0), picks: show ? r.picks : [], passed: r.passed, till: r.from + LONG.ask }; }
    case 'sort': return { g: 'sort', long: LONG.sort[levelOf(s)], fast: LONG.sort[levelOf(s)] * FAST, skin: r.p.skin, slots: r.p.slots, items: r.p.items, sent: r.sent, said: s.phase.k === 'card' ? [] : ([] as { who: number; text: string }[]).concat(...r.hold.map((l, i) => (s.players[s.order[i]].bot || !s.players[s.order[i]].online ? l.map(c => ({ who: i, text: r.p.clues[c] })) : []))), ans: r.show ? r.p.ans : [], team: r.team, right: r.show ? r.draft.map(d => (d ? d.filter((x, i) => x === r.p.ans[i]).length : 0)) : [] };
    case 'creep': return { g: 'creep', mics: r.mics, room: r.room, din: two(r.din), extra: r.extra, seed: r.seed, x: r.x.map(two), on: r.on, placed: r.placed, caught: r.caught, frozen: r.frozen, goal: r.goal };
    case 'shush': return { g: 'shush', mics: r.mics, room: r.room, calm: Math.round(r.calm), n: r.n, says: r.says, hint: r.wish >= 0 && s.seen - ('at' in s.phase ? s.phase.at : 0) > (r.from + (levelOf(s) ? 4 : 2)) * T.sec ? r.wish : -1, shh: r.wish === -2, from: r.from, till: r.wish === -1 ? 0 : r.till, hush: two(r.hush), holding: r.holding, last: r.last, end: r.end, endAt: r.endAt };
    case 'climb': return { g: 'climb', seed: r.seed, h: r.h, i: r.i, good: r.good, hauls: r.hauls, slip: r.slip, up: over && !r.up ? 0 : r.up };
  }
}
/** one each, spread about: whoever stands out most from the rest is seen to first */
export function awards(sums: Tally[]): number[] {
  const z = AWARDS.map(a => { const l = sums.map(a.score), top = Math.max(...l), avg = l.reduce((x, y) => x + y, 0) / l.length; return l.map(x => (top > avg ? (x - avg) / (top - avg) : 0) + (x === top ? 1 : 0)); }), out = sums.map(() => -1), left = AWARDS.map((_, i) => i);
  for (let n = 0; n < sums.length; n++) { let best = -9, who = 0, what = 0; sums.forEach((_, i) => { if (out[i] < 0) for (const a of left) if (z[a][i] > best) { best = z[a][i]; who = i; what = a; } }); out[who] = what; left.splice(left.indexOf(what), 1); } return out;
}
export function viewFor(s: State, rid: string | null): View {
  const ph = s.phase, lob = ph.k === 'lobby', ps = team(s), won = ph.k === 'over' ? awards(ps.map(p => p.sum)) : [], r = s.r;
  const out: View = {
    game: 'hush', v: s.v, settings: s.settings, phase: ph, until: deadline(s), sec: T.sec, lvl: lob ? 0 : levelOf(s), houses: s.houses, house: lob ? 0 : houseOf(s), n: s.n, total: total(s), now: r ? r.g : '', stars: s.stars, noise: s.noise, ready: s.order.map((k, i) => (s.ready.includes(k) ? i : -1)).filter(i => i >= 0), r: r && !lob ? pub(s, r) : null,
    players: ps.map((p, i) => ({ rid: p.rid, name: p.name, bot: p.bot, level: p.level, online: p.online, icon: p.icon, pts: p.pts, got: p.got, award: won.length ? won[i] : -1, grade: ph.k === 'done' ? grade(p.got) : '', overall: ph.k === 'over' && p.marks && p.marks.length ? grade(p.marks.reduce((a, x) => a + x, 0) / p.marks.length) : '' })),
  };
  const me = rid === null || lob ? -1 : s.order.indexOf(rid); if (me < 0) return out;
  const you: You = { rid: rid!, me }; if (r && ph.k !== 'card') { if (r.g === 'sort') { you.clues = r.hold[me].map(c => r.p.clues[c]); you.draft = r.draft[me]; } if (r.g === 'elf') you.pick = r.picks[me]; if (r.g === 'shush') you.items = r.items[me]; if (r.g === 'climb') you.brick = r.i[me]; } out.you = you; return out;
}

export const RULES: GameRules<State, View> = {
  id: 'hush', dir: 'hush/', title: 'Ho Ho Hush!', tagline: 'One team. One sleigh. Nobody must wake.', maxPlayers: 8, levels: LEVELS,
  botNames: ['Tiptoe Tinsel', 'Muffle Mittens', 'Sooty Sixpence', 'Hushabye Holly', 'Creaky Crumble', 'Whisper Winks', 'Jangle Jack', 'Pillow Pudding'],
  settings: [
    { key: 'houses', label: 'Houses', opts: [{ name: '1', small: 'About 7 minutes', v: 1 }, { name: '2', small: 'About 14 minutes', v: 2 }, { name: '3', small: 'About 20 minutes', v: 3 }] },
    { key: 'hard', label: 'Difficulty', opts: [{ name: 'Gentle', small: 'Little ones playing', v: 0 }, { name: 'Normal', v: 1 }, { name: 'Tricky', v: 2 }] },
    { key: 'mic', label: 'Quiet rounds', opts: [{ name: 'Listen', small: 'Phones hear noise', v: 1 }, { name: "Don't listen", v: 0 }] },
  ],
  newGame, seated, start, act, advance, viewFor, canStart: s => (everyone(s).length ? '' : 'Waiting for players'),
  // the round carries on from the moment it was left
  wake: (s, now) => {
    // a game left from before this version may have a round this one can't carry on with: deal it afresh
    const r = s.r as unknown as Record<string, unknown> | null; if (r && ((r.g === 'elf' && !r.when) || (r.g === 'sort' && !r.at) || ((r.g === 'creep' || r.g === 'shush') && !r.loud))) { s.r = deal(s); if (s.phase.k === 'play') to(s, 'card', now); }
    const ph = s.phase; if (!('at' in ph)) return; const gone = now - (ph.k === 'play' ? s.seen : ph.at); ph.at += gone; s.seen = now; s.told = 0; },
  speedUp: by => { (Object.keys(T) as (keyof typeof T)[]).forEach(k => { T[k] = Math.max(1, Math.round(T[k] / by)); }); },
};
