// What a machine in the arcade has to bring. The rules half has no DOM, so it runs on the TV, on a hosting phone and in tests;
// the picture half (Show) is only loaded by pages. Everything round it (lobby, tickets, high scores, pads, snapshots) is the arcade's.
import type { PadButton, PadMsg } from '../party/pad';
import type { G2 } from '../party/stage';

/** somebody at the machine. i: their place in the arcade's list, which is also their colour */
export interface Who { rid: string; i: number }
export interface Opts { seed: number; /** 0 gentle, 1 classic, 2 fierce */ pace: number }
/** something that happened, for sounds and sparks. n counts up; who: a person's i, or -1 */
export interface Ev { n: number; k: string; x: number; y: number; who: number; z: number }
/** the least a world must hold. It has to survive JSON, because the host saves it */
export interface World { t: number; done: boolean; /** goes up when a phone needs telling something new, such as a change of side */ mark: number; ev: Ev[]; who: Who[]; pts: number[] }
export interface Rules<W extends World = any, S = any> {
  id: string;
  /** the machine's own buttons, one to four */
  buttons: PadButton[]; /** four ways only, like an old stick */ four: boolean; /** or eight ways: each way is full or nothing. Fewer messages than a stick with stops */ eight?: boolean; /** only presses count: no stick, and letting go says nothing. For quick tapping */ taps?: boolean;
  make(who: Who[], o: Opts): W;
  /** one sixtieth of a second */
  step(w: W): void;
  /** somebody's stick and buttons. taps: presses since the last message, for each button */
  hear(w: W, i: number, m: PadMsg, taps: number[]): void;
  /** play for somebody: a computer player, or a phone that has gone. Called before each step */
  think(w: W, i: number, level: number): void;
  /** what somebody is just now, in a word or two for their phone */
  role(w: W, i: number): string;
  /** the picture of this moment: plain, small, and all that anybody needs to draw it. Sent to phones when there is no TV */
  snap(w: W): S;
}
export interface Shot { /** somebody's own screen, or null for the TV */ me: number; now: number; dt: number; name(i: number): string }
export interface Show<S = any> {
  /** a picture between two snapshots, k of the way from a to b (k above 1: a little further on) */
  mix(a: S, b: S, k: number): S;
  /** the machine's screen on the 1920x1080 stage. On a phone the canvas is already moved, so draw as if it were the TV */
  draw(g: G2, s: S, c: Shot): void;
  /** the scores along the top of the TV */
  hud(g: G2, s: S, c: Shot): void;
  /** what a phone looks at: the middle, and how much of the stage's width at least */
  look(s: S, me: number): { x: number; y: number; w: number };
  /** one line for the top of a phone: time left, and so on */
  line(s: S, me: number): string;
  /** somebody's own figure, for their phone */
  face(role: string, i: number): HTMLCanvasElement;
  hear(e: Ev, s: S): void;
  /** sounds that come from the picture and not from an event */
  tick?(s: S, was: S | null): void;
  /** sparks and the like start afresh */
  reset(): void;
  tune: string[];
}
export const DT = 1 / 60;
export const say = (w: World, k: string, x = 0, y = 0, who = -1, z = 0) => { w.ev.push({ n: (w.ev.length ? w.ev[w.ev.length - 1].n : 0) + 1, k, x: Math.round(x), y: Math.round(y), who, z }); if (w.ev.length > 14) w.ev.shift(); };
/** the same numbers from the same seed, everywhere */
export function dice(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** a die whose place is kept in the world, so a saved game goes on the same */
export const roll = (w: { die: number }) => { w.die = (w.die + 1) | 0; return dice(w.die * 7919)(); };
