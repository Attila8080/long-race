// The Long Race on the TV: holds the one true game, talks to the phones through the relay, and draws the map.
// Networking, saving, the lobby buttons and phone hosting follow Dad's Snakes and Ladders (src/snakes/host.ts).
import { goLight, light } from '../light';
import { justNow } from '../dropped';
import { GameClock } from '../steady';
import { RelayClient, relayUrl, newRid } from '../net/relay';
import { T, State, newGame, advance, addPlayer, setOnline, pickTeam, start, canStart, addBot, removeBot, setSetting, cycleSkill, act, ask, rematch, humans, MAX_PLAYERS, type Action } from './engine';
import { LENGTHS, TIMES, LEVELS, SKILLS, THEME_CHOICES, type ThemeChoice } from './content';
import { Renderer } from './render';
import { unlock, blocked } from './tv-audio';
import { joinLink, row, ON_OFF, type Row, type Seats } from '../panel';
import { followKids, kidsPress, kidsRow } from '../kids';
import { TvUi } from '../tvui';
import { goToMenu, quitting, type QuitMsg } from '../quit';
import { takeHandoff, handOff } from '../handoff';
import { Bouncer } from '../kick';
import { Door, lostSeat, rekey, type OpenSeat } from '../seat';
import { dadOn, saveDad } from '../dadpref';
import { PACKS, packPref, savePack, packOf } from '../pack';

export type ToHost =
  | { t: 'hello'; rid: string; name: string }
  | { t: 'take'; rid: string } // from the door of a game that has started (../seat.ts)
  | { t: 'team'; team: number } | { t: 'start' } | { t: 'again' } // (never a field named 'to': the relay routes those) | { t: 'start' } | { t: 'again' }
  | { t: 'act'; x: Action }
  | QuitMsg
  | { t: 'watch' };
export type ToPhone = { t: 'state'; s: State; now: number; tv?: boolean; /** a phone is the host */ ph?: boolean } | { t: 'full' } | { t: 'wait'; seats?: OpenSeat[] };

/** the set-up, a row for each choice */
export function setupRows(s: State, pre = ''): Row[] {
  const st = s.settings;
  return [
    row('length', 'Length', st.length, LENGTHS.map((l, i) => ({ name: l.name, small: `about ${l.mins} min`, v: i })), pre),
    row('level', 'Questions', st.level, LEVELS.map((l, i) => ({ name: l, v: i })), pre),
    row('pack', 'Question pack', packOf(st.pack), PACKS.map(p => ({ name: p.name, v: p.v })), pre),
    row('time', 'Time for questions', st.time, TIMES.map((t, i) => ({ name: t.name, small: t.s + ' seconds', v: i })), pre),
    row('theme', 'Theme', st.theme, THEME_CHOICES.map(t => ({ name: t.name, v: t.v })), pre),
    row('minis', 'Challenges', st.minis, ON_OFF, pre),
    row('dad', "Dad's commentary", st.dad !== false, ON_OFF, pre),
    ...kidsRow('race', pre),
  ];
}
export function seated(s: State, me = ''): Seats {
  const bots = s.teams.filter(t => t.bot);
  return { bots: bots.map(b => ({ id: String(b.id), name: b.name, level: SKILLS[b.skill].name })), people: humans(s).filter(p => p.rid !== me), full: bots.length >= 8 };
}

/** what a phone that hosts the game can do with it (see startHost's headless mode) */
export interface HostApi {
  readonly s: State; readonly code: string; readonly netError: string; readonly resumed: boolean;
  /** set:key with a place in that row, bot, nobot, level, start, again, end, menu, kick, switch */
  act(a: string, v?: string): void;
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
  const live = () => s.phase.k !== 'lobby' && s.phase.k !== 'over';
  /** a player goes: out of the lobby altogether, or away from a game that goes on */
  function gone(prid: string) { if (s.phase.k === 'lobby') { delete s.players[prid]; s.v++; } else setOnline(s, prid, false); }
  function kickPlayer(prid: string) {
    if (!s.players[prid]) return;
    bouncer.remove(prid);
    gone(prid);
    after();
  }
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
    const pr = peers.get(from);
    if (quitting(m, pr ? s.players[pr] : undefined, { live, headless, act: a => api.act(a), leave: () => { peers.delete(from); gone(pr!); } })) { after(); return; }
    if (!pr || !s.players[pr]) return;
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
    const msg: ToPhone = { t: 'state', s: forPhones(s), now: clock.now(), tv: !headless || watchers.size > 0, ph: headless };
    if (to !== undefined) client.sendTo(to, msg); else client.send(msg);
  }
  const kids = followKids({ id: 'race', lobby: () => s.phase.k === 'lobby', get: k => (s.settings as any)[k], put: (k, v) => setSetting(s, k as 'time', v as number), usual: k => (newGame().settings as any)[k] });
  function after() {
    kids();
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
  // everyone moves to another game together, in the same room
  function switchTo(dir: string) { forget(); handOff(m => client?.send(m as any), dir, code, rid, headless, () => client?.close()); }
  let saved: ReturnType<typeof loadSaved> = null;
  const tvui = headless ? null : new TvUi(ui, {
    dir: 'race/', word: 'race', cls: 'race', start: 'Start the race', blocked, compact: true, voice: 'Voices',
    phase: () => s.phase.k, rows: () => setupRows(s), seats: () => seated(s), code: () => code, link: () => joinLink(code), why: () => canStart(s) || '',
    saved: () => (saved ? `${Object.keys(saved.s.players).length} players, round ${saved.s.round}.` : ''),
    act(a, v) {
      switch (a) {
        case 'watch': { const rq = new URLSearchParams(location.search).get('relay'); location.href = location.pathname + '?watch' + (rq ? '&relay=' + encodeURIComponent(rq) : ''); return; }
        case 'resume': if (saved) { s = wake(saved); kids(true); connect(saved.code); } return;
        case 'fresh': try { localStorage.removeItem(SAVE); } catch { /* */ } connect(); return;
      }
      api.act(a, v);
    },
  });
  const controls = (force = false) => { if (tvui) tvui.draw(force); };
  if (!headless) for (const ev of ['pointerdown', 'keydown', 'touchend']) addEventListener(ev, () => unlock(), { passive: true });
  // OK starts the game even before the remote has moved to a button
  if (!headless) addEventListener('keydown', e => { if (e.key === 'Enter' && s.phase.k === 'lobby' && e.target === document.body && tvui && !tvui.panel) begin(); });

  function choose(key: string, v: any) {
    if (key === 'pack') savePack(packOf(v)); if (key === 'dad') saveDad(v);
    setSetting(s, key as 'time', v);
  }
  // ---------- the buttons, the TV's and the hosting phone's ----------
  let resumed = false;
  const api: HostApi = {
    get s() { return s; }, get code() { return code; }, get netError() { return netError; }, get resumed() { return resumed; },
    /** set:key with a place in that row, bot, nobot, level, start, again, end, menu, kick, switch */
    act(a, v = '') {
      if (kidsPress(a, v)) s.v++;
      else if (a.slice(0, 4) === 'set:') { const r = setupRows(s).filter(x => x.key === a.slice(4))[0], x = r && r.vals[+v]; if (x !== undefined && s.phase.k === 'lobby') choose(a.slice(4), x); }
      else switch (a) {
        case 'bot': addBot(s); break;
        case 'nobot': removeBot(s); break;
        case 'level': cycleSkill(s, +v); break;
        case 'again': if (s.phase.k === 'over') again(); break;
        case 'end': if (s.phase.k !== 'lobby') again(); break;
        case 'start': begin(); break;
        case 'kick': kickPlayer(v); break;
        case 'menu': if (live()) { api.act('end'); sendState(); } goToMenu(m => client?.send(m), headless); return; // the phones hear that it has ended
        case 'switch': switchTo(v); return;
      }
      after(); controls(true);
    },
    onChange: () => {},
  };

  // ---------- start up ----------
  kids(); // the lobby starts with them
  saved = loadSaved();
  const q = new URLSearchParams(location.search), seed = q.get('bots');
  const speed = +(q.get('speed') || 1); // for automated tests: shorter pauses
  if (speed > 1) for (const k of Object.keys(T) as (keyof typeof T)[]) T[k] = Math.round(T[k] / speed);
  if (q.get('theme') === 'world' || q.get('theme') === 'xmas') setSetting(s, 'theme', q.get('theme') as ThemeChoice);
  if (seed) for (let i = 0; i < Math.max(1, Math.min(8, +seed || 2)); i++) addBot(s);
  if (hand) { resumed = true; connect(hand.code); controls(true); }
  else if (headless) { if (saved) { resumed = true; s = wake(saved); kids(true); connect(saved.code); } else connect(); }
  else if (saved && !seed && justNow(saved)) { s = wake(saved); kids(true); connect(saved.code); controls(true); } // the TV's page reloaded
  else if (saved && !seed) { tvui!.panel = 'resume'; controls(true); } else { connect(); controls(true); }
  setInterval(() => { clock.tick(); if (advance(s, clock.now())) after(); }, 50);
  r?.start();
  if (light()) unlock(); // where the browser allows sound before a press, such as on the way from another game
  void MAX_PLAYERS;
  (window as any).__k = { get s() { return s; }, get code() { return code; }, get link() { return client; }, clock, push: () => { s.v++; after(); }, ask: (id: number) => { ask(s, s.teams[id], clock.now()); s.v++; after(); } }; // for automated tests
  return api;
}

export function esc(t: string) { return String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!)); }
