// The quick test before each pot: the quickest one to get it right picks the partner. Six kinds, so that no one sort of person wins them all: a question, a sum,
// a grab, a memory, a search and a sorting. No DOM. A phone is sent the test and never the answer.
export type Kind = 'ask' | 'sum' | 'grab' | 'where' | 'find' | 'sort';
export const KINDS: Kind[] = ['ask', 'grab', 'where', 'sum', 'find', 'sort'];
/** what a screen may see. grab: seconds at which each lump of coal shows and goes, and at which the gold comes. where: what hangs in each place, and for how long */
export interface Test { kind: Kind; q: string; opts: string[]; coal: [number, number][]; gold: number; hold: number; /** seconds to answer in, once it can be answered */ secs: number }
export interface Full { test: Test; /** the one to press; for sort, the order to press them in */ right: number[] }
/** seconds of Get ready before it starts */
export const LEAD = 3.2;
export const NAME: Record<Kind, [string, string]> = {
  ask: ['Quick question', 'Tap the right answer'], sum: ['Count the gold', 'Add it up, then tap the total'], grab: ['Grab the gold', 'Wait for the gold, then tap. Never tap coal'],
  where: ['Where was it?', 'Remember where everything is'], find: ['Odd one out', 'One bauble is different. Tap it'], sort: ['Smallest first', 'Tap them from smallest to biggest'],
};
/** the right answer is written first. Every one of these is meant to be quick, not clever */
export const EASY: [string, string, string, string][] = [
  ['Who pulls Santa\'s sleigh?', 'Reindeer', 'Horses', 'Dogs'], ['What goes on top of the tree?', 'A star', 'A sock', 'A carrot'], ['What is a snowman\'s nose?', 'A carrot', 'A banana', 'A button'], ['How many legs has a spider?', '8', '6', '10'],
  ['What colour is Rudolph\'s nose?', 'Red', 'Blue', 'Green'], ['What do bees make?', 'Honey', 'Milk', 'Jam'], ['Which animal says "quack"?', 'A duck', 'A cow', 'A sheep'], ['How many days are in a week?', '7', '5', '10'],
  ['What is frozen water?', 'Ice', 'Steam', 'Sand'], ['Which one can fly?', 'An owl', 'A penguin', 'A fox'], ['What do you put up for Santa?', 'A stocking', 'A tent', 'A kite'], ['Which is the biggest?', 'An elephant', 'A mouse', 'A cat'],
  ['What colour is a banana?', 'Yellow', 'Purple', 'Blue'], ['Where do fish live?', 'In water', 'In trees', 'In sand'], ['How many wheels has a bicycle?', '2', '3', '4'], ['What comes after Tuesday?', 'Wednesday', 'Monday', 'Friday'],
  ['Which one is hot?', 'The sun', 'Snow', 'Ice cream'], ['What do cows drink most?', 'Water', 'Milk', 'Juice'], ['What shape has three sides?', 'A triangle', 'A square', 'A circle'], ['What is a baby cat called?', 'A kitten', 'A puppy', 'A lamb'],
];
export const NORMAL: [string, string, string, string][] = [
  ['Which is a metal?', 'Gold', 'Amber', 'Coal'], ['What is the chemical symbol for gold?', 'Au', 'Go', 'Ag'], ['Which bird is said to steal shiny things?', 'The magpie', 'The robin', 'The swan'], ['How many gold rings in the song?', '5', '3', '7'],
  ['Which country gives London its Trafalgar Square tree?', 'Norway', 'Canada', 'Russia'], ['Who turned everything he touched to gold?', 'Midas', 'Hercules', 'Icarus'], ['What is a group of lions called?', 'A pride', 'A pack', 'A herd'], ['How many minutes in two hours?', '120', '90', '200'],
  ['What is the biggest planet?', 'Jupiter', 'Saturn', 'Earth'], ['Who wrote A Christmas Carol?', 'Dickens', 'Austen', 'Shakespeare'], ['Which month has the fewest days?', 'February', 'April', 'June'], ['What is the capital of Australia?', 'Canberra', 'Sydney', 'Perth'],
  ['How many sides has a snowflake?', '6', '5', '8'], ['Which is the longest river of these?', 'The Nile', 'The Thames', 'The Rhine'], ['What do you get for second place?', 'Silver', 'Bronze', 'Gold'], ['Which reindeer shares a name with a god of love?', 'Cupid', 'Comet', 'Vixen'],
  ['How many strings has a violin?', '4', '6', '5'], ['What is coal mostly made of?', 'Carbon', 'Iron', 'Salt'], ['Which ocean is the biggest?', 'The Pacific', 'The Atlantic', 'The Arctic'], ['What is a baby swan called?', 'A cygnet', 'A gosling', 'A chick'],
  ['Which is not a primary colour of paint?', 'Green', 'Red', 'Blue'], ['Which gift comes on the first day of Christmas?', 'A partridge', 'Two doves', 'A drummer'], ['How many Wise Men are usually shown?', '3', '4', '7'], ['What do you call frozen drips on a roof?', 'Icicles', 'Hail', 'Frost'],
  ['Which has the most legs?', 'A crab', 'An ant', 'A frog'], ['What is half of 90?', '45', '40', '35'], ['Which city has the Eiffel Tower?', 'Paris', 'Rome', 'Berlin'], ['Which is closest to the Sun?', 'Mercury', 'Venus', 'Mars'],
];
const PAIRS: [string, string][] = [['96', '69'], ['300', '800'], ['17', '71'], ['88', '86'], ['505', '550'], ['113', '131'], ['O', 'Q'], ['E', 'F']];
const rnd = (n: number) => Math.floor(Math.random() * n), one = <X>(l: X[]) => l[rnd(l.length)];
const mix = <X>(l: X[]) => { const a = l.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/** used: the questions already asked, so none comes twice */
export function make(kind: Kind, easy: boolean, used: string[]): Full {
  const t = (q: string, opts: string[], secs: number, more: Partial<Test> = {}): Test => ({ kind, q, opts, secs, coal: [], gold: 0, hold: 0, ...more });
  switch (kind) {
    case 'ask': { const all = easy ? EASY : NORMAL, left = all.filter(x => !used.includes(x[0])), x = one(left.length ? left : all), o = mix(x.slice(1)); used.push(x[0]); return { test: t(x[0], o, 10), right: [o.indexOf(x[1])] }; }
    case 'sum': { const l = easy ? [1 + rnd(5), 1 + rnd(5)] : [one([100, 200, 300]), one([50, 150, 250]), one([20, 40, 60, 80])], n = l.reduce((a, b) => a + b, 0), d = easy ? [1, -1, 2] : [10, -10, 100, -100, 50], o = mix([n, ...mix(d.filter(x => n + x > 0)).slice(0, 3).map(x => n + x)]); return { test: t(l.join(' + '), o.map(String), 10), right: [o.indexOf(n)] }; }
    case 'grab': { const coal: [number, number][] = []; let at = 1 + Math.random() * 1.6; for (let i = rnd(easy ? 2 : 3); i > 0; i--) { coal.push([at, at + 0.8]); at += 1.5 + Math.random() * 1.3; } return { test: t('', [], 2.5, { coal, gold: at }), right: [1] }; }
    case 'where': { const o = mix(['heart', 'claw', 'coal', '100', '500', '1000']).slice(0, easy ? 4 : 6), i = rnd(o.length); return { test: t(o[i], o, 6, { hold: easy ? 3.6 : 3 }), right: [i] }; }
    case 'find': { const p = easy ? ['', 'coal'] : one(PAIRS), n = easy ? 12 : 16, i = rnd(n), [a, b] = easy || Math.random() < 0.5 ? p : [p[1], p[0]]; return { test: t('', Array.from({ length: n }, (_, k) => (k === i ? b : a)), 9), right: [i] }; }
    default: { const n = easy ? 4 : 5, l: number[] = []; while (l.length < n) { const x = easy ? 1 + rnd(20) : 101 + rnd(899); if (!l.includes(x)) l.push(x); } return { test: t('', l.map(String), 11), right: l.map((_, i) => i).sort((a, b) => l[a] - l[b]) }; }
  }
}
/** seconds after the start at which it can be answered */
export const opens = (t: Test) => (t.kind === 'grab' ? t.gold : t.hold);
/** and seconds until it is over */
export const lasts = (t: Test) => opens(t) + t.secs;
export const fits = (f: Full, a: unknown): a is number[] => Array.isArray(a) && a.length <= f.right.length && a.every(x => Number.isInteger(x));
export const good = (f: Full, a: number[]) => a.length === f.right.length && a.every((x, i) => x === f.right[i]);
/** how a computer does: whether it gets it right, and how many seconds that takes. A little slower than somebody who is trying */
export function botGo(t: Test, lv: number): { right: boolean; secs: number } {
  const u = 0.75 + Math.random() * 0.9 - lv * 0.07, base = { ask: 3.6, sum: 4.6, grab: 0.62, where: 2.1, find: 3.6, sort: 5.4 }[t.kind]; return { right: Math.random() < 0.72 + lv * 0.07, secs: Math.min(t.secs - 0.3, base * u) };
}
