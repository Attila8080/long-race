// Phones alone, for the games from before the party layer (Xmas Quiz, The Long Race, Snakes & Ladders, 1000 to 1). Their TV screens draw on a
// canvas of their own; this lends them the phone's instead, so that board.ts can show their picture and one phone can make their sounds.
import { Board } from './board';
import type { Rect, TvGame, Watcher } from './types';

/** what such a TV screen has to offer */
export interface OldTv {
  cv: HTMLCanvasElement;
  /** drawing on someone else's canvas: where the 1920x1080 stage goes on it. The screen then leaves the canvas's size alone */
  place: DOMMatrix | null;
  /** draw, but make no sound */
  quiet: boolean;
  frame(): void;
}
export interface OldOpts<S> {
  tv: OldTv;
  /** point the screen's own drawing context at this one */
  onto(g: CanvasRenderingContext2D): void;
  /** the part of the stage to show just now; null when the player needs the room */
  crop(s: S, me: Watcher): Rect | null;
  /** something only this player sees, drawn on top */
  over?(g: CanvasRenderingContext2D): void;
  /** stop whatever is playing */
  hush(): void;
  now(): number; rid: string; busy(): boolean; loud: boolean;
}

export function oldBoard<S>(app: HTMLElement, o: OldOpts<S>): Board {
  const tv: TvGame = {
    draw(g, _v, i) { o.tv.cv = g.canvas; o.onto(g); o.tv.place = g.getTransform(); o.tv.quiet = !!i.quiet; o.tv.frame(); if (o.over) { g.setTransform(o.tv.place); o.over(g); } },
    frame: (v, me) => o.crop(v as unknown as S, me),
    hush: o.hush,
  };
  const b = new Board(tv, () => ({ code: '', joinUrl: '', now: o.now(), rid: o.rid }), o.loud, o.busy); document.body.insertBefore(b.el, app); return b;
}
/** the line at the bottom of the screen that says whether this phone makes the game's sounds */
export const speakerFoot = (b: Board) => (b.on ? `<p class="foot spk"><button data-a="speaker">${b.speaker ? "🔊 Game sound on this phone: on" : "🔇 Game sound on this phone: off"}</button></p>` : '');
/** everything in these games that asks the player for something */
export const OLD_ACTS = '.opt:not([disabled]),.rollbtn,.keypad button,.pickn button,.presents button,.tapbtn,.jplay button,.row2 .big,input';
