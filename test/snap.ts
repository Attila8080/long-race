// Snap Crackers: the pictures and their names, whole games played by computers in every mode, the scoring, and that no view gives an answer away.
import { RULES as G, viewFor, ALL, THEMES, BOARD_N, T, names, initials, choices, span, worth, type State } from '../src/snap/engine';
import { norm } from '../src/champions/match';
import { addBot, sit, setOnline, cycleLevel } from '../src/party/seats';
import { existsSync, readdirSync, readFileSync } from 'fs';
let fails = 0; const ok = (c: unknown, m: string) => { if (!c) { fails++; console.log('FAIL', m); } };

// ---- the pictures ----
const ids = Object.keys(ALL), credit = JSON.parse(readFileSync('src/snap/credits.json', 'utf8')) as { file: string; by: string; from: string; licence: string }[];
ok(ids.length === readdirSync('src/snap/public/pics').filter(f => f.endsWith('.jpg')).length, 'every picture is in the list, once');
for (const i of ids) ok(existsSync(`src/snap/public/pics/${i}.jpg`), i + ' has a file');
for (const c of credit) ok(ALL[c.file.replace('.jpg', '')] && c.by && /^CC BY [234]\.0$/.test(c.licence), c.file + ' has a proper credit'); ok(readFileSync('src/snap/public/credits.html', 'utf8').split('<li>').length === credit.length + 4, 'every photo is on the credits page');
const DRAWN = ['film', 'carol', 'say', 'flag', 'shape']; for (const i of ids) if (!DRAWN.includes(ALL[i].theme)) ok(credit.some(c => c.file === i + '.jpg'), `${ALL[i].says[0]} is a photo with a credit`);
for (const t in THEMES) ok(ids.filter(i => ALL[i].theme === t).length >= BOARD_N + 2, t + ' has enough pictures for a board');
for (const i of ids) for (const say of ALL[i].says) {
  ok(names(say, i) && names(say.toUpperCase() + '!', i) && names('the ' + say, i), `“${say}” names ${ALL[i].says[0]}`); ok(say.length <= 48, say + ' fits the box');
  for (const j of ids) if (j !== i && names(say, j)) ok(ALL[j].says.some(x => norm(x) === norm(say)), `“${say}” also passes for ${ALL[j].says[0]}`);
}
const id = (t: string, th?: string) => ids.find(i => ALL[i].says[0] === t && (!th || ALL[i].theme === th))!;
ok(names('crossant', id('Croissant')) && names('zeebra', id('Zebra')) && !names('horse', id('Zebra')) && !names('', id('Zebra')) && !names('a', id('Zebra')), 'slips are forgiven, other things are not');
ok(!initials(id('Eiffel Tower')).toLowerCase().includes('iffel') && initials(id('Eiffel Tower')).startsWith('E'), 'a clue is only the first letters');

// ---- helpers ----
let now = 1e6; const make = (teams: string, people: number, bots: number, length = 'quick') => {
  const s = G.newGame() as State; s.settings = { ...s.settings, teams, length };
  for (let i = 0; i < people; i++) { sit(G, s, 'p' + i, 'P' + i); if (teams !== 'solo' && teams !== 'random') G.act(s, 'p' + i, { k: 'side', s: i % 2 ? 'B' : 'A' }, now); }
  for (let i = 0; i < bots; i++) { addBot(G, s); for (let k = 0; k < i; k++) cycleLevel(G, s, 'bot' + (i + 1)); } return s;
};
const until = (s: State, f: () => boolean, max = 60000) => { for (let i = 0; i < max; i++) { if (f()) return true; now += 100; G.advance(s, now); } return false; };
const st = (s: State) => s.steps[s.at], ans = (s: State, i: number) => ALL[st(s).pics[i]].says[0];
/** nobody is sent the name of a picture they haven't named, and nobody is told who found what */
function safe(s: State) {
  if (s.phase.k === 'show') return; for (const rid of [null, ...Object.keys(s.players)]) {
    const v = viewFor(s, rid), { choices: ch, have, note: _n, ...rest } = v.you || ({} as any), flat = JSON.stringify({ ...v, you: rest });
    ok(!/"ans"|"by"|"found"|"gone"|"steps"|"clued"/.test(flat), `${s.phase.k}: ${rid} was sent answers`); if (rid === null) ok(!v.you, 'the TV has no private part'); else if (s.phase.k === 'play') { ok(have.every((h: string | null, i: number) => !h || (s.found[rid] || {})[i] !== undefined), 'only your own pictures are named'); ok(s.players[rid].help || !ch.length, 'choices only for those who ask'); }
    if (s.phase.k === 'pick') ok(!v.load.length && !v.step!.pics.length, 'a board is not drawn before the theme is picked');
  }
}

// ---- whole games, every mode and size ----
for (const [teams, sizes] of [['solo', [1, 2, 3, 5, 8]], ['random', [2, 3, 8]], ['gb', [2, 5, 8]], ['ak', [4]], ['pick', [6]]] as [string, number[]][]) for (const n of sizes) for (const length of ['quick', 'full']) {
  const people = teams === 'solo' || teams === 'random' ? 0 : 2, s = make(teams, people, n - people, length), t0 = now; ok(G.canStart(s) === '', `${teams} ${n} can start: ${G.canStart(s)}`); G.start(s, now);
  let last = -1; const seen = new Set<string>(), done = until(s, () => { if (s.v !== last) { last = s.v; safe(s); } return s.phase.k === 'over'; }); ok(done, `${teams} ${n} ${length} finishes`);
  const kinds = s.steps.map(x => x.kind), all = s.steps.reduce((a, x) => a.concat(x.pics), [] as string[]); all.forEach(i => seen.add(norm(ALL[i].says[0]))); ok(seen.size === all.length, `${teams} ${n}: no picture comes up twice`);
  ok(kinds[0] === 'warm' && kinds[kinds.length - 1] === 'final' && kinds.includes('streak') && kinds.includes('frost'), 'all the rounds'); if (teams !== 'solo') ok(s.steps.filter(x => x.kind === 'board' && x.control === 'A').length === s.steps.filter(x => x.kind === 'board' && x.control === 'B').length, 'as many boards each');
  else if (length === 'full') ok(new Set(s.steps.filter(x => x.kind === 'board').map(x => x.control)).size === n, 'a board each');
  const mins = (now - t0) / 60000; if (length === 'full' || n > 4) console.log(`  ${teams} ${n} ${length}: ${mins.toFixed(1)} min of game time`);
  if (Object.keys(s.scores).length === 2 && s.settings.teams !== 'solo') ok(['A', 'B'].every(x => s.order.reduce((t, r) => t + (s.players[r].side === x ? s.players[r].pts : 0), 0) === s.scores[x]), 'the people on a side add up to its score'); ok(n === people || Object.keys(s.players).some(r => s.players[r].pts > 0), 'somebody scores'); ok(Object.keys(s.players).every(r => Number.isInteger(s.players[r].pts)), 'whole points');
}

// ---- the scoring, by hand ----
{
  const s = make('solo', 2, 0); G.start(s, now); until(s, () => s.phase.k === 'play'); const p = s.players.p0, q = s.players.p1; ok(st(s).kind === 'warm' && st(s).pics.length === 4, 'four to begin with');
  G.act(s, 'p0', { k: 'say', t: 'qqqqzz' }, now); ok(!s.found.p0 && !p.good && p.note, 'a wrong guess costs nothing'); G.act(s, 'p0', { k: 'say', t: { a: 1 } }, now); G.act(s, 'p0', { k: 'choose', i: 0, t: ans(s, 0) }, now); G.act(s, 'p0', { k: 'choose', i: '__proto__', t: 1 }, now); G.act(s, 'zz', { k: 'say', t: ans(s, 0) }, now); ok(!s.found.p0, 'choices are only for those who ask for them');
  for (let i = 0; i < 4; i++) G.act(s, 'p0', { k: 'say', t: ans(s, i) }, now); G.act(s, 'p1', { k: 'say', t: ans(s, 2) }, now); ok(s.done.p0 && !s.done.p1, 'naming the lot finishes you'); G.act(s, 'p1', { k: 'done' }, now); until(s, () => s.phase.k === 'show'); ok(p.pts === 300 && q.pts === 50 && s.full.join() === 'p0', `full set is 300: ${p.pts}, ${q.pts}`);
  ok(viewFor(s, null).step!.pics.every((x, i) => x.ans === ans(s, i)), 'then the answers are shown');
  until(s, () => st(s).kind === 'streak' && s.phase.k === 'play'); const a = p.pts, b = q.pts; for (let i = 0; i < 4; i++) { until(s, () => st(s).part === i && s.phase.k === 'play'); G.act(s, 'p0', { k: 'say', t: ans(s, 0) }, now); if (i !== 1) G.act(s, 'p1', { k: 'say', t: ans(s, 0) }, now); else G.act(s, 'p1', { k: 'done' }, now); until(s, () => s.phase.k === 'show'); } ok(p.pts === a + 300 && q.pts === b + 150 && p.run === 4 && q.run === 2, `SNAP pays 100: ${p.pts - a}, ${q.pts - b}`);
  until(s, () => s.phase.k === 'pick'); const by = st(s).picker, other = by === 'p0' ? 'p1' : 'p0', th = st(s).offers[1]; ok(st(s).offers.length === 4, 'four crackers'); G.act(s, other, { k: 'pick', t: th }, now); ok(s.phase.k === 'pick', 'only the picker picks'); G.act(s, by, { k: 'pick', t: 'nope' }, now); G.act(s, by, { k: 'pick', t: th }, now); ok(st(s).theme === th && st(s).pics.every(i => ALL[i].theme === th), 'six from that theme');
  until(s, () => s.phase.k === 'play'); const x = s.players[by].pts, y = s.players[other].pts; for (const i of [0, 1, 2]) G.act(s, by, { k: 'say', t: ans(s, i) }, now); for (const i of [2, 3, 4]) G.act(s, other, { k: 'say', t: ans(s, i) }, now); until(s, () => s.phase.k === 'show'); ok(s.players[by].pts === x + 300 && s.players[other].pts === y + 200 && Object.keys(s.stole).join() === '3,4', 'the others take what was missed');
  until(s, () => st(s).kind === 'frost' && s.phase.k === 'play'); const long = span(s, st(s)), z = p.pts; ok(worth(0, long) === 100 && worth(long, long) === 20, 'the ice is worth 100 down to 20'); now += 100; G.act(s, 'p0', { k: 'say', t: ans(s, 0) }, now); G.act(s, 'p1', { k: 'done' }, now); until(s, () => s.phase.k === 'show'); ok(p.pts === z + 100, 'quick on the ice');
  until(s, () => st(s).kind === 'final' && s.phase.k === 'play'); G.act(s, 'p0', { k: 'clue', i: 3 }, now); G.act(s, 'p0', { k: 'clue', i: 3 }, now); const cl = viewFor(s, 'p0').you!; ok(cl.clues === 1 && cl.clue[3] === initials(st(s).pics[3]) && !viewFor(s, 'p1').you!.clue[3], 'a clue is yours alone, and paid for once'); G.act(s, 'p0', { k: 'clue', i: 4 }, now); G.act(s, 'p0', { k: 'clue', i: 5 }, now); ok(p.clues === 0 && !(s.clued.p0 || []).includes(5), 'two clues, no more');
  const f = p.pts, g = q.pts; for (let i = 0; i < 12; i++) G.act(s, 'p0', { k: 'say', t: ans(s, i) }, now); for (let i = 0; i < 8; i++) G.act(s, 'p1', { k: 'say', t: ans(s, i) }, now); until(s, () => s.phase.k === 'show'); ok(p.pts === f + 2200 && q.pts === g + 1000, `all twelve: ${p.pts - f}, ${q.pts - g}`); until(s, () => s.phase.k === 'over'); const again = G.newGame(s) as State; ok(Object.keys(again.players).length === 2 && again.players.p0.pts === 0, 'play again');
}
{ // sides: one is enough, the final is a race, and someone who leaves holds nobody up
  const s = make('pick', 4, 0); G.start(s, now); until(s, () => s.phase.k === 'play'); G.act(s, 'p0', { k: 'say', t: ans(s, 0) }, now); G.act(s, 'p2', { k: 'say', t: ans(s, 0) }, now); G.act(s, 'p2', { k: 'say', t: ans(s, 1) }, now); G.act(s, 'p1', { k: 'say', t: ans(s, 3) }, now); until(s, () => s.phase.k === 'show'); ok(s.scores.A === 150 && s.scores.B === 50 && s.players.p2.pts === 100, `everyone who names it scores for the side: ${s.scores.A}, ${s.scores.B}`);
  until(s, () => s.phase.k === 'pick'); const gone = st(s).picker; setOnline(s, gone, false, now); ok(until(s, () => s.phase.k !== 'pick', 80), 'a picker who has gone is not waited for'); setOnline(s, gone, true, now);
  until(s, () => st(s).kind === 'final' && s.phase.k === 'play'); const a = s.scores.A, b = s.scores.B; G.act(s, 'p1', { k: 'say', t: ans(s, 5) }, now); G.act(s, 'p0', { k: 'say', t: ans(s, 5) }, now); G.act(s, 'p0', { k: 'say', t: ans(s, 6) }, now); G.act(s, 'p0', { k: 'say', t: ans(s, 7) }, now); const v = viewFor(s, null); ok(v.step!.pics[5].side === 'B' && v.step!.pics[6].side === 'A' && !v.step!.pics[0].side, 'the TV shows whose picture it is'); until(s, () => s.phase.k === 'show'); ok(s.scores.A === a + 700 && s.scores.B === b + 100, 'first to name it keeps it, and 500 for the most');
}
{ // playing from choices
  const s = make('solo', 2, 0); G.act(s, 'p0', { k: 'help', on: true }, now); G.start(s, now); until(s, () => s.phase.k === 'play'); const l = choices(s, 0, 'p0'); ok(l.length === 4 && new Set(l).size === 4 && l.includes(ans(s, 0)) && JSON.stringify(l) === JSON.stringify(viewFor(s, 'p0').you!.choices[0]), 'four choices, always the same four');
  G.act(s, 'p0', { k: 'say', t: ans(s, 1) }, now); ok(!s.found.p0, 'no typing as well'); G.act(s, 'p0', { k: 'choose', i: 0, t: l.find(t => t !== ans(s, 0)) }, now); G.act(s, 'p0', { k: 'choose', i: 0, t: ans(s, 0) }, now); ok(!s.found.p0 && s.gone.p0[0] === 0, 'one go at each'); G.act(s, 'p0', { k: 'choose', i: 1, t: ans(s, 1) }, now); ok(1 in s.found.p0, 'a right choice counts');
}
void T; console.log(fails ? fails + ' FAILED' : 'snap: all good'); process.exit(fails ? 1 : 0);
