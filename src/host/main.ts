// The TV: holds the one true game, talks to the phones through the relay, and draws the board.
import { RelayClient, relayUrl, newRid } from '../net/relay';
import type { ToHost, ToPhone } from '../net/proto';
import { State, newGame, advance, act, addPlayer, setOnline, pickTeam, start, canStart, setBot, setPresents, hostSkipMini, activeTeams } from '../game/engine';
import { Renderer } from './render';
import { unlock, AudioSettings, saveAudio } from './audio';

const SAVE = 'longrace.host.save.v1';
const RID = 'longrace.host.rid';
const BOT_SEED = new URLSearchParams(location.search).get('bots'); // ?bots=3: computer teams, for testing and demos

export function startHost() {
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

  const r = new Renderer(cv, () => ({ s, code, joinUrl: joinUrl(), netError, online: !!client?.connected }));

  function joinUrl() {
    if (!code) return '';
    const u = new URL(location.href); u.search = '';
    u.searchParams.set('join', code);
    const rq = new URLSearchParams(location.search).get('relay'); if (rq) u.searchParams.set('relay', rq);
    if (new URLSearchParams(location.search).get('game') === 'board') u.searchParams.set('game', 'board');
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
        case 'gone': { const p = peers.get(e.id); peers.delete(e.id); if (p && ![...peers.values()].includes(p)) setOnline(s, p, false); break; }
        case 'down': netError = 'Reconnecting…'; break;
        case 'error':
          if (/No room|closed|left the game/.test(e.msg)) { code = ''; connect(); } // the old room is gone: make a new one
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
      peers.set(from, m.rid);
      const isNew = !s.players[m.rid];
      addPlayer(s, m.rid.slice(0, 32), String(m.name || '').slice(0, 16));
      if (isNew) r.event('join');
      sendState(from);
      return;
    }
    const pr = peers.get(from); if (!pr) return;
    const p = s.players[pr]; if (!p) return;
    if (m.t === 'team' && typeof m.team === 'number') pickTeam(s, pr, m.team);
    else if (m.t === 'start') { if (!canStart(s)) begin(); }
    else if (m.t === 'act' && m.x && typeof m.x === 'object' && p.team >= 0) act(s, pr, p.team, m.x, now);
    after();
  }

  let lastSent = 0, sendTimer: any = null;
  function sendState(to?: number) {
    if (!client) return;
    const msg: ToPhone = { t: 'state', s, now: Date.now() };
    if (to !== undefined) client.sendTo(to, msg); else client.send(msg);
  }
  function after() {
    if (s.v === lastSent) return;
    if (sendTimer) return;
    sendTimer = setTimeout(() => { sendTimer = null; lastSent = s.v; sendState(); save(); renderLobby(); }, 60);
  }

  // ---------- saving: a reloaded TV picks the game up again ----------
  let saveAt = 0;
  function save() {
    const now = Date.now(); if (now - saveAt < 1000 && s.phase.k !== 'over') return; saveAt = now;
    try { localStorage.setItem(SAVE, JSON.stringify({ s, code, at: now })); } catch { /* */ }
  }
  function loadSaved(): { s: State; code: string; at: number } | null {
    try { const d = JSON.parse(localStorage.getItem(SAVE) || 'null'); if (d && d.s && Date.now() - d.at < 6 * 3600e3 && d.s.phase.k !== 'lobby' && d.s.phase.k !== 'over') return d; } catch { /* */ }
    return null;
  }

  function begin() {
    if (canStart(s)) return;
    start(s, Date.now());
    r.event('start');
    after();
  }

  // ---------- lobby controls (DOM over the canvas; mouse, touch, or Xbox cursor) ----------
  let lobbyKey = '';
  function renderLobby() {
    const inLobby = s.phase.k === 'lobby';
    const key = inLobby ? [s.presents, s.minigames, s.teams.map(t => t.bot).join(), canStart(s), Object.keys(s.players).length].join('|') : 'game' + s.minigames;
    if (key === lobbyKey && !resumeOpen) return; lobbyKey = key;
    const corner = `<div class="corner">
      <button class="tvbtn" data-a="sound">${AudioSettings.muted ? 'Sound off' : 'Sound on'}</button>
      <button class="tvbtn" data-a="voice">${AudioSettings.voice ? 'Voices on' : 'Voices off'}</button>
      <button class="tvbtn" data-a="full">Full screen</button>
      ${inLobby ? '' : '<button class="tvbtn" data-a="new">New game</button>'}</div>`;
    if (!inLobby) { ui.innerHTML = corner + resumeHtml(); return; }
    const lens = [[2, 'Short'], [3, 'Normal'], [4, 'Long']] as const;
    const empty = s.teams.filter(t => !t.bot && !Object.values(s.players).some(p => p.team === t.id));
    const bots = s.teams.filter(t => t.bot);
    const why = canStart(s);
    ui.innerHTML = `<div class="lobbyctl">
      ${lens.map(([n, l]) => `<button class="tvbtn ${s.presents === n ? 'on' : ''}" data-a="len" data-n="${n}">${l}</button>`).join('')}
      <button class="tvbtn ${s.minigames ? 'on' : ''}" data-a="mini">Challenges ${s.minigames ? 'on' : 'off'}</button>
      ${empty.length ? `<button class="tvbtn" data-a="bot">+ Computer team</button>` : ''}
      ${bots.length ? `<button class="tvbtn" data-a="nobot">− Computer team</button>` : ''}
      <button class="tvbtn go" data-a="start" ${why ? 'disabled title="' + why + '"' : ''}>Start the race</button>
    </div>` + corner + resumeHtml();
  }
  let resumeOpen = false, saved: ReturnType<typeof loadSaved> = null;
  function resumeHtml() {
    if (!resumeOpen || !saved) return '';
    return `<div id="resume"><h2>A race is still running</h2><p>Round ${saved.s.round}, ${activeTeams(saved.s).length} teams. Carry on where you left off?</p>
      <div class="row"><button class="tvbtn go" data-a="resume">Resume</button><button class="tvbtn" data-a="fresh">New game</button></div></div>`;
  }
  ui.addEventListener('click', e => {
    unlock();
    const b = (e.target as HTMLElement).closest('button') as HTMLButtonElement | null; if (!b || b.disabled) return;
    switch (b.dataset.a) {
      case 'len': setPresents(s, +b.dataset.n!); break;
      case 'mini': hostSkipMini(s, !s.minigames); break;
      case 'bot': { const t = s.teams.find(t => !t.bot && !Object.values(s.players).some(p => p.team === t.id)); if (t) setBot(s, t.id, true); break; }
      case 'nobot': { const t = [...s.teams].reverse().find(t => t.bot); if (t) setBot(s, t.id, false); break; }
      case 'start': begin(); break;
      case 'sound': AudioSettings.muted = !AudioSettings.muted; saveAudio(); lobbyKey = ''; break;
      case 'voice': AudioSettings.voice = !AudioSettings.voice; saveAudio(); lobbyKey = ''; break;
      case 'full': document.documentElement.requestFullscreen?.().catch(() => {}); break;
      case 'new': if (confirmNew()) { const players = s.players; s = newGame(); for (const p of Object.values(players)) s.players[p.rid] = { ...p, team: p.online ? p.team : -1 }; s.v = Date.now() % 1e9; lobbyKey = ''; } break;
      case 'resume': if (saved) { s = saved.s; s.v += 1000; resumeOpen = false; connect(saved.code); } lobbyKey = ''; break;
      case 'fresh': resumeOpen = false; try { localStorage.removeItem(SAVE); } catch { /* */ } connect(); lobbyKey = ''; break;
    }
    after(); renderLobby();
  });
  let newArmed = 0;
  function confirmNew() { const now = Date.now(); if (now - newArmed < 3000) return true; newArmed = now; r.toast('Press New game again to end this race'); return false; }
  for (const ev of ['pointerdown', 'keydown', 'touchend']) window.addEventListener(ev, () => unlock(), { passive: true });
  window.addEventListener('keydown', e => { if (e.key === 'Enter' && s.phase.k === 'lobby') begin(); });

  // ---------- start up ----------
  saved = loadSaved();
  if (BOT_SEED) { const n = Math.max(1, Math.min(4, +BOT_SEED || 2)); for (let i = 0; i < n; i++) setBot(s, i, true); }
  if (saved && !BOT_SEED) { resumeOpen = true; renderLobby(); }
  else { connect(); renderLobby(); }

  // the clock: advance the game and keep phones up to date
  setInterval(() => { if (advance(s, Date.now())) after(); }, 100);
  r.start();
  (window as any).__lr = { get s() { return s; }, get code() { return code; } }; // for automated tests
}
