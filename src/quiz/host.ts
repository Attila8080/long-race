// Quiz Race on the TV: holds the one true game, talks to the phones through the relay, and draws the course.
// Networking, saving and the lobby buttons follow the board game's TV (src/host/main.ts).
import { RelayClient, relayUrl, newRid } from '../net/relay';
import type { ToHost, ToPhone } from './proto';
import { State, newGame, advance, addPlayer, setOnline, setPace, nextColor, start, canStart, addBot, removeBot, setRounds, answer, rematch, racers, LENGTHS, MAX_PLAYERS } from './engine';
import { QuizRenderer } from './render';
import { unlockFamily, unlockSaved, packPresent } from './family';
import { familyLoaded } from './engine';
import { unlock as boardUnlock, AudioSettings, saveAudio } from '../host/audio';
import { xUnlock, xVolumes } from './xmas-audio';
const unlock = () => { xUnlock(); };
void boardUnlock;

const SAVE = 'longrace.quiz.save.v1';
const RID = 'longrace.host.rid';
const BOT_SEED = new URLSearchParams(location.search).get('bots'); // ?bots=3: computer players, for testing and demos

export function startQuizHost() {
  document.body.className = 'host';
  const cv = document.createElement('canvas'); cv.id = 'cv'; document.body.appendChild(cv);
  const ui = document.createElement('div'); ui.id = 'hostui'; document.body.appendChild(ui);

  let s: State = newGame();
  const rid = localStorage.getItem(RID) || newRid(); localStorage.setItem(RID, rid);
  const peers = new Map<number, string>(); // relay connection id -> player rid
  let code = '';
  let netError = '';
  const url = relayUrl(location.search);
  let client: RelayClient | null = null;

  const r = new QuizRenderer(cv, () => ({ s, code, joinUrl: joinUrl(), netError }));

  function joinUrl() {
    if (!code) return '';
    const u = new URL(location.href); u.search = '';
    u.searchParams.set('join', code);
    const rq = new URLSearchParams(location.search).get('relay'); if (rq) u.searchParams.set('relay', rq);
    return u.toString();
  }

  // ---------- networking ----------
  function connect(resumeCode = '') {
    if (!url) { netError = 'No relay address yet: phones cannot join. See SETUP.md.'; return; }
    client?.close();
    const c = new RelayClient(url); client = c;
    if (resumeCode) c.code = resumeCode;
    c.onEvent = e => {
      switch (e.k) {
        case 'welcome': code = e.code; netError = ''; save(); renderLobby(); break;
        case 'gone': { const p = peers.get(e.id); peers.delete(e.id); if (p && ![...peers.values()].includes(p)) setOnline(s, p, false); after(); break; }
        case 'down': netError = 'Reconnecting…'; break;
        case 'error':
          if (/No room|closed|left the game/.test(e.msg)) { code = ''; connect(); }
          else netError = e.msg;
          break;
        case 'msg': onMsg(e.from, e.d as ToHost); break;
      }
    };
    c.open({ create: true, name: 'TV', rid });
  }

  function onMsg(from: number, m: ToHost) {
    const now = Date.now();
    if (!m || typeof m !== 'object') return;
    if (m.t === 'hello' && typeof m.rid === 'string') {
      const prid = m.rid.slice(0, 32), isNew = !s.players[prid];
      if (!addPlayer(s, prid, String(m.name || '').slice(0, 16))) { client?.sendTo(from, { t: 'full' } as ToPhone); return; }
      peers.set(from, prid);
      if (isNew) r.event('join');
      sendState(from); after();
      return;
    }
    const pr = peers.get(from); if (!pr || !s.players[pr]) return;
    switch (m.t) {
      case 'pace': setPace(s, pr, +m.p); break;
      case 'color': nextColor(s, pr); break;
      case 'start': begin(); break;
      case 'again': if (s.phase.k === 'over') { s = rematch(s); lobbyKey = ''; } break;
      case 'ans': answer(s, pr, +m.r, m.v, now); break;
    }
    after();
  }

  let lastSent = 0, sendTimer: any = null;
  function sendState(to?: number) {
    if (!client) return;
    const msg: ToPhone = { t: 'state', s, now: Date.now() };
    if (to !== undefined) client.sendTo(to, msg); else client.send(msg);
  }
  function after() {
    if (s.v === lastSent || sendTimer) return;
    sendTimer = setTimeout(() => { sendTimer = null; lastSent = s.v; sendState(); save(); renderLobby(); }, 60);
  }

  // ---------- saving: a reloaded TV picks the race up again ----------
  let saveAt = 0;
  function save() {
    const now = Date.now(); if (now - saveAt < 1000 && s.phase.k !== 'over') return; saveAt = now;
    try { localStorage.setItem(SAVE, JSON.stringify({ s, code, at: now })); } catch { /* */ }
  }
  function loadSaved(): { s: State; code: string; at: number } | null {
    try { const d = JSON.parse(localStorage.getItem(SAVE) || 'null'); if (d && d.s && d.s.quiz && Date.now() - d.at < 6 * 3600e3 && d.s.phase.k !== 'lobby' && d.s.phase.k !== 'over') return d; } catch { /* */ }
    return null;
  }

  function begin() {
    if (canStart(s)) return;
    start(s, Date.now()); r.event('start'); after();
  }

  // ---------- lobby controls (DOM over the canvas; mouse, touch, or Xbox cursor) ----------
  let lobbyKey = '';
  function renderLobby() {
    const ph = s.phase.k;
    const inLobby = ph === 'lobby';
    const n = Object.keys(s.players).length, bots = racers(s).filter(p => p.bot).length;
    const key = [ph, s.rounds, n, bots, canStart(s), AudioSettings.muted, AudioSettings.voice, resumeOpen, s.family, famOpen, famMsg].join('|');
    if (key === lobbyKey) return; lobbyKey = key;
    const corner = `<div class="corner">
      <button class="tvbtn" data-a="sound">${AudioSettings.muted ? 'Sound off' : 'Sound on'}</button>
      <button class="tvbtn" data-a="voice">${AudioSettings.voice ? 'Read aloud on' : 'Read aloud off'}</button>
      <button class="tvbtn" data-a="full">Full screen</button>
      ${inLobby ? '' : '<button class="tvbtn" data-a="new">New game</button>'}</div>`;
    if (ph === 'over') { ui.innerHTML = `<div class="lobbyctl"><button class="tvbtn go" data-a="again">Race again</button></div>` + corner; return; }
    if (!inLobby) { ui.innerHTML = corner + resumeHtml(); return; }
    const why = canStart(s);
    ui.innerHTML = `<div class="lobbyctl quiz">
      ${LENGTHS.map(l => `<button class="tvbtn ${s.rounds === l.n ? 'on' : ''}" data-a="len" data-n="${l.n}">${l.name} · ${l.n} rounds</button>`).join('')}
      ${n < MAX_PLAYERS ? `<button class="tvbtn" data-a="bot">+ Computer player</button>` : ''}
      ${bots ? `<button class="tvbtn" data-a="nobot">− Computer player</button>` : ''}
      <button class="tvbtn ${s.family ? 'on' : ''}" data-a="family">${s.family ? 'Family questions on ✓' : 'Family questions'}</button>
      <button class="tvbtn go" data-a="start" ${why ? 'disabled title="' + why + '"' : ''}>Start the race</button>
    </div>` + corner + resumeHtml() + familyHtml();
  }
  // the family pack: type the password once on this TV
  let famOpen = false, famMsg = '';
  function familyHtml() {
    if (!famOpen) return '';
    return `<div id="resume" class="fam"><h2>Family questions</h2><p>Type the family password to add the in-joke questions.</p>
      <input id="fampass" class="faminp" autocomplete="off" placeholder="password">
      ${famMsg ? `<p class="fammsg">${famMsg}</p>` : ''}
      <div class="row"><button class="tvbtn go" data-a="famok">Unlock</button><button class="tvbtn" data-a="famcancel">Cancel</button></div></div>`;
  }
  async function tryFamily() {
    const v = (document.getElementById('fampass') as HTMLInputElement | null)?.value || '';
    if (await unlockFamily(v)) { s.family = true; famOpen = false; famMsg = ''; r.toast('Family questions unlocked!'); }
    else famMsg = packPresent() ? 'Not quite. Try again.' : 'No family pack has been added to the game yet.';
    lobbyKey = ''; renderLobby(); (document.getElementById('fampass') as HTMLInputElement | null)?.focus();
  }
  let resumeOpen = false, saved: ReturnType<typeof loadSaved> = null;
  function resumeHtml() {
    if (!resumeOpen || !saved) return '';
    return `<div id="resume"><h2>A race is still running</h2><p>Round ${saved.s.round + 1} of ${saved.s.rounds}, ${Object.keys(saved.s.players).length} players. Carry on where you left off?</p>
      <div class="row"><button class="tvbtn go" data-a="resume">Resume</button><button class="tvbtn" data-a="fresh">New game</button></div></div>`;
  }
  ui.addEventListener('click', e => {
    unlock();
    const b = (e.target as HTMLElement).closest('button') as HTMLButtonElement | null; if (!b || b.disabled) return;
    switch (b.dataset.a) {
      case 'len': setRounds(s, +b.dataset.n!); break;
      case 'bot': addBot(s); break;
      case 'nobot': removeBot(s); break;
      case 'start': begin(); break;
      case 'family': if (s.family) s.family = false; else if (familyLoaded()) s.family = true; else { famOpen = true; famMsg = ''; lobbyKey = ''; renderLobby(); (document.getElementById('fampass') as HTMLInputElement | null)?.focus(); return; } break;
      case 'famok': tryFamily(); return;
      case 'famcancel': famOpen = false; break;
      case 'again': s = rematch(s); break;
      case 'sound': AudioSettings.muted = !AudioSettings.muted; saveAudio(); xVolumes(); break;
      case 'voice': AudioSettings.voice = !AudioSettings.voice; saveAudio(); xVolumes(); break;
      case 'full': document.documentElement.requestFullscreen?.().catch(() => {}); break;
      case 'new': if (confirmNew()) { s = rematch(s); } break;
      case 'resume': if (saved) { s = saved.s; s.v += 1000; resumeOpen = false; connect(saved.code); } break;
      case 'fresh': resumeOpen = false; try { localStorage.removeItem(SAVE); } catch { /* */ } connect(); break;
    }
    lobbyKey = ''; after(); renderLobby();
  });
  let newArmed = 0;
  function confirmNew() { const now = Date.now(); if (now - newArmed < 3000) return true; newArmed = now; r.toast('Press New game again to end this race'); return false; }
  for (const ev of ['pointerdown', 'keydown', 'touchend']) window.addEventListener(ev, () => unlock(), { passive: true });
  window.addEventListener('keydown', e => {
    if (e.key === 'Enter' && famOpen) { tryFamily(); return; }
    if (e.key === 'Enter' && s.phase.k === 'lobby' && !(e.target as HTMLElement).closest?.('input')) begin();
  });

  // ---------- start up ----------
  saved = loadSaved();
  unlockSaved().then(ok => { if (ok && s.phase.k === 'lobby') s.family = true; lobbyKey = ''; renderLobby(); });
  if (BOT_SEED) { const n = Math.max(1, Math.min(MAX_PLAYERS, +BOT_SEED || 2)); for (let i = 0; i < n; i++) addBot(s); }
  if (saved && !BOT_SEED) { resumeOpen = true; renderLobby(); }
  else { connect(); renderLobby(); }

  setInterval(() => { if (advance(s, Date.now())) { after(); renderLobby(); } }, 100);
  r.start();
  (window as any).__lr = { get s() { return s; }, get code() { return code; } }; // for automated tests
}
