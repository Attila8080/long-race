// Nobody loses an answer, a roll or a tap to a bad connection. For Xmas Quiz, Snakes & Ladders and The Long Race.
//   GameClock  (the host): the game's own clock, which stands still while the host can't be reached. A link can also be dead while it still
//              looks open, so the host asks the relay for a sign of life every 2 seconds, and replaces a link that doesn't answer.
//   Sure       (a phone): what the player just did is sent again if the host turns out not to have heard it.
//   holdTaps   (a phone): redrawing takes the button away from under a finger and the tap is lost, so redraws wait until it lifts.
import type { RelayClient } from './net/relay';

const ASK = 2000, QUIET = 3500;

export class GameClock {
  private lag = 0; private at = Date.now(); private asked = 0; private tested = 0; private was = false; private settle = 0;
  /** playing: a game is on, with people in it. back: the link works again, so tell everyone what time it is */
  constructor(private client: () => RelayClient | null, private playing: () => boolean, private back: () => void) {}
  /** the time in the game. It never runs ahead of the real time */
  now() { return Date.now() - this.lag; }
  /** the game's clock minus the real one, for the screens */
  get offset() { return -this.lag; }
  /** call many times a second, before moving the game on */
  tick() {
    const now = Date.now(), dt = now - this.at; this.at = now;
    const c = this.client(); if (!c) return;
    let cut = now < this.settle;
    if (this.playing()) {
      if (!c.connected) cut = true;
      else {
        if (now - this.asked > ASK) { this.asked = now; c.send({ k: 'ping', t: now }); }
        cut = now - c['lastHeard'] > QUIET;
        if (cut && now - this.tested > QUIET) { this.tested = now; c.wake(); } // asks once more, and lets go of a dead link
      }
    }
    if (cut) this.lag += Math.max(0, dt); else if (this.was) this.back();
    this.was = cut;
  }
  /** a saved game goes on from the moment it was saved, once the phones have had 3 seconds to come back. savedAt: this clock's time then */
  resume(savedAt: number) { this.lag = Math.max(0, Date.now() - savedAt); this.settle = Date.now() + 3000; }
}

export class Sure<M> {
  private m: M | null = null; private open: () => boolean = () => false; private sentAt = 0; private since = 0; private tries = 0;
  constructor(private send: (m: M) => void, connected: () => boolean, private hello: () => void) {
    // no news since: ask the host how things stand
    setInterval(() => { if (this.m && connected() && Date.now() - this.sentAt > 2000) { this.sentAt = Date.now(); this.hello(); } }, 500);
  }
  /** open: is the host still waiting for this, going by the last we heard from it? */
  do(m: M, open: () => boolean) { this.m = m; this.open = open; this.tries = 0; this.sentAt = this.since = Date.now(); this.send(m); }
  /** call when the host has said how things stand */
  check() {
    if (!this.m) return;
    if (!this.open()) { this.m = null; return; }
    if (Date.now() - this.since < 1500) return; // it may have crossed with ours
    if (++this.tries > 3) { this.m = null; return; } // heard, but not allowed
    this.since = this.sentAt = Date.now(); this.send(this.m);
  }
}

/** returns whether a finger is down on a button right now. redraw is called when it lifts */
export function holdTaps(app: HTMLElement, redraw: () => void): () => boolean {
  let at = 0;
  app.addEventListener('pointerdown', e => { const b = (e.target as HTMLElement).closest('button'); at = b && b.dataset.a !== 'tap' ? Date.now() : 0; }); // the tapping game counts on the way down
  for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, () => { if (at) setTimeout(() => { at = 0; redraw(); }, 60); }); // the click comes just after
  return () => Date.now() - at < 3000;
}
