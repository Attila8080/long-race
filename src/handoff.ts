// Moving everyone to another game together. The host (the TV, or the phone running the game) picks the next game:
// it tells every phone and watching TV in the room to follow, then opens that game's page itself. The new page
// takes over the same room (same code, same host key), so phones land straight in the new game's lobby with
// their names, without typing anything again.
import { siteRoot } from './tvlock';

export const GAME_LIST = [
  { dir: '', name: 'Xmas Quiz', icon: '🦌' },
  { dir: '1000/', name: '1000 to 1', icon: '🎭' },
  { dir: 'snakes/', name: "Dad's Snakes & Ladders", icon: '🐍' },
  { dir: 'race/', name: 'The Long Race', icon: '🛷' },
  { dir: 'mystery/', name: 'Mistletoe Manor', icon: '🔍' },
  { dir: 'champions/', name: 'Champions', icon: '🏆' },
  { dir: 'mince/', name: 'Mince Words', icon: '🥧' },
];
const KEY = 'xmas.handoff', NAME_KEY = 'xmas.handname', FRESH_MS = 2 * 60 * 1000;
type Hand = { dir: string; code: string; rid: string; at: number; name?: string };
let taken: Hand | null = null;

function relayQ(sep: string) { const r = new URLSearchParams(location.search).get('relay'); return r ? sep + 'relay=' + encodeURIComponent(r) : ''; }
const known = (dir: unknown): dir is string => typeof dir === 'string' && GAME_LIST.some(g => g.dir === dir);

/** the message phones and watching TVs get */
export type GotoMsg = { t: 'goto'; dir: string; code: string };

/** the buttons for the other games (data-a="switch", data-v = the game's folder) */
export function otherGames(cur: string, cls: string) {
  return GAME_LIST.filter(g => g.dir !== cur).map(g => `<button class="${cls}" data-a="switch" data-v="${g.dir}">${g.icon} ${g.name.replace('&', '&amp;')}</button>`).join('');
}
/** "Switch game" panel for a TV: everyone here comes too */
export function switchPanelTv(cur: string) {
  return `<div id="resume" class="switchpanel"><h2>Switch game</h2><p>Everyone here comes with you, with the same code. This game ends.</p>
    <div class="row">${otherGames(cur, 'tvbtn go')}</div><div class="row"><button class="tvbtn" data-a="switchno">Cancel</button></div></div>`;
}
/** the same, for the phone that runs the game */
export function switchCardPhone(cur: string) {
  return `<div class="card switchcard"><label class="fld">Switch game: everyone here comes with you, with the same code</label>
    ${otherGames(cur, 'big alt')}<button class="big alt" data-a="switchno">Cancel</button></div>`;
}

/** the name the hosting phone plays under, for the next game's page */
export function rememberName(name: string) { try { localStorage.setItem(NAME_KEY, name); } catch { /* private mode */ } }

/** host: tell everyone to follow, then open the next game's page in the same room */
export function handOff(send: (m: GotoMsg) => void, dir: string, code: string, rid: string, headless: boolean, close: () => void) {
  if (!known(dir)) return;
  let name = ''; try { name = localStorage.getItem(NAME_KEY) || ''; } catch { /* */ }
  if (code) { try { send({ t: 'goto', dir, code }); } catch { /* */ } }
  // leave the room straight away, so phones arriving in the next game never hear this game's state
  setTimeout(close, 50);
  try { localStorage.setItem(KEY, JSON.stringify({ dir, code, rid, at: Date.now(), name } as Hand)); } catch { /* */ }
  setTimeout(() => { location.href = siteRoot() + dir + (headless ? '?host' : '?tv') + relayQ('&'); }, 300);
}

/** the next game's host: the room it was handed, if the last page just handed one over to this game */
export function takeHandoff(dir: string): Hand | null {
  if (taken) return taken;
  try {
    const h = JSON.parse(localStorage.getItem(KEY) || 'null') as Hand | null;
    localStorage.removeItem(KEY);
    if (h && h.dir === dir && h.code && h.rid && Date.now() - h.at < FRESH_MS) taken = h;
  } catch { /* */ }
  return taken;
}
/** the hosting phone's name, when this page was handed a room */
export function handName() { return taken && taken.name ? taken.name : ''; }

/** phones and watching TVs: follow the host to the next game. True if this page is leaving. */
export function follow(m: any, role: 'phone' | 'watch', name = ''): boolean {
  if (!m || m.t !== 'goto' || !known(m.dir) || typeof m.code !== 'string' || !/^[A-Z]{4}$/.test(m.code)) return false;
  const who = role === 'phone' && name ? '&name=' + encodeURIComponent(name) : '';
  const to = siteRoot() + m.dir + (role === 'watch' ? '?watch=' : '?join=') + m.code + who + relayQ('&');
  // a moment's pause: the next game's page opens on the host first
  setTimeout(() => location.replace(to), 700);
  return true;
}
/** a phone arriving from another game: its name, carried in the address */
export function nameFromUrl() { return (new URLSearchParams(location.search).get('name') || '').slice(0, 16); }
