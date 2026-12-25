// Quiz Race messages between the TV and the phones, on top of the relay.
import type { State } from './engine';

export type ToHost =
  | { t: 'hello'; rid: string; name: string }
  | { t: 'watch' }
  | { t: 'pace'; p: number }
  | { t: 'color' }
  | { t: 'start' }
  | { t: 'again' }
  | { t: 'ans'; r: number; v: any }
  | { t: 'opt'; a: string; n?: number; r?: string; pw?: string };  // the first phone in changes the game options

export type ToPhone =
  | { t: 'state'; s: State; now: number; tv?: boolean }
  | { t: 'full' }
  | { t: 'bye' }
  | { t: 'fammsg'; m: string };   // the host went back to the main menu
