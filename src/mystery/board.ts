// Mistletoe Manor: the cast, the weapons, the rooms, and how you walk between them. No DOM.
// A card is a number: suspects 0-7, weapons 8-15, rooms 16-24. A place is a number too: a room 0-8, or 100 + a corridor square.

export interface Suspect { name: string; short: string; color: string; ink: string; icon: string }
export const SUSPECTS: Suspect[] = [
  { name: 'Lady Holly', short: 'Holly', color: '#d8343f', ink: '#fff', icon: '💃' },
  { name: 'Captain Frost', short: 'Frost', color: '#2f86e0', ink: '#fff', icon: '⚓' },
  { name: 'Doctor Ivy', short: 'Ivy', color: '#2f9e55', ink: '#fff', icon: '🌿' },
  { name: 'Baron Brandy', short: 'Brandy', color: '#f0a020', ink: '#2a1a00', icon: '🥃' },
  { name: 'Madame Velvet', short: 'Velvet', color: '#8f4fd6', ink: '#fff', icon: '🎭' },
  { name: 'Carol Singer', short: 'Carol', color: '#f06aae', ink: '#3a0a22', icon: '🎤' },
  { name: 'Professor Tinsel', short: 'Tinsel', color: '#28c4bd', ink: '#04302e', icon: '🎓' },
  { name: 'Nanny Snow', short: 'Snow', color: '#f1ece2', ink: '#2a2030', icon: '🧶' },
];
/** why they did it, told at the end. In the order of SUSPECTS */
export const MOTIVES = [
  'Lord Mistletoe had wrapped up last year\'s present and given it straight back.',
  'Lord Mistletoe had called the ship a dinghy. In front of the crew.',
  'The patient would not stop whistling Jingle Bells.',
  'Somebody had been watering down the brandy butter.',
  'The crystal ball said it would happen, and it seemed rude to argue.',
  'Lord Mistletoe had asked for a little less singing. In December.',
  'Forty years of research, and Lord Mistletoe had used it to light the fire.',
  'Elbows on the table. Every single Christmas.',
];
/** what a detective who is out can do to the living, from their phone. [button, what the TV says after the name] */
export const HAUNTS: [string, string][] = [
  ['Knock on the walls', 'is knocking on the walls'], ['Blow out the candles', 'has blown out the candles'], ['Whisper in the dark', 'is whispering in the dark'],
  ['Walk the halls', 'is walking the halls'], ['Slam a door', 'has slammed a door'], ['Play the organ', 'is playing the organ'],
];
export const WEAPONS = [
  { name: 'Frozen Turkey', icon: '🦃' }, { name: 'Fairy Lights', icon: '💡' }, { name: 'Carving Knife', icon: '🔪' }, { name: 'Giant Icicle', icon: '🧊' },
  { name: 'Poisoned Punch', icon: '🍷' }, { name: 'Candy Cane', icon: '🍭' }, { name: 'Snow Globe', icon: '🔮' }, { name: 'Silver Bell', icon: '🔔' },
];
export interface Room { name: string; icon: string; x: number; y: number; w: number; h: number; doors: { x: number; y: number }[]; tunnel?: number }
/** doors are the corridor squares just outside */
export const ROOMS: Room[] = [
  { name: 'Observatory', icon: '🔭', x: 0, y: 0, w: 7, h: 6, doors: [{ x: 5, y: 6 }, { x: 7, y: 3 }], tunnel: 8 },
  { name: 'Music Room', icon: '🎹', x: 10, y: 0, w: 8, h: 6, doors: [{ x: 11, y: 6 }, { x: 16, y: 6 }, { x: 9, y: 4 }, { x: 18, y: 4 }] },
  { name: 'Kitchen', icon: '🍳', x: 21, y: 0, w: 7, h: 6, doors: [{ x: 22, y: 6 }, { x: 20, y: 3 }], tunnel: 6 },
  { name: 'Library', icon: '📚', x: 0, y: 8, w: 7, h: 4, doors: [{ x: 7, y: 9 }, { x: 3, y: 12 }] },
  { name: 'Dining Room', icon: '🕯️', x: 20, y: 8, w: 8, h: 9, doors: [{ x: 19, y: 12 }, { x: 21, y: 7 }, { x: 24, y: 17 }] },
  { name: 'Trophy Room', icon: '🏆', x: 0, y: 13, w: 7, h: 4, doors: [{ x: 7, y: 14 }, { x: 3, y: 12 }] },
  { name: 'Wine Cellar', icon: '🍾', x: 0, y: 19, w: 7, h: 5, doors: [{ x: 5, y: 18 }, { x: 7, y: 21 }], tunnel: 2 },
  { name: 'Grand Hall', icon: '🎄', x: 10, y: 19, w: 8, h: 5, doors: [{ x: 13, y: 18 }, { x: 14, y: 18 }, { x: 9, y: 21 }, { x: 18, y: 21 }] },
  { name: 'Drawing Room', icon: '🛋️', x: 21, y: 19, w: 7, h: 5, doors: [{ x: 22, y: 18 }, { x: 20, y: 21 }], tunnel: 0 },
];
export const COLS = 28, ROWS = 24;
/** the staircase in the middle, where the secret envelope sits */
export const MIDDLE = { x: 11, y: 9, w: 6, h: 7 };
const inside = (r: { x: number; y: number; w: number; h: number }, x: number, y: number) => x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h;
export const cell = (x: number, y: number) => 100 + y * COLS + x;
export const xy = (p: number) => ({ x: (p - 100) % COLS, y: Math.floor((p - 100) / COLS) });
export const isCorridor = (x: number, y: number) => x >= 0 && y >= 0 && x < COLS && y < ROWS && !inside(MIDDLE, x, y) && !ROOMS.some(r => inside(r, x, y));
export const STARTS = [cell(8, 0), cell(19, 0), cell(27, 7), cell(27, 18), cell(19, 23), cell(8, 23), cell(0, 18), cell(0, 7)];

export const N_S = SUSPECTS.length, N_W = WEAPONS.length, N_R = ROOMS.length, N_CARDS = N_S + N_W + N_R;
export const W0 = N_S, R0 = N_S + N_W;
/** the three kinds of card, as [first, one past the last] */
export const KINDS: [number, number][] = [[0, W0], [W0, R0], [R0, N_CARDS]];
export const KIND_NAMES = ['Who', 'What with', 'Where'];
export const kindOf = (c: number) => (c < W0 ? 0 : c < R0 ? 1 : 2);
export const cardName = (c: number) => (c < W0 ? SUSPECTS[c].name : c < R0 ? WEAPONS[c - W0].name : ROOMS[c - R0].name);
export const cardIcon = (c: number) => (c < W0 ? SUSPECTS[c].icon : c < R0 ? WEAPONS[c - W0].icon : ROOMS[c - R0].icon);

function next(p: number): number[] {
  if (p < 100) return ROOMS[p].doors.map(d => cell(d.x, d.y));
  const { x, y } = xy(p), out: number[] = [];
  for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) if (isCorridor(x + a, y + b)) out.push(cell(x + a, y + b));
  return out;
}
const routes = new Map<string, number[]>();
/** the shortest walk to a room: every place after the first, ending in the room. Never cuts through another room. */
export function route(from: number, room: number): number[] {
  if (from === room) return [];
  const k = from + '>' + room, hit = routes.get(k); if (hit) return hit;
  const doors = ROOMS[room].doors.map(d => cell(d.x, d.y)), back = new Map<number, number>([[from, -1]]), q = [from];
  let path: number[] = [];
  for (let i = 0; i < q.length; i++) {
    const p = q[i];
    if (doors.includes(p)) { path = [room]; for (let c = p; c !== from; c = back.get(c)!) path.unshift(c); break; }
    for (const n of next(p)) if (!back.has(n)) { back.set(n, p); q.push(n); }
  }
  routes.set(k, path); return path;
}

export interface Pt { x: number; y: number }
/** a walk as a line to draw, in squares: out through the door, along the corridors and just inside the room it ends in */
export function trail(from: number, path: number[]): Pt[] {
  const mid = (p: number): Pt => { const c = xy(p); return { x: c.x + 0.5, y: c.y + 0.5 }; };
  // the doorway of room r that opens on corridor square p, a little way into the room
  const door = (r: number, p: number): Pt => { const o = ROOMS[r], c = xy(p), m = mid(p); return c.x < o.x ? { x: m.x + 1.2, y: m.y } : c.x >= o.x + o.w ? { x: m.x - 1.2, y: m.y } : c.y < o.y ? { x: m.x, y: m.y + 1.6 } : { x: m.x, y: m.y - 1.2 }; };
  const out: Pt[] = [], all = [from, ...path];
  all.forEach((p, i) => { if (p >= 100) out.push(mid(p)); else if (i === 0 && all[1] >= 100) out.push(door(p, all[1])); else if (i > 0 && all[i - 1] >= 100) out.push(door(p, all[i - 1])); });
  return out;
}
export interface Way { r: number; d: number; ok: boolean; note: string; line: Pt[] }
/** every room from here with these steps: how far, whether it is in reach, and the walk as far as it gets. Nearest first */
export function ways(from: number, steps: number): Way[] {
  return ROOMS.map((_, r) => r).filter(r => r !== from).map(r => { const p = route(from, r), ok = p.length <= steps; return { r, d: p.length, ok, note: ok ? 'Go in' : `${p.length - steps} short`, line: trail(from, p.slice(0, steps)) }; }).sort((a, b) => a.d - b.d);
}
