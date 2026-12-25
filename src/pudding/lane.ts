// The lane: a pudding, ten nutcrackers and what happens when they meet. No DOM. Metres and seconds; x across, y down the lane.
// Every screen works a roll out for itself from the same few numbers, so nothing but the throw is ever sent. That only holds while the sums
// come out the same in every browser: + - * / and Math.sqrt do, by the rules of the language; Math.sin, cos and pow don't, so none are used here.
export type Trick = 'gust' | 'ice' | 'sprout';
/** x: where it starts. to: where a straight roll would cross the front pin. p: power 0 to 1. s: spin, -1 left to 1 right */
export interface Throw { x: number; to: number; p: number; s: number; rails: boolean; /** past the red line, how badly it comes out of the hand: -1 to 1, drawn by the host */ slip?: number; trick?: Trick | ''; /** which way the trick goes, -1 or 1 */ way?: number }
export const HALF = 0.525, HEAD = 13, DECK = HEAD + 0.792, PIT = DECK + 0.42, WALL = 0.78, R = 0.12, TINY = 0.062, PR = 0.058, TALL = 0.38, STEP = 1 / 240;
/** the red line on the power meter. Past it the pudding slips as it is let go, and jumps */
export const RED = 0.8;
/** how far over the pudding can be put down */
export const REACH = 0.4;
/** ten pins, numbered from the front as bowlers do, less one */
export const SPOTS: [number, number][] = []; for (let r = 0; r < 4; r++) for (let i = 0; i <= r; i++) SPOTS.push([(i - r / 2) * 0.305, HEAD + r * 0.264]);
export const ALL = SPOTS.map((_, i) => i);
/** where black ice lies: off to one side, half way down */
export const patch = (way: number) => ({ x: way * 0.13, y: 6.5, a: 0.2, b: 1.1 });

export interface Pin { i: number; x: number; y: number; vx: number; vy: number; up: boolean; /** 0 upright, 1 flat */ fall: number; dx: number; dy: number; w: number; gone: boolean; at: number }
export interface Bump { t: number; k: 'pin' | 'ball' | 'rail' | 'gutter' | 'ice' | 'jump'; x: number; y: number; hard: number }

/** weights, how lively a knock is, and how much further whirling nutcrackers reach */
const MASS = 4.2, PUSH = 2.6, SPIN = 2.4, REST = 0.62, WHIRL = 0.95;
export class Roll {
  t = 0; x: number; y = 0; vy: number; /** sideways metres for each metre forwards */ m: number; r: number; mass: number; gutter = 0; done = false; out = false; slid = false; stop = 0; /** how high it is off the ice, and how fast that is changing */ z = 0; vz = 0; jumps = 0; /** how much the spin is helping, set as it meets its first nutcracker */ drive = -1; pins: Pin[]; bumps: Bump[] = [];
  constructor(public th: Throw, standing: number[]) {
    const small = th.trick === 'sprout'; this.r = small ? TINY : R; const p = Math.min(1, th.p), q = th.s < 0 ? -th.s : th.s; this.mass = small ? 1.7 : MASS + PUSH * Math.min(p, RED) + q * SPIN; this.x = th.x; this.vy = 3.5 + p * 4.5; if (p > RED) { this.jumps = 3; this.vz = 1.2 + (p - RED) * 7; } this.m = (th.to - th.x) / HEAD;
    this.pins = standing.map(i => ({ i, x: SPOTS[i][0], y: SPOTS[i][1], vx: 0, vy: 0, up: true, fall: 0, dx: 0, dy: 1, w: 0, gone: false, at: 0 }));
  }
  /** carry on to this many seconds after it was let go */
  to(t: number) { while (!this.done && this.t < t) this.step(); return this; }
  end() { return this.to(20); }
  down() { return this.pins.filter(p => !p.up).map(p => p.i); }
  private bump(k: Bump['k'], x: number, y: number, hard: number) { if (this.bumps.length < 80) this.bumps.push({ t: this.t, k, x, y, hard }); }

  private step() {
    const d = STEP, th = this.th; this.t += d;
    if (!this.out) {
      const dy = this.vy * d; this.y += dy;
      if (this.jumps && !this.gutter) {
        this.vz -= 9.8 * d; this.z += this.vz * d;
        if (this.z <= 0) { this.z = 0; this.jumps--; this.vz *= -0.62; this.m += (th.slip || 0) * (0.036 + (Math.min(1, th.p) - RED) * 0.17) * (this.jumps === 2 ? 1 : -0.35); this.bump('jump', this.x, this.y, 1 + this.jumps); if (!this.jumps) this.vz = 0; }
      }
      if (!this.gutter) {
        // spin bites late, once the pudding stops sliding, and less the harder it is thrown
        const bite = this.y < 4 ? 0 : this.y < HEAD ? (this.y - 4) / (HEAD - 4) : 0; if (!this.z) this.m += th.s * 0.041 * bite * (1.2 - 0.4 * th.p) * dy;
        if (th.trick === 'gust' && this.y < HEAD) this.m += (th.way || 1) * 0.0046 * dy;
        if (th.trick === 'ice' && !this.slid) { const q = patch(th.way || 1), a = (this.x - q.x) / (q.a + this.r * 0.4), b = (this.y - q.y) / q.b; if (a * a + b * b < 1) { this.slid = true; this.m += (this.x < q.x ? -1 : 1) * 0.055; this.bump('ice', this.x, this.y, 1); } }
        this.x += this.m * dy;
        const edge = HALF - this.r;
        if (th.rails) { if ((this.x > edge && this.m > 0) || (this.x < -edge && this.m < 0)) { this.x = this.x > 0 ? edge : -edge; this.m *= -0.75; this.bump('rail', this.x, this.y, 1); } }
        else if ((this.x > HALF || this.x < -HALF) && this.y < HEAD - 0.1) { this.gutter = this.x > 0 ? 1 : -1; this.x = this.gutter * (HALF + 0.12); this.m = 0; this.vy *= 0.85; this.bump('gutter', this.x, this.y, 1); }
        for (const p of this.pins) if (!p.gone && p.fall < 0.45 && this.z < TALL) this.hit(p);
      }
      if (this.vy < 1.2) this.vy = 1.2;
      if (this.y > PIT) { this.out = true; this.stop = this.t; }
    }
    let busy = false;
    for (const p of this.pins) {
      if (p.up || p.gone) continue; busy = busy || p.fall < 1 || p.vx * p.vx + p.vy * p.vy > 0.03;
      const v = Math.sqrt(p.vx * p.vx + p.vy * p.vy); if (p.fall < 1) p.fall = Math.min(1, p.fall + d * (2.4 + v * 0.9) * (0.35 + p.fall * 1.6));
      const drag = p.fall < 1 ? 0.8 : 3.4, k = v > 0 ? Math.max(0, v - drag * d) / v : 0; p.vx *= k; p.vy *= k; p.x += p.vx * d; p.y += p.vy * d;
      if ((p.x > WALL && p.vx > 0) || (p.x < -WALL && p.vx < 0)) { p.vx *= -0.55; p.w *= -0.7; if (v > 1) this.bump('pin', p.x, p.y, v * 0.5); }
      // it turns as it slides: its way of lying swings round a little at a time
      const nx = p.dx - p.dy * p.w * d, ny = p.dy + p.dx * p.w * d, l = Math.sqrt(nx * nx + ny * ny); p.dx = nx / l; p.dy = ny / l; p.w *= 1 - 1.4 * d;
      if (p.y > PIT + 0.1) { p.gone = true; continue; }
      if (v > 0.25 || p.fall < 1) for (const q of this.pins) if (q.up) this.knock(p, q);
    }
    if (this.out && ((!busy && this.t > this.stop + 0.35) || this.t > this.stop + 2.2)) this.done = true;
  }
  /** the pudding meets a nutcracker */
  private hit(p: Pin) {
    const dx = p.x - this.x, dy = p.y - this.y, far = this.r + PR, q = dx * dx + dy * dy; if (q >= far * far || q === 0) return;
    const l = Math.sqrt(q), nx = dx / l, ny = dy / l, bx = this.m * this.vy, close = (bx - p.vx) * nx + (this.vy - p.vy) * ny; if (close <= 0) return;
    // spin that carries it in from the side sets the nutcrackers whirling, and they take more of the others with them. Dead centre, or spinning away, it does little
    if (this.drive < 0) { const s = this.th.s < 0 ? -this.th.s : this.th.s, o = this.x < 0 ? -this.x : this.x; this.drive = s * (this.th.s * this.x < 0 && o > 0.02 && o < 0.15 ? 1 : 0.15) * (0.6 + 0.5 * Math.min(RED, this.th.p)); }
    const j = ((1 + REST) * close) / (1 / this.mass + 1 / 1.55); p.vx += (j / 1.55) * nx; p.vy += (j / 1.55) * ny; const vy = Math.max(1.2, this.vy - (j / this.mass) * ny); this.m = (bx - (j / this.mass) * nx) / vy; this.vy = vy;
    this.topple(p, nx, close); this.bump('ball', p.x, p.y, close);
  }
  /** a nutcracker on its way down takes another with it */
  private knock(p: Pin, q: Pin) {
    const len = TALL * p.fall, ax = q.x - p.x, ay = q.y - p.y, s = Math.max(0, Math.min(len, ax * p.dx + ay * p.dy)), nx0 = ax - p.dx * s, ny0 = ay - p.dy * s, d2 = nx0 * nx0 + ny0 * ny0, far = PR * (1.9 + (this.drive > 0 ? this.drive * WHIRL : 0)); if (d2 >= far * far || d2 === 0) return;
    const l = Math.sqrt(d2), nx = nx0 / l, ny = ny0 / l, tip = p.fall < 1 ? 1.1 * (s / TALL) : 0, vx = p.vx + p.dx * tip - p.dy * p.w * s, vy = p.vy + p.dy * tip + p.dx * p.w * s, close = vx * nx + vy * ny; if (close <= 0.12) return;
    q.vx += close * 0.78 * nx; q.vy += close * 0.78 * ny; p.vx -= close * 0.5 * nx; p.vy -= close * 0.5 * ny; if (close > 0.42) { this.topple(q, nx, close); this.bump('pin', q.x, q.y, close); } else { q.vx = q.vy = 0; }
  }
  private topple(p: Pin, side: number, close: number) {
    if (!p.up) return; p.up = false; p.at = this.t; const v = Math.sqrt(p.vx * p.vx + p.vy * p.vy) || 1; p.dx = p.vx / v; p.dy = p.vy / v; p.w = side * close * (p.i % 2 ? 0.9 : -0.7);
  }
}
/** the line the pudding would take, for the phone to draw: a point every so often, no pins and no surprises */
export function line(th: Throw, n = 24): [number, number][] {
  const r = new Roll({ ...th, trick: '', rails: true }, []), out: [number, number][] = [[r.x, 0]]; for (let i = 1; i <= n; i++) { while (r.y < (HEAD * i) / n && !r.done) r.to(r.t + STEP / 2); out.push([r.x, r.y]); } return out;
}
