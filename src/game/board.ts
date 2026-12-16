// The Earth era board: a small graph of spaces over a stylised night map of the world.
// The engine knows only nodes, edges and space types; this file is the "data pack" for the era.
// Positions are given in longitude/latitude and projected onto a 1920x1080 board, centred on the
// Atlantic so the race wraps around the Pacific (off the right edge, back in on the left).

export type SpaceKind = 'pole' | 'city' | 'plain' | 'present' | 'event' | 'storm' | 'aurora' | 'question' | 'ai';

export interface Space { id: number; kind: SpaceKind; x: number; y: number; name?: string; city?: string; link?: number }
export interface Board { spaces: Space[]; adj: number[][]; pole: number; cities: Record<string, number>; continents: [number, number][][] }

export const W = 1920, H = 1080;
const CENTRE_LON = 10;
export function project(lon: number, lat: number): [number, number] {
  const x = (((lon - CENTRE_LON + 180) % 360) + 360) % 360 / 360 * W;
  const y = 150 + (75 - lat) / 125 * 900;
  return [Math.round(x), Math.round(y)];
}

export const CITY_INFO: Record<string, { name: string; lon: number; lat: number; region: string }> = {
  reykjavik: { name: 'Reykjavik', lon: -21.9, lat: 64.1, region: 'north' },
  london: { name: 'London', lon: -0.1, lat: 51.5, region: 'europe' },
  paris: { name: 'Paris', lon: 7, lat: 45.5, region: 'europe' },
  cairo: { name: 'Cairo', lon: 31.2, lat: 30.0, region: 'africa' },
  nairobi: { name: 'Nairobi', lon: 36.8, lat: -1.3, region: 'africa' },
  mumbai: { name: 'Mumbai', lon: 72.9, lat: 19.1, region: 'asia' },
  beijing: { name: 'Beijing', lon: 116.4, lat: 39.9, region: 'asia' },
  tokyo: { name: 'Tokyo', lon: 139.7, lat: 35.7, region: 'asia' },
  sydney: { name: 'Sydney', lon: 151.2, lat: -33.9, region: 'oceania' },
  mexico: { name: 'Mexico City', lon: -99.1, lat: 19.4, region: 'americas' },
  rio: { name: 'Rio de Janeiro', lon: -43.2, lat: -22.9, region: 'americas' },
  newyork: { name: 'New York', lon: -74.0, lat: 40.7, region: 'americas' },
};

type P = [number, number, SpaceKind]; // lon, lat, kind of an in-between space

// Routes between named stops ('pole' or a city key), with the spaces in between.
const ROUTES: [string, string, P[]][] = [
  // spokes from the North Pole workshop
  ['pole', 'reykjavik', [[-6, 80, 'plain'], [-12, 73, 'ai']]],
  ['pole', 'beijing', [[62, 76, 'plain'], [85, 68, 'event'], [100, 58, 'storm'], [110, 48, 'plain']]],
  ['pole', 'newyork', [[-36, 73, 'plain'], [-52, 66, 'present'], [-66, 56, 'event'], [-72, 48, 'plain']]],
  // the round-the-world ring, heading east
  ['reykjavik', 'london', [[-15, 60, 'question'], [-7, 55, 'plain']]],
  ['london', 'paris', [[1, 49, 'present']]],
  ['paris', 'cairo', [[12, 43, 'event'], [20, 38, 'plain'], [26, 33, 'storm']]],
  ['cairo', 'nairobi', [[33, 20, 'present'], [35, 9, 'plain']]],
  ['cairo', 'mumbai', [[46, 25, 'aurora'], [60, 21, 'event']]],
  ['nairobi', 'mumbai', [[47, 4, 'ai'], [58, 10, 'plain'], [66, 15, 'question']]],
  ['mumbai', 'beijing', [[82, 25, 'present'], [95, 32, 'storm'], [106, 37, 'plain']]],
  ['beijing', 'tokyo', [[124, 40, 'event'], [132, 38, 'plain']]],
  ['tokyo', 'sydney', [[146, 22, 'ai'], [150, 6, 'storm'], [153, -12, 'present'], [155, -24, 'plain']]],
  ['sydney', 'mexico', [[168, -24, 'event'], [-176, -12, 'aurora'], [-150, -2, 'plain'], [-128, 8, 'storm'], [-112, 15, 'question']]],
  ['mexico', 'newyork', [[-92, 27, 'present'], [-82, 34, 'plain']]],
  ['newyork', 'reykjavik', [[-60, 45, 'event'], [-45, 52, 'storm'], [-32, 59, 'plain']]],
  // the southern loop
  ['nairobi', 'rio', [[25, -12, 'event'], [10, -20, 'plain'], [-8, -24, 'storm'], [-25, -25, 'present']]],
  ['rio', 'mexico', [[-55, -10, 'ai'], [-66, 0, 'plain'], [-78, 8, 'event'], [-90, 14, 'question']]],
];

// aurora shortcuts: the two aurora spaces are linked (landing on one flies you to the other)
// plus a third pair placed on the ring below
const AURORA_PAIRS: [number, number][] = [];

export function buildBoard(): Board {
  const spaces: Space[] = [];
  const adj: number[][] = [];
  const add = (s: Omit<Space, 'id'>) => { const id = spaces.length; spaces.push({ id, ...s }); adj.push([]); return id; };
  const link = (a: number, b: number) => { if (!adj[a].includes(b)) adj[a].push(b); if (!adj[b].includes(a)) adj[b].push(a); };
  const pole = add({ kind: 'pole', x: 960, y: 58, name: 'North Pole' });
  const cities: Record<string, number> = {};
  for (const [k, c] of Object.entries(CITY_INFO)) { const [x, y] = project(c.lon, c.lat); cities[k] = add({ kind: 'city', x, y, name: c.name, city: k }); }
  const stop = (k: string) => (k === 'pole' ? pole : cities[k]);
  const auroras: number[] = [];
  for (const [a, b, mids] of ROUTES) {
    let prev = stop(a);
    for (const [lon, lat, kind] of mids) {
      const [x, y] = project(lon, lat);
      const id = add({ kind, x, y });
      if (kind === 'aurora') auroras.push(id);
      link(prev, id); prev = id;
    }
    link(prev, stop(b));
  }
  // pair aurora spaces up in order
  for (let i = 0; i + 1 < auroras.length; i += 2) { spaces[auroras[i]].link = auroras[i + 1]; spaces[auroras[i + 1]].link = auroras[i]; AURORA_PAIRS.push([auroras[i], auroras[i + 1]]); }
  return { spaces, adj, pole, cities, continents: CONTINENTS.map(poly => poly.map(([lon, lat]) => project(lon, lat))) };
}

// Is the edge a->b one that wraps around the Pacific (drawn off one side and in on the other)?
export function wraps(b: Board, a: number, c: number) { return Math.abs(b.spaces[a].x - b.spaces[c].x) > W / 2; }

// Distances from one space to all others (breadth first)
export function distancesFrom(b: Board, from: number): number[] {
  const d = new Array(b.spaces.length).fill(Infinity); d[from] = 0;
  const q = [from];
  while (q.length) { const n = q.shift()!; for (const m of b.adj[n]) if (d[m] === Infinity) { d[m] = d[n] + 1; q.push(m); } }
  return d;
}

// Rough, hand-placed coastlines (longitude, latitude). Placeholder until the painted board (B1) arrives.
const CONTINENTS: [number, number][][] = [
  // North America
  [[-168, 66], [-156, 71], [-140, 70], [-125, 70], [-110, 73], [-95, 72], [-85, 70], [-80, 63], [-92, 58], [-82, 52], [-78, 58], [-70, 61], [-62, 58], [-55, 52], [-60, 46], [-67, 45], [-70, 42], [-75, 38], [-76, 35], [-81, 31], [-80, 26], [-82, 29], [-90, 30], [-97, 27], [-97, 22], [-90, 21], [-87, 21], [-88, 16], [-83, 10], [-79, 9], [-80, 7], [-85, 10], [-92, 15], [-105, 20], [-110, 24], [-112, 30], [-117, 33], [-121, 36], [-124, 40], [-124, 48], [-130, 55], [-140, 60], [-150, 60], [-160, 58], [-165, 62]],
  // South America
  [[-80, 8], [-75, 11], [-62, 11], [-52, 5], [-50, 0], [-44, -2], [-35, -6], [-38, -13], [-41, -22], [-48, -27], [-53, -34], [-58, -38], [-65, -41], [-66, -47], [-69, -52], [-74, -52], [-73, -43], [-72, -30], [-71, -18], [-76, -14], [-81, -6], [-80, 0], [-78, 5]],
  // Greenland
  [[-55, 82], [-30, 83], [-20, 78], [-20, 70], [-30, 68], [-43, 60], [-50, 64], [-55, 70], [-60, 76], [-70, 78]],
  // Iceland
  [[-24, 65], [-14, 64.5], [-13, 66], [-22, 66.5]],
  // Africa
  [[-17, 21], [-16, 15], [-12, 8], [-5, 5], [5, 5], [9, 4], [10, 0], [13, -8], [12, -17], [15, -27], [18, -34], [25, -34], [32, -28], [35, -23], [40, -15], [40, -8], [39, -3], [43, 0], [51, 11], [44, 11], [38, 18], [33, 28], [30, 31], [20, 32], [10, 37], [0, 36], [-6, 35], [-10, 30], [-15, 26]],
  // Madagascar
  [[44, -16], [50, -15], [47, -25], [44, -22]],
  // Eurasia
  [[-9, 37], [-9, 43], [-2, 44], [-4, 48], [2, 51], [8, 54], [10, 57], [5, 58], [5, 62], [14, 67], [20, 70], [30, 70], [40, 67], [45, 68], [60, 69], [70, 73], [80, 73], [100, 77], [110, 75], [130, 72], [140, 72], [160, 70], [180, 68], [189, 66], [180, 64], [165, 60], [160, 55], [155, 58], [140, 55], [135, 44], [129, 35], [127, 38], [122, 40], [122, 32], [119, 25], [110, 20], [107, 10], [103, 2], [100, 7], [98, 15], [94, 17], [90, 22], [85, 20], [80, 15], [78, 8], [73, 18], [70, 22], [66, 25], [57, 25], [57, 22], [52, 17], [45, 13], [43, 15], [35, 29], [34, 32], [36, 36], [28, 37], [26, 41], [23, 38], [19, 41], [13, 45], [15, 40], [9, 44], [3, 43], [-1, 37], [-6, 36]],
  // Great Britain
  [[-6, 50], [2, 51], [1, 53], [-2, 56], [-3, 58.5], [-6, 58], [-5, 54]],
  // Japan
  [[130, 31], [135, 34], [140, 35], [142, 39], [141, 43], [145, 44], [141, 45], [139, 42], [140, 40], [136, 37], [132, 35]],
  // Indonesia (two blobs)
  [[95, 5], [106, -6], [115, -8], [106, -3], [99, 2]],
  [[109, 1], [117, 6], [119, 0], [116, -4], [110, -3]],
  // Australia
  [[114, -22], [122, -17], [130, -12], [137, -12], [136, -15], [141, -11], [146, -18], [153, -26], [151, -34], [147, -38], [140, -38], [135, -34], [129, -32], [115, -34], [114, -28]],
  // New Zealand
  [[172, -35], [178, -38], [174, -41], [167, -46], [171, -44]],
];
