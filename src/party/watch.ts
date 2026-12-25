// A TV that shows a game someone is hosting on their phone. It only watches, so it can be switched off or reloaded freely.
import { RelayClient, relayUrl, newRid, cleanCode, CODE_LEN } from '../net/relay';
import { follow } from '../handoff';
import type { GameRules, PartyView, TvGame } from './types';
import { esc, joinLink } from './host';
import { Stage } from './stage';
import { sound, saveSound, unlock } from './audio';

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
          if (e.d && e.d.t === 'state' && e.d.s) {
            if (e.d.s.game !== G.id) { netError = 'That code is for a different game.'; c.close(); client = null; form(); return; }
            v = e.d.s; offset = e.d.now - Date.now(); netError = '';
          }
      }
    };
    c.open({ code, name: 'TV', rid });
    const rq = new URLSearchParams(location.search).get('relay');
    history.replaceState(null, '', location.pathname + '?watch=' + code + (rq ? '&relay=' + encodeURIComponent(rq) : ''));
  }
  function corner() {
    ui.innerHTML = `<div class="corner"><button class="tvbtn" data-a="sound">${sound.on ? 'Sound on' : 'Sound off'}</button><button class="tvbtn" data-a="music">${sound.music ? 'Music on' : 'Music off'}</button>
      <button class="tvbtn" data-a="full">Full screen</button><button class="tvbtn" data-a="other">Watch another game</button></div>`;
  }
  function form() {
    ui.innerHTML = `<div id="resume"><h2>Show a phone-hosted game here</h2><p>${netError ? esc(netError) : "Type the room code from the host's phone."}</p>
      <input id="wcode" class="faminp" maxlength="${CODE_LEN}" autocomplete="off" autocapitalize="characters" value="${esc(code)}" placeholder="ABCD">
      <div class="row"><button class="tvbtn go" data-a="watch">Show it</button></div></div>`;
    netError = ''; document.getElementById('wcode')!.focus();
  }
  ui.addEventListener('click', e => {
    unlock(); const b = (e.target as HTMLElement).closest('button'); if (!b) return;
    switch (b.dataset.a) {
      case 'watch': code = cleanCode((document.getElementById('wcode') as HTMLInputElement).value); if (code.length === CODE_LEN) watch(); break;
      case 'full': document.documentElement.requestFullscreen?.().catch(() => {}); break;
      case 'sound': sound.on = !sound.on; saveSound(); corner(); break;
      case 'music': sound.music = !sound.music; saveSound(); corner(); break;
      case 'other': client?.close(); client = null; v = null; form(); break;
    }
  });
  ui.addEventListener('keydown', e => { if (e.key === 'Enter') (ui.querySelector('[data-a=watch]') as HTMLButtonElement | null)?.click(); });
  for (const ev of ['pointerdown', 'keydown', 'touchend']) addEventListener(ev, () => unlock(), { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') client?.wake(); });
  new Stage(cv, tv, () => ({ v, info: { code, joinUrl: joinLink(code), now: Date.now() + offset }, netError })).start();
  if (code.length === CODE_LEN) watch(); else form();
  (window as any).__k = { get v() { return v; } }; // for automated tests
}
