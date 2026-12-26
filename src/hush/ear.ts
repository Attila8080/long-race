// How loud a room is, from what one phone's microphone hears. No DOM, and nothing but loudness: a number in decibels goes in, 0 to 1 comes out.
// Phones and rooms differ, and there is usually a TV playing, so it first learns how loud the room is when nobody is making a noise, and measures from there.
const DEEP = 6; // seconds it looks back over
/** quieter than this is never a noise, however quiet the room (decibels below the loudest a microphone can take) */
const HUSH = -46;
/** this far above the room as it was is a noise, and this much more is as loud as it counts */
const OVER = 12, FULL = 16;
export class Ear {
  private past: { db: number; dt: number }[] = []; private long = 0; private power = 0; floor = NaN; level = 0;
  /** one reading. learning: between rounds, when it may get used to a louder room quickly. During one it hardly does, or shouting for long enough would count as quiet */
  hear(db: number, dt: number, learning: boolean): number {
    if (!isFinite(db)) db = -100; const p = Math.pow(10, db / 10); this.power += (p - this.power) * Math.min(1, dt / 0.18);
    this.past.push({ db, dt }); this.long += dt; while (this.long > DEEP && this.past.length > 1) this.long -= this.past.shift()!.dt;
    // people talk with gaps in between; a tune or a fire has none. So the quietest quarter is the room
    const low = this.past.map(x => x.db).sort((a, b) => a - b)[Math.floor(this.past.length / 4)];
    if (isNaN(this.floor)) this.floor = low; else this.floor += Math.max(-12 * dt, Math.min((learning ? 6 : 0.4) * dt, low - this.floor));
    const now = 10 * Math.log10(this.power + 1e-12), from = Math.max(this.floor + OVER, HUSH); this.level = this.long < 0.8 ? 0 : Math.max(0, Math.min(1, (now - from) / FULL)); return this.level;
  }
}
/** what the phones hear between them: the middle one, so that one in a pocket, or being knocked about, doesn't speak for the room */
export function together(l: number[]): number { if (!l.length) return 0; const a = l.slice().sort((x, y) => x - y), m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; }
