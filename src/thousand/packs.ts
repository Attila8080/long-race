// 1000 to 1: which regional pack each puzzle is in, and how a pack words it.
import type { Puzzle } from './check';
import PUZZLES_JSON from './puzzles.json';
import { UK, US, GL } from './regional';
import { tag, fits, isLocal, words, packOf, type Pack } from '../pack';

const lines = (text: string) => text.split('\n').filter(l => l.trim() && l[0] !== '#');
const hash = (s: string) => [...s].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
const TYPES: Record<string, Puzzle['type']> = { c: 'choice', n: 'number', t: 'typed', x: 'typed-exact', u: 'tiles' };
/** one line of regional.ts */
function read(line: string, id: string): Puzzle {
  const [rung, cat, kind, q, a, explain, rest = ''] = line.split('|').map(x => x.trim()), more = rest ? rest.split(';').map(x => x.trim()) : [];
  const p: Puzzle = { id, est: +rung, rung: +rung, cat, type: TYPES[kind], q, a, explain };
  if (kind === 'c') { const at = (hash(q) >>> 3) % (more.length + 1); p.choices = [...more]; p.choices.splice(at, 0, a); p.keepChoices = true; }
  else if (more.length) p.accept = more;
  return p;
}
const regional = (pack: Pack, letter: string, text: string) => lines(text).map((l, i) => { const p = read(l, letter + String(i + 1).padStart(3, '0')); tag(p, pack); return p; });

const BASE = PUZZLES_JSON as unknown as Puzzle[];
/** every puzzle: the 534 that came first, then each pack's own */
export const PUZZLES: Puzzle[] = [...BASE, ...regional('uk', 'U', UK), ...regional('us', 'A', US), ...regional('gl', 'G', GL)];
export const BY_ID = new Map(PUZZLES.map(p => [p.id, p]));

// the first 534: these don't work everywhere
const put = (packs: Pack[], ids: string) => ids.split(' ').forEach(i => tag(BY_ID.get('K' + i)!, ...packs));
put(['uk'], '035 094 120 324');
put(['uk', 'us'], '243 267 285 323 380 390 412 418 501');
put(['uk', 'gl'], '006 298 387');

/** a pack's own version of a puzzle */
const swaps: Partial<Record<Pack, Record<string, Partial<Puzzle>>>> = { us: {}, gl: {} };
const set = (pack: 'us' | 'gl', id: string, p: Partial<Puzzle>) => { swaps[pack]![id] = p; };
/** the same sum in feet, miles or pounds: the numbers stay as they are */
function units(ids: string, ...change: [RegExp, string][]) {
  for (const n of ids.split(' ')) {
    const p = BY_ID.get('K' + n)!, f = (t: string) => change.reduce((x, [a, b]) => x.replace(a, b), t);
    set('us', 'K' + n, { q: f(p.q), explain: f(p.explain), ...(p.choices ? { a: f(p.a), choices: p.choices.map(f) } : {}) });
  }
}
units('197 283 293', [/(\d) m\b/g, '$1 ft']);
units('263 532', [/(\d) cm\b/g, '$1 inches']);
units('130', [/litre/g, 'gallon']);
units('450 477', [/km\/h/g, 'mph'], [/\bkm\b/g, 'miles']);
units('047', [/kilogram/g, 'pound']);
units('174', [/(\d) kg/g, '$1 lb'], [/How many kg/g, 'How many pounds'], [/\bkg\b/g, 'lb']);
units('145', [/In a queue/g, 'In a line of people'], [/in the queue/g, 'in the line']);
set('us', 'K005', { q: 'At what temperature in Fahrenheit does pure water freeze?', a: '32', choices: ['0', '32', '50', '100'], explain: '32°F, which is 0°C.' });
set('us', 'K025', { q: 'How many players does a soccer team have on the field?' });
set('us', 'K027', { explain: 'Armstrong stepped out first, on July 20, 1969.' });
set('us', 'K050', { choices: ['A yard', 'An inch', 'A foot', 'Six inches'], a: 'A yard', explain: 'A yard is 36 inches, or three feet.' });
set('us', 'K083', { q: 'How many lines does a standard music staff have?', explain: 'Five lines, with four spaces between them.' });
set('us', 'K137', { q: 'Which is heavier: a ton of bricks or 2,000 pounds of feathers?', explain: 'A US ton is 2,000 pounds.' });
set('us', 'K236', { q: 'A hot dog and a bun cost $1.10 together. The hot dog costs $1 more than the bun. How many cents does the bun cost?', explain: 'If the bun is 5 cents, the hot dog is $1.05, and together they make $1.10. Most people say 10 cents.' });
set('us', 'K373', { q: 'You have two coins that add up to 30 cents. One of them is not a quarter. What are they? Type the value of the larger coin in cents.', a: '25', explain: "One of them isn't a quarter, but the other one is: a quarter and a nickel." });
set('us', 'K367', { a: '2.5 miles', choices: ['2.5 miles', '50 miles', '250 miles', '600 miles'], explain: 'Big Diomede (Russia) and Little Diomede (USA) are about 2.4 miles apart.' });
set('gl', 'K027', { explain: 'Armstrong stepped out first, in July 1969.' });
set('gl', 'K224', { a: '42.2 km', choices: ['32.2 km', '42.2 km', '50 km', '26.2 km'], accept: ['42 km', '42.2', '42', '42.195 km', '42.195'], explain: 'About 26.2 miles.' });
set('gl', 'K236', { q: 'A pen and a pad cost 110 rupees together. The pen costs 100 rupees more than the pad. How many rupees does the pad cost?', explain: 'If the pad is 5 rupees, the pen is 105, and together they make 110. Most people say 10.' });
set('gl', 'K373', { q: 'You have two coins that add up to 30 cents. One of them is not a 20-cent coin. What are they? Type the value of the larger coin in cents.', explain: "One of them isn't a 20-cent coin, but the other one is: a 20 and a 10." });

/** the puzzle as this pack words it. The original is never changed. */
export function wording(p: Puzzle, pack?: Pack): Puzzle {
  const v = packOf(pack), change = swaps[v]?.[p.id];
  if (v !== 'us') return change ? { ...p, ...change } : p;
  if (isLocal(p, 'us')) return p.cat === 'Maths' ? { ...p, cat: 'Math' } : p;
  // "football" stays as it is in the puzzle about words that start with "foot"
  const w = (t: string) => (/foot/i.test(p.a) ? t : words(t, 'us')), n = { ...p, ...change };
  return { ...n, q: w(n.q), a: w(n.a), explain: w(n.explain), cat: n.cat === 'Maths' ? 'Math' : w(n.cat), ...(n.choices ? { choices: n.choices.map(w) } : {}) };
}
/** the puzzles this pack can use; own = only the pack's own, or only the ones shared with other packs */
export const inPack = (pack?: Pack) => PUZZLES.filter(p => fits(p, packOf(pack)));
export const ownPuzzle = (p: Puzzle, pack?: Pack) => isLocal(p, packOf(pack));
