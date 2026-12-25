// A TV that shows a 1000 to 1 show someone is hosting on their phone. It only watches: it never plays or
// runs the game, so if it is switched off or reloaded the show carries on.
import { goLight, light } from '../light';
import { RelayClient, relayUrl, newRid, cleanCode, CODE_LEN } from '../net/relay';
import type { ToPhone, HofView } from './host';
import { esc } from './host';
import { State, newGame } from './engine';
import { Renderer, BoardView } from './render';
import { unlock, sound, saveSound } from './audio';
import { LinkGuard } from './link';
import { follow } from '../handoff';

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
            if (!got) { got = true; ui.innerHTML = corner(); }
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

  function corner() {
    return `<div class="corner"><button class="tvbtn" data-a="sound">${sound.on ? 'Sound on' : 'Sound off'}</button>
      <button class="tvbtn" data-a="music">${sound.music ? 'Music on' : 'Music off'}</button>
      <button class="tvbtn" data-a="voice">${sound.voice ? 'Read aloud on' : 'Read aloud off'}</button>
      <button class="tvbtn" data-a="full">Full screen</button><button class="tvbtn" data-a="other">Watch another show</button></div>`;
  }
  function form() {
    ui.innerHTML = `<div id="resume"><h2>Show a phone-hosted show here</h2><p>Type the room code from the host's phone.</p>
      <input id="wcode" class="faminp" maxlength="${CODE_LEN}" autocomplete="off" autocapitalize="characters" value="${esc(code)}" placeholder="ABCD">
      ${netError ? `<p>${esc(netError)}</p>` : ''}
      <div class="row"><button class="tvbtn go" data-a="watch">Show it</button></div></div>`;
    (document.getElementById('wcode') as HTMLInputElement | null)?.focus();
  }
  ui.addEventListener('click', e => {
    unlock();
    const b = (e.target as HTMLElement).closest('button') as HTMLButtonElement | null; if (!b) return;
    switch (b.dataset.a) {
      case 'watch': code = cleanCode((document.getElementById('wcode') as HTMLInputElement).value); if (code.length !== CODE_LEN) return; netError = ''; ui.innerHTML = corner(); watch(); break;
      case 'full': document.documentElement.requestFullscreen?.().catch(() => {}); break;
      case 'sound': sound.on = !sound.on; saveSound(); ui.innerHTML = corner(); break;
      case 'music': sound.music = !sound.music; saveSound(); ui.innerHTML = corner(); break;
      case 'voice': sound.voice = !sound.voice; saveSound(); ui.innerHTML = corner(); break;
      case 'other': client?.close(); client = null; got = false; s = newGame(); form(); break;
    }
  });
  ui.addEventListener('keydown', e => { if (e.key === 'Enter') (ui.querySelector('[data-a=watch]') as HTMLButtonElement | null)?.click(); });
  for (const ev of ['pointerdown', 'keydown', 'touchend']) addEventListener(ev, () => unlock(), { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') client?.wake(); });

  if (code.length === CODE_LEN) { ui.innerHTML = corner(); watch(); } else form();
  r.start();
  if (light()) unlock();
  (window as any).__k = { get s() { return s; }, get code() { return code; } }; // for automated tests
}
