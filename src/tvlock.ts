// "Lock the TV": an optional setting kept on this screen. When it's on, this screen stays the TV:
// after a game it goes back to that game's setup, and the main menu opens each game straight on its TV setup.
const KEY = 'xmas.tvlock';
export function tvLocked() { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } }
export function setTvLock(on: boolean) { try { if (on) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY); } catch { /* private mode */ } }
/** the site's top folder, from any of the three game pages */
export function siteRoot() { return location.pathname.replace(/(1000|snakes|race)\/(index\.html)?$/, '').replace(/index\.html$/, ''); }
function relayQ(sep: string) { const r = new URLSearchParams(location.search).get('relay'); return r ? sep + 'relay=' + encodeURIComponent(r) : ''; }
/** the main menu with all four games */
export function menuHref() { return siteRoot() + '?menu' + relayQ('&'); }
/** a game's page: '' = Xmas Quiz, '1000/', 'snakes/', 'race/'. As the TV when this screen is locked */
export function gameHref(dir: string, asTv = tvLocked()) { return siteRoot() + dir + (asTv ? '?tv' + relayQ('&') : relayQ('?')); }
