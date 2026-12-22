// The Long Race (game four): rules, run in Node. npm run racetest
import { citiesFor, newGame, addPlayer, addBot, removeBot, start, advance, act, pickTeam, setSetting, rematch, standings, remaining, playersOf, captain, pool, wording, Q, T, MAX_PLAYERS, MAX_TEAM, MAX_GIFTS, board, State } from '../src/race/engine';
import { LENGTHS, themeFor, card, EVENTS, LINES, TEAMS } from '../src/race/content';
import { PACKS, fits } from '../src/pack';

let fails = 0;
const ok = (c: boolean, m: string) => { if (!c) { fails++; console.log('FAIL', m); } };

// content
for (const t of TEAMS) { ok(!!LINES[t.companion], 'lines for ' + t.companion); ok(Object.keys(LINES[t.companion]).length === 12, t.companion + ' has 12 lines'); }
for (const e of EVENTS) { ok(!!card(e.id, 'world').title, 'world card ' + e.id); }
ok(themeFor('auto', new Date(2026, 11, 19)) === 'xmas', 'auto is Christmas on Dec 19');
ok(themeFor('auto', new Date(2026, 11, 26)) === 'xmas', 'auto is Christmas on Boxing Day');
ok(themeFor('auto', new Date(2026, 11, 27)) === 'world', 'auto is World from Dec 27');
ok(themeFor('auto', new Date(2027, 6, 1)) === 'world', 'auto is World in July');
for (const lv of [0, 1, 2]) for (const th of ['xmas', 'world'] as const) {
  const p = pool(lv, th); ok(p.length >= 40, `level ${lv} ${th} has ${p.length} questions`);
  if (th === 'world') ok(!p.some(i => /christmas|santa|reindeer/i.test(Q[i].q)), 'world pool has no Christmas questions');
}
for (const pk of PACKS) for (const lv of [0, 1, 2]) for (const th of ['xmas', 'world'] as const) {
  const p = pool(lv, th, pk.v); ok(p.length >= 90 && p.every(i => fits(Q[i], pk.v)), `${pk.name} pack, level ${lv} ${th}: ${p.length} questions, all from the pack`);
}
{
  const s = newGame(11); setSetting(s, 'pack', 'us'); ok(rematch(s).settings.pack === 'us', 'the pack stays for the next race');
  const i = Q.findIndex(q => /colour are holly/.test(q.q)); ok(/color/.test(wording(s, i).q) && /colour/.test(Q[i].q), 'US spelling, and the bank is not changed');
}
for (const q of Q) ok(q.ok >= 0 && q.ok < q.a.length, 'answer in range: ' + q.q);

// joining: everyone gets their own team until 8, then teams of up to 4; never more than 15 players
{
  const s = newGame(5); let now = 1000;
  for (let i = 0; i < 8; i++) ok(addPlayer(s, 'p' + i, 'P' + i, now++), 'player ' + i + ' joins');
  ok(new Set(Object.values(s.players).map(p => p.team)).size === 8, 'first 8 players get a team each');
  for (let i = 8; i < MAX_PLAYERS; i++) ok(addPlayer(s, 'p' + i, 'P' + i, now++), 'player ' + i + ' joins a team');
  ok(!addPlayer(s, 'late', 'Late', now++), 'the 16th is refused');
  ok(Math.max(...s.teams.map(t => playersOf(s, t.id).length)) <= MAX_TEAM, 'no team over 4');
  addBot(s); ok(!s.teams.some(t => t.bot), 'no free team for a computer when all 8 have people');
}
{
  const s = newGame(6); let now = 1000;
  addPlayer(s, 'a', 'Ann', now++); addPlayer(s, 'b', 'Bob', now++); addPlayer(s, 'c', 'Cat', now++);
  pickTeam(s, 'b', s.players.a.team); pickTeam(s, 'c', s.players.a.team);
  ok(playersOf(s, s.players.a.team).length === 3, 'three on one team');
  addBot(s); addBot(s); ok(s.teams.filter(t => t.bot).length === 2, 'two computer teams'); removeBot(s);
  ok(s.teams.filter(t => t.bot).length === 1, 'removed one');
  start(s, now);
  ok(s.order.length === 2, 'two teams race');
  for (const id of s.order) ok(s.teams[id].dests.length === citiesFor(1, 2), 'cities follow the length and team count');
  const team = s.players.a.team, caps = new Set<string>();
  for (let i = 0; i < 3; i++) { s.teams[team].turns = i; caps.add(captain(s, team)!.rid); }
  ok(caps.size === 3, 'the captain rotates round the team');
  ok(addPlayer(s, 'd', 'Dee', now++) && s.order.includes(s.players.d.team), 'a late player joins a racing team');
}

// whole games with computer teams: always finish, keep the rules, and roughly fit the lengths
const sp = 20; for (const k of Object.keys(T) as (keyof typeof T)[]) T[k] = Math.max(1, Math.round(T[k] / sp));
const SECS_PER_TURN = 20, SECS_PER_MINI = 45; // what a turn and a mini-game take with real people
for (const len of [0, 1, 2]) for (const teams of [2, 4, 8]) {
  let rounds = 0, turns = 0, minis = 0, byTime = 0, n = 0, est = 0;
  for (let g = 0; g < 10; g++) {
    const s = newGame(7000 + g * 13 + len * 1000 + teams);
    for (let i = 0; i < teams; i++) addBot(s);
    setSetting(s, 'length', len);
    let now = 1e6; start(s, now);
    s.endsAt = Infinity; // measure how long the race takes on its own; the clock is tested below
    let guard = 0, last = -1, lastMini = 0;
    while (s.phase.k !== 'over' && guard++ < 400000) {
      now += 4; advance(s, now);
      if (s.phase.k === 'roll' && s.turn !== last) { turns++; last = s.turn; }
      if (s.phase.k !== 'roll') last = -1;
      if (s.phase.k === 'mini' && s.phase.step === 'intro' && s.phase.n !== lastMini) { minis++; lastMini = s.phase.n; }
      for (const id of s.order) { const t = s.teams[id]; if (t.gifts.length > MAX_GIFTS) ok(false, 'too many gift cards'); if (t.pos < 0 || t.pos >= board.spaces.length) ok(false, 'off the map'); }
    }
    ok(s.phase.k === 'over', `game len ${len} teams ${teams} #${g} finished`);
    if (s.phase.k === 'over') {
      n++; rounds += s.round; if (s.phase.byTime) byTime++;
      if (!s.phase.byTime) { const w = s.teams[s.phase.winner]; ok(w.delivered.length === w.dests.length && w.pos === board.pole, 'winner delivered everything and got home'); }
      ok(standings(s)[0] === s.phase.winner, 'winner tops the standings');
    }
  }
  est = (turns * SECS_PER_TURN + minis * SECS_PER_MINI) / n / 60;
  console.log(`${LENGTHS[len].name.padEnd(6)} ${teams} teams, ${citiesFor(len, teams)} cities: ${(rounds / n).toFixed(1)} rounds, ~${est.toFixed(0)} min with people (clock ${LENGTHS[len].mins})`);
}

// the clock: once time is up, the round finishes and whoever has least left to fly wins
{
  const s = newGame(21); addBot(s); addBot(s); addBot(s); let now = 1e6; start(s, now);
  s.endsAt = now + 50 * T.bot;
  let guard = 0, finalRound = -1;
  while (s.phase.k !== 'over' && guard++ < 100000) { now += 3; advance(s, now); if (s.final && finalRound < 0) finalRound = s.round; }
  ok(s.phase.k === 'over' && s.phase.byTime, 'the clock ends the race');
  ok(s.round === finalRound + 1, 'the round that was going when time ran out was finished, and no more');
  if (s.phase.k === 'over') ok(standings(s)[0] === s.phase.winner && remaining(s.teams[s.phase.winner]) <= Math.min(...s.order.map(id => remaining(s.teams[id]))), 'closest team wins on time');
}

// a rematch keeps people, teams and settings, and goes back to the lobby
{
  const s = newGame(9); addPlayer(s, 'a', 'Ann', 1); addBot(s); setSetting(s, 'length', 2); start(s, 10);
  const r = rematch(s);
  ok(r.phase.k === 'lobby' && !!r.players.a && r.teams.some(t => t.bot) && r.settings.length === 2, 'rematch keeps people, computers and settings');
}

// a person's turn: roll, power, pick a way
{
  const s = newGame(11); let now = 1000; addPlayer(s, 'a', 'Ann', now); start(s, now);
  now += T.intro + 1; advance(s, now);
  ok(s.phase.k === 'roll', 'Ann rolls first');
  ok(act(s, 'a', { a: 'roll' }, now), 'roll accepted');
  ok(!act(s, 'zz', { a: 'roll' }, now), 'a stranger cannot act');
  ok(s.phase.k === 'dice', 'dice spinning');
  now += T.spin + 1;
  ok(act(s, 'a', { a: 'go' }, now), 'go accepted');
  ok(['choose', 'moving'].includes(s.phase.k), 'flying or choosing');
}

// Dad's head and commentary: off by default, and the host can switch it on
ok(newGame(1).settings.dad === false, 'Dad is off by default');
for (const on of [true, false]) {
  const s = newGame(78); addBot(s); addBot(s); setSetting(s, 'dad', on); let now = 1e6; start(s, now);
  let seen = false, guard = 0;
  while (s.phase.k !== 'over' && guard++ < 400000) { now += 4; advance(s, now); if (s.dad) seen = true; }
  ok(seen === on, on ? 'Dad pops up when on' : 'Dad never pops up when switched off');
}
console.log(fails ? `${fails} failures` : 'all race tests passed');
if (fails) process.exit(1);
