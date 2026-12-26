// The six rounds of Wrap Stars: who raps, what they say, which pad each word is on and when. The music is mixed to exactly these times
// by mix.mjs, which reads this file, so change a line here and mix that round again. No DOM.
/** echo: tap it back. band: everyone owns one sound. scratch: swipe instead of tapping. dark: the notes vanish. back: back to front. free: every other line is your own */
export type Twist = 'echo' | 'band' | 'scratch' | 'dark' | 'back' | 'free';
/** t: beats after the line starts. p: pad 0 to 3 */
export interface Note { t: number; p: number; w: string }
export interface Line { say: string; notes: Note[]; /** nothing to copy: make up your own */ free: boolean }
export interface Round { id: string; twist: Twist; who: string; title: string; how: string; /** for the phone, shorter */ tip: string; bpm: number; lines: Line[] }

/** a round, in beats: two bars in, three lines, four bars of dancing, three lines, two bars out */
export const IN = 8, CALL = 8, ANSWER = 8, BREAK = 16, OUT = 8, LINES = 6;
export const BEATS = IN + LINES * (CALL + ANSWER) + BREAK + OUT;
/** the beat a line's call starts on. The answer comes CALL beats later */
export const lineAt = (i: number) => IN + i * (CALL + ANSWER) + (i >= LINES / 2 ? BREAK : 0);
/** which line a beat is in, or -1: the way in, the break and the way out */
export function lineOf(beat: number): number { for (let i = 0; i < LINES; i++) if (beat >= lineAt(i) && beat < lineAt(i) + CALL + ANSWER) return i; return -1; }

const PAD: Record<string, number> = { b: 0, h: 1, c: 2, r: 3 };
/** 'b0 Knit | c1.5 it': pad and beat, then the word */
const line = (text: string): Line => { const notes = text.split('|').map(x => { const [k, ...w] = x.trim().split(' '); return { p: PAD[k[0]], t: +k.slice(1), w: w.join(' ') }; }); return { say: notes.map(n => n.w).join(' '), notes, free: false }; };
const free = (text: string): Line => ({ ...line(text), free: true });

export const ROUNDS: Round[] = [
  { id: 'nana', twist: 'echo', who: 'Nana Needles', title: 'Knit It Back', bpm: 96, how: 'Nana raps a line. Tap it back on the same pads, in the same time.', tip: 'Listen, then tap it back in time.', lines: [
    line('b0 Knit | b1 one | c2 purl | c3 one | h4 pull | h5 it | r6 tight'),
    line('b0 Loop | b1 the | c2 wool | h3 and | b4 warm | b5 your | c6 toes'),
    line('r0 Snip | r0.5 snip | c1 snap | h2 stitch | r4 snip | r4.5 snip | c5 snap | h6 hat'),
    line('h0 My | b1 socks | b1.5 have | c2 bells | h3 on | r4 hear | r4.5 them | b5 ring | b6 ding'),
    line('c0 Drop | c0.5 a | b1 stitch | r2 pick | r2.5 it | h3 up | c4 don\'t | c4.5 you | b5 let | r6 go'),
    line('b0 Scarf | b0.5 so | h1 long | c2 it | c2.5 wraps | r3 the | r3.5 house | h4 round | h4.5 and | b5 round | c5.5 and | r6 round'),
  ] },
  { id: 'captain', twist: 'band', who: 'Captain Cracker', title: 'Pass the Mic', bpm: 104, how: 'Everyone owns a sound. Tap yours when it comes round, and the room plays the whole line.', tip: 'Only tap your own sound.', lines: [
    line('b0 Left | h1 right | c2 left | r3 right | b4 march | h5 on | c6 the | r7 spot'),
    line('b0 Crack | b1 that | h2 nut | h3 now | c4 stamp | c5 your | r6 boots'),
    line('r0 Drum | r0.5 drum | b1 roll | h2 hup | c3 two | r4 drum | r4.5 drum | b5 roll | h6 hup | c7 four'),
    line('c0 Chin | b1 up | h2 chest | r3 out | c4 shine | c4.5 those | b5 brass | b5.5 bells | h6 bright | r7 now'),
    line('h0 One | h0.5 two | b1 pass | c1.5 the | r2 mic | h4 three | h4.5 four | b5 don\'t | c5.5 be | r6 shy'),
    line('b0 Toy | c0.5 town | b1 band | c1.5 is | h2 loud | r3 crack | b4 snap | c4.5 clap | h5 stamp | r5.5 stamp | b6 bang'),
  ] },
  { id: 'drift', twist: 'scratch', who: 'DJ Drift', title: 'Scratch', bpm: 110, how: 'Your phone is a record. Swipe it the way the arrow points, in time.', tip: 'Swipe the record, in time.', lines: [
    line('h0 Slide | c1 left | h2 slide | c3 right | h4 cool | c5 as | h6 ice'),
    line('b0 Up | r1 down | b2 up | r3 down | h4 spin | c5 that | r6 snow'),
    line('h0 Big | c1 feet | h2 big | c3 beat | b4 yet | b5 ee | r6 drop'),
    line('h0 Wick | c0.5 a | h1 wick | c1.5 a | b2 wax | h4 chill | c4.5 the | h5 chill | c5.5 the | r6 tracks'),
    line('b0 Fur | h1 so | c1.5 fresh | r2 so | b3 fly | h4 scratch | h5 my | c5.5 back | b6 high'),
    line('h0 Slip | c0.5 slide | h1 slip | c1.5 slide | b2 jump | r3 drop | h4 slip | c4.5 slide | b5 av | r5.5 a | h6 lanche'),
  ] },
  { id: 'sprouts', twist: 'dark', who: 'The Sprout Sisters', title: 'Lights Out', bpm: 100, how: 'Watch and listen. Then the lights go out, and you tap it back from memory.', tip: 'Remember it. The notes will vanish.', lines: [
    line('c0 Green | c1 and | b2 mean | h4 eat | h5 your | r6 greens'),
    line('b0 Boil | h1 us | b2 steam | h3 us | c4 don\'t | c5 be | r6 rude'),
    line('r0 Roast | r1 me | c2 toast | c3 me | b4 butt | b4.5 er | h5 my | r6 leaves'),
    line('h0 Ooh | h1 ooh | b2 baby | c4 pass | c4.5 the | r5 gravy | h6 ooh'),
    line('b0 Love | c1 me | b2 leave | c3 me | h4 on | h4.5 the | r5 side | b6 plate'),
    line('c0 Sprouts | c0.5 on | b1 top | r2 top | h3 top | c4 sprouts | c4.5 don\'t | h5 stop | r6 stop'),
  ] },
  { id: 'rewind', twist: 'back', who: 'Rewind Reindeer', title: 'Backwards', bpm: 116, how: 'Tap the line back to front: the last word first. The strip turns round to help, until it stops helping.', tip: 'Last word first!', lines: [
    line('b0 Hoof | h2 on | c4 the | r6 roof'),
    line('b0 Red | b1 nose | h2 red | c4 light | r6 stop'),
    line('r0 Tape | c1 goes | b2 round | b4 and | h5 comes | c6 back'),
    line('h0 Left | b1 my | b2 sleigh | c3 up | r4 side | h6 down'),
    line('c0 Snow | c1 falls | r2 up | b4 and | b4.5 up | h5 and | r6 up'),
    line('b0 Pre | b0.5 sents | c1 first | h3 then | r4 the | r4.5 list | h5 then | c6 bed'),
  ] },
  { id: 'red', twist: 'free', who: 'Big Red', title: 'Freestyle', bpm: 124, how: 'Copy one line, then make up the next. Stay on the beat and mix up your pads. Double points!', tip: 'Copy one, then make up your own.', lines: [
    line('h0 Ho | h1 ho | h2 ho | b4 here | c5 we | r6 go'),
    free('b0 Now | c1 you | h2 make | r3 one | b4 up'),
    line('c0 Big | c0.5 red | b1 boots | h2 on | r3 the | r3.5 roof | b4 I | b4.5 got | c5 gifts | r6 proof'),
    free('b0 Show | c1 me | h2 what | r3 you | h4 got'),
    line('b0 Wrap | b0.5 it | h1 tag | h1.5 it | c2 stack | c2.5 it | r3 bag | r3.5 it | b4 down | c5 the | h6 chute'),
    free('h0 Last | c1 one | h2 best | r3 one | b4 go'),
  ] },
];
/** the last freestyle, and every note of the round, are worth this much more */
export const WORTH = (r: number) => (ROUNDS[r].twist === 'free' ? 2 : 1);
// ---------- how hard it is ----------
export const MEDIUM = 1, HARD = 2, INSANE = 3;
/** tempo: the whole song is played this much faster, voices and all. slack: how forgiving the timing is, against Medium. shut: the first line that has to be tapped without seeing which pad each word is on */
export const HOW = [{ name: 'Easy', tempo: 0.9, slack: 1.4, shut: LINES }, { name: 'Medium', tempo: 1, slack: 1, shut: LINES }, { name: 'Hard', tempo: 1.1, slack: 0.8, shut: 3 }, { name: 'Insane', tempo: 1.2, slack: 0.68, shut: 1 }];
/** a line as it is shown. On Easy the words between the beats go in with the word before, so there is a tap a beat at most; but nobody who owns a sound is left without one */
export function heard(r: Round, i: number, level = MEDIUM): Note[] {
  const l = r.lines[i].notes; if (level > 0) return l; const out: Note[] = [];
  for (const n of l) if (n.t % 1 === 0 || (r.twist === 'band' && !l.some(m => m.p === n.p && m.t % 1 === 0))) out.push({ ...n }); else out[out.length - 1].w += ' ' + n.w; return out;
}
/** whether the pads are kept off the strip while a line is tapped back */
export const shut = (r: Round, i: number, level = MEDIUM) => !r.lines[i].free && (i >= HOW[level].shut || (r.twist === 'back' && level > 0 && i >= 3));
/** on Insane the pads change places before every line: which pad is in each corner */
export const places = (r: Round, i: number, level: number) => (level < INSANE || r.twist === 'scratch' ? [0, 1, 2, 3] : [[0, 1, 2, 3], [2, 0, 3, 1], [3, 2, 1, 0], [1, 3, 0, 2], [2, 3, 0, 1], [0, 2, 1, 3]][i % 6]);
/** what has to be tapped back: the line itself, or its mirror image. A backwards line starts on the beat its last word was as far from the end as */
export function answer(r: Round, i: number, level = MEDIUM): Note[] {
  const l = r.lines[i]; if (l.free) return []; const notes = heard(r, i, level); if (r.twist !== 'back') return notes; const end = notes[notes.length - 1].t;
  return notes.map(n => ({ ...n, t: end - n.t })).reverse();
}
