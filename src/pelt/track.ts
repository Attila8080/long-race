// The ground of Full Pelt!, and the tool the zones are drawn with (zones.ts). No DOM.
// Ground is lines that have a right side: the free side is on the left hand of whoever walks along it. A loop is simply part of the line, so whoever is on the ground
// follows it round, and whoever is in the air only bumps into a line from its free side. y grows downwards, as on a screen. A runner is about 100 tall.

export interface Track { /** points */ x: number[]; y: number[]; /** how far along each point is */ d: number[]; /** the way the ground goes at each point, turned smoothly */ a: number[]; /** 1: a wall to run into, -1: an edge to fly off */ sharp: number[]; /** this point belongs to a loop */ loop: number[]; /** ground with earth under it, or a thin ledge that can be jumped through */ solid: boolean; len: number }
export type Kind = 'bell' | 'gold' | 'spring' | 'pad' | 'spike' | 'bump' | 'gun' | 'fan' | 'belt' | 'crate' | 'gift' | 'walk' | 'fly' | 'pin';
/** x, y: the foot of it, on the ground. p, q: whatever that kind needs (see Build) */
export interface Thing { k: Kind; x: number; y: number; p: number; q: number; a: number }
export interface Zone { id: string; name: string; what: string; tracks: Track[]; things: Thing[]; /** where somebody who fell is put down again */ safe: [number, number][]; start: [number, number]; finish: number; /** the middle of the Baroness's arena, 0 for none */ boss: number; bossY: number; ice: boolean; /** a good time, in seconds */ par: number; seg: Map<number, [number, number][]>; near: Map<number, number[]>; pit: Map<number, number>; end: number }

export const CELL = 512, cellOf = (x: number) => Math.floor(x / CELL);
const STEP = 26, wrapA = (a: number) => { while (a > Math.PI) a -= 2 * Math.PI; while (a <= -Math.PI) a += 2 * Math.PI; return a; };
export { wrapA };

/** a pen that draws ground from left to right. dx is always from where the pen is now, up is always above the ground there */
export class Build {
  tracks: Track[] = []; things: Thing[] = []; safe: [number, number][] = []; private X: number[] = []; private Y: number[] = []; private L: number[] = []; private late: { t: Thing; up: number }[] = []; private subs: Build[] = [];
  constructor(public x: number, public y: number, private solid = true) { this.begin(); }
  private begin() { this.X = [this.x]; this.Y = [this.y]; this.L = [0]; if (this.solid) { this.X.unshift(this.x); this.Y.unshift(this.y + 1500); this.L.unshift(0); } }
  private go(x: number, y: number, loop = 0) { this.X.push(x); this.Y.push(y); this.L.push(loop); this.x = x; this.y = y; }
  private end() {
    if (this.solid) { this.X.push(this.x); this.Y.push(this.y + 1500); this.L.push(0); } const X = this.X, Y = this.Y, n = X.length; if (n < 2) return; const d = [0], A: number[] = [], sharp: number[] = [], a: number[] = []; for (let i = 1; i < n; i++) { d.push(d[i - 1] + Math.hypot(X[i] - X[i - 1], Y[i] - Y[i - 1])); A.push(Math.atan2(Y[i] - Y[i - 1], X[i] - X[i - 1])); }
    for (let i = 0; i < n; i++) { const p = A[Math.max(0, i - 1)], q = A[Math.min(n - 2, i)], t = wrapA(q - p); sharp.push(Math.abs(t) > 0.8 ? (t < 0 ? 1 : -1) : 0); a.push(wrapA(p + t / 2)); }
    this.tracks.push({ x: X, y: Y, d, a, sharp, loop: this.L, solid: this.solid, len: d[n - 1] });
  }
  /** a line whose height follows f from 0 to 1 */
  private curve(w: number, f: (k: number) => number) { const n = Math.max(2, Math.ceil(w / STEP)), x = this.x, y = this.y; for (let i = 1; i <= n; i++) this.go(x + (w * i) / n, y - f(i / n)); return this; }
  flat(w: number) { if (this.solid && w >= 240) this.safe.push([this.x + 90, this.y]); return this.curve(w, () => 0); }
  /** up by h, or down when h is less than nothing, soft at both ends */
  rise(w: number, h: number) { return this.curve(w, k => (h * (1 - Math.cos(Math.PI * k))) / 2); }
  hill(w: number, h: number) { return this.curve(w, k => (h * (1 - Math.cos(2 * Math.PI * k))) / 2); }
  /** a long steep straight, eased at the ends */
  slide(w: number, h: number) { const e = 0.16; return this.curve(w, k => { const q = k < e ? (k * k) / (2 * e) : k > 1 - e ? 1 - e - ((1 - k) * (1 - k)) / (2 * e) : k - e / 2; return (h * q) / (1 - e); }); }
  /** all the way round and on */
  loop(r = 270, bells = true) { const x = this.x, y = this.y, n = Math.ceil((2 * Math.PI * r) / STEP), sh = 110; if (bells) for (let i = 1; i < 10; i++) { const q = (i / 10) * 2 * Math.PI; this.raw('bell', x + (r - 58) * Math.sin(q) + sh * (i / 10), y - r + (r - 58) * Math.cos(q)); } for (let i = 1; i <= n; i++) { const q = (i / n) * 2 * Math.PI; this.go(x + r * Math.sin(q) + (sh * i) / n, y - r * (1 - Math.cos(q)), 1); } return this; }
  /** curls up at the end, to fly off */
  ramp(w: number, h: number) { return this.curve(w, k => h * k * k); }
  /** nothing at all, then ground again, up higher */
  gap(w: number, up = 0) { this.end(); this.x += w; this.y -= up; this.begin(); return this; }
  /** a wall to jump, or a drop when h is less than nothing */
  step(h: number) { this.go(this.x, this.y - h); return this; }
  /** a ledge of its own, up in the air: another way through. b draws it with these same tools */
  over(dx: number, up: number, b: (z: Build) => void) { const z = new Build(this.x + dx, this.y - up, false); b(z); z.end(); this.subs.push(z); return this; }

  private raw(k: Kind, x: number, y: number, p = 0, q = 0) { this.things.push({ k, x, y, p, q, a: 0 }); return this; }
  private on(k: Kind, dx: number, up = 0, p = 0, q = 0) { const t: Thing = { k, x: this.x + dx, y: this.y, p, q, a: 0 }; this.things.push(t); this.late.push({ t, up }); return this; }
  bells(dx: number, n: number, up = 46, gap = 74) { for (let i = 0; i < n; i++) this.on('bell', dx + i * gap, up); return this; }
  /** bells in a bow through the air, from the pen's own height */
  arc(dx: number, w: number, h: number, n: number, up = 60) { for (let i = 0; i < n; i++) { const k = n > 1 ? i / (n - 1) : 0.5; this.raw('bell', this.x + dx + w * k, this.y - up - h * 4 * k * (1 - k)); } return this; }
  gold(dx: number, up: number) { return this.raw('gold', this.x + dx, this.y - up); }
  /** throws you: vx, vy in dots a step */
  spring(dx: number, vy = 30, vx = 0, up = 0) { return this.on('spring', dx, up, vx, -vy); }
  pad(dx: number, v = 29) { return this.on('pad', dx, 0, v); }
  /** w wide. beat: 0 is always out, else seconds for once in and out */
  spike(dx: number, w = 100, beat = 0) { return this.on('spike', dx, 0, w, beat); }
  bump(dx: number, up: number, r = 60) { return this.raw('bump', this.x + dx, this.y - up, r); }
  gun(dx: number, vx: number, vy: number) { return this.on('gun', dx, 0, vx, -vy); }
  /** air blowing up, w wide and h high */
  fan(dx: number, w: number, h: number) { return this.on('fan', dx, 0, w, h); }
  belt(dx: number, w: number, v: number) { return this.on('belt', dx, 0, w, v); }
  /** a stack of hat boxes: roll or run hard through it, or jump it */
  crate(dx: number, n = 2) { return this.on('crate', dx, 0, n); }
  /** what: 0 bells, 1 shield, 2 fast shoes, 3 magnet, 4 gust */
  gift(dx: number, what: number, up = 0) { return this.on('gift', dx, up, what); }
  walk(dx: number, far = 160) { return this.on('walk', dx, 0, far, this.things.length % 7); }
  fly(dx: number, up = 170, far = 130) { return this.on('fly', dx, up, far, this.things.length % 7); }
  pin(dx: number) { return this.on('pin', dx); }

  /** the height and lie of this pen's own ground at x, loops left out. NaN where there is none */
  private under(x: number, y: number): [number, number] {
    let best: [number, number] = [NaN, 0], far = 1e9; for (const t of this.tracks) for (let i = t.solid ? 2 : 1; i < t.x.length - (t.solid ? 1 : 0); i++) { const a = t.x[i - 1], b = t.x[i]; if (b <= a || x < a || x > b || (t.loop[i] && t.loop[i - 1])) continue; const h = t.y[i - 1] + ((t.y[i] - t.y[i - 1]) * (x - a)) / (b - a), f = Math.abs(h - y); if (f < far) { far = f; best = [h, Math.atan2(t.y[i] - t.y[i - 1], b - a)]; } } return best;
  }
  private settle() { for (const { t, up } of this.late) { const [y, a] = this.under(t.x, t.y); if (isNaN(y)) throw new Error(`${t.k} at ${Math.round(t.x)} hangs over nothing`); t.a = a; t.x += Math.sin(a) * up; t.y = y - Math.cos(a) * up; } for (const s of this.subs) s.settle(); }
  private all(): [Track[], Thing[]] { const t = this.tracks.slice(), o = this.things.slice(); for (const s of this.subs) { const [a, b] = s.all(); t.push(...a); o.push(...b); } return [t, o]; }
  done(z: Pick<Zone, 'id' | 'name' | 'what' | 'ice' | 'par'> & { finish: number; boss?: number }): Zone {
    this.end(); this.settle(); const [tracks, things] = this.all(); things.sort((a, b) => a.x - b.x); const seg = new Map<number, [number, number][]>(), near = new Map<number, number[]>(), pit = new Map<number, number>(), put = <T>(m: Map<number, T[]>, k: number, v: T) => { const l = m.get(k); if (l) l.push(v); else m.set(k, [v]); };
    tracks.forEach((t, i) => { for (let j = 1; j < t.x.length; j++) { const a = cellOf(Math.min(t.x[j - 1], t.x[j]) - 60), b = cellOf(Math.max(t.x[j - 1], t.x[j]) + 60); for (let c = a; c <= b; c++) put(seg, c, [i, j]); if (t.solid && t.x[j] !== t.x[j - 1]) for (let c = a - 3; c <= b + 3; c++) pit.set(c, Math.max(pit.get(c) ?? -1e9, t.y[j])); } });
    things.forEach((t, i) => { const w = t.k === 'belt' || t.k === 'spike' ? t.p : t.k === 'fan' ? t.p : 0, r = t.k === 'walk' || t.k === 'fly' ? t.p + 60 : 110; for (let c = cellOf(t.x - r - w / 2); c <= cellOf(t.x + r + w); c++) put(near, c, i); });
    const at = z.boss ? this.under(z.boss, this.y) : [0, 0]; return { ...z, boss: z.boss || 0, bossY: at[0], tracks, things, safe: this.safe, start: [this.safe[0][0], this.safe[0][1]], seg, near, pit, end: this.x };
  }
}

/** where a track is, d along it: x, y and which way it goes */
export function along(t: Track, d: number): { x: number; y: number; a: number; i: number } {
  let lo = 1, hi = t.d.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (t.d[m] < d) lo = m + 1; else hi = m; } const i = lo, L = t.d[i] - t.d[i - 1] || 1, k = Math.max(0, Math.min(1, (d - t.d[i - 1]) / L)), flat = Math.atan2(t.y[i] - t.y[i - 1], t.x[i] - t.x[i - 1]);
  const a0 = t.sharp[i - 1] ? flat : t.a[i - 1], a1 = t.sharp[i] ? flat : t.a[i]; return { x: t.x[i - 1] + (t.x[i] - t.x[i - 1]) * k, y: t.y[i - 1] + (t.y[i] - t.y[i - 1]) * k, a: a0 + wrapA(a1 - a0) * k, i };
}
