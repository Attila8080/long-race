// The four places to fight, all round one house at night. A slab is ground: a thick one is solid, a thin one can be jumped up through and dropped down through.
// Where each slab is depends only on the arena's clock and, for the scales, on who is standing on them. No DOM.
export interface Slab { x: number; y: number; w: number; /** 0: thin */ h: number }
export interface Arena { id: string; name: string; what: string; slabs: Slab[]; /** where to come in, x and y */ in: [number, number][] }
/** beyond these, a fighter is out */
export const OUT = { l: -230, r: 2150, t: -330, b: 1300 };

export const ARENAS: Arena[] = [
  { id: 'mantel', name: 'The Mantelpiece', what: 'One long shelf', slabs: [{ x: 350, y: 800, w: 1220, h: 74 }, { x: 440, y: 590, w: 250, h: 0 }, { x: 1040, y: 520, w: 330, h: 0 }], in: [[480, 780], [1440, 780], [820, 780], [1130, 780], [560, 570], [1210, 500], [650, 780], [1290, 780]] },
  { id: 'train', name: 'The Night Train', what: 'Mind the gap when it uncouples', slabs: [{ x: 300, y: 790, w: 430, h: 96 }, { x: 790, y: 820, w: 330, h: 70 }, { x: 1180, y: 770, w: 450, h: 110 }, { x: 860, y: 520, w: 240, h: 0 }], in: [[380, 770], [1540, 750], [630, 770], [1260, 750], [880, 800], [1040, 800], [980, 500], [1400, 750]] },
  { id: 'tree', name: 'Up the Tree', what: 'Little ground, lots of branches', slabs: [{ x: 620, y: 860, w: 640, h: 64 }, { x: 300, y: 690, w: 290, h: 0 }, { x: 1300, y: 640, w: 320, h: 0 }, { x: 700, y: 560, w: 260, h: 0 }, { x: 1000, y: 390, w: 230, h: 0 }], in: [[690, 840], [1190, 840], [430, 670], [1460, 620], [830, 540], [1110, 370], [860, 840], [1030, 840]] },
  { id: 'scales', name: 'The Kitchen Scales', what: 'Your weight tips the pans', slabs: [{ x: 730, y: 830, w: 460, h: 110 }, { x: 280, y: 710, w: 380, h: 0 }, { x: 1260, y: 710, w: 380, h: 0 }, { x: 820, y: 560, w: 280, h: 0 }], in: [[800, 810], [1120, 810], [400, 660], [1520, 660], [960, 540], [530, 660], [1390, 660], [960, 810]] },
];
export const arena = (id: string) => ARENAS.find(a => a.id === id) || ARENAS[0];

/** the train's middle wagon lets go every so often: seconds in each round, when it starts to shake, falls, and is back */
export const TRAIN = { every: 19, shake: 11, fall: 13, back: 17.5 };
/** how far each slab is from its place, right and down */
export function shift(a: Arena, i: number, t: number, tip: number): [number, number] {
  if (a.id === 'train') {
    if (i === 3) return [Math.sin(t * 0.55) * 420, Math.sin(t * 1.1) * 24];
    if (i === 1) { const k = t % TRAIN.every, bob = Math.sin(t * 5 + 1) * 2; if (k > TRAIN.fall && k < TRAIN.back) { const d = k - TRAIN.fall; return [d * -60, Math.min(760, d * d * 620)]; } if (k >= TRAIN.back) return [0, Math.max(0, 1 - (k - TRAIN.back) / 0.9) * 560]; return [k > TRAIN.shake ? Math.sin(t * 60) * 3 : 0, bob]; }
    return [0, Math.sin(t * 5 + i * 2) * 2];
  }
  if (a.id === 'scales' && (i === 1 || i === 2)) return [0, (i === 1 ? 1 : -1) * tip];
  if (a.id === 'tree' && i) return [0, Math.sin(t * 0.9 + i * 1.7) * 7];
  return [0, 0];
}
