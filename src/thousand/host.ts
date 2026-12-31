// 1000 to 1 on the TV: holds the one true game, talks to the phones through the relay, and draws the theatre.
// Networking and saving follow Quiz Race's TV (src/quiz/host.ts), which this deliberately leaves alone.
import { goLight, light } from '../light';
import { justNow } from '../dropped';
import { RelayClient, relayUrl, newRid } from '../net/relay';
import { T, State, newGame, advance, hold, addPlayer, setOnline, nextColor, start, canStart, addBot, removeBot, setSetting, answer, decide, rematch, list, removePlayer, MAX_PLAYERS, TIMINGS, LAST_TEN, SKILLS } from './engine';
import { Renderer } from './render';
import { Board, Entry } from './board';
import { unlock, blocked, sfx } from './audio';
import { joinLink, row, bxs, type Row, type Seats } from '../panel';
import { followKids, kidsPress, kidsRow } from '../kids';
import { TvUi } from '../tvui';
import { goToMenu, quitting, type QuitMsg } from '../quit';
import { tilesFor } from './check';
import { LinkGuard } from './link';
import { PACKS, packOf, packPref, savePack } from '../pack';
import { takeHandoff, handOff } from '../handoff';
import { Bouncer } from '../kick';
import { Door, lostSeat, rekey, type OpenSeat } from '../seat';

export type ToHost =
  | { t: 'hello'; rid: string; name: string }
  | { t: 'take'; rid: string } // from the door of a game that has started (../seat.ts)
  | { t: 'color' } | { t: 'start' } | { t: 'again' }
  | { t: 'ans'; n: number; v: unknown } | { t: 'pass'; n: number }
  | { t: 'decide'; c: 'save' | 'go' }
  | QuitMsg
  | { t: 'watch' }
  | { t: 'alive' }; // a phone saying it is still there, so the host can tell its own link has died
/** hof: the Hall of Fame on the device running the game, so a watching TV can show it */
/** tv: a big screen shows the show (the TV host, or a TV watching a phone host); without one, phones draw a little theatre */
export type ToPhone = { t: 'state'; s: State; now: number; hof?: HofView; tv?: boolean; /** a phone is the host */ ph?: boolean } | { t: 'full' } | { t: 'wait'; seats?: OpenSeat[] };
export interface HofView { group: string; top: Entry[] }

/** the set-up, a row for each choice */
export function setupRows(s: State, pre = ''): Row[] {
  const st = s.settings;
  return [
    row('quick', 'Show', !!st.quick, [{ name: 'Full', small: '27 rungs', v: false }, { name: 'Quick', small: '14 rungs', v: true }], pre),
    row('pack', 'Question pack', packOf(st.pack), PACKS.map(p => ({ name: p.name, v: p.v })), pre),
    row('lives', 'Lives until rung 10', st.lives, [1, 2, 3, 4, 5].map(v => ({ name: String(v), v })), pre),
    row('timing', 'Time to answer', st.timing, TIMINGS.map((t, i) => ({ name: t.name, v: i })), pre),
    row('last', 'Time in the last ten', st.last || 60, LAST_TEN.map(v => ({ name: v + 's', v })), pre),
    row('skill', 'Computer players are', st.skill, SKILLS.map((k, i) => ({ name: k.name, v: i })), pre),
    ...kidsRow('1000to1', pre),
  ];
}
export function seated(s: State, me = ''): Seats {
  const all = list(s); return { bots: all.filter(p => p.bot).map(p => ({ id: p.rid, name: p.name })), people: all.filter(p => !p.bot && p.rid !== me), full: all.length >= MAX_PLAYERS };
}

/** What a phone that hosts the show can do with it (see startHost's headless mode). */
export interface HostApi {
  readonly s: State; readonly code: string; readonly netError: string; readonly resumed: boolean; readonly group: string;
  /** set:key with a place in that row, bot, nobot, level, start, again, end, menu, kick, switch */
  act(a: string, v?: string): void;
  onChange: () => void;
}

/** what phones may see: during a question, no answers (theirs or the puzzle's) */
export function forPhones(s: State): State {
  if (s.phase.k !== 'ask' || !s.cur) return { ...s, plan: [] }; // tonight's figures stay on the host
  const c = JSON.parse(JSON.stringify({ ...s, plan: [] })) as State;
  c.cur!.k = 0; c.cur!.pts = 0; // revealed with the answer
  const p = c.cur!.puzzle; if (p.type === 'tiles') p.tiles = tilesFor(s.cur.puzzle); p.a = ''; p.accept = []; p.explain = '';
  for (const k of Object.keys(c.cur!.answers)) { const a = c.cur!.answers[k]; a.v = null; a.ok = false; }
  return c;
}

/** The show's host. Normally the TV; with headless, a phone runs it quietly in the background of its own page. */
export function startHost(opts: { headless?: boolean } = {}): HostApi {
  const headless = !!opts.headless;
  if (!headless) goLight();
  const SAVE = headless ? 'thousand.phonehost.v1' : 'thousand.save.v1';
  if (!headless) document.body.className = 'host';
  const cv = document.createElement('canvas'); cv.id = 'cv'; if (!headless) document.body.appendChild(cv);
  const ui = document.createElement('div'); ui.id = 'hostui'; if (!headless) document.body.appendChild(ui);

  let s: State = newGame();
  s.settings.pack = packPref(); // the host's last question pack sticks, across all the games
  const board = new Board();
  const RID = headless ? 'thousand.phonehost.rid' : 'thousand.host.rid';
  // arriving from another game: take over the same room, so everyone's phone comes straight in
  const hand = takeHandoff('1000/');
  const rid = hand ? hand.rid : localStorage.getItem(RID) || newRid(); localStorage.setItem(RID, rid);
  const peers = new Map<number, string>();
  const watchers = new Set<number>(); // TVs watching a phone-hosted show
  const door = new Door((to, m) => client?.sendTo(to, m)); // latecomers
  const bouncer = new Bouncer(peers, () => (client ? (d: any) => client!.send(d) : null));
  const live = () => s.phase.k !== 'lobby' && s.phase.k !== 'over';
  /** a player goes: out of the lobby altogether, or away from a game that goes on */
  function gone(prid: string) { if (s.phase.k === 'lobby') removePlayer(s, prid); else setOnline(s, prid, false); }
  function kickPlayer(prid: string) {
    const p = s.players[prid]; if (!p || p.bot) return;
    bouncer.remove(prid);
    gone(prid);
    after();
  }
  let code = '', netError = '';
  const url = relayUrl(location.search);
  let client: RelayClient | null = null;
  const r: Renderer | null = headless ? null : new Renderer(cv, () => ({ s, code, joinUrl: joinUrl(), netError, board }));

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
        case 'welcome': code = e.code; netError = ''; watchers.forEach(id => { if (!e.peers.some(p => p.id === id)) watchers.delete(id); }); heardAt = Date.now(); guard.heard(); sendState(); save(); controls(true); api.onChange(); break; // back: everyone gets the show as it is now
        case 'peer': heardAt = Date.now(); break;
        case 'gone': { if (watchers.delete(e.id)) sendState(); door.leave(e.id); const p = peers.get(e.id); peers.delete(e.id); if (p && ![...peers.values()].includes(p)) setOnline(s, p, false); after(); break; }
        case 'down': netError = 'Reconnecting…'; api.onChange(); break;
        case 'error': if (/No room|closed|left the game/.test(e.msg)) { code = ''; connect(); } else netError = e.msg; break;
        case 'msg': heardAt = Date.now(); guard.heard(); onMsg(e.from, e.d as ToHost); break;
      }
    };
    c.open({ create: true, name: 'TV', rid });
  }

  // A dropped link must come back by itself: a socket left hanging, or a dead one that still looks
  // open (phones say 'alive' every few seconds, so a long silence while they are here means our end
  // is dead), gets thrown away and the host rejoins its room. The game clock waits meanwhile.
  let heardAt = Date.now();
  const humansHere = () => list(s).some(p => !p.bot && p.online);
  const guard = new LinkGuard({
    connected: () => (client && client.wanted ? client.connected : null),
    restart: () => { netError = 'Reconnecting…'; api.onChange(); connect(code); },
    quietFor: () => (peers.size && humansHere() && s.phase.k !== 'lobby' && s.phase.k !== 'over' ? Date.now() - heardAt : 0),
    quietMs: 25000,
  });
  // Phones say 'alive' every 3 seconds. None heard for 5: the clock waits, so nobody's answer runs out of time on its way to a dead
  // link, and the link has to answer a ping at once or be replaced (much sooner than the guard above would notice)
  const QUIET = 5000; let testedAt = 0;
  const quiet = () => !!client?.connected && peers.size > 0 && humansHere() && Date.now() - heardAt > QUIET;
  const wake = () => client?.wake();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') wake(); });
  addEventListener('online', wake); addEventListener('pageshow', wake); addEventListener('focus', wake);

  function onMsg(from: number, m: ToHost) {
    if (!m || typeof m !== 'object') return;
    const now = Date.now();
    if (m.t === 'watch') { const first = !watchers.size; watchers.add(from); if (first) sendState(); else sendState(from); return; } // a TV that only shows the show
    if (m.t === 'hello' && typeof m.rid === 'string') {
      const prid = m.rid.slice(0, 32), isNew = !s.players[prid];
      if (bouncer.isBanned(prid)) { bouncer.refuse(from); return; }
      const back = lostSeat(s, prid, String(m.name || '').slice(0, 16)); if (back) { s = rekey(s, back, prid); s.v++; } // the same person on another browser or phone
      if (!addPlayer(s, prid, String(m.name || '').slice(0, 16), now)) { if (s.phase.k === 'lobby') client?.sendTo(from, { t: 'full' } as ToPhone); else door.add(from, prid, String(m.name || '').slice(0, 16), s); return; }
      peers.set(from, prid); door.leave(from); if (isNew && !headless) sfx('join');
      sendState(from); after(); return;
    }
    if (m.t === 'take') { const n = door.take(from, m.rid, s, peers); if (n) { s = n; sendState(from); } else door.tell(s); after(); return; }
    const pr = peers.get(from);
    if (quitting(m, pr ? s.players[pr] : undefined, { live, headless, act: a => api.act(a), leave: () => { peers.delete(from); gone(pr!); } })) { after(); return; }
    if (!pr || !s.players[pr]) return;
    switch (m.t) {
      case 'color': nextColor(s, pr); if (!headless) sfx('color'); break;
      // starting and playing again belong to the TV or the hosting phone, not to players' phones
      case 'ans': answer(s, pr, +m.n, m.v, now); break;
      case 'pass': answer(s, pr, +m.n, null, now, true); break;
      case 'decide': if (m.c === 'save' || m.c === 'go') { decide(s, pr, m.c); if (m.c === 'save' && !headless) sfx('save'); } break;
    }
    after();
  }

  let lastSent = 0, timer: any = null;
  function sendState(to?: number) {
    if (!client) return;
    const msg: ToPhone = { t: 'state', s: forPhones(s), now: Date.now(), hof: { group: board.group, top: board.top(10) }, tv: !headless || watchers.size > 0, ph: headless };
    if (to !== undefined) client.sendTo(to, msg); else client.send(msg);
  }
  const kids = followKids({ id: '1000to1', lobby: () => s.phase.k === 'lobby', get: k => (s.settings as any)[k], put: (k, v) => setSetting(s, k as 'timing', v as number), usual: k => (newGame().settings as any)[k] });
  function after() {
    kids();
    if (door.size) { if (s.phase.k === 'lobby') door.empty().forEach(([id, p]) => onMsg(id, { t: 'hello', rid: p.rid, name: p.name })); else door.tell(s); }
    if (s.v === lastSent || timer) return;
    timer = setTimeout(() => { timer = null; lastSent = s.v; sendState(); save(); controls(); api.onChange(); }, 50);
  }

  let recorded = -1;
  function begin() { if (canStart(s)) return; start(s, Date.now()); recorded = -1; after(); }
  function again() { s = rematch(s); after(); }

  // ---------- saving: a reloaded TV picks the show up again ----------
  let saveAt = 0, saveLater: any = 0; // the last change always gets saved, if a moment late
  addEventListener('pagehide', () => { if (saveLater > 0) { clearTimeout(saveLater); saveLater = 0; saveAt = 0; save(); } });
  function forget() { clearTimeout(saveLater); saveLater = -1; try { localStorage.removeItem(SAVE); } catch { /* */ } } // leaving for another game
  function save() {
    const now = Date.now(); if (now - saveAt < 1000 && s.phase.k !== 'over') { if (!saveLater) saveLater = setTimeout(() => { saveLater = 0; save(); }, 1000); return; } saveAt = now;
    try { localStorage.setItem(SAVE, JSON.stringify({ s, code, at: now })); } catch { /* */ }
  }
  function loadSaved(): { s: State; code: string; at: number } | null {
    try { const d = JSON.parse(localStorage.getItem(SAVE) || 'null'); if (d?.s?.game === '1000to1' && Date.now() - d.at < 4 * 3600e3 && d.s.phase.k !== 'lobby' && d.s.phase.k !== 'over') return d; } catch { /* */ }
    return null;
  }

  // ---------- the TV's buttons (DOM over the canvas) ----------
  // everyone moves to another game together, in the same room
  function switchTo(dir: string) { forget(); handOff(m => client?.send(m as any), dir, code, rid, headless, () => { const c = client; client = null; c?.close(); }); } // client = null: the link guard lets it go
  let saved: ReturnType<typeof loadSaved> = null;
  const tvui = headless ? null : new TvUi(ui, {
    dir: '1000/', word: 'show', cls: 'thousand', start: 'Raise the curtain', blocked, compact: true, voice: 'Read aloud', cornerCls: 'top',
    phase: () => s.phase.k, rows: () => setupRows(s), seats: () => seated(s), code: () => code, link: () => joinLink(code), why: () => canStart(s) || '',
    saved: () => (saved ? `${Object.keys(saved.s.players).length} players, rung ${saved.s.ladder[Math.max(0, saved.s.step)]}.` : ''),
    extra: () => `<div class="bxrow"><h3>Hall of Fame</h3>${bxs(1, [{ a: 'group', text: esc(board.group), small: 'Scores are kept for each group on this TV' }])}</div>`,
    own: p => (p === 'group' ? `<div class="pnl small" data-panel="group"><h2>Hall of Fame group</h2><p>Scores are kept for each group on this TV.</p><input id="grp" class="faminp wide" maxlength="24" autocomplete="off" value="${esc(board.group)}">${bxs(2, [{ a: 'panelno', text: 'Cancel' }, { a: 'grpok', text: 'Save', cls: 'go' }])}</div>` : ''),
    act(a, v) {
      switch (a) {
        case 'watch': { const rq = new URLSearchParams(location.search).get('relay'); location.href = location.pathname + '?watch' + (rq ? '&relay=' + encodeURIComponent(rq) : ''); return; }
        case 'resume': if (saved) { s = saved.s; s.v += 1000; kids(true); connect(saved.code); } return;
        case 'fresh': try { localStorage.removeItem(SAVE); } catch { /* */ } connect(); return;
        case 'group': tvui!.panel = 'group'; return;
        case 'grpok': board.setGroup((document.getElementById('grp') as HTMLInputElement).value); tvui!.panel = 'setup'; return;
      }
      api.act(a, v);
    },
  });
  const controls = (force = false) => { if (tvui) tvui.draw(force); };
  if (!headless) for (const ev of ['pointerdown', 'keydown', 'touchend']) addEventListener(ev, () => unlock(), { passive: true });
  ui.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.target as HTMLElement).id === 'grp') { e.preventDefault(); (ui.querySelector('[data-a=grpok]') as HTMLElement).click(); } });
  // OK starts the game even before the remote has moved to a button
  if (!headless) addEventListener('keydown', e => { if (e.key === 'Enter' && s.phase.k === 'lobby' && e.target === document.body && tvui && !tvui.panel) begin(); });

  function choose(key: string, v: any) {
    if (key === 'pack') savePack(packOf(v));
    setSetting(s, key as 'lives', v);
  }
  // ---------- the buttons, the TV's and the hosting phone's ----------
  let resumed = false;
  const api: HostApi = {
    get s() { return s; }, get code() { return code; }, get netError() { return netError; }, get resumed() { return resumed; }, get group() { return board.group; },
    /** set:key with a place in that row, bot, nobot, level, start, again, end, menu, kick, switch */
    act(a, v = '') {
      if (kidsPress(a, v)) s.v++;
      else if (a.slice(0, 4) === 'set:') { const r = setupRows(s).filter(x => x.key === a.slice(4))[0], x = r && r.vals[+v]; if (x !== undefined && s.phase.k === 'lobby') choose(a.slice(4), x); }
      else switch (a) {
        case 'bot': addBot(s); break;
        case 'nobot': removeBot(s); break;
        case 'again': if (s.phase.k === 'over') again(); break;
        case 'end': if (s.phase.k !== 'lobby') again(); break;
        case 'start': begin(); break;
        case 'kick': kickPlayer(v); break;
        case 'menu': if (live()) { api.act('end'); sendState(); } goToMenu(m => client?.send(m), headless); return; // the phones hear that it has ended
        case 'switch': switchTo(v); return;
        case 'group': board.setGroup(v); s.v++; break;
      }
      after(); controls(true);
    },
    onChange: () => {},
  };

  // ---------- start up ----------
  kids(); // the lobby starts with them
  saved = loadSaved();
  const seed = new URLSearchParams(location.search).get('bots');
  const speed = +(new URLSearchParams(location.search).get('speed') || 1); // for automated tests: shorter pauses
  if (speed > 1) for (const k of Object.keys(T) as (keyof typeof T)[]) T[k] = Math.round(T[k] / speed);
  if (seed) for (let i = 0; i < Math.max(1, Math.min(MAX_PLAYERS, +seed || 2)); i++) addBot(s);
  if (hand) { resumed = true; connect(hand.code); controls(true); }
  else if (headless) { if (saved) { resumed = true; s = saved.s; s.v += 1000; kids(true); connect(saved.code); } else connect(); } // a phone host carries straight on
  else if (saved && !seed && justNow(saved)) { s = saved.s; s.v += 1000; kids(true); connect(saved.code); controls(true); } // the TV's page reloaded
  else if (saved && !seed) { tvui!.panel = 'resume'; controls(true); } else { connect(); controls(true); }
  let tickAt = Date.now(), beatAt = 0;
  setInterval(() => {
    const now = Date.now(), dt = now - tickAt; tickAt = now;
    // the host can't hear the phones: stop the clock so nobody runs out of time or lives meanwhile
    const q = quiet(); if ((q || guard.downFor > 0) && humansHere()) hold(s, Math.min(dt, 1000));
    if (q && now - testedAt > QUIET) { testedAt = now; wake(); }
    if (advance(s, now)) after();
    if (now - beatAt > 5000 && client?.connected) { beatAt = now; sendState(); } // phones that missed something catch up
    if (s.phase.k === 'over' && recorded !== s.v) {
      recorded = s.v;
      if (!(s as any).recorded) { (s as any).recorded = true; board.record(list(s).filter(p => !p.bot).map(p => ({ name: p.name, score: p.score, rung: p.best }))); }
    }
  }, 100);
  r?.start();
  if (light()) unlock(); // where the browser allows sound before a press, such as on the way from another game
  (window as any).__k = { get s() { return s; }, get code() { return code; }, board, push: () => { s.v++; after(); }, get link() { return client; }, get netError() { return netError; } }; // for automated tests
  return api;
}

export function esc(t: string) { return String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!)); }
