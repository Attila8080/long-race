// Buzz the Table: the rules. Tiny drones race through rings round a room full of giants, for 1 to 8. No DOM.
// Every phone flies its own drone (fly.ts) and tells the host where it is about eight times a second; the host keeps the order, hands out the
// presents, flies the computer players, and passes everyone's place on. Nothing here is secret but the present in your own hold.
import type { GameRules, PartyState, Seat, SettingValue } from '../party/types';
import type { V3 } from './model';
import { COURSES, course, gone, type Course } from './course';
import { CRUISE, TOP, TURBO, grid, place, type Help } from './fly';

export type Item = 'turbo' | 'snow' | 'shield';
export const ITEMS: Record<Item, { icon: string; name: string; what: string }> = { turbo: { icon: '🚀', name: 'Turbo', what: 'Go like a rocket' }, snow: { icon: '❄️', name: 'Snowball', what: 'Hits the drone in front' }, shield: { icon: '🫧', name: 'Bubble', what: 'Snowballs bounce off' } };
/** where a drone is: x y z, yaw, pitch, roll */
export type Spot = [number, number, number, number, number, number];
export interface Player extends Seat { icon: number; help: Help; at: Spot; /** the host's time when it was there */ when: number; g: number; d: number; fin: number; item: Item | ''; took: number; turbo: number; snow: number; shield: number; pts: number; won: number; /** computer players: speed now, and where across the line they like to be */ v: number; side: number; /** an elf is flying it while its phone is away */ elf: boolean }
export type Phase = { k: 'lobby' } | { k: 'intro' | 'grid' | 'race' | 'result' | 'over'; at: number };
export interface Note { n: number; k: 'snow' | 'miss' | 'turbo' | 'shield' | 'fin'; by: string; on: string; at: number }
export interface State extends PartyState { game: 'buzz'; players: Record<string, Player>; phase: Phase; order: string[]; /** which race of the evening, from 0 */ race: number; notes: Note[]; end: number }
export interface PubPlayer { rid: string; name: string; bot: boolean; level: number; online: boolean; icon: number; help: Help; at: Spot; when: number; g: number; d: number; fin: number; place: number; turbo: number; snow: number; shield: number; pts: number; got: number; won: number; elf: boolean }
export interface View { game: 'buzz'; v: number; settings: Record<string, SettingValue>; phase: Phase; players: PubPlayer[]; course: string; race: number; races: number; laps: number; total: number; until: number; notes: Note[]; you?: { rid: string; item: Item | '' } }

export const T = { intro: 9000, grid: 4200, tail: 30000, most: 300000, result: 11000, sec: 1000 };
export const LEVELS = ['Sunday flyer', 'Steady', 'Ace'];
export const ICONS = ['🦊', '🐻', '🐧', '🦉', '🐸', '🦁', '🐼', '🦄', '🐙', '🐯', '🐨', '🦖'];
export const POINTS = [10, 8, 6, 5, 4, 3, 2, 1];
/** about how far a race is, in metres */
const FAR: Record<string, number> = { short: 28, medium: 48, long: 80 };
const own = (o: object, k: unknown): k is string => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const everyone = (s: State) => Object.keys(s.players).map(k => s.players[k]).sort((a, b) => a.joined - b.joined);
const racers = (s: State) => (s.phase.k === 'lobby' ? everyone(s) : s.order.map(r => s.players[r]).filter(p => !!p));
const shuffle = <X>(a: X[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const races = (s: { settings: Record<string, SettingValue> }) => (s.settings.course === 'cup' ? COURSES.length : 1);
export const courseOf = (s: { settings: Record<string, SettingValue>; race: number }): Course => (s.settings.course === 'cup' ? COURSES[s.race % COURSES.length] : course(String(s.settings.course)));
export const laps = (s: State) => Math.max(1, Math.round((FAR[String(s.settings.far)] || FAR.medium) / courseOf(s).len));
/** rings to go through, the finish among them */
export const total = (s: State) => laps(s) * courseOf(s).rings.length + 1;
function to(s: State, p: Phase) { s.phase = p; s.v++; }
let count = 0;
function note(s: State, k: Note['k'], by: string, on: string, at: number) { s.notes = s.notes.concat({ n: ++count, k, by, on, at }).slice(-4); }

// ---------- the lobby ----------
const fresh = () => ({ at: [0, 1, 0, 0, 0, 0] as Spot, when: 0, g: 0, d: 0, fin: 0, item: '' as Item | '', took: 0, turbo: 0, snow: 0, shield: 0, v: 0, side: 0, elf: false });
function newGame(prev?: State): State {
  const s: State = { game: 'buzz', v: 1, players: {}, settings: { course: 'cup', far: 'medium', gifts: true }, phase: { k: 'lobby' }, order: [], race: 0, notes: [], end: 0 };
  if (prev) { s.settings = { ...prev.settings }; everyone(prev).filter(p => p.bot || p.online).forEach(p => { s.players[p.rid] = { ...p, ...fresh(), pts: 0, won: 0 }; }); } return s;
}
function freeIcon(s: State, from: number, me: string) { const used = everyone(s).filter(p => p.rid !== me).map(p => p.icon); for (let i = 0; i < ICONS.length; i++) if (!used.includes((from + i) % ICONS.length)) return (from + i) % ICONS.length; return 0; }
function seated(s: State, rid: string) { Object.assign(s.players[rid], { icon: freeIcon(s, 0, rid), help: 1, pts: 0, won: 0, ...fresh() }); }
function start(s: State, now: number) { s.order = shuffle(everyone(s)).map(p => p.rid); s.race = 0; everyone(s).forEach(p => { p.pts = p.won = 0; }); line(s, now); }
/** everybody to the grid. After the first race, whoever has fewest points starts in front */
function line(s: State, now: number) {
  if (s.race) s.order = racers(s).sort((a, b) => a.pts - b.pts).map(p => p.rid); const c = courseOf(s); s.notes = []; s.end = 0;
  racers(s).forEach((p, i) => { Object.assign(p, fresh()); const g = grid(c, i), q = place(c, g.d, g.side); p.at = tidy([...q.p, q.yaw, 0, 0]); p.d = g.d; p.side = g.side; p.when = now; }); to(s, { k: 'intro', at: now });
}

// ---------- the race ----------
const tidy = (a: number[]) => a.map(x => Math.round(x * 1000) / 1000) as Spot;
/** in the order they stand: the finished first, then by how far they've gone */
export function standing(s: State): Player[] { return racers(s).slice().sort((a, b) => (a.fin && b.fin ? a.fin - b.fin : a.fin ? -1 : b.fin ? 1 : b.d - a.d)); }
function finish(s: State, p: Player, ms: number, now: number) { p.g = total(s); p.fin = Math.max(1, Math.round(ms)); p.item = ''; note(s, 'fin', p.rid, '', now); if (!s.end) s.end = now + T.tail; s.v++; }
function gift(s: State, p: Player, now: number) {
  if (!s.settings.gifts || p.item || p.fin || now - p.took < 1500) return; p.took = now; const l = standing(s), i = l.indexOf(p), back = l.length < 2 ? 0.5 : i / (l.length - 1), r = Math.random();
  p.item = l.length < 2 ? 'turbo' : r < 0.2 + back * 0.5 ? 'turbo' : r < 0.72 + back * 0.2 ? 'snow' : 'shield'; s.v++; // the further back, the more often a turbo
}
function use(s: State, p: Player, now: number) {
  const it = p.item; if (!it || p.fin) return; p.item = ''; s.v++;
  if (it === 'turbo') { p.turbo = now + 2300; note(s, 'turbo', p.rid, '', now); } else if (it === 'shield') { p.shield = now + 9000; note(s, 'shield', p.rid, '', now); }
  else { const l = standing(s).filter(q => !q.fin), i = l.indexOf(p), q = i > 0 ? l[i - 1] : l[1]; if (!q) return; if (q.shield > now) { q.shield = 0; note(s, 'miss', p.rid, q.rid, now); } else { q.snow = now + 2400; q.turbo = 0; note(s, 'snow', p.rid, q.rid, now); } }
}
function act(s: State, rid: string, a: any, now: number) {
  if (!own(s.players, rid)) return; const p = s.players[rid], ph = s.phase;
  if (a.k === 'help' && (a.h === 0 || a.h === 1 || a.h === 2)) { p.help = a.h; s.v++; return; }
  if (ph.k === 'lobby') { if (a.k === 'icon') { p.icon = freeIcon(s, p.icon + 1, rid); s.v++; } return; }
  if (ph.k !== 'race' || !s.order.includes(rid) || p.fin) return;
  switch (a.k) {
    case 'fly': {
      const f = a.f, c = courseOf(s), n = total(s), g = a.g; if (!Array.isArray(f) || f.length !== 6 || !f.every((x: unknown) => typeof x === 'number' && isFinite(x) && Math.abs(x) < 20) || typeof g !== 'number' || g % 1 || g < p.g || g > n || a.at !== ph.at) return;
      const secs = (now - ph.at) / T.sec; if (g > p.g && gone(c, g - 1) > secs * TOP + 0.7) return; // nobody gets round faster than a drone can fly
      p.elf = false; p.at = tidy(f); p.when = now; p.g = g; p.d = g >= n ? gone(c, n - 1) : Math.min(gone(c, g) + 0.1, Math.max(g ? gone(c, g - 1) : -1, typeof a.d === 'number' && isFinite(a.d) ? a.d : 0)); s.v++;
      if (g >= n) finish(s, p, Math.min(now - ph.at, Math.max(((gone(c, n - 1) - 0.5) / TOP) * T.sec, typeof a.t === 'number' && isFinite(a.t) ? a.t : now - ph.at)), now); return;
    }
    case 'gift': gift(s, p, now); return;
    case 'use': use(s, p, now); return;
  }
}

// ---------- the computers, and the elves who stand in for a phone that has gone ----------
let botAt = 0;
function bots(s: State, now: number) {
  if (s.phase.k !== 'race') return; const began = s.phase.at, dt = Math.min(0.6, (now - botAt) / T.sec); if (dt < 0.1 / Math.max(1, 1000 / T.sec)) return; botAt = now; const c = courseOf(s), n = total(s), end = gone(c, n - 1), t = (now - s.phase.at) / T.sec, lead = Math.max(...racers(s).filter(p => !p.bot).map(p => p.d), -9);
  racers(s).forEach((p, i) => {
    if (p.fin) { if (!p.bot && !p.elf && now - p.when < 1500) return; p.d = p.d < end ? end : p.d + 0.55 * dt; put(p, c, p.d, 0.3, 0.12 + i * 0.05); return; }
    if (!p.bot) { if (p.online && !p.elf) return; if (!p.elf && now - Math.max(p.when, p.offAt) < 2500) return; if (!p.elf) { p.elf = true; p.v = 0; } }
    const lvl = p.bot ? p.level : 0, w = Math.sin(t * 0.7 + i * 2.1) * 0.07 + Math.sin(t * 0.23 + i) * 0.05; let want = CRUISE * ([0.76, 0.87, 0.955][lvl] + w * [1.2, 0.8, 0.45][lvl]);
    if (lead > -9 && p.bot) want *= 1 + Math.max(-0.1, Math.min(0.08, (lead - p.d) * 0.03)); if (p.turbo > now) want = TURBO * 0.95; if (p.snow > now) want *= 0.6;
    const bend = c.on(p.d + 0.35).dir, here = c.on(p.d).dir; want *= 1 - Math.min(0.25, (1 - (bend[0] * here[0] + bend[1] * here[1] + bend[2] * here[2])) * 0.5); p.v += (want - p.v) * Math.min(1, dt * 2.5); const d0 = p.d; p.d += p.v * dt;
    for (let q = 0; q < 3; q++) { const gd = p.d; const x = c.gifts[q * 3 + 1], y = c.on(gd).p; if (p.bot && !p.item && Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) < 0.12) gift(s, p, now); }
    if (p.item && now - p.took > 1800 * (T.sec / 1000) && Math.random() < dt * 0.7) use(s, p, now);
    while (p.g < n && p.d >= gone(c, p.g)) p.g++; if (p.g >= n) { finish(s, p, now - began - ((p.d - end) / Math.max(0.1, p.d - d0)) * dt * T.sec, now); }
    put(p, c, p.d, 1, 0); p.when = now;
  }); s.v++;
  function put(p: Player, c: Course, d: number, k: number, up: number) { const side = Math.sin(t * 0.5 + p.joined * 1.7) * 0.05 * k + p.side * 0.5, q = place(c, d, side, up + Math.sin(t * 0.8 + p.joined) * 0.025), a = place(c, d + 0.25, side), b = Math.atan2(Math.sin(q.yaw - a.yaw), Math.cos(q.yaw - a.yaw)); p.at = tidy([...q.p, q.yaw, q.pitch + 0.12, Math.max(-0.6, Math.min(0.6, b * 0.9))]); p.when = now; }
}
function deadline(s: State) { const ph = s.phase; switch (ph.k) { case 'intro': return ph.at + T.intro; case 'grid': return ph.at + T.grid; case 'race': return Math.min(ph.at + T.most, s.end || Infinity); case 'result': return s.race + 1 < races(s) ? ph.at + T.result : ph.at + T.result * 0.75; default: return 0; } }
function advance(s: State, now: number): boolean {
  const was = s.v, due = deadline(s); if (!due) return false; bots(s, now);
  if (s.phase.k === 'race') { const l = racers(s), done = l.every(p => p.fin); if (done || now >= due) { standing(s).forEach((p, i) => { p.pts += p.fin ? POINTS[i] : 0; if (!i && p.fin) p.won++; }); to(s, { k: 'result', at: now }); } }
  else if (now >= due) { if (s.phase.k === 'intro') to(s, { k: 'grid', at: now }); else if (s.phase.k === 'grid') { botAt = now; to(s, { k: 'race', at: due }); } else if (s.phase.k === 'result') { if (s.race + 1 < races(s)) { s.race++; line(s, now); } else to(s, { k: 'over', at: now }); } }
  return s.v !== was;
}

export function viewFor(s: State, rid: string | null): View {
  const lob = s.phase.k === 'lobby', st = lob ? [] : standing(s), res = s.phase.k === 'result' || s.phase.k === 'over';
  const players = racers(s).map(p => { const place = st.indexOf(p) + 1; return { rid: p.rid, name: p.name, bot: p.bot, level: p.level, online: p.online, icon: p.icon, help: p.help, at: p.at, when: p.when, g: p.g, d: Math.round(p.d * 100) / 100, fin: p.fin, place, turbo: p.turbo, snow: p.snow, shield: p.shield, pts: p.pts, got: res && p.fin ? POINTS[place - 1] : 0, won: p.won, elf: p.elf }; });
  const out: View = { game: 'buzz', v: s.v, settings: s.settings, phase: s.phase, players, course: courseOf(s).id, race: s.race, races: races(s), laps: laps(s), total: total(s), until: s.phase.k === 'race' && !s.end ? 0 : deadline(s), notes: s.notes };
  if (rid !== null && own(s.players, rid) && !lob) out.you = { rid, item: s.players[rid].item }; return out;
}

export const RULES: GameRules<State, View> = {
  id: 'buzz', dir: 'buzz/', title: 'Buzz the Table', tagline: 'Tiny drones. Giant relatives. Mind the elbows.', maxPlayers: 8, levels: LEVELS,
  botNames: ['Humbug Harry', 'Whirly Holly', 'Rotor Claus', 'Hover Carol', 'Prop Marley', 'Zippy Tinsel', 'Droney Bennett', 'Gnat King Cole'],
  settings: [
    { key: 'course', label: 'Course', opts: [{ name: 'All three', small: 'A race on each', v: 'cup' }, ...COURSES.map(c => ({ name: c.name, small: c.what, v: c.id }))] },
    { key: 'far', label: 'Race length', opts: [{ name: 'Short', small: 'Half a minute', v: 'short' }, { name: 'Medium', small: 'Under a minute', v: 'medium' }, { name: 'Long', small: 'A minute and a half', v: 'long' }] },
    { key: 'gifts', label: 'Presents', opts: [{ name: 'On', small: 'Turbos, snowballs, bubbles', v: true }, { name: 'Off', small: 'Flying only', v: false }] },
  ],
  newGame, seated, start, act, advance, viewFor, canStart: s => (everyone(s).length ? '' : 'Waiting for players'),
  // the drones' phones carry on from where they were, so the race's clock has to as well
  wake: (s, now) => { const ph = s.phase; if (ph.k === 'race') { const last = Math.max(...racers(s).map(p => p.when), ph.at), by = now - last; ph.at += by; if (s.end) s.end += by; racers(s).forEach(p => { p.when = now; for (const k of ['turbo', 'snow', 'shield', 'took'] as const) if (p[k]) p[k] += by; }); botAt = now; } else if ('at' in ph) ph.at = now; },
  speedUp: by => { (Object.keys(T) as (keyof typeof T)[]).forEach(k => { T[k] = Math.max(1, Math.round(T[k] / by)); }); },
};
/** milliseconds as 1:02.3 */
export const clock = (ms: number) => { const s = Math.floor(ms / 100) / 10, m = Math.floor(s / 60); return m ? `${m}:${(s - m * 60).toFixed(1).padStart(4, '0')}` : s.toFixed(1); };
export type { V3 };
