// The computer runners: they look a little way ahead and press what a person would. The same look ahead gives a helping hand to whoever wants one.
import { DT, FEEL, HP, R, mangle, spikes, whereIs, type Input, type Runner } from './sim';
import { along, cellOf, type Zone } from './track';

export interface Mind { jn: number; rn: number; hold: number; roll: number; back: number; nap: number; seed: number }
export const mind = (seed = 1): Mind => ({ jn: 0, rn: 0, hold: 0, roll: 0, back: 0, nap: 0, seed });
const dice = (m: Mind) => (m.seed = (m.seed * 16807) % 2147483647) / 2147483647;

/** where a jump comes down, near enough: is there ground there? A long one or a short one, whichever lands */
export function hop(z: Zone, r: Runner): number { const ok = (steps: number) => { const x = r.x + Math.cos(r.a) * r.g * steps; return z.tracks.some(t => t.solid && x > t.x[0] + 30 && x < t.x[t.x.length - 1] - 40); }; return ok(58) ? 30 : ok(34) ? 3 : 30; }
/** is there something ahead worth jumping? */
export function danger(z: Zone, r: Runner, n: number, slack = 1): boolean {
  if (r.tr < 0) return false; const t = z.tracks[r.tr], v = Math.abs(r.g), f = r.g < 0 ? -1 : 1, see = v * 11 * slack + 60;
  if (t.loop[along(t, r.s).i]) return false;
  // walls and pits
  for (let d = 30; d <= see + 60; d += 26) { const s = r.s + f * d; if (s < 0 || s > t.len) { const e = along(t, s < 0 ? 0 : t.len); return !t.solid ? false : e.a > -0.3; } }
  const i0 = along(t, r.s).i; for (let k = i0; k > 0 && k < t.d.length && Math.abs(t.d[k] - r.s) < see + 30; k += f) { if (t.sharp[k] === 1 && (t.d[k] - r.s) * f > 0) { return v < 14 || Math.abs(t.d[k] - r.s) < see; } if (t.sharp[k] === -1 && t.solid && (t.d[k] - r.s) * f > 0 && Math.abs(t.d[k] - r.s) < v * 2.5 + 34) { const j = k + (f > 0 ? 1 : -1); if (j <= 0 || j >= t.y.length) return true; const drop = t.y[j] - t.y[k]; if (drop > 1300) return Math.abs(along(t, t.d[k] - f * 4).a) < 0.3; } }
  for (let c = cellOf(r.x); Math.abs(c - cellOf(r.x)) < 2; c += f) for (const k of z.near.get(c) || []) {
    const q = z.things[k]; if (r.got[k] !== undefined) continue; const p = whereIs(q, n + 8), dx = (p.x - r.x) * f; if (dx < 0 || dx > see + 40 || Math.abs(p.y - r.y) > 200) continue;
    if (q.k === 'spike' && dx < see - 10 + q.p / 2 && spikes(q, n + 12) + spikes(q, n + 24) > 0) return true; if (q.k === 'pin' && dx < see) return true; if ((q.k === 'walk' || (q.k === 'fly' && p.y - r.y > -60)) && !r.ball && dx < see) return true; if (q.k === 'crate' && !r.ball && v < 21 && dx < see) return true;
  }
  return false;
}
export function think(z: Zone, r: Runner, m: Mind, n: number, level: number): Input {
  const out: Input = { x: 1, j: false, r: false, jn: m.jn, rn: m.rn }; if (r.fin || r.lost || r.gun) return out;
  const press = (hold: number) => { m.jn++; m.hold = hold; };
  if (r.boss && r.hp > 0) { const p = mangle(z, r, n + 14), dx = p.x - r.x; out.x = Math.abs(dx) < 50 ? 0 : dx > 0 ? 1 : -1; if (r.tr >= 0 && Math.abs(dx) < 170 && r.y - p.y < 380 && n - r.hitAt > 40 && dice(m) < [0.05, 0.12, 0.3][level]) press(26); }
  else {
    if (m.nap > 0) { m.nap--; out.x = 0; } else if (dice(m) < [0.0035, 0.0012, 0.0002][level]) m.nap = 12 + Math.floor(dice(m) * 26);
    if (r.still > 24 && r.tr >= 0 && !m.back && m.roll <= 0 && m.hold <= 0) { if (dice(m) < 0.5) press(30); else { m.back = 0; m.roll = 34; m.rn++; } }
    if (m.back > 0) { m.back--; out.x = -1; }
    else if (r.tr >= 0 && m.hold <= 0 && m.roll <= 0 && danger(z, r, n, [0.75, 1, 1.05][level]) && dice(m) < [0.55, 0.8, 0.97][level]) press(level ? hop(z, r) : 30);
    else if (level > 0 && r.tr >= 0 && !r.ball && m.roll <= 0 && r.a > 0.32 && r.g > 8 && dice(m) < 0.1 * level) { m.rn++; m.roll = 3; }
    // a run that has died on a slope: go back a bit and take it at a dash
    if (r.tr >= 0 && r.lock > 0 && r.g < 0 && Math.abs(r.a) > 0.7) m.nap = 20;
  }
  if (m.hold > 0) { m.hold--; out.j = true; } if (m.roll > 0) { m.roll--; out.r = true; if (r.wind >= 0) out.x = 0; }
  out.jn = m.jn; out.rn = m.rn; return out;
}
export { DT, FEEL, HP, R };
