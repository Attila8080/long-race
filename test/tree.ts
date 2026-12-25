// Top of the Tree: the lists, the answer matching, whole games played by computers in every mode, the odd corners of the rules,
// and that no view gives a secret away.
import { RULES as G, viewFor, solo, T, LADDER, type State } from '../src/tree/engine';
import { LISTS } from '../src/tree/content';
import { places } from '../src/tree/match';
import { addBot, sit, setOnline, cycleLevel } from '../src/party/seats';
let fails = 0; const ok = (c: unknown, m: string) => { if (!c) { fails++; if (fails < 40) console.log('FAIL', m); } };

// ---- the lists ----
for (const l of LISTS) {
  const says = l.items.map(a => a.says); ok(l.items.length === 10 && l.wrong.length === 5 && l.q && l.src, `${l.cat}: ten answers, five wrong ones, a question and a source`);
  ok(l.pack === 'xmas' || l.pack === 'any', `${l.cat}: pack`); ok(l.cat.length <= 40 && l.q.length <= 100, `${l.cat}: fits`);
  l.items.forEach((a, i) => { ok(a.t.length <= 44 && a.fact, `${l.cat}: "${a.t}" fits and has a fact`); a.says.forEach(t => ok(places(t, says, l.wrong).includes(i), `${l.cat}: "${t}" finds "${a.t}", not ${places(t, says, l.wrong)}`)); ok(places(a.t, says, l.wrong).length === 1 || /Band Aid|Bleak/.test(a.t), `${l.cat}: "${a.t}" is one place`); });
  l.wrong.forEach(w => ok(!places(w, says, l.wrong).length, `${l.cat}: "${w}" is wrong, but counts as ${places(w, says).map(i => l.items[i].t)}`));
}
ok(new Set(LISTS.map(l => l.cat)).size === LISTS.length, 'no list twice'); ok(LISTS.filter(l => l.pack === 'xmas').length >= 11, 'enough Christmas lists'); console.log(LISTS.length + ' lists');
const L = (cat: string) => LISTS.find(l => l.cat === cat)!, at = (cat: string, t: string) => places(t, L(cat).items.map(a => a.says), L(cat).wrong).map(i => i + 1).join();
for (const [cat, t, want] of [['US presidents', 'Bush', '4,6'], ['US presidents', 'reagen', '7'], ['US presidents', 'kennedy', ''], ['Kings and queens', 'George II', ''], ['Kings and queens', 'george iii', '10'], ['Kings and queens', 'Edward', ''], ['Marvel', 'Iron Man', '1'], ['Marvel', 'iron man 4', ''], ['Marvel', 'iron man 3', '7'], ['Pixar', 'Toy story 3', ''], ['Pixar', 'the incredables', '6'], ['Africa', 'nigeria', ''], ['Africa', 'South Sudan', ''], ['The biggest countries', 'the USA', '4'], ['The biggest countries', 'Austria', ''], ['The biggest countries', 'austrailia', '6'], ['High mountains', 'mt everest', '1'], ['Four-letter countries', 'iran', '4'], ['Doctor Who', 'baker', '4,6'], ['The decathlon', '200m', ''], ['The decathlon', '100m', '1'], ['Football champions', 'Leicester City', ''], ['Top dogs', 'King Charles spaniel', ''], ['Top dogs', 'spaniel', '2,6'], ['Premier League goals', 'Joe Cole', ''], ['Eighties Christmas number ones', 'Band Aid', '5,10'], ['Favourite carols', 'In the bleak midwinter', '2,6']] as string[][]) ok(at(cat, t) === want, `${cat}: "${t}" → "${want}", got "${at(cat, t)}"`);

/** what a screen may know */
function checkSecrets(s: State) {
  for (const id of [null, ...s.order]) {
    const v = viewFor(s, id), c = s.cl, r = v.round, flat = JSON.stringify({ ...v, you: 0 });
    ok(!/"votes"|"ideas"|"says"|"wrong"|"missed"|"offer"/.test(flat), 'no votes, ideas or answer lists in public'); ok(id || !v.you, 'the TV has no private part');
    if (!r) continue;
    const all = ['reveal', 'score', 'finalshow', 'over'].includes(v.phase.k), x = s.fin || c!;
    r.slots.forEach((a, i) => ok(!a || all || i in x.shown || (!s.fin && c!.lost.includes(i)), 'a hidden answer stays hidden'));
    ok(v.phase.k !== 'said' || !('hit' in v.phase), 'nobody is told early whether it is right');
    ok(['round', 'vote', 'choose', 'picked', 'guess', 'finalintro'].includes(v.phase.k) === !r.q, `the question comes after the predictions (${v.phase.k})`);
    ok(s.fin || c!.end || !Object.keys(r.guesses).length, 'predictions stay secret until the climb is over');
    if (v.you) { ok(v.you.rid === id, 'own private part'); ok(!v.you.choices.length || s.players[id!].help, 'choices only for those who asked'); ok(!v.you.poacher || s.players[id!].side !== c!.side, 'only the others poach'); }
  }
}
const seen: Record<string, number> = {}; let games = 0; const mins: Record<string, number[]> = {};
for (const teams of ['pick', 'random', 'solo']) for (let n = 2; n <= 8; n++) for (let g = 0; g < 9; g++) {
  const s = G.newGame() as State; s.settings.teams = teams; s.settings.length = 1 + (g % 3); s.settings.pack = ['mix', 'xmas', 'any'][Math.floor(g / 3)];
  for (let i = 0; i < n; i++) addBot(G, s); Object.keys(s.players).forEach((r, i) => { for (let k = 0; k < (i + g) % 3; k++) cycleLevel(G, s, r); if (g % 2) s.players[r].help = true; });
  ok(!G.canStart(s), 'can start: ' + G.canStart(s)); let now = 1e6, guard = 0, last = -1; const t0 = now, lists: number[] = []; G.start(s, now);
  while (s.phase.k !== 'over' && guard++ < 60000) {
    now += 250; G.advance(s, now); if (s.v === last) continue; last = s.v; seen[s.phase.k] = (seen[s.phase.k] || 0) + 1; if (g < 3) checkSecrets(s);
    if (s.phase.k === 'picked') lists.push(s.cl!.q); if (s.phase.k === 'ended') { seen[s.cl!.end] = 1; const c = s.cl!; ok(c.end !== 'fall' || !c.spare, 'a fall takes two slips'); ok((c.got[c.by] || 0) === (c.end === 'fall' ? 0 : LADDER[c.height]), 'the ladder pays'); ok(c.end !== 'stop' || c.height >= 5, 'nobody stops before five'); }
  }
  ok(s.phase.k === 'over', `${teams} for ${n} ends (${s.phase.k})`); checkSecrets(s); games++; ok(s.settings.pack === 'xmas' || new Set(lists.concat(s.fin!.q)).size === lists.length + 1, 'no list twice in a game');
  if (solo(s)) { const u = s.order.map(r => s.players[r].ups); ok(Math.max(...u) === Math.min(...u), 'solo: everyone climbs as often'); } else ok(['A', 'B'].every(x => s.order.reduce((t, r) => t + (s.players[r].side === x ? s.players[r].pts : 0), 0) === s.scores[x]), 'the people on a side add up to its score');
  const k = (teams === 'solo' ? 'solo ' + n : 'teams') + ' ' + ['quick', 'normal', 'long'][g % 3]; (mins[k] = mins[k] || []).push((now - t0) / 60000);
}
for (const k of ['vote', 'choose', 'guess', 'climb', 'judge', 'ended', 'poach', 'poached', 'reveal', 'score', 'turn', 'tried', 'finalshow', 'over', 'stop', 'fall']) ok(seen[k], 'the games reached: ' + k);
console.log(games + ' games. Minutes, computers only: ' + ['teams quick', 'teams normal', 'teams long', 'solo 4 normal', 'solo 8 normal'].map(k => k + ' ' + (mins[k].reduce((a, b) => a + b) / mins[k].length).toFixed(0)).join(', '));

// ---- the odd corners, by hand: two teams of two people ----
{
  const s = G.newGame() as State; ['p1', 'p2', 'p3', 'p4'].forEach((r, i) => { sit(G, s, r, 'N' + i); G.act(s, r, { k: 'side', s: i < 2 ? 'A' : 'B' }, 0); });
  let now = 1000; const go = (k: string) => { let i = 0; while (s.phase.k !== k && i++ < 40000) { now += 100; G.advance(s, now); } ok(s.phase.k === k, 'reached ' + k + ', at ' + s.phase.k); };
  G.start(s, now); go('vote'); const c = () => s.cl!, side = c().side, us = s.order.filter(r => s.players[r].side === side), them = s.order.filter(r => s.players[r].side !== side);
  G.act(s, them[0], { k: 'vote', r: us[0] }, now); ok(!Object.keys(c().votes).length, 'the other side has no vote'); us.forEach(r => G.act(s, r, { k: 'vote', r: us[0] }, now)); go('guess'); ok(c().by === us[0], 'the vote decides');
  G.act(s, us[0], { k: 'guess', n: 9 }, now); ok(!(us[0] in c().guesses), "the climber can't predict"); G.act(s, us[1], { k: 'guess', n: 4 }, now); them.forEach((r, i) => G.act(s, r, { k: 'guess', n: 5 + i * 5 }, now)); go('climb');
  c().q = LISTS.indexOf(L('Pixar')); const a = (r: string, x: any) => G.act(s, r, x, now);
  a(us[1], { k: 'answer', t: 'Cars' }); ok(s.phase.k === 'climb', 'only the climber answers'); a(us[0], { k: 'stop' }); ok(s.phase.k === 'climb', 'no stopping before five');
  a(us[0], { k: 'answer', t: 'cars' }); ok(s.phase.k === 'said', 'the answer hangs'); a(them[0], { k: 'boss' }); ok(s.phase.k === 'said', "rivals can't overrule"); a(us[1], { k: 'boss' }); a(us[1], { k: 'answer', t: 'Up' }); ok(s.phase.k === 'thrown' && c().lost.length === 1, 'a right answer thrown away is lost');
  go('climb'); ok(Object.keys(c().shown).join() === '9' && c().got[us[1]] === 10, 'the replacement counts, and earns'); a(us[0], { k: 'answer', t: 'Cars' }); ok(s.phase.k === 'climb' && /already/.test(s.players[us[0]].note), 'a lost answer is gone');
  a(us[0], { k: 'ask', r: us[1] }); ok(s.phase.k === 'ask' && s.asks[side] === 2, 'asking costs one'); a(us[1], { k: 'answer', t: 'wall-e' }); ok(viewFor(s, us[0]).you!.idea!.t === 'wall-e' && !viewFor(s, them[0]).you!.idea, 'only the climber sees the idea'); a(us[0], { k: 'answer', t: 'wall-e' }); go('climb'); ok(c().got[us[1]] === 20, 'a used idea earns the helper');
  a(us[0], { k: 'clue' }); ok(!c().clue, 'no clue with a teammate there'); a(them[0], { k: 'poach', t: 'Ratatouille' }); a(them[1], { k: 'poach', t: 'Toy Story' }); a(us[0], { k: 'answer', t: 'ratatouile' }); go('climb'); ok(!c().ideas[them[0]], 'an idea the climber gets first is gone');
  a(us[0], { k: 'answer', t: 'Shrek' }); go('climb'); ok(!c().spare, 'one slip is forgiven'); for (const t of ['finding nemo', 'a bugs life']) { a(us[0], { k: 'answer', t }); go('climb'); } ok(viewFor(s, us[0]).you!.canStop, 'five: can stop');
  a(us[0], { k: 'stop' }); ok(s.phase.k === 'ended' && c().got[us[0]] === LADDER[5] && c().got[them[0]] === 20 && c().got[us[1]] === 30, 'five pays, and so do good predictions'); go('poach'); a(them[0], { k: 'pass' }); a(them[1], { k: 'poach', t: 'Toy Story' }); go('poached'); ok(c().got[them[1]] === 10 && viewFor(s, null).round!.right === 5, 'a poach earns, and is not the climber\'s');
  setOnline(s, us[0], false, now); setOnline(s, us[1], false, now); go('over'); ok(true, 'a game finishes when people leave');
}
console.log(fails ? fails + ' FAILED' : 'tree: all good'); process.exit(fails ? 1 : 0);
