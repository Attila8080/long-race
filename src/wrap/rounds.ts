// The six rounds of Wrap Stars: who raps, what they say, which pad each word is on and when. The music is mixed to exactly these times
// by mix.mjs, which reads this file, so change a line here and mix that round again. No DOM.
/** echo: tap it back. band: everyone owns one sound. scratch: swipe instead of tapping. dark: tap it back after the notes have vanished. back: the strip runs from right to left. free: every third line is your own */
export type Twist = 'echo' | 'band' | 'scratch' | 'dark' | 'back' | 'free';
/** t: beats after the line starts. p: pad 0 to 3. w: '' for a tap that was added to make it harder */
export interface Note { t: number; p: number; w: string }
export interface Line { say: string; notes: Note[]; /** nothing to copy: make up your own */ free: boolean }
export interface Round { id: string; twist: Twist; who: string; title: string; how: string; /** for the phone, shorter */ tip: string; bpm: number; lines: Line[] }

/** a round, in beats: two bars in, half its lines, four bars of dancing, the other half, two bars out.
 *  In two of the rounds the rapper shows each line first, a count of 3, 2, 1 follows, and it is tapped back: four lines of six bars. The rest are live: twelve lines of two bars, tapped along with the rapper, once */
export const IN = 8, CALL = 8, COUNT = 4, ANSWER = 8, REST = 4, BREAK = 16, OUT = 8;
export const BEATS = 128;
export const shown = (r: Round) => r.twist === 'echo' || r.twist === 'dark';
/** beats a line takes, and how many of them go by before it is time to tap */
export const span = (r: Round) => (shown(r) ? CALL + COUNT + ANSWER + REST : ANSWER), wait = (r: Round) => (shown(r) ? CALL + COUNT : 0);
/** the beat a line starts on */
export const lineAt = (r: Round, i: number) => IN + i * span(r) + (i >= r.lines.length / 2 ? BREAK : 0);
/** which line a beat is in, or -1: the way in, the break and the way out */
export function lineOf(r: Round, beat: number): number { for (let i = 0; i < r.lines.length; i++) if (beat >= lineAt(r, i) && beat < lineAt(r, i) + span(r)) return i; return -1; }
/** the moments 3, 2 and 1 are called, right before anything that counts: after each line that is shown, or at the start of each half of a live round */
export const counts = (r: Round) => (shown(r) ? r.lines.map((_, i) => lineAt(r, i) + CALL + COUNT) : [lineAt(r, 0), lineAt(r, r.lines.length / 2)]);
/** which line a tap belongs to: one a little early belongs to the line that is about to start */
export const lineFor = (r: Round, beat: number) => lineOf(r, beat + 0.4);

const PAD: Record<string, number> = { b: 0, h: 1, c: 2, r: 3 };
/** 'b0 Knit | c1.5 it': pad and beat, then the word */
const line = (text: string): Line => { const notes = text.split('|').map(x => { const [k, ...w] = x.trim().split(' '); return { p: PAD[k[0]], t: +k.slice(1), w: w.join(' ') }; }); return { say: notes.map(n => n.w).join(' '), notes, free: false }; };
const free = (): Line => ({ say: '', notes: [], free: true });

export const ROUNDS: Round[] = [
  { id: 'nana', twist: 'echo', who: 'Nana Needles', title: 'Knit It Back', bpm: 92, how: 'Nana raps a line and shows you the pads. Then 3, 2, 1, and you tap it back.', tip: 'Listen first. After 3, 2, 1, tap it back.', lines: [
    line('b0 Knit | b1 one | c2 purl | c3 one | h4 pull | h5 it | r6 tight'),
    line('b0 Loop | b1 the | c2 wool | h3 and | b4 warm | b5 your | c6 toes'),
    line('h0 My | b1 socks | b1.5 have | c2 bells | h3 on | r4 hear | r4.5 them | b5 ring | b6 ding'),
    line('b0 Scarf | b0.5 so | h1 long | c2 it | c2.5 wraps | r3 the | r3.5 house | h4 round | h4.5 and | b5 round | c5.5 and | r6 round'),
  ] },
  { id: 'captain', twist: 'band', who: 'Captain Cracker', title: 'Pass the Mic', bpm: 108, how: 'Live! Everyone owns a sound. Tap yours along with the Captain, and the room plays the whole tune.', tip: 'Live! Tap your own sound along with the rap.', lines: [
    line('b0 Left | h1 right | c2 left | r3 right | b4 march | h5 on | c6 the | r7 spot'),
    line('b0 Crack | b1 that | h2 nut | h3 now | c4 stamp | c5 your | r6 boots'),
    line('b0 Heads | h1 up | c2 chests | r3 out | b4 make | c5 some | h6 noise'),
    line('r0 Drum | r0.5 drum | b1 roll | h2 hup | c3 two | r4 drum | r4.5 drum | b5 roll | h6 hup | c7 four'),
    line('c0 Pass | c0.5 the | b1 salt | h2 pass | h2.5 the | r3 mic | b4 pass | b4.5 it | c5 left | r6 right'),
    line('c0 Chin | b1 up | h2 chest | r3 out | c4 shine | c4.5 those | b5 brass | b5.5 bells | h6 bright | r7 now'),
    line('h0 One | h0.5 two | b1 pass | c1.5 the | r2 mic | h4 three | h4.5 four | b5 don\'t | c5.5 be | r6 shy'),
    line('r0 Tin | b1 drum | c2 tin | h3 hat | r4 rat | r4.5 a | b5 tat | c5.5 a | h6 tat'),
    line('h0 Who | h1 goes | b2 there | c3 friend | c3.5 or | r4 foe | h5 ho | h5.5 ho | b6 ho'),
    line('b0 Toy | c0.5 town | b1 band | c1.5 is | h2 loud | r3 crack | b4 snap | c4.5 clap | h5 stamp | r5.5 stamp | b6 bang'),
    line('b0 Boots | b0.5 and | c1 buttons | h2 brass | h2.5 and | r3 braid | b4 best | c4.5 in | h5 the | r5.5 whole | c6 parade'),
    line('c0 Halt | r1 turn | b1.5 and | h2 bow | c3 ta | r3.5 da | b4 take | b4.5 it | h5 a | c5.5 way | r6 now'),
  ] },
  { id: 'drift', twist: 'scratch', who: 'DJ Drift', title: 'Scratch', bpm: 124, how: 'Live! Your phone is a record. Swipe it the way the arrows point, along with the rap.', tip: 'Live! Swipe the record along with the rap.', lines: [
    line('h0 Slide | c1 left | h2 slide | c3 right | h4 cool | c5 as | h6 ice'),
    line('b0 Up | r1 down | b2 up | r3 down | h4 spin | c5 that | r6 snow'),
    line('b0 North | r1 south | c2 east | h3 west | b4 who | r5 drifts | b6 best'),
    line('h0 Big | c1 feet | h2 big | c3 beat | b4 yet | b5 ee | r6 drop'),
    line('r0 Low | r1 low | b2 high | h4 watch | c5 me | b6 fly'),
    line('h0 Wick | c0.5 a | h1 wick | c1.5 a | b2 wax | h4 chill | c4.5 the | h5 chill | c5.5 the | r6 tracks'),
    line('b0 Fur | h1 so | c1.5 fresh | r2 so | b3 fly | h4 scratch | h5 my | c5.5 back | b6 high'),
    line('h0 Back | c0.5 and | h1 forth | b2 round | r2.5 and | b3 round | h4 cut | c4.5 the | r5 ground'),
    line('c0 Cold | h1 hands | c2 hot | h2.5 wax | b3 up | r4 stacks | c5 of | c5.5 a | h6 tracks'),
    line('b0 Blow | r0.5 the | b1 snow | h2 let | c2.5 it | b3 go | r4 drop | r4.5 it | h5 nice | c5.5 and | r6 low'),
    line('h0 Zig | c0.5 zag | h1 zig | c1.5 zag | b2 back | r2.5 flip | b3 whoa | h4 drift | c4.5 drift | h5 drift | r6 home'),
    line('h0 Slip | c0.5 slide | h1 slip | c1.5 slide | b2 jump | r3 drop | h4 slip | c4.5 slide | b5 av | r5.5 a | h6 lanche'),
  ] },
  { id: 'sprouts', twist: 'dark', who: 'The Sprout Sisters', title: 'Lights Out', bpm: 98, how: 'Listen and remember. After 3, 2, 1 the lights go out, and you tap it back in the dark.', tip: 'Remember it. The notes will vanish.', lines: [
    line('c0 Green | c1 and | b2 mean | h4 eat | h5 your | r6 greens'),
    line('b0 Boil | h1 us | b2 steam | h3 us | c4 don\'t | c5 be | r6 rude'),
    line('r0 Roast | r1 me | c2 toast | c3 me | b4 butt | b4.5 er | h5 my | r6 leaves'),
    line('c0 Sprouts | c0.5 on | b1 top | r2 top | h3 top | c4 sprouts | c4.5 don\'t | h5 stop | r6 stop'),
  ] },
  { id: 'rewind', twist: 'back', who: 'Rewind Reindeer', title: 'Backwards', bpm: 116, how: 'Live! The strip runs from right to left. Start at the far end, and tap along with the rap.', tip: 'Live! Follow the strip from right to left.', lines: [
    line('b0 Hoof | h2 on | c4 the | r6 roof'),
    line('b0 Red | b1 nose | h2 red | c4 light | r6 stop'),
    line('b0 All | c1 night | h2 I | r4 don\'t | b6 sleep'),
    line('r0 Tape | c1 goes | b2 round | b4 and | h5 comes | c6 back'),
    line('c0 Time | b1 to | h2 turn | r3 the | b4 clock | c5 back | r6 round'),
    line('h0 Left | b1 my | b2 sleigh | c3 up | r4 side | h6 down'),
    line('c0 Snow | c1 falls | r2 up | b4 and | b4.5 up | h5 and | r6 up'),
    line('h0 Be | r1 ready | b2 at | c3 eight | r4 on | h5 the | b6 eve'),
    line('r0 Press | b0.5 play | h1 press | c1.5 stop | b2 press | r3 it | h4 till | c5 it | r6 pops'),
    line('b0 Pre | b0.5 sents | c1 first | h3 then | r4 the | r4.5 list | h5 then | c6 bed'),
    line('b0 Last | b0.5 one | c1 in | h2 is | r3 first | r3.5 one | b4 out | c5 the | h6 door'),
    line('h0 You | c0.5 can\'t | b1 catch | r2 me | h3 I\'m | b4 the | b4.5 rein | c5 deer | r6 boss'),
  ] },
  { id: 'red', twist: 'free', who: 'Big Red', title: 'Freestyle', bpm: 126, how: 'Live! Tap two lines along with Big Red, then make one up. Stay on the beat and mix up your pads.', tip: 'Live! Two lines with Red, then one of your own.', lines: [
    line('h0 Ho | h1 ho | h2 ho | b4 here | c5 we | r6 go'),
    line('h0 Down | c1 the | b2 chimney | r4 nice | r5 and | h6 slow'),
    free(),
    line('c0 Big | c0.5 red | b1 boots | h2 on | r3 the | r3.5 roof | b4 I | b4.5 got | c5 gifts | r6 proof'),
    line('b0 Tree | c1 to | b2 tree | r3 and | h4 town | h4.5 to | c5 town | r6 bop'),
    free(),
    line('b0 Wrap | b0.5 it | h1 tag | h1.5 it | c2 stack | c2.5 it | r3 bag | r3.5 it | b4 down | c5 the | h6 chute'),
    line('r0 Milk | r0.5 and | b1 cookies | h2 crumbs | c3 and | c3.5 all | b4 boots | b4.5 are | h5 stomping | r6 ho'),
    free(),
    line('h0 Who | h0.5 wants | b1 more | c2 who | c2.5 wants | r3 some | h4 red | h4.5 is | b5 here | c5.5 to | r6 run'),
    line('b0 One | b0.5 last | c1 ride | h2 one | h2.5 last | r3 shout | b4 wrap | b4.5 it | c5 up | h5.5 and | r6 out'),
    free(),
  ] },
];
// ---------- how hard it is ----------
export const MEDIUM = 1, HARD = 2, INSANE = 3;
/** Every game starts slow and easy, whatever the level. top: how hard it has got by the end, where 0 is as easy as it gets. The higher it goes, the sooner everything below comes */
export const HOW = [{ name: 'Easy', top: 1.2 }, { name: 'Medium', top: 2.2 }, { name: 'Hard', top: 3.2 }, { name: 'Insane', top: 4.2 }];
/** where a game has got to. round counts from 0, of so many rounds */
export interface Spot { level: number; round: number; rounds: number }
/** how hard a line is: 0 and up, climbing through the whole game, with an easier start to every round */
export function depth(s: Spot, r: Round, i: number): number { const n = r.lines.length, d = (HOW[s.level].top * (s.round + i / (n - 1))) / s.rounds; return Math.max(0, d - (i < n / 6 ? 0.5 : 0)); }
/** how fast the song is played, against how it was mixed, voices and all. The same all through a round */
export const tempoOf = (s: Spot) => 0.86 + 0.092 * HOW[s.level].top * (s.rounds > 1 ? s.round / (s.rounds - 1) : 0);
/** 0: a tap every other beat. 1: a tap a beat at most. 2: every word. 3: and double taps between them */
export const tier = (d: number) => (d < 0.5 ? 0 : d < 1.4 ? 1 : d < 2.6 ? 2 : 3);
/** what a perfect tap is worth, and one that is near enough is worth half: more for the harder lines */
export const WORTH = (d: number) => 10 * (1 + tier(d));
/** how forgiving the timing is: looser at the start, tighter as it gets harder, and never so loose that two notes run together. beat: ms */
export const slackOf = (d: number, beat: number) => Math.min(1.5 - 0.19 * d, (beat * (tier(d) < 2 ? 0.42 : 0.26)) / 125);
/** one note for each pad, as far apart as they go, starting with the first of the line */
function spread(l: Note[]): Note[] {
  let best: Note[] = [], gap = -1; const go = (p: number, got: Note[]) => { if (p > 3) { const t = got.map(n => n.t).sort((a, b) => a - b), g = Math.min(...t.slice(1).map((x, i) => x - t[i])); if (g > gap) { gap = g; best = got; } return; } for (const n of l) if (n.p === p && (p !== l[0].p || n === l[0])) go(p + 1, [...got, n]); }; go(0, []); return best;
}
/** the taps of a line, as hard as they should be. Words without a tap of their own go in with the word before. In the band nobody who owns a sound is left without one */
export function taps(r: Round, i: number, d: number): Note[] {
  const l = r.lines[i].notes, k = tier(d), out: Note[] = []; if (k < 2) {
    const four = r.twist === 'band' && !k ? spread(l) : null; l.forEach((n, j) => { const lone = four ? four.includes(n) : r.twist === 'band' && !l.some(m => m.p === n.p && m.t % 1 === 0); if (!j || (k ? n.t % 1 === 0 : r.twist !== 'band' && n.t % 2 === 0) || lone) out.push({ ...n }); else out[out.length - 1].w += ' ' + n.w; }); return out; }
  l.forEach((n, j) => { out.push(n); if (k > 2 && j % 2 === 0 && n.t % 1 === 0 && j + 1 < l.length && l[j + 1].t - n.t >= 1) out.push({ t: n.t + 0.5, p: n.p, w: '' }); }); return out;
}
/** on Insane, once it is hard enough, the pads change places at the start of a round and in the dance break: which pad is in each corner */
export const places = (r: Round, i: number, s: Spot) => (s.level < INSANE || s.round < 2 || r.twist === 'scratch' ? [0, 1, 2, 3] : [[2, 0, 3, 1], [3, 2, 1, 0], [1, 3, 0, 2], [2, 3, 0, 1], [0, 2, 1, 3]][(s.round * 2 + (i >= r.lines.length / 2 ? 1 : 0)) % 5]);
