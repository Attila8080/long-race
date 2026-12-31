// Moving everyone to another game together. The host (the TV, or the phone running the game) picks the next game:
// it tells every phone and watching TV in the room to follow, then opens that game's page itself. The new page
// takes over the same room (same code, same host key), so phones land straight in the new game's lobby with
// their names, without typing anything again.
import { menuHref, siteRoot } from './tvlock';
import { GAME_LIST, GROUPS, gamesIn, withQ } from './menu/list';
import { badges, esc, face } from './menu/face';
import { RelayClient } from './net/relay';

export { GAME_LIST };
const KEY = 'xmas.handoff', NAME_KEY = 'xmas.handname', FRESH_MS = 2 * 60 * 1000;
type Hand = { dir: string; code: string; rid: string; at: number; name?: string };
let taken: Hand | null = null;

// This device's own room. Whatever game it hosts next, and however it gets there (Switch game, the main menu, a reload), it opens
// the same room again, and tells any phone still on another game's page where to go. So a code is typed or scanned once an evening.
const HOME = 'xmas.room', HOME_MS = 12 * 3600e3;
type Home = { code: string; rid: string; at: number };
export function homeRoom(): Home | null {
  try { const h = JSON.parse(localStorage.getItem(HOME) || 'null') as Home | null; return h && /^[A-Z]{4}$/.test(h.code) && !!h.rid && Date.now() - h.at < HOME_MS ? h : null; } catch { return null; }
}
/** the game this page hosts; null on any other page */
let hosting: string | null = null;
RelayClient.home = {
  code: rid => { const h = hosting === null ? null : homeRoom(); return h && h.rid === rid ? h.code : ''; },
  forget: () => { try { localStorage.removeItem(HOME); } catch { /* */ } },
  opened: (c, code, rid) => { if (hosting === null) return; try { localStorage.setItem(HOME, JSON.stringify({ code, rid, at: Date.now() } as Home)); } catch { /* */ } c.send({ t: 'goto', dir: hosting, code }); },
  page: () => location.pathname.replace(/index\.html$/, '').slice(siteRoot().length),
  lost: (c, from, d) => { if (hosting === null || !d || (d.t !== 'hello' && d.t !== 'watch') || !known(d.page) || d.page === hosting) return false; c.sendTo(from, { t: 'goto', dir: hosting, code: c.code }); return true; },
};
/** where each older game keeps its host key and its saved game, on a TV and on a hosting phone. Party games all do it the same way */
const pair = (id: string) => [[id + '.host.rid', id + '.save.v1'], [id + '.phonehost.rid', id + '.phonehost.v1']];
const KEYS: Record<string, string[][]> = { quiz: [['longrace.host.rid', 'longrace.quiz.save.v1'], ['longrace.phonehost.rid', 'longrace.quiz.phonehost.v1']], '1000to1': pair('thousand') };
/** make this game's own host key, and a game it has saved, belong to the room everyone is already in */
function settle(dir: string) {
  const h = homeRoom(), id = (GAME_LIST.filter(g => g.dir === dir)[0] || { id: '' }).id; if (!h || !id) return;
  try {
    for (const k of KEYS[id] || pair(id)) {
      localStorage.setItem(k[0], h.rid); const d = JSON.parse(localStorage.getItem(k[1]) || 'null'); if (d && d.code && d.code !== h.code) { d.code = h.code; localStorage.setItem(k[1], JSON.stringify(d)); }
    }
  } catch { /* */ }
}

function relayQ(sep: string) { const r = new URLSearchParams(location.search).get('relay'); return r ? sep + 'relay=' + encodeURIComponent(r) : ''; }
const known = (dir: unknown): dir is string => typeof dir === 'string' && GAME_LIST.some(g => g.dir === dir);

/** the folder of the game a room's state belongs to; '' for Xmas Quiz, or a game this page has never heard of */
export function dirOf(id: unknown) { const g = GAME_LIST.filter(x => x.id === id)[0]; return g ? g.dir : ''; }

/** the message phones and watching TVs get */
export type GotoMsg = { t: 'goto'; dir: string; code: string };

/** the buttons for a group's other games (data-a="switch", data-v = the game's folder, and a tile's setting). Tiles stay when their own game is on: they lead to its others */
function otherGames(cur: string, group: string, cls: string, worn = false) {
  return gamesIn(group).filter(g => g.dir !== cur || g.with).map(g => `<button class="${cls}" data-a="switch" data-v="${g.dir}${withQ(g, '?')}">${face(g)}${worn ? badges(g) : ''}</button>`).join('');
}
/** "Switch game" panel for a TV: everyone here comes too. One group at a time, so that it never scrolls; '' starts on this game's own group */
export function switchPanelTv(cur: string, group = '') {
  const now = group || (GAME_LIST.filter(g => g.dir === cur)[0] || GAME_LIST[0]).group;
  return `<div id="resume" class="switchpanel"><h2>Switch game</h2><p>Everyone here comes with you, with the same code. This game ends.</p>
    <div class="gtabs">${GROUPS.map(g => `<button class="gtab${g.id === now ? ' on' : ''}" data-a="switchgrp" data-v="${g.id}" aria-pressed="${g.id === now}">${esc(g.name)}</button>`).join('')}</div>
    <div class="gpicks">${otherGames(cur, now, 'gpick')}</div><div class="row"><button class="tvbtn" data-a="switchno">Cancel</button></div></div>`;
}
/** the same, for the phone that runs the game */
export function switchCardPhone(cur: string) {
  return `<div class="card switchcard"><label class="fld">Switch game: everyone here comes with you, with the same code</label>
    ${GROUPS.map(g => { const l = otherGames(cur, g.id, 'gcard', true); return l && `<h3 class="ghead">${esc(g.name)}</h3><div class="gcards">${l}</div>`; }).join('')}<button class="big alt" data-a="switchno">Cancel</button></div>`;
}

// Who plays on this phone, and where they last did: the name is typed once for all the games, and the front page can offer the way back.
const ME = 'xmas.me';
type Me = { name: string; code: string; dir: string; at: number };
function meNow(): Me | null { try { return JSON.parse(localStorage.getItem(ME) || 'null'); } catch { return null; } }
export function myName() { const m = meNow(); return m && typeof m.name === 'string' ? m.name.slice(0, 16) : ''; }
/** call when joining. code '' for the phone that hosts */
export function joinedAs(name: string, code: string) {
  try { localStorage.setItem(ME, JSON.stringify({ name, code, dir: location.pathname.replace(/index\.html$/, '').slice(siteRoot().length), at: Date.now() } as Me)); } catch { /* */ }
}
/** that code opens nothing any more */
export function gameGone(code: string) { const m = meNow(); if (m && m.code === code) { m.code = ''; try { localStorage.setItem(ME, JSON.stringify(m)); } catch { /* */ } } }
/** the game this phone was in this evening */
export function lastGame(): Me | null { const m = meNow(); return m && /^[A-Z]{4}$/.test(m.code) && known(m.dir) && Date.now() - m.at < HOME_MS ? m : null; }
/** what a phone says when its code opens nothing */
export const codeWords = (msg: string) => (/No room|not valid/.test(msg) ? "That code isn't open now. Type the one on the TV or the host's phone." : msg);

/** the name the hosting phone plays under, for the next game's page */
export function rememberName(name: string) { try { localStorage.setItem(NAME_KEY, name); } catch { /* private mode */ } }

/** host: tell everyone to follow, then open the next game's page in the same room */
export function handOff(send: (m: GotoMsg) => void, dir: string, code: string, rid: string, headless: boolean, close: () => void) {
  const [to, pick] = dir.split('?'); dir = to; // a tile's setting comes after the folder
  if (!known(dir)) return;
  let name = ''; try { name = localStorage.getItem(NAME_KEY) || ''; } catch { /* */ }
  if (code) { try { send({ t: 'goto', dir, code }); } catch { /* */ } }
  // leave the room straight away, so phones arriving in the next game never hear this game's state
  setTimeout(close, 50);
  try { localStorage.setItem(KEY, JSON.stringify({ dir, code, rid, at: Date.now(), name } as Hand)); } catch { /* */ }
  setTimeout(() => { location.href = siteRoot() + dir + (headless ? '?host' : '?tv') + (pick ? '&' + pick : '') + relayQ('&'); }, 300);
}

/** the next game's host: the room it was handed, if the last page just handed one over to this game */
export function takeHandoff(dir: string): Hand | null {
  hosting = dir; if (taken) return taken;
  try {
    const h = JSON.parse(localStorage.getItem(KEY) || 'null') as Hand | null;
    localStorage.removeItem(KEY);
    if (h && h.dir === dir && h.code && h.rid && Date.now() - h.at < FRESH_MS) taken = h;
  } catch { /* */ }
  if (!taken) settle(dir);
  return taken;
}
/** the hosting phone's name, when this page was handed a room */
export function handName() { return taken && taken.name ? taken.name : ''; }

/** phones and watching TVs: follow the host to the next game. True if this page is leaving. */
export function follow(m: any, role: 'phone' | 'watch', name = ''): boolean {
  if (role === 'phone' && m && typeof m.t === 'string') choosing(m.t === 'menu', !!m.phone);
  // a phone that slept through the move hears the next game before it is told where to go
  if (m && m.t === 'state' && m.s && typeof m.s.game === 'string' && GAME_LIST.some(g => g.id === m.s.game)) { const q = new URLSearchParams(location.search); m = { t: 'goto', dir: dirOf(m.s.game), code: (q.get(role === 'watch' ? 'watch' : 'join') || '').toUpperCase() }; }
  if (!m || m.t !== 'goto' || !known(m.dir) || typeof m.code !== 'string' || !/^[A-Z]{4}$/.test(m.code)) return false;
  if (location.pathname.replace(/index\.html$/, '') === siteRoot() + m.dir) return false; // already on that game's page
  const who = role === 'phone' && name ? '&name=' + encodeURIComponent(name) : '';
  const to = siteRoot() + m.dir + (role === 'watch' ? '?watch=' : '?join=') + m.code + who + relayQ('&');
  // a moment's pause: the next game's page opens on the host first. And only once that page can be had: leaving on a bad
  // connection would end on the browser's own error page, with no way back
  if (role === 'phone') banner('On to the next game…');
  const go = () => {
    if (typeof fetch !== 'function') { location.replace(to); return; }
    let done = false; const once = (f: () => void) => { if (!done) { done = true; f(); } }, again = () => once(() => setTimeout(go, 1500));
    fetch(to).then(r => (r.ok ? r.text().then(() => once(() => location.replace(to))) : again())).catch(again); setTimeout(again, 12000);
  };
  setTimeout(go, 500);
  return true;
}
/** a phone arriving from another game: its name, carried in the address */
export function nameFromUrl() { return (new URLSearchParams(location.search).get('name') || '').slice(0, 16); }
/** a note across a phone while the TV is at the main menu */
let note: HTMLElement | null = null;
function choosing(on: boolean, phone: boolean) { banner(on ? (phone ? 'The host has gone to the main menu.' : 'The TV is choosing the next game.') + ' Stay on this page and you\u2019ll come along.' : '', true); }
/** out: with a way to go instead */
function banner(text: string, out = false) {
  if (!text) { if (note) { note.remove(); note = null; } return; } const has = !!note; if (!note) { note = document.createElement('div'); note.setAttribute('role', 'status'); }
  note.textContent = text; if (out) { const a = document.createElement('a'); a.href = menuHref(); a.textContent = 'Quit'; a.dataset.a = 'noteout'; a.style.cssText = 'display:block;width:130px;margin:12px auto 0;padding:11px 0;border-radius:12px;border:2px solid #7f93c9;color:#fff;text-decoration:none'; note.appendChild(a); } if (has) return;
  note.style.cssText = 'position:fixed;left:12px;right:12px;bottom:18px;z-index:99;padding:16px 18px;border-radius:16px;background:#16264a;color:#fff;border:2px solid #f2b441;font:700 18px/1.35 Nunito,sans-serif;text-align:center;box-shadow:0 8px 30px rgba(0,0,0,.6)';
  document.body.appendChild(note);
}
