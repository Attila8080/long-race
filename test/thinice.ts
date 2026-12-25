// Thin Ice: what is on the floes, the lake itself, whole games played by computers in every mode, and that no view gives a secret away.
import { RULES as G, viewFor, solo, T, CALL, HOLD, ROWS, type State } from '../src/thinice/engine';
import { SETS, SUBJECTS } from '../src/thinice/content';
import { around, colOf, joined, LANES, thin } from '../src/thinice/lake';
import { addBot, sit, setOnline, cycleLevel } from '../src/party/seats';
let fails = 0; const ok = (c: unknown, m: string) => { if (!c) { fails++; if (fails < 40) console.log('FAIL', m); } };

// ---- the words ----
for (const s of SUBJECTS) {
  const all = [...s.yes, ...s.no].map(t => t.toLowerCase()); ok(new Set(all).size === all.length, `${s.cat}: something is there twice`);
  ok(s.yes.length >= 18 && s.no.length >= 10, `${s.cat}: enough for the long lake (${s.yes.length}, ${s.no.length})`); ok(all.every(t => t.length <= 38 && t === t.trim() && t), `${s.cat}: fits a floe`); ok(s.cat.length <= 48, `${s.cat}: fits the TV`);
}
ok(new Set(SUBJECTS.map(s => s.cat)).size === SUBJECTS.length, 'no subject twice'); ok(SUBJECTS.filter(s => s.lv === 1).length >= 16, 'two full games of easier subjects');
ok(SETS.every(s => new Set(s).size === 3) && new Set(SETS.map(s => s[0])).size === SETS.length && SETS.length >= ROWS * 5, 'sets of three, none twice');

// ---- the lake ----
for (const cols of [5, 7]) {
  for (let i = 0; i < cols * LANES; i++) ok(around(i, cols).every(n => around(n, cols).includes(i) && Math.abs(colOf(n) - colOf(i)) <= 1), 'touching works both ways');
  for (let g = 0; g < 400; g++) { const l = thin(cols), n = l.filter(Boolean).length; ok(joined(l, cols) && n === cols + Math.floor(cols / 2), 'a way across, always'); for (let c = 0; c < cols; c++) { const k = l.slice(c * LANES, c * LANES + LANES).filter(Boolean).length; ok(k === 1 || k === 2, 'thin ice in every column'); } }
}

/** what a screen may know */
function secrets(s: State) {
  for (const id of [null, ...s.order]) {
    const v = viewFor(s, id), c = s.trip, f = s.last, k = v.phase.k, flat = JSON.stringify({ ...v, you: 0 }); ok(!!v.you === !!id, 'only phones have a private part'); ok(!v.you || v.you.rid === id, 'own private part');
    ok(!/"votes"|"sets"/.test(flat), 'no votes in public');
    if (c && v.trip) {
      v.trip.floes.forEach((x, i) => { ok(k === 'ashore' || !('lie' in x), 'nobody is told where the ice is thin'); ok(k === 'ashore' || !!x.t === c.floes[i].st > 0, 'words under the snow stay there'); });
      ok(k === 'advice' || k === 'step' || !Object.keys(v.trip.calls).length, 'calls are secret until they are all in');
      if (k === 'call' && v.you) ok(v.you.call === (id! in c.calls ? c.calls[id!] : null), 'own call only');
    }
    if (f && v.last && !['finalshow', 'over'].includes(k)) ok(v.last.good === -1 && !Object.keys(v.last.picks).length, 'picks and the answer wait for the ice');
    if (f && k === 'finalintro') ok(!v.last!.t.length, 'the first row is a surprise');
  }
}
const whys: Record<string, number> = {}; let games = 0, secs = 0, steps = 0, trips = 0, asks = 0, longest = 0;
for (const teams of ['pick', 'random', 'gb', 'ak', 'solo']) for (let n = 2; n <= 8; n++) for (let g = 0; g < 8; g++) {
  let s = G.newGame() as State, now = 1e6; for (let i = 0; i < n; i++) addBot(G, s); s.settings.teams = teams; s.settings.lake = g % 2 ? 7 : 5; s.settings.pack = g % 4 < 2 ? 'mix' : 'easy';
  Object.keys(s.players).forEach((r, i) => { for (let k = 0; k < (i + g) % 3; k++) cycleLevel(G, s, r); }); ok(!G.canStart(s), 'can start: ' + G.canStart(s)); G.start(s, now); const t0 = now; let was = '';
  for (let i = 0; i < 40000 && s.phase.k !== 'over'; i++) {
    now += 250; G.advance(s, now); const k = s.phase.k + ('at' in s.phase ? s.phase.at : ''), c = s.trip;
    if (k !== was) {
      was = k; secrets(s); if (s.phase.k === 'step') steps++; if (s.phase.k === 'advice') asks++;
      if (s.phase.k === 'ashore') { trips++; whys[c!.why] = (whys[c!.why] || 0) + 1; ok(c!.pot <= c!.floes.filter(x => x.st === 2).length * HOLD, 'no more in the pot than was earned'); ok((c!.why === 'fell') === (c!.lives === 0), 'three lies and in you go'); ok(c!.floes.every(x => x.st !== 2 || !x.lie) && c!.floes.every(x => x.st !== 3 || x.lie), 'true floes hold'); }
    }
  }
  games++; secs += (now - t0) / 1000; longest = Math.max(longest, (now - t0) / 1000); ok(s.phase.k === 'over', `a ${n}-player ${teams} game ends (stuck at ${s.phase.k})`);
  const l = s.order.map(r => s.players[r]); ok(l.every(p => p.trips >= 1), 'everybody crosses'); if (teams !== 'solo') { const x = (d: string) => l.filter(p => p.side === d).reduce((t, p) => t + p.trips, 0); ok(x('A') === x('B'), 'both sides cross as often'); }
  if (teams !== 'solo') for (const x of ['A', 'B']) ok(l.reduce((t, p) => t + (p.side === x ? p.pts : 0), 0) === s.scores[x], 'the people on a side add up to its score'); ok(l.every(p => p.pts % 10 === 0 && p.pts >= 0), 'round numbers'); const again = G.newGame(s) as State; ok(Object.keys(again.players).length === n && again.phase.k === 'lobby' && again.settings.teams === teams, 'play again keeps everyone');
}

// ---- people: one crossing by hand ----
function set(teams: string, names: string[]) { const s = G.newGame() as State; names.forEach(n => sit(G, s, n, n)); s.settings.teams = teams; names.forEach((n, i) => G.act(s, n, { k: 'side', s: i % 2 ? 'B' : 'A' }, 0)); return s; }
{
  const s = set('pick', ['a', 'b', 'c', 'd']); let now = 1000; const to = (k: string, max = 400000) => { const end = now + max; while (s.phase.k !== k && now < end) { now += 100; G.advance(s, now); } ok(s.phase.k === k, `reaches ${k}, is at ${s.phase.k}`); };
  ok(!G.canStart(s), 'four people, two sides'); G.start(s, now); to('vote'); const c = s.trip!, mates = s.order.filter(r => s.players[r].side === c.side), rivals = s.order.filter(r => s.players[r].side !== c.side), [me, mate] = mates;
  G.act(s, rivals[0], { k: 'vote', r: me }, now); ok(!Object.keys(c.votes).length, 'the other side has no vote'); mates.forEach(r => G.act(s, r, { k: 'vote', r: me }, now)); to('choose'); ok(c.who === me, 'the vote decides');
  const good = () => around(c.at, c.cols).find(i => c.floes[i].st === 1 && !c.floes[i].lie)!, far = c.cols * LANES - 1;
  G.act(s, me, { k: 'go', i: far }, now); G.act(s, mate, { k: 'go', i: good() }, now); G.act(s, me, { k: 'shore' }, now); G.act(s, me, { k: 'go', i: 'x' }, now); G.act(s, me, { k: 'go', i: -1 }, now); ok(s.phase.k === 'choose', 'no jumping, no going for someone else, no shortcuts');
  G.act(s, mate, { k: 'sleigh' }, now); ok(s.phase.k === 'choose', 'no sleigh for an empty pot');
  G.act(s, me, { k: 'go', i: good(), ask: true }, now); G.act(s, me, { k: 'call', i: c.pick, on: true }, now); ok(s.phase.k === 'call' && !Object.keys(c.calls).length, 'the crosser has no call'); [mate, ...rivals].forEach((r, i) => G.act(s, r, { k: 'call', i: c.pick, on: i !== 1 }, now)); to('advice');
  ok(Object.keys(viewFor(s, me).trip!.calls).length === 3 && c.pot === 0, 'the shore is heard before the step'); G.act(s, me, { k: 'step', on: false }, now); ok(s.phase.k === 'choose' && s.players[mate].pts === 0, 'backing away pays nobody');
  const i = good(); G.act(s, me, { k: 'go', i, ask: true }, now); ok(s.phase.k === 'choose', 'the shore is asked once'); G.act(s, me, { k: 'go', i }, now); G.act(s, mate, { k: 'call', i, on: true }, now); G.act(s, rivals[0], { k: 'call', i, on: false }, now); G.act(s, rivals[1], { k: 'call', i, on: true }, now); to('step');
  ok(c.pot === HOLD && s.players[mate].pts === CALL && s.players[rivals[0]].pts === 0 && s.players[rivals[1]].pts === CALL, 'a right call pays, whichever side'); to('choose');
  G.act(s, rivals[0], { k: 'sleigh' }, now); G.act(s, me, { k: 'sleigh' }, now); ok(s.phase.k === 'choose', 'only a teammate can send the sleigh'); G.act(s, mate, { k: 'sleigh' }, now); ok(s.phase.k === 'ashore' && s.scores[c.side] === HOLD / 2 + CALL && s.players[me].made, 'the sleigh brings home half');
  to('vote'); const d = s.trip!; to('choose'); const left = d.left; now += left + 200; G.advance(s, now); ok(s.phase.k === 'ashore' && d.why === 'time' && !s.players[d.who].made, 'out of time, into the water');
  to('choose'); const e = s.trip!; ok(e.side === c.side && e.who === mate, 'the other one crosses next'); setOnline(s, mate, false, now); const t = now; to('ashore'); ok(e.why === 'away' && now - t < T.away + 1000, 'someone who has gone is fetched');
  to('final'); setOnline(s, mate, true, now); const f = s.last!; ok(f.lives[me] === 2 && f.lives[mate] === 2 && Object.values(f.lives).includes(1), 'dry feet are worth a second life');
  const g0 = f.sets[0].good; s.order.forEach(r => G.act(s, r, { k: 'pick', row: 0, i: r === me ? g0 : (g0 + 1) % 3 }, now)); const pts = s.players[me].pts, sc = s.scores[c.side]; to('finalshow'); ok(s.players[me].pts === pts + 50 && s.scores[c.side] === sc + 50 && f.lives[mate] === 1, 'a right pick scores for the side too');
}
ok(Math.min(...Object.values(whys)) > 0 && whys.across > trips / 4, 'crossings end in different ways');
console.log(`${SUBJECTS.length} subjects, ${SETS.length} sets, ${games} games, ${(steps / trips).toFixed(1)} steps a crossing, ${asks} asks, ${JSON.stringify(whys)}, average ${(secs / games / 60).toFixed(1)} min, longest ${(longest / 60).toFixed(1)}`);
console.log(fails ? fails + ' FAILED' : 'all good'); process.exit(fails ? 1 : 0);
