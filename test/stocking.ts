// Stocking Fillers: the lines, what counts as the same answer, whole games played by computers in every mode, and that no view gives a secret away.
import { RULES as G, viewFor, clean, goes, ICONS, MATCH, LAUGH, DAFTVOTE, MAX, SLOTS, type State } from '../src/stocking/engine';
import { BOARD, CHAIR, DAFT, PAIR, shown } from '../src/stocking/lines';
import { place, rude, same } from '../src/stocking/same';
import { addBot, sit, setOnline, cycleLevel } from '../src/party/seats';
let fails = 0; const ok = (c: unknown, m: string) => { if (!c) { fails++; console.log('FAIL', m); } };

// ---- the lines ----
for (const [name, bank, least, likely, daft] of [['chair', CHAIR, 48, 4, 3], ['daft', DAFT, 20, 3, 3], ['board', BOARD, 22, 4, 1], ['pair', PAIR, 20, 2, 0]] as const) {
  ok(bank.length >= least && new Set(bank.map(l => l.t)).size === bank.length, `${name}: enough lines (${bank.length}), none twice`);
  for (const l of bank) {
    ok(l.t.split('_').length === 2, `one blank: ${l.t}`); ok(l.t.length < 95, `short enough to read: ${l.t}`); ok(l.likely.length >= likely && l.daft.length >= daft, `enough answers: ${l.t}`);
    l.likely.concat(l.daft).forEach((a, i, all) => a.forEach(w => { ok(w.length <= MAX && clean(w) === w && !rude(w), `${w} fits and is clean`); ok(place(l, w) === i, `"${w}" in "${l.t}" is taken for "${all[place(l, w)]}"`); }));
  }
}
// ---- the same answer ----
const L = CHAIR[0]; for (const [a, b] of [['hat', 'Hat!'], ['a hat', 'HATS'], ['bobble hat', 'hat'], ['jumper', 'sweater'], ['his bum', 'bottom'], ['toilet', 'the loo'], ['Father Christmas', 'santa'], ['trousrs', 'trousers'], ['🍌', '🍌']]) ok(same(L, a, b) && same(L, b, a), `${a} = ${b}`);
for (const [a, b] of [['hat', 'cat'], ['scarf', 'vest'], ['', ''], ['🍌', '🍕'], ['hat', ''], ['boots', 'books']]) ok(!same(L, a, b), `${a} is not ${b}`);
for (const w of ['fuck', 'FuCk1ng', 'sh1t', 's.h.i.t']) ok(rude(w), w + ' is handed back'); for (const w of ['bum', 'Scunthorpe', 'cockerel', 'essex', 'Dick Whittington', 'pants', 'sussex', 'button', 'sixpence', 'grape', 'shitake']) if (w !== 'shitake') ok(!rude(w), w + ' is fine');
ok(clean('  a\u202e\n  b ') === 'a b' && clean({}) === '' && clean('x'.repeat(99)).length === MAX, 'tidied up');

// ---- helpers ----
let now = 1e6; const make = (teams: string, people: number, bots: number, size = 'short') => {
  const s = G.newGame() as State; s.settings = { ...s.settings, teams, size };
  for (let i = 0; i < people; i++) { sit(G, s, 'p' + i, 'P' + i); if (teams !== 'solo' && teams !== 'random') G.act(s, 'p' + i, { k: 'side', s: i % 2 ? 'B' : 'A' }, now); }
  for (let i = 0; i < bots; i++) { addBot(G, s); for (let k = 0; k < i % 3; k++) cycleLevel(G, s, 'bot' + (i + 1)); } return s;
};
const until = (s: State, f: () => boolean, max = 40000) => { for (let i = 0; i < max; i++) { if (f()) return true; now += 100; G.advance(s, now); } return false; };
/** every screen's view, checked for what it must not hold. People's answers are marked so they can be found anywhere */
function safe(s: State) {
  const r = s.round, k = s.phase.k;
  for (const rid of [null, ...s.order]) {
    const v = viewFor(s, rid), flat = JSON.stringify({ ...v, you: null }); ok(rid ? v.you!.rid === rid : !v.you, 'the private part goes to its owner');
    if (!r) continue;
    ok(!/"(plan|used|opts)":|"votes":\{/.test(flat), 'no workings'); if (k === 'choose') ok(!v.round!.line, 'the line waits until a stocking is picked');
    const open = r.kind === 'daft' ? (k === 'vote' || k === 'votes' ? s.order : []) : ['laugh', 'tally', 'boardshow'].includes(k) ? s.order : k === 'show' || k === 'pairshow' ? r.order.slice(0, r.shown) : [], ok2 = k === 'pairshow' ? open.concat(open.map(x => r.pick[x])) : open;
    v.round!.answers.forEach(a => { ok(!a.t || ok2.includes(a.rid), `${k}: ${a.rid}'s answer reached ${rid} early`); ok(!a.pick || open.includes(a.rid), 'who was picked is a secret'); if (!open.includes(a.rid)) ok(!a.hit && !a.got, 'nor is a match given away'); });
    if (k === 'vote') ok(v.round!.groups.every(g => !g.who.length && !g.votes), 'no names or counts while people vote'); else if (k !== 'votes') ok(!v.round!.groups.length, 'no list yet');
    if (k === 'boardshow') v.round!.board.forEach((b, i) => ok(!b.t === (r.shown < 3 - i), 'the board opens from the bottom'));
  }
}
// ---- whole games ----
const seen = new Set<string>(), share: Record<string, number> = { match: 0, laugh: 0, daft: 0, board: 0, pair: 0 };
for (const [teams, people, bots, size] of [['solo', 0, 8, 'normal'], ['solo', 0, 3, 'short'], ['pick', 0, 7, 'long'], ['random', 0, 5, 'normal'], ['solo', 2, 1, 'short'], ['gb', 2, 2, 'short'], ['solo', 0, 4, 'normal'], ['ak', 2, 6, 'normal']] as const) {
  const s = make(teams, people, bots, size); if (people) s.players.p0.help = true; ok(!G.canStart(s), teams + ' can start: ' + G.canStart(s)); G.start(s, now); let was = -1; const t0 = now, chairs: Record<string, number> = {};
  const end = until(s, () => {
    const k = s.phase.k; if (s.v !== was) { was = s.v; if (!seen.has(k)) seen.add(k); safe(s); const r = s.round; if (r && k === 'tally') { chairs[r.by] = (chairs[r.by] || 0) + 1; share.match += sum(r.got); share.laugh += sum(r.laughs) * LAUGH; } if (r && k === 'votes') share.daft += sum(r.got); if (r && k === 'boardshow' && r.shown === 3) share.board += sum(r.got); if (r && k === 'pairshow' && r.shown === s.order.length) share.pair += sum(r.got); } return k === 'over';
  });
  ok(end, teams + ' reaches the end'); ok(s.order.every(r => chairs[r] === goes(size, s.order.length)), 'everyone has the chair as often'); ok(s.order.some(r => s.players[r].pts > 0), 'somebody scored'); if (teams !== 'solo') { const v = viewFor(s, null); ok(v.sides.every(x => v.players.reduce((t, p) => t + (p.side === x.id ? p.total : 0), 0) === x.score), 'the people on a side add up to its score'); }
  if (process.env.SHOW) console.log(teams, people + bots, size, ((now - t0) / 60000).toFixed(1) + ' min', s.order.map(r => s.players[r].pts + '+' + s.players[r].laughs).join(' '), viewFor(s, null).sides.map(x => x.score).join(' v '));
}
function sum(o: Record<string, number>) { return Object.keys(o).reduce((n, k) => n + o[k], 0); }
if (process.env.SHOW) console.log(share);
for (const k of ['intro', 'choose', 'write', 'show', 'laugh', 'tally', 'daftintro', 'vote', 'votes', 'score', 'finalintro', 'boardshow', 'pairintro', 'pairshow', 'over']) ok(seen.has(k), 'games go through ' + k);

// ---- by hand: the chair, the daft round and the final ----
{
  ok(G.canStart(make('solo', 2, 0)) !== '' && !G.canStart(make('solo', 2, 1)), 'three at least, and computers count'); ok(new Set(ICONS).size === ICONS.length, 'badges differ');
  const s = make('solo', 4, 0); G.start(s, now); until(s, () => s.phase.k === 'choose'); const r = s.round!, by = r.by, [x, y, z] = s.order.filter(p => p !== by), other = r.opts[1];
  G.act(s, x, { k: 'choose', n: 0 }, now); ok(s.phase.k === 'choose', 'only the chair picks'); G.act(s, by, { k: 'choose', n: 0 }, now); ok(s.phase.k === 'write' && r.line === r.opts[0], 'a stocking is picked'); ok(!s.used.includes('chair:' + CHAIR[other].t) && s.used.includes('chair:' + CHAIR[r.line].t), 'the other goes back in the drawer');
  for (const bad of ['', '   ', null, 7, {}, 'what the fuck']) G.act(s, x, { k: 'write', t: bad }, now); ok(!r.text[x] && s.players[x].noteN === 1, 'nothing blank, nothing rude');
  G.act(s, by, { k: 'write', t: 'a purple zebra' }, now); G.act(s, x, { k: 'write', t: 'tuba' }, now); G.act(s, x, { k: 'undo' }, now); ok(!r.text[x], 'taken back'); G.act(s, x, { k: 'write', t: 'Purple Zebras!' }, now); G.act(s, y, { k: 'write', t: 'tuba' }, now); ok(s.phase.k === 'write', 'waiting for the last one');
  until(s, () => s.phase.k === 'show'); ok(!r.text[z], 'one ran out of time'); until(s, () => s.phase.k === 'laugh'); ok(s.players[by].pts === MATCH && s.players[x].pts === MATCH && !s.players[y].pts, 'a match pays both');
  G.act(s, x, { k: 'laugh', r: x }, now); G.act(s, x, { k: 'laugh', r: z }, now); G.act(s, x, { k: 'laugh', r: '__proto__' }, now); ok(!Object.keys(r.votes).length, 'not yourself, nor an empty stocking');
  G.act(s, x, { k: 'laugh', r: y }, now); G.act(s, by, { k: 'laugh', r: y }, now); G.act(s, y, { k: 'laugh', r: '' }, now); ok(viewFor(s, z).round!.voted.length === 3 && !JSON.stringify(viewFor(s, z).round!.voted).includes('"-"') && viewFor(s, x).you!.vote === y, 'votes are private'); G.act(s, z, { k: 'laugh', r: y }, now); G.advance(s, now); ok(s.phase.k === 'tally' && s.players[y].laughs === 3 && viewFor(s, null).players.find(p => p.rid === y)!.total === 3 * LAUGH, 'three chuckles');
  until(s, () => s.phase.k === 'write' && s.round!.kind === 'daft'); const d = s.round!, had = s.players[by].pts; G.act(s, by, { k: 'write', t: 'wet socks' }, now); G.act(s, x, { k: 'write', t: 'Wet sock' }, now); G.act(s, y, { k: 'write', t: 'a tuba' }, now); G.act(s, z, { k: 'write', t: 'a big tuba' }, now); G.advance(s, now);
  ok(s.phase.k === 'vote' && d.groups.length === 3, 'the same joke twice is one joke'); const n = d.groups.findIndex(g => g.who.includes(by)); G.act(s, x, { k: 'vote', n }, now); ok(!d.votes[x], 'nobody votes for their own'); for (const bad of [-1, 9, 0.5, 'constructor', null]) G.act(s, y, { k: 'vote', n: bad }, now); ok(!d.votes[y], 'only real choices');
  const was = s.players[x].pts; G.act(s, y, { k: 'vote', n }, now); G.act(s, z, { k: 'vote', n }, now); until(s, () => s.phase.k === 'votes'); ok(s.players[by].pts === had + 2 * DAFTVOTE && s.players[x].pts === was + 2 * DAFTVOTE, 'votes pay whoever wrote it');
  until(s, () => s.phase.k === 'write' && s.round!.kind === 'board'); const b = s.round!, l = BOARD[b.line]; ok(viewFor(s, x).round!.tips.length === 3 && b.tips.some(t => { const i = place(l, t); return i >= 0 && i < 3; }), 'three suggestions, one of them good');
  const p0 = [by, x, y].map(p => s.players[p].pts); G.act(s, by, { k: 'write', t: shown(l.likely[0]) }, now); G.act(s, x, { k: 'write', t: shown(l.likely[2]) }, now); G.act(s, y, { k: 'write', t: 'xylophone' }, now); until(s, () => s.phase.k === 'boardshow' && b.shown === 3); ok([by, x, y].map((p, i) => s.players[p].pts - p0[i]).join() === `${SLOTS[0]},${SLOTS[2]},5` && !b.got[z], 'the board pays');
  until(s, () => s.phase.k === 'write' && s.round!.kind === 'pair'); const f = s.round!, p1 = s.players[by].pts; G.act(s, by, { k: 'write', t: 'night', r: by }, now); G.act(s, by, { k: 'write', t: 'night' }, now); ok(!f.text[by], 'pick somebody else');
  G.act(s, by, { k: 'write', t: 'night', r: x }, now); G.act(s, x, { k: 'write', t: 'Nights', r: y }, now); G.act(s, y, { k: 'write', t: 'fog', r: x }, now); G.act(s, z, { k: 'write', t: 'night', r: x }, now); until(s, () => s.phase.k === 'over'); ok(s.players[by].pts === p1 + SLOTS[0] && f.got[x] === 0 && f.got[z] === 10, 'doubled, not doubled, and ten for a match with nothing to double');
  const t = G.newGame(s) as State; ok(Object.keys(t.players).length === 4 && t.phase.k === 'lobby' && !t.players.p0.pts, 'play again'); for (const j of [{}, { k: 'constructor' }, { k: 'write' }, { k: 'side', s: 'Z' }]) { G.act(t, '__proto__', j, now); G.act(t, 'p0', j, now); }
}
// ---- sides: a teammate pays you both, the others pinch it ----
{
  const s = make('pick', 4, 0); G.start(s, now); until(s, () => s.phase.k === 'choose'); const r = s.round!, by = r.by, mate = s.order.find(p => p !== by && s.players[p].side === s.players[by].side)!, foe = s.order.find(p => s.players[p].side !== s.players[by].side)!;
  until(s, () => s.phase.k === 'write'); ok(r.line >= 0, 'too slow: a stocking is picked for you'); for (const p of [by, mate, foe]) G.act(s, p, { k: 'write', t: 'kazoo' }, now); until(s, () => s.phase.k === 'laugh'); ok(s.players[by].pts === MATCH && s.players[mate].pts === MATCH && s.players[foe].pts === MATCH, 'matched by a mate, pinched by a foe');
  const v = viewFor(s, null); ok(v.sides.find(x => x.id === s.players[by].side)!.score === 2 * MATCH, "a side's score is what its people earned"); until(s, () => s.phase.k === 'choose' && s.round !== r); ok(s.players[s.round!.by].side !== s.players[by].side, 'the chair changes sides');
  const gone = s.plan[s.at + 1].by; setOnline(s, gone, false, now); until(s, () => (s.phase.k === 'choose' || s.phase.k === 'daftintro') && s.round!.by !== s.plan[s.at - 1].by && s.at > 1); ok(s.round!.by !== gone, 'an empty chair is passed over');
}
console.log(fails ? fails + ' FAILED' : 'stocking: all good'); process.exit(fails ? 1 : 0);
