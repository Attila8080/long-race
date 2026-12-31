// The one Settings panel, and the boxes it is made of, for every game and the games menu, on the TV and on phones.
// Everything is a big even box in a grid, two or three across, with a word or two on it. The chosen one is lit.
//   Settings  sound, music, picture, the room code, and leaving: the same everywhere
//   Set-up    each game's own choices, one row each
//   Players   computer players, and removing somebody
import qrcode from 'qrcode-generator';
import { prefs, setPref } from './soundprefs';
import { kickHtml } from './kick';
import { quality, setQuality } from './quality';

export function esc(t: unknown) { return String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!)); }

export interface Bx { a: string; v?: string; text: string; small?: string; on?: boolean; off?: boolean; cls?: string }
/** one box. text and small are HTML: escape anything a player typed */
export const bx = (o: Bx) => `<button class="bx ${o.on ? 'on' : ''} ${o.cls || ''}" data-a="${o.a}" data-v="${esc(o.v || '')}" ${o.on !== undefined ? `aria-pressed="${o.on}"` : ''} ${o.off ? 'disabled' : ''}><b>${o.text}</b>${o.small ? `<small>${o.small}</small>` : ''}</button>`;
/** a grid of them, n across */
export const bxs = (n: number, list: (Bx | string)[]) => `<div class="bxs n${n}">${list.map(x => (typeof x === 'string' ? x : bx(x))).join('')}</div>`;
/** either, or */
export const pair = (a: string, one: string, other: string, first: boolean): Bx[] => [{ a, v: 'on', text: one, on: first }, { a, v: 'off', text: other, on: !first }];

export interface Row { key: string; label: string; opts: Bx[]; vals: unknown[] }
/** one choice: its options, and which is chosen now. Pressing one sends 'set:key' with its place in the list. pre: what the hosting phone's buttons start with */
export const row = (key: string, label: string, now: unknown, opts: { name: string; small?: string; v: unknown }[], pre = ''): Row =>
  ({ key, label, opts: opts.map((o, i) => ({ text: o.name, small: o.small, on: o.v === now, a: pre + 'set:' + key, v: String(i) })), vals: opts.map(o => o.v) });
export const ON_OFF = [{ name: 'On', v: true }, { name: 'Off', v: false }];
/** what the choices are, in a few words */
export const summary = (rows: Row[]) => rows.map(r => { const o = r.opts.filter(x => x.on)[0]; return o ? o.text : ''; }).filter(Boolean).join(' · ');
/** a game's set-up at a glance: what is chosen now, a box each. Pressing one opens the set-up at that row */
export const glance = (rows: Row[], bots: number | null, a = 'setup') => bxs(2, [
  ...rows.map(r => { const o = r.opts.find(x => x.on); return { a, v: r.key, text: o ? o.text : 'Choose', small: r.label }; }),
  ...(bots === null ? [] : [{ a: 'people', text: bots ? `${bots} computer${bots > 1 ? 's' : ''}` : 'No computers', small: 'Players' }]),
]);
/** the rows themselves. first: the one the remote starts on */
export const setup = (rows: Row[], first = '') => rows.map(r => {
  const n = r.opts.length;
  return `<div class="bxrow" ${r.key === first ? 'data-first' : ''}><h3>${r.label}</h3>${bxs(n, r.opts)}</div>`;
}).join('');
export interface Seats { bots: { id: string; name: string; level?: string }[]; people: { rid: string; name: string }[]; full: boolean }
/** computer players, and removing somebody */
export function players(o: Seats, kickAsk: string, pre = '') {
  const b = o.bots, lv = b.some(p => p.level);
  return bxs(2, [{ a: pre + 'nobot', text: '− Remove computer', off: !b.length }, { a: pre + 'bot', text: '+ Add computer', off: o.full }])
    + (b.length ? `<h3 class="ph">${lv ? 'Press one to change how clever it is' : 'Computer players'}</h3>${bxs(b.length < 3 ? 2 : pre ? 3 : 4, b.map(p => ({ a: pre + 'level', v: p.id, text: esc(p.name), small: p.level, off: !p.level })))}` : '')
    + (o.people.length ? `<h3 class="ph">Remove someone</h3>${bxs(pre ? 2 : 4, [kickHtml(o.people, kickAsk, 'bx')])}` : '');
}
/** the panel around it, for the TV */
export const panel = (name: string, title: string, body: string, back = 'panelno', done = 'Done') =>
  `<div class="pnl" data-panel="${name}"><h2>${title}</h2>${body}<div class="bxs n1 pdone">${bx({ a: back, text: done, cls: 'go' })}</div></div>`;
/** a question and its answers. The safe one comes first, where the remote starts */
export const ask = (name: string, title: string, text: string, ...answers: Bx[]) => `<div class="pnl small" data-panel="${name}"><h2>${title}</h2><p>${text}</p>${bxs(answers.length, answers)}</div>`;

let made = { text: '', img: '' };
export function qrImg(text: string) {
  if (made.text !== text) { let img = ''; try { const q = qrcode(0, 'M'); q.addData(text); q.make(); img = q.createDataURL(8, 2); } catch { /* too long */ } made = { text, img }; }
  return made.img ? `<img src="${made.img}" alt="QR code to join">` : '';
}
/** the address that joins this room */
export function joinLink(code: string) {
  const u = new URL(location.href), rq = u.searchParams.get('relay'); u.search = ''; u.hash = '';
  u.searchParams.set('join', code); if (rq) u.searchParams.set('relay', rq); return u.toString();
}
/** how to get in, or back in */
export const joinBox = (code: string, link: string) => (code ? `<div class="bxjoin">${qrImg(link)}<div><small>Room code</small><strong class="hcode">${esc(code)}</strong><small>Scan this, or type the code, to join or get back in</small></div></div>` : '');

// ---------- Settings on the TV ----------
export interface TvSettings {
  code?: string; link?: string;
  /** this game reads aloud or has voices */ voice?: string;
  /** its effects can come from the phones */ phoneFx?: boolean;
  /** what else can be done from here, such as Switch game */ acts: Bx[];
  /** show how the picture and sound are doing */ stat?: boolean;
}
export function tvSettings(o: TvSettings) {
  const fs = (document as any).fullscreenElement, can = !!document.documentElement.requestFullscreen;
  const acts = can ? [...o.acts, { a: 'full', text: fs ? 'Leave full screen' : 'Full screen' }] : o.acts;
  return panel('settings', 'Settings', `<div class="pcols">${joinBox(o.code || '', o.link || '')}<div class="pmain">${bxs(2, [
    ...pair('sound', 'Sound on', 'Sound off', prefs.on), ...pair('music', 'Music on', 'Music off', prefs.music),
    ...(o.voice ? pair('voice', o.voice + ' on', o.voice + ' off', prefs.voice) : []),
    ...(o.phoneFx ? pair('fx', 'Effects on the TV', 'Effects on phones', !prefs.phones) : []),
    ...pair('pic', 'Picture low', 'Picture high', !quality.high),
  ])}<p class="pnote">Choose Picture low if the sound or picture stutters.${o.stat ? ' <span id="tvstat"></span>' : ''}</p></div></div>${acts.length ? bxs(acts.length > 4 ? 3 : acts.length, acts) : ''}`);
}
/** a press in that panel. True if it was one of these */
export function tvSetting(a: string, v: string): boolean {
  switch (a) {
    case 'sound': setPref('on', v === 'on'); return true;
    case 'music': setPref('music', v === 'on'); return true;
    case 'voice': setPref('voice', v === 'on'); return true;
    case 'fx': setPref('phones', v !== 'on'); return true;
    case 'pic': setQuality(v !== 'on'); return true;
    case 'full': { const d = document as any; if (d.fullscreenElement) d.exitFullscreen?.(); else document.documentElement.requestFullscreen?.()?.catch(() => {}); return true; }
    case 'wake': return true; // any press lets the sound out
  }
  return false;
}
/** what stays in the corner: Settings, Quit, and a nudge while the browser holds the sound back. live: a game is on, whose picture needs the room, so Settings is only its sign */
export const corner = (blocked: boolean, cls = '', live = false, quit = true) => `<div class="corner ${cls}"><button class="tvbtn wake" data-a="wake" ${blocked ? '' : 'hidden'}>🔈 Press OK for sound</button><button class="tvbtn gear" data-a="settings" aria-label="Settings">⚙${live ? '' : ' Settings'}</button>${quit ? '<button class="tvbtn gear quit" data-a="quit">✕ Quit</button>' : ''}</div>`;
export function keepWake(ui: HTMLElement, blocked: () => boolean) { setInterval(() => { const b = ui.querySelector('.wake') as HTMLElement | null, h = !blocked(); if (b && b.hidden !== h) b.hidden = h; }, 1000); }

// ---------- redrawing under a remote ----------
type Mark = { a?: string; v?: string; r?: string; n?: string } | null;
const mark = (el: Element | null): Mark => (el ? { ...(el as HTMLElement).dataset } : null);
function find(root: ParentNode, m: Mark) {
  if (!m) return null;
  return Array.from(root.querySelectorAll<HTMLElement>('button:not([disabled]),a[href]')).find(b => b.dataset.a === m.a && (b.dataset.v || '') === (m.v || '') && (b.dataset.r || '') === (m.r || '') && (b.dataset.n || '') === (m.n || '')) || null;
}
const opener = new WeakMap<HTMLElement, Mark>();
/** put new buttons on the screen without the remote losing its place: the same button keeps the focus, a panel that opens takes it, and one that closes gives it back */
export function redraw(ui: HTMLElement, html: string) {
  const had = document.activeElement, at = had && had !== ui && ui.contains(had) ? mark(had) : null, open = () => ui.querySelector('.pnl,#resume') as HTMLElement | null;
  const name = (p: HTMLElement | null) => (p ? p.dataset.panel || p.className || 'panel' : ''), was = name(open());
  ui.innerHTML = html; const p = open(), now = name(p); let to: HTMLElement | null = null;
  if (p && now !== was) {
    if (!was) opener.set(ui, at);
    to = p.querySelector('input,[data-first] .on:not([disabled]),[data-first] button:not([disabled])') || p.querySelector('.on:not([disabled])') || p.querySelector('button:not([disabled])');
  } else if (p) to = at && (find(p, at) || p.querySelector('.go:not([disabled]),button:not([disabled])'));
  else if (was) to = find(ui, opener.get(ui) || null) || ui.querySelector('.go:not([disabled]),button:not([disabled])');
  else to = find(ui, at);
  if (to) to.focus();
}
