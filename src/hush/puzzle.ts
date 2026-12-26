// The puzzles: four things to go in four places, and clues that only fit one way of doing it. Each player is told a different clue, so they
// have to talk. Everything here is made up on the spot. No DOM.
export interface Clue { text: string; ok: (p: number[]) => boolean }
export interface Puzzle { skin: 'gifts' | 'fuses'; /** the four places */ slots: { name: string; icon: string }[]; items: { name: string; icon: string }[]; /** which item goes in each place */ ans: number[]; clues: string[] }

const KIDS = ['Poppy', 'Alfie', 'Maisie', 'Oscar', 'Ruby', 'Finn', 'Daisy', 'Theo', 'Nell', 'Jack', 'Ivy', 'Sam'];
const PETS = [['cat', '🐱'], ['dog', '🐶'], ['rabbit', '🐰'], ['goldfish', '🐟'], ['parrot', '🐦'], ['tortoise', '🐢']];
const GIFTS = [['teddy', '🐻'], ['drum', '🥁'], ['football', '⚽'], ['guitar', '🎸'], ['paint set', '🎨'], ['train', '🚂'], ['robot', '🤖'], ['telescope', '🔭'], ['bike', '🚲'], ['book', '📖'], ['trumpet', '🎺'], ['skateboard', '🛹']];
const FUSES = [['red', '🔴'], ['blue', '🔵'], ['yellow', '🟡'], ['green', '🟢']];

const mix = <X>(a: X[], r: () => number) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const ALL: number[][] = []; (function go(p: number[]) { if (p.length === 4) { ALL.push(p); return; } for (let i = 0; i < 4; i++) if (!p.includes(i)) go(p.concat(i)); })([]);
export const fits = (clues: Clue[]) => ALL.filter(p => clues.every(c => c.ok(p)));

function giftClues(kids: string[], pets: string[], items: string[], ans: number[], easy: boolean, r: () => number): Clue[] {
  const strong: Clue[] = [], weak: Clue[] = [];
  for (let k = 0; k < 4; k++) {
    const a = ans[k], rest = mix([0, 1, 2, 3].filter(i => i !== a), r), [x, y] = r() < 0.5 ? [a, rest[0]] : [rest[0], a];
    strong.push({ text: `The ${items[a]} is for whoever has the ${pets[k]}.`, ok: p => p[k] === a });
    weak.push({ text: `${kids[k]} asked for the ${items[x]} or the ${items[y]}.`, ok: p => p[k] === x || p[k] === y });
    weak.push({ text: `The ${items[rest[1]]} is not for whoever has the ${pets[k]}.`, ok: p => p[k] !== rest[1] });
    weak.push({ text: `${kids[k]} doesn't want the ${items[rest[2]]} or the ${items[rest[0]]}.`, ok: p => p[k] !== rest[2] && p[k] !== rest[0] });
    weak.push({ text: `${kids[k]} already has one like the ${items[rest[1]]}.`, ok: p => p[k] !== rest[1] });
  }
  return mix(strong, r).slice(0, easy ? 2 : 1).concat(mix(weak, r));
}
function fuseClues(n: string[], ans: number[], easy: boolean, r: () => number): Clue[] {
  const at = (p: number[], i: number) => p.indexOf(i), strong: Clue[] = [], weak: Clue[] = [], th = ['first', 'second', 'third', 'last'];
  for (let i = 0; i < 4; i++) {
    const a = at(ans, i); strong.push({ text: `The ${n[i]} plug goes ${th[a]}.`, ok: p => at(p, i) === a });
    if (a === 0 || a === 3) weak.push({ text: `The ${n[i]} plug goes at one of the ends.`, ok: p => at(p, i) === 0 || at(p, i) === 3 }); else weak.push({ text: `The ${n[i]} plug isn't at either end.`, ok: p => at(p, i) === 1 || at(p, i) === 2 });
    for (let j = 0; j < 4; j++) {
      if (i === j) continue; const b = at(ans, j); if (a < b) weak.push({ text: `The ${n[i]} plug is somewhere left of the ${n[j]} one.`, ok: p => at(p, i) < at(p, j) });
      if (i < j) weak.push(Math.abs(a - b) === 1 ? { text: `The ${n[i]} and ${n[j]} plugs are next to each other.`, ok: p => Math.abs(at(p, i) - at(p, j)) === 1 } : { text: `The ${n[i]} and ${n[j]} plugs are not next to each other.`, ok: p => Math.abs(at(p, i) - at(p, j)) !== 1 });
    }
    const no = mix([0, 1, 2, 3].filter(x => x !== a), r)[0]; weak.push({ text: `The ${n[i]} plug doesn't go ${th[no]}.`, ok: p => at(p, i) !== no });
  }
  return (easy ? mix(strong, r).slice(0, 1) : []).concat(mix(weak, r));
}
/** want: at least this many clues, so that everybody has one of their own */
export function puzzle(skin: Puzzle['skin'], want: number, easy: boolean, r: () => number = Math.random): Puzzle {
  const ans = ALL[Math.floor(r() * 24)], gifts = skin === 'gifts', kids = mix(KIDS, r).slice(0, 4), pets = mix(PETS, r).slice(0, 4), items = (gifts ? mix(GIFTS, r) : FUSES).slice(0, 4);
  const pool = gifts ? giftClues(kids, pets.map(p => p[0]), items.map(i => i[0]), ans, easy, r) : fuseClues(items.map(i => i[0]), ans, easy, r);
  // clues that help, until only one answer is left; then drop any that turned out not to be needed; then make the numbers up
  let use: Clue[] = [], left = 24; for (const c of pool) { const n = fits(use.concat(c)).length; if (n < left) { use.push(c); left = n; } if (left === 1) break; }
  for (const c of use.slice().reverse()) if (fits(use.filter(x => x !== c)).length === 1) use = use.filter(x => x !== c);
  for (const c of pool.slice().reverse()) { if (use.length >= want) break; if (!use.includes(c)) use.push(c); }
  return { skin, slots: gifts ? kids.map((k, i) => ({ name: k, icon: pets[i][1] })) : ['First', 'Second', 'Third', 'Last'].map((name, i) => ({ name, icon: String(i + 1) })), items: items.map(([name, icon]) => ({ name, icon })), ans, clues: mix(use, r).map(c => c.text) };
}
