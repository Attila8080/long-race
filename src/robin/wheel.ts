// The wreath: its slices, where it stops, and how it slows down. Shared by the rules, the TV and the phones.
export type Slot = { k: 'berries' | 'feather' | 'gift' | 'cat' | 'snow'; n: number; c: string };
const R = '#b3202c', G = '#1f6b45', Y = '#f0b53c', C = '#fbf0d9', B = '#2f7fa6';
const b = (n: number, c: string): Slot => ({ k: 'berries', n, c });
/** clockwise from the top. No two neighbours share a colour, and the two cats are far apart */
export const WEDGES: Slot[] = [
  b(100, Y), b(30, R), b(50, G), b(40, C), { k: 'cat', n: 0, c: '#231f2b' }, b(60, R), b(35, B), b(45, C), { k: 'gift', n: 40, c: G }, b(30, R),
  b(70, Y), b(40, B), { k: 'feather', n: 40, c: C }, b(50, R), { k: 'cat', n: 0, c: '#231f2b' }, b(35, G), b(80, Y), b(30, B), { k: 'snow', n: 0, c: '#dfeef7' }, b(45, G),
];
export const WEDGE = 360 / WEDGES.length;
/** each round the plain slices are worth more, so that nobody is ever out of it */
export const worth = (s: Slot, round: number) => (s.n ? s.n + round * 10 : 0);
/** the angle to turn to so that slice w stops under the robin. luck, 0 to 1, is where in the slice */
export function stopAngle(from: number, w: number, turns: number, luck: number): number {
  const aim = 360 - (w * WEDGE + (luck - 0.5) * WEDGE * 0.8), base = from - (from % 360); let to = base + ((aim % 360) + 360) % 360; if (to < from) to += 360; return to + turns * 360;
}
/** which slice is under the robin when the wreath has turned this far */
export const under = (angle: number) => Math.round((((360 - (angle % 360)) % 360) + 360) % 360 / WEDGE) % WEDGES.length;
/** how far round it is, t from 0 to 1: a hard push, then a long slow finish */
export const turned = (from: number, to: number, t: number) => (t >= 1 ? to : from + (to - from) * (1 - Math.pow(1 - Math.max(0, t), 3.2)));
export const LABEL: Record<Slot['k'], string> = { berries: '', feather: 'Feather', gift: 'Present', cat: 'The cat', snow: 'Snowed in' };
