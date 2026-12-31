// The computer players. A hunter keeps one guess about the town, how likely somebody is to be in each place, and makes it only from what every
// screen was told: tips, cameras, footprints, missing money and empty rooms. A hider sees what a hider's phone shows. Neither ever looks at the answer.
import { AT, FAR, GATES, N, NEXT, PLACES, ROADS, SPOTS, SQUARE, lights, reach, road } from './town';
import type { Body, Night } from './engine';

/** a computer in the middle of a search */
export interface Mind { lv: number; /** the hiding places in the order it will try them */ order: number[]; k: number; since: number; tried: number[]; ear: number; /** how much of its breath it dares to use, and how slow it is */ nerve: number; slow: number; litAt: number; off: number }
const rand = (a: number, b: number) => a + Math.random() * (b - a), any = <X>(l: X[]) => l[Math.floor(Math.random() * l.length)];
/** one of these, the better ones more often. cold: how strictly the best one */
function lean(l: { x: number; w: number }[], cold: number) { const top = Math.max(...l.map(o => o.w)), ws = l.map(o => Math.exp((o.w - top) * cold)); let r = Math.random() * ws.reduce((a, b) => a + b, 0); for (let i = 0; i < l.length; i++) { r -= ws[i]; if (r <= 0) return l[i].x; } return l[l.length - 1].x; }
const norm = (b: number[], n: number) => { const t = b.reduce((a, x) => a + x, 0) || 1; return b.map(x => (x * n) / t); };

// ---------- what the hunters think ----------
export const dawnBelief = (n: number) => norm(PLACES.map((_, i) => (i === SQUARE ? 0 : 1)), n);
const free = (q: Night) => q.role.filter((r, i) => r === 0 && !q.away[i]).length;
/** an hour goes by: people stay, or walk one road */
const drift = (b: number[]) => { const out = Array(N).fill(0); b.forEach((x, p) => { out[p] += x * 0.2; NEXT[p].forEach(n => { out[n] += (x * 0.8) / NEXT[p].length; }); }); return out; };
export function heard(q: Night) {
  let b = q.hour ? drift(q.belief) : q.belief.slice(); const n = free(q);
  for (const c of q.clues) { if (c.k === 'seen') b[c.a] += 0.75; else if (c.k === 'cam') ROADS[c.a].forEach(p => { b[p] += 0.45; }); else if (c.k === 'prints') { b[c.b] += 1; b[c.a] *= 0.5; } else if (c.k === 'warm') NEXT[c.a].forEach(p => { b[p] += 0.12; }); } q.belief = norm(b, n);
}
export function emptied(q: Night) {
  const b = q.belief.slice(), H = q.role.map((r, i) => (r === 1 && q.out[i] !== q.hour ? q.at[i] : -1)); PLACES.forEach((_, p) => { const k = H.filter(x => x === p).length; if (k) b[p] *= Math.pow(0.45, k); }); for (const c of q.clues) if (c.k === 'gone') b[c.a] += 0.9; q.belief = norm(b, Math.max(0.01, free(q)));
}
/** where a hunter drives */
export function search(q: Night, i: number, lv: number): number {
  const last = q.hour === q.hours - 1, near = q.hour >= q.hours - 2; let b = q.hour ? drift(q.belief) : q.belief.slice(); if (near) b = b.map((x, p) => x * (q.told ? (p === q.gate ? (last ? 5 : 2) : 1) : GATES.includes(p) ? (last ? 2.2 : 1.4) : 1));
  const top = Math.max(...b, 0.01), mates = q.role.map((r, j) => (r === 1 && j !== i ? q.pick[j] : -1)); return lean(reach(q.at[i]).map(p => ({ x: p, w: b[p] / top - 0.35 * mates.filter(m => m === p).length })), [3, 6, 10][lv]);
}

// ---------- what a hider does ----------
export function flee(q: Night, i: number, lv: number): number {
  const at = q.at[i], left = q.hours - 1 - q.hour, H = q.role.map((r, j) => (r === 1 ? q.at[j] : -1)).filter(p => p >= 0), gate = q.hour >= 3 ? q.gate : -1, l = at < 0 ? PLACES.map((_, p) => p).filter(p => p !== SQUARE) : [at, ...NEXT[at]];
  return lean(l.map(p => {
    let w = 0; H.forEach(h => { if (FAR[h][p] <= 2) w -= 2.2 / Math.sqrt(reach(h).length); }); if (p === at && at >= 0) w -= 0.75 + q.stay[i] * 0.5; if (at >= 0 && p !== at && q.cams.includes(road(at, p))) w -= 0.35; if (q.old.some(c => (c.k === 'seen' && c.a === p) || (c.k === 'prints' && c.b === p))) w -= 0.3;
    if (q.bags.some(b => !b.taken && b.p === p)) w += [0.15, 0.45, 0.35][lv]; if (gate >= 0) { const far = FAR[p][gate]; if (far > left) w -= 1.1; else if (left === 0 && far === 0) w += q.told ? 0.2 : 1; else if (left && far === 0) w -= 0.25; } return { x: p, w };
  }), [2.5, 4, 6][lv]);
}
export function crouch(q: Night, i: number, lv: number): number { const g = q.bags.filter(b => !b.taken && b.p === q.pick[i])[0]; if (g && Math.random() < [0.25, 0.6, 0.45][lv]) return g.k; return Math.floor(Math.random() * SPOTS); }
/** ring in a sighting of somebody who isn't there */
export function fib(q: Night, i: number, lv: number): number { if (!q.hour || Math.random() > [0.08, 0.2, 0.35][lv]) return -1; const l = PLACES.map((_, p) => p).filter(p => FAR[q.pick[i]][p] >= 2); return l.length ? any(l) : -1; }

// ---------- inside, in the dark ----------
export function mind(q: Night, i: number, lv: number): Mind {
  const g = q.bags.filter(b => !b.taken && b.p === q.at[i])[0], order = [0, 1, 2, 3].map(k => ({ k, w: Math.random() + (g && g.k === k ? 0.55 : 0) })).sort((a, b) => b.w - a.w).map(x => x.k); return { lv, order, k: 0, since: 0.4, tried: [], ear: 0, nerve: [rand(0.35, 0.85), rand(0.6, 1), rand(0.85, 1)][lv], slow: [rand(0.3, 0.8), rand(0.2, 0.5), rand(0.1, 0.3)][lv], litAt: -1, off: 0 };
}
/** a hunter's hand. The number of the door it opens, or -1 */
export function torch(q: Night, i: number, t: number, dt: number): number {
  const b = q.bodies[i], m = b.bot!, shut = (k: number) => !q.opens.some(o => o.p === q.at[i] && o.k === k), here = q.puffs.filter(x => x.p === q.at[i] && shut(x.k)), last = here[here.length - 1];
  if (last && t > last.t + 0.5 + m.slow) return last.k; const k = m.order[m.k], [x, y] = AT[k], sp = Math.min(1, dt * 3.4), dwell = [3, 5, 7.3][m.lv];
  b.x += (x + Math.sin(t * 1.7 + i) * 0.03 - b.x) * sp; b.y += (y + Math.cos(t * 1.3 + i) * 0.03 - b.y) * sp;
  if (!lights(b.x, b.y, k)) m.since = t; if (t - m.since > dwell) { m.tried.push(k); m.k = (m.k + 1) % SPOTS; m.since = t; }
  if (t > (b.doors > 1 ? 9.5 : 13.2)) { const left = m.order.filter(shut), rest = left.filter(z => !m.tried.includes(z)); return m.lv === 0 ? any(left) : (rest.length ? rest : left)[0]; } return -1;
}
/** a hider's thumb: down while the light is on them, for as long as they dare */
export function breath(b: Body, lit: boolean, t: number): boolean {
  const m = b.bot!; if (lit) { if (m.litAt < 0) m.litAt = t; m.off = t; } else if (m.litAt >= 0 && t > m.off + 0.4) m.litAt = -1; if (m.litAt < 0 || t < m.litAt + m.slow) return false; return b.air > 1 - m.nerve;
}
