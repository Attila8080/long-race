// Are two answers the same? The spelling, plurals and small words are forgiven the way Champions' boards forgive them
// (src/champions/match.ts); on top of that, words that mean the same thing count as the same word. No DOM.
import { find, norm } from '../champions/match';
import { ALIKE, type Line } from './lines';
const word = new Map<string, string>(); ALIKE.forEach(g => g.forEach(w => { if (!word.has(norm(w))) word.set(norm(w), norm(g[0])); }));
const twoWords: [RegExp, string][] = [[/\bfather christmas\b/g, 'santa'], [/\bsanta claus\b/g, 'santa'], [/\bfalse teeth\b/g, 'falseteeth'], [/\bwheelie bins?\b/g, 'bin']];
export function plain(t: string): string { let s = t.toLowerCase(); twoWords.forEach(([a, b]) => { s = s.replace(a, b); }); return norm(s).split(' ').map(w => word.get(w) || w).join(' '); }
/** which of a line's own answers this is, or -1 */
export function place(l: Line, text: string): number { return find(plain(text), l.likely.concat(l.daft).map(a => a.map(plain))); }
export function same(l: Line, a: string, b: string): boolean {
  const x = plain(a), y = plain(b); if (!a || !b) return false; if (x === y) return x !== '' || a.trim().toLowerCase() === b.trim().toLowerCase(); if (!x || !y) return false;
  const i = place(l, a), j = place(l, b); if (i >= 0 && j >= 0) return i === j;
  return find(x, [[y]]) >= 0 || find(y, [[x]]) >= 0;
}
/** Grandma is watching: a short list of words that a phone hands back */
const RUDE = /\b(f+u+c+k\w*|s+h+i+t+\w*|bullsh\w*|c+u+n+t\w*|w+a+n+k\w*|bollock\w*|bastard\w*|bitch\w*|dick\w{0,4}head\w*|twat\w*|slut\w*|whore\w*|nigg\w+|fag|faggot\w*|paki\w*|spastic\w*|retard\w*|penis\w*|vagina\w*|porn\w*|sex\w*|rape\w*|motherf\w*)\b/i;
export const rude = (t: string) => RUDE.test(t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[@4]/g, 'a').replace(/[1!]/g, 'i').replace(/0/g, 'o').replace(/[$5]/g, 's').replace(/3/g, 'e').replace(/[*._-]/g, ''));
