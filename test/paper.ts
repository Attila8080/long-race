// Paper Chain: the questions, whole games played by computers in every mode, the money, the final, and that no view gives a secret away.
import { RULES as G, viewFor, decided, finalScore, links, LADDER, FULL, SHOTS, type Final, type State } from '../src/paper/engine';
import { BANK, SPARE } from '../src/paper/questions';
import { LINES } from '../src/paper/lines';
import { addBot, sit, setOnline, cycleLevel } from '../src/party/seats';
let fails = 0; const ok = (c: unknown, m: string) => { if (!c) { fails++; if (fails < 30) console.log('FAIL', m); } };

// ---- the questions ----
const all = Object.values(BANK).flat(); ok(all.length > 320, `enough questions (${all.length})`); ok(new Set(all.map(q => q.q)).size === all.length, 'none twice');
for (const q of all) { ok(q.q.length <= 62 && q.q.endsWith('?'), 'short enough to read against the clock: ' + q.q); ok(q.wrong.length === 2 && new Set([q.right, ...q.wrong]).size === 3, 'three different answers: ' + q.q); ok([q.right, ...q.wrong].every(a => a && a.length <= 26), 'answers fit a button: ' + q.q); }
for (const q of Object.values(SPARE).flat()) ok(q.right && q.wrong.length >= 2 && !q.wrong.includes(q.right), 'spare: ' + q.q);
ok(SPARE.middle.length > 150 && SPARE.hard.length > 100, 'plenty of spares'); for (const l of Object.values(LINES)) ok(l.length && l.every(x => x.length < 100), 'lines fit');

// ---- helpers ----
let now = 1e6; const make = (teams: string, people: number, bots: number, size = 'short') => {
  const s = G.newGame() as State; s.settings = { ...s.settings, teams, size };
  for (let i = 0; i < people; i++) { sit(G, s, 'p' + i, 'P' + i); if (teams !== 'solo' && teams !== 'random') G.act(s, 'p' + i, { k: 'side', s: i % 2 ? 'B' : 'A' }, now); }
  for (let i = 0; i < bots; i++) { addBot(G, s); for (let k = 0; k < i % 3; k++) cycleLevel(G, s, 'bot' + (i + 1)); } return s;
};
const until = (s: State, f: () => boolean, max = 40000) => { for (let i = 0; i < max; i++) { if (f()) return true; now += 100; G.advance(s, now); } return false; };
function safe(s: State) {
  const k = s.phase.k; for (const rid of [null, ...s.order]) {
    const v = viewFor(s, rid), flat = JSON.stringify({ ...v, you: null }); ok(rid ? v.you!.rid === rid : !v.you, 'the private part goes to its owner'); ok(!/"(used|glue|backs|votes|qs|easy)":/.test(flat), 'no workings');
    if (k === 'ask') ok(v.q!.ok === -1 && v.q!.pick === -1 && !v.q!.along && (!v.you || v.you.hit === null), 'the right answer waits until it is marked'); if (k === 'ready' || k === 'roundintro') ok(!v.q, 'no peeping before banking');
    if (k === 'vote') ok(!v.vote!.cards.length && !v.vote!.weak, 'votes are secret'); if (k === 'votes') ok(v.vote!.cards.length === s.shown, 'one card at a time');
    if (k === 'tape') { ok(v.tape!.racers.every(r => !r.right), 'the race hides who is right'); ok(!v.you || !v.you.tape || !('ok' in v.you.tape), 'and the answers'); }
    if (k === 'back') ok(!v.you || v.you.back === (s.backs[rid!] || ''), 'who you back is yours alone');
  }
}
// ---- whole games ----
const seen = new Set<string>(); let pinched = 0, taped = 0;
for (const [teams, people, bots, size] of [['solo', 0, 8, 'normal'], ['solo', 0, 3, 'short'], ['solo', 0, 5, 'normal'], ['solo', 0, 8, 'short'], ['solo', 0, 7, 'long'], ['pick', 0, 8, 'normal'], ['random', 0, 5, 'long'], ['solo', 2, 2, 'short'], ['gb', 2, 2, 'short'], ['ak', 2, 6, 'normal'], ['pick', 0, 3, 'short'], ['solo', 0, 6, 'short']] as const) {
  const s = make(teams, people, bots, size); if (people) s.players.p0.help = true; ok(!G.canStart(s), teams + ' can start: ' + G.canStart(s)); G.start(s, now); let was = -1, at = ''; const t0 = now;
  const end = until(s, () => {
    const k = s.phase.k; if (s.v !== was) {
      was = s.v; seen.add(k); safe(s); const r = s.run; if (r && !s.fin) ok(r.banked <= FULL && r.chain <= LADDER.length && r.left >= 0, 'the chain adds up'); const key = k + ('at' in s.phase ? s.phase.at : 0);
      if (key !== at) { at = key; if (k === 'mark' && s.last.pinch) pinched++; if (k === 'tapeshow' && s.tape!.back.length) taped++; if (k === 'roundintro' && teams === 'solo') ok(links(s, '').length >= 2 && (s.round < s.rounds) === (links(s, '').length > 2), `round ${s.round} of ${s.rounds} with ${links(s, '').length} left`); if (k === 'snip') ok(s.players[s.going[s.shown]].out, 'snipped is out'); }
    } return k === 'over';
  });
  ok(end, `${teams} ${people + bots} ${size} reaches the end, stuck at ${s.phase.k}`); if (!end) continue; ok(s.round === s.rounds, 'as many rounds as promised'); const f = s.fin!, w = decided(f);
  ok(w === -1 ? f.marks[0].length === 12 : s.winner === f.ends[w], 'the winner won'); if (teams === 'solo') ok(links(s, '').length === 2, 'two at the end'); else ok(s.pot.A === finalScore(f, 0) && s.pot.B === finalScore(f, 1), 'the sides add up');
  if (process.env.SHOW) console.log(teams, people + bots, size, ((now - t0) / 60000).toFixed(1) + ' min', s.rounds + ' rounds', JSON.stringify(s.pot), f.marks.map(m => m.map(x => (x ? 'o' : 'x')).join('')).join(' '));
}
for (const k of ['intro', 'roundintro', 'ready', 'ask', 'mark', 'time', 'vote', 'votes', 'snip', 'tapeintro', 'tape', 'tapeshow', 'finalintro', 'back', 'over']) ok(seen.has(k), 'saw ' + k);
ok(taped > 0, 'the tape brings somebody back');

// ---- by hand: banking, tearing, voting, ties ----
{
  const s = make('solo', 4, 0, 'normal'); G.start(s, now); const go = (k: string) => ok(until(s, () => s.phase.k === k), 'on to ' + k), R = () => s.run!, me = () => s.q!.who, say = (right: boolean) => G.act(s, me(), { k: 'answer', n: right ? s.q!.ok : (s.q!.ok + 1) % 3, t: s.q!.t }, now);
  go('ask'); const other = s.order.find(x => x !== me())!; G.act(s, other, { k: 'answer', n: s.q!.ok, t: s.q!.t }, now); ok(s.phase.k === 'ask' && !Object.keys(s.q!.along).length, 'only the one asked may answer, and links in the chain cannot answer along');
  G.act(s, me(), { k: 'answer', n: 0, t: 'an old question' }, now); ok(s.phase.k === 'ask', 'a late tap is ignored'); say(true); ok(R().chain === 1, 'one link'); const left = R().left; now += 1000; G.advance(s, now); ok(R().left === left, 'the clock stops while an answer is marked');
  go('ready'); const w = R().who; G.act(s, other === w ? s.order.find(x => x !== w)! : other, { k: 'bank' }, now); ok(R().chain === 1, 'only the next link banks'); G.act(s, w, { k: 'go' }, now); say(true); go('ready'); G.act(s, R().who, { k: 'bank' }, now); ok(R().banked === LADDER[1] && !R().chain && s.phase.k === 'ask', 'banked, and on with it');
  say(true); go('ready'); G.act(s, R().who, { k: 'go' }, now); say(false); ok(R().banked === 2 && !R().chain && s.last.n === 1, 'torn, but the bank is safe'); go('ask');
  for (let i = 0; i < 8; i++) { if (s.phase.k === 'ready') G.act(s, R().who, { k: 'go' }, now); say(true); if (i < 7) until(s, () => s.phase.k === 'ready'); } ok(R().banked === FULL, 'a whole chain fills the bank'); go('time'); ok(s.pot[''] === FULL && R().why === 'full', 'and ends the round');
  go('vote'); const [a, b, c, d] = s.order; for (const x of ['nobody', a, null, '__proto__']) G.act(s, a, { k: 'vote', r: x }, now); ok(!s.votes[a], 'no silly votes'); G.act(s, a, { k: 'vote', r: b }, now); G.act(s, b, { k: 'vote', r: a }, now); G.act(s, c, { k: 'vote', r: a }, now); G.act(s, d, { k: 'vote', r: b }, now);
  go('tie'); const j = s.judge, t = s.tied.filter(x => x !== j)[0]; ok(s.tied.length === 2 && j, 'a tie goes to the strongest'); G.act(s, s.order.find(x => x !== j)!, { k: 'judge', r: t }, now); ok(s.phase.k === 'tie', 'and nobody else'); G.act(s, j, { k: 'judge', r: t }, now); ok(s.phase.k === 'snip' && s.players[t].out, 'who picks');
  go('ask'); G.act(s, t, { k: 'answer', n: s.q!.ok, t: s.q!.t }, now); const v0 = s.v; ok(s.q!.along[t] !== undefined && viewFor(s, null).q!.along === 0 && s.v === v0, 'a scrap answers along in secret'); say(false); ok(s.players[t].glue === 1 && viewFor(s, t).you!.hit === true, 'and gets glue for it');
  const l = links(s, '').map(p => p.rid); l.concat(t).forEach(x => setOnline(s, x, false, now)); go('over'); ok(true, 'an empty room still gets to the end');
}
// ---- pinching ----
{
  const s = make('pick', 4, 0); G.start(s, now); until(s, () => s.phase.k === 'ask'); const say = (r: boolean) => G.act(s, s.q!.who, { k: 'answer', n: r ? s.q!.ok : (s.q!.ok + 1) % 3, t: s.q!.t }, now), foe = s.order.filter(x => s.players[x].side !== s.run!.side); say(true); until(s, () => s.phase.k === 'ready'); G.act(s, s.run!.who, { k: 'go' }, now);
  foe.forEach(x => G.act(s, x, { k: 'answer', n: s.q!.ok, t: s.q!.t }, now)); say(false); ok(s.last.pinch === 1 && s.pot[s.players[foe[0]].side] === 1, 'the side that knew it pinches the torn chain');
}
// ---- the final's arithmetic ----
const fin = (a: string, b: string, base: [number, number] = [0, 0], worth = 1) => decided({ ends: ['a', 'b'], marks: [[...a].map(x => x === 'o'), [...b].map(x => x === 'o')], turn: 0, worth, base, n: [0, 0] } as Final);
ok(fin('ooo', 'xxx') === 0 && fin('oo', 'xx') === -1 && fin('ooooo', 'ooooo') === -1 && fin('ooooox', 'oooooo') === 1 && fin('oooooo', 'ooooo') === -1 && fin('xxx', 'oox') === -1 && fin('xxxxx', 'xxxxo') === 1, 'first to be out of reach'); ok(fin('', '', [100, 0], 34) === -1 && fin('xxx', 'ooo', [100, 0], 34) === -1 && SHOTS === 5, 'a big lead can still be caught');
// ---- rubbish from phones ----
{ const s = make('solo', 3, 2); for (const a of [{}, { k: 'answer' }, { k: 'answer', n: 9 }, { k: 'tape', n: 1.5 }, { k: 'vote', r: {} }, { k: 'back', r: 'p1' }, { k: 'judge' }, { k: 'side', s: 'Z' }]) for (let i = 0; i < 3; i++) { G.act(s, 'p1', a, now); G.act(s, '__proto__', a, now); } G.start(s, now); let n = 0; until(s, () => { const a = [{ k: 'answer', n: 7, t: s.q && s.q.t }, { k: 'tape', n: -1 }, { k: 'judge', r: 'p0' }, { k: 'back', r: 'constructor' }][n++ % 4]; G.act(s, 'p1', a, now); return s.phase.k === 'over'; }); ok(s.phase.k === 'over', 'nonsense does no harm'); }
console.log(`pinched ${pinched}, taped ${taped}`); console.log(fails ? `${fails} FAILED` : 'paper chain: all good'); process.exit(fails ? 1 : 0);
