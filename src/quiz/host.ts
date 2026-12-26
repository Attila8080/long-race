// Quiz Race on the TV: holds the one true game, talks to the phones through the relay, and draws the course.
// Networking, saving and the lobby buttons follow the board game's TV (src/host/main.ts).
import { goLight, light } from '../light';
import { justNow } from '../dropped';
import { GameClock } from '../steady';
import { RelayClient, relayUrl, newRid } from '../net/relay';
import type { ToHost, ToPhone } from './proto';
import { State, newGame, advance, addPlayer, setOnline, setPace, nextColor, start, canStart, addBot, removeBot, setRounds, setSpeed, setPack, setDad, setBotSkill, carrySeen, setLevel, setRamp, LEVELS, BOT_SKILL, answer, rematch, racers, LENGTHS, MAX_PLAYERS } from './engine';
import { QuizRenderer } from './render';
import { tvLocked, setTvLock, menuHref } from '../tvlock';
import { takeHandoff, handOff, switchPanelTv } from '../handoff';
import { dadOn, saveDad } from '../dadpref';
import { PACKS, packPref, savePack, packOf, packName, type Pack } from '../pack';
import { Door, lostSeat, rekey } from '../seat';
import { Bouncer, kickHtml } from '../kick';
import { unlock as boardUnlock, AudioSettings, saveAudio } from '../host/audio';
import { xUnlock, xVolumes } from './xmas-audio';
const unlock = () => { xUnlock(); };
void boardUnlock;

const SAVE_TV = 'longrace.quiz.save.v1', SAVE_PHONE = 'longrace.quiz.phonehost.v1', SEEN = 'longrace.quiz.seen.v1';
const BOT_SEED = new URLSearchParams(location.search).get('bots'); // ?bots=3: computer players, for testing and demos

/** What a phone that hosts the game can do with it (see startQuizHost's headless mode). */
export interface HostApi {
  readonly s: State; readonly code: string; readonly netError: string; readonly resumed: boolean;
  act(a: 'len' | 'bot' | 'nobot' | 'start' | 'again' | 'speed' | 'dad' | 'menu' | 'level' | 'ramp' | 'end', n?: number): void;
  skill(rid: string): void;
  pack(p: Pack): void; // the regional question pack
  kick(rid: string): void; // remove a player from the game
  switchTo(dir: string): void; // everyone moves to another game together
  onChange: () => void;
}

/** The game's host. Normally the TV; with headless, a phone runs it quietly in the background of its own page. */
export function startQuizHost(opts: { headless?: boolean } = {}): HostApi {
  const headless = !!opts.headless;
  if (!headless) goLight();
  if (!headless) document.body.className = 'host';
  const cv = document.createElement('canvas'); cv.id = 'cv'; if (!headless) document.body.appendChild(cv);
  const ui = document.createElement('div'); ui.id = 'hostui'; if (!headless) document.body.appendChild(ui);
  const SAVE = headless ? SAVE_PHONE : SAVE_TV;

  let s: State = newGame();
  // Dad's head and commentary: off unless the host switches it on; the last choice sticks, across all the games
  s.dad = dadOn();
  s.pack = packPref(); // and so does the question pack
  const RID = headless ? 'longrace.phonehost.rid' : 'longrace.host.rid';
  // arriving from another game: take over the same room, so everyone's phone comes straight in
  const hand = takeHandoff('');
  const rid = hand ? hand.rid : localStorage.getItem(RID) || newRid(); localStorage.setItem(RID, rid);
  const peers = new Map<number, string>(); // relay connection id -> player rid
  const watchers = new Set<number>(); // TVs showing a phone-hosted game; without one, the phones show the picture themselves
  const door = new Door((to, m) => client?.sendTo(to, m)); // latecomers
  const bouncer = new Bouncer(peers, () => (client ? (d: any) => client!.send(d) : null));
  function kickPlayer(prid: string) {
    const p = s.players[prid]; if (!p || p.bot) return;
    bouncer.remove(prid);
    if (s.phase.k === 'lobby') { delete s.players[prid]; s.v++; } else setOnline(s, prid, false);
    after();
  }
  let code = '';
  let netError = '';
  const url = relayUrl(location.search);
  let client: RelayClient | null = null;
  const clock = new GameClock(() => client, () => s.phase.k !== 'lobby' && s.phase.k !== 'over' && Object.values(s.players).some(p => !p.bot && p.online), () => sendState());

  const r: QuizRenderer | null = headless ? null : new QuizRenderer(cv, () => ({ s, code, joinUrl: joinUrl(), netError, offset: clock.offset }));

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
        case 'welcome': code = e.code; netError = ''; watchers.forEach(id => { if (!e.peers.some(p => p.id === id)) watchers.delete(id); }); save(); renderLobby(); api.onChange(); break;
        case 'gone': { if (watchers.delete(e.id)) sendState(); door.leave(e.id); const p = peers.get(e.id); peers.delete(e.id); if (p && ![...peers.values()].includes(p)) setOnline(s, p, false); after(); break; }
        case 'down': netError = 'Reconnecting…'; api.onChange(); break;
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
    const now = clock.now();
    if (!m || typeof m !== 'object') return;
    if (m.t === 'watch') { const first = !watchers.size; watchers.add(from); if (first) sendState(); else sendState(from); return; } // a TV that only shows the race
    if (m.t === 'hello' && typeof m.rid === 'string') {
      const prid = m.rid.slice(0, 32), isNew = !s.players[prid];
      if (bouncer.isBanned(prid)) { bouncer.refuse(from); return; }
      const back = lostSeat(s, prid, String(m.name || '').slice(0, 16)); if (back) { s = rekey(s, back, prid); s.v++; } // the same person on another browser or phone
      if (!addPlayer(s, prid, String(m.name || '').slice(0, 16), now)) { if (s.phase.k === 'lobby') client?.sendTo(from, { t: 'full' } as ToPhone); else door.add(from, prid, String(m.name || '').slice(0, 16), s); return; }
      peers.set(from, prid); door.leave(from);
      if (isNew) r?.event('join');
      sendState(from); after();
      return;
    }
    if (m.t === 'take') { const n = door.take(from, m.rid, s, peers); if (n) { s = n; sendState(from); } else door.tell(s); after(); return; }
    const pr = peers.get(from); if (!pr || !s.players[pr]) return;
    switch (m.t) {
      case 'pace': setPace(s, pr, +m.p); break;
      case 'color': nextColor(s, pr); break;
      // starting, going back to setup and the options belong to the TV or the hosting phone, not to players' phones
      case 'ans': answer(s, pr, +m.r, m.v, now); break;
    }
    after();
  }

  let lastSent = 0, sendTimer: any = null;
  function sendState(to?: number) {
    if (!client) return;
    const msg: ToPhone = { t: 'state', s, now: clock.now(), tv: !headless || watchers.size > 0 };
    if (to !== undefined) client.sendTo(to, msg); else client.send(msg);
  }
  function after() {
    if (door.size) { if (s.phase.k === 'lobby') door.empty().forEach(([id, p]) => onMsg(id, { t: 'hello', rid: p.rid, name: p.name })); else door.tell(s); }
    if (s.v === lastSent || sendTimer) return;
    sendTimer = setTimeout(() => { sendTimer = null; lastSent = s.v; sendState(); save(); renderLobby(); api.onChange(); }, 60);
  }

  // ---------- saving: a reloaded TV picks the race up again ----------
  let saveAt = 0, saveLater: any = 0; // the last change always gets saved, if a moment late
  addEventListener('pagehide', () => { if (saveLater > 0) { clearTimeout(saveLater); saveLater = 0; saveAt = 0; save(); } });
  function forget() { clearTimeout(saveLater); saveLater = -1; try { localStorage.removeItem(SAVE); } catch { /* */ } } // leaving for another game
  function save() {
    const now = Date.now(); if (now - saveAt < 1000 && s.phase.k !== 'over') { if (!saveLater) saveLater = setTimeout(() => { saveLater = 0; save(); }, 1000); return; } saveAt = now;
    try { localStorage.setItem(SAVE, JSON.stringify({ s, code, at: now, clock: clock.now() })); } catch { /* */ }
    // remember which questions this screen has asked, across races and visits
    if (s.phase.k !== 'lobby') try { localStorage.setItem(SEEN, JSON.stringify({ used: s.used, famUsed: s.famUsed, hardUsed: s.hardUsed })); } catch { /* */ }
  }
  function loadSaved(): { s: State; code: string; at: number; clock?: number } | null {
    try { const d = JSON.parse(localStorage.getItem(SAVE) || 'null'); if (d && d.s && d.s.quiz && Date.now() - d.at < 6 * 3600e3 && d.s.phase.k !== 'lobby' && d.s.phase.k !== 'over') return d; } catch { /* */ }
    return null;
  }

  /** a saved race goes on where it stopped */
  function wake(d: { s: State; at: number; clock?: number }) { clock.resume(d.clock || d.at); d.s.v += 1000; return d.s; }

  function begin() {
    if (canStart(s)) return;
    try { carrySeen(JSON.parse(localStorage.getItem(SEEN) || 'null'), s); } catch { /* */ }
    start(s, clock.now()); r?.event('start'); after();
  }

  // ---------- lobby controls (DOM over the canvas; mouse, touch, or Xbox cursor) ----------
  let lobbyKey = '';
  function renderLobby() {
    const ph = s.phase.k;
    const inLobby = ph === 'lobby';
    const n = Object.keys(s.players).length, bots = racers(s).filter(p => p.bot).length;
    const key = [switchOpen, endAsk, ph, s.rounds, s.speed, s.dad, s.pack, s.level, s.ramp, optsOpen, racers(s).map(p => p.bot ? p.skill : '').join(), n, bots, canStart(s), AudioSettings.muted, AudioSettings.musicOff, AudioSettings.voice, tvLocked(), resumeOpen].join('|');
    if (key === lobbyKey) return; lobbyKey = key;
    const corner = `<div class="corner">
      <button class="tvbtn ${AudioSettings.muted ? '' : 'on'}" data-a="sound">${AudioSettings.muted ? 'Sound off 🔇' : 'Sound on 🔊'}</button>
      <button class="tvbtn ${AudioSettings.musicOff || AudioSettings.muted ? '' : 'on'}" data-a="music">${AudioSettings.musicOff ? 'Music off' : 'Music on 🎵'}</button>
      <button class="tvbtn" data-a="voice">${AudioSettings.voice ? 'Read aloud on' : 'Read aloud off'}</button>
      <button class="tvbtn" data-a="full">Full screen</button>
      ${inLobby || ph === 'over' ? `<button class="tvbtn ${tvLocked() ? 'on' : ''}" data-a="lock" title="Keeps this screen as the TV for setup and the main menu">${tvLocked() ? 'TV locked 🔒' : 'Lock TV'}</button><button class="tvbtn" data-a="menu">Main menu</button>` : ''}
      <button class="tvbtn" data-a="switchask">Switch game</button>
      ${inLobby || ph === 'over' ? '' : '<button class="tvbtn" data-a="new">End race</button>'}</div>` + (endAsk && !inLobby && ph !== 'over' ? `<div id="resume"><h2>End this race?</h2><p>Everyone goes back to the setup screen and this race's scores are lost.</p><div class="row"><button class="tvbtn" data-a="endyes">Yes, end it</button><button class="tvbtn go" data-a="endno">Keep playing</button></div></div>` : '') + (switchOpen ? switchPanelTv('') : '');
    if (ph === 'over') { ui.innerHTML = `<div class="lobbyctl"><button class="tvbtn go" data-a="again">Back to setup</button><button class="tvbtn" data-a="menu">Main menu</button></div>` + corner; return; }
    if (!inLobby) { ui.innerHTML = corner + resumeHtml(); return; }
    const why = canStart(s);
    ui.innerHTML = `<div class="lobbyctl quiz">
      <button class="tvbtn go" data-a="start" ${why ? 'disabled title="' + why + '"' : ''}>Start the race</button>
      <button class="tvbtn" data-a="opts">⚙ Options</button>
      <p class="optsum">${optSummary()}</p>
    </div>` + corner + resumeHtml() + optsHtml();
  }
  function optSummary() {
    const bots = racers(s).filter(p => p.bot);
    return `${LENGTHS.find(l => l.n === s.rounds)?.name || ''} race · ${s.rounds} rounds · ${packName(s.pack)} pack · ${LEVELS[s.level || 0]} questions${s.ramp === false ? '' : ', harder as it goes'} · speed points ${s.speed ? 'on' : 'off'} · Dad ${s.dad !== false ? 'on' : 'off'} · ${bots.length ? bots.length + ' computer' + (bots.length > 1 ? 's' : '') : 'no computers'}`;
  }
  // every game choice in one place
  let optsOpen = false, kickAsk = '';
  function optsHtml() {
    if (!optsOpen || s.phase.k !== 'lobby') return '';
    const n = Object.keys(s.players).length, bots = racers(s).filter(p => p.bot);
    const row = (label: string, body: string) => `<div class="optrow"><b>${label}</b><div>${body}</div></div>`;
    return `<div id="resume" class="optpanel"><h2>Options</h2>
      ${row('Race length', LENGTHS.map(l => `<button class="tvbtn ${s.rounds === l.n ? 'on' : ''}" data-a="len" data-n="${l.n}">${l.name} · ${l.n}</button>`).join(''))}
      ${row('Question pack', PACKS.map(p => `<button class="tvbtn ${packOf(s.pack) === p.v ? 'on' : ''}" data-a="pack" data-v="${p.v}">${p.name}</button>`).join(''))}
      ${row('Questions', LEVELS.map((l, i) => `<button class="tvbtn ${(s.level || 0) === i ? 'on' : ''}" data-a="level" data-n="${i}">${l}</button>`).join('') + `<button class="tvbtn ${s.ramp === false ? '' : 'on'}" data-a="ramp">${s.ramp === false ? 'Same all race' : 'Harder as it goes ✓'}</button>`)}
      ${row('Speed points', `<button class="tvbtn ${s.speed ? 'on' : ''}" data-a="speed">${s.speed ? 'On ⚡ fastest right +2, next +1' : 'Off'}</button>`)}
      ${row('Dad (head and voice on the phones)', `<button class="tvbtn ${s.dad !== false ? 'on' : ''}" data-a="dad">${s.dad !== false ? 'On 👨 floating head and commentary' : 'Off'}</button>`)}
      ${row('Add a computer', n < MAX_PLAYERS ? BOT_SKILL.map((k, i) => `<button class="tvbtn" data-a="bot" data-n="${i}">+ ${k.name}</button>`).join('') : 'The race is full')}
      ${racers(s).some(p => !p.bot) ? row('Remove a player', kickHtml(racers(s).filter(p => !p.bot), kickAsk, 'tvbtn')) : ''}
      ${bots.length ? row('Computers (click to change)', bots.map(p => `<button class="tvbtn" data-a="skill" data-r="${p.rid}">${p.name}: ${BOT_SKILL[p.skill || 0].name}</button>`).join('') + '<button class="tvbtn" data-a="nobot">− Remove one</button>') : ''}
      <div class="row"><button class="tvbtn go" data-a="optsdone">Done</button></div></div>`;
  }
  function choosePack(v: unknown) { setPack(s, packOf(v)); savePack(packOf(s.pack)); }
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
      case 'speed': setSpeed(s, !s.speed); break;
      case 'dad': setDad(s, s.dad === false); saveDad(s.dad !== false); break;
      case 'pack': choosePack(b.dataset.v); break;
      case 'opts': optsOpen = true; break;
      case 'optsdone': optsOpen = false; kickAsk = ''; break;
      case 'kick': kickAsk = b.dataset.r || ''; break;
      case 'kickno': kickAsk = ''; break;
      case 'kickyes': kickAsk = ''; kickPlayer(b.dataset.r || ''); break;
      case 'level': setLevel(s, +(b.dataset.n || 0)); break;
      case 'ramp': setRamp(s, s.ramp === false); break;
      case 'skill': { const p = s.players[b.dataset.r || '']; if (p) setBotSkill(s, p.rid, ((p.skill || 0) + 1) % BOT_SKILL.length); break; }
      case 'bot': addBot(s, +(b.dataset.n || 0)); break;
      case 'nobot': removeBot(s); break;
      case 'start': begin(); break;
      case 'again': s = rematch(s); break;
      case 'lock': setTvLock(!tvLocked()); break;
      case 'menu': toMenu(); return;
      case 'sound': AudioSettings.muted = !AudioSettings.muted; saveAudio(); xVolumes(); break;
      case 'music': AudioSettings.musicOff = !AudioSettings.musicOff; saveAudio(); xVolumes(); break;
      case 'voice': AudioSettings.voice = !AudioSettings.voice; saveAudio(); xVolumes(); break;
      case 'full': document.documentElement.requestFullscreen?.().catch(() => {}); break;
      case 'new': endAsk = true; break;
      case 'switchask': switchOpen = true; endAsk = false; optsOpen = false; break;
      case 'switchno': switchOpen = false; break;
      case 'switch': switchTo(b.dataset.v || ''); return;
      case 'endno': endAsk = false; break;
      case 'endyes': endAsk = false; if (s.phase.k !== 'lobby') s = rematch(s); break;
      case 'resume': if (saved) { s = wake(saved); resumeOpen = false; connect(saved.code); } break;
      case 'fresh': resumeOpen = false; try { localStorage.removeItem(SAVE); } catch { /* */ } connect(); break;
    }
    lobbyKey = ''; after(); renderLobby();
  });
  // back to the main menu of all three games: tell the phones first
  function toMenu() { if (headless) try { client?.send({ t: 'bye' } as ToPhone); } catch { /* */ } forget(); setTimeout(() => { location.href = menuHref(); }, 250); }
  let endAsk = false, switchOpen = false;
  // everyone moves to another game together, in the same room
  function switchTo(dir: string) { forget(); handOff(m => client?.send(m as any), dir, code, rid, headless, () => client?.close()); }
  if (!headless) for (const ev of ['pointerdown', 'keydown', 'touchend']) window.addEventListener(ev, () => unlock(), { passive: true });
  if (!headless) window.addEventListener('keydown', e => {
    if (e.key === 'Enter' && s.phase.k === 'lobby' && !(e.target as HTMLElement).closest?.('input')) begin();
  });

  // ---------- the phone host's controls ----------
  let resumed = false;
  const api: HostApi = {
    get s() { return s; }, get code() { return code; }, get netError() { return netError; }, get resumed() { return resumed; },
    kick(rid) { kickPlayer(rid); },
    skill(rid) { const p = s.players[rid]; if (p) { setBotSkill(s, rid, ((p.skill || 0) + 1) % BOT_SKILL.length); after(); } },
    pack(p: Pack) { choosePack(p); after(); },
    act(a, n) {
      switch (a) {
        case 'len': setRounds(s, n || 15); break;
        case 'speed': setSpeed(s, !s.speed); break;
        case 'dad': setDad(s, s.dad === false); saveDad(s.dad !== false); break;
        case 'level': setLevel(s, n || 0); break;
        case 'ramp': setRamp(s, s.ramp === false); break;
        case 'bot': addBot(s, n); break;
        case 'nobot': removeBot(s); break;
        case 'start': begin(); break;
        case 'again': if (s.phase.k === 'over') s = rematch(s); break;
        case 'end': if (s.phase.k !== 'lobby') s = rematch(s); break;
        case 'menu': toMenu(); return;
      }
      after();
    },
    switchTo(dir) { switchTo(dir); },
    onChange: () => {},
  };

  // ---------- start up ----------
  saved = loadSaved();
  // the family questions pack was taken out (Dec 2026): forget any password a TV or phone remembered
  try { localStorage.removeItem('longrace.familypass'); } catch { /* */ }
  if (BOT_SEED) { const n = Math.max(1, Math.min(MAX_PLAYERS, +BOT_SEED || 2)); for (let i = 0; i < n; i++) addBot(s); }
  if (hand) { resumed = true; connect(hand.code); renderLobby(); }
  else if (headless) { if (saved) { resumed = true; s = wake(saved); connect(saved.code); } else connect(); } // a phone host carries straight on
  else if (saved && !BOT_SEED && justNow(saved)) { s = wake(saved); connect(saved.code); renderLobby(); } // the TV's page reloaded
  else if (saved && !BOT_SEED) { resumeOpen = true; renderLobby(); }
  else { connect(); renderLobby(); }

  setInterval(() => { clock.tick(); if (advance(s, clock.now())) { after(); renderLobby(); } }, 100);
  r?.start();
  if (light()) unlock(); // where the browser allows sound before a press, such as on the way from another game
  (window as any).__lr = { get s() { return s; }, get code() { return code; }, get link() { return client; }, clock }; // for automated tests
  return api;
}
