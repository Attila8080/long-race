// The games on the menu, in order. Nothing to edit here: the build fills it in from each game's own src/<game>/game.json (see games.mjs).
import type { KidSpec } from '../kids';
export interface MenuGame { dir: string; id: string; name: string; icon: string; sub: string; pic: string; big: string; group: string; badges: string[]; kids?: KidSpec; /** how it is played in a tournament, see games.mjs */ cup?: CupPlay[] }
export interface CupPlay { name?: string; set?: Record<string, string | number | boolean>; score: string; mins: number; min?: number; max?: number }
declare const __GAMES__: MenuGame[];
export const GAME_LIST: MenuGame[] = typeof __GAMES__ !== 'undefined' ? __GAMES__ : [];

// The groups on the front page and the badges a game can wear (as many as it likes): add a line to groups.json for a new one.
import all from './groups.json';
export interface Group { id: string; name: string; sub: string; /** folders of the games pictured on it */ show: string[] }
export interface Badge { id: string; name: string; icon: string }
export const BADGES: Badge[] = all.badges;
export const gamesIn = (group: string) => GAME_LIST.filter(g => g.group === group);
/** groups with something in them */
export const GROUPS: Group[] = (all.groups as Group[]).filter(g => gamesIn(g.id).length);
