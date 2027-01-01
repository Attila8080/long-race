// Knock It Off!: the rules round the fight. Who is who, one arena after another, points, and what each screen is told. No DOM.
// The fight (world.ts) is worked out on the host alone. On a TV it is stepped each time the picture is drawn and each time a button arrives, so nothing waits for the clock.
import type { GameRules, PartyState, Seat, SettingValue } from '../party/types';
import { perHead } from '../party/fair';
import { readPad, type PadButton } from '../party/pad';
import { ARENAS } from './arena';
import { WHO } from './cast';
import { think, forget } from './brain';
import { DT, hear, letGo, newFighter, newWorld, playing, slabs, step, type Event, type World } from './world';

export interface Player extends Seat { who: number; side: number; help: boolean; pts: number; won: number; kos: number; falls: number; /** the arena just finished */ got: number; place: number; knocks: number }
export type Phase = { k: 'lobby' } | { k: 'intro' | 'fight' | 'result' | 'over'; at: number };
export interface State extends PartyState { game: 'knock'; players: Record<string, Player>; phase: Phase; round: number; arenas: string[]; w: World | null; /** the host's time the fight has been worked out to */ ran: number; seed: number }
export interface PubPlayer { rid: string; name: string; bot: boolean; level: number; online: boolean; who: number; side: number; help: boolean; pts: number; won: number; kos: number; falls: number; got: number; place: number; knocks: number; lives: number }
export interface View { game: 'knock'; v: number; settings: Record<string, SettingValue>; phase: Phase; players: PubPlayer[]; arena: string; round: number; rounds: number; until: number }

export const T = { intro: 5200, result: 9000, sec: 1000 };
export const LEVELS = ['Gentle', 'Handy', 'Fierce'];
export const SIDES = ['Tinsel', 'Holly'];
const SECS = 150;
const own = (o: object, k: unknown): k is string => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
export const everyone = (s: State) => Object.keys(s.players).map(k => s.players[k]).sort((a, b) => a.joined - b.joined);
export const BUTTONS: PadButton[] = [{ id: 'jump', label: 'Jump', colour: '#2f9e63', main: true }, { id: 'hit', label: 'Hit', colour: '#d9433d' }, { id: 'trick', label: 'Trick', colour: '#8a55d6' }, { id: 'guard', label: 'Guard', colour: '#2f86c9' }];
const teams = (s: { settings: Record<string, SettingValue> }) => s.settings.sides === 'teams';
const shuffle = <X>(a: X[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function to(s: State, p: Phase) { s.phase = p; s.v++; }

// ---------- the lobby ----------
function newGame(prev?: State): State {
  const s: State = { game: 'knock', v: 1, players: {}, settings: { sides: 'solo', lives: 3, rounds: 3, arena: 'tour', items: true }, phase: { k: 'lobby' }, round: 0, arenas: [], w: null, ran: 0, seed: Math.floor(Math.random() * 1e9) };
  if (prev) { s.settings = { ...prev.settings }; everyone(prev).filter(p => p.bot || p.online).forEach(p => { s.players[p.rid] = { ...p, pts: 0, won: 0, kos: 0, falls: 0, got: 0, place: 0, knocks: 0 }; }); } return s;
}
function freeWho(s: State, from: number, d: number, me: string) { const used = everyone(s).filter(p => p.rid !== me).map(p => p.who), n = WHO.length; for (let i = 0; i < n; i++) { const k = (from + d * i + n * n) % n; if (!used.includes(k)) return k; } return (from + n) % n; }
const smaller = (s: State, me: string) => { const c = [0, 0]; everyone(s).forEach(p => { if (p.rid !== me) c[p.side]++; }); return c[1] < c[0] ? 1 : 0; };
function seated(s: State, rid: string) { Object.assign(s.players[rid], { who: 0, side: 0, help: false, pts: 0, won: 0, kos: 0, falls: 0, got: 0, place: 0, knocks: 0 }); s.players[rid].who = freeWho(s, Math.floor(Math.random() * WHO.length), 1, rid); s.players[rid].side = smaller(s, rid); }
function canStart(s: State) { const l = everyone(s); if (l.length < 2) return l.length ? 'Add somebody to fight' : 'Waiting for players'; if (teams(s) && new Set(l.map(p => p.side)).size < 2) return 'Both sides need somebody'; return ''; }
function start(s: State, now: number) { everyone(s).forEach(p => { p.pts = p.won = p.kos = p.falls = p.got = p.place = p.knocks = 0; }); const all = shuffle(ARENAS.map(a => a.id)); s.arenas = s.settings.arena === 'tour' ? Array.from({ length: +s.settings.rounds }, (_, i) => all[i % all.length]) : Array(+s.settings.rounds).fill(s.settings.arena); s.round = 0; set(s, now); }
/** everybody into place for the next arena */
function set(s: State, now: number) {
  forget(); const l = shuffle(everyone(s)), size = [0, 0]; l.forEach(p => size[p.side]++); const most = Math.max(...size) * +s.settings.lives;
  if (teams(s)) l.sort((a, b) => a.side - b.side); // the smaller side gets the difference in lives, one at a time
  const dealt = [0, 0], f = l.map(p => { let lives = +s.settings.lives; if (teams(s)) { const n = size[p.side], k = dealt[p.side]++; lives = Math.floor(most / n) + (k < most % n ? 1 : 0); } return newFighter(p.rid, p.who, p.side, lives, p.help); });
  if (teams(s)) f.sort((a, b) => dealtAt(a.rid) - dealtAt(b.rid)); function dealtAt(r: string) { const i = l.findIndex(p => p.rid === r), side = l[i].side, n = l.slice(0, i).filter(p => p.side === side).length; return n * 2 + side; }
  s.w = newWorld(s.arenas[s.round], f, SECS, !!s.settings.items, teams(s), s.seed + s.round * 77); s.ran = now; to(s, { k: 'intro', at: now });
}

// ---------- the fight ----------
let live: State | null = null;
/** work the fight out up to now. The TV's picture calls this too */
export function run(s: State, now: number) {
  if (s.phase.k !== 'fight' || !s.w || s.w.done) { s.ran = now; return; }
  const w = s.w, most = Math.max(18, Math.ceil((80 / T.sec) * 60)); let n = Math.floor((now - s.ran) / T.sec / DT + 1e-6); if (n <= 0) return; if (n > most) { s.ran = now - most * DT * T.sec; n = most; } s.ran += n * DT * T.sec; // after a long gap the fight just carries on
  const falls = w.f.reduce((a, f) => a + f.falls, 0);
  for (let i = 0; i < n && !w.done; i++) { for (const f of w.f) { const p = s.players[f.rid]; if (!p) continue; if (p.bot) think(w, f, p.level); else if (!p.online && now - p.offAt > 2500) think(w, f, 0); } step(w); }
  if (w.done || w.f.reduce((a, f) => a + f.falls, 0) !== falls) s.v++;
}
/** the fight as this very page is working it out, up to the moment. Null on a phone or TV that only watches */
export function fight(now: number): World | null { if (!live || !live.w || live.phase.k === 'lobby') return null; run(live, now); return live.w; }

function act(s: State, rid: string, a: any, now: number) {
  if (!own(s.players, rid)) return; const p = s.players[rid], ph = s.phase; live = s;
  if (a.k === 'pad') { if (ph.k !== 'fight' && ph.k !== 'intro') return; const m = readPad(a, 4), f = s.w && s.w.f.find(q => q.rid === rid); if (!m || !f) return; run(s, now); hear(f, m); return; }
  if (a.k === 'help') { p.help = !!a.on; const f = s.w && s.w.f.find(q => q.rid === rid); if (f) f.help = p.help; s.v++; return; }
  const change = ph.k === 'lobby' || (ph.k === 'result' && s.round + 1 < s.arenas.length);
  if (a.k === 'who' && change) { p.who = a.to !== undefined ? (Number.isInteger(a.to) && a.to >= 0 && a.to < WHO.length ? a.to : p.who) : freeWho(s, p.who + (a.d === -1 ? -1 : 1), a.d === -1 ? -1 : 1, rid); s.v++; }
  if (a.k === 'side' && ph.k === 'lobby' && (a.to === 0 || a.to === 1)) { p.side = a.to; s.v++; }
}
export const PRIZE = [5, 3, 1];
function finish(s: State, now: number) {
  const w = s.w!; const left = w.f.filter(playing), win = left[0] || w.f.slice().sort((a, b) => a.place - b.place)[0]; left.forEach(f => { f.place = 1; });
  if (teams(s)) { const n = w.f.filter(f => f.side === win.side).length, each = perHead(4, n, w.f.length - n); for (const f of w.f) f.place = f.side === win.side ? 1 : 2; for (const f of w.f) { const p = s.players[f.rid]; if (p) p.got = f.kos + (f.side === win.side ? each : 0); } }
  else for (const f of w.f) { const p = s.players[f.rid]; if (p) p.got = f.kos + (PRIZE[f.place - 1] || 0); }
  for (const f of w.f) { const p = s.players[f.rid]; if (!p) continue; p.pts += p.got; p.kos += f.kos; p.falls += f.falls; p.knocks = f.kos; p.place = f.place; if (f.place === 1) p.won++; } to(s, { k: 'result', at: now });
}
function deadline(s: State) { const p = s.phase; return p.k === 'intro' ? p.at + T.intro : p.k === 'result' ? p.at + T.result : 0; }
let ended = 0;
function advance(s: State, now: number) {
  live = s; const was = s.v, due = deadline(s);
  if (s.phase.k === 'fight') { run(s, now); if (s.w) for (const f of s.w.f) { const p = s.players[f.rid]; if (p && !p.bot && !p.online && f.seen) letGo(f); } if (s.w && s.w.done) { if (!ended) ended = now; else if (now - ended > 1.8 * T.sec) { ended = 0; finish(s, now); } } else ended = 0; }
  else if (due && now >= due) { if (s.phase.k === 'intro') { ended = 0; s.ran = now; to(s, { k: 'fight', at: now }); } else if (s.round + 1 < s.arenas.length) { s.round++; set(s, now); } else to(s, { k: 'over', at: now }); }
  return s.v !== was;
}

export function viewFor(s: State, _rid: string | null): View {
  const f = s.w ? s.w.f : [];
  return { game: 'knock', v: s.v, settings: s.settings, phase: s.phase, players: everyone(s).map(p => { const q = f.find(x => x.rid === p.rid); return { rid: p.rid, name: p.name, bot: p.bot, level: p.level, online: p.online, who: p.who, side: p.side, help: p.help, pts: p.pts, won: p.won, kos: p.kos, falls: p.falls, got: p.got, place: p.place, knocks: p.knocks, lives: q ? q.lives : 0 }; }), arena: s.arenas[s.round] || 'mantel', round: s.round, rounds: s.arenas.length || +s.settings.rounds, until: deadline(s) };
}

// ---------- the picture of a moment: what the TV draws, and what is sent to the phones when there is no TV ----------
export interface Fig { rid: string; who: number; side: number; x: number; y: number; vx: number; vy: number; face: number; wob: number; lives: number; pose: string; pt: number; inv: boolean; guard: number; dizzy: boolean; has: string; bird: boolean; gone: boolean; wind: number; load: number }
export interface Shown { t: number; left: number; sudden: boolean; done: boolean; tip: number; figs: Fig[]; shots: { k: string; x: number; y: number; vx: number; t: number }[]; gifts: { k: string; x: number; y: number }[]; ev: Event[] }
const POSES = ['stand', 'run', 'air', 'stun', 'dizzy', 'guard', 'dodge', 'hang', 'wind', 'tired'];
const n0 = Math.round, n2 = (x: number) => Math.round(x * 100) / 100;
export function shown(w: World): Shown {
  return { t: w.t, left: w.left, sudden: w.sudden, done: w.done, tip: w.tip, ev: w.ev, shots: w.shots.map(s => ({ k: s.k, x: s.x, y: s.y, vx: s.vx, t: s.t })), gifts: w.gifts.map(g => ({ k: g.k, x: g.x, y: g.y })),
    figs: w.f.map(f => { const pose = f.stun > 0 ? 'stun' : f.dizzy > 0 ? 'dizzy' : f.dodge > 0 ? 'dodge' : f.hang >= 0 ? 'hang' : f.move ? f.move : f.wind > 0 ? 'wind' : f.guarding ? 'guard' : f.on < 0 ? (f.tired > 0 ? 'tired' : 'air') : Math.abs(f.vx) > 60 ? 'run' : 'stand'; return { rid: f.rid, who: f.who, side: f.side, x: f.x, y: f.y, vx: f.vx, vy: f.vy, face: f.face, wob: f.wob, lives: f.lives, pose, pt: f.move ? f.mt : 0, inv: f.inv > 0, guard: f.guard, dizzy: f.dizzy > 0, has: f.has, bird: f.bird, gone: f.back > 0 || (!playing(f) && !f.bird), wind: f.wind, load: f.reload }; }) };
}
/** as few letters as will do */
export function pack(w: World) { const q = shown(w); return { t: n2(q.t), l: n0(q.left), s: (q.sudden ? 1 : 0) + (q.done ? 2 : 0), p: n0(q.tip), e: q.ev.slice(-8).map(e => [e.n, e.k, e.x, e.y, e.a, e.b, e.z]), f: q.figs.map(f => [f.rid, f.who, f.side, n0(f.x), n0(f.y), n0(f.vx), n0(f.vy), f.face, n0(f.wob), f.lives, POSES.includes(f.pose) ? POSES.indexOf(f.pose) : f.pose, n2(f.pt), (f.inv ? 1 : 0) + (f.dizzy ? 2 : 0) + (f.bird ? 4 : 0) + (f.gone ? 8 : 0), n0(f.guard), f.has, n2(f.wind), n0(f.load)]), h: q.shots.map(s => [s.k, n0(s.x), n0(s.y), n0(s.vx), n2(s.t)]), g: q.gifts.map(g => [g.k, n0(g.x), n0(g.y)]) }; }
export type Packed = ReturnType<typeof pack>;
export function unpack(d: any): Shown | null {
  try { return { t: d.t, left: d.l, sudden: !!(d.s & 1), done: !!(d.s & 2), tip: d.p, ev: d.e.map((e: any) => ({ n: e[0], k: e[1], x: e[2], y: e[3], a: e[4], b: e[5], z: e[6] })), shots: d.h.map((s: any) => ({ k: s[0], x: s[1], y: s[2], vx: s[3], t: s[4] })), gifts: d.g.map((g: any) => ({ k: g[0], x: g[1], y: g[2] })),
    figs: d.f.map((f: any) => ({ rid: f[0], who: f[1], side: f[2], x: f[3], y: f[4], vx: f[5], vy: f[6], face: f[7], wob: f[8], lives: f[9], pose: typeof f[10] === 'number' ? POSES[f[10]] : f[10], pt: f[11], inv: !!(f[12] & 1), dizzy: !!(f[12] & 2), bird: !!(f[12] & 4), gone: !!(f[12] & 8), guard: f[13], has: f[14], wind: f[15], load: f[16] })) }; } catch { return null; }
}
export { slabs };

export const RULES: GameRules<State, View> = {
  id: 'knock', dir: 'knock/', title: 'Knock It Off!', tagline: 'The ornaments are fighting again.', maxPlayers: 8, levels: LEVELS,
  botNames: ['Chip', 'Wobbly Bob', 'Dusty', 'Lady Glaze', 'Clatter', 'Tarnish', 'Crackle', 'Topple'],
  settings: [
    { key: 'sides', label: 'Who fights', opts: [{ name: 'Everyone', small: 'Each for themselves', v: 'solo' }, { name: 'Two teams', small: 'Tinsel v Holly', v: 'teams' }] },
    { key: 'lives', label: 'Lives', opts: [{ name: 'Two', small: 'Quick', v: 2 }, { name: 'Three', v: 3 }, { name: 'Five', small: 'Long', v: 5 }] },
    { key: 'rounds', label: 'Fights', opts: [{ name: 'One', v: 1 }, { name: 'Three', v: 3 }, { name: 'Five', v: 5 }] },
    { key: 'arena', label: 'Where', opts: [{ name: 'Tour', small: 'Somewhere new each time', v: 'tour' }, ...ARENAS.map(a => ({ name: { mantel: 'Shelf', train: 'Train', tree: 'Tree', scales: 'Scales' }[a.id] || a.name, small: a.what, v: a.id }))] },
    { key: 'items', label: 'Presents', opts: [{ name: 'On', small: 'Pies, canes, crackers', v: true }, { name: 'Off', v: false }] },
  ],
  solo: { set: { sides: 'solo', rounds: 1 }, bots: 3 }, newGame, seated, start, act, advance, viewFor, canStart,
  pad: s => (!s.w || (s.phase.k !== 'fight' && s.phase.k !== 'intro') ? null : { key: 'fight' + s.round, buttons: BUTTONS, soon: s.phase.k === 'intro' }),
  padPick: (s, rid, b) => (b === 'x' ? (teams(s) ? { k: 'side', to: 1 - s.players[rid].side } : null) : { k: 'who', d: b === 'left' ? -1 : 1 }),
  padWords: s => [['LB RB', 'Ornament'], ...(teams(s) && s.phase.k === 'lobby' ? [['X', 'Swap sides'] as [string, string]] : [])],
  live: (s, now) => { if (!s.w || (s.phase.k !== 'fight' && s.phase.k !== 'intro')) return null; run(s, now); return pack(s.w); }, liveRate: 14,
  wake: (s, now) => { if ('at' in s.phase) s.phase.at = now; s.ran = now; ended = 0; if (s.w) s.w.f.forEach(letGo); },
  speedUp: by => { (Object.keys(T) as (keyof typeof T)[]).forEach(k => { T[k] = Math.max(1, Math.round(T[k] / by)); }); },
};
