// The Long Race on the TV: holds the one true game, talks to the phones through the relay, and draws the map.
// Networking, saving, the lobby buttons and phone hosting follow Dad's Snakes and Ladders (src/snakes/host.ts).
import { goLight, light } from '../light';
import { justNow } from '../dropped';
import { GameClock } from '../steady';
import { RelayClient, relayUrl, newRid } from '../net/relay';
import { T, State, newGame, advance, addPlayer, setOnline, pickTeam, start, canStart, addBot, removeBot, setSetting, cycleSkill, act, ask, rematch, humans, MAX_PLAYERS, type Action, type Settings } from './engine';
import { LENGTHS, TIMES, LEVELS, SKILLS, THEME_CHOICES, type ThemeChoice } from './content';
import { Renderer } from './render';
import { unlock, AudioSettings, saveAudio } from './tv-audio';
import { takeHandoff, handOff, switchPanelTv } from '../handoff';
import { Door, lostSeat, rekey, type OpenSeat } from '../seat';
import { Bouncer, kickHtml } from '../kick';
import { dadOn, saveDad } from '../dadpref';
import { PACKS, packPref, savePack, packOf, packName } from '../pack';

export type ToHost =
  | { t: 'hello'; rid: string; name: string }
  | { t: 'take'; rid: string } // from the door of a game that has started (../seat.ts)
  | { t: 'team'; team: number } | { t: 'start' } | { t: 'again' } // (never a field named 'to': the relay routes those) | { t: 'start' } | { t: 'again' }
  | { t: 'act'; x: Action }
  | { t: 'watch' };
export type ToPhone = { t: 'state'; s: State; now: number; tv?: boolean } | { t: 'full' } | { t: 'wait'; seats?: OpenSeat[] };

/** what a phone that hosts the game can do with it (see startHost's headless mode) */
export interface HostApi {
  switchTo(dir: string): void; // everyone moves to another game together
  readonly s: State; readonly code: string; readonly netError: string; readonly resumed: boolean;
  act(a: 'set' | 'botskill' | 'bot' | 'nobot' | 'start' | 'again' | 'end', k?: keyof Settings | number, v?: number | boolean | string): void;
  kick(rid: string): void; // remove a player from the game
  onChange: () => void;
}

/** what phones may see: not what a computer team is about to answer */
export function forPhones(s: State): State {
  if (s.phase.k !== 'question' || s.phase.step !== 'ask') return s;
  return { ...s, phase: { ...s.phase, bot: -1 } };
}

export function startHost(opts: { headless?: boolean } = {}): HostApi {
  const headless = !!opts.headless;
  if (!headless) goLight();
  const SAVE = headless ? 'race.phonehost.v1' : 'race.save.v1';
  if (!headless) document.body.className = 'host';
  const cv = document.createElement('canvas'); cv.id = 'cv'; if (!headless) document.body.appendChild(cv);
  const ui = document.createElement('div'); ui.id = 'hostui'; if (!headless) document.body.appendChild(ui);

  let s: State = newGame();
  s.settings.dad = dadOn(); // off to begin with; the host's last Dad on/off choice sticks, across all the games
  s.settings.pack = packPref(); // and so does the question pack
  const RID = headless ? 'race.phonehost.rid' : 'race.host.rid';
  // arriving from another game: take over the same room, so everyone's phone comes straight in
  const hand = takeHandoff('race/');
  const rid = hand ? hand.rid : localStorage.getItem(RID) || newRid(); localStorage.setItem(RID, rid);
  const peers = new Map<number, string>();
  const watchers = new Set<number>(); // TVs showing a phone-hosted game; without one, the phones show the picture themselves
  const door = new Door((to, m) => client?.sendTo(to, m)); // latecomers
  const bouncer = new Bouncer(peers, () => (client ? (d: any) => client!.send(d) : null));
  function kickPlayer(prid: string) {
    if (!s.players[prid]) return;
    bouncer.remove(prid);
    if (s.phase.k === 'lobby') { delete s.players[prid]; s.v++; } else setOnline(s, prid, false);
    after();
  }
  let kickAsk = '';
  let code = '', netError = '';
  const url = relayUrl(location.search);
  let client: RelayClient | null = null;
  const clock = new GameClock(() => client, () => s.phase.k !== 'lobby' && s.phase.k !== 'over' && Object.values(s.players).some(p => p.online), () => sendState());
  const r: Renderer | null = headless ? null : new Renderer(cv, () => ({ s, code, joinUrl: joinUrl(), netError, offset: clock.offset }));

  function joinUrl() {
    if (!code) return '';
    const u = new URL(location.href); u.search = ''; u.hash = '';
    u.searchParams.set('join', code);
    const rq = new URLSearchParams(location.search).get('relay'); if (rq) u.searchParams.set('relay', rq);
    return u.toString();
  }

  function connect(resume = '') {
    if (!url) { netError = 'No relay address yet: phones cannot join.'; return; }
    client?.close();
    const c = new RelayClient(url); client = c;
    if (resume) c.code = resume;
    c.onEvent = e => {
      switch (e.k) {
        case 'welcome': code = e.code; netError = ''; watchers.forEach(id => { if (!e.peers.some(p => p.id === id)) watchers.delete(id); }); save(); controls(true); api.onChange(); break;
        case 'gone': { if (watchers.delete(e.id)) sendState(); door.leave(e.id); const p = peers.get(e.id); peers.delete(e.id); if (p && ![...peers.values()].includes(p)) setOnline(s, p, false); after(); break; }
        case 'down': netError = 'Reconnecting…'; api.onChange(); break;
        case 'error': if (/No room|closed|left the game/.test(e.msg)) { code = ''; connect(); } else netError = e.msg; break;
        case 'msg': onMsg(e.from, e.d as ToHost); break;
      }
    };
    c.open({ create: true, name: 'TV', rid });
  }

  function onMsg(from: number, m: ToHost) {
    if (!m || typeof m !== 'object') return;
    const now = clock.now();
    if (m.t === 'watch') { const first = !watchers.size; watchers.add(from); if (first) sendState(); else sendState(from); return; }
    if (m.t === 'hello' && typeof m.rid === 'string') {
      const prid = m.rid.slice(0, 32);
      if (bouncer.isBanned(prid)) { bouncer.refuse(from); return; }
      const back = lostSeat(s, prid, String(m.name || '').slice(0, 16)); if (back) { s = rekey(s, back, prid); s.v++; } // the same person on another browser or phone
      if (!addPlayer(s, prid, String(m.name || '').slice(0, 16), now)) { if (s.phase.k === 'lobby') client?.sendTo(from, { t: 'full' } as ToPhone); else door.add(from, prid, String(m.name || '').slice(0, 16), s); return; }
      peers.set(from, prid); door.leave(from);
      sendState(from); after(); return;
    }
    if (m.t === 'take') { const n = door.take(from, m.rid, s, peers); if (n) { s = n; sendState(from); } else door.tell(s); after(); return; }
    const pr = peers.get(from); if (!pr || !s.players[pr]) return;
    switch (m.t) {
      case 'team': pickTeam(s, pr, +m.team); break;
      // starting and playing again belong to the TV or the hosting phone, not to players' phones
      case 'act': if (m.x && typeof m.x === 'object') act(s, pr, m.x, now); break;
    }
    after();
  }

  let lastSent = 0, timer: any = null;
  function sendState(to?: number) {
    if (!client) return;
    const msg: ToPhone = { t: 'state', s: forPhones(s), now: clock.now(), tv: !headless || watchers.size > 0 };
    if (to !== undefined) client.sendTo(to, msg); else client.send(msg);
  }
  function after() {
    if (door.size) { if (s.phase.k === 'lobby') door.empty().forEach(([id, p]) => onMsg(id, { t: 'hello', rid: p.rid, name: p.name })); else door.tell(s); }
    if (s.v === lastSent || timer) return;
    timer = setTimeout(() => { timer = null; lastSent = s.v; sendState(); save(); controls(); api.onChange(); }, 40);
  }
  function begin() { if (canStart(s)) return; start(s, clock.now()); after(); }
  function again() { s = rematch(s); after(); }

  // ---------- saving: a reloaded TV picks the race up again ----------
  let saveAt = 0, saveLater: any = 0; // the last change always gets saved, if a moment late
  addEventListener('pagehide', () => { if (saveLater > 0) { clearTimeout(saveLater); saveLater = 0; saveAt = 0; save(); } });
  function forget() { clearTimeout(saveLater); saveLater = -1; try { localStorage.removeItem(SAVE); } catch { /* */ } } // leaving for another game
  function save() {
    const now = Date.now(); if (now - saveAt < 1000 && s.phase.k !== 'over') { if (!saveLater) saveLater = setTimeout(() => { saveLater = 0; save(); }, 1000); return; } saveAt = now;
    try { localStorage.setItem(SAVE, JSON.stringify({ s, code, at: now, clock: clock.now() })); } catch { /* */ }
  }
  function loadSaved(): { s: State; code: string; at: number; clock?: number } | null {
    try { const d = JSON.parse(localStorage.getItem(SAVE) || 'null'); if (d?.s?.game === 'race' && Date.now() - d.at < 4 * 3600e3 && d.s.phase.k !== 'lobby' && d.s.phase.k !== 'over') return d; } catch { /* */ }
    return null;
  }
  /** a saved race goes on where it stopped */
  function wake(d: { s: State; at: number; clock?: number }) { clock.resume(d.clock || d.at); d.s.v += 1000; return d.s; }

  // ---------- the TV's buttons (DOM over the canvas; mouse, touch or Xbox cursor) ----------
  let key = '', resumeOpen = false, endOpen = false, saved: ReturnType<typeof loadSaved> = null;
  // everyone moves to another game together, in the same room
  let switchOpen = false;
  function switchTo(dir: string) { forget(); handOff(m => client?.send(m as any), dir, code, rid, headless, () => client?.close()); }
  function controls(force = false) {
    if (headless) return;
    const ph = s.phase.k, st = s.settings, bots = s.teams.filter(t => t.bot);
    if (ph === 'lobby' || ph === 'over') endOpen = false;
    const people = humans(s);
    const k = [kickAsk, people.map(p => p.rid + p.name).join(','), switchOpen, ph, JSON.stringify(st), humans(s).length, bots.map(b => b.id + ':' + b.skill).join(), AudioSettings.muted, AudioSettings.musicOff, AudioSettings.voice, resumeOpen, endOpen].join('|');
    if (k === key && !force) return; key = k;
    const rq = new URLSearchParams(location.search).get('relay');
    const corner = `<div class="corner">
      <button class="tvbtn" data-a="sound">${AudioSettings.muted ? 'Sound off' : 'Sound on'}</button>
      <button class="tvbtn" data-a="music">${AudioSettings.musicOff ? 'Music off' : 'Music on'}</button>
      <button class="tvbtn" data-a="voice">${AudioSettings.voice ? 'Voices on' : 'Voices off'}</button>
      ${ph === 'lobby' ? `<button class="tvbtn" data-a="dad" data-v="${st.dad === false}">${st.dad === false ? 'Dad off' : 'Dad on 👨'}</button>` : ''}
      <button class="tvbtn" data-a="full">Full screen</button>
      ${ph === 'lobby' ? `<button class="tvbtn" data-a="watchphone">Show a phone's game</button><button class="tvbtn" data-a="menu">Main menu</button>`
        : ph === 'over' ? '' : '<button class="tvbtn" data-a="end">End game</button>'}<button class="tvbtn" data-a="switchask">Switch game</button></div>`;
    if (switchOpen) { ui.innerHTML = corner + switchPanelTv('race/'); return; }
    if (resumeOpen && saved) { ui.innerHTML = `<div id="resume"><h2>A race is still going</h2><p>${Object.keys(saved.s.players).length} players, round ${saved.s.round}. Carry on?</p><div class="row"><button class="tvbtn go" data-a="resume">Resume</button><button class="tvbtn" data-a="fresh">New race</button></div></div>`; return; }
    if (ph === 'over') { ui.innerHTML = `<div class="lobbyctl"><button class="tvbtn go" data-a="again">Play again</button><button class="tvbtn go" data-a="menu">Main menu</button></div>` + corner; return; }
    if (endOpen) { ui.innerHTML = `<div id="resume"><h2>End this race?</h2><p>Everyone goes back to the lobby, and this race can't be picked up again.</p><div class="row"><button class="tvbtn" data-a="endno">Keep playing</button><button class="tvbtn go" data-a="endyes">Yes, end it</button></div></div>` + corner; return; }
    if (ph !== 'lobby') { ui.innerHTML = corner; return; }
    const why = canStart(s);
    const seg = (a: string, opts: { name: string; v: number | boolean | string }[], cur: number | boolean | string) => opts.map(o => `<button class="tvbtn ${o.v === cur ? 'on' : ''}" data-a="${a}" data-v="${o.v}">${o.name}</button>`).join('');
    ui.innerHTML = `<div class="lobbyctl race">
        <div class="seg"><span>Length</span>${seg('length', LENGTHS.map((l, i) => ({ name: `${l.name} ~${l.mins} min`, v: i })), st.length)}</div>
        <div class="seg"><span>Questions</span>${seg('level', LEVELS.map((l, i) => ({ name: l, v: i })), st.level)}${seg('time', TIMES.map((t, i) => ({ name: `${t.s}s`, v: i })), st.time)}</div>
        <div class="seg"><span>Question pack</span>${seg('pack', PACKS.map(p => ({ name: p.name, v: p.v })), packOf(st.pack))}<span class="sm">Challenges</span>${seg('minis', [{ name: 'On', v: true }, { name: 'Off', v: false }], st.minis)}</div>
        <div class="seg"><span>Theme</span>${seg('theme', THEME_CHOICES.map(t => ({ name: t.name, v: t.v })), st.theme)}</div>
        <div class="seg"><span>Computer teams</span>${bots.length < 8 ? '<button class="tvbtn" data-a="bot">+ Add</button>' : ''}${bots.length ? '<button class="tvbtn" data-a="nobot">− Remove</button>' : ''}${bots.map(b => `<button class="tvbtn" data-a="botskill" data-v="${b.id}">${b.name}: ${SKILLS[b.skill].name}</button>`).join('')}</div>
        ${people.length ? `<div class="seg"><span>Remove a player</span>${kickHtml(people, kickAsk, 'tvbtn')}</div>` : ''}
        <button class="tvbtn go" data-a="start" ${why ? `disabled title="${why}"` : ''}>Start the race</button>
      </div>` + corner;
    void rq;
  }
  ui.addEventListener('click', e => {
    unlock();
    const b = (e.target as HTMLElement).closest('button') as HTMLButtonElement | null; if (!b || b.disabled) return;
    const v = b.dataset.v!;
    switch (b.dataset.a) {
      case 'length': setSetting(s, 'length', +v); break;
      case 'time': setSetting(s, 'time', +v); break;
      case 'level': setSetting(s, 'level', +v); break;
      case 'theme': setSetting(s, 'theme', v as ThemeChoice); break;
      case 'minis': setSetting(s, 'minis', v === 'true'); break;
      case 'dad': setSetting(s, 'dad', v === 'true'); saveDad(v === 'true'); break;
      case 'pack': choosePack(v); break;
      case 'botskill': cycleSkill(s, +v); break;
      case 'bot': addBot(s); break;
      case 'nobot': removeBot(s); break;
      case 'kick': kickAsk = b.dataset.r || ''; break;
      case 'kickno': kickAsk = ''; break;
      case 'kickyes': kickAsk = ''; kickPlayer(b.dataset.r || ''); break;
      case 'start': begin(); break;
      case 'again': again(); break;
      case 'sound': AudioSettings.muted = !AudioSettings.muted; saveAudio(); break;
      case 'music': AudioSettings.musicOff = !AudioSettings.musicOff; saveAudio(); break;
      case 'voice': AudioSettings.voice = !AudioSettings.voice; saveAudio(); break;
      case 'full': document.documentElement.requestFullscreen?.().catch(() => {}); break;
      case 'end': endOpen = true; break;
      case 'switchask': switchOpen = true; endOpen = false; break;
      case 'switchno': switchOpen = false; break;
      case 'switch': switchTo(b.dataset.v || ''); return;
      case 'endno': endOpen = false; break;
      case 'endyes': endOpen = false; if (s.phase.k !== 'lobby') again(); break;
      case 'menu': { const rq = new URLSearchParams(location.search).get('relay'); location.href = '../?menu' + (rq ? '&relay=' + encodeURIComponent(rq) : ''); return; }
      case 'watchphone': { const rq = new URLSearchParams(location.search).get('relay'); location.href = location.pathname + '?watch' + (rq ? '&relay=' + encodeURIComponent(rq) : ''); return; }
      case 'resume': if (saved) { s = wake(saved); resumeOpen = false; connect(saved.code); } break;
      case 'fresh': resumeOpen = false; try { localStorage.removeItem(SAVE); } catch { /* */ } connect(); break;
    }
    after(); controls(true);
  });
  if (!headless) for (const ev of ['pointerdown', 'keydown', 'touchend']) addEventListener(ev, () => unlock(), { passive: true });
  if (!headless) addEventListener('keydown', e => { if (e.key === 'Enter' && s.phase.k === 'lobby') begin(); });

  function choosePack(v: unknown) { setSetting(s, 'pack', packOf(v)); savePack(packOf(s.settings.pack)); }
  // ---------- the phone host's controls ----------
  let resumed = false;
  const api: HostApi = {
    get s() { return s; }, get code() { return code; }, get netError() { return netError; }, get resumed() { return resumed; },
    act(a, k, v) {
      switch (a) {
        case 'set': if (typeof k === 'string') { setSetting(s, k, v as never); if (k === 'dad') saveDad(v !== false); if (k === 'pack') choosePack(v); } break;
        case 'botskill': cycleSkill(s, +(k as number)); break;
        case 'bot': addBot(s); break;
        case 'nobot': removeBot(s); break;
        case 'start': begin(); break;
        case 'again': if (s.phase.k === 'over') again(); break;
        case 'end': if (s.phase.k !== 'lobby') again(); break;
      }
      after();
    },
    switchTo(dir) { switchTo(dir); },
    kick(rid) { kickPlayer(rid); },
    onChange: () => {},
  };

  // ---------- start up ----------
  saved = loadSaved();
  const q = new URLSearchParams(location.search), seed = q.get('bots');
  const speed = +(q.get('speed') || 1); // for automated tests: shorter pauses
  if (speed > 1) for (const k of Object.keys(T) as (keyof typeof T)[]) T[k] = Math.round(T[k] / speed);
  if (q.get('theme') === 'world' || q.get('theme') === 'xmas') setSetting(s, 'theme', q.get('theme') as ThemeChoice);
  if (seed) for (let i = 0; i < Math.max(1, Math.min(8, +seed || 2)); i++) addBot(s);
  if (hand) { resumed = true; connect(hand.code); controls(true); }
  else if (headless) { if (saved) { resumed = true; s = wake(saved); connect(saved.code); } else connect(); }
  else if (saved && !seed && justNow(saved)) { s = wake(saved); connect(saved.code); controls(true); } // the TV's page reloaded
  else if (saved && !seed) { resumeOpen = true; controls(true); } else { connect(); controls(true); }
  setInterval(() => { clock.tick(); if (advance(s, clock.now())) after(); }, 50);
  r?.start();
  if (light()) unlock(); // where the browser allows sound before a press, such as on the way from another game
  void MAX_PLAYERS;
  (window as any).__k = { get s() { return s; }, get code() { return code; }, get link() { return client; }, clock, push: () => { s.v++; after(); }, ask: (id: number) => { ask(s, s.teams[id], clock.now()); s.v++; after(); } }; // for automated tests
  return api;
}

export function esc(t: string) { return String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!)); }
