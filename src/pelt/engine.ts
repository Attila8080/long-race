// Full Pelt!: the rules round the running. Who is who, one zone after another, points, and what each screen is told. No DOM.
// With a TV the phones are gamepads, and the TV works everybody's run out (run, here). With no TV each phone works its own runner out, so it answers at once, and tells
// the host where it has got to when its player presses something, or once a second. The host runs on from there by the same rules, and sends everybody's place round.
import type { GameRules, PartyState, Seat, SettingValue } from '../party/types';
import { perHead } from '../party/fair';
import { pressed, readPad, type PadButton, type PadMsg } from '../party/pad';
import { mind, think, danger, type Mind } from './brain';
import { WHO } from './cast';
import { DT, fierce, points, runner, step, type Input, type News, type Runner, type World } from './sim';
import { NAMES, zones } from './zones';
import type { Zone } from './track';

export interface Player extends Seat { who: number; side: number; help: boolean; pts: number; won: number; r: Runner; i: Input; pad: PadMsg | null; m: Mind; /** this phone works its own runner out */ own: boolean; elf: boolean; /** when it last said where it was */ heard: number; /** the zone just run */ got: number; place: number; time: number; bells: number; gold: number }
export type Phase = { k: 'lobby' } | { k: 'intro' | 'run' | 'result' | 'over'; at: number };
export interface State extends PartyState { game: 'pelt'; players: Record<string, Player>; phase: Phase; stop: number; w: { /** seconds left */ left: number } | null; /** steps worked out so far */ n: number; ev: number; evs: Ev[]; first: number; best: Record<string, { t: number; who: string }> }
export interface Ev { n: number; k: News | 'gust'; r: string; x: number; y: number; z: number }
export interface PubPlayer { rid: string; name: string; bot: boolean; level: number; online: boolean; who: number; side: number; help: boolean; pts: number; won: number; got: number; place: number; time: number; bells: number; gold: number; own: boolean }
export interface View { game: 'pelt'; v: number; settings: Record<string, SettingValue>; phase: Phase; players: PubPlayer[]; zone: number; stop: number; stops: number[]; until: number; begin: number; ending: boolean; sides: [string, string] | null; best: Record<string, { t: number; who: string }>; you?: { rid: string; r?: number[] } }

export const T = { intro: 6000, result: 12000 };
let speed = 1;
export const LEVELS = ['Trotting', 'Quick', 'Flat out'], MOST = 170, TAIL = 30;
export const PLACE = [100, 80, 65, 50, 40, 30, 20, 10];
export const SIDES: Record<string, [string, string]> = { teams: ['Reds', 'Greens'], gb: ['Girls', 'Boys'], ak: ['Grown-ups', 'Kids'] };
const own = (o: object, k: unknown): k is string => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
export const everyone = (s: State) => Object.keys(s.players).map(k => s.players[k]).sort((a, b) => a.joined - b.joined);
export const stops = (s: { settings: Record<string, SettingValue> }) => { const a = +s.settings.from || 0; return Array.from({ length: +s.settings.tour || 2 }, (_, i) => (a + i) % 4); };
export const zoneOf = (s: State): Zone => zones()[stops(s)[Math.min(s.stop, stops(s).length - 1)]];
export const BUTTONS: PadButton[] = [{ id: 'jump', label: 'Jump', colour: '#e0443a', main: true }, { id: 'roll', label: 'Roll', colour: '#3f7fd0' }];
const sides = (s: State) => SIDES[String(s.settings.mode)] || null;
function to(s: State, p: Phase) { s.phase = p; s.v++; }
const rest = (): Input => ({ x: 0, j: false, r: false, jn: 0, rn: 0 }), clean = () => ({ pts: 0, won: 0, got: 0, place: 0, time: 0, bells: 0, gold: 0, own: false, elf: false, heard: 0 });

// ---------- the lobby ----------
function newGame(prev?: State): State {
  const s: State = { game: 'pelt', v: 1, players: {}, settings: { mode: 'solo', tour: 2, from: 0, gusts: true }, phase: { k: 'lobby' }, stop: 0, w: null, n: 0, ev: 0, evs: [], first: 0, best: prev ? prev.best : {} };
  if (prev) { s.settings = { ...prev.settings }; everyone(prev).filter(p => p.bot || p.online).forEach(p => { s.players[p.rid] = { ...p, ...clean(), r: runner(zones()[0]), i: rest(), pad: null, m: mind() }; }); } return s;
}
function freeWho(s: State, from: number, d: number, me: string) { const used = everyone(s).filter(p => p.rid !== me).map(p => p.who), n = WHO.length; for (let i = 0; i < n; i++) { const k = (from + d * i + n * n) % n; if (used.indexOf(k) < 0) return k; } return 0; }
function seated(s: State, rid: string) { const l = everyone(s).filter(p => p.rid !== rid), a = l.filter(p => p.side === 0).length; Object.assign(s.players[rid], { ...clean(), who: freeWho(s, 0, 1, rid), side: a * 2 > l.length ? 1 : 0, help: false, r: runner(zones()[0]), i: rest(), pad: null, m: mind() }); }
function canStart(s: State) { const l = everyone(s); if (!l.length) return 'Waiting for players'; if (sides(s) && new Set(l.map(p => p.side)).size < 2) return 'Both sides need a player'; return ''; }
function start(s: State, now: number) { everyone(s).forEach(p => Object.assign(p, clean())); s.stop = 0; line(s, now); }
function line(s: State, now: number) {
  const z = zoneOf(s); everyone(s).forEach(p => { p.r = runner(z); p.r.jn = p.i.jn; p.r.rn = p.i.rn; p.m = mind(1 + Math.floor(Math.random() * 2e9)); p.m.jn = p.i.jn; p.m.rn = p.i.rn; p.got = p.place = p.time = p.bells = p.gold = 0; p.r.tr = -1; p.heard = now; if (!p.bot) p.m.jn = 0; });
  s.w = { left: MOST }; s.n = 0; s.evs = []; s.first = 0; to(s, { k: 'intro', at: now });
}

// ---------- the running ----------
let S: State, P: Player;
const OUT: World = {
  say(k, x, y, z) { if (k === 'fin') home(S, P); if (P.own && !P.bot && !P.elf) return; say(S, k, P.rid, x, y, z); },
  gust() { blow(S, P); },
};
function say(s: State, k: Ev['k'], r: string, x: number, y: number, z: number) { s.evs.push({ n: ++s.ev, k, r, x: Math.round(x), y: Math.round(y), z }); if (s.evs.length > 60) s.evs.splice(0, s.evs.length - 60); }
/** a gust of wind for whoever is in front (or, from the front, for whoever is next) */
function blow(s: State, p: Player) {
  if (!s.settings.gusts) { p.r.shoes = 60 * 6; return; } const tm = sides(s), l = everyone(s).filter(q => q !== p && !q.r.fin && (!tm || q.side !== p.side)).sort((a, b) => b.r.x - a.r.x), q = l[0]; if (!q || q.r.shield) { if (q) { q.r.shield = false; } p.r.shoes = 60 * 6; return; }
  q.r.slow = 150; say(s, 'gust', q.rid, q.r.x, q.r.y, WHO.length); }
function home(s: State, p: Player) { if (p.time) return; p.time = Math.round((p.r.fin / 60) * 100) / 100; if (!s.first) { s.first = p.r.fin; if (s.w) s.w.left = Math.min(s.w.left, TAIL); } s.v++; }
/** the helping hand: it jumps for you when you haven't */
export const aid = (z: Zone, r: Runner, i: Input, n: number, st: { hold: number; jn: number }): Input => { if (st.hold > 0) { st.hold--; return { ...i, j: true, jn: i.jn + st.jn }; } if (r.tr >= 0 && !r.ball && danger(z, r, n)) { st.hold = 28; st.jn++; return { ...i, j: true, jn: i.jn + st.jn }; } return { ...i, jn: i.jn + st.jn }; };
function tick(s: State) {
  const z = zoneOf(s); S = s; for (const p of everyone(s)) { P = p; const auto = p.bot || p.elf; if (auto) p.i = think(z, p.r, p.m, s.n, p.bot ? p.level : 1); step(z, p.r, auto || !p.help || p.own ? p.i : aid(z, p.r, p.i, s.n, p.m), s.n, WHO[p.who].trick, p.help, OUT); }
  s.n++; if (s.w && s.w.left > 0) s.w.left = Math.max(0, s.w.left - DT);
}
/** run on to now. The TV asks for every picture and every press, so nothing waits for the host's clock */
export function run(s: State, now: number) {
  if (s.phase.k !== 'run') return; const goal = Math.floor((((now - s.phase.at) * speed) / 1000) * 60); if (goal - s.n > 60 * Math.max(1, speed)) s.phase.at += ((goal - s.n - 6) / 60 / speed) * 1000; const g = Math.min(goal, s.n + 60 * Math.max(1, speed)); while (s.n < g && s.w!.left > 0) tick(s);
}
/** the step it should be at, for a phone working its own runner out */
export const stepAt = (begin: number, now: number) => Math.floor(((now - begin) * speed * 60) / 1000);
let cur: State | null = null;
/** the game this very page is hosting, up to the moment, for its TV to draw from */
export function here(now: number): State | null { if (!cur || cur.phase.k === 'lobby' || !cur.w) return null; run(cur, now); return cur; }

const num = (x: unknown, a: number, b: number): x is number => typeof x === 'number' && isFinite(x) && x >= a && x <= b, r1 = (x: number) => Math.round(x * 10) / 10, r3 = (x: number) => Math.round(x * 1000) / 1000;
/** a runner in a few numbers. The last few are only for picking a run up again */
export const pack = (r: Runner): number[] => [r1(r.x), r1(r.y), r1(r.vx), r1(r.vy), r1(r.g), r3(r.a), (r.f > 0 ? 1 : 0) | (r.ball ? 2 : 0) | (r.wind >= 0 ? 4 : 0) | (r.tr >= 0 ? 8 : 0) | (r.hurt ? 16 : 0) | (r.inv ? 32 : 0) | (r.shield ? 64 : 0) | (r.slow ? 128 : 0) | (r.lost ? 256 : 0) | (r.fin ? 512 : 0) | (r.tk === 2 ? 1024 : 0) | (r.shoes ? 2048 : 0) | (r.magnet ? 4096 : 0) | (r.gun ? 8192 : 0), r.bells, r.gold, r.tr, r1(r.s), r.hp, r.boss, r.sp, r1(r.fin)];
/** put those numbers back into a runner, if they could be true */
export function unpack(z: Zone, r: Runner, q: any): boolean {
  if (!Array.isArray(q) || q.length !== 15 || !num(q[0], -500, z.end + 5000) || !num(q[1], -9000, 12000) || ![2, 3, 4].every(i => num(q[i], -80, 80)) || !num(q[5], -7, 7) || !num(q[6], 0, 16383) || !num(q[7], 0, 999) || !num(q[8], 0, z.things.length) || !num(q[9], -1, z.tracks.length - 1) || q[9] % 1 || !num(q[10], 0, q[9] < 0 ? 1e6 : z.tracks[q[9]].len) || !num(q[11], 0, 9) || !num(q[12], 0, 1e5) || !num(q[13], 0, z.safe.length - 1) || q[13] % 1 || !num(q[14], 0, 1e5)) return false; const b = q[6];
  r.x = q[0]; r.y = q[1]; r.vx = q[2]; r.vy = q[3]; r.g = q[4]; r.a = q[5]; r.f = b & 1 ? 1 : -1; r.ball = !!(b & 2); r.wind = b & 4 ? Math.max(0, r.wind) : -1; r.tr = b & 8 ? q[9] : -1; r.s = q[10]; r.hurt = b & 16 ? Math.max(1, r.hurt) : 0; r.inv = b & 32 ? Math.max(8, r.inv) : 0; r.shield = !!(b & 64); r.slow = b & 128 ? Math.max(20, r.slow) : 0; r.lost = b & 256 ? Math.max(2, r.lost) : 0; r.tk = b & 1024 ? 2 : r.tk; r.shoes = b & 2048 ? Math.max(20, r.shoes) : 0; r.magnet = b & 4096 ? Math.max(20, r.magnet) : 0; r.gun = b & 8192 ? Math.max(2, r.gun) : 0; if (r.gun && r.gi < 0) r.gun = 0; r.bells = Math.floor(q[7]); r.gold = Math.floor(q[8]); r.hp = q[11]; r.boss = q[12]; r.sp = q[13]; return true;
}
function heard(p: Player, m: PadMsg) { const o = p.pad; p.pad = m; p.i = { x: m.x > 0.3 ? 1 : m.x < -0.3 ? -1 : 0, j: !!(m.b & 1), r: !!(m.b & 2), jn: p.i.jn + (o ? pressed(m.n[0], o.n[0]) : m.b & 1), rn: p.i.rn + (o ? pressed(m.n[1], o.n[1]) : (m.b >> 1) & 1) }; }
function act(s: State, rid: string, a: any, now: number) {
  if (!own(s.players, rid)) return; const p = s.players[rid], ph = s.phase; cur = s;
  if (a.k === 'help') { p.help = !!a.on; s.v++; return; }
  if (a.k === 'who' && (ph.k === 'lobby' || ph.k === 'result')) { p.who = freeWho(s, p.who + (a.d === -1 ? -1 : 1), a.d === -1 ? -1 : 1, rid); s.v++; return; }
  if (a.k === 'side') { if (ph.k === 'lobby' && (a.to === 0 || a.to === 1)) { p.side = a.to; s.v++; } return; }
  if (ph.k !== 'intro' && ph.k !== 'run') return; const m = readPad(a.k === 'me' ? a.i : a, 2); if (!m) return; if (ph.k === 'run') run(s, now); heard(p, m); if (p.elf) { p.elf = false; s.v++; }
  if (a.k !== 'me') { if (p.own) { p.own = false; s.v++; } return; } if (!p.own) { p.own = true; s.v++; }
  if (ph.k !== 'run' || a.at !== s.stop || p.r.fin) return; const z = zoneOf(s), t = { ...p.r }; if (!unpack(z, t, a.b)) return; const claim = a.b[14], late = Math.max(0, now - p.heard);
  // it may not have got further than anything can go since it was last heard of
  if (t.x - p.r.x > 1500 + late * 3.2 || t.gold > z.things.filter(q => q.k === 'gold').length || t.bells > p.r.bells + 60 + late * 0.05) return; Object.assign(p.r, t); p.heard = now; p.r.jn = p.i.jn; p.r.rn = p.i.rn;
  if (claim && p.r.x > z.finish - 60 && Math.abs(claim - s.n) < 240) { p.r.fin = Math.max(1, Math.min(claim, s.n + 30)); home(s, p); }
  if (a.gust === 1) { S = s; blow(s, p); }
}

function deadline(s: State) { const p = s.phase; return p.k === 'intro' ? p.at + T.intro : p.k === 'result' ? p.at + T.result : 0; }
function advance(s: State, now: number) {
  cur = s; const was = s.v, due = deadline(s);
  if (s.phase.k === 'run') {
    for (const p of everyone(s)) if (!p.bot && !p.online && !p.elf && now - p.offAt > 3000) { p.elf = true; p.m.jn = p.r.jn; p.m.rn = p.r.rn; s.v++; } else if (p.elf && p.online) { p.elf = false; p.m.jn = 0; p.i.jn = p.r.jn; p.i.rn = p.r.rn; s.v++; }
    run(s, now); const l = everyone(s); if (s.w!.left <= 0 || (l.every(p => p.r.fin) && l.every(p => s.n - p.r.fin > 70))) finish(s, now);
  } else if (due && now >= due) { if (s.phase.k === 'intro') { s.n = 0; to(s, { k: 'run', at: now }); } else if (s.stop + 1 < stops(s).length) { s.stop++; line(s, now); } else to(s, { k: 'over', at: now }); }
  return s.v !== was;
}
function finish(s: State, now: number) {
  const z = zoneOf(s), l = everyone(s), tm = sides(s), order = l.slice().sort((a, b) => (a.time || 1e6 - a.r.x / 1e3) - (b.time || 1e6 - b.r.x / 1e3));
  order.forEach((p, i) => { p.place = p.time ? i + 1 : 0; p.bells = p.r.bells; p.gold = p.r.gold; const mine = l.filter(q => q.side === p.side).length; const n = p.time ? PLACE[i] : 5; p.got = (tm ? perHead(n, mine, l.length - mine, 5) : n) + points(p.r); p.pts += p.got; });
  const top = Math.max(...l.map(p => p.got)); l.forEach(p => { if (p.got === top) p.won++; }); const f = order[0]; if (f && f.time && !f.bot && !f.help && (!s.best[z.id] || f.time < s.best[z.id].t)) s.best[z.id] = { t: f.time, who: f.name }; to(s, { k: 'result', at: now });
}

export function viewFor(s: State, rid: string | null): View {
  const st = stops(s), k = s.phase.k, on = k === 'run' || k === 'intro';
  const out: View = { game: 'pelt', v: s.v, settings: s.settings, phase: s.phase, players: everyone(s).map(p => ({ rid: p.rid, name: p.name, bot: p.bot, level: p.level, online: p.online, who: p.who, side: p.side, help: p.help, pts: p.pts, won: p.won, got: p.got, place: p.place, time: p.time, bells: p.bells, gold: p.gold, own: p.own })), zone: st[Math.min(s.stop, st.length - 1)], stop: s.stop, stops: st, until: k === 'run' ? (s.first ? s.phase.at + ((s.first / 60 + TAIL) * 1000) / speed : 0) : deadline(s), begin: k === 'intro' ? s.phase.at + T.intro : k === 'run' ? s.phase.at : 0, ending: !!s.first, sides: sides(s), best: s.best };
  if (rid !== null && own(s.players, rid)) { out.you = { rid }; const p = s.players[rid]; if (on && p.own) out.you.r = kept(s, p); } return out;
}
/** where a phone that has just been reloaded can pick its own run up. Made again only when there is other news, so that it isn't news itself */
let keep: { v: number; s: State | null; m: Record<string, number[]> } = { v: -1, s: null, m: {} };
function kept(s: State, p: Player) { if (keep.v !== s.v || keep.s !== s) keep = { v: s.v, s, m: {} }; return keep.m[p.rid] || (keep.m[p.rid] = pack(p.r)); }
/** everybody's place, many times a second, for phones with no TV and for a TV that watches a phone's game */
export interface Snap { a: number; n: number; l: number; p: Record<string, number[]>; e: Ev[] }
const LOUD = ['gust', 'fin', 'boss', 'bosshit', 'bossdown', 'gold', 'smash', 'hurt', 'jump', 'spring', 'dash', 'crate', 'gun', 'shot', 'pad', 'bump'];
function snap(s: State, now: number): Snap | null { if (s.phase.k !== 'run' || !s.w) return null; run(s, now); const p: Record<string, number[]> = {}; everyone(s).forEach(q => { p[q.rid] = pack(q.r).slice(0, 13); }); return { a: s.stop, n: s.n, l: Math.ceil(s.w.left), p, e: s.evs.filter(e => LOUD.indexOf(e.k) >= 0).slice(-6) }; }

export const RULES: GameRules<State, View> = {
  id: 'pelt', dir: 'pelt/', title: 'Full Pelt!', tagline: 'Run. Roll. Don’t look down.', maxPlayers: 8, levels: LEVELS,
  botNames: ['Zoomer', 'Tumble', 'Whizz', 'Helter', 'Skelter', 'Dash', 'Nippy', 'Bolt'],
  settings: [
    { key: 'mode', label: 'Sides', opts: [{ name: 'Solo', small: 'Most points wins', v: 'solo' }, { name: 'Reds v greens', small: 'Pick on your phone', v: 'teams' }, { name: 'Girls v boys', v: 'gb' }, { name: 'Adults v kids', v: 'ak' }] },
    { key: 'tour', label: 'Zones', opts: [{ name: 'One', small: 'About 2 minutes', v: 1 }, { name: 'Two', small: 'About 4 minutes', v: 2 }, { name: 'All four', small: 'About 8 minutes', v: 4 }] },
    { key: 'from', label: 'Start at', opts: [{ name: 'Downs', small: 'Hills and loops', v: 0 }, { name: 'Pier', small: 'Cannons', v: 1 }, { name: 'Pass', small: 'Ice', v: 2 }, { name: 'Factory', small: 'The Baroness', v: 3 }] },
    { key: 'gusts', label: 'Gusts of wind', opts: [{ name: 'On', small: 'Slow down the leader', v: true }, { name: 'Off', v: false }] },
  ],
  solo: { set: { mode: 'solo', tour: 1 }, bots: 3 }, newGame, seated, start, act, advance, viewFor, canStart,
  pad: s => (s.phase.k !== 'run' && s.phase.k !== 'intro' ? null : { key: 'zone' + s.stop, buttons: BUTTONS, notches: 1, soon: s.phase.k === 'intro' }),
  padPick: (s, rid, b) => (b === 'x' ? (sides(s) && s.phase.k === 'lobby' ? { k: 'side', to: 1 - s.players[rid].side } : null) : { k: 'who', d: b === 'left' ? -1 : 1 }),
  padWords: s => [['LB RB', 'Runner'], ...(sides(s) && s.phase.k === 'lobby' ? [['X', 'Swap sides'] as [string, string]] : [])],
  live: snap, liveRate: 9,
  wake: (s, now) => { cur = s; const p = s.phase; if (p.k === 'run') p.at = now - (s.n / 60 / speed) * 1000; else if ('at' in p) p.at = now; },
  speedUp: by => { speed = by; (Object.keys(T) as (keyof typeof T)[]).forEach(k => { T[k] = Math.max(1, Math.round(T[k] / by)); }); },
};
export { NAMES, zones, fierce };
