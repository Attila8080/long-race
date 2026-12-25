// The letters: which words count, how a guess is marked, and what the marks so far allow. No DOM and no game state.
import { EASY_PACKED, OK_PACKED } from './dict';
const open = new Map<string, string[]>(), sets = new Map<number, Set<string>>();
function unpack(name: string, from: Record<number, string>, n: number): string[] {
  const k = name + n; let l = open.get(k); if (l) return l; l = []; open.set(k, l);
  const s = from[n] || ''; let i = 0, was = ''; while (i < s.length) { const same = +s[i], end = i + 1 + n - same; was = was.slice(0, same) + s.slice(i + 1, end); l.push(was); i = end; }
  return l;
}
/** everyday words of this length */
export const easy = (n: number) => unpack('easy', EASY_PACKED, n);
export function isWord(w: string) { let s = sets.get(w.length); if (!s) { s = new Set(unpack('ok', OK_PACKED, w.length)); sets.set(w.length, s); } return s.has(w); }

export interface Row { by: string; w: string; m: string } // m: 2 right place, 1 wrong place, 0 not in the word. A missed go has no letters
/** mark a guess. A repeated letter is only marked as often as the word has it */
export function mark(guess: string, word: string): string {
  const m = guess.split('').map((c, i) => (c === word[i] ? 2 : 0) as number), left = word.split('').filter((_, i) => m[i] !== 2);
  guess.split('').forEach((c, i) => { const at = m[i] === 2 ? -1 : left.indexOf(c); if (at >= 0) { m[i] = 1; left.splice(at, 1); } });
  return m.join('');
}
/** the letters known to be in the right place: the ones given, plus every one found */
export function known(given: string[], rows: Row[]): string[] { const k = given.slice(); rows.forEach(r => r.m.split('').forEach((x, i) => { if (x === '2') k[i] = r.w[i]; })); return k; }
export const fits = (w: string, given: string[], rows: Row[]) => given.every((c, i) => !c || w[i] === c) && rows.every(r => !r.w || (r.w !== w && mark(r.w, w) === r.m));
/** everyday words that could still be it, going only on what is on show */
export const could = (n: number, given: string[], rows: Row[]) => easy(n).filter(w => fits(w, given, rows));
/** the best that is known about each letter, for the keyboard: '2', '1' or '0' */
export function keys(given: string[], rows: Row[]): Record<string, string> {
  const k: Record<string, string> = {}; rows.forEach(r => r.w.split('').forEach((c, i) => { if (!k[c] || r.m[i] > k[c]) k[c] = r.m[i]; })); given.forEach(c => { if (c) k[c] = '2'; }); return k;
}
