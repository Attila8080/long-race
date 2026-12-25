// "Lock the TV": an optional setting kept on this screen. When it's on, this screen stays the TV:
// after a game it goes back to that game's setup, and the main menu opens each game straight on its TV setup.
import { GAME_LIST } from './menu/list';
const KEY = 'xmas.tvlock';
export function tvLocked() { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } }
export function setTvLock(on: boolean) { try { if (on) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY); } catch { /* private mode */ } }
/** the site's top folder, from any game's page */
export function siteRoot() { return rootOf(location.pathname); }
/** '/long-race/snakes/' -> '/long-race/'. Only a whole folder name counts, so the site's own '/long-race/' stays put. */
export function rootOf(path: string) {
  const p = path.replace(/index\.html$/, '');
  for (const g of GAME_LIST) if (g.dir && p.slice(-g.dir.length - 1) === '/' + g.dir) return p.slice(0, -g.dir.length);
  return p;
}
function relayQ(sep: string) { const r = new URLSearchParams(location.search).get('relay'); return r ? sep + 'relay=' + encodeURIComponent(r) : ''; }
/** the main menu with all the games */
export function menuHref() { return siteRoot() + '?menu' + relayQ('&'); }
/** a game's page: '' = Xmas Quiz, else its folder, such as 'snakes/'. As the TV when this screen is locked */
export function gameHref(dir: string, asTv = tvLocked()) { return siteRoot() + dir + (asTv ? '?tv' + relayQ('&') : relayQ('?')); }
