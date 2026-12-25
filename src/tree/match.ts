// Which place on the list did they mean? Built on Champions' matching, but stricter, because these lists have right answers:
// numbers must agree (Iron Man 3 is not Iron Man, George II is not George III), and a name can fit two places (Bush, Baker).
import { norm, slips } from '../champions/match';
export { norm };
const num = (t: string) => t.split(' ').filter(w => /^\d+$|^[ivx]+$/.test(w)).join(' ');
function near(a: string, b: string): boolean {
  if (a[0] !== b[0] || num(a) !== num(b)) return false;
  const n = Math.min(a.length, b.length), s = slips(a, b); if (Math.abs(a.length - b.length) > 2) return false;
  if (n < 6) return n >= 4 && s === 1 && a.length !== b.length && Math.max(a.length, b.length) >= 6 || (n >= 4 && s === 1 && a.length === b.length && a.split('').sort().join() === b.split('').sort().join());
  return s <= (n >= 9 ? 2 : 1);
}
/** every place the answer fits, best kind of match first; [] if none */
export function places(text: string, answers: string[][], never: string[] = []): number[] {
  const t = norm(text); if (!t || never.some(w => norm(w) === t)) return [];
  const whole = answers.map(a => a.map(k => k[0] === '=')), keys = answers.map(a => a.map(norm)), all = (f: (k: string) => boolean) => keys.map((ks, i) => (ks.some(f) ? i : -1)).filter(i => i >= 0), flat = (x: string) => x.replace(/ /g, '');
  let hit = all(k => k === t); if (hit.length) return hit;
  hit = all(k => flat(k) === flat(t)); if (hit.length) return hit;
  // "mount everest i think" holds "everest": the longest match wins
  const n = num(t); let len = 2; keys.forEach((ks, i) => ks.forEach((k, j) => { if (!whole[i][j] && k.length > len && num(k) === n && (' ' + t + ' ').includes(' ' + k + ' ')) len = k.length; }));
  if (len > 2) return all(k => k.length === len && num(k) === n && (' ' + t + ' ').includes(' ' + k + ' '));
  // a typing slip; but not if it is a slip for one of the wrong ones too
  const best = Math.min(...keys.map(ks => Math.min(...ks.map(k => (near(t, k) ? slips(t, k) : 99))))); if (best > 2 || never.some(w => slips(t, norm(w)) <= best)) return [];
  return all(k => near(t, k) && slips(t, k) === best);
}
