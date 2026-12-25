// Ten-pin scoring, for any number of frames. A frame is the nutcrackers each pudding took; only the last can hold three.
export const strike = (f: number[]) => f[0] === 10;
export const spare = (f: number[]) => f.length > 1 && f[0] < 10 && f[0] + f[1] === 10;
/** no more puddings in this frame */
export function done(f: number[], last: boolean): boolean {
  if (!last) return strike(f) || f.length >= 2;
  return f.length >= 3 || (f.length === 2 && f[0] + f[1] < 10);
}
/** nobody is left standing, and there is another pudding to come: a new set goes up. Only ever in the last frame */
export function fresh(f: number[]): boolean { return f.length === 0 || strike(f.slice(-1)) || (f.length === 2 && spare(f)); }
/** what each frame is worth so far. sure: nothing still to come can change it */
export function tally(frames: number[][], n: number): { pts: number; sure: boolean }[] {
  return frames.map((f, i) => {
    if (i === n - 1) return { pts: f.reduce((a, b) => a + b, 0), sure: done(f, true) };
    const next = ([] as number[]).concat(...frames.slice(i + 1)), extra = strike(f) ? 2 : spare(f) ? 1 : 0;
    return { pts: f.concat(next.slice(0, extra)).reduce((a, b) => a + b, 0), sure: done(f, false) && next.length >= extra };
  });
}
export const total = (frames: number[][], n: number) => tally(frames, n).reduce((a, f) => a + f.pts, 0);
/** a frame as it is written on a scorecard: X, /, - and numbers */
export function marks(f: number[]): string[] {
  return f.map((p, i) => { const second = i === 1 && f[0] < 10 || i === 2 && f[0] === 10 && f[1] < 10; return second && f[i - 1] + p === 10 ? '/' : p === 10 ? 'X' : p ? String(p) : '-'; });
}
