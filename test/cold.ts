// Cold Hearts: whole games of every size played by computers and by people pressing at random, that the sums add up, that junk does no harm,
// and above all that no view gives a secret away.
import { RULES as G, viewFor, coldsFor, mates, talkTime, BEDS, BOXES, FIRE, FULL, LEAST, ROOMS, T, showAt, type State, type View } from '../src/cold/engine';
import { reasons, suspicion } from '../src/cold/brain';
import { CODES, SIGNS, alike, clueText, fakes, fits, holds, puzzle } from '../src/cold/jobs';
import { LINES, ahead, clipOf, cue, lasts, leadOf, type Moment } from '../src/cold/lines';
import { SAID } from '../src/cold/said';
import { readFileSync } from 'fs';
import { addBot, sit, setOnline, cycleLevel } from '../src/party/seats';
let fails = 0; const ok = (c: unknown, m: string) => { if (!c) { fails++; if (fails < 30) console.log('FAIL', m); } };

ok(Object.values(LINES).every(l => l.length && l.every(t => t.length < 150)), 'lines fit two rows'); for (const n in BEDS) ok(BEDS[n].reduce((a, b) => a + b, 0) === +n && BEDS[n].length <= ROOMS.length && BEDS[n].includes(1), `beds for ${n}`);

// the length of every recording is known, so that the screens can wait for it (read from the file's own header)
const seconds = (f: string) => { const b = readFileSync(f), i = b.indexOf('mvhd') + 4; ok(b[i] === 0, 'a header this can read'); return b.readUInt32BE(i + 16) / b.readUInt32BE(i + 12); };
for (const k in LINES) LINES[k as Moment].forEach((_, n) => { const c = clipOf(k as Moment, n), long = seconds(`audio/${c}.m4a`) * 1000; ok(Math.abs(long - SAID[c.slice(8)]) < 60, `${c} lasts ${Math.round(long)}, not ${SAID[c.slice(8)]}: run voices.mjs`); });
let now = 1e6; const make = (people: number, guests: number, more: Record<string, any> = {}) => { const s = G.newGame() as State; s.settings = { ...s.settings, guests, ...more }; for (let i = 0; i < people; i++) sit(G, s, 'p' + i, 'P' + i); return s; };
const pick = <X>(l: X[]) => l[Math.floor(Math.random() * l.length)];

/** everything nobody else may learn from what they are sent */
function safe(s: State) {
  const k = s.phase.k, n = s.nights[s.nights.length - 1], dark = ['bed', 'night', 'whisper'].includes(k), over = k === 'over';
  for (const rid of [null, ...s.order]) {
    const v = viewFor(s, rid), pub = { ...v, you: undefined } as View, flat = JSON.stringify(pub), me = rid ? s.players[rid] : null, y = v.you;
    ok(over || !/"(cold|pocket|hunches|plan|picks|beams|offers|votes_|boxes|found|clues|sent|carry|bets|sly|keys|reply|hunted|tempted|jobs|turned)":/.test(flat.replace(/"game":"cold"/, '')), 'no private words in the open part: ' + k); ok(!('votes' in v) && !('fire' in v), 'no votes');
    ok(k === 'intro' || k === 'lobby' ? !y : rid ? y && y.rid === rid : !y, 'the private part goes to its owner'); if (!over) ok(!v.truth.length && !Object.keys(v.hearts).length && !v.winner && !v.facts.length && !Object.keys(v.gains).length, 'the truth waits for the end');
    v.players.forEach(p => { const q = s.players[p.rid], b = s.bans.find(x => x.who === p.rid); if (over) ok(p.heart === (q.cold ? 'cold' : 'warm'), 'hearts at the end'); else if (p.heart) ok(p.out && (p.out === 'frozen' ? p.heart === 'warm' : b && b.heart === p.heart), 'a heart is shown only once out'); });
    if (s.final && !over) ok(s.bans.filter(b => b.day === s.day && !b.heart).every(b => !v.players.find(p => p.rid === b.who)!.heart), 'hearts stay hidden at the fire');
    if (dark) ok(!v.nights[v.nights.length - 1].frozen && !v.nights[v.nights.length - 1].heard && !v.nights[v.nights.length - 1].says.length, 'the night gives nothing away'); if (k === 'dawn' || k === 'say') ok(!v.nights[v.nights.length - 1].says.length, 'stories come out together');
    if (k === 'vote') ok(!v.cards.length, 'votes are secret'); if (k === 'votes') ok(v.cards.length === s.shown, 'one card at a time'); if (k === 'fire') ok(!v.fires, 'the fire is secret'); if (k === 'job' || k === 'share') ok(!v.job!.pot && !v.job!.kept && !v.job!.lantern && !v.job!.bottle, 'nobody knows what was found yet');
    if (v.job && s.job) { const j = s.job, w = v.job; if (k !== 'jobshow') ok(!w.wrong.length && !w.lost && !w.open && !w.spoiled, 'how a job went waits until it is over'); if (k === 'job') ok(!w.posts.length && !w.dials.length, 'clues come out together'); if (j.k === 'vault' && !j.open) ok(!w.wrong.length, 'a shut vault proves nothing'); }
    v.trials.forEach(t => ok(t.k === 'vault' ? t.open || (!t.wrong.length && !t.code.length) : !('carry' in t), 'the evidence only holds what everybody saw'));
    if (!y || !me) continue; ok(y.cold === me.cold, 'your own heart'); if (!me.cold) ok(!y.mates.length && !y.plan && !y.tempt, 'the warm are told nothing'); else ok(y.mates.every(r => s.players[r].cold), 'mates are cold');
    if (dark) ok(!y.saw.some(x => x.n === n.n) && !y.beams.some(b => b.n === n.n) && !y.saved.includes(n.n), 'not until morning');
    y.saw.forEach(x => { const t = s.truth[x.n - 1]; ok(x.empty === (t.by === x.r && t.left) && mates(s.nights[x.n - 1], rid!).includes(x.r), 'you only see your own room, and see it truly'); });
    if (y.hunch) ok(k === 'vote' && s.hunted.some(h => h.by === rid && h.r === y.hunch), 'only your own hunch'); ok(y.asked === '' || s.offers[s.offers.length - 1].to === rid, 'only the one asked knows'); if (y.job && s.job) { const j = s.job, mine = rid!; ok(!y.job.clues.length || JSON.stringify(y.job.clues) === JSON.stringify(j.clues[mine]), 'only your own clue'); ok(y.job.carry === (mine in j.carry ? (j.carry[mine] ? 'yes' : 'no') : ''), 'only your own sack'); ok(y.job.bet === (mine in j.bets ? (j.bets[mine] ? 'yes' : 'no') : ''), 'only your own bet'); } y.drops.forEach(d => ok(s.sly.some(x => x.k === 'ice' && x.by === rid && x.day === d), 'only what you dropped')); if (y.job) Object.keys(y.job.box).forEach(i => ok(s.job!.opened[+i].by === rid, 'only your own boxes'));
    ok(JSON.stringify(v).length < 30000, 'small enough to send');
  }
}
/** a person who presses something sensible, or not */
function press(s: State, r: string) {
  const v = viewFor(s, r), y = v.you, k = s.phase.k, up = s.order.filter(q => !s.players[q].out && q !== r); if (!y) return; const any = () => pick([...s.order, 'nobody', '__proto__', '']);
  const a = pick<any>([{ k: 'ok' }, { k: 'open', n: Math.floor(Math.random() * BOXES) }, { k: 'share', n: pick([0, 1, 2, 9]) }, { k: 'post', n: pick<any>([0, 0, 1, 2, 3, 'x']) }, { k: 'swap', a: pick([0, 1, 2, 3, 4, -1]), b: pick([0, 1, 2, 3, 1.5]) }, { k: 'turn', n: v.job && Math.random() < 0.2 ? v.job.tried.length : 7 }, { k: 'doubt', r: any() }, { k: 'nom', r: any() }, { k: 'nom', r: pick(up) }, { k: 'carry', y: pick<any>(['yes', 'yes', 'no', 4]) }, { k: 'pick', r: any() }, { k: 'listen', n: pick([0, 1, 2, 3, 4, 5, 8]) }, { k: 'plan', r: any(), by: any(), offer: Math.random() < 0.5 }, { k: 'agree' }, { k: 'reply', y: pick(['yes', 'no', 3]) }, { k: 'say', r: pick(y.can.length ? y.can : [any()]), empty: Math.random() < 0.3 }, { k: 'accuse', r: any(), why: pick([0, 1, 9, 'x']) }, { k: 'ask', r: pick(up) }, { k: 'claim', r: any(), kind: pick(['lantern', 'offer', 'x']), out: true }, { k: 'vote', r: any() }, { k: 'fire', end: Math.random() < 0.7 }, { k: 'junk' }, { k: 'icon' }, {}]); void k; G.act(s, r, a, now);
}
interface Tally { why: Record<string, number>; warm: number; games: number; offers: number; yes: number; saved: number; claims: number }
const sum: Tally = { why: {}, warm: 0, games: 0, offers: 0, yes: 0, saved: 0, claims: 0 }, jobs = { open: 0, shut: 0, lost: 0, across: 0, dark: 0 }, seen = new Set<string>(), heads = new Set<string>();
function game(people: number, guests: number, more: Record<string, any> = {}, away = false) {
  const s = make(people, guests, more), tag = `${people} people of ${Math.max(people, guests)}`; if (guests) for (let i = 0; i < 3 && people + i < guests; i++) { addBot(G, s); for (let k = 0; k < i; k++) cycleLevel(G, s, 'bot' + (i + 1)); }
  ok(!G.canStart(s), tag + ' can start: ' + G.canStart(s)); G.start(s, now); const t0 = now, n = s.order.length; ok(n === Math.max(people, guests) && s.order.filter(r => s.players[r].cold).length === coldsFor(n), 'the right number are cold'); let was = -1, step = 0, gone = false;
  while (s.phase.k !== 'over' && now - t0 < 60 * 60e3) {
    now += 200; step++; if (people && step % 6 === 0) for (let i = 0; i < people; i++) if (s.players['p' + i].online && Math.random() < 0.7) press(s, 'p' + i); G.advance(s, now); if (away && !gone && s.nights.length === 1) { gone = true; setOnline(s, 'p0', false, now); }
    if (s.v !== was) { was = s.v; if (step % 3 === 0 || s.phase.k !== 'talk') safe(s); seen.add(s.phase.k); cue(viewFor(s, null)); const up = s.order.filter(r => !s.players[r].out); ok(up.length >= 2 || s.phase.k === 'out', 'somebody is left'); ok(new Set(s.nights.map(x => x.frozen).filter(Boolean)).size === s.nights.filter(x => x.frozen).length, 'nobody freezes twice'); s.truth.forEach(t => ok(!t.by || t.by !== t.to, 'nobody freezes themselves')); }
  }
  ok(s.phase.k === 'over', `${tag} reaches the end, stuck at ${s.phase.k}`); if (s.phase.k !== 'over') return s; safe(s);
  const cold = s.order.filter(r => s.players[r].cold && !s.players[r].out).length; ok((s.winner === 'cold') === cold > 0, 'the right side won'); const paid = s.order.reduce((a, r) => a + s.gains[r].share, 0); ok(Math.abs(paid - s.pot) <= 5 * n, `the pot is paid out: ${paid} of ${s.pot}`); s.order.forEach(r => { if (s.players[r].cold !== (s.winner === 'cold')) ok(!s.gains[r].share, 'losers get none of the pot'); });
  ok(s.facts.length <= 3 && s.facts.every(f => f.t.length < 110), 'facts fit'); s.facts.forEach(f => heads.add(f.h)); sum.games++; sum.why[s.why] = (sum.why[s.why] || 0) + 1; if (s.winner === 'warm') sum.warm++; s.trials.forEach(t => { if (t.k === 'vault') jobs[t.open ? 'open' : 'shut']++; else jobs[t.lost ? 'lost' : 'across']++; }); s.nights.forEach(x => { if (x.dark) { jobs.dark++; ok(!x.says.length, 'nobody can say who was in bed on a dark night'); } }); sum.offers += s.offers.length; sum.yes += s.offers.filter(o => o.yes).length; sum.saved += s.truth.filter(t => t.saved).length; sum.claims += s.nights.reduce((a, x) => a + x.claims.length, 0); return s;
}
for (let g = LEAST; g <= FULL; g++) for (let i = 0; i < 3; i++) game(0, g, { tempt: i !== 1, talk: pick(['short', 'normal']) }); for (const [p, g] of [[2, 6], [2, 8], [2, 10], [3, 8], [5, 6], [6, 0], [7, 0], [8, 8], [10, 0], [9, 10], [1, 6]]) for (let i = 0; i < 2; i++) game(p, g, {}, i === 1 && p > 1);
// some endings and the temptation are rare by design, so play on until each has turned up. Only one that never comes is a fault
const all = () => sum.why.caught && sum.why.fire && sum.why.outnumbered && sum.offers && sum.saved && sum.claims && heads.size === 6 && seen.size === 23 && jobs.open && jobs.shut && jobs.lost && jobs.across && jobs.dark;
for (let i = 0; i < 400 && !all(); i++) game(0, 8);
ok(sum.why.caught && sum.why.fire && sum.why.outnumbered, 'games end in every way ' + JSON.stringify(sum.why)); ok(sum.offers && sum.saved && sum.claims, 'temptation, the bottle and claims all happen'); ok(heads.size === 6, 'every kind of fact turns up: ' + [...heads]); ok(jobs.open && jobs.shut && jobs.lost && jobs.across && jobs.dark, 'jobs go well and badly ' + JSON.stringify(jobs)); ok(seen.size === 23, `every moment was seen: ${[...seen].length}`);

// ---- two people: either, both or neither may be cold ----
const two = [0, 0, 0]; for (let i = 0; i < 400; i++) { const s = make(2, 8); G.start(s, now); two[+s.players.p0.cold + +s.players.p1.cold]++; } ok(two.every(n => n > 15), 'two people can be on either side: ' + two);
// ---- the puzzle in the vault ----
for (const n of [4, 5, 6, 7, 8, 9, 10]) for (let i = 0; i < 40; i++) {
  const z = puzzle(n), good = z.clues.filter((_, k) => k !== z.dud), f = fits(good); ok(z.clues.length === n && good.every(c => holds(c, z.code)) && !holds(z.clues[z.dud], z.code), `one clue of ${n} is wrong`); ok(f.length === 1 && f[0].join() === z.code.join(), 'the right clues give the order');
  z.clues.forEach(c => { const l = fakes(c, z.code); ok(l.length === 2 && l.every(x => !alike(x, c)) && clueText(c).length < 50, 'two other things to say'); });
}
ok(CODES.length === 24 && SIGNS.length === 4, 'four signs');
/** a game with people in it, taken as far as its first go at a job */
const upTo = (job: 'vault' | 'ice', people = 2, size = 8) => { const s = make(people, size); G.start(s, now); s.jobs = [job, 'hunt', job]; const run = (k: string) => { for (let i = 0; i < 3000 && s.phase.k !== k; i++) { now += 200; G.advance(s, now); } ok(s.phase.k === k, `gets to ${k}, at ${s.phase.k}`); }; run('job'); return { s, run, j: s.job! }; };
for (const good of [true, false]) { // the vault, opened on the second go, or not at all
  const { s, run, j } = upTo('vault'); ok(['p0', 'p1'].includes(j.key), 'a person has the key'); const me = j.key, other = me === 'p0' ? 'p1' : 'p0'; G.act(s, other, { k: 'post', n: 1 }, now); G.act(s, me, { k: 'post', n: 0 }, now); safe(s); run('crack');
  ok(viewFor(s, me).job!.posts.length === 8 && viewFor(s, me).job!.posts.find(x => x.by === other)!.c.k === j.clues[other][1].k, 'what you chose is what is read out'); const before = j.dials.join(); G.act(s, other, { k: 'swap', a: 0, b: 1 }, now); G.act(s, other, { k: 'turn', n: 0 }, now); ok(!j.tried.length && j.dials.join() === before, 'only the one with the key touches it');
  const set = (c: number[]) => { for (let i = 0; i < 4; i++) if (j.dials[i] !== c[i]) G.act(s, me, { k: 'swap', a: i, b: j.dials.indexOf(c[i]) }, now); ok(j.dials.join() === c.join(), 'the dials go where you put them'); }, wrong = CODES.filter(c => c.join() !== j.code.join());
  set(wrong[0]); G.act(s, me, { k: 'turn', n: 0 }, now); G.act(s, me, { k: 'turn', n: 0 }, now); ok(j.tried.length === 1 && s.phase.k === 'crack', 'a double tap turns it once'); G.act(s, me, { k: 'turn', n: 1 }, now); ok(j.tried.length === 1, 'nor the same order twice'); G.act(s, me, { k: 'doubt', r: other }, now); ok(viewFor(s, null).job!.doubts[me] === other, 'a doubt is seen'); safe(s);
  set(good ? j.code : wrong[1]); G.act(s, me, { k: 'turn', n: 1 }, now); ok((s.phase.k as string) === 'jobshow' && j.open === good, 'the second go settles it'); const t = s.trials[0];
  ok(good ? s.pot === 200 && t.wrong.includes(other) === !holds(j.clues[other][1], j.code) : s.pot === 0 && !viewFor(s, null).job!.wrong.length, 'gold, and whose clues were wrong'); safe(s); run('bed'); ok(s.nights[0].dark === !good, 'a shut vault puts the candles out');
  if (!good) { run('dawn'); for (let i = 0; i < 100 && s.phase.k === 'dawn'; i++) { now += 200; G.advance(s, now); } ok(['talk', 'fireintro', 'over'].includes(s.phase.k) && s.order.every(r => !(viewFor(s, r).you || { saw: [] }).saw.length), 'nobody sees an empty bed in the dark'); }
}
for (const drop of [true, false]) { // three people on the ice, and one of them drops it, or nobody does
  const { s, run, j } = upTo('ice', 10, 10); s.order.forEach(r => ['p0', 'p1', 'p2'].forEach(x => G.act(s, r, { k: 'nom', r: x }, now))); safe(s); run('carry'); ok(j.crew.slice().sort().join() === 'p0,p1,p2', 'the most wanted go');
  s.order.forEach(r => G.act(s, r, { k: 'carry', y: r === 'p0' && drop ? 'no' : 'yes' }, now)); safe(s); ok(!JSON.stringify(viewFor(s, 'p5')).includes('"carry":"no"'), 'nobody is told'); run('jobshow'); ok(j.lost === +drop && s.pot === (drop ? 200 : 300) && s.players.p0.pocket === (drop ? 50 : 0) && s.players.p5.pocket === (drop ? 0 : 10), 'gold for the pot, the one who dropped it, and a right guess');
  ok(viewFor(s, 'p0').you!.drops.length === +drop && !viewFor(s, 'p1').you!.drops.length, 'you know your own'); safe(s); run('bed'); ok(s.nights[0].dark === drop, 'a lost sack puts the candles out');
}
// ---- starting ----
{ let s = make(5, 0); ok(/1 more/.test(G.canStart(s)), 'five alone is too few'); s = make(2, 6); ok(!G.canStart(s), 'two with computers can start'); s = make(10, 6); G.start(s, now); ok(s.order.length === 10, 'ten people may outnumber the setting'); }
// ---- a lantern, a hot water bottle, and a story ----
{
  const s = make(2, 6), run = (k: string) => { for (let i = 0; i < 3000 && s.phase.k !== k; i++) { now += 200; G.advance(s, now); } ok(s.phase.k === k, 'gets to ' + k); }; G.start(s, now); s.jobs = ['hunt', 'vault', 'ice']; s.order.forEach(r => { s.players[r].cold = false; }); const [a, b] = s.order.filter(r => s.players[r].bot); s.players[a].cold = s.players[b].cold = true; run('night');
  const n = s.nights[0], room = (r: string) => n.rooms.find(x => x.who.includes(r))!; n.rooms = [{ room: 0, who: [a, 'p0'] }, { room: 1, who: ['p1', b] }, { room: 2, who: s.order.filter(r => ![a, b, 'p0', 'p1'].includes(r)) }]; s.bottle = 'p1'; s.lantern = 'p1'; G.act(s, 'p1', { k: 'pick', r: a }, now); G.act(s, a, { k: 'plan', r: 'p1', by: a }, now);
  run('say'); ok(!n.frozen && !s.players.p1.out, 'the bottle saves its owner'); let v = viewFor(s, 'p1').you!; ok(v.beams.length === 1 && v.beams[0].out && v.saved.includes(1), 'the lantern shows them out of bed'); v = viewFor(s, 'p0').you!; ok(v.saw.length === 1 && v.saw[0].r === a && v.saw[0].empty, 'and so does the empty bed'); ok(room('p0').room === 0, 'rooms stand');
  G.act(s, 'p0', { k: 'say', r: a, empty: true }, now); run('talk'); ok(reasons(viewFor(s, 'p0'), 'p0', a)[0].startsWith('I woke up'), 'the best reason is what you saw'); const o = suspicion(viewFor(s, 'p0'), 'p0', 2); ok(Object.keys(o).every(r => o[r] <= o[a]), 'a computer who saw it would know'); ok(talkTime(s) === T.talk, 'talking time');
  G.act(s, 'p0', { k: 'accuse', r: a, why: 0 }, now); ok(s.chat.some(c => c.by === 'p0' && c.t.includes('empty')), 'pointing with a reason'); const len = s.chat.length; G.act(s, 'p0', { k: 'accuse', r: b, why: 0 }, now); ok(s.chat.length === len, 'one thing at a time');
}
// ---- the last Cold Heart tempts somebody, who says yes, or no ----
for (const yes of [true, false]) {
  const s = make(2, 8), run = (k: string) => { for (let i = 0; i < 3000 && s.phase.k !== k; i++) { now += 200; G.advance(s, now); } ok(s.phase.k === k, 'gets to ' + k); }; G.start(s, now); s.order.forEach(r => { s.players[r].cold = false; }); const b = s.order.find(r => s.players[r].bot)!; s.players.p0.cold = s.players[b].cold = true; run('night');
  G.act(s, 'p0', { k: 'plan', r: 'p1', by: 'p0', offer: true }, now); ok(s.plan && !s.plan.offer, 'no tempting while there are two'); s.players[b].out = 'banished'; s.bans.push({ who: b, day: 0, votes: [], heart: 'cold' }); ok(viewFor(s, 'p0').you!.tempt, 'the last one may tempt'); G.act(s, 'p0', { k: 'plan', r: 'p1', by: 'p0', offer: true }, now); G.act(s, 'p0', { k: 'agree' }, now);
  run('whisper'); ok(viewFor(s, 'p1').you!.asked === 'p0' && s.order.every(r => r === 'p1' || !viewFor(s, r).you!.asked), 'only the one asked is told'); safe(s); G.act(s, 'p0', { k: 'reply', y: yes ? 'no' : 'yes' }, now); G.act(s, 'p1', { k: 'reply', y: yes ? 'yes' : 'no' }, now); run('dawn'); safe(s);
  ok(s.players.p1.cold === yes && !s.nights[0].frozen, 'the answer counts, and nobody froze'); const v = viewFor(s, 'p1').you!; ok(yes ? v.cold && v.mates.includes('p0') : !v.cold && v.offers.length === 1 && v.offers[0].by === 'p0', 'and they know what they know'); ok(!viewFor(s, 'p0').you!.tempt, 'once a game');
  run('talk'); G.act(s, 'p1', { k: 'claim', r: 'p0', kind: 'offer' }, now); ok(s.nights[0].claims.some(c => c.by === 'p1' && c.about === 'p0' && c.kind === 'offer'), 'it can be told at the table');
}
// ---- Sir Antlers always finishes before the next thing happens, and what he says next has been fetched ----
for (let i = 0; i < 6; i++) {
  const s = make(0, [6, 8, 10][i % 3], { talk: 'short' }); G.start(s, now); let was = '', from = now, end = 0, next: string[] = [], spoken = 0;
  for (let j = 0; j < 40000 && s.phase.k !== 'over'; j++) { const v = viewFor(s, null), id = JSON.stringify(v.phase) + s.phase.k; if (id !== was) { ok(now >= end, `he is cut short by ${s.phase.k}`); const c = cue(v); from = now; end = 0; if (c) { spoken++; if (was) ok(next.includes(c.clip), `${c.clip} was fetched in time`); end = from + leadOf(v) + lasts(v); } if (s.phase.k === 'out') { const at = from + showAt(v); ok(at >= end, 'the heart waits until he has asked for it'); end = at + 0.7 * T.sec + lasts(v, true); } was = id; next = ahead(v).concat(s.phase.k === 'votes' ? next : []); } now += 100; G.advance(s, now); }
  ok(s.phase.k === 'over' && spoken > 8, `he speaks (${spoken})`);
}
console.log(`cold: ${sum.games} games, ${sum.warm} won by the warm`, JSON.stringify(sum.why)); if (fails) { console.log(fails + ' FAILED'); process.exit(1); } console.log('cold: all good');
