// How a woolly jumper runs, jumps, bounces and gets hurt. The same code runs on the TV, on a phone with no TV, and in a computer player's head
// when it wonders what would happen next. No DOM, and nothing here decides anything by chance.
import { POWERS, ROWS, cell, foeAt, idx, liftAt, present, solid, type Power, type World } from './world';

/** what changes in a world while it is played. Numbers are seconds on the world's clock */
export interface Live { taken: Record<number, 1>; /** presents bumped and blocks broken, and when */ open: Record<number, number>; /** a jumper lying on top of its present */ item: Record<number, 1>; dead: Record<number, number>; balls: Ball[]; boss: Boss | null }
export interface Ball { n: number; x: number; y: number; d: number; t: number; by: string }
export interface Boss { t: number; hp: number; most: number; hit: number }
export interface Input { x: number; j: boolean; a: boolean; /** how often each has been pressed */ jn: number; an: number }
export interface Body {
  x: number; y: number; vx: number; vy: number; f: number; g: boolean; /** time since it stood on something, and since jump was pressed */ co: number; jb: number; jn: number; an: number; up: boolean; air: number; pw: Power | ''; inv: number; tw: number; slam: boolean; lift: number;
  /** in a bubble since, or -1 */ bub: number; sx: number; sy: number; /** seconds on the clock when it got home, or 0 */ fin: number; run: number; cool: number; still: number;
}
/** what a step brought about. The one who is stepping decides what to believe */
export interface Out { take(i: number, c: string): void; bump(i: number, c: string): void; item(i: number, p: Power): void; stomp(i: number): void; boss(): void; hurt(how: 'foe' | 'pit'): void; throwIt(): void; fin(): void; lamp(i: number): void; noise(k: 'jump' | 'land' | 'twirl' | 'spring' | 'slam' | 'pop' | 'head' | 'air'): void }
export interface Other { x: number; y: number; vy: number; ok: boolean }

export const RUN = 8.4, WALK = 4.2, JUMP = 15.8, FALL = 17, HALF = 0.34, TALL = 1.05;
const G_UP = 30, G_DOWN = 54, G_CUT = 86;
export const live = (): Live => ({ taken: {}, open: {}, item: {}, dead: {}, balls: [], boss: null });
export const body = (x: number, y: number): Body => ({ x, y, vx: 0, vy: 0, f: 1, g: true, co: 0, jb: 9, jn: 0, an: 0, up: false, air: 0, pw: '', inv: 0, tw: -9, slam: false, lift: -1, bub: -1, sx: x, sy: y, fin: 0, run: 0, cool: 0, still: 0 });
export const REFILL = 7;
/** what is in a square just now */
export function now(L: World, V: Live, x: number, y: number) {
  const c = cell(L, x, y); if (c === ' ' || c === '#' || c === '=') return c; const i = idx(L, x, y);
  if (c === 'o' || c === 'P') return V.taken[i] ? ' ' : c; if (c === 'X') return V.open[i] !== undefined ? ' ' : c; if (c === 'G') return V.boss && V.boss.hp <= 0 ? ' ' : c; return c;
}
export const full = (V: Live, i: number, c: string, t: number) => V.open[i] === undefined || (c !== 'B' && !V.item[i] && t - V.open[i] > REFILL);

// ---------- the moth ----------
const ROUND = 7.6;
/** where she is, what she is doing, and the pins she has dropped */
export function bossAt(L: World, b: Boss, t: number): { x: number; y: number; k: 'fly' | 'dive' | 'sit' | 'rise' | 'gone'; pins: [number, number][] } {
  const [x0, x1, fl] = L.boss!, mid = (x0 + x1) / 2, q = Math.max(0, t - b.t), top = fl - 4.4; if (b.hp <= 0) return { x: mid, y: fl - 6 - q * 4, k: 'gone', pins: [] };
  const n = Math.floor(q / ROUND), r = q - n * ROUND, wide = 9.5, fx = (s: number) => mid + Math.sin(s * 1.15 + n * 2 + (b.most - b.hp) * 1.3) * wide, land = fx(4.1), pins: [number, number][] = [];
  for (let k = 0; k < 3 + (b.most - b.hp > b.most / 2 ? 1 : 0); k++) { const s = 1 + k * 0.85, d = r - s; if (d > 0) { const y = top + 1 + d * 2 + 7 * d * d; if (y < fl) pins.push([fx(s), y]); } }
  if (r < 4.1) return { x: fx(r), y: top + Math.sin(r * 4) * 0.6, k: 'fly', pins }; if (r < 5) { const d = (r - 4.1) / 0.9; return { x: land, y: top + (fl - top) * d * d, k: 'dive', pins }; } if (r < 7) return { x: land, y: fl, k: 'sit', pins };
  return { x: land + (fx(0) - land) * ((r - 7) / 0.6) * 0.3, y: fl - (fl - top) * ((r - 7) / 0.6), k: 'rise', pins };
}

// ---------- one step ----------
const hits = (V: World, W: Live, x: number, y: number) => { const c = now(V, W, x, y); return c !== ' ' && solid(c); };
/** is there room for someone here? */
export function room(L: World, V: Live, x: number, y: number) { for (let q = Math.floor(x - HALF); q <= Math.floor(x + HALF); q++) for (let r = Math.floor(y - TALL); r <= Math.floor(y - 0.01); r++) if (hits(L, V, q, r)) return false; return true; }

export function step(L: World, V: Live, b: Body, i: Input, t: number, dt: number, o: Out, others: Other[], gentle = false, cam = -1) {
  const pj = i.jn !== b.jn, pa = i.an !== b.an; b.jn = i.jn; b.an = i.an;
  if (b.fin) { b.vx *= 0.9; b.vy += G_DOWN * dt; b.x += b.vx * dt; b.y += b.vy * dt; const f = floor(L, V, b); if (f >= 0) { b.y = f; b.vy = 0; b.g = true; } return; }
  if (b.bub >= 0) { // floating home. Jump pops it, once there is room below
    const q = t - b.bub; b.vx += ((i.x * 6.5) - b.vx) * Math.min(1, dt * 4); let hx = b.sx, hy = Math.min(b.sy - 3, 8); if (cam >= 0) { hx = Math.max(cam + 5, Math.min(cam + 18, b.x)); } if (Math.abs(i.x) < 0.2 || q < 0.8) b.vx = (hx - b.x) * 2.2; if (cam >= 0) { if (b.x < cam + 1.5) b.vx = Math.max(b.vx, 9); if (b.x > cam + 25) b.vx = Math.min(b.vx, -4); }
    b.x = Math.max(1, Math.min(L.w - 2, b.x + Math.max(-16, Math.min(16, b.vx)) * dt)); hy = Math.max(3, Math.min(8, hy)); b.y += (hy + Math.sin(t * 2.4) * 0.5 - b.y) * Math.min(1, dt * 2.6); b.vy = 0; b.g = false; b.f = b.vx < -0.3 ? -1 : b.vx > 0.3 ? 1 : b.f;
    const pal = q > 1 && others.some(p => p.ok && Math.abs(p.x - b.x) < 0.95 && Math.abs(p.y - b.y) < 1.2); if (((pj && q > 0.7) || pal || q > 9) && room(L, V, b.x, b.y)) { b.bub = -1; b.inv = t + 2; b.vy = -7; b.vx = 0; b.air = 1; b.jb = 9; b.up = false; o.noise('pop'); } return;
  }
  // along
  const under = b.g ? ground(L, V, b) : '', ice = under === 'i', want = Math.abs(i.x) < 0.15 ? 0 : Math.max(-1, Math.min(1, i.x)) * RUN * (b.slam ? 0.2 : 1), acc = b.g ? (ice ? 13 : want ? 58 : 70) : want ? 44 : 16, belt = under === '>' ? 2.6 : under === '<' ? -2.6 : 0;
  b.vx += Math.max(-acc * dt, Math.min(acc * dt, want - b.vx)); if (want) b.f = want > 0 ? 1 : -1; b.run += Math.abs(b.vx) * dt; b.cool -= dt;
  // up and down
  b.co = b.g ? 0 : b.co + dt; b.jb = pj ? 0 : b.jb + dt; if (b.g) { b.air = b.pw === 'deer' ? 1 : 0; b.slam = false; }
  if (b.jb < 0.13 && b.co < 0.1) { b.vy = -JUMP; b.g = false; b.co = 9; b.jb = 9; b.up = true; b.lift = -1; o.noise('jump'); }
  else if (pj && !b.g && b.pw === 'deer' && b.air > 0) { b.air--; b.vy = -JUMP * 0.92; b.jb = 9; b.up = true; b.slam = false; o.noise('air'); }
  if (pa) {
    if (b.pw === 'snow') { if (b.cool <= 0) { b.cool = 0.3; o.throwIt(); } } else if (b.pw === 'pud' && !b.g) { if (!b.slam) { b.slam = true; b.vy = -4; o.noise('twirl'); } } else if (t - b.tw > 0.6) { b.tw = t; if (!b.g) b.vy = Math.min(b.vy, -3.5); o.noise('twirl'); }
  }
  if (!i.j) b.up = false; const grav = b.slam ? 95 : b.vy < 0 ? (b.up ? G_UP : G_CUT) : G_DOWN, v0 = b.vy; let most = b.slam ? 24 : FALL; if (b.pw === 'robin' && i.j && b.vy > 0 && !b.slam) most = 3.2; else if (t - b.tw < 0.35 && !b.slam) most = 5;
  b.vy = Math.min(most, b.vy + grav * dt); if (v0 > most) b.vy = most;
  for (const w of L.winds) if (b.x > w[0] && b.x < w[1] && b.y - 0.5 > w[2] && b.y - 0.5 < w[3]) b.vy = Math.max(-8.5, b.vy - (G_DOWN + 34) * dt);
  // move, sideways first
  let nx = b.x + (b.vx + belt) * dt; if (b.lift >= 0) { const a = liftAt(L.lifts[b.lift], t - dt), c = liftAt(L.lifts[b.lift], t); nx += c[0] - a[0]; }
  const s = nx > b.x ? 1 : -1, edge = Math.floor(nx + s * HALF); let wall = nx - HALF < 0; for (let r = Math.floor(b.y - TALL); r <= Math.floor(b.y - 0.02); r++) if (hits(L, V, edge, r)) wall = true;
  if (wall) { nx = s > 0 ? edge - HALF - 0.001 : edge + 1 + HALF + 0.001; if (Math.abs(nx - b.x) > 0.6) nx = b.x; b.vx = 0; } b.x = nx;
  const y0 = b.y; let ny = b.y + (v0 + b.vy) * 0.5 * dt, on = false; const x0 = Math.floor(b.x - HALF + 0.02), x1 = Math.floor(b.x + HALF - 0.02);
  if (b.vy >= 0) {
    for (let r = Math.floor(y0 - 0.001) ; r <= Math.floor(ny) && !on; r++) for (let q = x0; q <= x1; q++) { const c = now(L, V, q, r); if (r < y0 - 0.02 && !solid(c)) continue; if (r + 0.001 < y0 - 0.02) continue;
      if (c === 'S' && r + 0.45 <= ny && y0 <= r + 0.6) { b.y = r + 0.4; b.vy = -23.5; b.up = true; b.g = false; b.slam = false; b.co = 9; b.lift = -1; b.air = b.pw === 'deer' ? 1 : 0; o.noise('spring'); return; }
      if (solid(c) || (c === '=' && y0 <= r + 0.02)) { if (b.slam && c === 'X') { o.bump(idx(L, q, r), c); continue; } ny = r; on = true; break; } }
    // springs stand in the square above the ground
    if (!on) b.lift = -1; for (let n = 0; n < L.lifts.length; n++) { const l = L.lifts[n], a = liftAt(l, t); if (b.x > a[0] - 0.2 && b.x < a[0] + l.w + 0.2 && y0 <= liftAt(l, t - dt)[1] + 0.25 && ny >= a[1] - 0.06 && ny < a[1] + 1 && (!on || a[1] < ny)) { ny = a[1]; on = true; b.lift = n; break; } }
  } else {
    b.lift = -1; const r = Math.floor(ny - TALL); let best = -1, near = 9; for (let q = x0; q <= x1; q++) if (hits(L, V, q, r)) { const d = Math.abs(q + 0.5 - b.x); if (d < near) { near = d; best = q; } }
    if (best >= 0) { ny = r + 1 + TALL + 0.001; b.vy = 1; b.up = false; const c = cell(L, best, r), k = idx(L, best, r); if (c === 'X' || (present(c) && full(V, k, c, t))) o.bump(k, c); else o.noise('head'); }
  }
  b.y = ny; if (on) { if (!b.g) { if (b.slam) { o.noise('slam'); b.slam = false; b.cool = 0.25; } else if (b.vy > 9) o.noise('land'); } b.vy = 0; b.g = true; const c = ground(L, V, b); if (b.lift < 0 && c !== '=' ) { b.still += dt; if (b.still > 0.2) { b.sx = b.x; b.sy = b.y; b.still = 0; } } } else { b.g = false; b.still = 0; }
  // what is in the way
  for (let r = Math.max(0, Math.floor(b.y - 1.2)); r <= Math.floor(b.y - 0.1); r++) for (let q = Math.floor(b.x - 0.5); q <= Math.floor(b.x + 0.5); q++) {
    const c = now(L, V, q, r); if (c === 'o' || c === 'P') o.take(idx(L, q, r), c); else if (c === '^') { if (Math.abs(q + 0.5 - b.x) < 0.62 && b.y > r + 0.45 && t > b.inv) { o.hurt('foe'); if (b.bub >= 0) return; } } else if (c === 'S' && !b.g && b.vy > 0 && b.y > r + 0.45) { b.vy = -23.5; b.up = true; b.slam = false; b.air = b.pw === 'deer' ? 1 : 0; o.noise('spring'); }
    else if (c === 'S' && b.g && Math.abs(q + 0.5 - b.x) < 0.45) { b.vy = -23.5; b.g = false; b.co = 9; b.up = true; o.noise('spring'); } else if (c === 'C') o.lamp(q); const k = idx(L, q, r + 1); if (V.item[k]) o.item(k, POWERS[cell(L, q, r + 1)]);
  }
  // beasts
  const down = b.vy > 1 || b.slam; for (let n = 0; n < L.foes.length; n++) { const f = L.foes[n]; if (V.dead[n] !== undefined || f.x < b.x - 9 || f.x > b.x + 9) continue; const [x, y] = foeAt(f, t); if (Math.abs(x - b.x) > 0.78 || b.y < y - 0.95 || b.y - TALL > y - 0.1) continue;
    if (b.slam || (down && f.k !== 'pin' && b.y < y - 0.2)) { o.stomp(n); if (!b.slam) { b.vy = i.j ? -14 : -9; b.up = i.j; b.air = b.pw === 'deer' ? 1 : 0; } } else if (t - b.tw < 0.3 && f.k !== 'pin') o.stomp(n); else if (t > b.inv) { o.hurt('foe'); if (b.bub >= 0) return; b.vx = b.x < x ? -7 : 7; b.vy = -7; b.up = false; } }
  if (L.boss && V.boss && V.boss.hp > 0) { const m = bossAt(L, V.boss, t); if (Math.abs(m.x - b.x) < 1.7 && b.y > m.y - 2.1 && b.y - TALL < m.y - 0.2) { if ((m.k === 'sit' || m.k === 'dive') && down && b.y < m.y - 0.7) { if (t - V.boss.hit > 1) o.boss(); b.vy = -15; b.up = true; b.slam = false; } else if (m.k !== 'sit' && t > b.inv) { o.hurt('foe'); if (b.bub >= 0) return; } } for (const p of m.pins) if (Math.abs(p[0] - b.x) < 0.5 && p[1] > b.y - TALL && p[1] < b.y + 0.3 && t > b.inv) { o.hurt('foe'); if (b.bub >= 0) return; } }
  // friends are for standing on
  if (b.vy > 2 && !b.slam) for (const p of others) if (p.ok && Math.abs(p.x - b.x) < 0.6 && b.y > p.y - 1.25 && b.y < p.y - 0.7 && b.vy > p.vy) { b.vy = i.j ? -17 : -10; b.up = i.j; b.air = b.pw === 'deer' ? 1 : 0; o.noise('spring'); break; }
  if (b.y > ROWS + 1.5) { o.hurt('pit'); return; } if (b.x > L.finish + 0.5) { b.fin = Math.max(0.01, t); o.fin(); } void gentle;
}
function ground(L: World, V: Live, b: Body) { const r = Math.floor(b.y + 0.05); const c = now(L, V, Math.floor(b.x), r); if (c !== ' ') return c; const l = now(L, V, Math.floor(b.x - HALF), r); return l !== ' ' ? l : now(L, V, Math.floor(b.x + HALF), r); }
function floor(L: World, V: Live, b: Body) { const r = Math.floor(b.y); return hits(L, V, Math.floor(b.x), r) && b.vy >= 0 ? r : -1; }

// ---------- snowballs ----------
/** where one is t seconds on: it flies flat, then drops */
export const ballAt = (b: Ball, t: number): [number, number] => { const q = Math.max(0, t - b.t); return [b.x + b.d * 15 * q, b.y - 2.2 * q + 13 * q * q]; };
/** what it has run into: a beast's number, 'boss', 'wall' or nothing yet */
export function ballHits(L: World, V: Live, b: Ball, t: number): number | 'boss' | 'wall' | null {
  const [x, y] = ballAt(b, t); if (t - b.t > 1.6 || y > ROWS || hits(L, V, Math.floor(x), Math.floor(y))) return 'wall';
  for (let n = 0; n < L.foes.length; n++) { if (V.dead[n] !== undefined) continue; const f = foeAt(L.foes[n], t); if (Math.abs(f[0] - x) < 0.7 && y > f[1] - 1.15 && y < f[1] + 0.15) return n; }
  if (L.boss && V.boss && V.boss.hp > 0) { const m = bossAt(L, V.boss, t); if (m.k === 'sit' && Math.abs(m.x - x) < 1.4 && y > m.y - 1.9) return t - V.boss.hit > 1 ? 'boss' : 'wall'; } return null;
}
