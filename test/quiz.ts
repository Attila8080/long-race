// Quiz Race rules: whole games with computer players and pretend people on a fake clock.
// Run: npm run quiztest
import { setDad, setPack, newGame, addBot, addPlayer, start, advance, answer, setPace, setRounds, setSpeed, setBotSkill, setLevel, setRamp, LEVELS, racers, courseLength, State, standings, places, PACES, KIND_TIME, DEFAULT_PACE, validAnswer, setOnline, MAX_PLAYERS, rematch } from '../src/quiz/engine';
import { QUIZ, GUESS, ORDER, CROWD, TF, EMOJI, ODD, QUIZ_HARD, GUESS_HARD, QUIZ_EXPERT, GUESS_EXPERT } from '../src/quiz/content';
import * as GLOBAL from '../src/quiz/content-gl';
import { PACKS, fits, isLocal, local, type Pack } from '../src/pack';
import { jokesFor } from '../src/quiz/jokes';
import { rootOf } from '../src/tvlock';

let fails = 0;
const check = (ok: boolean, msg: string) => { if (!ok) { fails++; console.log('FAIL', msg); } };

// content sanity: four answers, valid right answer, no duplicates
for (const q of QUIZ) { check(q.a.length === 4 && q.ok >= 0 && q.ok < 4 && new Set(q.a).size === 4, 'quiz ' + q.q); }
for (const o of ORDER) check(o.items.length === 4 && new Set(o.items).size === 4, 'order ' + o.q);
for (const c of CROWD) check(c.a.length === 4, 'crowd ' + c.q);
for (const g of GUESS) check(Number.isInteger(g.ans) && g.ans >= 0, 'guess ' + g.q);
for (const q of [...EMOJI, ...ODD, ...QUIZ_HARD, ...QUIZ_EXPERT]) { check(q.a.length === 4 && q.ok >= 0 && q.ok < 4 && new Set(q.a).size === 4, 'quiz ' + q.q); }
for (const q of TF) check(q.a.length === 2 && (q.ok === 0 || q.ok === 1), 'true/false ' + q.q);
for (const g of [...GUESS_HARD, ...GUESS_EXPERT]) check(Number.isInteger(g.ans) && g.ans >= 0, 'guess ' + g.q);
const allQ = [...QUIZ, ...QUIZ_HARD, ...QUIZ_EXPERT, ...TF, ...EMOJI, ...ODD].map(q => q.q);
check(new Set(allQ).size === allQ.length, 'no repeated quiz questions');
// the site lives at /long-race/: finding the top folder must not eat the 'race' in 'long-race'
for (const [p, want] of [['/long-race/', '/long-race/'], ['/long-race/index.html', '/long-race/'], ['/long-race/race/', '/long-race/'], ['/long-race/snakes/', '/long-race/'], ['/long-race/1000/index.html', '/long-race/'], ['/', '/'], ['/race/', '/']])
  check(rootOf(p) === want, `site root of ${p} is ${rootOf(p)}, want ${want}`);
console.log('new content:', QUIZ_HARD.length, 'hard quiz', GUESS_HARD.length, 'hard guess', TF.length, 'true/false', EMOJI.length, 'emoji', ODD.length, 'odd one out');
const eras = { then: 0, now: 0, any: 0 }; for (const q of QUIZ) eras[q.era]++;
console.log('content:', QUIZ.length, 'quiz', eras, GUESS.length, 'guess', ORDER.length, 'order', CROWD.length, 'crowd');

function play(rounds: number, bots: number, people: number, paces: number[], seed: number) {
  const s: State = newGame(seed); setRounds(s, rounds);
  for (let i = 0; i < people; i++) { addPlayer(s, 'p' + i, 'Person ' + i); setPace(s, 'p' + i, paces[i % paces.length]); }
  for (let i = 0; i < bots; i++) addBot(s);
  let now = 1000; start(s, now);
  check(s.phase.k === 'intro', 'started');
  const seen = new Set<string>();
  let longestAsk = 0, askStart = 0; const hard: number[] = [];
  while (s.phase.k !== 'over' && now < 3600e3) {
    now += 100; advance(s, now);
    { const len = courseLength(s), top = Math.max(...racers(s).map(p => p.score)), done = s.phase.k === 'reveal' || s.phase.k === 'move' ? s.round + 1 : s.round;
      if ((s.phase.k as string) !== 'over' && (top / len > Math.max(done, 1) / rounds + 1e-9 && top / len > 0.5 || top >= len)) { check(false, `leader too far ahead: ${top}/${len} after ${done} of ${rounds}`); } }
    if (s.phase.k === 'ask' && s.cur) {
      if (!askStart) askStart = now;
      const r = s.cur; seen.add(r.style || r.kind); if (r.hard) hard.push(r.n);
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
  check(Math.max(...racers(s).map(p => p.score)) === courseLength(s), 'the winner reaches the finish line at the end');
  check(s.round === rounds, 'played every round');
  check(seen.size === new Set(s.schedule).size, 'every round type in the schedule: ' + [...seen].join());
  check(hard.every(n => n >= rounds / 4), 'no hard questions early on: ' + hard.join());
  check(hard.some(n => n >= rounds / 2), 'hard questions later on');
  const st = standings(s);
  check(st[0].score >= st[st.length - 1].score, 'standings sorted');
  return { minutes: now / 60000, longestAsk: longestAsk / 1000, top: st[0].score, low: st[st.length - 1].score, places: places(s) };
}

for (const [rounds, bots, people, paces] of [[10, 3, 0, [1]], [15, 2, 3, [0, 1, 2]], [20, 0, 8, [2]], [15, 4, 4, [1]], [10, 2, 2, [0]]] as [number, number, number, number[]][]) {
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
  check(s.players.a.pace === DEFAULT_PACE && PACES[DEFAULT_PACE].s === 10 && PACES[0].s === 5 && PACES[2].s === 20, 'paces are 5 / 10 / 20 seconds, 10 by default');
  check(r.ends.b - r.ends.a === (PACES[2].s - PACES[DEFAULT_PACE].s) * 1000 * KIND_TIME[r.kind], 'Grandad gets more time');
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

// speed points: off by default; when on, the fastest right answer gets +2 and the next +1
{
  for (const on of [false, true]) {
    const s = newGame(21); addPlayer(s, 'a', 'A'); addPlayer(s, 'b', 'B'); addPlayer(s, 'c', 'C'); setSpeed(s, on);
    let now = 0; start(s, now);
    while (!(s.phase.k === 'ask' && s.cur && s.cur.kind === 'quiz')) { now += 100; advance(s, now); if (s.phase.k === 'ask' && s.cur && s.cur.kind !== 'quiz') for (const k of 'abc') answer(s, k, s.cur.n, s.cur.kind === 'order' ? [0, 1, 2, 3] : 0, now); }
    const r = s.cur!, ok = r.item.ok, bad = (ok + 1) % r.item.a.length;
    answer(s, 'c', r.n, bad, now + 100); answer(s, 'b', r.n, ok, now + 900); answer(s, 'a', r.n, ok, now + 1500);
    const before = { a: s.players.a.score, b: s.players.b.score, c: s.players.c.score };
    now += 1600; advance(s, now);
    const g = r.gains, base = r.double ? 6 : 3;
    if (!on) check(g.a === g.b && !r.fast, 'no speed points unless switched on');
    else check(g.b - g.a === 1 && g.b === base + 2 && g.a === base + 1 && (g.c || 0) <= 1 && r.fast?.join() === 'b,a', 'speed points: fastest right +2, next +1, wrong gets none (' + JSON.stringify(g) + ')');
    void before;
  }
}

// computer skill: each new computer is a step tougher, and Insane beats Easy
{
  const s = newGame(41); for (let i = 0; i < 5; i++) addBot(s);
  check(racers(s).map(p => p.skill).join() === '0,1,2,3,0', 'computers come in Easy, Normal, Hard, Insane');
  const easy = racers(s)[0].rid, mad = racers(s)[3].rid;
  addBot(s, 3); check(racers(s).slice(-1)[0].skill === 3, 'a computer can be added at a chosen level');
  setBotSkill(s, easy, 2); check(s.players[easy].skill === 2, 'a computer\'s skill can be changed'); setBotSkill(s, easy, 0);
  let e = 0, m = 0;
  for (let seed = 1; seed <= 10; seed++) {
    const t = newGame(seed * 7); setRounds(t, 20); addBot(t); addBot(t); addBot(t); addBot(t);
    let now = 0; start(t, now); while (t.phase.k !== 'over') { now += 100; advance(t, now); }
    const b = racers(t); e += b[0].right; m += b[3].right;
  }
  check(m > e, `Insane gets more right than Easy (${m} vs ${e})`);
  void mad;
}

// question level: Hard without "harder as it goes" asks Hard questions throughout; Easy without it never does
{
  for (const [lv, ramp] of [[2, false], [0, false]] as [number, boolean][]) {
    const g = newGame(lv * 9 + 3); setRounds(g, 20); setLevel(g, lv); setRamp(g, ramp); addBot(g); addBot(g);
    let now = 0; start(g, now); const levels: number[] = []; let n = -1;
    while (g.phase.k !== 'over') { now += 100; advance(g, now); if (g.cur && g.cur.n !== n) { n = g.cur.n; if (g.cur.kind === 'quiz' && !g.cur.style || g.cur.kind === 'guess') levels.push(g.cur.level || 0); } }
    check(levels.length > 5 && levels.every(x => x === lv), `level ${LEVELS[lv]}, steady: ${levels.join()}`);
  }
}
// over a run of games on one screen, questions don't come round again
{
  let g = newGame(5); setRounds(g, 20); setLevel(g, 1); addBot(g); addBot(g);
  const seen = new Map<string, number>(); let repeats = 0;
  for (let game = 0; game < 6; game++) {
    let now = 0; start(g, now); let n = -1;
    while (g.phase.k !== 'over') { now += 100; advance(g, now); if (g.cur && g.cur.n !== n) { n = g.cur.n; const q = g.cur.item && g.cur.item.q + (g.cur.item.items ? g.cur.item.items.join() : ''); if (q) { if (seen.has(q)) { repeats++; console.log('repeat', g.cur.kind, g.cur.style, q); } seen.set(q, game); } } }
    g = rematch(g);
  }
  check(repeats === 0, 'six 20-round games in a row with no repeated question (' + repeats + ' repeats, ' + seen.size + ' asked)');
}

// questions asked in one race don't come back in the next
{
  const asked = (g: State) => { const seen: string[] = []; let now = 0; start(g, now); let n = -1;
    while (g.phase.k !== 'over') { now += 100; advance(g, now); if (g.cur && g.cur.n !== n) { n = g.cur.n; if (g.cur.item) seen.push(g.cur.item.q); } } return seen; };
  const a = newGame(77); setRounds(a, 20); addBot(a); addBot(a);
  const first = asked(a); const b = rematch(a); const second = asked(b);
  const again = second.filter(q => first.includes(q));
  check(again.length === 0, 'no repeats in the next race: ' + again.join(' | '));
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
        if (r.kind === 'quiz' && !r.style) {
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

{ // Dad's head and commentary: off by default, the host can switch it on, and the choice carries to the next race
  const g = newGame(); check(g.dad === false, 'Dad is off by default');
  check(rematch(g).dad === false, 'Dad stays off for the next race');
  setDad(g, true); check(g.dad === true, 'the host can switch Dad on');
  check(rematch(g).dad === true, 'Dad stays on for the next race');
  setDad(g, false); check(g.dad === false, 'and back off');
}

// regional packs: enough questions in each, only that pack's questions are asked, and the wording fits
{
  const POOLS: Record<string, any[]> = { QUIZ, QUIZ_HARD, QUIZ_EXPERT, GUESS, GUESS_HARD, GUESS_EXPERT, TF, EMOJI, ODD, ORDER, CROWD };
  const own: Record<string, number> = {};
  for (const { v: p } of PACKS) {
    let line = '';
    for (const [name, pool] of Object.entries(POOLS)) {
      const n = pool.filter(q => fits(q, p)).length, mine = pool.filter(q => isLocal(q, p)).length;
      own[p] = (own[p] || 0) + mine; line += ` ${name} ${n} (${mine})`;
      check(n >= (/GUESS_/.test(name) ? 15 : 24), `${p} has enough in ${name}: ${n}`);
      for (const q of pool) if (fits(q, p)) {
        const x = local(q, p);
        check(x.a === undefined || x.a.length === q.a.length && new Set(x.a).size === x.a.length && x.ok === q.ok, `${p} wording keeps the answers: ${q.q}`);
        check(!/undefined|\|/.test(JSON.stringify(x)), 'clean text: ' + q.q);
        if (p === 'us') check(!/colour|favourite|metres?\b|theatre|aluminium|°C|£/i.test(JSON.stringify(x)), 'US wording: ' + JSON.stringify(x));
      }
    }
    console.log('pack', p, own[p], 'of its own:' + line);
  }
  const all = Object.values(POOLS).flat(), text = (q: any) => q.q + (q.items || q.a || '');
  check(all.length === new Set(all.map(text)).size, 'no question written twice');
  for (const { v: p } of PACKS) for (let seed = 1; seed <= 12; seed++) {
    const g = newGame(seed * 17); setRounds(g, 20); setPack(g, p); setLevel(g, seed % 3); addBot(g); addBot(g);
    const ok = new Set(all.filter(q => fits(q, p)).map(q => text({ ...local(q, p), a: undefined })));
    let now = 0, n = -1; start(g, now);
    while (g.phase.k !== 'over') { now += 100; advance(g, now); if (g.cur && g.cur.n !== n) { n = g.cur.n; const it: any = g.cur.item; if (it) {
      check(ok.has(text({ ...it, a: undefined })), `${p} game asked a question from another pack: ${it.q}`);
      if (g.cur.joke !== undefined) check(jokesFor(p).includes(it.a[g.cur.joke]), 'joke answer from the right list');
    } } }
    check((rematch(g).pack || 'uk') === p, 'the pack stays for the next race');
    setPack(g, p === 'us' ? 'uk' : 'us'); check((g.pack || 'uk') === p, 'the pack cannot change mid-game');
  }
}
// Global is truly global: about a fifth each for India and its neighbours, the rest of Asia, and South America
{
  const count: Record<string, number> = {}; let total = 0;
  for (const text of Object.values(GLOBAL) as string[]) { let at = ''; for (const l of text.split('\n')) if (l[0] === '#') at = l.slice(2); else if (l.trim()) { count[at] = (count[at] || 0) + 1; total++; } }
  console.log('global:', total, count);
  check(total === 500, 'Global has 500 questions');
  for (const r of ['south asia', 'asia', 'south america']) check(count[r] / total >= 0.19 && count[r] / total <= 0.23, `${r} has about a fifth of Global: ${count[r]}`);
  check(Object.keys(count).length === 4, 'every Global question has a region');
  let feast = 0, n = 0; const seen: Record<string, number> = {};
  for (let seed = 1; seed <= 40; seed++) {
    const g = newGame(seed * 29); setRounds(g, 20); setPack(g, 'gl'); setLevel(g, 0); addBot(g); addBot(g); let now = 0, at = -1; start(g, now);
    while (g.phase.k !== 'over') { now += 100; advance(g, now); if (g.cur && g.cur.n !== at) { at = g.cur.n; const it: any = g.cur.item; if (g.cur.kind === 'quiz' && !g.cur.style) { n++; seen[it.cat] = (seen[it.cat] || 0) + 1; if (/^(Christmas|Festivals|Faiths|Holidays)$/.test(it.cat)) feast++; } } }
  }
  console.log(`global quiz rounds: ${feast} of ${n} about Christmas, festivals or faiths (Christmas ${seen.Christmas})`);
  check(feast / n > 0.45 && seen.Christmas > (feast - seen.Christmas), 'Global leans to Christmas, with other festivals mixed in');
}
console.log(fails ? `${fails} FAILED` : 'all quiz checks passed');
process.exit(fails ? 1 : 0);
