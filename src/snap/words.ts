// What each round is called and how it is explained, the same on the TV and on phones.
import { T, THEMES, type Kind, type View } from './engine';
export const ROUND: Record<Kind, { name: string; how: string; go: string }> = {
  warm: { name: 'Say cheese', how: 'Name every picture. 50 points each, and 100 more for the full set.', go: 'Name them all!' },
  streak: { name: 'Quick snaps', how: 'One picture at a time. Get four in a row to spell SNAP for 100 more.', go: "What's this?" },
  board: { name: 'Pick a cracker', how: 'Choose a theme, name all six. 100 each, and 200 more for the full set. Miss any and the others can take them.', go: 'Name all six!' },
  frost: { name: 'On ice', how: 'The picture is frozen solid. Name it early for 100 points. It drops as the ice melts.', go: "What's under the ice?" },
  final: { name: 'The Twelve Pics of Christmas', how: 'Twelve pictures. 100 each, and big bonuses for 8, 10 or all 12. You have two clues.', go: 'Name all twelve!' },
};
/** in teams the final is a race for each picture */
export const how = (v: View) => (v.step!.kind === 'final' && !v.solo ? 'Twelve pictures. Each goes to the side that names it first. 100 each, and 500 more to share for the side with the most.' : ROUND[v.step!.kind].how);
export const nameOf = (v: View, id: string) => { const x = v.sides.find(s => s.id === id) || v.players.find(p => p.rid === id); return x ? x.name : ''; };
export const poss = (n: string) => n + (/s$/.test(n) ? "'" : "'s");
export const theme = (t: string) => (THEMES[t] || ['', ''])[0];
export const icon = (t: string) => (THEMES[t] || ['', ''])[1];
export const picUrl = (id: string) => `pics/${id}.jpg`;
/** when, after the answers start turning over, the points land and the cracker goes off */
export const landAt = (n: number) => n * T.each + 300;
export const bangAt = (n: number) => n * T.each + T.show * 0.75;
/** S, N, A, P: how many letters are lit after a run of right answers */
export const lit = (run: number) => (run ? ((run - 1) % 4) + 1 : 0);
/** fetch pictures ahead, and let go of the ones that have been and gone */
const cache = new Map<string, HTMLImageElement>();
export function fetchPics(ids: string[]) { cache.forEach((_, k) => { if (!ids.includes(k)) cache.delete(k); }); ids.forEach(getPic); }
export function getPic(id: string) { let i = cache.get(id); if (!i) { i = new Image(); i.src = picUrl(id); cache.set(id, i); } return i; }
