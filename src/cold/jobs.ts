// The puzzle in the vault: four signs, one on each dial, and a clue for everybody. One clue is wrong through nobody's fault, so a wrong clue
// proves nothing by itself, but two do: somebody passed on a false one.
export const SIGNS = ['owl', 'candle', 'key', 'crown'];
export type ClueKind = 'before' | 'after' | 'beside' | 'apart' | 'end' | 'middle' | 'on' | 'off';
/** a: the sign it is about. b: another sign, or a dial from 0 */
export interface Clue { k: ClueKind; a: number; b: number }
const perms = (l: number[]): number[][] => (l.length < 2 ? [l] : l.reduce((o, x, i) => o.concat(perms([...l.slice(0, i), ...l.slice(i + 1)]).map(p => [x, ...p])), [] as number[][]));
/** every order the signs can be in: code[dial] = sign */
export const CODES = perms([0, 1, 2, 3]);
export function holds(c: Clue, code: number[]): boolean {
  const a = code.indexOf(c.a), b = code.indexOf(c.b), end = a === 0 || a === 3;
  switch (c.k) { case 'before': return a < b; case 'after': return a > b; case 'beside': return Math.abs(a - b) === 1; case 'apart': return Math.abs(a - b) > 1; case 'end': return end; case 'middle': return !end; case 'on': return a === c.b; default: return a !== c.b; }
}
export function clueText(c: Clue): string {
  const A = `The ${SIGNS[c.a]}`, B = `the ${SIGNS[c.b]}`, dial = `dial ${c.b + 1}`;
  switch (c.k) { case 'before': return `${A} is somewhere left of ${B}.`; case 'after': return `${A} is somewhere right of ${B}.`; case 'beside': return `${A} is next to ${B}.`; case 'apart': return `${A} is not next to ${B}.`; case 'end': return `${A} is on dial 1 or 4.`; case 'middle': return `${A} is on dial 2 or 3.`; case 'on': return `${A} is on ${dial}.`; default: return `${A} is not on ${dial}.`; }
}
const OTHER: Record<ClueKind, ClueKind> = { before: 'after', after: 'before', beside: 'apart', apart: 'beside', end: 'middle', middle: 'end', on: 'off', off: 'on' };
export const against = (c: Clue): Clue => ({ ...c, k: OTHER[c.k] });
/** two clues that say the same thing */
export const alike = (x: Clue, y: Clue) => CODES.every(c => holds(x, c) === holds(y, c));
const POOL: Clue[] = []; for (let a = 0; a < 4; a++) { POOL.push({ k: 'end', a, b: 0 }, { k: 'middle', a, b: 0 }); for (let b = 0; b < 4; b++) { POOL.push({ k: 'on', a, b }, { k: 'off', a, b }); if (a < b) (['before', 'after', 'beside', 'apart'] as ClueKind[]).forEach(k => POOL.push({ k, a, b })); } }
const any = <X>(l: X[]) => l[Math.floor(Math.random() * l.length)];
export const fits = (l: Clue[]) => CODES.filter(c => l.every(x => holds(x, c)));
/** what is still possible after some wrong turns of the key, each with how many dials were right */
export const possible = (tried: { code: number[]; right: number }[]) => CODES.filter(c => tried.every(t => t.right < 4 && c.filter((x, i) => t.code[i] === x).length === t.right));

/** a code and n clues, of which clue `dud` is wrong. The right ones give the code between them, and with plenty of guests they do so even with one missing */
export function puzzle(n: number): { code: number[]; clues: Clue[]; dud: number } {
  const code = any(CODES), many = n > 5, plain = (c: Clue) => c.k !== 'on' && (many ? c.k !== 'off' || Math.random() < 0.3 : c.k !== 'off'), good = POOL.filter(c => holds(c, code)), bad = POOL.filter(c => !holds(c, code) && c.k !== 'on' && c.k !== 'off'), dud = Math.floor(Math.random() * n);
  for (let go = 0; ; go++) {
    const l: Clue[] = [], from = good.filter(plain); if (n < 5) l.push(any(good.filter(c => c.k === 'on'))); for (let i = 0; i < 60 && l.length < n - 1; i++) { const c = any(from); if (!l.some(x => alike(x, c))) l.push(c); }
    if (l.length < n - 1 || fits(l).length > 1 || (many && go < 400 && l.some((_, i) => fits(l.filter((_x, j) => j !== i)).length > 2))) { if (go < 900) continue; if (l.length === n - 1) l[0] = any(good.filter(c => c.k === 'on')); }
    l.sort(() => Math.random() - 0.5); l.splice(dud, 0, any(bad)); return { code, clues: l, dud };
  }
}
/** what somebody could say instead of their clue: the opposite, and something else that is wrong */
export function fakes(c: Clue, code: number[]): Clue[] { const l = POOL.filter(x => !holds(x, code) && x.k !== 'on' && x.k !== 'off' && !alike(x, c) && !alike(x, against(c))); return [against(c), any(l)]; }
