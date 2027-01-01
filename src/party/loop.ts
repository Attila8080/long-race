// Playing alone on one phone: the phone that runs the game is also the only one playing it, so there is nobody to reach and no room to open. These are
// the two ends of a link that never leaves the page. They stand in for the relay's, so the host and the player's screens are the very same as with friends,
// with nothing to wait for, no delay on the stick and no messages to count.
import { RelayClient } from '../net/relay';

class End extends RelayClient {
  far: End | null = null; private up = false;
  constructor(private id: number) { super(''); }
  open() { this.up = true; this.you = this.id; this.host = HOST; setTimeout(() => { if (this.up) this.onEvent({ k: 'welcome', code: '', you: this.id, host: HOST, peers: [] }); }, 0); }
  /** as text and back, as it would travel: neither end may hold on to the other's things */
  send(d: any) { const o = this.far!, t = JSON.stringify(d); if (this.up) setTimeout(() => { if (o.up) o.onEvent({ k: 'msg', from: this.id, d: JSON.parse(t) }); }, 0); }
  close() { this.up = false; }
  wake() { /* never lost */ } ask() { /* nobody to ask */ }
  get connected() { return this.up; }
  get quietFor() { return 0; }
}
const HOST = 1, ends = [new End(HOST), new End(2)]; ends[0].far = ends[1]; ends[1].far = ends[0];
/** the end of the game, and the end of the player */
export const hostEnd: RelayClient = ends[0], phoneEnd: RelayClient = ends[1];
