// 1000 to 1: rules and marking, run in Node. npm run thousandtest
import { newGame, addPlayer, addBot, start, advance, answer, decide, LADDER, QUICK, shareOut, nominal, tonight, skewZ, PERFECT, PUZZLES, SAVE_FROM, list, setSetting, pickPuzzle, T, timeFor, baseTime } from '../src/thousand/engine';
import { wording, inPack, ownPuzzle } from '../src/thousand/packs';
import { GL } from '../src/thousand/regional';
import type { Pack } from '../src/pack';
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

// computer players by skill (full ladder, 3 lives, one bot alone): how far they get
{
  const reach = (skill: number, rung: number) => {
    let ok = 0; const N = 300;
    for (let g = 0; g < N; g++) {
      const s = newGame(1000 + g * 7 + skill); setSetting(s, 'skill', skill); addBot(s, 0); setSetting(s, 'skill', skill); start(s, 0);
      let t = 0, best = 1000;
      while (s.phase.k !== 'over' && t < 5e6) { t += 500; advance(s, t); if (s.cur && s.phase.k === 'reveal') { const p = list(s)[0]; if (p.status === 'in') best = Math.min(best, s.cur.rung); } }
      const p = list(s)[0]; if (p.status === 'in' || best <= rung || p.endedAt <= rung && p.status === 'out') ok++;
    }
    return ok / N;
  };
  const ins5 = reach(3, 5), hard10 = reach(2, 10), norm10 = reach(1, 10), easy100 = reach(0, 100);
  console.log(`  bots reaching: Insane->5 ${(ins5 * 100).toFixed(0)}%, Hard->10 ${(hard10 * 100).toFixed(0)}%, Normal->10 ${(norm10 * 100).toFixed(0)}%, Easy->100 ${(easy100 * 100).toFixed(0)}%`);
  ok(ins5 >= 0.9 && hard10 >= 0.6 && norm10 < 0.4 && easy100 < 0.6, 'computer skills land where Attila wants them');
}
// a puzzle whose question only makes sense with its options must keep them, even low down the ladder
{
  const bad = PUZZLES.filter(p => p.type === 'choice' && inputFor(p) !== 'choice' && /\bthese\b|odd one out|which came first/i.test(p.q));
  ok(!bad.length, 'no "which of these" puzzle loses its options: ' + bad.map(p => p.id).join(','));
}
// regional packs: every puzzle still works in its pack's words, and each pack has its own at every rung
{
  ok(new Set(PUZZLES.map(p => p.id)).size === PUZZLES.length && new Set(PUZZLES.map(p => p.q + p.a)).size === PUZZLES.length, 'no puzzle is in the list twice');
  for (const [pack, total, each] of [['uk', 40, 1], ['us', 60, 2], ['gl', 100, 2]] as [Pack, number, number][]) {
    const pool = inPack(pack), own = pool.filter(p => ownPuzzle(p, pack));
    console.log(`  ${pack}: ${pool.length} puzzles, ${own.length} of its own`);
    ok(own.length >= total && pool.length >= 550, `${pack} has enough puzzles`);
    for (const r of LADDER) ok(own.filter(p => p.rung === r).length >= each, `${pack} has its own puzzles at rung ${r}`);
    for (const p of pool) {
      const before = JSON.stringify(p), w = wording(p, pack), how = inputFor(w);
      ok(JSON.stringify(p) === before, `${p.id} is not changed by its ${pack} wording`);
      ok(isRight(w, how === 'choice' ? w.choices!.indexOf(w.a) : w.a), `${p.id} accepts its own answer in ${pack} words (${w.a})`);
      if (w.choices) ok(w.choices.includes(w.a) && new Set(w.choices).size === w.choices.length, `${p.id} has four different ${pack} choices`);
      const text = [w.q, w.a, w.explain, w.cat, ...(w.choices || [])].join(' ');
      if (pack === 'us') ok(!/£|\bpence\b|\b\d+p\b|colour|metre|\blitre|\bmaths\b|favourite|\bcentre\b|theatre/i.test(text), `${p.id} reads as American: ${text}`);
      if (pack === 'gl') ok(!/£|\bpence\b|\b\d+p\b/.test(text), `${p.id} has no British money: ${text}`);
    }
    // whole games: only this pack's puzzles, about half of them its own, and no repeats
    let mine = 0, all = 0;
    for (let i = 0; i < 40; i++) {
      const g = newGame(500 + i); addPlayer(g, 'a', 'A', 0); setSetting(g, 'pack', pack); start(g, 0);
      const ids = g.plan.map(x => x.pid), ps = ids.map(id => PUZZLES.find(p => p.id === id)!);
      ok(new Set(ids).size === ids.length && ps.every(p => pool.includes(p)), `a ${pack} game only asks ${pack} puzzles, once each`);
      all += ps.length; mine += ps.filter(p => ownPuzzle(p, pack)).length;
    }
    ok(mine / all > 0.4 && mine / all < 0.6, `about half of a ${pack} game is its own (${(mine / all * 100).toFixed(0)}%)`);
  }
  const lines = GL.split('\n').filter(Boolean), count: Record<string, number> = {}; let at = '';
  for (const l of lines) { if (l[0] === '#') at = l.slice(2); else count[at] = (count[at] || 0) + 1; }
  ok(count['south asia'] === 20 && count.asia === 20 && count['south america'] === 20 && count.world === 40, 'Global is a fifth India and neighbours, a fifth the rest of Asia, a fifth South America: ' + JSON.stringify(count));
  const g = newGame(9); addPlayer(g, 'a', 'A', 0); setSetting(g, 'pack', 'us'); start(g, 0); setSetting(g, 'pack', 'gl');
  ok(g.settings.pack === 'us', 'the pack cannot change during a show');
}
// points: a perfect game is exactly 1,000, shared by the odds, at least 1 a rung
for (const L of [LADDER, QUICK]) {
  const w = nominal(L);
  ok(w.reduce((a, b) => a + b, 0) === PERFECT && w.every(x => x >= 1), `a perfect ${L.length}-rung game scores ${PERFECT} (${w.join(',')})`);
  ok(w.every((x, i) => !i || x >= w[i - 1]), 'lower rungs are never worth less');
}
{ const r = shareOut([3, 1, 999]); ok(r.reduce((a, b) => a + b, 0) === PERFECT && r[1] > r[0] && r[0] > r[2], 'shareOut follows the odds: ' + r); }
// tonight's figure: narrow, skewed low. A 900 puzzle averages about 900, rarely as low as 800, almost never above 950
{
  let u = 12345; const rand = () => { u = (u * 16807) % 2147483647; return (u - 1) / 2147483646; };
  const N = 20000, ks = Array.from({ length: N }, () => tonight(900, skewZ(rand(), rand())));
  const mean = ks.reduce((a, b) => a + b, 0) / N, low = ks.filter(k => k <= 820).length / N, high = ks.filter(k => k >= 950).length / N;
  const sorted = ks.slice().sort((a, b) => a - b), p5 = sorted[Math.floor(N * 0.05)], p95 = sorted[Math.floor(N * 0.95)];
  console.log(`  est 900 -> mean ${mean.toFixed(0)}, 5-95% ${p5}-${p95}, <=820 ${(low * 100).toFixed(1)}%, >=950 ${(high * 100).toFixed(1)}%`);
  ok(mean > 880 && mean < 905 && low > 0.002 && low < 0.06 && high < 0.01 && p95 - 900 < 900 - p5, 'tonight() is narrow and skewed towards fewer right');
  const k98 = Array.from({ length: 2000 }, () => tonight(980, skewZ(rand(), rand()))); ok(Math.min(...k98) > 930 && Math.max(...k98) < 990, 'a 98% puzzle stays in the 90s');
  const k1 = Array.from({ length: 2000 }, () => tonight(1, skewZ(rand(), rand()))); ok(k1.every(k => k >= 1 && k <= 2), 'a 1 in 1,000 stays 1 or 2');
}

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
ok(s.plan.length === LADDER.length && s.plan.reduce((a, p) => a + p.pts, 0) === PERFECT && s.plan.every((p, i) => !i || p.k <= s.plan[i - 1].k), 'tonight\'s plan: one puzzle a rung, points sum to 1,000, figures never rise');
const ptsAt = (r: number) => s.plan[LADDER.indexOf(r)].pts;
const expectG = LADDER.filter(r => r > 50).reduce((a, r) => a + ptsAt(r), 0);
ok(g.status === 'saved' && g.score === expectG && g.endedAt === 50, `Grandma saved at 50 with ${expectG} (got ${g.score}, ${g.status} at ${g.endedAt})`);
const leoBefore = LADDER.filter(r => r > 80 && r !== 400).reduce((a, r) => a + ptsAt(r), 0);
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
const passedPts = s2.history.find(r => r.results.a === 'pass')!.pts;
ok(s2.players.a.score === PERFECT - passedPts, `all right but one pass scores 1,000 minus that rung (${s2.players.a.score})`);
void SAVE_FROM; void pickPuzzle; void T;

console.log(fails ? `${fails} FAILED` : 'all 1000 to 1 checks passed');
// timer options: Rising follows the rung, a fixed choice holds until rung 10, the last ten have their own time
{
  const g = newGame(5);
  ok(g.settings.timing === 0 && g.settings.last === 60, 'default timer: rising, 60s for the last ten');
  ok(timeFor(g, 900) === baseTime(900) * 1000 && timeFor(g, 20) === baseTime(20) * 1000, 'rising timer follows the rung');
  ok(timeFor(g, 10) === 60000 && timeFor(g, 1) === 60000, 'last ten: 60s');
  setSetting(g, 'timing', 3); setSetting(g, 'last', 30);
  ok(timeFor(g, 900) === 20000 && timeFor(g, 20) === 20000 && timeFor(g, 11) === 20000, '20s up to the last ten');
  ok(timeFor(g, 10) === 30000 && timeFor(g, 5) === 30000, 'last ten: 30s');
}
if (fails) process.exit(1);
