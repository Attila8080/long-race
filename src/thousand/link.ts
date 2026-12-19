// Keeps a relay link honest on flaky TV and phone browsers.
//
// The relay client retries by itself when a socket closes, but some browsers (an LG webOS TV, a
// phone waking from sleep) can leave a new socket hanging in "connecting" for ever, or keep a dead
// socket that still claims to be open. Nothing then fires, and the screen says "Reconnecting…"
// until someone reloads the page. LinkGuard checks once a second and starts a fresh connection
// when the link has been down for too long, or when the other end has gone quiet.

export interface LinkGuardOpts {
  /** true when the socket is open, false when it is not, null when there is no link to look after */
  connected(): boolean | null;
  /** throw the old connection away and open a new one */
  restart(): void;
  /** how long a link may stay down before a fresh start (ms) */
  downMs?: number;
  /** ms since we last heard what we expect from the other end, or 0 when we expect nothing */
  quietFor?(): number;
  /** quiet this long: ask again (for example, say hello so the host resends the state) */
  nudgeMs?: number;
  nudge?(): void;
  /** quiet this long: start a fresh connection */
  quietMs?: number;
}

export class LinkGuard {
  private downAt = 0;
  private nudged = false;
  private restartedQuiet = 0;
  constructor(private o: LinkGuardOpts, now = () => Date.now()) {
    this.now = now;
    setInterval(() => this.check(), 1000);
  }
  private now: () => number;

  /** ms the link has been down (0 when it is up) */
  get downFor() { return this.downAt ? this.now() - this.downAt : 0; }

  /** call whenever we hear from the other end */
  heard() { this.nudged = false; this.restartedQuiet = 0; }

  check() {
    const t = this.now(), up = this.o.connected();
    if (up === null) { this.downAt = 0; return; }
    if (!up) {
      if (!this.downAt) this.downAt = t;
      else if (t - this.downAt >= (this.o.downMs ?? 6000)) { this.downAt = t; this.o.restart(); }
      return;
    }
    this.downAt = 0;
    const quiet = this.o.quietFor?.() ?? 0;
    if (!quiet) { this.nudged = false; return; }
    if (this.o.quietMs && quiet >= this.o.quietMs && t - this.restartedQuiet >= this.o.quietMs) { this.restartedQuiet = t; this.nudged = false; this.o.restart(); return; }
    if (this.o.nudge && this.o.nudgeMs && quiet >= this.o.nudgeMs && !this.nudged) { this.nudged = true; this.o.nudge(); }
  }
}
