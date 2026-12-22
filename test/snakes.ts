// Dad's Snakes and Ladders: rules, run in Node. npm run snakestest
import { newGame, addPlayer, addBot, start, advance, roll, change, swap, answer, walk, list, LADDERS, SNAKES, QUESTION, JOKER_SQ, EVENT_SQ, SIZE, Q, MAX_HAND, MAX_PLAYERS, T, State, setSetting, rematch, squareKind } from '../src/snakes/engine';
import { PACKS, fits, isLocal } from '../src/pack';

let fails = 0;
const ok = (c: boolean, m: string) => { if (!c) { fails++; console.log('FAIL', m); } };

// the board makes sense: no square is two things, slides never land on another feature
const special = [...QUESTION, ...JOKER_SQ, ...EVENT_SQ];
ok(new Set(special).size === special.length, 'special squares are all different');
for (const n of special) ok(!LADDERS[n] && !SNAKES[n], `square ${n} is not also a ladder or snake`);
for (const [a, b] of Object.entries(LADDERS)) { ok(b > +a, `ladder ${a} goes up`); ok(!SNAKES[b] && !LADDERS[b] && !special.includes(b), `ladder top ${b} is plain`); }
for (const [a, b] of Object.entries(SNAKES)) { ok(b < +a, `snake ${a} goes down`); ok(!SNAKES[b] && !LADDERS[b] && !special.includes(b), `snake tail ${b} is plain`); }
ok(squareKind(7) === 'question' && squareKind(1) === 'ladder' && squareKind(98) === 'snake' && squareKind(2) === 'plain', 'square kinds');
for (const q of Q) ok(q.ok >= 0 && q.ok < q.a.length, 'question answer in range: ' + q.q);

// walking: count back from 100 on a throw that's too big, never below 1
ok(walk(97, 5).join() === '98,99,100,99,98', 'count on to 100 and back');
ok(walk(97, 3).join() === '98,99,100', 'the exact number finishes');
ok(walk(2, -4).join() === '1', 'back moves stop at 1');
ok(walk(0, 3).join() === '1,2,3', 'from the start');

// many all-computer games run to the end, keeping the rules
const sp = 50; for (const k of Object.keys(T) as (keyof typeof T)[]) T[k] = Math.max(1, Math.round(T[k] / sp));
let games = 0, turns = 0, ladders = 0, snakes = 0, qs = 0;
for (let g = 0; g < 200; g++) {
  const s = newGame(1000 + g); let now = 1e6;
  const n = 2 + (g % 7);
  for (let i = 0; i < n; i++) addBot(s, now);
  setSetting(s, 'jokers', g % 3);
  start(s, now);
  let guard = 0, lastPid = '';
  while (s.phase.k !== 'over' && guard++ < 200000) {
    now += 5; advance(s, now);
    for (const p of list(s)) { if (p.pos < 0 || p.pos > SIZE) ok(false, 'position out of range'); if (p.jokers.length > MAX_HAND) ok(false, 'too many jokers'); }
    if (s.phase.k === 'turn' && s.turn.pid !== lastPid) { turns++; lastPid = s.turn.pid; }
    if (s.phase.k === 'quiz') qs++;
  }
  ok(s.phase.k === 'over', `game ${g} finished`);
  if (s.phase.k === 'over') { games++; ok(s.players[s.phase.winner].pos === SIZE, 'winner is on 100'); }
  for (const p of list(s)) { ladders += p.ladders; snakes += p.snakes; }
}
console.log(`${games} computer games finished, ~${Math.round(turns / games)} turns each, ${ladders} ladders, ${snakes} snakes, ${qs} question ticks`);

const P = (s: State): any => s.phase; // the phase, without TypeScript narrowing it between steps
// a human game: jokers do what they say
{
  const s = newGame(7); let now = 1e6;
  addPlayer(s, 'a', 'Grandma', now); addPlayer(s, 'b', 'Leo', now + 1);
  ok(!addPlayer(s, 'a', 'Grandma', now) || list(s).length === 2, 'rejoin keeps one seat');
  setSetting(s, 'jokers', 0); start(s, now);
  now += T.intro + 1; advance(s, now);
  ok(P(s).k === 'turn' && s.turn.pid === 'a', "Grandma's turn first");
  roll(s, 'b', now); ok(P(s).k === 'turn', 'Leo cannot throw on Grandma\'s turn');
  const a = s.players.a; a.jokers = ['pick', 'nudge', 'swap'];
  roll(s, 'a', now, 'pick', 4);
  ok(P(s).k === 'rolled' && P(s).total === 4 && P(s).canChange, 'choose your number: 4, and can still nudge');
  change(s, 'a', 'up', now);
  ok(P(s).k === 'rolled' && P(s).total === 5 && !a.jokers.includes('nudge'), 'nudged up to 5');
  change(s, 'a', 'keep', now);
  ok(P(s).k === 'move' && a.pos === 5, 'moving to 5');
  while (P(s).k !== 'turn' || s.turn.pid !== 'b') { now += 50; advance(s, now); if (P(s).k === 'quiz') answer(s, 'a', P(s).n, Q[P(s).q].ok, now); }
  const b = s.players.b; b.jokers = ['shield']; b.pos = 13;
  // force a throw of 3 onto the snake at 16
  b.jokers.push('pick'); roll(s, 'b', now, 'pick', 3); change(s, 'b', 'keep', now);
  ok(P(s).k === 'move' && P(s).shielded && b.pos === 16 && !b.jokers.includes('shield'), 'snake shield keeps Leo on 16');
  while (P(s).k !== 'turn' || (s.turn.pid as string) !== 'a') { now += 50; advance(s, now); }
  const before = [a.pos, b.pos];
  swap(s, 'a', 'b', now);
  ok(a.pos === before[1] && b.pos === before[0] && !a.jokers.includes('swap'), 'swap places');
  // a question: the lander goes forward 3 when right
  while (P(s).k !== 'turn') { now += 50; advance(s, now); }
  const cur = s.players[s.turn.pid]; cur.pos = 4; cur.jokers = ['pick'];
  roll(s, cur.rid, now, 'pick', 3); change(s, cur.rid, 'keep', now); // to 7, a question square
  while (P(s).k === 'move') { now += 50; advance(s, now); }
  ok(P(s).k === 'quiz', 'square 7 asks a question');
  if (P(s).k === 'quiz') { answer(s, 'a', P(s).n, Q[P(s).q].ok, now); answer(s, 'b', P(s).n, Q[P(s).q].ok, now); }
  now += 600; advance(s, now);
  ok(P(s).k === 'reveal' && P(s).ok && P(s).right.length === 2, 'both right');
  now += T.reveal + 1; advance(s, now);
  while (P(s).k === 'move') { now += 50; advance(s, now); }
  ok(cur.pos === 10, 'forward 3 to 10 (' + cur.pos + ')');
  ok(list(s).every(p => p.brains >= 1), 'everyone right earned a brain');
  const r = rematch(s);
  ok(r.phase.k === 'lobby' && list(r).length === 2 && list(r).every(p => p.pos === 0), 'rematch');
}
// exact finish: a throw past 100 lets the player stay put or count on and back
{
  const s = newGame(11); let now = 1e6;
  addPlayer(s, 'a', 'Mo', now); addPlayer(s, 'b', 'Ray', now + 1); setSetting(s, 'jokers', 0); start(s, now);
  now += T.intro + 1; advance(s, now);
  const a = s.players.a; a.pos = 97; a.jokers = ['pick', 'pick', 'pick'];
  roll(s, 'a', now, 'pick', 5);
  ok(P(s).k === 'rolled' && P(s).over && P(s).canChange, 'a 5 from 97 is too many: Mo chooses');
  change(s, 'a', 'stay', now);
  ok(P(s).k === 'note' && a.pos === 97, 'stay put on 97');
  while (P(s).k !== 'turn' || s.turn.pid !== 'a') { now += 50; advance(s, now); if (P(s).k === 'quiz') answer(s, 'b', P(s).n, 0, now); }
  roll(s, 'a', now, 'pick', 5); change(s, 'a', 'bounce', now);
  ok(P(s).k === 'move' && P(s).path.join() === '98,99,100,99,98', 'count on to 100 and back to 98');
  while (P(s).k !== 'turn' || s.turn.pid !== 'a') { now += 50; advance(s, now); if (P(s).k === 'quiz') answer(s, 'b', P(s).n, 0, now); }
  a.pos = 97; roll(s, 'a', now, 'pick', 3);
  ok(P(s).k === 'rolled' && !P(s).over, 'exactly 3 is not too many');
  change(s, 'a', 'keep', now); while (P(s).k === 'move') { now += 50; advance(s, now); }
  ok(P(s).k === 'over' && P(s).winner === 'a', 'the exact number wins');
  // a ladder to 100 still counts
  const t = newGame(12); addPlayer(t, 'a', 'Mo', now); setSetting(t, 'jokers', 0); start(t, now); now += T.intro + 1; advance(t, now);
  t.players.a.pos = 77; t.players.a.jokers = ['pick']; roll(t, 'a', now, 'pick', 3); change(t, 'a', 'keep', now);
  while (P(t).k === 'move') { now += 50; advance(t, now); }
  ok(P(t).k === 'over', 'the ladder at 80 goes all the way to 100');
  // left to the clock, a throw past 100 stays put rather than bounce onto a snake
  const u = newGame(13); addPlayer(u, 'a', 'Mo', now); setSetting(u, 'jokers', 0); start(u, now); now += T.intro + 1; advance(u, now);
  u.players.a.pos = 99; u.players.a.jokers = ['pick']; roll(u, 'a', now, 'pick', 3); // 99 -> 100 -> 99 -> 98, a snake
  now += T.decide + 1; advance(u, now);
  ok(P(u).k === 'note' && u.players.a.pos === 99, 'the clock picks staying put over the snake on 98');
}
// the table is full at 8
{ const s = newGame(3); for (let i = 0; i < 10; i++) addPlayer(s, 'p' + i, 'P' + i); ok(list(s).length === MAX_PLAYERS, '8 players at most'); }

// Dad's head and commentary: off by default, and the host can switch it on
ok(newGame(1).settings.dad === false, 'Dad is off by default');
for (const on of [true, false]) {
  const s = newGame(77); let now = 1e6; addBot(s, now); addBot(s, now); setSetting(s, 'dad', on); start(s, now);
  let seen = false, guard = 0;
  while (s.phase.k !== 'over' && guard++ < 200000) { now += 5; advance(s, now); if (s.dad) seen = true; }
  ok(seen === on, on ? 'Dad pops up when on' : 'Dad never pops up when switched off');
}
// regional packs: only questions from the chosen pack, about half of them its own
for (const pk of PACKS) {
  let asked = 0, own = 0;
  for (let seed = 1; seed <= 15; seed++) {
    const s = newGame(seed * 131); let now = 1e6, n = 0, guard = 0; addBot(s, now); addBot(s, now); setSetting(s, 'pack', pk.v); start(s, now);
    while (s.phase.k !== 'over' && guard++ < 200000) { now += 20; advance(s, now); if (s.phase.k === 'quiz' && s.phase.n !== n) { n = s.phase.n; asked++; const q = Q[s.phase.q]; ok(fits(q, pk.v), pk.name + ' game asked: ' + q.q); if (isLocal(q, pk.v)) own++; } }
    ok(rematch(s).settings.pack === pk.v, 'the pack stays for the next game');
  }
  ok(own > asked * 0.3 && own < asked * 0.7, `${pk.name}: ${own} of ${asked} questions were its own`);
}
console.log(fails ? fails + ' FAILED' : 'snakes: all good');
process.exit(fails ? 1 : 0);
