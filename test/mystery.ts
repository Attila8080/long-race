// Mistletoe Manor's rules, played by computer detectives, and above all: that no view ever gives a secret away.
import { RULES as G, viewFor, T, type State } from '../src/mystery/engine';
import { ROOMS, STARTS, N_CARDS, MIDDLE, isCorridor, route, xy, R0, W0 } from '../src/mystery/board';
import { suspicions } from '../src/mystery/brain';
import { addBot, sit, setOnline, cycleLevel } from '../src/party/seats';
let fails = 0; const ok = (c: unknown, m: string) => { if (!c) { fails++; console.log('FAIL', m); } };

// ---- the board ----
ROOMS.forEach((r, i) => {
  r.doors.forEach(d => { ok(isCorridor(d.x, d.y), `${r.name} door is on a corridor`); ok((d.x >= r.x && d.x < r.x + r.w && (d.y === r.y - 1 || d.y === r.y + r.h)) || (d.y >= r.y && d.y < r.y + r.h && (d.x === r.x - 1 || d.x === r.x + r.w)), `${r.name} door touches the room`); });
  if (r.tunnel !== undefined) ok(ROOMS[r.tunnel].tunnel === i, `${r.name} tunnel goes both ways`);
  for (const from of [...STARTS, ...ROOMS.map((_, j) => j)]) if (from !== i) {
    const p = route(from, i); ok(p[p.length - 1] === i, `a way from ${from} to ${r.name}`); ok(p.slice(0, -1).every(q => q >= 100 && isCorridor(xy(q).x, xy(q).y)), 'walks keep to the corridors');
  }
});
ok(new Set(STARTS).size === 8 && STARTS.every(p => isCorridor(xy(p).x, xy(p).y)) && MIDDLE.w > 0, 'eight starts');

/** everything in a view that names a card must be public, or that player's own business */
function checkSecrets(s: State) {
  const ids = [null, ...s.order];
  for (const id of ids) {
    const v: any = viewFor(s, id), p = id ? s.players[id] : null;
    ok(!!v.envelope === (s.phase.k === 'over'), 'the envelope stays shut until the end');
    ok(v.players.every((x: any) => !('hand' in x)) && v.theories.every((t: any) => !('card' in t)), 'no hands, no shown cards');
    ok(!!v.you === !!id, 'the TV has no private part');
    if (p) {
      ok(v.you.hand === p.hand, 'own hand only');
      ok(v.you.seen.every((x: any) => s.theories[x.n].who === id) && v.you.gave.every((x: any) => s.theories[x.n].by === id), 'only cards shown to or by this player');
      ok(!v.you.must.length || (s.phase.k === 'show' && s.phase.by === id), 'only the one asked is told what they can show');
    }
  }
}
const wins: Record<string, number> = {}; let games = 0, turns = 0;
for (let n = 2; n <= 8; n++) for (let g = 0; g < 12; g++) {
  const s: State = G.newGame(); for (let i = 0; i < n; i++) addBot(G, s);
  Object.keys(s.players).forEach((r, i) => { for (let k = 0; k < (i + g) % 3; k++) cycleLevel(G, s, r); });
  s.settings.walk = g % 2 ? 'any' : 'dice';
  let now = 1e6; G.start(s, now);
  const dealt = s.order.reduce<number[]>((a, r) => a.concat(s.players[r].hand), []).concat(s.envelope);
  ok(dealt.length === N_CARDS && new Set(dealt).size === N_CARDS, 'every card is dealt once');
  let guard = 0, lastV = -1;
  while (s.phase.k !== 'over' && guard++ < 60000) {
    now += 400; G.advance(s, now); if (s.v === lastV) continue; lastV = s.v; if (g < 4) checkSecrets(s);
    if (s.phase.k === 'turn') s.order.forEach(r => suspicions(viewFor(s, r), s.players[r].level).forEach((m, k) => ok(m.includes(s.envelope[k]), 'deductions never rule out the truth')));
  }
  ok(s.phase.k === 'over', `a game for ${n} ends`); checkSecrets(s); games++; turns += s.turns;
  if (s.phase.k === 'over') { wins[s.phase.why] = (wins[s.phase.why] || 0) + 1; if (s.phase.winner) { const l = 'level ' + s.players[s.phase.winner].level; wins[l] = (wins[l] || 0) + 1; } }
  ok(JSON.stringify(viewFor(s, s.order[0])).length < 30000, 'a view fits in one relay message');
}

// ---- a person playing, with the host refusing what it should ----
const s: State = G.newGame(); let now = 1e6;
ok(sit(G, s, 'ann', 'Ann') === 'in' && sit(G, s, 'bob', 'Bob') === 'in' && sit(G, s, 'cat', 'Cat') === 'in', 'three sit down');
ok(new Set(Object.values(s.players).map(p => p.suspect)).size === 3, 'three different characters');
G.act(s, 'ann', { k: 'suspect' }, now); ok(s.players.ann.suspect === 3, 'changing character takes the next free one');
G.start(s, now); ok(sit(G, s, 'dee', 'Dee') === 'started', 'no joining half way');
s.order = ['ann', 'bob', 'cat']; s.turn = 'ann'; s.envelope = [0, W0, R0];
const deal = [[1, W0 + 1, R0 + 1, R0 + 2], [2, W0 + 2, R0 + 3, R0 + 4], [3, 4, 5, 6, 7, W0 + 3, W0 + 4, W0 + 5, W0 + 6, W0 + 7, R0 + 5, R0 + 6, R0 + 7, R0 + 8]]; s.order.forEach((r, i) => { s.players[r].hand = deal[i]; });
const tick = (ms: number) => { now += ms; G.advance(s, now); };
tick(T.intro); ok(s.phase.k === 'turn', 'first turn');
G.act(s, 'bob', { k: 'roll' }, now); ok(s.phase.k === 'turn', "you can't play in someone else's turn");
G.act(s, 'ann', { k: 'tunnel' }, now); G.act(s, 'ann', { k: 'stay' }, now); G.act(s, 'ann', { k: 'theory', s: 0, w: W0 }, now); ok(s.phase.k === 'turn', 'no theory from the corridor');
s.places[s.players.ann.suspect] = 3; G.act(s, 'ann', { k: 'roll' }, now); ok(s.phase.k === 'rolled', 'rolled');
G.act(s, 'ann', { k: 'go', room: 3 }, now); ok(s.phase.k === 'rolled', "you can't stay put after rolling");
if (s.phase.k === 'rolled') s.phase.steps = 4; G.act(s, 'ann', { k: 'go', room: 2 }, now); ok(s.phase.k === 'move' && s.phase.path.length === 4 && s.places[s.players.ann.suspect] >= 100, 'a far room: walk part of the way');
tick(5000); ok(s.turn === 'bob', 'ending in a corridor passes the turn on');
s.places[s.players.bob.suspect] = 2; G.act(s, 'bob', { k: 'tunnel' }, now); tick(5000); ok(s.phase.k === 'theory' && s.places[s.players.bob.suspect] === 6, 'the tunnel leads from the kitchen to the cellar');
G.act(s, 'bob', { k: 'theory', s: s.players.ann.suspect, w: W0 + 1 }, now); ok(s.phase.k === 'ask' && s.places[s.players.ann.suspect] === 6 && s.players.ann.dragged && s.weapons[1] === 6, 'the suspect and the weapon are brought in');
tick(T.ask); ok(s.phase.k === 'show' && s.phase.by === 'cat', 'the player on the left is asked first');
ok(viewFor(s, 'cat').you!.must.join() === [3, R0 + 6].join() && !viewFor(s, 'ann').you!.must.length, 'Cat chooses between the two she holds');
G.act(s, 'ann', { k: 'show', c: W0 + 1 }, now); G.act(s, 'cat', { k: 'show', c: 4 }, now); ok(s.phase.k === 'show', 'only a card that was asked for, only by the one asked');
G.act(s, 'cat', { k: 'show', c: 3 }, now); ok(viewFor(s, 'bob').you!.seen[0].c === 3 && !viewFor(s, 'ann').you!.seen.length && !JSON.stringify(viewFor(s, null)).includes('"seen"'), 'only Bob sees it');
G.act(s, 'bob', { k: 'accuse', cards: [0, 1, 2] }, now); ok(s.phase.k === 'end', 'an accusation needs one of each');
G.act(s, 'bob', { k: 'accuse', cards: [0, W0, R0 + 1] }, now); tick(T.drum); ok(s.phase.k === 'wrong' && s.players.bob.out && !viewFor(s, null).envelope, 'wrong: Bob is out, the envelope stays shut');
G.act(s, 'bob', { k: 'haunt', what: 1 }, now); ok(!s.haunt, 'ghosts leave the big moments alone');
tick(T.wrong); G.act(s, 'cat', { k: 'haunt', what: 1 }, now); ok(!s.haunt, 'only somebody who is out can haunt');
{ const k = s.phase.k, t0 = s.turn; G.act(s, 'bob', { k: 'haunt', what: 1 }, now); ok(s.haunt!.by === 'bob' && viewFor(s, null).haunt!.what === 1 && s.phase.k === k && s.turn === t0, 'Bob haunts, and the game goes on'); G.act(s, 'bob', { k: 'haunt', what: 2 }, now + 5000); ok(s.haunt!.what === 1, 'and has to rest before the next one'); }
ok(s.turn === 'cat', 'on to Cat'); setOnline(s, 'cat', false, now); tick(T.away); ok(s.turn === 'ann', "an away player's turn is skipped");
G.act(s, 'ann', { k: 'stay' }, now); G.act(s, 'ann', { k: 'theory', s: 2, w: W0 }, now); tick(T.ask); ok(s.phase.k === 'show' && s.phase.by === 'bob', 'Bob still answers after he is out');
G.act(s, 'ann', { k: 'end' }, now); ok(s.phase.k === 'show', 'Ann waits for the card'); tick(T.show); ok(s.phase.k === 'end' && s.theories[1].card === 2, 'a slow player has a card shown for them');
G.act(s, 'ann', { k: 'accuse', cards: s.envelope }, now); tick(T.drum); ok(s.phase.k === 'over' && s.phase.winner === 'ann' && viewFor(s, null).envelope, 'Ann solves it');
const again = G.newGame(s); ok(Object.keys(again.players).length === 2 && again.phase.k === 'lobby', 'play again keeps whoever is still here');
console.log(fails ? fails + ' FAILED' : `mystery ok: ${games} games, ${(turns / games).toFixed(0)} turns each`, JSON.stringify(wins));
process.exit(fails ? 1 : 0);
