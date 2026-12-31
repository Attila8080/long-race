// Woolly Jumpers: every world can be finished by all three kinds of computer player, whole evenings are played by them, scores add up,
// what the host refuses to believe from a phone, and that what is sent stays small.
import { WORLDS, ROWS, cell, idx, solid } from '../src/woolly/world';
import * as S from '../src/woolly/sim';
import { mind, think } from '../src/woolly/brain';
import { HOME, PTS, RULES as G, T, needs, pack, runners, tour, viewFor, worldOf, type State } from '../src/woolly/engine';
import { addBot, sit, setOnline } from '../src/party/seats';
let fails = 0; const ok = (c: unknown, m: string) => { if (!c) { fails++; if (fails < 40) console.log('FAIL', m); } };

// ---- the worlds ----
ok(WORLDS.length === 6, 'six worlds');
for (const L of WORLDS) {
  ok(L.cells.length === ROWS && L.cells.every(r => r.length === L.w), `${L.id} is a rectangle`); ok(L.buttons === 3, `${L.id} has three golden buttons (${L.buttons})`); ok(L.wool >= 30, `${L.id} has wool (${L.wool})`);
  ok(!solid(cell(L, Math.floor(L.start.x), Math.floor(L.start.y) - 1)), `${L.id}: room to start`); ok(needs(L)[2] <= L.wool + L.buttons * 10 + L.foes.length * 2, `${L.id}: three stars can be had`);
  for (const lev of [2, 1, 0]) {
    let seed = lev + 3; const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647, V = S.live(), b = S.body(L.start.x, L.start.y), m = mind(); let t = 0;
    const o: S.Out = { take(i) { V.taken[i] = 1; }, bump(i, c) { V.open[i] = t; if (c >= '1' && c <= '4') V.item[i] = 1; }, item(i, p) { delete V.item[i]; b.pw = p; }, stomp(i) { V.dead[i] = t; }, boss() { V.boss!.hp--; V.boss!.hit = V.boss!.t = t; }, hurt(h) { if (h === 'foe' && b.pw) { b.pw = ''; b.inv = t + 2; return; } b.pw = ''; b.bub = t; b.vx = 0; }, throwIt() { /* */ }, fin() { /* */ }, lamp() { /* */ }, noise() { /* */ } };
    while (!b.fin && t < 200) { S.step(L, V, b, think(L, V, b, m, t, lev, dice), t, 1 / 60, o, []); if (L.boss && !V.boss && b.x > L.boss[0] + 3) V.boss = { t, hp: 3, most: 3, hit: -9 }; t += 1 / 60; }
    ok(b.fin, `${L.name}: a level ${lev} runner gets home (stuck at ${b.x.toFixed(0)}, ${b.y.toFixed(1)})`);
  }
}

// ---- whole evenings ----
const table = (people: number, bots: number, set: Record<string, any> = {}) => { const s = G.newGame() as State; Object.assign(s.settings, set); for (let i = 0; i < people; i++) sit(G, s, 'p' + i, 'P' + i); for (let i = 0; i < bots; i++) addBot(G, s); return s; };
const run = (s: State, now: number, until: (s: State) => boolean, each?: (now: number) => void, most = 1500000) => { const end = now + most; while (!until(s) && now < end) { now += 100; each && each(now); G.advance(s, now); } return now; };
for (const [people, bots, mode, far, ease] of [[0, 8, 'solo', 'long', 'normal'], [0, 5, 'gb', 'short', 'gentle'], [2, 1, 'all', 'short', 'normal'], [0, 1, 'solo', 'short', 'normal']] as [number, number, string, string, string][]) {
  const s = table(people, bots, { mode, tour: far, ease }), n = people + bots; ok(Object.keys(s.players).length === n && !G.canStart(s), 'everyone is in'); G.start(s, 1000); for (let i = 0; i < people; i++) setOnline(s, 'p' + i, false, 1000);
  let was = '', big = 0, snaps = 0, home = 0, worlds = 0; const add: Record<string, number> = {};
  run(s, 1000, x => x.phase.k === 'over', now => {
    if (s.phase.k === 'result' && was !== 'result') { worlds++; runners(s).forEach(p => { add[p.rid] = (add[p.rid] || 0) + p.got.pts; if (p.home) home++; ok(p.got.pts >= 0, 'never less than nothing'); }); ok((s.stars[s.stop] || 0) <= 3, 'three stars at most'); if (process.env.SHOW) console.log(worldOf(s).id, mode, runners(s).map(p => `${p.home ? (p.home / 1000).toFixed(0) + 's' : '-'} ${p.got.pts}`).join(', '), 'stars', s.stars[s.stop]); } was = s.phase.k;
    if (now % 1000 === 0) { big = Math.max(big, JSON.stringify(viewFor(s, null)).length); snaps = Math.max(snaps, JSON.stringify(G.live!(s, now) || 0).length); }
  });
  ok(s.phase.k === 'over' && worlds === tour(s).length, `the evening ends after ${tour(s).length} worlds (${mode})`); ok(home >= worlds * n * 0.7, `most get home (${home} of ${worlds * n}, ${mode})`); ok(runners(s).every(p => p.pts === add[p.rid]), 'points add up over the worlds');
  ok(big < 7000 && snaps < 1900, `what is sent stays small (${big}, ${snaps})`); if (people) ok(runners(s).filter(p => !p.bot).every(p => p.elf), 'helpers ran for the phones that had gone');
}
{ const s = table(3, 0, { mode: 'teams' }); ok(!G.canStart(s), 'sides are shared out'); runners(s); Object.values(s.players).forEach(p => { p.team = 0; }); ok(G.canStart(s), 'and both must have somebody'); ok(new Set(Object.values(table(8, 0).players).map(p => p.icon)).size === 8, 'eight different faces'); }

// ---- a gamepad, with a TV ----
const pad = (x: number, b: number, j: number, a = 0) => ({ k: 'pad', x, y: 0, b, n: [j, a] });
{ const s = table(2, 0, { tour: 'short' }); G.start(s, 0); let now = run(s, 0, x => x.phase.k === 'play'); const p = s.players.p0, x0 = p.b.x; G.act(s, 'p0', pad(0, 0, 0), now); G.act(s, 'p0', pad(1, 0, 0), now); now = run(s, now, () => false, undefined, 500); ok(p.b.x > x0 + 1.5, 'the stick runs'); const y = p.b.y; G.act(s, 'p0', pad(0, 0, 0), now); now = run(s, now, () => p.b.g, undefined, 2000); G.act(s, 'p0', pad(0, 0, 1), now); now = run(s, now, () => false, undefined, 100); ok(p.b.y < y - 0.3, 'a tap too quick to be held still jumps');
  for (const bad of [null, { k: 'pad' }, pad(9, 0, 0), pad(1, 8, 0), { ...pad(1, 0, 0), n: ['a', 0] }, { k: 'me', i: null }, { k: 'me', i: pad(1, 0, 2), at: 0, b: [NaN, 0, 0, 0, 1] }]) { const q = JSON.stringify(p.i); try { G.act(s, 'p1', bad || {}, now); } catch { ok(false, 'nonsense is ignored: ' + JSON.stringify(bad)); } ok(JSON.stringify(p.i) === q, 'and moves nobody else'); } G.act(s, '__proto__', pad(1, 0, 0), now); G.act(s, 'nobody', pad(1, 0, 0), now); }

// ---- a phone that works out its own jumper, with no TV ----
{ const s = table(2, 0, { tour: 'short' }); G.start(s, 0); let now = run(s, 0, x => x.phase.k === 'play') + 1000; G.advance(s, now); const p = s.players.p0, L = worldOf(s), me = (b: number[], e?: any[], t = now) => G.act(s, 'p0', { k: 'me', at: 0, i: pad(0, 0, 0), b, e }, t);
  me([5, 6, 0, 0, 1]); ok(Math.abs(p.b.x - 5) < 0.01 && p.own, 'a jumper is where its phone says'); me([90, 6, 0, 0, 1]); ok(p.b.x < 6, 'but nobody jumps half a world'); me([4, 6, 0, 0, 1]); ok(p.b.x < 4.1, 'going back is believed, after a phone has slept'); me([5, 6, 0, 0, 1], [['fin', 0]]); ok(!p.home, 'nobody is home before the end');
  let wool = -1, far = -1; for (let i = 0; i < L.w * ROWS; i++) if (cell(L, i % L.w, Math.floor(i / L.w)) === 'o') { if (wool < 0 || i % L.w < wool % L.w) wool = i; if (far < 0 || i % L.w > far % L.w) far = i; }
  const x = (wool % L.w) + 0.5; me([Math.min(x, 16), Math.floor(wool / L.w) + 1, 0, 0, 1]); if (x > 16) me([x, Math.floor(wool / L.w) + 1, 0, 0, 1]); me([x, Math.floor(wool / L.w) + 1, 0, 0, 1], [['take', wool], ['take', wool], ['take', far], ['take', 1e9], ['take', -1], ['stomp', 999], ['item', wool], ['boss', 0], ['what'], 7]); ok(p.got.wool === 1 && p.got.pts === PTS.wool, `wool counts once, and only near by (${p.got.wool})`);
  me([x, 6, 0, 0, 1], [['hurt', 'foe']]); ok(p.b.bub >= 0, 'a knock puts you in a bubble'); me([x, 6, 0, 0, 1], [['pop', 0]]); ok(p.b.bub < 0, 'and you can pop out');
  p.b.x = L.finish - 1; const pts = p.got.pts; me([L.finish + 0.6, 6, 0, 0, 1], [['fin', 0]]); ok(p.home > 0 && p.got.pts === pts + HOME[0], 'first home gets the most'); now = run(s, now, y => y.phase.k === 'result', undefined, T.most); ok(!s.players.p1.home && now - p.home < T.tail + 9000, 'then the rest have half a minute');
  ok(!('w' in viewFor(table(2, 1), 'p0')) && pack(p.b).length === 8, 'small talk in the lobby'); }
console.log(fails ? `${fails} FAILED` : 'woolly ok'); process.exit(fails ? 1 : 0);
