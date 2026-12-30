// What the town says, in words, for the TV and the phones alike.
import { PLACES, ROADS } from './town';
import type { Clue, Story } from './engine';
const nm = (i: number) => PLACES[i].name;
/** a clue: its picture and a short line */
export function clueText(c: Clue): [string, string] {
  switch (c.k) {
    case 'cam': return ['📷', `${nm(ROADS[c.a][0])} to ${nm(ROADS[c.a][1])} road`];
    case 'prints': return ['👣', `${nm(c.a)} to ${nm(c.b)}`];
    case 'warm': return ['🕯️', `${nm(c.a)}: still warm`];
    case 'gone': return ['💰', `${nm(c.a)}: money gone`];
    default: return ['📞', `Seen at: ${nm(c.a)}`];
  }
}
/** the same, said large as it happens */
export const clueLoud = (c: Clue) => ({ cam: 'A camera saw somebody', prints: 'Footprints!', warm: 'Somebody was here', gone: 'The money has gone', seen: 'The phone rings: somebody was seen' })[c.k];
export function storyText(x: Story, name: (i: number) => string): string {
  const p = nm(x.p), s = PLACES[x.p].spots[x.k].name.toLowerCase(); switch (x.how) {
    case 'close': return x.secs > 1.5 ? `${name(x.who)} held on for ${x.secs.toFixed(0)} seconds in ${name(x.by)}'s light. ${p}, ${s}.` : `${name(x.by)} was in the room, and never looked. ${name(x.who)}: ${p}, ${s}.`;
    case 'escaped': return `${name(x.who)} got out of town by the ${p}.`;
    case 'lie': return x.by >= 0 ? `${name(x.who)} rang in a lie. ${name(x.by)} drove all the way to the ${p}.` : `${name(x.who)} rang in a lie about the ${p}. Nobody fell for it.`;
    default: return `${name(x.by)} found ${name(x.who)}. ${p}, ${s}.`;
  }
}
/** the three most worth telling: the longest in the light first, then lies that worked, then escapes */
export const best = (l: Story[], n = 3) => l.slice().sort((a, b) => rank(b) - rank(a)).slice(0, n).sort((a, b) => a.hour - b.hour);
const rank = (x: Story) => (x.how === 'close' ? 2 + x.secs : x.how === 'lie' ? (x.by >= 0 ? 7 : 0.5) : x.how === 'escaped' ? 6 : 1);
