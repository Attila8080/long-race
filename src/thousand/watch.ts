// A TV that shows a 1000 to 1 show someone is hosting on their phone. It only watches: it never plays or
// runs the game, so if it is switched off or reloaded the show carries on.
import { goLight, light } from '../light';
import { RelayClient, relayUrl, newRid, cleanCode, CODE_LEN } from '../net/relay';
import type { ToPhone, HofView } from './host';
import { State, newGame } from './engine';
import { Renderer, BoardView } from './render';
import { unlock, blocked } from './audio';
import { LinkGuard } from './link';
import { follow } from '../handoff';
import { joinLink } from '../panel';
import { WatchUi } from '../tvui';

export function startWatch(codeFromUrl: string) {
  goLight();
  document.body.className = 'host';
  const cv = document.createElement('canvas'); cv.id = 'cv'; document.body.appendChild(cv);
  const ui = document.createElement('div'); ui.id = 'hostui'; document.body.appendChild(ui);
  const url = relayUrl(location.search);
  const rid = localStorage.getItem('thousand.watch.rid') || newRid(); localStorage.setItem('thousand.watch.rid', rid);
  let s: State = newGame(), offset = 0, code = cleanCode(codeFromUrl), netError = '', client: RelayClient | null = null, got = false;
  let hof: HofView = { group: 'Family', top: [] };
  const board: BoardView = { get group() { return hof.group; }, top: (n: number) => hof.top.slice(0, n) };

  const r = new Renderer(cv, () => ({ s, code: got ? code : '', joinUrl: got ? joinUrl() : '', netError, board, offset }));
  function joinUrl() { const u = new URL(location.href); u.search = ''; u.searchParams.set('join', code); const rq = new URLSearchParams(location.search).get('relay'); if (rq) u.searchParams.set('relay', rq); return u.toString(); }

  let stateAt = 0, hostGone = false;
  function watch(again = false) {
    if (!url) { netError = 'No relay address yet.'; return; }
    client?.close(); if (!again) got = false;
    const c = new RelayClient(url); client = c;
    c.onEvent = e => {
      switch (e.k) {
        case 'welcome': case 'host': netError = ''; stateAt = Date.now(); hostGone = e.k === 'welcome' && c.host < 0; c.send({ t: 'watch' }); break;
        case 'down': netError = 'Reconnecting…'; break;
        case 'gone': if (e.id === c.host) { hostGone = true; netError = 'Waiting for the host phone…'; } break;
        case 'error': netError = e.msg; if (/No room|closed|not valid/.test(e.msg)) { c.close(); client = null; got = false; form(); } break;
        case 'msg': {
          const m = e.d as ToPhone;
          if (follow(m, 'watch')) return; // the host moved everyone to another game
          if (m && m.t === 'state' && m.s && (m.s as any).game === '1000to1') {
            s = m.s; offset = m.now - Date.now(); netError = ''; if (m.hof) hof = m.hof; stateAt = Date.now(); hostGone = false; guard.heard();
            if (!got) { got = true; corner(); }
          }
          break;
        }
      }
    };
    c.open({ code, name: 'TV', rid });
    const rq = new URLSearchParams(location.search).get('relay');
    history.replaceState(null, '', location.pathname + '?watch=' + code + (rq ? '&relay=' + rq : ''));
  }
  // a link stuck down, or a host gone quiet (it sends the show every few seconds), gets a fresh start
  const guard = new LinkGuard({
    connected: () => (client ? client.connected : null),
    restart: () => { netError = 'Reconnecting…'; watch(true); },
    quietFor: () => (client?.connected && !hostGone ? Date.now() - stateAt : 0),
    nudgeMs: 15000, nudge: () => client?.send({ t: 'watch' }),
    quietMs: 30000,
  });
  const wake = () => client?.wake();
  addEventListener('online', wake); addEventListener('pageshow', wake);

  const wui = new WatchUi(ui, { what: 'show', code: () => code, link: () => joinLink(code), blocked, voice: 'Read aloud', show: c => { code = c; netError = ''; watch(); }, leave: () => { client?.close(); client = null; got = false; s = newGame(); } });
  const corner = () => wui.corner(), form = () => { const e = netError; netError = ''; wui.form(e); };
  for (const ev of ['pointerdown', 'keydown', 'touchend']) addEventListener(ev, () => unlock(), { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') client?.wake(); });

  if (code.length === CODE_LEN) { corner(); watch(); } else form();
  r.start();
  if (light()) unlock();
  (window as any).__k = { get s() { return s; }, get code() { return code; } }; // for automated tests
}
