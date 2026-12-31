// The games on the menu, in order. Nothing to edit here: the build fills it in from each game's own src/<game>/game.json (see games.mjs).
import type { KidSpec } from '../kids';
export interface MenuGame { dir: string; id: string; name: string; icon: string; sub: string; pic: string; big: string; kids?: KidSpec }
declare const __GAMES__: MenuGame[];
export const GAME_LIST: MenuGame[] = typeof __GAMES__ !== 'undefined' ? __GAMES__ : [];
