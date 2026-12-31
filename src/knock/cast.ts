// The fighters: eight ornaments, and what each can do. All our own. No DOM.
// Everyone has the same buttons. A tap of Hit is quick, holding it winds up a wallop; the stick says which way. Trick is theirs alone, and Trick with the stick up is the leap home.
export type Trick = 'steam' | 'ring' | 'yarn' | 'crunch' | 'flame' | 'roll' | 'zip' | 'spikes';
export interface Who {
  id: string; name: string; what: string; trick: Trick; trickName: string;
  /** walking pace, jump, how hard to shift (1 is middling), how hard they hit, how far they reach, how long everything takes them */
  run: number; jump: number; heavy: number; power: number; reach: number; slow: number;
  /** half as wide, and as tall */ hw: number; h: number; colour: string;
}
export const WHO: Who[] = [
  { id: 'brew', name: 'Duchess Brew', what: 'A teapot. Steady, hot-tempered', trick: 'steam', trickName: 'Let off steam', run: 470, jump: 960, heavy: 1.02, power: 0.98, reach: 1, slow: 1, hw: 42, h: 92, colour: '#5b8bd9' },
  { id: 'tock', name: 'Old Tock', what: 'An alarm clock. Goes off in a crowd', trick: 'ring', trickName: 'Alarm', run: 480, jump: 970, heavy: 1.02, power: 1.05, reach: 1.02, slow: 0.98, hw: 38, h: 96, colour: '#d9a03b' },
  { id: 'pom', name: 'Pom', what: 'A bobble hat. Light, floats like wool', trick: 'yarn', trickName: 'Yarn ball', run: 500, jump: 1000, heavy: 0.88, power: 0.95, reach: 1, slow: 0.9, hw: 38, h: 84, colour: '#c94f7c' },
  { id: 'crackjaw', name: 'Sir Crackjaw', what: 'A nutcracker. Slow, and it hurts', trick: 'crunch', trickName: 'Big bite', run: 400, jump: 900, heavy: 1.18, power: 1.14, reach: 1.06, slow: 1.2, hw: 40, h: 118, colour: '#b8322f' },
  { id: 'wick', name: 'Wick', what: 'A candle. Fights from far away', trick: 'flame', trickName: 'Spark', run: 490, jump: 980, heavy: 0.88, power: 0.95, reach: 1.02, slow: 0.94, hw: 32, h: 106, colour: '#efe3c8' },
  { id: 'flurry', name: 'Flurry', what: 'A snow globe. Rolls right over you', trick: 'roll', trickName: 'Roll', run: 450, jump: 930, heavy: 1.16, power: 1.12, reach: 1.02, slow: 0.98, hw: 44, h: 94, colour: '#7fd0e6' },
  { id: 'skitter', name: 'Skitter', what: 'A clockwork mouse. Quick, small', trick: 'zip', trickName: 'Overwind', run: 600, jump: 960, heavy: 0.86, power: 0.92, reach: 0.96, slow: 0.82, hw: 40, h: 70, colour: '#98a4b5' },
  { id: 'prickle', name: 'Prickle', what: 'A cactus. Do not hug', trick: 'spikes', trickName: 'Needles', run: 440, jump: 940, heavy: 1.04, power: 0.98, reach: 1, slow: 1.05, hw: 38, h: 102, colour: '#4f9d57' },
];
/** what a hit does. box: how far out and up its middle is, and how big. dmg: wobble added. base and grow: how fast it sends them, and how much more for each wobble. ang: degrees up from straight out */
export interface Move { start: number; live: number; end: number; box: [number, number, number, number]; dmg: number; base: number; grow: number; ang: number; push?: [number, number]; both?: boolean }
/** jab, side, up and down, each quick or wound up */
export const MOVES: Record<string, Move> = {
  jab: { start: 0.06, live: 0.08, end: 0.13, box: [52, 52, 66, 46], dmg: 5, base: 240, grow: 3.4, ang: 32 },
  side: { start: 0.1, live: 0.1, end: 0.19, box: [64, 50, 88, 50], dmg: 9, base: 330, grow: 6.2, ang: 34, push: [190, 0] },
  up: { start: 0.08, live: 0.13, end: 0.19, box: [8, 116, 104, 74], dmg: 8, base: 350, grow: 5.8, ang: 84 },
  down: { start: 0.09, live: 0.12, end: 0.2, box: [0, 14, 150, 40], dmg: 8, base: 310, grow: 5, ang: 62, both: true },
  bigside: { start: 0.13, live: 0.11, end: 0.36, box: [78, 52, 112, 66], dmg: 15, base: 430, grow: 9.6, ang: 38, push: [260, 0] },
  bigup: { start: 0.12, live: 0.15, end: 0.36, box: [6, 128, 126, 100], dmg: 14, base: 430, grow: 9.2, ang: 87 },
  bigdown: { start: 0.12, live: 0.13, end: 0.38, box: [0, 18, 214, 50], dmg: 13, base: 400, grow: 8.2, ang: 40, both: true },
  /** in the air, down is a stamp on whoever is below */
  stamp: { start: 0.12, live: 0.16, end: 0.24, box: [0, -8, 76, 62], dmg: 10, base: 330, grow: 6.6, ang: -78 },
  leap: { start: 0.05, live: 0.3, end: 0.12, box: [0, 80, 96, 110], dmg: 6, base: 340, grow: 3.6, ang: 76 },
  steam: { start: 0.16, live: 0.5, end: 0.24, box: [112, 58, 168, 62], dmg: 2.4, base: 230, grow: 2.6, ang: 24 },
  ring: { start: 0.3, live: 0.16, end: 0.4, box: [0, 50, 270, 210], dmg: 12, base: 400, grow: 7.2, ang: 48, both: true },
  yarn: { start: 0.14, live: 0, end: 0.26, box: [0, 0, 0, 0], dmg: 7, base: 300, grow: 4.4, ang: 48 },
  crunch: { start: 0.42, live: 0.14, end: 0.42, box: [82, 60, 120, 96], dmg: 21, base: 480, grow: 11, ang: 42, push: [210, 0] },
  flame: { start: 0.13, live: 0, end: 0.22, box: [0, 0, 0, 0], dmg: 6, base: 210, grow: 3, ang: 26 },
  roll: { start: 0.18, live: 0.62, end: 0.3, box: [10, 46, 104, 92], dmg: 11, base: 370, grow: 6.2, ang: 52, push: [780, 0] },
  zip: { start: 0.22, live: 0.16, end: 0.3, box: [0, 36, 130, 66], dmg: 11, base: 360, grow: 6.4, ang: 54, push: [1700, 0] },
  spikes: { start: 0.16, live: 0, end: 0.3, box: [0, 0, 0, 0], dmg: 5, base: 230, grow: 3.4, ang: 46 },
  cane: { start: 0.11, live: 0.11, end: 0.22, box: [84, 56, 130, 74], dmg: 14, base: 430, grow: 8.6, ang: 40 },
};
export const TRICK_WAIT = 0.7;
