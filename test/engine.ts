// Plays many whole games with bots on a fake clock: every game must finish, and not take forever.
// Run: npm run enginetest
import { newGame, setBot, start, advance, board, State, addPlayer, pickTeam, act } from '../src/game/engine';

let fails = 0;
const check = (ok: boolean, msg: string) => { if (!ok) { fails++; console.log('FAIL', msg); } };

// the board is one connected graph, and every city is reachable from the Pole
{
  const seen = new Set([board.pole]); const q = [board.pole];
  while (q.length) { const n = q.shift()!; for (const m of board.adj[n]) if (!seen.has(m)) { seen.add(m); q.push(m); } }
  check(seen.size === board.spaces.length, 'board connected');
  console.log('board:', board.spaces.length, 'spaces,', board.spaces.filter(s => board.adj[s.id].length > 2).length, 'forks');
}

function play(seed: number, teams: number, mini: boolean, presents = 3) {
  const s: State = newGame(seed);
  s.presents = presents;
  s.minigames = mini;
  for (let i = 0; i < teams; i++) setBot(s, i, true);
  let now = 0;
  start(s, now);
  check(s.phase.k === 'intro', 'started');
  for (const id of s.order) check(s.teams[id].dests.length === s.presents, 'dealt');
  const all = s.order.flatMap(id => s.teams[id].dests);
  if (s.presents === 3) check(new Set(all).size === all.length, 'no shared cities');
  let steps = 0;
  while (s.phase.k !== 'over' && steps < 400000) { now += 100; advance(s, now); steps++; }
  check(s.phase.k === 'over', `seed ${seed} teams ${teams}: game ended (stuck in ${s.phase.k})`);
  return { rounds: s.round, minutes: now / 60000 };
}

for (const teams of [1, 2, 3, 4]) {
  const rs: number[] = [], ms: number[] = [];
  for (let seed = 1; seed <= 40; seed++) { const r = play(seed * 7919 + teams, teams, true); rs.push(r.rounds); ms.push(r.minutes); }
  const avg = (a: number[]) => (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1);
  for (let seed = 1; seed <= 10; seed++) { play(seed, teams, true, 2); play(seed, teams, false, 4); }
  console.log(`${teams} teams: avg ${avg(rs)} rounds (max ${Math.max(...rs)}), avg ${avg(ms)} min of bot play`);
}

// phones: players join, pick teams, and the human team must act (or time out) for the game to go on
{
  const s = newGame(42); let now = 0;
  addPlayer(s, 'aaa', 'Gran'); addPlayer(s, 'bbb', 'Kid');
  pickTeam(s, 'aaa', 0); pickTeam(s, 'bbb', 0); setBot(s, 1, true);
  start(s, now);
  check(s.order.length === 2, 'two teams racing');
  let rolled = false;
  for (let i = 0; i < 2000 && !rolled; i++) {
    now += 100; advance(s, now);
    if (s.phase.k === 'roll' && s.phase.team === 0) { rolled = act(s, 'aaa', 0, { a: 'roll' }, now); }
  }
  check(rolled, 'human team rolled');
  // wrong team cannot act
  check(!act(s, 'bbb', 1, { a: 'roll' }, now), 'other team cannot act out of turn');
}

console.log(fails ? `${fails} failures` : 'engine ok');
process.exit(fails ? 1 : 0);
