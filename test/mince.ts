// Mince Words: the word lists, the marking, whole games played by computers in every mode, and that no view gives a secret away.
import { RULES as G, viewFor, think, puzWorth, T, FIN_PIES, type State } from '../src/mince/engine';
import { WORDS, PUZZLES } from '../src/mince/words';
import { could, easy, fits, isWord, keys, mark } from '../src/mince/mark';
import { addBot, sit, setOnline, cycleLevel } from '../src/party/seats';
let fails = 0; const ok = (c: unknown, m: string) => { if (!c) { fails++; console.log('FAIL', m); } };

// ---- the words ----
for (const n of [4, 5, 6, 7]) {
  const l = WORDS[n]; ok(new Set(l).size === l.length && l.length >= 50, `${n}: enough words, none twice`);
  for (const w of l) { ok(w.length === n && isWord(w), `${w} is a ${n}-letter word in the dictionary`); ok(easy(n).includes(w), `${w} is among the everyday words`); }
}
for (const p of PUZZLES) { ok(/^[a-z]{9,12}$/.test(p.w), p.w + ' fits the board'); ok(!p.clue.toLowerCase().includes(p.w) && p.clue.length > 9 && p.clue.length < 75, p.w + ' has a fair clue'); }
ok(new Set(PUZZLES.map(p => p.w)).size === PUZZLES.length, 'no puzzle word twice');
for (const w of ['tyre', 'colour', 'grey', 'favour', 'zebra', 'queue', 'pyjamas', 'aahs']) ok(isWord(w), w + ' is allowed'); for (const w of ['zzzz', 'snwo', 'abcde', '']) ok(!isWord(w), w + ' is not a word');

// ---- the marks ----
for (const [g, w, m] of [['snow', 'snow', '2222'], ['wons', 'snow', '1111'], ['sleet', 'steel', '21221'], ['allow', 'llama', '12100'], ['eerie', 'fever', '12100'], ['geese', 'eagle', '11002'], ['bobby', 'baby_', '20201']] as const) ok(mark(g, w) === m, `${g} for ${w}: ${mark(g, w)}, not ${m}`);
ok(fits('steel', ['s', '', '', '', ''], [{ by: '', w: 'sleet', m: '21221' }]) && !fits('sleet', ['s', '', '', '', ''], [{ by: '', w: 'sleet', m: '21221' }]), 'a guess rules words in and out');
ok(JSON.stringify(keys(['s', ''], [{ by: '', w: 'so', m: '21' }, { by: '', w: 'sa', m: '20' }])) === '{"s":"2","o":"1","a":"0"}', 'keyboard colours'); ok(could(5, ['h', '', '', '', ''], []).includes('holly'), 'holly could be it');
ok(think(2, 5, ['h', '', '', '', ''], [{ by: '', w: 'happy', m: '20002' }])[0] === 'h', 'computers play by the marks');

// ---- helpers ----
let now = 1e6; const make = (teams: string, people: number, bots: number, size = 'short') => {
  const s = G.newGame() as State; s.settings = { ...s.settings, teams, size };
  for (let i = 0; i < people; i++) { sit(G, s, 'p' + i, 'P' + i); if (teams !== 'solo' && teams !== 'random') G.act(s, 'p' + i, { k: 'side', s: i % 2 ? 'B' : 'A' }, now); }
  for (let i = 0; i < bots; i++) { addBot(G, s); for (let k = 0; k < i; k++) cycleLevel(G, s, 'bot' + (i + 1)); } return s;
};
const until = (s: State, f: () => boolean, max = 400000) => { for (let i = 0; i < max; i++) { if (f()) return true; now += 100; G.advance(s, now); } return false; };
/** nobody is sent a word they haven't found */
function safe(s: State) {
  const k = s.phase.k; for (const rid of [null, ...s.order]) {
    const v = viewFor(s, rid), { choices: _c, ...you } = v.you || ({} as any), flat = JSON.stringify({ ...v, you, phase: { ...v.phase, k: '' } }), help = rid && s.players[rid].help;
    if (s.word && k !== 'done' && k !== 'raced') { const got = s.word.won || (rid && s.runs[rid] && s.runs[rid].rows.some(r => r.w === s.word!.w)) || Object.keys(s.word.ideas).some(r => s.word!.ideas[r] === s.word!.w); ok(got || !new RegExp(`"${s.word.w}"(?!:)`).test(flat), `${k}: ${rid} was sent the word ${s.word.w}`); }
    if (s.puz && k !== 'solved') { const w = PUZZLES[(s.plan[s.at] as any).p].w; ok(!flat.includes(w) && v.puzzle!.letters.filter(Boolean).length === s.puz.shown, `${k}: ${rid} was sent the puzzle word`); }
    if (k === 'race') ok(rid === null || v.word!.rows.length === 0, 'only the colours of other people\'s goes');
    if (k === 'final') { ok(!/"state"|"pies":[1-9]\d*}/.test(JSON.stringify(v.final)), 'the final gives nothing away'); for (const r of s.order) { const f = s.fins[r]; if (f.step === 3) ok(rid === r || !v.final![r].busy, 'a gambler looks the same as someone who stopped'); } ok(!v.finWords.length, 'final words kept back'); }
    if (!help) ok(!v.you || !v.you.choices.length, 'choices only for those who ask'); ok(!flat.includes('"plan":') && !flat.includes('"given":'), 'no workings'); if (rid === null) ok(!v.you, 'the TV has no private part');
  }
}
// ---- whole games ----
const seen = new Set<string>();
for (const [teams, people, bots, size] of [['pick', 0, 4, 'normal'], ['random', 0, 7, 'long'], ['solo', 0, 5, 'normal'], ['gb', 0, 2, 'short'], ['solo', 1, 2, 'long'], ['ak', 2, 1, 'short'], ['solo', 0, 8, 'short']] as const) {
  const s = make(teams, people, bots, size); if (people) s.players.p0.help = true; ok(!G.canStart(s), teams + ' can start: ' + G.canStart(s)); G.start(s, now); let was = '';
  const t0 = now; let words = 0;
  const end = until(s, () => { const k = s.phase.k; if (s.v + k !== was) { was = s.v + k; seen.add(k); if (k === 'done' || k === 'raced') words++; safe(s); } return k === 'over'; });
  ok(end, teams + ' reaches the end'); if (teams !== 'solo') ok(['A', 'B'].every(x => s.order.reduce((t, r) => t + (s.players[r].side === x ? s.players[r].pies : 0), 0) === s.scores[x]), 'the people on a side add up to its score'); ok(s.order.every(r => s.players[r].pies >= 0) && s.order.some(r => s.players[r].pies > 0), 'somebody scored');
  if (process.env.SHOW) console.log(teams, people, bots, size, Math.round((now - t0) / 60000) + ' min', JSON.stringify(s.scores), s.order.map(r => s.players[r].pies).join());
}
for (const k of ['intro', 'round', 'turn', 'shown', 'done', 'race', 'raced', 'ready', 'puzzle', 'solved', 'score', 'finalintro', 'final', 'finalshow', 'over']) ok(seen.has(k), 'games go through ' + k);

// ---- a team word, by hand ----
{
  const s = make('pick', 4, 0); G.start(s, now); until(s, () => s.phase.k === 'turn'); const w = s.word!; w.w = 'snow'; w.given = [0]; const ph = () => s.phase as any, side = w.side;
  const by = ph().by, mate = s.order.find(r => r !== by && s.players[r].side === side)!, foe = s.order.find(r => s.players[r].side !== side)!;
  G.act(s, foe, { k: 'guess', w: 'snow' }, now); G.act(s, mate, { k: 'guess', w: 'snow' }, now); ok(!w.rows.length, 'only the person whose go it is can guess');
  for (const bad of ['zzz', 'szzz', 'boat', 5, null, { a: 1 }]) G.act(s, by, { k: 'guess', w: bad }, now); ok(!w.rows.length && ph().k === 'turn' && s.players[by].note, 'a word that will not do is handed back');
  G.act(s, mate, { k: 'idea', w: 'slow' }, now); G.act(s, foe, { k: 'idea', w: 'snow' }, now);
  ok(viewFor(s, by).you!.ideas.length === 1 && viewFor(s, foe).you!.ideas.length === 0 && !JSON.stringify(viewFor(s, foe)).includes('slow') && !JSON.stringify(viewFor(s, null)).includes('slow'), 'a whisper reaches the guesser and nobody else');
  G.act(s, by, { k: 'guess', w: ' SLOW ' }, now); ok(w.rows.length === 1 && w.rows[0].m === '2022' && s.players[by].pies === 0, 'the score waits for the letters to turn over'); until(s, () => s.phase.k === 'turn'); ok(s.players[by].pies === 20, 'two letters placed, twenty pies'); ok(ph().by === mate, 'then a teammate has a go');
  G.act(s, mate, { k: 'guess', w: 'slow' }, now); ok(w.rows.length === 1, 'not the same word twice'); until(s, () => s.phase.k === 'shown'); ok(w.rows.length === 2 && w.rows[1].w === '', 'running out of time uses up a go');
  for (const g of ['stow', 'show', 'scow']) { until(s, () => s.phase.k === 'turn'); G.act(s, ph().by, { k: 'guess', w: g }, now); } until(s, () => s.phase.k === 'pass'); ok(w.steal && w.side !== side, 'five goes, then the other side can steal');
  until(s, () => s.phase.k === 'turn'); ok(s.players[ph().by].side === w.side, 'a thief steps up'); G.act(s, ph().by, { k: 'guess', w: 'snow' }, now); until(s, () => s.phase.k === 'done'); ok(s.scores[w.side] === s.players[w.rows[w.rows.length - 1].by].pies && s.scores[w.side] >= 40, 'stolen for 40, and the letters placed'); ok(viewFor(s, null).word!.answer === 'snow', 'then the word is shown');
  until(s, () => s.phase.k === 'turn' && s.word !== w); ok(s.word!.side !== side, 'the other side starts the next word');
  const p = (s.phase as any).by, m2 = s.order.find(r => r !== p && s.players[r].side === s.players[p].side)!; setOnline(s, p, false, now); until(s, () => s.phase.k !== 'turn' || (s.phase as any).by !== p); ok((s.phase as any).by === m2 && !s.word!.rows.length, 'a player who has gone is passed over');
}
// ---- the puzzle, the race and the final, by hand ----
{
  const s = make('solo', 3, 0); G.start(s, now); until(s, () => s.phase.k === 'race'); s.word!.w = 'snow'; G.act(s, 'p0', { k: 'guess', w: 'snow' }, now); ok(s.runs.p0.done && s.runs.p0.pies === 50, 'first go: 50 pies'); G.act(s, 'p1', { k: 'guess', w: 'slow' }, now); G.act(s, 'p1', { k: 'guess', w: 'snow' }, now); ok(s.runs.p1.pies === 40, 'second go: 40');
  ok(!JSON.stringify(viewFor(s, 'p2')).includes('slow'), 'letters stay private');
  until(s, () => s.phase.k === 'ready'); const t0 = now; G.act(s, 'p2', { k: 'buzz' }, now + T.ready - 1); ok(s.phase.k === 'ready' && viewFor(s, 'p2').until === t0 + T.ready, 'a buzz before go does not count, and every screen is told the same go'); { const c = JSON.parse(JSON.stringify(s)) as State; G.act(c, 'p2', { k: 'buzz' }, now + T.ready); ok((c.phase as any).by === 'p2', 'on the stroke of go it does'); }
  until(s, () => s.phase.k === 'puzzle'); ok(now - t0 >= T.ready && viewFor(s, null).puzzle!.closes > now + T.lastletter, 'then the buzzers open, with the time left'); const a = PUZZLES[(s.plan[s.at] as any).p].w; ok(a.length > 8, 'a long word');
  G.act(s, 'p0', { k: 'buzz' }, now); G.act(s, 'p1', { k: 'buzz' }, now); ok((s.phase as any).by === 'p0', 'first to buzz'); G.act(s, 'p1', { k: 'answer', w: a }, now); G.act(s, 'p0', { k: 'answer', w: 'nonsense' }, now); ok(s.phase.k === 'wrong', 'wrong'); until(s, () => s.phase.k === 'ready'); G.act(s, 'p1', { k: 'buzz' }, now); ok(s.phase.k === 'ready', 'a count again before the buzzers reopen'); until(s, () => s.phase.k === 'puzzle'); G.act(s, 'p0', { k: 'buzz' }, now); ok(s.phase.k === 'puzzle', 'out of this one');
  const n = s.puz!.shown, had = s.players.p1.pies; G.act(s, 'p1', { k: 'buzz' }, now); G.act(s, 'p1', { k: 'answer', w: a.toUpperCase() }, now); ok(s.phase.k === 'solved' && s.players.p1.pies === had + puzWorth(n), 'solved');
  until(s, () => s.phase.k === 'final'); const before = s.order.map(r => s.players[r].pies); s.finWords[0][0] = 'star';
  G.act(s, 'p0', { k: 'swap' }, now); ok(s.fins.p0.swaps === 1, 'one swapped');
  for (const r of ['p0', 'p1']) for (let i = 0; i < 3; i++) G.act(s, r, { k: 'guess', w: s.finWords[i][s.fins[r].swaps] }, now); const all = FIN_PIES.reduce((x, y) => x + y, 0);
  ok(s.fins.p0.state === 'choose' && s.fins.p0.pies === all, 'three words, then a choice'); G.act(s, 'p0', { k: 'gamble', on: true }, now); G.act(s, 'p1', { k: 'gamble', on: true }, now); safe(s); G.act(s, 'p0', { k: 'swap' }, now); ok(!s.fins.p0.swaps, 'no swapping the last word');
  G.act(s, 'p0', { k: 'guess', w: s.finWords[3][0] }, now); ok(s.fins.p0.pies === all * 2, 'doubled'); until(s, () => s.phase.k === 'finalshow'); ok(s.fins.p1.state === 'lost' && s.fins.p1.pies === 0 && s.fins.p2.state === 'time', 'lost the lot'); ok(s.order.every((r, i) => s.players[r].pies === before[i] + s.fins[r].pies), 'and added up');
  until(s, () => s.phase.k === 'over'); const t = G.newGame(s) as State; ok(Object.keys(t.players).length === 3 && t.phase.k === 'lobby' && t.players.p0.pies === 0, 'play again');
  for (const j of [{}, { k: 'constructor' }, { k: 'guess' }, { k: 'side', s: 'Z' }]) G.act(t, '__proto__', j, now), G.act(t, 'p0', j, now);
}
void T; console.log(fails ? fails + ' FAILED' : 'mince: all good'); process.exit(fails ? 1 : 0);
