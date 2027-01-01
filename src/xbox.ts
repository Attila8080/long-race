// Xbox controllers, and any other gamepad a browser knows. This reads them, and lets them work every page's buttons the way a TV remote does:
// the stick or the cross moves, A presses, B goes back. Whoever wants a controller for something else (a game being played) is a taker and is asked first:
// src/party/couch.ts for controllers paired to the TV, src/party/pad.ts for one paired to a phone.
// Browsers keep a controller secret until one of its buttons has been pressed on the page, so nothing shows before that.
export const B = { a: 0, b: 1, x: 2, y: 3, lb: 4, rb: 5, lt: 6, rt: 7, view: 8, menu: 9, up: 12, down: 13, left: 14, right: 15 };
export interface Xpad { /** its number, 0 to 3 */ i: number; name: string; /** the left stick, or the cross. Up is +1 */ x: number; y: number; held: boolean[]; /** pressed since the last look */ hit: boolean[]; /** it has been used to move between the buttons of this page */ moved: boolean; gp: Gamepad }
/** true: it has been dealt with, and the page's buttons should not have it */
export type Taker = (p: Xpad) => boolean;

export const canRead = () => typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function';
function raw(): Gamepad[] { try { return Array.prototype.slice.call(navigator.getGamepads()).filter((g: Gamepad | null) => !!g && g.connected && g.buttons.length > 3); } catch { return []; } }
const DEAD = 0.22;
/** the stick and the cross of a controller as one */
export function lean(axes: readonly number[], held: boolean[]): [number, number] {
  const cx = (held[B.right] ? 1 : 0) - (held[B.left] ? 1 : 0), cy = (held[B.up] ? 1 : 0) - (held[B.down] ? 1 : 0); if (cx || cy) return [cx, cy];
  const x = axes[0] || 0, y = -(axes[1] || 0), l = Math.hypot(x, y); if (!(l > DEAD)) return [0, 0]; const k = Math.min(1, (l - DEAD) / (0.95 - DEAD)) / l; return [x * k, y * k];
}

const known = new Map<number, Xpad>(), takers: Taker[] = [], losers: (() => void)[] = [], born = Date.now(); let last = 0, going = false, started = false;
/** gone: called when any controller has gone */
export const addTaker = (t: Taker, gone?: () => void) => { takers.unshift(t); if (gone) losers.push(gone); startPads(); };
export const pads = () => Array.from(known.values());
/** shake it, which also says whose is whose */
export function rumble(p: Xpad | undefined, ms = 160) { try { const v = p && (p.gp as any).vibrationActuator; if (v && v.playEffect) v.playEffect('dual-rumble', { duration: ms, strongMagnitude: 0.5, weakMagnitude: 0.7 }).catch(() => {}); } catch { /* it has none */ } }

function look() {
  const l = raw(); let lost = false; known.forEach((_, i) => { if (!l.some(g => g.index === i)) { known.delete(i); lost = true; } }); if (lost) losers.forEach(f => f());
  for (const g of l) {
    const held = g.buttons.map(b => b.pressed || b.value > 0.4), was = known.get(g.index), [x, y] = lean(g.axes, held);
    // a button held while the last page closed isn't a press on this one
    const p: Xpad = { i: g.index, name: g.id, x, y, held, hit: held.map((h, k) => h && (was ? !was.held[k] : Date.now() - born > 1000)), moved: !!was && was.moved, gp: g };
    if (!was || held.some((h, k) => h !== was.held[k]) || Math.hypot(x - was.x, y - was.y) > 0.3) last = Date.now(); known.set(g.index, p);
    if (!takers.some(t => t(p))) steer(p); else ways.delete(p.i);
  }
}
const frame = () => { look(); if (known.size) requestAnimationFrame(frame); else going = false; };
/** sixty looks a second while there is a controller, and two while there is none */
export function startPads() {
  if (started || !canRead()) return; started = true; const wake = () => { if (!going && raw().length) { going = true; frame(); } };
  addEventListener('gamepadconnected', wake); setInterval(wake, 500); wake();
  // some TVs also turn a controller into key presses, as if it were the remote. One press must not count twice, or press a button behind the game
  addEventListener('keydown', e => { if (e.isTrusted && known.size && Date.now() - last < 300 && /^(Arrow|Enter$|Escape$|GoBack$|XF86Back$| $)/.test(e.key) && (e.target as HTMLElement).tagName !== 'INPUT') { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
}

// ---------- the page's own buttons ----------
const ways = new Map<number, { k: string; at: number }>();
const key = (k: string) => (document.activeElement || document.body).dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
function steer(p: Xpad) {
  const far = Math.max(Math.abs(p.x), Math.abs(p.y)) > 0.55, k = !far ? '' : Math.abs(p.x) > Math.abs(p.y) ? (p.x > 0 ? 'ArrowRight' : 'ArrowLeft') : p.y > 0 ? 'ArrowUp' : 'ArrowDown', w = ways.get(p.i), t = performance.now();
  if (!k) ways.delete(p.i); else if (!w || w.k !== k) { ways.set(p.i, { k, at: t + 420 }); p.moved = true; key(k); } else if (t > w.at) { w.at = t + 150; key(k); }
  if (p.hit[B.a]) { const el = document.activeElement as HTMLElement | null; if (el && el !== document.body && el.tagName !== 'INPUT') el.click(); else if (!el || el === document.body) key('ArrowDown'); }
  if (p.hit[B.b] || p.hit[B.menu]) { const back = document.querySelector('[data-a=g-back]') as HTMLElement | null; if (back) back.click(); else if (p.hit[B.b]) key('Escape'); }
}
