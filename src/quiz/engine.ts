// Quiz Race: the rules. No DOM here, so it runs on the TV and in Node tests alike.
// Everyone answers every round on their own phone at the same time. Points move your sleigh.
// Fair for ages 17 to 80: speed only scores if the host switches speed points on, each player picks their own answer time (pace),
// questions take turns between "then", "now" and timeless, and whoever is last gets a tailwind.

import { QUIZ, GUESS, ORDER, CROWD, RACERS, TF, EMOJI, ODD, QUIZ_HARD, GUESS_HARD, QUIZ_EXPERT, GUESS_EXPERT, Era, Quiz, Guess, Order, Crowd } from './content';
import './bank';
import { fits, isLocal, local, packOf, LOCAL_SHARE, DEFAULT_PACK, type Pack } from '../pack';
import { jokesFor } from './jokes';
/** a round's question: one of the four shapes, read according to the round's kind */
export type Item = Quiz & Guess & Order & Crowd;

// The family pack: in-joke questions, kept locked in the public repo and unlocked on the TV with a password.
// Once unlocked they join the pools, and the race leans towards them.
export interface FamilyPack { quiz: typeof QUIZ; guess: typeof GUESS; order: typeof ORDER; crowd: typeof CROWD }
let family: FamilyPack | null = null;
export function setFamilyPack(p: FamilyPack | null) { family = p; }
export const familyLoaded = () => !!family;

export type Kind = 'quiz' | 'guess' | 'order' | 'crowd' | 'lucky';
export const MAX_PLAYERS = 8;
export const PACES = [{ name: 'Quick', s: 5 }, { name: 'Standard', s: 10 }, { name: 'Leisurely', s: 20 }];
export const DEFAULT_PACE = 1;
export const KIND_TIME: Record<Kind, number> = { quiz: 1, guess: 1.5, order: 2, crowd: 1, lucky: 1 };
/** quiz-shaped rounds that look different: True or False, Emoji Puzzle, Odd One Out */
export type Style = 'tf' | 'emoji' | 'odd';
type Slot = Kind | Style;
export const STYLE_INFO: Record<Style, { title: string; how: string }> = {
  tf: { title: 'True or False', how: 'Is it true or false? Right = 3 steps.' },
  emoji: { title: 'Emoji Puzzle', how: 'Which film, song or show do the emoji spell out? Right = 3 steps.' },
  odd: { title: 'Odd One Out', how: 'Spot the one that doesn\'t belong. Right = 3 steps.' },
};
/** what a round is called and how it works, as the TV and phones show it */
export function roundInfo(r: { kind: Kind; style?: Style }) { return r.style ? STYLE_INFO[r.style] : KIND_INFO[r.kind]; }
export const SPEED_BONUS = [2, 1];
/** how good the computer players are: right-answer chance, how close their guesses are, how fast they answer */
export const BOT_SKILL = [
  { name: 'Easy', right: 0.6, hardRight: 0.45, spread: 0.3, swap: 0.5, speed: 1 },
  { name: 'Normal', right: 0.75, hardRight: 0.6, spread: 0.15, swap: 0.3, speed: 0.8 },
  { name: 'Hard', right: 0.88, hardRight: 0.78, spread: 0.07, swap: 0.15, speed: 0.6 },
  { name: 'Insane', right: 0.97, hardRight: 0.94, spread: 0.02, swap: 0.03, speed: 0.35 },
];
export const KIND_INFO: Record<Kind, { title: string; how: string }> = {
  quiz: { title: 'Quiz', how: 'Pick the right answer. Right = 3 steps.' },
  guess: { title: 'Closest Guess', how: 'Type a number. The closest guesses go furthest.' },
  order: { title: 'In Order', how: 'Tap the four in the right order. 1 step for each one in the right place.' },
  crowd: { title: 'Crowd Pleaser', how: 'No right answer! Pick what you think most people will pick.' },
  lucky: { title: 'Lucky Presents', how: 'Pick a present. Some hide more steps than others!' },
};
export const T = { intro: 5000, title: 4500, reveal: 8000, move: 3500, grace: 600, botMin: 2500, botMax: 9000 };
const SCHEDULE: Record<number, Slot[]> = {
  10: ['quiz', 'tf', 'guess', 'emoji', 'quiz', 'order', 'odd', 'lucky', 'quiz', 'guess'],
  15: ['quiz', 'tf', 'guess', 'emoji', 'quiz', 'order', 'odd', 'crowd', 'quiz', 'lucky', 'guess', 'tf', 'quiz', 'order', 'quiz'],
  20: ['quiz', 'tf', 'guess', 'emoji', 'quiz', 'order', 'odd', 'crowd', 'quiz', 'lucky', 'guess', 'tf', 'emoji', 'quiz', 'order', 'odd', 'crowd', 'quiz', 'guess', 'quiz'],
};
export const JOKE_CHANCE = 0.35;
export const LENGTHS = [{ n: 10, name: 'Short' }, { n: 15, name: 'Normal' }, { n: 20, name: 'Long' }];
const BOT_NAMES = ['Robo Rudolph', 'Tinsel-Tron', 'Sprocket Elf', 'Jingle Bot', 'Unit Noël', 'Holly-9', 'Gizmo Claus', 'Byte Frost'];

export interface Racer {
  rid: string; name: string; color: number; pace: number; online: boolean; bot: boolean;
  score: number; prev: number; right: number; joined: number;
  skill?: number;    // computer players only: index into BOT_SKILL
}
export interface Round {
  n: number; kind: Kind; idx: number; double: boolean;
  item: Item;        // the question itself, so phones never need the family pack
  opened: number; ends: Record<string, number>;
  answers: Record<string, any>;
  gains: Record<string, number>; tail: string[]; exact: string[];
  shown: number[];   // order round: items in the order the phones show them
  lucky: number[];   // lucky round: what is in each of the six presents
  counts: number[];  // crowd round: how many picked each answer
  joke?: number;     // quiz round: which answer is a joke (picking it scores nothing), if any
  style?: Style;     // quiz round shown as True or False, Emoji Puzzle or Odd One Out
  hard?: boolean;    // a Normal or Hard level question
  level?: number;    // 1 = Normal, 2 = Hard (missing = Easy)
  took?: Record<string, number>; // how long each answer took, in ms
  fast?: string[];   // speed bonus: fastest good answer first
}
export type Phase =
  | { k: 'lobby' }
  | { k: 'intro'; until: number }
  | { k: 'title'; until: number }
  | { k: 'ask'; until: number }
  | { k: 'reveal'; until: number }
  | { k: 'move'; until: number }
  | { k: 'over' };

export interface State {
  quiz: true; v: number; rnd: number;
  rounds: number; schedule: Slot[]; speed?: boolean; round: number; cur: Round | null;
  phase: Phase; players: Record<string, Racer>; joinCount: number;
  used: { quiz: number[]; guess: number[]; order: number[]; crowd: number[] };
  famUsed: { quiz: number[]; guess: number[]; order: number[]; crowd: number[] };
  family: boolean; famTurn: number;
  eraTurn: number;
  hardUsed?: { quiz: number[]; guess: number[]; tf: number[]; emoji: number[]; odd: number[]; qx?: number[]; gx?: number[] };
  level?: number;    // question level 0-2 (Easy, Normal, Hard)
  ramp?: boolean;    // harder as it goes (on unless switched off)
  dad?: boolean;     // Dad's floating head and voice lines on the phones (off unless the host switches it on)
  pack?: Pack;       // regional question pack (UK if missing)
}

export function newGame(seed = (Date.now() ^ (Math.random() * 1e9)) | 0): State {
  return { quiz: true, v: 1, rnd: (Math.abs(seed) % 2147483646) + 1, rounds: 15, schedule: [], round: 0, cur: null,
    phase: { k: 'lobby' }, players: {}, joinCount: 0, used: { quiz: [], guess: [], order: [], crowd: [] }, famUsed: { quiz: [], guess: [], order: [], crowd: [] }, family: false, famTurn: 0, eraTurn: 0, dad: false };
}
const bump = (s: State) => { s.v++; };
function rand(s: State) { s.rnd = (s.rnd * 16807) % 2147483647; return (s.rnd - 1) / 2147483646; }
const ri = (s: State, n: number) => Math.floor(rand(s) * n);
function shuffle<T>(s: State, a: T[]) { for (let i = a.length - 1; i > 0; i--) { const j = ri(s, i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/** the first person in (still connected) runs the setup from their phone when a TV is hosting */
export function captain(s: State) { return racers(s).find(p => !p.bot && p.online)?.rid || ''; }
export const racers = (s: State) => Object.values(s.players).sort((a, b) => a.joined - b.joined);
/** who is racing right now: online people and computer players */
export const active = (s: State) => racers(s).filter(p => p.online || p.bot);
export function standings(s: State) { return racers(s).slice().sort((a, b) => b.score - a.score || b.right - a.right || a.joined - b.joined); }
/** places with ties: equal score and equal right answers share a place */
export function places(s: State): Record<string, number> {
  const st = standings(s), out: Record<string, number> = {};
  st.forEach((p, i) => { const q = st[i - 1]; out[p.rid] = q && q.score === p.score && q.right === p.right ? out[q.rid] : i + 1; });
  return out;
}
/** how long the track is drawn. Scores vary a lot (speed points, double rounds), so the finish line moves with
 * the race: the leader is never further along than the race is, and the winner reaches the line at the very end. */
export function courseLength(s: State) {
  const top = Math.max(0, ...racers(s).map(p => p.score));
  if (s.phase.k === 'over') return Math.max(1, top);
  const done = s.phase.k === 'reveal' || s.phase.k === 'move' ? s.round + 1 : s.round;
  const base = Math.round(s.rounds * 3.2);
  return Math.max(base, top + 1, done > 0 ? Math.ceil(top * s.rounds / done) : 0);
}

// ---------- lobby ----------
/** returns false if the race is full */
export function addPlayer(s: State, rid: string, name: string, now = Date.now()): boolean {
  const p = s.players[rid];
  if (p) { p.name = name || p.name; p.online = true; bump(s); return true; }
  if (Object.keys(s.players).length >= MAX_PLAYERS) {
    // a computer player gives up its seat for a person
    const bot = racers(s).reverse().find(r => r.bot); if (!bot) return false;
    delete s.players[bot.rid];
  }
  const taken = new Set(Object.values(s.players).map(r => r.color));
  const color = RACERS.findIndex((_, i) => !taken.has(i));
  // someone joining a race already under way starts level with the last racer
  const others = active(s);
  const start = s.phase.k === 'lobby' || !others.length ? 0 : Math.min(...others.map(r => r.score));
  s.players[rid] = { rid, name: name || 'Player', color, pace: DEFAULT_PACE, online: true, bot: false, score: start, prev: start, right: 0, joined: ++s.joinCount };
  // let a latecomer answer the open question
  if (s.cur && s.phase.k === 'ask') s.cur.ends[rid] = now + deadline(s, s.players[rid], s.cur.kind);
  bump(s); return true;
}
export function setOnline(s: State, rid: string, online: boolean) { const p = s.players[rid]; if (p && p.online !== online) { p.online = online; bump(s); } }
export function setPace(s: State, rid: string, pace: number) { const p = s.players[rid]; if (p && pace >= 0 && pace < PACES.length && p.pace !== pace) { p.pace = pace | 0; bump(s); } }
export function nextColor(s: State, rid: string) {
  const p = s.players[rid]; if (!p) return;
  const taken = new Set(Object.values(s.players).filter(r => r !== p).map(r => r.color));
  for (let k = 1; k <= RACERS.length; k++) { const c = (p.color + k) % RACERS.length; if (!taken.has(c)) { p.color = c; bump(s); return; } }
}
/** add a computer player; skill 0-3 = Easy, Normal, Hard, Insane (left out: each new one a step tougher) */
export function addBot(s: State, skill?: number) {
  if (s.phase.k !== 'lobby' || Object.keys(s.players).length >= MAX_PLAYERS) return;
  const n = racers(s).filter(r => r.bot).length;
  const rid = 'bot' + (s.joinCount + 1);
  addPlayer(s, rid, BOT_NAMES[n % BOT_NAMES.length]);
  const p = s.players[rid]; p.bot = true; p.online = false;
  p.skill = skill !== undefined && skill >= 0 && skill < BOT_SKILL.length ? skill | 0 : n % BOT_SKILL.length;
}
export function removeBot(s: State) {
  if (s.phase.k !== 'lobby') return;
  const b = racers(s).reverse().find(r => r.bot); if (b) { delete s.players[b.rid]; bump(s); }
}
/** a computer player's skill: Easy, Normal, Hard or Insane */
export function setBotSkill(s: State, rid: string, n: number) { const p = s.players[rid]; if (p && p.bot && s.phase.k === 'lobby' && n >= 0 && n < BOT_SKILL.length && (p.skill || 0) !== n) { p.skill = n | 0; bump(s); } }
export function setLevel(s: State, n: number) { if (s.phase.k === 'lobby' && n >= 0 && n < LEVELS.length && (s.level || 0) !== n) { s.level = n | 0; bump(s); } }
export function setRamp(s: State, on: boolean) { if (s.phase.k === 'lobby' && (s.ramp !== false) !== on) { s.ramp = on; bump(s); } }
/** Dad's head and commentary on the phones; on by default */
export function setDad(s: State, on: boolean) { if (s.phase.k === 'lobby' && (s.dad !== false) !== on) { s.dad = on; bump(s); } }
/** the regional question pack: UK, US or Global */
export function setPack(s: State, p: Pack) { if (s.phase.k === 'lobby' && (s.pack || DEFAULT_PACK) !== packOf(p)) { s.pack = packOf(p); bump(s); } }
export function setSpeed(s: State, on: boolean) { if (s.phase.k === 'lobby' && !!s.speed !== on) { s.speed = on; bump(s); } }
export function setRounds(s: State, n: number) { if (s.phase.k === 'lobby' && SCHEDULE[n]) { s.rounds = n; bump(s); } }
export function canStart(s: State) {
  const a = active(s);
  if (!a.length) return 'Join on a phone first';
  if (!a.some(p => !p.bot) && a.length < 2) return 'Add another player';
  return '';
}
/** back to the lobby with the same people, scores cleared */
export function rematch(s: State): State {
  const n = newGame(); n.rounds = SCHEDULE[s.rounds] ? s.rounds : 15; n.speed = s.speed; n.level = s.level; n.ramp = s.ramp; n.dad = s.dad; n.pack = s.pack; n.joinCount = s.joinCount; n.family = s.family;
  for (const p of racers(s)) if (p.online || p.bot) n.players[p.rid] = { ...p, score: 0, prev: 0, right: 0 };
  carrySeen(s, n);
  n.v = s.v + 1; return n;
}

/** questions already asked carry on into the next race, so the same ones don't come round again */
export type Seen = Pick<State, 'used' | 'famUsed' | 'hardUsed'>;
export function carrySeen(from: Partial<Seen> | null | undefined, to: State) {
  if (!from) return;
  const ok = (a: any) => Array.isArray(a) && a.every((x: any) => Number.isInteger(x));
  for (const k of ['quiz', 'guess', 'order', 'crowd'] as const) {
    if (ok(from.used?.[k])) to.used[k] = from.used![k].slice();
    if (ok(from.famUsed?.[k])) to.famUsed[k] = from.famUsed![k].slice();
  }
  if (from.hardUsed) { to.hardUsed = { quiz: [], guess: [], tf: [], emoji: [], odd: [], qx: [], gx: [] }; for (const k of Object.keys(to.hardUsed) as (keyof NonNullable<State['hardUsed']>)[]) if (ok(from.hardUsed[k])) to.hardUsed[k] = from.hardUsed[k]!.slice(); }
}

// ---------- the race ----------
export function start(s: State, now: number) {
  if (canStart(s)) return;
  if (!SCHEDULE[s.rounds]) s.rounds = 15;
  s.schedule = SCHEDULE[s.rounds];
  s.round = 0; s.cur = null;
  for (const p of racers(s)) { if (!p.online && !p.bot) delete s.players[p.rid]; else { p.score = 0; p.prev = 0; p.right = 0; } }
  s.phase = { k: 'intro', until: now + T.intro }; bump(s);
}

/** question levels: Easy, Normal, Hard. With "harder as it goes" on, the race starts at the chosen level and climbs. */
export const LEVELS = ['Easy', 'Normal', 'Hard'];
export function levelFor(s: State): number {
  const base = Math.max(0, Math.min(2, s.level || 0));
  if (s.ramp === false) return base;
  const f = s.round / Math.max(1, (s.schedule.length || s.rounds) - 1);
  return Math.min(2, base + (f < 0.3 ? 0 : f < 0.65 ? 1 : 2));
}
/** Anti-repeat: take a question this screen hasn't asked yet (the history is kept across races). Only when a pool
 * runs dry do the oldest-asked half come back, so recent questions stay away for as long as possible. */
const FEAST = /^(Christmas|Festivals|Holidays|Faiths)$/;
function fromPool(s: State, used: number[], pool: { era?: Era }[], useEra: boolean): number | null {
  const pack = packOf(s.pack), all = pool.map((_, i) => i).filter(i => fits(pool[i], pack));
  if (!all.length) return null;
  let free = all.filter(i => !used.includes(i));
  if (!free.length) {
    // forget the oldest half of this pack's questions; other packs' history stays
    const mine = used.filter(i => all.includes(i)), old = new Set(mine.slice(0, Math.ceil(mine.length / 2)));
    used.splice(0, used.length, ...used.filter(i => !old.has(i)));
    free = all.filter(i => !used.includes(i));
  }
  // about half from the pack's own questions, half from the ones that work anywhere
  const own = rand(s) < LOCAL_SHARE, half = free.filter(i => isLocal(pool[i], pack) === own); if (half.length) free = half;
  // Xmas Quiz on Global: half the multiple-choice questions are about Christmas, other festivals and faiths, while fresh ones last
  if (pack === 'gl' && useEra && rand(s) < 0.5) { const feast = free.filter(i => FEAST.test((pool[i] as { cat?: string }).cat || '')); if (feast.length) free = feast; }
  if (useEra) { const era = (['then', 'now', 'any'] as Era[])[s.eraTurn++ % 3], fit = free.filter(i => pool[i].era === era); if (fit.length) free = fit; }
  const i = free[ri(s, free.length)]; used.push(i); return i;
}
const extraUsed = (s: State) => (s.hardUsed ||= { quiz: [], guess: [], tf: [], emoji: [], odd: [], qx: [], gx: [] });

function pick(s: State, kind: 'quiz' | 'guess' | 'order' | 'crowd'): { idx: number; item: Item; level?: number } {
  // family questions: every other quiz, most crowd polls, and now and then a guess or an order
  if (s.family && family) {
    const fp = family[kind] as any[];
    const want = kind === 'quiz' ? s.famTurn++ % 2 === 0 : kind === 'crowd' ? true : rand(s) < 0.5;
    const free = fp.map((_, i) => i).filter(i => !s.famUsed[kind].includes(i));
    if (want && free.length) { const i = free[ri(s, free.length)]; s.famUsed[kind].push(i); return { idx: -1 - i, item: fp[i] as Item }; }
  }
  // the question level for this point in the race
  if (kind === 'quiz' || kind === 'guess') {
    const lv = levelFor(s), u = extraUsed(s);
    if (lv === 2) { const pool = kind === 'quiz' ? QUIZ_EXPERT : GUESS_EXPERT, i = fromPool(s, u[kind === 'quiz' ? 'qx' : 'gx'] ||= [], pool, true); if (i !== null) return { idx: i, item: local(pool[i], s.pack) as Item, level: 2 }; }
    if (lv >= 1) { const pool = kind === 'quiz' ? QUIZ_HARD : GUESS_HARD, i = fromPool(s, u[kind], pool, true); if (i !== null) return { idx: i, item: local(pool[i], s.pack) as Item, level: 1 }; }
  }
  const pool: { era?: Era; q: string }[] = kind === 'quiz' ? QUIZ : kind === 'guess' ? GUESS : kind === 'order' ? ORDER : CROWD;
  const i = fromPool(s, s.used[kind], pool, kind === 'quiz' || kind === 'guess')!;
  return { idx: i, item: local(pool[i], s.pack) as Item, level: 0 };
}

/** a question from one of the extra round pools (True or False, Emoji, Odd One Out) */
function pickFrom(s: State, key: 'tf' | 'emoji' | 'odd', pool: { era?: Era }[]): { idx: number; item: Item } | null {
  const i = fromPool(s, extraUsed(s)[key], pool, true);
  return i === null ? null : { idx: i, item: local(pool[i], s.pack) as Item };
}

export function deadline(s: State, p: Racer, kind: Kind) { return Math.round(PACES[p.pace].s * KIND_TIME[kind] * 1000); }

function openRound(s: State, now: number) {
  const slot = s.schedule[s.round];
  const style: Style | undefined = slot === 'tf' || slot === 'emoji' || slot === 'odd' ? slot : undefined;
  const kind: Kind = style ? 'quiz' : slot as Kind;
  const got: { idx: number; item: Item; level?: number } = kind === 'lucky' ? { idx: 0, item: null as unknown as Item }
    : (style && pickFrom(s, style, style === 'tf' ? TF : style === 'emoji' ? EMOJI : ODD)) || pick(s, kind as 'quiz');
  const a = active(s), low = Math.min(...a.map(p => p.score));
  const tail = a.every(p => p.score === low) ? [] : a.filter(p => p.score === low).map(p => p.rid);
  const r: Round = { n: s.round, kind, idx: got.idx, item: got.item, double: s.round === s.schedule.length - 1, opened: now, ends: {}, answers: {}, gains: {}, tail, exact: [],
    took: {}, ...(style ? { style } : {}), ...(got.level ? { hard: true, level: got.level } : {}),
    shown: kind === 'order' ? shuffle(s, [0, 1, 2, 3]) : [], lucky: kind === 'lucky' ? shuffle(s, [0, 1, 2, 2, 3, 4]) : [], counts: [] };
  // never show an order round already in the right order
  if (kind === 'order' && r.shown.every((v, i) => v === i)) r.shown.reverse();
  // now and then a wrong answer becomes a joke answer
  if (kind === 'quiz' && !style && got.idx >= 0 && rand(s) < JOKE_CHANCE) {
    const q = r.item, wrong = [0, 1, 2, 3].filter(i => i !== q.ok), w = wrong[ri(s, wrong.length)];
    const a = q.a.slice(), jokes = jokesFor(s.pack); a[w] = jokes[ri(s, jokes.length)];
    r.item = { ...q, a }; r.joke = w;
  }
  for (const p of a) r.ends[p.rid] = now + T.title + deadline(s, p, kind);
  s.cur = r;
}

function botAnswer(s: State, r: Round, p: Racer): any {
  const k = BOT_SKILL[p.skill || 0];
  switch (r.kind) {
    case 'quiz': { const q = r.item; return rand(s) < (r.hard ? k.hardRight * (r.level === 2 ? 0.85 : 1) : k.right) ? q.ok : ri(s, q.a.length); }
    case 'crowd': return ri(s, 4);
    case 'lucky': return ri(s, 6);
    case 'guess': { const g = r.item; return Math.max(0, Math.round(g.ans * (1 - k.spread + rand(s) * 2 * k.spread))); }
    case 'order': { const o = [0, 1, 2, 3]; if (rand(s) < k.swap) { const i = ri(s, 3); [o[i], o[i + 1]] = [o[i + 1], o[i]]; } return o; }
  }
}

/** the clock: move the game on. Returns true if anything changed. */
export function advance(s: State, now: number): boolean {
  const ph = s.phase;
  switch (ph.k) {
    case 'lobby': case 'over': return false;
    case 'intro':
      if (now < ph.until) return false;
      openRound(s, now); s.phase = { k: 'title', until: now + T.title }; bump(s); return true;
    case 'title': {
      if (now < ph.until) return false;
      const r = s.cur!;
      // answer windows count from when the question opens on the phones
      for (const rid in r.ends) r.ends[rid] = now + deadline(s, s.players[rid], r.kind);
      s.phase = { k: 'ask', until: Math.max(now, ...Object.values(r.ends)) }; bump(s); return true;
    }
    case 'ask': {
      const r = s.cur!;
      let changed = false;
      // computer players answer at a relaxed pace
      for (const p of active(s)) if (p.bot && !(p.rid in r.answers)) {
        const win = deadline(s, p, r.kind), sp = BOT_SKILL[p.skill || 0].speed, lo = Math.min(T.botMin, win * 0.3) * sp, hi = Math.min(T.botMax, win * 0.9) * sp;
        const at = (r.ends[p.rid] || now) - win + lo + ((p.joined * 7919 + r.n * 104729) % Math.max(1, Math.round(hi - lo)));
        if (now >= at) { r.answers[p.rid] = botAnswer(s, r, p); (r.took ||= {})[p.rid] = Math.max(0, at - ((r.ends[p.rid] || now) - win)); changed = true; }
      }
      const waiting = active(s).filter(p => !(p.rid in r.answers) && now < (r.ends[p.rid] || 0) + T.grace);
      const until = Math.max(now, ...waiting.map(p => r.ends[p.rid] || 0));
      if (until !== ph.until) { ph.until = until; changed = true; }
      if (!waiting.length) { score(s, r); s.phase = { k: 'reveal', until: now + T.reveal + (r.kind === 'order' || r.kind === 'guess' ? 1500 : 0) }; changed = true; }
      if (changed) bump(s);
      return changed;
    }
    case 'reveal':
      if (now < ph.until) return false;
      s.phase = { k: 'move', until: now + T.move }; bump(s); return true;
    case 'move':
      if (now < ph.until) return false;
      for (const p of racers(s)) p.prev = p.score;
      s.round++;
      if (s.round >= s.schedule.length) { s.phase = { k: 'over' }; s.cur = null; }
      else { openRound(s, now); s.phase = { k: 'title', until: now + T.title }; }
      bump(s); return true;
  }
}

export function validAnswer(r: Round, v: any): boolean {
  switch (r.kind) {
    case 'quiz': return Number.isInteger(v) && v >= 0 && v < (r.item ? r.item.a.length : 4);
    case 'crowd': return Number.isInteger(v) && v >= 0 && v < 4;
    case 'lucky': return Number.isInteger(v) && v >= 0 && v < 6;
    case 'guess': return Number.isInteger(v) && v >= 0 && v <= 99999999;
    case 'order': return Array.isArray(v) && v.length === 4 && [0, 1, 2, 3].every(i => v.includes(i));
  }
}

/** a phone's answer. One answer each, locked in. */
export function answer(s: State, rid: string, round: number, v: any, now: number): boolean {
  const r = s.cur, p = s.players[rid];
  if (!r || !p || s.phase.k !== 'ask' || r.n !== round || rid in r.answers) return false;
  if (!(rid in r.ends) || now > r.ends[rid] + T.grace) return false;
  if (!validAnswer(r, v)) return false;
  r.answers[rid] = v; (r.took ||= {})[rid] = Math.max(0, now - (r.ends[rid] - deadline(s, p, r.kind))); bump(s); return true;
}

export function correctAnswerText(r: Round): string {
  switch (r.kind) {
    case 'quiz': { const q = r.item; return q.a[q.ok]; }
    case 'guess': { const g = r.item; return g.ans + (g.unit ? ' ' + g.unit : ''); }
    case 'order': return r.item.items.join(', ');
    default: return '';
  }
}

function score(s: State, r: Round) {
  const a = active(s);
  const base: Record<string, number> = {};
  switch (r.kind) {
    case 'quiz': { const ok = r.item.ok; for (const p of a) { const right = r.answers[p.rid] === ok; base[p.rid] = right ? 3 : 0; if (right) p.right++; } break; }
    case 'crowd': {
      const counts = [0, 0, 0, 0]; for (const p of a) if (p.rid in r.answers) counts[r.answers[p.rid]]++;
      const top = Math.max(...counts); r.counts = counts;
      for (const p of a) base[p.rid] = !(p.rid in r.answers) ? 0 : counts[r.answers[p.rid]] === top ? 3 : 1;
      break;
    }
    case 'lucky': for (const p of a) base[p.rid] = p.rid in r.answers ? r.lucky[r.answers[p.rid]] : 0; break;
    case 'guess': {
      const ans = r.item.ans;
      const ds = [...new Set(a.filter(p => p.rid in r.answers).map(p => Math.abs(r.answers[p.rid] - ans)))].sort((x, y) => x - y);
      for (const p of a) {
        if (!(p.rid in r.answers)) { base[p.rid] = 0; continue; }
        const d = Math.abs(r.answers[p.rid] - ans), rank = ds.indexOf(d);
        base[p.rid] = [4, 3, 2][rank] ?? 1;
        if (d === 0) { base[p.rid]++; r.exact.push(p.rid); }
        if (rank === 0) p.right++;
      }
      break;
    }
    case 'order': for (const p of a) {
      const v: number[] | undefined = r.answers[p.rid];
      const c = v ? v.filter((x, i) => x === i).length : 0;
      base[p.rid] = c; if (c === 4) p.right++;
    } break;
  }
  // speed points (if switched on): the fastest good answers get a little extra. Luck rounds don't count.
  const bonus: Record<string, number> = {};
  if (s.speed && r.kind !== 'lucky') {
    const good = (p: Racer) => p.rid in r.answers && (r.kind === 'quiz' ? r.answers[p.rid] === r.item.ok
      : r.kind === 'order' ? base[p.rid] === 4 : r.kind === 'crowd' ? base[p.rid] >= 3 : base[p.rid] >= 4);
    r.fast = a.filter(good).sort((x, y) => (r.took?.[x.rid] ?? 1e9) - (r.took?.[y.rid] ?? 1e9) || x.joined - y.joined).slice(0, SPEED_BONUS.length).map(p => p.rid);
    r.fast.forEach((rid, i) => { bonus[rid] = SPEED_BONUS[i]; });
  }
  for (const p of a) {
    let g = base[p.rid] || 0;
    if (g > 0 && r.tail.includes(p.rid)) g += 1;
    if (r.double) g *= 2;
    g += bonus[p.rid] || 0;
    r.gains[p.rid] = g; p.prev = p.score; p.score += g;
  }
}
