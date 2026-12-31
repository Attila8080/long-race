// "Kids playing": one switch, kept on this screen and shared by every game and the games menu. While it is on, each lobby starts with that
// game's gentle and easy choices, which its game.json lists under "kids". They are a starting point: anything can still be changed after.
import { GAME_LIST } from './menu/list';
import { row, type Row } from './panel';

/** in game.json. set: what the set-up starts with. each: the flag that gives one player easier questions. note: a few words on the menu when choices are not enough */
export interface KidSpec { set?: Record<string, unknown>; each?: string; note?: string }
const KEY = 'tv.kids';
let on = false; try { on = localStorage.getItem(KEY) === '1'; } catch { /* private mode, or a test */ }
/** the notes on the menu tiles only show while it is on (.gnote in menu/style.css) */
const show = () => { if (typeof document !== 'undefined') document.documentElement.classList.toggle('kids', on); };
show();
export const kidsOn = () => on;
export function setKids(v: boolean) { on = v; try { localStorage.setItem(KEY, v ? '1' : '0'); } catch { /* */ } show(); }

const spec = (id: string): KidSpec | null => { const g = GAME_LIST.find(x => x.id === id); return (g && g.kids) || null; };
/** the switch, at the end of a game's set-up. Pressing it sends set:kids: 0 is on, 1 is off */
export function kidsRow(id: string, pre = ''): Row[] {
  const k = spec(id); if (!k) return []; // nothing in this game would change
  return [row('kids', 'Kids playing', on, [{ name: 'On', small: k.note || 'Gentle and easy choices', v: true }, { name: 'Off', v: false }], pre)];
}
/** true if this press was the switch */
export function kidsPress(a: string, v: string) { if (a !== 'set:kids') return false; setKids(+v === 0); return true; }

interface Seated { rid: string; bot: boolean }
export interface KidsGame {
  /** the game's id, as in GAME_LIST */ id: string;
  /** settings can be changed now */ lobby(): boolean;
  get(key: string): unknown; put(key: string, v: unknown): void;
  /** what a new game starts with */ usual(key: string): unknown;
  players?(): Seated[]; /** a player was changed */ changed?(): void;
}
/** keeps one host's lobby in step with the switch. Call the answer often: it does nothing unless something is out of step.
 *  Call it with true when a saved game takes the lobby's place: nothing is known about how that one was set up */
export function followKids(g: KidsGame): (fresh?: boolean) => void {
  const k = spec(g.id), set = (k && k.set) || {}, each = (k && k.each) || '';
  let done = false, helped: Record<string, boolean> = {}; const was: Record<string, unknown> = {}, ours: Record<string, boolean> = {};
  return (fresh = false) => {
    if (fresh) { done = false; helped = {}; }
    if (!k || (!on && !done) || !g.lobby()) return;
    if (on !== done) {
      done = on;
      for (const key of Object.keys(set)) {
        const now = g.get(key);
        if (on) { was[key] = now === set[key] ? g.usual(key) : now; if (now !== set[key]) g.put(key, set[key]); }
        else if (now === set[key] && now !== was[key]) g.put(key, was[key]); // changed by hand since then: left alone
      }
    }
    if (!each || !g.players) return;
    for (const p of g.players()) {
      if (p.bot || !!helped[p.rid] === on) continue; // once each, so a player who then turns it off keeps it off
      helped[p.rid] = on; const has = !!(p as any)[each];
      if (on) { ours[p.rid] = !has; (p as any)[each] = true; } else if (ours[p.rid]) (p as any)[each] = false; // somebody who asked for it themselves keeps it
      if (on !== has) g.changed?.();
    }
  };
}
