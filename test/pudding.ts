// Pudding Bowl: what a throw does, ten-pin scoring, whole games played by computers in every mode, and that no view gives a secret away.
import { RULES as G, viewFor, solo, T, TRICKS, TIPSY, DRINKS, each, type State } from '../src/pudding/engine';
import { ALL, HALF, HEAD, RED, Roll, line, type Throw } from '../src/pudding/lane';
import { done, marks, tally, total } from '../src/pudding/score';
import { addBot, sit, setOnline, cycleLevel } from '../src/party/seats';
let fails = 0; const ok = (c: unknown, m: string) => { if (!c) { fails++; if (fails < 40) console.log('FAIL', m); } };

// ---- the scorecard ----
const X = [10]; ok(total(Array.from({ length: 9 }, () => X).concat([[10, 10, 10]]), 10) === 300, 'a perfect game is 300'); ok(total([X, X, X, X, [10, 10, 10]], 5) === 150, 'and 150 over five frames');
ok(total([[7, 3], [4, 2]], 5) === 20, 'a spare counts the next pudding twice'); ok(total([X, [3, 4]], 5) === 24, 'a strike counts the next two'); ok(total(Array.from({ length: 10 }, () => [9, 0]), 10) === 90 && total(Array.from({ length: 9 }, () => [5, 5]).concat([[5, 5, 5]]), 10) === 150, 'textbook games');
ok(!tally([X, X], 5)[0].sure && tally([X, X, [3, 4]], 5)[0].pts === 23 && tally([X, X, [3, 4]], 5)[0].sure, 'a strike waits for two more');
ok(done(X, false) && !done(X, true) && !done([4, 6], true) && done([4, 5], true) && done([10, 3, 4], true), 'when a frame is over'); ok(marks([4, 6]).join('') === '4/' && marks([10, 10, 3]).join('') === 'XX3' && marks([10, 0, 10]).join('') === 'X-/' && marks([0, 10, 10]).join('') === '-/X' && marks([3, 0]).join('') === '3-', 'marks');

// ---- the lane ----
const go = (o: Partial<Throw>, pins = ALL) => new Roll({ x: 0, to: 0, p: 0.6, s: 0, rails: false, ...o }, pins).end();
/** the share of strikes for every way in, from dead centre to well off it, and the average */
function sweep(p: number, s: number) { let n = 0, st = 0, sum = 0; for (let to = -1; to <= 1.4; to += 0.004) { const r = new Roll({ x: 0.15, to, p, s, rails: false }, ALL); while (r.y < HEAD - 0.17) r.to(r.t + 0.002); if (r.gutter || r.x < 0 || r.x > 0.16) continue; const c = r.end().down().length; n++; sum += c; if (c === 10) st++; ok(c > 0, 'a pudding on the lane hits something'); } return { strikes: st / n, avg: sum / n }; }
const straight = sweep(0.75, 0), some = sweep(0.75, -0.5), full = sweep(0.75, -1), away = sweep(0.75, 0.6), soft = sweep(0.2, -0.6), hard = sweep(0.78, -0.6);
if (process.env.SHOW) console.log({ straight, some, full, away, soft, hard });
ok(some.strikes > straight.strikes * 3 && some.avg > straight.avg + 0.4, 'spin into the side of the pack beats rolling straight'); ok(away.strikes < some.strikes / 2, 'spinning the other way does not'); ok(hard.strikes > soft.strikes, 'power helps, up to the red line');
ok(go({ s: 0.8 }).x > 0.2 && go({ s: -0.8 }).x < -0.2, 'spin bends both ways'); ok(go({ to: 0.9 }).gutter === 1 && go({ to: 0.9 }).down().length === 0, 'the gutter'); for (let i = 0; i < 200; i++) ok(!go({ to: Math.random() * 2 - 1, s: Math.random() * 2 - 1, x: Math.random() * 0.8 - 0.4, p: Math.random(), slip: Math.random() * 2 - 1, rails: true }).gutter, 'rails keep it out of the gutter');
const clean = go({ x: 0.1, to: 0.1, p: RED }), jump = go({ x: 0.1, to: 0.1, p: 0.9, slip: 0.8 }); ok(!clean.bumps.some(b => b.k === 'jump') && jump.bumps.filter(b => b.k === 'jump').length === 3, 'past the red line it jumps'); { const at = (p: number, slip: number) => { const r = new Roll({ x: 0, to: 0, p, s: 0, rails: false, slip }, []); while (r.y < HEAD) r.to(r.t + 0.002); return Math.abs(r.x); }; ok(at(0.8, 1) < 0.01 && at(0.84, 0.7) > 0.1 && at(1, 0.7) > at(0.84, 0.7), 'and goes off line, more the further past it is'); if (process.env.SHOW) console.log('jump', at(0.82, 0.7), at(0.9, 0.7), at(1, 0.45), at(1, 1)); }
ok(go({ trick: 'sprout' }).down().length < go({}).down().length, 'a sprout is no pudding'); ok(go({ trick: 'gust', way: 1 }).x > 0.25 && go({ trick: 'gust', way: -1 }).x < -0.25, 'a gust blows it off line'); ok(go({ x: 0.2, to: 0.2, trick: 'ice', way: 1 }).slid && !go({ x: -0.3, to: -0.3, trick: 'ice', way: 1 }).slid, 'black ice can be gone round');
for (let i = 0; i < 60; i++) { const th: Throw = { x: 0.1, to: Math.random() - 0.5, p: Math.random(), s: Math.random() * 2 - 1, rails: false, slip: 0.5 }, a = new Roll(th, ALL).end(), b = new Roll(JSON.parse(JSON.stringify(th)), ALL); while (!b.done) b.to(b.t + 0.013 + Math.random() * 0.05); ok(JSON.stringify(a.pins) === JSON.stringify(b.pins) && a.t === b.t, 'every screen sees the same roll, however often it draws'); ok(a.t < 8, 'and it comes to rest'); }
ok(line({ x: 0.1, to: 0.1, p: 0.5, s: 0.5, rails: false }).every(([x, y]) => Math.abs(x) <= HALF && y <= HEAD + 0.1), 'the line on the phone stays on the lane');

// ---- whole games ----
let now = 1e6; const seen = new Set<string>();
const make = (teams: string, people: number, bots: number, set: object = {}) => { const s = G.newGame() as State; s.settings.teams = teams; Object.assign(s.settings, set); for (let i = 0; i < people; i++) { sit(G, s, 'p' + i, 'P' + i); G.act(s, 'p' + i, { k: 'side', s: i % 2 ? 'B' : 'A' }, now); } for (let i = 0; i < bots; i++) { addBot(G, s); for (let k = 0; k < i % 3; k++) cycleLevel(G, s, 'bot' + (i + 1)); } return s; };
const safe = (s: State) => { for (const r of [...s.order, null]) { const v = viewFor(s, r), t = JSON.stringify(v); ok(!/"laid":\[\{[^\]]*"by"/.test(t), 'no name on a laid trick'); if (!r) ok(!v.you && !t.includes('"tricks":['), 'the TV knows of no tricks'); else ok(v.you!.laid.length === s.laid.filter(l => l.by === r).length, 'you see your own tricks only'); if (s.phase.k === 'roll') ok(!v.go!.down.length, 'the count waits until the roll is over'); if (r) ok(!v.go || !v.go.aim, 'phones are not told of every nudge'); } };
const until = (s: State, f: () => boolean, most = 9000) => { for (let i = 0; i < most && !f(); i++) { now += 100; G.advance(s, now); seen.add(s.phase.k); } return f(); };
for (const teams of ['solo', 'gb', 'ak', 'pick', 'random']) for (const [people, bots] of [[1, 2], [2, 3], [2, 6], [3, 0]]) for (const n of [3, 5, 10]) {
  const s = make(teams, people, bots, { frames: n, bar: n !== 3 }); if (G.canStart(s)) { ok(teams !== 'solo' && teams !== 'random', 'can start'); continue; } G.start(s, now); const t0 = now; let last = '';
  for (let i = 0; i < 90000 && s.phase.k !== 'over'; i++) {
    now += 100; G.advance(s, now); seen.add(s.phase.k); const id = s.phase.k + s.turn; if (id === last) continue; last = id; safe(s);
    if (s.phase.k === 'aim' && !s.players[s.go!.who].bot && Math.random() < 0.9) { const at = s.phase.at; G.act(s, s.go!.who, { k: 'bowl', at, x: Math.random() * 0.6 - 0.3, to: Math.random() * 0.6 - 0.3, p: Math.random(), s: Math.random() * 2 - 1 }, now); }
    for (const r of s.order) if (Math.random() < 0.05) G.act(s, r, { k: 'trick', t: TRICKS[i % 3], on: s.order[(i + 1) % s.order.length] }, now);
  }
  ok(s.phase.k === 'over', `${teams} ${people}+${bots} ends`); ok(s.order.every(r => s.players[r].frames.length === n && s.players[r].frames.every((f, i) => done(f, i === n - 1))), 'everyone bowled every frame'); ok(!s.laid.length, 'no trick is left lying');
  const v = viewFor(s, null); for (const x of v.sides) ok(x.score === v.players.filter(p => p.side === x.id).reduce((a, p) => a + p.pts, 0), 'a side is the sum of its people');
  if (process.env.SHOW) console.log(teams, people, bots, n, ((now - t0) / 60000).toFixed(1) + ' min', v.players.map(p => (p.bot ? p.level : 'p') + ':' + p.score).join(' '), v.sides.map(x => x.score).join(' v '));
}
for (const k of ['intro', 'ready', 'aim', 'roll', 'show', 'board', 'over']) ok(seen.has(k), 'games go through ' + k);

// ---- by hand ----
{
  const s = make('pick', 3, 0, { rails: 'choose' }); G.act(s, 'p1', { k: 'rails', on: true }, now); G.start(s, now); ok(each(s, 'B') === 2 && each(s, 'A') === 1, 'two against one: double for the one');
  until(s, () => s.phase.k === 'aim'); const who = s.go!.who, other = s.order.find(r => r !== who)!; G.act(s, other, { k: 'bowl', at: (s.phase as any).at, x: 0, to: 0, p: 0.5, s: 0 }, now); ok(s.phase.k === 'aim', 'only whoever is up can bowl'); G.act(s, who, { k: 'bowl', at: 1, x: 0, to: 0, p: 0.5, s: 0 }, now); ok(s.phase.k === 'aim', 'a late press for an earlier go does nothing');
  const foe = s.order.find(r => s.players[r].side !== s.players.p1.side)!; G.act(s, 'p1', { k: 'trick', t: 'ice', on: foe }, now); ok(s.laid.length === 1 && !s.players.p1.tricks.includes('ice'), 'a trick is laid once'); G.act(s, 'p0', { k: 'trick', t: 'ice', on: 'p2' }, now); G.act(s, 'p0', { k: 'trick', t: 'ice', on: 'p0' }, now); ok(s.laid.length === 1, 'not on your own side'); safe(s);
  until(s, () => !!s.go && s.go.who === foe && s.go.frame > 0 && s.phase.k === 'ready') || until(s, () => !!s.go && s.go.trick === 'ice'); ok(s.go!.trick === 'ice' && s.go!.by === 'p1' && !s.laid.length, 'and is waiting for them on their next go');
  until(s, () => !!s.go && s.go.who === 'p1' && s.phase.k === 'aim'); ok(viewFor(s, null).go!.rails && !viewFor(s, null).players.find(p => p.rid === 'p0')!.rails, 'rails are for those who chose them'); const junk = [{}, { k: 'constructor' }, { k: 'bowl' }, { k: 'aim', x: NaN, to: 'x' }, { k: 'trick', t: '__proto__', on: 'p0' }]; for (const j of junk) { G.act(s, 'p1', j, now); G.act(s, '__proto__', j, now); } ok(s.phase.k === 'aim' && Object.keys(s.go!.aim).every(k => isFinite((s.go!.aim as any)[k])), 'nonsense is harmless');
  G.act(s, 'p1', { k: 'bowl', at: (s.phase as any).at, x: 9, to: 'x', p: 1e9, s: null }, now); ok(s.phase.k === 'roll' && s.go!.th!.x <= 0.4 && s.go!.th!.p === 1, 'and so is a cheat');
  until(s, () => !!s.go && s.go.who === 'p0' && s.phase.k === 'aim'); setOnline(s, 'p0', false, now); const t = now; until(s, () => s.phase.k !== 'aim'); ok(s.go!.elf && now - t <= T.away + 200, 'someone who has gone does not hold things up');
}
// ---- the bar ----
{
  const s = make('ak', 4, 0); G.act(s, 'p2', { k: 'bar', pw: 'beer' }, now); ok(!s.settings.bar && !s.players.p2.adult, 'the bar is shut, and wants the password'); for (const r of ['p0', 'p1']) G.act(s, r, { k: 'bar', pw: ' Booze ' }, now); ok(s.settings.bar, 'which opens it'); const lobby = viewFor(s, 'p0'); ok(!lobby.you, 'no orders in the lobby'); G.start(s, now); const menu = (r: string) => viewFor(s, r).you!.menu, strong = (r: string) => menu(r).filter(d => DRINKS.find(x => x.id === d)!.proof).length;
  ok(strong('p0') === 3, 'grown-ups get the whole bar'); ok(!strong('p1') && menu('p1').length === 3 && !strong('p3'), 'the kids\' side gets soft drinks, whatever they say'); ok(!strong('p2'), 'and so does anyone who has not given the password');
  G.act(s, 'p2', { k: 'drink', d: 'punch' }, now); ok(!s.players.p2.tipsy && !s.players.p2.drink, 'no sneaking'); G.act(s, 'p0', { k: 'drink', d: 'sherry' }, now); ok(s.players.p0.tipsy === 2 && s.players.p0.tricks.length === 5, 'two up, and two tricks with it'); G.act(s, 'p0', { k: 'drink', d: 'punch' }, now); ok(s.players.p0.tipsy === 2 && !menu('p0').length, 'one drink a go');
  until(s, () => !!s.go && s.go.who === 'p0'); ok(viewFor(s, null).go!.tipsy === 2 && !menu('p0').length, 'the lane swims, and nobody serves you while you bowl'); until(s, () => !s.go || s.go.who !== 'p0'); ok(s.players.p0.tipsy === 1, 'it wears off'); G.act(s, 'p0', { k: 'drink', d: 'cocoa' }, now); ok(!s.players.p0.tipsy && s.players.p0.steady, 'a soft drink sobers and steadies'); until(s, () => !!s.go && s.go.who === 'p0'); ok(viewFor(s, null).go!.steady, 'for the next go');
  until(s, () => !s.go || s.go.who !== 'p0'); ok(!s.players.p0.steady, 'and only that one'); s.players.p0.tipsy = 4; G.act(s, 'p0', { k: 'drink', d: 'punch' }, now); ok(s.players.p0.tipsy === TIPSY && s.players.p0.tricks.length <= 6, 'there is a limit');
  const t = make('solo', 2, 0); G.start(t, now); ok(!viewFor(t, 'p0').you!.menu.length, 'shut unless opened'); const u = make('solo', 2, 0); G.act(u, 'p0', { k: 'bar', pw: 'booze' }, now); G.act(u, 'p1', { k: 'bar', on: false }, now); ok(!u.settings.bar && !u.players.p0.adult, 'and anyone can shut it again'); ok(viewFor(s, null).bar!.d === 'punch', 'the TV hears the order');
}
{ const s = make('solo', 1, 0, { frames: 3 }); ok(!G.canStart(s) && solo(s), 'one person can practise'); G.start(s, now); until(s, () => s.phase.k === 'over'); ok(s.phase.k === 'over' && viewFor(s, null).players[0].frames.length === 3, 'and finish'); const t = G.newGame(s) as State; ok(Object.keys(t.players).length === 1 && t.phase.k === 'lobby' && !t.players.p0.frames.length, 'play again'); }
console.log(fails ? fails + ' FAILED' : 'pudding: all good'); process.exit(fails ? 1 : 0);
