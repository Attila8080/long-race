// The lake: floes in columns from the near shore (left) to the far shore (right), four to a column, every other column half a
// floe lower, so each one touches up to six others. No DOM.
export const LANES = 4;
export const colOf = (i: number) => Math.floor(i / LANES);
export const laneOf = (i: number) => i % LANES;
/** the floes touching this one: ahead first, then beside, then behind. -1 is the near shore */
export function around(i: number, cols: number): number[] {
  if (i < 0) return Array.from({ length: LANES }, (_, k) => k);
  const c = colOf(i), l = laneOf(i), low = c % 2, out: number[] = [], add = (cc: number, ll: number) => { if (cc >= 0 && cc < cols && ll >= 0 && ll < LANES) out.push(cc * LANES + ll); };
  add(c + 1, l - 1 + low); add(c + 1, l + low); add(c, l - 1); add(c, l + 1); add(c - 1, l - 1 + low); add(c - 1, l + low);
  return out;
}
/** can every sound floe be reached from every other, stepping only on sound ones? */
export function joined(lies: boolean[], cols: number): boolean {
  const sound = lies.map((_, i) => i).filter(i => !lies[i]), seen = new Set([sound[0]]), todo = [sound[0]];
  while (todo.length) for (const n of around(todo.pop()!, cols)) if (!lies[n] && !seen.has(n)) { seen.add(n); todo.push(n); }
  return seen.size === sound.length;
}
/** where the thin ice is: one or two floes in every column, and never a crosser cut off from the far shore */
export function thin(cols: number): boolean[] {
  for (;;) {
    const lies: boolean[] = Array(cols * LANES).fill(false), twos = Math.floor(cols / 2), two = Array.from({ length: cols }, (_, i) => i).sort(() => Math.random() - 0.5).slice(0, twos);
    for (let c = 0; c < cols; c++) for (let n = two.includes(c) ? 2 : 1; n > 0;) { const i = c * LANES + Math.floor(Math.random() * LANES); if (!lies[i]) { lies[i] = true; n--; } }
    if (joined(lies, cols)) return lies;
  }
}
/** the first step of the shortest walk over ice already crossed to somewhere with a new floe beside it, or -1 */
export function wayBack(from: number, cols: number, held: (i: number) => boolean, fresh: (i: number) => boolean): number {
  const seen = new Set([from]), todo: [number, number][] = [[from, -1]];
  while (todo.length) {
    const [i, first] = todo.shift()!; if (first >= 0 && around(i, cols).some(fresh)) return first;
    for (const n of around(i, cols)) if (held(n) && !seen.has(n)) { seen.add(n); todo.push([n, first < 0 ? n : first]); }
  }
  return -1;
}
