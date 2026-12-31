// Full Pelt!: every zone can be run by all three kinds of computer player, whole evenings are played by them, scores add up,
// what the host refuses to believe from a phone, and that what is sent stays small.
import { mind, think } from '../src/pelt/brain';
import { WHO } from '../src/pelt/cast';
import { PLACE, RULES as G, T, TAIL, everyone, pack, stops, unpack, viewFor, zoneOf, type State } from '../src/pelt/engine';
import { HP, points, runner, step, type Input, type World } from '../src/pelt/sim';
import { along } from '../src/pelt/track';
import { zones } from '../src/pelt/zones';
import { addBot, sit, setOnline } from '../src/party/seats';
let fails = 0; const ok = (c: unknown, m: string) => { if (!c) { fails++; if (fails < 40) console.log('FAIL', m); } }, quiet: World = { say() { /* */ }, gust() { /* */ } }, idle: Input = { x: 0, j: false, r: false, jn: 0, rn: 0 };

// ---- the zones ----
ok(zones().length === 4, 'four zones');
for (const z of zones()) {
  const n = (k: string) => z.things.filter(t => t.k === k).length; ok(n('gold') === 2 && n('bell') >= 60, `${z.id}: golden acorns and bells (${n('gold')}, ${n('bell')})`); ok(z.finish > 20000 && z.end > z.finish, `${z.id} is a proper run`); ok(z.tracks.every(t => t.x.every(isFinite) && t.y.every(isFinite) && t.a.every(isFinite)), `${z.id}: every number is a number`);
  { const r = runner(z); for (let i = 0; i < 300; i++) step(z, r, idle, i, 'dart', false, quiet); ok(r.tr >= 0 && Math.abs(r.x - z.start[0]) < 60 && !r.lost, `${z.id}: standing still is safe`); }
  for (const lev of [0, 1, 2]) for (const seed of [3, 8]) {
    const r = runner(z), m = mind(seed); let i = 0, mad = false; for (; i < 60 * 125 && !r.fin; i++) { step(z, r, think(z, r, m, i, lev), i, WHO[(seed + lev) % 8].trick, false, quiet); if (!isFinite(r.x + r.y + r.g + r.vx + r.vy + r.a)) { mad = true; break; } } ok(!mad && r.fin, `${z.id}: a level ${lev} runner gets home (at ${Math.round(r.x)} of ${z.finish})`);
    if (z.boss) ok(r.hp <= 0, `${z.id}: past the Baroness`); }
}
{ const z = zones()[0], r = runner(z); let top = 0; for (let i = 0; i < 1500; i++) { step(z, r, { ...idle, x: 1 }, i, 'dart', true, quiet); if (r.tr >= 0) { top = Math.max(top, Math.abs(r.g)); const p = along(z.tracks[r.tr], r.s); ok(Math.hypot(p.x - r.x, p.y - r.y) < 60, 'on the ground means on the ground'); } } ok(top > 18 && top < 60, `running gets fast, not silly (${top.toFixed(1)})`); }
{ const z = zones()[0], r = runner(z); for (let i = 0; i < 900; i++) step(z, r, { ...idle, x: 1 }, i, 'dart', false, quiet); const q = runner(z); ok(unpack(z, q, JSON.parse(JSON.stringify(pack(r)))), 'a runner fits in a few numbers'); ok(Math.abs(q.x - r.x) < 0.1 && q.bells === r.bells && q.tr === r.tr, 'and comes out the same'); }

// ---- whole evenings ----
const table = (people: number, bots: number, set: Record<string, any> = {}) => { const s = G.newGame() as State; Object.assign(s.settings, set); for (let i = 0; i < people; i++) sit(G, s, 'p' + i, 'P' + i); for (let i = 0; i < bots; i++) addBot(G, s); return s; };
const run = (s: State, now: number, until: (s: State) => boolean, each?: (now: number) => void, most = 900000) => { const end = now + most; while (!until(s) && now < end) { now += 100; each && each(now); G.advance(s, now); } return now; };
for (const [people, bots, set] of [[0, 8, { mode: 'solo', tour: 4 }], [2, 3, { mode: 'gb', tour: 1, from: 2 }], [0, 1, { tour: 1, from: 3 }]] as [number, number, Record<string, any>][]) {
  const s = table(people, bots, set), n = people + bots; ok(!G.canStart(s), 'everyone is in'); G.start(s, 1000); for (let i = 0; i < people; i++) setOnline(s, 'p' + i, false, 1000); let was = '', big = 0, snaps = 0, home = 0, legs = 0; const add: Record<string, number> = {};
  run(s, 1000, x => x.phase.k === 'over', now => {
    if (s.phase.k === 'result' && was !== 'result') { legs++; const l = everyone(s); l.forEach(p => { add[p.rid] = (add[p.rid] || 0) + p.got; if (p.time) home++; ok(p.got > 0, 'something for everybody'); }); const got = l.filter(p => p.time).map(p => p.place).sort((a, b) => a - b); ok(got.every((p, i) => p === i + 1), 'places run 1, 2, 3'); if (!set.mode || set.mode === 'solo') l.filter(p => p.place === 1).forEach(p => ok(p.got === PLACE[0] + points(p.r), 'first home gets 100 and their bells')); const a = l.filter(p => p.place === 1)[0]; if (a) l.forEach(p => ok(!p.time || p.time <= a.time + TAIL + 1, 'thirty seconds for the rest')); } was = s.phase.k;
    if (now % 1000 === 0) { big = Math.max(big, JSON.stringify(viewFor(s, null)).length); snaps = Math.max(snaps, JSON.stringify(G.live!(s, now) || 0).length); }
  });
  ok(s.phase.k === 'over' && legs === stops(s).length, `the evening ends after ${stops(s).length} zones`); ok(home >= legs * n * 0.6, `most get home (${home} of ${legs * n})`); ok(everyone(s).every(p => p.pts === add[p.rid]), 'scores add up'); ok(big < 6000 && snaps < 1800, `what is sent stays small (${big}, ${snaps})`); if (people) ok(everyone(s).filter(p => !p.bot).every(p => p.elf), 'computers ran for the phones that had gone');
  const again = G.newGame(s) as State; ok(again.phase.k === 'lobby' && everyone(again).every(p => !p.pts) && again.settings.tour === s.settings.tour, 'another go starts clean');
}
{ const s = table(3, 0, { mode: 'teams' }); ok(!G.canStart(s), 'sides are shared out'); everyone(s).forEach(p => { p.side = 0; }); ok(G.canStart(s), 'and both must have somebody'); ok(new Set(everyone(table(8, 0)).map(p => p.who)).size === 8, 'no two the same animal'); }

// ---- a gamepad, with a TV ----
const pad = (x: number, b: number, j: number, r = 0) => ({ k: 'pad', x, y: 0, b, n: [j, r] }), off = (s: State) => run(s, 0, x => x.phase.k === 'run');
{ const s = table(2, 0, { tour: 1 }); G.start(s, 0); let now = off(s); const p = s.players.p0, x0 = p.r.x; G.act(s, 'p0', pad(0, 0, 0), now); G.act(s, 'p0', pad(1, 0, 0), now); now = run(s, now, () => false, undefined, 1500); ok(p.r.x > x0 + 300 && !p.own, 'the stick runs'); ok(Math.abs(s.players.p1.r.x - x0) < 5, `and only its own runner (${x0}, ${s.players.p1.r.x})`); G.act(s, 'p0', pad(1, 0, 1), now); now = run(s, now, () => false, undefined, 200); ok(p.r.tr < 0, 'a tap too quick to be held still jumps');
  for (const bad of [null, { k: 'pad' }, pad(9, 0, 0), pad(1, 8, 0), { ...pad(1, 0, 0), n: ['a', 0] }, { k: 'me', i: null }, { k: 'me', i: pad(1, 0, 2), at: 0, b: [NaN, 0, 0, 0, 1] }, { k: 'who', d: 1 }, { k: 'side', to: 7 }]) { const q = JSON.stringify([p.i, p.r.x, p.who, p.side]); try { if (bad) G.act(s, 'p0', { ...bad, ...(bad.k === 'me' ? { i: null } : {}) }, now); } catch (e) { ok(false, 'nonsense is ignored: ' + e); } ok(JSON.stringify([p.i, p.r.x, p.who, p.side]) === q, `nonsense changes nothing (${JSON.stringify(bad)})`); } G.act(s, 'nobody', pad(1, 0, 0), now); }

// ---- a phone that works out its own runner, with no TV ----
{ const s = table(2, 0, { tour: 1 }); G.start(s, 0); let now = off(s) + 1000; G.advance(s, now); const p = s.players.p0, z = zoneOf(s), r = runner(z), i = { ...idle, x: 1 }; for (let k = 0; k < 60; k++) step(z, r, i, k, 'dart', false, quiet); const me = (b: number[], more = {}, t = now) => G.act(s, 'p0', { k: 'me', at: 0, i: pad(1, 0, 0), b, ...more }, t), good = pack(r);
  me(good); ok(p.own && Math.abs(p.r.x - r.x) < 1, 'a runner is where its phone says'); me([good[0] + 9000, ...good.slice(1)]); ok(p.r.x < r.x + 100, 'but nobody crosses half a zone at once'); me([...good.slice(0, 7), 900, ...good.slice(8)]); ok(p.r.bells < 100, 'or finds 900 bells'); me([...good.slice(0, 8), 40, ...good.slice(9)]); ok(p.r.gold <= 2, 'or 40 golden acorns'); me([...good.slice(0, 14), s.n]); ok(!p.time, 'or is home from the start'); G.act(s, 'p0', { k: 'me', at: 3, i: pad(1, 0, 0), b: [500, ...good.slice(1)] }, now); ok(p.r.x !== 500, 'news from another zone is old news');
  s.players.p1.r.x = 9000; me(good, { gust: 1 }); ok(s.players.p1.r.slow > 0, 'a gust slows the leader'); p.r.x = z.finish - 200; const e = pack({ ...r, x: z.finish + 40, y: r.y, tr: -1, s: 0, vy: 0, fin: s.n } as any); me(e); ok(p.time > 0 && s.first > 0, 'home when it is close enough to be true'); ok(s.w!.left <= TAIL, 'and the clock starts for the rest'); now = run(s, now, x => x.phase.k === 'result', undefined, (TAIL + 10) * 1000); ok(s.phase.k === 'result' && p.place === 1, 'then the result'); }
{ const v = viewFor(table(2, 1), 'p0'); ok(JSON.stringify(v).length < 1500 && v.you!.rid === 'p0' && !v.you!.r, 'small talk in the lobby'); ok(HP > 0 && T.intro > 3000, 'time to read the name of the zone'); }
console.log(fails ? `${fails} FAILED` : 'pelt ok'); process.exit(fails ? 1 : 0);
