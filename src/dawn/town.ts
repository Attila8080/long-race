// The town: thirteen places, the roads between them, and four places to hide in each. The same for the TV, the phones and the rules. No DOM.
/** what a hiding place looks like (scene.ts paints one of each) */
export type Look = 'cupboard' | 'bed' | 'curtain' | 'chest' | 'barrel' | 'sacks' | 'tree' | 'statue' | 'booth' | 'desk' | 'piano' | 'drawers' | 'boat' | 'nets' | 'log' | 'tomb' | 'seats' | 'trolley' | 'bath' | 'arch' | 'drift' | 'stall' | 'ride' | 'bears';
export interface Spot { name: string; look: Look }
export interface Place { id: string; name: string; icon: string; /** 0 to 1 across and down the map */ x: number; y: number; /** a way out of town */ gate?: boolean; /** out of doors */ out?: boolean; spots: Spot[] }
const s = (name: string, look: Look): Spot => ({ name, look });
export const PLACES: Place[] = [
  { id: 'woods', name: 'Woods', icon: '🌲', x: 0.1, y: 0.13, out: true, spots: [s('Fir tree', 'tree'), s('Hollow log', 'log'), s('Snowdrift', 'drift'), s('Wood pile', 'barrel')] },
  { id: 'church', name: 'Church', icon: '⛪', x: 0.365, y: 0.1, spots: [s('Curtain', 'curtain'), s('Organ', 'piano'), s('Pews', 'seats'), s('Font', 'statue')] },
  { id: 'school', name: 'School', icon: '🏫', x: 0.63, y: 0.13, spots: [s('Locker', 'cupboard'), s('Piano', 'piano'), s('Desk', 'desk'), s('Toy box', 'chest')] },
  { id: 'station', name: 'Station', icon: '🚂', x: 0.89, y: 0.15, gate: true, out: true, spots: [s('Ticket booth', 'booth'), s('Benches', 'seats'), s('Luggage', 'chest'), s('Trolley', 'trolley')] },
  { id: 'bridge', name: 'Bridge', icon: '🌉', x: 0.09, y: 0.48, gate: true, out: true, spots: [s('Toll hut', 'booth'), s('Arch', 'arch'), s('Snowdrift', 'drift'), s('Barrels', 'barrel')] },
  { id: 'hotel', name: 'Hotel', icon: '🏨', x: 0.305, y: 0.42, spots: [s('Wardrobe', 'cupboard'), s('Curtain', 'curtain'), s('Under the bed', 'bed'), s('Bath', 'bath')] },
  { id: 'square', name: 'Square', icon: '🎄', x: 0.5, y: 0.52, out: true, spots: [s('Big tree', 'tree'), s('Statue', 'statue'), s('Market stall', 'stall'), s('Phone box', 'booth')] },
  { id: 'cinema', name: 'Cinema', icon: '🎬', x: 0.7, y: 0.43, spots: [s('Screen', 'curtain'), s('Popcorn stand', 'stall'), s('Back row', 'seats'), s('Bin', 'barrel')] },
  { id: 'hospital', name: 'Hospital', icon: '🏥', x: 0.91, y: 0.52, spots: [s('Curtain', 'curtain'), s('Cold drawer', 'drawers'), s('Under the bed', 'bed'), s('Laundry', 'trolley')] },
  { id: 'graves', name: 'Graveyard', icon: '🪦', x: 0.12, y: 0.84, out: true, spots: [s('Stone angel', 'statue'), s('Yew tree', 'tree'), s('Tomb', 'tomb'), s('Open grave', 'drift')] },
  { id: 'fair', name: 'Fair', icon: '🎡', x: 0.36, y: 0.82, out: true, spots: [s('Ghost train', 'arch'), s('Ticket booth', 'booth'), s('Carousel', 'ride'), s('Prize bears', 'bears')] },
  { id: 'toys', name: 'Toy Shop', icon: '🧸', x: 0.62, y: 0.84, spots: [s('Cupboard', 'cupboard'), s('Bears', 'bears'), s('Counter', 'desk'), s('Toy chest', 'chest')] },
  { id: 'harbour', name: 'Harbour', icon: '⚓', x: 0.88, y: 0.86, gate: true, out: true, spots: [s('Fish crates', 'drawers'), s('Sail', 'curtain'), s('Rowing boat', 'boat'), s('Nets', 'nets')] },
];
export const N = PLACES.length, SQUARE = 6, SPOTS = 4, GATES = PLACES.map((p, i) => (p.gate ? i : -1)).filter(i => i >= 0);
const P = (id: string) => PLACES.findIndex(p => p.id === id);
export const ROADS: [number, number][] = ['woods church', 'woods bridge', 'woods hotel', 'church hotel', 'church school', 'school square', 'school cinema', 'school station', 'station cinema', 'station hospital', 'bridge hotel', 'bridge graves', 'hotel square', 'hotel fair', 'square cinema', 'square fair', 'square toys', 'cinema hospital', 'cinema toys', 'hospital harbour', 'graves fair', 'fair toys', 'toys harbour', 'graves hotel'].map(r => r.split(' ').map(P) as [number, number]);
export const NEXT: number[][] = PLACES.map((_, i) => ROADS.filter(r => r.includes(i)).map(r => (r[0] === i ? r[1] : r[0])));
export const road = (a: number, b: number) => ROADS.findIndex(r => (r[0] === a && r[1] === b) || (r[0] === b && r[1] === a));
/** how many roads from one place to another */
export const FAR: number[][] = PLACES.map((_, a) => { const d = Array(N).fill(99); d[a] = 0; const q = [a]; while (q.length) { const x = q.shift()!; for (const y of NEXT[x]) if (d[y] === 99) { d[y] = d[x] + 1; q.push(y); } } return d; });
/** a hunter's van gets this far in an hour; anybody on foot gets one road */
export const DRIVE = 2;
export const reach = (from: number) => PLACES.map((_, i) => i).filter(i => FAR[from][i] <= DRIVE);
/** the roads a van takes */
export function route(a: number, b: number): number[] { const out = [a]; while (a !== b) { a = NEXT[a].slice().sort((x, y) => FAR[x][b] - FAR[y][b])[0]; out.push(a); } return out; }

/** where the four hiding places are in a room, 0 to 1 across and down: two at the back, two in front */
export const AT: [number, number][] = [[0.24, 0.36], [0.71, 0.34], [0.3, 0.75], [0.77, 0.74]];
/** how near a torch has to be to a hiding place to light it */
export const LIT = 0.17;
export const lights = (x: number, y: number, k: number) => Math.hypot(x - AT[k][0], (y - AT[k][1]) * 0.75) < LIT;
/** the time at the start of an hour. Dawn is at six */
export const clock = (hour: number, hours: number) => { const h = 6 - (hours - hour); return h === 0 ? 'Midnight' : h < 0 ? `${12 + h} PM` : `${h} AM`; };
