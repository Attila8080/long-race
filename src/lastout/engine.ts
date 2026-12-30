// Last One Out: the rules. Up to 8 people search one dark room after another. The longer you stay the more you carry, and the door slams without
// warning: anyone still inside loses what they found there. Of those who got out, whoever carried least loses half. Then the vault: bet it or keep it. No DOM.
// Everybody plays at once, and nobody is ever out of the game: whoever has left a room can frighten the ones still in it, with the house's own noises.
// Secrets: when the door will slam and what everybody carries (nobody is told), which noises were a player's, warnings, whispers, bets, and the vault's traps.
import type { GameRules, PartyState, Seat, SettingValue } from '../party/types';
import { perHead } from '../party/fair';
import { HUSHED, PRIZES, ROOMS, SLOTS, bite, item, jar, look, looks, prize, squeeze, type Room } from './house';

/** what each player is remembered for */
export interface Tally { stay: number; trapped: number; first: number; scared: number; prizes: number; hurt: number; boxes: number; most: number }
export interface Player extends Seat { icon: number; side: number; pts: number; got: number; owed: boolean; sum: Tally }
/** the house's noises, mildest first. by: who made it, or -1 for the house */
export const SIGNS = ['creak', 'breath', 'lights', 'heart'] as const;
interface Sign { id: number; t: number; k: number; by: number }
interface Bot { fear: number; brave: number; next: number; spook: number; x: number; y: number; prize: number; since: number; /** how many noises it has heard, and people it has seen go */ heard: number; left: number }
export interface Whisper { t: number; text: string }
export interface Round {
  room: Room; seed: number; /** where the danger is, and where it has to get to for the door to slam. It moves faster as people leave */ c: number; slam: number; /** the moment it did */ shut: number;
  out: number[]; haul: number[]; gens: number[][]; prizes: number[]; taken: number; x: number[]; y: number[]; on: boolean[]; reach: number[]; since: number[];
  signs: Sign[]; nextSign: number; frights: number[]; cool: number; fee: number[]; /** where the danger is when this player's phone shivers, 0 for never */ warn: number[]; whispers: (Whisper | null)[]; nextWhisper: number;
  hurt: number[]; bites: number[]; bots: Bot[]; said: { who: number; text: string; t: number } | null; gone: number[];
}
export interface Result { haul: number; out: number; trapped: boolean; least: boolean; fee: number; got: number }
export interface Vault { stake: number[]; /** still in */ in: boolean[]; win: number[]; pick: (boolean | null)[]; who: number; box: number; boxes: number[]; traps: number[]; opened: number; end: '' | 'trap' | 'walked' | 'empty'; turn: number; lost: boolean[] }
export type Phase = { k: 'lobby' } | { k: 'intro' | 'card' | 'play' | 'slam' | 'count' | 'stake' | 'pick' | 'open' | 'dare' | 'over'; at: number };
export interface State extends PartyState { game: 'lastout'; players: Record<string, Player>; phase: Phase; order: string[]; plan: Room[]; n: number; r: Round | null; res: Result[]; vault: Vault | null; ready: string[]; seen: number; told: number; last: Room[] }

export interface PubPlayer { rid: string; name: string; bot: boolean; level: number; online: boolean; icon: number; side: number; pts: number; got: number; award: number }
export interface PubRound { room: Room; seed: number; /** seconds in when they left, 0 while inside */ out: number[]; x: number[]; y: number[]; on: boolean[]; /** -1 nothing, 0 to 8 something small, 100 and up a treasure */ reach: number[]; prizes: number[]; taken: number; signs: { id: number; t: number; k: number; by: number }[]; hurt: number[]; said: Round['said'] }
export interface PubVault { stake: number[]; in: boolean[]; win: number[]; chosen: boolean[]; who: number; box: number; boxes: number[]; traps: number[]; opened: number; end: Vault['end']; lost: boolean[] }
export interface You { rid: string; me: number; haul: number; gens: number[]; warn: boolean; whisper: Whisper | null; frights: number; owed: boolean; stake: number; pick: boolean | null }
export interface View {
  game: 'lastout'; v: number; settings: Record<string, SettingValue>; phase: Phase; until: number; /** milliseconds in a second of play: fewer in tests */ sec: number;
  players: PubPlayer[]; teams: { name: string; pts: number }[]; n: number; total: number; room: Room | ''; r: PubRound | null; res: Result[]; vault: PubVault | null; ready: number[]; you?: You;
}

export const T = { sec: 1000, intro: 11000, card: 25000, auto: 5000, slam: 5500, out: 3500, count: 14000, stake: 20000, pick: 12000, open: 5200, dare: 14000 };
export const LEVELS = ['Nervous', 'Greedy', 'Cunning'];
export const ICONS = ['🦊', '🐻', '🐧', '🦉', '🐸', '🦁', '🐼', '🦄', '🐙', '🐯', '🐨', '🦖'];
export const TEAMS = ['Bats', 'Rats'];
export const FRIGHTS = 3;
/** what a fright pays when somebody runs */
export const FEE = 40;
/** a fright has worked if they leave this soon after it */
const RUN = 4;
/** the vault: this many boxes, this many of them traps, and each safe one pays this share of the bet */
export const BOXES = 10, TRAPS = 2, PAYS = 0.5, MOST = 5;
/** nobody comes to the vault with less */
export const LOAN = 100;
/** what the dolls keep, and what a bite costs, as a share of what you carry */
export const TOLL = 0.3;
/** word that somebody got out in time may still be on its way */
const LATE = 0.5;
export const AWARDS: { name: string; of: string; score: (t: Tally) => number }[] = [
  { name: 'Nerves of Steel', of: 'stayed the longest', score: t => t.stay / 45 }, { name: 'Resident Ghoul', of: 'sent the others running', score: t => t.scared * 1.4 }, { name: 'First to the Door', of: 'out before anyone else', score: t => t.first * 0.8 },
  { name: 'Treasure Hunter', of: 'took the big prizes', score: t => t.prizes * 0.55 }, { name: 'Guest of the House', of: 'trapped the most', score: t => t.trapped * 0.9 }, { name: 'Vault Breaker', of: 'opened the boxes', score: t => t.boxes * 0.6 },
  { name: 'Deep Pockets', of: 'the biggest haul from one room', score: t => t.most / 500 }, { name: 'Most Nibbled', of: 'caught and bitten', score: t => t.hurt * 0.5 },
];

const shuffle = <X>(a: X[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const own = (o: object, k: unknown): k is string => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x), rand = (a: number, b: number) => a + Math.random() * (b - a), any = <X>(l: X[]) => l[Math.floor(Math.random() * l.length)];
const num = (n: unknown, a: number, b: number) => (typeof n === 'number' && isFinite(n) ? clamp(n, a, b) : null);
const two = (n: number) => Math.round(n * 100) / 100, ten = (n: number) => Math.round(n / 10) * 10;
const everyone = (s: State) => Object.keys(s.players).map(k => s.players[k]).sort((a, b) => a.joined - b.joined);
const cast = (s: State) => (s.phase.k === 'lobby' ? everyone(s) : s.order.map(r => s.players[r]));
const here = (p: Player) => p.bot || p.online;
const all = <X>(s: State, f: (i: number) => X): X[] => s.order.map((_, i) => f(i));
const secs = (s: State, now: number) => ('at' in s.phase ? (now - s.phase.at) / T.sec : 0);
export const teams = (s: { settings: Record<string, SettingValue> }) => s.settings.teams === 1;
const insiders = (r: Round) => r.out.map((x, i) => (x ? -1 : i)).filter(i => i >= 0);

// ---------- the lobby ----------
const blank = (): Tally => ({ stay: 0, trapped: 0, first: 0, scared: 0, prizes: 0, hurt: 0, boxes: 0, most: 0 });
function newGame(prev?: State): State {
  const s: State = { game: 'lastout', v: 1, players: {}, settings: { teams: 0, rooms: 5, scares: 1 }, phase: { k: 'lobby' }, order: [], plan: [], n: 0, r: null, res: [], vault: null, ready: [], seen: 0, told: 0, last: [] };
  if (prev) { s.settings = { ...prev.settings }; s.last = prev.plan; everyone(prev).filter(here).forEach(p => { s.players[p.rid] = { ...p, pts: 0, got: 0, owed: false, sum: blank() }; }); }
  return s;
}
function freeIcon(s: State, from: number, me: string) { const used = everyone(s).filter(p => p.rid !== me).map(p => p.icon); for (let i = 0; i < ICONS.length; i++) if (!used.includes((from + i) % ICONS.length)) return (from + i) % ICONS.length; return 0; }
function seated(s: State, rid: string) {
  const l = everyone(s).filter(p => p.rid !== rid), p = s.players[rid]; Object.assign(p, { icon: freeIcon(s, 0, rid), side: l.filter(q => q.side === 0).length > l.filter(q => q.side === 1).length ? 1 : 0, pts: 0, got: 0, owed: false, sum: blank() }); if (p.bot) p.level = l.filter(q => q.bot).length % LEVELS.length;
}
function canStart(s: State) { const l = everyone(s); if (l.length < 2) return 'Add another player or a computer guest'; if (teams(s)) { const e = [0, 1].filter(k => !l.some(p => p.side === k))[0]; if (e !== undefined) return `Nobody is on the ${TEAMS[e]} yet`; } return ''; }
function start(s: State, now: number) {
  s.order = shuffle(everyone(s)).map(p => p.rid); everyone(s).forEach(p => { p.pts = p.got = 0; p.owed = false; p.sum = blank(); });
  // a short night has the rooms the last one missed; the first is always one that explains itself
  const n = Number(s.settings.rooms), l = shuffle(ROOMS.slice()).sort((a, b) => Number(s.last.includes(a)) - Number(s.last.includes(b))).slice(0, n); s.plan = n >= ROOMS.length ? ROOMS.slice() : ROOMS.filter(x => l.includes(x));
  s.n = 0; s.r = null; s.res = []; s.vault = null; to(s, 'intro', now);
}
function to(s: State, k: Exclude<Phase['k'], 'lobby'>, now: number) { s.phase = { k, at: now }; s.ready = []; s.seen = now; s.v++; }

// ---------- a room ----------
/** seconds of danger before the door slams, if everybody stays */
export const SLAM: [number, number] = [32, 80];
function deal(s: State): Round {
  const zero = () => all(s, () => 0), room = s.plan[s.n], slam = rand(SLAM[0], SLAM[1]);
  return {
    room, seed: 1 + Math.floor(Math.random() * 1e9), c: 0, slam, shut: 0, out: zero(), haul: zero(), gens: all(s, () => Array(SLOTS).fill(0)), prizes: PRIZES.map(() => -1), taken: 0, x: all(s, () => 0.5), y: all(s, () => 0.5), on: all(s, () => false), reach: all(s, () => -1), since: zero(),
    signs: [], nextSign: rand(4, 8), frights: all(s, () => FRIGHTS), cool: 0, fee: zero(), warn: cast(s).map(p => (p.owed ? slam - rand(4, 10) : 0)), whispers: all(s, () => null), nextWhisper: 6, hurt: zero(), bites: all(s, () => -1), gone: zero(), said: null,
    bots: cast(s).map(p => ({ fear: 0, brave: [rand(0.4, 0.75), rand(0.8, 1.35), rand(0.65, 1)][p.level], next: rand(1, 3), spook: 0, x: rand(0.1, 0.9), y: rand(0.1, 0.9), prize: -1, since: 0, heard: 0, left: 0 })),
  };
}
/** how fast the danger moves: up to twice as fast with one person left, and in the lift faster for all that has been taken */
export function pace(r: Round) { const n = r.out.length, gone = r.out.filter(x => x).length; return 1 + gone / Math.max(1, n - 1) + (r.room === 'lift' ? Math.min(0.8, r.taken / (n * 700)) : 0); }
function sign(r: Round, k: number, by: number, t: number) { r.signs.push({ id: r.signs.length + 1, t: two(t), k, by }); }
function gain(r: Round, i: number, val: number) { r.haul[i] += val; r.taken += val; }
function lose(s: State, r: Round, i: number) { r.haul[i] = ten(r.haul[i] * (1 - TOLL)); r.hurt[i]++; s.v++; }
function leave(s: State, r: Round, i: number, t: number) {
  if (r.out[i]) return; r.out[i] = Math.max(0.01, two(t)); r.on[i] = false; r.reach[i] = -1; s.v++;
  // whoever made the last noise is paid for it, if it was that
  const g = r.signs.filter(x => x.by >= 0 && x.t <= t && x.t > t - RUN).pop(); if (g && !(teams(s) && s.players[s.order[g.by]].side === s.players[s.order[i]].side)) { r.fee[g.by] += FEE; s.players[s.order[g.by]].sum.scared++; }
}
function whisper(s: State, r: Round, i: number, t: number) {
  const inn = insiders(r).filter(j => j !== i), nm = (j: number) => s.players[s.order[j]].name, facts: [string, boolean][] = [], left = (r.slam - r.c) / pace(r);
  facts.push(['The door will stay open for ten more seconds.', left > 10], ['The door is about to go.', left < 9]);
  if (inn.length) { const j = any(inn), most = inn.every(k => r.haul[k] <= r.haul[i]); facts.push([`${nm(j)} is carrying more than you.`, r.haul[j] > r.haul[i]], [`${nm(j)} is carrying less than you.`, r.haul[j] < r.haul[i]], ['Nobody in here has more than you.', most], ['You have the least in this room.', inn.every(k => r.haul[k] > r.haul[i])]); }
  const lie = Math.random() < 1 / 3, f = facts.filter(x => x[1] !== lie); r.whispers[i] = { t: two(t), text: any(f.length ? f : facts)[0] };
}
/** what a computer guest says. Not always the truth */
const LINES = [['I want to go home.', 'What was that?', 'Did somebody touch me?', "I don't like this."], ['Just one more.', 'Plenty of time.', 'Is that all there is?', "I'm not leaving without that."], ["I'm off in a second.", "I've got next to nothing.", 'That door sounds close.', "I'd go now if I were you."]];

function guest(s: State, r: Round, i: number, t: number, dt: number) {
  const p = s.players[s.order[i]], b = r.bots[i], lv = p.level;
  if (r.out[i]) { if (r.frights[i] && lv && t > b.spook && insiders(r).some(j => j !== i)) { if (b.spook) scare(s, r, i, Math.floor(Math.random() * SIGNS.length), t); b.spook = t + rand(3, 11); } return; }
  // time, noises, and being left behind. Only what a person in the room could see and hear
  b.fear += dt * 0.0095; for (; b.heard < r.signs.length; b.heard++) b.fear += [0.03, 0.07, 0.12, 0.22][r.signs[b.heard].k] * (lv === 0 ? 1.3 : 1); const left = r.out.filter(x => x).length; b.fear += 0.07 * (left - b.left); b.left = left;
  if (r.warn[i] && r.c >= r.warn[i]) b.fear += dt * 0.8; const w = r.whispers[i]; if (w && w.t > t - dt && /about to go/.test(w.text)) b.fear += lv === 2 ? 0.1 : 0.2;
  if (b.fear > b.brave && r.reach[i] < 100 && r.haul[i] > 0) { leave(s, r, i, t); return; }
  const eyes = r.room === 'nursery' ? look(r.seed, t) : null; if (eyes) { r.on[i] = false; r.reach[i] = -1; b.prize = -1; if (eyes.stare && r.bites[i] !== eyes.k) { r.bites[i] = eyes.k; if (Math.random() < [0.16, 0.12, 0.05][lv]) lose(s, r, i); } b.next = Math.max(b.next, eyes.end + 0.4); return; }
  r.on[i] = true; r.x[i] += (b.x - r.x[i]) * Math.min(1, dt * 3); r.y[i] += (b.y - r.y[i]) * Math.min(1, dt * 3);
  if (b.prize >= 0) { if (r.prizes[b.prize] >= 0 || b.fear > b.brave + 0.15) { b.prize = -1; r.reach[i] = -1; } else if (t > b.since + PRIZES[b.prize].hold + 0.9) { take(s, r, i, b.prize); b.prize = -1; b.next = t + 1; } return; }
  if (!r.said || t > r.said.t + 7) { if (Math.random() < dt * 0.05) { r.said = { who: i, text: any(LINES[lv]), t: two(t) }; s.v++; } }
  if (t < b.next) return; const slot = Math.floor(Math.random() * SLOTS), g = r.gens[i][slot];
  if (r.room === 'pantry') { const m = bite(r.seed, i, slot, g), held = rand(1.2, [2.4, 4.2, 3][lv]); if (held > m && Math.random() < 0.5) lose(s, r, i); else gain(r, i, jar(Math.min(held, m))); b.next = t + held + rand(1, 2); } else { const it = item(r.seed, i, slot, g); gain(r, i, it.val); b.next = t + it.hold + rand(1.3, [2.6, 2.1, 1.9][lv]); }
  r.gens[i][slot]++; const free = r.prizes.map((x, k) => (x < 0 && !r.reach.includes(100 + k) ? k : -1)).filter(k => k >= 0); s.v++;
  if (free.length && Math.random() < [0.06, 0.16, 0.12][lv]) { const k = any(free), q = prize(r.seed, k); b.prize = k; b.since = t; b.x = q.x; b.y = q.y; r.reach[i] = 100 + k; r.since[i] = t; } else { const it = item(r.seed, i, Math.floor(Math.random() * SLOTS), 0); b.x = it.x; b.y = it.y; }
}
function take(s: State, r: Round, i: number, k: number) { if (r.prizes[k] >= 0) return; r.prizes[k] = i; r.reach[i] = -1; gain(r, i, PRIZES[k].val); s.players[s.order[i]].sum.prizes++; s.v++; }
function scare(s: State, r: Round, i: number, k: number, t: number) { if (!r.out[i] || !r.frights[i] || t < r.cool || !insiders(r).length) return; r.frights[i]--; r.cool = t + 1.5; sign(r, k, i, t); s.v++; }

/** one small step of a room. True when it is over */
function tick(s: State, r: Round, t: number, dt: number): boolean {
  if (r.shut) return t >= r.shut + LATE;
  r.c += dt * pace(r); const ps = cast(s);
  ps.forEach((p, i) => { if (p.bot) guest(s, r, i, t, dt); else if (!p.online) { r.on[i] = false; r.gone[i] += dt; if (r.gone[i] > 10) leave(s, r, i, t); } else r.gone[i] = 0; });
  // the house gives itself away, but never quite: how loud it is follows the danger only roughly
  if (t >= r.nextSign) { const q = clamp(r.c / r.slam + (Math.random() + Math.random() + Math.random() - 1.5) * 0.42); sign(r, q < 0.42 ? 0 : q < 0.68 ? 1 : q < 0.88 ? 2 : 3, -1, t); r.nextSign = t + rand(2.4, 4.4) + (1 - q) * 4; s.v++; }
  if (r.room === 'gallery' && t >= r.nextWhisper) { insiders(r).forEach(i => whisper(s, r, i, t)); r.nextWhisper = t + rand(7, 10); s.v++; }
  if (r.out.every(x => x)) return true;
  if (r.c >= r.slam) { r.shut = t; r.reach = r.reach.map(() => -1); s.v++; } return false;
}
function settle(s: State, now: number) {
  const r = s.r!, ps = cast(s), out = r.out.map((x, i) => (x ? i : -1)).filter(i => i >= 0), low = Math.min(...out.map(i => r.haul[i])), least = out.length > 1 && out.filter(i => r.haul[i] === low).length === 1 ? out.filter(i => r.haul[i] === low)[0] : -1, end = secs(s, now), side = (k: number) => ps.filter(p => p.side === k).length;
  s.res = ps.map((p, i) => { const trapped = !r.out[i], base = trapped ? 0 : i === least ? ten(r.haul[i] / 2) : r.haul[i], sum = base + r.fee[i], got = teams(s) ? perHead(sum, side(p.side), side(1 - p.side), 10) : sum; return { haul: r.haul[i], out: r.out[i], trapped, least: i === least, fee: r.fee[i], got }; });
  const first = out.slice().sort((a, b) => r.out[a] - r.out[b])[0];
  ps.forEach((p, i) => { const q = s.res[i]; p.got = q.got; p.pts += q.got; p.owed = q.trapped; p.sum.stay += Math.min(q.out || end, end); if (q.trapped) p.sum.trapped++; if (i === first) p.sum.first++; p.sum.hurt += r.hurt[i]; p.sum.most = Math.max(p.sum.most, q.trapped ? 0 : q.haul); }); to(s, 'slam', now);
}

// ---------- the vault ----------
function openVault(s: State, now: number) {
  cast(s).forEach(p => { p.pts = Math.max(LOAN, p.pts); p.got = 0; }); s.r = null;
  s.vault = { stake: all(s, () => -1), in: all(s, () => false), win: all(s, () => 0), pick: all(s, () => null), who: -1, box: -1, boxes: Array(BOXES).fill(0), traps: shuffle(Array.from({ length: BOXES }, (_, i) => i)).slice(0, TRAPS), opened: 0, end: '', turn: Math.floor(Math.random() * s.order.length), lost: all(s, () => false) }; to(s, 'stake', now);
}
/** the next one still in gets to choose a box */
function chooser(s: State, now: number) { const q = s.vault!, n = s.order.length; for (let k = 1; k <= n; k++) { const i = (q.turn + k) % n; if (q.in[i]) { q.turn = i; break; } } q.who = q.turn; q.box = -1; to(s, 'pick', now); }
function shutVault(s: State, end: Vault['end'], now: number) { const q = s.vault!; q.end = end; cast(s).forEach((p, i) => { p.got = q.lost[i] ? -q.stake[i] : q.win[i]; p.pts += p.got; }); to(s, 'over', now); }
function vaultStep(s: State, now: number, t: number): boolean {
  const q = s.vault!, ps = cast(s), k = s.phase.k, late = now >= deadline(s);
  if (k === 'stake') {
    const best = Math.max(...ps.map(p => p.pts)); ps.forEach((p, i) => { if (p.bot && q.stake[i] < 0 && t > 3 + (i % 4)) { const lead = p.pts >= best, x = lead ? [0, 0.5, 0][p.level] : [0.5, 1, p.pts < best * 0.6 ? 1 : 0.5][p.level]; q.stake[i] = ten(p.pts * x); s.v++; } });
    if (!late && !ps.every((p, i) => !here(p) || q.stake[i] >= 0)) return false; q.stake = q.stake.map(x => Math.max(0, x)); q.in = q.stake.map(x => x > 0); if (q.in.some(x => x)) chooser(s, now); else shutVault(s, 'walked', now); return true;
  }
  if (k === 'pick') {
    const p = ps[q.who]; if (q.box < 0) { if (!late && !(p.bot && t > 3.2) && here(p)) return false; q.box = any(q.boxes.map((x, i) => (x ? -1 : i)).filter(i => i >= 0)); } to(s, 'open', now); return true;
  }
  if (k === 'open') {
    const bad = q.traps.includes(q.box); if (!q.boxes[q.box] && t > 3) { q.boxes[q.box] = bad ? 2 : 1; q.opened++; ps[q.who].sum.boxes++; q.in.forEach((x, i) => { if (!x) return; if (bad) { q.lost[i] = true; q.win[i] = 0; } else q.win[i] += ten(q.stake[i] * PAYS); }); s.v++; }
    if (!late) return false; if (bad) shutVault(s, 'trap', now); else if (q.opened >= MOST) shutVault(s, 'empty', now); else { q.pick = q.pick.map(() => null); to(s, 'dare', now); } return true;
  }
  ps.forEach((p, i) => { if (p.bot && q.in[i] && q.pick[i] === null && t > 2 + (i % 5)) { q.pick[i] = Math.random() < [0.25, 0.8, 0.5][p.level] - (q.opened - 1) * 0.14; s.v++; } });
  if (!late && !ps.every((p, i) => !q.in[i] || !here(p) || q.pick[i] !== null)) return false; q.in = q.in.map((x, i) => x && q.pick[i] === true); if (q.in.some(x => x)) chooser(s, now); else shutVault(s, 'walked', now); return true;
}

// ---------- what phones send ----------
function act(s: State, rid: string, a: any, now: number) {
  if (!own(s.players, rid)) return; const p = s.players[rid], ph = s.phase;
  if (ph.k === 'lobby') { if (a.k === 'icon') { p.icon = freeIcon(s, p.icon + 1, rid); s.v++; } else if (a.k === 'side' && (a.s === 0 || a.s === 1)) { p.side = a.s; s.v++; } return; }
  const i = s.order.indexOf(rid); if (i < 0 || a.at !== ('at' in ph ? ph.at : 0)) return;
  if (a.k === 'ready') { if ((ph.k === 'intro' || ph.k === 'card' || ph.k === 'count') && !s.ready.includes(rid)) { s.ready.push(rid); s.v++; } return; }
  const q = s.vault;
  if (q) {
    if (ph.k === 'stake' && a.k === 'stake' && (a.x === 0 || a.x === 0.5 || a.x === 1) && q.stake[i] < 0) { q.stake[i] = ten(p.pts * a.x); s.v++; }
    else if (ph.k === 'pick' && a.k === 'box' && i === q.who && q.box < 0 && Number.isInteger(a.b) && q.boxes[a.b] === 0) { q.box = a.b; s.v++; }
    else if (ph.k === 'dare' && a.k === 'dare' && q.in[i] && q.pick[i] === null && typeof a.on === 'boolean') { q.pick[i] = a.on; s.v++; } return;
  }
  const r = s.r; if (ph.k !== 'play' || !r) return; const t = secs(s, now);
  /** when it happened, by the phone's own clock: never in the future, and not long ago */
  const x = num(a.t, t - 1.2, t), when = x === null ? t : x;
  if (a.k === 'fright') { if (!r.shut && [0, 1, 2, 3].includes(a.f)) scare(s, r, i, a.f, t); return; }
  if (r.out[i]) return;
  if (r.shut && when >= r.shut) return; // too late
  switch (a.k) {
    case 'out': leave(s, r, i, when); return;
    case 'at': { const X = num(a.x, 0, 1), Y = num(a.y, 0, 1); if (X === null || Y === null || typeof a.on !== 'boolean') return; r.x[i] = X; r.y[i] = Y; r.on[i] = a.on; const w = a.on && Number.isInteger(a.w) && ((a.w >= 0 && a.w < SLOTS) || (a.w >= 100 && a.w < 100 + PRIZES.length)) ? a.w : -1; if (w !== r.reach[i]) { r.reach[i] = w; r.since[i] = when; } return; }
    // each says which one it was for, so one that is lost or doubled does no harm
    case 'take': case 'bit': {
      const n = a.w; if (!Number.isInteger(n) || n < 0 || n >= SLOTS || a.g !== r.gens[i][n]) return; const sum = r.gens[i].reduce((m, g) => m + g, 0); if (sum > t * 2 + 2) return;
      if (r.room === 'pantry') { const h = num(a.h, 0, 8) || 0, m = bite(r.seed, i, n, a.g); if (a.k === 'bit') lose(s, r, i); else gain(r, i, jar(Math.min(h, m, t))); } else if (a.k === 'take') gain(r, i, item(r.seed, i, n, a.g).val); r.gens[i][n]++; s.v++; return;
    }
    case 'prize': if (Number.isInteger(a.w) && a.w >= 0 && a.w < PRIZES.length && r.reach[i] === 100 + a.w && when - r.since[i] > PRIZES[a.w].hold * 0.7) take(s, r, i, a.w); return;
    case 'seen': if (r.room === 'nursery' && Number.isInteger(a.w) && a.w !== r.bites[i] && a.w >= 0 && a.w < looks(r.seed, t).length) { r.bites[i] = a.w; lose(s, r, i); } return;
  }
}

// ---------- the clock ----------
function deadline(s: State): number {
  const ph = s.phase; if (ph.k === 'lobby' || ph.k === 'over' || ph.k === 'play') return 0; const people = cast(s).some(p => !p.bot);
  if (ph.k === 'card') return ph.at + (people ? T.card : T.auto); if (ph.k === 'slam') return ph.at + (s.res.some(x => x.trapped) ? T.slam : T.out); if (ph.k === 'count' && !people) return ph.at + T.auto; return ph.at + T[ph.k];
}
function advance(s: State, now: number): boolean {
  const ph = s.phase, v = s.v; if (ph.k === 'lobby' || ph.k === 'over') return false;
  if (ph.k === 'play') {
    const r = s.r!, from = secs(s, s.seen), t = secs(s, now), n = Math.max(1, Math.min(200, Math.ceil((t - from) / 0.06))); s.seen = now;
    for (let k = 1; k <= n; k++) if (tick(s, r, from + ((t - from) * k) / n, (t - from) / n)) { settle(s, now); return true; }
    if (now - s.told >= 110) { s.told = now; s.v++; } return s.v !== v;
  }
  if (s.vault) return vaultStep(s, now, secs(s, now)) || s.v !== v;
  if (ph.k !== 'slam') { const p = cast(s).filter(q => !q.bot && q.online), rd = p.length > 0 && p.every(q => s.ready.includes(q.rid)) && now > ph.at + T.sec; if (now < deadline(s) && !rd) return false; } else if (now < deadline(s)) return false;
  switch (ph.k) {
    case 'intro': s.r = deal(s); to(s, 'card', now); break;
    case 'card': to(s, 'play', now); break;
    case 'slam': to(s, 'count', now); break;
    default: if (s.n + 1 >= s.plan.length) openVault(s, now); else { s.n++; s.r = deal(s); to(s, 'card', now); }
  }
  return true;
}

// ---------- what each screen may see ----------
/** who gets which award: the best match first, everybody one, none twice */
export function awards(s: State): number[] {
  const ps = cast(s), out = ps.map(() => -1), l: [number, number, number][] = []; ps.forEach((p, i) => AWARDS.forEach((a, k) => { const m = Math.max(...ps.map(q => a.score(q.sum))); l.push([m > 0 ? a.score(p.sum) / m + (a.score(p.sum) === m ? 0.5 : 0) + Math.min(1, m) * 0.2 : 0, i, k]); }));
  l.sort((a, b) => b[0] - a[0]).forEach(([, i, k]) => { if (out[i] < 0 && !out.includes(k)) out[i] = k; }); return out;
}
export function viewFor(s: State, rid: string | null): View {
  const ps = cast(s), ph = s.phase, r = s.r, q = s.vault, over = ph.k === 'over', aw = over ? awards(s) : [], done = ph.k === 'slam' || ph.k === 'count', me = rid ? ps.findIndex(p => p.rid === rid) : -1, shown = ph.k !== 'stake';
  const v: View = {
    game: 'lastout', v: s.v, settings: s.settings, phase: ph, until: deadline(s), sec: T.sec, n: s.n, total: s.plan.length || Number(s.settings.rooms), room: s.plan[s.n] || '',
    players: ps.map((p, i) => ({ rid: p.rid, name: p.name, bot: p.bot, level: p.level, online: p.online, icon: p.icon, side: p.side, pts: ph.k === 'slam' ? p.pts - p.got : p.pts, got: ph.k === 'slam' ? 0 : p.got, award: over ? aw[i] : -1 })),
    teams: teams(s) ? TEAMS.map((name, k) => ({ name, pts: ps.filter(p => p.side === k).reduce((a, p) => a + p.pts - (ph.k === 'slam' ? p.got : 0), 0) })) : [],
    r: r ? { room: r.room, seed: r.seed, out: r.out, x: r.x.map(two), y: r.y.map(two), on: r.on, reach: r.reach, prizes: r.prizes, taken: r.room === 'lift' ? r.taken : 0, signs: r.signs.slice(done ? 0 : -3).map(x => ({ ...x, by: done ? x.by : -1 })), hurt: r.hurt, said: r.said } : null,
    res: ph.k === 'count' ? s.res : ph.k === 'slam' ? s.res.map(x => ({ ...x, haul: 0, least: false, fee: 0, got: 0 })) : [],
    vault: q ? { stake: shown ? q.stake : q.stake.map(x => (x < 0 ? -1 : 0)), in: q.in, win: q.win, chosen: q.pick.map(x => x !== null), who: q.who, box: q.box, boxes: q.boxes, traps: over ? q.traps : [], opened: q.opened, end: q.end, lost: q.lost } : null,
    ready: s.ready.map(x => s.order.indexOf(x)),
  };
  if (me >= 0 && rid) v.you = { rid, me, haul: r ? r.haul[me] : 0, gens: r ? r.gens[me] : [], warn: !!r && ph.k === 'play' && !r.shut && r.warn[me] > 0 && r.c >= r.warn[me], whisper: r ? r.whispers[me] : null, frights: r ? r.frights[me] : 0, owed: ps[me].owed, stake: q ? q.stake[me] : -1, pick: q ? q.pick[me] : null };
  return v;
}
export const wallsOf = (v: View, t: number) => (v.r && v.r.room === 'lift' ? squeeze(t, v.r.taken, v.players.length) : 0);

export const RULES: GameRules<State, View> = {
  id: 'lastout', dir: 'lastout/', title: 'Last One Out', tagline: 'Grab what you dare. Get out before the door slams.', maxPlayers: 8, levels: LEVELS,
  botNames: ['Lady Ash', 'Mr Mould', 'Nurse Grim', 'Old Tom', 'Miss Webb', 'Dr Crypt', 'Cook', 'The Twins'],
  settings: [
    { key: 'teams', label: 'Play', opts: [{ name: 'Solo', small: 'Everyone for themselves', v: 0 }, { name: 'Teams', small: 'Bats v Rats', v: 1 }] },
    { key: 'rooms', label: 'Rooms', opts: [{ name: 'Three', small: 'About 10 minutes', v: 3 }, { name: 'Five', small: 'About 15 minutes', v: 5 }] },
    { key: 'scares', label: 'Scares', opts: [{ name: 'Gentle', small: 'No faces', v: 0 }, { name: 'Spooky', small: 'Things in the dark', v: 1 }, { name: 'Terrifying', small: 'Sudden loud frights', v: 2 }] },
  ],
  newGame, seated, canStart, start, act, advance, viewFor,
  wake(s, now) { if ('at' in s.phase) { const gone = Math.max(0, now - s.seen); if (s.phase.k === 'play') { s.phase.at += gone; s.seen = now; } else if (s.phase.k !== 'over') s.phase.at = now; } },
  speedUp(by) { for (const k of Object.keys(T) as (keyof typeof T)[]) T[k] /= by; },
};
