// The turn engine: the whole game as plain data plus functions that change it.
// The TV (host) owns the one true copy. Phones send actions; the host applies them here and sends the
// new state back out. No DOM and no timers in here, so Node tests drive it directly with a fake clock.
//
// Time: every waiting phase has an `until`. The host calls advance(s, now) often; when a phase's time
// is up it moves on by itself (dice stop spinning, a slow team gets the advised move, a card closes).

import { Board, buildBoard, distancesFrom, CITY_INFO } from './board';
import { TEAMS, EVENTS, GIFTS, QUESTIONS, LINES, MERIDIAN, Moment, EventCard } from './content';

export const T = {
  roll: 45000,       // a team that does not roll in time rolls automatically
  spin: 1200,        // dice spin
  decide: 4500,      // window to use an AI power after seeing the dice
  decideNoPower: 900,
  choose: 30000,     // pick a route; then the AI's advice is taken
  hop: 300,          // per space when moving
  card: 4200,
  banner: 2600,
  storm: 25000,
  stormRoll: 1300,
  question: 15000,
  answer: 2600,
  miniIntro: 3500,
  tap: 8000,
  quizQ: 12000,
  quizReveal: 2500,
  miniResult: 5000,
};

export interface Team {
  id: number; name: string; color: string; companion: string;
  pos: number; prev: number;
  dests: string[]; delivered: string[];
  gifts: string[];
  charges: number; reliance: number;
  skip: number; cap: number; fog: boolean; frozen: boolean; offline: number;
  bonusNext: number; doubleNext: boolean; shield: boolean;
  rogue: boolean; bot: boolean;
  wins: number; // mini-games won
}
export interface Player { rid: string; name: string; team: number; online: boolean }
export interface Option { to: number; label: string; advised: boolean }
export interface Say { who: string; team: number; text: string; at: number; moment?: string }

export type Phase =
  | { k: 'lobby' }
  | { k: 'intro'; until: number }
  | { k: 'banner'; text: string; until: number; then: 'turn' | 'endturn' | 'mini' }
  | { k: 'roll'; team: number; until: number }
  | { k: 'dice'; team: number; dice: number[]; total: number; until: number; decideUntil: number; canPower: boolean; note?: string }
  | { k: 'choose'; team: number; steps: number; bonus: boolean; options: Option[]; until: number }
  | { k: 'moving'; team: number; path: number[]; start: number; until: number; steps: number; bonus: boolean }
  | { k: 'card'; team: number; card: string; until: number; blocked: boolean }
  | { k: 'storm'; team: number; banked: number; pushes: number; die: number; crashed: boolean; rolling: boolean; until: number }
  | { k: 'question'; team: number; q: number; until: number; answer: number }
  | { k: 'mini'; game: 'tap' | 'quiz'; step: 'intro' | 'play' | 'reveal'; until: number; q: number[]; qi: number; taps: Record<string, number>; answers: Record<string, number>; points: Record<string, number>; start: number }
  | { k: 'miniResult'; game: 'tap' | 'quiz'; scores: number[]; winner: number; until: number }
  | { k: 'over'; winner: number };

export interface State {
  v: number;            // bumps on every change, so phones can ignore stale copies
  phase: Phase;
  round: number;
  turn: number;         // index into order
  order: number[];      // team ids in play, in turn order
  teams: Team[];
  players: Record<string, Player>;
  rng: number;
  qbag: number[];       // questions not yet asked this game
  say: Say | null;
  log: string[];
  lastMini: 'tap' | 'quiz';
  minigames: boolean;
  presents: number;     // destinations per team: 2 short, 3 normal, 4 long
  moved: { team: number; path: number[]; start: number; until: number } | null;
}

export const board: Board = buildBoard();
const DIST: number[][] = board.spaces.map(s => distancesFrom(board, s.id));
export const dist = (a: number, b: number) => DIST[a][b];

// ---------- randomness (seeded, kept in the state so a saved game resumes identically) ----------
function rand(s: State) {
  let t = (s.rng = (s.rng + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const die = (s: State) => 1 + Math.floor(rand(s) * 6);
function pick<X>(s: State, a: X[]): X { return a[Math.floor(rand(s) * a.length)]; }
function shuffle<X>(s: State, a: X[]): X[] { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rand(s) * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }

// ---------- setup ----------
export function newGame(seed = (Date.now() ^ (Math.random() * 1e9)) | 0): State {
  return {
    v: 1, phase: { k: 'lobby' }, round: 0, turn: 0, order: [],
    teams: TEAMS.map((d, id) => ({
      id, name: d.name, color: d.color, companion: d.companion, pos: board.pole, prev: -1, dests: [], delivered: [], gifts: [],
      charges: 2, reliance: 0, skip: 0, cap: 0, fog: false, frozen: false, offline: 0, bonusNext: 0, doubleNext: false, shield: false, rogue: false, bot: false, wins: 0,
    })),
    players: {}, rng: seed, qbag: [], say: null, log: [], lastMini: 'quiz', minigames: true, presents: 3, moved: null,
  };
}

export function teamPlayers(s: State, team: number) { return Object.values(s.players).filter(p => p.team === team); }
export function activeTeams(s: State) { return s.teams.filter(t => t.bot || teamPlayers(s, t.id).length > 0).map(t => t.id); }

export function addPlayer(s: State, rid: string, name: string) {
  const p = s.players[rid];
  if (p) { p.name = name || p.name; p.online = true; }
  else s.players[rid] = { rid, name: name || 'Player', team: -1, online: true };
  bump(s);
}
export function setOnline(s: State, rid: string, online: boolean) { const p = s.players[rid]; if (p && p.online !== online) { p.online = online; bump(s); } }
export function pickTeam(s: State, rid: string, team: number) {
  const p = s.players[rid]; if (!p || team < 0 || team >= s.teams.length) return;
  // once the race is on, players can only join teams that are racing
  if (s.phase.k !== 'lobby' && !s.order.includes(team)) return;
  p.team = team; bump(s);
}
export function setBot(s: State, team: number, on: boolean) { if (s.phase.k === 'lobby') { s.teams[team].bot = on; bump(s); } }

export function canStart(s: State) {
  const n = activeTeams(s).length;
  if (n < 1) return 'Pick a team on your phone first';
  if (Object.values(s.players).some(p => p.team < 0 && p.online)) return 'Someone has not picked a team yet';
  return '';
}

// Deal 3 destination cities to each team: different regions each, no city shared, and tours of
// similar length so nobody gets an easy hand.
function deal(s: State, ids: number[]) {
  const keys = Object.keys(CITY_INFO);
  let best: string[][] | null = null, bestSpread = Infinity;
  for (let tries = 0; tries < 300; tries++) {
    const deck = shuffle(s, keys); const hands: string[][] = [];
    const n = s.presents, share = ids.length * n > keys.length; // long games with 4 teams share some cities
    let ok = true;
    for (let i = 0; i < ids.length; i++) {
      const h: string[] = [];
      for (const c of shuffle(s, deck)) {
        if (h.length === n) break;
        if ((!share && hands.some(x => x.includes(c))) || h.some(x => CITY_INFO[x].region === CITY_INFO[c].region)) continue;
        h.push(c);
      }
      if (h.length < n) { ok = false; break; }
      hands.push(h);
    }
    if (!ok) continue;
    const lens = hands.map(h => tourLength(board.pole, h));
    const spread = Math.max(...lens) - Math.min(...lens);
    if (spread < bestSpread) { bestSpread = spread; best = hands; }
    if (spread <= 2) break;
  }
  ids.forEach((id, i) => { s.teams[id].dests = best![i]; });
}

// shortest way from a space through all the given cities (any order) and home to the Pole
export function tourLength(from: number, cities: string[]): number {
  const nodes = cities.map(c => board.cities[c]);
  let best = Infinity;
  const perm = (cur: number, left: number[], acc: number) => {
    if (acc >= best) return;
    if (!left.length) { best = Math.min(best, acc + dist(cur, board.pole)); return; }
    for (let i = 0; i < left.length; i++) perm(left[i], left.filter((_, j) => j !== i), acc + dist(cur, left[i]));
  };
  perm(from, nodes, 0);
  return best;
}
export function remaining(t: Team) { return tourLength(t.pos, t.dests.filter(d => !t.delivered.includes(d))); }

// where the team should head next: the first city on its best tour, or the Pole when all are done
export function target(t: Team): number {
  const left = t.dests.filter(d => !t.delivered.includes(d)).map(c => board.cities[c]);
  if (!left.length) return board.pole;
  let bestFirst = left[0], best = Infinity;
  for (const first of left) {
    const rest = left.filter(x => x !== first).map(n => board.spaces[n].city!);
    const len = dist(t.pos, first) + tourLength(first, rest);
    if (len < best) { best = len; bestFirst = first; }
  }
  return bestFirst;
}

// ranking: fewest spaces still to fly is ahead
export function standings(s: State) { return s.order.slice().sort((a, b) => remaining(s.teams[a]) - remaining(s.teams[b])); }
function isLast(s: State, team: number) { const st = standings(s); return st.length > 1 && st[st.length - 1] === team && remaining(s.teams[team]) - remaining(s.teams[st[0]]) >= 4; }

export function start(s: State, now: number) {
  if (s.phase.k !== 'lobby' || canStart(s)) return;
  s.order = shuffle(s, activeTeams(s));
  deal(s, s.order);
  s.qbag = shuffle(s, QUESTIONS.map((_, i) => i));
  s.round = 1; s.turn = 0;
  for (const id of s.order) { const t = s.teams[id]; t.pos = board.pole; t.prev = -1; }
  meridian(s, 'welcome', now);
  s.phase = { k: 'intro', until: now + 7000 };
  bump(s);
}

// ---------- speech ----------
function meridian(s: State, m: keyof typeof MERIDIAN, now: number, vars: Record<string, string | number> = {}) {
  let text = pick(s, MERIDIAN[m]);
  for (const [k, v] of Object.entries(vars)) text = text.replace('{' + k + '}', String(v));
  s.say = { who: 'MERIDIAN', team: -1, text, at: now, moment: m };
}
function companion(s: State, team: number, m: Moment, now: number) {
  const t = s.teams[team];
  s.say = { who: t.companion, team, text: LINES[t.companion][m], at: now, moment: m };
}
function log(s: State, line: string) { s.log.push(line); if (s.log.length > 6) s.log.shift(); }
function bump(s: State) { s.v++; }

// ---------- turns ----------
const cur = (s: State) => s.teams[s.order[s.turn]];

function startTurn(s: State, now: number) {
  const t = cur(s);
  if (t.skip > 0) {
    t.skip--;
    s.phase = { k: 'banner', text: `${t.name} are snowed in and miss this turn`, until: now + T.banner, then: 'endturn' };
    return;
  }
  // the companion may go its own way this turn: the more the team leans on it, the likelier
  t.rogue = false;
  if (!t.offline && t.reliance > 40 && rand(s) < (t.reliance - 40) / 120) t.rogue = true;
  if (t.reliance >= 70 && !t.rogue && rand(s) < 0.4) companion(s, t.id, 'relianceHigh', now);
  if (isLast(s, t.id) && rand(s) < 0.5) companion(s, t.id, 'fallingBehind', now);
  s.phase = { k: 'roll', team: t.id, until: now + T.roll };
}

function endTurn(s: State, now: number) {
  const t = cur(s);
  if (t.offline > 0) t.offline--; t.rogue = false;
  s.turn++;
  if (s.turn >= s.order.length) {
    s.turn = 0; s.round++;
    if (s.minigames) { startMini(s, now); return; }
    meridian(s, 'round', now, { n: s.round });
  }
  startTurn(s, now);
}

function rollFor(s: State, t: Team) {
  const dice = t.doubleNext ? [die(s), die(s)] : [die(s)];
  t.doubleNext = false;
  let total = dice.reduce((a, b) => a + b, 0);
  const notes: string[] = [];
  if (t.fog) { total = Math.ceil(total / 2); t.fog = false; notes.push('fog: halved'); }
  if (t.cap) { total = Math.min(total, t.cap); t.cap = 0; notes.push('reindeer strike: at most 3'); }
  if (t.bonusNext) { total += t.bonusNext; notes.push('+' + t.bonusNext + ' bonus'); t.bonusNext = 0; }
  if (t.frozen) { t.frozen = false; if (dice.reduce((a, b) => a + b, 0) < 4) { notes.push('frozen: needed 4+'); total = 0; } }
  return { dice, total, note: notes.join(', ') };
}

function rollDice(s: State, now: number) {
  const t = cur(s);
  const r = rollFor(s, t);
  s.phase = { k: 'dice', team: t.id, dice: r.dice, total: r.total, until: now + T.spin, decideUntil: now + T.spin + (t.charges > 0 && !t.offline && r.total > 0 ? T.decide : T.decideNoPower), canPower: t.charges > 0 && !t.offline && r.total > 0, note: r.note };
}

// the ways a team can go from where it stands; `from` is excluded unless it is the only way
function optionsFrom(s: State, t: Team, at: number, from: number): Option[] {
  let next = board.adj[at].filter(n => n !== from);
  if (!next.length) next = board.adj[at].slice();
  const goal = target(t);
  let bestD = Infinity; for (const n of next) bestD = Math.min(bestD, dist(n, goal));
  let advisedGiven = false;
  return next.map(n => {
    const adv = !advisedGiven && dist(n, goal) === bestD; if (adv) advisedGiven = true;
    return { to: n, label: labelToward(at, n), advised: adv };
  });
}

// "toward London": the first city reached going that way without turning back
function labelToward(at: number, n: number): string {
  let prev = at, x = n;
  for (let i = 0; i < 20; i++) {
    const sp = board.spaces[x];
    if (sp.kind === 'city' || sp.kind === 'pole') return sp.name!;
    const fwd = board.adj[x].filter(m => m !== prev);
    if (fwd.length !== 1) {
      // a fork before any city: name the nearest city beyond it
      let best = '', bd = Infinity;
      for (const [k, c] of Object.entries(board.cities)) { const d = dist(x, c); if (d < bd && dist(at, c) > d) { bd = d; best = CITY_INFO[k].name; } }
      return best || 'the fork';
    }
    prev = x; x = fwd[0];
  }
  return 'onward';
}

function beginMove(s: State, team: number, steps: number, bonus: boolean, now: number) {
  const t = s.teams[team];
  if (steps <= 0) { endTurn(s, now); return; }
  const opts = optionsFrom(s, t, t.pos, bonus ? t.prev : -1);
  offerOrGo(s, t, opts, steps, bonus, now);
}

function offerOrGo(s: State, t: Team, opts: Option[], steps: number, bonus: boolean, now: number) {
  if (opts.length === 1) { walk(s, t, opts[0].to, steps, bonus, now); return; }
  if (t.rogue) {
    // the companion takes a detour of its own choosing
    const wrong = opts.filter(o => !o.advised);
    const o = wrong.length ? pick(s, wrong) : opts[0];
    t.rogue = false; t.reliance = Math.max(0, t.reliance - 35);
    companion(s, t.id, 'goesRogue', now);
    log(s, `${t.companion} took ${t.name} on a detour`);
    walk(s, t, o.to, steps, bonus, now, 1500);
    return;
  }
  s.phase = { k: 'choose', team: t.id, steps, bonus, options: opts, until: now + T.choose };
}

// fly from t.pos through `first`, carrying on along the route until the steps run out or a fork comes
function walk(s: State, t: Team, first: number, steps: number, bonus: boolean, now: number, delay = 0) {
  const path = [t.pos, first];
  let prev = t.pos, x = first, left = steps - 1;
  const homeFree = () => t.dests.every(d => t.delivered.includes(d) || path.includes(board.cities[d]));
  while (left > 0) {
    if (x === board.pole && homeFree()) break; // reaching home with every present delivered ends the race
    const fwd = board.adj[x].filter(m => m !== prev);
    if (fwd.length !== 1) break;
    prev = x; x = fwd[0]; path.push(x); left--;
  }
  if (x === board.pole && homeFree()) left = 0;
  const start = now + delay;
  const until = start + T.hop * (path.length - 1) + 250;
  s.phase = { k: 'moving', team: t.id, path, start, until, steps: left, bonus };
  s.moved = { team: t.id, path, start, until };
}

function arrive(s: State, ph: Extract<Phase, { k: 'moving' }>, now: number) {
  const t = s.teams[ph.team];
  t.pos = ph.path[ph.path.length - 1]; t.prev = ph.path[ph.path.length - 2] ?? t.prev;
  for (const n of ph.path.slice(1)) {
    const c = board.spaces[n].city;
    if (c && t.dests.includes(c) && !t.delivered.includes(c)) {
      t.delivered.push(c);
      log(s, `${t.name} delivered a present to ${CITY_INFO[c].name}`);
      companion(s, t.id, 'delivered', now);
    }
  }
  if (t.pos === board.pole && t.delivered.length === t.dests.length) {
    s.phase = { k: 'over', winner: t.id };
    meridian(s, 'win', now, { team: t.name });
    return;
  }
  if (ph.steps > 0) { const opts = optionsFrom(s, t, t.pos, t.prev); offerOrGo(s, t, opts, ph.steps, ph.bonus, now); return; }
  afterMove(s, t.id, ph.bonus, now);
}

function afterMove(s: State, team: number, bonus: boolean, now: number) {
  const t = s.teams[team];
  if (bonus) { endTurn(s, now); return; }
  const sp = board.spaces[t.pos];
  switch (sp.kind) {
    case 'present': {
      const g = pick(s, GIFTS);
      t.gifts.push(g.id); if (t.gifts.length > 3) t.gifts.shift();
      s.phase = { k: 'banner', text: `${t.name} found a gift: ${g.title}`, until: now + T.banner, then: 'endturn' };
      log(s, `${t.name} found ${g.title}`);
      return;
    }
    case 'ai':
      t.charges = Math.min(5, t.charges + 1);
      s.phase = { k: 'banner', text: `${t.companion} charges up: +1 AI power`, until: now + T.banner, then: 'endturn' };
      return;
    case 'event': drawEvent(s, t, now); return;
    case 'storm':
      s.phase = { k: 'storm', team, banked: 0, pushes: 0, die: 0, crashed: false, rolling: false, until: now + T.storm };
      meridian(s, 'storm', now, { p: stormOdds(0).toFixed(2) });
      return;
    case 'aurora': {
      const to = sp.link!;
      log(s, `${t.name} rode the aurora`);
      s.phase = { k: 'moving', team, path: [t.pos, to], start: now + 600, until: now + 600 + 900, steps: 0, bonus: true };
      s.moved = { team, path: [t.pos, to], start: now + 600, until: now + 1500 };
      return;
    }
    case 'question': {
      if (!s.qbag.length) s.qbag = shuffle(s, QUESTIONS.map((_, i) => i));
      s.phase = { k: 'question', team, q: s.qbag.pop()!, until: now + T.question, answer: -1 };
      return;
    }
    default: endTurn(s, now);
  }
}

// storm: each push risks more. Crash if the die shows `pushes+1` or less.
export const stormOdds = (pushes: number) => Math.max(0, (6 - (pushes + 1)) / 6);

function drawEvent(s: State, t: Team, now: number) {
  const kind = isLast(s, t.id);
  const deck = kind ? EVENTS.filter(e => e.good) : EVENTS;
  const card = pick(s, deck);
  const blocked = !card.good && t.shield;
  if (blocked) t.shield = false;
  if (kind) meridian(s, 'catchup', now);
  s.phase = { k: 'card', team: t.id, card: card.id, until: now + T.card, blocked };
  log(s, `${t.name} drew ${card.title}${blocked ? ' (blocked by the Snow Shield)' : ''}`);
}

function applyEvent(s: State, t: Team, card: EventCard, now: number) {
  switch (card.id) {
    case 'tailwind': beginMove(s, t.id, 3, true, now); return;
    case 'jetstream': beginMove(s, t.id, 5, true, now); return;
    case 'starnav': autoMove(s, t, 3, true, now); return;
    case 'cocoa': t.charges = Math.min(5, t.charges + 1); break;
    case 'aurora': { const g = pick(s, GIFTS); t.gifts.push(g.id); if (t.gifts.length > 3) t.gifts.shift(); break; }
    case 'swap': {
      const st = standings(s); const i = st.indexOf(t.id);
      if (i > 0) { const o = s.teams[st[i - 1]]; [t.pos, o.pos] = [o.pos, t.pos]; [t.prev, o.prev] = [o.prev, t.prev]; log(s, `${t.name} swapped places with ${o.name}`); }
      break;
    }
    case 'snowman': for (const id of s.order) if (id !== t.id) back(s, s.teams[id], 1); break;
    case 'blizzard': t.skip++; break;
    case 'reindeer': t.cap = 3; break;
    case 'fog': t.fog = true; break;
    case 'hiccup': autoMove(s, t, 2, false, now); return;
    case 'lostpresent': if (t.gifts.length) t.gifts.pop(); else { autoMove(s, t, 2, false, now); return; } break;
    case 'solarflare': for (const id of s.order) s.teams[id].charges = Math.max(0, s.teams[id].charges - 1); break;
    case 'blackout': t.reliance = 0; t.offline = 2; break; // offline for the rest of this turn and the next
    case 'frozen': t.frozen = true; break;
  }
  endTurn(s, now);
}

// fly n spaces automatically: toward the target (forward) or away from it (back)
function autoMove(s: State, t: Team, n: number, forward: boolean, now: number) {
  const goal = target(t);
  const path = [t.pos]; let x = t.pos, prev = -1;
  for (let i = 0; i < n; i++) {
    const nb = board.adj[x].filter(m => m !== prev);
    if (!nb.length) break;
    nb.sort((a, b) => (forward ? dist(a, goal) - dist(b, goal) : dist(b, goal) - dist(a, goal)));
    prev = x; x = nb[0]; path.push(x);
    if (forward && x === goal) break;
  }
  const start = now + 300, until = start + T.hop * (path.length - 1) + 250;
  s.phase = { k: 'moving', team: t.id, path, start, until, steps: 0, bonus: true };
  s.moved = { team: t.id, path, start, until };
}
function back(_s: State, t: Team, n: number) {
  const goal = target(t);
  for (let i = 0; i < n; i++) {
    const nb = board.adj[t.pos].slice().sort((a, b) => dist(b, goal) - dist(a, goal));
    if (nb.length) { t.prev = t.pos; t.pos = nb[0]; }
  }
}

// ---------- mini-games: everyone plays at once between rounds ----------
function startMini(s: State, now: number) {
  const game = s.lastMini === 'tap' ? 'quiz' : 'tap';
  s.lastMini = game;
  const q: number[] = [];
  if (game === 'quiz') for (let i = 0; i < 3; i++) { if (!s.qbag.length) s.qbag = shuffle(s, QUESTIONS.map((_, j) => j)); q.push(s.qbag.pop()!); }
  s.phase = { k: 'mini', game, step: 'intro', until: now + T.miniIntro, q, qi: 0, taps: {}, answers: {}, points: {}, start: 0 };
  meridian(s, 'minigame', now);
}

function miniScores(s: State, ph: Extract<Phase, { k: 'mini' }>) {
  return s.teams.map(t => {
    if (!s.order.includes(t.id)) return -1;
    const ps = teamPlayers(s, t.id);
    if (t.bot && !ps.length) return ph.game === 'tap' ? 40 + Math.floor((t.id * 7 + s.round * 3) % 20) : 1 + ((t.id + s.round) % 2);
    if (!ps.length) return 0;
    const src = ph.game === 'tap' ? ph.taps : ph.points;
    // average per player, so a team of 2 can beat a team of 4
    const sum = ps.reduce((a, p) => a + (src[p.rid] || 0), 0);
    return Math.round((sum / ps.length) * 10) / 10;
  });
}

function finishMini(s: State, ph: Extract<Phase, { k: 'mini' }>, now: number) {
  const scores = miniScores(s, ph);
  let winner = -1, best = 0;
  scores.forEach((v, i) => { if (v > best) { best = v; winner = i; } else if (v === best && v > 0) winner = -1; });
  if (winner >= 0) {
    const t = s.teams[winner]; t.wins++;
    const g = pick(s, GIFTS); t.gifts.push(g.id); if (t.gifts.length > 3) t.gifts.shift();
    log(s, `${t.name} won the challenge and a ${g.title}`);
  }
  s.phase = { k: 'miniResult', game: ph.game, scores, winner, until: now + T.miniResult };
}

// ---------- actions from phones ----------
export type Action =
  | { a: 'roll' } | { a: 'power'; p: 'reroll' | 'boost' } | { a: 'go' }
  | { a: 'pick'; to: number } | { a: 'push' } | { a: 'stop' } | { a: 'answer'; i: number }
  | { a: 'gift'; id: string } | { a: 'tap'; n: number } | { a: 'quiz'; i: number };

export function act(s: State, rid: string | null, team: number, x: Action, now: number): boolean {
  const ph = s.phase;
  const before = s.v;
  const t = s.teams[team];
  if (!t) return false;
  // challenge inputs come from every player
  if (ph.k === 'mini' && ph.step === 'play' && rid) {
    if (x.a === 'tap' && ph.game === 'tap' && typeof x.n === 'number') { const n = Math.max(0, Math.min(200, Math.floor(x.n))); if (n > (ph.taps[rid] || 0)) { ph.taps[rid] = n; bump(s); } }
    if (x.a === 'quiz' && ph.game === 'quiz' && !(rid in ph.answers)) {
      ph.answers[rid] = x.i;
      if (x.i === QUESTIONS[ph.q[ph.qi]].ok) ph.points[rid] = (ph.points[rid] || 0) + 1 + Math.max(0, (ph.until - now) / T.quizQ) * 0.5;
      bump(s);
    }
    return s.v !== before;
  }
  if (!('team' in ph) || ph.team !== team) return false;
  switch (ph.k) {
    case 'roll':
      if (x.a === 'roll') rollDice(s, now);
      else if (x.a === 'gift' && t.gifts.includes(x.id)) {
        t.gifts.splice(t.gifts.indexOf(x.id), 1);
        if (x.id === 'tailwind') t.bonusNext += 3; else if (x.id === 'shield') t.shield = true; else if (x.id === 'double') t.doubleNext = true;
        log(s, `${t.name} played ${GIFTS.find(g => g.id === x.id)!.title}`);
      } else return false;
      break;
    case 'dice':
      if (now < ph.until) return false;
      if (x.a === 'power' && ph.canPower && t.charges > 0) {
        t.charges--; t.reliance = Math.min(100, t.reliance + 20);
        companion(s, team, 'powerUsed', now);
        if (x.p === 'reroll') { const r = rollFor(s, t); s.phase = { ...ph, dice: r.dice, total: r.total, note: 'rerolled', until: now + T.spin, decideUntil: now + T.spin + T.decideNoPower, canPower: false }; }
        else { s.phase = { ...ph, total: ph.total + 2, note: (ph.note ? ph.note + ', ' : '') + 'AI boost +2', decideUntil: now + T.decideNoPower, canPower: false }; }
      } else if (x.a === 'go') { beginMove(s, team, ph.total, false, now); }
      else return false;
      break;
    case 'choose': {
      if (x.a !== 'pick') return false;
      const o = ph.options.find(o => o.to === x.to); if (!o) return false;
      if (o.advised) t.reliance = Math.min(100, t.reliance + 5);
      walk(s, t, o.to, ph.steps, ph.bonus, now);
      break;
    }
    case 'storm':
      if (ph.rolling || ph.crashed) return false;
      if (x.a === 'push') {
        const d = die(s);
        const crash = d <= ph.pushes + 1;
        s.phase = { ...ph, die: d, rolling: true, crashed: crash, banked: crash ? 0 : ph.banked + d, pushes: ph.pushes + 1, until: now + T.stormRoll };
      } else if (x.a === 'stop') {
        const b = ph.banked;
        if (b > 0) { log(s, `${t.name} flew through the storm: +${b}`); beginMove(s, team, b, true, now); } else endTurn(s, now);
      } else return false;
      break;
    case 'question':
      if (x.a !== 'answer' || ph.answer >= 0) return false;
      s.phase = { ...ph, answer: x.i, until: now + T.answer };
      break;
    default: return false;
  }
  bump(s);
  return true;
}

// host-only controls
export function hostSkipMini(s: State, on: boolean) { s.minigames = on; bump(s); }
export function setPresents(s: State, n: number) { if (s.phase.k === 'lobby' && n >= 2 && n <= 4) { s.presents = n; bump(s); } }

// ---------- the clock ----------
export function advance(s: State, now: number): boolean {
  const before = s.v;
  for (let guard = 0; guard < 8; guard++) {
    const ph = s.phase;
    // dice: the spin, then a short window to use an AI power, then the move
    if (ph.k === 'dice') { if (now >= ph.decideUntil) { beginMove(s, ph.team, ph.total, false, now); bump(s); continue; } break; }
    if (!('until' in ph) || now < ph.until) break;
    switch (ph.k) {
      case 'intro': s.turn = 0; startTurn(s, now); break;
      case 'banner':
        if (ph.then === 'endturn') endTurn(s, now); else if (ph.then === 'mini') startMini(s, now); else startTurn(s, now);
        break;
      case 'roll': rollDice(s, now); break;
      case 'choose': { const o = ph.options.find(o => o.advised) || ph.options[0]; walk(s, s.teams[ph.team], o.to, ph.steps, ph.bonus, now); break; }
      case 'moving': s.moved = null; arrive(s, ph, now); break;
      case 'card': {
        const t = s.teams[ph.team], card = EVENTS.find(e => e.id === ph.card)!;
        if (ph.blocked) endTurn(s, now); else applyEvent(s, t, card, now);
        break;
      }
      case 'storm':
        if (ph.rolling) {
          if (ph.crashed) {
            const t = s.teams[ph.team];
            log(s, `${t.name} crashed in the storm`);
            companion(s, t.id, 'comesBack', now);
            autoMove(s, t, 2, false, now);
          } else s.phase = { ...ph, rolling: false, until: now + T.storm };
        } else { const b = ph.banked; if (b > 0) beginMove(s, ph.team, b, true, now); else endTurn(s, now); }
        break;
      case 'question': {
        if (ph.answer < 0) { s.phase = { ...ph, answer: 99, until: now + T.answer }; break; }
        const right = ph.answer === QUESTIONS[ph.q].ok;
        if (right) { log(s, `${s.teams[ph.team].name} answered right: +2`); beginMove(s, ph.team, 2, true, now); } else endTurn(s, now);
        break;
      }
      case 'mini':
        if (ph.step === 'intro') s.phase = { ...ph, step: 'play', start: now, until: now + (ph.game === 'tap' ? T.tap : T.quizQ) };
        else if (ph.game === 'tap') finishMini(s, ph, now);
        else if (ph.step === 'play') s.phase = { ...ph, step: 'reveal', until: now + T.quizReveal };
        else if (ph.qi + 1 < ph.q.length) s.phase = { ...ph, step: 'play', qi: ph.qi + 1, answers: {}, until: now + T.quizQ };
        else finishMini(s, ph, now);
        break;
      case 'miniResult': meridian(s, 'round', now, { n: s.round }); startTurn(s, now); break;
    }
    bump(s);
  }
  // bots act for teams without phones
  botStep(s, now);
  return s.v !== before;
}

// Simple bot for teams with no phones (testing, or a team playing on the TV alone)
function botStep(s: State, now: number) {
  const ph = s.phase;
  if (!('team' in ph)) return;
  const t = s.teams[ph.team];
  if (!t.bot || teamPlayers(s, t.id).length) return;
  const wait = (ms: number) => ('until' in ph ? ph.until : 0) - now < (phaseLength(ph) - ms);
  switch (ph.k) {
    case 'roll': if (wait(1200)) { if (t.gifts.length && rand(s) < 0.5) act(s, null, t.id, { a: 'gift', id: t.gifts[0] }, now); else act(s, null, t.id, { a: 'roll' }, now); } break;
    case 'dice': if (now >= ph.until + 900) act(s, null, t.id, ph.canPower && ph.total <= 2 ? { a: 'power', p: 'reroll' } : { a: 'go' }, now); break;
    case 'choose': if (wait(1500)) act(s, null, t.id, { a: 'pick', to: (ph.options.find(o => o.advised) || ph.options[0]).to }, now); break;
    case 'storm': if (!ph.rolling && wait(1500)) act(s, null, t.id, stormOdds(ph.pushes) >= 0.6 ? { a: 'push' } : { a: 'stop' }, now); break;
    case 'question': if (ph.answer < 0 && wait(3000)) act(s, null, t.id, { a: 'answer', i: rand(s) < 0.7 ? QUESTIONS[ph.q].ok : 0 }, now); break;
  }
}
function phaseLength(ph: Phase) {
  switch (ph.k) { case 'roll': return T.roll; case 'choose': return T.choose; case 'storm': return T.storm; case 'question': return T.question; default: return 0; }
}

export function cityName(k: string) { return CITY_INFO[k]?.name || k; }
