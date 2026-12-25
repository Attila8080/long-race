// Window Shoppers: the stock, whole games played by computers in every mode, the sums, and that no view gives a price or a bid away.
import { RULES as G, viewFor, T, GAMES, POTS, WHEEL, RUNGS, HILO, wheelSum, type State, type GameId } from '../src/shoppers/engine';
import { SMALL, THINGS, WINDOWS, SOURCES, pounds, money } from '../src/shoppers/items';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { addBot, sit, setOnline, cycleLevel } from '../src/party/seats';
let fails = 0; const ok = (c: unknown, m: string) => { if (!c) { fails++; if (fails < 40) console.log('FAIL', m); } };

// ---- the stock ----
const all = [...SMALL, ...THINGS, ...WINDOWS.flatMap(w => w.items)];
for (const x of all) { ok(x.n && x.d && x.e && Number.isInteger(x.p) && x.p > 0, `${x.n}: complete`); ok(SOURCES[x.s], `${x.n}: has a source`); ok(x.n.length <= 38 && x.d.length <= 72, `${x.n}: fits its label`); }
for (const k of Object.keys(SOURCES)) { ok(all.some(x => x.s === k), `source ${k} is used`); ok(/^https:/.test(SOURCES[k].url) && /202\d/.test(SOURCES[k].when), `source ${k} says where and when`); }
for (const l of [SMALL, THINGS]) ok(new Set(l.map(x => x.n + x.d)).size === l.length, 'nothing is listed twice');
ok(SMALL.every(x => x.p < 1000) && THINGS.every(x => x.p >= 800), 'little things are small, prizes are not'); ok(THINGS.filter(x => x.p >= HILO[0] * 100 && x.p <= HILO[1] * 100).length >= 20, 'enough prizes for Higher, Lower'); ok(WINDOWS.every(w => w.items.length === 3), 'three prizes to a window');
// every prize has its own photo, small enough for a slow TV, and whoever took it is thanked
const DIR = 'src/shoppers/public/pics/', pics = readdirSync(DIR), credits: { file: string; by: string; from: string; licence: string }[] = JSON.parse(readFileSync('src/shoppers/credits.json', 'utf8')), thanks = readFileSync('src/shoppers/public/credits.html', 'utf8');
const shown = new Set(all.map(x => x.f + '.jpg')); for (const f of shown) ok(pics.includes(f), `${f}: the photo is there`); for (const f of pics) { ok(shown.has(f), `${f}: the photo is used`); ok(statSync(DIR + f).size < 130000, `${f}: small enough`); const c = credits.find(x => x.file === f); ok(c && c.by && c.licence && /^https?:/.test(c.from) && thanks.includes(c.from.replace(/&/g, '&amp;')), `${f}: credited`); }
for (const l of [SMALL, THINGS]) ok(new Set(l.map(x => x.f)).size === l.length, 'no photo stands for two prizes'); ok(shown.size >= 1000, 'a thousand prizes');
ok(money(315) === '£3.15' && money(1476500) === '£14,765' && money(8999) === '£89.99' && money(60) === '£0.60' && pounds(8999) === 9000, 'prices are written properly');
ok(WHEEL.slice().sort((a, b) => a - b).join() === Array.from({ length: 20 }, (_, i) => (i + 1) * 5).join(), 'the wheel has every 5p from 5p to £1');

/** what a screen may know */
function secrets(s: State) {
  const k = s.phase.k, rd = s.rd, f = s.fin;
  for (const id of [null, ...s.order]) {
    const v = viewFor(s, id), y = v.you; ok(!!y === !!id, 'only phones have a private part');
    if (v.round && rd) {
      if (k === 'bid') ok(!('p' in v.round.item) && !v.round.bids && !v.round.winners.length, 'no price and no bids while people are bidding');
      if (k === 'bids' && rd.over && !rd.cap) ok(!('p' in v.round.item), 'the price stays secret when everybody bids again');
      if (k === 'play') { v.round.items.forEach((x, i) => ok(!('p' in x) || (rd.game === 'ladder' && i < rd.step), `${rd.game}: no price during play`)); ok(!v.round.order && !v.round.balls && !/"(guess|calls|left)":\{/.test(JSON.stringify(v.round)), `${rd.game}: answers stay secret`); }
      if (k === 'play' && rd.game === 'ladder') ok(v.round.items.length === rd.step + 1, 'the next little thing is not shown early');
    }
    if (v.fin && f && ['win1', 'win2', 'fbid'].includes(k)) { ok(v.fin.windows.every(w => !w.total && w.items.every(x => !('p' in x))) && !v.fin.bids, 'the windows keep their prices'); if (k === 'win1') ok(v.fin.windows.length === 1 && !v.fin.on, 'the second window is not shown, nor who passed'); }
    if (y) { ok(!y.tip || s.wheel!.best.includes(id!), 'only the wheel winner gets the tip'); ok(!y.choices.length || s.players[id!].help, 'choices only for those who asked'); const mates = s.order.filter(r => r !== id && s.players[r].side === s.players[id!].side).map(r => s.players[r].name); ok(y.mates.every(m => mates.includes(m.name)), "only your own side's bids"); }
    ok(JSON.stringify(v).length < 20000, 'fits in one message');
  }
}
const seen: Record<string, number> = {}, pts: Record<string, number[]> = {}; let games = 0, secs = 0;
for (const teams of ['solo', 'gb', 'ak', 'pick', 'random']) for (let n = 2; n <= 8; n++) for (let g = 0; g < 6; g++) {
  const s = G.newGame() as State; s.settings.teams = teams; s.settings.rounds = [2, 3, 5][g % 3];
  for (let i = 0; i < n; i++) addBot(G, s); Object.keys(s.players).forEach((r, i) => { for (let k = 0; k < (i + g) % 3; k++) cycleLevel(G, s, r); if (g % 2) s.players[r].help = true; });
  ok(!G.canStart(s), 'can start: ' + G.canStart(s)); let now = 1e6; const t0 = now; G.start(s, now); let guard = 0, last = -1, lastK = '';
  while (s.phase.k !== 'over' && guard++ < 40000) {
    now += 250; G.advance(s, now); if (s.v === last) continue; last = s.v; if (g < 3) secrets(s);
    if (s.phase.k !== lastK) { lastK = s.phase.k; seen[lastK] = (seen[lastK] || 0) + 1; const rd = s.rd; if (rd && rd.game && lastK === 'gintro') seen[rd.game] = (seen[rd.game] || 0) + 1; if (lastK === 'bids' && rd!.over) seen.over = 1;
      if (rd && (lastK === 'show' || lastK === 'drop')) for (const r in rd.got) (pts[rd.game] = pts[rd.game] || []).push(rd.got[r] / (r === rd.picker ? 2 : 1)); if (lastK === 'wheelshow') for (const r in s.wheel!.got) (pts.wheel = pts.wheel || []).push(s.wheel!.got[r]); if (lastK === 'fshow') for (const r in s.fin!.bids) (pts.final = pts.final || []).push(s.fin!.got[r] || 0); }
    ok(s.order.every(r => Number.isInteger(s.players[r].pts) && s.players[r].pts >= 0), 'whole points');
  }
  ok(s.phase.k === 'over', `${teams} for ${n} ends (${s.phase.k})`); secrets(s); games++; secs += (now - t0) / 1000;
}
for (const k of ['bid', 'bids', 'doors', 'play', 'show', 'aim', 'drop', 'score', 'spin', 'stick', 'respin', 'wheelshow', 'win1', 'win2', 'fbid', 'fshow', 'over', ...GAMES]) ok(seen[k], `the games reached "${k}"`);

// ---- people ----
let now = 1e6; const s = G.newGame() as State, step = (ms: number) => { now += ms; G.advance(s, now); }, k = () => s.phase.k as string, rd = () => s.rd!, ids = ['ann', 'bea', 'cat'];
for (const r of ids) sit(G, s, r, r[0].toUpperCase() + r.slice(1)); G.start(s, now); step(T.intro); ok(k() === 'bid', 'straight to a bid');
const item = (p: number) => { rd().item = { n: 'Thing', d: 'x', e: 'x', p, s: 'jl', f: 'x' }; }, bid = (r: string, p: number) => G.act(s, r, { k: 'bid', p }, now), pt = (r: string) => s.players[r].pts;
item(8999); bid('ann', 9000); bid('bea', 5000); bid('cat', 9100); step(50); ok(k() === 'bids' && rd().winners.join() === 'ann' && rd().got.ann === 200 && rd().got.bea === 50 && !rd().got.cat, '£89.99 counts as £90: exact, second, over'); ok(pt('ann') === 0, 'points wait for the TV'); step(T.bids); ok(pt('ann') === 200 && k() === 'doors' && rd().picker === 'ann', 'then they land, and the winner picks');
/** play one game by hand, chosen from the test's side */
const open = (g: GameId) => { rd().doors = [g, g]; rd().picker = 'ann'; s.phase = { k: 'doors', at: now }; G.act(s, 'bea', { k: 'door', g }, now); ok(k() === 'doors', 'only the winner picks'); G.act(s, 'ann', { k: 'door', g }, now); step(T.gintro); ok(k() === 'play', g + ' begins'); };
open('ladder'); const price = (i = 0) => rd().items[i].p;
for (let i = 0; i < 3; i++) { bid('ann', price(i)); bid('bea', price(i) + 95); if (!rd().ladder.cat.fell) bid('cat', price(i) + 2000); step(50); ok(k() === 'show', 'all in: ' + i); if (i === 0) ok(rd().ladder.bea.pos === 10 && rd().ladder.cat.fell && !rd().got.cat, '95p out is ten rungs; £20 out is a long drop'); step(T.show); }
ok(rd().ladder.bea.fell && rd().ladder.ann.pos === 0 && k() === 'score', `thirty rungs is too many of ${RUNGS}`); ok(rd().got.ann === 400 && rd().got.bea === 50, 'a perfect climb, doubled for the picker');
open('hilo'); const p0 = pounds(price()); bid('ann', p0 - 100); bid('ann', p0 + 100); ok(viewFor(s, 'ann').you!.hist.map(h => h.r).join() === 'up,down', 'higher, then lower'); ok(!viewFor(s, 'bea').you!.hist.length, 'and nobody else hears it'); bid('ann', p0); ok(rd().got.ann === undefined && viewFor(s, null).round!.tries!.ann.hit, 'got it'); s.players.bea.help = true; bid('bea', p0 * 1.04); ok(rd().done.bea, 'with choices, close is close enough'); s.players.bea.help = false; step(T.hilo); ok(k() === 'show' && rd().got.ann === 400 && !rd().got.cat, 'quick and right'); step(T.show);
open('line'); const right = rd().items.map((_, i) => i).sort((a, b) => price(a) - price(b)); G.act(s, 'ann', { k: 'order', l: right, done: true }, now); G.act(s, 'bea', { k: 'order', l: [right[1], right[0], right[2], right[3]], done: true }, now); G.act(s, 'cat', { k: 'order', l: [right[0], right[0], 9, 'x'] }, now); step(T.line); ok(rd().got.ann === 400 && rd().got.bea === 100 && rd().got.cat === 50, 'a line-up, half of one, and one that ran out of time'); step(T.show);
open('snow'); rd().items.forEach((x, i) => { G.act(s, 'ann', { k: 'call', i, w: pounds(x.p) > rd().tags[i] ? 'up' : 'down' }, now); G.act(s, 'bea', { k: 'call', i, w: pounds(x.p) > rd().tags[i] ? 'down' : 'up' }, now); }); step(T.snow); ok(viewFor(s, null).round!.balls!.ann === 5 && viewFor(s, null).round!.balls!.bea === 1, 'four right is five snowballs, none is one'); step(T.show); G.act(s, 'ann', { k: 'aim', c: 0 }, now); G.act(s, 'bea', { k: 'aim', c: 99 }, now); step(T.aim); ok(k() === 'drop' && rd().paths.ann.length === 5 && rd().paths.ann.every(p => p[0] === 0 && p.every(x => x >= 0 && x <= 16)), 'they fall inside the board'); ok(rd().got.bea === POTS[rd().paths.bea[0][8] / 2], 'and score where they land'); step(T.drop);
open('stock'); const sum = (l: number[]) => l.reduce((n, i) => n + price(i), 0); rd().limit = sum([0, 1]); G.act(s, 'ann', { k: 'order', l: [0, 1], done: true }, now); G.act(s, 'bea', { k: 'order', l: [0, 1, 2], done: true }, now); step(T.stock); ok(rd().got.ann === 400 && rd().got.bea === 0 && rd().got.cat === 0, 'on the nose, over, and an empty stocking'); step(T.stocks);
step(T.score); ok(k() === 'bid' && rd().n === 1, 'round two'); item(5000); bid('ann', 9000); bid('bea', 8000); bid('cat', 7000); step(50); ok(rd().over && !rd().got.ann && !('p' in viewFor(s, 'ann').round!.item), 'everybody is over'); step(T.bids); ok(k() === 'bid' && rd().cap === 7000, 'so bid again, below the lowest'); bid('ann', 7000); ok(!rd().bids.ann && /lower/.test(viewFor(s, 'ann').you!.note), 'not as high as that'); bid('ann', 6000); bid('bea', 6500); setOnline(s, 'cat', false, now); step(50); ok(k() === 'bids' && rd().winners.join() === 'ann' && !rd().got.ann, 'over again: nearest picks, no points'); setOnline(s, 'cat', true, now);
while (k() !== 'spin') step(61000);
s.wheel!.one = { ann: 100, bea: 60, cat: 80 }; step(T.spin); G.act(s, 'bea', { k: 'stick', on: false }, now); G.act(s, 'cat', { k: 'stick', on: true }, now); step(50); ok(k() === 'respin' && !('ann' in s.wheel!.two) && !('cat' in s.wheel!.two), 'a pound sits still, and only Bea spins again'); s.wheel!.two.bea = 45; step(T.respin); ok(s.wheel!.best.join() === 'ann' && s.wheel!.got.ann === 250 && s.wheel!.got.cat === 80 && !s.wheel!.got.bea && wheelSum(s.wheel!, 'bea') === 105, 'a pound, 80p, and too much'); step(T.wheelshow); step(T.finalintro);
ok(k() === 'win1' && !viewFor(s, 'ann').you!.tip, 'the first window'); G.act(s, 'ann', { k: 'pick', w: 'bid' }, now); G.act(s, 'bea', { k: 'pick', w: 'bid' }, now); G.act(s, 'cat', { k: 'pick', w: 'pass' }, now); step(50); ok(k() === 'win2' && viewFor(s, null).fin!.windows.length === 2, 'Cat passed, so there is a second'); step(T.win2); ok(viewFor(s, 'ann').you!.tip && !viewFor(s, 'bea').you!.tip, 'one price for the wheel winner');
const worth = (w: number) => pounds(WINDOWS[w].items.reduce((n, x) => n + x.p, 0)), f = s.fin!; bid('ann', worth(f.a)); bid('bea', worth(f.a) + 100); bid('cat', worth(f.b) / 2); step(50); ok(k() === 'fshow' && f.got.ann === 800 && !f.got.bea && f.got.cat === 250, 'spot on, a pound over, and half: ' + JSON.stringify(f.got)); step(T.fshow); ok(k() === 'over', 'the end');
for (const bad of [{}, { k: 'bid', p: 'x' }, { k: 'bid', p: -5 }, { k: 'bid', p: 1e30 }, { k: 'order', l: 'abc' }, { k: 'call', i: '__proto__', w: 'up' }, { k: 'aim' }, { k: 'door', g: 'x' }, { k: 'pick', w: {} }]) for (const phase of ['bid', 'play', 'aim', 'doors', 'win1', 'fbid']) { s.phase = { k: phase as any, at: now }; for (const r of [...ids, '__proto__', 'nobody']) G.act(s, r, bad, now); } ok(true, 'nonsense is ignored');
// nobody touches a phone: the clock still brings it to an end
const idle = G.newGame() as State; for (const r of ids) sit(G, idle, r, r); G.start(idle, now); let guard = 0; while (idle.phase.k !== 'over' && guard++ < 200) { now += 90000; G.advance(idle, now); } ok(idle.phase.k === 'over', 'a game nobody plays still ends');
const mean = (l: number[]) => Math.round(l.reduce((a, b) => a + b, 0) / l.length);
console.log(fails ? `${fails} FAILED` : `shoppers ok: ${SMALL.length} little things, ${THINGS.length} prizes, ${WINDOWS.length} windows, ${games} games, about ${(secs / games / 60).toFixed(1)} minutes each with computers. Average points: ${Object.keys(pts).map(x => x + ' ' + mean(pts[x])).join(', ')}`); process.exit(fails ? 1 : 0);
