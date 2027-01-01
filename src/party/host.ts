// The host: holds the one true game, seats players, and sends each phone only its own view. Normally this is the TV;
// with headless, a phone runs it quietly behind its own controller. Follows the site's other hosts (src/snakes/host.ts).
import { RelayClient, relayUrl, newRid, cleanName } from '../net/relay';
import { takeHandoff, handOff } from '../handoff';
import { Bouncer } from '../kick';
import { Door, lostSeat, rekey } from '../seat';
import { gameHref } from '../tvlock';
import { goToMenu, quitting } from '../quit';
import { esc, joinLink, row, type Row } from '../panel';
import { TvUi } from '../tvui';
import { onPrefs } from '../soundprefs';
import { followKids, kidsPress, kidsRow } from '../kids';
import type { GameRules, PartyState, PartyView, SettingValue, ToHost, ToPhone, TvGame } from './types';
import { seats, sit, setOnline, addBot, removeBot, cycleLevel, choose } from './seats';
import { Stage } from './stage';
import { sound, unlock, blocked, bed, soundReport } from './audio';
import { showStart } from './start';
import { LegHost, readLeg, writeLeg } from './leg';
import { Couch, isCouch, metName } from './couch';
import { hostEnd } from './loop';
import { GAME_LIST } from '../menu/list';

export interface HostApi {
  readonly s: PartyState; readonly code: string; readonly netError: string; readonly resumed: boolean;
  /** somebody plays alone on this phone, and nobody can join */ readonly local: boolean;
  /** the host's buttons: 'set:key', 'bot', 'nobot', 'level', 'start', 'again', 'end', 'menu', 'kick', 'switch' */
  act(a: string, v?: string): void;
  onChange: () => void;
}
export { esc };
/** a game's set-up as rows of boxes. pre: what the hosting phone's buttons start with */
export const setupRows = (G: GameRules, s: PartyState, pre = ''): Row[] => [...G.settings.map(o => row(o.key, o.label, s.settings[o.key], G.locked ? o.opts.map(x => { const why = G.locked!(s, o.key, x.v); return why ? { ...x, name: '🔒 ' + x.name, small: why } : x; }) : o.opts, pre)), ...kidsRow(G.id, pre)];
/** who is in, for the Players panel */
export function seated(G: GameRules, s: PartyState, me = '') {
  const all = seats(s); return { bots: all.filter(p => p.bot).map(p => ({ id: p.rid, name: p.name, level: G.levels[p.level] })), people: all.filter(p => !p.bot && p.rid !== me), full: all.length >= G.maxPlayers };
}
/** the setting in the address, if this game has it. anew: just picked, not the same page reloaded */
function picked(G: GameRules) {
  const q = new URLSearchParams(location.search), w = (q.get('with') || '').split(':'); if (w.length !== 2) return null;
  const anew = !(history.state && history.state.picked); try { history.replaceState({ picked: 1 }, ''); } catch { /* */ }
  const o = G.settings.filter(x => x.key === w[0])[0], i = o ? o.opts.map(x => String(x.v)).indexOf(w[1]) : -1; return i < 0 ? null : { key: w[0], v: w[1], i, anew };
}
export { joinLink };

export function startHost(G: GameRules, tv: TvGame | null): HostApi {
  const alone = !!G.solo && new URLSearchParams(location.search).has('solo'), headless = !tv, local = headless && alone;
  const SAVE = G.id + (local ? '.solo.v1' : headless ? '.phonehost.v1' : '.save.v1'), RID = G.id + (headless ? '.phonehost.rid' : '.host.rid');
  /** a lobby. After a game, with the same people and choices, and still alone if that is how it was */
  const anew = (prev?: PartyState): PartyState => { const n = G.newGame(prev); if (prev && prev.solo) n.solo = true; return n; };
  let s: PartyState = anew();
  const hand = takeHandoff(G.dir); // arriving from another game: the same room, so everyone's phone comes along
  const rid = hand ? hand.rid : localStorage.getItem(RID) || newRid(); localStorage.setItem(RID, rid);
  const url = relayUrl(location.search);
  const peers = new Map<number, string>(), watchers = new Set<number>();
  let client: RelayClient | null = null, code = '', netError = '', resumed = false;
  const door = new Door((to, m) => client?.sendTo(to, m)); // latecomers
  let leg: LegHost | null = null; // when this game is one of a tournament's
  const bouncer = new Bouncer(peers, () => (client ? (d: any) => client!.send(d) : null));

  // The game's clock stands still while the host can't hear the phones, so nobody's time runs out on them. Everything the game is told
  // about time comes from clock(). An open link has to show a sign of life every few seconds, or it is asked, and replaced if it is dead.
  const QUIET = 5000; let held = 0, tickAt = Date.now(), askedAt = 0; // ms
  const clock = () => Date.now() - held;
  function time() {
    const now = Date.now(), dt = now - tickAt; tickAt = now; if (!client || !seats(s).some(p => !p.bot && !isCouch(p.rid))) return;
    const quiet = client.quietFor > QUIET; if (code && (quiet || !client.connected)) held += Math.max(0, dt);
    if (client.quietFor > QUIET / 2 && now - askedAt > 2000) { askedAt = now; if (quiet) client.wake(); else client.ask(); }
  }

  // ---------- the room ----------
  function connect(resume = '') {
    if (!url && !local) { netError = 'No relay address yet: phones cannot join.'; return; }
    client?.close(); peers.clear(); watchers.clear(); door.clear();
    const c = local ? hostEnd : new RelayClient(url); client = c; if (resume) c.code = resume;
    c.onEvent = e => {
      switch (e.k) {
        case 'welcome': code = e.code; netError = ''; save(true); break;
        case 'gone': {
          const p = peers.get(e.id); peers.delete(e.id); watchers.delete(e.id); door.leave(e.id); leg?.left(e.id); last.delete(e.id);
          if (p && ![...peers.values()].includes(p)) setOnline(s, p, false, clock()); break;
        }
        case 'down': netError = 'Reconnecting…'; break;
        case 'error': if (/No room|closed|left the game/.test(e.msg)) { code = ''; connect(); } else netError = e.msg; break;
        case 'msg': onMsg(e.from, e.d); break;
      }
      after(true);
    };
    c.open({ create: true, name: 'TV', rid });
  }
  function onMsg(from: number, m: ToHost) {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'watch') { watchers.add(from); last.delete(from); return; }
    if (m.t === 'hello' && typeof m.rid === 'string') { hello(from, m.rid.slice(0, 32), cleanName(String(m.name || '')), String(m.me || '').slice(0, 32)); return; }
    if (leg && m.t === 'swap') { const n = leg.swap(from, m.rid, s, peers); if (n) { s = n; last.clear(); } return; }
    if (leg && (m.t === 'warm' || m.t === 'cheer')) { leg.extra(from, m, s); return; }
    if (m.t === 'take') { const n = door.take(from, m.rid, s, peers); if (n) { s = n; last.delete(from); } else door.tell(s); return; }
    const p = peers.get(from);
    if (quitting(m, p ? s.players[p] : undefined, { live, headless, act: a => api.act(a), leave: () => { peers.delete(from); last.delete(from); gone(p!); } })) return;
    if (m.t === 'again') { if (p && s.solo && s.phase.k === 'over') api.act('again'); return; }
    if (m.t === 'act' && p && s.players[p] && m.a && typeof m.a === 'object') G.act(s, p, m.a, clock());
  }
  const live = () => !!leg || s.phase.k !== 'lobby' && s.phase.k !== 'over';
  /** a player goes: out of the lobby altogether, or away from a game that goes on */
  function gone(prid: string) { if (s.phase.k === 'lobby' && !leg) { delete s.players[prid]; s.v++; } else setOnline(s, prid, false, clock()); }
  function hello(from: number, prid: string, name: string, me = '') {
    if (!prid || /^bot\d/.test(prid) || isCouch(prid) || prid in Object.prototype) return;
    if (bouncer.isBanned(prid)) { bouncer.refuse(from); return; }
    const mine = lostSeat(s, prid, name); if (mine) { s = rekey(s, mine, prid); s.v++; } // the same person on another browser or phone
    if (leg) { if (mine) leg.moved(mine, prid); if (/^bot\d/.test(me)) me = ''; const n = leg.hello(from, prid, me, name, s); if (n === 'bench') { peers.delete(from); return; } if (n) s = n; }
    const r = sit(G, s, prid, name);
    if (r === 'in') { if (!headless) metName(name); peers.set(from, prid); door.leave(from); last.delete(from); return; }
    if (r === 'started') door.add(from, prid, name, s); // a latecomer takes over a seat, or gets one when the next game's lobby opens
    else client?.sendTo(from, { t: 'full' } as ToPhone);
  }

  // ---------- sending: every phone gets its own view, and only when it changed ----------
  // The relay allows about 30 messages a second from one connection, so a busy room sends in batches.
  const last = new Map<number, string>(); let sentAt = 0, timer: any = null;
  function flush() {
    timer = null; sentAt = Date.now(); if (!client || !client.connected) return;
    const alone = headless && !watchers.size; // the phones then show the board themselves
    const fx = away(), cup = leg ? leg.line(s) : '';
    const put = (to: number, v: PartyView) => {
      const { v: _n, ...rest } = v, k = alone + '|' + fx + cup + JSON.stringify(rest); if (last.get(to) === k) return;
      last.set(to, k); client!.sendTo(to, { t: 'state', s: v, now: clock(), ...(held ? { held } : {}), ...(alone ? { alone } : {}), ...(fx ? { fx } : {}), ...(cup ? { cup } : {}), ...(leg ? { leg: true } : {}), ...(headless ? { ph: true } : {}), ...(s.solo ? { solo: true } : {}) } as ToPhone);
    };
    peers.forEach((p, id) => { if (s.players[p]) put(id, G.viewFor(s, p)); });
    if (watchers.size) { const v = G.viewFor(s, null); watchers.forEach(id => put(id, v)); }
  }
  /** the phones make the effects, and this TV only the music */
  const away = () => !headless && !!tv && !!tv.phoneFx && sound.on && sound.phones;
  const kids = followKids({ id: G.id, lobby: () => s.phase.k === 'lobby', get: k => s.settings[k], put: (k, v) => { s.settings[k] = v as SettingValue; s.v++; }, usual: k => G.newGame().settings[k], players: () => seats(s), changed: () => { s.v++; } });
  // ---------- a game in real time: one small picture of it for everyone at once. Only from a phone: a TV shows its own ----------
  let lively = false;
  if (headless && G.live) setInterval(() => {
    const d = client && client.connected && peers.size + watchers.size ? G.live!(s, clock()) : null; lively = !!d;
    if (d) client!.send({ t: 'live', d, now: clock(), ...(held ? { held } : {}) } as ToPhone);
  }, 1000 / Math.min(15, G.liveRate || 10));
  let seenV = -1;
  function after(force = false) {
    kids();
    if (!force && s.v === seenV) return; seenV = s.v;
    if (door.size) { if (s.phase.k === 'lobby') door.empty().forEach(([id, p]) => hello(id, p.rid, p.name)); else door.tell(s); }
    if (!timer) timer = setTimeout(flush, Math.max(20, sentAt + (peers.size + watchers.size) * (lively ? 100 : 45) - Date.now()));
    save(); controls(); api.onChange();
  }

  // ---------- saving: a reloaded host picks the game up again ----------
  let savedAt = 0, saveLater: any = null;
  function save(now = false) {
    const t = Date.now(), wait = savedAt + 1000 - t;
    // at most once a second, but the latest change is always written, and at once if the page is closing
    if (!now && wait > 0 && s.phase.k !== 'over') { if (!saveLater) saveLater = setTimeout(() => save(true), wait); return; }
    clearTimeout(saveLater); saveLater = null; savedAt = t;
    try { localStorage.setItem(SAVE, JSON.stringify({ s, code, at: t, ...(leg ? { leg: leg.leg.n } : {}) })); } catch { /* */ }
  }
  addEventListener('pagehide', () => { if (saveLater) save(true); });
  function load(): { s: PartyState; code: string; at: number; leg?: number } | null {
    try { const d = JSON.parse(localStorage.getItem(SAVE) || 'null'); if (d && d.s && d.s.game === G.id && Date.now() - d.at < 4 * 3600e3 && d.s.phase.k !== 'lobby' && d.s.phase.k !== 'over') return d; } catch { /* */ }
    return null;
  }
  /** this game belongs to the tournament that sent everybody here */
  function join(l: NonNullable<ReturnType<typeof readLeg>>) { return new LegHost(G, l, { headless, send: (to, m) => client?.sendTo(to, m), leave: () => api.act('switch', 'cup/') }); }
  function resume(d: { s: PartyState; code: string; leg?: number }) {
    const l = d.leg ? readLeg() : null; if (l && l.dir === G.dir && l.n === d.leg && l.st === 'on') leg = join(l);
    s = d.s; const now = clock(); seats(s).forEach(p => { if (!p.bot) { p.online = false; p.offAt = now + 15000; } }); // phones need a moment to come back
    G.wake(s, now); s.v++; kids(true); connect(d.code);
  }

  const api: HostApi = {
    get s() { return s; }, get code() { return code; }, get netError() { return netError; }, get resumed() { return resumed; }, local,
    act(a, v = '') {
      if (leg && (a === 'again' || a === 'end')) { leg.go(); return; }
      if (kidsPress(a, v)) s.v++;
      else if (a.slice(0, 4) === 'set:') choose(G, s, a.slice(4), +v);
      else switch (a) {
        case 'bot': addBot(G, s); break;
        case 'nobot': removeBot(s); break;
        case 'level': cycleLevel(G, s, v); break;
        case 'start': if (s.phase.k === 'lobby' && !G.canStart(s)) G.start(s, clock()); break;
        case 'again': case 'end': if (s.phase.k !== 'lobby') { const n = s.v; s = anew(s); s.v = n + 1; } break;
        case 'kick': {
          const p = s.players[v]; if (!p || p.bot) break; bouncer.remove(v); gone(v); break;
        }
        case 'menu':
          if (leg) { leg = null; writeLeg(null); try { localStorage.removeItem(headless ? 'cup.phonehost.v1' : 'cup.save.v1'); } catch { /* */ } api.act('end'); } // out of the whole tournament
          if (live()) { api.act('end'); }
          clearTimeout(timer); flush();
          goToMenu(m => client?.send(m), headless, s.solo ? '&group=' + card().group + (headless ? '' : '&solo') : ''); return; // the phones hear that it has ended
        case 'switch': clearTimeout(saveLater); saveLater = null; if (G.next && G.next(s)) save(true); else { try { localStorage.removeItem(SAVE); } catch { /* */ } } if (leg && v !== 'cup/') writeLeg(null); if (s.solo && GAME_LIST.some(g => g.solo && g.dir === v.split('?')[0])) v += (/\?/.test(v) ? '&' : '?') + 'solo'; handOff(m => client?.send(m), v, code, rid, headless, () => client?.close()); return;
      }
      after(true);
    },
    onChange: () => {},
  };

  // ---------- somebody alone: no lobby, just on with it ----------
  const card = () => GAME_LIST.filter(g => g.id === G.id)[0] || { group: '' };
  function goSolo() {
    const o = G.solo!, set = o.set || {}; s.solo = true; for (const k of Object.keys(set)) s.settings[k] = set[k];
    while (seats(s).filter(p => p.bot).length < (o.bots || 0) && seats(s).length < G.maxPlayers) addBot(G, s); s.v++;
  }
  const quick = () => { if (s.solo && !leg && s.phase.k === 'lobby' && !(tvui && tvui.panel) && seats(s).some(p => !p.bot && p.online)) api.act('start'); };

  // ---------- the TV's buttons ----------
  let ui: HTMLElement | null = null, tvui: TvUi | null = null, saved: ReturnType<typeof load> = null;
  const controls = (force = false) => { if (tvui) tvui.draw(force); };
  function buttons(el: HTMLElement) {
    const rq = new URLSearchParams(location.search).get('relay');
    return new TvUi(el, {
      dir: G.dir, word: 'game', cls: 'party', start: 'Start the game', phoneFx: !!tv!.phoneFx, stat: true, blocked,
      phase: () => (leg && /^(lobby|over)$/.test(s.phase.k) ? 'cup' : s.phase.k), cup: () => !!leg, rows: () => setupRows(G, s), seats: () => seated(G, s), code: () => code, link: () => joinLink(code), why: () => (s.solo ? 'Join, and it starts' : G.canStart(s) || ''), solo: () => !!s.solo,
      saved: () => (saved ? seats(saved.s).length + ' players.' : ''),
      act(a, v) {
        switch (a) {
          case 'watch': location.href = gameHref(G.dir, false).split('?')[0] + '?watch' + (rq ? '&relay=' + encodeURIComponent(rq) : ''); return;
          case 'resume': if (saved) resume(saved); return;
          case 'fresh': try { localStorage.removeItem(SAVE); } catch { /* */ } connect(); return;
          default: api.act(a, v);
        }
      },
    });
  }
  if (tv) onPrefs(() => { if (away()) bed({}); after(true); }); // the phones are told at once who makes the effects

  // ---------- start up ----------
  const q = new URLSearchParams(location.search), seed = q.get('bots'), speed = +(q.get('speed') || 1);
  if (speed > 1) G.speedUp(speed);
  if (seed !== null) for (let i = 0; i < Math.max(1, Math.min(G.maxPlayers, +seed || 2)); i++) addBot(G, s);
  if (tv) {
    document.body.className = 'host';
    const cv = document.createElement('canvas'); cv.id = 'cv'; document.body.appendChild(cv);
    ui = document.createElement('div'); ui.id = 'hostui'; document.body.appendChild(ui);
    ui.addEventListener('click', () => unlock()); tvui = buttons(ui);
    for (const ev of ['pointerdown', 'keydown', 'touchend']) addEventListener(ev, () => unlock(), { passive: true });
    let view: PartyView = G.viewFor(s, null), at = '';
    const stage = new Stage(cv, tv, () => { const k = s.v + s.phase.k; if (k !== at) { at = k; view = G.viewFor(s, null); } return { v: view, info: { code, joinUrl: code ? joinLink(code) : '', now: clock(), fx: away() }, netError }; }); stage.start();
    setInterval(() => { const el = document.getElementById('tvstat'); if (el) el.textContent = `Now: picture ${stage.report()}. Sound ${soundReport()}.${couch ? ' ' + couch.report() + '.' : ''}`; }, 500);
  }
  // Xbox controllers paired to this TV, each a player without a phone
  const couch = tv && G.pad ? new Couch(G, { get: () => s, put: n => { s = n; last.clear(); }, now: clock, leg: () => !!leg, act: a => api.act(a), leave: gone, changed: () => after(true) }) : null;
  if (alone) goSolo();
  kids(); // the lobby starts with them
  saved = load();
  // a menu tile that stands for one choice (?with=machine:crumbs) opens with it made. Going back for a different one leaves the last game and keeps its players
  const pick = picked(G); if (local && saved && ((pick && pick.anew) || Date.now() - saved.at > 180000)) saved = null; // picked from the menu is a new go; only a page that was reloaded carries on
  if (pick) {
    if (pick.anew && saved && String(saved.s.settings[pick.key]) !== pick.v) { if (headless || Date.now() - saved.at < 180000) { const v = saved.s.v; saved.s = anew(saved.s); if (alone) saved.s.solo = true; saved.s.v = v + 1; choose(G, saved.s, pick.key, pick.i); } else saved = null; }
    choose(G, s, pick.key, pick.i);
  }
  const sent = hand && !G.next ? readLeg() : null;
  if (hand && G.next && saved) { resumed = true; resume({ s: saved.s, code: hand.code }); } // the tournament, back from one of its games
  else if (hand) { resumed = true; if (sent && sent.dir === G.dir && sent.st === 'out' && Date.now() - sent.at < 180000) { leg = join(sent); s = leg.fill(); kids(true); } connect(hand.code); }
  else if (headless && saved) { resumed = true; resume(saved); }
  else if (saved && seed === null && Date.now() - saved.at < 180000) { resumed = true; resume(saved); } // the page fell over or was reloaded a moment ago: straight back in
  else if (saved && seed === null) { if (tvui) tvui.panel = 'resume'; }
  else connect();
  controls(true);
  // the start screen comes first, unless there is a game to carry on or people already on their way here
  if (tv && tv.start && ui && !hand && !(tvui && tvui.panel) && !resumed && seed === null && !s.solo) { unlock(); showStart(tv.start, G.title, G.tagline, ui, () => { unlock(); (ui!.querySelector('.start:not([disabled]),.bx') as HTMLElement | null)?.focus(); }, G.solo && (() => {
    const q = new URLSearchParams(location.search); history.replaceState(history.state, '', location.pathname + '?tv&solo' + ['with', 'relay', 'speed'].map(k => (q.get(k) ? `&${k}=${encodeURIComponent(q.get(k)!)}` : '')).join('')); // so that a reload is still alone
    goSolo(); couch?.sitLast(); after(true);
  })); }
  let going = false;
  setInterval(() => {
    time(); G.advance(s, clock()); if (leg && leg.tick(s) === 'start') api.act('start'); quick(); after();
    const to = !going && G.next ? G.next(s) : ''; if (to) { going = true; api.act('switch', to); }
  }, 50);
  (window as any).__k = { get s() { return s; }, get code() { return code; }, now: clock }; // for automated tests
  return api;
}
