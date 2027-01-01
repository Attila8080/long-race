// Woolly Jumpers: the rules. A running and jumping race through up to six worlds, for 1 to 8. No DOM.
// With a TV, the host works out everybody's jumper from what their gamepads say, and one camera follows the front: whoever is left behind floats up in a bubble.
// With no TV, each phone works out its own jumper, so that it answers at once, and only speaks when its player changes what they are pressing. It says where the
// jumper is as it does so; the host plays on from there by the same rules, and so knows where everybody is without being told all the time.
import type { GameRules, PartyState, Seat, SettingValue } from '../party/types';
import { perHead } from '../party/fair';
import { pressed, readPad, type PadButton, type PadMsg } from '../party/pad';
import { WORLDS, cell, idx, present, type Power, type World } from './world';
import { ballAt, ballHits, body, live as fresh, step, type Body, type Input, type Live, type Other, type Out } from './sim';
import { mind, think, type Mind } from './brain';

export interface Player extends Seat { icon: number; team: number; pts: number; /** in this world: points, wool, buttons, beasts, bubbles */ got: Tally; home: number; won: number; b: Body; i: Input; pad: PadMsg | null; m: Mind; /** its phone works its own jumper out (no TV) */ own: boolean; heard: number; elf: boolean }
export interface Tally { pts: number; wool: number; gold: number; bops: number; pops: number; saves: number }
export type Phase = { k: 'lobby' } | { k: 'intro' | 'play' | 'result' | 'over'; at: number };
/** something that happened, for eyes and ears. n goes up by one each time */
export interface Ev { n: number; k: 'take' | 'open' | 'item' | 'got' | 'bop' | 'boss' | 'lost' | 'bubble' | 'throw' | 'splat' | 'home' | 'lamp' | 'late' | 'begin' | 'full' | 'jump' | 'land' | 'twirl' | 'spring' | 'slam' | 'pop' | 'head' | 'air'; r: string; i: number; x: number; y: number }
export interface State extends PartyState { game: 'woolly'; players: Record<string, Player>; phase: Phase; order: string[]; /** which stop of the tour */ stop: number; w: Live; cam: number; end: number; lamp: number; evs: Ev[]; ev: number; /** how far the world's clock has been played, in ms */ done: number; stars: number[]; mark: number }
export interface PubPlayer { rid: string; name: string; bot: boolean; level: number; online: boolean; icon: number; team: number; pts: number; got: Tally; home: number; won: number; elf: boolean }
export interface View {
  game: 'woolly'; v: number; settings: Record<string, SettingValue>; phase: Phase; players: PubPlayer[]; world: number; stop: number; stops: number[]; until: number; begin: number; teams: [string, string] | null; stars: number[]; need: number[];
  /** the whole of the world, when somebody has to draw it from this */ w?: Live; b?: Record<string, number[]>; you?: { rid: string; pw: string; bub: boolean };
}
/** what goes to phones with no TV, many times a second: everybody's place, and what has just happened */
export interface Snap { a: number; t: number; c: number; p: (number | string)[][]; e: Ev[]; o: number[] }

export const T = { intro: 6000, tail: 35000, most: 240000, result: 13000 };
let speed = 1;
export const LEVELS = ['Tangled', 'Tidy', 'Nimble'];
export const PTS = { wool: 10, gold: 100, bop: 20, boss: 100, save: 30, bubble: 20 };
export const HOME = [150, 120, 100, 80, 60, 50, 40, 30];
export const SIDES: Record<string, [string, string]> = { teams: ['Reds', 'Greens'], gb: ['Girls', 'Boys'], ak: ['Grown-ups', 'Kids'] };
const TOURS: Record<string, number[]> = { short: [0, 5], medium: [0, 1, 3, 5], long: [0, 1, 2, 3, 4, 5] };
export const CAST_N = 12;
const own = (o: object, k: unknown): k is string => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
export const everyone = (s: State) => Object.keys(s.players).map(k => s.players[k]).sort((a, b) => a.joined - b.joined);
export const runners = (s: State) => s.order.map(r => s.players[r]).filter(p => !!p);
export const tour = (s: { settings: Record<string, SettingValue> }) => TOURS[String(s.settings.tour)] || TOURS.medium;
export const worldOf = (s: State): World => WORLDS[tour(s)[Math.min(s.stop, tour(s).length - 1)]];
export const BUTTONS: PadButton[] = [{ id: 'jump', label: 'Jump', colour: '#e0443a', main: true }, { id: 'act', label: 'Twirl', colour: '#3f7fd0' }];
const sides = (s: State) => SIDES[String(s.settings.mode)] || null;
/** seconds on the world's clock: it starts when the intro is over */
export const clockAt = (at: number, now: number) => ((now - at) * speed) / 1000;
const begins = (s: State) => (s.phase.k === 'intro' ? s.phase.at + T.intro : s.phase.k === 'play' ? s.phase.at : 0);
function to(s: State, p: Phase) { s.phase = p; s.v++; }
function ev(s: State, k: Ev['k'], r: string, i: number, x: number, y: number) { s.ev++; s.evs.push({ n: s.ev, k, r, i, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 }); if (s.evs.length > 40) s.evs.splice(0, s.evs.length - 40); }
const blank = (): Tally => ({ pts: 0, wool: 0, gold: 0, bops: 0, pops: 0, saves: 0 }), rest = (): Input => ({ x: 0, j: false, a: false, jn: 0, an: 0 });

// ---------- the lobby ----------
function newGame(prev?: State): State {
  const s: State = { game: 'woolly', v: 1, players: {}, settings: { mode: 'solo', tour: 'medium', ease: 'normal' }, phase: { k: 'lobby' }, order: [], stop: 0, w: fresh(), cam: 0, end: 0, lamp: 0, evs: [], ev: 0, done: 0, stars: [], mark: 0 };
  if (prev) { s.settings = { ...prev.settings }; everyone(prev).filter(p => p.bot || p.online).forEach(p => { s.players[p.rid] = { ...p, pts: 0, won: 0, got: blank(), home: 0, b: body(2, 9), i: rest(), pad: null, m: mind(), own: false, elf: false }; }); } return s;
}
function freeIcon(s: State, from: number, me: string) { const used = everyone(s).filter(p => p.rid !== me).map(p => p.icon); for (let i = 0; i < CAST_N; i++) if (used.indexOf((from + i) % CAST_N) < 0) return (from + i) % CAST_N; return 0; }
function seated(s: State, rid: string) { const l = everyone(s).filter(p => p.rid !== rid), a = l.filter(p => p.team === 0).length; Object.assign(s.players[rid], { icon: freeIcon(s, 0, rid), team: a * 2 > l.length ? 1 : a * 2 < l.length ? 0 : 0, pts: 0, won: 0, got: blank(), home: 0, b: body(2, 9), i: rest(), pad: null, m: mind(), own: false, heard: 0, elf: false }); }
function canStart(s: State) { const l = everyone(s); if (!l.length) return 'Waiting for players'; if (sides(s) && (l.every(p => p.team === 0) || l.every(p => p.team === 1))) return 'Both sides need a player'; return ''; }
function start(s: State, now: number) { s.order = everyone(s).map(p => p.rid); s.stop = 0; s.stars = []; everyone(s).forEach(p => { p.pts = p.won = 0; p.elf = false; }); line(s, now); }
function line(s: State, now: number) {
  const L = worldOf(s); s.w = fresh(); s.cam = 0; s.end = 0; s.lamp = L.start.x; s.evs = []; s.done = 0;
  runners(s).forEach((p, i) => { p.got = blank(); p.home = 0; p.b = body(L.start.x + 0.6 + (runners(s).length - 1 - i) * 0.85, L.start.y); p.b.jn = p.i.jn; p.b.an = p.i.an; p.m = mind(); p.m.jn = p.i.jn; p.m.an = p.i.an; }); to(s, { k: 'intro', at: now });
}

// ---------- points ----------
function give(s: State, p: Player, n: number) { p.got.pts = Math.max(0, p.got.pts + n); if (!s.mark) s.mark = 1; }
/** in "All together", the wool, buttons and beasts the whole crew has between them, and what each star takes */
export const crew = (s: State) => runners(s).reduce((a, p) => a + p.got.wool + p.got.gold * 10 + p.got.bops * 2, 0);
const NEED = [0.3, 0.55, 0.8]; export const needs = (L: World) => NEED.map(k => Math.round((L.wool + L.buttons * 10 + L.foes.length * 0.8) * k));

// ---------- the world's answers to what a jumper does ----------
let S: State, P: Player, t = 0; const gentle = () => S.settings.ease === 'gentle';
/** the camera is shared, on a TV: nobody's phone is working its own jumper out */
export const shared = (s: State) => !runners(s).some(p => p.own && !p.bot && !p.elf);
const OUT: Out = {
  take(i, c) { if (S.w.taken[i]) return; S.w.taken[i] = 1; if (c === 'P') P.got.gold++; else P.got.wool++; give(S, P, c === 'P' ? PTS.gold : PTS.wool); at('take', i); },
  bump(i, c) { if (c === 'X') { S.w.open[i] = t; at('open', i); return; } S.w.open[i] = t; if (c === 'B') { P.got.wool += 5; give(S, P, PTS.wool * 5); } else S.w.item[i] = 1; at('open', i); },
  item(i, p: Power) { delete S.w.item[i]; S.w.open[i] = t; P.b.pw = p; P.b.air = 0; soon(); at('got', i); },
  stomp(i) { if (S.w.dead[i] !== undefined) return; S.w.dead[i] = t; P.got.bops++; give(S, P, PTS.bop); at('bop', i); },
  boss() { const b = S.w.boss; if (!b || b.hp <= 0) return; b.hp--; b.hit = b.t = t; give(S, P, PTS.boss); at('boss', b.hp); soon(); },
  hurt(how) { if (!P.own || P.bot || P.elf) harm(how); },
  throwIt() { throwOne(); }, fin() { S.mark = 2; at('home', 0); },
  lamp(x) { if (x > S.lamp) { S.lamp = x; ev(S, 'lamp', P.rid, x, x + 0.5, P.b.y); } },
  noise(k) { if (!P.own || P.bot || P.elf) ev(S, k, P.rid, 0, P.b.x, P.b.y); },
};
const at = (k: Ev['k'], i: number) => ev(S, k, P.rid, i, P.b.x, P.b.y);
function throwOne() { S.w.balls.push({ n: S.ev + 1, x: P.b.x + P.b.f * 0.4, y: P.b.y - 0.65, d: P.b.f, t, by: P.rid }); if (S.w.balls.length > 24) S.w.balls.shift(); at('throw', S.ev + 1); }
/** tell the phones: at once when there is a TV, since each hears only of itself. With no TV the live picture has said it already, and the scores can wait */
function soon() { if (shared(S)) S.v++; else if (!S.mark) S.mark = 1; }
function harm(how: 'foe' | 'pit') {
  const b = P.b; if (how === 'foe' && (b.pw || gentle())) { if (b.pw) { b.pw = ''; soon(); } b.inv = t + 2.2; at('lost', 0); return; }
  bubble(); if (!gentle()) give(S, P, -PTS.bubble);
}
function bubble() { const b = P.b; b.pw = ''; b.bub = t; b.vx = b.vy = 0; b.slam = false; b.lift = -1; b.y = Math.min(b.y, 14); P.got.pops++; at('bubble', 0); soon(); }

// ---------- playing ----------
const DT = 1 / 60, WIDE = 1920 / 72;
function tick(s: State) {
  const L = worldOf(s), l = runners(s), all = shared(s); S = s; t = s.done / 1000;
  const spots: Other[] = l.map(p => ({ x: p.b.x, y: p.b.y, vy: p.b.vy, ok: p.b.bub < 0 && !p.b.fin }));
  if (L.boss && !s.w.boss && l.some(p => p.b.x > L.boss![0] + 4 && p.b.bub < 0)) { const hp = 3 + Math.floor(l.length / 3); s.w.boss = { t, hp, most: hp, hit: -9 }; P = l[0]; at('begin', 0); }
  l.forEach((p, i) => { P = p; const was = p.b.bub, auto = p.bot || p.elf; if (auto) { const lv = p.bot ? p.level : 1; if (!p.b.fin) p.i = think(L, s.w, p.b, p.m, t, lv, Math.random); }
    // people whose friends are next to them in a bubble let them out
    step(L, s.w, p.b, p.i, t, DT, OUT, spots.filter((_, k) => k !== i), gentle(), all ? s.cam : -1);
    if (was >= 0 && p.b.bub < 0) { soon(); const near = l.filter((q, k) => k !== i && spots[k].ok && Math.abs(q.b.x - p.b.x) < 1 && Math.abs(q.b.y - p.b.y) < 1.4)[0]; if (near) { near.got.saves++; give(s, near, PTS.save); } }
    if (p.b.fin && !p.home) arrive(s, p); });
  for (let k = s.w.balls.length - 1; k >= 0; k--) { const b = s.w.balls[k], h = ballHits(L, s.w, b, t); if (h === null) continue; s.w.balls.splice(k, 1); const p = s.players[b.by] || l[0]; P = p; const [x, y] = ballAt(b, t); if (h === 'boss') OUT.boss(); else if (typeof h === 'number') OUT.stomp(h); ev(s, 'splat', p.rid, b.n, x, y); }
  for (const k of Object.keys(s.w.open)) { const i = +k, c = cell(L, i % L.w, Math.floor(i / L.w)); if (c !== 'B' && present(c) && !s.w.item[i] && t - s.w.open[i] > 7) { delete s.w.open[i]; ev(s, 'full', '', i, 0, 0); } }
  if (all) camera(s, L, l);
}
/** one picture for everyone: it goes with the front, and never backwards by much */
function camera(s: State, L: World, l: Player[]) {
  const out = l.filter(p => !p.b.fin && p.b.bub < 0), lead = out.length ? Math.max(...out.map(p => p.b.x)) : l.some(p => p.b.fin) ? L.finish : s.cam + WIDE * 0.45, back = out.length ? Math.min(...out.map(p => p.b.x)) : lead;
  let want = lead - WIDE * (lead - back > WIDE * 0.5 ? 0.72 : 0.5); if (L.boss && s.w.boss && s.w.boss.hp > 0 && lead > L.boss[0]) want = L.boss[0] - 0.3;
  want = Math.max(0, Math.min(L.w - WIDE, want)); const d = want - s.cam; s.cam += Math.max(-9 * DT, Math.min(15 * DT, d * 4.5 * DT));
  for (const p of out) if (p.b.x < s.cam - 0.9) { P = p; p.b.x = s.cam + 1; p.b.y = Math.min(p.b.y, 8); bubble(); at('late', 0); }
}
function arrive(s: State, p: Player) {
  const n = runners(s).filter(q => q.home).length, tm = sides(s); p.home = Math.max(1, Math.round(p.b.fin * 1000)); const l = runners(s), mine = l.filter(q => q.team === p.team).length;
  give(s, p, s.settings.mode === 'all' ? 60 : tm ? perHead(HOME[n], mine, l.length - mine, 10) : HOME[n]); if (!s.end) s.end = wall; s.v++;
}
/** the host's time, as last heard */
let wall = 0;
/** play the world on to now. The TV calls this for every picture, so that a press shows on the very next one */
export function catchUp(s: State, now: number) {
  wall = now; if (s.phase.k !== 'play') return; const goal = clockAt(s.phase.at, now) * 1000; if (goal - s.done > 1000 * Math.max(1, speed)) { if (s.done > 0) { const skip = (goal - s.done - 100) / speed; s.phase.at += skip; if (s.end) s.end += skip; } } let n = 0; const g = Math.min(goal, clockAt(s.phase.at, now) * 1000);
  while (s.done + 1000 / 60 <= g && n++ < 400) { tick(s); s.done += 1000 / 60; }
}
let cur: State | null = null, tvAt = -1e9;
/** the game this very page is hosting, for its TV to draw from. Asking says that there is one */
export function here(now: number): State | null { if (!cur || cur.phase.k === 'lobby') return null; tvAt = Date.now(); catchUp(cur, now); return cur; }

const num = (x: unknown, a: number, b: number): x is number => typeof x === 'number' && isFinite(x) && x >= a && x <= b;
function act(s: State, rid: string, a: any, now: number) {
  if (!own(s.players, rid)) return; const p = s.players[rid]; cur = s;
  if (s.phase.k === 'lobby') { if (a.k === 'icon') { p.icon = freeIcon(s, p.icon + 1, rid); s.v++; } else if (a.k === 'team' && sides(s)) { p.team = 1 - p.team; s.v++; } else if (a.k === 'pad') { const m = readPad(a, 2); if (m) p.pad = m; } return; }
  if (s.order.indexOf(rid) < 0) return; const m = readPad(a.k === 'me' ? a.i : a, 2); if (!m) return; catchUp(s, now); const o = p.pad, gap = Math.max(0, now - p.heard); p.pad = m; p.heard = now; if (p.elf) { p.elf = false; p.i = { ...p.i }; }
  p.i = { x: m.x, j: !!(m.b & 1), a: !!(m.b & 2), jn: p.i.jn + (o ? pressed(m.n[0], o.n[0]) : m.b & 1 ? 1 : 0), an: p.i.an + (o ? pressed(m.n[1], o.n[1]) : m.b & 2 ? 1 : 0) };
  if (a.k !== 'me') { if (p.own) { p.own = false; s.v++; } return; } if (!p.own) { p.own = true; s.v++; }
  // a phone's own jumper: where it is, and what it has done that only it can know
  const ph = s.phase, q = a.b, L = worldOf(s); if (ph.k !== 'play' || a.at !== s.stop || p.b.fin || !Array.isArray(q) || q.length !== 5 || !num(q[0], 0, L.w) || !num(q[1], -14, 20) || !num(q[2], -30, 30) || !num(q[3], -40, 40) || !num(q[4], -1, 1)) return;
  S = s; P = p; t = s.done / 1000; const b = p.b; if (q[0] - b.x < 12 + gap * 0.012) { b.x = q[0]; b.y = q[1]; b.vx = q[2]; b.vy = q[3]; b.f = q[4] < 0 ? -1 : 1; if (b.vy) b.g = false; }
  b.jn = p.i.jn; b.an = p.i.an; b.up = p.i.j && b.vy < 0;
  if (Array.isArray(a.e)) for (const e of a.e.slice(0, 8)) { if (!Array.isArray(e)) continue; const i = e[1]; switch (e[0]) {
    case 'hurt': if (b.bub < 0 && (t > b.inv - 1.2 || i === 'pit')) harm(i === 'pit' ? 'pit' : 'foe'); break;
    case 'pop': if (b.bub >= 0) { b.bub = -1; b.inv = t + 2; soon(); } break;
    case 'take': if (num(i, 0, L.w * 15) && i % 1 === 0) { const c = cell(L, i % L.w, Math.floor(i / L.w)); if ((c === 'o' || c === 'P') && near(b, L, i)) OUT.take(i, c); } break;
    case 'bump': if (num(i, 0, L.w * 15) && i % 1 === 0 && s.w.open[i] === undefined) { const c = cell(L, i % L.w, Math.floor(i / L.w)); if ((c === 'X' || present(c)) && near(b, L, i)) OUT.bump(i, c); } break;
    case 'item': if (num(i, 0, L.w * 15) && s.w.item[i] && near(b, L, i)) { const c = cell(L, i % L.w, Math.floor(i / L.w)); OUT.item(i, ({ 1: 'deer', 2: 'robin', 3: 'snow', 4: 'pud' } as Record<string, Power>)[c]); } break;
    case 'stomp': if (num(i, 0, L.foes.length - 1) && Math.abs(L.foes[i].x - b.x) < 12) OUT.stomp(i); break;
    case 'boss': if (s.w.boss && t - s.w.boss.hit > 0.8) OUT.boss(); break;
    case 'throw': if (b.pw === 'snow') throwOne(); break;
    case 'fin': if (b.x > L.finish - 3) { b.x = Math.max(b.x, L.finish + 0.6); b.fin = Math.max(0.01, t); OUT.fin(); arrive(s, p); } break;
  } }
}
const near = (b: Body, L: World, i: number) => Math.abs((i % L.w) + 0.5 - b.x) < 6 && Math.abs(Math.floor(i / L.w) - b.y) < 9;

function deadline(s: State) { const ph = s.phase; switch (ph.k) { case 'intro': return ph.at + T.intro; case 'play': return Math.min(ph.at + T.most, s.end ? s.end + T.tail : Infinity); case 'result': return ph.at + T.result; default: return 0; } }
let markAt = 0;
function advance(s: State, now: number): boolean {
  cur = s; const was = s.v, due = deadline(s); if (!due) return false;
  if (s.phase.k === 'play') {
    for (const p of runners(s)) if (!p.bot && !p.online && !p.elf && now - p.offAt > 3000) { p.elf = true; p.m = mind(); p.m.jn = p.i.jn; p.m.an = p.i.an; if (p.b.bub < 0 && p.b.y > 14) { p.b.bub = s.done / 1000; } s.v++; } else if (p.elf && p.online) { p.elf = false; s.v++; }
    catchUp(s, now);
    // points change all the time; the phones hear once a second, and with no TV, where each is sent the whole world, every other second
    if (s.mark && (s.mark > 1 || now - markAt > (shared(s) ? 1000 : 2000))) { s.mark = 0; markAt = now; s.v++; }
    if (now >= deadline(s) || runners(s).every(p => p.b.fin)) { if (now < deadline(s) && runners(s).some(p => p.b.fin > s.done / 1000 - 1.2)) return s.v !== was; finish(s, now); }
  } else if (now >= due) { if (s.phase.k === 'intro') { to(s, { k: 'play', at: due }); s.done = 0; } else if (s.phase.k === 'result') { if (s.stop + 1 < tour(s).length) { s.stop++; line(s, now); } else to(s, { k: 'over', at: now }); } }
  return s.v !== was;
}
function finish(s: State, now: number) {
  const c = crew(s), n = needs(worldOf(s)); s.stars[s.stop] = n.filter(x => c >= x).length; const top = Math.max(...runners(s).map(p => p.got.pts)); runners(s).forEach(p => { p.pts += p.got.pts; if (p.got.pts === top && top > 0) p.won++; }); to(s, { k: 'result', at: now });
}

const r2 = (x: number) => Math.round(x * 100) / 100;
/** a jumper in a few numbers */
export const pack = (b: Body): number[] => [r2(b.x), r2(b.y), r2(b.vx), r2(b.vy), b.f, (b.g ? 1 : 0) | (b.bub >= 0 ? 2 : 0) | (b.fin ? 4 : 0) | (b.slam ? 8 : 0) | (['', 'deer', 'robin', 'snow', 'pud'].indexOf(b.pw) << 4), r2(b.inv), r2(b.tw)];
/** with no TV, a view has the whole world in it, which is never the same twice. So one is made each time there is news (s.v), and stands until the next */
let kept: { s: State; v: number; k: string; to: Record<string, View> } | null = null;
export function viewFor(s: State, rid: string | null): View {
  if (s.phase.k !== 'play' || shared(s)) return look(s, rid); const k = s.phase.at + '|' + s.stop; if (!kept || kept.s !== s || kept.v !== s.v || kept.k !== k) kept = { s, v: s.v, k, to: Object.create(null) }; const to = kept.to, r = rid === null ? '*' : rid; if (!to[r]) to[r] = JSON.parse(JSON.stringify(look(s, rid))); return to[r];
}
function look(s: State, rid: string | null): View {
  const st = tour(s), lob = s.phase.k === 'lobby', play = s.phase.k === 'play' || s.phase.k === 'intro', L = worldOf(s), alone = !lob && (runners(s).some(p => p.own) || (Date.now() - tvAt > 3000 && rid === null)), list = lob ? everyone(s) : runners(s);
  // while the TV has the scores, a phone is told its own, so that it isn't sent something every time anybody picks up some wool
  const quiet = play && rid !== null && !alone;
  const out: View = { game: 'woolly', v: s.v, settings: s.settings, phase: s.phase, players: list.map(p => ({ rid: p.rid, name: p.name, bot: p.bot, level: p.level, online: p.online, icon: p.icon, team: p.team, pts: p.pts, got: quiet && p.rid !== rid ? blank() : p.got, home: quiet && p.rid !== rid ? 0 : p.home, won: p.won, elf: p.elf })), world: st[Math.min(s.stop, st.length - 1)], stop: s.stop, stops: st, until: s.phase.k === 'play' && !s.end ? 0 : deadline(s), begin: begins(s), teams: sides(s), stars: s.stars, need: needs(L) };
  if (play && !quiet) { out.w = { ...s.w, balls: [] }; out.b = {}; for (const p of list) out.b[p.rid] = pack(p.b); }
  if (rid !== null && own(s.players, rid) && !lob) out.you = { rid, pw: s.players[rid].b.pw, bub: s.players[rid].b.bub >= 0 }; return out;
}
function snap(s: State, now: number): Snap | null {
  if (s.phase.k !== 'play') return null; catchUp(s, now); const b = s.w.boss;
  return { a: s.stop, t: Math.round(s.done), c: shared(s) ? r2(s.cam) : -1, p: runners(s).map(p => pack(p.b)), e: s.evs.filter(e => e.n > s.ev - 14 && ['jump', 'land', 'head', 'twirl', 'air'].indexOf(e.k) < 0), o: b ? [r2(b.t), b.hp, b.most, r2(b.hit)] : [] };
}

export const RULES: GameRules<State, View> = {
  id: 'woolly', dir: 'woolly/', title: 'Woolly Jumpers', tagline: 'Run. Jump. Mind the moths.', maxPlayers: 8, levels: LEVELS,
  botNames: ['Purl Jam', 'Knit Wit', 'Bobble Hattie', 'Cable Guy', 'Dropped Stitch', 'Merino Mo', 'Yarn Solo', 'Cardi Bee'],
  settings: [
    { key: 'mode', label: 'Sides', opts: [{ name: 'Solo', small: 'Most points wins', v: 'solo' }, { name: 'Reds v greens', small: 'Pick on your phone', v: 'teams' }, { name: 'Girls v boys', v: 'gb' }, { name: 'Adults v kids', v: 'ak' }, { name: 'All together', small: 'Win stars as one crew', v: 'all' }] },
    { key: 'tour', label: 'Worlds', opts: [{ name: 'Two', small: 'About 4 minutes', v: 'short' }, { name: 'Four', small: 'About 8 minutes', v: 'medium' }, { name: 'All six', small: 'About 12 minutes', v: 'long' }] },
    { key: 'ease', label: 'How hard', opts: [{ name: 'Gentle', small: 'Beasts only bump you', v: 'gentle' }, { name: 'Normal', small: 'Mind the moths', v: 'normal' }] },
  ],
  solo: { set: { mode: 'solo', tour: 'short' } }, newGame, seated, start, act, advance, viewFor, canStart,
  pad: s => (s.phase.k !== 'play' && s.phase.k !== 'intro' ? null : { key: 'world' + s.stop, buttons: BUTTONS, notches: 2, soon: s.phase.k === 'intro' }),
  padPick: (s, _rid, b) => (s.phase.k !== 'lobby' ? null : b === 'x' ? (sides(s) ? { k: 'team' } : null) : { k: 'icon' }),
  padWords: s => (s.phase.k !== 'lobby' ? [] : [['LB RB', 'Jumper'], ...(sides(s) ? [['X', 'Swap sides'] as [string, string]] : [])]),
  live: snap, liveRate: 8,
  wake: (s, now) => { cur = s; const ph = s.phase; if (ph.k === 'play') { const at = now - s.done / speed; if (s.end) s.end += at - ph.at; ph.at = at; } else if ('at' in ph) ph.at = now; },
  speedUp: by => { speed = by; (Object.keys(T) as (keyof typeof T)[]).forEach(k => { T[k] = Math.max(1, Math.round(T[k] / by)); }); },
};
export { idx };
