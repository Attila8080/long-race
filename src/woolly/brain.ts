// How a computer player thinks: it tries a handful of things in its head for a second and a half, with the same rules as everybody else, and does the one
// that ended best. An elf plays like this for anyone whose phone has gone.
import { bossAt, step, type Body, type Input, type Live, type Other, type Out } from './sim';
import { ROWS, type World } from './world';
/** jump: when to press it and for how long, in seconds. dir: how hard to lean */
interface Plan { dir: number; at: number; hold: number; act?: number }
export interface Mind { plan: Plan; since: number; next: number; best: number; bestAt: number; back: number; jn: number; an: number; was: boolean; wasA: boolean }
export const mind = (): Mind => ({ plan: { dir: 0, at: 9, hold: 0 }, since: 0, next: 0, best: 0, bestAt: 0, back: 0, jn: 0, an: 0, was: false, wasA: false });
const PLANS: Plan[] = [{ dir: 1, at: 9, hold: 0 }, { dir: 1, at: 0, hold: 0.5 }, { dir: 1, at: 0, hold: 0.12 }, { dir: 1, at: 0.22, hold: 0.5 }, { dir: 0.5, at: 0, hold: 0.5 }, { dir: 0, at: 9, hold: 0 }, { dir: 0, at: 0, hold: 0.5 }, { dir: -1, at: 9, hold: 0 }, { dir: -1, at: 0, hold: 0.5 }, { dir: 0.5, at: 0.35, hold: 0.5 }, { dir: 1, at: 0.4, hold: 0.5 }];
const DT = 1 / 30, NOBODY: Other[] = [];
let got = 0, hurt = 0; const dream: Out = { take(_i, c) { got += c === 'P' ? 1.2 : 0.12; }, bump() { got += 0.5; }, item() { got += 0.6; }, stomp() { got += 0.5; }, boss() { got += 12; }, hurt(h) { hurt = h === 'pit' ? 3 : 1; }, throwIt() { /* */ }, fin() { got += 5; }, lamp() { /* */ }, noise() { /* */ } };
function press(p: Plan, q: number): boolean { return q >= p.at && q < p.at + p.hold; }
/** what it would come to. Higher is better */
function dreamOf(L: World, V: Live, b: Body, p: Plan, q0: number, t: number, goal: number): number {
  const c: Body = { ...b }, i: Input = { x: p.dir, j: false, a: false, jn: b.jn, an: b.an }; let was = b.up; got = hurt = 0; let q = q0, n = 0;
  for (; n < 56; n++) { const j = press(p, q); if (j && !was) i.jn++; i.j = j || (c.pw === 'robin' && c.vy > 0 && !c.g && p.hold > 0); was = j; step(L, V, c, i, t + n * DT, DT, dream, NOBODY); q += DT; if (hurt) break; if (c.fin) break; if (n > 26 && c.g) break; }
  if (hurt > 1) return -60 + n * 0.3; const far = goal >= 0 ? -Math.abs(goal - c.x) : c.x - b.x, tail = !c.g && c.vy > 8 && c.y > ROWS - 2.2 && !hurt ? -25 : 0;
  return (far * 26) / Math.max(26, n) + Math.min(3, got) + got * 0.1 + tail - (hurt ? (b.pw ? 6 : 22) : 0) + (c.g ? 0.8 : 0) + (ROWS - c.y) * 0.06;
}
/** level: 0 dawdles and slips up, 2 is very good. dice: its luck, 0 to 1 */
export function think(L: World, V: Live, b: Body, m: Mind, t: number, level: number, dice: () => number): Input {
  if (t >= m.next || t < m.since) {
    if (b.x > m.best + 0.8 || t < m.bestAt) { m.best = b.x; m.bestAt = t; } if (t - m.bestAt > 3.5) { m.back = t + 0.5 + dice() * 1.4; m.bestAt = t; m.best = b.x; }
    let goal = -1; if (L.boss && V.boss && V.boss.hp > 0 && b.x > L.boss[0] - 2) { const s = bossAt(L, V.boss, t); goal = s.k === 'sit' || s.k === 'dive' ? s.x : (L.boss[0] + L.boss[1]) / 2; }
    let top = -1e9, pick = PLANS[0]; const busy = !b.g && m.plan.hold > 0 && t - m.since < m.plan.at + m.plan.hold;
    if (busy) { top = dreamOf(L, V, b, m.plan, t - m.since, t, goal) + 0.6; pick = m.plan; }
    for (const p of PLANS) { if (!b.g && !(b.pw === 'deer' && b.air) && p.hold && p.at < 0.2) { if (b.pw !== 'robin') continue; } let k = dreamOf(L, V, b, p, 0, t, goal); if (t < m.back) k -= p.dir * 6; k += (dice() - 0.5) * [5, 1.6, 0.2][level]; if (k > top) { top = k; pick = p; } }
    if (pick !== m.plan || (pick.hold && !busy && t - m.since >= pick.at + pick.hold)) { // the same jump may be wanted again
      m.plan = pick; m.since = t; } m.next = t + [0.3, 0.2, 0.13][level] + dice() * 0.05;
    if (b.pw === 'snow') { let near = false; for (const f of L.foes) if (Math.abs(f.x - b.x) < 8 && f.x > b.x && Math.abs(f.y - b.y) < 2) near = true; if (near && dice() < 0.35) m.an++; } else if (b.pw === 'pud' && !b.g && dice() < 0.02) m.an++;
    if (b.bub >= 0 && t - b.bub > 1.2 + dice()) m.jn++;
  }
  const q = t - m.since, j = press(m.plan, q); if (j && !m.was) m.jn++; m.was = j; return { x: m.plan.dir * [0.86, 0.95, 1][level], j: j || (b.pw === 'robin' && b.vy > 0 && m.plan.hold > 0 && !b.g), a: false, jn: m.jn, an: m.an };
}
