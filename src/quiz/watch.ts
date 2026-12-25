// A TV that shows a race someone is hosting on their phone. It only watches: it never plays or runs the game,
// so if it is switched off or reloaded the race carries on.
import { RelayClient, relayUrl, newRid, cleanCode, CODE_LEN } from '../net/relay';
import type { ToPhone } from './proto';
import { State, newGame } from './engine';
import { QuizRenderer } from './render';
import { xUnlock, xVolumes } from './xmas-audio';
import { AudioSettings, saveAudio } from '../host/audio';
import { siteRoot } from '../tvlock';
import { follow } from '../handoff';

export function startQuizWatch(codeFromUrl: string) {
  document.body.className = 'host';
  const cv = document.createElement('canvas'); cv.id = 'cv'; document.body.appendChild(cv);
  const ui = document.createElement('div'); ui.id = 'hostui'; document.body.appendChild(ui);
  const url = relayUrl(location.search);
  const rid = localStorage.getItem('longrace.watch.rid') || newRid(); localStorage.setItem('longrace.watch.rid', rid);
  let s: State = newGame(), offset = 0, code = cleanCode(codeFromUrl), netError = '', client: RelayClient | null = null, got = false;

  const r = new QuizRenderer(cv, () => ({ s, code: got ? code : '', joinUrl: got ? joinUrl() : '', netError, offset }));
  function joinUrl() { const u = new URL(location.href); u.search = ''; u.searchParams.set('join', code); const rq = new URLSearchParams(location.search).get('relay'); if (rq) u.searchParams.set('relay', rq); return u.toString(); }

  function watch() {
    if (!url) { netError = 'No relay address yet. See SETUP.md.'; return; }
    client?.close(); got = false;
    const c = new RelayClient(url); client = c;
    c.onEvent = e => {
      switch (e.k) {
        case 'welcome': case 'host': netError = ''; c.send({ t: 'watch' }); break;
        case 'down': netError = 'Reconnecting…'; break;
        case 'gone': if (e.id === c.host) netError = 'Waiting for the host phone…'; break;
        case 'error': netError = e.msg; if (/No room|closed|not valid/.test(e.msg)) { c.close(); client = null; got = false; form(); } break;
        case 'msg': { const m = e.d as ToPhone;
          if (follow(m, 'watch')) return; // the host moved everyone to another game
          // a code from another game: show it with that game's own TV screen
          const g = m && m.t === 'state' && m.s ? (m.s as any).game : '', dir = g === '1000to1' ? '1000/' : g === 'snakes' ? 'snakes/' : g === 'race' ? 'race/' : g === 'mystery' ? 'mystery/' : g === 'champions' ? 'champions/' : g === 'mince' ? 'mince/' : '';
          if (dir) { c.close(); const rq = new URLSearchParams(location.search).get('relay'); location.replace(siteRoot() + dir + '?watch=' + code + (rq ? '&relay=' + encodeURIComponent(rq) : '')); return; }
          if (m && m.t === 'state' && m.s && (m.s as any).quiz) { s = m.s; offset = m.now - Date.now(); netError = ''; if (!got) { got = true; ui.innerHTML = corner(); } } break; }
      }
    };
    c.open({ code, name: 'TV', rid });
    const rq = new URLSearchParams(location.search).get('relay');
    history.replaceState(null, '', location.pathname + '?watch=' + code + (rq ? '&relay=' + rq : ''));
  }
  function corner() { return `<div class="corner"><button class="tvbtn ${AudioSettings.muted ? '' : 'on'}" data-a="sound">${AudioSettings.muted ? 'Sound off 🔇' : 'Sound on 🔊'}</button><button class="tvbtn ${AudioSettings.musicOff ? '' : 'on'}" data-a="music">${AudioSettings.musicOff ? 'Music off' : 'Music on 🎵'}</button><button class="tvbtn" data-a="full">Full screen</button><button class="tvbtn" data-a="other">Watch another game</button></div>`; }
  function form() {
    ui.innerHTML = `<div id="resume" class="fam"><h2>Show a phone's game here</h2><p>Type the room code from the host's phone. Any of the games works.</p>
      <input id="wcode" class="faminp" maxlength="${CODE_LEN}" autocomplete="off" autocapitalize="characters" value="${code}" placeholder="ABCD">
      ${netError ? `<p class="fammsg">${netError}</p>` : ''}
      <div class="row"><button class="tvbtn go" data-a="watch">Show the game</button></div></div>`;
    (document.getElementById('wcode') as HTMLInputElement | null)?.focus();
  }
  ui.addEventListener('click', e => {
    xUnlock();
    const b = (e.target as HTMLElement).closest('button') as HTMLButtonElement | null; if (!b) return;
    if (b.dataset.a === 'watch') { code = cleanCode((document.getElementById('wcode') as HTMLInputElement).value); if (code.length !== CODE_LEN) return; netError = ''; ui.innerHTML = corner(); watch(); }
    if (b.dataset.a === 'sound' || b.dataset.a === 'music') { if (b.dataset.a === 'sound') AudioSettings.muted = !AudioSettings.muted; else AudioSettings.musicOff = !AudioSettings.musicOff; saveAudio(); xVolumes(); ui.innerHTML = corner(); }
    if (b.dataset.a === 'full') document.documentElement.requestFullscreen?.().catch(() => {});
    if (b.dataset.a === 'other') { client?.close(); client = null; got = false; s = newGame(); form(); }
  });
  ui.addEventListener('keydown', e => { if (e.key === 'Enter') (ui.querySelector('[data-a=watch]') as HTMLButtonElement | null)?.click(); });
  for (const ev of ['pointerdown', 'keydown', 'touchend']) window.addEventListener(ev, () => xUnlock(), { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') client?.wake(); });

  if (code.length === CODE_LEN) { ui.innerHTML = corner(); watch(); } else form();
  r.start();
  (window as any).__lr = { get s() { return s; }, get code() { return code; } };
}
