// Last One Out: what is hidden in the rooms, whole nights played by computer guests and by people who do nothing, what each room does with what phones
// say, the frights, the vault, and that nobody is told when the door will slam, what the others carry, or which noises were a player's.
import { RULES as G, AWARDS, BOXES, FEE, FRIGHTS, LOAN, PAYS, T, TRAPS, awards, pace, viewFor, type Round, type State } from '../src/lastout/engine';
import { PRIZES, ROOMS, SLOTS, bite, item, jar, look, looks, prize, squeeze, type Room } from '../src/lastout/house';
import { addBot, sit, setOnline } from '../src/party/seats';
import { rekey } from '../src/seat';
let fails = 0; const ok = (c: unknown, m: string) => { if (!c) { fails++; if (fails < 40) console.log('FAIL', m); } };

// ---- what is hidden ----
for (let seed = 1; seed < 300; seed++) {
  for (let g = 0; g < 8; g++) { const l = Array.from({ length: SLOTS }, (_, i) => item(seed, seed % 8, i, g)); ok(l.every(x => x.x > 0.05 && x.x < 0.95 && x.y > 0.05 && x.y < 0.95 && x.val >= 10 && x.val % 10 === 0 && x.hold < 1.2), 'small things are in the room'); ok(l.every((a, i) => l.every((b, j) => i === j || Math.hypot(a.x - b.x, a.y - b.y) > 0.1)), 'and never on top of each other'); }
  const p = PRIZES.map((_, k) => prize(seed, k)); ok(p.every(x => x.x > 0.1 && x.x < 0.9 && x.y > 0.1 && x.y < 0.9), 'so are the treasures'); ok(Math.min(Math.abs(p[0].x - p[1].x), Math.abs(p[1].x - p[2].x), Math.abs(p[0].x - p[2].x)) > 0.08, 'apart from each other');
  const l = looks(seed, 90); ok(l.length >= 7 && l.every(([a, b], i) => b - a > 2 && (!i || a - l[i - 1][1] >= 3.5)), 'the dolls look now and then'); ok(look(seed, l[1][0] + 0.2)!.stare === false && look(seed, l[1][1] - 0.1)!.stare && !look(seed, l[1][1] + 1), 'after a warning');
  const b = bite(seed, 1, 2, 3); ok(b >= 1.6 && b <= 6.3, 'jars bite, not at once');
}
ok(jar(0.3) === 0 && jar(2) > jar(1) && jar(5) > 90, 'the longer in the jar the more'); ok(squeeze(80, 0, 4) <= 0.6 && squeeze(20, 2000, 4) > squeeze(20, 0, 4), 'greed moves the walls');

let now = 1e6; const make = (people: number, bots: number, set: object = {}) => { const s = G.newGame() as State; Object.assign(s.settings, set); for (let i = 0; i < people; i++) sit(G, s, 'p' + i, 'P' + i); for (let i = 0; i < bots; i++) addBot(G, s); return s; };
const until = (s: State, f: () => boolean, each?: () => void, most = 40000) => { for (let i = 0; i < most && !f(); i++) { now += 50; each && each(); G.advance(s, now); } return f(); };
/** nothing that is secret in what anyone is sent */
const safe = (s: State) => {
  const t = JSON.stringify(viewFor(s, null)); ok(!('you' in viewFor(s, null)), "the TV has nobody's secrets"); ok(t.length < 4200, `what is sent stays small (${t.length})`); const k = s.phase.k;
  for (const v of [viewFor(s, null), ...s.order.map(r => viewFor(s, r))]) {
    const j = JSON.stringify(v); ok(!/"slam":|"c":|"nextSign"|"bots"|"brave"/.test(j), 'nobody is told when the door goes'); if (k === 'play' && v.r) { ok(v.r.signs.every(x => x.by === -1), 'nor whose noise it was'); ok(!('haul' in v.r) && !v.res.length, 'nor what anyone carries'); }
    if (v.you) { const i = v.you.me; if (s.r) ok(v.you.haul === s.r.haul[i], 'but you see your own'); }
    if (s.vault && k !== 'over') ok(v.vault!.traps.length === 0, 'nor where the traps are'); if (k === 'stake') ok(v.vault!.stake.every(x => x <= 0), 'nor the bets'); if (k === 'slam') ok(v.res.every(x => x.haul === 0 && x.got === 0), 'the count waits');
  }
};
// ---- whole nights ----
const log: string[] = [];
for (const [people, bots, rooms, tm] of [[0, 2, 5, 0], [0, 8, 5, 0], [0, 5, 3, 1], [1, 1, 3, 0], [2, 2, 5, 1], [8, 0, 3, 0]] as number[][]) {
  const s = make(people, bots, { rooms, teams: tm }); ok(!G.canStart(s), 'can start ' + G.canStart(s)); G.start(s, now); const t0 = now, seen: string[] = []; let was = '', n = 0;
  until(s, () => s.phase.k === 'over', () => { const k = s.phase.k + s.n; if (k !== was) { was = k; if (s.phase.k === 'play') seen.push(s.r!.room); } if (n++ % 25 === 0) safe(s); });
  ok(s.phase.k === 'over', `${people}+${bots}: the night ends`); ok(seen.length === rooms && new Set(seen).size === rooms, 'every room once ' + seen); const v = viewFor(s, null); ok(v.players.every(p => p.pts >= 0 && p.pts % 10 === 0), 'whole tens, never in debt ' + v.players.map(p => p.pts)); ok(new Set(v.players.map(p => p.award)).size === v.players.length && v.players.every(p => p.award >= 0), 'an award each');
  if (tm) ok(v.teams.every((t, k) => t.pts === v.players.filter(p => p.side === k).reduce((a, p) => a + p.pts, 0)), 'a team has what its people have');
  log.push(`${people}+${bots}: ${((now - t0) / 60000).toFixed(1)} min, ${v.players.map(p => p.pts).join(' ')}`); const z = G.newGame(s) as State; ok(Object.keys(z.players).length === people + bots && z.phase.k === 'lobby' && Object.values(z.players).every(p => !p.pts), 'play again');
}
ok(AWARDS.length >= 8, 'an award for everybody'); ok(G.canStart(make(1, 0)), 'not alone'); { const s = make(2, 0, { teams: 1 }); ok(!G.canStart(s), 'one on each side'); s.players.p0.side = s.players.p1.side; ok(G.canStart(s), 'a side with nobody on it'); }

// ---- a room by hand ----
const at = (s: State) => (s.phase as { at: number }).at, secs = (s: State) => (now - at(s)) / T.sec, send = (s: State, p: string, a: object) => G.act(s, p, { at: at(s), t: secs(s), ...a }, now), wait = (s: State, d: number) => { const t = secs(s) + d; until(s, () => secs(s) >= t); };
const room = (which: Room, people: number, bots = 0, set: object = {}) => { const s = make(people, bots, set); G.start(s, now); s.plan[0] = which; until(s, () => s.phase.k === 'card'); s.order.forEach(r => send(s, r, { k: 'ready' })); until(s, () => s.phase.k === 'play'); s.r!.slam = 60; s.r!.nextSign = 1e9; return s; };
const I = (s: State, p: string) => s.order.indexOf(p);
{ // taking, leaving, and the door
  const s = room('cellar', 3), r = s.r as Round, a = I(s, 'p0'), b = I(s, 'p1'), c = I(s, 'p2'); wait(s, 3); for (const p of ['p0', 'p1', 'p2']) send(s, p, { k: 'take', w: 2, g: 0 }); ok(r.haul[a] === item(r.seed, a, 2, 0).val, 'taken'); send(s, 'p0', { k: 'take', w: 2, g: 0 }); ok(r.gens[a][2] === 1 && r.haul[a] === item(r.seed, a, 2, 0).val, 'once'); send(s, 'p0', { k: 'take', w: 99, g: 0 }); send(s, 'p0', { k: 'take', w: 'x', g: 0 });
  send(s, 'p1', { k: 'at', x: 0.5, y: 0.5, on: true, w: 101 }); send(s, 'p1', { k: 'prize', w: 1 }); ok(r.prizes[1] < 0, 'a treasure takes time'); wait(s, 4.2); send(s, 'p1', { k: 'prize', w: 1 }); ok(r.prizes[1] === b && r.haul[b] >= 160, 'and then it is yours'); send(s, 'p2', { k: 'at', x: 0.5, y: 0.5, on: true, w: 101 }); wait(s, 5); send(s, 'p2', { k: 'prize', w: 1 }); ok(r.prizes[1] === b, 'and nobody else\'s');
  const before = pace(r); r.haul[a] = 200; send(s, 'p0', { k: 'out' }); ok(r.out[a] > 0 && pace(r) > before, 'one gone: the danger is quicker'); send(s, 'p0', { k: 'take', w: 1, g: 0 }); ok(r.haul[a] === 200, 'nothing more once you are out'); r.haul[b] = 300; r.haul[c] = 900; send(s, 'p1', { k: 'out' }); r.c = r.slam - 0.01; until(s, () => r.shut > 0); send(s, 'p2', { k: 'out', t: r.shut - 0.1 }); ok(r.out[c] > 0, 'out in time, though word came late');
  until(s, () => s.phase.k === 'slam'); ok(!s.res.some(x => x.trapped) && s.res[a].least && s.res[a].got === 100 && s.res[b].got === 300 && s.res[c].got === 900, 'the least loses half ' + JSON.stringify(s.res.map(x => x.got)));
}
{ // trapped, and what the house owes you
  const s = room('cellar', 2), r = s.r as Round, a = I(s, 'p0'), b = I(s, 'p1'); wait(s, 2); r.haul = [500, 500]; r.haul[b] = 20; send(s, 'p1', { k: 'out' }); r.c = r.slam; until(s, () => r.shut > 0); wait(s, 0.1); send(s, 'p0', { k: 'out' }); until(s, () => s.phase.k === 'slam'); ok(s.res[a].trapped && s.res[a].got === 0 && s.res[b].got === 20 && !s.res[b].least, 'trapped: nothing. Alone outside: all of it'); ok(s.players.p0.owed && !s.players.p1.owed, 'the house owes them');
  until(s, () => s.phase.k === 'play'); const q = s.r as Round; ok(q.warn[a] > 0 && q.warn[a] < q.slam && !q.warn[b], 'a shiver to come'); ok(!viewFor(s, 'p0').you!.warn, 'not yet'); q.c = q.warn[a]; ok(viewFor(s, 'p0').you!.warn && !viewFor(s, 'p1').you!.warn, 'now, and only them');
}
{ // frights
  const s = room('cellar', 3), r = s.r as Round, a = I(s, 'p0'), b = I(s, 'p1'); wait(s, 5); send(s, 'p0', { k: 'fright', f: 3 }); ok(!r.signs.length, 'not from inside'); r.haul = [100, 100, 100]; send(s, 'p0', { k: 'out' }); wait(s, 1); send(s, 'p0', { k: 'fright', f: 3 }); send(s, 'p0', { k: 'fright', f: 3 }); ok(r.signs.length === 1 && r.frights[a] === FRIGHTS - 1, 'one at a time'); wait(s, 2); send(s, 'p1', { k: 'out' }); ok(r.fee[a] === FEE && r.fee[b] === 0, 'paid when somebody runs'); wait(s, 1);
  for (let i = 0; i < 6; i++) { wait(s, 2); send(s, 'p0', { k: 'fright', f: 0 }); } ok(r.signs.length === FRIGHTS, 'and only so many'); safe(s); send(s, 'p2', { k: 'out' }); until(s, () => s.phase.k === 'count'); ok(viewFor(s, null).r!.signs.some(x => x.by === a), 'afterwards everyone is told');
}
{ // the dolls, the jars
  const s = room('nursery', 2), r = s.r as Round, a = I(s, 'p0'); r.haul[a] = 200; wait(s, 1); send(s, 'p0', { k: 'seen', w: 0 }); ok(r.haul[a] === 200, 'not before they look'); const l = looks(r.seed, 50); until(s, () => secs(s) > l[0][0] + 1.5); send(s, 'p0', { k: 'seen', w: 0 }); send(s, 'p0', { k: 'seen', w: 0 }); ok(r.haul[a] === 140 && r.hurt[a] === 1, 'seen: a doll keeps some, once');
  const z = room('pantry', 2), q = z.r as Round, i = I(z, 'p0'); wait(z, 9); send(z, 'p0', { k: 'take', w: 0, g: 0, h: 1.5 }); ok(q.haul[i] === jar(1.5), 'a jar pays by the second'); send(z, 'p0', { k: 'take', w: 1, g: 0, h: 8 }); ok(q.haul[i] <= jar(1.5) + jar(6.3), 'but not past the bite'); const h = q.haul[i]; send(z, 'p0', { k: 'bit', w: 2, g: 0 }); ok(q.haul[i] < h && q.gens[i][2] === 1, 'bitten');
}
{ // whispers: some true, some not
  const s = room('gallery', 3), r = s.r as Round; r.slam = 1e6; let t = 0, n = 0; until(s, () => n >= 200, () => { if (r.whispers[0] && r.whispers[0].t !== t) { t = r.whispers[0].t; n++; const x = r.whispers[0].text; ok(x.length < 60, 'short'); } }); const v = viewFor(s, s.order[0]); ok(v.you!.whisper && !JSON.stringify(viewFor(s, null)).includes(v.you!.whisper.text), 'only on your own phone');
}
{ // somebody whose phone has gone gets out, a new phone gets the seat back, and a slow host is fair
  const s = room('cellar', 2); setOnline(s, 'p1', false, now); wait(s, 5); ok(!s.r!.out[I(s, 'p1')], 'waits a while'); wait(s, 6); ok(s.r!.out[I(s, 'p1')] > 0, 'then lets them out'); const z = rekey(s, 'p0', 'new'); ok(z.order.includes('new') && viewFor(z, 'new').you!.me >= 0, 'a new phone, the same seat'); for (const a of [null, 5, { k: 'at', x: 'a' }, { k: 'take' }, { k: 'prize', w: -1 }, { k: 'box', b: 3 }, { k: 'fright', f: 9 }]) { try { if (a && typeof a === 'object') send(z, 'new', a); } catch (e) { ok(false, 'nonsense is ignored ' + e); } }
}
// ---- the vault ----
const vault = (people: number) => { const s = make(people, 0, { rooms: 3 }); G.start(s, now); until(s, () => s.phase.k === 'stake'); s.order.forEach((r, i) => { s.players[r].pts = 200 * (i + 1); }); return s; };
{
  const s = vault(3), q = s.vault!, [a, b, c] = s.order; ok(q.traps.length === TRAPS && q.boxes.length === BOXES, 'boxes and traps'); send(s, a, { k: 'stake', x: 0 }); send(s, b, { k: 'stake', x: 0.5 }); send(s, b, { k: 'stake', x: 1 }); ok(viewFor(s, b).you!.stake === 200 && viewFor(s, a).vault!.stake[1] === 0, 'a bet is made once, and is private'); send(s, c, { k: 'stake', x: 1 }); until(s, () => s.phase.k === 'pick'); q.traps = [8, 9];
  const w = s.order[q.who], o = s.order[q.who === 1 ? 2 : 1]; ok(q.who > 0, 'whoever has a bet on chooses'); send(s, o, { k: 'box', b: 1 }); ok(q.box < 0, 'and nobody else'); send(s, w, { k: 'box', b: 0 }); until(s, () => s.phase.k === 'dare'); ok(q.win[1] === 200 * PAYS && q.win[2] === 600 * PAYS && q.win[0] === 0, 'a safe box pays everybody in'); send(s, b, { k: 'dare', on: false }); send(s, c, { k: 'dare', on: true }); until(s, () => s.phase.k === 'pick'); ok(!q.in[1] && q.in[2] && q.who === 2, 'one walks, one stays'); safe(s); send(s, c, { k: 'box', b: 0 }); ok(q.box < 0, 'not an open box'); send(s, c, { k: 'box', b: 9 }); until(s, () => s.phase.k === 'over');
  ok(s.players[a].pts === 200 && s.players[b].pts === 500 && s.players[c].pts === 0, 'kept, won, lost ' + s.order.map(r => s.players[r].pts)); ok(viewFor(s, null).vault!.traps.length === TRAPS, 'then the traps are shown');
  const z = vault(2); until(z, () => z.phase.k === 'over'); ok(z.order.every((r, i) => z.players[r].pts === 200 * (i + 1)), 'nobody answers: nobody loses'); const p = make(2, 0, { rooms: 3 }); G.start(p, now); until(p, () => p.phase.k === 'stake'); ok(Object.values(p.players).every(x => x.pts === LOAN), 'nobody comes to the vault with nothing');
}
// ---- is it worth staying? People with one plan each, at about a person's speed, among computer guests (SHOW=1 prints it) ----
{
  const plan = (leaveAt: number, n: number) => { let got = 0, trapped = 0, N = 260; for (let k = 0; k < N; k++) { const s = room(ROOMS[k % 5], 1, n - 1), r = s.r as Round, i = I(s, 'p0'); r.slam = 32 + Math.random() * 48; r.nextSign = 5; let next = 2.2; until(s, () => s.phase.k !== 'play', () => { const t = secs(s); if (r.out[i]) return; if (t > leaveAt) { send(s, 'p0', { k: 'out' }); return; } if (t > next) { const w = Math.floor(Math.random() * SLOTS), g = r.gens[i][w]; send(s, 'p0', { k: 'take', w, g, h: 2.2 }); next = t + (r.room === 'pantry' ? 3.9 : 2.3); } }); got += s.res[i].got; if (s.res[i].trapped) trapped++; } return { got: got / N, trapped: trapped / N }; };
  for (const n of [2, 4, 8]) { const l = [8, 20, 30, 40, 55, 200].map(x => ({ x, ...plan(x, n) })), best = Math.max(...l.map(x => x.got)); log.push(`${n} playing: ` + l.map(x => `${x.x}s ${x.got.toFixed(0)} (${(x.trapped * 100).toFixed(0)}% trapped)`).join(', ')); ok(l[0].got < best * 0.55, `${n}: running at once does not pay`); ok(l[5].got < best * 0.35, `${n}: nor does never leaving`); }
  let tr = 0, m = 0; const by = [0, 0, 0], c = [0, 0, 0], long: number[] = []; for (let k = 0; k < 400; k++) { const s = room(ROOMS[k % 5], 0, 2 + (k % 7)); s.r!.slam = 32 + Math.random() * 48; s.r!.nextSign = 5; until(s, () => s.phase.k === 'slam'); long.push(secs(s) + (at(s) ? 0 : 0)); s.res.forEach((x, i) => { const p = s.players[s.order[i]]; m++; if (x.trapped) tr++; by[p.level] += x.got; c[p.level]++; }); } log.push(`guests trapped ${((tr / m) * 100).toFixed(0)}%, a room pays nervous, greedy, cunning ${by.map((x, i) => (x / c[i]).toFixed(0)).join(', ')}`); ok(tr / m > 0.06 && tr / m < 0.4, `guests are caught sometimes (${tr / m})`);
}
if (process.env.SHOW) console.log(log.join('\n'));
console.log(fails ? fails + ' FAILED' : 'last one out: all good'); process.exit(fails ? 1 : 0);
