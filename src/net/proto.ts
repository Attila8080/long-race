// Messages between the TV (host) and the phones, on top of the relay.
import type { Action, State } from '../game/engine';

export type ToHost =
  | { t: 'hello'; rid: string; name: string }
  | { t: 'team'; team: number }
  | { t: 'act'; x: Action }
  | { t: 'start' };

export type ToPhone =
  | { t: 'state'; s: State; now: number };
