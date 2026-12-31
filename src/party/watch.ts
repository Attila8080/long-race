// A TV that shows a game someone is hosting on their phone. It only watches, so it can be switched off or reloaded freely.
import { RelayClient, relayUrl, newRid, cleanCode, CODE_LEN } from '../net/relay';
import { follow } from '../handoff';
import type { GameRules, PartyView, TvGame } from './types';
import { joinLink } from './host';
import { Stage } from './stage';
import { blocked, unlock } from './audio';
import { WatchUi } from '../tvui';

export function startWatch(G: GameRules, tv: TvGame, codeFromUrl: string) {
  document.body.className = 'host';
  const cv = document.createElement('canvas'); cv.id = 'cv'; document.body.appendChild(cv);
  const ui = document.createElement('div'); ui.id = 'hostui'; document.body.appendChild(ui);
  const url = relayUrl(location.search), RID = G.id + '.watch.rid', rid = localStorage.getItem(RID) || newRid(); localStorage.setItem(RID, rid);
  let v: PartyView | null = null, offset = 0, code = cleanCode(codeFromUrl), netError = '', client: RelayClient | null = null;

  function watch() {
    if (!url) { netError = 'No relay address yet.'; return; }
    client?.close(); v = null; corner();
    const c = new RelayClient(url); client = c;
    c.onEvent = e => {
      switch (e.k) {
        case 'welcome': case 'host': netError = ''; c.send({ t: 'watch' }); break;
        case 'down': netError = 'Reconnecting…'; break;
        case 'gone': if (e.id === c.host) netError = 'Waiting for the host phone…'; break;
        case 'error': netError = e.msg; if (/No room|closed|not valid|full|Removed/.test(e.msg)) { c.close(); client = null; v = null; form(); } break;
        case 'msg':
          if (follow(e.d, 'watch')) return;
          if (e.d && e.d.t === 'live') { if (v) tv.live?.(e.d.d, e.d.now); }
          else if (e.d && e.d.t === 'state' && e.d.s) {
            if (e.d.s.game !== G.id) { netError = 'That code is for a different game.'; c.close(); client = null; form(); return; }
            v = e.d.s; offset = e.d.now - Date.now(); netError = '';
          }
      }
    };
    c.open({ code, name: 'TV', rid });
    const rq = new URLSearchParams(location.search).get('relay');
    history.replaceState(null, '', location.pathname + '?watch=' + code + (rq ? '&relay=' + encodeURIComponent(rq) : ''));
  }
  const wui = new WatchUi(ui, { what: 'game', code: () => code, link: () => joinLink(code), blocked, show: c => { code = c; watch(); }, leave: () => { client?.close(); client = null; v = null; } });
  const corner = () => wui.corner(), form = () => { const e = netError; netError = ''; wui.form(e); };
  for (const ev of ['pointerdown', 'keydown', 'touchend']) addEventListener(ev, () => unlock(), { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') client?.wake(); });
  new Stage(cv, tv, () => ({ v, info: { code, joinUrl: joinLink(code), now: Date.now() + offset }, netError })).start();
  if (code.length === CODE_LEN) watch(); else form();
  (window as any).__k = { get v() { return v; } }; // for automated tests
}
