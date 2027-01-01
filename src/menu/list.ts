// The games on the menu, in order. Nothing to edit here: the build fills it in from each game's own src/<game>/game.json (see games.mjs).
import type { KidSpec } from '../kids';
export interface MenuGame { dir: string; id: string; name: string; icon: string; sub: string; pic: string; big: string; group: string; badges: string[]; /** it can be started for one person at once, with no lobby */ solo?: boolean; kids?: KidSpec; /** how it is played in a tournament, see games.mjs */ cup?: CupPlay[];
  /** several tiles in place of one, all opening the same page */ tiles?: { id: string; name: string; icon: string; sub: string; pic: string; with: string }[];
  /** this tile's setting, chosen when it opens: 'machine:crumbs' */ with?: string }
export interface CupPlay { name?: string; set?: Record<string, string | number | boolean>; score: string; mins: number; min?: number; max?: number }
declare const __GAMES__: MenuGame[];
export const GAME_LIST: MenuGame[] = typeof __GAMES__ !== 'undefined' ? __GAMES__ : [];

// The groups on the front page and the badges a game can wear (as many as it likes): add a line to groups.json for a new one.
import all from './groups.json';
export interface Group { id: string; name: string; sub: string; /** folders of the games pictured on it */ show: string[] }
export interface Badge { id: string; name: string; icon: string }
export const BADGES: Badge[] = all.badges;
/** what can be picked in a group: a game with tiles of its own is there once for each */
export const gamesIn = (group: string) => {
  const l: MenuGame[] = []; GAME_LIST.forEach(g => { if (g.group !== group) return; if (!g.tiles) l.push(g); else g.tiles.forEach(t => l.push({ ...g, ...t, big: '', tiles: undefined })); }); return l;
};
/** a tile's setting, for the address of its page. The host reads it (picked in src/party/host.ts) */
export const withQ = (g: MenuGame, sep: string) => (g.with ? sep + 'with=' + g.with : '');
/** groups with something in them */
export const GROUPS: Group[] = (all.groups as Group[]).filter(g => gamesIn(g.id).length);
/** how many there are to pick from */
export const howMany = () => GROUPS.reduce((n, g) => n + gamesIn(g.id).length, 0);
