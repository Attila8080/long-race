// Gingerbread Getaway: the questions, whole games played by computers in every mode, that no view gives an answer away, and the
// host refusing what it should.
import { RULES as G, viewFor, team, offers, T, HOME, FACES, type State } from '../src/getaway/engine';
import { QUESTIONS } from '../src/getaway/content';
import { addBot, sit, setOnline, cycleLevel } from '../src/party/seats';
let fails = 0; const ok = (c: unknown, m: string) => { if (!c) { fails++; console.log('FAIL', m); } };

// ---- the questions ----
for (const q of QUESTIONS) {
  const l = [q.a, ...q.no]; ok(l.length === 3 && l.every(t => t && t === t.trim()), `${q.q}: three answers`); ok(new Set(l.map(t => t.toLowerCase())).size === 3, `${q.q}: three different answers`);
  ok(q.q.length <= 56, `${q.q}: short enough to read at a run (${q.q.length})`); ok(l.every(t => t.length <= 26), `${q.q}: answers fit a button`); ok(/[?.]$/.test(q.q) && [1, 2, 3].includes(q.level) && q.cat, `${q.q}: shape`);
}
ok(new Set(QUESTIONS.map(q => q.q)).size === QUESTIONS.length, 'no question twice'); for (const n of [1, 2]) ok(QUESTIONS.filter(q => q.level === n).length >= 110, `plenty at level ${n}`); ok(QUESTIONS.filter(q => q.level === 3).length >= 30, 'some hard ones');
for (const o of offers(0).concat(offers(7000))) ok(o.high >= 1000 && o.low < o.high && o.high % 500 === 0 && o.low % 500 === 0, 'offers are sensible ' + JSON.stringify(o));

/** what a screen may know */
function checkSecrets(s: State) {
  for (const id of [null, ...s.order]) {
    const v = viewFor(s, id), k = s.phase.k, flat = JSON.stringify(v); ok(!!v.you === !!id, 'only phones have a private part'); ok(!/"help":\[[^0-9\]]|"botAt"|"pool"|"rushQs"|"votes"/.test(flat), 'no host business in a view');
    const open = k === 'show' || k === 'pushed' || ((k === 'relay' || k === 'hunt') && s.fin!.res); if (v.ask) { ok(open || v.ask.ok === -1, `the answer stays hidden (${k})`); ok(open || !Object.keys(v.ask.picks).length, `picks stay hidden (${k})`); }
    if (v.you && v.you.rush) ok(!('ok' in v.you.rush) && !!v.you.rush.res === !!s.rush[id!].res, 'the rush tells you only once you have answered');
    if (v.you && v.you.cut >= 0) { const a = k === 'rush' ? s.rush[id!].ask : s.ask!; ok(v.you.cut !== a.ok, 'a right answer is never rubbed out'); ok(s.players[id!].easy || (v.you.chasing && a.sniffed >= 0), 'only helpers and sniffers see one rubbed out'); }
  }
}
const seen: Record<string, number> = {}; let games = 0, secs = 0, won = 0, caught = 0, ran = 0;
for (const chaser of ['cpu', 'player']) for (const pace of ['all', 'one']) for (const level of ['easy', 'mix', 'hard']) for (let n = chaser === 'cpu' ? 1 : 2; n <= 8; n++) for (let g = 0; g < 3; g++) {
  const s = G.newGame() as State; Object.assign(s.settings, { chaser, pace, level, power: g }); for (let i = 0; i < n; i++) addBot(G, s); Object.keys(s.players).forEach((r, i) => { for (let k = 0; k < (i + g) % 3; k++) cycleLevel(G, s, r); if (i % 3 === 2) s.players[r].easy = true; });
  ok(!G.canStart(s), 'can start'); let now = 1e6; const t0 = now; G.start(s, now); let guard = 0, last = -1; ok(team(s).length === (chaser === 'cpu' ? n : n - 1) && (chaser === 'cpu') === !s.chaser.rid, 'one chaser, everyone else runs');
  while (s.phase.k !== 'over' && guard++ < 20000) {
    now += 250; G.advance(s, now); if (s.v === last) continue; last = s.v; seen[s.phase.k] = 1; if (g === 0) checkSecrets(s);
    for (const r of Object.values(s.runners)) { ok(r.pos <= HOME && (r.st !== 'run' || r.pos > s.chaser.pos || !s.group.includes(r.rid)), 'nobody runs on behind the chaser'); if (r.st === 'home') ok(r.pos === HOME, 'home means home'); }
    if (s.fin) ok(s.fin.pos >= 0 && s.fin.left <= T.final && s.fin.start <= 4, 'the last dash adds up');
  }
  ok(s.phase.k === 'over', `${chaser} ${pace} ${level} for ${n} ends (${s.phase.k})`); if (s.phase.k === 'over') { won += +s.phase.won; ok(s.phase.won === s.fin!.pos < s.fin!.goal, 'the right side wins'); }
  caught += Object.values(s.runners).filter(r => r.st === 'caught').length; ran += team(s).length; games++; secs += (now - t0) / 1000; ok(JSON.stringify(viewFor(s, s.order[0])).length < 12000, 'fits in one message');
  if (level === 'mix') ok(new Set(s.used).size === s.used.length, 'no question twice in a game');
}
for (const k of ['intro', 'rush', 'rushed', 'deal', 'offer', 'ready', 'ask', 'show', 'ran', 'finalintro', 'relay', 'swap', 'hunt', 'push', 'pushed', 'over']) ok(seen[k], `the games reached "${k}"`);
ok(won > games * 0.3 && won < games * 0.75, `both sides win sometimes (${won} of ${games})`); ok(caught > ran * 0.08 && caught < ran * 0.45, `some are caught, most get home (${caught} of ${ran})`);

// ---- people ----
let now = 1e6; const s = G.newGame() as State, step = (ms: number) => { now += ms; G.advance(s, now); }, k = () => s.phase.k as string, act = (r: string, a: any) => G.act(s, r, a, now);
sit(G, s, 'ann', 'Ann'); ok(G.canStart(s) !== '', 'a player chaser needs somebody to chase'); for (const [r, n] of [['bea', 'Bea'], ['cat', 'Cat'], ['dan', 'Dan']]) sit(G, s, r, n);
act('cat', { k: 'face', f: 4 }); act('dan', { k: 'easy', on: true }); act('ann', { k: 'face', f: FACES.length }); ok(s.players.ann.face === -1, 'no such chaser'); G.start(s, now); ok(s.chaser.rid === 'cat' && s.chaser.face === 4, 'the volunteer chases, as whoever they chose');
step(T.intro); ok(k() === 'rush', 'the rush'); for (const r of ['ann', 'bea', 'dan', 'cat']) for (let i = 0; i < 6; i++) { act(r, { k: 'pick', i: r === 'bea' ? (s.rush[r].ask.ok + 1) % 3 : s.rush[r].ask.ok, n: s.rush[r].n }); act(r, { k: 'pick', i: 0, n: s.rush[r].n }); step(T.miss); }
ok(s.rush.ann.hits === 6 && s.rush.bea.hits === 0, 'one answer each time'); step(T.rush); ok(k() === 'rushed' && s.runners.ann.base === 6000 && s.chaser.sniffs === 6, 'coins for runners, sniffs for the chaser'); step(T.rushed);
act('ann', { k: 'deal', i: 0 }); ok(k() === 'deal', 'only the chaser makes offers'); act('cat', { k: 'deal', i: 2 }); ok(k() === 'offer' && s.runners.ann.high === 36000 && s.runners.ann.low === -3000, 'an outrageous offer');
act('ann', { k: 'offer', o: 'high' }); act('bea', { k: 'offer', o: 'low' }); act('cat', { k: 'offer', o: 'low' }); act('dan', { k: 'offer', o: 'huge' }); ok(!s.runners.dan.pick, 'no such offer'); step(T.offer); ok(s.runners.ann.pos === 2 && s.runners.bea.pos === 4 && s.runners.dan.pos === 3, 'places on the trail'); step(T.ready);
const A = () => s.ask!, pick = (r: string, right: boolean) => act(r, { k: 'pick', q: A().q, i: right ? A().ok : (A().ok + 1) % 3 });
act('cat', { k: 'sniff' }); ok(viewFor(s, 'cat').you!.cut >= 0 && viewFor(s, 'ann').you!.cut === -1 && s.chaser.sniffs === 5, 'a sniff is private'); act('ann', { k: 'pick', q: -1, i: 0 }); ok(!('ann' in A().picks), 'an answer to an older question is ignored');
pick('cat', true); ok(A().until <= now + 8000, 'the clock runs down once the chaser is in'); pick('ann', false); pick('ann', true); pick('bea', true); ok(k() === 'ask', 'waits for Dan'); pick('dan', true); ok(k() === 'show' && s.runners.ann.pos === 2 && s.runners.bea.pos === 5 && s.chaser.pos === 1, 'everybody moves; the first answer counts');
step(T.show); pick('cat', true); pick('ann', false); pick('bea', true); pick('dan', true); ok(s.runners.ann.st === 'caught', 'Ann is caught'); step(T.show); for (let i = 0; i < 4; i++) { if (k() === 'ask') { pick('cat', false); for (const r of ['bea', 'dan']) if (s.runners[r].st === 'run') pick(r, true); step(T.show); } } ok(s.runners.bea.st === 'home' && s.runners.dan.st === 'home' && k() === 'ran', 'the others get home');
step(T.ran); ok(k() === 'finalintro' && s.fin!.start === 2, 'a head start for two: ' + s.fin!.start); step(T.finalintro); ok(k() === 'relay', 'the relay'); const h = s.fin!.holder; ok(h !== 'ann' && h !== 'cat', 'only those who got home carry the baton'); pick('ann', true); ok(s.fin!.goal === 2, 'not Ann'); pick(h, true); ok(s.fin!.goal === 3, 'a step'); step(T.hit); ok(s.fin!.holder !== h, 'the baton moves on');
setOnline(s, h, false, now); act(s.fin!.holder, { k: 'pass', q: A().q }); step(50); ok(s.fin!.holder !== h, 'someone who left is passed over'); setOnline(s, h, true, now); step(T.final); step(T.swap); ok(k() === 'hunt', 'the hunt'); const left = s.fin!.left;
step(3000); pick('cat', false); ok(k() === 'push' && s.fin!.left === left - 3000, 'a slip stops the clock'); pick('cat', true); act('ann', { k: 'pick', q: A().q, i: s.fin!.passed }); ok(!Object.keys(s.fin!.votes).length, 'not the chaser, and not the answer that was wrong'); for (const r of ['ann', 'bea', 'dan']) pick(r, true); step(1300); const goal = s.fin!.goal; ok(k() === 'pushed' && s.fin!.pushed && goal === 4, 'pushed at the start, so the runners gain one'); step(T.pushed);
for (let i = 0; i < 4; i++) { pick('cat', true); step(T.hit); } ok(k() === 'over' && !(s.phase as any).won && s.players.cat.coins === s.fin!.pot, 'caught in the end');
const n2 = G.newGame(s) as State; n2.players.ann.keen = false; G.start(n2, now); ok(n2.chaser.rid !== 'cat', 'somebody else has a go at chasing');
for (const bad of [{}, { k: 'pick' }, { k: 'pick', i: 7, q: 0 }, { k: 'offer', o: {} }, { k: 'deal', i: '1' }]) for (const r of n2.order) G.act(n2, r, bad, now); G.act(n2, '__proto__', { k: 'pick', i: 0 }, now);
// everybody's phone dies: the clock still brings it to an end
for (const r of n2.order) setOnline(n2, r, false, now); let guard = 0; while (n2.phase.k !== 'over' && guard++ < 4000) { now += 1000; G.advance(n2, now); } ok(n2.phase.k === 'over', 'a game nobody plays still ends');
console.log(fails ? `${fails} FAILED` : `getaway ok: ${QUESTIONS.length} questions, ${games} games, about ${Math.round(secs / games / 60)} minutes each, runners won ${won}, ${Math.round((caught / ran) * 100)}% caught`); process.exit(fails ? 1 : 0);
