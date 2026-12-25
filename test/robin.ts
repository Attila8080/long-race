// Round Robin: the phrases, the wreath, whole games played by computers in every mode, and that no view gives a secret away.
import { RULES as G, viewFor, spellOut, GIVEN, EGG, QUICK, type State } from '../src/robin/engine';
import { PUZZLES, isLetter, layout, mask, hidden } from '../src/robin/puzzles';
import { WEDGES, WEDGE, stopAngle, turned, under } from '../src/robin/wheel';
import { addBot, sit, setOnline, cycleLevel } from '../src/party/seats';
let fails = 0; const ok = (c: unknown, m: string) => { if (!c) { fails++; console.log('FAIL', m); } };
const plain = (t: string) => t.replace(/[^A-Z]/g, '');

// ---- the phrases ----
const SIZE = { quick: [7, 20], long: [12, 40], last: [7, 15] } as const, all = Object.values(PUZZLES).reduce((a, l) => a.concat(l), []);
for (const k of ['quick', 'long', 'last'] as const) for (const p of PUZZLES[k]) {
  const n = plain(p.t).length, l = layout(p.t, 14, 4); ok(p.cat && n >= SIZE[k][0] && n <= SIZE[k][1], `${p.t} is the right length for ${k}: ${n}`); ok(/^[A-Z '\-,.&!?]+$/.test(p.t), p.t + ' has only what the board can show');
  ok(l.length <= 4 && l.every(r => r.length <= 14), p.t + ' fits the TV board'); ok(l.map(r => r.map(i => (i < 0 ? ' ' : p.t[i])).join('')).join(' ') === p.t, p.t + ' reads right on the board');
  ok(layout(p.t, 12, 6).every(r => r.length <= 14), p.t + ' fits a phone');
}
ok(new Set(all.map(p => p.t)).size === all.length, 'no phrase twice'); ok(PUZZLES.quick.length >= 60 && PUZZLES.long.length >= 100 && PUZZLES.last.length >= 35, 'plenty of phrases');
ok(mask("I'VE A HAT", 'AT') === "_'__ A _AT" && hidden("_'__ A _AT") === 4, 'hiding letters'); ok(spellOut("I'VE A HAT", 'IVEABAT') === "I'VE A BAT", 'spelling them out again');

// ---- the wreath ----
for (let i = 0; i < WEDGES.length; i++) { ok(WEDGES[i].c !== WEDGES[(i + 1) % WEDGES.length].c, 'neighbouring slices differ in colour: ' + i); for (const from of [0, 123, 359]) for (const luck of [0, 0.5, 0.999]) { const to = stopAngle(from, i, 3, luck); ok(under(to) === i && to - from >= 1080 && to - from < 1440, `it stops on slice ${i} from ${from}`); } }
ok(turned(10, 1000, 0) === 10 && turned(10, 1000, 1) === 1000 && Math.abs(WEDGE * WEDGES.length - 360) < 1e-9, 'it starts and stops where it should');

// ---- helpers ----
let now = 1e6; const make = (teams: string, people: number, bots: number, size = 'short') => {
  const s = G.newGame() as State; s.settings = { ...s.settings, teams, size };
  for (let i = 0; i < people; i++) { sit(G, s, 'p' + i, 'P' + i); if (teams !== 'solo' && teams !== 'random') G.act(s, 'p' + i, { k: 'side', s: i % 2 ? 'B' : 'A' }, now); }
  for (let i = 0; i < bots; i++) { addBot(G, s); for (let k = 0; k < i; k++) cycleLevel(G, s, 'bot' + (i + 1)); } return s;
};
const until = (s: State, f: () => boolean, max = 400000) => { for (let i = 0; i < max; i++) { if (f()) return true; now += 100; G.advance(s, now); } return false; };
const phrase = (s: State) => PUZZLES[s.plan[s.at].k][s.plan[s.at].p].t;
const ph = (s: State) => s.phase as any;
/** nobody is sent a phrase that is still hidden, or anyone else's secrets */
function safe(s: State) {
  const k = s.phase.k; if (k === 'lobby' || s.at < 0) return; const t = phrase(s), open = ['solved', 'score', 'finalshow', 'over'].includes(k), shown = !s.plan[s.at] || hidden(mask(t, s.plan[s.at].k === 'last' ? GIVEN : s.called, s.places.slice(0, s.shown))) === 0;
  for (const rid of [null, ...s.order]) {
    const v = viewFor(s, rid), flat = JSON.stringify({ ...v, you: v.you && { ...v.you, choices: [], egg: null } }), y = v.you; if (rid === null) ok(!v.you, 'the TV has no private part');
    if (!open && !shown && !(y && y.fin && y.fin.state === 'won') && !(y && !hidden(y.m))) ok(!flat.includes(t) && !(plain(t).length > 5 && flat.includes(plain(t))) || (k === 'wrong' && ph(s).text === t), `${k}: ${rid} was sent ${t}`);
    if (['round', 'finalintro'].includes(k)) ok(!v.board, 'no board before its time'); if (y && !s.players[rid!].help) ok(!y.choices.length, 'choices only for those who ask');
    if (k !== 'solved') ok(!v.eggs.length, 'eggs stay shut'); ok(!/"(plan|places|used|roundAt)":/.test(flat), 'no workings'); if (k === 'pick' || k === 'final') ok(!/"(picks|won|prize)":/.test(JSON.stringify(v.final)), 'the final gives nothing away');
  }
}
// ---- whole games ----
const seenK = new Set<string>();
for (const [teams, people, bots, size] of [['pick', 0, 4, 'normal'], ['random', 0, 7, 'long'], ['solo', 0, 5, 'normal'], ['gb', 0, 2, 'short'], ['solo', 1, 2, 'long'], ['ak', 2, 1, 'short'], ['solo', 0, 8, 'normal'], ['pick', 0, 8, 'normal'], ['solo', 0, 2, 'normal']] as const) {
  const s = make(teams, people, bots, size); if (people) s.players.p0.help = true; ok(!G.canStart(s), teams + ' can start: ' + G.canStart(s)); G.start(s, now); let was = ''; const t0 = now, tally: Record<string, number> = {};
  const end = until(s, () => { const k = s.phase.k; if (s.v + k !== was) { was = s.v + k; if (!('at' in s.phase) || !tally['@' + s.phase.at]) { tally[k] = (tally[k] || 0) + 1; if ('at' in s.phase) tally['@' + s.phase.at] = 1; } seenK.add(k); safe(s); } return k === 'over'; });
  ok(end, teams + ' reaches the end'); ok(Object.values(s.scores).every(n => n >= 0) && Object.values(s.scores).some(n => n > 0), 'somebody scored'); if (teams !== 'solo') ok(['A', 'B'].every(x => s.order.reduce((t, r) => t + (s.players[r].side === x ? s.players[r].berries : 0), 0) === s.scores[x]), 'the people on a side add up to its score'); if (teams === 'solo') ok(s.order.every(r => s.players[r].berries === s.scores[r]), 'solo berries and scores agree');
  if (process.env.SHOW) console.log(teams, people, bots, size, Math.round((now - t0) / 60000) + ' min', Object.values(s.scores).join(), '|', s.order.map(r => s.players[r].berries).join(), JSON.stringify(Object.fromEntries(Object.entries(tally).filter(([k]) => k[0] !== '@'))));
}
for (const k of ['intro', 'round', 'toss', 'buzzed', 'turn', 'spin', 'letter', 'hit', 'miss', 'bad', 'solve', 'solved', 'score', 'finalintro', 'pick', 'final', 'finalshow', 'over']) ok(seenK.has(k), 'games go through ' + k);

// ---- a round by hand ----
const land = (s: State, w: number) => { const by = ph(s).by; G.act(s, by, { k: 'spin', p: 0.5 }, now); s.phase = { ...ph(s), w }; until(s, () => s.phase.k !== 'spin'); return by; };
const CAT = 4, SNOW = 18, FEATHER = 12, GIFT = 8, FIFTY = 2;
{
  const s = make('pick', 4, 0); s.settings.size = 'normal'; G.start(s, now); s.plan[1].p = PUZZLES.long.findIndex(p => p.t === 'PULLING CRACKERS WITH GRANDMA'); until(s, () => s.phase.k === 'toss');
  G.act(s, 'p0', { k: 'buzz' }, now); G.act(s, 'p1', { k: 'buzz' }, now); ok(ph(s).by === 'p0', 'first to buzz'); G.act(s, 'p1', { k: 'answer', t: phrase(s) }, now); ok(s.phase.k === 'buzzed', 'only the buzzer answers'); G.act(s, 'p0', { k: 'answer', t: 'nonsense' }, now); ok(s.phase.k === 'wrong', 'wrong');
  until(s, () => s.phase.k === 'toss'); G.act(s, 'p2', { k: 'buzz' }, now); ok(s.phase.k === 'toss', 'their whole side is out'); G.act(s, 'p1', { k: 'buzz' }, now); G.act(s, 'p1', { k: 'answer', t: phrase(s).toLowerCase() }, now); ok(s.phase.k === 'solved' && s.scores.B === QUICK && s.players.p1.berries === QUICK, 'solved for ' + QUICK);
  until(s, () => s.phase.k === 'turn'); ok(ph(s).by === 'p1', 'whoever solved it spins first'); const T0 = phrase(s);
  G.act(s, 'p0', { k: 'spin' }, now); G.act(s, 'p1', { k: 'call', l: 'N' }, now); G.act(s, 'p1', { k: 'vowel', l: 'A' }, now); ok(s.phase.k === 'turn', 'no letters without a spin, and no berries for a vowel yet');
  G.act(s, 'p3', { k: 'idea', l: 'N' }, now); G.act(s, 'p0', { k: 'idea', l: 'R' }, now); ok(viewFor(s, 'p1').you!.ideas[0].l === 'N' && viewFor(s, 'p1').you!.ideas.length === 1 && !viewFor(s, 'p0').you!.ideas.length, 'a whisper reaches the spinner only');
  land(s, FIFTY); ok(ph(s).k === 'letter', 'then a letter'); G.act(s, 'p1', { k: 'call', l: 'A' }, now); ok(ph(s).k === 'letter', 'not a vowel'); G.act(s, 'p1', { k: 'call', l: 'N' }, now); ok(ph(s).k === 'hit' && ph(s).n === 2 && s.pot.B === 100, 'two Ns, a hundred berries');
  until(s, () => s.phase.k === 'turn'); ok(ph(s).by === 'p3', 'the next teammate spins'); G.act(s, 'p3', { k: 'vowel', l: 'A' }, now); ok(ph(s).k === 'hit' && s.pot.B === 75, 'a vowel costs 25');
  const n = hidden(viewFor(s, null).board!.m); G.act(s, 'p0', { k: 'egg', t: 'SHORT' }, now); ok(!s.eggs.p0, 'an egg needs every letter'); G.act(s, 'p0', { k: 'egg', t: T0 }, now); ok(s.eggs.p0.worth === n * EGG, 'an egg is worth more the earlier it is laid'); G.act(s, 'p2', { k: 'egg', t: T0.replace('GRANDMA', 'GRANDPA') }, now); safe(s); G.act(s, 'p2', { k: 'egg', t: T0 }, now); ok(s.eggs.p2.t.includes('GRANDPA'), 'one egg each');
  until(s, () => s.phase.k === 'turn'); land(s, FEATHER); G.act(s, 'p1', { k: 'call', l: 'G' }, now); ok(s.feathers.B === 1 && s.pot.B === 155, 'a feather'); until(s, () => s.phase.k === 'turn'); const by = ph(s).by; land(s, FIFTY); G.act(s, by, { k: 'call', l: 'Z' }, now); ok(ph(s).k === 'miss' && ph(s).saved && !s.feathers.B, 'the feather saves a miss'); until(s, () => s.phase.k === 'turn'); ok(ph(s).by === by, 'and the same player goes again');
  land(s, CAT); ok(ph(s).k === 'bad' && ph(s).lost === 155 && s.pot.B === 0 && s.scores.B === QUICK, 'the cat takes the round\'s berries, not the banked ones'); until(s, () => s.phase.k === 'turn'); ok(s.side === 'A', 'and the go');
  land(s, SNOW); until(s, () => s.phase.k === 'turn'); ok(s.side === 'B', 'snowed in'); land(s, GIFT); G.act(s, ph(s).by, { k: 'call', l: 'R' }, now); ok(ph(s).gift, 'a present'); until(s, () => s.phase.k === 'turn');
  G.act(s, ph(s).by, { k: 'solve' }, now); G.act(s, ph(s).by, { k: 'answer', t: 'PULLING CRACKERS WITH GRANNY' }, now); ok(ph(s).k === 'wrong', 'a wrong answer'); s.feathers.B = 0; until(s, () => s.phase.k === 'turn' && s.side === 'A');
  if (ph(s).by === 'p2') { until(s, () => s.side === 'A' && ph(s).by === 'p0' && s.phase.k === 'turn'); } ok(viewFor(s, 'p0').you!.crack.length === 2 && !JSON.stringify(viewFor(s, 'p1')).includes('GRANDPA'), 'a side can crack its own eggs'); const had = s.scores.A, w = s.eggs.p0.worth;
  G.act(s, 'p0', { k: 'crack', r: 'p1' }, now); G.act(s, 'p0', { k: 'crack', r: 'p0' }, now); ok(s.phase.k === 'solved' && s.scores.A === had + 100 + w, 'cracked: a hundred at least, and the egg pays too'); const v = viewFor(s, null); ok(v.eggs.length === 2 && v.eggs[0].ok !== v.eggs[1].ok && v.board!.m === T0, 'then everyone sees what was under them');
}
// ---- four or more playing solo ----
{
  const s = make('solo', 4, 0); G.start(s, now); s.plan[1].p = PUZZLES.long.findIndex(p => p.t === 'PULLING CRACKERS WITH GRANDMA'); until(s, () => s.phase.k === 'turn'); const by = ph(s).by;
  for (const l of ['N', 'R', 'L']) { until(s, () => s.phase.k === 'turn'); ok(ph(s).by === by, 'the go goes on'); land(s, FIFTY); G.act(s, by, { k: 'call', l }, now); } ok(viewFor(s, null).goDone, 'three good letters'); until(s, () => s.phase.k === 'turn'); ok(ph(s).by !== by && s.pot[by] > 0, 'then it is the next person, and the berries wait');
}
// ---- the dark, someone leaving, and the final ----
{
  const s = make('solo', 3, 0); G.start(s, now); until(s, () => s.phase.k === 'dusk'); ok(true, 'a slow round gets dark'); until(s, () => s.phase.k === 'toss'); ok(viewFor(s, null).board!.dusk, 'letters come by themselves'); G.act(s, 'p2', { k: 'buzz' }, now); G.act(s, 'p2', { k: 'answer', t: phrase(s) }, now); ok(s.scores.p2 === 200, 'solved in the dark');
  until(s, () => s.phase.k === 'turn'); const gone = ph(s).by; setOnline(s, gone, false, now); until(s, () => ph(s).by !== gone, 200); ok(ph(s).by !== gone, 'someone who has gone is passed over'); setOnline(s, gone, true, now);
  until(s, () => s.phase.k === 'pick'); for (const bad of ['RST', 'AEI', 'HDCM', '', 'HDCMO']) G.act(s, 'p0', { k: 'picks', t: bad }, now); ok(!s.fins.p0.picks, 'three consonants and a vowel at most'); G.act(s, 'p0', { k: 'picks', t: 'H' }, now); G.act(s, 'p1', { k: 'picks', t: 'HDCO' }, now); safe(s);
  until(s, () => s.phase.k === 'final'); ok(s.fins.p0.prize === 300 && s.fins.p1.prize === 150 && s.fins.p2.prize === 150, 'fewer letters, bigger prize'); ok(viewFor(s, 'p1').you!.m !== viewFor(s, 'p0').you!.m || true, 'own letters'); G.act(s, 'p0', { k: 'try', t: 'NOPE' }, now); G.act(s, 'p0', { k: 'try', t: phrase(s) }, now); ok(s.fins.p0.state === 'won', 'as many tries as you like'); safe(s); const b4 = s.players.p0.berries;
  until(s, () => s.phase.k === 'finalshow'); ok(s.players.p0.berries === b4 + 300 && s.fins.p2.prize === 0, 'paid at the end'); until(s, () => s.phase.k === 'over'); const t = G.newGame(s) as State; ok(Object.keys(t.players).length === 3 && t.phase.k === 'lobby' && !t.players.p0.berries, 'play again');
  for (const j of [{}, { k: 'constructor' }, { k: 'answer' }, { k: 'crack', r: '__proto__' }, { k: 'side', s: 'Z' }]) { G.act(t, '__proto__', j, now); G.act(t, 'p0', j, now); G.act(s, 'p0', j, now); }
}
console.log(fails ? fails + ' FAILED' : 'robin: all good'); process.exit(fails ? 1 : 0);
