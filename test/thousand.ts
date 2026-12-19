// 1000 to 1: rules and marking, run in Node. npm run thousandtest
import { newGame, addPlayer, addBot, start, advance, answer, decide, points, LADDER, PUZZLES, SAVE_FROM, list, setSetting, pickPuzzle, T } from '../src/thousand/engine';
import { isRight, inputFor, clean, tilesFor, wordsToNumber } from '../src/thousand/check';

let fails = 0;
const ok = (c: boolean, m: string) => { if (!c) { fails++; console.log('FAIL', m); } };

// every puzzle accepts its own answer, and rejects nonsense
for (const p of PUZZLES) {
  const how = inputFor(p);
  const v = how === 'choice' ? p.choices!.indexOf(p.a) : p.a;
  ok(isRight(p, v), `${p.id} accepts its own answer (${p.a})`);
  ok(!isRight(p, how === 'choice' ? p.choices!.findIndex(c => c !== p.a) : 'zzqx'), `${p.id} rejects a wrong answer`);
  for (const a of p.accept || []) ok(isRight(p, a), `${p.id} accepts ${a}`);
  if (how === 'tiles') ok(tilesFor(p).join('').length === p.a.replace(/[^A-Za-z]/g, '').length, `${p.id} tiles`);
  ok(LADDER.includes(p.rung), `${p.id} sits on a real rung`);
}
for (const r of LADDER) ok(PUZZLES.filter(p => p.rung === r).length >= 4, `rung ${r} has puzzles`);
console.log(PUZZLES.length, 'puzzles checked');

// typing is forgiving where it should be, strict where it must be
const byQ = (s: string) => PUZZLES.find(p => p.q.includes(s))!;
ok(isRight(byQ('largest organ'), 'skin') || inputFor(byQ('largest organ')) === 'choice', 'skin typed');
ok(isRight(byQ('three double letters'), 'bookeeper') === false, 'exact puzzles do not forgive a slip');
ok(isRight(byQ('ANGRY'), 'hungry'), 'typed answer');
ok(isRight(byQ('letters in it when written'), 'four') && isRight(byQ('letters in it when written'), '4'), 'number words');
ok(isRight(byQ('This sentence contains ___ letters'), 'thirty-eight') && isRight(byQ('This sentence contains ___ letters'), 'Thirty six'), 'self-referential sentence');
ok(isRight(byQ('111,111,111'), '12,345,678,987,654,321'), 'commas ignored in numbers');
ok(clean('The Milky Way!') === 'milkyway' && wordsToNumber('one hundred and one') === 101, 'clean-up');
const forgive = PUZZLES.find(p => inputFor(p) === 'typed' && p.a.length >= 9 && /^[A-Za-z ]+$/.test(p.a))!;
ok(isRight(forgive, forgive.a.slice(0, -1) + 'x'), 'one typo forgiven on a long typed answer: ' + forgive.a);

// points
ok(points(900) === 1 && points(100) === 10 && points(10) === 100 && points(1) === 1000, 'points are the odds');

// a whole game: one human who always answers right, saving at rung 50; bots fill in
let now = 1_000_000;
const s = newGame(42);
addPlayer(s, 'h1', 'Grandma', now); addPlayer(s, 'h2', 'Leo', now); addBot(s, now); addBot(s, now);
setSetting(s, 'lives', 2);
ok(list(s).length === 4 && new Set(list(s).map(p => p.seat)).size === 4, 'four players in different seats');
start(s, now);
const seen = new Set<string>();
let guard = 0, leoWrongAt = 0;
while (s.phase.k !== 'over' && guard++ < 5000) {
  now += 250;
  advance(s, now);
  const ph = s.phase;
  if (ph.k === 'decide') { const rung = s.ladder[s.step]; decide(s, 'h1', rung <= 50 ? 'save' : 'go'); decide(s, 'h2', 'go'); }
  if (ph.k === 'ask' && s.cur && !s.cur.answers.h1) {
    const p = s.cur.puzzle, how = inputFor(p);
    ok(!seen.has(p.id), 'no repeated puzzle in a game'); seen.add(p.id);
    answer(s, 'h1', s.cur.n, how === 'choice' ? p.choices!.indexOf(p.a) : p.a, now);
    // Leo gets the 400 rung wrong (loses a life), then the 80 rung wrong (out, halved)
    const wrong = s.cur.rung === 400 || s.cur.rung === 80;
    if (wrong && !leoWrongAt) leoWrongAt = s.cur.rung;
    answer(s, 'h2', s.cur.n, wrong ? (how === 'choice' ? p.choices!.findIndex(c => c !== p.a) : 'zzqx') : (how === 'choice' ? p.choices!.indexOf(p.a) : p.a), now);
  }
  if (ph.k === 'reveal' && s.cur?.rung === 400) ok(s.players.h2.lives === 1 && s.players.h2.status === 'in', 'a wrong answer in the Hundreds costs a life');
}
ok(s.phase.k === 'over', 'the game ends');
const g = s.players.h1, l = s.players.h2;
const expectG = LADDER.filter(r => r > 50).reduce((a, r) => a + points(r), 0);
ok(g.status === 'saved' && g.score === expectG && g.endedAt === 50, `Grandma saved at 50 with ${expectG} (got ${g.score}, ${g.status} at ${g.endedAt})`);
const leoBefore = LADDER.filter(r => r > 80 && r !== 400).reduce((a, r) => a + points(r), 0);
ok(l.status === 'out' && l.endedAt === 80 && l.score === Math.floor(leoBefore / 2), `Leo out at 80, score halved (${l.score} vs ${Math.floor(leoBefore / 2)})`);

// pass: allowed from rung 100, once, never on the 1
const s2 = newGame(7); addPlayer(s2, 'a', 'A', 0); start(s2, 0); let t = 0, passes = 0;
while (s2.phase.k !== 'over' && t < 3e6) {
  t += 250; advance(s2, t);
  if (s2.phase.k === 'decide') decide(s2, 'a', 'go');
  if (s2.phase.k === 'ask' && s2.cur && !s2.cur.answers.a) {
    const before = Object.keys(s2.cur.answers).length;
    answer(s2, 'a', s2.cur.n, null, t, true);
    if (Object.keys(s2.cur.answers).length > before) passes++;
    if (!s2.cur.answers.a) { const p = s2.cur.puzzle; answer(s2, 'a', s2.cur.n, inputFor(p) === 'choice' ? p.choices!.indexOf(p.a) : p.a, t); }
  }
}
ok(passes === 1 && s2.players.a.passUsed, 'exactly one pass, used at the first rung that allows it');
ok(s2.players.a.status === 'saved' && s2.players.a.best === 1, 'a perfect player finishes the 1 rung');
void SAVE_FROM; void pickPuzzle; void T;

console.log(fails ? `${fails} FAILED` : 'all 1000 to 1 checks passed');
if (fails) process.exit(1);
