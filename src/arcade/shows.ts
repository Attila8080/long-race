// The machines' pictures and sounds, by name. Pages only.
import type { Show } from './machine';
import { crumbsShow } from './crumbs/show';
import { prickleShow } from './prickle/show';
export const SHOWS: Record<string, Show> = { crumbs: crumbsShow, prickle: prickleShow };
