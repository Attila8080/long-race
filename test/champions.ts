// Champions: the boards, the answer matching, whole games played by computers in every mode, and that no view gives a secret away.
import { RULES as G, viewFor, solo, sidesNow, T, PURSE, type State } from '../src/champions/engine';
import { BOARDS } from '../src/champions/content';
import { find, norm } from '../src/champions/match';
import { addBot, sit, setOnline, cycleLevel } from '../src/party/seats';
let fails = 0; const ok = (c: unknown, m: string) => { if (!c) { fails++; console.log('FAIL', m); } };

// ---- the boards ----
for (const b of BOARDS) {
  const says = b.answers.map(a => a.says), sum = b.answers.reduce((n, a) => n + a.p, 0);
  ok(b.answers.length >= 6 && b.answers.length <= 9, `${b.q}: ${b.answers.length} answers`); ok(sum >= 95 && sum <= 100, `${b.q}: adds up to ${sum}`);
  ok(b.answers.every((a, i) => a.p > 0 && (!i || a.p <= b.answers[i - 1].p)), `${b.q}: most popular first`);
  says.forEach((l, i) => l.forEach(t => ok(find(t, says) === i, `${b.q}: "${t}" finds "${l[0]}", not "${(says[find(t, says)] || ['nothing'])[0]}"`)));
  ok(b.wrong.length === 5, `${b.q}: five wrong ones`); b.wrong.forEach(w => ok(find(w, says) < 0, `${b.q}: wrong answer "${w}" counts as "${(says[find(w, says)] || [''])[0]}"`));
  ok(says.every(l => l[0].length <= 30), `${b.q}: fits the board`);
}
ok(new Set(BOARDS.map(b => b.q)).size === BOARDS.length, 'no question twice'); ok(BOARDS.filter(b => b.pack === 'xmas').length >= 16 && BOARDS.filter(b => b.pack === 'any').length >= 16, 'enough in each pack');
const L = [['Turkey'], ['Brussels sprouts', 'sprouts'], ['Boots'], ['Falling asleep']];
for (const [t, want] of [['TURKEY!', 0], ['the turkeys', 0], ['turky', 0], ['trukey', 0], ['sprout', 1], ['some brussel sprouts', 1], ['books', -1], ['boats', -1], ['falling alseep', 3], ['', -1], ['???', -1], ['tur', -1]] as [string, number][]) ok(find(t, L) === want, `"${t}" → ${want}, got ${find(t, L)} (${norm(t)})`);

/** what a screen may know */
function checkSecrets(s: State) {
  for (const id of [null, ...s.order]) {
    const v = viewFor(s, id), rd = s.rd, flat = JSON.stringify({ ...v, you: 0 });
    ok(!!v.you === (!!id && !!rd), 'only phones have a private part'); ok(!/"votes"|"bets"|"ideas"|"says"|"wrong"|"finals"/.test(flat), 'no votes, bets, ideas or answer lists in public');
    ok(v.phase.k === 'over' || v.players.every(p => !('purse' in p) && !('total' in p)), 'purses stay shut until the end');
    if (rd && v.round) {
      const open = ['reveal', 'score', 'finalshow', 'over'].includes(v.phase.k);
      v.round.slots.forEach((x, i) => ok(!x || open || i in rd.shown, 'a hidden answer stays hidden'));
      ok(['round', 'vote', 'picked', 'bet', 'ready', 'finalintro'].includes(v.phase.k) === !v.round.q, `the question is shown once the race to buzz starts (${v.phase.k})`);
    }
    if (v.you && rd) {
      const p = s.players[id!]; ok(v.you.rid === id && v.you.purse === p.purse, 'own purse only');
      ok(!v.you.ideas.length || (v.you.stealer === 'lead' && v.you.ideas.every(x => Object.values(s.players).some(q => q.name === x.name && q.side === p.side))), 'ideas go to their own champion');
      ok(!v.you.choices.length || p.help, 'choices only for those who asked');
    }
  }
}
const seen: Record<string, number> = {}; let games = 0, secs = 0;
for (const teams of ['pick', 'random', 'gb', 'ak', 'solo']) for (let n = 2; n <= 8; n++) for (let g = 0; g < 6; g++) {
  const s = G.newGame() as State; s.settings.teams = teams; s.settings.rounds = [3, 5, 7][g % 3]; s.settings.pack = ['mix', 'xmas', 'any'][g % 3];
  for (let i = 0; i < n; i++) addBot(G, s); Object.keys(s.players).forEach((r, i) => { for (let k = 0; k < (i + g) % 3; k++) cycleLevel(G, s, r); if (g % 2) s.players[r].help = true; });
  ok(!G.canStart(s), 'can start: ' + G.canStart(s));
  let now = 1e6; const t0 = now; G.start(s, now); let guard = 0, last = -1, lastK = '';
  while (s.phase.k !== 'over' && guard++ < 40000) {
    now += 250; G.advance(s, now); if (s.v === last) continue; last = s.v; if (g < 2) checkSecrets(s);
    if (s.phase.k !== lastK) { lastK = s.phase.k; seen[lastK] = (seen[lastK] || 0) + 1; if (s.rd && s.rd.swap.length) seen.swap = 1; if (s.rd && s.rd.stole.length) seen.stolen = 1; if (s.phase.k === 'score') { const b = BOARDS[s.rd!.q]; ok(s.rd!.pot <= b.answers.reduce((m, a) => m + a.p, 0), 'the pot is never more than the board'); } }
    if (s.rd) { ok(s.rd.strikes <= 3, 'three strikes at most'); if (s.rd.champs.length && !solo(s)) ok(s.rd.champs[0] !== s.rd.champs[1], 'two champions'); }
    ok(s.order.every(r => s.players[r].purse >= 0), 'nobody owes anything');
  }
  ok(s.phase.k === 'over', `${teams} for ${n} ends (${s.phase.k})`); checkSecrets(s); if (!solo(s)) ok(['A', 'B'].every(x => s.order.reduce((t, r) => t + (s.players[r].side === x ? s.players[r].pts + s.players[r].purse : 0), 0) === s.scores[x]), 'the people on a side add up to its score'); games++; secs += (now - t0) / 1000;
  ok(JSON.stringify(viewFor(s, s.order[0])).length < 20000, 'fits in one message'); ok(new Set(s.plan).size === s.plan.length, 'no repeats in a game');
}
for (const k of ['vote', 'picked', 'bet', 'buzz', 'answer', 'said', 'won', 'board', 'steal', 'steals', 'reveal', 'score', 'final', 'finalshow', 'swap', 'stolen']) ok(seen[k], `the games reached "${k}"`);

// ---- people: choosing sides, and the host refusing what it should ----
let now = 1e6; const s = G.newGame() as State; const step = (ms: number) => { now += ms; G.advance(s, now); };
for (const [r, n] of [['ann', 'Ann'], ['bea', 'Bea'], ['cat', 'Cat'], ['dan', 'Dan'], ['ed', 'Ed']]) sit(G, s, r, n);
ok(/5 people/.test(G.canStart(s)), 'nobody is put on a side by guesswork'); s.settings.twist = false; s.settings.rounds = 3;
for (const r of ['ann', 'bea', 'cat']) G.act(s, r, { k: 'side', s: 'A' }, now); G.act(s, 'dan', { k: 'side', s: 'B' }, now); ok(/^Ed still/.test(G.canStart(s)), 'says who has not chosen');
G.act(s, 'ed', { k: 'side', s: 'B' }, now); ok(G.canStart(s) === '', 'ready'); s.settings.teams = 'ak'; ok(G.canStart(s) !== '', 'a new kind of sides asks again'); s.settings.teams = 'gb';
setOnline(s, 'ed', false, now); sit(G, s, 'ed2', 'Ed'); ok(!s.players.ed && Object.keys(s.players).length === 5, 'coming back on another page leaves no empty seat'); setOnline(s, 'ed2', false, now); sit(G, s, 'ed', 'Ed'); G.act(s, 'ed', { k: 'side', s: 'B' }, now);
addBot(G, s); ok(sidesNow(s).bot1 === 'B', 'the computer evens it up'); delete s.players.bot1;
G.start(s, now); const board0 = () => BOARDS[s.rd!.q], phase = () => s.phase as any;
step(T.intro); step(T.round); ok(phase().k === 'vote', 'the vote'); G.act(s, 'ann', { k: 'vote', r: 'dan' }, now); ok(!s.rd!.votes.ann, "no voting for the other side's champion");
for (const r of ['ann', 'bea', 'cat']) G.act(s, r, { k: 'vote', r: 'bea' }, now); G.act(s, 'dan', { k: 'vote', r: 'ed' }, now); step(100); ok(phase().k === 'vote', 'waits for Ed'); G.act(s, 'ed', { k: 'vote', r: 'ed' }, now); step(100);
ok(phase().k === 'picked' && s.rd!.champs.join() === 'bea,ed', 'Bea and Ed go up'); step(T.picked);
G.act(s, 'bea', { k: 'bet', on: 'ed', stake: 10 }, now); ok(!s.rd!.bets.bea, 'champions cannot bet'); G.act(s, 'ann', { k: 'bet', on: 'ed', stake: 999 }, now); ok(!s.rd!.bets.ann, 'no bets beyond the purse');
G.act(s, 'ann', { k: 'bet', on: 'ed', stake: 50 }, now); G.act(s, 'cat', { k: 'bet', on: 'bea', stake: 25 }, now); G.act(s, 'dan', { k: 'nobet' }, now); step(100); ok(phase().k === 'ready', 'all bets are in');
G.act(s, 'ed', { k: 'buzz' }, now); ok(phase().k === 'ready', 'no buzzing before the question'); step(T.ready); G.act(s, 'ann', { k: 'buzz' }, now); ok(phase().k === 'buzz', 'only champions buzz');
G.act(s, 'bea', { k: 'buzz' }, now); G.act(s, 'ed', { k: 'buzz' }, now + 1); ok(phase().k === 'answer' && phase().by === 'bea', 'first to buzz answers');
G.act(s, 'ed', { k: 'answer', t: board0().answers[0].says[0] }, now); ok(phase().k === 'answer', 'out of turn'); G.act(s, 'bea', { k: 'answer', t: board0().answers[2].says[0] }, now); ok(phase().hit === 2, 'third best'); step(T.said);
ok(phase().k === 'answer' && phase().by === 'ed', 'Ed can beat it'); G.act(s, 'ed', { k: 'answer', t: 'zzzz' }, now); step(T.said);
ok(phase().k === 'won' && phase().by === 'bea', 'Bea wins the head to head'); ok(s.players.ann.purse === 0 && s.players.cat.purse === PURSE + 25 && s.players.dan.purse === 75, 'bets are paid, and the smaller side started with more'); ok(/^Somebody bet/.test(s.rd!.gossip), 'gossip names nobody: ' + s.rd!.gossip);
step(T.won); ok(phase().k === 'board' && s.players[phase().by].side === 'A' && phase().by !== 'bea', 'a teammate goes next'); const by = phase().by;
G.act(s, by, { k: 'answer', t: board0().answers[2].says[0] }, now); ok(phase().k === 'board' && /already/.test(s.players[by].note), 'an answer already up costs nothing');
G.act(s, 'dan', { k: 'idea', t: board0().answers[0].says[0] }, now); ok(viewFor(s, 'ed').you!.ideas.length === 0, 'ideas wait for the steal');
setOnline(s, by, false, now); step(T.away + 1); ok(phase().k === 'board' && phase().by !== by && !s.rd!.strikes, 'someone who left is passed over, with no strike'); setOnline(s, by, true, now);
for (let i = 0; i < 3; i++) { G.act(s, phase().by, { k: 'answer', t: 'wrong ' + 'xyz'[i] + 'qqq' }, now); step(T.said); }
ok(phase().k === 'steal', 'three strikes and they can steal: ' + phase().k); ok(viewFor(s, 'ed').you!.ideas[0].name === 'Dan' && !viewFor(s, 'ann').you!.ideas.length, "Dan's idea is on Ed's phone only");
G.act(s, 'bea', { k: 'steal', t: 'x' }, now); ok(!s.rd!.ideas.bea, 'no stealing from yourself'); G.act(s, 'ed', { k: 'steal', t: board0().answers[0].says[0] }, now); step(100); ok(phase().k === 'steals' && phase().list[0].hit === 0, 'the steal'); step(T.steals);
{ const p = board0().answers.map(a => a.p); ok(s.scores.B === p[0] + p[2] && s.scores.A === 20 && s.players.bea.pts === 20, 'the thieves take the pot, and Bea keeps the head to head'); ok(s.players.ed.pts + s.players.dan.pts === s.scores.B && Math.abs(s.players.ed.pts - s.players.dan.pts - p[0]) < 2, 'the stolen answer is his, and they share the rest'); }
step(60000); step(60000); ok(phase().k === 'round' && s.rd!.n === 1, 'round two'); step(T.round); ok(!viewFor(s, 'ann').you!.vote.includes('bea') && viewFor(s, 'ann').you!.vote.length === 2, 'last time\'s champion sits this vote out');
G.act(s, '__proto__', { k: 'vote', r: 'ann' }, now); for (const bad of [{}, { k: 'vote', r: {} }, { k: 'answer', t: null }, { k: 'final', t: ['x'] }, { k: 'bet' }]) for (const r of s.order) G.act(s, r, bad, now); ok(true, 'nonsense is ignored');
// nobody touches a phone again: the clock still brings it to an end
let guard = 0; while (phase().k !== 'over' && guard++ < 500) step(61000); ok(phase().k === 'over', 'a game nobody plays still ends');
console.log(fails ? `${fails} FAILED` : `champions ok: ${BOARDS.length} boards, ${games} games, about ${Math.round(secs / games / 60)} minutes each with computers`); process.exit(fails ? 1 : 0);
