// The party layer: everything a "TV is the board, phones are the private controllers" game needs that is not the game itself.
// Rooms, joining, reconnecting, saving, computer players' seats, settings, removing players, hosting from a phone and
// watching on a TV all live in src/party/. A game brings three things and nothing else:
//   GameRules  the rules. No DOM, so they run on the TV, on a hosting phone and in Node tests.
//   TvGame     draws a view on the 1920x1080 stage.
//   PhoneGame  the player's screens.
// Secrets: the host holds the full state. Nothing leaves it except viewFor(state, rid), made separately for each phone
// and sent to that phone alone. The TV's own picture is drawn from viewFor(state, null), so it can't show a secret either.

import type { StartScene } from './start';
import type { OpenSeat } from '../seat';
import type { QuitMsg } from '../quit';
import type { BenchView } from './leg';
import type { PadButton } from './pad';

export interface Seat { rid: string; name: string; bot: boolean; level: number; online: boolean; joined: number; offAt: number }
export type SettingValue = string | number | boolean;
export interface PartyState {
  game: string; v: number;
  players: Record<string, Seat>;
  settings: Record<string, SettingValue>;
  /** somebody is playing alone: no lobby, and it starts by itself (solo in GameRules) */
  solo?: boolean;
  phase: { k: string };            // 'lobby' and 'over' are known to the party layer; the rest belong to the game
}
/** the least a view must hold for the party layer's own screens */
export interface PartyView {
  game: string; v: number; settings: Record<string, SettingValue>; phase: { k: string };
  players: { rid: string; name: string; bot: boolean; level: number; online: boolean }[];
}
export interface Setting { key: string; label: string; opts: { name: string; small?: string; v: SettingValue }[] }

/** the gamepad a game wants just now, for controllers paired to the TV (couch.ts). key: changes whenever the counting of presses starts again, such as each round.
 *  extra: what else its messages carry. soon: play hasn't begun, so the buttons are shown. role: what somebody is, if that differs from player to player */
export interface PadNow { key: string; buttons: PadButton[]; notches?: number; four?: boolean; taps?: boolean; extra?: object; soon?: boolean; role?(rid: string): string }

export interface GameRules<S extends PartyState = any, V extends PartyView = any> {
  id: string;                      // also the prefix for everything this game keeps on the device
  dir: string;                     // its folder on the site, such as 'mystery/'
  title: string; tagline: string;
  maxPlayers: number;
  settings: Setting[];
  levels: string[];                // how good computer players can be
  botNames: string[];
  /** why an option can't be chosen yet, in a few words; '' when it can */
  locked?(s: S, key: string, v: SettingValue): string;
  /** a fresh lobby. With prev, the same people and settings for another go */
  newGame(prev?: S): S;
  /** a seat was just filled in the lobby: give it whatever the game needs */
  seated(s: S, rid: string): void;
  /** '' when the game can start, else why not */
  canStart(s: S): string;
  start(s: S, now: number): void;
  /** something a phone sent. Untrusted: check everything */
  act(s: S, rid: string, action: any, now: number): void;
  /** let time pass. True if anything changed */
  advance(s: S, now: number): boolean;
  /** a saved game was just picked up again: restart whatever clock was running */
  wake(s: S, now: number): void;
  /** what one player may see; null = the TV, which everyone sees */
  viewFor(s: S, rid: string | null): V;
  /** for a game played on a gamepad: with this, Xbox controllers paired to the TV can play without a phone. Null when there is nothing to steer */
  pad?(s: S): PadNow | null;
  /** between games: the action for a controller's left bumper, right bumper or X button, such as another character. And the words for them */
  padPick?(s: S, rid: string, b: string): any;
  padWords?(s: S): [string, string][];
  /** for a game played in real time: what everyone may see just now, small and public (nothing secret, ever). When a phone hosts, it is sent to all the
   *  phones and any watching TV at once, liveRate times a second (10 unless told), and arrives at TvGame.live. Null when there is nothing going on */
  live?(s: S, now: number): unknown;
  /** the relay counts messages by the day, so ask for no more than the game needs; never over 15 */
  liveRate?: number;
  /** it can be played alone, started without a lobby (?solo): what is chosen then, and how many computers there are to play against */
  solo?: { set?: Record<string, SettingValue>; bots?: number };
  /** people may sit down while it is on, not only in the lobby (the tournament) */
  open?: boolean;
  /** the game to open next, all by itself, with this one kept for when everybody comes back; '' for now (the tournament) */
  next?(s: S): string;
  /** ?speed= for automated tests */
  speedUp(by: number): void;
}

/** rid: whose phone this is drawn on, when there is no TV. quiet: that phone is not the one making the sounds */
export interface TvInfo { code: string; joinUrl: string; now: number; dt: number; rid?: string; quiet?: boolean; /** this TV leaves the effects to the phones */ fx?: boolean }
/** x, y, width and height on the 1920x1080 stage */
export type Rect = [number, number, number, number];
/** whose phone the board is on. busy: that player's own screen is asking for something */
export interface Watcher { rid: string; now: number; busy: boolean }
export interface TvGame<V extends PartyView = any> {
  /** the picture and words this screen opens with, before the lobby */
  start?: StartScene;
  /** the tune for this moment: names in audio/, best first, so a missing file falls back to the next */
  music?(v: V): string[];
  /** what can be heard behind it all just now: looping recordings in audio/ and how loud (bed() in audio.ts). Under 0.3, so it never competes */
  air?(v: V): Record<string, number>;
  draw(g: CanvasRenderingContext2D, v: V, info: TvInfo): void;
  /** with no TV, phones show this picture themselves (board.ts). The part of the stage to show at the top of rid's phone just now,
   *  or null when that player's own screen needs all the room. Without this, the whole stage */
  frame?(v: V, me: Watcher): Rect | null;
  /** a snapshot from GameRules.live has arrived. at: the host's time when it was made */
  live?(d: any, at: number): void;
  /** pictures a second this game needs just now, on a TV set to the low picture too. Only for something fast: they cost a TV a lot */
  rate?(): number;
  /** its effects still make sense from several phones at once (nothing spoken), so the TV may hand them over */
  phoneFx?: boolean;
  /** stop sounds that are not party/audio.ts's */
  hush?(): void;
}

/** alone: there is no TV, so the board is at the top of this phone */
export interface PhoneCtx { rid: string; alone: boolean; now(): number; send(action: any): void; render(): void }
export interface PhoneGame<V extends PartyView = any> {
  /** the same picture, across the top of the phone's first page */
  start?: StartScene;
  /** extra things in the lobby, such as choosing a character */
  lobby(v: V, c: PhoneCtx): string;
  /** the screen, once the game is on. It is redrawn when key changes */
  screen(v: V, c: PhoneCtx): { key: string; body: string };
  /** a button with data-a="g-..." was pressed. True to redraw at once */
  press(a: string, b: HTMLElement, v: V, c: PhoneCtx): boolean;
  /** the screen has just been redrawn: scroll things back to where they were */
  drawn?(el: HTMLElement): void;
  /** a new view arrived: sounds, buzzes */
  changed(v: V, before: V | null, c: PhoneCtx): void;
  /** with no TV: does this player need their own screen now, more than the board? Without this, when there is anything to press */
  busy?(v: V, c: PhoneCtx): boolean;
  /** the how-to-play text on the join screen */
  rules: string;
}

/** messages, the same shape as the site's other games so a code typed into the wrong game is recognised */
export type ToHost = { t: 'hello'; rid: string; name: string; /** this phone's key in tournaments */ me?: string } | { t: 'act'; a: any } | { t: 'watch' } | { /** from the door of a game that has started (seat.ts) */ t: 'take'; rid: string } | { /** playing alone with a TV: another go */ t: 'again' } | { /** from the bench of a tournament game (leg.ts) */ t: 'swap' | 'warm' | 'cheer'; rid?: string; n?: number; e?: string } | QuitMsg;
export type ToPhone = { t: 'state'; s: PartyView; now: number; /** how long the host's clock has stood still while it couldn't hear the phones */ held?: number; /** a phone is hosting and no TV is watching */ alone?: boolean; /** the TV leaves the effects to the phones */ fx?: boolean; /** this is one game of a tournament: what to say about it */ cup?: string; /** and that it is one, all through it */ leg?: boolean; /** a phone is the host */ ph?: boolean; /** somebody is playing alone, and this is their phone */ solo?: boolean } | { t: 'bench'; d: BenchView } | { t: 'live'; d: any; now: number; held?: number } | { t: 'full' } | { t: 'wait'; seats?: OpenSeat[] };
