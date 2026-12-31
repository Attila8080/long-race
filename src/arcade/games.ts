// The machines that can be played: their rules. No DOM.
import type { Rules } from './machine';
import { LIST } from './list';
import { CRUMBS } from './crumbs/rules';
import { PRICKLE } from './prickle/rules';
export const GAMES: Record<string, Rules> = { crumbs: CRUMBS, prickle: PRICKLE };
export const READY = LIST.filter(m => GAMES[m.id]);
