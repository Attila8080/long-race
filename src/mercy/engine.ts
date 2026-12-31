// Snow Mercy: the rules. A snowball shooting gallery for 1 to 8: six worlds of targets on the TV, a blaster on every phone. No DOM.
// A phone says where it is aiming and when it fires; the host decides what was hit, by where everything was at the moment the trigger was pressed, so a slow
// line doesn't cost anyone a hit. Nothing here is secret. While a round is on, a phone beside a TV is told only about its own blaster, to keep the line quiet;
// phones with no TV (see) are told everything, because they draw the game themselves.
import type { GameRules, PartyState, Seat, SettingValue } from '../party/types';
import { perHead } from '../party/fair';
import { WORLDS, bullseye, miss, what, where, world, type Kind, type Target, type World, type WorldId } from './worlds';

export type GunId = 'popper' | 'blizzard' | 'flurry' | 'icicle';
/** r: how wide it hits. dmg: how hard. gap: ms between shots. clip: shots before a reload. load: ms to reload. most: how many it can hit at once. all: shots a round when every one counts */
export interface Gun { name: string; icon: string; line: string; r: number; dmg: number; gap: number; clip: number; load: number; most: number; all: number; bull: number }
export const GUNS: Record<GunId, Gun> = {
  popper: { name: 'Popper', icon: '⚪', line: 'Quick and steady. A good all-rounder', r: 24, dmg: 2, gap: 230, clip: 8, load: 1100, most: 1, all: 44, bull: 2 },
  blizzard: { name: 'Blizzard', icon: '🌨️', line: 'A wide blast. Hits up to three at once', r: 70, dmg: 2, gap: 720, clip: 4, load: 1500, most: 3, all: 22, bull: 1 },
  flurry: { name: 'Flurry', icon: '💨', line: 'Hold the button and it keeps firing', r: 18, dmg: 1, gap: 120, clip: 26, load: 1500, most: 1, all: 130, bull: 2 },
  icicle: { name: 'Icicle', icon: '🧊', line: 'Slow and exact. Bullseyes pay three times', r: 14, dmg: 5, gap: 820, clip: 5, load: 1300, most: 2, all: 24, bull: 3 },
};
export const GUN_IDS = Object.keys(GUNS) as GunId[];
export type PowerId = 'rapid' | 'big' | 'double' | 'freeze';
export const POWERS: Record<PowerId, { name: string; icon: string; secs: number }> = { rapid: { name: 'Rapid fire', icon: '⚡', secs: 8 }, big: { name: 'Giant snowballs', icon: '☃️', secs: 8 }, double: { name: 'Double points', icon: '✨', secs: 10 }, freeze: { name: 'Everything freezes', icon: '❄️', secs: 4 } };
export type Help = 0 | 1 | 2;
/** how much further a shot reaches with help */
const PULL = [0, 26, 70];
export interface Tally { shots: number; hits: number; kills: number; bulls: number; robins: number; best: number; pts: number }
export interface Player extends Seat { icon: number; side: 0 | 1; gun: GunId; help: Help; /** this phone draws the game itself */ see: boolean; pts: number; clip: number; left: number; load: number; next: number; streak: number; power: PowerId | ''; until: number; round: Tally; sum: Tally; /** the last thing that happened to a shot of theirs */ last: { n: number; k: Result; pts: number; t: string }; /** computers */ think: number; eye: number }
export type Result = 'miss' | 'hit' | 'kill' | 'bull' | 'friend' | 'gift' | 'dry' | '';
export interface Shot { n: number; by: string; x: number; y: number; at: number; g: GunId; big: boolean; res: Result; pts: number; /** what it hit, and where that was */ on: { i: number; k: Kind; x: number; y: number; s: number; dead: boolean }[]; t: string }
export type Phase = { k: 'lobby' } | { k: 'intro' | 'play' | 'tally' | 'over'; at: number };
export interface Bite { n: number; k: Kind; x: number; y: number; at: number }
export interface State extends PartyState {
  game: 'mercy'; players: Record<string, Player>; phase: Phase; /** the worlds of this evening, and which one it is */ tour: WorldId[]; stop: number; targets: Target[]; shots: Shot[]; bites: Bite[]; aims: Record<string, [number, number]>;
  spawn: number; bigs: number; ice: { from: number; to: number } | null; /** all together: what is left, and stars won in each world */ hearts: number; stars: number[]; goal: number; got: number; beaten: boolean; count: number;
}
export interface PubPlayer { rid: string; name: string; bot: boolean; level: number; online: boolean; icon: number; side: 0 | 1; gun: GunId; help: Help; pts: number; streak: number; power: PowerId | ''; until: number; round: Tally; sum: Tally }
export interface You { rid: string; clip: number; left: number; load: number; power: PowerId | ''; until: number; streak: number; pts: number; gun: GunId; last: Player['last']; see: boolean }
export interface View { game: 'mercy'; v: number; settings: Record<string, SettingValue>; phase: Phase; players: PubPlayer[]; tour: WorldId[]; stop: number; until: number; targets: Target[]; shots: Shot[]; bites: Bite[]; aims: Record<string, [number, number]>; ice: State['ice']; hearts: number; most: number; stars: number[]; goal: number; got: number; beaten: boolean; you?: You }

export const T = { sec: 1000, intro: 8000, ready: 3000, play: 50000, boss: 70000, tally: 9500 };
export const LEVELS = ['Snowdrift', 'Steady', 'Sharpshooter'];
export const ICONS = ['🦊', '🐻', '🐧', '🦉', '🐸', '🦁', '🐼', '🦄', '🐙', '🐯', '🐨', '🦖'];
export const SIDES = ['Holly', 'Ivy'];
const PACE: Record<string, { life: number; gap: number; alive: number }> = { gentle: { life: 1.5, gap: 1.35, alive: 0.7 }, normal: { life: 1, gap: 1, alive: 1 }, wild: { life: 0.72, gap: 0.68, alive: 1.4 } };
const TOURS: Record<string, WorldId[]> = { all: ['fair', 'zombies', 'aliens', 'west', 'pirates', 'robots'], short: ['fair', 'zombies', 'robots'] };
const own = (o: object, k: unknown): k is string => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const num = (x: unknown): x is number => typeof x === 'number' && isFinite(x);
const everyone = (s: State) => Object.keys(s.players).map(k => s.players[k]).sort((a, b) => a.joined - b.joined);
const active = (s: State) => everyone(s).filter(p => p.bot || p.online);
const none = (): Tally => ({ shots: 0, hits: 0, kills: 0, bulls: 0, robins: 0, best: 0, pts: 0 });
export const teams = (s: { settings: Record<string, SettingValue> }) => s.settings.play === 'teams';
export const together = (s: { settings: Record<string, SettingValue> }) => s.settings.play === 'together';
export const gentle = (s: { settings: Record<string, SettingValue> }) => s.settings.pace === 'gentle';
export const here = (s: { tour: WorldId[]; stop: number }): World => world(s.tour[s.stop] || 'fair');
/** what a run of hits is worth */
export const times = (streak: number) => (streak >= 20 ? 5 : streak >= 13 ? 4 : streak >= 8 ? 3 : streak >= 4 ? 2 : 1);
/** the targets' own clock, which stops while everything is frozen */
export const tick = (v: { ice: State['ice'] }, now: number) => (!v.ice || now < v.ice.from ? now : now < v.ice.to ? v.ice.from : now - (v.ice.to - v.ice.from));
const most = (s: State) => 5 + Math.floor(everyone(s).length / 3);
function to(s: State, p: Phase) { s.phase = p; s.v++; }

// ---------- the lobby ----------
const fresh = (gun: GunId) => ({ pts: 0, clip: GUNS[gun].clip, left: GUNS[gun].all, load: 0, next: 0, streak: 0, power: '' as PowerId | '', until: 0, round: none(), sum: none(), last: { n: 0, k: '' as Result, pts: 0, t: '' }, think: 0, eye: 0 });
function newGame(prev?: State): State {
  const s: State = { game: 'mercy', v: 1, players: {}, settings: { play: 'solo', ammo: 'clip', tour: 'all', pace: 'normal' }, phase: { k: 'lobby' }, tour: [], stop: 0, targets: [], shots: [], bites: [], aims: {}, spawn: 0, bigs: 0, ice: null, hearts: 5, stars: [], goal: 0, got: 0, beaten: false, count: 0 };
  if (prev) { s.settings = { ...prev.settings }; everyone(prev).filter(p => p.bot || p.online).forEach(p => { s.players[p.rid] = { ...p, ...fresh(p.gun) }; }); } return s;
}
function freeIcon(s: State, from: number, me: string) { const used = everyone(s).filter(p => p.rid !== me).map(p => p.icon); for (let i = 0; i < ICONS.length; i++) if (!used.includes((from + i) % ICONS.length)) return (from + i) % ICONS.length; return 0; }
function seated(s: State, rid: string) {
  const l = everyone(s).filter(p => p.rid !== rid), p = s.players[rid], gun: GunId = p.bot ? GUN_IDS[l.length % GUN_IDS.length] : 'popper';
  Object.assign(p, { icon: freeIcon(s, 0, rid), side: l.filter(q => q.side === 0).length > l.filter(q => q.side === 1).length ? 1 : 0, gun, help: p.bot ? 0 : 1, see: false, ...fresh(gun) });
}
function start(s: State, now: number) {
  const t = String(s.settings.tour); s.tour = (TOURS[t] || (WORLDS.some(w => w.id === t) ? [t as WorldId] : TOURS.all)).slice(); s.stop = 0; s.stars = []; everyone(s).forEach(p => Object.assign(p, fresh(p.gun))); arrive(s, now);
}
/** the next world */
function arrive(s: State, now: number) {
  s.targets = []; s.shots = []; s.bites = []; s.ice = null; s.bigs = 0; s.hearts = most(s); s.got = 0; s.beaten = false; s.goal = Math.round((330 + 210 * active(s).length) / 50) * 50;
  everyone(s).forEach(p => { p.round = none(); p.streak = 0; p.power = ''; p.until = 0; p.load = 0; p.next = 0; p.clip = GUNS[p.gun].clip; p.left = GUNS[p.gun].all; p.last = { n: 0, k: '', pts: 0, t: '' }; }); to(s, { k: 'intro', at: now });
}

// ---------- the targets ----------
const rnd = () => Math.random();
const span = (s: State) => (here(s).id === 'robots' ? T.boss : T.play);
function add(s: State, m: ReturnType<World['mix'][number][1]>, now: number) {
  const w = what(m.k), pace = PACE[String(s.settings.pace)] || PACE.normal, n = active(s).length; let hp = w.hp;
  if (hp >= 10) hp = Math.max(4, Math.round(hp * (0.35 + 0.3 * n) * (gentle(s) ? 0.7 : 1))); // big ones are as big as the crowd shooting at them
  s.targets.push({ i: ++s.count, k: m.k, at: now, life: m.k === 'boss' ? 1e9 : m.secs * T.sec * (w.side === 'foe' ? pace.life : 1), hp, max: hp, m: m.m, p: m.p.map(x => Math.round(x * 1000) / 1000) }); s.v++;
}
/** the same place twice at once would look wrong */
const taken = (s: State, m: { m: string; p: number[] }) => m.m === 'pop' && s.targets.some(t => t.m === 'pop' && Math.abs(t.p[0] - m.p[0]) < 170 && Math.abs(t.p[1] - m.p[1]) < 150);
function spawn(s: State, now: number, from: number) {
  const w = here(s), n = active(s).length, pace = PACE[String(s.settings.pace)] || PACE.normal, u = (now - from) / span(s), alive = s.targets.filter(t => t.k !== 'boss').length;
  while (s.bigs < w.big.length && u >= w.big[s.bigs][0]) { const m = w.big[s.bigs++][1](rnd); if (m.m === 'pop') s.targets = s.targets.filter(t => t.m !== 'pop' || Math.abs(t.p[0] - m.p[0]) > 260); add(s, m, now); }
  if (now < s.spawn || u > 0.95) return; const cap = Math.round((3.5 + 1.9 * n) * pace.alive); s.spawn = now + ((1180 * pace.gap) / (0.75 + 0.42 * n)) * (0.7 + rnd() * 0.6) * (T.sec / 1000) * (u > 0.7 ? 0.75 : 1); if (alive >= Math.min(20, cap)) return;
  const sum = w.mix.reduce((a, m) => a + m[0], 0); for (let go = 0; go < 6; go++) { let r = rnd() * sum; const m = (w.mix.find(x => (r -= x[0]) < 0) || w.mix[0])[1](rnd); if (taken(s, m) || (m.k === 'gift' && s.targets.some(t => t.k === 'gift'))) continue; for (let k = 0; k < (m.row || 1); k++) add(s, m, now + k * 900 * pace.life * (T.sec / 1000)); return; }
}

// ---------- shooting ----------
const powered = (p: Player, k: PowerId, now: number) => p.power === k && p.until > now;
function pay(s: State, p: Player, n: number) {
  if (teams(s) && n > 0) { const l = everyone(s), mine = l.filter(q => q.side === p.side).length; n = perHead(n, mine, l.length - mine, 5); }
  const was = p.pts; p.pts = Math.max(0, was + n); p.round.pts += p.pts - was; // nobody owes points, in the round's own sum either
  if (n > 0) s.got += n; return n;
}
function gift(s: State, p: Player, now: number): PowerId {
  const k = (['rapid', 'big', 'double', 'freeze'] as PowerId[])[Math.floor(rnd() * 4)], g = GUNS[p.gun]; if (s.settings.ammo === 'count') p.left += Math.ceil(g.all / 5); p.clip = g.clip; p.load = 0;
  if (k === 'freeze') { if (!s.ice) s.ice = { from: now, to: now + POWERS.freeze.secs * T.sec }; } else { p.power = k; p.until = now + POWERS[k].secs * T.sec; } return k;
}
function reload(s: State, p: Player, now: number) { const g = GUNS[p.gun]; if (s.settings.ammo !== 'clip' || p.load > now || p.clip >= g.clip) return; p.load = now + g.load * (T.sec / 1000); p.clip = g.clip; s.v++; }
/** at: when the trigger was pressed, on the host's clock */
function fire(s: State, p: Player, x: number, y: number, at: number, now: number) {
  if (s.phase.k !== 'play' || s.beaten) return; const g = GUNS[p.gun], rapid = powered(p, 'rapid', now), big = powered(p, 'big', now);
  if (p.load > at) return; if (at < p.next) return;
  if (s.settings.ammo === 'clip' && !rapid) { if (p.clip <= 0) { reload(s, p, now); return; } p.clip--; if (!p.clip) reload(s, p, now); } else if (s.settings.ammo === 'count' && !rapid) { if (p.left <= 0) { p.last = { n: ++s.count, k: 'dry', pts: 0, t: '' }; s.v++; return; } p.left--; }
  p.next = at + g.gap * (rapid ? 0.45 : 0.8) * (T.sec / 1000); s.aims[p.rid] = [x, y]; p.round.shots++;
  const t = tick(s, at), r = g.r * (big ? 2.3 : 1), reach = r + PULL[p.help];
  // nearest to the middle of the shot first, and what is in front before what is behind. Help only ever pulls towards what should be hit
  const l = s.targets.filter(q => q.at <= t && q.at + q.life > t).map(q => { const w = where(q, t); return { q, w, d: miss(q, w, x, y) }; }).filter(o => o.d <= (what(o.q.k).side === 'friend' ? r * 0.4 : reach)).sort((a, b) => (a.d > 0 ? 1 : 0) - (b.d > 0 ? 1 : 0) || (a.q.k === 'boss' ? 1 : 0) - (b.q.k === 'boss' ? 1 : 0) || (a.d > 0 ? a.d - b.d : b.w.y - a.w.y));
  const hits = l.slice(0, big ? Math.max(3, g.most) : g.most), shot: Shot = { n: ++s.count, by: p.rid, x: Math.round(x), y: Math.round(y), at: now, g: p.gun, big, res: 'miss', pts: 0, on: [], t: '' };
  for (const { q, w } of hits) {
    const k = what(q.k), mid = w.y - (k.h * w.s * w.up) / 2; let dead = false;
    if (k.side === 'friend') { if (shot.on.length) continue; dead = true; p.streak = 0; p.round.robins++; shot.res = 'friend'; shot.pts += pay(s, p, k.pts); }
    else if (k.side === 'gift') { dead = true; const w2 = gift(s, p, now); shot.res = 'gift'; shot.t = POWERS[w2].name; shot.pts += pay(s, p, k.pts); }
    else {
      const bull = bullseye(q, w, x, y, t, r) || (g.most > 1 && !!k.bull && miss(q, w, x, y) === 0 && bullseye(q, w, x, y, t, 60)); const dmg = Math.min(q.hp, (q.k === 'boss' ? (bull ? g.dmg * 2 : g.dmg * 0.5) : g.dmg) * (bull && q.k !== 'boss' ? 2 : 1));
      q.hp -= dmg; dead = q.hp <= 0.01; let n = q.max <= 2 ? (dead ? k.pts : 0) : (k.pts * dmg) / q.max + (dead ? k.pts * 0.4 : 0); if (bull && q.k !== 'boss') n *= g.bull; n *= times(p.streak) * (powered(p, 'double', now) ? 2 : 1); n = Math.round(n / 5) * 5; if (dead || n) n = Math.max(5, n);
      if (n) shot.pts += pay(s, p, n); if (shot.res === 'miss' || shot.res === 'hit' || (shot.res === 'kill' && bull)) shot.res = bull ? 'bull' : dead ? 'kill' : 'hit'; if (bull) p.round.bulls++; if (dead) p.round.kills++;
      if (dead && q.k === 'boss') { s.beaten = true; shot.t = 'Beaten!'; }
    }
    shot.on.push({ i: q.i, k: q.k, x: Math.round(w.x), y: Math.round(mid), s: Math.round(w.s * 100) / 100, dead }); if (dead) s.targets = s.targets.filter(z => z !== q);
  }
  if (shot.res === 'miss') p.streak = Math.floor(p.streak * (p.gun === 'flurry' || p.help === 2 ? 0.8 : 0.5)); else if (shot.res !== 'friend') { p.streak++; p.round.hits++; p.round.best = Math.max(p.round.best, p.streak); }
  p.last = { n: shot.n, k: shot.res, pts: shot.pts, t: shot.t }; s.shots = s.shots.filter(z => now - z.at < 1500).concat(shot).slice(-40); s.v++;
}
let aimed = 0;
function act(s: State, rid: string, a: any, now: number) {
  if (!own(s.players, rid)) return; const p = s.players[rid], k = s.phase.k;
  switch (a.k) {
    case 'see': if (p.see !== !!a.on) { p.see = !!a.on; s.v++; } return;
    case 'help': if (a.h === 0 || a.h === 1 || a.h === 2) { p.help = a.h; s.v++; } return;
    case 'gun': if (own(GUNS, a.g) && k !== 'play' && k !== 'over') { p.gun = a.g as GunId; p.clip = GUNS[p.gun].clip; p.left = GUNS[p.gun].all; s.v++; } return;
    case 'icon': if (k === 'lobby') { p.icon = freeIcon(s, p.icon + 1, rid); s.v++; } return;
    case 'side': if (k === 'lobby') { p.side = p.side ? 0 : 1; s.v++; } return;
    case 'aim': case 'fire': {
      if ((k !== 'play' && k !== 'intro') || !num(a.x) || !num(a.y)) return; const x = Math.max(0, Math.min(1920, a.x)), y = Math.max(0, Math.min(1080, a.y));
      if (a.k === 'aim') { s.aims[rid] = [Math.round(x), Math.round(y)]; if (now - aimed > 100) { aimed = now; s.v++; } return; } // a TV on this same page reads aims as they come; anything further away hears ten times a second
      fire(s, p, x, y, num(a.t) ? Math.max(now - 600, Math.min(now, a.t)) : now, now); return;
    }
    case 'load': if (k === 'play') reload(s, p, now); return;
  }
}

// ---------- the computers ----------
function bots(s: State, now: number) {
  if (s.beaten) return;
  for (const p of everyone(s)) {
    if (!p.bot || now < p.think) continue; const lvl = p.level, g = GUNS[p.gun], sec = T.sec / 1000, t = tick(s, now);
    const foes = s.targets.filter(q => what(q.k).side !== 'friend' && t - q.at > 500 * sec && q.at + q.life - t > 100), old = foes.find(q => q.i === p.eye), q = old || foes[Math.floor(rnd() * foes.length)]; if (!q) { p.think = now + 300 * sec; continue; }
    const w = where(q, t), h = what(q.k).h * w.s, z = q.k === 'boss' ? null : what(q.k).bull, high = z && rnd() < [0.1, 0.35, 0.7][lvl], off = [150, 92, 46][lvl] * (rnd() + rnd() - 1) * 1.5, off2 = [150, 92, 46][lvl] * (rnd() + rnd() - 1) * 1.5;
    if (!old) { p.eye = q.i; p.think = now + ([1150, 780, 450][lvl] + rnd() * 400) * sec; s.aims[p.rid] = [w.x + off * 2, w.y - h / 2 + off2 * 2]; s.v++; continue; } // looks, then shoots
    let x = w.x, y = w.y - h * (high ? z![1] : 0.5); if (q.k === 'boss' && rnd() < [0.4, 0.65, 0.85][lvl]) { for (let a = -0.3; a <= 0.3; a += 0.05) for (let b = 0.4; b < 0.85; b += 0.05) if (bullseye(q, w, w.x + a * h, w.y - b * h, t)) { x = w.x + a * h; y = w.y - b * h; } }
    if (s.targets.some(f => what(f.k).side === 'friend' && miss(f, where(f, t), x, y) < 60)) { p.eye = 0; p.think = now + 300 * sec; continue; }
    fire(s, p, x + off, y + off2, now, now); if (rnd() < 0.4) p.eye = 0; p.think = Math.max(p.load, now + (p.gun === 'flurry' ? [420, 280, 170] : [1150, 800, 480].map(x => Math.max(x, g.gap * 1.15)))[lvl] * (0.8 + rnd() * 0.5) * sec);
  }
}

function finish(s: State, now: number) {
  for (const p of everyone(s)) { if (s.settings.ammo === 'count' && p.left > 0 && p.round.hits) { const n = Math.round(((p.left / GUNS[p.gun].all) * 60) / 5) * 5; pay(s, p, n); } const r = p.round as unknown as Record<string, number>, a = p.sum as unknown as Record<string, number>; Object.keys(r).forEach(k => { a[k] = k === 'best' ? Math.max(a[k], r[k]) : a[k] + r[k]; }); }
  if (together(s)) s.stars[s.stop] = !s.hearts ? 0 : 1 + (s.got >= s.goal ? 1 : 0) + (here(s).id === 'robots' ? (s.beaten ? 1 : 0) : s.hearts >= most(s) - 1 ? 1 : 0); s.targets = []; to(s, { k: 'tally', at: now });
}
function deadline(s: State) { const p = s.phase; return p.k === 'intro' ? p.at + T.intro : p.k === 'play' ? p.at + span(s) : p.k === 'tally' ? p.at + T.tally : 0; }
let over = 0;
function advance(s: State, now: number): boolean {
  const was = s.v, due = deadline(s); if (!due) return false;
  if (s.phase.k === 'play') {
    if (s.ice && now >= s.ice.to) { const by = s.ice.to - s.ice.from; s.targets.forEach(t => { t.at += by; }); s.spawn += by; s.ice = null; s.v++; }
    for (const p of everyone(s)) if (p.power && p.until <= now) { p.power = ''; s.v++; }
    const t = tick(s, now), gone = s.targets.filter(q => q.at + q.life <= t);
    if (gone.length) { s.targets = s.targets.filter(q => q.at + q.life > t); s.v++; for (const q of gone) if (what(q.k).bites && !gentle(s)) { const w = where(q, q.at + q.life); s.bites = s.bites.concat({ n: ++s.count, k: q.k, x: Math.round(Math.max(200, Math.min(1720, w.x))), y: 0, at: now }).slice(-4); everyone(s).forEach(p => { p.streak = Math.floor(p.streak / 2); }); if (together(s)) s.hearts = Math.max(0, s.hearts - 1); } }
    if (!s.ice) spawn(s, now, s.phase.at); bots(s, now);
    if (now >= due || (s.beaten && over && now >= over) || (together(s) && !s.hearts)) { over = 0; finish(s, now); } else if (s.beaten && !over) { over = now + 2600 * (T.sec / 1000); s.targets = []; s.v++; }
  } else if (now >= due) {
    if (s.phase.k === 'intro') { s.spawn = now; over = 0; to(s, { k: 'play', at: now }); } else if (s.stop + 1 < s.tour.length) { s.stop++; arrive(s, now); } else to(s, { k: 'over', at: now });
  } return s.v !== was;
}

export function viewFor(s: State, rid: string | null): View {
  const me = rid !== null && own(s.players, rid) ? s.players[rid] : null, busy = s.phase.k === 'play', all = !me || me.see || !busy, zero = none();
  const players = everyone(s).map(p => ({ rid: p.rid, name: p.name, bot: p.bot, level: p.level, online: p.online, icon: p.icon, side: p.side, gun: p.gun, help: p.help, pts: all ? p.pts : 0, streak: all ? p.streak : 0, power: all ? p.power : ('' as const), until: all ? p.until : 0, round: all ? p.round : zero, sum: all ? p.sum : zero }));
  const out: View = { game: 'mercy', v: s.v, settings: s.settings, phase: s.phase, players, tour: s.tour, stop: s.stop, until: deadline(s), targets: all ? s.targets : [], shots: all ? s.shots : [], bites: all ? s.bites : [], aims: me ? {} : s.aims, ice: all ? s.ice : null, hearts: all ? s.hearts : 0, most: most(s), stars: s.stars, goal: s.goal, got: all ? s.got : 0, beaten: s.beaten };
  if (me && s.phase.k !== 'lobby') out.you = { rid: me.rid, clip: me.clip, left: me.left, load: me.load, power: me.power, until: me.until, streak: me.streak, pts: me.pts, gun: me.gun, last: me.last, see: me.see }; return out;
}
/** the sides' points: exactly what their people have */
export const sides = (v: { players: { side: number; pts: number }[] }) => [0, 1].map(k => v.players.filter(p => p.side === k).reduce((a, p) => a + p.pts, 0));

export const RULES: GameRules<State, View> = {
  id: 'mercy', dir: 'mercy/', title: 'Snow Mercy', tagline: 'Aim. Fire. Try not to hit the robin.', maxPlayers: 8, levels: LEVELS,
  botNames: ['Annie Snowkley', 'Sleet Eastwood', 'Robin Hoodie', 'Holly Trigger', 'Buffalo Chill', 'Calamity Rain', 'Billy the Mitt', 'William Teller'],
  settings: [
    { key: 'play', label: 'Play', opts: [{ name: 'Solo', small: 'Everyone for themselves', v: 'solo' }, { name: 'Teams', small: 'Holly v Ivy', v: 'teams' }, { name: 'Together', small: 'One team, shared hearts', v: 'together' }] },
    { key: 'ammo', label: 'Snowballs', opts: [{ name: 'Endless', small: 'Never run out', v: 'endless' }, { name: 'Reload', small: 'Fill up as you go', v: 'clip' }, { name: 'Limited', small: 'Make every one count', v: 'count' }] },
    { key: 'tour', label: 'Worlds', opts: [{ name: 'All six', small: 'About 7 minutes', v: 'all' }, { name: 'Three', small: 'About 4 minutes', v: 'short' }, ...WORLDS.map(w => ({ name: { fair: 'Fairground', zombies: 'Zombies', aliens: 'Aliens', west: 'Wild west', pirates: 'Pirates', robots: 'Robots' }[w.id], v: w.id }))] },
    { key: 'pace', label: 'Pace', opts: [{ name: 'Gentle', small: 'Slower, nothing gets you', v: 'gentle' }, { name: 'Normal', v: 'normal' }, { name: 'Wild', small: 'Fast and crowded', v: 'wild' }] },
  ],
  newGame, seated, start, act, advance, viewFor,
  canStart: s => { const l = everyone(s); return !l.length ? 'Waiting for players' : teams(s) && [0, 1].some(k => !l.some(p => p.side === k)) ? 'Both teams need somebody' : ''; },
  // everything on its way carries on from where it was
  wake: (s, now) => { const ph = s.phase; if (!('at' in ph)) return; if (ph.k !== 'play') { ph.at = now; return; } const last = Math.max(ph.at, ...s.targets.map(t => t.at), ...s.shots.map(z => z.at)), by = now - last; ph.at += by; s.spawn += by; s.ice = null; s.targets.forEach(t => { t.at += by; }); everyone(s).forEach(p => { p.load = p.next = 0; p.think = now; if (p.until) p.until += by; }); },
  speedUp: by => { (Object.keys(T) as (keyof typeof T)[]).forEach(k => { T[k] = Math.max(1, Math.round(T[k] / by)); }); },
};

