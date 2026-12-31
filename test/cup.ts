// Tournament Night's rules, and a tournament game's seats, bench and swaps, with no browser. Run: npm run gametest -- cup
const kept: Record<string, string> = {}; (globalThis as any).localStorage = { getItem: (k: string) => (k in kept ? kept[k] : null), setItem: (k: string, v: string) => { kept[k] = String(v); }, removeItem: (k: string) => { delete kept[k]; } };
import { RULES as ARCADE } from '../src/arcade/engine';
import { setKids } from '../src/kids';
import { RULES as G, PLAYS, T, everyone, playOf, settle, type State } from '../src/cup/engine';
import { addBot, sit, setOnline } from '../src/party/seats';
import { LegHost, readLeg, scores, type LegScore } from '../src/party/leg';
import { RULES as knockG } from '../src/knock/engine';
import { RULES as paperG } from '../src/paper/engine';
let fails = 0; const ok = (c: boolean, m: string) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
let now = 1e9; const clock = Date.now; Date.now = () => now;
function lobby(people: number, bots: number, set: Record<string, any> = {}): State { const s = G.newGame() as State; Object.assign(s.settings, set); for (let i = 0; i < people; i++) sit(G, s, 'p' + i, 'P' + i); for (let i = 0; i < bots; i++) addBot(G, s); return s; }
/** run until a phase, with people doing nothing unless told */
function till(s: State, k: string[], each?: () => void) { for (let i = 0; i < 4000 && k.indexOf(s.phase.k) < 0; i++) { now += 100; each?.(); G.advance(s, now); } return s.phase.k; }
const result = (s: State, f: (id: string, i: number) => number): LegScore[] => readLeg()!.seats.map((p, i) => ({ id: p.id, name: p.name, score: f(p.id, i) }));
/** everybody comes back with these scores */
function back(s: State, out: LegScore[], more: any = {}) { const l = readLeg()!; Object.assign(l, { st: 'back', out }, more); kept['xmas.leg'] = JSON.stringify(l); G.wake(s, now); }

ok(PLAYS.length >= 14 && PLAYS.some(p => p.group === 'arcade') && PLAYS.some(p => p.group === 'quiz') && PLAYS.every(p => p.dir && p.score), `${PLAYS.length} plays from the games' own files`);
{ // points, alone
  const s = lobby(4, 0, { length: 3 }); G.start(s, now); ok(till(s, ['vote']) === 'vote' && s.offer.length === 3 && new Set(s.offer.map(k => playOf(k).dir)).size === 3, 'a vote between three different games');
  const t0 = now; ['p0', 'p1', 'p2', 'p3'].forEach(p => G.act(s, p, { k: 'vote', i: 1 }, now)); till(s, ['ready']); ok(s.pick === s.offer[1] && now - t0 < 4000, 'closes as soon as everyone has voted');
  G.act(s, 'p0', { k: 'star', on: true }, now); G.act(s, 'p1', { k: 'call', id: 'p0' }, now); G.act(s, 'p0', { k: 'call', id: 'p0' }, now); ok(!s.calls.p0 && s.calls.p1 === 'p0', "nobody can call themselves");
  ok(!JSON.stringify({ ...G.viewFor(s, 'p2'), you: 0 }).includes('"stars"') && G.viewFor(s, 'p0').you!.star, 'a star stays secret');
  ok(till(s, ['away']) === 'away' && G.next!(s) === playOf(s.pick).dir && readLeg()!.seats.length === 4, 'off to the game');
  back(s, result(s, id => ({ p0: 40, p1: 30, p2: 30, p3: 10 } as any)[id])); const g = (r: string) => s.players[r].last!;
  ok(s.phase.k === 'result' && g('p0').duel === 6 && g('p0').x === 2 && g('p0').total === 12 && s.players.p0.star, 'beating three is 6, doubled by the star');
  ok(g('p1').duel === 3 && g('p1').call === 2 && s.players.p1.pts === 5 && g('p3').total === 0, 'a win and a draw are 3, a right call 2 more');
  till(s, ['vote']); ok(s.boss === 'p3' && s.n === 1, 'last place has the big vote'); till(s, ['away']); ok(s.leader === 'p0', 'the leader wears the crown');
  back(s, result(s, id => ({ p0: 1, p1: 2, p2: 3, p3: 9 } as any)[id])); ok(g('p3').giant === 3 && g('p3').crown === 3 && g('p3').total === 12 && g('p1').crown === 0, 'last place beats everyone: three giants and the crown');
  till(s, ['away']); ok(readLeg()!.title === 'The golden game', 'the last one is golden'); const was = s.players.p2.pts; back(s, result(s, id => (id === 'p2' ? 5 : 1))); ok(g('p2').x === 2 && s.players.p2.pts > was + 11, 'and counts double'); ok(till(s, ['over']) === 'over' && s.champ !== '', 'then there is a winner');
}
{ // a game that never finished, somebody new, and a computer whose seat was taken
  const s = lobby(2, 1); G.start(s, now); till(s, ['away']); G.wake(s, now); ok(s.phase.k === 'vote' && s.lost && s.n === 0, 'a game left half way does not count, and they vote again');
  sit(G, s, 'late', 'Late'); ok(!!s.players.late, 'somebody new sits down in the middle'); till(s, ['away']); s.players.bot1.pts = 7; const out = result(s, () => 3); const b = out.filter(o => o.id === 'bot1')[0]; b.from = 'bot1'; b.id = 'new'; b.name = 'Newt'; back(s, out);
  ok(!s.players.bot1 && s.players.new.was === 7 && !s.players.new.bot && s.players.new.name === 'Newt', "a newcomer keeps the computer's points");
}
{ // more than eight
  const s = lobby(10, 0); G.start(s, now); till(s, ['ready']); const b = s.bench.slice(); ok(s.line.length === 8 && b.length === 2, 'eight play, two on the bench'); G.act(s, b[0], { k: 'call', id: s.line[0] }, now); till(s, ['away']);
  back(s, result(s, id => (id === readLeg()!.seats[0].id ? 9 : 1)), { warm: { [b[0]]: 3 } }); const p = s.players[b[0]].last!; ok(p.sat && p.back === 7 && p.call === 2 && p.warm === 3 && p.total === 12, 'the bench earns: half of who they backed, the call, the warm-up'); till(s, ['ready']); ok(b.every(r => s.line.indexOf(r) >= 0), 'and plays the next one');
}
{ // teams with swaps
  const s = lobby(4, 0, { teams: 2 }); ok(everyone(s).filter(p => G.viewFor(s, null).players.filter(q => q.rid === p.rid)[0].side === 0).length === 2, 'the teams start even'); G.start(s, now); till(s, ['away']); const A = everyone(s).filter(p => p.side === 0).map(p => p.rid), B = everyone(s).filter(p => p.side === 1).map(p => p.rid);
  back(s, result(s, id => (id === A[0] ? 9 : id === A[1] ? 8 : id === B[0] ? 5 : 1))); ok(s.teams[0].pts === 8 && s.teams[1].pts === 0 && s.players[A[0]].last!.duel === 4, "team-mates are not rivals, and a team has its people's points");
  ok(till(s, ['swap']) === 'swap' && s.to === 1 && s.from === 0, 'the losers may grab one of the winners'); G.act(s, B[0], { k: 'grab', id: A[0] }, now); G.act(s, B[1], { k: 'grab', id: A[0] }, now); G.act(s, A[0], { k: 'grab', id: A[1] }, now); G.act(s, A[1], { k: 'grab', id: A[1] }, now); till(s, ['swapped']);
  ok(s.players[A[0]].side === 1 && s.players[B[1]].side === 0 && !s.deal!.saved, 'they get their player and send their last-placed one back'); till(s, ['away']); back(s, result(s, () => 4)); ok(till(s, ['swap', 'vote']) === 'vote', 'a draw means no swap');
}
{ // a random evening of every kind, always ends, nobody sent home
  for (const mode of ['score', 'knock']) for (const teams of [0, 2, 3, 4]) for (const mix of ['swap', 'shuffle', 'stay']) for (const [n, len] of [[2, 3], [5, 3], [7, 5], [8, 7], [11, 5]]) {
    if (teams > n) continue; const s = lobby(Math.ceil(n / 2), Math.floor(n / 2), { mode, teams, mix, length: len }); if (G.canStart(s)) { ok(false, G.canStart(s)); continue; } G.start(s, now); let games = 0, bad = '';
    while (s.phase.k !== 'over' && games < 40) { const k = till(s, ['away', 'over'], () => { G.viewFor(s, 'p0'); if (s.phase.k === 'ready' && Math.random() < 0.1) G.act(s, 'p' + Math.floor(Math.random() * 6), { k: 'star', on: true }, now); }); if (k === 'over') break; if (k !== 'away') { bad = 'stuck in ' + k; break; } games++; if (new Set([...s.line, ...s.bench]).size !== n) bad = 'somebody was left out'; back(s, result(s, () => Math.floor(Math.random() * 12))); }
    const teamwin = teams && !(mix === 'shuffle' && mode === 'score'); if (bad || s.phase.k !== 'over' || (mode === 'knock' && !(teamwin ? s.champTeam >= 0 : s.champ)) || (mode === 'score' && games !== len) || everyone(s).length !== n) ok(false, `${mode} ${teams} ${mix} ${n} ${len}: ${bad} ${games} games, ${s.phase.k}, ${s.champ}|${s.champTeam}`);
  } ok(true, 'every kind of tournament for 2 to 11 finishes with everybody still in it');
}
{ // one game of it: seats, a bench, a swap in the middle, and the result
  const s = lobby(10, 0, { teams: 2 }); G.start(s, now); till(s, ['away']); const l = readLeg()!, sent: any[] = []; l.score = 'pts'; const h = new LegHost(knockG, l, { headless: true, send: (to, m) => sent.push([to, m]), leave: () => {} }); let q: any = h.fill(); const peers = new Map<number, string>();
  ok(Object.keys(q.players).length === 8 && !knockG.canStart(q), 'everybody has a seat before their phones arrive'); l.seats.forEach((p, i) => { const n = h.hello(i, 'k' + i, p.id, p.name, q); if (n && n !== 'bench') q = n; setOnline(q, 'k' + i, true, now); peers.set(i, 'k' + i); });
  ok(l.seats.every((p, i) => q.players['k' + i] && q.players['k' + i].name === p.name), 'each phone is given its own seat'); now += 3000; ok(h.tick(q) === 'start', 'and it starts by itself'); knockG.start(q, now);
  const b = l.bench[0], side = b.side, at = l.seats.findIndex(p => p.side === side), other = l.seats.findIndex(p => p.side !== side); ok(h.hello(20, 'k20', b.id, b.name, q) === 'bench' && sent.length > 0, 'the bench hears how it is going');
  ok(h.swap(20, 'k' + other, q, peers) === null, "nobody goes in for the other team"); const n = h.swap(20, 'k' + at, q, peers); ok(!!n && !!n.players.k20 && !n.players['k' + at] && peers.get(20) === 'k20' && !peers.has(at) && h.bench.has(at), 'a swap in the middle of the game'); q = n;
  const b2 = l.bench.filter(p => p.side === side && p.id !== l.swaps[0].off)[0]; ok(l.used[0] === side && (!b2 || (h.hello(21, 'k21', b2.id, b2.name, q) === 'bench' && h.swap(21, 'k20', q, peers) === null)), 'once a game for each team');
  q.phase = { k: 'over', at: now }; q.players.k20.pts = 50; h.tick(q); const out = readLeg()!.out!; ok(out.length === 8 && out.some(o => o.id === b.id && o.score === 50), 'the result goes by who they are in the tournament'); G.wake(s, now); const off = l.swaps[0].off; ok(!!s.players[off].last && s.players[off].last!.score === 50 && s.players[b.id].last!.score === 50, 'both of them share it');
}
{ const s = paperG.newGame(); for (let i = 0; i < 3; i++) addBot(paperG, s); Object.assign(s.settings, { teams: 'solo' }); paperG.start(s, now); s.players.bot2.all.right = 4; ok(scores(paperG, s, 'all.right').bot2 === 4, "a score can be deep in a player's own record"); }
ok(PLAYS.filter(p => p.dir === 'arcade/').length > 0 && PLAYS.filter(p => p.dir === 'arcade/').every(p => Object.keys(p.set).every(k => ARCADE.settings.some(x => x.key === k && x.opts.some(o => o.v === p.set[k])))), "the arcade's machines can each be picked");
{ setKids(true); const seen = new Set<string>(); for (let i = 0; i < 60; i++) { const s = G.newGame(); for (const r of ['a', 'b', 'c']) { s.players[r] = { rid: r, name: r, bot: false, level: 1, online: true, joined: 1, offAt: 0 } as any; G.seated(s, r); } G.start(s, 0); G.advance(s, 1e6); s.offer.forEach(k => seen.add(playOf(k).dir)); } setKids(false); ok(seen.size > 6 && !seen.has('lastout/'), 'with "Kids playing" on, the scary game is never offered'); }
void settle; Date.now = clock; void T; console.log(fails ? fails + ' FAILED' : 'cup rules pass'); process.exit(fails ? 1 : 0);
