// 1000 to 1 on the TV: holds the one true game, talks to the phones through the relay, and draws the theatre.
// Networking and saving follow Quiz Race's TV (src/quiz/host.ts), which this deliberately leaves alone.
import { goLight, light } from '../light';
import { justNow } from '../dropped';
import { RelayClient, relayUrl, newRid } from '../net/relay';
import { T, State, newGame, advance, hold, addPlayer, setOnline, nextColor, start, canStart, addBot, removeBot, setSetting, answer, decide, rematch, list, removePlayer, MAX_PLAYERS, TIMINGS, LAST_TEN, SKILLS } from './engine';
import { Renderer } from './render';
import { Board, Entry } from './board';
import { unlock, sound, saveSound, sfx } from './audio';
import { tilesFor } from './check';
import { LinkGuard } from './link';
import { PACKS, packOf, packName, packPref, savePack } from '../pack';
import { takeHandoff, handOff, switchPanelTv } from '../handoff';
import { Door, lostSeat, rekey, type OpenSeat } from '../seat';
import { Bouncer, kickHtml } from '../kick';

export type ToHost =
  | { t: 'hello'; rid: string; name: string }
  | { t: 'take'; rid: string } // from the door of a game that has started (../seat.ts)
  | { t: 'color' } | { t: 'start' } | { t: 'again' }
  | { t: 'ans'; n: number; v: unknown } | { t: 'pass'; n: number }
  | { t: 'decide'; c: 'save' | 'go' }
  | { t: 'watch' }
  | { t: 'alive' }; // a phone saying it is still there, so the host can tell its own link has died
/** hof: the Hall of Fame on the device running the game, so a watching TV can show it */
/** tv: a big screen shows the show (the TV host, or a TV watching a phone host); without one, phones draw a little theatre */
export type ToPhone = { t: 'state'; s: State; now: number; hof?: HofView; tv?: boolean } | { t: 'full' } | { t: 'wait'; seats?: OpenSeat[] };
export interface HofView { group: string; top: Entry[] }

/** What a phone that hosts the show can do with it (see startHost's headless mode). */
export interface HostApi {
  switchTo(dir: string): void; // everyone moves to another game together
  readonly s: State; readonly code: string; readonly netError: string; readonly resumed: boolean; readonly group: string;
  act(a: 'pack' | 'quick' | 'timing' | 'last' | 'lives' | 'skill' | 'bot' | 'nobot' | 'start' | 'again' | 'group' | 'end', v?: number | boolean | string): void;
  kick(rid: string): void; // remove a player from the game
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
  function kickPlayer(prid: string) {
    const p = s.players[prid]; if (!p || p.bot) return;
    bouncer.remove(prid);
    if (s.phase.k === 'lobby') removePlayer(s, prid); else setOnline(s, prid, false);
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
    const pr = peers.get(from); if (!pr || !s.players[pr]) return;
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
    const msg: ToPhone = { t: 'state', s: forPhones(s), now: Date.now(), hof: { group: board.group, top: board.top(10) }, tv: !headless || watchers.size > 0 };
    if (to !== undefined) client.sendTo(to, msg); else client.send(msg);
  }
  function after() {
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

  /** the question pack, remembered for every game on this screen */
  function choosePack(v: unknown) { if (s.phase.k === 'lobby') { setSetting(s, 'pack', packOf(v)); savePack(packOf(v)); } }

  // ---------- the TV's buttons (DOM over the canvas; mouse, touch or Xbox cursor) ----------
  let key = '', resumeOpen = false, saved: ReturnType<typeof loadSaved> = null, groupOpen = false, endOpen = false, optsOpen = false, kickAsk = '';
  // everyone moves to another game together, in the same room
  let switchOpen = false;
  function switchTo(dir: string) { forget(); handOff(m => client?.send(m as any), dir, code, rid, headless, () => { const c = client; client = null; c?.close(); }); } // client = null: the link guard lets it go
  function controls(force = false) {
    if (headless) return;
    const ph = s.phase.k, st = s.settings, n = list(s).length, bots = list(s).filter(p => p.bot).length, people = list(s).filter(p => !p.bot);
    const k = [kickAsk, people.map(p => p.rid + p.name).join(','), switchOpen, ph, JSON.stringify(st), n, bots, sound.on, sound.music, sound.voice, resumeOpen, groupOpen, endOpen, optsOpen, board.group].join('|');
    if (k === key && !force) return; key = k;
    const seg = (a: string, opts: { name: string; v: number | boolean | string }[], cur: number | boolean | string) => opts.map(o => `<button class="tvbtn ${o.v === cur ? 'on' : ''}" data-a="${a}" data-v="${o.v}">${o.name}</button>`).join('');
    // a small, quiet corner: everything else lives under Options
    const corner = `<div class="corner${ph === 'lobby' || ph === 'over' ? '' : ' top'}">
      <button class="tvbtn" data-a="opts">Options</button>
      ${ph === 'lobby' || ph === 'over' ? '<button class="tvbtn" data-a="full">Full screen</button><button class="tvbtn" data-a="menu">Main menu</button>' : '<button class="tvbtn" data-a="new">End show</button>'}<button class="tvbtn" data-a="switchask">Switch game</button></div>`;
    if (switchOpen) { ui.innerHTML = corner + switchPanelTv('1000/'); return; }
    const onOff = (a: string, on: boolean) => seg(a, [{ name: 'On', v: true }, { name: 'Off', v: false }], on);
    const options = !optsOpen ? '' : `<div id="resume" class="kopts"><h2>Options</h2>
      ${ph === 'lobby' ? `
      <div class="seg"><span>Question pack</span>${seg('pack', PACKS.map(p => ({ name: p.name, v: p.v })), packOf(st.pack))}</div>
      <div class="seg"><span>Time to answer (until rung 10)</span>${seg('timing', TIMINGS.map((t, i) => ({ name: t.name, v: i })), st.timing)}</div>
      <div class="seg"><span>Last ten rungs</span>${seg('last', LAST_TEN.map(v => ({ name: v + 's', v })), st.last || 60)}</div>
      <div class="seg"><span>Lives (until rung 10)</span>${seg('lives', [1, 2, 3, 4, 5].map(v => ({ name: String(v), v })), st.lives)}</div>
      <div class="seg"><span>Computer players</span>${seg('skill', SKILLS.map((k, i) => ({ name: k.name, v: i })), st.skill)}</div>
      ${people.length ? `<div class="seg"><span>Remove a player</span>${kickHtml(people, kickAsk, 'tvbtn')}</div>` : ''}
      <div class="seg"><span>Hall of Fame group</span><button class="tvbtn" data-a="group">${esc(board.group)} ✎</button></div>` : ''}
      <div class="seg"><span>Sound</span>${onOff('sound', sound.on)}</div>
      <div class="seg"><span>Music</span>${onOff('music', sound.music)}</div>
      <div class="seg"><span>Read puzzles aloud</span>${onOff('voice', sound.voice)}</div>
      <div class="seg"><span>Screen</span><button class="tvbtn" data-a="full">Full screen</button></div>
      ${ph === 'lobby' ? '<div class="seg"><span>A phone is hosting?</span><button class="tvbtn" data-a="watchphone">Show its show here</button></div>' : ''}
      <div class="row"><button class="tvbtn go" data-a="optsclose">Done</button></div></div>`;
    if (resumeOpen && saved) { ui.innerHTML = `<div id="resume"><h2>A show is still running</h2><p>${Object.keys(saved.s.players).length} players, rung ${saved.s.ladder[Math.max(0, saved.s.step)]}. Carry on?</p><div class="row"><button class="tvbtn go" data-a="resume">Resume</button><button class="tvbtn" data-a="fresh">New game</button></div></div>`; return; }
    if (ph === 'over') { ui.innerHTML = `<div class="lobbyctl"><button class="tvbtn go" data-a="again">Play again</button><button class="tvbtn" data-a="menu">Main menu</button></div>` + corner + options; return; }
    if (ph !== 'lobby') {
      ui.innerHTML = corner + options + (endOpen ? `<div id="resume"><h2>End this show?</h2><p>Are you sure? Everyone goes back to the lobby and tonight's scores won't count.</p><div class="row"><button class="tvbtn go" data-a="endno">Keep playing</button><button class="tvbtn" data-a="endyes">Yes, end the show</button></div></div>` : '');
      return;
    }
    const why = canStart(s);
    ui.innerHTML = `<div class="lobbyctl thousand">
        <div class="seg">${seg('quick', [{ name: 'Full show · 27 rungs', v: false }, { name: 'Quick show · 14 rungs', v: true }], st.quick)}</div>
        <div class="seg"><span>Computer players</span><button class="tvbtn" data-a="nobot" ${bots ? '' : 'disabled'}>−</button><b class="kcount">${bots}</b><button class="tvbtn" data-a="bot" ${n < MAX_PLAYERS ? '' : 'disabled'}>+</button></div>
        <button class="tvbtn go" data-a="start" ${why ? `disabled title="${why}"` : ''}>Raise the curtain</button>
        <p class="ksum">${packName(st.pack)} questions · ${st.lives} ${st.lives === 1 ? 'life' : 'lives'} · ${timerText(st)}${bots ? ' · ' + SKILLS[st.skill].name.toLowerCase() + ' computers' : ''} · <a data-a="opts">change in Options</a></p>
      </div>` + corner + options + (groupOpen ? `<div id="resume"><h2>Hall of Fame group</h2><p>Scores are kept per group on this TV.</p><input id="grp" class="faminp" maxlength="24" value="${esc(board.group)}"><div class="row"><button class="tvbtn go" data-a="grpok">Save</button><button class="tvbtn" data-a="grpcancel">Cancel</button></div></div>` : '');
  }
  ui.addEventListener('click', e => {
    unlock();
    const b = (e.target as HTMLElement).closest('button,a[data-a]') as HTMLButtonElement | null; if (!b || b.disabled) return;
    const v = b.dataset.v;
    switch (b.dataset.a) {
      case 'opts': optsOpen = true; break;
      case 'optsclose': optsOpen = false; kickAsk = ''; break;
      case 'kick': kickAsk = b.dataset.r || ''; break;
      case 'kickno': kickAsk = ''; break;
      case 'kickyes': kickAsk = ''; kickPlayer(b.dataset.r || ''); break;
      case 'quick': setSetting(s, 'quick', v === 'true'); break;
      case 'timing': setSetting(s, 'timing', +v!); break;
      case 'pack': choosePack(v); break;
      case 'lives': setSetting(s, 'lives', +v!); break;
      case 'last': setSetting(s, 'last', +v!); break;
      case 'skill': setSetting(s, 'skill', +v!); break;
      case 'bot': addBot(s); break;
      case 'nobot': removeBot(s); break;
      case 'group': groupOpen = true; optsOpen = false; controls(true); (document.getElementById('grp') as HTMLInputElement | null)?.focus(); return;
      case 'grpok': board.setGroup((document.getElementById('grp') as HTMLInputElement).value); groupOpen = false; break;
      case 'grpcancel': groupOpen = false; break;
      case 'start': begin(); break;
      case 'again': again(); break;
      case 'sound': sound.on = v === 'true'; saveSound(); break;
      case 'music': sound.music = v === 'true'; saveSound(); break;
      case 'voice': sound.voice = v === 'true'; saveSound(); break;
      case 'full': document.documentElement.requestFullscreen?.().catch(() => {}); break;
      case 'new': endOpen = true; break;
      case 'switchask': switchOpen = true; endOpen = false; break;
      case 'switchno': switchOpen = false; break;
      case 'switch': switchTo(b.dataset.v || ''); return;
      case 'endyes': endOpen = false; if (s.phase.k !== 'lobby' && s.phase.k !== 'over') again(); break;
      case 'endno': endOpen = false; break;
      case 'menu': { const rq = new URLSearchParams(location.search).get('relay'); location.href = '../' + (rq ? '?relay=' + encodeURIComponent(rq) : ''); return; }
      case 'watchphone': { const rq = new URLSearchParams(location.search).get('relay'); location.href = location.pathname + '?watch' + (rq ? '&relay=' + encodeURIComponent(rq) : ''); return; }
      case 'resume': if (saved) { s = saved.s; s.v += 1000; resumeOpen = false; connect(saved.code); } break;
      case 'fresh': resumeOpen = false; try { localStorage.removeItem(SAVE); } catch { /* */ } connect(); break;
    }
    after(); controls(true);
  });
  if (!headless) for (const ev of ['pointerdown', 'keydown', 'touchend']) addEventListener(ev, () => unlock(), { passive: true });
  if (!headless) addEventListener('keydown', e => {
    if ((e.target as HTMLElement).closest?.('input')) { if (e.key === 'Enter' && groupOpen) { board.setGroup((document.getElementById('grp') as HTMLInputElement).value); groupOpen = false; controls(true); } return; }
    if (e.key === 'Enter' && s.phase.k === 'lobby') begin();
  });

  // ---------- the phone host's controls ----------
  let resumed = false;
  const api: HostApi = {
    get s() { return s; }, get code() { return code; }, get netError() { return netError; }, get resumed() { return resumed; }, get group() { return board.group; },
    act(a, v) {
      switch (a) {
        case 'quick': setSetting(s, 'quick', !!v); break;
        case 'timing': setSetting(s, 'timing', +(v as number)); break;
        case 'pack': choosePack(v); break;
        case 'lives': setSetting(s, 'lives', +(v as number)); break;
        case 'last': setSetting(s, 'last', +(v as number)); break;
        case 'skill': setSetting(s, 'skill', +(v as number)); break;
        case 'bot': addBot(s); break;
        case 'nobot': removeBot(s); break;
        case 'start': begin(); break;
        case 'again': if (s.phase.k === 'over') again(); break;
        case 'group': board.setGroup(String(v || '')); s.v++; break;
        case 'end': if (s.phase.k !== 'lobby') again(); break; // cancel half way: everyone back to the lobby
      }
      after();
    },
    switchTo(dir) { switchTo(dir); },
    kick(rid) { kickPlayer(rid); },
    onChange: () => {},
  };

  // ---------- start up ----------
  saved = loadSaved();
  const seed = new URLSearchParams(location.search).get('bots');
  const speed = +(new URLSearchParams(location.search).get('speed') || 1); // for automated tests: shorter pauses
  if (speed > 1) for (const k of Object.keys(T) as (keyof typeof T)[]) T[k] = Math.round(T[k] / speed);
  if (seed) for (let i = 0; i < Math.max(1, Math.min(MAX_PLAYERS, +seed || 2)); i++) addBot(s);
  if (hand) { resumed = true; connect(hand.code); controls(true); }
  else if (headless) { if (saved) { resumed = true; s = saved.s; s.v += 1000; connect(saved.code); } else connect(); } // a phone host carries straight on
  else if (saved && !seed && justNow(saved)) { s = saved.s; s.v += 1000; connect(saved.code); controls(true); } // the TV's page reloaded
  else if (saved && !seed) { resumeOpen = true; controls(true); } else { connect(); controls(true); }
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

/** e.g. "20s timer, 60s for the last ten" */
export function timerText(st: State['settings']) {
  const t = TIMINGS[st.timing] || TIMINGS[0];
  return `${t.s ? t.s + 's' : 'rising'} timer, ${st.last || 60}s for the last ten`;
}

export function esc(t: string) { return String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!)); }
