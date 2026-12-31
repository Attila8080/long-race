// The machines that can be played: their rules. No DOM.
import type { Rules } from './machine';
import { LIST } from './list';
import { CRUMBS } from './crumbs/rules';
import { PRICKLE } from './prickle/rules';
import { LARK } from './lark/rules';
import { PEARL } from './pearl/rules';
import { SWARM } from './swarm/rules';
export const GAMES: Record<string, Rules> = { crumbs: CRUMBS, prickle: PRICKLE, swarm: SWARM, lark: LARK, pearl: PEARL };
export const READY = LIST.filter(m => GAMES[m.id]);
