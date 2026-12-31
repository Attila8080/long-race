// Quiz Race messages between the TV and the phones, on top of the relay.
import type { State } from './engine';
import type { OpenSeat } from '../seat';
import type { QuitMsg } from '../quit';

export type ToHost =
  | { t: 'hello'; rid: string; name: string }
  | { t: 'take'; rid: string } // from the door of a race that has started (../seat.ts)
  | { t: 'watch' }
  | QuitMsg
  | { t: 'pace'; p: number }
  | { t: 'color' }
  | { t: 'start' }
  | { t: 'again' }
  | { t: 'ans'; r: number; v: any }
  | { t: 'opt'; a: string; n?: number; r?: string; pw?: string };  // the first phone in changes the game options

export type ToPhone =
  | { t: 'state'; s: State; now: number; tv?: boolean; /** a phone is the host */ ph?: boolean }
  | { t: 'full' }
  | { t: 'wait'; seats?: OpenSeat[] }
  | { t: 'fammsg'; m: string };   // the host went back to the main menu
