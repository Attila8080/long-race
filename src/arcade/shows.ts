// The machines' pictures and sounds, by name. Pages only.
import type { Show } from './machine';
import { crumbsShow } from './crumbs/show';
import { prickleShow } from './prickle/show';
import { swarmShow } from './swarm/show';
import { larkShow } from './lark/show';
import { pearlShow } from './pearl/show';
import { wingsShow } from './wings/show';
import { lettuceShow } from './lettuce/show';
import { hopShow } from './hop/show';
import { molesShow } from './moles/show';
import { coastShow } from './coast/show';
import { sheepShow } from './sheep/show';
import { cellarShow } from './cellar/show';
import { frothShow } from './froth/show';
import { sportsShow } from './sports/show';
import { gooseShow } from './goose/show';
import { stompShow } from './stomp/show';
export const SHOWS: Record<string, Show> = { crumbs: crumbsShow, prickle: prickleShow, swarm: swarmShow, lark: larkShow, pearl: pearlShow, wings: wingsShow, lettuce: lettuceShow, hop: hopShow, moles: molesShow, coast: coastShow, sheep: sheepShow, cellar: cellarShow, froth: frothShow, sports: sportsShow, goose: gooseShow, stomp: stompShow };
