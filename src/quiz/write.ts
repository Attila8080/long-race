// Compact question lists for the regional packs: one question a line, parts split by |, right answer first.
// Lines starting with # are notes. The right answer is then moved to a place worked out from the question itself, the same on every screen.
import type { Quiz, Guess, Order, Crowd, Era } from './content';
import { tag, type Pack } from '../pack';

const ERA: Record<string, Era> = { t: 'then', n: 'now', a: 'any' };
const lines = (text: string) => text.split('\n').map(l => l.trim()).filter(l => l && l[0] !== '#').map(l => l.split('|').map(x => x.trim()));
function add<T extends object>(pool: T[], pack: Pack, q: T) { tag(q, pack); pool.push(q); }
function seat(q: string, a: string[]): { a: string[]; ok: number } {
  const h = [...q].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7), ok = (h >>> 3) % a.length, wrong = a.slice(1);
  wrong.splice(ok, 0, a[0]); return { a: wrong, ok };
}
/** era|topic|question|right|wrong|wrong|wrong */
export const quiz = (pack: Pack, pool: Quiz[], text: string) => lines(text).forEach(([e, cat, q, ...a]) => add(pool, pack, { cat, era: ERA[e], q, ...seat(q, a) }));
/** era|topic|statement|T or F */
export const truth = (pack: Pack, pool: Quiz[], text: string) => lines(text).forEach(([e, cat, q, t]) => add(pool, pack, { cat, era: ERA[e], q, a: ['True', 'False'], ok: t === 'T' ? 0 : 1 }));
/** era|emoji|right|wrong|wrong|wrong */
export const emoji = (pack: Pack, pool: Quiz[], text: string) => lines(text).forEach(([e, pic, ...a]) => { const q = 'What do these emoji spell out?  ' + pic; add(pool, pack, { cat: 'Emoji', era: ERA[e], q, ...seat(q, a) }); });
/** era|question|answer|unit */
export const guess = (pack: Pack, pool: Guess[], text: string) => lines(text).forEach(([e, q, ans, unit]) => add(pool, pack, { q, ans: +ans, unit: unit || '', era: ERA[e] }));
/** question|first label|last label|four things in the right order */
export const order = (pack: Pack, pool: Order[], text: string) => lines(text).forEach(([q, first, last, ...items]) => add(pool, pack, { q, first, last, items }));
/** question|four answers */
export const crowd = (pack: Pack, pool: Crowd[], text: string) => lines(text).forEach(([q, ...a]) => add(pool, pack, { q, a }));
