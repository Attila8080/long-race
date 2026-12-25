// Buzz the Table: the courses are clear to fly, the autopilot gets round every one, whole evenings flown by computers, what the host refuses to believe,
// the presents, and that nobody is told what another pilot is holding.
import { COURSES, gone } from '../src/buzz/course';
import { ready, room, step, CRUISE, type Help } from '../src/buzz/fly';
import { RULES as G, POINTS, T, clock, courseOf, total, viewFor, type State } from '../src/buzz/engine';
import { addBot, sit, setOnline } from '../src/party/seats';
let fails = 0; const ok = (c: unknown, m: string) => { if (!c) { fails++; if (fails < 40) console.log('FAIL', m); } };

// ---- the room and the courses ----
const S = room();
for (const c of COURSES) {
  for (let d = 0; d < c.len; d += 0.08) { const p = c.on(d).p; for (let t = 0; t < 30; t += 5) ok(S.at(p[0], p[1], p[2], t, 0.3) > 0.045, `${c.name} is blocked at ${p.map(x => x.toFixed(2))}`); }
  c.gifts.forEach(p => ok(S.at(p[0], p[1], p[2], 0, 0.3) > 0.03, `${c.name}: a present is stuck in something`)); ok(c.gifts.length === 9, 'nine presents'); ok(gone(c, c.rings.length) - gone(c, 0) > c.len - 1e-6, 'a lap is a lap');
  for (const help of [2, 1] as Help[]) { const f = ready(c, 3), n = 2 * c.rings.length + 1; let t = 0, hits = 0; while (f.g < n && t < 90) { const o = step(f, { x: 0, y: 0, brake: false, turbo: false, snow: false, help }, 1 / 60, t, c, n); if (o.hit) hits++; t += 1 / 60; } ok(f.g === n, `${c.name}: the autopilot (${help}) gets round, hands off`); if (help === 2) ok(!hits && t < (2 * c.len) / CRUISE * 1.35, `${c.name}: and touches nothing (${hits} bumps, ${t.toFixed(1)} s)`); }
  // the same flight in big steps, as on a slow phone, takes much the same time
  const f = ready(c, 0), n = c.rings.length + 1; let t = 0; while (f.g < n && t < 60) { step(f, { x: 0.2, y: -0.1, brake: false, turbo: false, snow: false, help: 2 }, 1 / 30, t, c, n); t += 1 / 30; } ok(f.g === n, `${c.name}: on a slow phone too`);
}
{ const c = COURSES[0], f = ready(c, 0); let hits = 0; for (let t = 0; t < 60; t += 1 / 60) { const o = step(f, { x: Math.sin(t * 1.3), y: Math.sin(t * 0.9) * 0.8, brake: false, turbo: t % 9 < 2, snow: false, help: 0 }, 1 / 60, t, c, 99); if (o.hit) hits++; ok(S.at(f.p[0], f.p[1], f.p[2], t, 0.3) > 0, 'never inside anything'); ok(f.p.every(isFinite), 'always somewhere'); } ok(hits > 0, 'wild flying bumps into things'); }

// ---- whole evenings ----
const table = (people: number, bots: number, set: Record<string, any> = {}) => { const s = G.newGame() as State; Object.assign(s.settings, set); for (let i = 0; i < people; i++) { sit(G, s, 'p' + i, 'P' + i); } for (let i = 0; i < bots; i++) addBot(G, s); return s; };
const run = (s: State, now: number, until: (s: State) => boolean, each?: (now: number) => void, most = 900000) => { const end = now + most; while (!until(s) && now < end) { now += 120; each && each(now); G.advance(s, now); } return now; };
for (const [people, bots, course, far] of [[0, 8, 'cup', 'short'], [0, 1, 'table', 'long'], [0, 3, 'kitchen', 'medium'], [2, 2, 'tree', 'short']] as [number, number, string, string][]) {
  const s = table(people, bots, { course, far }), n = people + bots; ok(Object.keys(s.players).length === n, 'everyone is in'); G.start(s, 1000); let raced = 0, was = '', sent = '';
  if (people) for (let i = 0; i < people; i++) setOnline(s, 'p' + i, false, 1000); // elves have to do it
  run(s, 1000, x => x.phase.k === 'over', now => { if (s.phase.k === 'result' && was !== 'result') { raced++; const v = viewFor(s, null), l = v.players.slice().sort((a, b) => a.place - b.place); ok(l.every(p => p.fin > 0), `everyone gets home (${course}, ${n})`); ok(l.every((p, i) => p.place === i + 1 && p.got === POINTS[i] && (!i || p.fin >= l[i - 1].fin)), 'in order, with the points for it'); const fast = l[0].fin / 1000, m = gone(courseOf(s), total(s) - 1); ok(m / fast < CRUISE * 1.35 && m / fast > 0.6, `at a likely speed (${(m / fast).toFixed(2)} m a second)`); } was = s.phase.k; sent = JSON.stringify(viewFor(s, null)); void now; });
  ok(s.phase.k === 'over' && raced === (course === 'cup' ? 3 : 1), `${raced} races, then it ends (${course})`); ok(Object.values(s.players).reduce((a, p) => a + p.pts, 0) === raced * POINTS.slice(0, n).reduce((a, b) => a + b, 0), 'points add up'); ok(sent.length < 3600, `what is sent stays small (${sent.length})`); if (people) ok(Object.values(s.players).filter(p => !p.bot).every(p => p.elf), 'elves flew for the phones that had gone');
}

// ---- what a phone says ----
{ const s = table(2, 0, { course: 'table', far: 'short' }); G.start(s, 0); let now = run(s, 0, x => x.phase.k === 'race'); const at = (s.phase as any).at, p = s.players.p0, c = courseOf(s), n = total(s), fly = (o: any, t = now) => G.act(s, 'p0', { k: 'fly', at, f: [0, 1.1, -1, 0, 0, 0], g: 0, d: 0, t: 0, ...o }, t);
  fly({}); ok(p.at[2] === -1, 'a drone is where its phone says'); fly({ g: n }); ok(!p.fin && !p.g, 'nobody finishes in no time'); fly({ g: 3 }); ok(!p.g, 'or skips ahead'); for (const f of [null, [1, 2], ['a', 0, 0, 0, 0, 0], [NaN, 0, 0, 0, 0, 0], [99, 0, 0, 0, 0, 0]]) fly({ f }); ok(p.at[2] === -1, 'nonsense is ignored'); fly({ at: at - 5, f: [1, 1, 1, 0, 0, 0] }); ok(p.at[0] === 0, 'and so is the last race');
  G.act(s, '__proto__', { k: 'fly' }, now); G.act(s, 'nobody', { k: 'use' }, now); now += 9000; fly({ g: 4, d: 99 }); ok(p.g === 4 && p.d <= gone(c, 4) + 0.11, 'a drone is never further than its next ring'); fly({ g: 2 }); ok(p.g === 4, 'rings are not given back');
  // presents
  for (let i = 0; i < 40 && s.players.p1.item !== 'snow'; i++) { s.players.p1.item = ''; now += 1600; G.act(s, 'p1', { k: 'gift' }, now); } ok(s.players.p1.item === 'snow', 'the one behind gets a snowball sooner or later'); ok(viewFor(s, 'p1').you!.item === 'snow' && viewFor(s, 'p0').you!.item === '' && !JSON.stringify([viewFor(s, 'p0').players, viewFor(s, null)]).includes('"item"'), 'only its owner knows'); G.act(s, 'p1', { k: 'use' }, now); ok(p.snow > now && !s.players.p1.item && s.notes.some(x => x.k === 'snow' && x.on === 'p0'), 'it hits the one in front'); p.snow = 0; p.shield = now + 5000; s.players.p1.item = 'snow'; G.act(s, 'p1', { k: 'use' }, now); ok(!p.snow && !p.shield && s.notes.some(x => x.k === 'miss'), 'but not through a bubble');
  now = at + 60000; fly({ g: n, t: 41234 }); ok(p.fin === 41234, 'the time is the one on the phone'); ok(viewFor(s, null).until === now + T.tail, 'then the rest have thirty seconds'); G.act(s, 'p1', { k: 'fly', at, f: [0, 1, 0, 0, 0, 0], g: 5, d: 3, t: 0 }, now); run(s, now, x => x.phase.k === 'result', t => { G.act(s, 'p1', { k: 'fly', at, f: [0, 1, 0, 0, 0, 0], g: 5, d: 3, t: 0 }, t); }); ok(!s.players.p1.fin && !s.players.p1.pts && p.pts === 10, 'out of time is no points'); }
{ const s = table(3, 0, { gifts: false, course: 'cup', far: 'short' }); G.start(s, 0); const now = run(s, 0, x => x.phase.k === 'race'); G.act(s, 'p1', { k: 'gift' }, now + 100); ok(!s.players.p1.item, 'presents can be off'); const old = (s.phase as any).at; G.wake!(s, now + 60000); ok((s.phase as any).at - old >= 59000, 'the clock waits while the host is away'); G.act(s, 'p0', { k: 'help', h: 2 }, now); G.act(s, 'p0', { k: 'help', h: 7 }, now); ok(s.players.p0.help === 2, 'help can change in the air'); }
ok(clock(62340) === '1:02.3' && clock(9050) === '9.0', 'the clock'); { const s = table(8, 0); ok(new Set(Object.values(s.players).map(p => p.icon)).size === 8, 'eight different pilots'); ok(!G.canStart(s), 'and they can start'); }
console.log(fails ? `${fails} FAILED` : 'buzz ok'); process.exit(fails ? 1 : 0);
