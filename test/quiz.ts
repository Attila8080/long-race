// Quiz Race rules: whole games with computer players and pretend people on a fake clock.
// Run: npm run quiztest
import { newGame, addBot, addPlayer, start, advance, answer, setPace, setRounds, State, standings, places, PACES, validAnswer, setOnline, MAX_PLAYERS, rematch } from '../src/quiz/engine';
import { QUIZ, GUESS, ORDER, CROWD } from '../src/quiz/content';
import { setFamilyPack } from '../src/quiz/engine';
import { openPack, packPresent } from '../src/quiz/family';

let fails = 0;
const check = (ok: boolean, msg: string) => { if (!ok) { fails++; console.log('FAIL', msg); } };

// content sanity: four answers, valid right answer, no duplicates
for (const q of QUIZ) { check(q.a.length === 4 && q.ok >= 0 && q.ok < 4 && new Set(q.a).size === 4, 'quiz ' + q.q); }
for (const o of ORDER) check(o.items.length === 4 && new Set(o.items).size === 4, 'order ' + o.q);
for (const c of CROWD) check(c.a.length === 4, 'crowd ' + c.q);
for (const g of GUESS) check(Number.isInteger(g.ans) && g.ans >= 0, 'guess ' + g.q);
check(new Set(QUIZ.map(q => q.q)).size === QUIZ.length, 'no repeated quiz questions');
const eras = { then: 0, now: 0, any: 0 }; for (const q of QUIZ) eras[q.era]++;
console.log('content:', QUIZ.length, 'quiz', eras, GUESS.length, 'guess', ORDER.length, 'order', CROWD.length, 'crowd');

function play(rounds: number, bots: number, people: number, paces: number[], seed: number) {
  const s: State = newGame(seed); setRounds(s, rounds);
  for (let i = 0; i < people; i++) { addPlayer(s, 'p' + i, 'Person ' + i); setPace(s, 'p' + i, paces[i % paces.length]); }
  for (let i = 0; i < bots; i++) addBot(s);
  let now = 1000; start(s, now);
  check(s.phase.k === 'intro', 'started');
  const seen = new Set<string>();
  let longestAsk = 0, askStart = 0;
  while (s.phase.k !== 'over' && now < 3600e3) {
    now += 100; advance(s, now);
    if (s.phase.k === 'ask' && s.cur) {
      if (!askStart) askStart = now;
      const r = s.cur; seen.add(r.kind);
      // people answer: Person 0 quickly, others near the end of their own time, the last one never
      for (let i = 0; i < people - (people > 2 ? 1 : 0); i++) {
        const rid = 'p' + i; if (rid in r.answers) continue;
        const wait = i === 0 ? 3000 : r.ends[rid] - 2000;
        if ((i === 0 && now - askStart >= wait) || (i > 0 && now >= wait)) {
          const v = r.kind === 'quiz' ? r.item.ok : r.kind === 'guess' ? r.item.ans + i : r.kind === 'order' ? [0, 1, 2, 3] : r.kind === 'lucky' ? i % 6 : 1;
          check(answer(s, rid, r.n, v, now), 'answer accepted ' + r.kind);
          check(!answer(s, rid, r.n, v, now), 'second answer refused');
        }
      }
    } else if (askStart) { longestAsk = Math.max(longestAsk, now - askStart); askStart = 0; }
  }
  check(s.phase.k === 'over', `game ${rounds}/${bots}/${people} ended`);
  check(s.round === rounds, 'played every round');
  check(seen.size === 5, 'all five round types: ' + [...seen].join());
  const st = standings(s);
  check(st[0].score >= st[st.length - 1].score, 'standings sorted');
  return { minutes: now / 60000, longestAsk: longestAsk / 1000, top: st[0].score, low: st[st.length - 1].score, places: places(s) };
}

for (const [rounds, bots, people, paces] of [[8, 3, 0, [0]], [12, 2, 3, [0, 1, 2]], [16, 0, 8, [2]], [12, 4, 4, [0]]] as [number, number, number, number[]][]) {
  for (let seed = 1; seed <= 20; seed++) {
    const r = play(rounds, bots, people, paces, seed * 31);
    if (seed === 1) console.log(`${rounds} rounds, ${bots} bots, ${people} people: ${r.minutes.toFixed(1)} min, longest answer window ${r.longestAsk.toFixed(0)}s, scores ${r.low}..${r.top}`);
  }
}

// validation and the eight-player limit
{
  const s = newGame(5);
  for (let i = 0; i < MAX_PLAYERS; i++) check(addPlayer(s, 'x' + i, 'X'), 'seat ' + i);
  check(!addPlayer(s, 'late', 'Late'), 'ninth person refused');
  check(new Set(Object.values(s.players).map(p => p.color)).size === MAX_PLAYERS, 'eight different colours');
  const t = newGame(6); addBot(t); addBot(t); for (let i = 0; i < 7; i++) addPlayer(t, 'y' + i, 'Y');
  check(Object.keys(t.players).length === 8 && Object.values(t.players).filter(p => p.bot).length === 1, 'a person takes a computer seat');
  const r: any = { kind: 'order' }; check(validAnswer(r, [3, 1, 0, 2]) && !validAnswer(r, [0, 0, 1, 2]) && !validAnswer(r, 'x'), 'order answers checked');
  const q: any = { kind: 'quiz' }; check(!validAnswer(q, 4) && !validAnswer(q, -1) && validAnswer(q, 3), 'quiz answers checked');
}

// pace: a Plenty-of-time player gets more than twice the Standard window, and the round waits for them
{
  const s = newGame(9); addPlayer(s, 'a', 'Teen'); addPlayer(s, 'b', 'Grandad'); setPace(s, 'b', 2);
  let now = 0; start(s, now);
  while (s.phase.k !== 'ask') { now += 100; advance(s, now); }
  const r = s.cur!;
  check(r.ends.b - r.ends.a === (PACES[2].s - PACES[0].s) * 1000 * ({ quiz: 1, guess: 1.2, order: 1.5, crowd: 0.75, lucky: 0.5 } as any)[r.kind], 'Grandad gets more time');
  answer(s, 'a', r.n, 0, now + 500); now += 600; advance(s, now);
  check(s.phase.k === 'ask', 'still waiting for Grandad');
  now = r.ends.a + 2000; advance(s, now);
  check(answer(s, 'b', r.n, 1, now), 'Grandad can still answer after the Standard time is up');
  now += 100; advance(s, now);
  check((s.phase.k as string) === 'reveal', 'round ends as soon as everyone has answered');
  // a phone that drops out is not waited for
  const s2 = newGame(10); addPlayer(s2, 'a', 'A'); addPlayer(s2, 'b', 'B'); now = 0; start(s2, now);
  while (s2.phase.k !== 'ask') { now += 100; advance(s2, now); }
  answer(s2, 'a', s2.cur!.n, 0, now); setOnline(s2, 'b', false); now += 100; advance(s2, now);
  check((s2.phase.k as string) === 'reveal', 'not waiting for someone who left');
  const s3 = rematch(s); check(s3.phase.k === 'lobby' && Object.values(s3.players).every(p => p.score === 0) && Object.keys(s3.players).length === 2, 'rematch keeps players, clears scores');
}

// tailwind: last place gets +1 when they score
{
  const s = newGame(11); addPlayer(s, 'a', 'A'); addPlayer(s, 'b', 'B');
  let now = 0; start(s, now);
  let sawTail = false;
  while (s.phase.k !== 'over') {
    now += 100; advance(s, now);
    if (s.phase.k === 'ask' && s.cur && !('a' in s.cur.answers)) {
      const r = s.cur, good = r.kind === 'quiz' ? r.item.ok : r.kind === 'guess' ? r.item.ans : r.kind === 'order' ? [0, 1, 2, 3] : 0;
      answer(s, 'a', r.n, good, now); answer(s, 'b', r.n, good, now);
    }
    if (s.phase.k === 'reveal' && s.cur && s.cur.tail.length && s.cur.gains[s.cur.tail[0]] > 0) sawTail = true;
  }
  check(!sawTail, 'no tailwind while everyone is level');
  check(s.players.a.score === s.players.b.score, 'same answers, same score');
}

// the family pack: locked without the password, opens with it (any capitals or spaces), and gets asked
{
  check(await openPack('wrong password') === null, 'family pack stays locked with a wrong password');
  const pack = await openPack('Fog On The Tyne');
  if (!packPresent()) console.log('(no family pack sealed in yet: skipping its checks)');
  else check(!!pack && pack.quiz.length > 5 && pack.crowd.length > 2, 'family pack opens with the password');
  if (pack) {
    for (const q of pack.quiz) check(q.a.length === 4 && q.ok >= 0 && q.ok < 4, 'family quiz ' + q.q);
    setFamilyPack(pack);
    let now = 0, fam = 0, quiz = 0;
    const t = newGame(22); t.family = true; addBot(t); addBot(t); start(t, now); let seen = -1;
    while (t.phase.k !== 'over') { now += 100; advance(t, now); if (t.cur && t.cur.n !== seen) { seen = t.cur.n; if (t.cur.kind === 'quiz') { quiz++; if (t.cur.item.cat === 'Family') fam++; } } }
    check(fam >= 2 && fam < quiz, `family questions mixed in (${fam} of ${quiz} quiz rounds)`);
    setFamilyPack(null);
  }
}

// joke answers: some quiz rounds swap a wrong answer for a joke; it never replaces the right one and scores nothing
{
  let jokes = 0, quizzes = 0, now = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const t = newGame(seed); setRounds(t, 16); addPlayer(t, 'j', 'Joker'); addBot(t); start(t, now); let seen = -1;
    while (t.phase.k !== 'over') {
      now += 100; advance(t, now);
      const r = t.cur;
      if (r && t.phase.k === 'ask' && r.n !== seen) {
        seen = r.n;
        if (r.kind === 'quiz') {
          quizzes++;
          if (r.joke !== undefined) {
            jokes++;
            check(r.joke !== r.item.ok && r.item.a.length === 4 && new Set(r.item.a).size === 4, 'joke answer replaces a wrong one');
            check(QUIZ.every(q => q.a !== r.item.a), 'joke answer does not change the question pool');
            answer(t, 'j', r.n, r.joke, now);
          }
        }
      }
      if (r && t.phase.k === 'reveal' && r.joke !== undefined && r.answers.j === r.joke) check(r.gains.j === 0, 'joke answer scores nothing');
    }
  }
  check(jokes > quizzes * 0.2 && jokes < quizzes * 0.5, `about a third of quiz rounds have a joke (${jokes} of ${quizzes})`);
}

console.log(fails ? `${fails} FAILED` : 'all quiz checks passed');
process.exit(fails ? 1 : 0);
