// Quiz Race on the TV: holds the one true game, talks to the phones through the relay, and draws the course.
// Networking, saving and the lobby buttons follow the board game's TV (src/host/main.ts).
import { goLight, light } from '../light';
import { justNow } from '../dropped';
import { GameClock } from '../steady';
import { RelayClient, relayUrl, newRid } from '../net/relay';
import type { ToHost, ToPhone } from './proto';
import { State, newGame, advance, addPlayer, setOnline, setPace, nextColor, start, canStart, addBot, removeBot, setRounds, setSpeed, setPack, setDad, setBotSkill, carrySeen, setLevel, setRamp, LEVELS, BOT_SKILL, answer, rematch, racers, LENGTHS, MAX_PLAYERS } from './engine';
import { QuizRenderer } from './render';
import { goToMenu, quitting } from '../quit';
import { takeHandoff, handOff } from '../handoff';
import { dadOn, saveDad } from '../dadpref';
import { PACKS, packPref, savePack, packOf } from '../pack';
import { Bouncer } from '../kick';
import { unlock as boardUnlock } from '../host/audio';
import { joinLink, row, ON_OFF, type Row, type Seats } from '../panel';
import { followKids, kidsPress, kidsRow } from '../kids';
import { TvUi } from '../tvui';
import { xUnlock, blocked } from './xmas-audio';
import { Door, lostSeat, rekey } from '../seat';
const unlock = () => { xUnlock(); };
void boardUnlock;

const SAVE_TV = 'longrace.quiz.save.v1', SAVE_PHONE = 'longrace.quiz.phonehost.v1', SEEN = 'longrace.quiz.seen.v1';
const BOT_SEED = new URLSearchParams(location.search).get('bots'); // ?bots=3: computer players, for testing and demos

/** the set-up, a row for each choice */
export function setupRows(s: State, pre = ''): Row[] {
  return [
    row('len', 'Race length', s.rounds, LENGTHS.map(l => ({ name: l.name, small: l.n + ' rounds', v: l.n })), pre),
    row('pack', 'Question pack', packOf(s.pack), PACKS.map(p => ({ name: p.name, v: p.v })), pre),
    row('level', 'Questions', s.level || 0, LEVELS.map((l, i) => ({ name: l, v: i })), pre),
    row('ramp', 'As the race goes on', s.ramp !== false, [{ name: 'Harder', v: true }, { name: 'The same', v: false }], pre),
    row('speed', 'Speed points', !!s.speed, [{ name: 'On', small: 'Fastest right +2, next +1', v: true }, { name: 'Off', v: false }], pre),
    row('dad', "Dad's commentary", s.dad !== false, ON_OFF, pre),
    ...kidsRow('quiz', pre),
  ];
}
export function seated(s: State, me = ''): Seats {
  const all = racers(s); return { bots: all.filter(p => p.bot).map(p => ({ id: p.rid, name: p.name, level: BOT_SKILL[p.skill || 0].name })), people: all.filter(p => !p.bot && p.rid !== me), full: all.length >= MAX_PLAYERS };
}

/** What a phone that hosts the game can do with it (see startQuizHost's headless mode). */
export interface HostApi {
  readonly s: State; readonly code: string; readonly netError: string; readonly resumed: boolean;
  /** set:key with a place in that row, bot, nobot, level, start, again, end, menu, kick, switch */
  act(a: string, v?: string): void;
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
  const live = () => s.phase.k !== 'lobby' && s.phase.k !== 'over';
  /** a player goes: out of the lobby altogether, or away from a game that goes on */
  function gone(prid: string) { if (s.phase.k === 'lobby') { delete s.players[prid]; s.v++; } else setOnline(s, prid, false); }
  function kickPlayer(prid: string) {
    const p = s.players[prid]; if (!p || p.bot) return;
    bouncer.remove(prid);
    gone(prid);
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
        case 'welcome': code = e.code; netError = ''; watchers.forEach(id => { if (!e.peers.some(p => p.id === id)) watchers.delete(id); }); save(); controls(); api.onChange(); break;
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
    const pr = peers.get(from);
    if (quitting(m, pr ? s.players[pr] : undefined, { live, headless, act: a => api.act(a), leave: () => { peers.delete(from); gone(pr!); } })) { after(); return; }
    if (!pr || !s.players[pr]) return;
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
    const msg: ToPhone = { t: 'state', s, now: clock.now(), tv: !headless || watchers.size > 0, ph: headless };
    if (to !== undefined) client.sendTo(to, msg); else client.send(msg);
  }
  const kids = followKids({ id: 'quiz', lobby: () => s.phase.k === 'lobby', get: k => (s as any)[k], put: (k, v) => { if (k === 'level') setLevel(s, v as number); else if (k === 'ramp') setRamp(s, v as boolean); else if (k === 'dad') setDad(s, v as boolean); }, usual: k => (newGame() as any)[k] });
  function after() {
    kids();
    if (door.size) { if (s.phase.k === 'lobby') door.empty().forEach(([id, p]) => onMsg(id, { t: 'hello', rid: p.rid, name: p.name })); else door.tell(s); }
    if (s.v === lastSent || sendTimer) return;
    sendTimer = setTimeout(() => { sendTimer = null; lastSent = s.v; sendState(); save(); controls(); api.onChange(); }, 60);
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

  // ---------- the TV's buttons (DOM over the canvas) ----------
  // back to the menu of all the games: tell the phones first. Or everyone moves to another game together, in the same room
  function switchTo(dir: string) { forget(); handOff(m => client?.send(m as any), dir, code, rid, headless, () => client?.close()); }
  let saved: ReturnType<typeof loadSaved> = null;
  const tvui = headless ? null : new TvUi(ui, {
    dir: '', word: 'race', cls: 'quiz', start: 'Start the race', again: 'Back to setup', blocked, compact: true, voice: 'Read aloud',
    phase: () => s.phase.k, rows: () => setupRows(s), seats: () => seated(s), code: () => code, link: () => joinLink(code), why: () => canStart(s) || '',
    saved: () => (saved ? `Round ${saved.s.round + 1} of ${saved.s.rounds}, ${Object.keys(saved.s.players).length} players.` : ''),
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
    switch (key) {
      case 'len': setRounds(s, v); break;
      case 'pack': setPack(s, packOf(v)); savePack(packOf(s.pack)); break;
      case 'level': setLevel(s, v); break;
      case 'ramp': setRamp(s, v); break;
      case 'speed': setSpeed(s, v); break;
      case 'dad': setDad(s, v); saveDad(v); break;
    }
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
        case 'bot': addBot(s, 1); break;
        case 'nobot': removeBot(s); break;
        case 'level': { const p = s.players[v]; if (p) setBotSkill(s, v, ((p.skill || 0) + 1) % BOT_SKILL.length); break; }
        case 'again': if (s.phase.k === 'over') s = rematch(s); break;
        case 'end': if (s.phase.k !== 'lobby') s = rematch(s); break;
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
  // the family questions pack was taken out (Dec 2026): forget any password a TV or phone remembered
  try { localStorage.removeItem('longrace.familypass'); } catch { /* */ }
  if (BOT_SEED) { const n = Math.max(1, Math.min(MAX_PLAYERS, +BOT_SEED || 2)); for (let i = 0; i < n; i++) addBot(s); }
  if (hand) { resumed = true; connect(hand.code); controls(); }
  else if (headless) { if (saved) { resumed = true; s = wake(saved); kids(true); connect(saved.code); } else connect(); } // a phone host carries straight on
  else if (saved && !BOT_SEED && justNow(saved)) { s = wake(saved); kids(true); connect(saved.code); controls(); } // the TV's page reloaded
  else if (saved && !BOT_SEED) { tvui!.panel = 'resume'; controls(); }
  else { connect(); controls(); }

  setInterval(() => { clock.tick(); if (advance(s, clock.now())) { after(); controls(); } }, 100);
  r?.start();
  if (light()) unlock(); // where the browser allows sound before a press, such as on the way from another game
  (window as any).__lr = { get s() { return s; }, get code() { return code; }, get link() { return client; }, clock }; // for automated tests
  return api;
}
