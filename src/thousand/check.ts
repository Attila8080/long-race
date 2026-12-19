// 1000 to 1: marking answers fairly. Typing is cleaned up first (case, accents, spaces, punctuation,
// "a/an/the", number words), then compared at the puzzle's strictness:
//   exact     anagrams, spelling and letter puzzles: a slip changes the answer
//   forgiving one typo allowed for 5-8 letters, two for 9 or more
//   concept   any of the listed alternatives, forgivingly

export interface Puzzle {
  id: string; est: number; rung: number; cat: string;
  type: 'choice' | 'number' | 'tiles' | 'typed-exact' | 'typed' | 'typed-concept';
  q: string; a: string; explain: string;
  choices?: string[]; accept?: string[]; rebus?: string;
  keepChoices?: boolean; lowRungInput?: 'typed-concept';
  tiles?: string[]; // sent to phones during a question instead of the answer
}

/** how this puzzle is answered at this rung: below 250 most choice puzzles hide their choices */
export type Input = 'choice' | 'number' | 'tiles' | 'exact' | 'typed';
export function inputFor(p: Puzzle): Input {
  switch (p.type) {
    case 'choice': return p.lowRungInput && p.rung < 250 ? 'typed' : 'choice';
    case 'number': return 'number';
    case 'tiles': return 'tiles';
    case 'typed-exact': return 'exact';
    default: return 'typed';
  }
}

const UNITS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

/** "thirty six", "one hundred and one", "two thousand" -> number, or null if it isn't a number in words */
export function wordsToNumber(s: string): number | null {
  const w = s.toLowerCase().replace(/-/g, ' ').replace(/\band\b/g, ' ').split(/\s+/).filter(Boolean);
  if (!w.length) return null;
  let total = 0, cur = 0;
  for (const x of w) {
    const u = UNITS.indexOf(x), t = TENS.indexOf(x);
    if (u >= 0) cur += u;
    else if (t >= 2) cur += t * 10;
    else if (x === 'hundred') cur = (cur || 1) * 100;
    else if (x === 'thousand') { total += (cur || 1) * 1000; cur = 0; }
    else if (x === 'million') { total += (cur || 1) * 1e6; cur = 0; }
    else if (x === 'billion') { total += (cur || 1) * 1e9; cur = 0; }
    else return null;
  }
  return total + cur;
}

/** lower case, no accents, no punctuation or spaces, no leading article; number words become digits */
export function clean(s: string): string {
  let t = String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  t = t.replace(/&/g, ' and ').replace(/[’'`]/g, '');
  const n = wordsToNumber(t.replace(/[^a-z\s-]/g, ' ').trim());
  if (n !== null && /[a-z]/.test(t)) return String(n);
  t = t.replace(/^(a|an|the)\s+/, '');
  return t.replace(/[^a-z0-9.]/g, '').replace(/\.(?!\d)/g, '');
}

/** a number typed on the keypad or in words; commas and spaces ignored */
export function cleanNumber(s: string): string {
  const t = String(s ?? '').replace(/[,\s£$€%]/g, '');
  if (/^-?\d+(\.\d+)?$/.test(t)) return String(+t);
  const n = wordsToNumber(String(s ?? ''));
  return n === null ? t.toLowerCase() : String(n);
}

export function distance(a: string, b: string): number {
  if (a === b) return 0;
  const m = a.length, n = b.length; if (!m || !n) return m + n;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}
const allowed = (len: number) => (len >= 9 ? 2 : len >= 5 ? 1 : 0);

/** every answer this puzzle accepts, cleaned */
export function accepted(p: Puzzle): string[] {
  return [...new Set([p.a, ...(p.accept || [])].map(clean).filter(Boolean))];
}

/** is v (a choice index, or what was typed) right? */
export function isRight(p: Puzzle, v: unknown): boolean {
  if (v === null || v === undefined || v === '') return false;
  const how = inputFor(p);
  if (how === 'choice') return typeof v === 'number' && p.choices?.[v] === p.a;
  const typed = String(v).slice(0, 80);
  if (how === 'number') {
    const got = cleanNumber(typed);
    return [p.a, ...(p.accept || [])].some(x => cleanNumber(x) === got);
  }
  const got = clean(typed); if (!got) return false;
  const ok = accepted(p);
  if (how === 'exact' || how === 'tiles') return ok.includes(got);
  return ok.some(x => x === got || (/[a-z]/.test(x) && distance(x, got) <= allowed(x.length)));
}

/** letter tiles for a tiles puzzle: the answer's letters, shuffled the same way on every phone */
export function tilesFor(p: Puzzle): string[] {
  if (p.tiles) return p.tiles;
  const letters = p.a.toUpperCase().replace(/[^A-Z]/g, '').split('');
  let seed = [...p.id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296);
  for (let i = letters.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [letters[i], letters[j]] = [letters[j], letters[i]]; }
  if (letters.join('') === p.a.toUpperCase().replace(/[^A-Z]/g, '') && letters.length > 1) letters.push(letters.shift()!);
  return letters;
}
