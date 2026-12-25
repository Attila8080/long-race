// Tinsel Town: the board, the money, whole games played by computers in every mode, and that no view gives a secret away.
import { RULES as G, viewFor, rent, cap, share, mine, treeCost, deedBack, START, HAND, WISH, type State, type Deeds } from '../src/tinsel/engine';
import { SQUARES, QUARTERS, STOPS, DEEDS, CRACKERS, N, SNOW, WAGE, STAR, cell } from '../src/tinsel/town';
import { addBot, sit, setOnline, cycleLevel } from '../src/party/seats';
let fails = 0; const ok = (c: unknown, m: string) => { if (!c) { fails++; console.log('FAIL', m); } };

// ---- the town ----
ok(N === 32 && SQUARES[SNOW].k === 'snow' && SQUARES[0].k === 'home', '32 squares'); ok(QUARTERS.every(q => q.squares.length === 3 && q.rent.length === STAR + 1), 'three streets of each colour'); ok(STOPS.length === 4 && DEEDS.length === 22, '22 deeds');
ok(new Set(SQUARES.map((_, i) => cell(i).join())).size === N && SQUARES.every((_, i) => { const [a, b] = cell(i), [c, d] = cell((i + 1) % N); return Math.abs(a - c) + Math.abs(b - d) === 1; }), 'the squares go round the edge without a gap');
ok(QUARTERS.every(q => q.rent.every((r, i) => !i || r > q.rent[i - 1])), 'more trees, more rent'); ok(new Set(SQUARES.filter(s => s.g >= 0 || s.k === 'stop').map(s => s.name)).size === 22, 'no street twice'); ok(CRACKERS.every(c => c.t.length < 28 && c.s.length < 100), 'crackers fit the screen');
{
  const d: Deeds = { 1: { o: 'a', s: 'a', t: 0 } }; ok(rent(d, 1) === 10 && cap(d, 1) === 0, 'one street'); d[3] = { o: 'a', s: 'a', t: 0 }; ok(cap(d, 1) === 1 && share(d, 1) === 2, 'two: a tree each'); d[4] = { o: 'b', s: 'a', t: 0 }; ok(cap(d, 1) === STAR && rent(d, 1) === 20, 'a side has all three: double, and up to a star'); d[1].t = 4; ok(rent(d, 1) === 280, 'a star');
  for (const i of STOPS) d[i] = { o: 'b', s: 'b', t: 0 }; ok(rent(d, 5) === 200, 'four sleigh stops');
}
// ---- helpers ----
let now = 1e6; const make = (teams: string, people: number, bots: number, size = 'short') => {
  const s = G.newGame() as State; s.settings = { ...s.settings, teams, size };
  for (let i = 0; i < people; i++) { sit(G, s, 'p' + i, 'P' + i); if (teams !== 'solo' && teams !== 'random') G.act(s, 'p' + i, { k: 'side', s: i % 2 ? 'B' : 'A' }, now); }
  for (let i = 0; i < bots; i++) { addBot(G, s); for (let k = 0; k < i; k++) cycleLevel(G, s, 'bot' + (i + 1)); } return s;
};
const until = (s: State, f: () => boolean, max = 400000) => { for (let i = 0; i < max; i++) { if (f()) return true; now += 100; G.advance(s, now); } return false; };
const ph = (s: State) => s.phase as any;
/** coins only leave a purse for a reason, and nobody owes any */
function sound(s: State) {
  for (const r of s.order) ok(s.players[r].cash >= 0 && Number.isInteger(s.players[r].cash), `${s.phase.k}: ${r} has ${s.players[r].cash}`); ok(s.pot >= 0, 'the pot');
  for (const i in s.deeds) { const d = s.deeds[i]; ok(s.players[d.o] && s.players[d.o].side === d.s && !s.players[d.o].out && d.t >= 0 && d.t <= STAR, 'deed ' + i); if (SQUARES[i].k === 'stop') ok(!d.t, 'no trees at a stop'); }
}
/** purses, bids, wishes and other people's offers stay on the phone they belong to */
function safe(s: State) {
  if (s.phase.k === 'lobby' || s.phase.k === 'over' || s.phase.k === 'count') return;
  for (const rid of [null, ...s.order]) {
    const v = viewFor(s, rid), { you, ...pub } = v, flat = JSON.stringify(pub); if (rid === null) ok(!you, 'the TV has no private part');
    ok(!/"(cash|wish|shovels|bids|offers|deck|asked)":/.test(s.phase.k === 'sold' ? flat.replace('"bids":', '') : flat), `${s.phase.k}: a secret in the part everyone gets`); ok(v.players.every(p => !p.final), 'no counting before the end');
    if (you) ok(you.offers.every(o => o.from === rid || o.to === rid) && !JSON.stringify(you).includes('"bids"'), 'only my own offers');
  }
}
// ---- whole games ----
const seen = new Set<string>(), notes = new Set<string>();
for (const [teams, people, bots, size] of [['solo', 0, 4, 'normal'], ['solo', 0, 8, 'normal'], ['pick', 0, 4, 'short'], ['random', 0, 7, 'long'], ['gb', 0, 2, 'short'], ['solo', 1, 2, 'short'], ['ak', 2, 1, 'normal'], ['solo', 0, 3, 'end'], ['pick', 0, 6, 'end'], ['solo', 0, 6, 'long']] as const) {
  const s = make(teams, people, bots, size); ok(!G.canStart(s), teams + ' can start: ' + G.canStart(s)); G.start(s, now); const t0 = now, c: Record<string, number> = {}; let was = -1, at = 0;
  const end = until(s, () => { if (s.v !== was) { was = s.v; if ('at' in s.phase && s.phase.at !== at) { at = s.phase.at; const k = s.phase.k === 'note' ? 'note:' + s.phase.what : s.phase.k; c[k] = (c[k] || 0) + 1; seen.add(s.phase.k); if (s.phase.k === 'note') notes.add(s.phase.what); } sound(s); safe(s); } return s.phase.k === 'over'; });
  ok(end, `${teams} ${size} reaches the end`); const v = viewFor(s, null); ok(v.players.every(p => p.final && p.final.total === p.final.cash + p.final.deeds + p.final.trees + p.final.wish), 'the count adds up');
  if (teams !== 'solo') ok(v.sides.every(x => x.total === v.players.filter(p => p.side === x.id).reduce((a, p) => a + p.final!.total, 0)), "the people on a side add up to its total");
  if (process.env.SHOW) console.log(teams, people + '+' + bots, size, Math.round((now - t0) / 60000) + ' min', s.round + ' rounds', v.players.map(p => p.final!.total).join(), 'deals', s.newsN, JSON.stringify(c));
}
for (const k of ['intro', 'turn', 'move', 'buy', 'auction', 'sold', 'card', 'note', 'broke', 'last', 'count', 'over']) ok(seen.has(k), 'games go through ' + k);

// ---- a game by hand ----
/** throw these dice. The engine picks its own, so stand the player where they would have to be */
const land = (s: State, sq: number, d: [number, number] = [2, 1]) => { const by = ph(s).by, p = s.players[by], n = d[0] + d[1]; G.act(s, by, { k: 'roll' }, now); p.at = (sq - n + N) % N; s.doubles = 0; s.again = false; s.phase = { k: 'move', at: now, by, d, from: p.at, steps: n, wage: sq === 0 }; until(s, () => s.phase.k !== 'move'); return by; };
const turnOf = (s: State, r: string) => { s.turn = s.order.indexOf(r); s.again = false; s.phase = { k: 'turn', at: now, by: r, again: false }; };
{
  const s = make('solo', 3, 0, 'long'), P = s.players; G.start(s, now); ok(s.order.every(r => P[r].cash === START) && !Object.keys(s.deeds).length, 'a long game starts bare'); ok(new Set(s.order.map(r => P[r].wish)).size === 3, 'different wishes'); until(s, () => s.phase.k === 'turn');
  turnOf(s, 'p0'); G.act(s, 'p1', { k: 'roll' }, now); ok(s.phase.k === 'turn', 'only the player whose go it is throws'); land(s, 1); ok(ph(s).k === 'buy', 'a street for sale'); G.act(s, 'p1', { k: 'buy' }, now); ok(!s.deeds[1], 'not theirs to buy'); G.act(s, 'p0', { k: 'buy' }, now); ok(s.deeds[1].o === 'p0' && P.p0.cash === START - 60, 'bought');
  turnOf(s, 'p1'); land(s, 3); G.act(s, 'p1', { k: 'pass' }, now); ok(ph(s).k === 'auction', 'or everyone bids'); G.act(s, 'p0', { k: 'bid', n: 75 }, now); safe(s); ok(viewFor(s, 'p1').bidders.join() === 'p0' && viewFor(s, 'p1').you!.bid === -1 && viewFor(s, 'p0').you!.bid === 75, 'a bid is secret'); G.act(s, 'p0', { k: 'bid', n: 5 }, now); G.act(s, 'p1', { k: 'bid', n: 74 }, now); G.act(s, 'p2', { k: 'bid', n: 0 }, now); now += 1500; G.advance(s, now);
  ok(ph(s).k === 'sold' && s.deeds[3].o === 'p0' && P.p0.cash === START - 135 && ph(s).bids.length === 2 && P.p1.cash === START, 'the highest bid wins, once everyone is in');
  until(s, () => s.phase.k === 'turn'); G.act(s, 'p0', { k: 'plant', sq: 1 }, now); G.act(s, 'p0', { k: 'plant', sq: 1 }, now); G.act(s, 'p1', { k: 'plant', sq: 3 }, now); ok(s.deeds[1].t === 1 && !s.deeds[3].t && P.p0.cash === START - 185, 'two of a colour: one tree');
  turnOf(s, 'p1'); const pay0 = P.p0.cash; land(s, 1); ok(ph(s).what === 'rent' && ph(s).n === -40 && P.p0.cash === pay0 + 40 && P.p1.cash === START - 40, 'rent'); until(s, () => s.phase.k === 'turn');
  turnOf(s, 'p0'); land(s, 1); ok(ph(s).what === 'own', 'your own street'); until(s, () => s.phase.k === 'turn'); turnOf(s, 'p2'); land(s, 8); ok(s.pot === 100, 'bills go in the pot'); until(s, () => s.phase.k === 'turn'); turnOf(s, 'p1'); const c1 = P.p1.cash; land(s, 16); ok(P.p1.cash === c1 + 100 && !s.pot, 'the fireside pays out'); until(s, () => s.phase.k === 'turn');
  turnOf(s, 'p2'); const c2 = P.p2.cash; land(s, 0); ok(P.p2.cash === c2 + WAGE, 'wages for landing on Home, once'); until(s, () => s.phase.k === 'turn');
  // trades
  s.deeds[4] = { o: 'p1', s: 'p1', t: 0 }; G.act(s, 'p0', { k: 'offer', to: 'p1', give: [], get: [4], coins: 0 }, now); ok(!s.offers.length && P.p0.note, 'nobody gives something for nothing'); G.act(s, 'p0', { k: 'offer', to: 'p1', give: [1, 4], get: [4], coins: 0 }, now); ok(!s.offers.length, "not someone else's deed"); G.act(s, 'p0', { k: 'offer', to: 'p1', give: [], get: [4], coins: 99999 }, now); ok(!s.offers.length, 'not coins you lack');
  G.act(s, 'p0', { k: 'offer', to: 'p1', give: [], get: [4], coins: 200 }, now); ok(s.offers.length === 1, 'an offer'); safe(s); ok(viewFor(s, 'p2').you!.offers.length === 0, 'the third player knows nothing of it'); G.act(s, 'p2', { k: 'yes', id: s.offers[0].id }, now); ok(s.deeds[4].o === 'p1', 'and cannot answer it'); const a0 = P.p0.cash, a1 = P.p1.cash; G.act(s, 'p1', { k: 'yes', id: s.offers[0].id }, now); ok(s.deeds[4].o === 'p0' && P.p0.cash === a0 - 200 && P.p1.cash === a1 + 200 && !s.offers.length, 'a deal');
  for (let i = 0; i < 12; i++) G.act(s, 'p0', { k: 'plant', sq: [1, 3, 4][i % 3] }, now); ok(s.deeds[1].t === 4 && s.deeds[3].t === 4 && rent(s.deeds, 1) === 280, 'all three: up to the star'); G.act(s, 'p0', { k: 'chop', sq: 1 }, now); ok(s.deeds[1].t === 3, 'and a tree can go back');
  // owing more than you have in your purse
  G.act(s, 'p0', { k: 'plant', sq: 1 }, now); turnOf(s, 'p1'); P.p1.cash = 100; s.deeds[31] = { o: 'p1', s: 'p1', t: 0 }; s.deeds[30] = { o: 'p1', s: 'p1', t: 0 }; const rich = P.p0.cash; land(s, 1); ok(ph(s).k === 'debt' && ph(s).owe === 280, 'in debt'); G.act(s, 'p1', { k: 'offer', to: 'p2', give: [31], get: [], coins: 0 }, now); ok(!s.offers.length, 'no giving things away while you owe'); G.act(s, 'p1', { k: 'sell', sq: 31 }, now); ok(ph(s).k === 'debt' && P.p1.cash === 260, 'sold for half'); G.act(s, 'p1', { k: 'sell', sq: 30 }, now); ok(ph(s).what === 'rent' && P.p1.cash === 120 && P.p0.cash === rich + 280, 'and paid');
  until(s, () => s.phase.k === 'turn'); turnOf(s, 'p1'); P.p1.cash = 20; const r2 = P.p0.cash; land(s, 1); ok(ph(s).k === 'broke' && P.p0.cash === r2 + 20 && P.p1.cash === HAND && !P.p1.out, 'broke, and a helping hand'); until(s, () => s.phase.k === 'turn'); turnOf(s, 'p1'); land(s, 1); ok(ph(s).what === 'guest' && P.p1.cash === HAND, 'and no rent until Home'); until(s, () => s.phase.k === 'turn');
  // snowed in
  turnOf(s, 'p2'); land(s, 26); ok(ph(s).what === 'slide' && P.p2.at === SNOW && P.p2.stuck === 1, 'a snowslide'); until(s, () => s.phase.k === 'turn'); turnOf(s, 'p2'); const c3 = P.p2.cash; G.act(s, 'p2', { k: 'dig', shovel: true }, now); ok(P.p2.stuck, 'no shovel'); G.act(s, 'p2', { k: 'dig' }, now); ok(!P.p2.stuck && P.p2.cash === c3 - 50 && ph(s).k === 'turn', 'dug out for 50, and still to throw');
  const w = s.order.map(r => P[r].wish); ok(w.length === 3, 'wishes'); s.deeds[QUARTERS[P.p2.wish].squares[0]] = { o: 'p2', s: 'p2', t: 0 }; s.phase = { k: 'count', at: now }; const f = viewFor(s, null).players.find(p => p.rid === 'p2')!.final!; ok(f.wishN === 1 && f.wish === WISH, 'a wish come true');
}
// ---- teams ----
{
  const s = make('pick', 3, 0, 'long'), P = s.players; G.start(s, now); ok(P.p1.cash === 2 * START && P.p0.cash === START, 'both sides start with the same'); until(s, () => s.phase.k === 'turn'); s.deeds = { 1: { o: 'p0', s: 'A', t: 0 }, 3: { o: 'p2', s: 'A', t: 0 }, 4: { o: 'p2', s: 'A', t: 0 } };
  ok(cap(s.deeds, 1) === STAR, 'a colour is shared by the side'); turnOf(s, 'p2'); const c = P.p2.cash; land(s, 1); ok(ph(s).what === 'friend' && P.p2.cash === c, 'friends stay for nothing'); until(s, () => s.phase.k === 'turn'); G.act(s, 'p0', { k: 'offer', to: 'p2', give: [], get: [], coins: 100 }, now); ok(s.offers.length === 1, 'a present for a teammate'); G.act(s, 'p0', { k: 'offer', to: 'p1', give: [], get: [], coins: 100 }, now); ok(s.offers.length === 1 && s.offers[0].to === 'p2', 'but not for the other side');
}
// ---- people coming and going, and rubbish from a phone ----
{
  const s = make('solo', 3, 0, 'normal'); G.start(s, now); until(s, () => s.phase.k === 'turn'); const by = ph(s).by; setOnline(s, by, false, now); const t = now; until(s, () => ph(s).by !== by); ok(now - t < 8000, 'someone who has gone is passed over'); setOnline(s, by, true, now);
  for (const a of [{}, { k: 'plant', sq: 'x' }, { k: 'offer' }, { k: 'offer', to: '__proto__', give: 5, get: {}, coins: NaN }, { k: 'offer', to: 'p1', give: [1, 1, 99], get: null, coins: 'lots' }, { k: 'bid', n: -50 }, { k: 'bid', n: Infinity }, { k: 'yes', id: 'a' }, { k: 'sell', sq: 0 }, { k: 'dig' }, { k: 'constructor' }]) for (const r of ['p0', 'p1', 'p2', 'nobody', '__proto__']) G.act(s, r, a, now); sound(s);
  const saved = JSON.parse(JSON.stringify(s)) as State; now += 9e6; G.wake(saved, now); const p0 = saved.played; G.advance(saved, now + 100); ok(saved.played - p0 < 1000, 'time asleep is not play'); ok(until(saved, () => saved.phase.k === 'over'), 'a saved game plays on by itself');
}
ok(treeCost(5) === 0 && mine({}, 'a').length === 0 && deedBack({ 5: { o: 'a', s: 'a', t: 0 } }, 5) === 75, 'odds and ends');
if (process.env.SHOW) console.log([...seen].join(), '|', [...notes].join());
console.log(fails ? `${fails} failures` : 'tinsel ok'); process.exit(fails ? 1 : 0);
