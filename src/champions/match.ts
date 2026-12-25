// Is what someone typed on the board? Forgiving about case, plurals, small words and typing slips, because the typing is
// done on a phone, in a hurry, by anyone from 7 to 80. No DOM.
const SMALL = new Set(['a', 'an', 'the', 'my', 'your', 'our', 'their', 'his', 'her', 'some', 'of', 'to', 'and', 'in', 'on', 'at', 'for', 'with', 'it', 'its', 'you', 'they']);
const single = (w: string) => (w.length > 4 && /ies$/.test(w) ? w.slice(0, -3) + 'y' : w.length > 4 && /(ch|sh|ss|x)es$/.test(w) ? w.slice(0, -2) : w.length > 3 && /[^s]s$/.test(w) ? w.slice(0, -1) : w);
export function norm(t: string): string {
  const words = t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean);
  const kept = words.filter(w => !SMALL.has(w)); return (kept.length ? kept : words).map(single).join(' ');
}
/** typing slips: letters added, dropped, changed or swapped with a neighbour */
export function slips(a: string, b: string): number {
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length];
}
function near(a: string, b: string): boolean {
  if (a[0] !== b[0] || Math.abs(a.length - b.length) > 2) return false;
  const n = Math.min(a.length, b.length), s = slips(a, b);
  // "books" is not a slip for "boots": in short words only a missing, extra or swapped letter counts
  if (n < 6) return n >= 4 && s === 1 && (a.length !== b.length ? Math.max(a.length, b.length) >= 5 : a.split('').sort().join() === b.split('').sort().join());
  return s <= (n >= 9 ? 2 : 1);
}
/** which answer it is (its place in the list), or -1. Each answer is a list of ways to say it */
export function find(text: string, answers: string[][]): number {
  const t = norm(text); if (!t) return -1;
  const keys = answers.map(a => a.map(norm));
  let i = keys.findIndex(ks => ks.includes(t)); if (i >= 0) return i;
  i = keys.findIndex(ks => ks.some(k => k.replace(/ /g, '') === t.replace(/ /g, ''))); if (i >= 0) return i;
  // "putting up the tree" holds "tree": the longest match wins
  let best = -1, len = 2; keys.forEach((ks, n) => ks.forEach(k => { if (k.length > len && (' ' + t + ' ').includes(' ' + k + ' ')) { best = n; len = k.length; } }));
  if (best >= 0) return best;
  return keys.findIndex(ks => ks.some(k => near(t, k)));
}
