// Where Snow Mercy happens and what turns up there: every kind of target, how each one moves, and the six worlds. No DOM.
// The host makes the targets and works out who hit what; every screen works out where a target is from the same numbers (where()), so nothing has to be sent
// while one is on its way. Places are on the 1920x1080 stage; a target's y is where its feet are.

/** life: ms. hp: a snowball takes 2 */
export interface Target { i: number; k: Kind; at: number; life: number; hp: number; max: number; m: Move; p: number[] }
export type Move = 'slide' | 'pop' | 'walk' | 'arc' | 'fall' | 'boss';
export interface What {
  /** size at scale 1 */ w: number; h: number; hp: number; pts: number;
  /** friend: leave it alone. gift: a present with something good in it */ side: 'foe' | 'friend' | 'gift';
  /** the part that pays double: across and up from the feet, and how big, as shares of the height */ bull?: [number, number, number];
  /** it does something if nobody stops it */ bites?: boolean;
}
export const KINDS = {
  duck: { w: 130, h: 112, hp: 2, pts: 10, side: 'foe' }, gold: { w: 130, h: 112, hp: 2, pts: 60, side: 'foe' }, bull: { w: 170, h: 170, hp: 2, pts: 10, side: 'foe', bull: [0, 0.5, 0.2] }, balloon: { w: 100, h: 150, hp: 1, pts: 15, side: 'foe' },
  robin: { w: 105, h: 90, hp: 1, pts: -30, side: 'friend' }, gift: { w: 130, h: 130, hp: 1, pts: 10, side: 'gift' },
  zombie0: { w: 175, h: 280, hp: 2, pts: 15, side: 'foe', bull: [0, 0.8, 0.17], bites: true }, zombie1: { w: 175, h: 280, hp: 2, pts: 15, side: 'foe', bull: [0, 0.8, 0.17], bites: true }, zombie2: { w: 165, h: 235, hp: 2, pts: 20, side: 'foe', bull: [0, 0.78, 0.18], bites: true }, zombie3: { w: 185, h: 280, hp: 4, pts: 30, side: 'foe', bull: [0, 0.8, 0.17], bites: true }, zombie4: { w: 175, h: 290, hp: 2, pts: 15, side: 'foe', bull: [0, 0.78, 0.17], bites: true }, brute: { w: 300, h: 400, hp: 16, pts: 90, side: 'foe', bull: [0, 0.8, 0.15], bites: true },
  alien0: { w: 150, h: 215, hp: 2, pts: 15, side: 'foe', bull: [0, 0.72, 0.2], bites: true }, alien1: { w: 165, h: 235, hp: 2, pts: 15, side: 'foe', bull: [0, 0.76, 0.18], bites: true }, alien2: { w: 105, h: 135, hp: 1, pts: 25, side: 'foe', bites: true }, alien3: { w: 230, h: 300, hp: 10, pts: 60, side: 'foe', bull: [0, 0.76, 0.16], bites: true }, saucer: { w: 230, h: 130, hp: 2, pts: 20, side: 'foe', bull: [0, 0.68, 0.24] }, mother: { w: 560, h: 290, hp: 24, pts: 130, side: 'foe', bull: [0, 0.68, 0.18] },
  bandit0: { w: 165, h: 235, hp: 2, pts: 15, side: 'foe', bull: [0, 0.76, 0.18] }, bandit1: { w: 165, h: 235, hp: 2, pts: 15, side: 'foe', bull: [0, 0.76, 0.18] }, bandit2: { w: 150, h: 235, hp: 2, pts: 20, side: 'foe', bull: [0, 0.76, 0.18] }, bandit3: { w: 190, h: 240, hp: 4, pts: 30, side: 'foe', bull: [0, 0.74, 0.18] }, sheriff: { w: 170, h: 240, hp: 1, pts: -30, side: 'friend' }, star: { w: 260, h: 260, hp: 1, pts: 100, side: 'foe' }, bauble: { w: 110, h: 118, hp: 1, pts: 10, side: 'foe' },
  pirate0: { w: 165, h: 250, hp: 2, pts: 15, side: 'foe', bull: [0, 0.78, 0.18] }, pirate1: { w: 165, h: 250, hp: 2, pts: 15, side: 'foe', bull: [0, 0.78, 0.18] }, pirate2: { w: 120, h: 170, hp: 2, pts: 25, side: 'foe' }, pirate3: { w: 150, h: 320, hp: 2, pts: 15, side: 'foe', bull: [0, 0.82, 0.14] }, captain: { w: 260, h: 360, hp: 12, pts: 80, side: 'foe', bull: [0, 0.76, 0.15] }, ball: { w: 110, h: 110, hp: 1, pts: 25, side: 'foe', bites: true }, chest: { w: 170, h: 140, hp: 4, pts: 40, side: 'foe' },
  robot0: { w: 165, h: 250, hp: 2, pts: 15, side: 'foe', bull: [0, 0.8, 0.17] }, robot1: { w: 165, h: 250, hp: 2, pts: 20, side: 'foe', bull: [0, 0.74, 0.18] }, robot2: { w: 175, h: 225, hp: 4, pts: 30, side: 'foe', bull: [0, 0.72, 0.2] }, parcel: { w: 125, h: 125, hp: 1, pts: 20, side: 'foe', bites: true }, boss: { w: 720, h: 800, hp: 60, pts: 300, side: 'foe' },
} satisfies Record<string, What>;
export type Kind = keyof typeof KINDS;
export const what = (k: Kind): What => KINDS[k];

/** where the big robot is weak, one place after another: across and up as shares of its height, and how big */
export const WEAK: [number, number, number][] = [[0, 0.8, 0.09], [-0.27, 0.52, 0.09], [0.27, 0.52, 0.09], [0, 0.45, 0.1]];
export const WEAKFOR = 2600;
export const weak = (t: Target, now: number) => WEAK[Math.max(0, Math.floor((now - t.at) / WEAKFOR)) % WEAK.length];

export interface Spot { /** feet */ x: number; y: number; s: number; /** how much of it is above the edge it pops up from */ up: number; /** 0 to 1 through its life */ u: number; /** leaning, for drawing */ lean: number }
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x)), mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** how long something takes to come up and go down again */
const EDGE = (t: Target) => Math.min(320, t.life * 0.2);
export function where(t: Target, now: number): Spot {
  const g = now - t.at, u = clamp(g / t.life, 0, 1), p = t.p, e = EDGE(t);
  switch (t.m) {
    case 'slide': return { x: mix(p[0], p[2], u), y: p[1] + Math.sin(g / 420 + t.i) * p[3], s: p[4], up: 1, u, lean: p[3] ? Math.sin(g / 600 + t.i) * 0.1 : Math.sin(g / 260) * 0.05 };
    case 'pop': return { x: p[0], y: p[1], s: p[2], up: clamp(Math.min(g / e, (t.life - g) / e), 0, 1), u, lean: 0 };
    case 'walk': { const k = Math.pow(u, 1.5), climb = p[6] ? clamp(g / 700, 0, 1) : 1; return { x: mix(p[0], p[3], k) + Math.sin(g / 700 + t.i * 2) * 26 * mix(p[2], p[5], k), y: mix(p[1], p[4], k), s: mix(p[2], p[5], k), up: climb, u, lean: Math.sin(g / 300 + t.i) * 0.07 }; }
    case 'arc': { const k = Math.pow(u, 1.25); return { x: mix(p[0], p[3], k), y: mix(p[1], p[4], k) - Math.sin(k * Math.PI) * p[6], s: mix(p[2], p[5], k), up: 1, u, lean: g / 260 }; }
    case 'fall': return { x: p[0] + Math.sin(g / 800 + t.i) * p[3], y: mix(p[1], p[2], u), s: p[4], up: 1, u, lean: Math.cos(g / 800 + t.i) * 0.12 };
    case 'boss': return { x: p[0] + Math.sin(g / 1900) * p[3], y: p[1], s: p[2], up: clamp(g / 1600, 0, 1), u, lean: Math.sin(g / 700) * 0.012 };
  }
}
/** the part of it that shows: its middle, and half its width and height */
export function body(t: Target, q: Spot) { const w = what(t.k), h = w.h * q.s * q.up; return { x: q.x, y: q.y - h / 2, a: (w.w * q.s) / 2, b: h / 2 }; }
/** how far a shot is from it: nothing when it lands on it */
export function miss(t: Target, q: Spot, x: number, y: number) {
  const b = body(t, q); if (b.b < 8) return 9999; const dx = (x - b.x) / b.a, dy = (y - b.y) / b.b, d = Math.hypot(dx, dy); if (d <= 1) return 0; return Math.hypot(x - b.x, y - b.y) * (1 - 1 / d);
}
/** did it land on the part that pays double? */
export function bullseye(t: Target, q: Spot, x: number, y: number, now: number, r = 0) {
  const w = what(t.k), z = t.k === 'boss' ? weak(t, now) : w.bull; if (!z) return false; const h = w.h * q.s; return Math.hypot(x - (q.x + z[0] * h), y - (q.y + h * (1 - q.up) - z[1] * h)) <= z[2] * h + r * 0.4;
}

// ---------- the worlds ----------
export type WorldId = 'fair' | 'zombies' | 'aliens' | 'west' | 'pirates' | 'robots';
type Make = (r: () => number) => { k: Kind; m: Move; p: number[]; secs: number; /** how many, one behind the other */ row?: number };
export interface World { id: WorldId; name: string; icon: string; line: string; tips: string[]; art: string; /** what stands in for the picture: one from another game */ old: string; tint: string; /** how often each thing turns up */ mix: [number, Make][]; /** once in a round, at this share of the way through */ big: [number, Make][] }
const pick = <X>(r: () => number, a: readonly X[]) => a[Math.floor(r() * a.length)];
const span = (r: () => number, a: number, b: number) => a + r() * (b - a);
/** across the whole stage, one way or the other */
const across = (r: () => number, y: number, bob: number, s: number): number[] => (r() < 0.5 ? [-160, y, 2080, bob, s] : [2080, y, -160, bob, s]);
const gift: [number, Make] = [0.55, r => ({ k: 'gift', m: 'fall', p: [span(r, 260, 1660), -20, 1010, 60, 0.95], secs: 6.5 })];

/** the gallery's shelves: feet, and scale */
export const SHELF: [number, number][] = [[405, 0.8], [640, 0.95], [880, 1.1]];
/** where graves are: feet, and scale */
const GRAVES: [number, number, number][] = [[250, 760, 0.62], [560, 690, 0.48], [1370, 690, 0.48], [1690, 770, 0.64], [900, 660, 0.4], [1130, 740, 0.56]];
/** windows, a balcony, and things to hide behind in the street */
export const WEST: [number, number, number][] = [[265, 480, 0.72], [470, 520, 0.6], [1450, 520, 0.6], [1665, 470, 0.72], [300, 900, 0.98], [640, 800, 0.76], [1290, 800, 0.76], [1640, 900, 0.98], [960, 730, 0.62]];
/** along the ship's deck, and behind the crates on the ice */
export const SHIP: [number, number, number][] = [[430, 520, 0.66], [700, 545, 0.66], [960, 550, 0.66], [1220, 545, 0.66], [1490, 515, 0.66], [270, 930, 1], [620, 900, 0.86], [1310, 900, 0.86], [1660, 930, 1]];
export const BELTS: [number, number][] = [[430, 0.66], [650, 0.8], [900, 1]];

export const WORLDS: World[] = [
  { id: 'fair', name: 'The Fairground', icon: '🎪', line: 'Ducks, bullseyes and balloons', tips: ['The middle of a bullseye pays double', 'The golden duck is quick and worth 60', "Don't hit the robins"], art: 'S1_mercy_fair', old: 'S1_dawn_toys', tint: '#ffcf5a', mix: [
    [3, r => { const [y, s] = pick(r, SHELF); return { k: 'duck', m: 'slide', p: across(r, y, 0, s), secs: span(r, 6.5, 9), row: r() < 0.4 ? 3 : 1 }; }],
    [2, r => { const [y, s] = pick(r, SHELF); return { k: 'bull', m: 'pop', p: [span(r, 220, 1700), y, s], secs: span(r, 2.4, 3.6) }; }],
    [1.3, r => ({ k: 'balloon', m: 'fall', p: [span(r, 200, 1720), 1150, 40, 50, span(r, 0.9, 1.2)], secs: 6 })],
    [0.8, r => { const [y, s] = pick(r, SHELF); return { k: 'robin', m: 'slide', p: across(r, y, 0, s), secs: 8 }; }], gift],
    big: [[0.25, r => ({ k: 'gold', m: 'slide', p: across(r, 405, 0, 0.8), secs: 4 })], [0.5, r => ({ k: 'gold', m: 'slide', p: across(r, 640, 0, 0.9), secs: 3.8 })], [0.75, r => ({ k: 'gold', m: 'slide', p: across(r, 880, 0, 1), secs: 3.6 })], [0.9, r => ({ k: 'gold', m: 'slide', p: across(r, 405, 0, 0.8), secs: 3.2 })]] },
  { id: 'zombies', name: 'Zombie Christmas', icon: '🧟', line: 'They only want a cuddle. Stop them', tips: ['A snowball in the face pays double', "Don't let them reach you", 'The big one takes a lot of snow'], art: 'S1_mercy_zombies', old: 'S1_dawn_graves', tint: '#8dff9a', mix: [
    [4, r => { const g = pick(r, GRAVES); return { k: pick(r, ['zombie0', 'zombie1', 'zombie2', 'zombie4'] as const), m: 'walk', p: [g[0], g[1], g[2], 960 + (g[0] - 960) * span(r, 0.75, 1.05), 1130, 1.5, 1], secs: span(r, 9, 12) }; }],
    [1, r => { const g = pick(r, GRAVES); return { k: 'zombie3', m: 'walk', p: [g[0], g[1], g[2], 960 + (g[0] - 960) * 0.8, 1130, 1.45, 1], secs: 12 }; }],
    [0.9, r => ({ k: 'zombie2', m: 'slide', p: across(r, span(r, 800, 930), 0, span(r, 0.75, 1)), secs: 4.6 })],
    [0.6, r => ({ k: 'robin', m: 'slide', p: across(r, span(r, 260, 480), 26, 0.9), secs: 6 })], gift],
    big: [[0.4, r => ({ k: 'brute', m: 'walk', p: [960, 700, 0.42, span(r, 700, 1200), 1150, 1.35, 1], secs: 16 })], [0.72, r => ({ k: 'brute', m: 'walk', p: [span(r, 600, 1300), 700, 0.42, 960, 1150, 1.35, 1], secs: 15 })]] },
  { id: 'aliens', name: 'Alien Invasion', icon: '👽', line: 'They have come for the presents', tips: ["A saucer's glass dome pays double", 'Stop the ones that land', 'The mother ship is worth a team effort'], art: 'S1_mercy_aliens', old: 'S1_hush_sky2', tint: '#c39bff', mix: [
    [2.6, r => ({ k: 'saucer', m: 'slide', p: across(r, span(r, 230, 560), 34, span(r, 0.7, 1.15)), secs: span(r, 4.6, 7) })],
    [2, r => { const x = span(r, 260, 1660); return { k: pick(r, ['alien0', 'alien1'] as const), m: 'walk', p: [x, 700, 0.5, 960 + (x - 960) * 1.05, 1120, 1.5, 1], secs: span(r, 9, 11.5) }; }],
    [1.3, r => ({ k: pick(r, ['alien0', 'alien1', 'alien2'] as const), m: 'fall', p: [span(r, 260, 1660), 60, 900, 70, 0.85], secs: 6.5 })],
    [0.9, r => ({ k: 'alien2', m: 'slide', p: across(r, span(r, 820, 960), 0, 1.1), secs: 4 })],
    [0.5, r => ({ k: 'robin', m: 'slide', p: across(r, span(r, 200, 520), 26, 0.9), secs: 6 })], gift],
    big: [[0.3, r => { const x = span(r, 600, 1300); return { k: 'alien3', m: 'walk', p: [x, 710, 0.5, 960, 1130, 1.4, 1], secs: 14 }; }], [0.6, r => ({ k: 'mother', m: 'slide', p: across(r, 420, 30, 1), secs: 17 })]] },
  { id: 'west', name: 'The Wild North', icon: '🤠', line: 'Bandits in the windows. Mind the sheriff', tips: ["Don't hit the sheriff", 'Be quick: they duck down again', 'When the star comes up, first to hit it wins 100'], art: 'S1_mercy_west', old: 'S1_dawn_square', tint: '#ffb066', mix: [
    [5, r => { const g = pick(r, WEST); return { k: pick(r, ['bandit0', 'bandit1', 'bandit2'] as const), m: 'pop', p: [g[0], g[1], g[2]], secs: span(r, 2, 3.2) }; }],
    [0.8, r => { const g = pick(r, WEST); return { k: 'bandit3', m: 'pop', p: [g[0], g[1], g[2]], secs: 3.8 }; }],
    [1.5, r => { const g = pick(r, WEST); return { k: 'sheriff', m: 'pop', p: [g[0], g[1], g[2]], secs: 2.6 }; }],
    [1.2, r => ({ k: 'bauble', m: 'arc', p: [span(r, 400, 1520), 1100, 1.2, span(r, 400, 1520), 1120, 1.2, span(r, 620, 860)], secs: 2.6 })], gift],
    big: [[0.22, r => ({ k: 'star', m: 'pop', p: [span(r, 500, 1420), 640, 1], secs: 3.2 })], [0.55, r => ({ k: 'star', m: 'pop', p: [span(r, 500, 1420), 520, 0.85], secs: 2.8 })], [0.88, r => ({ k: 'star', m: 'pop', p: [span(r, 400, 1520), 760, 0.75], secs: 2.5 })]] },
  { id: 'pirates', name: 'Frozen Pirates', icon: '🏴‍☠️', line: 'Shoot the cannonballs out of the air', tips: ['A cannonball that lands splats everybody', 'Chests are worth 40', 'The captain takes a lot of snow'], art: 'S1_mercy_pirates', old: 'S5_thinice_shore', tint: '#6fe3e0', mix: [
    [4, r => { const g = pick(r, SHIP); return { k: pick(r, ['pirate0', 'pirate1', 'pirate2', 'pirate3'] as const), m: 'pop', p: [g[0], g[1], g[2]], secs: span(r, 2.4, 3.8) }; }],
    [2, r => ({ k: 'ball', m: 'arc', p: [span(r, 480, 1440), 620, 0.35, span(r, 420, 1500), 1060, 2.1, span(r, 160, 330)], secs: span(r, 3, 4) })],
    [0.7, r => ({ k: 'chest', m: 'pop', p: [span(r, 700, 1220), 990, 1], secs: 4 })],
    [0.8, r => ({ k: 'pirate2', m: 'slide', p: across(r, span(r, 880, 990), 0, 1.05), secs: 4.8 })],
    [0.7, r => ({ k: 'robin', m: 'slide', p: across(r, span(r, 200, 400), 26, 0.9), secs: 6 })], gift],
    big: [[0.35, () => ({ k: 'captain', m: 'pop', p: [960, 560, 0.8], secs: 9 })], [0.75, () => ({ k: 'captain', m: 'pop', p: [960, 990, 1.15], secs: 9 })]] },
  { id: 'robots', name: 'Toy Factory', icon: '🤖', line: 'The big one is waiting', tips: ['Hit the glowing part of the giant', 'It moves, so keep up', 'Shoot the parcels it throws'], art: 'S1_mercy_robots', old: 'S1_dawn_toys', tint: '#ff8f6b', mix: [
    [3, r => { const [y, s] = pick(r, BELTS); return { k: pick(r, ['robot0', 'robot1'] as const), m: 'slide', p: across(r, y, 0, s), secs: span(r, 6, 8.5) }; }],
    [1, r => { const [y, s] = pick(r, BELTS); return { k: 'robot2', m: 'slide', p: across(r, y, 0, s), secs: 8 }; }],
    [1.4, r => ({ k: 'parcel', m: 'arc', p: [span(r, 760, 1160), 560, 0.5, span(r, 380, 1540), 1060, 2, span(r, 150, 300)], secs: span(r, 3, 4) })],
    [0.5, r => ({ k: 'robin', m: 'slide', p: across(r, span(r, 180, 330), 26, 0.9), secs: 6 })], gift],
    big: [[0.3, () => ({ k: 'boss', m: 'boss', p: [960, 990, 1, 180], secs: 9999 })]] },
];
export const world = (id: string) => WORLDS.find(w => w.id === id) || WORLDS[0];
