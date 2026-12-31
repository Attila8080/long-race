// Bauble Beats: the notes every light plays, the hidden beats, the crowd's shouts and marks, recordings staying out of what is saved, and whole games played by computers and people.
import { RULES as G, viewFor, SETS, BAND, T, clips, close, answer, pickWishes, TOYS, CLIP, type State, type View } from '../src/beats/engine';
import { BACKS, EVEN, HIDDEN, INSTS, STYLES, WISHES, groove, lights, none, sounds, wish, type Pat } from '../src/beats/music';
import { KIT, NOTES } from '../src/beats/kit';
import { finale, songOf } from '../src/beats/songs';
import { LONGEST, RATE, TWISTS, pack, thin, trim, twist, unpack } from '../src/beats/voice';
import { addBot, sit, setOnline } from '../src/party/seats';
import { rekey } from '../src/seat';
let fails = 0; const ok = (c: unknown, m: string) => { if (!c) { fails++; if (fails < 40) console.log('FAIL', m); } };

// ---- the music ----
const CH: Record<string, number[]> = { Am: [9, 0, 4], F: [5, 9, 0], C: [0, 4, 7], G: [7, 11, 2], Dm: [2, 5, 9], Em: [4, 7, 11] };
STYLES.forEach(st => INSTS.forEach(i => { for (let r = 0; r < 3; r++) for (let b = 0; b < 4; b++) { const l = sounds(NOTES, i.id, r, st, b); ok(l.length && l.every(h => KIT[h.slot] && h.vol > 0 && h.vol <= 1), `${i.id} row ${r} has a sound in ${st.id}`); l.forEach(h => { if (!NOTES[h.slot]) return; const m = Math.round(NOTES[h.slot] + 12 * Math.log2(h.rate)), c = CH[st.chords[b]]; ok(c.includes(m % 12) || (i.id === 'bass' && r === 1 && (m - c[0] + 120) % 12 === 7), `${i.id} row ${r} bar ${b} in ${st.id} is in the chord (${m % 12})`); ok(h.rate > 0.5 && h.rate < 2.1, `${i.id} isn't stretched too far (${h.rate.toFixed(2)})`); }); } }));
INSTS.forEach(i => i.stock.forEach(p => ok(p.length === 4 && lights(p) > 1 && !p[3], i.id + ' has something to play'))); BACKS.forEach(b => ok(b.parts.length, b.name));
HIDDEN.forEach((h, n) => { ok(lights(h.pat) >= 4 && lights(h.pat) <= 22, `hidden beat ${n} is a sensible size`); if (!h.level) ok(h.pat.every(r => !(r & ~EVEN)) && !h.pat[2], `hidden beat ${n} fits on Easy`); }); ok([0, 1, 2].every(l => HIDDEN.filter(h => h.level === l).length >= 5), 'plenty of each');
for (const h of HIDDEN) { ok(close(h.pat, h.pat).part === 1, 'all of it is all of it'); ok(close(h.pat, [65535, 65535, 65535, 65535]).part === 0, 'everything on is worth nothing'); ok(close(h.pat, none()).part === 0, 'nor is nothing'); }
for (const h of [true, false]) for (const w of WISHES) { ok(!w.ok(none(), h), w.id + ' needs something played'); for (const i of INSTS) for (const p of i.stock) { const q = answer(h ? p.map(r => r & EVEN) : p, w.id, h); ok(q && w.ok(q, h) && (!h || q.every(r => !(r & ~EVEN))), `a computer can answer ${w.id} on the ${i.id}${h ? ', Easy' : ''}`); } }
for (let i = 0; i < 300; i++) { const l = pickWishes(); ok(l.length === BAND.wishes && new Set(l).size === l.length && l.every(x => !!wish(x)), 'six different shouts'); }
{ const good: Pat = [0b0000010000000001, 0b0001000000010000, 0x5555, 1 << 14]; ok(groove(good, false).mark > 85 && groove(good, false).good, 'a good beat gets good marks'); ok(groove(none(), false).mark === 0 && groove([65535, 65535, 65535, 65535], false).mark < 65, 'silence and a racket do not'); ok(groove(good.map(r => r & EVEN), true).mark > 80, 'on Easy too'); }

// ---- people's own sounds ----
{ const n = Math.floor(RATE * LONGEST), x = new Float32Array(n).map((_, i) => 0.7 * Math.sin(i * 0.2) * Math.exp(-i / 4000)), y = unpack(pack(x)); ok(pack(x).length <= CLIP, 'the longest recording fits in a message'); ok(x.every((v, i) => Math.abs(v - y[i]) < 0.03), 'packed and unpacked it is the same');
  const long = new Float32Array(48000 * 1.6).map((_, i) => 0.002 * Math.sin(i * 12.9898) + (i > 30000 && i < 45000 ? 0.3 * Math.sin(i * 0.05) : 0)), t = trim(thin(long, 48000))!; ok(t && t.length > RATE * 0.28 && t.length < RATE * 0.42, `the noise is found in the recording (${t && t.length / RATE})`); ok(trim(new Float32Array(20000)) === null, 'silence is not a sound');
  TWISTS.forEach(w => { const z = twist(x, w.id); ok(z.length && z.length <= n && z.every(v => isFinite(v) && Math.abs(v) <= 1) && Math.max(...z.map(Math.abs)) > 0.2, w.id + ' still makes a noise'); ok(pack(z).length <= CLIP, w.id + ' still fits'); }); }

// ---- whole games ----
let now = 1e6; const make = (teams: string, people: number, bots: number, set: object = {}) => { const s = G.newGame() as State; s.settings.teams = teams; Object.assign(s.settings, set); for (let i = 0; i < people; i++) { sit(G, s, 'p' + i, 'P' + i); G.act(s, 'p' + i, { k: 'side', s: i % 2 ? 'B' : 'A' }, now); } for (let i = 0; i < bots; i++) addBot(G, s); return s; };
const CLIPS = pack(new Float32Array(9000).map((_, i) => Math.sin(i * 0.3) * 0.5)), seen = new Set<string>();
/** a person who does what their screen asks, from their own view only */
function person(s: State, rid: string, good: boolean) {
  const v = viewFor(s, rid) as View, ph = v.phase as { k: string; at: number; i?: number }, me = v.players.find(p => p.rid === rid)!, say = (a: object) => G.act(s, rid, { at: ph.at, ...a }, now), h = v.half; seen.add(ph.k); if (!v.you) return;
  if (ph.k === 'lab' && !me.done) { if (good) say({ k: 'snd', toy: 3, rate: 1, id: rid + 'abcdef' + (ph.at % 1000), clip: CLIPS }); else say({ k: 'snd', toy: 5, rate: 1.3 }); } if (v.you.need) say({ k: 'clip', id: me.snd.id, clip: CLIPS });
  if ((ph.k === 'parade' || ph.k === 'vote') && !v.you.fave && v.players.length > 2) say({ k: 'fave', who: v.players.find(p => p.rid !== rid)!.rid });
  if (ph.k === 'ear' && !me.done) { say({ k: 'pat', p: good ? v.hidden : [1, 2, 0, 0] }); say({ k: 'done', on: true }); }
  if (ph.k === 'band') { const p = v.wish < BAND.wishes && now > ph.at + 15000 ? answer(v.you.pat, v.wishes[v.wish], h) : null; say({ k: 'pat', p: good && p ? p : lights(v.you.pat) ? v.you.pat : [257, 16, 0, 0] }); }
  if (ph.k === 'make' && !me.done) { say({ k: 'pat', p: good ? [1025, 4112, 0x5555, 1 << 14] : [0, 0, 1, 0], b: 2 }); say({ k: 'done', on: true }); }
  if (ph.k === 'show' && !v.you.mine && !v.you.rated) say({ k: 'rate', i: ph.i, n: 3 });
}
function play(s: State, name: string, each?: (s: State) => State | void) {
  G.start(s, now); const from = now; let last = ''; while (s.phase.k !== 'over' && now - from < 30 * 60000) {
    now += 250; const r = each && each(s); if (r) s = r; s.order.filter(r => !s.players[r].bot && s.players[r].online).forEach((r, i) => person(s, r, i % 2 === 0)); G.advance(s, now); const v = viewFor(s, null), k = s.phase.k + s.round + ((s.phase as { i?: number }).i || 0);
    if (k !== last) { last = k; const text = JSON.stringify(s); ok(!text.includes(CLIPS.slice(0, 60)), name + ': recordings are never in what is saved'); const song = songOf(v); if (song) for (let i = 0; i < 64; i++) song.notes(i).forEach(n => ok((n.hit && KIT[n.hit.slot]) || (n.snd && n.snd.toy >= 0 && n.snd.toy < TOYS), 'every note can be played')); ok(!['lab', 'make', 'intro', 'marks'].includes(s.phase.k) || !song, 'and nothing plays over a recording'); }
    if (s.phase.k === 'make') s.order.forEach(r => { const o = viewFor(s, r); ok(o.players.every(p => !p.pat && !p.beat), 'a beat in a battle is a secret'); }); if (s.phase.k === 'show') ok(v.players.every(p => !p.beat && !p.pat), 'nobody can see whose beat it is');
  }
  ok(s.phase.k === 'over', `${name}: it ends (${s.phase.k})`); const v = viewFor(s, null); ok(v.players.every(p => p.score === p.got.reduce((a, x) => a + (x || 0), 0) && p.score >= 0 && p.score % 1 === 0), name + ': the rounds add up'); v.sides.forEach(q => ok(q.score === v.players.filter(p => p.side === q.id).reduce((a, p) => a + p.score, 0), name + ": a side's score is what its people earned"));
  const f = finale(v); ok(f.bars >= 5 && Array.from({ length: 16 }, (_, i) => f.notes(16 * (f.bars - 1) + i)).some(n => n.length > 0), name + ': there is a song at the end'); ok(v.players.every(p => p.overall), name + ': everybody has a grade'); return { s, mins: (now - from) / 60000 };
}
for (const [teams, people, bots, set] of [['solo', 1, 0, {}], ['solo', 1, 0, { hard: 0, rounds: 3 }], ['solo', 2, 0, { hard: 2 }], ['solo', 3, 5, { rounds: 6 }], ['gb', 2, 3, { rounds: 6, hard: 0 }], ['ak', 3, 0, {}], ['pick', 8, 0, { rounds: 6, hard: 2 }], ['random', 2, 1, {}], ['solo', 0, 4, { rounds: 6 }]] as [string, number, number, object][]) {
  const { s, mins } = play(make(teams, people, bots, set), `${teams} ${people}+${bots}`); if (people > 1) { const l = s.order.filter(r => !s.players[r].bot).map(r => s.players[r]); ok(l[0].score > l[1].score, 'playing well pays'); } if (people + bots === 8 || !people) console.log(`${teams} ${people}+${bots}, ${s.rounds.length} rounds: ${mins.toFixed(1)} min`);
}
ok(['lab', 'parade', 'ear', 'shown', 'band', 'vote', 'make', 'show', 'marks', 'intro'].every(k => seen.has(k)), 'every screen was seen');
{ // someone's phone is swapped, one goes away, and the TV is started again in the middle of the band
  let step = 0; const { s } = play(make('solo', 3, 1), 'muddle', q => { if (q.phase.k === 'band' && !step && q.wish === 2) { step = 1; const n = rekey(q, 'p1', 'new1') as State; ok(n.order.includes('new1') && n.players.new1 && !n.players.p1, 'a new phone takes the seat over'); setOnline(n, 'p2', false, now); const back = JSON.parse(JSON.stringify(n)) as State; clips.clear(); G.wake(back, now); ok(back.wish === 0 && back.order.every(r => back.players[r].score === back.players[r].got.reduce((a, x) => a + (x || 0), 0)), 'the band starts again, and its points go'); ok(viewFor(back, 'p0').you!.need, 'and the lost recording is asked for'); return back; } if (step === 1 && q.phase.k === 'vote') { step = 2; ok(clips.has(q.players.p0.snd.id), 'which comes back'); } }); ok(step === 2 && s.players.new1.score > 0, 'and the game goes on'); }
{ // what a phone must not be able to do
  const s = make('solo', 2, 0); G.start(s, now); while (s.phase.k !== 'lab') { now += 500; G.advance(s, now); } const at = (s.phase as { at: number }).at, v0 = s.v, bad = (a: object) => { G.act(s, 'p0', { at, ...a }, now); ok(s.v === v0, 'refused: ' + JSON.stringify(a).slice(0, 60)); };
  bad({ k: 'snd', toy: 99, rate: 1 }); bad({ k: 'snd', toy: 1, rate: 50 }); bad({ k: 'snd', toy: 1, rate: 1, id: 'abcdefgh', clip: 'x'.repeat(CLIP + 1) }); bad({ k: 'snd', toy: 1, rate: 1, id: '../../..', clip: CLIPS }); bad({ k: 'snd', toy: 1, rate: 1, id: 'abcdefgh', clip: '<b>' + CLIPS }); bad({ k: 'pat', p: [1, 1, 1, 1] }); bad({ k: 'fave', who: 'p1' }); bad({ k: 'snd', toy: 1, rate: 1, at: 5 }); bad({ k: 'clip', id: 'abcdefgh', clip: CLIPS });
  G.act(s, 'p0', { at, k: 'snd', toy: 1, rate: 1, id: 'abcdefgh', clip: CLIPS }, now); ok(clips.size === 1, 'a recording arrives'); G.act(s, 'p0', { at, k: 'snd', toy: 1, rate: 1 }, now); ok(clips.size === 0, 'and goes when another sound is chosen'); G.act(s, 'p0', { at, k: 'snd', toy: 1, rate: 1, id: 'abcdefgi', clip: CLIPS }, now); G.newGame(s); ok(clips.size === 0, 'and when the next game starts'); }
ok(Object.values(SETS).every(l => l[0] === 'lab' && l.includes('battle')) && T.lab.length === 3, 'every game starts with the Sound Lab'); console.log(fails ? fails + ' FAILED' : 'Bauble Beats: all good'); process.exit(fails ? 1 : 0);
