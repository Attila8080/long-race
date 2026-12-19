// The world map for The Long Race: the Dec 16 game's routes (src/game/board.ts), with an extra plain space
// between every two neighbours so a race lasts long enough for a 15 to 45 minute game, plus distances.
import { buildBoard, distancesFrom, CITY_INFO, W, H, wraps, project, type Board } from '../game/board';

function densify(b: Board): Board {
  const spaces = b.spaces.map(x => ({ ...x })), adj = b.adj.map(a => a.slice());
  const unlink = (a: number, c: number) => { adj[a] = adj[a].filter(x => x !== c); adj[c] = adj[c].filter(x => x !== a); };
  for (let a = 0; a < b.spaces.length; a++) for (const c of b.adj[a]) {
    if (c < a) continue;
    const A = b.spaces[a], C = b.spaces[c];
    let cx = C.x; if (Math.abs(cx - A.x) > W / 2) cx += A.x > cx ? W : -W; // across the Pacific
    const id = spaces.length;
    spaces.push({ id, kind: 'plain', x: Math.round((((A.x + cx) / 2) % W + W) % W), y: Math.round((A.y + C.y) / 2) });
    adj.push([a, c]);
    unlink(a, c); adj[a].push(id); adj[c].push(id);
  }
  return { ...b, spaces, adj };
}
export const board = densify(buildBoard());
const DIST: number[][] = board.spaces.map(s => distancesFrom(board, s.id));
export const dist = (a: number, b: number) => DIST[a][b];

/** shortest way from a space through all the given cities (any order) and home */
export function tourLength(from: number, cities: string[]): number {
  const nodes = cities.map(c => board.cities[c]);
  let best = Infinity;
  const perm = (cur: number, left: number[], acc: number) => {
    if (acc >= best) return;
    if (!left.length) { best = Math.min(best, acc + dist(cur, board.pole)); return; }
    for (let i = 0; i < left.length; i++) perm(left[i], left.filter((_, j) => j !== i), acc + dist(cur, left[i]));
  };
  perm(from, nodes, 0);
  return best;
}
export { CITY_INFO, W, H, wraps, project };
