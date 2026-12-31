// The machines that can be played: their rules. No DOM.
import type { Rules } from './machine';
import { LIST } from './list';
import { CRUMBS } from './crumbs/rules';
import { PRICKLE } from './prickle/rules';
import { LARK } from './lark/rules';
import { PEARL } from './pearl/rules';
import { WINGS } from './wings/rules';
import { LETTUCE } from './lettuce/rules';
import { HOP } from './hop/rules';
import { MOLES } from './moles/rules';
import { COAST } from './coast/rules';
import { SHEEP } from './sheep/rules';
import { CELLAR } from './cellar/rules';
import { FROTH } from './froth/rules';
import { SPORTS } from './sports/rules';
import { SWARM } from './swarm/rules';
export const GAMES: Record<string, Rules> = { crumbs: CRUMBS, prickle: PRICKLE, swarm: SWARM, lark: LARK, pearl: PEARL, wings: WINGS, lettuce: LETTUCE, hop: HOP, moles: MOLES, coast: COAST, sheep: SHEEP, cellar: CELLAR, froth: FROTH, sports: SPORTS };
export const READY = LIST.filter(m => GAMES[m.id]);
